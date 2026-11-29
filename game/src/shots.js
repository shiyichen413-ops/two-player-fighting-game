// The screenshot scenes behind ?shot=start|play|end. Each one stages a
// real game state and renders one frame of it, so the picture is what
// the game really looks like — and the same seed always gives the same
// frame. The play scene fights eight real seconds of AI against AI,
// then lands one staged kick so the frame catches the hit itself.

import { KICK, STAGE, STEP } from './config.js';
import { aiFor, PHASE_FIGHT, PHASE_INTRO, PHASE_MATCH_END, PHASE_ROUND_END, resetMatch, spawnBurst, spawnFloat, startRound, stepWorld } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { takeHit } from './fighter.js';

function idleCtrls() {
  return [
    { move: 0, jump: false, punch: false, kick: false, block: false },
    { move: 0, jump: false, punch: false, kick: false, block: false },
  ];
}

function aiCtrls(world) {
  return [aiFor(world, 0), aiFor(world, 1)];
}

/** Run the real rules forward for `seconds` with both fighters on AI. */
function spar(world, seconds) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    if (world.phase !== PHASE_FIGHT && world.phase !== PHASE_INTRO) break;
    stepWorld(world, aiCtrls(world));
    if (world.phase !== PHASE_FIGHT && world.phase !== PHASE_INTRO) break;
  }
}

/**
 * Set `world` to the named scene (start, play or end; any other name is
 * start) and return the screen to draw over it.
 */
export function stageShot(name, world) {
  if (name !== 'play' && name !== 'end') {
    resetMatch(world);
    // Title: both fighters posed, full health, no banner over the art.
    world.banner = '';
    world.bannerSub = '';
    return { screen: SCREEN_TITLE };
  }
  if (name === 'play') {
    resetMatch(world);
    spar(world, 8);
    // If the round already ended in sparring, start a fresh one.
    if (world.phase !== PHASE_FIGHT) startRound(world);
    // Land one kick on camera: close the distance, swing, connect.
    const [a, b] = world.fighters;
    a.x = b.x - 78;
    a.facing = 1;
    b.facing = -1;
    a.hp = Math.max(a.hp, 86);
    b.hp = 58;
    a.state = 'kick';
    a.stateT = KICK.startup + 0.02;
    a.attack = { kind: 'kick', move: KICK, t: KICK.startup + 0.02, hit: false };
    takeHit(b, KICK, a);
    spawnBurst(world, a.x + 70, STAGE.groundY - 96, true);
    spawnFloat(world, a.x + 70, STAGE.groundY - 122, '-11', '#ffe066');
    world.hitstop = 0;
    world.shake = 0;
    world.banner = '';
    world.bannerSub = '';
    return { screen: SCREEN_PLAY };
  }
  // end: fight until someone takes the match, then hold the banner.
  resetMatch(world);
  spar(world, 110);
  if (world.phase !== PHASE_MATCH_END) {
    // The spar ended on a round, not the match: finish it with a KO.
    const [a, b] = world.fighters;
    a.wins = 2;
    world.round = 1;
    world.timeLeft = 12;
    b.hp = 5;
    a.x = b.x - 78;
    a.facing = 1;
    b.facing = -1;
    a.state = 'kick';
    a.stateT = KICK.startup + 0.02;
    a.attack = { kind: 'kick', move: KICK, t: KICK.startup + 0.02, hit: false };
    takeHit(b, KICK, a);
    world.phase = PHASE_MATCH_END;
    world.phaseT = 0;
    world.winner = 0;
    world.banner = 'K.O.!';
    world.bannerSub = 'CRIMSON WINS';
    b.state = 'down';
    b.stateT = 0;
    a.state = 'win';
    a.stateT = 0;
  }
  return { screen: SCREEN_OVER };
}
