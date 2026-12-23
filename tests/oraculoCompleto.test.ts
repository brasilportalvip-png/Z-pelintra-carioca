import { describe, expect, it, vi, beforeEach } from 'vitest';
import { oracleBookQuestions } from '../serverlib/services/bookContextService.js';

const h = vi.hoisted(() => ({ respostas: [] as any[], pedidos: [] as any[] }));
vi.mock('@google/genai', () => ({
  GoogleGenAI: class { models = { generateContent: async (r: any) => { h.pedidos.push(r); return h.respostas.shift(); } }; },
}));

const carta = (name: string) => ({ card: { name } });
describe('Nenhum oráculo sai incompleto', () => {
  it('na consulta completa nenhum jogo fica sem o livro, nem os dados e os capítulos de apoio', () => {
    const q = oracleBookQuestions({
      tarotSpread: ['O Sol', 'A Lua', 'O Mundo'].map(carta),
      buzios: { openCount: 7, oduName: 'Òdí' },
      baralhoCigano: { cards: ['O Sol', 'O Caixão', 'O Coração'].map(carta) },
      baralhoTradicional: { cards: ['Rei de Copas', 'Ás de Ouros', '7 de Paus'].map(carta) },
      numerology: { lifePathNumber: 7 },
      cabala: { sephirahName: 'Hod', guardianAngel: { number: 63, name: 'Anauel' } },
      astrology: { sunSign: 'Aquário' }, moedas: {}, dados: {},
    } as any, 'e o trabalho?');
    const tudo = q.map((x) => x.query).join('\n');
    for (const parte of ['três moedas', 'oráculo dos dados', 'mapa numerológico', 'oração ao anjo', 'Os planetas', 'e o trabalho?']) expect(tudo).toContain(parte);
  });
  it('búzios levam o Méjì que o livro liga à caída, e nada onde as linhagens variam', () => {
    const meji = (openCount: number) => oracleBookQuestions({ buzios: { openCount, oduName: 'x' } } as any, '').filter((x) => x.wholeChapter).map((x) => x.names![0]);
    expect(meji(7)).toEqual(['Òdí Méjì']);
    expect(meji(8)).toEqual(['Èjì Ogbè']);
    for (const n of [2, 12, 13, 15, 16]) expect(meji(n)).toEqual([]);
  });
  describe('texto cortado', () => {
    beforeEach(() => { h.respostas = []; h.pedidos = []; process.env.GEMINI_API_KEY = 'chave-de-teste'; });
    it('não é entregue: tenta de novo com mais espaço', async () => {
      const { executeGeminiWithFallback } = await import('../serverlib/services/geminiService.js');
      h.respostas = [
        { text: 'Metade da leitu', candidates: [{ finishReason: 'MAX_TOKENS' }] },
        { text: 'Leitura inteira.', candidates: [{ finishReason: 'STOP' }] },
      ];
      const r = await executeGeminiWithFallback({ systemInstruction: 's', userPrompt: 'p', maxTokens: 2000 } as any);
      expect(r.text).toBe('Leitura inteira.');
      expect(h.pedidos[1].config.maxOutputTokens).toBeGreaterThan(h.pedidos[0].config.maxOutputTokens);
    });
  });
});
