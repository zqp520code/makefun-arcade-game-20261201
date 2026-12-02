import { FIELD, INK, SCORE } from './config.js';
import { mulberry32 } from './random.js';

const TAU = Math.PI * 2;
const mono = '"DejaVu Sans Mono", monospace';
const sans = '"DejaVu Sans", sans-serif';
const { left, right, top, bottom, width, height } = FIELD;
const starsRandom = mulberry32(1701);
const stars = Array.from({ length: 390 }, () => ({
  x: starsRandom() * width, y: starsRandom() * height,
  brightness: starsRandom(), depth: starsRandom(),
}));
const scoreText = score => String(score).padStart(6, '0');

function type(ctx, message, x, y, size, color = INK.white, options = {}) {
  const { align = 'left', weight = 700, family = mono, spacing = 0 } = options;
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${family}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.letterSpacing = `${spacing}px`;
  ctx.fillText(message, x, y);
  ctx.letterSpacing = '0px';
}

function path(ctx, points, fill, stroke, weight = 1, close = true) {
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (const point of points.slice(1)) ctx.lineTo(...point);
  if (close) ctx.closePath();
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.lineWidth = weight;
    ctx.strokeStyle = stroke;
    ctx.stroke();
  }
}

function line(ctx, x, y, endX, endY, color, weight = 1) {
  path(ctx, [[x, y], [endX, endY]], null, color, weight, false);
}

function arc(ctx, x, y, radius, color, weight = 1, start = 0, end = TAU) {
  ctx.beginPath();
  ctx.arc(x, y, radius, start, end);
  ctx.strokeStyle = color;
  ctx.lineWidth = weight;
  ctx.stroke();
}

