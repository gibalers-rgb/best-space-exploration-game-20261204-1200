// ASTRAL DRIFT — tuning constants. One place for every number the rules use,
// so balancing the game means editing this file, not hunting through the code.
export const STEP = 1 / 60;
export const WORLD_RADIUS = 3200;
export const HOME = { x: 0, y: 0 };

// Ship flight model: thrust is strong enough to cross the map, drag is low so
// drift is visible, and the speed cap keeps a runaway ship catchable.
export const SHIP = {
  radius: 14,
  thrust: 300,
  drag: 0.12,
  maxSpeed: 340,
  fuelMax: 100,
  burnPerSecond: 2.4,
  scanCost: 1,
  dockSpeed: 70,
  dockRange: 26,
};

// Mission clock: one Sol lasts 45 real seconds; the expedition ends at Sol 30.
export const SOL_SECONDS = 45;
export const SOL_LIMIT = 30;
export const ARTIFACTS_TO_WIN = 3;

// Economy: ore sells at home base, gas giants refill the tank.
export const ORE_PRICE = 8;
export const GAS_REFUEL = 55;
export const SCAN_RANGE = 460;
export const SCAN_SECONDS = 1.4;

// Scoring: credits are the score, artifacts and discoveries add bonuses.
export const SCORE_ARTIFACT = 500;
export const SCORE_DISCOVERY = 25;
export const SCORE_SCAN = 10;
