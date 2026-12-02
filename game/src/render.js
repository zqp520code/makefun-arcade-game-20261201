// All canvas drawing: starfield, ship, asteroids, parcels, dock ring, particles,
// popups, the HUD and the title / pause / game-over screens. The renderer scales
// the fixed 1280x720 playfield to whatever window it is given.

import { COMBO, FIELD, FONT, PALETTE, PARCEL, SHIP } from './config.js';
import { makeRng } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

const STARS = (() => {
  const rng = makeRng(99);
  const stars = [];
  for (let i = 0; i < 150; i += 1) {
    stars.push({ x: rng() * FIELD.width, y: rng() * FIELD.height, r: 0.6 + rng() * 1.8, layer: rng() < 0.5 ? 0.4 : 1, tw: rng() * 6.28 });
  }
  return stars;
})();

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawStarfield(ctx, time) {
  const grad = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  grad.addColorStop(0, PALETTE.spaceA);
  grad.addColorStop(1, PALETTE.spaceB);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  for (const s of STARS) {
    const a = 0.35 + 0.45 * (0.5 + 0.5 * Math.sin(time * 0.8 + s.tw));
    ctx.globalAlpha = a * s.layer;
    ctx.fillStyle = PALETTE.star;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // A faint nebula wash so the field is not flat black.
  const neb = ctx.createRadialGradient(980, 180, 20, 980, 180, 420);
  neb.addColorStop(0, 'rgba(80, 60, 160, 0.20)');
  neb.addColorStop(1, 'rgba(80, 60, 160, 0)');
  ctx.fillStyle = neb;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  const neb2 = ctx.createRadialGradient(220, 560, 20, 220, 560, 380);
  neb2.addColorStop(0, 'rgba(20, 120, 140, 0.16)');
  neb2.addColorStop(1, 'rgba(20, 120, 140, 0)');
  ctx.fillStyle = neb2;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
}

function drawDock(ctx, dock, time) {
  const pulse = 1 + 0.08 * Math.sin(time * 3 + dock.phase);
  const r = dock.radius * pulse;
  ctx.save();
  ctx.globalAlpha = 0.16;
  ctx.fillStyle = PALETTE.dock;
  ctx.beginPath();
  ctx.arc(dock.x, dock.y, r + 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = PALETTE.dock;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(dock.x, dock.y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = PALETTE.dockGlow;
  ctx.lineWidth = 2;
  ctx.setLineDash([10, 8]);
  ctx.lineDashOffset = -time * 30;
  ctx.beginPath();
  ctx.arc(dock.x, dock.y, r - 9, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  // Landing pad chevrons pointing in.
  ctx.fillStyle = PALETTE.dock;
  ctx.font = `bold 22px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('DOCK', dock.x, dock.y);
  ctx.restore();
}

function drawParcel(ctx, p, time) {
  ctx.save();
  ctx.translate(p.x, p.y);
  const blink = p.express ? 0.55 + 0.45 * Math.sin(p.blink) : 1;
  ctx.globalAlpha = 0.25 * blink;
  ctx.fillStyle = p.express ? PALETTE.express : PALETTE.parcel;
  ctx.beginPath();
  ctx.arc(0, 0, p.radius + 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.rotate(Math.sin(time * 1.5 + p.blink * 0.3) * 0.15);
  ctx.fillStyle = p.express ? PALETTE.express : PALETTE.parcel;
  roundRect(ctx, -p.radius, -p.radius, p.radius * 2, p.radius * 2, 4);
  ctx.fill();
  ctx.strokeStyle = '#7a4d00';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Tape cross and label.
  ctx.strokeStyle = 'rgba(122, 77, 0, 0.8)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-p.radius, 0);
  ctx.lineTo(p.radius, 0);
  ctx.moveTo(0, -p.radius);
  ctx.lineTo(0, p.radius);
  ctx.stroke();
  if (p.express) {
    ctx.fillStyle = '#7a4d00';
    ctx.font = `bold 11px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('EXP', 0, -p.radius - 12);
    // Expiry ring.
    ctx.strokeStyle = PALETTE.express;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, p.radius + 6, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * p.life) / PARCEL.expressLifetime);
    ctx.stroke();
  }
  ctx.restore();
}

function drawAsteroid(ctx, rock) {
  ctx.save();
  ctx.translate(rock.x, rock.y);
  ctx.rotate(rock.angle);
  ctx.beginPath();
  const points = 9;
  for (let i = 0; i < points; i += 1) {
    const a = (i / points) * Math.PI * 2;
    const wobble = 1 + 0.22 * Math.sin(rock.seed + i * 2.3);
    const r = rock.radius * wobble;
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fillStyle = PALETTE.asteroid;
  ctx.fill();
  ctx.strokeStyle = PALETTE.asteroidDark;
  ctx.lineWidth = 3;
  ctx.stroke();
  // Craters.
  ctx.fillStyle = 'rgba(90, 30, 15, 0.55)';
  for (let i = 0; i < rock.craters; i += 1) {
    const a = rock.seed + i * 2.1;
    const cx = Math.cos(a) * rock.radius * 0.4;
    const cy = Math.sin(a * 1.3) * rock.radius * 0.4;
    ctx.beginPath();
    ctx.arc(cx, cy, rock.radius * 0.22, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawShip(ctx, ship, thrusting, time) {
  ctx.save();
  ctx.translate(ship.x, ship.y);
  const blink = ship.invuln > 0 && Math.floor(time * 12) % 2 === 0;
  ctx.globalAlpha = blink ? 0.35 : 1;
  ctx.rotate(ship.angle);
  if (thrusting) {
    const flame = 14 + Math.random() * 10;
    ctx.fillStyle = '#ffb02e';
    ctx.beginPath();
    ctx.moveTo(-14, -6);
    ctx.lineTo(-14 - flame, 0);
    ctx.lineTo(-14, 6);
    ctx.closePath();
    ctx.fill();
  }
  // Courier hull: a dart with cargo wings.
  ctx.fillStyle = PALETTE.ship;
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.lineTo(-12, -13);
  ctx.lineTo(-7, 0);
  ctx.lineTo(-12, 13);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = PALETTE.shipDark;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#e8fbff';
  ctx.beginPath();
  ctx.arc(6, 0, 4.5, 0, Math.PI * 2);
  ctx.fill();
  // The parcel on board rides on the back.
  if (ship.carrying) {
    ctx.fillStyle = ship.carrying.express ? PALETTE.express : PALETTE.parcel;
    roundRect(ctx, -16, -7, 12, 14, 2);
    ctx.fill();
    ctx.strokeStyle = '#7a4d00';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  ctx.restore();
}

function drawParticles(ctx, particles) {
  for (const p of particles.items) {
    if (!p.active) continue;
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawPopups(ctx, popups) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const p of popups) {
    ctx.globalAlpha = Math.min(1, p.life);
    ctx.font = `bold 20px ${FONT}`;
    ctx.fillStyle = p.color;
    ctx.fillText(p.text, p.x, p.y);
  }
  ctx.globalAlpha = 1;
}

function drawHullPips(ctx, hull, x, y) {
  for (let i = 0; i < 3; i += 1) {
    const px = x + i * 34;
    ctx.save();
    ctx.translate(px, y);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = i < hull ? PALETTE.ship : 'rgba(139, 150, 194, 0.35)';
    ctx.beginPath();
    ctx.moveTo(12, 0);
    ctx.lineTo(-8, -8);
    ctx.lineTo(-4, 0);
    ctx.lineTo(-8, 8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function drawHud(ctx, w, time) {
  // Top bar.
  ctx.fillStyle = 'rgba(7, 11, 29, 0.72)';
  ctx.fillRect(0, 0, FIELD.width, 58);
  ctx.strokeStyle = 'rgba(139, 150, 194, 0.4)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, 58);
  ctx.lineTo(FIELD.width, 58);
  ctx.stroke();

  // Wave, top-left.
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 26px ${FONT}`;
  ctx.fillText(`WAVE ${w.wave}`, 20, 30);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `15px ${FONT}`;
  ctx.fillText(`${w.deliveredInWave}/${3 + w.wave} delivered`, 20, 52 - 12 + 30);

  // Score, top-centre.
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 34px ${FONT}`;
  ctx.fillText(`${w.score}`, FIELD.width / 2, 24);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `13px ${FONT}`;
  ctx.fillText('SCORE', FIELD.width / 2, 48);

  // Combo meter, under the score.
  if (w.combo > 1) {
    const label = `COMBO x${w.combo}`;
    ctx.font = `bold 18px ${FONT}`;
    const tw = ctx.measureText(label).width;
    ctx.fillStyle = 'rgba(255, 122, 217, 0.18)';
    roundRect(ctx, FIELD.width / 2 - tw / 2 - 10, 56, tw + 20, 24, 12);
    ctx.fill();
    ctx.fillStyle = PALETTE.combo;
    ctx.fillText(label, FIELD.width / 2, 68);
  }

  // Hull pips, top-right.
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `13px ${FONT}`;
  ctx.fillText('HULL', FIELD.width - 20, 14);
  drawHullPips(ctx, w.hull, FIELD.width - 20 - 3 * 34 + 14, 34);

  // Express timer bar, when an express parcel is on the field or on board.
  const activeExpress = w.parcels.find((p) => p.express) || (w.ship.carrying && w.ship.carrying.express ? w.ship.carrying : null);
  if (activeExpress) {
    const frac = Math.max(0, activeExpress.life / PARCEL.expressLifetime);
    const bw = 220;
    const bx = FIELD.width / 2 - bw / 2;
    const by = 92;
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.express;
    ctx.font = `bold 14px ${FONT}`;
    ctx.fillText('EXPRESS — DELIVER FAST!', FIELD.width / 2, by - 8);
    ctx.fillStyle = 'rgba(139, 150, 194, 0.35)';
    roundRect(ctx, bx, by, bw, 10, 5);
    ctx.fill();
    ctx.fillStyle = frac < 0.35 ? PALETTE.danger : PALETTE.express;
    roundRect(ctx, bx, by, bw * frac, 10, 5);
    ctx.fill();
  }

  // Carrying hint (only while still flying).
  if (w.ship.carrying && !w.over) {
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.dock;
    ctx.font = `bold 16px ${FONT}`;
    ctx.fillText('CARRYING — FLY TO THE GREEN DOCK RING', FIELD.width / 2, FIELD.height - 18);
  }
}

function drawBanner(ctx, w) {
  if (w.bannerTime <= 0 || !w.banner) return;
  const a = Math.min(1, w.bannerTime * 2);
  ctx.save();
  ctx.globalAlpha = a;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `bold 44px ${FONT}`;
  ctx.fillStyle = PALETTE.text;
  ctx.shadowColor = '#37e0ff';
  ctx.shadowBlur = 24;
  ctx.fillText(w.banner, FIELD.width / 2, 190);
  ctx.restore();
}

function drawTitle(ctx, w, best) {
  ctx.fillStyle = 'rgba(7, 11, 29, 0.62)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.ship;
  ctx.font = `bold 76px ${FONT}`;
  ctx.shadowColor = '#37e0ff';
  ctx.shadowBlur = 30;
  ctx.fillText('STARLIGHT', FIELD.width / 2, 190);
  ctx.fillText('COURIER', FIELD.width / 2, 272);
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.text;
  ctx.font = `22px ${FONT}`;
  ctx.fillText('Catch the glowing parcels. Fly them to the green dock ring.', FIELD.width / 2, 350);
  ctx.fillText('Dodge the rocks — every hit costs a hull.', FIELD.width / 2, 382);
  ctx.fillStyle = PALETTE.express;
  ctx.font = `bold 20px ${FONT}`;
  ctx.fillText('Gold EXPRESS parcels pay triple — but they expire in 8 seconds.', FIELD.width / 2, 424);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `19px ${FONT}`;
  ctx.fillText('Arrows / WASD to thrust    •    P pause    •    M mute    •    R restart', FIELD.width / 2, 486);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 26px ${FONT}`;
  const pulse = 0.7 + 0.3 * Math.sin(Date.now() / 350);
  ctx.globalAlpha = pulse;
  ctx.fillText('PRESS ENTER TO FLY', FIELD.width / 2, 556);
  ctx.globalAlpha = 1;
  if (best > 0) {
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `18px ${FONT}`;
    ctx.fillText(`BEST SCORE  ${best}`, FIELD.width / 2, 606);
  }
}

function drawGameOver(ctx, w, best) {
  ctx.fillStyle = 'rgba(7, 11, 29, 0.78)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.danger;
  ctx.font = `bold 64px ${FONT}`;
  ctx.shadowColor = '#ff5a5a';
  ctx.shadowBlur = 26;
  ctx.fillText('GAME OVER', FIELD.width / 2, 170);
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 30px ${FONT}`;
  ctx.fillText(`FINAL SCORE   ${w.score}`, FIELD.width / 2, 258);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `22px ${FONT}`;
  ctx.fillText(`BEST  ${Math.max(best, w.score)}      •      WAVE REACHED  ${w.wave}`, FIELD.width / 2, 312);
  ctx.fillText(`PARCELS DELIVERED  ${w.delivered}      •      NEAR MISSES  ${w.nearMisses}`, FIELD.width / 2, 348);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 26px ${FONT}`;
  const pulse = 0.7 + 0.3 * Math.sin(Date.now() / 350);
  ctx.globalAlpha = pulse;
  ctx.fillText('PRESS R TO FLY AGAIN', FIELD.width / 2, 430);
  ctx.globalAlpha = 1;
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(7, 11, 29, 0.6)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 48px ${FONT}`;
  ctx.fillText('PAUSED', FIELD.width / 2, FIELD.height / 2 - 20);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `20px ${FONT}`;
  ctx.fillText('Press P to resume', FIELD.width / 2, FIELD.height / 2 + 30);
}

/**
 * Draw one frame. `screen` is SCREEN_TITLE, SCREEN_PLAY or SCREEN_OVER.
 * `view` is { width, height } in CSS pixels; `dpr` the device pixel ratio.
 */
export function render(ctx, view, dpr, world, particles, screen, best, opts) {
  const w = world;
  const scale = Math.min(view.width / FIELD.width, view.height / FIELD.height);
  const ox = (view.width - FIELD.width * scale) / 2;
  const oy = (view.height - FIELD.height * scale) / 2;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = PALETTE.backdrop;
  ctx.fillRect(0, 0, view.width, view.height);
  ctx.translate(ox, oy);
  ctx.scale(scale, scale);
  if (w.shake > 0) {
    const s = w.shake * 14;
    ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
  }
  const time = opts.time;
  drawStarfield(ctx, time);
  for (const dock of w.docks) drawDock(ctx, dock, time);
  for (const p of w.parcels) drawParcel(ctx, p, time);
  for (const rock of w.asteroids) drawAsteroid(ctx, rock);
  drawParticles(ctx, particles);
  drawShip(ctx, w.ship, opts.thrusting, time);
  drawPopups(ctx, w.popups);
  drawHud(ctx, w, time);
  drawBanner(ctx, w);
  if (screen === SCREEN_TITLE) drawTitle(ctx, w, best);
  else if (screen === SCREEN_OVER) drawGameOver(ctx, w, best);
  else if (w.paused) drawPaused(ctx);
}
