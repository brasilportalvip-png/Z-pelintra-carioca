/** Tudo que saiu na mesa, pelo nome: é o que o site procura no livro e escreve na resposta. */
import type { OracleRawResult } from '../src/types/spiritual.js';

export interface Peca { titulo: string; nomes: string[] }

const plano = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

const NOMES_DOS_BUZIOS = ['Òpìrà', 'Okanran', 'Ejioko', 'Etaogundá', 'Irossun', 'Oxé', 'Obará', 'Odi', 'Ejionilé', 'Ossá', 'Ofun', 'Owarin', 'Ejilaxeborá', 'Ejiologbon', 'Iká', 'Obeogundá', 'Aláfia'];
const OUTROS_NOMES: Record<string, string[]> = {
  'a sacerdotisa': ['A Papisa'], 'o hierofante': ['O Papa', 'O Sumo Sacerdote'], 'os enamorados': ['Os Namorados', 'O Enamorado', 'Os Amantes'], 'o eremita': ['O Ermitão'],
  'a torre': ['A Casa de Deus'], 'a serpente': ['A Cobra'], 'o cao': ['O Cachorro'], 'os ratos': ['O Rato'], kether: ['Keter'], chokmah: ['Chokhmah'], tiphareth: ['Tiferet'], malkuth: ['Malkhut'], 'os caminhos': ['O Caminho'],
};
const carta = (casa: string, nome: string): Peca => ({ titulo: `${casa}: ${nome}`, nomes: [nome, ...(OUTROS_NOMES[plano(nome)] || []), ...(/^pajem /i.test(nome) ? [nome.replace(/^pajem/i, 'Valete')] : [])] });

/** Tudo que saiu na mesa e precisa aparecer na leitura. */
export function pecasDaMesa(raw: OracleRawResult): Peca[] {
  const p: Peca[] = [];
  for (const c of raw.tarotSpread || []) if (c.card?.name) p.push(carta((raw.tarotSpread!.length > 1 && c.label) || 'Carta', c.card.name));
  for (const c of raw.baralhoCigano?.cards || []) if (c.card?.name) p.push(carta('Carta', c.card.name));
  for (const c of raw.baralhoTradicional?.cards || []) if (c.card?.name) p.push(carta('Carta', c.card.name));
  for (const [casa, b] of [['Primeira caída', raw.buzios], ['Segunda caída', raw.buziosSegundaCaida]] as const) {
    if (b) p.push({ titulo: `${casa}: ${NOMES_DOS_BUZIOS[b.openCount]} (${b.oduName}), com ${b.openCount} búzios abertos`, nomes: [b.oduName, NOMES_DOS_BUZIOS[b.openCount]] });
  }
  if (raw.ifa) p.push({ titulo: `Odù ${raw.ifa.name}`, nomes: [raw.ifa.name] });
  for (const { letter } of raw.letras || []) p.push({ titulo: `Letra ${letter.name}`, nomes: [letter.name] });
  if (raw.anjos) p.push({ titulo: `Anjo da guarda: ${raw.anjos.guardiao.name}`, nomes: [raw.anjos.guardiao.name, `Gênio: ${raw.anjos.guardiao.number}`] }, { titulo: `Anjo mensageiro: ${raw.anjos.mensageiro.name}`, nomes: [raw.anjos.mensageiro.name, `Gênio: ${raw.anjos.mensageiro.number}`] });
  if (raw.daimon) p.push({ titulo: raw.daimon.name, nomes: [raw.daimon.name, `Nº: ${raw.daimon.number}`] }, { titulo: `Anjo ${raw.daimon.balancingAngel.name}`, nomes: [raw.daimon.balancingAngel.name, `Gênio: ${raw.daimon.balancingAngel.number}`] });
  if (raw.moedas?.hexagram) {
    const { hexagram: h, second, changing } = raw.moedas;
    const nome = (x: any) => [String(x.name).replace(/\s*\(.*$/, ''), `hexagrama ${x.number}`];
    p.push({ titulo: `Hexagrama ${h.number}: ${h.name}`, nomes: nome(h) });
    if (changing?.length) p.push({ titulo: `Linhas em mutação: ${changing.join(', ')}`, nomes: ['linha', 'linhas'] });
    if (second) p.push({ titulo: `Caminha para ${second.number}: ${second.name}`, nomes: nome(second) });
  }
  if (raw.dados?.dice) p.push({ titulo: `Dados: ${raw.dados.dice.join(', ')}, soma ${raw.dados.total}`, nomes: [`soma ${raw.dados.total}`, `soma dá ${raw.dados.total}`, String(raw.dados.total)] });
  if (raw.numerology) {
    const n = raw.numerology;
    p.push(
      { titulo: `Caminho de vida: ${n.lifePathNumber}`, nomes: ['Caminho de Vida', 'Destino'] },
      { titulo: `Expressão: ${n.expressionNumber}`, nomes: ['Expressão'] },
      { titulo: `Alma: ${n.soulUrgeNumber}`, nomes: ['Alma', 'Motivação'] },
      { titulo: `Ano pessoal: ${n.personalYear}`, nomes: ['Ano pessoal'] },
      { titulo: `Lições cármicas: ${n.karmicLessons?.join(', ') || 'nenhuma'}`, nomes: ['lição', 'lições'] },
    );
  }
  if (raw.cabala?.sephirahName) {
    const s = String(raw.cabala.sephirahName).replace(/\s*\(.*$/, '');
    p.push({ titulo: `Sefirá ${s}`, nomes: [s, ...(OUTROS_NOMES[plano(s)] || [])] });
    if (raw.cabala.guardianAngel?.name) p.push({ titulo: `Anjo ${raw.cabala.guardianAngel.name}`, nomes: [raw.cabala.guardianAngel.name, `Gênio: ${raw.cabala.guardianAngel.number}`] });
  }
  if (raw.astrology?.sunSign) p.push({ titulo: `Sol em ${raw.astrology.sunSign}`, nomes: [raw.astrology.sunSign] });
  if (raw.ceu) p.push({ titulo: raw.ceu.phase, nomes: [raw.ceu.phase] }, { titulo: `Lua em ${raw.ceu.moonSign}`, nomes: [raw.ceu.moonSign] });
  return p;
}
