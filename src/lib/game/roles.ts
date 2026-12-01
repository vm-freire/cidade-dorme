export type Team = "vila" | "lobos" | "seita" | "solo";

export type RoleId =
  | "aldeao" | "lobisomem" | "vidente" | "medico" | "vingador" | "bruxa"
  | "aprendiz" | "pacifista" | "padre" | "prefeito" | "guarda" | "detetive"
  | "sabio" | "vidente_aura" | "principe" | "irmao"
  | "cientista" | "cacador_cabecas" | "valentao" | "menino" | "dama" | "vovo"
  | "bebado" | "idiota" | "pistoleiro" | "vigilante" | "franco" | "cacador_feras"
  | "lobo_solitario" | "filhote" | "amaldicoado" | "feiticeira" | "gatinho"
  | "lobo_vidente" | "alfa" | "sombrio" | "pesadelos"
  | "assassino" | "inquisidor" | "ladrao" | "lider_seita" | "cupido" | "bobo"
  | "medium" | "incendiario" | "presidente"
  | "jornalista" | "coveiro" | "sonambulo" | "hacker";

export type Category = "basicas" | "felizes" | "irritados" | "lobos" | "avancadas" | "extras";

export interface RoleDef {
  id: RoleId;
  name: string;
  icon: string;
  team: Team;
  category: Category;
  /** peso para o medidor de equilíbrio (+ ajuda a vila, - ajuda os lobos) */
  weight: number;
  short: string;
  desc: string;
  /** máximo permitido na sala */
  max?: number;
}

export const CATEGORY_NAMES: Record<Category, string> = {
  basicas: "Básicas",
  felizes: "Aldeões felizes",
  irritados: "Aldeões irritados",
  lobos: "Lobisomens",
  avancadas: "Avançadas",
  extras: "Extras (novas)",
};

const R = (d: RoleDef) => d;

