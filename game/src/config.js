// Crimson Clash — every tuning number and colour in one place.
// The fight runs on a fixed 960x540 logical stage; the renderer scales
// it to the window, so no rule below depends on the screen size.

export const STAGE = { width: 960, height: 540, groundY: 462, leftWall: 70, rightWall: 890 };

/** The simulation's fixed step, in seconds: 60 updates a second. */
export const STEP = 1 / 60;

/** Seconds on the round clock, and rounds needed to take the match. */
export const ROUND_TIME = 60;
export const ROUNDS_TO_WIN = 2;

export const FIGHTER = {
  width: 56,
  height: 132,
  walkSpeed: 250,
  jumpSpeed: 640,
  gravity: 1700,
  maxHp: 100,
};

export const PUNCH = {
  range: 74,
  damage: 6,
  startup: 0.07,
  active: 0.09,
  recover: 0.14,
  hitstun: 0.28,
  hitstop: 0.05,
  push: 130,
};

export const KICK = {
  range: 104,
  damage: 11,
  startup: 0.15,
  active: 0.1,
  recover: 0.24,
  hitstun: 0.42,
  hitstop: 0.09,
  push: 260,
};

/** Blocking halves nothing: it turns a hit into 1 chip damage and a short stagger. */
export const BLOCK = { chip: 1, stun: 0.16 };

export const PALETTE = {
  skyTop: '#1a1033',
  skyMid: '#3b1d5a',
  skyLow: '#7a2d5e',
  buildingFar: '#241640',
  buildingNear: '#170f2e',
  windowLit: '#ffd166',
  windowDark: '#3a2b5c',
  crowd: '#0d0a1a',
  floor: '#2b2140',
  floorLine: '#4a3670',
  mat: '#3d2b63',
  matEdge: '#ff2e63',
  crimson: '#ff2e4d',
  crimsonDark: '#a31328',
  azure: '#2ea8ff',
  azureDark: '#0d5cb8',
  skin: '#f2c29b',
  skinDark: '#c98f5f',
  hairDark: '#241a1a',
  text: '#f5f0ff',
  muted: '#b9aed6',
  gold: '#ffd166',
  hpFull: '#37e08b',
  hpLow: '#ff5347',
  spark: '#ffe066',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best result is kept between visits (this browser only). */
export const BEST_KEY = 'crimson-clash.best';

/** The two fighters: same rules, different silhouettes and colours. */
export const FIGHTERS = [
  {
    id: 'crimson',
    name: 'CRIMSON',
    sub: 'THE BRAWLER',
    gi: '#ff2e4d',
    giDark: '#a31328',
    trim: '#ffd166',
    belt: '#ffd166',
    band: '#ff2e4d',
    build: 'stocky',
    hair: 'spiky',
  },
  {
    id: 'azure',
    name: 'AZURE',
    sub: 'THE BLADE',
    gi: '#2ea8ff',
    giDark: '#0d5cb8',
    trim: '#eaf6ff',
    belt: '#eaf6ff',
    band: '#2ea8ff',
    build: 'lean',
    hair: 'ponytail',
  },
];
