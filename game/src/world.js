// The game world: ship, parcels, asteroids, docks, waves, collisions, scoring,
// combo and game over. Pure simulation — it knows nothing about the canvas or
// the keyboard; main.js feeds it a thrust vector each fixed step.

import { ASTEROID, COMBO, DOCK, FIELD, LIVES, PARCEL, SHIP, WAVE } from './config.js';
import { makeRng, range } from './random.js';

export const EVENT_NONE = 0;
export const EVENT_PICKUP = 1;
export const EVENT_DELIVER = 2;
export const EVENT_HIT = 4;
export const EVENT_OVER = 8;
export const EVENT_WAVE = 16;
export const EVENT_NEARMISS = 32;
export const EVENT_EXPRESS_LOST = 64;
export const EVENT_EXPRESS_TICK = 128;

const TAU = Math.PI * 2;

function dist(ax, ay, bx, by) {
  const dx = ax - bx;
  const dy = ay - by;
  return Math.sqrt(dx * dx + dy * dy);
}

export function createWorld() {
  const world = {
    seed: 1,
    rng: makeRng(1),
    time: 0,
    score: 0,
    best: 0,
    wave: 1,
    hull: LIVES,
    combo: 1,
    delivered: 0,
    deliveredInWave: 0,
    nearMisses: 0,
    over: false,
    paused: false,
    banner: '',
    bannerTime: 0,
    shake: 0,
    lastEvent: null,
    ship: { x: FIELD.width / 2, y: FIELD.height / 2, vx: 0, vy: 0, angle: -Math.PI / 2, invuln: 0, carrying: null },
    parcels: [],
    asteroids: [],
    docks: [],
    popups: [],
    spawnTimer: 0,
  };

  function addPopup(x, y, text, color) {
    world.popups.push({ x, y, text, color, life: 1.1 });
    if (world.popups.length > 12) world.popups.shift();
  }

  function farFromShip(x, y, minDist) {
    return dist(x, y, world.ship.x, world.ship.y) > minDist;
  }

  function randomSpot(margin, minFromShip) {
    for (let tries = 0; tries < 20; tries += 1) {
      const x = range(world.rng, margin, FIELD.width - margin);
      const y = range(world.rng, margin + 70, FIELD.height - margin);
      if (farFromShip(x, y, minFromShip)) return { x, y };
    }
    return { x: range(world.rng, margin, FIELD.width - margin), y: range(world.rng, margin + 70, FIELD.height - margin) };
  }

  function spawnParcel(express) {
    if (world.parcels.length >= PARCEL.maxOnField) return;
    const spot = randomSpot(60, 140);
    const angle = world.rng() * TAU;
    world.parcels.push({
      x: spot.x,
      y: spot.y,
      vx: Math.cos(angle) * PARCEL.drift * (0.5 + world.rng()),
      vy: Math.sin(angle) * PARCEL.drift * (0.5 + world.rng()),
      radius: PARCEL.radius,
      express: express ?? world.rng() < PARCEL.expressChance,
      life: PARCEL.expressLifetime,
      blink: world.rng() * TAU,
    });
  }

  function spawnAsteroid() {
    const spot = randomSpot(50, 220);
    const angle = world.rng() * TAU;
    const speed = Math.min(ASTEROID.maxSpeed, ASTEROID.baseSpeed + ASTEROID.speedPerWave * world.wave) * (0.7 + world.rng() * 0.6);
    const tumbler = world.wave >= ASTEROID.tumblerFromWave && world.rng() < ASTEROID.tumblerChance;
    world.asteroids.push({
      x: spot.x,
      y: spot.y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      radius: range(world.rng, ASTEROID.minRadius, ASTEROID.maxRadius),
      spin: range(world.rng, -1.6, 1.6),
      angle: world.rng() * TAU,
      tumbler,
      retarget: range(world.rng, 1, ASTEROID.retargetEvery),
      nearMissReady: true,
      nearMissTimer: 0,
      craters: Math.floor(world.rng() * 3) + 1,
      seed: world.rng() * TAU,
    });
  }

  function placeDocks() {
    world.docks = [];
    const count = world.wave >= DOCK.secondDockFromWave ? 2 : 1;
    for (let i = 0; i < count; i += 1) {
      const spot = randomSpot(90, 260);
      world.docks.push({
        x: spot.x,
        y: spot.y,
        radius: DOCK.radius,
        phase: world.rng() * TAU,
        driftAngle: world.rng() * TAU,
      });
    }
  }

  function startWave(n) {
    world.wave = n;
    world.deliveredInWave = 0;
    world.asteroids = [];
    const count = ASTEROID.countForWave(n);
    for (let i = 0; i < count; i += 1) spawnAsteroid();
    placeDocks();
    while (world.parcels.length < 2) spawnParcel(false);
    world.banner = `WAVE ${n}`;
    world.bannerTime = WAVE.bannerSeconds;
  }

  function reset(seed) {
    world.seed = seed;
    world.rng = makeRng(seed);
    world.time = 0;
    world.score = 0;
    world.wave = 1;
    world.hull = LIVES;
    world.combo = 1;
    world.delivered = 0;
    world.deliveredInWave = 0;
    world.nearMisses = 0;
    world.over = false;
    world.paused = false;
    world.banner = '';
    world.bannerTime = 0;
    world.shake = 0;
    world.lastEvent = null;
    world.ship = { x: FIELD.width / 2, y: FIELD.height / 2 + 80, vx: 0, vy: 0, angle: -Math.PI / 2, invuln: 0, carrying: null };
    world.parcels = [];
    world.asteroids = [];
    world.docks = [];
    world.popups = [];
    world.spawnTimer = 1.2;
    startWave(1);
    world.banner = 'WAVE 1 — CATCH · DELIVER · DODGE';
  }

  /** Jump straight to a wave (used by the wave screenshot scene). */
  function setWave(n) {
    world.wave = n;
    world.deliveredInWave = 0;
    world.asteroids = [];
    const count = ASTEROID.countForWave(n);
    for (let i = 0; i < count; i += 1) spawnAsteroid();
    placeDocks();
    world.parcels = [];
    spawnParcel(true);
    spawnParcel(false);
    spawnParcel(false);
    world.banner = `WAVE ${n}`;
    world.bannerTime = WAVE.bannerSeconds;
  }

  function damage(rock) {
    world.hull -= 1;
    world.combo = 1;
    world.ship.invuln = SHIP.invulnerable;
    world.shake = 0.45;
    // Knock the ship away from the rock so the hit reads clearly.
    const d = Math.max(1, dist(world.ship.x, world.ship.y, rock.x, rock.y));
    world.ship.vx = ((world.ship.x - rock.x) / d) * 260;
    world.ship.vy = ((world.ship.y - rock.y) / d) * 260;
    addPopup(world.ship.x, world.ship.y - 34, 'HULL HIT — ROCK', '#ff5a5a');
    world.lastEvent = { type: 'hit', x: world.ship.x, y: world.ship.y };
    if (world.hull <= 0) {
      world.hull = 0;
      world.over = true;
      world.popups.length = 0;
      world.lastEvent = { type: 'over', x: world.ship.x, y: world.ship.y };
      return EVENT_HIT | EVENT_OVER;
    }
    return EVENT_HIT;
  }

  function step(dt, ix, iy) {
    if (world.over || world.paused) return EVENT_NONE;
    let events = EVENT_NONE;
    world.time += dt;
    const ship = world.ship;

    // --- ship ---
    ship.vx += ix * SHIP.thrust * dt;
    ship.vy += iy * SHIP.thrust * dt;
    const drag = Math.max(0, 1 - SHIP.drag * dt);
    ship.vx *= drag;
    ship.vy *= drag;
    const speed = Math.sqrt(ship.vx * ship.vx + ship.vy * ship.vy);
    if (speed > SHIP.maxSpeed) {
      ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
      ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
    }
    ship.x += ship.vx * dt;
    ship.y += ship.vy * dt;
    if (ship.x < SHIP.radius) { ship.x = SHIP.radius; ship.vx = Math.abs(ship.vx) * 0.4; }
    if (ship.x > FIELD.width - SHIP.radius) { ship.x = FIELD.width - SHIP.radius; ship.vx = -Math.abs(ship.vx) * 0.4; }
    if (ship.y < 64 + SHIP.radius) { ship.y = 64 + SHIP.radius; ship.vy = Math.abs(ship.vy) * 0.4; }
    if (ship.y > FIELD.height - SHIP.radius) { ship.y = FIELD.height - SHIP.radius; ship.vy = -Math.abs(ship.vy) * 0.4; }
    if (speed > 30) ship.angle = Math.atan2(ship.vy, ship.vx);
    if (ship.invuln > 0) ship.invuln -= dt;
    if (world.shake > 0) world.shake -= dt;
    if (world.bannerTime > 0) world.bannerTime -= dt;

    // --- docks drift (second dock from wave 5) ---
    for (const dock of world.docks) {
      dock.phase += dt;
      if (world.wave >= DOCK.secondDockFromWave) {
        dock.x += Math.cos(dock.driftAngle) * DOCK.driftSpeed * dt;
        dock.y += Math.sin(dock.driftAngle) * DOCK.driftSpeed * dt;
        if (dock.x < 90 || dock.x > FIELD.width - 90) dock.driftAngle = Math.PI - dock.driftAngle;
        if (dock.y < 130 || dock.y > FIELD.height - 90) dock.driftAngle = -dock.driftAngle;
      }
    }

    // --- parcels drift, express parcels expire ---
    world.spawnTimer -= dt;
    if (world.spawnTimer <= 0) {
      spawnParcel();
      world.spawnTimer = 1.6 + world.rng() * 1.2;
    }
    for (let i = world.parcels.length - 1; i >= 0; i -= 1) {
      const p = world.parcels[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.x < 30 || p.x > FIELD.width - 30) p.vx = -p.vx;
      if (p.y < 90 || p.y > FIELD.height - 30) p.vy = -p.vy;
      p.blink += dt * 6;
      if (p.express) {
        const before = Math.ceil(p.life);
        p.life -= dt;
        if (Math.ceil(p.life) < before && p.life < 3.2) events |= EVENT_EXPRESS_TICK;
        if (p.life <= 0) {
          world.parcels.splice(i, 1);
          addPopup(p.x, p.y, 'EXPRESS LOST', '#8b96c2');
          events |= EVENT_EXPRESS_LOST;
          continue;
        }
      }
      // Pickup: only when not already carrying.
      if (!ship.carrying && dist(ship.x, ship.y, p.x, p.y) < SHIP.radius + p.radius + 4) {
        ship.carrying = p;
        world.parcels.splice(i, 1);
        addPopup(p.x, p.y - 20, p.express ? 'EXPRESS!' : 'PARCEL SECURED', p.express ? '#ffe14d' : '#ffb02e');
        world.lastEvent = { type: 'pickup', x: p.x, y: p.y, express: p.express };
        events |= EVENT_PICKUP;
      }
    }

    // --- delivery: carrying a parcel into a dock ring ---
    if (ship.carrying) {
      for (const dock of world.docks) {
        if (dist(ship.x, ship.y, dock.x, dock.y) < dock.radius + 6) {
          const parcel = ship.carrying;
          const base = parcel.express ? PARCEL.expressPoints : PARCEL.deliverPoints;
          const gained = base * world.combo;
          world.score += gained;
          world.delivered += 1;
          world.deliveredInWave += 1;
          addPopup(dock.x, dock.y - dock.radius - 8, `+${gained}`, '#4dff88');
          world.lastEvent = { type: 'deliver', x: dock.x, y: dock.y, gained };
          events |= EVENT_DELIVER;
          ship.carrying = null;
          world.combo = Math.min(COMBO.max, world.combo + 1);
          if (world.deliveredInWave >= PARCEL.quotaForWave(world.wave)) {
            const next = Math.min(WAVE.max, world.wave + 1);
            startWave(next);
            events |= EVENT_WAVE;
          }
          break;
        }
      }
    }

    // --- asteroids drift, tumble, hit or nearly miss ---
    for (const rock of world.asteroids) {
      rock.x += rock.vx * dt;
      rock.y += rock.vy * dt;
      rock.angle += rock.spin * dt;
      if (rock.x < rock.radius) { rock.x = rock.radius; rock.vx = Math.abs(rock.vx); }
      if (rock.x > FIELD.width - rock.radius) { rock.x = FIELD.width - rock.radius; rock.vx = -Math.abs(rock.vx); }
      if (rock.y < 64 + rock.radius) { rock.y = 64 + rock.radius; rock.vy = Math.abs(rock.vy); }
      if (rock.y > FIELD.height - rock.radius) { rock.y = FIELD.height - rock.radius; rock.vy = -Math.abs(rock.vy); }
      if (rock.tumbler) {
        rock.retarget -= dt;
        if (rock.retarget <= 0) {
          rock.retarget = ASTEROID.retargetEvery * (0.7 + world.rng() * 0.6);
          const a = world.rng() * TAU;
          const s = Math.sqrt(rock.vx * rock.vx + rock.vy * rock.vy);
          rock.vx = Math.cos(a) * s;
          rock.vy = Math.sin(a) * s;
        }
      }
      if (rock.nearMissTimer > 0) {
        rock.nearMissTimer -= dt;
        if (rock.nearMissTimer <= 0) rock.nearMissReady = true;
      }
      const d = dist(ship.x, ship.y, rock.x, rock.y);
      if (d < SHIP.radius + rock.radius - 2) {
        if (ship.invuln <= 0) {
          events |= damage(rock);
          if (world.over) break;
        }
      } else if (rock.nearMissReady && d < SHIP.radius + rock.radius + COMBO.nearMissRadius) {
        rock.nearMissReady = false;
        rock.nearMissTimer = 1.5;
        world.score += COMBO.nearMissPoints;
        world.nearMisses += 1;
        addPopup(ship.x, ship.y - 30, `NEAR MISS +${COMBO.nearMissPoints}`, '#ffe14d');
        world.lastEvent = { type: 'nearmiss', x: (ship.x + rock.x) / 2, y: (ship.y + rock.y) / 2 };
        events |= EVENT_NEARMISS;
      }
    }

    // --- popups fade ---
    for (let i = world.popups.length - 1; i >= 0; i -= 1) {
      const p = world.popups[i];
      p.life -= dt;
      p.y -= 22 * dt;
      if (p.life <= 0) world.popups.splice(i, 1);
    }

    return events;
  }

  return { state: world, reset, setWave, step, addPopup };
}
