import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';

/**
 * Firestore falso em memória com o mínimo que o ragStore usa:
 * collection().doc().get/set/delete, collection().get(), where('campo','==',v).get(), batch().
 * Ele grava cópias em JSON, como o Firestore real (nada fica compartilhado por referência).
 */
function makeFakeFirestore() {
  const cols = new Map<string, Map<string, string>>();
  const col = (name: string) => {
    if (!cols.has(name)) cols.set(name, new Map());
    return cols.get(name)!;
  };
  const docRef = (name: string, id: string) => ({
    id,
    get: async () => ({ exists: col(name).has(id), data: () => (col(name).has(id) ? JSON.parse(col(name).get(id)!) : undefined) }),
    set: async (data: any) => {
      const json = JSON.stringify(data);
      if (Buffer.byteLength(json, 'utf8') > 1_048_576) throw new Error('documento passou de 1 MiB');
      col(name).set(id, json);
    },
    delete: async () => {
      col(name).delete(id);
    },
  });
  const snapOf = (name: string, filter?: (v: any) => boolean) => {
    const docs = [...col(name).entries()]
      .map(([id, json]) => ({ id, data: () => JSON.parse(json), ref: docRef(name, id) }))
      .filter((d) => !filter || filter(d.data()));
    return { docs, empty: docs.length === 0, size: docs.length };
  };
  const db = {
    cols,
    collection: (name: string) => ({
      doc: (id: string) => docRef(name, id),
      get: async () => snapOf(name),
      where: (field: string, _op: string, val: any) => ({ get: async () => snapOf(name, (v) => v[field] === val) }),
    }),
    batch: () => {
      const ops: Array<() => Promise<void>> = [];
      return {
        delete: (ref: any) => ops.push(() => ref.delete()),
        commit: async () => {
          for (const op of ops) await op();
        },
      };
    },
  };
  return db;
}

const BIG_TEXT = Array.from({ length: 60 }, (_, i) =>
  `# Capítulo ${i + 1}\n\nZé Pelintra, o malandro da Lapa, ensina sobre a encruzilhada, o axé e a caridade. ` +
  `Na lição ${i + 1}, Seu Zé fala do chapéu de palha, do terno branco, da gravata vermelha e da força de Exu. `.repeat(12)
).join('\n\n');

describe('Cérebro RAG — memória permanente no Firestore', () => {
  const fake = makeFakeFirestore();
  let store: typeof import('../serverlib/services/ragStore.js');
  let rag: typeof import('../serverlib/services/ragService.js');

  beforeAll(async () => {
    store = await import('../serverlib/services/ragStore.js');
    rag = await import('../serverlib/services/ragService.js');
    store.__useFirestoreForTests(fake);
  });

  afterAll(() => {
    store.__useFirestoreForTests(null);
  });

  it('guarda a obra no Firestore (e não no disco) e ela volta depois de um "novo deploy"', async () => {
    expect(store.ragBackend()).toBe('firestore');
    await store.ragReady();
    const { book } = await rag.ingestBook({ title: 'Zé Pelintra Carioca — teste', author: 'Flavio Costa', tradition: 'Umbanda', content: BIG_TEXT });
    await store.ragFlush();

    expect(fake.cols.get('rag_books')?.has(book.bookId)).toBe(true);
    const shards = [...(fake.cols.get('rag_chunks')?.keys() || [])].filter((k) => k.startsWith(book.bookId));
    expect(shards.length).toBeGreaterThan(0);
    expect(fake.cols.get('rag_meta')?.has('state')).toBe(true);

    // Simula uma instância nova da Vercel: cache zerado, lê tudo do Firestore.
    store.__useFirestoreForTests(fake);
    await store.ragReady();
    const catalog = rag.loadCatalog();
    expect(catalog.map((b) => b.bookId)).toContain(book.bookId);
    const chunks = rag.loadBookChunks(book.bookId);
    expect(chunks.length).toBe(book.chunkCount);
    expect(chunks[0].normalizedTerms.length).toBeGreaterThan(0);

    const res = await rag.deepQuery({ query: 'gravata vermelha do Zé Pelintra', limit: 3 });
    expect(res.hits.length).toBeGreaterThan(0);
    expect(res.hits[0].bookTitle).toBe('Zé Pelintra Carioca — teste');
  });

  it('não duplica a mesma obra enviada duas vezes', async () => {
    await store.ragReady();
    const before = rag.loadCatalog().length;
    const again = await rag.ingestBook({ title: 'Zé Pelintra Carioca — teste', author: 'Flavio Costa', tradition: 'Umbanda', content: BIG_TEXT });
    await store.ragFlush();
    expect(again.isDuplicate).toBe(true);
    expect(rag.loadCatalog().length).toBe(before);
  });

  it('gera embeddings em rodadas, guarda compactos e continua de onde parou', async () => {
    const genai = await import('../serverlib/services/geminiService.js');
    const fakeAi = {
      models: {
        embedContent: vi.fn(async ({ contents }: { contents: string[] }) => ({
          embeddings: contents.map((t) => ({ values: Array.from({ length: 768 }, (_, i) => Math.sin(i + t.length)) })),
        })),
      },
    };
    const spy = vi.spyOn(genai, 'getGeminiClient').mockReturnValue(fakeAi as any);

    await store.ragReady();
    const first = await rag.embedPendingChunks(5);
    await store.ragFlush();
    expect(first.processed).toBe(5);
    expect(first.remaining).toBe(first.totalChunks - 5);

    // instância nova: os 5 embeddings continuam lá
    store.__useFirestoreForTests(fake);
    await store.ragReady();
    const second = await rag.embedPendingChunks(400);
    await store.ragFlush();
    expect(second.remaining).toBe(0);
    expect(second.embeddedChunks).toBe(second.totalChunks);

    store.__useFirestoreForTests(fake);
    await store.ragReady();
    const [book] = rag.loadCatalog();
    expect(book.embeddedChunks).toBe(book.chunkCount);
    const emb = rag.loadBookChunks(book.bookId)[0].embedding!;
    expect(emb).toHaveLength(768);
    spy.mockRestore();
  });

  it('apagar uma obra remove a ficha e todos os fragmentos do Firestore', async () => {
    await store.ragReady();
    const [book] = rag.loadCatalog();
    expect(rag.deleteBook(book.bookId)).toBe(true);
    await store.ragFlush();
    expect(fake.cols.get('rag_books')?.has(book.bookId)).toBe(false);
    expect([...(fake.cols.get('rag_chunks')?.keys() || [])].some((k) => k.startsWith(book.bookId))).toBe(false);
  });

  it('embedding compacto (int8) preserva a direção do vetor', () => {
    const v = Array.from({ length: 768 }, (_, i) => Math.cos(i / 7) * 0.3);
    const back = store.unpackEmbedding(store.packEmbedding(v));
    let dot = 0, na = 0, nb = 0;
    for (let i = 0; i < v.length; i++) { dot += v[i] * back[i]; na += v[i] ** 2; nb += back[i] ** 2; }
    expect(dot / Math.sqrt(na * nb)).toBeGreaterThan(0.999);
  });
});
