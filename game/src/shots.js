// The screenshot scenes behind ?shot=menu|fight|ko|result. Each one plays the real
// rules forward from a fresh world with scripted inputs, so the frame is what a real
// match looks like — a hit landing, a KO, a finished result card — and the same script
// always gives the same frame.
import { SCREEN_FIGHT, SCREEN_MATCH_END, SCREEN_MENU, SCREEN_ROUND_END, endRoundForShot, startMatch } from './world.js';
import { scriptInput } from './ai.js';

// [untilFrame, p1 input, p2 input]. A step holds until its frame, then the next takes over.
const FIGHT_SCRIPT = [
  [45, { right: true }, { left: true }],
  [48, { press: 'light' }, { left: true }],
  [58, {}, {}],
  [62, { press: 'light' }, { press: 'light' }],
  [80, {}, {}],
  [82, { press: 'heavy' }, {}],
  [120, {}, {}],
];

const KO_SCRIPT = [
  [40, { right: true }, { left: true }],
  [44, { press: 'heavy' }, {}],
  [120, {}, {}],
];

function runScript(world, script, frames) {
  const cursor = { step: -1 };
  const blank = () => ({ left: false, right: false, jump: false, block: false, buffer: [] });
  const inputs = { p1: blank(), p2: blank() };
  for (let frame = 0; frame < frames; frame += 1) {
    scriptInput(script, frame, cursor, inputs);
    world.stepInputs(inputs);
    if (world.screen === SCREEN_ROUND_END) break;
  }
}

/**
 * Set `world` to the named scene and return what to draw over it.
 * menu: title screen. fight: mid-exchange with a combo and sparks. ko: the K.O.
 * banner over a fallen fighter. result: the finished match card.
 */
export function stageShot(name, world) {
  if (name === 'menu') {
    return { screen: SCREEN_MENU, best: 0, share: '' };
  }
  if (name === 'result') {
    startMatch(world, false);
    world.p1.roundsWon = 2;
    world.p2.roundsWon = 1;
    world.p1.damageDealt = 132;
    world.p2.damageDealt = 98;
    world.p1.maxCombo = 7;
    world.p2.maxCombo = 4;
    world.p1.hp = 34;
    world.p2.hp = 0;
    world.p2.state = 'ko';
    world.matchTime = 96;
    endRoundForShot(world, world.p1);
    return { screen: SCREEN_MATCH_END, best: 0, share: world.shareLine() };
  }
  startMatch(world, false);
  if (name === 'ko') {
    world.p2.hp = 6;
    runScript(world, KO_SCRIPT, 120);
    // Let the K.O. banner pop in fully before the frame is taken.
    for (let i = 0; i < 15; i += 1) world.stepInputs({ p1: {}, p2: {} });
    return { screen: world.screen, best: 0, share: '' };
  }
  runScript(world, FIGHT_SCRIPT, 94);
  return { screen: SCREEN_FIGHT, best: 0, share: '' };
}
