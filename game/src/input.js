// Keyboard and mouse input state. The game reads a thrust vector each fixed step,
// so a key pressed this frame moves the ship in the same frame.

const KEYMAP = {
  ArrowUp: 'up',
  KeyW: 'up',
  ArrowDown: 'down',
  KeyS: 'down',
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
};

export function createInput(canvas) {
  const held = { up: false, down: false, left: false, right: false };
  const pressed = new Set();
  let mouse = { x: 0, y: 0, active: false };
  let hasFocus = true;

  function onKeyDown(event) {
    const action = KEYMAP[event.code];
    if (action) {
      held[action] = true;
      event.preventDefault();
    }
    if (['Enter', 'KeyR', 'KeyP', 'KeyM'].includes(event.code)) pressed.add(event.code);
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
  }

  function onKeyUp(event) {
    const action = KEYMAP[event.code];
    if (action) held[action] = false;
  }

  function onMouseMove(event) {
    const rect = canvas.getBoundingClientRect();
    mouse = { x: event.clientX - rect.left, y: event.clientY - rect.top, active: true };
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousemove', onMouseMove);
  window.addEventListener('blur', () => { hasFocus = false; });
  window.addEventListener('focus', () => { hasFocus = true; });

  return {
    /** Thrust vector for this step: each component in [-1, 1]. */
    thrust() {
      const x = (held.right ? 1 : 0) - (held.left ? 1 : 0);
      const y = (held.down ? 1 : 0) - (held.up ? 1 : 0);
      return { x, y };
    },
    mouse,
    hasFocus() {
      return hasFocus;
    },
    /** True once for each press of the named code, then cleared. */
    wasPressed(code) {
      if (pressed.has(code)) {
        pressed.delete(code);
        return true;
      }
      return false;
    },
    clearPressed() {
      pressed.clear();
    },
  };
}
