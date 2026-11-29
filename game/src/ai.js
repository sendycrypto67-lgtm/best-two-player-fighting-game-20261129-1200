// The CPU opponent: a readable brain, not a reaction-perfect bot. It walks into range,
// picks a move, blocks when it sees an attack coming, and sometimes jumps or backs off.
// The same shape of scripted input drives the screenshot scenes.
import { createRandom } from './random.js';
import { BUFFER_FRAMES } from './config.js';

/** Decide one frame of input for `me` against `foe`. `brain` holds the CPU's memory. */
export function createBrain(seed) {
  const rng = createRandom(seed);
  return {
    rng,
    plan: null, // { kind, until }
    blockUntil: 0,
    jumpAt: 0,
    frame: 0,
  };
}

export function cpuInput(brain, me, foe) {
  brain.frame += 1;
  const out = { left: false, right: false, jump: false, block: false, press: null };
  if (me.state === 'ko' || foe.state === 'ko') return out;
  const dist = Math.abs(foe.x - me.x);
  const toward = foe.x > me.x ? 'right' : 'left';
  const away = toward === 'right' ? 'left' : 'right';

  // Block when the foe is mid-attack and close: a read, not a reflex — it only
  // works part of the time, so a good player can still open it up.
  if (foe.state === 'attack' && foe.move && foe.stateT < foe.move.data.startup && dist < 200) {
    if (brain.rng.next() < 0.55) {
      out.block = true;
      return out;
    }
  }
  if (brain.frame < brain.blockUntil) {
    out.block = true;
    return out;
  }

  // Pick a fresh plan when the old one ran out.
  if (!brain.plan || brain.frame > brain.plan.until) {
    const roll = brain.rng.next();
    if (dist > 130) {
      brain.plan = { kind: 'approach', until: brain.frame + 40 + Math.floor(brain.rng.next() * 40) };
    } else if (me.meter >= 50 && roll < 0.25) {
      brain.plan = { kind: 'special', until: brain.frame + 10 };
    } else if (roll < 0.55) {
      brain.plan = { kind: 'light', until: brain.frame + 12 };
    } else if (roll < 0.8) {
      brain.plan = { kind: 'heavy', until: brain.frame + 18 };
    } else if (roll < 0.9) {
      brain.plan = { kind: 'retreat', until: brain.frame + 30 };
    } else {
      brain.plan = { kind: 'jump', until: brain.frame + 20 };
    }
  }

  switch (brain.plan.kind) {
    case 'approach':
      out[toward] = true;
      break;
    case 'retreat':
      out[away] = true;
      if (me.hp < 30 && brain.rng.next() < 0.1) out.block = true;
      break;
    case 'jump':
      out.jump = true;
      out[toward] = true;
      break;
    case 'light':
    case 'heavy':
    case 'special':
      if (brain.frame === brain.plan.until - 10 || brain.plan.fired !== true) {
        // Fire once, at the plan's start.
        if (!brain.plan.fired) {
          out.press = brain.plan.kind;
          brain.plan.fired = true;
        }
      }
      break;
    default:
      break;
  }
  return out;
}

/**
 * A scripted exchange for screenshots: an array of [untilFrame, p1, p2] steps, each
 * step an input object. Frames advance the script; after the last step the fighters
 * hold still, so the staged frame is stable. A step's `press` fires once, on the
 * first frame of that step, into the persistent buffer `inputs` carries — exactly
 * like the live keyboard input, so a press during recovery still comes out.
 * `cursor` ({ step: -1 }) tracks the current step.
 */
export function scriptInput(script, frame, cursor, inputs) {
  let idx = script.length - 1;
  for (let i = 0; i < script.length; i += 1) {
    if (frame < script[i][0]) {
      idx = i;
      break;
    }
  }
  const step = script[idx];
  const first = cursor.step !== idx;
  cursor.step = idx;
  const apply = (target, raw) => {
    target.left = !!raw.left;
    target.right = !!raw.right;
    target.jump = !!raw.jump;
    target.block = !!raw.block;
    if (first && raw.press) target.buffer.push({ kind: raw.press, age: 0 });
  };
  apply(inputs.p1, step[1] || {});
  apply(inputs.p2, step[2] || {});
  for (const t of [inputs.p1, inputs.p2]) {
    for (const b of t.buffer) b.age += 1;
    t.buffer = t.buffer.filter((b) => b.age <= BUFFER_FRAMES);
  }
  return inputs;
}
