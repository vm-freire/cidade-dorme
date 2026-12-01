import { ROLES, RoleId, Team, HUNTING_WOLVES, PACK } from "./roles";

export type Phase = "lobby" | "reveal" | "night" | "dawn" | "day" | "vote" | "verdict" | "end";

export interface Settings {
  nightSeconds: number;
  witchSeconds: number;
  discussionSeconds: number;
  voteSeconds: number;
  revealOnDeath: boolean;
  tieRule: "none" | "revote";
  showVoteCount: boolean;
  deadSeeRoles: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  nightSeconds: 60,
  witchSeconds: 30,
  discussionSeconds: 180,
  voteSeconds: 45,
  revealOnDeath: true,
  tieRule: "none",
  showVoteCount: true,
  deadSeeRoles: true,
};

export interface Msg { round: number; icon: string; text: string }

export interface Player {
  id: string;
  token: string;
  name: string;
  seat: number;
  isHost: boolean;
  alive: boolean;
  role: RoleId;
  startRole: RoleId;
  cult: boolean;
  lover: string | null;
  doused: boolean;
  publicRole: boolean;
  canVote: boolean;
  used: Record<string, boolean>;
  bullets: number;
  potionHeal: boolean;
  potionKill: boolean;
  lastProtect: string | null;
  mark: string | null;
  target: string | null;
  inbox: Msg[];
  ready: boolean;
  deathRound: number | null;
  deathCause: string | null;
  hiddenRole: boolean;
}

export type SubValue = string[] | boolean | null;
export type Submission = Record<string, SubValue>;

export interface Death { id: string; cause: string; hidden: boolean }

export interface Verdict {
  eliminated: string | null;
  lines: string[];
  tally: Record<string, number>;
  deaths: Death[];
}

export interface Winner { team: string; title: string; icon: string; ids: string[] }

export interface GameState {
  code: string;
  phase: Phase;
  round: number;
  stage: 1 | 2;
  deadline: number | null;
  settings: Settings;
  roleCounts: Partial<Record<RoleId, number>>;
  players: Player[];
  subs: Record<string, Submission>;
  stage1: Record<string, Submission>;
  wolfChoice: string[];
  sleeping: string | null;
  nextSleeping: string | null;
  wolvesDouble: boolean;
  noVote: string | null;
  presidentDead: boolean;
  lastDeaths: Death[];
  dawnNews: string[];
  votes: Record<string, string>;
  revoteCount: number;
  lastVotes: Record<string, string>;
  verdict: Verdict | null;
  dayNews: string[];
  winner: Winner | null;
  log: { round: number; text: string }[];
  seq: number;
}

export class GameError extends Error {}

export interface ActionSpec {
  id: string;
  title: string;
  hint?: string;
  kind: "pick" | "pick2" | "toggle";
  options: string[];
  optional: boolean;
  dummy?: boolean;
}

// ---------- helpers ----------
const shuffle = <T,>(arr: T[]): T[] => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const now = () => Date.now();
export const randomId = (n = 16) => {
  const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
  let s = "";
  const bytes = crypto.getRandomValues(new Uint8Array(n));
  for (const b of bytes) s += chars[b % chars.length];
  return s;
};

export function newRoomCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  let s = "";
  const bytes = crypto.getRandomValues(new Uint8Array(4));
  for (const b of bytes) s += chars[b % chars.length];
  return s;
}

function cleanName(name: string): string {
  const n = (name || "").replace(/\s+/g, " ").trim().slice(0, 18);
  if (!n) throw new GameError("Digite um nome.");
  return n;
}

function blankPlayer(name: string, seat: number, isHost: boolean): Player {
  return {
    id: randomId(10), token: randomId(24), name, seat, isHost,
    alive: true, role: "aldeao", startRole: "aldeao", cult: false, lover: null, doused: false,
    publicRole: false, canVote: true, used: {}, bullets: 0, potionHeal: false, potionKill: false,
    lastProtect: null, mark: null, target: null, inbox: [], ready: false,
    deathRound: null, deathCause: null, hiddenRole: false,
  };
}

export function createGame(code: string, hostName: string): { state: GameState; player: Player } {
  const host = blankPlayer(cleanName(hostName), 0, true);
  const state: GameState = {
    code, phase: "lobby", round: 0, stage: 1, deadline: null,
    settings: { ...DEFAULT_SETTINGS },
    roleCounts: { lobisomem: 2, vidente: 1, medico: 1 },
    players: [host],
    subs: {}, stage1: {}, wolfChoice: [], sleeping: null, nextSleeping: null, wolvesDouble: false,
    noVote: null, presidentDead: false, lastDeaths: [], dawnNews: [], votes: {}, revoteCount: 0,
    lastVotes: {}, verdict: null, dayNews: [], winner: null, log: [], seq: 0,
  };
  return { state, player: host };
}

export function joinGame(s: GameState, name: string): Player {
  const n = cleanName(name);
  const existing = s.players.find(p => p.name.toLowerCase() === n.toLowerCase());
  if (existing) return existing; // reconexão pelo nome
  if (s.phase !== "lobby") throw new GameError("A partida já começou. Use o mesmo nome para voltar.");
  if (s.players.length >= 30) throw new GameError("Sala cheia.");
  const p = blankPlayer(n, s.players.length, false);
  s.players.push(p);
  return p;
}

const byId = (s: GameState, id: string | null | undefined) => s.players.find(p => p.id === id);
const nameOf = (s: GameState, id: string | null | undefined) => byId(s, id)?.name ?? "?";
const alive = (s: GameState) => s.players.filter(p => p.alive);
const othersAlive = (s: GameState, p: Player) => alive(s).filter(x => x.id !== p.id).map(x => x.id);
const isPack = (p: Player) => PACK.includes(p.role);
const isHunter = (p: Player) => HUNTING_WOLVES.includes(p.role);

export function teamOf(p: Player): Team {
  if (p.role === "lider_seita" || p.cult) return "seita";
  return ROLES[p.role].team;
}

function inbox(s: GameState, p: Player | undefined, icon: string, text: string) {
  if (!p) return;
  p.inbox.push({ round: s.round, icon, text });
}
function log(s: GameState, text: string) {
  s.log.push({ round: s.round, text });
}

function seatedAlive(s: GameState): Player[] {
  return [...s.players].sort((a, b) => a.seat - b.seat).filter(p => p.alive);
}

// ---------- lobby ----------
export function setRoleCounts(s: GameState, counts: Partial<Record<RoleId, number>>) {
  const clean: Partial<Record<RoleId, number>> = {};
  for (const [k, v] of Object.entries(counts)) {
    const def = ROLES[k as RoleId];
    if (!def || k === "aldeao") continue;
    const n = Math.max(0, Math.min(Math.floor(Number(v) || 0), def.max ?? 10));
    if (n > 0) clean[k as RoleId] = n;
  }
  s.roleCounts = clean;
}

