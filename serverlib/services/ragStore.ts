/**
 * Armazenamento do Cérebro RAG.
 *
 * - Em produção (Firebase Admin ativo): tudo fica no Firestore, no banco
 *   configurado (firestoreDatabaseId). Nada é gravado no disco da Vercel,
 *   que é somente leitura e apagado a cada execução.
 * - Em testes e no computador local (sem Firebase Admin): usa os arquivos
 *   JSON em data/rag-brain, como antes.
 *
 * O ragService continua síncrono: ele lê e escreve num cache em memória.
 * As rotas chamam `await ragReady()` antes de usar o cérebro e
 * `await ragFlush()` depois de alterar, para gravar no Firestore.
 *
 * Coleções no Firestore (escrita só pelo servidor):
 *   rag_books/{bookId}            — ficha de cada obra
 *   rag_chunks/{bookId}__{ger}__{nnn} — fragmentos da obra, em blocos de até ~800 KB
 *                                    (a ficha aponta a geração válida em chunkGen)
 *   rag_meta/graph                 — grafo de conceitos
 *   rag_meta/audit                 — histórico de auditorias
 *   rag_meta/state                 — número de revisão (para recarregar o cache)
 */
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import type { RagBookRecord, RagChunk, RagConceptGraph } from '../../src/types/rag.js';
import { firestore, isFirebaseAdminActive } from '../_firebaseAdmin.js';
import { logger } from './logger.js';

export type AuditHistoryEntry = { generatedAt: string; totalBooks: number; totalChunks: number; errors: number };

const RAG_BASE_DIR = path.resolve(process.cwd(), 'data', 'rag-brain');
const CHUNKS_DIR = path.join(RAG_BASE_DIR, 'chunks');
const CATALOG_PATH = path.join(RAG_BASE_DIR, 'catalog.json');
const GRAPH_PATH = path.join(RAG_BASE_DIR, 'graph.json');
const AUDIT_LOG_PATH = path.join(RAG_BASE_DIR, 'audit-log.json');
const SAFE_ID_REGEX = /^[a-zA-Z0-9_-]{3,80}$/;

const SHARD_MAX_BYTES = 800_000; // limite do Firestore é 1 MiB por documento
const BOOKS_COL = 'rag_books';
const CHUNKS_COL = 'rag_chunks';
const META_COL = 'rag_meta';

const isTestEnv = process.env.NODE_ENV === 'test' || Boolean(process.env.VITEST);

let testDb: any = null;
/** Só para testes automatizados: usa um Firestore falso em memória. */
export function __useFirestoreForTests(db: any): void {
  testDb = db;
  mem.loaded = false;
  mem.revision = -1;
}
function db(): any {
  return testDb || firestore;
}

/** Firestore é usado sempre que o Firebase Admin estiver ativo e não for teste. */
export function ragBackend(): 'firestore' | 'arquivo_local' {
  if (testDb) return 'firestore';
  if (process.env.RAG_FORCE_LOCAL === '1') return 'arquivo_local';
  return isFirebaseAdminActive && !isTestEnv ? 'firestore' : 'arquivo_local';
}

function emptyGraph(): RagConceptGraph {
  return { updatedAt: new Date().toISOString(), concepts: {}, symbols: {}, places: {}, crossReferences: [] };
}

// ───────────────────────── modo arquivo local ─────────────────────────

function ensureDirectories(): void {
  fs.mkdirSync(RAG_BASE_DIR, { recursive: true });
  fs.mkdirSync(CHUNKS_DIR, { recursive: true });
}

function resolveChunkFile(bookId: string): string {
  if (!SAFE_ID_REGEX.test(bookId)) throw new Error(`Identificador de livro inválido: ${bookId}`);
  const resolved = path.resolve(CHUNKS_DIR, `${bookId}.json`);
  if (!resolved.startsWith(CHUNKS_DIR + path.sep)) throw new Error('Tentativa de acesso fora do diretório permitido.');
  return resolved;
}

function readJsonSafe<T>(filePath: string, fallback: T): T {
  try {
    if (!fs.existsSync(filePath)) return fallback;
    return JSON.parse(fs.readFileSync(filePath, 'utf-8')) as T;
  } catch (err) {
    logger.warn('RAG readJsonSafe fallback triggered', { filePath, error: String(err) });
    return fallback;
  }
}

