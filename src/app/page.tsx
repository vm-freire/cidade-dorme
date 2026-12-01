"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Sky } from "@/components/ui";
import { FullscreenButton } from "@/components/Fullscreen";
import { api, saveToken } from "@/lib/client/useGame";

export default function Home() {
  const router = useRouter();
  const [mode, setMode] = useState<"menu" | "create" | "join">("menu");
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    const c = new URLSearchParams(window.location.search).get("c");
    const saved = localStorage.getItem("cidade-dorme:name");
    if (saved) setName(saved);
    if (c) { setCode(c.toUpperCase().slice(0, 4)); setMode("join"); }
  }, []);

  async function go() {
    setErr(null);
    if (!name.trim()) return setErr("Digite seu nome.");
    if (mode === "join" && code.length !== 4) return setErr("O código tem 4 letras.");
    setBusy(true);
    try {
      localStorage.setItem("cidade-dorme:name", name.trim());
      const res = await api<{ code: string; token: string }>(mode === "create" ? { op: "create", name } : { op: "join", code, name });
      saveToken(res.code, res.token);
      router.push(`/sala/${res.code}`);
    } catch (e) {
      setErr((e as Error).message);
      setBusy(false);
    }
  }

  return (
    <main className="min-h-dvh flex flex-col items-center justify-center px-5 py-10">
      <Sky kind="night" />
      <div className="text-center mb-10 rise">
        <div className="text-6xl mb-3">🌙🐺</div>
        <h1 className="font-display text-5xl sm:text-7xl text-moon drop-shadow-[0_4px_20px_rgba(244,233,200,.35)]">Cidade Dorme</h1>
        <p className="mt-3 text-mist text-lg">Cada um no seu tablet. A conversa é cara a cara.</p>
      </div>

      <div className="glass w-full max-w-md p-6 rise" style={{ animationDelay: ".15s" }}>
        {mode === "menu" && (
          <div className="flex flex-col gap-4">
            <button className="btn btn-gold text-xl py-5" onClick={() => setMode("create")}>✨ Criar sala</button>
            <button className="btn btn-ghost text-xl py-5" onClick={() => setMode("join")}>🚪 Entrar com código</button>
            <FullscreenButton big />
          </div>
        )}
        {mode !== "menu" && (
          <form className="flex flex-col gap-4" onSubmit={e => { e.preventDefault(); go(); }}>
            <h2 className="font-display text-2xl text-center">{mode === "create" ? "Criar sala" : "Entrar na sala"}</h2>
            {mode === "join" && (
              <input
                className="field text-center text-3xl tracking-[.5em] uppercase font-extrabold"
                placeholder="CÓDIGO" value={code} maxLength={4} autoCapitalize="characters"
                onChange={e => setCode(e.target.value.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 4))}
              />
            )}
            <input className="field" placeholder="Seu nome" value={name} maxLength={18} onChange={e => setName(e.target.value)} autoFocus={mode === "create"} />
            {err && <p className="text-red-300 text-center font-bold">{err}</p>}
            <button className="btn btn-gold text-lg" disabled={busy}>{busy ? "..." : mode === "create" ? "Criar e virar líder" : "Entrar"}</button>
            <button type="button" className="text-mist text-sm underline" onClick={() => { setMode("menu"); setErr(null); }}>voltar</button>
          </form>
        )}
      </div>
      <p className="mt-8 text-xs text-mist/70 text-center max-w-sm">Sem som e sem vibração de propósito, para ninguém se entregar. Não precisa de conta: só nome e código.</p>
    </main>
  );
}
