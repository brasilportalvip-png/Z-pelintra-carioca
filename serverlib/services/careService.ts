/**
 * Cuidado com quem está em sofrimento grave: não sorteia carta, não cobra e
 * não busca nada nos livros. A resposta é fixa para nunca depender da IA.
 */
const normalize = (t: string) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

const CRISIS = [
  /\bsuicid/,
  /\b(me|mim) (matar|enforcar|mutilar|cortar toda|cortar todo)\b/,
  /\bme mato\b/,
  /\b(tirar|acabar com|dar fim (a|na)|por fim (a|na)|encerrar) (a )?minha (propria )?vida\b/,
  /\b(quero|queria|vou|vontade de|penso em|pensando em|preferia) morrer\b(?! de (rir|amor|saudade|vergonha|fome|calor|frio|raiva))/,
  /\bnao (quero|aguento|consigo) mais viver\b/,
  /\b(quero|queria) (sumir|desaparecer) (deste|desse|do) mundo\b/,
  /\b(automutila|autoexterm)/,
];

export function isCrisisMessage(message: string | undefined): boolean {
  const text = normalize(message || '');
  return CRISIS.some((rx) => rx.test(text));
}

export const CRISIS_REPLY = [
  'Agora eu deixo as cartas de lado, porque você importa mais do que qualquer jogo. Sinto muito que esteja doendo tanto.',
  'Você está pensando em tirar a própria vida? Se estiver, não fique só com isso. Chame agora alguém de confiança para ficar com você e se afaste de qualquer coisa que possa usar para se machucar.',
  'O CVV atende de graça, 24 horas, pelo telefone 188 e pelo site cvv.org.br. Se houver perigo agora, ligue 192 (SAMU) ou vá ao pronto-socorro mais próximo.',
  'Tem alguém perto de você neste momento? Esta conversa não gastou seus créditos.',
].join('\n\n');

/** Trechos que não devem ir para uma consulta: suicídio e previsão de morte. A carta O Enforcado pode. */
export function isSensitivePassage(hit: { chapter: string; section: string; excerpt: string }): boolean {
  return /suicid|\bse mat(ar|ou)\b|\benforc(ar|ou|amento)\b|tir(ar|ou) a propria vida|\b(pode|podera|vai|deve) morrer\b/.test(normalize(`${hit.chapter} ${hit.section} ${hit.excerpt}`));
}
