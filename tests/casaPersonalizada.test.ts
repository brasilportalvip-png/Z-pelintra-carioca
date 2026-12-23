import fs from 'fs';
import path from 'path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AGRADO_CALLS, nextPopup, personalize, popupKind, ZE_POPUPS, type PopupQueue } from '../src/data/zePopups.js';
import { parseCommand, SITE_PAGES, siteGuideText, siteHelp } from '../src/data/siteGuide.js';
import { headFor, PAGE_SEO } from '../src/data/seo.js';
import { groupConversations } from '../src/components/ConversationsPanel.js';
import { LIVRO, LIVRO_PARTES } from '../src/data/livro.js';
import { GUIAS } from '../scripts/guias.js';
import { generateSitemapXml, guiaHtml } from '../scripts/generate-sitemap.js';
import { personalidadeZePelintraSuprema } from '../src/oraculos/zePelintraPersona.js';
import * as gemini from '../serverlib/services/geminiService.js';
import { firestore } from '../serverlib/_firebaseAdmin.js';
import chat, { classifyChatMessageType } from '../api/chat.js';
import account from '../api/account.js';

const ler = (p: string) => fs.readFileSync(path.resolve(process.cwd(), p), 'utf-8');
const arquivos = (dir: string): string[] =>
  fs.readdirSync(path.resolve(process.cwd(), dir), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? arquivos(`${dir}/${e.name}`) : [`${dir}/${e.name}`]));

describe('Pop-ups de Seu Zé', () => {
  it('são 80 e mais 10 do livro, todos diferentes, e cada botão leva a uma tela que existe', () => {
    expect(ZE_POPUPS).toHaveLength(90);
    expect(ZE_POPUPS.filter((p) => popupKind(p) === 'book')).toHaveLength(10);
    for (const campo of ['title', 'quote', 'cta'] as const) expect(new Set(ZE_POPUPS.map((p) => p[campo])).size, campo).toBeGreaterThanOrEqual(campo === 'cta' ? 85 : 90);
    const telas = SITE_PAGES.map((p) => p.path).concat('/chat', 'agrado');
    for (const p of ZE_POPUPS) expect(telas, p.title).toContain(p.action);
  });

  it('nenhum recado repete antes de a fila acabar, e conversa, agrado e livro se revezam', () => {
    let fila: PopupQueue | null = null;
    const vistos: number[] = [];
    for (let i = 0; i < 60; i++) {
      const r = nextPopup(fila);
      fila = JSON.parse(JSON.stringify(r.queue));
      vistos.push(r.popup.id);
      expect(popupKind(r.popup)).toBe(['talk', 'talk', 'gift', 'talk', 'book', 'gift'][i % 6]);
    }
    expect(new Set(vistos).size).toBe(60);
  });

  it('chama a pessoa pelo primeiro nome', () => {
    expect(personalize('Coé, {nome}!', 'ANA SOUZA')).toBe('Coé, Ana!');
    expect(personalize('Coé, {nome}!', '')).toBe('Coé, boa companhia!');
    expect(new Set(AGRADO_CALLS).size).toBe(AGRADO_CALLS.length);
  });
});

describe('Zé obedece às ordens do site, de graça', () => {
  it.each([
    ['abre os búzios', '/readings'], ['Zé, abre o diário pra mim', '/diary'], ['me leva pra tela de créditos', '/credits'],
    ['quero ver minhas consultas', '/readings?historico=1'], ['abrir falange', '/pombagiras'], ['vai para o painel', '/dashboard'],
  ])('%s', (frase, tela) => {
    expect(parseCommand(frase)).toMatchObject({ type: 'open', page: { path: tela } });
  });
  it.each([
    ['nova conversa', 'new'], ['abre uma nova conversa', 'new'], ['abre minhas conversas', 'list'], ['começa uma nova conversa', 'new'], ['apaga essa conversa', 'delete'], ['excluir conversa', 'delete'],
    ['fecha a tela', 'close'], ['encerra a conversa', 'close'], ['ver conversas antigas', 'list'], ['volta', 'back'], ['sair da conta', 'logout'],
  ])('%s', (frase, tipo) => {
    expect(parseCommand(frase)?.type).toBe(tipo);
  });
  it.each([
    'abre meus caminhos no amor', 'joga búzios para mim', 'vou conseguir abrir uma loja?', 'ele vai voltar?', 'quero ver se ele me ama',
    'apaga essa tristeza de mim', 'devo encerrar a conta no banco?', 'uma nova conversa com ele resolve?', 'me mostra o que vai acontecer', 'vai dar certo?',
  ])('consulta não vira ordem: %s', (frase) => {
    expect(parseCommand(frase)).toBeNull();
  });
});

