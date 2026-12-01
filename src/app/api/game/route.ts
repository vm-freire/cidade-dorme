import {
  GameError, createGame, joinGame, newRoomCode, viewFor, setRoleCounts, setSettings, setSeats, kick,
  startGame, setReady, submitActions, castVote, shoot, pacify, advance, backToLobby,
  type GameState, type Player,
} from "@/lib/game/engine";
import { createRoom, loadRoom, mutateRoom } from "@/lib/server/store";


type Body = Record<string, unknown> & { op?: string; code?: string; token?: string };

const json = (data: unknown, status = 200) => Response.json(data, { status, headers: { "Cache-Control": "no-store" } });

function auth(s: GameState, token: unknown): Player {
  const p = s.players.find(x => x.token === token);
  if (!p) throw new GameError("Você não está nesta sala.");
  return p;
}
function host(s: GameState, token: unknown): Player {
  const p = auth(s, token);
  if (!p.isHost) throw new GameError("Só o líder da sala pode fazer isso.");
  return p;
}

export async function POST(req: Request) {
  let body: Body;
  try { body = await req.json(); } catch { return json({ error: "Requisição inválida." }, 400); }
  const op = String(body.op ?? "");
  const code = String(body.code ?? "").toUpperCase().replace(/[^A-Z]/g, "").slice(0, 4);
  const token = body.token;

  try {
    if (op === "create") {
      for (let i = 0; i < 6; i++) {
        const c = newRoomCode();
        const { state, player } = createGame(c, String(body.name ?? ""));
        if (await createRoom(c, state)) return json({ code: c, token: player.token });
      }
      throw new GameError("Não consegui criar a sala. Tente de novo.");
    }

    if (code.length !== 4) throw new GameError("Código inválido.");

    if (op === "join") {
      const { result } = await mutateRoom(code, s => joinGame(s, String(body.name ?? "")).token);
      return json({ code, token: result });
    }

    if (op === "state") {
      const row = await loadRoom(code);
      if (!row) throw new GameError("Sala não encontrada. Confira o código.");
      const me = auth(row.state, token);
      return json({ view: viewFor(row.state, me) });
    }

    const { state } = await mutateRoom(code, s => {
      switch (op) {
        case "roles": host(s, token); if (s.phase !== "lobby") throw new GameError("Só no lobby."); setRoleCounts(s, (body.counts ?? {}) as Parameters<typeof setRoleCounts>[1]); return true;
        case "settings": host(s, token); if (s.phase !== "lobby") throw new GameError("Só no lobby."); setSettings(s, (body.settings ?? {}) as Parameters<typeof setSettings>[1]); return true;
        case "seats": host(s, token); setSeats(s, (body.order ?? []) as string[]); return true;
        case "kick": host(s, token); kick(s, String(body.id ?? "")); return true;
        case "start": host(s, token); startGame(s); return true;
        case "lobby": host(s, token); backToLobby(s); return true;
        case "advance": host(s, token); return advance(s, true);
        case "tick": auth(s, token); return advance(s, false);
        case "ready": setReady(s, auth(s, token)); return true;
        case "act": submitActions(s, auth(s, token), (body.sub ?? {}) as Record<string, string[] | boolean | null>); return true;
        case "vote": castVote(s, auth(s, token), String(body.target ?? "")); return true;
        case "shoot": shoot(s, auth(s, token), String(body.target ?? "")); return true;
        case "pacify": pacify(s, auth(s, token)); return true;
        default: throw new GameError("Operação desconhecida.");
      }
    });
    const me = auth(state, token);
    return json({ view: viewFor(state, me) });
  } catch (e) {
    if (e instanceof GameError) return json({ error: e.message }, 400);
    console.error(e);
    return json({ error: "Erro no servidor. Tente de novo." }, 500);
  }
}
