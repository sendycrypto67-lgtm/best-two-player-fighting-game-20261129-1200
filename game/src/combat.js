// The fight itself: movement, attacks, hitboxes, block, hitstop, combos and meter.
// Pure logic, no DOM: the same file runs in the browser and in a Node test that plays
// a whole match with scripted inputs.
import {
  BUFFER_FRAMES,
  COMBO_WINDOW,
  FIGHTER_SCALE,
  GRAVITY,
  GROUND_Y,
  MAX_METER,
  SPECIAL_COST,
  STAGE,
} from './config.js';
import { moveFor } from './fighters.js';

const STUN = { light: 12, heavy: 18, special: 24 };

/** Begin an attack if the fighter is free; returns true when it started. */
export function startAttack(f, kind) {
  if (f.state === 'ko') return false;
  const air = f.y > 0;
  if (air && kind !== 'light') return false;
  if (kind === 'special' && f.meter < SPECIAL_COST) return false;
  if (f.state !== 'idle' && f.state !== 'walk' && !(air && f.state === 'jump')) return false;
  const data = moveFor(f.def, kind);
  if (kind === 'special') f.meter -= SPECIAL_COST;
  f.state = 'attack';
  f.stateT = 0;
  f.move = { name: kind, data, hitDone: false };
  f.attackKind = kind;
  f.vx = 0;
  return true;
}

/** Is the defender blocking this attack (holding block, grounded, facing the attacker)? */
function isBlocking(def, att) {
  if (!def.blocking || def.y > 0) return false;
  const toward = Math.sign(att.x - def.x) || 1;
  return def.facing === toward;
}

function applyHit(att, def, move, fx) {
  const blocked = isBlocking(def, att);
  const contactX = def.x - def.facing * (def.def.width / 2);
  // Sparks and numbers land on the defender's chest (visual scale applied).
  const chestY = GROUND_Y - 110 * FIGHTER_SCALE;
  if (blocked) {
    def.hp = Math.max(0, def.hp - 1);
    def.state = 'blockstun';
    def.stateT = 0;
    def.vx = att.facing * 4;
    def.meter = Math.min(MAX_METER, def.meter + 4);
    att.meter = Math.min(MAX_METER, att.meter + 4);
    fx.blocks.push({ x: contactX, y: chestY });
    fx.hitstop = Math.max(fx.hitstop, 3);
    fx.shake = Math.max(fx.shake, 2);
    return 'block';
  }
  const dmg = move.dmg;
  def.hp = Math.max(0, def.hp - dmg);
  def.state = def.hp <= 0 ? 'ko' : 'hit';
  def.stateT = 0;
  def._stun = STUN[att.attackKind] ?? 12;
  def.vx = att.facing * move.kb;
  def.flash = 4;
  def.combo = 0;
  def.comboT = 0;
  att.combo += 1;
  att.comboT = COMBO_WINDOW;
  if (att.combo > att.maxCombo) att.maxCombo = att.combo;
  att.damageDealt += dmg;
  att.meter = Math.min(MAX_METER, att.meter + move.meter);
  def.meter = Math.min(MAX_METER, def.meter + 5);
  fx.hits.push({ x: contactX, y: chestY, dmg, combo: att.combo, kind: att.attackKind });
  fx.floaters.push({ x: contactX, y: chestY - 40, text: `-${dmg}`, life: 40 });
  fx.sparks.push({ x: contactX, y: chestY, kind: att.attackKind });
  fx.hitstop = Math.max(fx.hitstop, move.hitstop);
  fx.shake = Math.max(fx.shake, att.attackKind === 'light' ? 2 : att.attackKind === 'heavy' ? 5 : 8);
  return def.hp <= 0 ? 'ko' : 'hit';
}