describe('Zé conhece o site', () => {
  it.each(['esqueci minha senha', 'os créditos não caíram', 'como faço para excluir minha conta?', 'como instalo... quero baixar o app', 'quais jogos tem aqui?', 'você é uma ia?', 'o que é o agrado?', 'como tirar os pop-ups?'])('dúvida grátis: %s', (frase) => {
    expect(siteHelp(frase)).toBeTruthy();
    expect(classifyChatMessageType(frase)).toBe('SUPPORT');
  });
  it.each(['vou receber o pagamento que me devem?', 'ele vai mudar?', 'meu ex me paga a pensão?', 'o que tem no meu caminho?', 'vou perder minha conta no banco?', 'quais jogos vão me dar sorte na loteria?'])('consulta continua consulta: %s', (frase) => {
    expect(classifyChatMessageType(frase)).toBe('ORACLE_QUESTION');
  });
  it('perguntado de frente, não engana', () => {
    expect(siteHelp('tu é um robô?')).toMatch(/atendimento automático/);
    expect(personalidadeZePelintraSuprema()).toMatch(/não negue nem engane/);
  });
  it('o guia leva as telas, o saldo e os livros', () => {
    const guia = siteGuideText({ credits: 45, books: ['Livro A'] });
    for (const p of SITE_PAGES) expect(guia).toContain(p.name);
    expect(guia).toMatch(/45 créditos/);
    expect(guia).toContain('Livro A');
  });
});

describe('Sotaque na medida', () => {
  it('no máximo uma ou duas gírias, tratando por você', () => {
    const p = personalidadeZePelintraSuprema();
    expect(p).toContain('UMA ou DUAS gírias leves na resposta inteira');
    expect(p).toContain('Trate a pessoa por "você"');
    expect(p).not.toMatch(/três a seis/);
    for (const texto of [ler('api/chat.ts'), ler('src/pages/Chat.tsx'), ler('src/data/siteGuide.ts')]) expect(texto).not.toMatch(/[Mm]ermão|Coé|tá ligado|bolado/);
    expect(p).toContain('sensato, educado, respeitoso');
    for (const r of ZE_POPUPS) expect(`${r.kicker} ${r.title} ${r.quote} ${r.cta}`).not.toMatch(/(^|\s)(tu|teu|tua|pra|pro|tá|pô|coé|caô|bora|mermão)(?=[\s,.!?]|$)/i);
  });
});

describe('Conversas: abrir, juntar e apagar', () => {
  const item = (id: string, conversationId: string | undefined, date: string, question: string) => ({ id, conversationId, date, question, userId: 'u', type: 'tarot', title: 'Conversa no chat', content: 'r', creditsUsed: 5 });
  it('junta as perguntas da mesma conversa, na ordem', () => {
    const lista = groupConversations([item('read_chat_2', 'conv_a', '2026-01-02', 'segunda'), item('read_chat_1', 'conv_a', '2026-01-01', 'primeira'), item('read_chat_0', undefined, '2025-01-01', 'antiga'), item('read_x', undefined, '2026-01-03', 'tarot')]);
    expect(lista.map((c) => [c.id, c.title, c.items.length])).toEqual([['conv_a', 'primeira', 2], ['read_chat_0', 'antiga', 1]]);
  });

  const chamar = async (fn: any, uid: string, req: any) => {
    const out: any = { status: 200 };
    const res: any = { setHeader() {}, status(s: number) { out.status = s; return this; }, json(b: any) { out.body = b; return this; } };
    await fn({ method: 'POST', query: {}, socket: {}, headers: { authorization: `Bearer test_token_${uid}` }, ...req } as any, res);
    return out;
  };
  let prompt = '';
  beforeEach(async () => {
    for (const uid of ['dona', 'outra']) await firestore.collection('users').doc(uid).set({ uid, fullName: 'Ana Souza', birthDate: '1990-05-15', birthTime: null, credits: 50, role: 'user' });
    vi.spyOn(gemini, 'executeGeminiWithFallback').mockImplementation(async (p: any) => {
      prompt = p.systemInstruction;
      return { text: 'Leitura.', modelUsed: 'teste', attempts: 1, fallbackLevel: 0, latencyMs: 1, isFallback: false };
    });
  });
  afterEach(() => vi.restoreAllMocks());

  it('a pergunta guarda a conversa, leva o guia do site e só a dona apaga', async () => {
    const r = await chamar(chat, 'dona', { body: { message: 'ele vai voltar?', idempotencyKey: `c${Math.random()}`, conversationId: 'conv_12345678' } });
    const id = r.body.readingId;
    expect((await firestore.collection('readings').doc(id).get()).data().conversationId).toBe('conv_12345678');
    expect(prompt).toContain('O SITE DA CASA');
    const apagar = (uid: string) => chamar(account, uid, { query: { action: 'reading_delete' }, body: { ids: [id] } });
    expect((await apagar('outra')).status).toBe(404);
    expect((await firestore.collection('readings').doc(id).get()).exists).toBe(true);
    expect((await apagar('dona')).status).toBe(200);
    expect((await firestore.collection('readings').doc(id).get()).exists).toBe(false);
  });

  it('dúvida do site não cobra', async () => {
    const r = await chamar(chat, 'dona', { body: { message: 'esqueci minha senha' } });
    expect(r.body).toMatchObject({ creditsCost: 0, newCreditsBalance: 50 });
  });
});