export function setSettings(s: GameState, patch: Partial<Settings>) {
  const st = { ...s.settings };
  const num = (v: unknown, min: number, max: number, d: number) => {
    const n = Math.floor(Number(v));
    return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : d;
  };
  if (patch.nightSeconds !== undefined) st.nightSeconds = num(patch.nightSeconds, 20, 300, st.nightSeconds);
  if (patch.witchSeconds !== undefined) st.witchSeconds = num(patch.witchSeconds, 10, 120, st.witchSeconds);
  if (patch.discussionSeconds !== undefined) st.discussionSeconds = num(patch.discussionSeconds, 30, 1200, st.discussionSeconds);
  if (patch.voteSeconds !== undefined) st.voteSeconds = num(patch.voteSeconds, 15, 300, st.voteSeconds);
  if (patch.revealOnDeath !== undefined) st.revealOnDeath = !!patch.revealOnDeath;
  if (patch.showVoteCount !== undefined) st.showVoteCount = !!patch.showVoteCount;
  if (patch.deadSeeRoles !== undefined) st.deadSeeRoles = !!patch.deadSeeRoles;
  if (patch.tieRule !== undefined) st.tieRule = patch.tieRule === "revote" ? "revote" : "none";
  s.settings = st;
}

export function setSeats(s: GameState, order: string[]) {
  order.forEach((id, i) => { const p = byId(s, id); if (p) p.seat = i; });
  [...s.players].sort((a, b) => a.seat - b.seat).forEach((p, i) => (p.seat = i));
}

export function kick(s: GameState, id: string) {
  if (s.phase !== "lobby") throw new GameError("Só dá para remover no lobby.");
  const p = byId(s, id);
  if (!p || p.isHost) return;
  s.players = s.players.filter(x => x.id !== id);
  setSeats(s, [...s.players].sort((a, b) => a.seat - b.seat).map(x => x.id));
}

export function totalSpecial(s: GameState) {
  return Object.values(s.roleCounts).reduce((a, b) => a + (b ?? 0), 0);
}

export function startGame(s: GameState) {
  if (s.phase !== "lobby" && s.phase !== "end") throw new GameError("A partida já começou.");
  const n = s.players.length;
  if (n < 3) throw new GameError("Precisa de pelo menos 3 jogadores.");
  const special = totalSpecial(s);
  if (special > n) throw new GameError(`Há ${special} funções para ${n} jogadores. Tire algumas.`);
  const threats = (["assassino", "incendiario", "lider_seita", ...HUNTING_WOLVES] as RoleId[])
    .reduce((a, r) => a + (s.roleCounts[r] ?? 0), 0);
  if (threats === 0) throw new GameError("Coloque pelo menos um lobisomem (ou outra ameaça).");

  const deck: RoleId[] = [];
  for (const [r, c] of Object.entries(s.roleCounts)) for (let i = 0; i < (c ?? 0); i++) deck.push(r as RoleId);
  while (deck.length < n) deck.push("aldeao");
  const roles = shuffle(deck);

  const keepSeats = [...s.players].sort((a, b) => a.seat - b.seat);
  s.players = keepSeats.map((old, i) => {
    const p = blankPlayer(old.name, i, old.isHost);
    p.id = old.id; p.token = old.token;
    p.role = roles[i]; p.startRole = roles[i];
    if (p.role === "bruxa") { p.potionHeal = true; p.potionKill = true; }
    if (p.role === "pistoleiro") p.bullets = 2;
    if (p.role === "presidente") p.publicRole = true;
    return p;
  });
  for (const p of s.players) {
    if (p.role === "cacador_cabecas") {
      const opts = s.players.filter(x => x.id !== p.id && ROLES[x.role].team === "vila" && x.role !== "presidente");
      const t = shuffle(opts)[0];
      p.target = t?.id ?? null;
      if (!t) p.role = "aldeao";
    }
  }
  Object.assign(s, {
    phase: "reveal", round: 0, stage: 1, deadline: null, subs: {}, stage1: {}, wolfChoice: [],
    sleeping: null, nextSleeping: null, wolvesDouble: false, noVote: null, presidentDead: false,
    lastDeaths: [], dawnNews: [], votes: {}, revoteCount: 0, lastVotes: {}, verdict: null, dayNews: [],
    winner: null, log: [],
  } satisfies Partial<GameState>);
  log(s, "Funções sorteadas: " + s.players.map(p => `${p.name} = ${ROLES[p.role].name}`).join(", "));
}

export function backToLobby(s: GameState) {
  s.phase = "lobby";
  s.deadline = null;
  s.winner = null;
  for (const p of s.players) { p.alive = true; p.ready = false; p.inbox = []; }
}

