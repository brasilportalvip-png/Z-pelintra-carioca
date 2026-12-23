/** As aparições de Seu Zé: 80 recados e mais 10 do livro, cada um com texto, cara e cor próprios. */
import type { ZeEmotionKey } from './zePelintra.js';

export interface ZePopup {
  id: number;
  mood: ZeEmotionKey;
  emoji: string;
  kicker: string;
  title: string;
  quote: string;
  cta: string;
  /** 'agrado' abre a janela de agrados; o resto é o endereço da página. */
  action: string;
}

const S = 'sorrindo' as const;
const B = 'brinde' as const;
const P = 'pensativo' as const;
const R = 'prospero' as const;

type Row = [ZeEmotionKey, string, string, string, string, string, string];

// {nome} vira o primeiro nome de quem está na conta.
const CONVERSA: Row[] = [
  [S, '🎩', 'Chegou, chegou', 'Coé, {nome}!', 'Senta aí que a cadeira é tua. Fala o que tá pegando que eu te respondo no papo reto.', 'Trocar uma ideia', '/chat'],
  [P, '🧐', 'Olho vivo', 'Isso aí é caô?', 'Tem coisa que tu já sabe e tá fingindo que não viu. Bora botar na mesa?', 'Abrir o jogo', '/chat'],
  [R, '🃏', 'Baralho na mão', 'Corta o monte', 'Já embaralhei. Pensa na pergunta com vontade e vem ver a carta que sai pra tu.', 'Tirar minha carta', '/readings'],
  [S, '🐚', 'Mesa de búzios', 'Os búzios tão quentes', 'Dezesseis búzios na minha mão e uma pergunta na tua. Joga essa aí pra mim.', 'Jogar os búzios', '/readings'],
  [P, '❤️', 'Assunto do coração', 'Ele te quer ou te enrola?', 'Bota o nome dos dois na mesa que a gente vê se é paixão ou só fogo de palha.', 'Ver a sintonia', '/compatibility'],
  [B, '🥁', 'Hoje tem samba', 'Problema também dança', 'Malandro não foge da roda: entra no ritmo e sai por cima. Qual é o teu samba hoje?', 'Puxar conversa', '/chat'],
  [R, '💼', 'Trampo e dinheiro', 'Tá na pista pra negócio?', 'Emprego, sócio, venda, dívida: fala o nome do santo que a gente olha o milagre.', 'Perguntar do trabalho', '/chat'],
  [S, '🌙', 'Céu de agora', 'Já viu a lua hoje?', 'Lua mexe com maré, com planta e com gente. Vem ver em que fase ela tá e o que dá pra fazer.', 'Ver a lua de hoje', '/readings'],
  [P, '📓', 'Caderno do {nome}', 'Sonhou com quê?', 'Sonho some antes do café, tá ligado? Anota no diário que depois tu junta as peças.', 'Anotar no diário', '/diary'],
  [S, '😇', 'Lá de cima', 'Teu anjo tem nome', 'São setenta e dois na lista e um deles bate com a tua data. Quer saber quem é?', 'Descobrir meu anjo', '/readings'],
  [R, '👞', 'Sapato engraxado', 'Anda bonito, anda reto', 'Quem pisa firme não escorrega em conversa mole. Qual passo tu tá adiando?', 'Falar com Seu Zé', '/chat'],
  [P, '🚪', 'Porta emperrada', 'Empurrou e não abriu?', 'Às vezes a porta é de puxar, meu camarada. Conta essa história direito.', 'Contar a história', '/chat'],
  [S, '☕', 'Café na Lapa', 'Bom te ver, {nome}', 'Chega sem pressa. Hoje a gente resolve uma coisa de cada vez, na moral.', 'Começar', '/chat'],
  [R, '🎲', 'Dado rolando', 'Deixa o dado falar', 'Três dados na mão, uma dúvida na cabeça. Joga e vê no que dá.', 'Lançar os dados', '/readings'],
  [P, '🪞', 'Espelho', 'E a tua parte nisso?', 'Falar do outro é mole. Difícil é olhar pra si. Tu aguenta a verdade?', 'Aguento, manda', '/chat'],
  [B, '🌹', 'Falange', 'Conhece as moças?', 'Padilha, Mulambo, Quitéria, Cigana… Cada uma com seu ponto e sua oferenda. Chega com respeito.', 'Conhecer a Falange', '/pombagiras'],
  [S, '🕯️', 'Biblioteca da casa', 'Que vela eu acendo?', 'Branca, vermelha, de sete dias… Tá tudo explicadinho na biblioteca, é só chegar.', 'Abrir a biblioteca', '/library'],
  [P, '🐍', 'Cuidado com o andor', 'Sorriso demais, desconfia', 'Nem todo mundo que bate no teu ombro torce por tu. Quer tirar a prova?', 'Perguntar de alguém', '/chat'],
  [R, '🔢', 'Número da sorte?', 'Teu nome faz conta', 'Letra vira número, número vira recado. Vem ver qual é o teu caminho de vida.', 'Fazer numerologia', '/readings'],
  [S, '🌴', 'Brisa carioca', 'Respira, parceiro', 'Resolver no grito dá rouquidão. Toma uma água, senta e me explica com calma.', 'Me explicar', '/chat'],
  [P, '⏳', 'Tempo é rei', 'Ainda esperando a mensagem?', 'Quem quer, dá um jeito; quem não quer, dá desculpa. Qual dos dois é o teu caso?', 'Botar pra fora', '/chat'],
  [R, '🗝️', 'Encruzilhada', 'Dois caminhos na frente?', 'Um é bonito, o outro é o certo. Bora ver qual é qual antes de tu pisar.', 'Pedir direção', '/chat'],
  [S, '📖', 'Livro da casa', 'Pergunta que eu procuro', 'Tem coisa pra caramba escrita no livro da casa: odù, ebó, ponto, erva. Manda o assunto.', 'Perguntar do livro', '/chat'],
  [B, '🎶', 'Batuque baixinho', 'Escuta esse silêncio', 'Entre uma batida e outra é que o samba respira. Tu também precisa de pausa, sabia?', 'Bater um papo', '/chat'],
  [P, '🌪️', 'Cabeça a mil', 'Tá rodando igual pião?', 'Escolhe um problema só, o que mais dói. Os outros ficam na fila.', 'Escolher um', '/chat'],
  [R, '⭐', 'Mapa do céu', 'Tu é de que signo?', 'Sol, lua e hora boa: o céu também dá papo. Vem ver o que ele fala de tu.', 'Ver astrologia', '/readings'],
  [S, '🤝', 'Palavra dada', 'Trato é trato', 'O que tu prometeu pra tu mesmo no começo do ano? Bora cobrar essa dívida?', 'Bora', '/chat'],
  [P, '🧥', 'Terno preto', 'Cadê tua elegância?', 'Responder na raiva amassa o terno. Respira, pensa e só depois manda o recado.', 'Pensar comigo', '/chat'],
  [R, '🃏', 'Cartas ciganas', 'Trinta e seis cartas, um recado', 'Cavaleiro, navio, coração… Qual delas veio pra tu hoje?', 'Baralho cigano', '/readings'],
  [S, '👀', 'Passei pra ver', 'Sumido, hein, {nome}?', 'Só vim ver se tá tudo nos conformes. Se não tiver, tu sabe onde me achar.', 'Tô aqui, Zé', '/chat'],
  [P, '💔', 'Saudade', 'Volta ou não volta?', 'Antes de perguntar se volta, me diz: era bom mesmo ou era costume?', 'Falar dessa saudade', '/chat'],
  [R, '🌅', 'Dia novo', 'Hoje é hoje', 'Ontem já virou conversa de botequim. O que dá pra fazer até a noite?', 'Planejar o dia', '/chat'],
  [S, '🧿', 'Olho gordo', 'Tão te secando?', 'Pode ser inveja, pode ser cansaço. Antes de culpar os outros, deixa eu dar uma olhada.', 'Tirar a dúvida', '/chat'],
  [P, '⚖️', 'Justiça', 'O certo é o certo', 'Mesmo quando ninguém tá olhando, viu? Me conta o caso que eu te digo o que acho.', 'Contar o caso', '/chat'],
  [R, '📿', 'Ifá', 'São 256 odùs, parceiro', 'E um deles tem história parecida com a tua. Bora ver qual aparece?', 'Consultar o Ifá', '/readings'],
  [B, '🍻', 'Mesa de amigos', 'Amigo ou colega de copo?', 'Tem gente que só aparece na hora do brinde. Sabe dizer quem fica pra lavar o copo?', 'Falar dos amigos', '/chat'],
  [S, '🔁', 'De novo?', 'Mesmo tropeço, outra pedra', 'Se a história repete, tem lição faltando. Vem comigo achar qual é.', 'Achar a lição', '/chat'],
  [P, '🤐', 'Boca fechada', 'Contou o plano pra quem?', 'Plano bom é que nem pão: antes da hora, sola. Guarda e trabalha quietinho.', 'Falar só com o Zé', '/chat'],
  [R, '🪙', 'Cara ou coroa', 'Três moedas pro alto', 'Rapidinho, sem enrolação. Tu pergunta, elas caem e a gente lê.', 'Jogar as moedas', '/readings'],
  [S, '📱', 'No bolso', 'Me leva contigo', 'Bota o ícone na tela do celular que a mesa fica a um toque de distância.', 'Ver no painel', '/dashboard'],
  [P, '🌊', 'Maré', 'Tá remando contra?', 'Nem toda força é coragem; às vezes é teimosia. Quer ver pra onde a água corre?', 'Ver a maré', '/chat'],
  [R, '🔤', 'Letra antiga', 'Tem uma letra pra tu', 'São vinte e duas letras da Cabala, cada uma com seu sentido. Puxa a tua.', 'Tirar minha letra', '/readings'],
  [S, '🧹', 'Faxina', 'Joga fora o que não serve', 'Conversa velha, roupa velha, mágoa velha: tudo ocupa espaço. Por onde tu começa?', 'Começar a faxina', '/chat'],
  [P, '🙊', 'Pergunta boa', 'Pergunta direito, {nome}', '“O que vai acontecer?” é grande demais. Tenta: “o que eu faço com isso?”. Muda tudo.', 'Refazer a pergunta', '/chat'],
  [R, '📜', 'Tuas leituras', 'Lembra do que saiu?', 'Dá uma relida nas consultas antigas. Tem recado que só faz sentido depois.', 'Rever consultas', '/readings?historico=1'],
  [B, '🎭', 'Carnaval', 'Tira a máscara, pô', 'Comigo tu não precisa fingir que tá tudo maneiro. Como é que tu tá de verdade?', 'Falar a verdade', '/chat'],
  [S, '🛵', 'No corre', 'Tá na correria?', 'Então manda curtinho mesmo: uma frase, uma dúvida, e eu te devolvo a visão.', 'Mandar rapidinho', '/chat'],
  [P, '🚦', 'Sinal amarelo', 'Pisa no freio', 'Decisão tomada com sono ou com raiva costuma sair cara. Dá pra esperar até amanhã?', 'Conversar antes', '/chat'],
  [R, '🪴', 'Planta', 'Colheita tem hora', 'Tu plantou ontem e já quer fruta hoje? Bora ver em que pé tá essa plantação.', 'Ver meu caminho', '/chat'],
  [S, '🎯', 'Na mosca', 'Uma coisa de cada vez', 'Quem mira em tudo acerta em nada. Qual é o alvo dessa semana?', 'Escolher o alvo', '/chat'],
  [P, '👻', 'Fantasma', 'Ex aparecendo em sonho?', 'Calma que nem todo sonho é aviso. Anota no diário e me conta depois.', 'Anotar o sonho', '/diary'],
  [R, '🏆', 'Moral', 'Tu já venceu pior', 'Puxa pela memória: já teve dia mais brabo que esse e tu tá aqui. Qual foi?', 'Relembrar', '/chat'],
  [S, '🌿', 'Folha', 'Cheiro de arruda', 'Tem banho e tem erva na biblioteca, com o jeito de preparar. Dá uma olhada.', 'Ver as ervas', '/library'],
  [P, '📵', 'Larga o celular', 'Já olhou o perfil hoje?', 'Fuçar a vida dos outros não resolve a tua. Fecha a aba e abre o coração.', 'Falar do que dói', '/chat'],
  [R, '💃', 'Encontro', 'Quem é essa pessoa nova?', 'Tá balançando teu coração, né? Joga os dois nomes aqui antes de apaixonar.', 'Ver compatibilidade', '/compatibility'],
  [S, '🫶', 'Recado curto', 'Tu não tá só, {nome}', 'Bateu aquele aperto? Chama um amigo, chama a família, chama o Zé. Só não fica calado.', 'Chamar', '/chat'],
];

