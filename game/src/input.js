// Keyboard input for two players on one keyboard, plus the one-shot
// presses (attack, jump, confirm, pause) queued as edge flags so a
// press between two frames is never lost and never counted twice.
// Also watches for any player-two key, so the game knows when nobody
// is driving the second fighter and the AI should take over.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;

const P1_LEFT = new Set(['KeyA']);
const P1_RIGHT = new Set(['KeyD']);
const P1_JUMP = new Set(['KeyW']);
const P1_BLOCK = new Set(['KeyS']);
const P1_PUNCH = new Set(['KeyF']);
const P1_KICK = new Set(['KeyG']);

const P2_LEFT = new Set(['ArrowLeft']);
const P2_RIGHT = new Set(['ArrowRight']);
const P2_JUMP = new Set(['ArrowUp']);
const P2_BLOCK = new Set(['ArrowDown']);
const P2_PUNCH = new Set(['KeyK']);
const P2_KICK = new Set(['KeyL']);

const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);

export function createInput() {
  const held = new Set();
  let actions = 0;
  /** One-shot attack presses, per player, consumed once by the loop. */
  const pressed = { p1: { punch: false, kick: false, jump: false }, p2: { punch: false, kick: false, jump: false } };
  let lastP2KeyAt = 0;

  window.addEventListener('keydown', (event) => {
    if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (P1_PUNCH.has(event.code)) {
      if (!event.repeat) pressed.p1.punch = true;
    } else if (P1_KICK.has(event.code)) {
      if (!event.repeat) pressed.p1.kick = true;
    } else if (P1_JUMP.has(event.code)) {
      if (!event.repeat) pressed.p1.jump = true;
    } else if (P2_PUNCH.has(event.code)) {
      if (!event.repeat) pressed.p2.punch = true;
      lastP2KeyAt = performance.now();
    } else if (P2_KICK.has(event.code)) {
      if (!event.repeat) pressed.p2.kick = true;
      lastP2KeyAt = performance.now();
    } else if (P2_JUMP.has(event.code)) {
      if (!event.repeat) pressed.p2.jump = true;
      lastP2KeyAt = performance.now();
    } else if (P2_LEFT.has(event.code) || P2_RIGHT.has(event.code) || P2_BLOCK.has(event.code)) {
      lastP2KeyAt = performance.now();
    }
    if (
      P1_LEFT.has(event.code) || P1_RIGHT.has(event.code) || P1_JUMP.has(event.code) || P1_BLOCK.has(event.code) ||
      P2_LEFT.has(event.code) || P2_RIGHT.has(event.code) || P2_JUMP.has(event.code) || P2_BLOCK.has(event.code)
    ) {
      held.add(event.code);
      event.preventDefault();
    } else if (CONFIRM.has(event.code) || PAUSE.has(event.code)) {
      event.preventDefault();
    }
  });
  window.addEventListener('keyup', (event) => {
    held.delete(event.code);
  });
  // A key released while the tab is hidden never sends keyup.
  window.addEventListener('blur', () => held.clear());

  const down = (set) => {
    for (const code of set) if (held.has(code)) return true;
    return false;
  };

  return {
    /** Held movement/block state for one player: -1 left, 1 right, 0 none. */
    move(player) {
      if (player === 0) return (down(P1_RIGHT) ? 1 : 0) - (down(P1_LEFT) ? 1 : 0);
      return (down(P2_RIGHT) ? 1 : 0) - (down(P2_LEFT) ? 1 : 0);
    },
    blocking(player) {
      return player === 0 ? down(P1_BLOCK) : down(P2_BLOCK);
    },
    /** Take and clear the one-shot presses for one player. */
    takePresses(player) {
      const slot = player === 0 ? pressed.p1 : pressed.p2;
      const out = { punch: slot.punch, kick: slot.kick, jump: slot.jump };
      slot.punch = false;
      slot.kick = false;
      slot.jump = false;
      return out;
    },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** Milliseconds since any player-two key was pressed. */
    p2IdleMs() {
      return performance.now() - lastP2KeyAt;
    },
    /** The demo driver calls this so the AI never fights a human's ghost. */
    noteP2Key() {
      lastP2KeyAt = performance.now();
    },
  };
}
