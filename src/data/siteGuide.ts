/** Tudo o que Seu Zé precisa saber do site: telas, regras e como fazer cada coisa. */
export interface SitePage { path: string; name: string; aliases: string[]; about: string }

export const SITE_PAGES: SitePage[] = [
  { path: '/#livro', name: 'O livro da casa', aliases: ['livro', 'livro da casa', 'livro do ze', 'comprar o livro', 'comprar livro'], about: 'vende o livro Zé Pelintra Carioca em PDF, com 3.985 páginas, por R$ 387' },
  { path: '/dashboard', name: 'Painel', aliases: ['painel', 'inicio', 'menu', 'tela inicial'], about: 'mostra os créditos e os atalhos para tudo' },
  { path: '/readings', name: 'Oráculos', aliases: ['oraculos', 'oraculo', 'jogos', 'tarot', 'taro', 'buzios', 'baralho', 'baralho cigano', 'baralho tradicional', 'moedas', 'dados', 'ifa', 'odu', 'odus', 'numerologia', 'cabala', 'letras da cabala', 'astrologia', 'anjos', 'daimons', 'lua', 'lua e ceu'], about: 'tarot, baralho cigano, baralho tradicional, búzios, búzios completo, moedas, dados, odù Ifá, Ifá dos 256 odùs, numerologia, cabala, 22 letras, 72 anjos, 72 daimons, astrologia, lua e céu de agora' },
  { path: '/readings?historico=1', name: 'Minhas consultas', aliases: ['minhas consultas', 'historico', 'consultas antigas', 'leituras antigas', 'minhas leituras'], about: 'guarda as leituras e conversas já feitas, para reler de graça' },
  { path: '/pombagiras', name: 'Falange', aliases: ['falange', 'pombagiras', 'pombagira', 'exus', 'entidades', 'guardioes'], about: 'as entidades do livro, com ponto, oferenda e assentamento, e o conselho de cada uma' },
  { path: '/compatibility', name: 'Sintonia Amorosa', aliases: ['sintonia', 'sintonia amorosa', 'compatibilidade', 'compatibilidade amorosa', 'sinastria'], about: 'cruza o nome e a data de nascimento de duas pessoas' },
  { path: '/diary', name: 'Diário', aliases: ['diario', 'diario espiritual', 'meu diario'], about: 'caderno particular para sonhos, sinais e experiências' },
  { path: '/library', name: 'Biblioteca', aliases: ['biblioteca', 'ervas', 'banhos', 'velas', 'salmos'], about: 'malandragem e orixás, ervas e banhos, velas e salmos' },
  { path: '/credits', name: 'Créditos', aliases: ['creditos', 'credito', 'planos', 'plano', 'comprar creditos', 'loja', 'pagamento'], about: 'compra de créditos pelo Mercado Pago, com Pix ou cartão' },
  { path: '/cerebro', name: 'Cérebro', aliases: ['cerebro', 'livros', 'livros da casa'], about: 'lista os livros da casa' },
  { path: '/privacidade', name: 'Privacidade', aliases: ['privacidade', 'politica de privacidade', 'cookies', 'excluir conta', 'meus dados'], about: 'privacidade, cookies, baixar os seus dados e excluir a conta' },
  { path: '/termos', name: 'Termos', aliases: ['termos', 'termos de uso', 'regras'], about: 'as regras de uso' },
];

const flat = (t: string) =>
  t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9?]+/g, ' ').replace(/\s+/g, ' ').trim();

export type ChatCommand =
  | { type: 'open'; page: SitePage }
  | { type: 'new' | 'delete' | 'close' | 'list' | 'back' | 'agrado' | 'profile' | 'logout' };

const LEAD = /^(?:(?:oi|ola|coe|salve|fala|ai|e ai|por favor|seu ze|ze pelintra|ze) )*(?:(?:eu )?(?:quero|queria|pode|podes|consegue|da pra|bora|vamos) )?/;
const TAIL = /(?: (?:pra mim|para mim|por favor|ai|agora|ze|seu ze|meu camarada))*\??$/;