function writeJsonAtomic(filePath: string, data: unknown): void {
  ensureDirectories();
  const tmpPath = `${filePath}.tmp.${crypto.randomUUID()}`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf-8');
  fs.renameSync(tmpPath, filePath);
}

// ───────────────────────── cache em memória (modo Firestore) ─────────────────────────

const mem = {
  loaded: false,
  revision: -1,
  catalog: [] as RagBookRecord[],
  graph: emptyGraph(),
  audit: [] as AuditHistoryEntry[],
  chunks: new Map<string, RagChunk[]>(),
  chunkGens: new Map<string, string>(),
  dirtyBooks: new Set<string>(),
  dirtyChunks: new Set<string>(),
  deletedBooks: new Set<string>(),
  dirtyGraph: false,
  dirtyAudit: false,
};

let loadingPromise: Promise<void> | null = null;

// Embeddings guardados compactos: int8 em base64 (768 números ≈ 1 KB).
export function packEmbedding(v: number[]): { q: string; s: number } {
  let max = 0;
  for (const x of v) max = Math.max(max, Math.abs(x));
  const scale = max > 0 ? max / 127 : 1;
  const arr = new Int8Array(v.length);
  for (let i = 0; i < v.length; i++) arr[i] = Math.max(-127, Math.min(127, Math.round(v[i] / scale)));
  return { q: Buffer.from(arr.buffer).toString('base64'), s: scale };
}

export function unpackEmbedding(p: { q: string; s: number }): number[] {
  const buf = Buffer.from(p.q, 'base64');
  const arr = new Int8Array(buf.buffer, buf.byteOffset, buf.byteLength);
  const out = new Array<number>(arr.length);
  for (let i = 0; i < arr.length; i++) out[i] = arr[i] * p.s;
  return out;
}

type CompactChunk = Omit<RagChunk, 'normalizedTerms' | 'embedding'> & { e?: { q: string; s: number } };

function toCompact(c: RagChunk): CompactChunk {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { normalizedTerms, embedding, ...rest } = c;
  return { ...rest, ...(embedding && embedding.length ? { e: packEmbedding(embedding) } : {}) };
}

let termizer: ((c: { section: string; text: string }) => string[]) | null = null;
/** O ragService registra o tokenizador para reconstruir os termos ao carregar. */
export function registerTermizer(fn: (c: { section: string; text: string }) => string[]): void {
  termizer = fn;
}

function fromCompact(c: CompactChunk): RagChunk {
  const { e, ...rest } = c as any;
  return {
    ...rest,
    normalizedTerms: termizer ? termizer({ section: rest.section, text: rest.text }) : [],
    ...(e ? { embedding: unpackEmbedding(e) } : {}),
  } as RagChunk;
}

function shardChunks(chunks: RagChunk[]): string[] {
  const shards: string[] = [];
  let cur: CompactChunk[] = [];
  let size = 2;
  for (const ch of chunks) {
    const c = toCompact(ch);
    const len = Buffer.byteLength(JSON.stringify(c), 'utf8') + 1;
    if (cur.length > 0 && size + len > SHARD_MAX_BYTES) {
      shards.push(JSON.stringify(cur));
      cur = [];
      size = 2;
    }
    cur.push(c);
    size += len;
  }
  if (cur.length > 0) shards.push(JSON.stringify(cur));
  return shards;
}

async function readRevision(): Promise<number> {
  const snap = await db().collection(META_COL).doc('state').get();
  return snap.exists ? Number(snap.data()?.revision || 0) : 0;
}

