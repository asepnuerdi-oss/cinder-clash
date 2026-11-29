// Cinder Clash — drawing. One job: paint everything the player sees: the
// sunset temple stage, the two fighters posed by their state, hit sparks and
// particles, and the HUD (health, timer, rounds, meter). No game logic here.

import { ARENA, VIEW } from './config.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawStage(ctx, t) {
  // Sunset sky.
  const sky = ctx.createLinearGradient(0, 0, 0, ARENA.groundY);
  sky.addColorStop(0, '#2b1055');
  sky.addColorStop(0.45, '#7597de');
  sky.addColorStop(0.72, '#ff7e5f');
  sky.addColorStop(1, '#feb47b');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, ARENA.groundY);

  // Low sun with a halo.
  const sunX = VIEW.width / 2;
  const sunY = 300;
  const halo = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 150);
  halo.addColorStop(0, 'rgba(255, 214, 130, 0.9)');
  halo.addColorStop(1, 'rgba(255, 214, 130, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 150, sunY - 150, 300, 300);
  ctx.fillStyle = '#ffd682';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 46, 0, Math.PI * 2);
  ctx.fill();

  // Distant temple silhouette (candi) and pillars.
  ctx.fillStyle = '#3a1c5e';
  ctx.beginPath();
  ctx.moveTo(90, ARENA.groundY);
  ctx.lineTo(150, 250);
  ctx.lineTo(210, 250);
  ctx.lineTo(250, 180);
  ctx.lineTo(290, 250);
  ctx.lineTo(350, 250);
  ctx.lineTo(410, ARENA.groundY);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2c1448';
  for (const px of [620, 700, 780, 860]) {
    ctx.fillRect(px, 300, 26, ARENA.groundY - 300);
    ctx.fillRect(px - 8, 288, 42, 14);
  }
  // Drifting embers in the air.
  ctx.fillStyle = 'rgba(255, 150, 60, 0.7)';
  for (let i = 0; i < 14; i++) {
    const ex = (i * 137 + t * 0.35) % VIEW.width;
    const ey = 120 + ((i * 89 + t * 0.5) % 300);
    ctx.beginPath();
    ctx.arc(ex, ey, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Stone floor.
  ctx.fillStyle = '#4a2c3f';
  ctx.fillRect(0, ARENA.groundY, VIEW.width, VIEW.height - ARENA.groundY);
  ctx.fillStyle = '#5d3a4e';
  for (let x = 0; x < VIEW.width; x += 80) {
    ctx.fillRect(x, ARENA.groundY, 2, VIEW.height - ARENA.groundY);
  }
  ctx.fillStyle = '#6b4457';
  ctx.fillRect(0, ARENA.groundY, VIEW.width, 6);
  // Arena edge torches with flickering flame.
  for (const tx of [36, VIEW.width - 36]) {
    const fl = Math.sin(t * 0.35 + tx) * 3;
    ctx.fillStyle = '#2c1448';
    ctx.fillRect(tx - 4, ARENA.groundY - 46, 8, 46);
    ctx.fillStyle = '#ffb703';
    ctx.beginPath();
    ctx.ellipse(tx, ARENA.groundY - 56 + fl * 0.4, 7, 12 + fl, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff5a1f';
    ctx.beginPath();
    ctx.ellipse(tx, ARENA.groundY - 54, 3.5, 6 + fl * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

// Pose helpers: where each limb goes for a state, so the two fighters read
// differently in every pose.
function poseFor(f) {
  const t = f.stateT;
  const bob = f.state === 'idle' ? Math.sin(t * 0.08) * 2 : 0;
  const walkSwing = f.state === 'walk' ? Math.sin(f.walkCycle * 0.35) * 10 : 0;
  return { bob, walkSwing };
}

function drawFighter(ctx, f, t) {
  const d = f.def;
  const { bob, walkSwing } = poseFor(f);
  const x = f.x;
  const ground = f.y;
  const dir = f.facing;
  const h = d.height;
  const w = d.width;

  ctx.save();
  ctx.translate(x, ground + bob * 0.3);
  ctx.scale(dir, 1);

  // Shadow.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 2, w * 0.75, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  if (f.state === 'down') {
    // Lying flat, knocked out.
    ctx.fillStyle = d.body;
    roundRect(ctx, -w * 0.9, -26, w * 1.8, 24, 8);
    ctx.fill();
    ctx.fillStyle = d.skin;
    ctx.beginPath();
    ctx.arc(w * 0.95, -18, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  const lean = f.state === 'hit' ? -0.22 : f.state === 'block' ? 0.1 : 0.04;
  ctx.rotate(lean);

  // Back leg, front leg.
  ctx.strokeStyle = d.body;
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, -52);
  ctx.lineTo(-8 - walkSwing * 0.4, 0);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, -52);
  ctx.lineTo(10 + walkSwing * 0.4, 0);
  ctx.stroke();

  // Torso (armor).
  ctx.fillStyle = d.armor;
  roundRect(ctx, -w / 2, -h + 12, w, 58, 10);
  ctx.fill();
  ctx.fillStyle = d.trim;
  ctx.fillRect(-w / 2, -h + 34, w, 4);

  // Belt/sash.
  ctx.fillStyle = d.accent;
  ctx.fillRect(-w / 2, -h + 56, w, 8);
  if (!d.horned) {
    // Nara's sash flows behind her.
    ctx.strokeStyle = d.accent;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-w / 2, -h + 60);
    ctx.quadraticCurveTo(-w - 18, -h + 70 + Math.sin(t * 0.12) * 5, -w - 26, -h + 52);
    ctx.stroke();
  }

  // Head.
  ctx.fillStyle = d.skin;
  ctx.beginPath();
  ctx.arc(2, -h - 2, 13, 0, Math.PI * 2);
  ctx.fill();
  // Helm / headband.
  if (d.horned) {
    ctx.fillStyle = d.armor;
    ctx.beginPath();
    ctx.arc(2, -h - 6, 13, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = d.trim;
    ctx.beginPath();
    ctx.moveTo(-8, -h - 12);
    ctx.lineTo(-20, -h - 30);
    ctx.lineTo(-4, -h - 16);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(12, -h - 12);
    ctx.lineTo(24, -h - 30);
    ctx.lineTo(8, -h - 16);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillStyle = d.accent;
    ctx.fillRect(-11, -h - 12, 26, 5);
    ctx.beginPath();
    ctx.moveTo(-11, -h - 10);
    ctx.lineTo(-24, -h + 2);
    ctx.lineTo(-16, -h - 6);
    ctx.closePath();
    ctx.fill();
  }
  // Eye.
  ctx.fillStyle = '#1c1917';
  ctx.fillRect(6, -h - 4, 4, 3);

  // Arms: posed by state.
  ctx.strokeStyle = d.skin;
  ctx.lineWidth = 8;
  if (f.state === 'attack' && f.attack) {
    const m = f.attack.move;
    const active = f.stateT >= m.startup && f.stateT < m.startup + m.active;
    const extend = active ? m.reach * 0.82 : (f.stateT / m.startup) * m.reach * 0.6;
    // Striking arm.
    ctx.strokeStyle = d.armor;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(4, -h + 24);
    ctx.lineTo(10 + extend, -h + (m.key === 'kick' ? 52 : 26));
    ctx.stroke();
    ctx.fillStyle = d.trim;
    ctx.beginPath();
    ctx.arc(10 + extend, -h + (m.key === 'kick' ? 52 : 26), 7, 0, Math.PI * 2);
    ctx.fill();
    // Guard arm stays up.
    ctx.strokeStyle = d.skin;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(0, -h + 22);
    ctx.lineTo(-12, -h + 34);
    ctx.stroke();
    if (f.attack.key === 'special') {
      // Ember aura while the special winds up.
      ctx.fillStyle = 'rgba(255, 90, 31, 0.35)';
      ctx.beginPath();
      ctx.arc(10 + extend, -h + 26, 22 + Math.sin(t * 0.5) * 4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (f.state === 'block') {
    ctx.beginPath();
    ctx.moveTo(0, -h + 22);
    ctx.lineTo(14, -h + 30);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -h + 30);
    ctx.lineTo(14, -h + 44);
    ctx.stroke();
    ctx.fillStyle = 'rgba(165, 243, 252, 0.35)';
    roundRect(ctx, 12, -h + 6, 6, 52, 3);
    ctx.fill();
  } else {
    // Guard: both fists up.
    ctx.beginPath();
    ctx.moveTo(0, -h + 22);
    ctx.lineTo(12, -h + 30);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -h + 30);
    ctx.lineTo(12, -h + 44);
    ctx.stroke();
  }

  ctx.restore();

  // Name tag under the fighter.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  roundRect(ctx, x - 34, ground + 10, 68, 18, 6);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(d.name, x, ground + 23);
}

function drawSparks(ctx, sparks) {
  for (const s of sparks) {
    const a = Math.max(0, s.life / s.maxLife);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.translate(s.x, s.y);
    ctx.rotate(s.rot + s.life * 0.1);
    ctx.fillStyle = s.color;
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.moveTo(0, 0);
      ctx.lineTo(2.5, -s.size);
      ctx.lineTo(-2.5, -s.size);
    }
    ctx.fill();
    ctx.restore();
  }
}

function drawParticles(ctx, particles) {
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawDamageNumbers(ctx, numbers) {
  ctx.textAlign = 'center';
  for (const n of numbers) {
    ctx.globalAlpha = Math.max(0, n.life / n.maxLife);
    ctx.font = 'bold 20px sans-serif';
    ctx.fillStyle = n.color;
    ctx.fillText(n.text, n.x, n.y);
  }
  ctx.globalAlpha = 1;
}

function healthBar(ctx, x, y, w, hp, maxHp, flip, color) {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
  roundRect(ctx, x - 3, y - 3, w + 6, 22, 6);
  ctx.fill();
  ctx.fillStyle = '#3f1d1d';
  roundRect(ctx, x, y, w, 16, 4);
  ctx.fill();
  const ratio = Math.max(0, hp / maxHp);
  const fillW = w * ratio;
  ctx.fillStyle = ratio > 0.5 ? color : ratio > 0.25 ? '#f59e0b' : '#dc2626';
  if (flip) {
    roundRect(ctx, x + w - fillW, y, fillW, 16, 4);
  } else {
    roundRect(ctx, x, y, fillW, 16, 4);
  }
  ctx.fill();
}

function drawHud(ctx, game) {
  const { fighters, timer, round } = game;
  const [p1, p2] = fighters;

  // Health bars.
  ctx.textAlign = 'left';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillStyle = '#fff';
  ctx.fillText(`${p1.def.name} — ${p1.def.title}`, 30, 28);
  healthBar(ctx, 30, 36, 340, p1.hp, 100, false, '#ff5a1f');
  ctx.textAlign = 'right';
  ctx.fillText(`${p2.def.name} — ${p2.def.title}`, VIEW.width - 30, 28);
  healthBar(ctx, VIEW.width - 370, 36, 340, p2.hp, 100, true, '#22d3ee');
  ctx.textAlign = 'center';

  // Timer.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
  ctx.beginPath();
  ctx.arc(VIEW.width / 2, 52, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText(String(Math.max(0, Math.ceil(timer))), VIEW.width / 2, 61);

  // Round pips.
  for (let i = 0; i < 2; i++) {
    ctx.fillStyle = i < p1.roundsWon ? '#ff5a1f' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(360 + i * 22, 52, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = i < p2.roundsWon ? '#22d3ee' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(VIEW.width - 360 - i * 22, 52, 8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText(`ROUND ${round}`, VIEW.width / 2, 96);

  // Meter bars.
  for (const [f, x, flip] of [[p1, 30, false], [p2, VIEW.width - 270, true]]) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
    roundRect(ctx, x - 3, 62, 246, 12, 5);
    ctx.fill();
    ctx.fillStyle = '#7c3aed';
    const mw = 240 * (f.meter / 100);
    if (flip) roundRect(ctx, x + 240 - mw, 65, mw, 6, 3);
    else roundRect(ctx, x, 65, mw, 6, 3);
    ctx.fill();
    ctx.fillStyle = f.meter >= 100 ? '#ffd166' : '#c4b5fd';
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = flip ? 'right' : 'left';
    ctx.fillText(f.meter >= 100 ? 'BURST READY' : 'METER', flip ? x + 240 : x, 88);
  }
  ctx.textAlign = 'center';
}

function drawBanner(ctx, text, sub, color) {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.fillRect(0, 190, VIEW.width, 110);
  ctx.fillStyle = color;
  ctx.font = 'bold 64px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(text, VIEW.width / 2, 258);
  if (sub) {
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText(sub, VIEW.width / 2, 288);
  }
}

function drawTitle(ctx, t) {
  ctx.fillStyle = 'rgba(20, 8, 40, 0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 72px sans-serif';
  ctx.fillText('CINDER CLASH', VIEW.width / 2, 170);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('Duel of the Ember Twins', VIEW.width / 2, 208);
  ctx.font = '16px sans-serif';
  ctx.fillStyle = '#fde68a';
  ctx.fillText('Two fighters. One arena. Best of three rounds.', VIEW.width / 2, 244);

  // Fighter cards.
  const cards = [
    { name: 'RAKA', title: 'Ember Knight', color: '#ff5a1f', keys: 'A/D move · W jump · S block · F jab · G kick · H burst', x: 250 },
    { name: 'NARA', title: 'Storm Dancer', color: '#22d3ee', keys: '←/→ move · ↑ jump · ↓ block · K jab · L kick · ; burst', x: 710 },
  ];
  for (const c of cards) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
    roundRect(ctx, c.x - 190, 280, 380, 96, 12);
    ctx.fill();
    ctx.strokeStyle = c.color;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = c.color;
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText(c.name, c.x, 316);
    ctx.fillStyle = '#fff';
    ctx.font = '15px sans-serif';
    ctx.fillText(c.title, c.x, 340);
    ctx.font = '13px sans-serif';
    ctx.fillStyle = '#e5e7eb';
    ctx.fillText(c.keys, c.x, 362);
  }

  // Clickable START button (the click zone lives in main.js).
  ctx.fillStyle = '#ff5a1f';
  roundRect(ctx, 330, 396, 300, 44, 10);
  ctx.fill();
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('▶  START FIGHT', VIEW.width / 2, 425);

  const pulse = 0.6 + Math.sin(t * 0.1) * 0.4;
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText('or press ENTER', VIEW.width / 2, 468);
  ctx.globalAlpha = 1;
  ctx.font = '13px sans-serif';
  ctx.fillStyle = '#d1d5db';
  ctx.fillText('Block to chip less damage · Fill your meter to unleash a Burst · M mutes sound', VIEW.width / 2, 496);
}

export function render(ctx, game) {
  const t = game.frame;
  ctx.save();
  if (game.shake > 0) {
    ctx.translate((Math.random() - 0.5) * game.shake, (Math.random() - 0.5) * game.shake);
  }
  drawStage(ctx, t);
  for (const f of game.fighters) drawFighter(ctx, f, t);
  drawSparks(ctx, game.sparks);
  drawParticles(ctx, game.particles);
  drawDamageNumbers(ctx, game.numbers);
  drawHud(ctx, game);
  ctx.restore();

  if (game.phase === 'title') drawTitle(ctx, t);
  if (game.phase === 'intro') {
    drawBanner(ctx, `ROUND ${game.round}`, game.fighters[0].def.name + '  VS  ' + game.fighters[1].def.name, '#ffd166');
  }
  if (game.phase === 'fightStart') {
    drawBanner(ctx, 'FIGHT!', '', '#ff5a1f');
  }
  if (game.phase === 'roundEnd') {
    const w = game.roundWinner;
    drawBanner(ctx, 'K.O.!', w ? `${w.def.name} takes the round` : 'Time — draw', '#ff5a1f');
  }
  if (game.phase === 'matchEnd') {
    const w = game.matchWinner;
    drawBanner(ctx, `${w.def.name} WINS!`, 'Press R or click REMATCH to fight again', w.def.accent);
    // Clickable REMATCH button (the click zone lives in main.js).
    ctx.fillStyle = '#ff5a1f';
    roundRect(ctx, 330, 320, 300, 44, 10);
    ctx.fill();
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 22px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('↻  REMATCH', VIEW.width / 2, 349);
  }
}
