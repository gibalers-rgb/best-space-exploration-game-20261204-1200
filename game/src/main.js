// Boot and the one loop: the game advances in fixed 1/60 s steps (several in a
// slow frame, none in a fast one) and the renderer paints what is there.
// The game moves between four screens: title, play, paused and game over.
//
// ?shot=1..4 stages that deterministic scene instead of running the loop,
// paints it twice and sets window.__shotReady for a screenshot.
import { STEP } from './config.js';
import { createGame } from './game.js';
import { createRenderer } from './render.js';
import { createUi } from './ui.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');

const canvas = document.getElementById('game');
const status = document.getElementById('status');

function runShot(name) {
  const { state, screen } = stageShot(name);
  const renderer = createRenderer(canvas);
  const ui = createUi(state);
  const view = renderer.resize();
  let painted = 0;
  function paint() {
    renderer.draw(state, screen, state.score, view);
    ui.render();
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const game = createGame(canvas);
  let accumulator = 0;
  let last = performance.now();
  let view = game.resize();

  window.addEventListener('resize', () => {
    view = game.resize();
  });

  // Leaving the tab pauses a running game rather than letting the Sol clock run unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) game.pause();
  });

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    let guard = 0;
    while (accumulator >= STEP && guard < 5) {
      game.step(view);
      accumulator -= STEP;
      guard += 1;
    }
    if (guard >= 5) accumulator = 0;
    game.draw(view);
  }

  status.textContent = 'Astral Drift. Press Enter or click to launch.';
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