async function loadFromFirestore(): Promise<void> {
  const revision = await readRevision();
  if (mem.loaded && revision === mem.revision) return;

  const [booksSnap, chunksSnap, graphSnap, auditSnap] = await Promise.all([
    db().collection(BOOKS_COL).get(),
    db().collection(CHUNKS_COL).get(),
    db().collection(META_COL).doc('graph').get(),
    db().collection(META_COL).doc('audit').get(),
  ]);

  const chunkGens = new Map<string, string>();
  const catalog: RagBookRecord[] = booksSnap.docs.map((d: any) => {
    const { chunkGen, ...book } = d.data();
    if (chunkGen) chunkGens.set(book.bookId, String(chunkGen));
    return book as RagBookRecord;
  });
  catalog.sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));

  const shardsByBook = new Map<string, Array<{ part: number; data: string }>>();
  for (const d of chunksSnap.docs) {
    const v = d.data();
    // Ignora blocos de uma gravação interrompida ou já substituída.
    if ((v.gen || '') !== (chunkGens.get(v.bookId) || '')) continue;
    if (!shardsByBook.has(v.bookId)) shardsByBook.set(v.bookId, []);
    shardsByBook.get(v.bookId)!.push({ part: Number(v.part), data: String(v.data) });
  }
  const chunks = new Map<string, RagChunk[]>();
  for (const [bookId, parts] of shardsByBook) {
    parts.sort((a, b) => a.part - b.part);
    const list: RagChunk[] = [];
    for (const p of parts) {
      for (const c of JSON.parse(p.data) as CompactChunk[]) list.push(fromCompact(c));
    }
    chunks.set(bookId, list);
  }

  mem.catalog = catalog;
  mem.chunks = chunks;
  mem.chunkGens = chunkGens;
  mem.graph = graphSnap.exists && graphSnap.data()?.json ? JSON.parse(graphSnap.data().json) : emptyGraph();
  mem.audit = auditSnap.exists && Array.isArray(auditSnap.data()?.history) ? auditSnap.data().history : [];
  mem.revision = revision;
  mem.loaded = true;
  mem.dirtyBooks.clear();
  mem.dirtyChunks.clear();
  mem.deletedBooks.clear();
  mem.dirtyGraph = false;
  mem.dirtyAudit = false;
}

/** Carrega o cérebro do Firestore (uma vez por instância, e de novo quando outra instância gravar). */
export async function ragReady(): Promise<void> {
  if (ragBackend() !== 'firestore') return;
  if (!loadingPromise) {
    loadingPromise = loadFromFirestore().finally(() => {
      loadingPromise = null;
    });
  }
  await loadingPromise;
}

async function deleteChunkDocs(bookId: string, keepGen?: string): Promise<void> {
  const snap = await db().collection(CHUNKS_COL).where('bookId', '==', bookId).get();
  let batch = db().batch();
  let n = 0;
  for (const d of snap.docs) {
    if (keepGen && d.data().gen === keepGen) continue;
    batch.delete(d.ref);
    if (++n % 400 === 0) {
      await batch.commit();
      batch = db().batch();
    }
  }
  if (n % 400 !== 0) await batch.commit();
}

/** Grava no Firestore tudo o que mudou desde o último ragReady/ragFlush. */
export async function ragFlush(): Promise<void> {
  if (ragBackend() !== 'firestore') return;
  const anything =
    mem.dirtyBooks.size || mem.dirtyChunks.size || mem.deletedBooks.size || mem.dirtyGraph || mem.dirtyAudit;
  if (!anything) return;

  for (const bookId of mem.deletedBooks) {
    await db().collection(BOOKS_COL).doc(bookId).delete();
    await deleteChunkDocs(bookId);
  }

  const newGens = new Map<string, string>();
  for (const bookId of mem.dirtyChunks) {
    if (mem.deletedBooks.has(bookId)) continue;
    const shards = shardChunks(mem.chunks.get(bookId) || []);
    // Grava a versão nova ao lado da antiga. A antiga só é apagada depois que a
    // ficha passa a apontar para a nova: uma queda no meio nunca perde a obra.
    const gen = crypto.randomUUID().slice(0, 8);
    for (let i = 0; i < shards.length; i++) {
      const id = `${bookId}__${gen}__${String(i).padStart(3, '0')}`;
      await db().collection(CHUNKS_COL).doc(id).set({ bookId, gen, part: i, data: shards[i], updatedAt: new Date().toISOString() });
    }
    newGens.set(bookId, gen);
  }

  for (const bookId of new Set([...mem.dirtyBooks, ...newGens.keys()])) {
    if (mem.deletedBooks.has(bookId)) continue;
    const book = mem.catalog.find((b) => b.bookId === bookId);
    if (!book) continue;
    const chunkGen = newGens.get(bookId) || mem.chunkGens.get(bookId);
    await db().collection(BOOKS_COL).doc(bookId).set(JSON.parse(JSON.stringify({ ...book, chunkGen })));
    if (newGens.has(bookId)) {
      mem.chunkGens.set(bookId, newGens.get(bookId)!);
      await deleteChunkDocs(bookId, chunkGen);
    }
  }

  if (mem.dirtyGraph) {
    let json = JSON.stringify(mem.graph);
    if (json.length > 900_000) {
      const g = { ...mem.graph, crossReferences: mem.graph.crossReferences.slice(0, 1500) };
      json = JSON.stringify(g);
    }
    await db().collection(META_COL).doc('graph').set({ json, updatedAt: new Date().toISOString() });
  }
  if (mem.dirtyAudit) {
    await db().collection(META_COL).doc('audit').set({ history: mem.audit.slice(0, 50) });
  }

  const next = (await readRevision()) + 1;
  await db().collection(META_COL).doc('state').set({ revision: next, updatedAt: new Date().toISOString() });
  mem.revision = next;
  mem.dirtyBooks.clear();
  mem.dirtyChunks.clear();
  mem.deletedBooks.clear();
  mem.dirtyGraph = false;
  mem.dirtyAudit = false;
}

