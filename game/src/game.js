// The mission controller: screens, the fixed-step loop's decisions, clicks
// on the chart, and the wiring between world rules, sound and the HUD.
// The world module owns the rules; this file owns the session around them.
import { ARTIFACTS_TO_WIN, SHIP, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, resetWorld, startScan, tryDock, undock, stepWorld, EVENT_ARTIFACT, EVENT_DOCKED, EVENT_FUEL_EMPTY, EVENT_LOSE, EVENT_SCANNED, EVENT_WIN, nearestPlanet } from './world.js';
import { autopilotThrust, brakeShip, thrustFromKeys } from './ship.js';
import { ACTION_CONFIRM, ACTION_DOCK, ACTION_MUTE, ACTION_PAUSE, ACTION_RESTART, ACTION_SCAN, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { createUi } from './ui.js';
import { createAudio } from './audio.js';

const BEST_KEY = 'astral-drift-best';

export function createGame(canvas) {
  const seed = Math.floor(Math.random() * 4294967296);
  const random = createRandom(seed);
  const state = createWorld(random);
  const renderer = createRenderer(canvas);
  const input = createInput(canvas);
  const ui = createUi(state);
  const audio = createAudio();
  let screen = SCREEN_TITLE;
  let best = readBest();
  let fuelAlarmAt = 0;

  function readBest() {
    try {
      return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
    } catch {
      return 0;
    }
  }

  function saveBest(value) {
    try {
      window.localStorage.setItem(BEST_KEY, String(value));
    } catch {
      // Storage can be off: the best score then lasts this visit only.
    }
  }

  function startExpedition() {
    resetWorld(state, createRandom(Math.floor(Math.random() * 4294967296)));
    screen = SCREEN_PLAY;
    audio.unlock();
    audio.click();
    ui.announce('Expedition launched. Recover 3 artifacts and return to Meridian Station before Sol 30.');
  }

  function endExpedition(won) {
    screen = SCREEN_OVER;
    if (state.score > best) {
      best = state.score;
      saveBest(best);
    }
    if (won) audio.win();
    else audio.lose();
    ui.announce(won ? `Expedition complete. Score ${state.score}.` : `Expedition lost. ${state.loseReason}`);
  }

  /** A click on the chart: pick the planet under the cursor, or clear the course. */
  function handleClick(click, view) {
    if (!click) return;
    if (screen !== SCREEN_PLAY) return;
    audio.unlock();
    // Screen point -> world point through the camera centred on the ship.
    const wx = click.x - view.width / 2 + state.ship.x;
    const wy = click.y - view.height / 2 + state.ship.y;
    const planet = nearestPlanet(state, wx, wy, 90);
    if (planet) {
      state.targetId = planet.id;
      audio.click();
      ui.announce(`Course set for ${planet.name}.`);
    } else {
      state.targetId = null;
    }
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      ui.announce(muted ? 'Sound muted.' : 'Sound on.');
    }
    if (actions & ACTION_RESTART && (screen === SCREEN_OVER || screen === SCREEN_PLAY)) {
      startExpedition();
      return;
    }
    if (actions & ACTION_CONFIRM) {
      if (screen === SCREEN_TITLE || screen === SCREEN_OVER) startExpedition();
      else if (screen === SCREEN_PAUSED) screen = SCREEN_PLAY;
      return;
    }
    if (actions & ACTION_PAUSE) {
      if (screen === SCREEN_PLAY) {
        screen = SCREEN_PAUSED;
        audio.stopThrust();
        ui.announce('Paused.');
      } else if (screen === SCREEN_PAUSED) {
        screen = SCREEN_PLAY;
        ui.announce('Playing.');
      }
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    if (actions & ACTION_SCAN) {
      const target = state.targetId === null ? null : state.planets[state.targetId];
      const near = target ?? nearestPlanet(state, state.ship.x, state.ship.y, 460);
      if (near && startScan(state, near)) {
        audio.scanPing();
        ui.announce(`Scanning ${near.name}…`);
      }
    }
    if (actions & ACTION_DOCK) {
      const events = tryDock(state);
      if (events & EVENT_DOCKED) {
        audio.dock();
        if (events & EVENT_ARTIFACT) audio.discovery();
      }
      if (events & EVENT_WIN) endExpedition(true);
    }
  }

  function handleEvents(events) {
    if (events & EVENT_SCANNED) audio.scanDone();
    if (events & EVENT_ARTIFACT) audio.discovery();
    if (events & EVENT_FUEL_EMPTY) audio.fuelAlarm();
    if (events & EVENT_LOSE) endExpedition(false);
    else if (events & EVENT_WIN) endExpedition(true);
  }

  function step() {
    if (screen === SCREEN_TITLE) {
      // The title screen drifts the camera slowly over the galaxy.
      state.ship.x = 120 + Math.sin(state.elapsed * 0.05) * 60;
      state.ship.y = 40 + Math.cos(state.elapsed * 0.04) * 40;
      state.elapsed += STEP;
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    const keys = input.keys;
    let thrust = thrustFromKeys(keys);
    if (state.dockedId !== null && (thrust.x !== 0 || thrust.y !== 0)) undock(state);    if (keys.brake) {
      brakeShip(state.ship, STEP);
      thrust = { x: 0, y: 0 };
    } else if (thrust.x === 0 && thrust.y === 0 && state.targetId !== null && state.dockedId === null) {
      // No manual thrust: the autopilot flies the set course.
      thrust = autopilotThrust(state.ship, state.planets[state.targetId]);
    }
    state._thrusting = (thrust.x !== 0 || thrust.y !== 0) && state.ship.fuel > 0;
    if (state._thrusting) audio.startThrust();
    else audio.stopThrust();
    const events = stepWorld(state, thrust, STEP);
    // Auto-dock when slow and close, so landing is one press — or none.
    if (state.dockedId === null) {
      const docked = tryDock(state);
      if (docked & EVENT_DOCKED) {
        audio.dock();
        if (docked & EVENT_ARTIFACT) audio.discovery();
      }
      handleEvents(docked);
    }
    handleEvents(events);
    // Low-fuel alarm, at most once every 8 seconds.
    if (state.ship.fuel <= 15 && state.ship.fuel > 0 && state.elapsed - fuelAlarmAt > 8) {
      fuelAlarmAt = state.elapsed;
      audio.fuelAlarm();
      ui.announce('Warning: fuel below 15%.');
    }
  }

  return {
    state,
    screen() {
      return screen;
    },
    best() {
      return best;
    },
    pause() {
      if (screen === SCREEN_PLAY) {
        screen = SCREEN_PAUSED;
        audio.stopThrust();
        ui.announce('Paused.');
      }
    },
    step(view) {
      handleActions();
      handleClick(input.takeClick(), view);
      step();
    },
    draw(view) {
      renderer.draw(state, screen, best, view);
      ui.render();
    },
    resize() {
      return renderer.resize();
    },
  };
}
