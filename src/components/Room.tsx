"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { api, getToken, saveToken, clearToken, useGame } from "@/lib/client/useGame";
import type { GameView } from "@/lib/game/engine";
import { HoldCard, Sky, Timer, Toast, type SkyKind } from "./ui";
import { Lobby } from "./Lobby";
import { FullscreenButton } from "./Fullscreen";
import { Dawn, Day, End, Night, Reveal, VerdictScreen, Vote } from "./Screens";

const PHASE_LABEL: Record<GameView["phase"], string> = {
  lobby: "Lobby", reveal: "Cartas", night: "Noite", dawn: "Amanhecer", day: "Dia", vote: "Votação", verdict: "Veredito", end: "Fim",
};

export default function Room({ code }: { code: string }) {
  const [token, setToken] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);
  useEffect(() => { setToken(getToken(code)); setChecked(true); }, [code]);
  const g = useGame(code, token);

  if (!checked) return <Sky kind="night" />;
  if (!token || g.fatal) {
    return <JoinInline code={code} fatal={g.fatal} onJoined={t => { saveToken(code, t); setToken(t); }} onReset={() => { clearToken(code); setToken(null); }} />;
  }
  if (!g.view) {
    return (
      <main className="min-h-dvh flex items-center justify-center">
        <Sky kind="night" />
        <div className="text-center"><div className="text-6xl pulse-slow">🌙</div><p className="text-mist mt-3">Entrando na sala…</p></div>
      </main>
    );
  }
  return <GameScreen view={g.view} send={g.send} serverNow={g.serverNow} error={g.error} />;
}

function skyFor(v: GameView): SkyKind {
  switch (v.phase) {
    case "night": case "reveal": case "lobby": return "night";
    case "dawn": return "dawn";
    case "day": return "day";
    case "vote": case "verdict": return "vote";
    case "end": return "end";
  }
}

function totalFor(v: GameView) {
  const s = v.settings;
  switch (v.phase) {
    case "night": return v.stage === 1 ? s.nightSeconds : s.witchSeconds;
    case "day": return s.discussionSeconds;
    case "vote": return s.voteSeconds;
    case "dawn": return 15;
    case "verdict": return 15;
    default: return 0;
  }
}

function GameScreen({ view, send, serverNow, error }: { view: GameView; send: (op: string, extra?: Record<string, unknown>) => Promise<boolean>; serverNow: () => number; error: string | null }) {
  const [cardOpen, setCardOpen] = useState(false);
  const seenKey = `cidade-dorme:seen:${view.code}:${view.me.id}`;
  const [seen, setSeen] = useState(0);
  useEffect(() => { setSeen(Number(localStorage.getItem(seenKey) || 0)); }, [seenKey]);
  const unread = Math.max(0, view.me.inbox.length - seen);
  const inGame = view.phase !== "lobby";
  const light = view.phase === "day";

  return (
    <main className="min-h-dvh">
      <Sky kind={skyFor(view)} />
      <header className={`sticky top-0 z-40 px-3 py-2 flex items-center gap-3 ${light ? "bg-white/40 text-ink" : "bg-ink/50"} backdrop-blur-md`} style={{ paddingTop: "max(0.5rem, env(safe-area-inset-top))" }}>
        <Link href="/" className="font-display text-lg leading-none">🌙</Link>
        <div className="leading-tight">
          <div className="font-extrabold tracking-widest text-sm">{view.code}</div>
          <div className={`text-xs ${light ? "text-dusk" : "text-mist"}`}>{PHASE_LABEL[view.phase]}{view.round > 0 && view.phase !== "end" ? ` · rodada ${view.round}` : ""}</div>
        </div>
        <div className="flex-1" />
        <FullscreenButton light={light} />
        {inGame && view.phase !== "end" && (
          <button className={`btn btn-sm relative ${light ? "bg-ink/80 text-white" : "btn-ghost"}`} onClick={() => { setCardOpen(true); setSeen(view.me.inbox.length); localStorage.setItem(seenKey, String(view.me.inbox.length)); }}>
            🃏 Minha carta
            {unread > 0 && <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] rounded-full w-5 h-5 flex items-center justify-center">{unread}</span>}
          </button>
        )}
        {view.phase !== "day" && <Timer deadline={view.deadline} serverNow={serverNow} total={totalFor(view)} />}
      </header>

      <div key={view.phase + (view.phase === "night" ? view.round : "")}>
        {view.phase === "lobby" && <Lobby view={view} send={send} />}
        {view.phase === "reveal" && <Reveal view={view} send={send} />}
        {view.phase === "night" && <Night view={view} send={send} />}
        {view.phase === "dawn" && <Dawn view={view} send={send} />}
        {view.phase === "day" && <Day view={view} send={send} serverNow={serverNow} />}
        {view.phase === "vote" && <Vote view={view} send={send} serverNow={serverNow} />}
        {view.phase === "verdict" && <VerdictScreen view={view} send={send} />}
        {view.phase === "end" && <End view={view} send={send} />}
      </div>

      {cardOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex flex-col items-center justify-start overflow-y-auto p-5 fade" onClick={() => setCardOpen(false)}>
          <div className="w-full max-w-md flex flex-col items-center gap-4 pt-4" onClick={e => e.stopPropagation()}>
            <HoldCard role={view.me.role} team={view.me.team} />
            <div className="glass p-4 w-full">
              <div className="text-xs uppercase tracking-widest font-bold text-mist mb-2">Suas anotações secretas</div>
              <PeekList view={view} />
            </div>
            <button className="btn btn-ghost w-full" onClick={() => setCardOpen(false)}>Fechar</button>
          </div>
        </div>
      )}
      <Toast text={error} />
    </main>
  );
}

