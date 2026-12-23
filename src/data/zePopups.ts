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
  [S, '🎩', 'Boas-vindas', 'Que bom te ver, {nome}', 'Sente-se com calma. Conte o que está acontecendo e eu respondo com sinceridade.', 'Conversar', '/chat'],
  [P, '🧐', 'Olho vivo', 'Você já sabe a resposta?', 'Às vezes a gente já percebeu a verdade e só falta coragem de olhar. Vamos olhar juntos.', 'Abrir o jogo', '/chat'],
  [R, '🃏', 'Baralho na mão', 'Corte o monte', 'As cartas estão embaralhadas. Pense na sua pergunta e venha ver o que sai.', 'Tirar minha carta', '/readings'],
  [S, '🐚', 'Mesa de búzios', 'Os búzios estão prontos', 'Dezesseis búzios na mão e uma pergunta no coração. Faça a sua.', 'Jogar os búzios', '/readings'],
  [P, '❤️', 'Assunto do coração', 'É amor ou é ilusão?', 'Coloque os dois nomes na mesa e veja com clareza o que existe entre vocês.', 'Ver a sintonia', '/compatibility'],
  [B, '🥁', 'Roda de samba', 'Tudo tem seu compasso', 'Quem respeita o tempo da música não erra o passo. Em que ritmo anda a sua vida?', 'Contar para Seu Zé', '/chat'],
  [R, '💼', 'Trabalho e dinheiro', 'Pensando em um novo negócio?', 'Emprego, sociedade, venda ou dívida: vamos examinar o caso antes de você decidir.', 'Perguntar do trabalho', '/chat'],
  [S, '🌙', 'Céu de agora', 'Já olhou a lua hoje?', 'Cada fase favorece uma coisa. Veja em qual ela está e o que combina com o momento.', 'Ver a lua de hoje', '/readings'],
  [P, '📓', 'Caderno de {nome}', 'Sonhou esta noite?', 'O sonho some depressa. Anote no diário e, com o tempo, as peças se juntam.', 'Anotar no diário', '/diary'],
  [S, '😇', 'Proteção', 'O seu anjo tem nome', 'São setenta e dois, e um deles rege o dia em que você nasceu.', 'Descobrir meu anjo', '/readings'],
  [R, '👞', 'Sapato engraxado', 'Ande bonito, ande direito', 'Postura e palavra abrem mais portas que pressa. Qual passo você está adiando?', 'Falar com Seu Zé', '/chat'],
  [P, '🚪', 'Porta fechada', 'Empurrou e não abriu?', 'Algumas portas são de puxar. Conte a história e vamos achar o jeito certo.', 'Contar a história', '/chat'],
  [S, '☕', 'Café na Lapa', 'Sem pressa, {nome}', 'Hoje a gente cuida de uma coisa de cada vez. Por onde você quer começar?', 'Começar', '/chat'],
  [R, '🎲', 'Dados na mesa', 'Deixe os dados falarem', 'Três dados, uma dúvida e um recado direto.', 'Lançar os dados', '/readings'],
  [P, '🪞', 'Espelho', 'E a sua parte nisso?', 'Falar do outro é fácil. Crescer começa quando a gente se olha com honestidade.', 'Quero refletir', '/chat'],
  [B, '🌹', 'Falange', 'Conheça as guardiãs da casa', 'Padilha, Mulambo, Quitéria, Cigana: cada uma com seu ponto e sua oferenda. Chegue com respeito.', 'Conhecer a Falange', '/pombagiras'],
  [S, '🕯️', 'Biblioteca da casa', 'Qual vela acender?', 'Cores, dias e intenções, tudo explicado na nossa biblioteca.', 'Abrir a biblioteca', '/library'],
  [P, '🐍', 'Prudência', 'Nem todo sorriso é amigo', 'Desconfiar de tudo faz mal; confiar em todos também. Vamos olhar essa pessoa com cuidado?', 'Perguntar de alguém', '/chat'],
  [R, '🔢', 'Numerologia', 'O seu nome também é número', 'Do nome e da data saem o seu caminho de vida e os seus talentos.', 'Fazer numerologia', '/readings'],
  [S, '🌴', 'Brisa do Rio', 'Respire um instante', 'Decisão boa nasce de cabeça fresca. Tome uma água e me explique com calma.', 'Me explicar', '/chat'],
  [P, '⏳', 'Tempo', 'Ainda esperando a mensagem?', 'Quem quer estar presente encontra um jeito. O que essa espera está ensinando?', 'Falar sobre isso', '/chat'],
  [R, '🗝️', 'Encruzilhada', 'Dois caminhos à frente?', 'Um pode ser o mais bonito e o outro, o mais certo. Vamos olhar os dois.', 'Pedir direção', '/chat'],
  [S, '📖', 'Consulta ao livro', 'Pergunte que eu procuro', 'Odù, ebó, ponto, erva, orixá: diga o assunto e eu busco no livro da casa.', 'Perguntar do livro', '/chat'],
  [B, '🎶', 'Silêncio', 'O samba também tem pausa', 'É no silêncio entre as notas que a música respira. Você tem descansado?', 'Conversar um pouco', '/chat'],
  [P, '🌪️', 'Cabeça cheia', 'Muita coisa ao mesmo tempo?', 'Escolha o problema que mais pesa. Os outros esperam a vez deles.', 'Escolher um', '/chat'],
  [R, '⭐', 'Mapa do céu', 'O que o céu diz de você?', 'Sol, lua e hora do dia numa leitura feita para o seu momento.', 'Ver astrologia', '/readings'],
  [S, '🤝', 'Palavra dada', 'Promessa é compromisso', 'O que você prometeu a si mesmo no começo do ano? Ainda dá tempo.', 'Retomar o plano', '/chat'],
  [P, '🎩', 'Elegância', 'Responder com raiva sai caro', 'Respire, pense e só depois fale. Um homem de respeito mede a palavra.', 'Pensar comigo', '/chat'],
  [R, '🃏', 'Baralho cigano', 'Trinta e seis cartas, um recado', 'Cavaleiro, navio, coração. Qual delas veio para você hoje?', 'Abrir o baralho cigano', '/readings'],
  [S, '👀', 'Visita', 'Faz tempo que não conversamos', 'Passei para saber se está tudo bem com você, {nome}.', 'Estou aqui, Zé', '/chat'],
  [P, '💔', 'Saudade', 'Volta ou não volta?', 'Antes de perguntar se volta, pense: fazia bem ou era costume?', 'Falar dessa saudade', '/chat'],
  [R, '🌅', 'Dia novo', 'Hoje é uma página em branco', 'O que você pode fazer até a noite para se orgulhar do dia?', 'Planejar o dia', '/chat'],
  [S, '🧿', 'Olho-grande', 'Sentindo o ambiente pesado?', 'Pode ser inveja, pode ser cansaço. Vamos ver com calma antes de culpar alguém.', 'Tirar a dúvida', '/chat'],
  [P, '⚖️', 'Justiça', 'O certo continua certo', 'Mesmo quando ninguém está olhando. Conte o caso e eu digo o que penso.', 'Contar o caso', '/chat'],
  [R, '📿', 'Ifá', 'Duzentos e cinquenta e seis caminhos', 'Um desses odùs guarda uma história parecida com a sua.', 'Consultar o Ifá', '/readings'],
  [B, '👥', 'Amizade', 'Quem fica quando a festa acaba?', 'Amigo de verdade ajuda a recolher as cadeiras. Quem são os seus?', 'Falar dos amigos', '/chat'],
  [S, '🔁', 'Repetição', 'A mesma história outra vez?', 'Quando a vida repete a lição, é porque falta aprender um pedaço. Vamos achar qual.', 'Achar a lição', '/chat'],
  [P, '🤐', 'Discrição', 'Guarde bem os seus planos', 'Nem todos precisam saber antes da hora. Trabalhe em silêncio e deixe o resultado falar.', 'Falar em particular', '/chat'],
  [R, '🪙', 'Três moedas', 'Uma resposta rápida', 'Você pergunta, as moedas caem e a leitura vem direta.', 'Jogar as moedas', '/readings'],
  [S, '🏠', 'O seu painel', 'Tudo em um só lugar', 'Créditos, consultas, diário e oráculos ficam organizados no seu painel.', 'Ver meu painel', '/dashboard'],
  [P, '🌊', 'Maré', 'Remando contra a corrente?', 'Às vezes é coragem, às vezes é teimosia. Vamos descobrir qual é a sua?', 'Ver a maré', '/chat'],
  [R, '🔤', 'Cabala', 'Uma letra para o seu momento', 'São vinte e duas letras, cada uma com um ensinamento.', 'Tirar minha letra', '/readings'],
  [S, '🧹', 'Casa limpa', 'Abra espaço para o novo', 'Mágoa antiga também ocupa lugar. O que você já pode deixar ir?', 'Começar a limpeza', '/chat'],
  [P, '💬', 'Pergunta certa', 'Pergunte melhor, receba melhor', 'Troque “o que vai acontecer?” por “o que eu posso fazer?” e veja a diferença.', 'Refazer a pergunta', '/chat'],
  [R, '📜', 'As suas leituras', 'Releia o que já saiu', 'Alguns recados só fazem sentido depois de um tempo.', 'Rever consultas', '/readings?historico=1'],
  [B, '🎭', 'Verdade', 'Aqui você não precisa fingir', 'Como você está de verdade? Pode falar sem medo de julgamento.', 'Falar a verdade', '/chat'],
  [S, '🛵', 'Correria', 'O dia está apertado?', 'Uma frase já basta. Diga a dúvida e eu respondo sem rodeio.', 'Perguntar rapidinho', '/chat'],
  [P, '🚦', 'Sinal amarelo', 'Essa decisão pode esperar?', 'Escolha feita com sono ou com raiva costuma custar caro. Vamos pensar antes.', 'Pensar antes', '/chat'],
  [R, '🪴', 'Colheita', 'Tudo tem sua hora', 'O que você plantou está crescendo, mesmo que ainda não apareça.', 'Ver meu caminho', '/chat'],
  [S, '🎯', 'Foco', 'Uma coisa de cada vez', 'Quem mira em tudo não acerta em nada. Qual é a prioridade desta semana?', 'Escolher o alvo', '/chat'],
  [P, '🌌', 'Sonho', 'Alguém do passado apareceu?', 'Nem todo sonho é aviso, mas todo sonho merece ser lembrado. Anote.', 'Anotar o sonho', '/diary'],
  [R, '🏆', 'Força', 'Você já venceu dias piores', 'Lembre de um deles agora. A mesma força continua aí.', 'Lembrar comigo', '/chat'],
  [S, '🌿', 'Ervas', 'O cheiro da arruda', 'Banhos e ervas, com o modo de preparar, na nossa biblioteca.', 'Ver as ervas', '/library'],
  [P, '📵', 'Descanso', 'Cuide da sua própria vida', 'Olhar a vida dos outros não resolve a nossa. O que você está sentindo?', 'Falar do que dói', '/chat'],
  [R, '💃', 'Encontro', 'Alguém novo no seu caminho?', 'Conheça a sintonia de vocês antes de entregar o coração.', 'Ver compatibilidade', '/compatibility'],
  [S, '🫶', 'Companhia', 'Você não está só, {nome}', 'Se o peito apertar, procure um amigo, a família, ou venha conversar. Só não se cale.', 'Quero conversar', '/chat'],
];

