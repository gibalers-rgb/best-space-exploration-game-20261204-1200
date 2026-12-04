// The deterministic screenshot scenes behind ?shot=1..4. Each one stages a real
// mission state — a fresh seeded galaxy, then the ship, the log and the HUD
// set to the moment the scene shows — and the renderer paints it as the game
// itself would. Same seed, same frame, every run.
import { createRandom } from './random.js';
import { addLog, createWorld, showBanner } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY } from './render.js';

const SHOT_SEED = 20261204;

/** Pick the planet nearest a point, for staging scenes around a real world. */
function nearestTo(state, x, y) {
  let best = null;
  let bestDist = Infinity;
  for (const planet of state.planets) {
    const d = Math.hypot(planet.x - x, planet.y - y);
    if (d < bestDist) {
      bestDist = d;
      best = planet;
    }
  }
  return best;
}

function fillLog(state, lines) {
  state.log = [];
  for (const line of lines) addLog(state, line);
}

/** Shot 1 — the cover: mid-expedition, course set, log full, HUD alive. */
function stageCover(state) {
  const target = state.planets[6];
  target.scanned = true;
  const relic = state.planets.find((p) => p.artifact) ?? state.planets[8];
  relic.scanned = true;
  state.planets[2].scanned = true;
  state.planets[2].visited = true;
  state.ship.x = target.x - 260;
  state.ship.y = target.y + 180;
  state.ship.vx = 120;
  state.ship.vy = -60;
  state.ship.angle = -0.42;
  state.ship.fuel = 68;
  state.ship.ore = 7;
  state.ship.credits = 84;
  state.ship.artifacts = 1;
  state.score = 612;
  state.sol = 7;
  state.targetId = target.id;
  state._thrusting = true;
  state.particles.push(
    { x: state.ship.x - 20, y: state.ship.y + 8, vx: -70, vy: 30, life: 0.5, max: 0.8, size: 3 },
    { x: state.ship.x - 26, y: state.ship.y + 4, vx: -80, vy: 20, life: 0.35, max: 0.8, size: 2.5 },
    { x: state.ship.x - 16, y: state.ship.y - 6, vx: -60, vy: -10, life: 0.6, max: 0.8, size: 2 },
  );
  fillLog(state, [
    `Scan ${state.planets[2].name}: 6 ore veins detected. Crystal caves glowing under the crust.`,
    `Mined 6 ore on ${state.planets[2].name}. Crystal caves glowing under the crust.`,
    `Scan ${relic.name}: ARTIFACT SIGNAL — an ancient relic sleeps here. Land to recover it.`,
    'ARTIFACT RECOVERED on ' + relic.name + '! (1/3) Return to Meridian Station.',
    `Course set for ${target.name} — ${target.kind} world, ring ${target.ring}.`,
  ]);
  return SCREEN_PLAY;
}

/** Shot 2 — a scan answering: progress ring, pulse, and the signal in the log. */
function stageScan(state) {
  const relic = state.planets.find((p) => p.artifact) ?? state.planets[8];
  const near = state.planets[3];
  near.scanned = true;
  state.ship.x = relic.x - 190;
  state.ship.y = relic.y + 120;
  state.ship.vx = 24;
  state.ship.vy = -12;
  state.ship.angle = -0.5;
  state.ship.fuel = 74;
  state.ship.ore = 3;
  state.ship.credits = 41;
  state.ship.artifacts = 0;
  state.score = 218;
  state.sol = 4;
  state.targetId = relic.id;
  state.scan = { planetId: relic.id, progress: 0.55, seconds: 1.4 };
  state.pulses.push({ x: relic.x, y: relic.y, radius: relic.radius, alpha: 0.85 });
  fillLog(state, [
    `Scan ${near.name}: 5 ore veins detected. A derelict probe, still warm.`,
    `Scanning ${relic.name}… the sensors are picking up something old.`,
  ]);
  return SCREEN_PLAY;
}

/** Shot 3 — on the surface: landed on a rich rocky world, ore in the hold. */
function stageLanding(state) {
  const rocky = state.planets.find((p) => p.kind === 'rocky' && p.ore >= 6) ?? state.planets[2];
  const mined = rocky.ore;
  rocky.scanned = true;
  rocky.visited = true;
  rocky.ore = 0;
  rocky.depleted = true;
  state.ship.x = rocky.x + rocky.radius + 30;
  state.ship.y = rocky.y + 14;
  state.ship.vx = 0;
  state.ship.vy = 0;
  state.ship.angle = Math.PI;
  state.ship.fuel = 52;
  state.ship.ore = mined;
  state.ship.credits = 96;
  state.ship.artifacts = 1;
  state.score = 487;
  state.sol = 9;
  state.dockedId = rocky.id;
  state.targetId = rocky.id;
  fillLog(state, [
    `Scan ${rocky.name}: ${mined} ore veins detected. ${rocky.anomaly}.`,
    `Mined ${mined} ore on ${rocky.name}. ${rocky.anomaly}.`,
    'Hold is nearly full — sell the ore at Meridian Station for credits.',
  ]);
  showBanner(state, 'ORE SECURED', `${rocky.name} — ${mined} ore in the hold, sell at Meridian Station`);
  return SCREEN_PLAY;
}

/** Shot 4 — mission complete: all artifacts home, the expedition ends. */
function stageComplete(state) {
  state.ship.x = 120;
  state.ship.y = 40;
  state.ship.vx = 0;
  state.ship.vy = 0;
  state.ship.fuel = 100;
  state.ship.ore = 0;
  state.ship.credits = 214;
  state.ship.artifacts = 3;
  state.score = 1847;
  state.sol = 16;
  state.dockedId = -1;
  state.over = true;
  state.won = true;
  fillLog(state, [
    'ARTIFACT RECOVERED on The Silent Choir! (3/3) Return to Meridian Station.',
    'Sold 9 ore at Meridian Station for 72 credits.',
    'Docked at Meridian Station — tanks refilled, hull patched.',
  ]);
  showBanner(state, 'EXPEDITION COMPLETE', 'All 3 artifacts home — the drift ends in triumph');
  return SCREEN_OVER;
}

/**
 * Stage the named scene (1, 2, 3 or 4; anything else is 1) on a fresh seeded
 * galaxy and return the screen the renderer should draw over it.
 */
export function stageShot(name) {
  const state = createWorld(createRandom(SHOT_SEED));
  let screen = SCREEN_PLAY;
  if (name === '2') screen = stageScan(state);
  else if (name === '3') screen = stageLanding(state);
  else if (name === '4') screen = stageComplete(state);
  else screen = stageCover(state);
  return { state, screen };
}