function PeekList({ view }: { view: GameView }) {
  const [peek, setPeek] = useState(false);
  const known = view.players.filter(p => p.knownAs && p.id !== view.me.id);
  if (!view.me.inbox.length && !known.length) return <p className="text-mist text-sm">Nada por enquanto.</p>;
  return (
    <div
      className={`touch-none transition ${peek ? "" : "blur-md"}`}
      onPointerDown={() => setPeek(true)} onPointerUp={() => setPeek(false)} onPointerLeave={() => setPeek(false)} onPointerCancel={() => setPeek(false)}
    >
      {known.map(p => <div key={p.id} className="text-sm py-0.5"><b>{p.name}</b>: {p.knownAs}</div>)}
      {[...view.me.inbox].reverse().map((m, i) => (
        <div key={i} className="text-sm py-1 border-b border-white/5"><span className="text-mist mr-2">N{m.round}</span>{m.icon} {m.text}</div>
      ))}
      {!peek && <div className="text-center text-xs text-mist mt-1">segure para ler</div>}
    </div>
  );
}

function JoinInline({ code, fatal, onJoined, onReset }: { code: string; fatal: string | null; onJoined: (t: string) => void; onReset: () => void }) {
  const [name, setName] = useState("");
  const [err, setErr] = useState<string | null>(fatal);
  const [busy, setBusy] = useState(false);
  useEffect(() => { setName(localStorage.getItem("cidade-dorme:name") ?? ""); }, []);
  useEffect(() => { if (fatal) { setErr(fatal); onReset(); } }, [fatal]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <main className="min-h-dvh flex items-center justify-center px-5">
      <Sky kind="night" />
      <form className="glass p-6 w-full max-w-md flex flex-col gap-4 rise" onSubmit={async e => {
        e.preventDefault();
        setBusy(true); setErr(null);
        try {
          localStorage.setItem("cidade-dorme:name", name.trim());
          const res = await api<{ token: string }>({ op: "join", code, name });
          onJoined(res.token);
        } catch (er) { setErr((er as Error).message); }
        setBusy(false);
      }}>
        <div className="text-center">
          <div className="text-mist text-sm">Entrar na sala</div>
          <div className="font-display text-5xl text-gold tracking-widest">{code}</div>
        </div>
        <input className="field" placeholder="Seu nome" value={name} onChange={e => setName(e.target.value)} maxLength={18} autoFocus />
        <p className="text-xs text-mist -mt-2">Caiu da partida? Use exatamente o mesmo nome para voltar.</p>
        {err && <p className="text-red-300 font-bold text-center">{err}</p>}
        <button className="btn btn-gold" disabled={busy || !name.trim()}>{busy ? "..." : "Entrar"}</button>
        <Link href="/" className="text-center text-mist text-sm underline">voltar ao início</Link>
      </form>
    </main>
  );
}
