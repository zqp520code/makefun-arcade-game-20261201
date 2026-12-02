import { INK } from './config.js';
import { burst, label, tickParticles } from './particles.js';
import { createWorld, enterWave } from './world.js';

const placements = {
  start: [[104, 164], [135, 440], [822, 444], [852, 170], [758, 352]],
  play: [[185, 203], [333, 397], [483, 259], [674, 432], [821, 177], [882, 355], [171, 478]],
  wave: [[154, 188], [243, 292], [329, 173], [388, 380], [475, 242], [540, 415], [646, 207], [682, 470], [835, 171], [859, 364], [263, 468]],
  end: [[125, 207], [180, 386], [288, 175], [329, 424], [443, 241], [540, 419], [612, 164], [704, 382], [833, 196], [858, 390], [754, 489]],
};

export function stageShot(scene, seed) {
  if (!Object.hasOwn(placements, scene)) return null;
  const world = createWorld(seed);
  const dense = scene === 'wave';
  world.wave = scene === 'start' ? 1 : scene === 'play' ? 2 : 4;
  if (world.wave > 1) enterWave(world);
  world.time = 12.4;
  world.banner = 0;
  world.rocks.forEach((rock, index) => {
    [rock.x, rock.y] = placements[scene][index];
  });
  if (scene === 'start') return world;

  world.state = scene === 'end' ? 'over' : 'playing';
  world.score = dense ? 1920 : scene === 'end' ? 2380 : 550;
  world.best = world.score;
  world.delivered = dense ? 12 : scene === 'end' ? 14 : 4;
  world.chain = dense ? 4 : scene === 'end' ? 0 : 2;
  world.progress = dense ? 3 : scene === 'end' ? 5 : 1;
  world.hull = dense ? 2 : scene === 'end' ? 0 : 3;
  world.parcels = [
    { x: 250, y: 234 },
    { x: 519, y: 463 },
    { x: 835, y: 470 },
  ];
  if (scene === 'end') {
    world.notice = 'HULL HIT — ROCK';
    Object.assign(world.ship, { x: 754, y: 386, angle: -0.4 });
    burst(world.fx, 754, 386, INK.rust, 36, 210);
    tickParticles(world.fx, 0.17, world.ship);
    return world;
  }

  world.cargo = { express: false, life: Infinity };
  const x = dense ? 559 : 591;
  const y = dense ? 320 : 364;
  Object.assign(world.ship, { x, y, vx: 190, vy: -75, angle: -0.39, thrust: true });
  for (let index = 0; index < 12; index++) {
    const age = index * 0.014;
    burst(world.fx, x - 21 - index * 5, y + 9 + index * 2, INK.cyan, 2, 42);
    const flecks = world.fx.flecks.slice(-2);
    for (const fleck of flecks) {
      fleck.life -= age;
      fleck.x += fleck.vx * age;
      fleck.y += fleck.vy * age;
    }
  }
  if (dense) {
    world.parcels[0] = { x: 648, y: 269, express: true, life: 5.8 };
    burst(world.fx, 505, 275, INK.gold, 27, 130);
    world.ship.thrust = false;
    tickParticles(world.fx, 0.14, world.ship);
    world.ship.thrust = true;
    label(world.fx, 509, 294, 'NEAR MISS +10', INK.gold);
  }
  return world;
}