// ---------- ações ----------
export function getActions(s: GameState, p: Player): ActionSpec[] {
  if (s.phase !== "night") return [];
  const others = othersAlive(s, p);
  const dummy = (title = "Em quem você desconfia?", hint = "Ninguém vê sua resposta. Todos respondem algo para ninguém perceber quem tem poder."): ActionSpec[] =>
    [{ id: "suspect", title, hint, kind: "pick", options: others, optional: false, dummy: true }];

  if (!p.alive) return [];

  if (s.stage === 2) {
    if (p.role === "bruxa" && (p.potionHeal || p.potionKill) && s.sleeping !== p.id) {
      const acts: ActionSpec[] = [];
      if (p.potionHeal && s.wolfChoice.length)
        acts.push({ id: "heal", title: "🧪 Poção de cura", hint: "Os lobos atacaram esta(s) pessoa(s). Quer salvar alguém?", kind: "pick", options: s.wolfChoice.filter(id => byId(s, id)?.alive), optional: true });
      if (p.potionKill)
        acts.push({ id: "poison", title: "☠️ Poção de veneno", hint: "Quer envenenar alguém?", kind: "pick", options: others, optional: true });
      if (acts.length) return acts;
    }
    return dummy("Quem está mentindo melhor?", "Segunda rodada da noite: todos respondem de novo.");
  }

  if (s.sleeping === p.id) return dummy("😱 Pesadelos!", "Você teve pesadelos e não consegue usar seu poder esta noite. Responda: em quem você desconfia?");

  const acts: ActionSpec[] = [];
  const hunters = alive(s).filter(isHunter);
  const nonPack = alive(s).filter(x => !isPack(x)).map(x => x.id);
  const huntsTonight = isHunter(p) || (p.role === "lobo_vidente" && hunters.length === 0);
  if (huntsTonight) {
    acts.push({
      id: "kill", kind: s.wolvesDouble ? "pick2" : "pick", options: nonPack, optional: false,
      title: s.wolvesDouble ? "🐺 Fúria! Escolham DUAS vítimas" : "🐺 Quem a matilha vai atacar?",
      hint: "Vocês precisam concordar. Veja abaixo a escolha dos outros lobos.",
    });
  }
  switch (p.role) {
    case "gatinho": if (!p.used.convert) acts.push({ id: "convert", title: "🐱 Transformar a vítima em lobo (1x)?", kind: "toggle", options: [], optional: true }); break;
    case "sombrio": if (!p.used.shadow) acts.push({ id: "shadow", title: "🌫️ Esconder a função das vítimas desta noite (1x)?", kind: "toggle", options: [], optional: true }); break;
    case "pesadelos": if (!p.used.nightmare) acts.push({ id: "nightmare", title: "😱 Dar pesadelos em alguém (1x)?", hint: "Essa pessoa perde a ação da próxima noite.", kind: "pick", options: others, optional: true }); break;
    case "lobo_vidente": acts.push({ id: "peek", title: "🦊 De quem você quer ver a função?", kind: "pick", options: others, optional: false }); break;
    case "vidente": acts.push({ id: "see", title: "🔮 Quem você quer investigar?", kind: "pick", options: others, optional: false }); break;
    case "medico": acts.push({ id: "protect", title: "🩺 Quem você vai proteger?", hint: p.lastProtect ? `Não pode repetir ${nameOf(s, p.lastProtect)}.` : undefined, kind: "pick", options: alive(s).map(x => x.id).filter(id => id !== p.lastProtect), optional: false }); break;
    case "vingador": acts.push({ id: "mark", title: "⚔️ Quem você marca para levar junto se morrer?", kind: "pick", options: others, optional: true }); break;
    case "padre": if (!p.used.holy) acts.push({ id: "holy", title: "✝️ Jogar água benta em alguém (1x)?", hint: "Se for lobo, ele morre. Se não for, você morre.", kind: "pick", options: others, optional: true }); break;
    case "guarda": acts.push({ id: "guard", title: "🛡️ Quem você vai guardar?", kind: "pick", options: others, optional: false }); break;
    case "detetive": acts.push({ id: "compare", title: "🕵️ Escolha DUAS pessoas para comparar", kind: "pick2", options: others, optional: false }); break;
    case "sabio": if (!p.used.wisdom) acts.push({ id: "wisdom", title: "🧓 Descobrir quantos lobos estão vivos (1x)?", kind: "toggle", options: [], optional: true }); break;
    case "vidente_aura": acts.push({ id: "aura", title: "✨ De quem você quer ver a aura?", kind: "pick", options: others, optional: false }); break;
    case "menino": if (!p.used.swap) acts.push({ id: "swap", title: "🧢 Trocar as funções de duas pessoas (1x)?", kind: "pick2", options: alive(s).map(x => x.id), optional: true }); break;
    case "dama": acts.push({ id: "visit", title: "💋 Na casa de quem você vai dormir?", kind: "pick", options: others, optional: false }); break;
    case "vovo": acts.push({ id: "silence", title: "👵 Quem fica sem votar amanhã?", kind: "pick", options: others, optional: true }); break;
    case "vigilante": acts.push({ id: "watch", title: "🔦 Quem você vai vigiar?", kind: "pick", options: others, optional: false }); break;
    case "franco": if (!p.used.snipe) acts.push({ id: "snipe", title: "🏹 Usar seu único tiro?", kind: "pick", options: others, optional: true }); break;
    case "cacador_feras": acts.push({ id: "trap", title: "🪤 Onde armar a armadilha?", kind: "pick", options: alive(s).map(x => x.id), optional: false }); break;
    case "feiticeira": acts.push({ id: "seek", title: "🧿 Quem pode ser a Vidente?", kind: "pick", options: others, optional: false }); break;
    case "assassino": acts.push({ id: "murder", title: "🔪 Quem você vai matar?", kind: "pick", options: others, optional: true }); break;
    case "inquisidor": acts.push({ id: "inquire", title: "⛪ Quem você vai investigar?", kind: "pick", options: others, optional: false }); break;
    case "ladrao": {
      const dead = s.players.filter(x => !x.alive).map(x => x.id);
      if (!p.used.rob && dead.length) acts.push({ id: "rob", title: "⚰️ Roubar a função de um morto (1x)?", kind: "pick", options: dead, optional: true });
      break;
    }
    case "lider_seita": acts.push({ id: "recruit", title: "🕯️ Quem você vai recrutar?", kind: "pick", options: alive(s).filter(x => x.id !== p.id && !x.cult).map(x => x.id), optional: false }); break;
    case "cupido": if (s.round === 1 && !p.used.love) acts.push({ id: "love", title: "💘 Escolha os DOIS apaixonados", kind: "pick2", options: alive(s).map(x => x.id), optional: false }); break;
    case "incendiario": {
      const doused = alive(s).filter(x => x.doused);
      acts.push({ id: "douse", title: "⛽ Encharcar alguém de gasolina?", kind: "pick", options: alive(s).filter(x => x.id !== p.id && !x.doused).map(x => x.id), optional: true });
      if (doused.length) acts.push({ id: "ignite", title: `🔥 Pôr fogo agora? (${doused.length} encharcado${doused.length > 1 ? "s" : ""})`, hint: "Se marcar, ninguém novo é encharcado.", kind: "toggle", options: [], optional: true });
      break;
    }
    case "medium": {
      const dead = s.players.filter(x => !x.alive).map(x => x.id);
      if (dead.length) acts.push({ id: "commune", title: "🕸️ Com qual morto você quer falar?", hint: "Você descobre a função verdadeira dele.", kind: "pick", options: dead, optional: true });
      break;
    }
    case "jornalista": if (!p.used.publish) acts.push({ id: "publish", title: "📰 Publicar a função de alguém (1x)?", kind: "pick", options: others, optional: true }); break;
    case "hacker": if (!p.used.hack && Object.keys(s.lastVotes).length) acts.push({ id: "hack", title: "💻 Ver em quem alguém votou (1x)?", kind: "pick", options: others, optional: true }); break;
  }
  return acts.length ? acts : dummy();
}

export function submitActions(s: GameState, p: Player, raw: Submission) {
  if (s.phase !== "night") throw new GameError("Não é hora de agir.");
  const specs = getActions(s, p);
  if (!specs.length) throw new GameError("Nada para fazer agora.");
  const sub: Submission = {};
  for (const sp of specs) {
    const v = raw?.[sp.id];
    if (sp.kind === "toggle") { sub[sp.id] = v === true; continue; }
    const arr = Array.isArray(v) ? v.filter(x => typeof x === "string") : [];
    const need = sp.kind === "pick2" ? 2 : 1;
    if (arr.length === 0) {
      if (!sp.optional) throw new GameError("Escolha: " + sp.title);
      sub[sp.id] = null; continue;
    }
    const uniq = [...new Set(arr)];
    if (uniq.length !== need || !uniq.every(x => sp.options.includes(x))) throw new GameError("Escolha inválida.");
    sub[sp.id] = uniq;
  }
  if (!p.alive) { s.subs[p.id] = sub; return; }
  s.subs[p.id] = sub;
  maybeFinishNightStage(s);
}

