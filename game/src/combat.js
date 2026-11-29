// Cinder Clash — hit resolution. One job: decide when a strike lands, how
// much it hurts, and what it does to both fighters (stagger, knockback,
// meter, hitstop, sparks). Pure logic: it writes events, the renderer reads
// them.

import { FIGHT, MOVES } from './config.js';
import { attackBox, bodyBox } from './fighter.js';

function overlaps(a, b) {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
}

// Resolve one attacker's strike against the defender for this frame.
// Returns an event object when something connects, otherwise null.
export function resolveHit(attacker, defender) {
  if (attacker.state !== 'attack' || !attacker.attack) return null;
  if (attacker.attack.hasHit) return null;
  if (defender.state === 'down') return null;

  const box = attackBox(attacker);
  if (!box) return null;
  if (!overlaps(box, bodyBox(defender))) return null;

  const move = attacker.attack.move;
  attacker.attack.hasHit = true;

  const blocked = defender.blocking && defender.facing === -attacker.facing;
  const heavy = move.damage >= 11;

  if (blocked) {
    defender.hp = Math.max(0, defender.hp - move.chip);
    defender.state = 'hit';
    defender.stateT = 0;
    defender.hitStun = 7; // blockstun: short, no knockback
    defender.vx = 0;
    attacker.meter = Math.min(100, attacker.meter + move.meter / 2);
    return {
      type: 'block',
      x: defender.x - defender.facing * (defender.def.width / 2),
      y: defender.y - 70,
      damage: move.chip,
      hitstop: 2,
      shake: 2,
    };
  }

  defender.hp = Math.max(0, defender.hp - move.damage);
  defender.state = 'hit';
  defender.stateT = 0;
  defender.hitStun = heavy ? 18 : 12;
  defender.blocking = false;
  // Knockback shoves the defender away from the attacker.
  const dir = defender.x >= attacker.x ? 1 : -1;
  defender.x += dir * move.knockback * 2;
  attacker.meter = Math.min(100, attacker.meter + move.meter);
  defender.meter = Math.min(100, defender.meter + move.meter / 2);
  if (attacker.attack.key === 'special') {
    attacker.meter = Math.max(0, attacker.meter - MOVES.special.cost);
  }

  const dead = defender.hp <= 0;
  return {
    type: dead ? 'ko' : 'hit',
    x: defender.x - dir * (defender.def.width / 2),
    y: defender.y - 70,
    damage: move.damage,
    hitstop: move.hitstop,
    shake: heavy ? 7 : 4,
    heavy,
    dead,
  };
}

// Bodies cannot pass through each other: push them apart on the ground.
export function separateBodies(a, b) {
  const boxA = bodyBox(a);
  const boxB = bodyBox(b);
  if (boxA.right <= boxB.left || boxB.right <= boxA.left) return;
  if (a.y < 0 || b.y < 0) return;
  const overlap = Math.min(boxA.right, boxB.right) - Math.max(boxA.left, boxB.left);
  const push = Math.min(overlap / 2 + 0.5, FIGHT.pushback);
  const dir = a.x <= b.x ? 1 : -1;
  a.x -= dir * push;
  b.x += dir * push;
}
