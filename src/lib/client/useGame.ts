"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { GameView } from "../game/engine";

let sbClient: SupabaseClient | null = null;
function sb() {
  if (!sbClient) sbClient = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_KEY!, { auth: { persistSession: false } });
  return sbClient;
}

export async function api<T = { view: GameView }>(body: Record<string, unknown>): Promise<T> {
  const res = await fetch("/api/game", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({ error: "Sem conexão." }));
  if (!res.ok || data.error) throw new Error(data.error || "Erro.");
  return data as T;
}

export const tokenKey = (code: string) => `cidade-dorme:${code.toUpperCase()}`;
export const getToken = (code: string) => (typeof window === "undefined" ? null : localStorage.getItem(tokenKey(code)));
export const saveToken = (code: string, token: string) => localStorage.setItem(tokenKey(code), token);
export const clearToken = (code: string) => localStorage.removeItem(tokenKey(code));

export function useGame(code: string, token: string | null) {
  const [view, setView] = useState<GameView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fatal, setFatal] = useState<string | null>(null);
  const offset = useRef(0);
  const lastSeq = useRef(-1);
  const inflight = useRef(false);
  const again = useRef(false);

  const apply = useCallback((v: GameView) => {
    offset.current = v.serverNow - Date.now();
    lastSeq.current = v.seq;
    setView(v);
  }, []);

  const refresh = useCallback(async () => {
    if (!token) return;
    if (inflight.current) { again.current = true; return; }
    inflight.current = true;
    try {
      const { view } = await api({ op: "state", code, token });
      apply(view);
      setFatal(null);
    } catch (e) {
      const msg = (e as Error).message;
      if (msg.includes("não está nesta sala") || msg.includes("não encontrada")) setFatal(msg);
    } finally {
      inflight.current = false;
      if (again.current) { again.current = false; refresh(); }
    }
  }, [code, token, apply]);

  const send = useCallback(async (op: string, extra: Record<string, unknown> = {}) => {
    if (!token) return false;
    setError(null);
    try {
      const { view } = await api({ op, code, token, ...extra });
      apply(view);
      return true;
    } catch (e) {
      setError((e as Error).message);
      setTimeout(() => setError(null), 4000);
      return false;
    }
  }, [code, token, apply]);

  useEffect(() => { setFatal(null); }, [token]);

  // tempo real
  useEffect(() => {
    if (!token) return;
    refresh();
    const ch = sb()
      .channel(`room-${code}-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "room_signal", filter: `code=eq.${code}` }, () => refresh())
      .subscribe();
    const poll = setInterval(refresh, 5000);
    const onVis = () => { if (document.visibilityState === "visible") refresh(); };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      sb().removeChannel(ch);
      clearInterval(poll);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [code, token, refresh]);

  // tempo esgotado → qualquer tablet pede para avançar
  const deadline = view?.deadline ?? null;
  useEffect(() => {
    if (!deadline || !token) return;
    const wait = deadline - (Date.now() + offset.current) + 300 + Math.random() * 700;
    const t = setTimeout(async () => {
      try { const { view } = await api({ op: "tick", code, token }); apply(view); } catch { /* ignora */ }
    }, Math.max(0, wait));
    const t2 = setTimeout(refresh, Math.max(0, wait) + 2500);
    return () => { clearTimeout(t); clearTimeout(t2); };
  }, [deadline, code, token, apply, refresh]);

  const serverNow = useCallback(() => Date.now() + offset.current, []);

  return { view, error, fatal, send, refresh, serverNow };
}