function wolvesAgree(s: GameState): boolean {
  const picks = alive(s).filter(p => s.subs[p.id]?.kill).map(p => JSON.stringify([...(s.subs[p.id].kill as string[])].sort()));
  return new Set(picks).size <= 1;
}

function maybeFinishNightStage(s: GameState) {
  const everyone = alive(s).every(p => s.subs[p.id]);
  if (everyone && (s.stage === 2 || wolvesAgree(s))) finishNightStage(s);
}

function computeWolfChoice(s: GameState): string[] {
  const tally: Record<string, number> = {};
  for (const p of alive(s)) {
    const k = s.subs[p.id]?.kill;
    if (Array.isArray(k)) for (const t of k) tally[t] = (tally[t] ?? 0) + 1;
  }
  const n = s.wolvesDouble ? 2 : 1;
  const ids = shuffle(Object.keys(tally)).sort((a, b) => tally[b] - tally[a]);
  return ids.slice(0, n);
}

function finishNightStage(s: GameState) {
  if (s.stage === 1) {
    s.wolfChoice = computeWolfChoice(s);
    s.stage1 = s.subs;
    s.subs = {};
    const witch = alive(s).find(p => p.role === "bruxa" && (p.potionHeal || p.potionKill) && s.sleeping !== p.id);
    if (witch) {
      s.stage = 2;
      s.deadline = now() + s.settings.witchSeconds * 1000;
      return;
    }
    resolveNight(s, s.stage1, {});
  } else {
    resolveNight(s, s.stage1, s.subs);
  }
}

// ---------- mortes ----------
function processDeaths(s: GameState, initial: { id: string; cause: string }[], hidden = false): Death[] {
  const out: Death[] = [];
  const queue = [...initial];
  while (queue.length) {
    const { id, cause } = queue.shift()!;
    const p = byId(s, id);
    if (!p || !p.alive) continue;
    p.alive = false;
    p.deathRound = s.round;
    p.deathCause = cause;
    p.hiddenRole = hidden || !s.settings.revealOnDeath;
    out.push({ id, cause, hidden: p.hiddenRole });
    log(s, `☠️ ${p.name} (${ROLES[p.role].name}) morreu: ${cause}`);

    if (p.role === "presidente") s.presidentDead = true;
    if (p.role === "filhote") s.wolvesDouble = true;
    if (p.lover) {
      const l = byId(s, p.lover);
      if (l?.alive) queue.push({ id: l.id, cause: "morreu de coração partido 💔" });
    }
    if (p.role === "vingador" && p.mark) {
      const m = byId(s, p.mark);
      if (m?.alive) queue.push({ id: m.id, cause: "foi levado pelo Vingador ⚔️" });
    }
    if (p.role === "cientista") {
      const ring = [...s.players].sort((a, b) => a.seat - b.seat);
      const idx = ring.findIndex(x => x.id === p.id);
      const findAlive = (dir: number) => {
        for (let k = 1; k < ring.length; k++) {
          const q = ring[(idx + dir * k + ring.length * k) % ring.length];
          if (q.alive && q.id !== p.id) return q;
        }
        return undefined;
      };
      const l = findAlive(-1), r = findAlive(1);
      for (const q of [l, r]) if (q) queue.push({ id: q.id, cause: "explodiu junto com o Cientista 🧪" });
    }
    if (p.role === "vidente") {
      const ap = alive(s).find(x => x.role === "aprendiz");
      if (ap) { ap.role = "vidente"; inbox(s, ap, "🔮", "A Vidente morreu. Agora VOCÊ é a Vidente!"); log(s, `${ap.name} virou Vidente.`); }
    }
    if (!cause.includes("votação")) {
      for (const h of alive(s).filter(x => x.role === "cacador_cabecas" && x.target === p.id)) {
        h.role = "aldeao";
        inbox(s, h, "🎯", "Seu alvo morreu fora da votação. Agora você é um Aldeão.");
      }
    }
  }
  return out;
}