/** One frame of one fighter. `fx` collects events for the world (hits, sparks, shake). */
export function updateFighter(f, foe, input, fx) {
  if (f.state === 'ko') {
    f.vx *= 0.8;
    f.x += f.vx;
    f.x = Math.min(STAGE.right, Math.max(STAGE.left, f.x));
    return;
  }
  if (f.flash > 0) f.flash -= 1;
  if (f.comboT > 0) {
    f.comboT -= 1;
    if (f.comboT === 0) f.combo = 0;
  }

  // Face the foe whenever free to act.
  if (f.state === 'idle' || f.state === 'walk') {
    f.facing = foe.x >= f.x ? 1 : -1;
  }

  // Attacks come from the buffer first: an attack pressed a few frames early still fires.
  if ((f.state === 'idle' || f.state === 'walk' || f.state === 'jump') && input.buffer.length > 0) {
    const press = input.buffer[0];
    if (startAttack(f, press.kind)) input.buffer.shift();
    else if (press.age > BUFFER_FRAMES) input.buffer.shift();
  }

  switch (f.state) {
    case 'idle':
    case 'walk': {
      const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      if (input.block && f.y === 0) {
        f.state = 'block';
        f.blocking = true;
        f.vx = 0;
      } else if (dir !== 0) {
        f.state = 'walk';
        f.vx = dir * f.def.walk;
        f.walkPhase += 0.25;
      } else {
        f.state = 'idle';
        f.vx = 0;
      }
      if (input.jump && !f._prevJump && f.y === 0) {
        f.vy = f.def.jump;
        f.y = 1;
        f.state = 'jump';
        fx.jumps.push({ x: f.x });
      }
      break;
    }
    case 'jump': {
      const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      f.vx = dir * f.def.walk * 0.9;
      f.vy += GRAVITY;
      f.y += f.vy;
      if (f.y <= 0) {
        f.y = 0;
        f.vy = 0;
        f.state = 'idle';
      }
      break;
    }
    case 'attack': {
      f.stateT += 1;
      const { data } = f.move;
      const total = data.startup + data.active + data.recover;
      // A heavy and a special step into the hit: a small forward drift while active.
      if (f.stateT > data.startup && f.stateT <= data.startup + data.active) {
        if (f.move.name === 'heavy') f.vx = f.facing * 1.2;
        if (f.move.name === 'special') f.vx = f.facing * 2.2;
        if (!f.move.hitDone) {
          const gap = Math.abs(foe.x - f.x) - (f.def.width / 2 + foe.def.width / 2);
          const vertical = Math.abs(f.y - foe.y);
          if (gap < data.range && vertical < 130 && foe.state !== 'ko') {
            f.move.hitDone = true;
            const result = applyHit(f, foe, data, fx);
            if (result === 'ko') fx.ko = true;
          }
        }
      }
      if (f.stateT >= total) {
        f.state = f.y > 0 ? 'jump' : 'idle';
        f.stateT = 0;
        f.move = null;
        f.attackKind = null;
        f.vx = 0;
      }
      break;
    }
    case 'block': {
      f.blocking = true;
      f.vx = 0;
      if (!input.block || f.y > 0) {
        f.state = 'idle';
        f.blocking = false;
      }
      break;
    }
    case 'hit': {
      f.stateT += 1;
      f.x += f.vx;
      f.vx *= 0.85;
      if (f.stateT >= (f._stun ?? 12)) {
        f.state = 'idle';
        f.stateT = 0;
        f.vx = 0;
      }
      break;
    }
    case 'blockstun': {
      f.stateT += 1;
      f.x += f.vx;
      f.vx *= 0.8;
      if (f.stateT >= 10) {
        f.state = 'idle';
        f.stateT = 0;
        f.vx = 0;
      }
      break;
    }
    default:
      break;
  }

  // Walk / jump / attack horizontal motion, then keep both fighters on the stage and apart.
  if (f.state === 'walk' || f.state === 'jump' || f.state === 'attack') f.x += f.vx;
  f.x = Math.min(STAGE.right, Math.max(STAGE.left, f.x));
  const minGap = (f.def.width + foe.def.width) / 2 - 6;
  if (Math.abs(foe.x - f.x) < minGap && Math.abs(f.y - foe.y) < 120) {
    const push = (minGap - Math.abs(foe.x - f.x)) / 2;
    const dir = foe.x >= f.x ? 1 : -1;
    f.x -= dir * push;
    foe.x += dir * push;
    f.x = Math.min(STAGE.right, Math.max(STAGE.left, f.x));
    foe.x = Math.min(STAGE.right, Math.max(STAGE.left, foe.x));
  }
  f._prevJump = !!input.jump;
}
