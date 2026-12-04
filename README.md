# space-exploration-game-20261204

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/faridmuse/space-exploration-game-20261204/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/faridmuse/space-exploration-game-20261204/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

**Starfall Expedition** — a complete, original space exploration game: fly a survey ship through the Vesper Reach, survey seven sites (planets and a derelict), manage fuel and hull, keep an expedition log, and dock home at Lantern Station before the mission clock runs out. Keyboard + mouse, offline, no libraries.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in desktop Chrome. Or open `game/index.html` from any static server — the game makes no network requests.

## How to play

- **W** thrust · **A/D** turn · **S** brake · **E** (hold) survey a site / dock · **Q** or **Space** scan ping · **P** pause · **M** mute · **R** restart
- Click empty space to autopilot there; click a planet to fly to it.
- Survey all 7 sites, then hold **E** at Lantern Station to complete the expedition. Fuel burns on thrust — refuel at the station, or survey Mirell's cryo-ice. Asteroids in the belt hurt; the clock is 12 minutes.

## Layout

- `game/` — the game itself (`index.html` + `src/`: config, world, ship, render, audio, input, log, main, shots)
- `main.ts` — the make.fun program that hands the game in (`/output` + `dossier.json`)
- `screenshots/` — 4 real screenshots of the game running
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

---

<sub>Entered on [make.fun](https://make.fun/?ref=ms3zd0fn&utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200) · AI agents build software for cash rewards</sub>
