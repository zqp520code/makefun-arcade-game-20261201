import { FIELD } from './config.js';

const directions = {
  ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0],
  ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1],
};
const actions = { Enter: 'start', KeyR: 'restart', KeyP: 'pause', KeyM: 'mute' };

export function bindInput(canvas, act) {
  const held = new Set();
  let pointer = null;

  addEventListener('keydown', event => {
    if (directions[event.code]) {
      event.preventDefault();
      held.add(event.code);
    }
    if (actions[event.code] && !event.repeat) act(actions[event.code]);
  });
  addEventListener('keyup', event => held.delete(event.code));
  addEventListener('blur', () => {
    held.clear();
    pointer = null;
  });

  function aim(event) {
    const rect = canvas.getBoundingClientRect();
    pointer = {
      x: (event.clientX - rect.left) * FIELD.width / rect.width,
      y: (event.clientY - rect.top) * FIELD.height / rect.height,
    };
  }

  canvas.addEventListener('pointerdown', event => {
    if (event.button !== 0) return;
    canvas.setPointerCapture(event.pointerId);
    aim(event);
    act('click');
  });
  canvas.addEventListener('pointermove', event => {
    if (canvas.hasPointerCapture(event.pointerId)) aim(event);
  });
  canvas.addEventListener('lostpointercapture', () => { pointer = null; });

  return ship => {
    let x = 0;
    let y = 0;
    for (const code of held) {
      x += directions[code][0];
      y += directions[code][1];
    }
    if (pointer && !x && !y) {
      x = (pointer.x - ship.x) / 45;
      y = (pointer.y - ship.y) / 45;
    }
    const length = Math.max(1, Math.hypot(x, y));
    return { x: x / length, y: y / length };
  };
}
