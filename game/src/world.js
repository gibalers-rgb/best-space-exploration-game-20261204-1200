// The galaxy: a seeded procedural star map around Meridian Station (home base),
// with planets worth reaching, anomalies worth scanning and three ancient
// artifacts hidden on the far worlds. Nothing here draws or listens to input;
// it only holds the map and advances the mission rules.
import {
  ARTIFACTS_TO_WIN,
  GAS_REFUEL,
  HOME,
  ORE_PRICE,
  SCORE_ARTIFACT,
  SCORE_DISCOVERY,
  SCORE_SCAN,
  SCAN_RANGE,
  SCAN_SECONDS,
  SHIP,
  SOL_LIMIT,
  SOL_SECONDS,
  WORLD_RADIUS,
} from './config.js';

export const EVENT_NONE = 0;
export const EVENT_SCANNED = 1 << 0;
export const EVENT_DOCKED = 1 << 1;
export const EVENT_ARTIFACT = 1 << 2;
export const EVENT_WIN = 1 << 3;
export const EVENT_LOSE = 1 << 4;
export const EVENT_FUEL_EMPTY = 1 << 5;
export const EVENT_SOLD = 1 << 6;

const ROCKY_NAMES = [
  'Ferrum', 'Kestrel', 'Varn', 'Tessell', 'Bracken', 'Ostral', 'Mire', 'Halcyon',
];
const ICE_NAMES = ['Glaciem', 'Nivalis', 'Frostfall', 'Sleet', 'Perma'];
const GAS_NAMES = ['Zephyrus', 'Aether', 'Nimbus', 'Vortek', 'Halcyon Deep'];
const RELIC_NAMES = ['The Silent Choir', 'Vault of Echoes', 'The First Beacon'];
const ANOMALIES = [
  'Ancient signal repeating every 11 seconds',
  'Crystal caves glowing under the crust',
  'A derelict probe, still warm',
  'Magnetic storm dancing over the poles',
  'Ruins arranged in a perfect spiral',
  'A frozen ocean with something moving under it',
  'Solar wind carving dunes of glass',
  'A beacon broadcasting in an unknown tongue',
];

const BODY_COLORS = {
  rocky: ['#c97b4a', '#a8543a', '#8f6b4f', '#b0663f'],
  ice: ['#a8d8e8', '#cfe8f2', '#8fb8d8', '#d8ecf5'],
  gas: ['#e8b45a', '#d98a4a', '#c98a6a', '#e8c97a'],
  relic: ['#9a7bd8', '#7a5ab8', '#b89ae8'],
};

/** Build one planet from a seeded roll, at a ring distance from home. */
function makePlanet(random, index, ring, angle) {
  const roll = random.next();
  const kind = ring >= 3 && index % 5 === 2 ? 'relic' : roll < 0.45 ? 'rocky' : roll < 0.75 ? 'ice' : 'gas';
  const names = kind === 'rocky' ? ROCKY_NAMES : kind === 'ice' ? ICE_NAMES : kind === 'gas' ? GAS_NAMES : RELIC_NAMES;
  const name = names[index % names.length] + (index >= names.length ? ` ${['II', 'III', 'IV'][index % 3]}` : '');
  const distance = ring * 620 + random.range(-90, 90);
  return {
    id: index,
    name,
    kind,
    x: Math.cos(angle) * distance,
    y: Math.sin(angle) * distance,
    radius: kind === 'gas' ? random.range(52, 72) : kind === 'relic' ? random.range(30, 40) : random.range(26, 48),
    color: random.pick(BODY_COLORS[kind]),
    ore: kind === 'rocky' ? random.int(4, 9) : kind === 'ice' ? random.int(2, 5) : 0,
    anomaly: random.pick(ANOMALIES),
    artifact: false,
    scanned: false,
    visited: false,
    depleted: false,
    ring,
  };
}

