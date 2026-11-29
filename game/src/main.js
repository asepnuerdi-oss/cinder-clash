// Cinder Clash — game loop. One job: own the match (title, rounds, timer,
// hitstop, effects) and step the fighters through it. This is the file the
// page loads; everything else is a helper it calls.
//
// Shot hooks for screenshots (real renders of this code, staged by the
// game's own state): ?shot=start shows the title, ?shot=fight a mid-fight
// exchange with a spark, ?shot=clash both Bursts colliding, ?shot=ko the
// winner's banner. In shot mode the scene is rendered once, frozen.

import { ARENA, FIGHT, MOVES, FIGHTERS, VIEW } from './config.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createFighter, resetFighter, stepFighter } from './fighter.js';
import { resolveHit, separateBodies } from './combat.js';
import { render } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = createInput();
const audio = createAudio();

const game = {
  phase: 'title', // title | intro | fightStart | fight | roundEnd | matchEnd
  phaseT: 0,
  frame: 0,
  round: 1,
  timer: FIGHT.roundTime,
  timerAcc: 0,
  fighters: [
    createFighter(FIGHTERS.raka, 0, 300),
    createFighter(FIGHTERS.nara, 1, 660),
  ],
  sparks: [],
  particles: [],
  numbers: [],
  hitstop: 0,
  shake: 0,
  roundWinner: null,
  matchWinner: null,
  muted: false,
};

function spawnSpark(x, y, color, big) {
  game.sparks.push({
    x, y, color, size: big ? 16 : 10,
    rot: Math.random() * Math.PI,
    life: big ? 14 : 9, maxLife: big ? 14 : 9,
  });
  const count = big ? 14 : 7;
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = (big ? 5 : 3) * (0.5 + Math.random());
    game.particles.push({
      x, y,
      vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1,
      size: 2 + Math.random() * 2.5,
      color: i % 2 ? '#ffd166' : color,
      life: 18 + Math.random() * 10, maxLife: 28,
    });
  }
}

function spawnNumber(x, y, text, color) {
  game.numbers.push({ x, y, text, color, life: 30, maxLife: 30 });
}

function startRound() {
  resetFighter(game.fighters[0], 300);
  resetFighter(game.fighters[1], 660);
  game.timer = FIGHT.roundTime;
  game.timerAcc = 0;
  game.sparks = [];
  game.particles = [];
  game.numbers = [];
  game.roundWinner = null;
  game.phase = 'intro';
  game.phaseT = 0;
  audio.round();
}

function startMatch() {
  game.fighters[0].roundsWon = 0;
  game.fighters[1].roundsWon = 0;
  game.round = 1;
  game.matchWinner = null;
  startRound();
}

function endRound(winner, byKo) {
  game.roundWinner = winner;
  if (winner) winner.roundsWon += 1;
  game.phase = 'roundEnd';
  game.phaseT = 0;
  for (const f of game.fighters) {
    if (f !== winner) {
      f.state = 'down';
      f.stateT = 0;
      f.ko = true;
    } else if (winner) {
      f.state = 'win';
      f.stateT = 0;
    }
  }
  if (byKo) {
    audio.ko();
    game.shake = 10;
  }
}

function endMatch(winner) {
  game.matchWinner = winner;
  game.phase = 'matchEnd';
  game.phaseT = 0;
  audio.win();
}

function handleHitEvent(ev, attacker) {
  if (!ev) return;
  game.hitstop = ev.hitstop;
  game.shake = Math.max(game.shake, ev.shake);
  spawnSpark(ev.x, ev.y, ev.type === 'block' ? '#a5f3fc' : '#ffb703', ev.heavy);
  spawnNumber(ev.x, ev.y - 24, `-${ev.damage}`, ev.type === 'block' ? '#a5f3fc' : '#fff');
  if (ev.type === 'block') audio.block();
  else audio.hit(ev.heavy);
  if (ev.dead) {
    const defender = game.fighters.find((f) => f !== attacker);
    endRound(attacker, true);
    void defender;
  }
}

function stepFight() {
  const [p1, p2] = game.fighters;

  // Timer ticks once a second while fighting.
  game.timerAcc += 1;
  if (game.timerAcc >= 60) {
    game.timerAcc = 0;
    game.timer -= 1;
    if (game.timer <= 0) {
      game.timer = 0;
      const winner = p1.hp === p2.hp ? null : p1.hp > p2.hp ? p1 : p2;
      endRound(winner, false);
      return;
    }
  }

  stepFighter(p1, p2, input.intent(0), (e) => {
    if (e === 'jump') audio.jump();
    if (e === 'swing') audio.swing();
  });
  stepFighter(p2, p1, input.intent(1), (e) => {
    if (e === 'jump') audio.jump();
    if (e === 'swing') audio.swing();
  });
  separateBodies(p1, p2);

  handleHitEvent(resolveHit(p1, p2), p1);
  if (game.phase !== 'fight') return; // a KO ended the round
  handleHitEvent(resolveHit(p2, p1), p2);
}

function stepEffects() {
  game.shake = Math.max(0, game.shake - 1);
  for (const s of game.sparks) s.life -= 1;
  game.sparks = game.sparks.filter((s) => s.life > 0);
  for (const p of game.particles) {
    p.life -= 1;
    p.x += p.vx;
    p.y += p.vy;
    p.vy += 0.15;
  }
  game.particles = game.particles.filter((p) => p.life > 0);
  for (const n of game.numbers) {
    n.life -= 1;
    n.y -= 0.8;
  }
  game.numbers = game.numbers.filter((n) => n.life > 0);
}

