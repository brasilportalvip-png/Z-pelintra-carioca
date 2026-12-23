import { afterEach, describe, expect, it, vi } from 'vitest';
import * as store from '../serverlib/services/ragStore.js';
import * as rag from '../serverlib/services/ragService.js';
import handler from '../api/rag.js';
import { assembleSpiritualAIContext } from '../serverlib/services/spiritualProfileService.js';

/** Firestore falso que pode "cair" depois de N gravações/exclusões. */
function fakeDb() {
  const cols = new Map<string, Map<string, string>>();
  const col = (n: string) => cols.get(n) || cols.set(n, new Map()).get(n)!;
  const st = { opsLeft: Infinity };
  const op = () => {
    if (st.opsLeft-- <= 0) throw new Error('queda simulada');
  };
  const ref = (n: string, id: string) => ({
    get: async () => ({ exists: col(n).has(id), data: () => JSON.parse(col(n).get(id)!) }),
    set: async (d: any) => { op(); col(n).set(id, JSON.stringify(d)); },
    delete: async () => { op(); col(n).delete(id); },
  });
  const snap = (n: string, f: (v: any) => boolean = () => true) => ({
    docs: [...col(n).entries()].map(([id, j]) => ({ id, data: () => JSON.parse(j), ref: ref(n, id) })).filter((d) => f(d.data())),
  });
  return {
    st, cols,
    collection: (n: string) => ({
      doc: (id: string) => ref(n, id),
      get: async () => snap(n),
      where: (k: string, _o: string, v: any) => ({ get: async () => snap(n, (x) => x[k] === v) }),
    }),
    batch: () => {
      const refs: any[] = [];
      return { delete: (r: any) => refs.push(r), commit: async () => { for (const r of refs) await r.delete(); } };
    },
  };
}

const livro = (paginas: number, frases = 12) =>
  Array.from({ length: paginas }, (_, i) =>
    `[Página ${i + 1}]\nmarcador${i + 1}x encruzilhada. ` + 'Seu Zé caminha pela Lapa com chapéu e axé. '.repeat(frases)
  ).join('\n\n');

afterEach(() => {
  store.__useFirestoreForTests(null);
  vi.unstubAllEnvs();
});

describe('Correções críticas do Cérebro', () => {
  it('queda em qualquer ponto da regravação nunca perde a obra', async () => {
    for (let ops = 0; ops <= 12; ops++) {
      const db = fakeDb();
      store.__useFirestoreForTests(db);
      await store.ragReady();
      const { book } = await rag.ingestBook({ title: 'Queda', tradition: 'Umbanda', content: livro(2500) });
      await store.ragFlush();
      expect(db.cols.get('rag_chunks')!.size).toBeGreaterThan(1);

      store.storeSaveChunks(book.bookId, rag.loadBookChunks(book.bookId));
      db.st.opsLeft = ops;
      await store.ragFlush().catch(() => {});
      db.st.opsLeft = Infinity;

      store.__useFirestoreForTests(db); // instância nova
      await store.ragReady();
      const ids = rag.loadBookChunks(book.bookId).map((c) => c.chunkId);
      expect(ids.length, `queda após ${ops} operações`).toBe(book.chunkCount);
      expect(new Set(ids).size).toBe(ids.length);
    }
  }, 60_000);

  it('continua lendo obras gravadas no formato anterior e as converte ao regravar', async () => {
    const db = fakeDb();
    store.__useFirestoreForTests(db);
    await store.ragReady();
    const { book } = await rag.ingestBook({ title: 'Antigo', tradition: 'Umbanda', content: livro(20) });
    await store.ragFlush();
    const chunks = db.cols.get('rag_chunks')!;
    const [[id, json]] = [...chunks.entries()];
    const { gen: _g, ...old } = JSON.parse(json);
    chunks.delete(id);
    chunks.set(`${book.bookId}__000`, JSON.stringify(old));
    const { chunkGen: _c, ...ficha } = JSON.parse(db.cols.get('rag_books')!.get(book.bookId)!);
    db.cols.get('rag_books')!.set(book.bookId, JSON.stringify(ficha));

    store.__useFirestoreForTests(db);
    await store.ragReady();
    expect(rag.loadBookChunks(book.bookId)).toHaveLength(book.chunkCount);
    store.storeSaveChunks(book.bookId, rag.loadBookChunks(book.bookId));
    await store.ragFlush();
    expect(chunks.has(`${book.bookId}__000`)).toBe(false);
    store.__useFirestoreForTests(db);
    await store.ragReady();
    expect(rag.loadBookChunks(book.bookId)).toHaveLength(book.chunkCount);
  });

  it.each([1, 12, 60])('cita a página certa (%i frases por página)', async (frases) => {
    store.__useFirestoreForTests(fakeDb());
    await store.ragReady();
    const { book } = await rag.ingestBook({ title: 'Paginas', tradition: 'Umbanda', content: livro(40, frases) });
    for (let p = 1; p <= 40; p++) {
      const c = rag.loadBookChunks(book.bookId).find((x) => x.text.includes(`marcador${p}x`))!;
      expect(c.pageStart!).toBeLessThanOrEqual(p);
      expect(c.pageEnd!).toBeGreaterThanOrEqual(p);
      expect(c.pageEnd! - c.pageStart!).toBeLessThanOrEqual(Math.ceil(1900 / (frases * 40)));
    }
  });

  it('usuário comum não baixa livros nem backup; administrador sim', async () => {
    vi.stubEnv('VERCEL_ENV', 'production');
    store.__useFirestoreForTests(fakeDb());
    await store.ragReady();
    const { book } = await rag.ingestBook({ title: 'Reservado', tradition: 'Umbanda', content: livro(5) });
    await store.ragFlush();
    const call = async (query: any, uid: string) => {
      let code = 0;
      const res: any = { setHeader() {}, status(c: number) { code = c; return this; }, json() { return this; } };
      await handler({ method: 'GET', query, headers: { authorization: `Bearer test_token_${uid}` } } as any, res);
      return code;
    };
    for (const q of [{ action: 'export' }, { action: 'book', bookId: book.bookId }, { action: 'graph' }, { action: 'audit' }]) {
      expect(await call(q, 'comum'), q.action).toBe(403);
      expect(await call(q, 'admin1'), q.action).toBe(200);
    }
    expect(await call({ action: 'catalog' }, 'comum')).toBe(200);
  });

  it('o contexto enviado à IA do Zé não cita Maria Padilha', async () => {
    const user: any = { uid: 'persona1', fullName: 'Ana', email: 'a@a.com', birthDate: '1990-05-15', birthTime: null, credits: 10, role: 'user' };
    const { systemContext } = await assembleSpiritualAIContext({ user, question: 'Meus caminhos?', rawOracleResult: {} } as any);
    expect(systemContext).not.toMatch(/padilha/i);
  });
});
