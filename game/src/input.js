// Keyboard input: held keys, fresh presses (edges), and a short attack buffer so an
// attack pressed a few frames before recovery ends still comes out when you mean it.
import { BUFFER_FRAMES, CONTROLS } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_RESTART = 4;
export const ACTION_CPU = 8;
export const ACTION_MUTE = 16;
export const ACTION_COPY = 32;

/** Per-player live input: held directions + buffered attack presses with their age. */
function emptyPlayer() {
  return {
    left: false,
    right: false,
    jump: false,
    block: false,
    buffer: [], // [{ kind: 'light'|'heavy'|'special', age: frames }]
  };
}

export function createInput() {
  const held = new Set();
  const pressed = new Set(); // codes pressed since the last take
  const p1 = emptyPlayer();
  const p2 = emptyPlayer();
  let actions = 0;

  function codeKind(code, map) {
    if (code === map.light) return 'light';
    if (code === map.heavy) return 'heavy';
    if (code === map.special) return 'special';
    return null;
  }

  function onKeyDown(event) {
    if (event.repeat) return;
    held.add(event.code);
    pressed.add(event.code);
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
  }

  function onKeyUp(event) {
    held.delete(event.code);
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);

  function syncPlayer(player, map) {
    player.left = held.has(map.left);
    player.right = held.has(map.right);
    player.jump = held.has(map.jump);
    player.block = held.has(map.block);
    for (const code of pressed) {
      const kind = codeKind(code, map);
      if (kind) player.buffer.push({ kind, age: 0 });
    }
    for (const b of player.buffer) b.age += 1;
    player.buffer = player.buffer.filter((b) => b.age <= BUFFER_FRAMES);
  }

  return {
    /** Read the keys pressed since the last call and fold them into the players. */
    poll() {
      syncPlayer(p1, CONTROLS.p1);
      syncPlayer(p2, CONTROLS.p2);
      if (pressed.has('Enter') || pressed.has('Space')) actions |= ACTION_CONFIRM;
      if (pressed.has('KeyP') || pressed.has('Escape')) actions |= ACTION_PAUSE;
      if (pressed.has('KeyR')) actions |= ACTION_RESTART;
      // C does two jobs on two screens: vs-CPU on the menu, copy result on the card.
      if (pressed.has('KeyC')) actions |= ACTION_CPU | ACTION_COPY;
      if (pressed.has('KeyM')) actions |= ACTION_MUTE;
      pressed.clear();
      return { p1, p2 };
    },
    /** One-shot menu actions pressed since the last take. */
    takeActions() {
      const out = actions;
      actions = 0;
      return out;
    },
    /** A scripted input source (the CPU) drives a player directly, replacing keys. */
    drive(player, state) {
      const target = player === 0 ? p1 : p2;
      target.left = !!state.left;
      target.right = !!state.right;
      target.jump = !!state.jump;
      target.block = !!state.block;
      target.buffer = [];
      if (state.press) target.buffer.push({ kind: state.press, age: 0 });
    },
    p1,
    p2,
  };
}
