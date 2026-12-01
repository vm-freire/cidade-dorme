"use client";
import { useEffect, useMemo, useState } from "react";
import { ROLES, TEAM_NAMES, type RoleId } from "@/lib/game/roles";
import type { ActionSpec, GameView, Submission } from "@/lib/game/engine";
import { Avatar, BigTimer, Confetti, HoldCard } from "./ui";

type Send = (op: string, extra?: Record<string, unknown>) => Promise<boolean>;
type PV = GameView["players"][number];

const nameMap = (v: GameView) => Object.fromEntries(v.players.map(p => [p.id, p]));

function HostBar({ view, label, onClick }: { view: GameView; label: string; onClick: () => void }) {
  if (!view.me.isHost) return null;
  return (
    <div className="mt-6 flex justify-center">
      <button className="btn btn-ghost btn-sm opacity-80" onClick={onClick}>👑 {label}</button>
    </div>
  );
}

function Allies({ view }: { view: GameView }) {
  const known = view.players.filter(p => p.knownAs && p.id !== view.me.id);
  if (!known.length) return null;
  return (
    <div className="glass px-4 py-3 text-sm max-w-xs w-full">
      <div className="text-mist text-xs uppercase font-bold tracking-widest mb-1">Você sabe que</div>
      {known.map(p => <div key={p.id} className="flex justify-between gap-4"><span className="font-bold">{p.name}</span><span>{p.knownAs}</span></div>)}
    </div>
  );
}

