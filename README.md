# 🌙 Cidade Dorme

Jogo de cidade dorme para jogar presencialmente: cada pessoa usa o próprio tablet/celular, e a discussão acontece cara a cara.

- Sem login: o líder cria a sala com o nome, recebe um código de 4 letras (e QR code) e os outros entram com código + nome.
- O líder escolhe quais funções e quantas de cada (50 funções), tempos e regras.
- O app é o narrador: noite, amanhecer, discussão, votação secreta e veredito.
- Sem som e sem vibração, e todo mundo responde algo à noite, para ninguém se entregar.

## Tecnologia

- Next.js (App Router) hospedado na Vercel
- Supabase (Postgres + Realtime) guarda o estado da partida
- Toda a lógica roda no servidor (`src/lib/game/engine.ts`); cada tablet recebe só o que aquele jogador pode ver.

## Variáveis de ambiente

```
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_KEY=...        # chave publishable
GAME_SERVER_SECRET=...              # segredo guardado em private.config no banco
```

## Rodar localmente

```
npm install
npm run dev
```

Simulação de partidas completas: `node scripts/sim.mjs http://localhost:3000 3`