// ---------- resolução da noite ----------
function resolveNight(s: GameState, sub1: Record<string, Submission>, sub2: Record<string, Submission>) {
  const R = s.round;
  const living = alive(s);
  const pick = (p: Player, key: string): string | null => {
    if (s.sleeping === p.id) return null;
    const v = sub1[p.id]?.[key];
    return Array.isArray(v) && v.length ? v[0] : null;
  };
  const pick2 = (p: Player, key: string): string[] | null => {
    if (s.sleeping === p.id) return null;
    const v = sub1[p.id]?.[key];
    return Array.isArray(v) && v.length === 2 ? v : null;
  };
  const flag = (p: Player, key: string) => s.sleeping !== p.id && sub1[p.id]?.[key] === true;
  const of = (role: RoleId) => living.filter(p => p.role === role);

  const leftHome = new Set<string>();
  for (const p of living) {
    if (s.sleeping === p.id) continue;
    const sub = sub1[p.id] ?? {};
    for (const [k, v] of Object.entries(sub)) if (k !== "suspect" && v) leftHome.add(p.id);
  }
  for (const p of of("sonambulo")) leftHome.add(p.id);

  const pending: { id: string; cause: string }[] = [];
  const kill = (id: string | null, cause: string) => { if (id) pending.push({ id, cause }); };

  // proteções
  const medProtect = new Set<string>();
  for (const m of of("medico")) { const t = pick(m, "protect"); if (t) { medProtect.add(t); m.lastProtect = t; } else m.lastProtect = null; }
  const guards = new Map<string, Player>();
  for (const g of of("guarda")) { const t = pick(g, "guard"); if (t) guards.set(t, g); }
  const traps = new Map<string, Player>();
  for (const c of of("cacador_feras")) { const t = pick(c, "trap"); if (t) traps.set(t, c); }
  const damaVisits = new Map<string, string>();
  for (const d of of("dama")) { const t = pick(d, "visit"); if (t) damaVisits.set(d.id, t); }

  // ataque dos lobos
  const hunters = living.filter(isHunter);
  const convertWolf = hunters.find(w => w.role === "gatinho" && flag(w, "convert") && !w.used.convert);
  const shadow = hunters.some(w => w.role === "sombrio" && flag(w, "shadow") && !w.used.shadow);
  for (const w of hunters) if (w.role === "sombrio" && flag(w, "shadow")) w.used.shadow = true;
  let converted = false;
  const wolfKilled: string[] = [];
  const attacked = s.wolfChoice.filter(id => byId(s, id)?.alive);
  if (attacked.length) log(s, `🐺 Lobos atacaram: ${attacked.map(id => nameOf(s, id)).join(", ")}`);
  const guardDies = (t: string, from: string): boolean => {
    const g = guards.get(t);
    if (!g || !g.alive) return false;
    if (medProtect.has(g.id)) { log(s, `🛡️ ${g.name} defendeu ${nameOf(s, t)} e foi salvo pelo médico.`); return true; }
    kill(g.id, `morreu protegendo alguém de ${from} 🛡️`);
    return true;
  };
  for (const t of attacked) {
    const tp = byId(s, t)!;
    const trap = traps.get(t);
    if (trap) {
      const victimWolf = shuffle(living.filter(w => isHunter(w) || w.role === "lobo_vidente"))[0];
      if (victimWolf) kill(victimWolf.id, "caiu numa armadilha 🪤");
      inbox(s, trap, "🪤", "Sua armadilha pegou um lobo!");
      log(s, `🪤 Armadilha protegeu ${tp.name}.`);
      continue;
    }
    if (tp.role === "assassino") { log(s, `🔪 ${tp.name} (assassino) resistiu aos lobos.`); continue; }
    if (tp.role === "dama" && damaVisits.has(tp.id)) { log(s, `💋 ${tp.name} não estava em casa.`); continue; }
    if (medProtect.has(t)) { log(s, `🩺 Médico salvou ${tp.name}.`); continue; }
    if (guardDies(t, "um ataque dos lobos")) continue;
    if (tp.role === "valentao" && !tp.used.tough) { tp.used.tough = true; inbox(s, tp, "💪", "Os lobos te atacaram, mas você aguentou! Na próxima, não escapa."); log(s, `💪 ${tp.name} aguentou o ataque.`); continue; }
    if (tp.role === "amaldicoado") { tp.role = "lobisomem"; inbox(s, tp, "🩸", "Os lobos te morderam... Agora você é um LOBISOMEM! Caçe com a matilha."); log(s, `🩸 ${tp.name} virou lobisomem.`); continue; }
    if (convertWolf && !converted) {
      converted = true; convertWolf.used.convert = true;
      tp.role = "lobisomem"; tp.cult = false;
      inbox(s, tp, "🐱", "Você foi transformado em LOBISOMEM! Agora caça com a matilha.");
      log(s, `🐱 ${tp.name} foi transformado em lobo.`);
      continue;
    }
    wolfKilled.push(t);
  }
  // dama de vermelho
  for (const [did, t] of damaVisits) {
    const d = byId(s, did)!, tp = byId(s, t);
    if (tp && (isPack(tp) || attacked.includes(t))) kill(d.id, "estava na casa errada 💋");
  }
  // bruxa
  for (const b of of("bruxa")) {
    const sub = sub2[b.id] ?? {};
    const h = Array.isArray(sub.heal) ? sub.heal[0] : null;
    const po = Array.isArray(sub.poison) ? sub.poison[0] : null;
    if (h && b.potionHeal) {
      b.potionHeal = false;
      const i = wolfKilled.indexOf(h);
      if (i >= 0) { wolfKilled.splice(i, 1); log(s, `🧪 Bruxa salvou ${nameOf(s, h)}.`); }
    }
    if (po && b.potionKill) { b.potionKill = false; if (!medProtect.has(po)) kill(po, "foi envenenado ☠️"); }
  }
  for (const t of wolfKilled) kill(t, "foi atacado pelos lobos 🐺");
  // assassino
  for (const a of of("assassino")) {
    const t = pick(a, "murder");
    if (!t) continue;
    if (medProtect.has(t)) continue;
    if (guardDies(t, "um assassino")) continue;
    kill(t, "foi assassinado 🔪");
  }
  // franco-atirador
  for (const f of of("franco")) { const t = pick(f, "snipe"); if (t) { f.used.snipe = true; if (!medProtect.has(t)) kill(t, "levou um tiro na escuridão 🏹"); } }
  // padre
  for (const p of of("padre")) {
    const t = pick(p, "holy");
    if (!t) continue;
    p.used.holy = true;
    const tp = byId(s, t)!;
    if (isPack(tp)) kill(t, "foi queimado pela água benta ✝️");
    else kill(p.id, "errou a água benta e pagou com a vida ✝️");
  }
  // incendiário
  for (const inc of of("incendiario")) {
    if (flag(inc, "ignite")) {
      for (const q of living.filter(x => x.doused)) kill(q.id, "morreu queimado 🔥");
      living.forEach(x => (x.doused = false));
    } else {
      const t = pick(inc, "douse");
      if (t) { byId(s, t)!.doused = true; log(s, `⛽ ${nameOf(s, t)} foi encharcado.`); }
    }
  }
  // seita e inquisidor
  for (const l of of("lider_seita")) {
    const t = pick(l, "recruit");
    if (!t) continue;
    const tp = byId(s, t)!;
    if (ROLES[tp.role].team !== "vila" || tp.role === "presidente" || isPack(tp)) {
      inbox(s, l, "🕯️", `${tp.name} recusou entrar na seita.`);
    } else {
      tp.cult = true;
      inbox(s, l, "🕯️", `${tp.name} agora faz parte da seita!`);
      inbox(s, tp, "🕯️", `Você foi recrutado para a seita de ${l.name}! Agora você vence com a seita.`);
      log(s, `🕯️ ${tp.name} entrou na seita.`);
    }
  }
  for (const q of of("inquisidor")) {
    const t = pick(q, "inquire");
    if (!t) continue;
    const tp = byId(s, t)!;
    if (tp.cult || tp.role === "lider_seita") { kill(t, "foi condenado pela inquisição ⛪"); inbox(s, q, "⛪", `${tp.name} era da seita e foi condenado!`); }
    else inbox(s, q, "⛪", `${tp.name} não é da seita.`);
  }
  // ladrão
  for (const l of of("ladrao")) {
    const t = pick(l, "rob");
    if (!t) continue;
    const tp = byId(s, t);
    if (!tp || tp.alive) continue;
    l.used.rob = true;
    l.role = tp.role;
    if (l.role === "bruxa") { l.potionHeal = true; l.potionKill = true; }
    if (l.role === "pistoleiro") l.bullets = 2;
    inbox(s, l, "⚰️", `Você roubou a função de ${tp.name}. Agora você é ${ROLES[l.role].icon} ${ROLES[l.role].name}!`);
    log(s, `⚰️ ${l.name} roubou a função ${ROLES[l.role].name}.`);
  }
  // vovó, pesadelos, vingador, cupido, jornalista, hacker
  s.noVote = null;
  for (const v of of("vovo")) { const t = pick(v, "silence"); if (t) s.noVote = t; }
  for (const w of of("pesadelos")) { const t = pick(w, "nightmare"); if (t) { w.used.nightmare = true; s.nextSleeping = t; } }
  for (const v of of("vingador")) { const t = pick(v, "mark"); if (t) v.mark = t; }
  for (const c of of("cupido")) {
    const pair = pick2(c, "love");
    if (!pair) continue;
    c.used.love = true;
    const [a, b] = pair.map(id => byId(s, id)!);
    a.lover = b.id; b.lover = a.id;
    inbox(s, a, "💘", `Você está apaixonado(a) por ${b.name}! Se um morrer, o outro morre junto.`);
    inbox(s, b, "💘", `Você está apaixonado(a) por ${a.name}! Se um morrer, o outro morre junto.`);
    log(s, `💘 ${a.name} e ${b.name} são apaixonados.`);
  }
  s.dawnNews = [];
  for (const j of of("jornalista")) {
    const t = pick(j, "publish");
    if (!t) continue;
    j.used.publish = true;
    const tp = byId(s, t)!;
    tp.publicRole = true;
    s.dawnNews.push(`📰 Manchete: ${tp.name} é ${ROLES[tp.role].icon} ${ROLES[tp.role].name}!`);
  }
  for (const h of of("hacker")) {
    const t = pick(h, "hack");
    if (!t) continue;
    h.used.hack = true;
    const v = s.lastVotes[t];
    inbox(s, h, "💻", v ? (v === "skip" ? `${nameOf(s, t)} não votou em ninguém no último dia.` : `${nameOf(s, t)} votou em ${nameOf(s, v)} no último dia.`) : `${nameOf(s, t)} não votou no último dia.`);
  }

  // processa mortes (a fúria do filhote vale só para uma noite)
  s.wolvesDouble = false;
  const deaths = processDeaths(s, pending, shadow);

  // informações
  for (const v of living.filter(p => p.role === "vidente")) {
    const t = pick(v, "see"); if (!t) continue; const tp = byId(s, t)!;
    const wolf = isPack(tp) && tp.role !== "alfa";
    inbox(s, v, "🔮", wolf ? `${tp.name} É LOBISOMEM! 🐺` : `${tp.name} não é lobisomem.`);
  }
  for (const d of living.filter(p => p.role === "detetive")) {
    const pr = pick2(d, "compare"); if (!pr) continue;
    const [a, b] = pr.map(id => byId(s, id)!);
    inbox(s, d, "🕵️", teamOf(a) === teamOf(b) ? `${a.name} e ${b.name} são do MESMO time.` : `${a.name} e ${b.name} são de times DIFERENTES.`);
  }
  for (const v of living.filter(p => p.role === "vidente_aura")) {
    const t = pick(v, "aura"); if (!t) continue; const tp = byId(s, t)!;
    const plain = ["aldeao", "lobisomem", "alfa", "bebado"].includes(tp.role);
    inbox(s, v, "✨", plain ? `${tp.name} não tem poder especial.` : `${tp.name} TEM um poder especial.`);
  }
  for (const f of living.filter(p => p.role === "feiticeira")) {
    const t = pick(f, "seek"); if (!t) continue; const tp = byId(s, t)!;
    inbox(s, f, "🧿", tp.role === "vidente" ? `${tp.name} É a Vidente!` : `${tp.name} não é a Vidente.`);
  }
  for (const w of living.filter(p => p.role === "lobo_vidente")) {
    const t = pick(w, "peek"); if (!t) continue; const tp = byId(s, t)!;
    inbox(s, w, "🦊", `${tp.name} é ${ROLES[tp.role].icon} ${ROLES[tp.role].name}.`);
  }
  for (const v of living.filter(p => p.role === "vigilante")) {
    const t = pick(v, "watch"); if (!t) continue;
    inbox(s, v, "🔦", leftHome.has(t) ? `${nameOf(s, t)} SAIU de casa esta noite.` : `${nameOf(s, t)} ficou em casa.`);
  }
  for (const w of living.filter(p => p.role === "sabio")) {
    if (!flag(w, "wisdom")) continue;
    w.used.wisdom = true;
    const n = alive(s).filter(isPack).length;
    inbox(s, w, "🧓", `Há ${n} lobisomem${n === 1 ? "" : "s"} vivo${n === 1 ? "" : "s"}.`);
  }
  for (const m of living.filter(p => p.role === "medium")) {
    const t = pick(m, "commune"); if (!t) continue; const tp = byId(s, t)!;
    inbox(s, m, "🕸️", `O espírito de ${tp.name} sussurra: era ${ROLES[tp.role].icon} ${ROLES[tp.role].name}.`);
  }
  // bêbado
  if (R === 3) {
    const pool: RoleId[] = ["vidente", "medico", "guarda", "vigilante", "detetive", "vidente_aura", "cacador_feras", "vingador", "aldeao"];
    for (const b of alive(s).filter(p => p.role === "bebado")) {
      b.role = shuffle(pool)[0];
      inbox(s, b, "🍺", `A ressaca passou! Você lembrou: você é ${ROLES[b.role].icon} ${ROLES[b.role].name}.`);
      log(s, `🍺 ${b.name} lembrou que é ${ROLES[b.role].name}.`);
    }
  }
  // menino travesso (por último)
  for (const m of living.filter(p => p.role === "menino" && p.alive)) {
    const pr = pick2(m, "swap"); if (!pr) continue;
    m.used.swap = true;
    const [a, b] = pr.map(id => byId(s, id)!);
    if (!a.alive || !b.alive) continue;
    [a.role, b.role] = [b.role, a.role];
    for (const q of [a, b]) {
      if (q.role === "bruxa") { q.potionHeal = true; q.potionKill = true; }
      if (q.role === "pistoleiro") q.bullets = 2;
      if (q.role === "cacador_cabecas" && !q.target) q.role = "aldeao";
      inbox(s, q, "🧢", `Um menino travesso trocou sua função! Agora você é ${ROLES[q.role].icon} ${ROLES[q.role].name}.`);
    }
    log(s, `🧢 ${a.name} e ${b.name} trocaram de função.`);
  }

  s.sleeping = s.nextSleeping;
  s.nextSleeping = null;
  s.lastDeaths = deaths;
  s.subs = {};
  s.stage1 = {};
  s.stage = 1;
  s.phase = "dawn";
  s.deadline = now() + 15000;
  checkWin(s);
}