// ---------------- REVELAÇÃO ----------------
export function Reveal({ view, send }: { view: GameView; send: Send }) {
  const [shuffling, setShuffling] = useState(true);
  useEffect(() => { const t = setTimeout(() => setShuffling(false), 2600); return () => clearTimeout(t); }, []);
  const me = view.players.find(p => p.id === view.me.id)!;
  const readyCount = view.players.filter(p => p.ready).length;
  return (
    <div className="flex flex-col items-center px-4 pt-6 pb-16 gap-5">
      {shuffling ? (
        <div className="flex flex-col items-center gap-8 pt-16">
          <h2 className="font-display text-3xl text-center">Embaralhando as cartas…</h2>
          <div className="relative w-[120px] h-[170px]">
            {[0, 1, 2].map(i => (
              <div key={i} className="shuffle-card card-back" style={{ animationDelay: `${i * 0.18}s`, border: "3px solid rgba(232,182,76,.55)" }}>
                <span className="text-4xl">🌙</span>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <>
          <h2 className="font-display text-2xl text-center rise">Sua carta</h2>
          <p className="text-mist text-center -mt-3 text-sm">Cubra a tela com a mão e segure para ver. Solte para esconder.</p>
          <div className="rise"><HoldCard role={view.me.role} team={view.me.team} extra={<Allies view={view} />} /></div>
          {me.ready ? (
            <p className="text-mist pulse-slow">Esperando os outros… {readyCount}/{view.players.length}</p>
          ) : (
            <button className="btn btn-gold text-lg px-10" onClick={() => send("ready")}>Entendi, estou pronto</button>
          )}
          <HostBar view={view} label="Começar a noite agora" onClick={() => send("advance")} />
        </>
      )}
    </div>
  );
}

// ---------------- NOITE ----------------
export function Night({ view, send }: { view: GameView; send: Send }) {
  const key = `${view.round}-${view.stage}`;
  const [opened, setOpened] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  useEffect(() => { setEditing(false); }, [key]);
  const isOpen = opened === key;
  const map = nameMap(view);
  const submitted = view.me.submitted;
  const showForm = !submitted || editing;
  const aliveCount = view.players.filter(p => p.alive).length;

  if (!view.me.alive && view.me.actions.length === 0) {
    return (
      <div className="flex flex-col items-center pt-24 px-6 text-center gap-4">
        <div className="text-7xl ghost-float">👻</div>
        <h2 className="font-display text-3xl">A cidade dorme…</h2>
        <p className="text-mist">Você é um fantasma. Fique em silêncio e observe.</p>
        <HostBar view={view} label="Encerrar a noite" onClick={() => send("advance")} />
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center px-4 pt-6 pb-16">
      <h2 className="font-display text-3xl sm:text-4xl text-center text-moon rise">{view.stage === 1 ? `Noite ${view.round}` : "A noite continua…"}</h2>
      <p className="text-mist text-center mt-1 mb-6 fade">{view.me.alive ? "A cidade dorme. Todos respondem em silêncio." : "Você é um fantasma 👻"}</p>

      {!isOpen ? (
        <button className="glass cover-tap w-full max-w-md py-16 flex flex-col items-center gap-3 rise" onClick={() => setOpened(key)}>
          <span className="text-6xl">🌙</span>
          <span className="font-bold text-lg">Toque para abrir</span>
          <span className="text-mist text-sm px-8">Proteja a tela dos vizinhos antes de abrir.</span>
        </button>
      ) : (
        <div className="glass w-full max-w-xl p-5 pop">
          {showForm ? (
            <ActionForm
              key={key + (editing ? "e" : "")}
              actions={view.me.actions}
              initial={submitted}
              view={view}
              onSubmit={async sub => { const ok = await send("act", { sub }); if (ok) setEditing(false); }}
            />
          ) : (
            <div className="text-center py-6">
              <div className="text-5xl mb-3">✅</div>
              <div className="font-bold text-lg">Resposta enviada</div>
              <div className="text-mist text-sm mt-2">{summarize(view.me.actions, submitted!, map)}</div>
              <button className="btn btn-ghost btn-sm mt-4" onClick={() => setEditing(true)}>Mudar resposta</button>
              {view.packPicks.length > 0 && <PackPicks view={view} />}
            </div>
          )}
          <div className="flex justify-between items-center mt-4 text-xs text-mist">
            <button className="underline" onClick={() => setOpened(null)}>🙈 esconder tela</button>
            <span>{view.nightDone}/{aliveCount} responderam</span>
          </div>
        </div>
      )}
      <HostBar view={view} label="Encerrar a noite agora" onClick={() => send("advance")} />
    </div>
  );
}

function summarize(actions: ActionSpec[], sub: Submission, map: Record<string, PV>) {
  return actions.map(a => {
    const v = sub[a.id];
    if (a.kind === "toggle") return v ? "✔ " + a.title.replace(/\?$/, "") : null;
    if (Array.isArray(v)) return v.map(id => map[id]?.name).join(" + ");
    return null;
  }).filter(Boolean).join(" · ") || "Nenhuma ação";
}

function PackPicks({ view }: { view: GameView }) {
  return (
    <div className="mt-5 text-left bg-red-900/30 border border-red-500/30 rounded-2xl p-3">
      <div className="text-xs uppercase tracking-widest font-bold text-red-200 mb-2">🐺 A matilha</div>
      {view.packPicks.map(p => (
        <div key={p.name} className="flex justify-between text-sm py-0.5">
          <span>{p.name}</span>
          <span className="font-bold">{p.targets.length ? p.targets.join(" + ") : "pensando…"}</span>
        </div>
      ))}
      {view.wolvesDouble && <div className="text-xs text-red-200 mt-2">Fúria do filhote: duas vítimas hoje!</div>}
    </div>
  );
}

function ActionForm({ actions, initial, view, onSubmit }: { actions: ActionSpec[]; initial: Submission | null; view: GameView; onSubmit: (s: Submission) => void }) {
  const [sel, setSel] = useState<Submission>(() => initial ?? {});
  const [busy, setBusy] = useState(false);
  const map = nameMap(view);
  const ready = actions.every(a => {
    if (a.optional || a.kind === "toggle") return true;
    const v = sel[a.id];
    return Array.isArray(v) && v.length === (a.kind === "pick2" ? 2 : 1);
  });
  const ignite = sel.ignite === true;

  return (
    <div className="flex flex-col gap-6">
      {actions.map(a => {
        if (a.id === "douse" && ignite) return null;
        return (
          <div key={a.id}>
            <h3 className="font-bold text-lg leading-tight">{a.title}</h3>
            {a.hint && <p className="text-mist text-sm mt-1">{a.hint}</p>}
            {a.kind === "toggle" ? (
              <div className="flex gap-3 mt-3">
                <button className={`btn flex-1 ${sel[a.id] === true ? "btn-gold" : "btn-ghost"}`} onClick={() => setSel({ ...sel, [a.id]: true })}>Sim</button>
                <button className={`btn flex-1 ${sel[a.id] !== true ? "btn-gold" : "btn-ghost"}`} onClick={() => setSel({ ...sel, [a.id]: false })}>Não</button>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mt-3">
                {a.options.map(id => {
                  const cur = (Array.isArray(sel[a.id]) ? sel[a.id] : []) as string[];
                  const on = cur.includes(id);
                  const p = map[id];
                  return (
                    <button
                      key={id}
                      className={`flex items-center gap-2 rounded-2xl px-3 py-3 text-left transition border-2 ${on ? "border-gold bg-gold/20 scale-[1.02]" : "border-white/10 bg-white/5"}`}
                      onClick={() => {
                        let next: string[];
                        if (a.kind === "pick") next = on ? [] : [id];
                        else next = on ? cur.filter(x => x !== id) : [...cur, id].slice(-2);
                        setSel({ ...sel, [a.id]: next });
                      }}
                    >
                      <Avatar name={p?.name ?? "?"} size={32} dead={p && !p.alive} />
                      <span className="font-bold truncate">{p?.name}</span>
                    </button>
                  );
                })}
                {a.optional && (
                  <button
                    className={`rounded-2xl px-3 py-3 border-2 text-mist ${!(Array.isArray(sel[a.id]) && (sel[a.id] as string[]).length) ? "border-white/40" : "border-white/10"}`}
                    onClick={() => setSel({ ...sel, [a.id]: [] })}
                  >Ninguém</button>
                )}
              </div>
            )}
          </div>
        );
      })}
      {view.packPicks.length > 0 && <PackPicks view={view} />}
      <button className="btn btn-gold text-lg" disabled={!ready || busy} onClick={async () => { setBusy(true); await onSubmit(sel); setBusy(false); }}>Confirmar</button>
    </div>
  );
}

// ---------------- AMANHECER ----------------
export function Dawn({ view, send }: { view: GameView; send: Send }) {
  const mine = view.me.inbox.filter(m => m.round === view.round);
  const [peek, setPeek] = useState(false);
  return (
    <div className="flex flex-col items-center px-4 pt-8 pb-16 gap-5">
      <h2 className="font-display text-4xl text-center rise" style={{ color: "#fff4d6", textShadow: "0 3px 18px rgba(0,0,0,.4)" }}>A cidade acorda…</h2>
      <div className="w-full max-w-xl flex flex-col gap-4">
        {view.lastDeaths.length === 0 ? (
          <div className="glass p-8 text-center pop" style={{ animationDelay: "1.2s" }}>
            <div className="text-6xl">🌅</div>
            <div className="font-display text-2xl mt-3">Ninguém morreu esta noite!</div>
          </div>
        ) : view.lastDeaths.map((d, i) => <DeathCard key={d.id} d={d} delay={1 + i * 1.3} />)}
        {view.dawnNews.map((n, i) => <div key={i} className="glass p-4 text-center font-bold rise" style={{ animationDelay: "2s" }}>{n}</div>)}
        {mine.length > 0 && (
          <div className="glass p-4 rise" style={{ animationDelay: "2.4s" }}>
            <div className="flex items-center justify-between">
              <span className="text-xs uppercase font-bold tracking-widest text-mist">🤫 Só você vê</span>
              <span className="text-xs text-mist">segure para ler</span>
            </div>
            <div
              className={`mt-2 select-none touch-none transition ${peek ? "" : "blur-md"}`}
              onPointerDown={() => setPeek(true)} onPointerUp={() => setPeek(false)} onPointerLeave={() => setPeek(false)} onPointerCancel={() => setPeek(false)}
            >
              {mine.map((m, i) => <p key={i} className="py-1 text-lg font-bold">{m.icon} {m.text}</p>)}
            </div>
          </div>
        )}
      </div>
      <HostBar view={view} label="Começar o dia" onClick={() => send("advance")} />
    </div>
  );
}

function DeathCard({ d, delay }: { d: GameView["lastDeaths"][number]; delay: number }) {
  const role = d.role ? ROLES[d.role as RoleId] : null;
  const wolf = d.cause.includes("lobos");
  return (
    <div className="glass relative overflow-hidden p-5 flex items-center gap-4 tomb" style={{ animationDelay: `${delay}s` }}>
      {wolf && <div className="claw" style={{ animationDelay: `${delay}s` }}><span style={{ animationDelay: `${delay + .1}s` }} /><span style={{ animationDelay: `${delay + .18}s` }} /><span style={{ animationDelay: `${delay + .26}s` }} /></div>}
      <div className="text-5xl">🪦</div>
      <div className="flex-1">
        <div className="font-display text-2xl">{d.name}</div>
        <div className="text-mist">{d.cause}</div>
      </div>
      <div className="text-center">
        {role ? (<><div className="text-4xl">{role.icon}</div><div className="text-xs font-bold">{role.name}</div></>) : <div className="text-3xl">❓</div>}
      </div>
    </div>
  );
}

// ---------------- DIA ----------------
export function Day({ view, send, serverNow }: { view: GameView; send: Send; serverNow: () => number }) {
  const [shooting, setShooting] = useState(false);
  const alive = view.players.filter(p => p.alive);
  const dead = view.players.filter(p => !p.alive);
  const canShoot = view.me.role === "pistoleiro" && view.me.alive && view.me.bullets > 0;
  return (
    <div className="flex flex-col items-center px-4 pt-6 pb-16 gap-5 text-ink">
      <div className="glass-light px-8 py-5 text-center rise">
        <div className="uppercase text-xs font-extrabold tracking-[.3em] text-dusk/70">Discussão · Dia {view.round}</div>
        <BigTimer deadline={view.deadline} serverNow={serverNow} />
        <div className="text-sm font-bold text-dusk/80">Conversem cara a cara. Quem são os lobos?</div>
      </div>
      {view.dayNews.map((n, i) => <div key={i} className="glass-light px-5 py-3 font-bold shake">{n}</div>)}
      {view.noVoteName && <div className="glass-light px-5 py-2 text-sm">👵 {view.noVoteName} não poderá votar hoje.</div>}
      <PlayerBoard view={view} players={alive} title={`Vivos (${alive.length})`} />
      {dead.length > 0 && <PlayerBoard view={view} players={dead} title={`Mortos (${dead.length})`} />}
      {canShoot && (
        <div className="glass p-4 w-full max-w-xl text-white">
          {!shooting ? (
            <button className="btn btn-blood w-full" onClick={() => setShooting(true)}>🔫 Atirar ({view.me.bullets} bala{view.me.bullets > 1 ? "s" : ""}) · você será revelado</button>
          ) : (
            <div>
              <div className="font-bold mb-2">Em quem atirar?</div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {alive.filter(p => p.id !== view.me.id).map(p => (
                  <button key={p.id} className="btn btn-ghost btn-sm" onClick={async () => { await send("shoot", { target: p.id }); setShooting(false); }}>{p.name}</button>
                ))}
              </div>
              <button className="text-mist underline text-sm mt-3" onClick={() => setShooting(false)}>cancelar</button>
            </div>
          )}
        </div>
      )}
      {view.me.isHost && <button className="btn btn-blood mt-2" onClick={() => send("advance")}>🗳️ Encerrar discussão e votar</button>}
    </div>
  );
}

function PlayerBoard({ view, players, title }: { view: GameView; players: PV[]; title: string }) {
  return (
    <div className="glass-light w-full max-w-xl p-4">
      <div className="text-xs uppercase font-extrabold tracking-widest text-dusk/70 mb-2">{title}</div>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
        {players.map(p => {
          const r = p.role ? ROLES[p.role as RoleId] : null;
          return (
            <div key={p.id} className={`flex items-center gap-2 rounded-xl px-2 py-2 ${p.alive ? "bg-white/70" : "bg-black/10"}`}>
              <Avatar name={p.name} size={34} dead={!p.alive} />
              <div className="min-w-0">
                <div className={`font-bold truncate ${!p.alive ? "line-through opacity-60" : ""}`}>{p.name}{p.id === view.me.id ? " (você)" : ""}</div>
                <div className="text-[11px] text-dusk/80 truncate">
                  {r && p.id !== view.me.id ? `${r.icon} ${r.name}` : p.knownAs ?? (p.alive ? "" : "")}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ---------------- VOTAÇÃO ----------------
export function Vote({ view, send, serverNow }: { view: GameView; send: Send; serverNow: () => number }) {
  const [choice, setChoice] = useState<string | null>(null);
  const alive = view.players.filter(p => p.alive && p.id !== view.me.id);
  const voted = view.me.myVote;
  return (
    <div className="flex flex-col items-center px-4 pt-6 pb-16 gap-5">
      <div className="text-center rise">
        <h2 className="font-display text-4xl">Votação secreta</h2>
        <p className="text-mist mt-1">Ninguém vê em quem você votou.</p>
      </div>
      <div className="flex items-center gap-3 text-sm text-mist">
        <span>{view.votedCount}/{view.voterCount} votaram</span>
        <BigTimerSmall deadline={view.deadline} serverNow={serverNow} />
      </div>
      {view.dayNews.map((n, i) => <div key={i} className="glass px-5 py-3 font-bold shake">{n}</div>)}

      {!view.me.canVote ? (
        <div className="glass p-8 text-center max-w-md">
          <div className="text-5xl">{view.me.alive ? "🤐" : "👻"}</div>
          <p className="mt-3 font-bold">{view.me.alive ? "Você não pode votar hoje." : "Fantasmas não votam."}</p>
        </div>
      ) : voted ? (
        <div className="glass p-8 text-center max-w-md">
          <div className="text-7xl ballot">🗳️</div>
          <p className="mt-4 font-bold text-lg">Voto registrado</p>
          <p className="text-mist text-sm">Aguardando os outros…</p>
        </div>
      ) : (
        <div className="glass p-5 w-full max-w-xl pop">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {alive.map(p => (
              <button key={p.id}
                className={`flex items-center gap-2 rounded-2xl px-3 py-3 border-2 transition ${choice === p.id ? "border-red-400 bg-red-500/25 scale-[1.03]" : "border-white/10 bg-white/5"}`}
                onClick={() => setChoice(p.id)}>
                <Avatar name={p.name} size={34} />
                <span className="font-bold truncate">{p.name}</span>
              </button>
            ))}
            <button className={`rounded-2xl px-3 py-3 border-2 text-mist ${choice === "skip" ? "border-white bg-white/15" : "border-white/10"}`} onClick={() => setChoice("skip")}>🤷 Ninguém</button>
          </div>
          <button className="btn btn-blood w-full mt-5 text-lg" disabled={!choice} onClick={() => choice && send("vote", { target: choice })}>Confirmar voto</button>
        </div>
      )}
      {view.me.peaceAvailable && (
        <button className="btn btn-ghost btn-sm mt-2" onClick={() => { if (confirm("Usar seu poder de Pacifista e cancelar a eliminação de hoje?")) send("pacify"); }}>☮️ Pedir paz (1x)</button>
      )}
      <HostBar view={view} label="Encerrar votação agora" onClick={() => send("advance")} />
    </div>
  );
}

function BigTimerSmall({ deadline, serverNow }: { deadline: number | null; serverNow: () => number }) {
  const [left, setLeft] = useState(0);
  useEffect(() => {
    if (!deadline) return;
    const tick = () => setLeft(Math.max(0, Math.ceil((deadline - serverNow()) / 1000)));
    tick();
    const t = setInterval(tick, 250);
    return () => clearInterval(t);
  }, [deadline, serverNow]);
  return <span className={`font-extrabold ${left <= 10 ? "text-red-300" : "text-white"}`}>⏱ {left}s</span>;
}

// ---------------- VEREDITO ----------------
export function VerdictScreen({ view, send }: { view: GameView; send: Send }) {
  const [suspense, setSuspense] = useState(true);
  useEffect(() => { const t = setTimeout(() => setSuspense(false), 2800); return () => clearTimeout(t); }, []);
  const v = view.verdict;
  const map = nameMap(view);
  if (!v) return null;
  const tally = v.tally ? Object.entries(v.tally).sort((a, b) => b[1] - a[1]) : [];
  const max = tally.length ? tally[0][1] : 1;
  return (
    <div className="flex flex-col items-center px-4 pt-10 pb-16 gap-5">
      {suspense ? (
        <div className="text-center pt-16">
          <div className="text-7xl drum">🥁</div>
          <h2 className="font-display text-3xl mt-6">A vila decidiu…</h2>
        </div>
      ) : (
        <>
          {v.deaths.map((d, i) => <DeathCard key={d.id} d={d} delay={i * 0.8} />)}
          <div className="glass p-5 max-w-xl w-full text-center pop">
            {v.lines.map((l, i) => <p key={i} className="font-bold text-lg py-1">{l}</p>)}
          </div>
          {tally.length > 0 && (
            <div className="glass p-5 max-w-xl w-full rise" style={{ animationDelay: ".6s" }}>
              <div className="text-xs uppercase font-bold tracking-widest text-mist mb-3">Placar</div>
              {tally.map(([id, c]) => (
                <div key={id} className="flex items-center gap-3 py-1">
                  <span className="w-28 truncate font-bold">{map[id]?.name}</span>
                  <div className="flex-1 h-4 rounded-full bg-white/10 overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-red-500 to-amber-400 rounded-full transition-all duration-1000" style={{ width: `${(c / max) * 100}%` }} />
                  </div>
                  <span className="w-6 text-right font-extrabold">{c}</span>
                </div>
              ))}
            </div>
          )}
          <HostBar view={view} label="Anoitecer" onClick={() => send("advance")} />
        </>
      )}
    </div>
  );
}

// ---------------- FIM ----------------
const TEAM_COLORS: Record<string, string[]> = {
  vila: ["#3f8f6a", "#9be3b8", "#f6cd6b", "#ffffff"],
  lobos: ["#c2253d", "#ff8a9a", "#3a0b14", "#f6cd6b"],
  seita: ["#6d3fa6", "#c9a6ff", "#f6cd6b"],
  amantes: ["#ff5c8a", "#ffc1d3", "#ffffff"],
};

export function End({ view, send }: { view: GameView; send: Send }) {
  const w = view.winner!;
  const colors = useMemo(() => TEAM_COLORS[w.team] ?? ["#f6cd6b", "#ffffff", "#a9a3d6"], [w.team]);
  const [showLog, setShowLog] = useState(false);
  const winners = new Set(w.ids);
  const iWon = winners.has(view.me.id);
  return (
    <div className="flex flex-col items-center px-4 pt-8 pb-16 gap-5">
      <Confetti colors={colors} />
      <div className="text-center pop">
        <div className="text-8xl pulse-slow">{w.icon}</div>
        <h2 className="font-display text-3xl sm:text-5xl mt-3 text-moon">{w.title}</h2>
        <p className={`mt-2 text-xl font-extrabold ${iWon ? "text-gold" : "text-mist"}`}>{iWon ? "🏆 Você venceu!" : "Você perdeu desta vez."}</p>
      </div>
      <div className="glass p-4 w-full max-w-3xl">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {view.players.map((p, i) => {
            const r = ROLES[(p.role ?? "aldeao") as RoleId];
            const start = p.startRole && p.startRole !== p.role ? ROLES[p.startRole as RoleId] : null;
            return (
              <div key={p.id} className={`rounded-2xl p-3 text-center border-2 rise ${winners.has(p.id) ? "border-gold bg-gold/10" : "border-white/10 bg-white/5"}`} style={{ animationDelay: `${i * 0.06}s` }}>
                <div className="text-4xl">{r.icon}</div>
                <div className="font-bold truncate">{winners.has(p.id) && "👑 "}{p.name}</div>
                <div className="text-xs">{r.name}{p.cult ? " · 🕯️" : ""}{p.lover ? " · 💘" : ""}</div>
                {start && <div className="text-[10px] text-mist">começou como {start.name}</div>}
                <div className="text-[10px] text-mist">{p.alive ? "vivo" : "morto"} · {TEAM_NAMES[r.team]}</div>
              </div>
            );
          })}
        </div>
      </div>
      <button className="btn btn-ghost btn-sm" onClick={() => setShowLog(!showLog)}>{showLog ? "Esconder" : "📜 Ver o que aconteceu"}</button>
      {showLog && (
        <div className="glass p-4 w-full max-w-3xl max-h-[50vh] overflow-y-auto scroll-thin fade">
          {view.log.map((l, i) => (
            <div key={i} className="text-sm py-1 border-b border-white/5"><span className="text-mist mr-2">{l.round ? `N${l.round}` : "—"}</span>{l.text}</div>
          ))}
        </div>
      )}
      {view.me.isHost && (
        <div className="flex gap-3 flex-wrap justify-center">
          <button className="btn btn-gold" onClick={() => send("start")}>🔁 Jogar de novo (mesmas funções)</button>
          <button className="btn btn-ghost" onClick={() => send("lobby")}>⚙️ Voltar ao lobby</button>
        </div>
      )}
    </div>
  );
}
