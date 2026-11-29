// The two fighters. Original characters, drawn in code: distinct silhouettes, colours and
// stats, so the match-up is something to learn — Kora out-ranges, Volt out-speeds.
import { MOVES } from './config.js';

export const FIGHTERS = {
  kora: {
    id: 'kora',
    name: 'KORA',
    title: 'Ember Knight',
    body: '#e5484d',
    trim: '#ffb020',
    dark: '#5c1410',
    glow: '#ff7a18',
    walk: 3.2,
    jump: -13.5,
    width: 78,
    height: 152,
    // Damage multipliers over the base move table: heavy hands, slow feet.
    dmg: { light: 1.2, heavy: 1.2, special: 1.1 },
    reach: 10,
    blurb: 'Slow. Heavy. One clean heavy ends rounds.',
  },
  volt: {
    id: 'volt',
    name: 'VOLT',
    title: 'Storm Rogue',
    body: '#38bdf8',
    trim: '#8b5cf6',
    dark: '#0e2a4a',
    glow: '#7dd3fc',
    walk: 4.4,
    jump: -15,
    width: 66,
    height: 146,
    // Damage multipliers: quick hands, lighter hits.
    dmg: { light: 1.0, heavy: 0.9, special: 0.95 },
    reach: 0,
    blurb: 'Fast. Slippery. Wins on combos, not single hits.',
  },
};

/** The resolved move numbers for a fighter's named move (base table x fighter mods). */
export function moveFor(fighter, name) {
  const base = MOVES[name];
  const mult = fighter.dmg[name] ?? 1;
  return {
    ...base,
    range: base.range + fighter.reach,
    dmg: Math.round(base.dmg * mult),
  };
}

/** A fresh fighter state at the given x, facing the given direction (1 right, -1 left). */
export function createFighter(def, x, facing) {
  return {
    def,
    x,
    y: 0, // height above the ground (0 = standing on it)
    vx: 0,
    vy: 0,
    facing,
    hp: 100,
    meter: 0,
    state: 'idle', // idle | walk | jump | attack | block | hit | blockstun | ko
    stateT: 0,
    move: null, // { name, data, hitDone }
    attackKind: null,
    combo: 0,
    comboT: 0,
    maxCombo: 0,
    damageDealt: 0,
    roundsWon: 0,
    blocking: false,
    flash: 0, // frames of white hit-flash left
    walkPhase: 0,
  };
}
