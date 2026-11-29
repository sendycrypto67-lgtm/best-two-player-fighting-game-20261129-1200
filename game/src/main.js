// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s
// steps, and the renderer paints what is there. The game moves between five screens:
// menu, fight, round end, match end and paused.
//
// ?shot=menu|fight|ko|result stages that scene instead of running the loop, paints it
// twice and sets window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createWorld, SCREEN_FIGHT, SCREEN_MATCH_END, SCREEN_MENU, SCREEN_PAUSED, SCREEN_ROUND_END, startMatch } from './world.js';
import { ACTION_CONFIRM, ACTION_COPY, ACTION_CPU, ACTION_MUTE, ACTION_PAUSE, ACTION_RESTART, createInput } from './input.js';
import { createBrain, cpuInput } from './ai.js';
import { createRenderer } from './render.js';
import { createSound } from './sound.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld();
const renderer = createRenderer(canvas);
const sound = createSound();
const brain = createBrain(20261129);

function readWins() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveWins(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the wins then last this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw({ world, screen: scene.screen, best: scene.best, share: scene.share, copied: false });
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_MENU;
  let wins = readWins();
  let copied = false;
  let accumulator = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function shareLine() {
    return world.shareLine();
  }

  function copyResult() {
    const line = shareLine();
    if (!line) return;
    const done = () => {
      copied = true;
      announce('Result copied. Share it!');
    };
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(line).then(done).catch(() => {
          copied = true;
        });
      } else {
        copied = true;
      }
    } catch {
      copied = true;
    }
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      const muted = sound.toggleMute();
      announce(muted ? 'Muted.' : 'Sound on.');
    }
    if (screen === SCREEN_MENU) {
      if (actions & ACTION_CONFIRM) {
        sound.unlock();
        startMatch(world, false);
        screen = SCREEN_FIGHT;
        announce('Fight! Kora versus Volt. First to 2 rounds.');
      } else if (actions & ACTION_CPU) {
        sound.unlock();
        startMatch(world, true);
        screen = SCREEN_FIGHT;
        announce('Fight! You are Kora, against the CPU Volt.');
      }
      return;
    }
    if (screen === SCREEN_MATCH_END) {
      if (actions & ACTION_COPY) copyResult();
      else if (actions & ACTION_CONFIRM) {
        copied = false;
        startMatch(world, world.cpuMode);
        screen = SCREEN_FIGHT;
        announce('Rematch. Fight!');
      } else if (actions & ACTION_PAUSE) {
        // Esc on the result card goes back to the menu (P doubles as pause/back).
        screen = SCREEN_MENU;
        announce('Menu.');
      }
      return;
    }
    if (actions & ACTION_RESTART) {
      startMatch(world, world.cpuMode);
      screen = SCREEN_FIGHT;
      copied = false;
      announce('Rematch. Fight!');
      return;
    }
    if (actions & ACTION_PAUSE && screen === SCREEN_FIGHT) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & ACTION_PAUSE && screen === SCREEN_PAUSED) {
      screen = SCREEN_FIGHT;
      announce('Playing.');
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    const inputs = input.poll();
    if (world.cpuMode && screen === SCREEN_FIGHT) {
      const cpu = cpuInput(brain, world.p2, world.p1);
      input.drive(1, cpu);
    }
    if (screen === SCREEN_FIGHT || screen === SCREEN_ROUND_END) {
      while (accumulator >= STEP && (screen === SCREEN_FIGHT || screen === SCREEN_ROUND_END)) {
        world.stepInputs(inputs);
        accumulator -= STEP;
        if (world.screen === SCREEN_MATCH_END && screen !== SCREEN_MATCH_END) {
          screen = SCREEN_MATCH_END;
          copied = false;
          if (world.matchWinner === world.p1) {
            wins += 1;
            saveWins(wins);
          }
          announce(`${world.matchWinner.def.name} wins the match ${world.matchWinner.roundsWon} to ${(world.matchWinner === world.p1 ? world.p2 : world.p1).roundsWon}.`);
        }
      }
    } else {
      accumulator = 0;
    }
    // Drain the world's sound events.
    for (const event of world.events.splice(0)) sound.play(event);
    renderer.draw({ world, screen, best: wins, share: shareLine(), copied });
  }

  // Leaving the tab pauses a running game rather than letting the timer run unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_FIGHT) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Ember Clash. Press Enter for two players, or C to fight the CPU.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
