import { FIELD, FLIGHT, SCORE, INK, sector } from './config.js';
import { mulberry32 } from './random.js';
import { burst, createParticles, label, tickParticles } from './particles.js';

const TAU = Math.PI * 2;
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export function createWorld(seed, best = 0, sound = () => {}) {
  const world = {
    random: mulberry32(seed), fx: createParticles(seed), sound, best,
    state: 'title', time: 0, sectorTime: 0, wave: 1, score: 0, delivered: 0,
    progress: 0, chain: 0, cargo: null, hull: FLIGHT.hull, notice: '', noticeTime: 0,
    banner: 0, shake: 0,
  };
  resetShip(world);
  enterWave(world);
  return world;
}

function resetShip(world) {
  world.ship = { x: 375, y: 350, vx: 0, vy: 0, angle: -0.5, shield: 0, thrust: false };
}

export function addScore(world, points) {
  world.score += points;
  world.best = Math.max(world.best, world.score);
}

export function enterWave(world) {
  world.rules = sector(world.wave);
  world.progress = 0;
  world.sectorTime = 0;
  world.nextExpress = 6;
  world.cargo = null;
  world.banner = 1.2;
  world.docks = [{ x: 760, y: 295, radius: 40, name: 'A' }];
  if (world.wave >= 5) world.docks.push({ x: 210, y: 310, radius: 35, name: 'B' });
  moveDocks(world);
  world.rocks = Array.from({ length: world.rules.rocks }, (_, index) => spawnRock(world, index));
  world.parcels = [];
  for (let index = 0; index < world.rules.parcels; index++) {
    world.parcels.push(spawnParcel(world));
  }
}

function spawnRock(world, index) {
  const random = world.random;
  const lane = index % 4;
  const x = lane < 2 ? (lane === 0 ? FIELD.left : FIELD.right) : 70 + random() * 820;
  const y = lane >= 2 ? (lane === 2 ? FIELD.top : FIELD.bottom) : 145 + random() * 365;
  const course = Math.atan2(326 - y, 480 - x) + (random() - 0.5) * 1.8;
  const speed = world.rules.drift * (0.65 + random() * 0.7);
  const tumbler = world.wave >= 3 && index % 3 === 0;
  return {
    x, y, vx: Math.cos(course) * speed, vy: Math.sin(course) * speed,
    radius: 16 + random() * 17, angle: random() * TAU,
    spin: (random() - 0.5) * (tumbler ? 5 : 1.4), tumbler, phase: random() * TAU,
    contour: Array.from({ length: 9 }, () => 0.78 + random() * 0.22), close: false, blocked: false,
  };
}

function spawnParcel(world, express = false) {
  let parcel;
  for (let attempt = 0; attempt < 36; attempt++) {
    parcel = {
      x: 75 + world.random() * 810,
      y: 151 + world.random() * 350,
      express,
      life: SCORE.expressLife,
    };
    if (distance(parcel, world.ship) > 91 &&
        world.docks.every(dock => distance(parcel, dock) > 103) &&
        world.rocks.every(rock => distance(parcel, rock) > rock.radius + 16) &&
        world.parcels.every(other => distance(parcel, other) > 44)) break;
  }
  return parcel;
}

export function stepWorld(world, dt, heading) {
  if (world.state !== 'playing') return;
  const { ship, fx } = world;
  world.time += dt;
  world.sectorTime += dt;
  world.banner = Math.max(0, world.banner - dt);
  world.noticeTime = Math.max(0, world.noticeTime - dt);
  world.shake = Math.max(0, world.shake - dt);
  ship.shield = Math.max(0, ship.shield - dt);
  fly(ship, heading, dt);
  tickParticles(fx, dt, ship);
  moveDocks(world);

  for (const rock of world.rocks) {
    moveRock(rock, dt, world.sectorTime);
    checkRock(world, rock);
    if (world.state === 'over') return;
  }
  updateParcels(world, dt);
}

function fly(ship, heading, dt) {
  ship.thrust = Math.hypot(heading.x, heading.y) > 0.04;
  if (ship.thrust) ship.angle = Math.atan2(heading.y, heading.x);
  const damping = Math.exp(-FLIGHT.drag * dt);
  ship.vx = (ship.vx + heading.x * FLIGHT.thrust * dt) * damping;
  ship.vy = (ship.vy + heading.y * FLIGHT.thrust * dt) * damping;
  const cap = Math.max(1, Math.hypot(ship.vx, ship.vy) / FLIGHT.speed);
  ship.vx /= cap;
  ship.vy /= cap;
  const x = ship.x + ship.vx * dt;
  const y = ship.y + ship.vy * dt;
  ship.x = clamp(x, FIELD.left + 12, FIELD.right - 12);
  ship.y = clamp(y, FIELD.top + 12, FIELD.bottom - 12);
  if (ship.x !== x) ship.vx = 0;
  if (ship.y !== y) ship.vy = 0;
}