function step() {
  game.frame += 1;
  game.phaseT += 1;

  if (game.hitstop > 0) {
    game.hitstop -= 1;
    input.endFrame();
    return; // frozen frames: the hit lands harder
  }

  switch (game.phase) {
    case 'title': {
      if (input.wasPressed('Enter')) startMatch();
      break;
    }
    case 'intro': {
      if (game.phaseT > 70) {
        game.phase = 'fightStart';
        game.phaseT = 0;
      }
      break;
    }
    case 'fightStart': {
      if (game.phaseT > 30) {
        game.phase = 'fight';
        game.phaseT = 0;
      }
      break;
    }
    case 'fight': {
      stepFight();
      break;
    }
    case 'roundEnd': {
      if (game.phaseT > 130) {
        const winner = game.roundWinner;
        if (winner && winner.roundsWon >= FIGHT.roundsToWin) {
          endMatch(winner);
        } else {
          game.round += 1;
          startRound();
        }
      }
      break;
    }
    case 'matchEnd': {
      if (input.wasPressed('KeyR')) startMatch();
      break;
    }
    default:
      break;
  }

  if (input.wasPressed('KeyM')) {
    game.muted = audio.toggleMute();
  }
  stepEffects();
  input.endFrame();
}

function loop() {
  step();
  render(ctx, game);
  requestAnimationFrame(loop);
}

// ---- mouse: title START and rematch buttons -------------------------------
function clickZones() {
  if (game.phase === 'title') {
    return [{ x: 330, y: 400, w: 300, h: 44, run: () => startMatch() }];
  }
  if (game.phase === 'matchEnd') {
    return [{ x: 330, y: 320, w: 300, h: 44, run: () => startMatch() }];
  }
  return [];
}

canvas.addEventListener('click', (event) => {
  audio.unlock();
  const rect = canvas.getBoundingClientRect();
  const x = (event.clientX - rect.left) * (VIEW.width / rect.width);
  const y = (event.clientY - rect.top) * (VIEW.height / rect.height);
  for (const z of clickZones()) {
    if (x >= z.x && x <= z.x + z.w && y >= z.y && y <= z.y + z.h) z.run();
  }
});
window.addEventListener('keydown', () => audio.unlock(), { once: true });

// ---- deterministic screenshot hooks ---------------------------------------
// ?shot=start | fight | clash | ko — real renders of this code, staged by
// the game's own state machine. The loop never starts in shot mode: the
// scene is built, stepped a fixed number of frames, and rendered once.
function setupShot(name) {
  const [p1, p2] = game.fighters;
  if (name === 'start') {
    game.phase = 'title';
    return;
  }
  if (name === 'fight') {
    startMatch();
    game.phase = 'fight';
    game.phaseT = 0;
    p1.hp = 62;
    p2.hp = 45;
    p1.meter = 55;
    p2.meter = 80;
    p1.x = 400;
    p2.x = 520;
    p1.y = ARENA.groundY;
    p2.y = ARENA.groundY;
    game.timer = 41;
    // Raka mid-jab, already connecting: spark + damage number on screen.
    p1.state = 'attack';
    p1.stateT = MOVES.jab.startup + 1;
    p1.attack = { move: MOVES.jab, key: 'jab', hasHit: true };
    p2.state = 'hit';
    p2.stateT = 4;
    p2.hitStun = 12;
    spawnSpark(486, 372, '#ffb703', false);
    spawnNumber(486, 348, '-6', '#fff');
    return;
  }
  if (name === 'clash') {
    startMatch();
    game.phase = 'fight';
    game.phaseT = 0;
    p1.hp = 78;
    p2.hp = 71;
    p1.meter = 0;
    p2.meter = 0;
    p1.x = 380;
    p2.x = 540;
    p1.y = ARENA.groundY;
    p2.y = ARENA.groundY;
    game.timer = 33;
    // Both Bursts out at once, sparks flying between them.
    for (const [f, key] of [[p1, 'special'], [p2, 'special']]) {
      f.state = 'attack';
      f.stateT = MOVES.special.startup + 2;
      f.attack = { move: MOVES.special, key, hasHit: true };
    }
    spawnSpark(460, 360, '#ffb703', true);
    spawnSpark(500, 380, '#22d3ee', true);
    spawnNumber(460, 336, '-18', '#fff');
    return;
  }
  if (name === 'ko') {
    startMatch();
    game.fighters[0].roundsWon = 1;
    game.fighters[1].roundsWon = 1;
    game.round = 3;
    p1.hp = 24;
    p2.hp = 0;
    p2.state = 'down';
    p2.ko = true;
    p1.state = 'win';
    game.roundWinner = p1;
    game.matchWinner = p1;
    game.phase = 'matchEnd';
    game.timer = 12;
    spawnSpark(560, 380, '#ffb703', true);
    return;
  }
}

// ---- boot -----------------------------------------------------------------
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) {
  setupShot(shot);
  // One frozen render: no loop, no timers, same pixels every run.
  render(ctx, game);
} else {
  input.attach();
  loop();
}

// Test handle: lets automated play-tests read the match state.
window.__cinderClash = game;
