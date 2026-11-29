# EMBER CLASH — Duel of the Forge

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/sendycrypto67-lgtm/best-two-player-fighting-game-20261129-1200/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/sendycrypto67-lgtm/best-two-player-fighting-game-20261129-1200/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

A local two-player fighting game in the browser: KORA the Ember Knight versus VOLT
the Storm Rogue, duelling in a volcanic forge at dusk. Two players, one keyboard,
best of three rounds, 60 seconds a round.

## How to play

Open `game/index.html` in a desktop browser (or run `node serve.ts` and open
http://localhost:8080). No network, no build step, no install.

| | P1 — KORA | P2 — VOLT |
|---|---|---|
| Move | A / D | ← / → |
| Jump | W | ↑ |
| Block | S | ↓ |
| Light | F | J |
| Heavy | G | K |
| Special (50 meter) | H | L |

Enter starts a 2-player match, C fights the CPU, P pauses, R restarts, M mutes.
On the result card, C copies a shareable result line.

## The fight

- Every move has distinct reach, startup and recovery: light is fast and short,
  heavy is slow and long, special is meter-gated and hits hardest.
- Kora out-ranges, Volt out-speeds: a match-up you can learn.
- Hits freeze the action for a few frames (hitstop), attacks pressed early still
  come out (input buffer), blocks read with a blue shield flash, and combos count
  up on screen.
- Every match ends with a result card: winner, rounds, max combo, damage dealt,
  and a shareable line.

## Files

- `game/` — the game: `index.html` plus `src/` modules (config, random, fighters,
  input, combat, ai, world, render, sound, shots, main), one job each.
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to the output
  and writes `dossier.json`.
- `screenshots/` — four real renders: the fight (cover), the menu, the K.O., the
  result card.