// ---------- dia ----------
export function shoot(s: GameState, p: Player, targetId: string) {
  if (s.phase !== "day") throw new GameError("Só dá para atirar durante o dia.");
  if (p.role !== "pistoleiro" || !p.alive || p.bullets <= 0) throw new GameError("Você não pode atirar.");
  const t = byId(s, targetId);
  if (!t || !t.alive || t.id === p.id) throw new GameError("Alvo inválido.");
  p.bullets--;
  p.publicRole = true;
  const deaths = processDeaths(s, [{ id: t.id, cause: `levou um tiro do Pistoleiro ${p.name} 🔫` }]);
  s.dayNews.push(`🔫 BANG! ${p.name} é o Pistoleiro e atirou em ${t.name}!`);
  s.lastDeaths = deaths;
  s.seq++;
  checkWin(s);
}

export function pacify(s: GameState, p: Player) {
  if (s.phase !== "vote") throw new GameError("Só durante a votação.");
  if (p.role !== "pacifista" || !p.alive || p.used.peace) throw new GameError("Você não pode fazer isso.");
  p.used.peace = true;
  s.verdict = { eliminated: null, lines: ["☮️ Um pacifista pediu paz. Ninguém foi eliminado hoje."], tally: {}, deaths: [] };
  log(s, `☮️ ${p.name} cancelou a votação.`);
  s.lastVotes = { ...s.votes };
  s.phase = "verdict";
  s.deadline = now() + 12000;
}