const AGRADO: Row[] = [
  [B, '🍺', 'Agrado do Zé', 'Desce uma gelada?', 'Se gostou da conversa e quiser pagar uma cervejinha pro Zé, eu brindo contigo. Só se quiser, tá?', 'Pagar uma gelada', 'agrado'],
  [B, '🥃', 'Balcão da Lapa', 'Uma dose, com respeito', 'Uisquinho no copo baixo, do bom. Malandro não pede, malandro insinua… Tá, eu tô pedindo!', 'Oferecer a dose', 'agrado'],
  [S, '🍫', 'Doce malandragem', 'Charuto de chocolate?', 'Esse não faz fumaça e ainda adoça a boca. Se der na telha, manda um pro Zé.', 'Mandar o charuto', 'agrado'],
  [B, '🍽️', 'Saiu da chapa', 'Sente o cheiro da calabresa', 'Acebolada, com limão do lado. Quer rachar essa porção com o Zé?', 'Rachar a porção', 'agrado'],
  [R, '🕯️', 'Firmeza', 'Uma vela na mesa', 'Quem quiser botar uma vela na mesa do Zé, a mesa agradece. É carinho, não é obrigação.', 'Oferecer uma vela', 'agrado'],
  [S, '🥜', 'Tira-gosto', 'Passa o amendoim', 'Agrado pequeno também conta, viu? Um amendoinzinho e a prosa vai longe.', 'Mandar amendoim', 'agrado'],
  [B, '🎩', 'Chapéu na mão', 'O artista agradece', 'Lá na Lapa o povo passa o chapéu no fim do samba. Aqui também passa, e cada um põe o que quer.', 'Botar no chapéu', 'agrado'],
  [B, '☕', 'Cafezinho', 'Um pingado pro Zé?', 'Café com pão na chapa e a gente vira a noite proseando. Fica a teu critério.', 'Pagar o café', 'agrado'],
  [S, '🙏', 'Gratidão', 'Te ajudei, {nome}?', 'Se a palavra te serviu, já valeu. Se quiser agradecer com um mimo, o caminho é esse.', 'Agradecer o Zé', 'agrado'],
  [R, '🪙', 'Moeda na mesa', 'É dando que se recebe', 'Tudo no mundo tem seu valor, e carinho também. O tamanho do agrado, quem escolhe é tu.', 'Dar o meu valor', 'agrado'],
  [B, '🧀', 'Petisco', 'Queijinho e azeitona', 'Mesa boa tem beliscada. Quer completar o prato do Zé?', 'Completar o prato', 'agrado'],
  [S, '🌹', 'Flor na lapela', 'Uma rosa pro meu terno', 'Malandro sem flor na lapela é terno pela metade. Se quiser me enfeitar, eu aceito.', 'Dar a rosa', 'agrado'],
  [B, '🎂', 'Festa', 'Hoje é dia de quê?', 'Todo dia é dia de comemorar uma vitória. Conseguiu a tua? Brinda com o Zé!', 'Brindar', 'agrado'],
  [R, '👔', 'Beca nova', 'Tô precisando de gravata', 'Vermelha, de seda, pra combinar com a fita do chapéu. Ajuda na vaquinha?', 'Entrar na vaquinha', 'agrado'],
  [S, '🏠', 'Casa de pé', 'Luz acesa custa, né?', 'Teu agrado ajuda a manter a casa funcionando. Não muda tua consulta, mas a casa agradece.', 'Ajudar a casa', 'agrado'],
  [B, '🍢', 'Ovo de codorna', 'Um pratinho simples', 'Ovinho de codorna, sal e conversa. O Zé é chique, mas não é fresco.', 'Mandar o pratinho', 'agrado'],
  [P, '🤝', 'Sem caô', 'Agrado não compra nada', 'Papo reto: não compra sorte, amor nem proteção. É só carinho de quem gosta da casa.', 'Mandar carinho', 'agrado'],
  [B, '🥁', 'Couro do pandeiro', 'Troca o couro comigo?', 'De tanto batucar, rasgou. Quem quiser ajudar no conserto, a roda agradece.', 'Ajudar no pandeiro', 'agrado'],
  [S, '🚬', 'Fumo de corda', 'Cachimbo tá vazio', 'Um tiquinho de fumo e a prosa rende. Quer encher o cachimbo do Zé?', 'Encher o cachimbo', 'agrado'],
  [R, '🎁', 'Surpresa', 'Presente sem data', 'Zé Pelintra se amarra em ser lembrado, viu? Presente bom é o que chega sem avisar.', 'Fazer surpresa', 'agrado'],
  [B, '🍋', 'Limãozinho', 'Caldinho pra abrir a noite', 'Caldinho de feijão com limão e torresmo. Se tu pagar, eu conto uma boa.', 'Pagar o caldinho', 'agrado'],
  [S, '📿', 'Fio de conta', 'Vermelho, preto e branco', 'As cores da minha mesa. Quem quiser somar uma conta nesse fio, tá convidado.', 'Somar uma conta', 'agrado'],
  [B, '🎸', 'Viola afinada', 'Pede música que eu toco', 'O músico toca de graça, mas nunca recusou um agrado. Qual vai ser?', 'Agradar o músico', 'agrado'],
  [S, '💛', 'Fim de papo', 'Volta sempre, {nome}', 'Com agrado ou sem agrado, tua cadeira tá guardada. Se quiser deixar um mimo, fico feliz da vida.', 'Deixar um mimo', 'agrado'],
];

