// One fighter: position, health, and the state machine behind every
// move — walk, jump, punch, kick, block, getting hit, going down.
// Attacks have startup, active and recovery phases; a hit lands only
// in the active phase, only in range, and only once per swing.

import { BLOCK, FIGHTER, KICK, PUNCH, STAGE } from './config.js';

export const STATE_IDLE = 'idle';
export const STATE_WALK = 'walk';
export const STATE_JUMP = 'jump';
export const STATE_PUNCH = 'punch';
export const STATE_KICK = 'kick';
export const STATE_BLOCK = 'block';
export const STATE_HIT = 'hit';
export const STATE_DOWN = 'down';
export const STATE_WIN = 'win';

export function createFighter(def, index, x) {
  return {
    def,
    index,
    x,
    y: STAGE.groundY,
    vx: 0,
    vy: 0,
    facing: index === 0 ? 1 : -1,
    hp: FIGHTER.maxHp,
    state: STATE_IDLE,
    stateT: 0,
    attack: null,
    attackHit: false,
    blocking: false,
    walkPhase: Math.random() * 6,
    wins: 0,
    onGround: true,
  };
}

function startAttack(f, kind) {
  const move = kind === 'punch' ? PUNCH : KICK;
  f.attack = { kind, move, t: 0, hit: false };
  f.state = kind === 'punch' ? STATE_PUNCH : STATE_KICK;
  f.stateT = 0;
  f.vx = 0;
}

/** Can this fighter start something new right now? */
export function canAct(f) {
  return f.state === STATE_IDLE || f.state === STATE_WALK || f.state === STATE_BLOCK;
}

/** The attack's reach right now, or 0 when it cannot hit. */
export function attackReach(f) {
  if (!f.attack) return 0;
  const m = f.attack.move;
  if (f.attack.t >= m.startup && f.attack.t < m.startup + m.active) return m.range;
  return 0;
}

/** Apply a landed hit: damage, hitstun, knockback, and the freeze. */
export function takeHit(f, move, attacker) {
  const blocked = f.state === STATE_BLOCK || (f.blocking && canAct(f));
  const damage = blocked ? BLOCK.chip : move.damage;
  f.hp = Math.max(0, f.hp - damage);
  f.attack = null;
  if (f.hp <= 0) {
    f.state = STATE_DOWN;
    f.stateT = 0;
    f.vx = (f.x < attacker.x ? -1 : 1) * 320;
    return { ko: true, blocked, damage };
  }
  f.state = STATE_HIT;
  f.stateT = 0;
  f.vx = (f.x < attacker.x ? -1 : 1) * (blocked ? 60 : move.push);
  f.hitstun = blocked ? BLOCK.stun : move.hitstun;
  return { ko: false, blocked, damage };
}

