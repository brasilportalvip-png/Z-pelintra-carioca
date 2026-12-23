import { afterEach, describe, expect, it, vi } from 'vitest';
import * as rag from '../serverlib/services/ragCloud.js';
import { fakeFirestore } from './helpers/fakeFirestore.js';
import handler from '../api/rag.js';
import { assembleSpiritualAIContext } from '../serverlib/services/spiritualProfileService.js';

const livro = (paginas: number, frases = 12) =>
  Array.from({ length: paginas }, (_, i) =>
    `[Página ${i + 1}]\nmarcador${i + 1}x encruzilhada. ` + 'Seu Zé caminha pela Lapa com chapéu e axé. '.repeat(frases)
  ).join('\n\n');

afterEach(() => {
  rag.__useCloudForTests(null);
  vi.unstubAllEnvs();
});

describe('Correções críticas do Cérebro', () => {
  it.each([1, 12, 60])('cita a página certa (%i frases por página)', async (frases) => {
    rag.__useCloudForTests(fakeFirestore());
    const { processed: [book] } = await rag.cloudIngest([{ title: 'Paginas', tradition: 'Umbanda', content: livro(40, frases) }]);
    const { chunks } = (await rag.cloudBook(book.bookId, 9999))!;
    for (let p = 1; p <= 40; p++) {
      const c = chunks.find((x) => x.text.includes(`marcador${p}x`))!;
      expect(c.pageStart!).toBeLessThanOrEqual(p);
      expect(c.pageEnd!).toBeGreaterThanOrEqual(p);
      expect(c.pageEnd! - c.pageStart!).toBeLessThanOrEqual(Math.ceil(1900 / (frases * 40)));
    }
  });

  it('usuário comum não baixa livros nem backup; administrador sim', async () => {
    vi.stubEnv('VERCEL_ENV', 'production');
    rag.__useCloudForTests(fakeFirestore());
    const { processed: [book] } = await rag.cloudIngest([{ title: 'Reservado', tradition: 'Umbanda', content: livro(5) }]);
    const call = async (query: any, uid: string) => {
      let code = 0;
      const res: any = { setHeader() {}, status(c: number) { code = c; return this; }, json() { return this; } };
      await handler({ method: 'GET', query, headers: { authorization: `Bearer test_token_${uid}` } } as any, res);
      return code;
    };
    for (const q of [{ action: 'export', bookId: book.bookId }, { action: 'book', bookId: book.bookId }, { action: 'graph' }, { action: 'audit' }]) {
      expect(await call(q, 'comum'), q.action).toBe(403);
      expect(await call(q, 'admin1'), q.action).toBe(200);
    }
    expect(await call({ action: 'catalog' }, 'comum')).toBe(403);
    expect(await call({ action: 'status' }, 'comum')).toBe(403);
    expect(await call({ action: 'catalog' }, 'admin1')).toBe(200);
  });

  it('o contexto enviado à IA do Zé não cita Maria Padilha', async () => {
    const user: any = { uid: 'persona1', fullName: 'Ana', email: 'a@a.com', birthDate: '1990-05-15', birthTime: null, credits: 10, role: 'user' };
    const { systemContext } = await assembleSpiritualAIContext({ user, question: 'Meus caminhos?', rawOracleResult: {} } as any);
    expect(systemContext).not.toMatch(/padilha/i);
  });
});
