// Particles: thruster trail, delivery bursts, near-miss sparks and explosion
// debris. A fixed pool, no allocation during play.

export const KIND_SPARK = 'spark';
export const KIND_TRAIL = 'trail';
export const KIND_BURST = 'burst';
export const KIND_DEBRIS = 'debris';

const POOL = 240;

export function createParticles() {
  const items = [];
  for (let i = 0; i < POOL; i += 1) {
    items.push({ active: false, kind: KIND_SPARK, x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 1, size: 2, color: '#ffffff' });
  }

  function spawn(kind, x, y, vx, vy, life, size, color) {
    for (let i = 0; i < POOL; i += 1) {
      const p = items[i];
      if (p.active) continue;
      p.active = true;
      p.kind = kind;
      p.x = x;
      p.y = y;
      p.vx = vx;
      p.vy = vy;
      p.life = life;
      p.maxLife = life;
      p.size = size;
      p.color = color;
      return;
    }
  }

  return {
    items,
    spawn,
    burst(x, y, color, count, speed) {
      for (let i = 0; i < count; i += 1) {
        const a = (i / count) * Math.PI * 2 + Math.random() * 0.5;
        const s = speed * (0.4 + Math.random() * 0.8);
        spawn(KIND_BURST, x, y, Math.cos(a) * s, Math.sin(a) * s, 0.5 + Math.random() * 0.4, 2 + Math.random() * 3, color);
      }
    },
    spark(x, y) {
      for (let i = 0; i < 10; i += 1) {
        const a = Math.random() * Math.PI * 2;
        const s = 60 + Math.random() * 160;
        spawn(KIND_SPARK, x, y, Math.cos(a) * s, Math.sin(a) * s, 0.35, 2, '#ffe14d');
      }
    },
    debris(x, y, color) {
      for (let i = 0; i < 22; i += 1) {
        const a = Math.random() * Math.PI * 2;
        const s = 40 + Math.random() * 220;
        spawn(KIND_DEBRIS, x, y, Math.cos(a) * s, Math.sin(a) * s, 0.7 + Math.random() * 0.5, 2 + Math.random() * 4, color);
      }
    },
    trail(x, y, vx, vy) {
      spawn(KIND_TRAIL, x, y, vx * 0.3, vy * 0.3, 0.28, 3, '#37e0ff');
    },
    step(dt) {
      for (let i = 0; i < POOL; i += 1) {
        const p = items[i];
        if (!p.active) continue;
        p.life -= dt;
        if (p.life <= 0) {
          p.active = false;
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 1 - 1.8 * dt;
        p.vy *= 1 - 1.8 * dt;
      }
    },
    clear() {
      for (let i = 0; i < POOL; i += 1) items[i].active = false;
    },
  };
}
