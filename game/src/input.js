// Keyboard and mouse: WASD/arrows thrust, Space brakes, E scans, F docks,
// click selects a planet (or sets an autopilot target), M mutes, P pauses.
export const ACTION_CONFIRM = 1 << 0;
export const ACTION_PAUSE = 1 << 1;
export const ACTION_SCAN = 1 << 2;
export const ACTION_DOCK = 1 << 3;
export const ACTION_MUTE = 1 << 4;
export const ACTION_RESTART = 1 << 5;

const KEYMAP = {
  KeyW: 'up',
  ArrowUp: 'up',
  KeyS: 'down',
  ArrowDown: 'down',
  KeyA: 'left',
  ArrowLeft: 'left',
  KeyD: 'right',
  ArrowRight: 'right',
  Space: 'brake',
};

export function createInput(canvas) {
  const keys = { up: false, down: false, left: false, right: false, brake: false };
  let actions = 0;
  let click = null;
  let mouse = { x: 0, y: 0 };

  function onKeyDown(event) {
    if (event.repeat) return;
    const mapped = KEYMAP[event.code];
    if (mapped) {
      keys[mapped] = true;
      if (event.code === 'Space') event.preventDefault();
      return;
    }
    if (event.code === 'Enter' || event.code === 'Space') actions |= ACTION_CONFIRM;
    else if (event.code === 'KeyP' || event.code === 'Escape') actions |= ACTION_PAUSE;
    else if (event.code === 'KeyE') actions |= ACTION_SCAN;
    else if (event.code === 'KeyF') actions |= ACTION_DOCK;
    else if (event.code === 'KeyM') actions |= ACTION_MUTE;
    else if (event.code === 'KeyR') actions |= ACTION_RESTART;
  }

  function onKeyUp(event) {
    const mapped = KEYMAP[event.code];
    if (mapped) keys[mapped] = false;
  }

  function onMouseMove(event) {
    const rect = canvas.getBoundingClientRect();
    mouse = { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }

  function onClick(event) {
    const rect = canvas.getBoundingClientRect();
    click = { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('click', onClick);

  return {
    keys,
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    takeClick() {
      const taken = click;
      click = null;
      return taken;
    },
    mouse() {
      return mouse;
    },
  };
}
