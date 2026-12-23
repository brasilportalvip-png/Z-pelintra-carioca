import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as cloud from '../serverlib/services/ragCloud.js';
import * as gemini from '../serverlib/services/geminiService.js';
import handler from '../api/rag.js';
import { fakeFirestore } from './helpers/fakeFirestore.js';

const livro = (tema: string, paginas = 60) =>
  Array.from({ length: paginas }, (_, i) => `[Página ${i + 1}]\n# Capítulo ${i + 1}\n\nmarcador${i + 1}x ${tema}. ` + 'Seu Zé caminha pela Lapa com chapéu e axé. '.repeat(25)).join('\n\n');

/** "IA" de mentira: textos com as mesmas palavras ficam próximos. */
const vetor = (t: string) => {
  const v = Array(768).fill(0.001);
  for (const w of t.toLowerCase().match(/\p{L}{4,}/gu) || []) v[[...w].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 256, 7)] += 1;
  return v;
};
let falhaIa: any = null;
const ai = { models: { embedContent: vi.fn(async ({ contents }: any) => { if (falhaIa) throw falhaIa; return { embeddings: contents.map((t: string) => ({ values: vetor(t) })) }; }) } };

async function preparar() {
  for (let i = 0; i < 200; i++) {
    const s = await cloud.cloudPrepare();
    if (s.done || s.wait) return s;
  }
  throw new Error('não terminou');
}
const novaInstancia = (db: any) => cloud.__useCloudForTests(db);

let db: ReturnType<typeof fakeFirestore>;
beforeEach(() => {
  db = fakeFirestore();
  novaInstancia(db);
  falhaIa = null;
  vi.spyOn(gemini, 'getGeminiClient').mockReturnValue(ai as any);
});
afterEach(() => {
  vi.restoreAllMocks();
  cloud.__useCloudForTests(null);
});

