/** Guias abertos do site: o que o Google lê sem precisar de conta. Texto próprio, sem copiar o livro. */
export interface Guia {
  slug: string;
  titulo: string;
  descricao: string;
  h1: string;
  chamada: string;
  partes: Array<{ t: string; p: string[]; lista?: string[] }>;
  perguntas: Array<[string, string]>;
  botao: string;
}

const CONTA = 'A conta nova ganha 7 créditos e cada consulta usa 5, então dá para fazer a primeira sem pagar.';
const JUIZO = 'É orientação espiritual e entretenimento: não garante resultado e não substitui médico, psicólogo, advogado ou consultor financeiro.';

export const GUIAS: Guia[] = [
  {
    slug: 'ze-pelintra', titulo: 'Quem é Zé Pelintra: história, cores, gostos e como agradar',
    descricao: 'Conheça Zé Pelintra, o malandro da Lapa e príncipe da Jurema: de onde vem, o que gosta, quais as suas cores e como conversar com ele com respeito.',
    h1: 'Quem é Zé Pelintra', chamada: 'Malandro, doutor, conselheiro. Do catimbó do Nordeste aos Arcos da Lapa, Seu Zé é das entidades mais queridas do Brasil.',
    partes: [
      { t: 'Do Nordeste para a Lapa', p: ['Zé Pelintra tem raiz no Catimbó e na Jurema Sagrada do Nordeste, onde é tratado de mestre e de doutor. Com a gente que migrou para o Rio de Janeiro, ele desceu junto e virou rosto da malandragem carioca: samba, boemia, baralho e uma palavra certeira na hora do aperto.', 'Na umbanda ele trabalha na linha dos malandros. Conforme a casa, chega na direita ou na esquerda. Por isso muita gente diz que Seu Zé anda nos dois lados da rua.'] },
      { t: 'O jeito de Seu Zé', p: ['Ele é direto. Escuta, dá uma risada e devolve com uma pergunta que faz a pessoa se enxergar. Não passa a mão na cabeça de quem está errado e não gosta de quem maltrata mulher nem de quem quer levar vantagem nos outros.'], lista: ['Roupa: terno e chapéu com fita. Na nossa casa, terno preto, gravata vermelha e chapéu preto de faixa vermelha', 'Música: samba, pagode e batucada', 'Mesa: petisco de boteco, cerveja, cachaça, charuto', 'Jogo: baralho, dados e moedas'] },
      { t: 'Como chegar em Zé Pelintra', p: ['Com respeito e sinceridade. Conte a situação como ela é, sem enfeite. Seu Zé costuma cobrar atitude: não adianta pedir caminho aberto e ficar sentado na beira da estrada.', 'Quem tem terreiro segue a orientação da casa. Quem não tem pode começar com uma conversa honesta e uma vela, sempre com cuidado com o fogo.'] },
    ],
    perguntas: [['Zé Pelintra é Exu?', 'Depende da casa. Em muitos terreiros ele vem na linha dos malandros, que tem fundamento próprio; em outros trabalha junto dos Exus. Na Jurema, é mestre.'], ['Zé Pelintra ajuda em quê?', 'O povo procura Seu Zé para trabalho, dinheiro, justiça, proteção na rua e assunto de amor. O forte dele é o conselho.'], ['Posso conversar com ele pela internet?', `Aqui você conversa com o personagem Zé Pelintra Carioca, num atendimento automático baseado nos livros da casa. ${JUIZO}`]],
    botao: 'Conversar com Zé Pelintra',
  },
  {
    slug: 'tarot-online', titulo: 'Tarot online com três cartas: como funciona e como perguntar',
    descricao: 'Entenda a tiragem de tarot de três cartas, o que são arcanos maiores e menores e como fazer uma boa pergunta antes de jogar.',
    h1: 'Tarot online: a tiragem de três cartas', chamada: 'Setenta e oito cartas, três posições e uma pergunta bem feita.',
    partes: [
      { t: 'O que tem no baralho', p: ['O tarot completo tem 78 cartas. Os 22 arcanos maiores, como A Estrela, O Louco e A Imperatriz, falam das grandes viradas da vida. Os 56 menores, divididos em Copas, Ouros, Espadas e Paus, mostram o dia a dia: sentimento, dinheiro, conflito e ação.'] },
      { t: 'Passado, presente e tendência', p: ['Na tiragem de três cartas, a primeira mostra de onde a situação vem, a segunda mostra como ela está e a terceira aponta para onde tende a ir se nada mudar. Tendência não é sentença: é justamente o aviso para você agir.', 'No nosso site as cartas são sorteadas na hora, do baralho inteiro. A leitura vem depois e respeita o que saiu.'] },
      { t: 'Como fazer uma boa pergunta', p: ['Pergunta aberta rende mais que pergunta de sim ou não.'], lista: ['Em vez de “ele vai voltar?”, tente “o que eu preciso entender sobre essa separação?”', 'Em vez de “vou ficar rico?”, tente “o que está travando meu dinheiro?”', 'Fale de uma coisa por vez', 'Não repita a mesma pergunta no mesmo dia: dê tempo ao assunto'] },
    ],
    perguntas: [['A carta da Morte é ruim?', 'Quase sempre fala de fim de ciclo e mudança, não de morte física. É uma das cartas mais mal compreendidas do baralho.'], ['Preciso saber tarot para jogar?', 'Não. Você faz a pergunta e recebe a leitura explicada.'], ['Quanto custa?', CONTA]],
    botao: 'Tirar minhas cartas',
  },
  {
    slug: 'jogo-de-buzios-online', titulo: 'Jogo de búzios online: o que é, como se lê e o que perguntar',
    descricao: 'O que é o jogo de búzios, como as 16 conchas indicam o odù, a diferença entre búzios e tarot e o que perguntar na consulta.',
    h1: 'Jogo de búzios online', chamada: 'Dezesseis conchas na mesa. As que caem abertas dizem qual odù está falando.',
    partes: [
      { t: 'O que são os búzios', p: ['O jogo de búzios, ou mérìndínlógún, chegou ao Brasil com os povos iorubás e é um dos oráculos centrais do candomblé. Dezesseis búzios são lançados, e a contagem dos que caem abertos leva a um odù: um caminho, com suas histórias, conselhos e cuidados.'] },
      { t: 'Como é a consulta aqui', p: ['Temos duas formas. O Jogo de Búzios faz uma caída. O Búzios Completo faz duas, para olhar o assunto por mais de um lado. Nas duas, a queda é sorteada na hora e a explicação segue o livro da casa.', 'O jogo feito por um sacerdote, com fundamento e orixá assentado, é outra coisa e tem o seu lugar. Aqui é uma orientação para refletir, não uma obrigação religiosa.'] },
      { t: 'Búzios ou tarot?', p: ['Quem quer o olhar da tradição dos orixás, com odù e ebó, costuma preferir os búzios. Quem quer entender uma situação por imagens e etapas se dá bem com o tarot.'] },
    ],
    perguntas: [['Os búzios dizem quem é meu orixá de cabeça?', 'Essa resposta cabe a um pai ou mãe de santo, em jogo presencial. Um site sério não crava orixá de ninguém.'], ['O que é ebó?', 'É a oferenda ou limpeza que a tradição ensina para equilibrar um caminho. Quem determina e conduz é o sacerdote.'], ['Quanto custa?', CONTA]],
    botao: 'Jogar os búzios',
  },
  {
    slug: 'baralho-cigano-online', titulo: 'Baralho cigano online: as 36 cartas e como ler três delas',
    descricao: 'Conheça o baralho cigano (Lenormand), o que dizem cartas como O Cavaleiro, A Âncora e O Coração e como funciona a tiragem de três cartas.',
    h1: 'Baralho cigano online', chamada: 'Trinta e seis cartas, sem rodeio. É o baralho de quem quer resposta prática.',
    partes: [
      { t: 'De onde vem', p: ['O baralho que o Brasil chama de cigano é o Petit Lenormand, um jogo de 36 cartas que nasceu na Europa e aqui ganhou alma de povo cigano. As figuras são simples: um cavaleiro, um navio, uma casa, uma chave. Cada uma dá um recado direto.'] },
      { t: 'Algumas cartas que aparecem muito', p: ['O sentido muda com a pergunta e com as cartas vizinhas, mas dá para ter uma ideia:'], lista: ['O Cavaleiro: notícia chegando, movimento', 'O Trevo: sorte pequena, que passa rápido', 'A Âncora: firmeza, trabalho, estabilidade', 'O Coração: afeto e desejo sincero', 'A Chave: solução, porta que abre'] },
      { t: 'A tiragem de três cartas', p: ['A primeira mostra o cenário, a segunda o ponto de atenção e a terceira a direção. É rápida e funciona muito bem para trabalho, dinheiro e relacionamento.'] },
    ],
    perguntas: [['Baralho cigano e tarot são a mesma coisa?', 'Não. O tarot tem 78 cartas e conversa por arquétipos; o cigano tem 36 e fala do cotidiano, mais ao pé da letra.'], ['Serve para amor?', 'Serve. É um dos assuntos em que ele é mais procurado.'], ['Quanto custa?', CONTA]],
    botao: 'Abrir o baralho cigano',
  },
  {
    slug: 'ifa-256-odus', titulo: 'Os 256 odùs de Ifá: o que são e como se formam',
    descricao: 'O que é Ifá, como os 16 odùs maiores se combinam em 256, o que são ire e osogbo e como consultar um odù online.',
    h1: 'Os 256 odùs de Ifá', chamada: 'Dezesseis odùs principais que se cruzam entre si. Cada encontro é uma história.',
    partes: [
      { t: 'O que é Ifá', p: ['Ifá é o sistema de sabedoria do povo iorubá, ligado a Ọ̀rúnmìlà, o orixá do conhecimento e do destino. Em 2005 a UNESCO reconheceu o sistema de adivinhação Ifá como patrimônio da humanidade.', 'O saber fica guardado nos odùs. Cada odù reúne versos, histórias (os itans), conselhos, proibições e oferendas.'] },
      { t: 'Por que são 256', p: ['São 16 odùs maiores, os Méjì. Quando a metade direita de um se une à metade esquerda de outro, nasce um odù composto. Dezesseis vezes dezesseis dá 256.'] },
      { t: 'Ire e osogbo', p: ['Na consulta, ire é o caminho de bênção e osogbo é o caminho de dificuldade. Osogbo não é castigo: é aviso do que precisa de cuidado.'] },
    ],
    perguntas: [['Esse jogo substitui o babalaô?', 'Não. O babalaô é quem consulta com opelé ou ikins, define ebó e conduz rito. Aqui você conhece o odù sorteado e o que o livro da casa ensina sobre ele.'], ['Posso perguntar de um odù específico?', 'Pode. No chat, escreva o nome dele, por exemplo “o que Òdí Méjì diz sobre dinheiro?”.'], ['Quanto custa?', CONTA]],
    botao: 'Consultar o Ifá',
  },
  {
    slug: 'numerologia-do-nome', titulo: 'Numerologia: como calcular o seu número do caminho de vida',
    descricao: 'Aprenda a calcular o número do caminho de vida pela data de nascimento, com exemplo passo a passo, e o que cada número de 1 a 9 costuma indicar.',
    h1: 'Numerologia: o número do caminho de vida', chamada: 'Pega papel e caneta que a conta é mole.',
    partes: [
      { t: 'Como fazer a conta', p: ['Some todos os algarismos da sua data de nascimento e vá somando o resultado até sobrar um só. Exemplo: 15/05/1990 fica 1+5+0+5+1+9+9+0 = 30, e 3+0 = 3. O caminho de vida é 3.', 'Muitas escolas não reduzem 11, 22 e 33, chamados de números mestres.'] },
      { t: 'O que cada número costuma indicar', p: ['Pense neles como um tema que se repete na vida, não como um destino fechado.'], lista: ['1: iniciativa e independência', '2: parceria e escuta', '3: comunicação e alegria', '4: trabalho e estrutura', '5: mudança e liberdade', '6: família e cuidado', '7: estudo e silêncio', '8: dinheiro e poder', '9: entrega e fechamento de ciclo'] },
      { t: 'E o nome?', p: ['As letras também viram números. Do nome completo saem o número de expressão, que mostra os seus talentos, e o número da alma, tirado das vogais, que mostra o que você deseja por dentro. Use o nome de registro.'] },
    ],
    perguntas: [['Uso o nome de casada?', 'Para o cálculo principal, use o nome completo de nascimento.'], ['O ano pessoal muda todo ano?', 'Muda. Ele mostra o clima do ano para você, num ciclo de nove anos.'], ['Quanto custa a leitura completa?', CONTA]],
    botao: 'Fazer minha numerologia',
  },
  {
    slug: 'cabala-22-letras', titulo: 'As 22 letras da Cabala e o seu significado',
    descricao: 'O que são as 22 letras hebraicas na Cabala, a sua ligação com a Árvore da Vida e com os arcanos do tarot, e como tirar três letras.',
    h1: 'As 22 letras da Cabala', chamada: 'De Alef a Tav, cada letra é som, número e caminho.',
    partes: [
      { t: 'Letras que são mais que letras', p: ['No alfabeto hebraico cada letra tem um valor numérico e um nome que quer dizer alguma coisa: Alef é boi, Bet é casa, Gimel é camelo. A Cabala vê nelas as peças com que o mundo foi construído.'] },
      { t: 'A Árvore da Vida', p: ['A Árvore tem dez esferas, as sefirot, ligadas por vinte e dois caminhos, um para cada letra. Na tradição hermética, cada caminho também conversa com um dos 22 arcanos maiores do tarot.'] },
      { t: 'Como é a tiragem', p: ['Aqui saem três letras diferentes: a situação, o desafio e a direção. A leitura junta o sentido da palavra, o caminho na Árvore e o arcano correspondente.'] },
    ],
    perguntas: [['Preciso saber hebraico?', 'Não. Cada letra vem com nome e explicação em português.'], ['É a Cabala judaica?', 'A raiz é judaica. A ligação com o tarot veio depois, com a tradição hermética europeia.'], ['Quanto custa?', CONTA]],
    botao: 'Tirar minhas letras',
  },
  {
    slug: 'anjo-da-guarda-72-anjos', titulo: 'Qual é o meu anjo da guarda? Os 72 anjos da Cabala por data',
    descricao: 'Descubra como a data de nascimento indica o seu anjo da guarda entre os 72 anjos da Cabala e o que são os coros angélicos.',
    h1: 'Qual é o meu anjo da guarda?', chamada: 'São setenta e dois na lista, e um deles bate com a sua data de nascimento.',
    partes: [
      { t: 'Os 72 anjos', p: ['A tradição cabalística tira 72 nomes de três versículos do Êxodo. Cada nome virou um anjo, com um coro, um arcanjo regente e um período do ano.'] },
      { t: 'Como a data mostra o anjo', p: ['O zodíaco tem 360 graus. Divididos por 72, dá 5 graus para cada anjo, mais ou menos cinco dias do ano. O anjo que rege os dias do seu aniversário é o seu guardião.', 'As datas podem variar um dia de uma tabela para outra, porque o Sol não muda de grau sempre à mesma hora.'] },
      { t: 'O que você recebe', p: ['A consulta mostra o seu anjo guardião, pela data, e também um anjo mensageiro, sorteado para o assunto que você perguntou.'] },
    ],
    perguntas: [['O anjo muda durante a vida?', 'O guardião da data não muda. O mensageiro muda a cada consulta.'], ['Preciso da hora de nascimento?', 'Não é obrigatória, mas ajuda quem nasceu na virada entre dois anjos.'], ['Quanto custa?', CONTA]],
    botao: 'Descobrir meu anjo',
  },
  {
    slug: '72-daimons', titulo: 'Os 72 daimons da Goetia: o que são, sem medo e sem exagero',
    descricao: 'De onde vêm os 72 espíritos da Goetia, qual a diferença entre daimon e demônio e como funciona a consulta com o anjo de equilíbrio.',
    h1: 'Os 72 daimons da Goetia', chamada: 'Assunto que muita gente procura escondido. Aqui a gente fala de frente.',
    partes: [
      { t: 'De onde vêm', p: ['A Goetia é a primeira parte de um livro de magia do século XVII conhecido como a Chave Menor de Salomão. Ela lista 72 espíritos, com título de nobreza e aquilo que cada um ensina ou governa.'] },
      { t: 'Daimon ou demônio?', p: ['Para os gregos, daimon era um espírito intermediário, nem bom nem mau por natureza. O sentido de demônio veio depois, com a leitura cristã. Usamos a palavra antiga porque ela descreve melhor o que a pessoa busca: olhar para a própria sombra.'] },
      { t: 'Como é a consulta', p: ['Sai um daimon para o seu assunto e, junto dele, o anjo que faz o equilíbrio. É uma leitura para refletir. Não fazemos evocação, pacto nem ritual.'] },
    ],
    perguntas: [['É perigoso?', 'A consulta é uma leitura de texto e não envolve ritual. Se o tema mexe com você, escolha outro oráculo.'], ['Isso é da umbanda?', 'Não. É da magia europeia. Exu e Pombagira são da nossa tradição e não têm nada a ver com demônio.'], ['Quanto custa?', CONTA]],
    botao: 'Fazer a consulta',
  },
  {
    slug: 'fases-da-lua', titulo: 'Fases da lua: o que fazer em cada uma e a lua de hoje',
    descricao: 'Lua nova, crescente, cheia e minguante: o que a tradição recomenda em cada fase, para cabelo, plantio, limpeza e começos.',
    h1: 'As fases da lua e o que fazer em cada uma', chamada: 'A lua mexe com a maré. O povo antigo garante que mexe com a gente também.',
    partes: [
      { t: 'As quatro fases', p: ['O ciclo completo leva cerca de 29 dias e meio.'], lista: ['Nova: recolher, planejar, plantar a intenção', 'Crescente: começar, crescer, atrair', 'Cheia: agradecer, celebrar, pedir com força', 'Minguante: limpar, cortar, encerrar'] },
      { t: 'No costume popular', p: ['Muita gente corta o cabelo na crescente para crescer mais depressa e na minguante para demorar. Banho de limpeza e faxina costumam ficar para a minguante; abertura de caminho, para a crescente.', 'É tradição, não ciência. Vale como ritmo para organizar a vida.'] },
      { t: 'A lua e o signo de agora', p: ['Além da fase, a lua passa por um signo a cada dois dias e meio, mais ou menos. A nossa leitura Lua e Céu de Agora calcula, na hora, a fase, o signo da lua e a hora planetária.'] },
    ],
    perguntas: [['Lua em Câncer é boa para quê?', 'Para casa, família e cuidado. É o signo da própria lua.'], ['A fase muda conforme o país?', 'A fase é a mesma no mundo todo. O que muda é a hora do relógio.'], ['Quanto custa a leitura?', CONTA]],
    botao: 'Ver a lua de agora',
  },
  {
    slug: 'compatibilidade-amorosa', titulo: 'Compatibilidade amorosa: signos, números e cartas do casal',
    descricao: 'Como funciona a compatibilidade amorosa por nome e data de nascimento: signo, numerologia, cabala e tarot do casal, e o que ela não diz.',
    h1: 'Compatibilidade amorosa', chamada: 'Paixão de verdade ou fogo de palha? Bota os dois nomes na mesa.',
    partes: [
      { t: 'O que entra na conta', p: ['A Sintonia Amorosa cruza o nome completo e a data de nascimento das duas pessoas: os signos, os números de cada um, a cabala e uma tiragem de tarot para o casal.'] },
      { t: 'O que o resultado mostra', p: ['Onde vocês se entendem fácil, onde dá faísca e o que cada um precisa ceder. Porcentagem alta não segura namoro sozinha, e porcentagem baixa não condena ninguém.'] },
      { t: 'O que nenhum jogo responde', p: ['Oráculo nenhum prova traição nem decide por você. E se existe medo, controle ou agressão, isso não é incompatibilidade: procure ajuda. O Ligue 180 atende de graça, a qualquer hora.'] },
    ],
    perguntas: [['Preciso da hora de nascimento?', 'Não. Nome completo e data bastam.'], ['Serve para amizade ou sócio?', 'A leitura foi pensada para o casal.'], ['Quanto custa?', CONTA]],
    botao: 'Ver nossa sintonia',
  },
  {
    slug: 'exus-e-pombagiras', titulo: 'Exus e Pombagiras: quem são Tranca-Rua, Maria Padilha e a falange',
    descricao: 'Quem são os Exus e Pombagiras da umbanda, por que Exu não é o diabo e quem são Tranca-Rua, Maria Padilha, Maria Mulambo e a Cigana.',
    h1: 'Exus e Pombagiras', chamada: 'Guardiões da rua, da encruzilhada e do cemitério. Chega com respeito que a casa te apresenta.',
    partes: [
      { t: 'Exu não é o diabo', p: ['Exu é, para os iorubás, o orixá mensageiro: sem ele nenhuma oferenda chega. A imagem de diabo foi colocada por missionários que não entenderam o que viam. Na umbanda, chamamos de Exus e Pombagiras os espíritos que trabalham na linha da esquerda, abrindo caminho e cobrando o certo.'] },
      { t: 'Alguns nomes conhecidos', p: ['Cada um tem seu ponto cantado, seu lugar e seu jeito:'], lista: ['Tranca-Rua: guarda os caminhos, abre e fecha', 'Tiriri: ligeiro, chega à meia-noite', 'Exu Veludo: da meia-noite e da encruzilhada', 'Maria Padilha: rainha da encruzilhada, senhora do amor e da palavra', 'Maria Mulambo: conhece a dor de perto e levanta quem caiu', 'Pombagira Cigana: da estrada, das cartas e da liberdade'] },
      { t: 'Como a Falange funciona no site', p: ['A página Falange reúne 96 entidades com o que o livro da casa traz de cada uma: ponto, oferenda, falange e assentamento. Você também pode pedir o conselho de quem escolher.'] },
    ],
    perguntas: [['Pombagira só ajuda no amor?', 'Não. Ela trabalha também com autoestima, dinheiro, proteção e corte de demanda.'], ['Posso fazer oferenda em casa?', 'Oferenda tem fundamento. O melhor é ter a orientação de um terreiro, cuidar do fogo e não deixar lixo na natureza.'], ['Quanto custa o conselho?', CONTA]],
    botao: 'Conhecer a Falange',
  },
  {
    slug: 'baralho-moedas-e-dados', titulo: 'Baralho comum, moedas e dados: oráculos de boteco para uma resposta rápida',
    descricao: 'Como ler o baralho comum de 52 cartas, três moedas e três dados: o sentido dos naipes, das caras e coroas e das somas.',
    h1: 'Baralho comum, moedas e dados', chamada: 'Oráculo de malandro: cabe no bolso e resolve no balcão.',
    partes: [
      { t: 'O baralho de 52 cartas', p: ['É o mesmo do buraco e da sueca. Cada naipe cuida de um assunto:'], lista: ['Copas: coração, família, afeto', 'Ouros: dinheiro, trabalho, recurso', 'Espadas: dor, decisão, conflito', 'Paus: ação, luta, crescimento'] },
      { t: 'Três moedas', p: ['Três moedas para o alto e quatro combinações possíveis: três caras, duas caras, uma cara ou nenhuma. É o jogo para quando você precisa saber se avança, espera ou repensa.'] },
      { t: 'Três dados', p: ['A soma vai de 3 a 18. Soma baixa pede base e paciência; soma alta pede movimento. Quando dois dados repetem o número, o recado pede atenção dobrada.'] },
    ],
    perguntas: [['Isso é jogo de azar?', 'Não. Não tem aposta nem prêmio: é leitura.'], ['Qual é o mais rápido?', 'As moedas. Uma pergunta, uma jogada, um recado.'], ['Quanto custa?', CONTA]],
    botao: 'Escolher meu jogo',
  },
  {
    slug: 'como-funciona', titulo: 'Como funciona o portal Zé Pelintra Carioca: consultas, créditos e segurança',
    descricao: 'Veja como criar a conta, ganhar 7 créditos, fazer a primeira consulta, comprar créditos pelo Mercado Pago e instalar o aplicativo.',
    h1: 'Como funciona o portal', chamada: 'Sem letra miúda: é criar a conta, perguntar e pronto.',
    partes: [
      { t: 'Em quatro passos', p: ['Do cadastro à resposta leva poucos minutos.'], lista: ['Crie a conta com e-mail ou Google e informe a data de nascimento', 'Receba 7 créditos de boas-vindas', 'Pergunte no chat ou escolha um oráculo: cada consulta usa 5 créditos', 'Releia quando quiser em Minhas consultas, sem gastar de novo'] },
      { t: 'Preços', p: ['Prata: R$ 50, com 30 créditos. Ouro: R$ 100, com 65. Diamante: R$ 150, com 110. O pagamento é pelo Mercado Pago, no Pix ou cartão. Se uma consulta falhar, os créditos voltam.'] },
      { t: 'Quem responde', p: ['As respostas vêm de um atendimento automático, na voz do personagem Zé Pelintra Carioca e com base nos livros da casa. Cartas, búzios, moedas e dados são sorteados de verdade, na hora.', JUIZO] },
      { t: 'No celular', p: ['O site vira aplicativo: toque em Baixar App. No iPhone, abra no Safari, toque em Compartilhar e em Adicionar à Tela de Início.'] },
    ],
    perguntas: [['O agrado pelo LivePix é obrigatório?', 'Não. É voluntário e não muda a sua consulta.'], ['Como apago minha conta?', 'Na página de Privacidade, dentro do site, ou na página Excluir conta, no rodapé.']],
    botao: 'Criar minha conta',
  },
];