const AGRADO: Row[] = [
  [B, '🍺', 'Agrado do Zé', 'Uma cerveja bem gelada?', 'Se a conversa ajudou e você quiser oferecer uma cerveja a Seu Zé, ele brinda com gosto.', 'Oferecer a cerveja', 'agrado'],
  [B, '🥃', 'Balcão da Lapa', 'Uma dose, com respeito', 'Um bom uísque em copo baixo. Seu Zé aprecia, e não esconde que gosta de ser lembrado.', 'Oferecer a dose', 'agrado'],
  [S, '🍫', 'Doçura', 'Um charuto de chocolate', 'Não faz fumaça e adoça a conversa. É um dos agrados preferidos da casa.', 'Oferecer o charuto', 'agrado'],
  [B, '🍽️', 'Mesa posta', 'Calabresa acebolada', 'Com limão ao lado, como manda a tradição do boteco. Divide a porção com Seu Zé?', 'Dividir a porção', 'agrado'],
  [R, '🕯️', 'Firmeza', 'Uma vela na mesa', 'Vermelha, preta e branca são as cores da casa. Quem quiser firmar a sua é bem-vindo.', 'Oferecer uma vela', 'agrado'],
  [S, '🥜', 'Petisco', 'Um agrado simples também vale', 'Um pratinho de amendoim e a prosa vai longe. O carinho está no gesto.', 'Oferecer o petisco', 'agrado'],
  [B, '🎩', 'Chapéu na mesa', 'O artista agradece', 'No fim do samba, passa-se o chapéu, e cada um contribui como quer.', 'Colocar no chapéu', 'agrado'],
  [B, '☕', 'Cafezinho', 'Aceita pagar um café?', 'Café passado na hora e boa conversa. Fica a seu critério.', 'Pagar o café', 'agrado'],
  [S, '🙏', 'Gratidão', 'A palavra ajudou, {nome}?', 'Se quiser agradecer com um agrado, Seu Zé recebe com alegria.', 'Agradecer', 'agrado'],
  [R, '🪙', 'Reciprocidade', 'É dando que se recebe', 'Tudo no mundo tem seu valor, e o carinho também. O tamanho do agrado é você quem escolhe.', 'Escolher o valor', 'agrado'],
  [B, '🧀', 'Tábua da casa', 'Queijo, azeitona e conversa', 'Mesa boa se completa com gente boa. Quer completar o prato?', 'Completar o prato', 'agrado'],
  [S, '🌹', 'Lapela', 'Uma rosa para o terno', 'Terno preto pede uma rosa vermelha. Quer oferecer a de hoje?', 'Oferecer a rosa', 'agrado'],
  [B, '🎂', 'Comemoração', 'Alcançou uma graça?', 'Vitória boa se comemora em companhia. Brinde com Seu Zé.', 'Brindar', 'agrado'],
  [R, '👔', 'Elegância', 'Uma gravata vermelha nova', 'Para combinar com a fita do chapéu. Seu Zé preza pela boa apresentação.', 'Presentear a gravata', 'agrado'],
  [S, '🏮', 'Casa aberta', 'Ajude a manter a luz acesa', 'O seu agrado ajuda a casa a continuar funcionando. Não muda a sua consulta, mas faz diferença.', 'Ajudar a casa', 'agrado'],
  [B, '🍢', 'Tira-gosto', 'Ovo de codorna e limão', 'Seu Zé é elegante, mas não dispensa um petisco de boteco.', 'Oferecer o prato', 'agrado'],
  [P, '🤝', 'Sinceridade', 'Agrado é carinho', 'Não compra sorte, amor nem proteção. É só um gesto de quem gosta da casa.', 'Fazer um carinho', 'agrado'],
  [B, '🥁', 'Pandeiro', 'O couro do pandeiro gastou', 'De tanto samba, chegou a hora de trocar. Quer ajudar no conserto?', 'Ajudar no pandeiro', 'agrado'],
  [S, '🍂', 'Fumo de corda', 'O cachimbo está vazio', 'Um pouco de fumo e a conversa ganha outro sabor.', 'Encher o cachimbo', 'agrado'],
  [R, '🎁', 'Surpresa', 'Presente sem data marcada', 'Os melhores chegam sem motivo. Seu Zé gosta de ser surpreendido.', 'Fazer uma surpresa', 'agrado'],
  [B, '🍋', 'Caldinho', 'Um caldinho para a noite', 'Feijão, limão e boa companhia. Quem oferece senta junto à mesa.', 'Oferecer o caldinho', 'agrado'],
  [S, '📿', 'Fio de contas', 'Uma conta a mais no fio', 'Vermelho, preto e branco. Quem quiser somar a sua está convidado.', 'Somar uma conta', 'agrado'],
  [B, '🎸', 'Violão afinado', 'Peça uma música', 'O músico toca com prazer e nunca recusou um agrado.', 'Agradar o músico', 'agrado'],
  [S, '💛', 'Até breve', 'Volte sempre, {nome}', 'Com agrado ou sem agrado, a sua cadeira está guardada.', 'Deixar um agrado', 'agrado'],
];

