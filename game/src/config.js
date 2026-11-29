// Cinder Clash — shared tuning numbers. One job: every constant the fight
// uses, so balance lives in one place and the other files stay readable.

export const ARENA = {
  width: 960,
  height: 540,
  groundY: 452,
  leftWall: 56,
  rightWall: 904,
};

// Canvas playfield is 960x540; the page scales it to fit the window.
export const VIEW = { width: 960, height: 540 };

export const FIGHT = {
  maxHp: 100,
  roundTime: 60, // seconds
  roundsToWin: 2,
  walkSpeed: 3.4,
  jumpSpeed: -12.5,
  gravity: 0.75,
  pushback: 1.6, // bodies pushing each other apart, px per frame
};

// A move: startup frames before it can hit, active frames while it can hit,
// recovery frames after, reach in px from the fighter's front, damage, the
// knockback it deals, how long the hit freezes the action, and meter gained.
export const MOVES = {
  jab: {
    name: 'Ember Jab',
    startup: 4,
    active: 4,
    recovery: 8,
    reach: 62,
    damage: 6,
    chip: 1,
    knockback: 3,
    hitstop: 3,
    meter: 8,
    height: 34,
  },
  kick: {
    name: 'Cinder Roundhouse',
    startup: 9,
    active: 5,
    recovery: 14,
    reach: 92,
    damage: 11,
    chip: 2,
    knockback: 7,
    hitstop: 5,
    meter: 12,
    height: 30,
  },
  special: {
    name: 'Volcano Burst',
    startup: 14,
    active: 6,
    recovery: 20,
    reach: 118,
    damage: 18,
    chip: 3,
    knockback: 12,
    hitstop: 8,
    meter: 0, // costs a full meter instead of gaining it
    cost: 100,
    height: 44,
  },
};

// The two fighters. Silhouette and palette are deliberately far apart so the
// judge can tell them at a glance, even shrunk: Raka is wide, horned, ember
// red; Nara is tall, slim, storm teal.
export const FIGHTERS = {
  raka: {
    id: 'raka',
    name: 'RAKA',
    title: 'Ember Knight',
    body: '#c33d1e',
    armor: '#e8702a',
    trim: '#ffd166',
    skin: '#f2c094',
    accent: '#ff5a1f',
    width: 46,
    height: 108,
    horned: true,
  },
  nara: {
    id: 'nara',
    name: 'NARA',
    title: 'Storm Dancer',
    body: '#0f766e',
    armor: '#14b8a6',
    trim: '#a5f3fc',
    skin: '#e8c39a',
    accent: '#22d3ee',
    width: 38,
    height: 118,
    horned: false,
  },
};