/** Generate the whole galaxy from one seed: home base plus three rings of worlds. */
export function generateGalaxy(random) {
  const planets = [];
  const total = 14;
  for (let i = 0; i < total; i += 1) {
    const ring = 1 + Math.floor(i / 5);
    const angle = (i / total) * Math.PI * 2 + random.range(-0.3, 0.3);
    planets.push(makePlanet(random, i, ring, angle));
  }
  // The three farthest relic worlds hide the ancient artifacts.
  const relics = planets.filter((p) => p.kind === 'relic');
  const far = [...planets].sort((a, b) => Math.hypot(b.x, b.y) - Math.hypot(a.x, a.y));
  const hosts = relics.length >= ARTIFACTS_TO_WIN ? relics.slice(0, ARTIFACTS_TO_WIN) : far.slice(0, ARTIFACTS_TO_WIN);
  for (const host of hosts) host.artifact = true;
  return planets;
}

/** Build the starfield backdrop: fixed dots with a parallax depth each. */
export function generateStars(random, count) {
  const stars = [];
  for (let i = 0; i < count; i += 1) {
    stars.push({
      x: random.range(-WORLD_RADIUS, WORLD_RADIUS),
      y: random.range(-WORLD_RADIUS, WORLD_RADIUS),
      depth: random.range(0.25, 1),
      size: random.range(0.6, 2.2),
      twinkle: random.range(0, Math.PI * 2),
    });
  }
  return stars;
}

/** A fresh mission state. */
export function createWorld(random) {
  const planets = generateGalaxy(random);
  const stars = generateStars(random, 420);
  return {
    planets,
    stars,
    ship: {
      x: HOME.x + 120,
      y: HOME.y + 40,
      vx: 0,
      vy: 0,
      angle: -Math.PI / 4,
      fuel: SHIP.fuelMax,
      ore: 0,
      credits: 12,
      artifacts: 0,
    },
    sol: 1,
    solClock: 0,
    score: 0,
    targetId: null,
    scan: null,
    dockedId: null,
    log: [],
    banner: null,
    bannerClock: 0,
    particles: [],
    pulses: [],
    over: false,
    won: false,
    loseReason: '',
    elapsed: 0,
  };
}

export function resetWorld(state, random) {
  const fresh = createWorld(random);
  for (const key of Object.keys(fresh)) state[key] = fresh[key];
}

export function distanceTo(state, planet) {
  return Math.hypot(state.ship.x - planet.x, state.ship.y - planet.y);
}

export function nearestPlanet(state, x, y, maxDist) {
  let best = null;
  let bestDist = maxDist;
  for (const planet of state.planets) {
    const d = Math.hypot(x - planet.x, y - planet.y) - planet.radius;
    if (d < bestDist) {
      bestDist = d;
      best = planet;
    }
  }
  return best;
}

export function addLog(state, text) {
  state.log.unshift({ sol: state.sol, text });
  if (state.log.length > 9) state.log.length = 9;
}

export function showBanner(state, title, sub) {
  state.banner = { title, sub };
  state.bannerClock = 3.2;
}

/** Begin a scan of a planet inside range; returns false when out of range. */
export function startScan(state, planet) {
  if (!planet || state.scan) return false;
  if (distanceTo(state, planet) > SCAN_RANGE + planet.radius) return false;
  if (state.ship.fuel < SHIP.scanCost) return false;
  state.ship.fuel -= SHIP.scanCost;
  state.scan = { planetId: planet.id, progress: 0, seconds: SCAN_SECONDS };
  state.pulses.push({ x: planet.x, y: planet.y, radius: planet.radius, alpha: 1 });
  return true;
}

/** Finish a scan: reveal the planet's secret and log the discovery. */
function finishScan(state, planet) {
  planet.scanned = true;
  state.score += SCORE_SCAN;
  if (planet.artifact) {
    state.score += SCORE_DISCOVERY;
    addLog(state, `Scan ${planet.name}: ARTIFACT SIGNAL — an ancient relic sleeps here. Land to recover it.`);
    showBanner(state, 'ARTIFACT SIGNAL', `${planet.name} hides an ancient relic — land to recover it`);
  } else if (planet.kind === 'gas') {
    addLog(state, `Scan ${planet.name}: gas giant — rich in hydrogen. Dock here to refuel ${GAS_REFUEL} fuel.`);
  } else if (planet.ore > 0) {
    addLog(state, `Scan ${planet.name}: ${planet.ore} ore veins detected. ${planet.anomaly}.`);
  } else {
    addLog(state, `Scan ${planet.name}: barren rock. ${planet.anomaly}.`);
  }
}

