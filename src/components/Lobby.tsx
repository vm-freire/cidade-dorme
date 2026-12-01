"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { ROLES, ROLE_LIST, CATEGORY_NAMES, type Category, type RoleId } from "@/lib/game/roles";
import type { GameView, Settings } from "@/lib/game/engine";
import { Avatar } from "./ui";

type Send = (op: string, extra?: Record<string, unknown>) => Promise<boolean>;

export function Lobby({ view, send }: { view: GameView; send: Send }) {
  const isHost = view.me.isHost;
  const n = view.players.length;
  const [counts, setCounts] = useState<Partial<Record<RoleId, number>>>(view.roleCounts);
  const dirty = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [origin, setOrigin] = useState("");
  const [info, setInfo] = useState<RoleId | null>(null);

  useEffect(() => { setOrigin(window.location.origin); }, []);
  useEffect(() => { if (!dirty.current) setCounts(view.roleCounts); }, [view.roleCounts]);

  const change = (id: RoleId, delta: number) => {
    const max = ROLES[id].max ?? 10;
    const next = { ...counts, [id]: Math.max(0, Math.min(max, (counts[id] ?? 0) + delta)) };
    if (!next[id]) delete next[id];
    setCounts(next);
    dirty.current = true;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(async () => { await send("roles", { counts: next }); dirty.current = false; }, 450);
  };

  const special = Object.values(counts).reduce((a, b) => a + (b ?? 0), 0);
  const villagers = Math.max(0, n - special);
  const balance = useMemo(() => {
    let b = villagers * ROLES.aldeao.weight;
    for (const [id, c] of Object.entries(counts)) b += ROLES[id as RoleId].weight * (c ?? 0);
    return b;
  }, [counts, villagers]);
  const over = special > n;
  const threats = (["lobisomem", "lobo_solitario", "filhote", "gatinho", "alfa", "sombrio", "pesadelos", "assassino", "incendiario", "lider_seita"] as RoleId[]).some(r => (counts[r] ?? 0) > 0);
  const startBlock = n < 3 ? "Precisa de pelo menos 3 jogadores" : over ? `Tem ${special - n} função(ões) a mais que jogadores` : !threats ? "Coloque pelo menos um lobo" : null;

  const move = (id: string, dir: number) => {
    const order = view.players.map(p => p.id);
    const i = order.indexOf(id), j = i + dir;
    if (j < 0 || j >= order.length) return;
    [order[i], order[j]] = [order[j], order[i]];
    send("seats", { order });
  };

  const categories = Object.keys(CATEGORY_NAMES) as Category[];
  const joinUrl = `${origin}/?c=${view.code}`;

  return (
    <div className="max-w-5xl mx-auto px-4 pb-32 pt-4 grid gap-5 lg:grid-cols-[340px_1fr]">
      {/* coluna esquerda */}
      <div className="flex flex-col gap-5">
        <div className="glass p-5 text-center rise">
          <div className="text-mist text-sm font-bold uppercase tracking-widest">Código da sala</div>
          <div className="font-display text-6xl tracking-[.15em] text-gold my-2">{view.code}</div>
          {origin && (
            <div className="bg-white p-3 rounded-2xl inline-block">
              <QRCodeSVG value={joinUrl} size={150} />
            </div>
          )}
          <p className="text-mist text-sm mt-2">Escaneie ou digite o código na tela inicial</p>
        </div>

        <div className="glass p-5 rise" style={{ animationDelay: ".1s" }}>
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-display text-xl">Jogadores ({n})</h3>
            {isHost && <span className="text-xs text-mist">ordem = lugares na mesa</span>}
          </div>
          <ul className="flex flex-col gap-2">
            {view.players.map((p, i) => (
              <li key={p.id} className="flex items-center gap-3 bg-white/5 rounded-xl px-3 py-2 pop">
                <span className="text-mist text-xs w-4">{i + 1}</span>
                <Avatar name={p.name} size={36} />
                <span className="flex-1 font-bold truncate">{p.name}{p.id === view.me.id && <span className="text-mist font-normal"> (você)</span>}</span>
                {p.isHost && <span title="Líder">👑</span>}
                {isHost && (
                  <span className="flex gap-1">
                    <button className="btn btn-ghost btn-sm !px-2" onClick={() => move(p.id, -1)} aria-label="Subir">▲</button>
                    <button className="btn btn-ghost btn-sm !px-2" onClick={() => move(p.id, 1)} aria-label="Descer">▼</button>
                    {!p.isHost && <button className="btn btn-ghost btn-sm !px-2 text-red-300" onClick={() => send("kick", { id: p.id })} aria-label="Remover">✕</button>}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </div>

        {isHost && <SettingsPanel settings={view.settings} send={send} />}
      </div>

      {/* coluna direita */}
      <div className="flex flex-col gap-5">
        <div className="glass p-5 rise" style={{ animationDelay: ".15s" }}>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h3 className="font-display text-2xl">Funções</h3>
              <p className={`text-sm ${over ? "text-red-300 font-bold" : "text-mist"}`}>
                {special} especiais + {villagers} aldeões = {n} jogadores
              </p>
            </div>
            <BalanceMeter value={balance} />
          </div>
        </div>

        {isHost ? categories.map(cat => (
          <div key={cat} className="glass p-4 rise">
            <h4 className="text-mist font-bold uppercase text-xs tracking-widest mb-3">{CATEGORY_NAMES[cat]}</h4>
            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3">
              {ROLE_LIST.filter(r => r.category === cat).map(r => {
                const c = r.id === "aldeao" ? villagers : counts[r.id] ?? 0;
                return (
                  <div key={r.id} className={`rounded-2xl p-3 border transition ${c ? "border-gold/70 bg-gold/10" : "border-white/10 bg-white/5"}`}>
                    <button className="w-full text-left" onClick={() => setInfo(r.id)}>
                      <div className="text-3xl">{r.icon}</div>
                      <div className="font-bold leading-tight mt-1">{r.name}</div>
                      <div className="text-[11px] text-mist leading-tight mt-1 line-clamp-2">{r.short}</div>
                    </button>
                    <div className="flex items-center justify-between mt-2">
                      {r.id === "aldeao" ? <span className="text-xs text-mist">automático</span> : (
                        <button className="w-9 h-9 rounded-full bg-white/10 text-xl font-bold disabled:opacity-30" disabled={!c} onClick={() => change(r.id, -1)}>−</button>
                      )}
                      <span className="text-xl font-extrabold tabular-nums">{c}</span>
                      {r.id !== "aldeao" && (
                        <button className="w-9 h-9 rounded-full bg-gold text-ink text-xl font-bold disabled:opacity-30" disabled={c >= (r.max ?? 10)} onClick={() => change(r.id, 1)}>+</button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )) : (
          <div className="glass p-5">
            <h4 className="font-bold mb-3">Funções desta partida</h4>
            <div className="flex flex-wrap gap-2">
              {villagers > 0 && <span className="bg-white/10 rounded-full px-3 py-1">{ROLES.aldeao.icon} Aldeão ×{villagers}</span>}
              {Object.entries(counts).map(([id, c]) => (
                <button key={id} onClick={() => setInfo(id as RoleId)} className="bg-white/10 rounded-full px-3 py-1">{ROLES[id as RoleId].icon} {ROLES[id as RoleId].name} ×{c}</button>
              ))}
            </div>
            <p className="text-mist mt-6 text-center pulse-slow">Aguardando o líder começar a partida…</p>
          </div>
        )}
      </div>

      {isHost && (
        <div className="fixed bottom-0 inset-x-0 p-4 bg-gradient-to-t from-ink via-ink/90 to-transparent z-30">
          <div className="max-w-md mx-auto text-center">
            {startBlock && <p className="text-amber-200 text-sm mb-2 font-bold">{startBlock}</p>}
            <button className="btn btn-blood w-full text-xl py-5" disabled={!!startBlock} onClick={() => send("start")}>🌙 Sortear funções e começar</button>
          </div>
        </div>
      )}

      {info && <RoleInfo id={info} onClose={() => setInfo(null)} />}
    </div>
  );
}

export function RoleInfo({ id, onClose }: { id: RoleId; onClose: () => void }) {
  const r = ROLES[id];
  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-6 fade" onClick={onClose}>
      <div className={`team-${r.team} rounded-3xl p-6 max-w-sm w-full text-center pop border-2 border-white/20`} onClick={e => e.stopPropagation()}>
        <div className="text-7xl">{r.icon}</div>
        <div className="font-display text-3xl mt-2">{r.name}</div>
        <p className="mt-3 leading-snug">{r.desc}</p>
        <button className="btn btn-ghost mt-5 w-full" onClick={onClose}>Fechar</button>
      </div>
    </div>
  );
}

function BalanceMeter({ value }: { value: number }) {
  const clamped = Math.max(-20, Math.min(20, value));
  const pct = 50 + (clamped / 20) * 50;
  const label = Math.abs(value) <= 3 ? "Equilibrado" : value > 0 ? (value > 10 ? "Muito fácil p/ vila" : "Favorece a vila") : (value < -10 ? "Muito fácil p/ lobos" : "Favorece os lobos");
  return (
    <div className="w-60">
      <div className="flex justify-between text-[11px] text-mist font-bold"><span>🐺 Lobos</span><span>{label}</span><span>Vila 🏡</span></div>
      <div className="h-3 rounded-full mt-1 relative" style={{ background: "linear-gradient(90deg,#c2253d,#6b5fb0 50%,#3f8f6a)" }}>
        <div className="absolute -top-1 w-5 h-5 rounded-full bg-white border-2 border-ink shadow transition-all duration-500" style={{ left: `calc(${pct}% - 10px)` }} />
      </div>
    </div>
  );
}

function SettingsPanel({ settings, send }: { settings: Settings; send: Send }) {
  const set = (patch: Partial<Settings>) => send("settings", { settings: patch });
  const Step = ({ label, k, step, min, max }: { label: string; k: keyof Settings; step: number; min: number; max: number }) => {
    const v = settings[k] as number;
    const fmt = v >= 60 ? `${Math.floor(v / 60)}:${String(v % 60).padStart(2, "0")}` : `${v}s`;
    return (
      <div className="flex items-center justify-between py-1.5">
        <span className="text-sm">{label}</span>
        <span className="flex items-center gap-2">
          <button className="w-8 h-8 rounded-full bg-white/10 font-bold" onClick={() => set({ [k]: Math.max(min, v - step) })}>−</button>
          <span className="w-12 text-center font-bold tabular-nums">{fmt}</span>
          <button className="w-8 h-8 rounded-full bg-white/10 font-bold" onClick={() => set({ [k]: Math.min(max, v + step) })}>+</button>
        </span>
      </div>
    );
  };
  const Toggle = ({ label, k }: { label: string; k: keyof Settings }) => (
    <label className="flex items-center justify-between py-1.5 cursor-pointer">
      <span className="text-sm pr-3">{label}</span>
      <button
        className={`w-12 h-7 rounded-full relative transition ${settings[k] ? "bg-gold" : "bg-white/15"}`}
        onClick={() => set({ [k]: !settings[k] })}
      >
        <span className={`absolute top-1 w-5 h-5 rounded-full bg-white transition-all ${settings[k] ? "left-6" : "left-1"}`} />
      </button>
    </label>
  );
  return (
    <div className="glass p-5 rise" style={{ animationDelay: ".2s" }}>
      <h3 className="font-display text-xl mb-2">Regras</h3>
      <Step label="Tempo da noite" k="nightSeconds" step={10} min={20} max={300} />
      <Step label="Tempo da Bruxa" k="witchSeconds" step={5} min={10} max={120} />
      <Step label="Discussão" k="discussionSeconds" step={30} min={30} max={1200} />
      <Step label="Votação" k="voteSeconds" step={15} min={15} max={300} />
      <div className="h-px bg-white/10 my-2" />
      <Toggle label="Revelar a função de quem morre" k="revealOnDeath" />
      <Toggle label="Mostrar placar dos votos" k="showVoteCount" />
      <Toggle label="Mortos veem a função de todos" k="deadSeeRoles" />
      <label className="flex items-center justify-between py-1.5">
        <span className="text-sm">Empate na votação</span>
        <select className="bg-white/10 rounded-lg px-2 py-1 text-sm" value={settings.tieRule} onChange={e => set({ tieRule: e.target.value as Settings["tieRule"] })}>
          <option value="none" className="text-black">Ninguém sai</option>
          <option value="revote" className="text-black">Votar de novo</option>
        </select>
      </label>
    </div>
  );
}
