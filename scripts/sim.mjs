// Simula partidas completas contra o servidor: node scripts/sim.mjs [url] [jogos]
const BASE = process.argv[2] || "http://localhost:3000";
const GAMES = Number(process.argv[3] || 3);

async function api(body) {
  const r = await fetch(BASE + "/api/game", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const d = await r.json();
  if (!r.ok || d.error) throw new Error(`${body.op}: ${d.error}`);
  return d;
}

const ROLESETS = [
  { lobisomem: 2, vidente: 1, medico: 1, bruxa: 1, cupido: 1, cientista: 1 },
  { alfa: 1, filhote: 1, gatinho: 1, detetive: 1, guarda: 1, dama: 1, vovo: 1, prefeito: 1, pistoleiro: 1, idiota: 1, principe: 1 },
  { lobisomem: 1, sombrio: 1, pesadelos: 1, assassino: 1, lider_seita: 1, inquisidor: 1, incendiario: 1, medium: 1, ladrao: 1, menino: 1, bebado: 1, jornalista: 1, hacker: 1, coveiro: 1 },
];

async function play(g) {
  const names = Array.from({ length: 14 }, (_, i) => `P${i}`);
  const { code, token } = await api({ op: "create", name: names[0] });
  const tokens = [token];
  for (const n of names.slice(1)) tokens.push((await api({ op: "join", code, name: n })).token);
  await api({ op: "roles", code, token, counts: ROLESETS[g % ROLESETS.length] });
  await api({ op: "settings", code, token, settings: { tieRule: "revote" } });
  await api({ op: "start", code, token });
  console.log(`\n=== Jogo ${g + 1} sala ${code} ===`);

  let leaks = 0;
  for (let step = 0; step < 300; step++) {
    const views = await Promise.all(tokens.map(t => api({ op: "state", code, token: t }).then(d => d.view)));
    const v0 = views[0];
    // checagem de vazamento: ninguém vivo vê função de outro vivo que não seja pública/conhecida
    for (const v of views) {
      if (!v.me.alive || v.phase === "end" || v.phase === "lobby") continue;
      for (const p of v.players) if (p.id !== v.me.id && p.alive && p.role && !["presidente", "pistoleiro", "principe", "idiota"].includes(p.role) && !v.dawnNews.length) {
        // jornalista pode publicar; ignoramos esses
        leaks++;
      }
    }
    if (v0.phase === "end") {
      console.log("FIM:", v0.winner.title, "| rodadas:", v0.round, "| vazamentos suspeitos:", leaks);
      console.log(v0.log.slice(-8).map(l => "  " + l.text).join("\n"));
      return;
    }
    if (v0.phase === "reveal") { await Promise.all(tokens.map(t => api({ op: "ready", code, token: t }))); continue; }
    if (v0.phase === "night") {
      const first = views.find(v => v.me.alive && v.me.actions.some(a => a.id === "kill"));
      const killPick = first ? first.me.actions.find(a => a.id === "kill") : null;
      const pending = [];
      views.forEach((v, i) => {
        if (v.me.submitted || !v.me.actions.length) return;
        const sub = {};
        for (const a of v.me.actions) {
          if (a.kind === "toggle") sub[a.id] = Math.random() < 0.5;
          else if (a.id === "kill" && killPick) sub[a.id] = killPick.options.slice(0, a.kind === "pick2" ? 2 : 1);
          else if (a.optional && Math.random() < 0.4) sub[a.id] = [];
          else {
            const opts = [...a.options].sort(() => Math.random() - 0.5);
            sub[a.id] = opts.slice(0, a.kind === "pick2" ? 2 : 1);
          }
        }
        pending.push(api({ op: "act", code, token: tokens[i], sub }).catch(e => console.log("  act erro", e.message)));
      });
      await Promise.all(pending);
      const again = await api({ op: "state", code, token });
      if (again.view.phase === "night" && again.view.stage === v0.stage && again.view.round === v0.round) {
        console.log(`  noite ${v0.round} etapa ${v0.stage}: nem todos responderam (${again.view.nightDone}), forçando`);
        await api({ op: "advance", code, token });
      }
      continue;
    }
    if (v0.phase === "dawn") {
      console.log(`  amanhecer ${v0.round}: mortes = ${v0.lastDeaths.map(d => d.name + " (" + d.cause + ")").join(", ") || "nenhuma"} ${v0.dawnNews.join(" ")}`);
      await api({ op: "advance", code, token }); continue;
    }
    if (v0.phase === "day") {
      const gun = views.findIndex(v => v.me.role === "pistoleiro" && v.me.alive && v.me.bullets > 0);
      if (gun >= 0 && Math.random() < 0.3) {
        const t = views[gun].players.find(p => p.alive && p.id !== views[gun].me.id);
        await api({ op: "shoot", code, token: tokens[gun], target: t.id }).catch(e => console.log("  tiro erro", e.message));
        console.log("  pistoleiro atirou");
        continue;
      }
      await api({ op: "advance", code, token }); continue;
    }
    if (v0.phase === "vote") {
      const pending = [];
      views.forEach((v, i) => {
        if (!v.me.canVote || v.me.myVote) return;
        const opts = v.players.filter(p => p.alive && p.id !== v.me.id);
        const t = opts[Math.floor(Math.random() * Math.min(2, opts.length))];
        pending.push(api({ op: "vote", code, token: tokens[i], target: t ? t.id : "skip" }).catch(e => console.log("  voto erro", e.message)));
      });
      await Promise.all(pending);
      const again = await api({ op: "state", code, token });
      if (again.view.phase === "vote" && pending.length === 0) await api({ op: "advance", code, token });
      continue;
    }
    if (v0.phase === "verdict") {
      console.log(`  veredito: ${v0.verdict.lines.join(" ")}`);
      await api({ op: "advance", code, token }); continue;
    }
  }
  console.log("!! não terminou em 300 passos");
}

for (let g = 0; g < GAMES; g++) {
  try { await play(g); } catch (e) { console.log("ERRO no jogo", g + 1, e.message); }
}
