// Staged screenshots: deterministic game states for the four dossier shots.
// One job: put the real game into a late, dense, readable moment and freeze
// it, so each screenshot is a true render of the game's own code.

import { FIGHTERS } from './config.js';

// Seeded RNG so staged particle layouts are identical on every run.
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const SHOT_NAMES = ['1-cover.png', '2-select.png', '3-ko.png', '4-ai.png'];

// Stage the game G into the named shot. Returns true when staged.
export function stageShot(G, name) {
  const rng = mulberry32(name === '1-cover.png' ? 11 : name === '3-ko.png' ? 33 : 44);
  G.frozen = true;
  if (name === '2-select.png') {
    G.phase = 'select';
    G.sel1 = 'volta';
    G.sel2 = 'terra';
    G.mode = 'versus';
    return true;
  }
  if (name === '4-ai.png') {
    G.mode = 'cpu';
    G.phase = 'fight';
    G.round = 2;
    G.timer = 47;
    G.a = makeStagedFighter(G, 'volta', 'p1', 600, { hp: 64, meter: 82, combo: 3, comboDamage: 27, roundsWon: 1, damageDealt: 118, hitsLanded: 14 });
    G.b = makeStagedFighter(G, 'terra', 'p2', 700, { hp: 41, meter: 50, combo: 0, roundsWon: 0, damageDealt: 86, hitsLanded: 9 });
    G.b.state = 'block';
    G.b.blocking = true;
    G.a.state = 'attack';
    G.a.move = 'kick';
    G.a.movePhase = 'active';
    G.a.moveFrame = 9;
    G.aiBrain.state = 'ATTACK';
    G.aiBrain.thinking = 'Meter full — special time!';
    G.hype = 88;
    G.log = [
      'ROUND 2 — VOLTA takes the first blood',
      'TERRA blocks a 3-hit combo (−2 chip)',
      'VOLTA taunts: “Catch me if you can!”',
      'CPU BRAIN: ATTACK — in range, punish!',
    ];
    G.fx.impact(700, 500, 'medium');
    G.fx.damageNumber(700, 440, '9', '#ffb020', false);
    G.fx.banner('COUNTER HIT!', '+180 · VOLTA reads the block', '#ffd166', 9999);
    scatterSparks(G, rng, 700, 500, 10);
    return true;
  }
  if (name === '3-ko.png') {
    G.mode = 'versus';
    G.phase = 'over';
    G.round = 3;
    G.timer = 0;
    G.a = makeStagedFighter(G, 'terra', 'p1', 480, { hp: 18, meter: 64, roundsWon: 2, damageDealt: 214, hitsLanded: 23, maxCombo: 5 });
    G.b = makeStagedFighter(G, 'volta', 'p2', 760, { hp: 0, meter: 30, roundsWon: 1, damageDealt: 182, hitsLanded: 19, maxCombo: 4 });
    G.b.state = 'ko';
    G.a.state = 'win';
    G.winner = G.a;
    G.hype = 100;
    G.log = [
      'ROUND 3 — FINAL ROUND, 12 seconds left',
      'TERRA lands QUAKE SLAM for 20',
      'VOLTA staggers — DIZZY!',
      'K.O.! TERRA takes the dojo 2—1',
    ];
    G.fx.impact(760, 480, 'large');
    G.fx.damageNumber(760, 420, '20', '#ff5a3c', true);
    scatterSparks(G, rng, 760, 480, 18);
    return true;
  }
  // 1-cover.png — the late-round brawl.
  G.mode = 'versus';
  G.phase = 'fight';
  G.round = 3;
  G.timer = 12;
  G.a = makeStagedFighter(G, 'volta', 'p1', 600, { hp: 22, meter: 100, combo: 4, comboDamage: 31, roundsWon: 1, damageDealt: 167, hitsLanded: 19, maxCombo: 4 });
  G.b = makeStagedFighter(G, 'terra', 'p2', 690, { hp: 31, meter: 76, combo: 0, roundsWon: 1, damageDealt: 158, hitsLanded: 17, maxCombo: 3 });
  G.a.state = 'attack';
  G.a.move = 'jab';
  G.a.movePhase = 'active';
  G.a.moveFrame = 5;
  G.b.state = 'hitstun';
  G.b.stateFrames = 3;
  G.b.flash = 5;
  G.hype = 100;
  G.log = [
    'ROUND 3 — FINAL ROUND, 12 seconds left',
    'VOLTA: 4-HIT COMBO +31',
    'TERRA staggers — meter at 76%',
    'CROWD ROARS — meter building ×2',
  ];
  G.fx.impact(690, 490, 'medium');
  G.fx.damageNumber(690, 430, '5', '#ffb020', false);
  G.fx.banner('COUNTER HIT! ×4', '+320 · VOLTA one combo from the title', '#ffd166', 9999);
  scatterSparks(G, rng, 690, 490, 12);
  return true;
}

function makeStagedFighter(G, defId, side, x, patch) {
  const F = G.FighterClass;
  const f = new F(FIGHTERS[defId], side, x);
  Object.assign(f, patch);
  f.facing = side === 'p1' ? 1 : -1;
  return f;
}

function scatterSparks(G, rng, x, y, n) {
  const realRandom = Math.random;
  Math.random = rng;
  G.fx.burst(x, y, '#ffb020', n, 5);
  Math.random = realRandom;
}