export const BOOK_ACTION = '/#livro';
const LIVRO_RECADOS: Row[] = [
  [R, '📖', 'O livro da casa', '3.985 páginas de fundamento', 'O livro que serve de base às consultas desta casa, inteiro na sua mão.', 'Ver o livro', BOOK_ACTION],
  [P, '🔎', 'Para quem estuda', 'Cansado de pedaços soltos?', 'Em vez de juntar um recorte aqui e outro ali, tenha tudo organizado em um só lugar.', 'Quero estudar melhor', BOOK_ACTION],
  [S, '📿', 'Ifá completo', 'Os 256 odùs, um por um', 'Itans, conselhos, ebós e o que cada odù diz na consulta.', 'Conhecer o livro', BOOK_ACTION],
  [R, '🃏', 'Para quem joga', 'Responda com fundamento', 'Quem lê cartas ou búzios para outras pessoas precisa de uma boa fonte ao lado.', 'Ter no meu acervo', BOOK_ACTION],
  [B, '💰', 'Faça a conta', 'Menos de 10 centavos a página', 'São R$ 387 por uma biblioteca inteira. Um pagamento, e o livro é seu.', 'Quero o meu', BOOK_ACTION],
  [S, '🌹', 'Exu e Pombagira', 'As 81 oferendas reunidas', 'E também pontos cantados, assentamentos e falanges, em linguagem clara.', 'Folhear o livro', BOOK_ACTION],
  [P, '📜', 'Doze partes', 'São Cipriano também está lá', 'Do Ifá à Goetia, da Jurema aos oráculos: doze partes em um só volume.', 'Ver as 12 partes', BOOK_ACTION],
  [R, '📲', 'PDF no seu e-mail', 'Leia onde quiser', 'No celular, no tablet ou no computador, com busca por qualquer assunto.', 'Como comprar', BOOK_ACTION],
  [B, '🎁', 'Presente', 'Para quem é do axé', 'Tem alguém de santo na família? É um presente para a vida inteira.', 'Presentear com o livro', BOOK_ACTION],
  [S, '✍️', 'Seu Zé recomenda', 'Um livro para a sua estante', 'Dê uma olhada com calma, {nome}. Conhecimento é a melhor herança.', 'Dar uma olhada', BOOK_ACTION],
];

export const ZE_POPUPS: ZePopup[] = [...CONVERSA, ...AGRADO, ...LIVRO_RECADOS].map(([mood, emoji, kicker, title, quote, cta, action], i) => ({
  id: i + 1, mood, emoji, kicker, title, quote, cta, action,
}));

/** O chamado do agrado, que troca de palavra ao longo da visita. */
export const AGRADO_CALLS = [
  'Um café para Seu Zé', 'Uma cerveja para Seu Zé', 'Agrade Seu Zé', 'Um agrado para a casa', 'Uma rosa para Seu Zé',
  'Uma calabresa para a mesa', 'Uma vela para Seu Zé', 'Brinde com Seu Zé', 'Um charuto de chocolate', 'Presenteie Seu Zé',
];

export const personalize = (text: string, fullName?: string | null) => {
  const first = String(fullName || '').trim().split(/\s+/)[0];
  return text.replace(/\{nome\}/g, first ? first[0].toUpperCase() + first.slice(1).toLowerCase() : 'boa companhia');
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