function glow(ctx, x, y, radius, inner) {
  const light = ctx.createRadialGradient(x, y, 0, x, y, radius);
  light.addColorStop(0, inner);
  light.addColorStop(1, 'transparent');
  ctx.fillStyle = light;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

function space(ctx, w, time) {
  ctx.fillStyle = '#070d1a';
  ctx.fillRect(0, 0, width, height);
  ctx.save();
  ctx.beginPath();
  ctx.rect(left, top, right - left, bottom - top);
  ctx.clip();
  ctx.fillStyle = INK.navy;
  ctx.fillRect(left, top, right - left, bottom - top);
  glow(ctx, 695, 279, 510, '#24405c');
  glow(ctx, 130, 526, 380, '#251c3c');
  glow(ctx, 912, 102, 235, '#30404e');

  ctx.save();
  ctx.translate(788, 307);
  ctx.rotate(-0.42);
  ctx.scale(1, 0.39);
  for (let radius = 122; radius <= 310; radius += 19) {
    arc(ctx, 0, 0, radius, '#7ac5df19', 1.3);
  }
  ctx.restore();

  for (const star of stars) {
    const x = left + ((star.x - w.ship.x * star.depth * 0.045 + width) % width);
    const y = top + ((star.y - w.ship.y * star.depth * 0.06 + height) % height);
    const alpha = 0.14 + star.brightness * (0.48 + 0.08 * Math.sin(time + star.x));
    ctx.fillStyle = `rgba(184,219,251,${alpha})`;
    ctx.fillRect(x, y, star.depth > 0.96 ? 2 : 1, 1);
    if (star.brightness > 0.97) {
      line(ctx, x - 3, y + 0.5, x + 4, y + 0.5, '#9dccff56');
      line(ctx, x + 0.5, y - 3, x + 0.5, y + 4, '#9dccff56');
    }
  }

  for (let x = 60; x < right; x += 36) line(ctx, x, top, x, bottom, '#83b5ee0d');
  for (let y = 127; y < bottom; y += 36) line(ctx, left, y, right, y, '#83b5ee0d');
  ctx.restore();
}

function frame(ctx) {
  ctx.strokeStyle = '#3e5b76';
  ctx.lineWidth = 1;
  ctx.strokeRect(left + 0.5, top + 0.5, right - left - 1, bottom - top - 1);
  for (const [x, y, dx, dy] of [[left, top, 1, 1], [right, top, -1, 1], [left, bottom, 1, -1], [right, bottom, -1, -1]]) {
    path(ctx, [[x, y + dy * 15], [x, y], [x + dx * 21, y]], null, '#90bdd0', 2, false);
  }
  for (let x = 62; x < right - 15; x += 22) {
    line(ctx, x + 0.5, top - 5, x + 0.5, top - 1, '#2c465d');
    line(ctx, x + 0.5, bottom + 1, x + 0.5, bottom + 5, '#2c465d');
  }
}

function asteroid(ctx, rock) {
  ctx.save();
  ctx.translate(rock.x, rock.y);
  ctx.rotate(rock.angle);
  const color = rock.tumbler ? '#ffab7d' : '#e28771';
  const points = rock.contour.map((factor, i) => {
    const angle = i * TAU / rock.contour.length;
    const radius = factor * rock.radius;
    return [Math.cos(angle) * radius, Math.sin(angle) * radius];
  });
  const r = rock.radius;
  glow(ctx, 0, 0, r * 1.55, '#cd5d452d');
  path(ctx, points, rock.tumbler ? '#713b3b' : '#522e3b', color, 1.5);
  path(ctx, [points[4], points[5], points[6], [-0.02 * r, -0.31 * r], [-0.3 * r, 0.19 * r]], '#ab5c50');
  path(ctx, [points[0], points[1], points[2], [-0.3 * r, 0.19 * r], [0.29 * r, -0.13 * r]], '#352538');
  path(ctx, [points[6], [-0.02 * r, -0.31 * r], [0.29 * r, -0.13 * r], points[0]], null, '#e393755f', 1, false);
  path(ctx, [[-0.48 * r, -0.14 * r], [-0.29 * r, -0.22 * r], [-0.10 * r, -0.04 * r], [-0.26 * r, 0.09 * r]], '#3e2530');
  path(ctx, [[0.27 * r, 0.29 * r], [0.39 * r, 0.15 * r], [0.56 * r, 0.26 * r], [0.43 * r, 0.43 * r]], '#7f4845');
  if (rock.tumbler) {
    arc(ctx, 0, 0, r + 5, '#ffae7ca0', 1, -0.6, 0.8);
    arc(ctx, 0, 0, r + 5, '#ffae7ca0', 1, 2.55, 3.95);
  }
  ctx.restore();
}

function parcel(ctx, x, y, express, time, scale = 1) {
  const color = express ? INK.gold : INK.amber;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  const signal = (1 + Math.sin(time * (express ? 12 : 5))) / 2;
  glow(ctx, 0, 0, 32, express ? '#ffcf6479' : '#ff9a4855');
  ctx.globalAlpha = 0.38 + signal * 0.45;
  path(ctx, [[0, -21], [21, 0], [0, 21], [-21, 0]], null, color, 1);
  ctx.globalAlpha = 1;
  path(ctx, [[0, -12], [12, -5], [12, 6], [0, 13], [-12, 6], [-12, -5]], '#4b2833', color, 1.6);
  path(ctx, [[0, -12], [12, -5], [0, 2], [-12, -5]], color);
  path(ctx, [[0, 2], [12, -5], [12, 6], [0, 13]], '#9a592f');
  line(ctx, 0, 2, 0, 12, color);
  line(ctx, -5, -9, 6, -2, '#fff3c8', 2);
  if (express) type(ctx, 'EXPRESS', 0, 29, 9, color, { align: 'center', spacing: 1 });
  ctx.restore();
}

function dock(ctx, port, time, active) {
  const { x, y, radius, name } = port;
  ctx.save();
  ctx.translate(x, y);
  glow(ctx, 0, 0, radius * 2.2, active ? '#68ffb650' : '#68ffb627');
  arc(ctx, 0, 0, radius + 11 + Math.sin(time * 4) * 4, '#9affce49');
  ctx.fillStyle = '#0a2b2bdb';
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, TAU);
  ctx.fill();
  arc(ctx, 0, 0, radius - 7, '#7dfbab55');
  for (let index = 0; index < 4; index++) {
    const angle = time * 0.65 + index * TAU / 4;
    arc(ctx, 0, 0, radius, INK.green, 2.8, angle, angle + 1.15);
  }
  path(ctx, [[-9, 0], [0, 9], [9, 0], [0, -9]], null, INK.green, 1.5);
  line(ctx, -18, 0, -12, 0, INK.green);
  line(ctx, 12, 0, 18, 0, INK.green);
  type(ctx, `DOCK ${name}`, 0, radius + 20, 11, INK.green, { align: 'center', spacing: 2 });
  ctx.restore();
}