export const BOOK_ACTION = '/#livro';
const LIVRO_RECADOS: Row[] = [
  [R, '📖', 'O livro da casa', '3.985 páginas de fundamento', 'Tudo que eu te falo aqui sai dele. Quer a fonte inteira na tua mão?', 'Ver o livro', BOOK_ACTION],
  [P, '🔎', 'Pra quem estuda', 'Cansou de pedaço solto?', 'Um print aqui, um vídeo ali, e nada fecha. No livro tá tudo junto e organizado.', 'Quero estudar direito', BOOK_ACTION],
  [S, '📿', 'Ifá completo', 'Os 256 odùs, um por um', 'Itan, conselho, ebó e o que cada um diz na consulta. Coisa fina, parceiro.', 'Conhecer o livro', BOOK_ACTION],
  [R, '🃏', 'Pra quem joga', 'Responde com fundamento', 'Tu lê carta ou búzio pros outros? Então tu precisa ter esse livro do teu lado.', 'Botar no meu acervo', BOOK_ACTION],
  [B, '💰', 'Faz a conta', 'Menos de 10 centavos a página', 'São R$ 387 numa biblioteca inteira. Paga uma vez e o livro é teu.', 'Quero o meu', BOOK_ACTION],
  [S, '🌹', 'Exu e Pombagira', 'As 81 oferendas tão lá', 'Mais ponto cantado, assentamento e falange. É só abrir na página e aprender.', 'Espiar o livro', BOOK_ACTION],
  [P, '🐐', 'Capa preta', 'São Cipriano também veio', 'Doze partes num livro só: do Ifá à Goetia, da Jurema aos oráculos.', 'Ver as 12 partes', BOOK_ACTION],
  [R, '📲', 'PDF no teu e-mail', 'Cabe no bolso, mermão', 'Lê no celular, no tablet ou no computador, e acha qualquer assunto pela busca.', 'Como eu compro?', BOOK_ACTION],
  [B, '🎁', 'Presente de respeito', 'Pra quem é do axé', 'Tem alguém de santo na família? Esse presente ninguém esquece.', 'Dar o livro', BOOK_ACTION],
  [S, '✍️', 'Assino embaixo', 'Leva o Zé pra estante', 'Meu nome tá na capa e minha palavra tá dentro. Dá uma olhada nele, {nome}.', 'Dar uma olhada', BOOK_ACTION],
];

