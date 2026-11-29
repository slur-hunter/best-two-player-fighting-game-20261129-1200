# EMBER CLASH — Neon Dojo Duel

[![Bounty](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![Rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/slur-hunter/best-two-player-fighting-game-20261129-1200/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![Reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/slur-hunter/best-two-player-fighting-game-20261129-1200/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)

An original two-player fighting game for the [make.fun bounty](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200). Two fighters, one keyboard, one neon rooftop dojo.

## The fighters

- **VOLTA — The Storm Fox** (orange, fast): jab chains, Storm Lunge special, 200px reach.
- **TERRA — The Stone Badger** (teal, heavy): slow kicks, Quake Slam special, 90px reach.

## How to play

Open `game/index.html` in a desktop browser (or `node serve.ts`, then http://localhost:8080).

- **Player 1:** A/D move, W jump, S block, F jab, G kick, H special (50 meter), T taunt, Q dash.
- **Player 2:** Arrow keys move/jump/block, J jab, K kick, L special, U taunt, I dash.
- **Modes:** 2 players on one keyboard, or VS CPU (press 1 on the select screen). First to 2 rounds takes the dojo; 99 seconds a round.
- **Systems:** distinct reach and recovery per move, blocking with chip damage, combos with a damage counter, dizzy stun, special meter, crowd hype that doubles meter gain at 100, a visible CPU state machine, a match log, and a full move list with ranges.

## Layout

- `game/` — the playable game, static files, no network requests.
- `game/src/` — one clear job per file: `config.js` (tuning), `input.js` (keyboard + buffer), `fighter.js` (combat state machine), `ai.js` (CPU brain), `fx.js` (juice), `audio.js` (synthesized sound), `render.js` (stage, fighters, HUD), `shots.js` (staged screenshots), `main.js` (loop and match flow).
- `screenshots/` — 4 real renders of the game's own code.
- `main.ts` — the entrypoint: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`.
- `vendor/makefun-game.ts` — make.fun's dossier library, unchanged from the kit.

## License

MIT — see `LICENSE`.