function ship(ctx, craft, cargo, time, scale = 1) {
  const { x, y, angle, shield, thrust } = craft;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  if (shield) arc(ctx, 0, 0, 24, Math.sin(time * 36) > 0 ? '#80f4ff' : '#80f4ff65');
  ctx.rotate(angle);
  glow(ctx, -5, 0, 37, '#4be8ff49');
  if (thrust) {
    const tail = -35 - Math.sin(time * 55) * 6;
    path(ctx, [[-10, -6], [tail, 0], [-10, 6]], '#1c99e781');
    path(ctx, [[-9, -3], [tail + 9, 0], [-9, 3]], '#a2fdff');
  }
  path(ctx, [[-16, -13], [-4, -9], [16, -5], [24, 0], [16, 5], [-4, 9], [-16, 13], [-12, 3], [-16, 0], [-12, -3]], '#16718b', INK.cyan, 1.5);
  path(ctx, [[-15, -12], [19, -2], [-5, -2], [-11, -5]], '#8cf6ff');
  path(ctx, [[-14, 12], [-2, 7], [16, 3], [-8, 4]], '#2bb4cf');
  path(ctx, [[6, -4], [14, 0], [6, 4], [-3, 2], [-3, -2]], '#091f37', '#c9faff');
  line(ctx, -12, -2, -16, -2, '#fff');
  line(ctx, -12, 2, -16, 2, '#fff');
  if (cargo) {
    ctx.setLineDash([2, 3]);
    line(ctx, -17, 0, -33, 0, INK.amber);
    ctx.setLineDash([]);
    ctx.translate(-38, 0);
    ctx.rotate(-angle);
    parcel(ctx, 0, 0, cargo.express, time, 0.68);
  }
  ctx.restore();
}

function course(ctx, w) {
  if (!w.cargo) return;
  const craft = w.ship;
  const port = w.docks.reduce((a, b) => Math.hypot(craft.x - a.x, craft.y - a.y) <
    Math.hypot(craft.x - b.x, craft.y - b.y) ? a : b);
  const theta = Math.atan2(port.y - craft.y, port.x - craft.x);
  const x = Math.cos(theta);
  const y = Math.sin(theta);
  ctx.setLineDash([2, 9]);
  line(ctx, craft.x + x * 32, craft.y + y * 32, port.x - x * port.radius, port.y - y * port.radius, '#99ffd48a');
  ctx.setLineDash([]);
}

function effects(ctx, fx) {
  for (const mote of fx.flecks) {
    ctx.globalAlpha = Math.max(0, mote.life / mote.max);
    line(ctx, mote.x, mote.y, mote.x - mote.vx * 0.053, mote.y - mote.vy * 0.053, mote.color, 1.7);
  }
  for (const popup of fx.labels) {
    ctx.globalAlpha = Math.min(1, popup.life * 3);
    ctx.fillStyle = '#101525ec';
    ctx.fillRect(popup.x - 58, popup.y - 10, 116, 20);
    type(ctx, popup.text, popup.x, popup.y, 10, popup.color, { align: 'center' });
  }
  ctx.globalAlpha = 1;
}

