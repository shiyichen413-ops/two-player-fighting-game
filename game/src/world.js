// The match: two fighters, a round clock, best-of-three rounds, and
// the sparks, hitstop and shake that make a landed hit feel landed.
// The world steps in fixed 1/60 s slices; the renderer only paints.

import { FIGHTERS, FIGHTER, ROUND_TIME, ROUNDS_TO_WIN, STAGE, STEP } from './config.js';
import { attackReach, createFighter, freshBrain, aiControl, stepFighter, takeHit, STATE_DOWN, STATE_WIN } from './fighter.js';

export const EVENT_NONE = 0;
export const EVENT_HIT = 1;
export const EVENT_ROUND = 2;
export const EVENT_MATCH = 4;

export const PHASE_INTRO = 'intro';
export const PHASE_FIGHT = 'fight';
export const PHASE_ROUND_END = 'roundEnd';
export const PHASE_MATCH_END = 'matchEnd';

export function createWorld(random) {
  const world = {
    random,
    fighters: [createFighter(FIGHTERS[0], 0, 330), createFighter(FIGHTERS[1], 1, 630)],
    round: 1,
    timeLeft: ROUND_TIME,
    phase: PHASE_INTRO,
    phaseT: 0,
    hitstop: 0,
    shake: 0,
    sparks: [],
    floats: [],
    banner: '',
    bannerSub: '',
    brains: [freshBrain(), freshBrain()],
    winner: -1,
  };
  setIntro(world);
  return world;
}

function setIntro(world) {
  world.phase = PHASE_INTRO;
  world.phaseT = 0;
  world.banner = `ROUND ${world.round}`;
  world.bannerSub = '';
}

export function resetMatch(world) {
  world.fighters[0].wins = 0;
  world.fighters[1].wins = 0;
  world.round = 1;
  world.winner = -1;
  startRound(world);
}

export function startRound(world) {
  const [a, b] = world.fighters;
  a.x = 330;
  b.x = 630;
  for (const f of world.fighters) {
    f.y = STAGE.groundY;
    f.vx = 0;
    f.vy = 0;
    f.hp = FIGHTER.maxHp;
    f.state = 'idle';
    f.stateT = 0;
    f.attack = null;
    f.blocking = false;
    f.onGround = true;
  }
  world.timeLeft = ROUND_TIME;
  world.sparks.length = 0;
  world.floats.length = 0;
  world.hitstop = 0;
  world.shake = 0;
  setIntro(world);
}

function burst(world, x, y, big) {
  const n = big ? 16 : 10;
  for (let i = 0; i < n; i += 1) {
    const angle = world.random() * Math.PI * 2;
    const speed = (big ? 260 : 170) * (0.4 + world.random() * 0.8);
    world.sparks.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 60,
      life: 0.28 + world.random() * 0.22,
      t: 0,
      size: 2 + world.random() * (big ? 5 : 3),
    });
  }
}

function floatText(world, x, y, text, color) {
  world.floats.push({ x, y, text, color, t: 0, life: 0.8 });
}

/** Public spark helpers, so the screenshot stager can dress a hit. */
export function spawnBurst(world, x, y, big) {
  burst(world, x, y, big);
}

export function spawnFloat(world, x, y, text, color) {
  floatText(world, x, y, text, color);
}

/** Resolve one attack's active frames against the other fighter. */
function resolveHits(world) {
  const [a, b] = world.fighters;
  for (const [atk, def] of [[a, b], [b, a]]) {
    const reach = attackReach(atk);
    if (reach === 0 || atk.attack.hit) continue;
    const dist = Math.abs(def.x - atk.x);
    const facingFoe = (def.x - atk.x) * atk.facing > 0;
    if (dist <= reach && facingFoe) {
      atk.attack.hit = true;
      const result = takeHit(def, atk.attack.move, atk);
      const hx = atk.x + atk.facing * (reach - 8);
      const hy = STAGE.groundY - 96;
      burst(world, hx, hy, atk.attack.kind === 'kick');
      floatText(world, hx, hy - 26, result.blocked ? 'BLOCK' : `-${result.damage}`, result.blocked ? '#b9aed6' : '#ffe066');
      world.hitstop = atk.attack.move.hitstop;
      world.shake = atk.attack.kind === 'kick' ? 7 : 4;
      return result.ko ? EVENT_ROUND : EVENT_HIT;
    }
  }
  return EVENT_NONE;
}