describe('Cérebro econômico no Firestore', () => {
  it('guarda, prepara e encontra depois de uma instância nova', async () => {
    const r = await cloud.cloudIngest([
      { title: 'Livro A', author: 'Ana', tradition: 'Umbanda', content: livro('gravata vermelha') },
      { title: 'Livro B', tradition: 'Budismo', content: livro('nirvana sereno') },
    ]);
    expect(r.errors).toEqual([]);
    expect(await cloud.cloudPending()).toBe(true);
    expect((await preparar()).stage).toBe('pronto');
    novaInstancia(db);
    expect(await cloud.cloudPending()).toBe(false);
    const q = await cloud.cloudQuery({ query: 'marcador37x nirvana', limit: 5 });
    expect(q.retrievalMode).toBe('hybrid_bm25_vector');
    expect(q.hits[0]).toMatchObject({ bookTitle: 'Livro B', pageStart: 37, chapter: 'Capítulo 37' });
    const so = await cloud.cloudQuery({ query: 'marcador37x', traditions: ['Umbanda'], limit: 5 });
    expect(so.hits.every((h) => h.tradition === 'Umbanda')).toBe(true);
    expect((await cloud.cloudAudit()).errors).toEqual([]);
  });

  it('queda em qualquer gravação nunca perde nem duplica a obra', async () => {
    const content = livro('encruzilhada', 200);
    for (let ops = 0; ops < 14; ops++) {
      db = fakeFirestore();
      novaInstancia(db);
      db.st.opsLeft = ops;
      const r = await cloud.cloudIngest([{ title: 'Queda', tradition: 'Umbanda', content }]).catch(() => null);
      if (r && r.errors.length === 0) await preparar().catch(() => {});
      db.st.opsLeft = Infinity;
      novaInstancia(db);
      await cloud.cloudIngest([{ title: 'Queda', tradition: 'Umbanda', content }]);
      await preparar();
      novaInstancia(db);
      const [book] = await cloud.cloudCatalog();
      expect(await cloud.cloudCatalog()).toHaveLength(1);
      expect((await cloud.cloudBook(book.bookId, 9999))!.chunks).toHaveLength(book.chunkCount);
      const hits = (await cloud.cloudQuery({ query: 'marcador150x', limit: 5 })).hits;
      expect(hits[0].pageStart).toBe(150);
      expect(new Set(hits.map((h) => h.chunkId)).size).toBe(hits.length);
    }
  }, 60_000);

  it('converte o formato antigo sem precisar reenviar o livro', async () => {
    await cloud.cloudIngest([{ title: 'Antigo', tradition: 'Umbanda', content: livro('jurema') }]);
    const [book] = await cloud.cloudCatalog();
    const { chunks } = (await cloud.cloudBook(book.bookId, 9999))!;
    db = fakeFirestore();
    await db.collection('rag_books').doc(book.bookId).set({ ...JSON.parse(JSON.stringify(book)), chunkGen: 'abc' });
    const meio = Math.floor(chunks.length / 2);
    for (const [n, part] of [chunks.slice(0, meio), chunks.slice(meio)].entries()) {
      await db.collection('rag_chunks').doc(`${book.bookId}__abc__00${n}`).set({ bookId: book.bookId, gen: 'abc', part: n, data: JSON.stringify(part) });
    }
    await db.collection('rag_meta').doc('state').set({ revision: 9 });
    novaInstancia(db);
    expect((await cloud.cloudPrepare()).stage).toBe('converter');
    await preparar();
    expect(db.cols.get('rag_chunks')!.size).toBe(0);
    expect((await cloud.cloudQuery({ query: 'marcador12x jurema', limit: 3 })).hits[0].pageStart).toBe(12);
  });

  it('pausa quando o Gemini limita e continua de onde parou', async () => {
    await cloud.cloudIngest([{ title: 'Grande', tradition: 'Umbanda', content: livro('axé', 300) }]);
    await cloud.cloudPrepare();
    const um = await cloud.cloudPrepare();
    expect(um.embeddedChunks).toBe(200);
    falhaIa = Object.assign(new Error('RESOURCE_EXHAUSTED'), { status: 429 });
    expect(await cloud.cloudPrepare()).toMatchObject({ wait: true, embeddedChunks: 200 });
    // sem a IA, a busca por palavras continua funcionando
    expect((await cloud.cloudQuery({ query: 'marcador250x', limit: 3 })).hits[0].pageStart).toBe(250);
    falhaIa = null;
    const fim = await preparar();
    expect(fim).toMatchObject({ stage: 'pronto', embeddedChunks: fim.totalChunks });
  });

  it('não duplica, apaga tudo e reaproveita o índice', async () => {
    const item = { title: 'Um', tradition: 'Umbanda' as const, content: livro('caridade') };
    await cloud.cloudIngest([item]);
    expect((await cloud.cloudIngest([item])).duplicates).toHaveLength(1);
    for (let i = 0; i < 9; i++) {
      await cloud.cloudIngest([{ title: `Extra ${i}`, tradition: 'Budismo', content: livro(`tema${'abcdefghi'[i]}`, 10) }]);
      await preparar();
    }
    expect((db.cols.get('rag_meta')!.get('segments') as any).list.length).toBeLessThanOrEqual(6);
    expect((await cloud.cloudQuery({ query: 'temac', limit: 3 })).hits[0].bookTitle).toBe('Extra 2');
    for (const b of await cloud.cloudCatalog()) expect(await cloud.cloudDelete(b.bookId)).toBe(true);
    for (const c of ['rag_books', 'rag_packs', 'rag_vecs', 'rag_full']) expect(db.cols.get(c)!.size, c).toBe(0);
    expect((await cloud.cloudQuery({ query: 'caridade' })).hits).toEqual([]);
  }, 30_000);

  it('backup e restauração devolvem a mesma obra', async () => {
    await cloud.cloudIngest([{ title: 'Copia', author: 'Ana', tradition: 'Umbanda', content: livro('orixá') }]);
    const [book] = await cloud.cloudCatalog();
    const bundle = JSON.parse(JSON.stringify(await cloud.cloudExportBook(book.bookId)));
    novaInstancia(fakeFirestore());
    expect(await cloud.cloudImport(bundle)).toMatchObject({ importedBooks: 1 });
    expect(await cloud.cloudImport(bundle)).toMatchObject({ importedBooks: 0, skippedDuplicates: 1 });
    await preparar();
    expect((await cloud.cloudQuery({ query: 'marcador7x', limit: 2 })).hits[0]).toMatchObject({ pageStart: 7, author: 'Ana' });
  });

  it('explica a cota diária em português', async () => {
    db.st.opsLeft = 0;
    db.st.failWith = Object.assign(new Error("8 RESOURCE_EXHAUSTED: Quota exceeded for 'Free daily read units per project' of service 'firestore.googleapis.com'"), { code: 8 });
    let code = 0;
    let body: any;
    const res: any = { setHeader() {}, status(c: number) { code = c; return this; }, json(b: any) { body = b; return this; } };
    await handler({ method: 'POST', query: { action: 'ingest' }, body: { items: [{ title: 'Cota', tradition: 'Umbanda', content: livro('x', 3) }] }, headers: {} } as any, res);
    expect(code).toBe(503);
    expect(body.error).toContain('limite grátis de hoje');
  });
});