export function canVote(s: GameState, p: Player) {
  return p.alive && p.canVote && s.noVote !== p.id;
}

export function castVote(s: GameState, p: Player, target: string) {
  if (s.phase !== "vote") throw new GameError("Não é hora de votar.");
  if (!canVote(s, p)) throw new GameError("Você não pode votar agora.");
  if (target !== "skip") {
    const t = byId(s, target);
    if (!t || !t.alive || t.id === p.id) throw new GameError("Voto inválido.");
  }
  s.votes[p.id] = target;
  const voters = alive(s).filter(x => canVote(s, x));
  if (voters.every(x => s.votes[x.id])) resolveVote(s);
}

function resolveVote(s: GameState) {
  const tally: Record<string, number> = {};
  for (const [voter, t] of Object.entries(s.votes)) {
    if (t === "skip") continue;
    const w = byId(s, voter)?.role === "prefeito" ? 2 : 1;
    tally[t] = (tally[t] ?? 0) + w;
  }
  const max = Math.max(0, ...Object.values(tally));
  const top = Object.keys(tally).filter(k => tally[k] === max);
  s.lastVotes = { ...s.votes };
  const lines: string[] = [];
  let eliminated: string | null = null;
  let deaths: Death[] = [];
  if (max === 0) {
    lines.push("Ninguém recebeu votos. Ninguém sai hoje.");
  } else if (top.length > 1) {
    if (s.settings.tieRule === "revote" && s.revoteCount === 0) {
      s.revoteCount = 1;
      s.votes = {};
      s.dayNews.push(`⚖️ Empate entre ${top.map(id => nameOf(s, id)).join(" e ")}! Votem de novo.`);
      s.deadline = now() + s.settings.voteSeconds * 1000;
      s.seq++;
      return;
    }
    lines.push(`⚖️ Empate entre ${top.map(id => nameOf(s, id)).join(" e ")}. Ninguém sai hoje.`);
  } else {
    const e = byId(s, top[0])!;
    eliminated = e.id;
    log(s, `🗳️ A vila votou em ${e.name}.`);
    for (const c of alive(s).filter(x => x.role === "coveiro")) inbox(s, c, "🪦", `${e.name} era ${ROLES[e.role].icon} ${ROLES[e.role].name}.`);
    if (e.role === "principe" && !e.used.prince) {
      e.used.prince = true; e.publicRole = true;
      lines.push(`🤴 ${e.name} é o Príncipe bonitão! Ninguém tem coragem de eliminá-lo.`);
    } else if (e.role === "idiota" && e.canVote) {
      e.canVote = false; e.publicRole = true;
      lines.push(`🌀 ${e.name} é o Idiota! Ele sobrevive, mas não vota mais.`);
    } else if (e.role === "bobo") {
      deaths = processDeaths(s, [{ id: e.id, cause: "foi eliminado na votação 🗳️" }]);
      s.verdict = { eliminated, lines: [`🃏 ${e.name} era o BOBO e queria exatamente isso!`], tally, deaths };
      endGame(s, { team: "bobo", title: `${e.name}, o Bobo, venceu!`, icon: "🃏", ids: [e.id] });
      return;
    } else {
      const hunters = alive(s).filter(x => x.role === "cacador_cabecas" && x.target === e.id);
      deaths = processDeaths(s, [{ id: e.id, cause: "foi eliminado na votação 🗳️" }]);
      lines.push(`${e.name} foi eliminado pela vila.`);
      if (hunters.length) {
        s.verdict = { eliminated, lines: [...lines, `🎯 ${hunters.map(h => h.name).join(", ")} era o Caçador de cabeças e pegou seu alvo!`], tally, deaths };
        endGame(s, { team: "cacador", title: "O Caçador de cabeças venceu!", icon: "🎯", ids: hunters.map(h => h.id) });
        return;
      }
    }
  }
  s.verdict = { eliminated, lines, tally, deaths };
  s.lastDeaths = deaths;
  s.phase = "verdict";
  s.deadline = now() + 15000;
  checkWin(s);
}

// ---------- vitória ----------
function endGame(s: GameState, w: Winner) {
  s.winner = w;
  s.phase = "end";
  s.deadline = null;
  log(s, `🏆 ${w.title}`);
}

export function checkWin(s: GameState) {
  if (s.phase === "end") return;
  const al = alive(s);
  const all = s.players;
  if (s.presidentDead) {
    return endGame(s, { team: "lobos", title: "O Presidente morreu! Os lobisomens venceram!", icon: "🐺", ids: all.filter(p => teamOf(p) === "lobos").map(p => p.id) });
  }
  if (al.length === 0) return endGame(s, { team: "ninguem", title: "Ninguém sobreviveu. Empate!", icon: "💀", ids: [] });
  if (al.length === 2 && al[0].lover === al[1].id && teamOf(al[0]) !== teamOf(al[1])) {
    return endGame(s, { team: "amantes", title: "O amor venceu! Os apaixonados ficaram juntos.", icon: "💘", ids: al.map(p => p.id) });
  }
  const leaderExists = all.some(p => p.role === "lider_seita");
  const leaderAlive = al.some(p => p.role === "lider_seita");
  if (leaderExists && al.every(p => p.cult || p.role === "lider_seita")) {
    return endGame(s, { team: "seita", title: "A seita dominou a cidade!", icon: "🕯️", ids: all.filter(p => p.cult || p.role === "lider_seita").map(p => p.id) });
  }
  const soloKillers = al.filter(p => p.role === "assassino" || p.role === "incendiario");
  if (soloKillers.length && al.length <= 2) {
    const k = soloKillers[0];
    return endGame(s, { team: k.role, title: `${k.name}, o ${ROLES[k.role].name}, venceu sozinho!`, icon: ROLES[k.role].icon, ids: [k.id] });
  }
  const wolves = al.filter(isPack);
  const others = al.length - wolves.length;
  if (wolves.length === 0 && soloKillers.length === 0 && !leaderAlive) {
    return endGame(s, { team: "vila", title: "A vila venceu! Todos os monstros foram eliminados.", icon: "🏡", ids: all.filter(p => teamOf(p) === "vila").map(p => p.id) });
  }
  if (wolves.length > 0 && wolves.length >= others && soloKillers.length === 0) {
    if (wolves.length === 1 && wolves[0].role === "lobo_solitario") {
      return endGame(s, { team: "lobo_solitario", title: `${wolves[0].name}, o Lobo solitário, venceu!`, icon: "🌑", ids: [wolves[0].id] });
    }
    return endGame(s, { team: "lobos", title: "Os lobisomens dominaram a cidade!", icon: "🐺", ids: all.filter(p => teamOf(p) === "lobos" && p.role !== "lobo_solitario").map(p => p.id) });
  }
}

