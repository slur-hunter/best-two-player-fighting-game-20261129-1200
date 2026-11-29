// EMBER CLASH — Neon Dojo Duel: tuning constants, fighters and stage.
// One job: every number the game balances on lives here, so the rest of the
// code reads behaviour from this file instead of inventing it inline.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const GROUND_Y = 596;
export const ROUND_TIME = 99;
export const ROUNDS_TO_WIN = 2;

export const STAGE = {
  name: 'NEON DOJO — ROOFTOP AT DUSK',
  place: 'Rooftop dojo above the night market, neon torii gate, paper lanterns',
  skyTop: '#1b1035',
  skyMid: '#57244f',
  skyLow: '#ff7a3c',
  sunColor: '#ffd166',
  floorTop: '#8a5a33',
  floorLow: '#5d3a20',
};

// A move: damage, reach in px, startup/recovery in frames (60fps), meter gain.
export const MOVES = {
  jab:    { name: 'JAB',    dmg: 5,  range: 78,  startup: 4,  active: 3,  recovery: 10, meter: 8,  push: 6 },
  kick:   { name: 'KICK',   dmg: 9,  range: 118, startup: 8,  active: 4,  recovery: 18, meter: 12, push: 14 },
  special:{ name: 'SPECIAL',dmg: 20, range: 150, startup: 12, active: 6,  recovery: 26, meter: 0,  push: 30 },
};

export const FIGHTERS = {
  volta: {
    id: 'volta',
    name: 'VOLTA',
    title: 'THE STORM FOX',
    color: '#ffb020',
    dark: '#c47a00',
    accent: '#ffe066',
    speed: 4.6,
    jumpV: -13.5,
    weight: 1.0,
    specialName: 'STORM LUNGE',
    specialDesc: 'Dash strike, 200px reach',
    specialRange: 200,
    taunt: 'Catch me if you can!',
    blurb: 'Fast hands, faster feet. Jab chains into everything.',
  },
  terra: {
    id: 'terra',
    name: 'TERRA',
    title: 'THE STONE BADGER',
    color: '#2ec4a5',
    dark: '#147a66',
    accent: '#8ff5dd',
    speed: 3.4,
    jumpV: -11.5,
    weight: 1.35,
    specialName: 'QUAKE SLAM',
    specialDesc: 'Ground shockwave, 90px reach',
    specialRange: 90,
    taunt: 'Come on. Hit me.',
    blurb: 'Slow, heavy, unmovable. One kick ends rounds.',
  },
};

export const AI_STATES = [
  'APPROACH', 'RETREAT', 'ATTACK', 'BLOCK', 'JUMP-IN', 'TAUNT', 'STUNNED', 'IDLE',
];

// Crowd hype: rises on every landed hit, decays over time; at 100 the crowd
// roars and both fighters build meter twice as fast for a while.
export const HYPE = { hitGain: 6, comboBonus: 4, decayPerSec: 2.5, roarAt: 100 };

// Stun: taking this much damage inside the window dizzies a fighter.
export const STUN = { damage: 30, windowFrames: 120, dizzyFrames: 90 };

export const CONTROLS = {
  p1: { left: 'A', right: 'D', jump: 'W', block: 'S', jab: 'F', kick: 'G', special: 'H', taunt: 'T', dash: 'Q' },
  p2: { left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown', jab: 'J', kick: 'K', special: 'L', taunt: 'U', dash: 'I' },
};