export const ZE_POPUPS: ZePopup[] = [...CONVERSA, ...AGRADO, ...LIVRO_RECADOS].map(([mood, emoji, kicker, title, quote, cta, action], i) => ({
  id: i + 1, mood, emoji, kicker, title, quote, cta, action,
}));

/** O chamado do agrado, que troca de palavra ao longo da visita. */
export const AGRADO_CALLS = [
  'Paga um café pro Zé?', 'Desce uma gelada pro Zé', 'Agrada o Zé', 'Bota no chapéu do Zé', 'Um mimo pro Zé?',
  'Manda uma rosa pro Zé', 'Racha uma calabresa?', 'Acende uma vela pro Zé', 'Brinda com o Zé', 'Um charuto de chocolate?',
];

export const personalize = (text: string, fullName?: string | null) => {
  const first = String(fullName || '').trim().split(/\s+/)[0];
  return text.replace(/\{nome\}/g, first ? first[0].toUpperCase() + first.slice(1).toLowerCase() : 'meu camarada');
};

type Kind = 'talk' | 'gift' | 'book';
export type PopupQueue = Record<Kind, number[]> & { shown: number };
/** Ordem em que os assuntos se revezam. */
const TURNS: Kind[] = ['talk', 'talk', 'gift', 'talk', 'book', 'gift'];
export const popupKind = (p: ZePopup): Kind => (p.action === 'agrado' ? 'gift' : p.action === BOOK_ACTION ? 'book' : 'talk');

const shuffle = (list: number[], random: () => number) => {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};
const idsOf = (kind: Kind) => ZE_POPUPS.filter((p) => popupKind(p) === kind).map((p) => p.id);

/** Próximo recado: nenhum volta antes de a fila acabar, e conversa, agrado e livro se revezam. */
export function nextPopup(queue: PopupQueue | null, random: () => number = Math.random): { popup: ZePopup; queue: PopupQueue } {
  const q: PopupQueue = queue ? { talk: [...queue.talk], gift: [...queue.gift], book: [...queue.book], shown: queue.shown } : { talk: [], gift: [], book: [], shown: 0 };
  const key = TURNS[q.shown % TURNS.length];
  if (q[key].length === 0) q[key] = shuffle(idsOf(key), random);
  const id = q[key].shift()!;
  q.shown++;
  return { popup: ZE_POPUPS.find((p) => p.id === id) || ZE_POPUPS[0], queue: q };
}
