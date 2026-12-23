/** Lê a resposta (texto com **negrito**, listas e títulos, ou HTML simples) sem nunca executar HTML. */
export interface TextPart { text: string; style?: 'bold' | 'italic' }
export interface TextBlock { kind: 'heading' | 'item' | 'paragraph'; parts: TextPart[] }

const TITLE_EMOJI = /^(🎩|🃏|🐚|📿|🌕|📜|👼|🔥|🔢|🌌|🌙|🌹|♠️|🪙|🎲|✨|👑)/u;

export function splitInline(text: string): TextPart[] {
  const parts: TextPart[] = [];
  const push = (t: string, style?: TextPart['style']) => { if (t) parts.push(style ? { text: t, style } : { text: t }); };
  let last = 0;
  for (const m of text.matchAll(/\*\*(?=\S)(.+?)(?<=\S)\*\*|(?<![*\w])\*(?=[^\s*])([^*\n]+?)(?<=[^\s*])\*(?![*\w])/g)) {
    push(text.slice(last, m.index).replace(/\*\*/g, ''));
    if (m[1]) push(m[1].replace(/\*/g, ''), 'bold');
    else push(m[2], 'italic');
    last = m.index! + m[0].length;
  }
  push(text.slice(last).replace(/\*\*/g, ''));
  return parts;
}

const decode = (t: string) =>
  t.replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&amp;/g, '&');

export function parseReading(content: string): TextBlock[] {
  return String(content || '')
    .replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<h[1-6][^>]*>/gi, '\n### ')
    .replace(/<li[^>]*>/gi, '\n- ')
    .replace(/<\/(p|div|li|ul|ol|h[1-6])>/gi, '\n')
    .replace(/<\/?(strong|b)>/gi, '**')
    .replace(/<\/?(em|i)>/gi, '')
    .replace(/<\/?[a-z][^>]*>/gi, '')
    .split(/\n+/)
    .map((line) => decode(line).trim())
    .filter((line) => line && !/^([-*_]\s*){3,}$/.test(line))
    .map((line): TextBlock => {
      const plain = line.replace(/\*\*/g, '');
      if (/^#{1,6}\s/.test(line) || (TITLE_EMOJI.test(plain) && plain.length <= 90)) {
        return { kind: 'heading', parts: [{ text: plain.replace(/^#+\s*/, '').trim() }] };
      }
      const item = /^(?:[-•]|\*(?!\*))\s+(.*)$/.exec(line);
      return item ? { kind: 'item', parts: splitInline(item[1]) } : { kind: 'paragraph', parts: splitInline(line) };
    })
    .filter((b) => b.parts.some((p) => p.text.trim()));
}

const escapeHtml = (t: string) =>
  t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#039;');

/** HTML seguro para o PDF: só as marcas criadas aqui; o texto vai todo escapado. */
export function readingToPrintHtml(content: string): string {
  return parseReading(content).map((b) => {
    const inner = b.parts
      .map((p) => (p.style === 'bold' ? `<strong>${escapeHtml(p.text)}</strong>` : p.style === 'italic' ? `<em>${escapeHtml(p.text)}</em>` : escapeHtml(p.text)))
      .join('');
    return b.kind === 'heading' ? `<h3>${inner}</h3>` : b.kind === 'item' ? `<p class="item">• ${inner}</p>` : `<p>${inner}</p>`;
  }).join('\n');
}

/** Data de nascimento como a pessoa lê: 02/02/1983. */
export function formatBirthDate(iso?: string | null): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
  return m ? `${m[3]}/${m[2]}/${m[1]}` : iso || '';
}