/** Ordem dada ao site ("abre os búzios", "nova conversa"). Pergunta de consulta nunca vira ordem. */
export function parseCommand(message: string): ChatCommand | null {
  const text = flat(message).replace(LEAD, '').replace(TAIL, '').trim();
  if (!text || text.split(' ').length > 9) return null;
  const chat = '(?:conversa|chat|bate papo|papo)';
  if (new RegExp(`^(?:abrir?|abra|abre|comecar?|comece|iniciar?|inicie|criar?|crie|fazer|faz)? ?(?:uma |um |outra |outro )?(?:nova ${chat}|${chat} nov[ao]|outra ${chat})$`).test(text)) return { type: 'new' };
  if (new RegExp(`^(?:apag|exclu|delet|limp)(?:ar?|ir?|ue|e)? (?:a |o |essa |esta |esse |este |minha |toda a |tudo da )*${chat}(?: toda)?$`).test(text)) return { type: 'delete' };
  if (new RegExp(`^(?:fechar?|feche|encerrar?|encerre|terminar?|termine|finalizar?|finalize) (?:a |o |essa |esta |esse |este |minha )*(?:${chat}|tela|janela|pagina|consulta)$`).test(text)) return { type: 'close' };
  if (new RegExp(`^(?:abrir?|abra|abre|ver|mostrar?|mostre|listar?) (?:as |a |minhas |uma |a minha |as minhas )*(?:conversas?|chats?)(?: (?:antigas?|anterior(?:es)?|passadas?|guardadas?|salvas?))?$`).test(text)) return { type: 'list' };
  if (/^(voltar?|volte)( (a |pra |para |pro )?(tela )?(anterior|atras|tras))?$/.test(text)) return { type: 'back' };
  if (/^(sair|sai|deslogar?|encerrar?) (da |a |minha |da minha )*(conta|sessao)$/.test(text)) return { type: 'logout' };
  if (/^(abrir?|abra|abre|ver|mostrar?) (o |meu |os |meus )*(perfil|cadastro)$/.test(text)) return { type: 'profile' };
  if (/^(abrir?|abra|abre|ver|mandar?|dar|oferecer?) (o |um |os )*agrados?$/.test(text)) return { type: 'agrado' };
  const open = /^(?:abrir?|abra|abre|ir|vai|va|me leva|leva eu|levar?|entrar?|entra|mostrar?|mostra|mostre|ver)(?: (?:a |o |as |os |na |no |nas |nos |pra |pro |para |ate |em |minha |meu |tela |pagina |aba |parte |area |de |da |do |dos |das )*)?\s?(.+)$/.exec(text);
  if (!open) return null;
  const target = open[1].trim();
  const page = SITE_PAGES.find((p) => p.aliases.includes(target) || flat(p.name) === target);
  return page ? { type: 'open', page } : null;
}

const PRICE = 'Cada consulta custa **5 créditos**. Planos: Prata **R$ 50** (30 créditos), Ouro **R$ 100** (65 créditos) e Diamante **R$ 150** (110 créditos), na tela de Créditos.';

