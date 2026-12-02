// Starlight Courier: entry point. Fixed-timestep loop, screen state, wiring of
// input, world, particles, audio and the renderer — plus ?shot= staging for the
// screenshots (a frozen frame of a real staged game).

import { BEST_KEY, STEP } from './config.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createParticles } from './particles.js';
import {
  EVENT_DELIVER,
  EVENT_EXPRESS_TICK,
  EVENT_HIT,
  EVENT_NEARMISS,
  EVENT_OVER,
  EVENT_PICKUP,
  EVENT_WAVE,
  createWorld,
} from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, render } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || '1') || 1;

const input = createInput(canvas);
const audio = createAudio();
const particles = createParticles();
const world = createWorld();

let best = 0;
try {
  best = Number(window.localStorage.getItem(BEST_KEY) || '0') || 0;
} catch {
  best = 0;
}

let screen = SCREEN_TITLE;
let view = { width: window.innerWidth, height: window.innerHeight };
let dpr = Math.min(2, window.devicePixelRatio || 1);
let time = 0;

function saveBest() {
  try {
    window.localStorage.setItem(BEST_KEY, String(best));
  } catch {
    // Private mode or no storage: the best score just lives for this visit.
  }
}

function resize() {
  view = { width: window.innerWidth, height: window.innerHeight };
  dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(view.width * dpr);
  canvas.height = Math.round(view.height * dpr);
}
window.addEventListener('resize', resize);
resize();

function applyEvents(events, w) {
  if (!events) return;
  const s = w.state;
  if (events & EVENT_PICKUP) {
    audio.pickup();
    if (s.lastEvent) particles.burst(s.lastEvent.x, s.lastEvent.y, '#ffb02e', 14, 160);
  }
  if (events & EVENT_DELIVER) {
    audio.deliver();
    if (s.lastEvent) particles.burst(s.lastEvent.x, s.lastEvent.y, '#4dff88', 26, 220);
  }
  if (events & EVENT_HIT) {
    audio.hit();
    if (s.lastEvent) particles.debris(s.lastEvent.x, s.lastEvent.y, '#e2603f');
  }
  if (events & EVENT_NEARMISS) {
    audio.nearMiss();
    if (s.lastEvent) particles.spark(s.lastEvent.x, s.lastEvent.y);
  }
  if (events & EVENT_WAVE) audio.wave();
  if (events & EVENT_EXPRESS_TICK) audio.expressTick();
  if (events & EVENT_OVER) {
    audio.gameOver();
    best = Math.max(best, s.score);
    saveBest();
    screen = SCREEN_OVER;
    status.textContent = `Game over. Final score ${s.score}. Press R to fly again.`;
  }
}

function startGame() {
  world.reset(seed);
  particles.clear();
  screen = SCREEN_PLAY;
  status.textContent = 'Flying. Catch a parcel, deliver it to the green dock ring.';
}

// --- screenshot staging: one frozen frame of a real staged game ---
if (shotName) {
  const staged = stageShot(shotName, world, (events, w) => applyEvents(events, w));
  screen = staged.screen;
  best = Math.max(best, staged.best);
  time = world.state.time;
  render(ctx, view, dpr, world.state, particles, screen, best, { time, thrusting: false });
} else {
  world.reset(seed);
  let last = performance.now();
  let acc = 0;

  function frame(now) {
    requestAnimationFrame(frame);
    let dt = (now - last) / 1000;
    last = now;
    if (dt > 0.25) dt = 0.25;
    time += dt;

    // Keys that act once per press.
    if (input.wasPressed('Enter')) {
      audio.unlock();
      if (screen === SCREEN_TITLE) startGame();
      else if (screen === SCREEN_OVER) startGame();
    }
    if (input.wasPressed('KeyR')) {
      audio.unlock();
      startGame();
    }
    if (input.wasPressed('KeyP') && screen === SCREEN_PLAY) {
      world.state.paused = !world.state.paused;
      status.textContent = world.state.paused ? 'Paused. Press P to resume.' : 'Flying.';
    }
    if (input.wasPressed('KeyM')) {
      audio.unlock();
      const muted = audio.toggleMute();
      status.textContent = muted ? 'Sound muted.' : 'Sound on.';
    }
    if (input.wasPressed('Enter') || input.wasPressed('KeyR')) audio.unlock();

    const thrust = input.thrust();
    const thrusting = (thrust.x !== 0 || thrust.y !== 0) && screen === SCREEN_PLAY && !world.state.paused;
    if (screen === SCREEN_PLAY && !world.state.paused) {
      acc += dt;
      while (acc >= STEP) {
        const events = world.step(STEP, thrust.x, thrust.y);
        applyEvents(events, world);
        acc -= STEP;
      }
      if (thrusting) {
        const s = world.state.ship;
        const back = Math.atan2(s.vy, s.vx);
        particles.trail(s.x - Math.cos(s.angle) * 16, s.y - Math.sin(s.angle) * 16, -Math.cos(s.angle) * 40, -Math.sin(s.angle) * 40);
        void back;
      }
    } else if (screen === SCREEN_TITLE) {
      // The title screen lives over a slowly drifting field.
      acc += dt;
      while (acc >= STEP) {
        world.step(STEP, 0, 0);
        acc -= STEP;
      }
    }
    particles.step(dt);
    render(ctx, view, dpr, world.state, particles, screen, best, { time, thrusting });
  }
  requestAnimationFrame(frame);
}