function moveDocks(world) {
  const moving = world.docks[1];
  if (!moving) return;
  moving.x = 240 + Math.sin(world.sectorTime * 0.43) * 108;
  moving.y = 326 + Math.cos(world.sectorTime * 0.7) * 112;
}

function moveRock(rock, dt, time) {
  if (rock.tumbler) {
    const turn = Math.sin(time * 2.5 + rock.phase) * dt * 2.7;
    const cos = Math.cos(turn);
    const sin = Math.sin(turn);
    [rock.vx, rock.vy] = [rock.vx * cos - rock.vy * sin, rock.vx * sin + rock.vy * cos];
  }
  rock.x += rock.vx * dt;
  rock.y += rock.vy * dt;
  rock.angle += rock.spin * dt;
  const margin = rock.radius + 4;
  if (rock.x < FIELD.left - margin) rock.x = FIELD.right + margin;
  if (rock.x > FIELD.right + margin) rock.x = FIELD.left - margin;
  if (rock.y < FIELD.top - margin) rock.y = FIELD.bottom + margin;
  if (rock.y > FIELD.bottom + margin) rock.y = FIELD.top - margin;
}

function checkRock(world, rock) {
  const { ship, fx } = world;
  const gap = distance(ship, rock) - rock.radius * 0.86 - FLIGHT.radius;
  if (gap <= 0) {
    rock.blocked = true;
    if (!ship.shield) hit(world);
  }
  if (gap < 18) {
    if (!rock.close) rock.blocked = gap <= 0 || Boolean(ship.shield);
    rock.close = true;
  } else if (gap > 24 && rock.close) {
    if (!rock.blocked && !ship.shield && Math.hypot(ship.vx, ship.vy) > 95) {
      addScore(world, SCORE.near);
      burst(fx, ship.x, ship.y, INK.gold, 16, 100);
      label(fx, ship.x, ship.y - 18, 'NEAR MISS +10', INK.gold);
      world.sound('near');
    }
    rock.close = false;
  }
}

function hit(world) {
  const { ship, fx } = world;
  world.hull--;
  world.chain = 0;
  world.notice = 'HULL HIT — ROCK';
  world.noticeTime = 2;
  world.shake = 0.32;
  burst(fx, ship.x, ship.y, INK.rust, 36, 180);
  if (world.cargo) {
    if (!world.cargo.express) world.parcels.push(spawnParcel(world));
    world.cargo = null;
  }
  if (world.hull === 0) {
    world.state = 'over';
    world.sound('end');
  } else {
    ship.shield = FLIGHT.shield;
    world.sound('hit');
  }
}

function updateParcels(world, dt) {
  const { ship, fx } = world;
  for (const parcel of [...world.parcels, world.cargo]) {
    if (parcel?.express) parcel.life -= dt;
  }
  world.parcels = world.parcels.filter(parcel => !parcel.express || parcel.life > 0);
  if (world.cargo?.life <= 0) {
    world.cargo = null;
    world.notice = 'EXPRESS EXPIRED';
    world.noticeTime = 1.4;
    world.nextExpress = world.sectorTime + 5;
  }
  if (world.sectorTime >= world.nextExpress) {
    if (!world.cargo?.express && !world.parcels.some(parcel => parcel.express)) {
      world.parcels.push(spawnParcel(world, true));
    }
    world.nextExpress = world.sectorTime + 12;
  }
  if (!world.cargo) {
    const parcel = world.parcels.find(candidate => distance(ship, candidate) < 23);
    if (parcel) {
      world.cargo = parcel;
      world.parcels.splice(world.parcels.indexOf(parcel), 1);
      burst(fx, parcel.x, parcel.y, parcel.express ? INK.gold : INK.amber, 14, 80);
      world.sound('pickup');
    }
  }
  if (!world.cargo) return;
  const dock = world.docks.find(candidate => distance(ship, candidate) < candidate.radius);
  if (dock) deliver(world, dock);
}

function deliver(world, dock) {
  const express = world.cargo.express;
  const combo = Math.min(++world.chain, SCORE.maxCombo);
  const points = (express ? SCORE.express : SCORE.parcel) * combo;
  addScore(world, points);
  world.cargo = null;
  world.delivered++;
  world.progress++;
  burst(world.fx, dock.x, dock.y, INK.green, 38, 155);
  label(world.fx, dock.x, dock.y - 36, `DELIVERED +${points}`, INK.green);
  world.sound('delivery');
  if (world.progress >= world.rules.quota) {
    world.wave++;
    enterWave(world);
    world.sound('wave');
  } else if (!express) {
    world.parcels.push(spawnParcel(world));
  }
}
