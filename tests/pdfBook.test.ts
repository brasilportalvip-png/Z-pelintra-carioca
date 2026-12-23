import { describe, expect, it, vi } from 'vitest';
import { buildPdfBook, itemsToLines, partTitles, type PdfLine, type PdfPage } from '../src/utils/pdfBook.js';
import { parseDescription } from '../serverlib/services/ragDescribeService.js';
import handler from '../api/rag.js';

const line = (y: number, text: string, size = 10, x = 60): PdfLine => ({ y, size, segments: [{ x, end: x + text.length * size * 0.5, text }] });
const row = (y: number, ...cells: Array<[number, string]>): PdfLine => ({ y, size: 10, segments: cells.map(([x, text]) => ({ x, end: x + text.length * 4, text })) });
const page = (n: number, ...lines: PdfLine[]): PdfPage => ({ height: 800, lines: [line(20, 'Meu Livro'), ...lines, line(780, `— ${n} —`)] });
const filler = (n: number) => line(700, `Texto comum da folha ${n} que fala de caridade e de fé com calma.`);

describe('Leitura de PDF', () => {
  it('separa partes, capítulos e páginas e tira cabeçalho, rodapé e sumário', () => {
    const toc: PdfPage = { height: 800, lines: Array.from({ length: 8 }, (_, i) => line(100 + i * 14, `Capítulo ${i} . . . . . . . . ${i + 2}`)) };
    const book = buildPdfBook([
      toc,
      page(1, line(100, 'Parte I — Ifá', 25), filler(1)),
      page(2, line(100, 'O começo', 14), line(130, 'Era uma vez um homem', 10), line(143, 'que andava pela Lapa.', 10), filler(2)),
      page(3, line(100, 'A seção', 12), filler(3)),
      page(4, line(100, 'Parte II — Orixás', 25), filler(4)),
    ]);
    expect(book.parts.map((p) => p.heading)).toEqual(['Parte I — Ifá', 'Parte II — Orixás']);
    expect(book.parts[0].content).toContain('[Página 2]\n\n# O começo\n\nEra uma vez um homem que andava pela Lapa.');
    expect(book.parts[0].content).toContain('## A seção');
    expect(book.parts[1].content).toContain('[Página 4]');
    expect(book.parts.map((p) => p.content).join()).not.toMatch(/Meu Livro|— \d —|\. \. \./);
    expect(partTitles('Livro', book.parts)).toEqual(['Livro — Parte I — Ifá', 'Livro — Parte II — Orixás']);
  });

  it('usa o próprio livro para decidir o hífen no fim da linha', () => {
    const { parts } = buildPdfBook([1, 2, 3].map((n) => page(n,
      line(100, 'O livre-arbítrio guia o caminho de cada um.'),
      line(200, 'Cada pessoa tem livre-'), line(213, 'arbítrio e segue seu cami-'), line(226, 'nho.'), filler(n))));
    expect(parts[0].content).toContain('Cada pessoa tem livre-arbítrio e segue seu caminho.');
  });

  it('monta tabelas linha por linha', () => {
    const { parts } = buildPdfBook([page(1,
      row(100, [60, 'Sonho'], [250, 'Significado']), row(114, [60, 'água'], [250, 'emoção que corre']), row(127, [250, 'e se renova']), row(141, [60, 'fogo'], [250, 'força']), filler(1))]);
    expect(parts[0].content).toContain('água — emoção que corre e se renova');
    expect(parts[0].content).toContain('fogo — força');
  });

  it('lê página em duas colunas na ordem certa', () => {
    const E = 'esquerda texto corrido bem comprido aqui';
    const lines = Array.from({ length: 25 }, (_, i) => row(100 + i * 13, [60, `${E} ${i}`], [320, `direita texto corrido bem comprido aqui ${i}`]));
    const text = buildPdfBook([{ height: 800, lines }]).parts[0].content;
    expect(text.indexOf(`${E} 24`)).toBeLessThan(text.indexOf('direita texto corrido bem comprido aqui 0'));
  });

  it('percebe PDF escaneado', () => {
    const book = buildPdfBook([1, 2, 3].map(() => ({ height: 800, lines: [] })));
    expect(book).toMatchObject({ pagesWithoutText: 3, parts: [] });
  });

  it('separa trechos distantes e junta os próximos', () => {
    const it0 = (str: string, x: number, width: number) => ({ str, width, transform: [10, 0, 0, 10, x, 700] });
    const [l] = itemsToLines([it0('Zé', 60, 12), it0('Pelintra', 75, 40), it0('Lapa', 300, 20)], 800);
    expect(l.segments.map((s) => s.text)).toEqual(['Zé Pelintra', 'Lapa']);
  });
});

describe('Ficha preenchida pela IA', () => {
  it('só aceita tradições da lista e completa o que faltar com null', () => {
    const d = parseDescription('```json\n{"title":" A  Obra ","author":5,"traditions":["Umbanda","Inventada"]}\n```', 3)!;
    expect(d).toEqual({ title: 'A Obra', author: '', edition: '', language: 'pt-BR', traditions: ['Umbanda', null, null] });
    expect(parseDescription('não sei', 1)).toBeNull();
  });

  it('só o administrador pode pedir a ficha', async () => {
    vi.stubEnv('VERCEL_ENV', 'production');
    let code = 0;
    const res: any = { setHeader() {}, status(c: number) { code = c; return this; }, json() { return this; } };
    await handler({ method: 'POST', query: { action: 'describe' }, body: {}, headers: { authorization: 'Bearer test_token_comum' } } as any, res);
    expect(code).toBe(403);
    vi.unstubAllEnvs();
  });
});
