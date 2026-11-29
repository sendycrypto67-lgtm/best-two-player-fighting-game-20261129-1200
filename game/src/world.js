// The match: screens, rounds, timer, stats and the events the renderer and the
// sound engine react to. The world owns no DOM and no canvas: it steps the fight.
import { ROUND_TIME, ROUNDS_TO_WIN, STEP } from './config.js';
import { FIGHTERS, createFighter } from './fighters.js';
import { updateFighter } from './combat.js';

export const SCREEN_MENU = 'menu';
export const SCREEN_FIGHT = 'fight';
export const SCREEN_ROUND_END = 'roundEnd';
export const SCREEN_MATCH_END = 'matchEnd';
export const SCREEN_PAUSED = 'paused';

export function createWorld() {
  const world = {
    screen: SCREEN_MENU,
    cpuMode: false,
    round: 1,
    timer: ROUND_TIME,
    p1: createFighter(FIGHTERS.kora, 420, 1),
    p2: createFighter(FIGHTERS.volt, 860, -1),
    banner: null, // { text, sub, t, total }
    hitstop: 0,
    shake: 0,
    slowmo: 0,
    roundEndT: 0,
    roundWinner: null,
    matchWinner: null,
    matchTime: 0,
    // Particles and floating text the renderer draws; the world steps them.
    sparks: [],
    floaters: [],
    embers: [],
    events: [], // sound events, drained by main: 'punch' | 'block' | 'ko' | 'bell' | 'special' | 'jump'
    over: false,
  };
  // Step the world with an input object ({ p1, p2 } in input's shape).
  world.stepInputs = (inputs) => stepWorld(world, inputs);
  // The shareable result line for the match card.
  world.shareLine = () => {
    const w = world.matchWinner;
    if (!w) return '';
    const loser = w === world.p1 ? world.p2 : world.p1;
    return `EMBER CLASH — ${w.def.name} wins ${w.roundsWon}-${loser.roundsWon}! Max combo ${w.maxCombo}, ${w.damageDealt} damage. Can you beat that?`;
  };
  resetRound(world);
  return world;
}

/** Fresh positions and HP for a round; round wins and match stats survive. */
export function resetRound(world) {
  const { p1, p2 } = world;
  const w1 = p1.roundsWon;
  const w2 = p2.roundsWon;
  const d1 = p1.damageDealt;
  const d2 = p2.damageDealt;
  const m1 = p1.maxCombo;
  const m2 = p2.maxCombo;
  world.p1 = createFighter(FIGHTERS.kora, 420, 1);
  world.p2 = createFighter(FIGHTERS.volt, 860, -1);
  world.p1.roundsWon = w1;
  world.p2.roundsWon = w2;
  world.p1.damageDealt = d1;
  world.p2.damageDealt = d2;
  world.p1.maxCombo = m1;
  world.p2.maxCombo = m2;
  world.timer = ROUND_TIME;
  world.hitstop = 0;
  world.shake = 0;
  world.slowmo = 0;
  world.roundWinner = null;
  world.sparks = [];
  world.floaters = [];
}

export function startMatch(world, cpuMode) {
  world.cpuMode = cpuMode;
  world.round = 1;
  world.matchTime = 0;
  world.matchWinner = null;
  world.over = false;
  world.p1.roundsWon = 0;
  world.p2.roundsWon = 0;
  world.p1.damageDealt = 0;
  world.p2.damageDealt = 0;
  world.p1.maxCombo = 0;
  world.p2.maxCombo = 0;
  resetRound(world);
  world.screen = SCREEN_FIGHT;
  world.banner = { text: 'ROUND 1', sub: '', t: 0, total: 55 };
  world.events.push('bell');
}