// ───────────────────────── API síncrona usada pelo ragService ─────────────────────────

export function storeLoadCatalog(): RagBookRecord[] {
  if (ragBackend() === 'firestore') return mem.catalog.slice();
  ensureDirectories();
  return readJsonSafe<RagBookRecord[]>(CATALOG_PATH, []);
}

export function storeSaveCatalog(catalog: RagBookRecord[]): void {
  if (ragBackend() === 'firestore') {
    const before = new Map(mem.catalog.map((b) => [b.bookId, JSON.stringify(b)]));
    const now = new Set(catalog.map((b) => b.bookId));
    for (const b of catalog) {
      if (before.get(b.bookId) !== JSON.stringify(b)) mem.dirtyBooks.add(b.bookId);
    }
    for (const id of before.keys()) if (!now.has(id)) mem.deletedBooks.add(id);
    mem.catalog = catalog.slice();
    return;
  }
  writeJsonAtomic(CATALOG_PATH, catalog);
}

export function storeLoadGraph(): RagConceptGraph {
  if (ragBackend() === 'firestore') return mem.graph;
  ensureDirectories();
  return readJsonSafe<RagConceptGraph>(GRAPH_PATH, emptyGraph());
}

export function storeSaveGraph(graph: RagConceptGraph): void {
  if (ragBackend() === 'firestore') {
    mem.graph = graph;
    mem.dirtyGraph = true;
    return;
  }
  writeJsonAtomic(GRAPH_PATH, graph);
}

export function storeLoadChunks(bookId: string): RagChunk[] {
  if (!SAFE_ID_REGEX.test(bookId)) throw new Error(`Identificador de livro inválido: ${bookId}`);
  if (ragBackend() === 'firestore') return mem.chunks.get(bookId) || [];
  return readJsonSafe<RagChunk[]>(resolveChunkFile(bookId), []);
}

export function storeSaveChunks(bookId: string, chunks: RagChunk[]): void {
  if (!SAFE_ID_REGEX.test(bookId)) throw new Error(`Identificador de livro inválido: ${bookId}`);
  if (ragBackend() === 'firestore') {
    mem.chunks.set(bookId, chunks);
    mem.dirtyChunks.add(bookId);
    mem.deletedBooks.delete(bookId);
    return;
  }
  writeJsonAtomic(resolveChunkFile(bookId), chunks);
}

export function storeDeleteChunks(bookId: string): void {
  if (ragBackend() === 'firestore') {
    mem.chunks.delete(bookId);
    mem.deletedBooks.add(bookId);
    return;
  }
  try {
    const filePath = resolveChunkFile(bookId);
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
  } catch (err) {
    logger.warn('Failed to remove chunk file during deleteBook', { bookId, error: String(err) });
  }
}

export function storeLoadAudit(): AuditHistoryEntry[] {
  if (ragBackend() === 'firestore') return mem.audit.slice();
  return readJsonSafe<AuditHistoryEntry[]>(AUDIT_LOG_PATH, []);
}

export function storeSaveAudit(history: AuditHistoryEntry[]): void {
  if (ragBackend() === 'firestore') {
    mem.audit = history.slice(0, 50);
    mem.dirtyAudit = true;
    return;
  }
  writeJsonAtomic(AUDIT_LOG_PATH, history.slice(0, 50));
}
