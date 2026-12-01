"use client";
import { useEffect, useState } from "react";

type FsDoc = Document & { webkitFullscreenElement?: Element | null; webkitExitFullscreen?: () => Promise<void> };
type FsEl = HTMLElement & { webkitRequestFullscreen?: () => Promise<void> };

const fsElement = () => {
  const d = document as FsDoc;
  return d.fullscreenElement ?? d.webkitFullscreenElement ?? null;
};

export function useFullscreen() {
  const [active, setActive] = useState(false);
  const [supported, setSupported] = useState(true);
  const [standalone, setStandalone] = useState(false);

  useEffect(() => {
    const el = document.documentElement as FsEl;
    setSupported(!!(el.requestFullscreen || el.webkitRequestFullscreen));
    setStandalone(window.matchMedia("(display-mode: standalone)").matches || window.matchMedia("(display-mode: fullscreen)").matches);
    const onChange = () => setActive(!!fsElement());
    onChange();
    document.addEventListener("fullscreenchange", onChange);
    document.addEventListener("webkitfullscreenchange", onChange);
    return () => {
      document.removeEventListener("fullscreenchange", onChange);
      document.removeEventListener("webkitfullscreenchange", onChange);
    };
  }, []);

  const toggle = async () => {
    const d = document as FsDoc;
    const el = document.documentElement as FsEl;
    try {
      if (fsElement()) await (d.exitFullscreen?.() ?? d.webkitExitFullscreen?.());
      else await (el.requestFullscreen?.({ navigationUI: "hide" }) ?? el.webkitRequestFullscreen?.());
    } catch { /* o navegador recusou */ }
  };

  return { active, supported, standalone, toggle };
}

/** Botão de tela cheia. Em aparelhos sem suporte (iPhone), explica como instalar na tela inicial. */
export function FullscreenButton({ light, big }: { light?: boolean; big?: boolean }) {
  const { active, supported, standalone, toggle } = useFullscreen();
  const [help, setHelp] = useState(false);
  if (standalone) return null;
  const cls = big
    ? "btn btn-ghost w-full"
    : `btn btn-sm !px-3 ${light ? "bg-ink/80 text-white" : "btn-ghost"}`;
  return (
    <>
      <button className={cls} onClick={() => (supported ? toggle() : setHelp(true))} aria-label={active ? "Sair da tela cheia" : "Tela cheia"} title={active ? "Sair da tela cheia" : "Tela cheia"}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          {active
            ? <path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" />
            : <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />}
        </svg>
        {big && <span>{active ? "Sair da tela cheia" : "Tela cheia"}</span>}
      </button>
      {help && (
        <div className="fixed inset-0 z-[60] bg-black/75 flex items-center justify-center p-6 fade" onClick={() => setHelp(false)}>
          <div className="glass p-6 max-w-sm text-center pop text-white" onClick={e => e.stopPropagation()}>
            <div className="text-5xl">📲</div>
            <h3 className="font-display text-2xl mt-2">Tela cheia</h3>
            <p className="mt-3 text-sm leading-relaxed">
              Este aparelho não deixa o site entrar em tela cheia sozinho. Para jogar sem as barras do navegador:
            </p>
            <ol className="text-left text-sm mt-3 space-y-1 list-decimal list-inside">
              <li>Toque em <b>Compartilhar</b> (o quadrado com a seta ↑)</li>
              <li>Escolha <b>Adicionar à Tela de Início</b></li>
              <li>Abra o jogo pelo ícone 🌙 que aparecer</li>
            </ol>
            <button className="btn btn-gold w-full mt-5" onClick={() => setHelp(false)}>Entendi</button>
          </div>
        </div>
      )}
    </>
  );
}