/** Advance one fighter one fixed step. `ctrl` is { move, jump, punch, kick, block }. */
export function stepFighter(f, foe, ctrl, dt) {
  f.stateT += dt;
  const attacking = f.state === STATE_PUNCH || f.state === STATE_KICK;

  if (attacking) {
    const total = f.attack.move.startup + f.attack.move.active + f.attack.move.recover;
    if (f.stateT >= total) {
      f.attack = null;
      f.state = STATE_IDLE;
      f.stateT = 0;
    }
  } else if (f.state === STATE_HIT) {
    if (f.stateT >= (f.hitstun || 0.25)) {
      f.state = STATE_IDLE;
      f.stateT = 0;
    }
  }

  // Attacks and hitstun lock the fighter out of new orders.
  if (attacking || f.state === STATE_HIT || f.state === STATE_DOWN || f.state === STATE_WIN) {
    f.blocking = false;
  } else {
    if (ctrl.punch && canAct(f)) startAttack(f, 'punch');
    else if (ctrl.kick && canAct(f)) startAttack(f, 'kick');
    else if (ctrl.jump && f.onGround && canAct(f)) {
      f.vy = -FIGHTER.jumpSpeed;
      f.onGround = false;
      f.state = STATE_JUMP;
      f.stateT = 0;
    }
    f.blocking = !!ctrl.block && f.onGround && canAct(f) && f.state !== STATE_JUMP;
    if (f.blocking) f.state = STATE_BLOCK;
    else if (f.state === STATE_BLOCK) f.state = STATE_IDLE;
  }

  // Walk, unless an attack, a block or the air says otherwise.
  if (!attacking && f.state !== STATE_HIT && f.state !== STATE_DOWN && f.state !== STATE_WIN) {
    if (f.blocking) {
      f.vx = 0;
    } else if (ctrl.move !== 0) {
      f.vx = ctrl.move * FIGHTER.walkSpeed;
      if (f.onGround) f.state = STATE_WALK;
    } else {
      f.vx = 0;
      if (f.onGround && f.state === STATE_WALK) f.state = STATE_IDLE;
    }
  }

  // Gravity and the floor.
  if (!f.onGround) {
    f.vy += FIGHTER.gravity * dt;
    f.y += f.vy * dt;
    if (f.y >= STAGE.groundY) {
      f.y = STAGE.groundY;
      f.vy = 0;
      f.onGround = true;
      if (f.state === STATE_JUMP) f.state = STATE_IDLE;
    }
  }

  // Bodies never pass through each other or the walls.
  f.x += f.vx * dt;
  if (f.vx !== 0) f.vx *= 0.86;
  if (Math.abs(f.vx) < 4) f.vx = 0;
  const half = FIGHTER.width / 2;
  if (f.x < STAGE.leftWall + half) f.x = STAGE.leftWall + half;
  if (f.x > STAGE.rightWall - half) f.x = STAGE.rightWall - half;
  const gap = FIGHTER.width * 0.8;
  if (Math.abs(f.x - foe.x) < gap) {
    f.x = foe.x + (f.x < foe.x ? -gap : gap);
    if (f.x < STAGE.leftWall + half) f.x = STAGE.leftWall + half;
    if (f.x > STAGE.rightWall - half) f.x = STAGE.rightWall - half;
  }

  f.facing = f.x < foe.x ? 1 : -1;
  if (f.state === STATE_WALK) f.walkPhase += dt * 11;
}

/**
 * A simple brain for the second fighter (and the title-screen demo):
 * walk in, strike in range, guard when the foe swings, back off hurt.
 * Decisions are re-rolled on a short timer so the fight reads human.
 */
export function aiControl(me, foe, rng, brain) {
  brain.t -= 1 / 60;
  const dist = Math.abs(foe.x - me.x);
  const toward = foe.x > me.x ? 1 : -1;
  if (brain.t <= 0) {
    brain.t = 0.22 + rng() * 0.2;
    brain.want = 'idle';
    brain.move = 0;
    if (foe.state === STATE_PUNCH || foe.state === STATE_KICK) {
      if (dist < 150 && rng() < 0.45) brain.want = 'block';
      else if (dist < 130 && rng() < 0.5) brain.want = rng() < 0.6 ? 'punch' : 'kick';
      else brain.move = -toward;
    } else if (dist > KICK.range - 8) {
      brain.move = toward;
      if (rng() < 0.08) brain.want = 'jump';
    } else if (me.hp < 30 && rng() < 0.35) {
      brain.move = -toward;
    } else {
      const roll = rng();
      if (roll < 0.42) brain.want = dist < PUNCH.range ? 'punch' : 'kick';
      else if (roll < 0.52) brain.want = 'block';
      else if (roll < 0.58) brain.want = 'jump';
      else brain.move = toward;
    }
  }
  return {
    move: brain.move,
    jump: brain.want === 'jump',
    punch: brain.want === 'punch',
    kick: brain.want === 'kick',
    block: brain.want === 'block',
  };
}

export function freshBrain() {
  return { t: 0, want: 'idle', move: 0 };
}
