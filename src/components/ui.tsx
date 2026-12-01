"use client";
import { useEffect, useMemo, useState } from "react";
import { ROLES, TEAM_NAMES, type RoleId, type Team } from "@/lib/game/roles";

export type SkyKind = "night" | "dawn" | "day" | "vote" | "end";

export function Sky({ kind }: { kind: SkyKind }) {
  const stars = useMemo(
    () => Array.from({ length: 70 }, (_, i) => ({
      left: (i * 37.7) % 100,
      top: (i * 53.3) % 70,
      delay: (i % 10) * 0.37,
      size: i % 7 === 0 ? 3 : 2,
    })),
    [],
  );
  const showStars = kind === "night" || kind === "vote" || kind === "end";
  return (
    <div className={`sky sky-${kind}`} aria-hidden>
      {showStars && stars.map((s, i) => (
        <span key={i} className="star" style={{ left: `${s.left}%`, top: `${s.top}%`, animationDelay: `${s.delay}s`, width: s.size, height: s.size }} />
      ))}
      {kind === "night" && <div className="moon" />}
      {kind === "night" && <div className="fog" />}
      {kind === "dawn" && <div className="sun" />}
      {kind === "day" && (
        <>
          <div className="sun-high" />
          <div className="cloud" style={{ top: "12%", width: 140, animationDuration: "70s" }} />
          <div className="cloud" style={{ top: "24%", width: 100, animationDuration: "95s", animationDelay: "-40s" }} />
        </>
      )}
      <Town dark={kind !== "day"} />
    </div>
  );
}

function Town({ dark }: { dark: boolean }) {
  const fill = dark ? "#0a0920" : "#3b4a6b";
  const win = dark ? "#f6cd6b" : "#cfe3f7";
  return (
    <svg className="town" viewBox="0 0 1000 200" preserveAspectRatio="xMidYMax slice">
      <path fill={fill} d="M0 200 V120 l40-30 40 30 V200 h20 V100 h60 v-20 h10 v20 h20 V200 h30 V130 l50-45 50 45 V200 h20 V90 l35-40 35 40 V200 h25 V140 h70 V200 h20 V110 l45-35 45 35 V200 h30 V125 h25 v-35 h10 v35 h25 V200 h20 V95 l40-30 40 30 V200 h20 V135 h60 V200 Z" />
      {dark && [[60, 140], [130, 120], [300, 150], [430, 120], [610, 145], [700, 130], [855, 120], [920, 160]].map(([x, y], i) => (
        <rect key={i} x={x} y={y} width="10" height="12" fill={win} opacity={0.75} />
      ))}
    </svg>
  );
}

export function Timer({ deadline, serverNow, total }: { deadline: number | null; serverNow: () => number; total: number }) {
  const [left, setLeft] = useState(0);
  useEffect(() => {
    if (!deadline) return;
    const tick = () => setLeft(Math.max(0, Math.ceil((deadline - serverNow()) / 1000)));
    tick();
    const t = setInterval(tick, 250);
    return () => clearInterval(t);
  }, [deadline, serverNow]);
  if (!deadline) return null;
  const r = 22, c = 2 * Math.PI * r;
  const frac = total > 0 ? Math.min(1, left / total) : 0;
  const mm = Math.floor(left / 60), ss = left % 60;
  return (
    <div className="relative w-14 h-14 shrink-0">
      <svg viewBox="0 0 52 52" className="w-14 h-14 -rotate-90">
        <circle cx="26" cy="26" r={r} stroke="rgba(255,255,255,.15)" strokeWidth="4" fill="none" />
        <circle cx="26" cy="26" r={r} stroke={left <= 10 ? "#e0405a" : "#e8b64c"} strokeWidth="4" fill="none" strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - frac)} className="timer-ring" />
      </svg>
      <span className={`absolute inset-0 flex items-center justify-center text-sm font-extrabold ${left <= 10 ? "text-red-300" : ""}`}>
        {mm > 0 ? `${mm}:${String(ss).padStart(2, "0")}` : ss}
      </span>
    </div>
  );
}