export const ROLES: Record<RoleId, RoleDef> = {
  aldeao: R({ id: "aldeao", name: "Aldeão", icon: "🧑‍🌾", team: "vila", category: "basicas", weight: 1, short: "Sem poder. Descubra os lobos!", desc: "Você não tem poder especial. Use a discussão e o seu voto para encontrar os lobisomens." }),
  lobisomem: R({ id: "lobisomem", name: "Lobisomem", icon: "🐺", team: "lobos", category: "basicas", weight: -6, short: "Escolhe uma vítima por noite com a matilha.", desc: "Toda noite, você e os outros lobos escolhem quem atacar. Vocês vencem quando forem tantos quanto os aldeões." }),
  vidente: R({ id: "vidente", name: "Vidente", icon: "🔮", team: "vila", category: "basicas", weight: 7, short: "Descobre se alguém é lobo.", desc: "Toda noite, escolha um jogador e descubra se ele é lobisomem.", max: 1 }),
  medico: R({ id: "medico", name: "Médico", icon: "🩺", team: "vila", category: "basicas", weight: 4, short: "Protege alguém por noite.", desc: "Toda noite, escolha alguém para proteger de qualquer morte. Não pode proteger a mesma pessoa duas noites seguidas." }),
  vingador: R({ id: "vingador", name: "Vingador", icon: "⚔️", team: "vila", category: "basicas", weight: 3, short: "Marca alguém; se morrer, leva junto.", desc: "Toda noite, marque um jogador. Se você morrer, o último marcado morre junto com você." }),
  bruxa: R({ id: "bruxa", name: "Bruxa", icon: "🧙‍♀️", team: "vila", category: "basicas", weight: 5, short: "1 poção de cura e 1 de veneno.", desc: "Você vê quem os lobos atacaram. Pode usar uma poção de cura para salvar e uma de veneno para matar (cada uma só uma vez).", max: 1 }),

  aprendiz: R({ id: "aprendiz", name: "Aprendiz de vidente", icon: "👁️", team: "vila", category: "felizes", weight: 4, short: "Vira Vidente se a Vidente morrer.", desc: "Se a Vidente morrer, você assume o lugar dela e passa a investigar toda noite." }),
  pacifista: R({ id: "pacifista", name: "Pacifista", icon: "☮️", team: "vila", category: "felizes", weight: 1, short: "1x: cancela a eliminação do dia.", desc: "Uma vez por jogo, durante a votação, você pode cancelar a eliminação do dia. Ninguém sabe quem cancelou." }),
  padre: R({ id: "padre", name: "Padre", icon: "✝️", team: "vila", category: "felizes", weight: 3, short: "1x: água benta. Lobo morre; inocente, você morre.", desc: "Uma vez por jogo, à noite, jogue água benta em alguém. Se for lobisomem, ele morre. Se não for, quem morre é você." }),
  prefeito: R({ id: "prefeito", name: "Prefeito", icon: "🎩", team: "vila", category: "felizes", weight: 2, short: "Seu voto vale 2.", desc: "Na votação do dia, o seu voto vale por dois. Ninguém sabe disso." }),
  guarda: R({ id: "guarda", name: "Guarda-costas", icon: "🛡️", team: "vila", category: "felizes", weight: 3, short: "Morre no lugar de quem protege.", desc: "Toda noite, escolha alguém. Se essa pessoa for atacada pelos lobos ou pelo assassino, você morre no lugar dela." }),
  detetive: R({ id: "detetive", name: "Detetive", icon: "🕵️", team: "vila", category: "felizes", weight: 5, short: "Compara 2: mesmo time?", desc: "Toda noite, escolha dois jogadores e descubra se eles são do mesmo time." }),
  sabio: R({ id: "sabio", name: "Homem sábio", icon: "🧓", team: "vila", category: "felizes", weight: 2, short: "1x: quantos lobos estão vivos.", desc: "Uma vez por jogo, à noite, descubra quantos lobisomens ainda estão vivos." }),
  vidente_aura: R({ id: "vidente_aura", name: "Vidente de aura", icon: "✨", team: "vila", category: "felizes", weight: 3, short: "Descobre se alguém tem poder.", desc: "Toda noite, escolha um jogador e descubra se ele tem algum poder especial (ou se é só Aldeão/Lobisomem comum)." }),
  principe: R({ id: "principe", name: "Príncipe bonitão", icon: "🤴", team: "vila", category: "felizes", weight: 2, short: "Sobrevive à 1ª eliminação por voto.", desc: "Se a vila votar para te eliminar, você revela quem é e sobrevive (só uma vez)." }),
  irmao: R({ id: "irmao", name: "Irmão", icon: "👬", team: "vila", category: "felizes", weight: 2, short: "Os irmãos se conhecem.", desc: "Você sabe quem são os outros Irmãos. Vocês são da vila." }),

  cientista: R({ id: "cientista", name: "Cientista maluco", icon: "🧪", team: "vila", category: "irritados", weight: 0, short: "Ao morrer, explode os vizinhos.", desc: "Quando você morrer, os jogadores vivos sentados à sua esquerda e à sua direita morrem junto." }),
  cacador_cabecas: R({ id: "cacador_cabecas", name: "Caçador de cabeças", icon: "🎯", team: "solo", category: "irritados", weight: -1, short: "Vence se o seu alvo for eliminado no voto.", desc: "Você recebe um alvo secreto. Se a vila eliminar esse alvo na votação, você vence. Se o alvo morrer de outro jeito, você vira Aldeão.", max: 1 }),
  valentao: R({ id: "valentao", name: "Valentão", icon: "💪", team: "vila", category: "irritados", weight: 2, short: "Sobrevive ao 1º ataque dos lobos.", desc: "Você aguenta o primeiro ataque dos lobisomens." }),
  menino: R({ id: "menino", name: "Menino travesso", icon: "🧢", team: "vila", category: "irritados", weight: 0, short: "1x: troca as funções de 2 jogadores.", desc: "Uma vez por jogo, à noite, troque as funções de dois jogadores. Eles serão avisados da nova função." }),
  dama: R({ id: "dama", name: "Dama de vermelho", icon: "💋", team: "vila", category: "irritados", weight: 2, short: "Dorme fora. Cuidado com quem visita.", desc: "Toda noite, durma na casa de alguém. Se atacarem a sua casa, você escapa. Mas se visitar um lobo ou a vítima dos lobos, você morre." }),
  vovo: R({ id: "vovo", name: "Vovó rabugenta", icon: "👵", team: "vila", category: "irritados", weight: 1, short: "Tira o voto de alguém no dia seguinte.", desc: "Toda noite, escolha alguém que ficará proibido de votar no dia seguinte." }),
  bebado: R({ id: "bebado", name: "Bêbado", icon: "🍺", team: "vila", category: "irritados", weight: 2, short: "Descobre a função na 3ª noite.", desc: "Você bebeu demais e não lembra quem é. Na terceira noite você descobre a sua verdadeira função." }),
  idiota: R({ id: "idiota", name: "Idiota", icon: "🌀", team: "vila", category: "irritados", weight: 1, short: "Se eliminado no voto, vive mas perde o voto.", desc: "Se a vila votar para te eliminar, você sobrevive, mas perde o direito de votar." }),
  pistoleiro: R({ id: "pistoleiro", name: "Pistoleiro", icon: "🔫", team: "vila", category: "irritados", weight: 3, short: "2 balas de dia, mas se revela.", desc: "Durante o dia você pode atirar em alguém (2 balas). Ao atirar, todos descobrem que você é o Pistoleiro." }),
  vigilante: R({ id: "vigilante", name: "Vigilante", icon: "🔦", team: "vila", category: "irritados", weight: 3, short: "Descobre se alguém saiu de casa.", desc: "Toda noite, vigie alguém e descubra se essa pessoa saiu de casa (usou alguma ação noturna)." }),
  franco: R({ id: "franco", name: "Franco-atirador", icon: "🏹", team: "vila", category: "irritados", weight: 2, short: "1 tiro secreto à noite.", desc: "Uma vez por jogo, à noite, atire em alguém em segredo." }),
  cacador_feras: R({ id: "cacador_feras", name: "Caçador de feras", icon: "🪤", team: "vila", category: "irritados", weight: 3, short: "Armadilha: salva a vítima e mata um lobo.", desc: "Toda noite, arme uma armadilha na casa de alguém. Se os lobos atacarem ali, a vítima sobrevive e um lobo morre." }),

  lobo_solitario: R({ id: "lobo_solitario", name: "Lobo solitário", icon: "🌑", team: "lobos", category: "lobos", weight: -5, short: "Só vence se for o último lobo.", desc: "Você caça com a matilha, mas só vence se for o único lobo vivo no final.", max: 1 }),
  filhote: R({ id: "filhote", name: "Lobisomem filhote", icon: "🐾", team: "lobos", category: "lobos", weight: -7, short: "Se morrer, a matilha mata 2.", desc: "Você caça com a matilha. Se você morrer, na noite seguinte os lobos atacam duas pessoas." }),
  amaldicoado: R({ id: "amaldicoado", name: "Amaldiçoado", icon: "🩸", team: "vila", category: "lobos", weight: -2, short: "Se atacado, vira lobo.", desc: "Você começa na vila. Se os lobos te atacarem, você não morre: vira lobisomem e passa a caçar com eles." }),
  feiticeira: R({ id: "feiticeira", name: "Feiticeira", icon: "🧿", team: "lobos", category: "lobos", weight: -3, short: "Do lado dos lobos, procura a Vidente.", desc: "Você é do time dos lobos, mas não sabe quem eles são (nem eles sabem quem é você). Toda noite, descubra se alguém é a Vidente." }),
  gatinho: R({ id: "gatinho", name: "Lobo gatinho", icon: "🐱", team: "lobos", category: "lobos", weight: -8, short: "1x: transforma a vítima em lobo.", desc: "Você caça com a matilha. Uma vez por jogo, pode fazer a vítima da noite virar lobisomem em vez de morrer." }),
  lobo_vidente: R({ id: "lobo_vidente", name: "Lobo vidente", icon: "🦊", team: "lobos", category: "lobos", weight: -6, short: "Vê a função de alguém por noite.", desc: "Toda noite, descubra a função exata de um jogador. Você só ataca junto se for o último lobo caçador." }),
  alfa: R({ id: "alfa", name: "Lobisomem alfa", icon: "👑", team: "lobos", category: "lobos", weight: -8, short: "Parece aldeão para a Vidente.", desc: "Você caça com a matilha, e para a Vidente e para a Vidente de aura você parece um simples aldeão." }),
  sombrio: R({ id: "sombrio", name: "Lobo sombrio", icon: "🌫️", team: "lobos", category: "lobos", weight: -7, short: "1x: esconde a função das vítimas.", desc: "Você caça com a matilha. Uma vez por jogo, pode esconder a função de quem morrer naquela noite." }),
  pesadelos: R({ id: "pesadelos", name: "Lobisomem dos pesadelos", icon: "😱", team: "lobos", category: "lobos", weight: -7, short: "1x: alguém perde a ação da próxima noite.", desc: "Você caça com a matilha. Uma vez por jogo, escolha alguém para ter pesadelos: na noite seguinte essa pessoa não consegue usar o poder." }),

  assassino: R({ id: "assassino", name: "Assassino", icon: "🔪", team: "solo", category: "avancadas", weight: -6, short: "Mata 1 por noite. Vence sozinho.", desc: "Toda noite, mate alguém. Os lobos não conseguem te matar. Você vence se sobrar só você e mais um.", max: 1 }),
  inquisidor: R({ id: "inquisidor", name: "Inquisidor", icon: "⛪", team: "vila", category: "avancadas", weight: 3, short: "Caça a seita: membro da seita morre.", desc: "Toda noite, investigue alguém. Se for da seita, essa pessoa morre." }),
  ladrao: R({ id: "ladrao", name: "Ladrão de túmulos", icon: "⚰️", team: "vila", category: "avancadas", weight: 1, short: "1x: rouba a função de um morto.", desc: "Uma vez por jogo, à noite, escolha um jogador morto e assuma a função (e o time) dele." }),
  lider_seita: R({ id: "lider_seita", name: "Líder da seita", icon: "🕯️", team: "seita", category: "avancadas", weight: -5, short: "Recruta 1 por noite. Vence se todos forem da seita.", desc: "Toda noite, recrute alguém para a seita (lobos e assassinos recusam). Vocês vencem quando todos os vivos forem da seita.", max: 1 }),
  cupido: R({ id: "cupido", name: "Cupido", icon: "💘", team: "vila", category: "avancadas", weight: -1, short: "Na 1ª noite, liga 2 apaixonados.", desc: "Na primeira noite, escolha dois apaixonados. Se um morrer, o outro morre de tristeza. Se forem de times diferentes, vencem juntos se sobrarem só os dois.", max: 1 }),
  bobo: R({ id: "bobo", name: "Bobo", icon: "🃏", team: "solo", category: "avancadas", weight: -2, short: "Vence se for eliminado no voto.", desc: "Seu objetivo é convencer a vila a votar em você. Se for eliminado na votação, você vence e o jogo acaba.", max: 1 }),
  medium: R({ id: "medium", name: "Médium", icon: "🕸️", team: "vila", category: "avancadas", weight: 2, short: "Fala com os mortos: vê a função de um.", desc: "Toda noite, escolha um jogador morto e descubra a função verdadeira dele (mesmo se ela foi escondida)." }),
  incendiario: R({ id: "incendiario", name: "Incendiário", icon: "🔥", team: "solo", category: "avancadas", weight: -6, short: "Encharca e depois queima todos.", desc: "Toda noite, encharque alguém de gasolina OU ponha fogo: todos os encharcados morrem. Vence se sobrar só você e mais um.", max: 1 }),
  presidente: R({ id: "presidente", name: "Presidente", icon: "🏛️", team: "vila", category: "avancadas", weight: 0, short: "Todos sabem quem é. Se morrer, a vila perde.", desc: "Todo mundo sabe que você é o Presidente. Se você morrer, os lobos vencem.", max: 1 }),

  jornalista: R({ id: "jornalista", name: "Jornalista", icon: "📰", team: "vila", category: "extras", weight: 3, short: "1x: publica a função de alguém.", desc: "Uma vez por jogo, à noite, escolha alguém. Ao amanhecer, a função dessa pessoa aparece para todos." }),
  coveiro: R({ id: "coveiro", name: "Coveiro", icon: "🪦", team: "vila", category: "extras", weight: 2, short: "Vê a função de quem sai no voto.", desc: "Sempre que alguém for eliminado na votação, você descobre a função verdadeira dessa pessoa (mesmo se estiver escondida)." }),
  sonambulo: R({ id: "sonambulo", name: "Sonâmbulo", icon: "🛌", team: "vila", category: "extras", weight: 0, short: "Parece ter saído de casa toda noite.", desc: "Você anda dormindo: para o Vigilante, você sempre parece ter saído de casa." }),
  hacker: R({ id: "hacker", name: "Hacker", icon: "💻", team: "vila", category: "extras", weight: 2, short: "1x: vê em quem alguém votou.", desc: "Uma vez por jogo, à noite, escolha alguém e descubra em quem essa pessoa votou no último dia." }),
};

export const ROLE_LIST: RoleDef[] = Object.values(ROLES);

/** Lobos que participam do ataque da matilha */
export const HUNTING_WOLVES: RoleId[] = ["lobisomem", "lobo_solitario", "filhote", "gatinho", "alfa", "sombrio", "pesadelos"];
/** Lobos que se conhecem (a matilha) */
export const PACK: RoleId[] = [...HUNTING_WOLVES, "lobo_vidente"];

export const TEAM_NAMES: Record<Team, string> = {
  vila: "Vila",
  lobos: "Lobisomens",
  seita: "Seita",
  solo: "Solo",
};