describe('Nada de "IA" ou "simbólico" nas telas', () => {
  const proibido = /\bIA\b|[Ii]ntelig[êe]ncia [Aa]rtificial|[Ss]imb[óo]lic|Gemini|GEMINI/;
  it('páginas, componentes, textos e páginas públicas', () => {
    const lista = [...arquivos('src/pages'), ...arquivos('src/components'), ...arquivos('src/data'), ...arquivos('public').filter((f) => /\.(html|txt|xml)$/.test(f)), 'index.html']
      // aqui a palavra só serve para reconhecer a pergunta da pessoa
      .filter((f) => !f.endsWith('siteGuide.ts'));
    const achados = lista.flatMap((f) => ler(f).split('\n').flatMap((l, i) => (proibido.test(l) ? [`${f}:${i + 1} ${l.trim().slice(0, 100)}`] : [])));
    expect(achados).toEqual([]);
  });
});

describe('Propaganda do tarot só na compra', () => {
  it('nenhuma outra página mostra o Plano Especial', () => {
    const usam = arquivos('src').filter((f) => /<SpecialTarotPlan|Reino Encantado/.test(ler(f)));
    expect(usam).toEqual(['src/pages/CreditsStore.tsx']);
    expect(arquivos('src').some((f) => ler(f).includes('Chamar Seu Zé'))).toBe(false);
  });
});

describe('Vitrine do livro', () => {
  it('fica na página principal, com preço, LivePix e capa', () => {
    expect(ler('src/pages/Entrance.tsx')).toContain('<BookOffer />');
    expect(LIVRO.price).toBe(387);
    expect(LIVRO_PARTES).toHaveLength(12);
    expect(fs.existsSync(`public${LIVRO.cover}`)).toBe(true);
    expect(ler('src/components/BookOffer.tsx')).toContain('href={LIVEPIX_URL}');
  });
  it('Zé sabe vender o livro, de graça', () => {
    expect(siteHelp('quanto custa o livro?')).toMatch(/R\$ 387/);
    expect(parseCommand('abre o livro')).toMatchObject({ type: 'open', page: { path: '/#livro' } });
    expect(classifyChatMessageType('o que o livro diz sobre Exu?')).toBe('ORACLE_QUESTION');
  });
});

describe('Google', () => {
  it('a etiqueta do Search Console está na página inicial', () => {
    expect(ler('index.html').split('</head>')[0]).toContain('<meta name="google-site-verification" content="WgcZ29owPWh-IYCntXdzzCadEoHsfk7NA7rx65_NRE4" />');
  });
  it('cada guia tem título, descrição e endereço próprios, e está no sitemap', () => {
    const xml = generateSitemapXml();
    expect(new Set(GUIAS.map((g) => g.titulo)).size).toBe(GUIAS.length);
    for (const g of GUIAS) {
      const url = `https://z-pelintra-carioca.vercel.app/guia/${g.slug}`;
      const html = guiaHtml(g);
      expect(xml).toContain(`<loc>${url}</loc>`);
      expect(html).toContain(`<link rel="canonical" href="${url}">`);
      expect(html.match(/<h1>/g)).toHaveLength(1);
      expect(g.descricao.length, g.slug).toBeLessThanOrEqual(165);
      for (const dados of html.matchAll(/ld\+json">(.+?)<\/script>/g)) expect(() => JSON.parse(dados[1])).not.toThrow();
    }
  });
  it('a página de termos sai com o próprio título, e as de conta ficam fora', () => {
    const html = headFor(ler('index.html'), '/termos');
    expect(html).toContain(`<title>${PAGE_SEO['/termos'].title}</title>`);
    expect(html).toContain('rel="canonical" href="https://z-pelintra-carioca.vercel.app/termos"');
    expect(PAGE_SEO['/chat'].index).toBe(false);
  });
});