// ---------- fases ----------
function startNight(s: GameState) {
  s.round += 1;
  s.phase = "night";
  s.stage = 1;
  s.subs = {};
  s.stage1 = {};
  s.wolfChoice = [];
  s.verdict = null;
  s.dayNews = [];
  s.dawnNews = [];
  s.votes = {};
  s.deadline = now() + s.settings.nightSeconds * 1000;
}

export function setReady(s: GameState, p: Player) {
  if (s.phase !== "reveal") return;
  p.ready = true;
  if (s.players.every(x => x.ready)) startNight(s);
}

/** Avança a fase (host ou tempo esgotado) */
export function advance(s: GameState, force: boolean) {
  const expired = s.deadline !== null && now() >= s.deadline - 500;
  if (!force && !expired) return false;
  switch (s.phase) {
    case "reveal": startNight(s); break;
    case "night": finishNightStage(s); break;
    case "dawn": s.phase = "day"; s.dayNews = []; s.deadline = now() + s.settings.discussionSeconds * 1000; break;
    case "day": s.phase = "vote"; s.votes = {}; s.revoteCount = 0; s.deadline = now() + s.settings.voteSeconds * 1000; break;
    case "vote": resolveVote(s); break;
    case "verdict": s.noVote = null; startNight(s); break;
    default: return false;
  }
  return true;
}

// ---------- visão de cada jogador ----------
const CAUSE_HIDDEN = "morreu";

export function viewFor(s: GameState, me: Player) {
  const ended = s.phase === "end";
  const meDead = !me.alive;
  const ghostSight = meDead && s.settings.deadSeeRoles && s.phase !== "lobby";
  const knows = new Map<string, string>(); // id -> rótulo
  if (s.phase !== "lobby") {
    if (isPack(me)) for (const p of s.players) if (p.id !== me.id && isPack(p)) knows.set(p.id, "🐺 Lobo");
    if (me.role === "irmao") for (const p of s.players) if (p.id !== me.id && p.role === "irmao") knows.set(p.id, "👬 Irmão");
    if (me.cult || me.role === "lider_seita") for (const p of s.players) if (p.id !== me.id && (p.cult || p.role === "lider_seita")) knows.set(p.id, p.role === "lider_seita" ? "🕯️ Líder" : "🕯️ Seita");
    if (me.lover) knows.set(me.lover, (knows.get(me.lover) ? knows.get(me.lover) + " · " : "") + "💘 Amor");
    if (me.role === "cacador_cabecas" && me.target) knows.set(me.target, "🎯 Seu alvo");
  }
  const roleVisible = (p: Player) =>
    ended || p.id === me.id || p.publicRole || ghostSight || (!p.alive && !p.hiddenRole && s.settings.revealOnDeath);

  const myRole = me.role;
  const voters = alive(s).filter(x => canVote(s, x));
  const packPicks = s.phase === "night" && s.stage === 1 && isPack(me) && me.alive
    ? alive(s).filter(p => isPack(p) && p.id !== me.id).map(p => {
        const k = s.subs[p.id]?.kill;
        return { name: p.name, targets: Array.isArray(k) ? k.map(id => nameOf(s, id)) : [] };
      })
    : [];

  return {
    code: s.code,
    phase: s.phase,
    round: s.round,
    stage: s.stage,
    deadline: s.deadline,
    serverNow: now(),
    seq: s.seq,
    settings: s.settings,
    roleCounts: s.roleCounts,
    players: [...s.players].sort((a, b) => a.seat - b.seat).map(p => ({
      id: p.id,
      name: p.name,
      seat: p.seat,
      isHost: p.isHost,
      alive: p.alive,
      ready: p.ready,
      role: roleVisible(p) ? p.role : null,
      knownAs: knows.get(p.id) ?? null,
      deathCause: p.alive ? null : (p.hiddenRole && !ended ? CAUSE_HIDDEN : p.deathCause),
      voted: s.phase === "vote" ? !!s.votes[p.id] : false,
      canVote: s.phase === "vote" ? canVote(s, p) : p.canVote,
      lover: ended ? p.lover : null,
      cult: ended ? p.cult : false,
      startRole: ended ? p.startRole : null,
    })),
    me: {
      id: me.id,
      name: me.name,
      isHost: me.isHost,
      alive: me.alive,
      role: myRole,
      team: teamOf(me),
      canVote: canVote(s, me),
      inbox: me.inbox,
      actions: getActions(s, me),
      submitted: s.subs[me.id] ?? null,
      bullets: me.bullets,
      peaceAvailable: me.role === "pacifista" && !me.used.peace && me.alive,
      myVote: s.votes[me.id] ?? null,
      sleeping: s.sleeping === me.id,
    },
    packPicks,
    wolvesDouble: s.wolvesDouble && isPack(me),
    lastDeaths: s.lastDeaths.map(d => {
      const p = byId(s, d.id)!;
      return { id: d.id, name: p.name, cause: d.hidden && !ended ? CAUSE_HIDDEN : d.cause, role: d.hidden && !ended && !ghostSight ? null : p.role };
    }),
    dawnNews: s.dawnNews,
    dayNews: s.dayNews,
    votedCount: s.phase === "vote" ? voters.filter(v => s.votes[v.id]).length : 0,
    voterCount: voters.length,
    nightDone: s.phase === "night" ? alive(s).filter(p => s.subs[p.id]).length : 0,
    noVoteName: s.phase === "vote" || s.phase === "day" ? (s.noVote ? nameOf(s, s.noVote) : null) : null,
    verdict: s.verdict ? {
      eliminated: s.verdict.eliminated,
      lines: s.verdict.lines,
      tally: s.settings.showVoteCount || ended ? s.verdict.tally : null,
      deaths: s.verdict.deaths.map(d => {
        const p = byId(s, d.id)!;
        return { id: d.id, name: p.name, cause: d.cause, role: d.hidden && !ended && !ghostSight ? null : p.role };
      }),
    } : null,
    winner: s.winner,
    log: ended ? s.log : [],
  };
}

export type GameView = ReturnType<typeof viewFor>;