function endRound(world, winnerIndex, reason) {
  const loser = world.fighters[1 - winnerIndex];
  const winner = world.fighters[winnerIndex];
  winner.wins += 1;
  loser.state = STATE_DOWN;
  loser.stateT = 0;
  if (winner.hp > 0 && winner.state !== STATE_DOWN) {
    winner.state = STATE_WIN;
    winner.stateT = 0;
    winner.attack = null;
  }
  if (winner.wins >= ROUNDS_TO_WIN) {
    world.phase = PHASE_MATCH_END;
    world.phaseT = 0;
    world.winner = winnerIndex;
    world.banner = reason === 'ko' ? 'K.O.!' : 'TIME!';
    world.bannerSub = `${winner.def.name} WINS`;
    return EVENT_MATCH;
  }
  world.phase = PHASE_ROUND_END;
  world.phaseT = 0;
  world.banner = reason === 'ko' ? 'K.O.!' : 'TIME!';
  world.bannerSub = `${winner.def.name} TAKES ROUND ${world.round}`;
  return EVENT_ROUND;
}

/**
 * Step the match one fixed slice. `ctrls` holds each fighter's input
 * for this slice ({ move, jump, punch, kick, block }); during hitstop
 * the fighters freeze while the sparks keep flying.
 */
export function stepWorld(world, ctrls) {
  const dt = STEP;
  world.phaseT += dt;

  // Sparks and floating numbers always animate, even in hitstop.
  for (const s of world.sparks) {
    s.t += dt;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.vy += 500 * dt;
  }
  world.sparks = world.sparks.filter((s) => s.t < s.life);
  for (const f of world.floats) f.t += dt;
  world.floats = world.floats.filter((f) => f.t < f.life);
  if (world.shake > 0) world.shake = Math.max(0, world.shake - dt * 26);

  if (world.hitstop > 0) {
    world.hitstop -= dt;
    return EVENT_NONE;
  }

  if (world.phase === PHASE_INTRO) {
    if (world.phaseT > 1.1) {
      world.phase = PHASE_FIGHT;
      world.phaseT = 0;
      world.banner = 'FIGHT!';
      world.bannerSub = '';
    }
    return EVENT_NONE;
  }
  if (world.phase === PHASE_ROUND_END) {
    if (world.phaseT > 2.2) {
      world.round += 1;
      startRound(world);
    }
    return EVENT_NONE;
  }
  if (world.phase === PHASE_MATCH_END) return EVENT_NONE;

  // The fight itself.
  world.timeLeft -= dt;
  const [a, b] = world.fighters;
  stepFighter(a, b, ctrls[0], dt);
  stepFighter(b, a, ctrls[1], dt);
  const hitEvent = resolveHits(world);
  if (hitEvent === EVENT_ROUND) {
    const winnerIndex = a.hp <= 0 ? 1 : 0;
    return endRound(world, winnerIndex, 'ko');
  }
  if (world.timeLeft <= 0) {
    world.timeLeft = 0;
    const winnerIndex = a.hp === b.hp ? (a.x < b.x ? 0 : 1) : a.hp > b.hp ? 0 : 1;
    return endRound(world, winnerIndex, 'time');
  }
  return hitEvent;
}

/** The AI brain for a fighter: only used when no human drives it. */
export function aiFor(world, index) {
  const me = world.fighters[index];
  const foe = world.fighters[1 - index];
  return aiControl(me, foe, world.random, world.brains[index]);
}