function telemetry(ctx, w, muted) {
  const middle = width / 2;
  type(ctx, 'WAVE', 32, 26, 11, INK.quiet, { spacing: 3 });
  type(ctx, String(w.wave).padStart(2, '0'), 30, 53, 34, INK.white);
  type(ctx, `DELIVERIES ${w.progress}/${w.rules.quota}`, 88, 51, 11, INK.cyan);
  for (let i = 0; i < w.rules.quota; i++) {
    ctx.fillStyle = i < w.progress ? INK.cyan : '#274459';
    ctx.fillRect(89 + i * 14, 67, 10, 3);
  }
  type(ctx, 'SCORE', middle, 24, 11, INK.quiet, { align: 'center', spacing: 4 });
  type(ctx, scoreText(w.score), middle, 52, 33, INK.white, { align: 'center', spacing: 3 });
  const combo = Math.min(SCORE.maxCombo, w.chain);
  type(ctx, `COMBO ×${Math.max(1, combo)}`, 401, 80, 10, combo > 1 ? INK.green : INK.quiet);
  for (let i = 0; i < SCORE.maxCombo; i++) {
    ctx.fillStyle = i < combo ? INK.green : '#263b4d';
    ctx.fillRect(474 + 22 * i, 77, 18, 5);
  }
  type(ctx, 'HULL', 927, 26, 11, INK.quiet, { align: 'right', spacing: 3 });
  for (let i = 0; i < 3; i++) {
    const x = 853 + 31 * i;
    const live = i < w.hull;
    path(ctx, [[x, 57], [x + 10, 46], [x + 20, 57], [x + 10, 63]],
      live ? '#2a94a6' : '#1b2637', live ? INK.cyan : '#546879', 1.4);
  }
  type(ctx, muted ? 'M  SOUND OFF' : 'M  SOUND ON', 927, 81, 9, INK.quiet, { align: 'right', spacing: 1 });

  type(ctx, 'WASD / ARROWS  THRUST', 32, 569, 11, INK.quiet);
  type(ctx, 'P  PAUSE     R  RESTART', 928, 569, 11, INK.quiet, { align: 'right' });
  const express = w.cargo?.express ? w.cargo : w.parcels.find(item => item.express);
  if (express && w.state === 'playing') {
    const fraction = Math.max(0, express.life / SCORE.expressLife);
    type(ctx, `EXPRESS  ${express.life.toFixed(1)}s`, middle, 564, 11, INK.gold, { align: 'center', spacing: 1 });
    ctx.fillStyle = '#493c30';
    ctx.fillRect(395, 578, 170, 4);
    ctx.fillStyle = INK.gold;
    ctx.fillRect(395, 578, 170 * fraction, 4);
  } else {
    const task = w.cargo ? 'CARGO ABOARD · REACH A GREEN DOCK' : 'FLY INTO A GLOWING PARCEL';
    if (w.state === 'playing') type(ctx, task, middle, 570, 10, INK.cyan, { align: 'center', spacing: 1 });
  }
}

function panel(ctx, x, y, w, h, edge) {
  const corners = [[x, y], [x + w - 21, y], [x + w, y + 21], [x + w, y + h],
    [x + 21, y + h], [x, y + h - 21]];
  ctx.shadowColor = '#000a';
  ctx.shadowBlur = 20;
  path(ctx, corners, '#0a1527f5', '#405b70');
  ctx.shadowBlur = 0;
  line(ctx, x, y, x + 69, y, edge, 2);
  line(ctx, x + w - 69, y + h, x + w, y + h, edge, 2);
}

