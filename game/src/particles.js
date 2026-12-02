import { INK } from './config.js';
import { mulberry32 } from './random.js';

export function createParticles(seed) {
  return { flecks: [], labels: [], random: mulberry32(seed ^ 0x91ab6d), trail: 0 };
}

export function burst(fx, x, y, color, count, speed) {
  for (let i = 0; i < count; i++) {
    const angle = fx.random() * Math.PI * 2;
    const impulse = speed * (0.25 + fx.random() * 0.75);
    const life = 0.24 + fx.random() * 0.48;
    fx.flecks.push({ x, y, vx: Math.cos(angle) * impulse, vy: Math.sin(angle) * impulse, color, life, max: life });
  }
}

export function label(fx, x, y, text, color) {
  fx.labels.push({ x, y, text, color, life: 1.15 });
}

export function tickParticles(fx, dt, ship) {
  fx.trail -= dt;
  if (ship.thrust && fx.trail <= 0) {
    fx.trail = 0.021;
    burst(fx, ship.x - Math.cos(ship.angle) * 18, ship.y - Math.sin(ship.angle) * 18, INK.cyan, 2, 55);
  }
  for (const fleck of fx.flecks) {
    fleck.x += fleck.vx * dt;
    fleck.y += fleck.vy * dt;
    fleck.life -= dt;
  }
  for (const popup of fx.labels) {
    popup.y -= 28 * dt;
    popup.life -= dt;
  }
  fx.flecks = fx.flecks.filter(fleck => fleck.life > 0);
  fx.labels = fx.labels.filter(popup => popup.life > 0);
}
