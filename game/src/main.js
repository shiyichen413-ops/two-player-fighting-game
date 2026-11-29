// Boot and the one loop: input is read every frame, the world advances
// in fixed 1/60 s steps, and the renderer paints what is there. The game
// moves between four screens: title, fight, paused and match over. When
// nobody drives the second fighter for a few seconds, the AI takes the
// blue corner; on the title screen the AI fights both sides as a demo.
//
// ?seed=N fixes the fight's randomness. ?shot=start|play|end (with
// &seed=N) stages that scene instead of running the loop, paints it
// twice and sets window.__shotReady for a screenshot.

import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { aiFor, createWorld, EVENT_HIT, EVENT_MATCH, EVENT_ROUND, PHASE_FIGHT, PHASE_MATCH_END, resetMatch, stepWorld } from './world.js';
import { ACTION_CONFIRM, ACTION_PAUSE, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall is dropped. */
const MAX_FRAME = 0.25;
/** No player-two key for this long and the AI takes the blue corner. */
const P2_AI_AFTER_MS = 3000;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);

/** Tiny synthesized hits: no audio files, just an oscillator. */
let audio = null;
function blip(freq, dur, type, vol) {
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, audio.currentTime);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq * 0.4), audio.currentTime + dur);
    gain.gain.setValueAtTime(vol, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + dur);
    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start();
    osc.stop(audio.currentTime + dur);
  } catch {
    // Audio is decoration: a blocked context never breaks the fight.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world, scene.screen);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = 0;
  try {
    best = Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    best = 0;
  }
  let accumulator = 0;
  let last = performance.now();
  let demoT = 0;

  function announce(message) {
    status.textContent = message;
  }

  function startMatch() {
    resetMatch(world);
    screen = SCREEN_PLAY;
    announce('Crimson versus Azure. Best of three rounds.');
  }

  function endMatch() {
    screen = SCREEN_OVER;
    const winner = world.fighters[world.winner];
    announce(`${winner.def.name} wins the match. Press Enter for a rematch.`);
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) startMatch();
    else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
  }

  /** Controls for both corners this slice: human keys, or the AI. */
  function controls(dt) {
    const p1 = input.takePresses(0);
    const p2 = input.takePresses(1);
    const ctrls = [
      {
        move: input.move(0),
        jump: p1.jump,
        punch: p1.punch,
        kick: p1.kick,
        block: input.blocking(0),
      },
      {
        move: input.move(1),
        jump: p2.jump,
        punch: p2.punch,
        kick: p2.kick,
        block: input.blocking(1),
      },
    ];
    if (screen === SCREEN_TITLE) {
      // Demo bout behind the title: the AI fights both corners.
      demoT += dt;
      return [aiFor(world, 0), aiFor(world, 1)];
    }
    if (input.p2IdleMs() > P2_AI_AFTER_MS) ctrls[1] = aiFor(world, 1);
    return ctrls;
  }

  function step(dt) {
    if (screen === SCREEN_TITLE) {
      // The demo runs the real rules; a finished demo just restarts.
      const events = stepWorld(world, controls(dt));
      if (world.phase === PHASE_MATCH_END && world.phaseT > 2.5) resetMatch(world);
      void events;
      return;
    }
    const events = stepWorld(world, controls(dt));
    if (events & EVENT_HIT) blip(160, 0.09, 'square', 0.12);
    if (events & EVENT_ROUND) blip(90, 0.3, 'sawtooth', 0.16);
    if (events & EVENT_MATCH) {
      blip(70, 0.5, 'sawtooth', 0.2);
      endMatch();
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step(STEP);
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world, screen);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Crimson Clash. Press Enter to fight.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