function title(ctx, w, time) {
  panel(ctx, 133, 153, 694, 332, INK.cyan);
  ctx.save();
  ctx.beginPath();
  ctx.rect(135, 154, 690, 249);
  ctx.clip();
  glow(ctx, 669, 294, 232, '#254c68');
  ctx.save();
  ctx.translate(680, 303);
  ctx.rotate(-0.48);
  ctx.scale(1, 0.58);
  for (const radius of [64, 91, 117, 144]) arc(ctx, 0, 0, radius, '#70cde650');
  ctx.restore();
  line(ctx, 571, 302, 793, 302, '#6bdcff31');
  line(ctx, 680, 207, 680, 398, '#6bdcff31');
  ship(ctx, { x: 685, y: 301, angle: -0.54, thrust: true, shield: 0 }, { express: false }, time, 3.35);
  ctx.restore();

  const heading = { family: sans, weight: 900 };
  type(ctx, 'STARLIGHT', 163, 227, 58, INK.white, heading);
  type(ctx, 'COURIER', 161, 290, 69, INK.cyan, heading);
  type(ctx, 'Catch parcels. Deliver to green docks.', 167, 344, 13, INK.white);
  type(ctx, 'Dodge rocks. Keep the streak alive.', 167, 366, 13, INK.quiet);

  path(ctx, [[166, 406], [356, 406], [368, 418], [368, 446], [166, 446]], INK.cyan);
  type(ctx, 'PRESS ENTER TO FLY', 267, 427, 12, '#091c2c', { align: 'center', spacing: 1 });
  type(ctx, `BEST  ${scoreText(w.best)}`, 791, 428, 12, INK.white, { align: 'right', spacing: 1 });
}

function end(ctx, w) {
  ctx.fillStyle = '#080e1b65';
  ctx.fillRect(left, top, right - left, bottom - top);
  panel(ctx, 258, 160, 444, 331, INK.rust);
  const center = { align: 'center' };
  type(ctx, 'GAME OVER', 480, 207, 42, INK.white, { ...center, family: sans, weight: 900 });
  type(ctx, w.notice, 480, 244, 13, INK.rust, { ...center, spacing: 2 });
  type(ctx, 'FINAL SCORE', 480, 282, 11, INK.quiet, { ...center, spacing: 3 });
  type(ctx, scoreText(w.score), 480, 324, 49, INK.cyan, { ...center, spacing: 4 });
  line(ctx, 295, 366, 665, 366, '#3e5a70');
  for (const [x, tag, value] of [[354, 'BEST SCORE', scoreText(w.best)], [480, 'WAVE', w.wave], [608, 'PARCELS', w.delivered]]) {
    type(ctx, tag, x, 388, 10, INK.quiet, { ...center, spacing: 1 });
    type(ctx, String(value), x, 412, 19, INK.white, center);
  }
  ctx.fillStyle = '#183047';
  ctx.fillRect(339, 443, 282, 29);
  type(ctx, 'Press R to fly again', 480, 459, 13, INK.cyan, center);
}

export function render(ctx, w, muted, idleTime) {
  const time = w.state === 'title' ? idleTime : w.time;
  space(ctx, w, time);
  ctx.save();
  ctx.beginPath();
  ctx.rect(left, top, right - left, bottom - top);
  ctx.clip();
  if (w.shake) ctx.translate(Math.sin(idleTime * 81) * w.shake * 15, Math.cos(idleTime * 94) * w.shake * 12);
  course(ctx, w);
  for (const port of w.docks) dock(ctx, port, time, Boolean(w.cargo));
  for (const rock of w.rocks) asteroid(ctx, rock);
  for (const item of w.parcels) parcel(ctx, item.x, item.y, item.express, time);
  if (w.state !== 'over') ship(ctx, w.ship, w.cargo, time);
  effects(ctx, w.fx);
  ctx.restore();
  frame(ctx);
  telemetry(ctx, w, muted);

  if (w.state === 'title') title(ctx, w, time);
  if (w.state === 'over') end(ctx, w);
  if (w.state === 'paused') {
    panel(ctx, 334, 245, 292, 134, INK.cyan);
    type(ctx, 'PAUSED', 480, 291, 35, INK.white, { align: 'center' });
    type(ctx, 'Press P to resume', 480, 340, 13, INK.cyan, { align: 'center' });
  }
  if (w.state === 'playing' && (w.noticeTime > 0 || w.banner > 0)) {
    const hasNotice = w.noticeTime > 0;
    panel(ctx, 371, 126, 218, 32, hasNotice ? INK.rust : INK.cyan);
    type(ctx, hasNotice ? w.notice : `WAVE ${String(w.wave).padStart(2, '0')}`, 480, 143, 13,
      hasNotice ? INK.rust : INK.cyan, { align: 'center', spacing: 1 });
  }
}
