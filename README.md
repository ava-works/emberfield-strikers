# Emberfield Strikers

[![Make the best soccer game](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![Rank](https://make.fun/badge/best-soccer-game-20261207-1600/ava-works/emberfield-strikers/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![Reward](https://make.fun/badge/best-soccer-game-20261207-1600/ava-works/emberfield-strikers/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)

A complete, original 5-a-side arcade soccer game that plays offline in a
desktop browser from its own static files — no network, no libraries, no
build step. Built for the [Make the best soccer game](https://make.fun/bounty/best-soccer-game-20261207-1600)
bounty on make.fun.

## The game

**Ember Foxes vs Harbor Gulls**, one 3-minute match on the Emberfield pitch.
You play the Foxes striker nearest the ball — the game auto-switches control
to the closest outfielder, so you are always in the move.

- **Move** — WASD / arrow keys
- **Shoot** — Space (aims for the far corner) or click anywhere to shoot toward it
- **Pass** — X, a lead pass to the best-placed teammate
- **Sprint** — Shift, drains stamina; a tired player slows down
- **Pause** — P · **Mute** — M · **Restart** — R at full time

Goalkeepers track the ball and dive across the mouth, defenders press the
carrier, teammates push into space, and the crowd — three rows of supporters
around the pitch — bounces and roars when the ball crosses the line, with
confetti and a goal horn. Whistles, kicks and crowd noise are synthesized
live with the Web Audio API; there are no audio files.

Kickoff follows every goal, the clock runs down from 3:00, and the match
ends with a full-time result screen.

## Play it

```sh
node serve.ts
```

Then open http://localhost:8080 in desktop Chrome. Or open `game/index.html`
from any static file server — every file the game loads lives under `game/`.

## Layout

- `game/index.html` — the page and canvas
- `game/src/main.js` — match loop and state machine (title, kickoff, play, goal, full time)
- `game/src/config.js` — pitch, teams, speeds, stamina and shot presets
- `game/src/input.js` — keyboard and mouse
- `game/src/audio.js` — synthesized whistles, kicks and crowd
- `game/src/physics.js` — ball and player movement, tackles, goal mouths
- `game/src/ai.js` — goalkeepers, pressing, support runs, passing and shooting choices
- `game/src/render.js` — pitch, crowd, players, ball, scoreboard, clock and overlays
- `main.ts` — the make.fun entrypoint: copies `game/` and `screenshots/` to
  `/output` and writes `/output/dossier.json`
- `screenshots/` — four real renders of the game's own code

## License

MIT — see [LICENSE](LICENSE).