/** Dock with a planet (or home base) when slow and close; harvests, sells, refuels. */
export function tryDock(state) {
  if (state.dockedId !== null) return EVENT_NONE;
  const homeDist = Math.hypot(state.ship.x - HOME.x, state.ship.y - HOME.y);
  const speed = Math.hypot(state.ship.vx, state.ship.vy);
  if (speed > SHIP.dockSpeed) return EVENT_NONE;
  if (homeDist < 110) {
    state.dockedId = -1;
    let events = EVENT_DOCKED;
    if (state.ship.ore > 0) {
      const earned = state.ship.ore * ORE_PRICE;
      state.ship.credits += earned;
      state.score += earned;
      addLog(state, `Sold ${state.ship.ore} ore at Meridian Station for ${earned} credits.`);
      state.ship.ore = 0;
      events |= EVENT_SOLD;
    }
    state.ship.fuel = SHIP.fuelMax;
    addLog(state, 'Docked at Meridian Station — tanks refilled, hull patched.');
    if (state.ship.artifacts >= ARTIFACTS_TO_WIN) {
      state.over = true;
      state.won = true;
      showBanner(state, 'EXPEDITION COMPLETE', `All ${ARTIFACTS_TO_WIN} artifacts home — the drift ends in triumph`);
      return events | EVENT_WIN;
    }
    return events;
  }
  for (const planet of state.planets) {
    if (distanceTo(state, planet) <= planet.radius + SHIP.dockRange) {
      state.dockedId = planet.id;
      planet.visited = true;
      let events = EVENT_DOCKED;
      if (planet.kind === 'gas') {
        state.ship.fuel = Math.min(SHIP.fuelMax, state.ship.fuel + GAS_REFUEL);
        addLog(state, `Skimmed hydrogen at ${planet.name} — +${GAS_REFUEL} fuel.`);
      } else if (!planet.depleted && planet.ore > 0) {
        state.ship.ore += planet.ore;
        addLog(state, `Mined ${planet.ore} ore on ${planet.name}. ${planet.anomaly}.`);
        planet.ore = 0;
        planet.depleted = true;
      } else if (planet.depleted) {
        addLog(state, `Landed on ${planet.name} again — its veins are spent.`);
      } else {
        addLog(state, `Touched down on ${planet.name}. ${planet.anomaly}.`);
      }
      if (planet.artifact && state.ship.artifacts < ARTIFACTS_TO_WIN) {
        state.ship.artifacts += 1;
        state.score += SCORE_ARTIFACT;
        planet.artifact = false;
        showBanner(state, 'ARTIFACT RECOVERED', `${planet.name} — ${state.ship.artifacts} of ${ARTIFACTS_TO_WIN} ancient artifacts`);
        addLog(state, `ARTIFACT RECOVERED on ${planet.name}! (${state.ship.artifacts}/${ARTIFACTS_TO_WIN}) Return to Meridian Station.`);
        events |= EVENT_ARTIFACT;
      }
      return events;
    }
  }
  return EVENT_NONE;
}

/** Leave a dock: the ship drifts free again. */
export function undock(state) {
  state.dockedId = null;
}

/**
 * Advance the mission by one fixed step. `thrust` is {x, y} unit thrust input;
 * returns an event bitmask for sounds and announcements.
 */
