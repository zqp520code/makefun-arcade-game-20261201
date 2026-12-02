import { STEP } from './config.js';
import { createAudio } from './audio.js';
import { bindInput } from './input.js';
import { render } from './render.js';
import { stageShot } from './shots.js';
import { createWorld, stepWorld } from './world.js';

const canvas = document.querySelector('#flight');
const ctx = canvas.getContext('2d', { alpha: false });
const status = document.querySelector('#status');
const query = new URLSearchParams(location.search);
const requestedSeed = query.get('seed');
const seed = requestedSeed === null ? Date.now() >>> 0 : Number(requestedSeed) >>> 0;
const audio = createAudio();
const bestKey = 'starlight-courier.best';
let personalBest = 0;
try {
  personalBest = Math.max(0, Number(localStorage.getItem(bestKey)) || 0);
} catch {
  // The game can run inside a frame without storage access.
}

let staged = stageShot(query.get('shot'), seed);
let world = staged ?? createWorld(seed, personalBest, audio.play);
let accumulator = 0;
let previous = performance.now();
let description = '';

const heading = bindInput(canvas, action => {
  audio.unlock();
  if (action === 'mute') audio.toggle();
  if (action === 'restart' || ((action === 'start' || action === 'click') && world.state === 'title')) {
    staged = null;
    world = createWorld(seed, personalBest, audio.play);
    world.state = 'playing';
    world.sound('wave');
    accumulator = 0;
    previous = performance.now();
  }
  if (!staged && action === 'pause') {
    if (world.state === 'playing') world.state = 'paused';
    else if (world.state === 'paused') world.state = 'playing';
  }
});

function frame(now) {
  const elapsed = Math.max(0, Math.min(0.08, (now - previous) / 1000));
  previous = now;
  accumulator += elapsed;

  while (accumulator >= STEP) {
    if (!staged) stepWorld(world, STEP, heading(world.ship));
    accumulator -= STEP;
  }
  if (!staged && world.best > personalBest) {
    personalBest = world.best;
    try { localStorage.setItem(bestKey, String(personalBest)); } catch {}
  }

  canvas.dataset.state = world.state;
  canvas.dataset.score = String(world.score);
  canvas.dataset.wave = String(world.wave);
  let message = `Wave ${world.wave}. Hull ${world.hull}. Score ${world.score}.`;
  if (world.state === 'over') message = `Game over. ${world.notice}. Final score ${world.score}. Press R to fly again.`;
  if (world.state === 'title') message = 'Starlight Courier. Press Enter to fly.';
  if (world.state === 'paused') message = 'Paused. Press P to resume.';
  if (message !== description) status.textContent = description = message;
  render(ctx, world, audio.muted, staged ? 12.4 : now / 1000);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
