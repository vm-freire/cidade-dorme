import { createClient } from "@supabase/supabase-js";
import { GameError, type GameState } from "../game/engine";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const key = process.env.NEXT_PUBLIC_SUPABASE_KEY!;
const SECRET = process.env.GAME_SERVER_SECRET!;

const sb = createClient(url, key, { auth: { persistSession: false } });

interface Row { state: GameState; version: number }

export async function loadRoom(code: string): Promise<Row | null> {
  const { data, error } = await sb.rpc("game_get", { p_secret: SECRET, p_code: code });
  if (error) throw new Error(error.message);
  const rows = data as Row[] | null;
  return rows && rows.length ? rows[0] : null;
}

export async function createRoom(code: string, state: GameState): Promise<boolean> {
  const { data, error } = await sb.rpc("game_create", { p_secret: SECRET, p_code: code, p_state: state });
  if (error) throw new Error(error.message);
  return data === true;
}

async function saveRoom(code: string, state: GameState, version: number): Promise<boolean> {
  const { data, error } = await sb.rpc("game_save", { p_secret: SECRET, p_code: code, p_state: state, p_version: version });
  if (error) throw new Error(error.message);
  return data === true;
}

const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));

/**
 * Lê, altera e salva com trava otimista. Se `fn` retornar `false`, nada é salvo.
 */
export async function mutateRoom<T>(code: string, fn: (s: GameState) => T): Promise<{ state: GameState; result: T }> {
  for (let i = 0; i < 12; i++) {
    const row = await loadRoom(code);
    if (!row) throw new GameError("Sala não encontrada. Confira o código.");
    const s = row.state;
    const result = fn(s);
    if (result === false) return { state: s, result };
    s.seq = (s.seq ?? 0) + 1;
    if (await saveRoom(code, s, row.version)) return { state: s, result };
    await sleep(25 + Math.random() * 120 * (i + 1));
  }
  throw new GameError("Muita gente ao mesmo tempo. Tente de novo.");
}
