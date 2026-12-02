export const FIELD = { width: 960, height: 600, left: 32, right: 928, top: 111, bottom: 543 };
export const FLIGHT = { thrust: 830, drag: 2.85, speed: 285, radius: 10, hull: 3, shield: 1.6 };
export const SCORE = { parcel: 50, express: 150, near: 10, maxCombo: 4, expressLife: 8 };
export const INK = {
  navy: '#081324', cyan: '#60ecff', cyanLight: '#d7faff', white: '#f0f7ff',
  quiet: '#94abc4', green: '#89ffc2', amber: '#ffad59', gold: '#ffe376', rust: '#ff906f',
};
export const STEP = 1 / 120;

export function sector(wave) {
  return {
    rocks: Math.min(26, 3 + wave * 2),
    drift: Math.min(140, 30 + wave * 10),
    parcels: Math.min(6, 2 + Math.floor(wave / 2)),
    quota: 3 + Math.min(4, wave - 1),
  };
}