export function stepWorld(state, thrust, dt) {
  if (state.over) return EVENT_NONE;
  let events = EVENT_NONE;
  state.elapsed += dt;

  // Mission clock: a Sol passes every SOL_SECONDS.
  state.solClock += dt;
  if (state.solClock >= SOL_SECONDS) {
    state.solClock -= SOL_SECONDS;
    state.sol += 1;
    addLog(state, `Sol ${state.sol} begins. ${SOL_LIMIT - state.sol + 1} sols left before the window closes.`);
    if (state.sol > SOL_LIMIT) {
      state.over = true;
      state.won = false;
      state.loseReason = 'The launch window closed on Sol 30 with artifacts still out there.';
      showBanner(state, 'WINDOW CLOSED', 'Sol 30 passed — the expedition is over');
      return EVENT_LOSE;
    }
  }

  // Banner and scan pulses fade on their own clocks.
  if (state.bannerClock > 0) {
    state.bannerClock -= dt;
    if (state.bannerClock <= 0) state.banner = null;
  }
  for (const pulse of state.pulses) pulse.alpha -= dt * 0.55;
  state.pulses = state.pulses.filter((p) => p.alpha > 0);

  // A running scan ticks toward its reveal.
  if (state.scan) {
    state.scan.progress += dt / state.scan.seconds;
    if (state.scan.progress >= 1) {
      const planet = state.planets[state.scan.planetId];
      finishScan(state, planet);
      state.scan = null;
      events |= EVENT_SCANNED;
    }
  }

  // Thrust burns fuel; an empty tank leaves the ship drifting.
  const ship = state.ship;
  const thrusting = (thrust.x !== 0 || thrust.y !== 0) && ship.fuel > 0 && state.dockedId === null;
  if (thrusting) {
    ship.fuel = Math.max(0, ship.fuel - SHIP.burnPerSecond * dt);
    if (ship.fuel === 0) {
      addLog(state, 'Fuel exhausted — drifting on momentum alone. Find a gas giant or glide home.');
      events |= EVENT_FUEL_EMPTY;
    }
  }
  if (state.dockedId === null) {
    ship.vx += thrust.x * SHIP.thrust * dt;
    ship.vy += thrust.y * SHIP.thrust * dt;
    const drag = Math.exp(-SHIP.drag * dt);
    ship.vx *= drag;
    ship.vy *= drag;
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > SHIP.maxSpeed) {
      ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
      ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
    }
    ship.x += ship.vx * dt;
    ship.y += ship.vy * dt;
    if (thrust.x !== 0 || thrust.y !== 0) ship.angle = Math.atan2(thrust.y, thrust.x);
    // The map has an edge: bounce softly back inside the charted region.
    const r = Math.hypot(ship.x, ship.y);
    if (r > WORLD_RADIUS) {
      ship.x *= WORLD_RADIUS / r;
      ship.y *= WORLD_RADIUS / r;
      ship.vx *= -0.4;
      ship.vy *= -0.4;
      addLog(state, 'Edge of the charted drift — turned back by the boundary buoy.');
    }
    // Stranded: no fuel, barely moving, nowhere to dock.
    if (ship.fuel === 0 && speed < 8 && state.dockedId === null) {
      const homeDist = Math.hypot(ship.x - HOME.x, ship.y - HOME.y);
      if (homeDist > 130) {
        state.over = true;
        state.won = false;
        state.loseReason = 'Out of fuel, adrift far from Meridian Station. The rescue beacon went unanswered.';
        showBanner(state, 'ADRIFT', 'Fuel gone, far from home — the expedition is lost');
        return events | EVENT_LOSE;
      }
    }
  }

  // Thrust particles trail behind the ship.
  if (thrusting && Math.random() < 0.7) {
    const back = ship.angle + Math.PI;
    state.particles.push({
      x: ship.x + Math.cos(back) * 16,
      y: ship.y + Math.sin(back) * 16,
      vx: Math.cos(back) * 60 + (Math.random() - 0.5) * 40,
      vy: Math.sin(back) * 60 + (Math.random() - 0.5) * 40,
      life: 0.5 + Math.random() * 0.3,
      max: 0.8,
      size: 2 + Math.random() * 2,
    });
  }
  for (const p of state.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
  }
  state.particles = state.particles.filter((p) => p.life > 0);

  return events;
}