const HELP: Array<{ when: RegExp; say: string }> = [
  { when: /\b(comprar|compro|vende|vendem|vender|preco|valor|quanto custa|quanto e|baixar|receber|recebo)\b.*\blivro\b/, say: 'Ó o tesouro: o livro **Zé Pelintra Carioca** tem 3.985 páginas em PDF, com Ifá, orixás, Exu e Pombagira, Jurema, ebós, São Cipriano e oráculos. Sai por **R$ 387**, uma vez só. Paga no LivePix, escreve LIVRO na mensagem e manda o comprovante pelo **Suporte**, com o teu e-mail. Pagamento conferido, ele chega no teu e-mail. Fala "abre o livro" que eu te mostro.' },
  { when: /\b(voce|vc|tu) (e|eh) (mesmo )?(um |uma )?(ia|robo|bot|gente|humano|pessoa|maquina|computador|inteligencia artificial|programa)\b|\b(to|estou) falando com (um |uma )?(ia|robo|bot|gente|humano|pessoa|maquina)\b/, say: 'Papo reto, sem caô: aqui quem responde é um **atendimento automático**, na voz do Zé Pelintra. Não é uma pessoa digitando do outro lado, nem entidade incorporada. As cartas e os búzios são sorteados na hora e a palavra vem do livro da casa. Dito isso, a cadeira é tua: manda o que tá pegando.' },
  { when: /\bcreditos?\b.*\bnao (caiu|cairam|entrou|entraram|chegou|chegaram|apareceu|apareceram)\b|\bnao (caiu|cairam|entrou|entraram|recebi|chegou|chegaram)\b.*\bcreditos?\b|\bpaguei\b.*\bcreditos?\b/, say: 'Calma que a gente resolve. No Pix pode levar uns minutinhos. Abre a tela de **Créditos**: ela confere o pagamento sozinha. Se passar de meia hora e nada, manda o comprovante pra **brasilportalvip@gmail.com**.' },
  { when: /\b(esqueci|recuperar|trocar|mudar|redefinir)\b.*\bsenha\b/, say: 'Mole, mole: na tela de entrada, toca em **Esqueceu a senha?** e bota teu e-mail. Chega um link pra criar outra. Olha também a caixa de spam.' },
  { when: /\b(excluir|apagar|deletar|cancelar|encerrar) (a )?(minha )?conta\b(?!.*\b(banco|bancaria|luz|agua)\b)/, say: 'Tu manda na tua conta. Abre **Privacidade**, vai na parte 5 e toca em **Excluir Minha Conta Permanentemente**. Só fica ligado: os créditos e o histórico vão junto e não voltam.' },
  { when: /\b(baixar|instalar|botar|colocar)\b.*\b(app|aplicativo|celular)\b/, say: 'Toca em **Baixar App**, no alto da tela ou no Painel. No iPhone é pelo Safari: **Compartilhar** e depois **Adicionar à Tela de Início**. Fica com o ícone do Zé, bonitão.' },
  { when: /\b(tirar|parar|desligar|silenciar|desativar|sumir)\b.*\b(pop ?ups?|aparicoes|recados)\b|\bpop ?ups?\b.*\b(tirar|parar|desligar|silenciar|sumir)\b/, say: 'Sem problema, eu não fico magoado. No próprio recado, toca em **Não mostrar mais**. Ou vai em **Perfil** e toca em **Silenciar aparições automáticas**.' },
  { when: /\bcookies?\b/, say: 'O site guarda só o necessário pra manter tua conta aberta e lembrar tuas escolhas. A contagem de visitas só liga se tu deixar. Pra mudar de ideia, toca em **Cookies**, no rodapé.' },
  { when: /\bonde (ficam?|estao|vejo|acho|encontro)\b.*\b(consultas|leituras|conversas|historico)\b/, say: 'Tá tudo guardado. As leituras ficam no **Painel**, em **Minhas consultas**. As conversas daqui ficam no botão **Conversas**, em cima.' },
  { when: /\b(quais|que) (jogos|oraculos|consultas|telas|paginas)\b.*\b(tem|faz|existem?|site|aqui)\b|\bo que (da pra|posso) fazer (aqui|no site)\b|\bo que (o|esse|este) site (tem|faz)\b/, say: `Ó a casa toda:\n\n${SITE_PAGES.slice(1, 9).map((p) => `- **${p.name}**: ${p.about}`).join('\n')}\n\nÉ só falar "abre os oráculos" que eu te levo.` },
  { when: /\bo que (e|eh) (o |um |esse )?agrado\b|\bcomo (mando|mandar|dou|dar|faco) (um |o )?agrado\b/, say: 'Agrado é um mimo pra casa, pelo LivePix: um café, uma gelada, o que der na telha. É de quem quer, viu? **Não compra crédito, sorte, amor nem proteção.** Pra ver, toca no botão do agrado.' },
  { when: /\bo que (e|eh|tem|faz) (n?[ao] |em )?(falange|sintonia|diario|biblioteca|painel|cerebro)\b/, say: '' },
];

/** Dúvida sobre o próprio site: resposta pronta e de graça. */
export function siteHelp(message: string): string | null {
  const text = flat(message);
  const hit = HELP.find((h) => h.when.test(text));
  if (!hit) return null;
  if (hit.say) return hit.say;
  const page = SITE_PAGES.find((p) => p.aliases.some((a) => ` ${text.replace('?', '')} `.includes(` ${a} `)));
  return page ? `**${page.name}**: ${page.about}. Quer ir lá? Fala "abre ${page.name}".` : null;
}

/** O guia que vai no pedido, para o Zé responder sobre o site sem inventar. */
export function siteGuideText(info: { credits?: number; books?: string[] }): string {
  return `
--- O SITE DA CASA (você conhece de ponta a ponta) ---
A pessoa está na tela Chat${typeof info.credits === 'number' ? `, com ${info.credits} créditos depois desta consulta` : ''}. Telas do site:
${SITE_PAGES.map((p) => `- ${p.name}: ${p.about}.`).join('\n')}
- No Chat há os botões Conversas (abrir uma antiga ou apagar), Nova conversa, Comprar, Suporte e Perfil. A pessoa também pode escrever "abre os búzios", "nova conversa", "fecha a conversa" ou "apaga a conversa", que o site obedece na hora e de graça.
- ${PRICE.replace(/\*\*/g, '')} Saudação e dúvida sobre o site são de graça. Suporte: brasilportalvip@gmail.com.
- Você não aperta botões nem vê a tela da pessoa: se ela pedir algo do site, diga o que escrever ou onde tocar. Não invente tela, preço nem função.
${info.books?.length ? `Livros da casa, que você conhece inteiros: ${info.books.join('; ')}. O trecho certo vem abaixo quando a pergunta pede.` : ''}`.trim();
}