function endRound(world, winner) {
  world.roundWinner = winner;
  if (winner) winner.roundsWon += 1;
  world.screen = SCREEN_ROUND_END;
  world.roundEndT = 0;
  world.slowmo = 26;
  if (winner) {
    world.banner = { text: 'K.O.', sub: `${winner.def.name} takes the round`, t: 0, total: 95 };
    world.events.push('ko');
  } else {
    world.banner = { text: 'TIME UP', sub: 'Draw round — fight it again', t: 0, total: 95 };
    world.events.push('bell');
  }
}

function endMatch(world, winner) {
  world.matchWinner = winner;
  world.screen = SCREEN_MATCH_END;
  world.over = true;
  world.banner = null;
  world.events.push('bell');
}

/** Force a finished match (screenshot staging): winner takes the card, no round counted. */
export function endRoundForShot(world, winner) {
  world.matchWinner = winner;
  world.screen = SCREEN_MATCH_END;
  world.over = true;
  world.banner = null;
}

/**
 * One fixed step of the fight. `inputs` is { p1, p2 } in the input module's shape.
 * The CPU brain fills p2's input when cpuMode is on (main does that before calling).
 */
export function stepWorld(world, inputs) {
  if (world.screen !== SCREEN_FIGHT && world.screen !== SCREEN_ROUND_END) return;
  // Banner and particle clocks always run.
  if (world.banner) {
    world.banner.t += 1;
    if (world.banner.t >= world.banner.total) world.banner = null;
  }
  for (const s of world.sparks) {
    s.life -= 1;
    s.r += 3;
  }
  world.sparks = world.sparks.filter((s) => s.life > 0);
  for (const f of world.floaters) {
    f.life -= 1;
    f.y -= 1.2;
  }
  world.floaters = world.floaters.filter((f) => f.life > 0);
  if (world.shake > 0) world.shake *= 0.86;

  if (world.screen === SCREEN_ROUND_END) {
    world.roundEndT += 1;
    if (world.roundEndT > 110) {
      const winner = world.roundWinner;
      if (winner && winner.roundsWon >= ROUNDS_TO_WIN) {
        endMatch(world, winner);
      } else {
        world.round += 1;
        resetRound(world);
        world.screen = SCREEN_FIGHT;
        world.banner = { text: `ROUND ${world.round}`, sub: '', t: 0, total: 55 };
        world.events.push('bell');
      }
    }
    return;
  }

  // Hitstop freezes the fighters for a few frames: hits read as hits.
  if (world.hitstop > 0) {
    world.hitstop -= 1;
    return;
  }
  // Slow motion after a KO: the world steps at half speed while it lasts.
  if (world.slowmo > 0) {
    world.slowmo -= 1;
    if (world.slowmo % 2 === 0) return;
  }

  const fx = { hits: [], blocks: [], sparks: [], floaters: [], jumps: [], hitstop: 0, shake: 0, ko: false };
  updateFighter(world.p1, world.p2, inputs.p1, fx);
  updateFighter(world.p2, world.p1, inputs.p2, fx);
  world.hitstop = Math.max(world.hitstop, fx.hitstop);
  world.shake = Math.max(world.shake, fx.shake);
  for (const s of fx.sparks) world.sparks.push({ x: s.x, y: s.y, life: 12, r: 6, kind: s.kind });
  // Stack new damage numbers sideways so two hits never print on top of each other.
  for (const f of fx.floaters) world.floaters.push({ ...f, x: f.x + world.floaters.length * 34 });
  for (const h of fx.hits) world.events.push(h.kind === 'special' ? 'special' : 'punch');
  for (let i = 0; i < fx.blocks.length; i += 1) world.events.push('block');
  for (let i = 0; i < fx.jumps.length; i += 1) world.events.push('jump');

  world.timer -= STEP;
  world.matchTime += STEP;
  if (world.timer <= 0) {
    world.timer = 0;
    const winner = world.p1.hp === world.p2.hp ? null : world.p1.hp > world.p2.hp ? world.p1 : world.p2;
    endRound(world, winner);
    return;
  }
  if (fx.ko) {
    const winner = world.p1.hp <= 0 ? world.p2 : world.p1;
    endRound(world, winner);
  }
}