export function BigTimer({ deadline, serverNow }: { deadline: number | null; serverNow: () => number }) {
  const [left, setLeft] = useState(0);
  useEffect(() => {
    if (!deadline) return;
    const tick = () => setLeft(Math.max(0, Math.ceil((deadline - serverNow()) / 1000)));
    tick();
    const t = setInterval(tick, 250);
    return () => clearInterval(t);
  }, [deadline, serverNow]);
  const mm = Math.floor(left / 60), ss = left % 60;
  return <div className={`font-display text-7xl sm:text-8xl tabular-nums ${left <= 15 ? "text-red-600 pulse-slow" : ""}`}>{mm}:{String(ss).padStart(2, "0")}</div>;
}

export function teamClass(team: Team) {
  return `team-${team}`;
}

export function RoleFace({ role, team, compact }: { role: RoleId; team?: Team; compact?: boolean }) {
  const def = ROLES[role];
  const t = team ?? def.team;
  return (
    <div className={`card-face card-front ${teamClass(t)} flex flex-col items-center justify-center text-center p-5`}>
      <div className="text-xs uppercase tracking-[.25em] opacity-80 font-bold">Time {TEAM_NAMES[t]}</div>
      <div className={`${compact ? "text-6xl my-2" : "text-8xl my-4"} drop-shadow-lg`}>{def.icon}</div>
      <div className={`font-display ${compact ? "text-xl" : "text-3xl"} leading-tight`}>{def.name}</div>
      {!compact && <p className="mt-3 text-sm leading-snug opacity-95">{def.desc}</p>}
    </div>
  );
}

export function CardBack({ label }: { label?: string }) {
  return (
    <div className="card-face card-back">
      <div className="text-center">
        <div className="text-6xl">🌙</div>
        {label && <div className="mt-3 text-sm font-bold tracking-wide text-amber-200/90 px-4">{label}</div>}
      </div>
    </div>
  );
}

/** Carta que só aparece enquanto o dedo estiver na tela */
export function HoldCard({ role, team, extra, size = "lg" }: { role: RoleId; team: Team; extra?: React.ReactNode; size?: "lg" | "sm" }) {
  const [show, setShow] = useState(false);
  const dims = size === "lg" ? "w-[min(78vw,320px)] h-[min(110vw,450px)]" : "w-56 h-80";
  return (
    <div className="flex flex-col items-center gap-3">
      <div
        className={`card3d ${dims} touch-none cursor-pointer`}
        onPointerDown={e => { e.preventDefault(); setShow(true); }}
        onPointerUp={() => setShow(false)}
        onPointerLeave={() => setShow(false)}
        onPointerCancel={() => setShow(false)}
        onContextMenu={e => e.preventDefault()}
      >
        <div className={`card-inner ${show ? "flipped" : ""}`}>
          <CardBack label="Segure para ver sua carta" />
          <RoleFace role={role} team={team} compact={size === "sm"} />
        </div>
      </div>
      {show && extra}
    </div>
  );
}

export function Confetti({ colors }: { colors: string[] }) {
  const bits = useMemo(() => Array.from({ length: 90 }, (_, i) => ({
    left: Math.random() * 100,
    delay: Math.random() * 2.5,
    dur: 3 + Math.random() * 3,
    color: colors[i % colors.length],
    rot: Math.random() * 360,
  })), [colors]);
  return (
    <>
      {bits.map((b, i) => (
        <span key={i} className="confetti" style={{ left: `${b.left}%`, background: b.color, animationDelay: `${b.delay}s`, animationDuration: `${b.dur}s`, transform: `rotate(${b.rot}deg)` }} />
      ))}
    </>
  );
}

export function Avatar({ name, dead, size = 44 }: { name: string; dead?: boolean; size?: number }) {
  const hue = [...name].reduce((a, c) => a + c.charCodeAt(0) * 17, 0) % 360;
  return (
    <div
      className={`rounded-full flex items-center justify-center font-extrabold shrink-0 ${dead ? "grayscale opacity-50" : ""}`}
      style={{ width: size, height: size, fontSize: size * 0.42, background: `linear-gradient(135deg, hsl(${hue} 60% 55%), hsl(${(hue + 40) % 360} 55% 35%))` }}
    >
      {dead ? "💀" : name.slice(0, 1).toUpperCase()}
    </div>
  );
}

export function Toast({ text }: { text: string | null }) {
  if (!text) return null;
  return (
    <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 rise">
      <div className="bg-red-600/95 text-white px-5 py-3 rounded-2xl shadow-xl font-bold max-w-[90vw] text-center">{text}</div>
    </div>
  );
}
