// Cinder Clash — keyboard input. One job: turn raw key events into a
// per-player intent object the fighter logic reads every frame.
//
// Player 1 (left side): A/D move, W jump, S block, F jab, G kick, H special.
// Player 2 (right side): arrows move/jump/block, K jab, L kick, ; special.
// Enter starts, R rematches, M mutes. Mouse clicks on the title and
// rematch buttons are handled by main.js.

const P1_KEYS = {
  left: 'KeyA',
  right: 'KeyD',
  jump: 'KeyW',
  block: 'KeyS',
  jab: 'KeyF',
  kick: 'KeyG',
  special: 'KeyH',
};

const P2_KEYS = {
  left: 'ArrowLeft',
  right: 'ArrowRight',
  jump: 'ArrowUp',
  block: 'ArrowDown',
  jab: 'KeyK',
  kick: 'KeyL',
  special: 'Semicolon',
};

// Keys the page must never scroll on.
const SWALLOW = new Set([
  'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space',
]);

export function createInput() {
  const held = new Set();
  // Edge-triggered presses: set on keydown, consumed once by the game loop.
  const pressed = new Set();

  function onKeyDown(event) {
    if (SWALLOW.has(event.code)) event.preventDefault();
    if (event.repeat) return;
    held.add(event.code);
    pressed.add(event.code);
  }

  function onKeyUp(event) {
    held.delete(event.code);
  }

  function attach() {
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
  }

  function detach() {
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
  }

  // Read the held direction for one player: -1 left, 0 still, 1 right.
  function axis(keys) {
    const left = held.has(keys.left) ? 1 : 0;
    const right = held.has(keys.right) ? 1 : 0;
    return right - left;
  }

  // True once for the frame after the key went down, then cleared.
  function wasPressed(code) {
    return pressed.has(code);
  }

  function endFrame() {
    pressed.clear();
  }

  function intent(player) {
    const keys = player === 0 ? P1_KEYS : P2_KEYS;
    return {
      move: axis(keys),
      jump: wasPressed(keys.jump),
      block: held.has(keys.block),
      jab: wasPressed(keys.jab),
      kick: wasPressed(keys.kick),
      special: wasPressed(keys.special),
    };
  }

  return { attach, detach, intent, wasPressed, endFrame, held };
}
