// Cinder Clash — fighter state. One job: a fighter's body, its state
// machine (idle, walk, jump, attack, block, hit, down, win) and the frame
// counters that drive animation and combat timing.

import { ARENA, FIGHT, MOVES } from './config.js';

export function createFighter(def, side, startX) {
  return {
    def,
    side, // 0 = left player, 1 = right player
    x: startX,
    y: ARENA.groundY,
    vx: 0,
    vy: 0,
    facing: side === 0 ? 1 : -1, // 1 faces right, -1 faces left
    hp: FIGHT.maxHp,
    meter: 0,
    roundsWon: 0,
    state: 'idle', // idle | walk | jump | attack | block | hit | down | win
    stateT: 0, // frames spent in the current state
    attack: null, // { move, key, hasHit } while attacking
    blocking: false,
    walkCycle: 0,
    ko: false,
  };
}

export function resetFighter(f, startX) {
  f.x = startX;
  f.y = ARENA.groundY;
  f.vx = 0;
  f.vy = 0;
  f.hp = FIGHT.maxHp;
  f.meter = 0;
  f.state = 'idle';
  f.stateT = 0;
  f.attack = null;
  f.blocking = false;
  f.ko = false;
}

function startAttack(f, moveKey) {
  const move = MOVES[moveKey];
  f.attack = { move, key: moveKey, hasHit: false };
  f.state = 'attack';
  f.stateT = 0;
  f.vx = 0;
}

// One simulation step for one fighter. `foe` is the other fighter (only used
// to keep facing correct); `onEvent` receives 'jump' | 'swing' for sounds.
export function stepFighter(f, foe, input, onEvent) {
  f.stateT += 1;

  // Always face the opponent while standing on the ground.
  if (f.state !== 'down' && f.state !== 'win' && f.y >= ARENA.groundY) {
    f.facing = foe.x >= f.x ? 1 : -1;
  }

  switch (f.state) {
    case 'idle':
    case 'walk': {
      f.blocking = false;
      if (input.block && f.y >= ARENA.groundY) {
        f.state = 'block';
        f.stateT = 0;
        f.vx = 0;
        break;
      }
      if (input.jab) { startAttack(f, 'jab'); onEvent('swing'); break; }
      if (input.kick) { startAttack(f, 'kick'); onEvent('swing'); break; }
      if (input.special && f.meter >= MOVES.special.cost) {
        startAttack(f, 'special');
        onEvent('swing');
        break;
      }
      if (input.jump && f.y >= ARENA.groundY) {
        f.vy = FIGHT.jumpSpeed;
        f.state = 'jump';
        f.stateT = 0;
        onEvent('jump');
        break;
      }
      if (input.move !== 0) {
        f.state = 'walk';
        f.vx = input.move * FIGHT.walkSpeed;
        f.walkCycle += 1;
      } else {
        f.state = 'idle';
        f.vx = 0;
      }
      break;
    }
    case 'jump': {
      // Air control is weaker than ground speed; no attacks in the air
      // (keeps the read simple: jump to dodge, land to strike).
      f.vx = input.move * FIGHT.walkSpeed * 0.6;
      if (f.y >= ARENA.groundY) {
        f.y = ARENA.groundY;
        f.vy = 0;
        f.state = 'idle';
        f.stateT = 0;
      }
      break;
    }
    case 'block': {
      f.blocking = true;
      f.vx = 0;
      if (!input.block || f.y < ARENA.groundY) {
        f.blocking = false;
        f.state = 'idle';
        f.stateT = 0;
      }
      break;
    }
    case 'attack': {
      f.vx = 0;
      const total = f.attack.move.startup + f.attack.move.active + f.attack.move.recovery;
      if (f.stateT >= total) {
        f.attack = null;
        f.state = 'idle';
        f.stateT = 0;
      }
      break;
    }
    case 'hit': {
      // Stagger: 12 frames for a light hit, 18 for a heavy one (set by combat).
      f.vx = 0;
      if (f.stateT >= (f.hitStun ?? 12)) {
        f.state = 'idle';
        f.stateT = 0;
      }
      break;
    }
    case 'down':
    case 'win': {
      f.vx = 0;
      break;
    }
    default:
      break;
  }

  // Gravity and ground.
  if (f.state === 'jump' || f.y < ARENA.groundY) {
    f.vy += FIGHT.gravity;
    f.y += f.vy;
    if (f.y >= ARENA.groundY) {
      f.y = ARENA.groundY;
      f.vy = 0;
      if (f.state === 'jump') {
        f.state = 'idle';
        f.stateT = 0;
      }
    }
  }

  // Walls and arena bounds.
  const half = f.def.width / 2;
  f.x += f.vx;
  if (f.x - half < ARENA.leftWall) f.x = ARENA.leftWall + half;
  if (f.x + half > ARENA.rightWall) f.x = ARENA.rightWall - half;
}

// Body box used for hit tests: [left, top, right, bottom] in world px.
export function bodyBox(f) {
  const half = f.def.width / 2;
  const height = f.state === 'down' ? 34 : f.def.height;
  return {
    left: f.x - half,
    right: f.x + half,
    top: f.y - height,
    bottom: f.y,
  };
}

// The striking limb's box while the attack is in its active frames.
export function attackBox(f) {
  if (f.state !== 'attack' || !f.attack) return null;
  const m = f.attack.move;
  const t = f.stateT;
  if (t < m.startup || t >= m.startup + m.active) return null;
  const front = f.x + f.facing * (f.def.width / 2);
  const height = m.height;
  return {
    left: Math.min(front, front + f.facing * m.reach),
    right: Math.max(front, front + f.facing * m.reach),
    top: f.y - 78,
    bottom: f.y - 78 + height,
  };
}
