// EMBER CLASH — tuning and constants. One place for every number the fight runs on,
// so a balance change is a one-line edit here and nowhere else.
export const VIEW = { width: 1280, height: 720 };
export const GROUND_Y = 640;
export const FIGHTER_SCALE = 1.5; // visual scale of the fighters over their logic size
export const STAGE = { left: 40, right: 1240 };
export const STEP = 1 / 60;
export const ROUND_TIME = 60; // seconds
export const ROUNDS_TO_WIN = 2;
export const MAX_HP = 100;
export const MAX_METER = 100;
export const SPECIAL_COST = 50;
export const GRAVITY = 0.8;
export const COMBO_WINDOW = 45; // frames: a hit inside this after the last one extends the combo
export const BUFFER_FRAMES = 10; // frames: an attack pressed early still comes out
export const BEST_KEY = 'ember-clash-best';

// Colours: one main (ember orange) + one accent (storm cyan). Everything else is a shade of them.
export const COLORS = {
  ember: '#ff7a18',
  emberDeep: '#e5484d',
  storm: '#38bdf8',
  stormDeep: '#8b5cf6',
  ink: '#14091f',
  panel: '#1d1026',
  gold: '#ffb020',
  white: '#fff7ed',
  muted: '#b8a6c9',
};

// The move table: distinct reach, startup and recovery per move is the match-up.
// startup/active/recover are frames; range is px from the attacker's centre;
// kb is knockback px/frame; meter is gained on hit; hitstop is frozen frames on hit.
export const MOVES = {
  light: { startup: 4, active: 3, recover: 8, range: 78, dmg: 5, kb: 3, meter: 8, hitstop: 4 },
  heavy: { startup: 10, active: 4, recover: 16, range: 100, dmg: 10, kb: 8, meter: 12, hitstop: 7 },
  special: { startup: 8, active: 6, recover: 20, range: 135, dmg: 16, kb: 14, meter: 0, hitstop: 10 },
};

// Controls: two players, one keyboard. P1 left hand, P2 right hand + arrows.
export const CONTROLS = {
  p1: { left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS', light: 'KeyF', heavy: 'KeyG', special: 'KeyH' },
  p2: { left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown', light: 'KeyJ', heavy: 'KeyK', special: 'KeyL' },
};
