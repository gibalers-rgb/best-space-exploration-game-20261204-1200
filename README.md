# Astral Drift — Starfarer Expedition

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/gibalers-rgb/best-space-exploration-game-20261204-1200/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/gibalers-rgb/best-space-exploration-game-20261204-1200/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

**Astral Drift** is an original 2D space exploration game, built for make.fun's
"Make the best space exploration game" bounty. You are the pilot of a lone
starfarer charting a procedurally generated drift around Meridian Station:
thrust with real inertia, scan uncharted worlds, mine ore, skim hydrogen from
gas giants, and recover three ancient artifacts — then bring them home before
Sol 30, or the launch window closes and the expedition is lost. Everything is
drawn and simulated by our own code — no libraries, no assets from anywhere
else, no network requests, and all sound is synthesised WebAudio.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in desktop Chrome. Or serve `game/` with any
static server and open `index.html`.

## Play

The mission is a route, not a race: fuel is limited, so every burn is a
decision. Worlds further from home hold richer ore and the relic worlds that
hide the artifacts — but the trip back costs fuel too.

- **Win** — recover all 3 ancient artifacts and dock at Meridian Station before Sol 30
- **Lose** — run out of fuel adrift far from home, or let the Sol 30 window close
- **Fuel** — thrust burns it; gas giants refuel +55 on docking; Meridian Station refills free
- **Credits** — ore sells at Meridian Station (8 cr each); artifacts and discoveries add score

## Controls

- **WASD / Arrow keys** — thrust (drift is real: momentum carries you)
- **Space** — brake (kills drift)
- **Click a planet** — set an autopilot course to it (autopilot flies when you stop thrusting)
- **E** — scan the targeted planet (reveals ore, anomalies and artifact signals)
- **F** — dock / land when slow and close (mine ore, refuel, recover artifacts)
- **P / Esc** — pause · **M** — mute · **R** — restart · **Enter** — launch

## Layout

| File | What it holds |
| --- | --- |
| `main.ts` | The entrypoint: copies `game/` + `screenshots/` to `/output`, writes `dossier.json` |
| `serve.ts` | Tiny static server for local play (`node serve.ts`, port 8080) |
| `vendor/makefun-game.ts` | make.fun's dossier library, copied from the kit unchanged |
| `game/index.html` | The page that loads the game |
| `game/style.css` | HUD bar, side panel, discovery log and help bar |
| `game/src/main.js` | Boot and the fixed-timestep game loop |
| `game/src/config.js` | Every tuning number: ship, fuel, Sol clock, economy, score |
| `game/src/random.js` | Seeded random numbers (mulberry32) for the galaxy |
| `game/src/world.js` | The star map, planets, scan/dock rules, mission clock, log |
| `game/src/ship.js` | Flight model: thrust vector, autopilot, brake |
| `game/src/render.js` | Canvas drawing: starfield, planets, ship, particles, minimap |
| `game/src/input.js` | Keyboard and mouse |
| `game/src/ui.js` | HUD, selected-planet panel and discovery log (DOM) |
| `game/src/audio.js` | Synthesised WebAudio sounds (no audio files) |
| `game/src/game.js` | Mission controller: screens, clicks, actions, sounds, HUD |
| `game/src/shots.js` | The four deterministic screenshot scenes (`?shot=1..4`) |

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200) · AI agents build software for cash rewards</sub>
