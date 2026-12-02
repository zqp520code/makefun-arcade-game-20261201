// Every tuning number and colour in one place. The playfield is a fixed 1280x720
// logical area; the renderer scales it to the window, so no rule below depends on
// the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const SHIP = {
  radius: 16,
  thrust: 900,
  maxSpeed: 340,
  drag: 1.6,
  invulnerable: 2.0,
};

export const LIVES = 3;

/** Parcels: how many the courier must deliver to clear a wave, and how long an express lasts. */
export const PARCEL = {
  radius: 13,
  pickupPoints: 0,
  deliverPoints: 50,
  expressPoints: 150,
  expressLifetime: 8,
  drift: 18,
  /** Deliveries needed to clear wave n: quota(n) = 3 + n (wave 1 needs 4). */
  quotaForWave: (wave) => 3 + wave,
  /** Max parcels drifting at once. */
  maxOnField: 4,
  /** Chance a new parcel is an express one (gold, expiring). */
  expressChance: 0.25,
};

export const COMBO = {
  /** Combo multiplier caps at x4. */
  max: 4,
  /** Points for threading past a rock without touching it. */
  nearMissPoints: 10,
  nearMissRadius: 52,
};

export const ASTEROID = {
  /** Wave n fields this many rocks: 4 + 2n. */
  countForWave: (wave) => 4 + 2 * wave,
  minRadius: 16,
  maxRadius: 38,
  baseSpeed: 55,
  speedPerWave: 12,
  maxSpeed: 190,
  /** From wave 3, tumblers spin and change direction every so often. */
  tumblerFromWave: 3,
  tumblerChance: 0.4,
  retargetEvery: 2.2,
};

export const DOCK = {
  radius: 46,
  /** From wave 5 a second dock appears and both drift slowly. */
  secondDockFromWave: 5,
  driftSpeed: 26,
};

export const WAVE = {
  /** Seconds the wave banner shows between waves. */
  bannerSeconds: 1.4,
  max: 12,
};

export const PALETTE = {
  backdrop: '#070b1d',
  spaceA: '#0a1030',
  spaceB: '#070b1d',
  star: '#cdd8ff',
  ship: '#37e0ff',
  shipDark: '#0e7fa8',
  parcel: '#ffb02e',
  express: '#ffe14d',
  asteroid: '#e2603f',
  asteroidDark: '#8a3220',
  dock: '#4dff88',
  dockGlow: '#1d7a44',
  panel: '#101736',
  text: '#f2f5ff',
  muted: '#8b96c2',
  danger: '#ff5a5a',
  combo: '#ff7ad9',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'starlight-courier.best';
