// The screenshot scenes behind ?shot=start|play|wave|end. Each one plays the real
// rules forward from a fresh world for a fixed number of steps, steered by a simple
// autopilot (steer toward the nearest parcel, or the dock while carrying, while
// pushing away from nearby rocks), so the frame is what a short game really looks
// like and the same seed always gives the same frame.
import { FIELD, STEP } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 6;
const PLAY_SECONDS = 24;
const WAVE_SECONDS = 9;
const END_LIMIT_SECONDS = 600;
const SAMPLE = 1 / 30;

/**
 * A thrust vector for this step: toward the goal (nearest parcel, or the dock
 * while carrying), with a push away from any rock closer than `avoid` px. The
 * play pilot is cautious; the end pilot ignores rocks, so it is caught out once
 * the rocks speed up, as a hurried player is.
 */
function autopilot(state, cautious, avoid = 170) {
  const ship = state.ship;
  let gx;
  let gy;
  if (ship.carrying) {
    const dock = state.docks[0];
    gx = dock.x;
    gy = dock.y;
  } else {
    let best = null;
    let bestD = Infinity;
    for (const p of state.parcels) {
      const d = (p.x - ship.x) * (p.x - ship.x) + (p.y - ship.y) * (p.y - ship.y);
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    if (!best) {
      gx = FIELD.width / 2;
      gy = FIELD.height / 2;
    } else {
      gx = best.x;
      gy = best.y;
    }
  }
  let ax = gx - ship.x;
  let ay = gy - ship.y;
  const goalLen = Math.sqrt(ax * ax + ay * ay) || 1;
  ax /= goalLen;
  ay /= goalLen;
  if (cautious) {
    for (const rock of state.asteroids) {
      const dx = ship.x - rock.x;
      const dy = ship.y - rock.y;
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d < avoid && d > 0.01) {
        const push = (avoid - d) / avoid * 2.2;
        ax += (dx / d) * push;
        ay += (dy / d) * push;
      }
    }
  }
  const len = Math.sqrt(ax * ax + ay * ay) || 1;
  return { x: ax / len, y: ay / len };
}

/**
 * Set `world` to the named scene and return the screen to draw over it and the
 * best score to show. Scenes: start (title), play (wave 2 mid-action), wave
 * (dense wave 4 with an express parcel), end (game over with a final score).
 */
export function stageShot(name, world, onEvent) {
  world.reset(1);
  if (name !== 'play' && name !== 'wave' && name !== 'end') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) world.step(STEP, 0, 0);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'wave') {
    world.setWave(4);
    for (let i = 0; i < WAVE_SECONDS / STEP; i += 1) {
      const v = autopilot(world.state, true, 230);
      const events = world.step(STEP, v.x, v.y);
      if (onEvent) onEvent(events, world);
      if (events & EVENT_OVER) break;
    }
    return { screen: world.state.over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  const cautious = name !== 'end';
  let over = false;
  for (let i = 0; i < limit / STEP; i += 1) {
    const v = autopilot(world.state, cautious);
    const events = world.step(STEP, v.x, v.y);
    if (onEvent) onEvent(events, world);
    if (events & EVENT_OVER) {
      over = true;
      break;
    }
    // The play scene wants wave 2 mid-action: stop once wave 2 is well under way.
    if (name === 'play' && world.state.wave >= 2 && world.state.deliveredInWave >= 1) break;
  }
  if (name === 'end' && !over) {
    // A careless pilot should always die; if it somehow survives, the rocks
    // finish the job through the real damage path.
    while (!world.state.over) {
      const rock = world.state.asteroids[0];
      world.state.ship.x = rock.x;
      world.state.ship.y = rock.y;
      world.state.ship.invuln = 0;
      world.step(STEP, 0, 0);
    }
  }
  return { screen: world.state.over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}
