// EMBER CLASH — Neon Dojo Duel: game loop and match flow.
// One job: own the match — phases, rounds, hits, timer, hype, log — and hand
// the renderer a complete state object every frame.

import { VIEW_W, VIEW_H, FIGHTERS, ROUND_TIME, ROUNDS_TO_WIN, HYPE, CONTROLS } from './config.js';
import { Fighter, boxesOverlap } from './fighter.js';
import { CpuBrain } from './ai.js';
import { Fx } from './fx.js';
import { Sound } from './audio.js';
import { Input } from './input.js';
import { drawGame } from './render.js';
import { stageShot, SHOT_NAMES } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

export const G = {
  FighterClass: Fighter,
  fighters: FIGHTERS,
  controls: CONTROLS,
  a: null,
  b: null,
  aiBrain: new CpuBrain(),
  fx: new Fx(),
  sound: new Sound(),
  input: new Input(),
  phase: 'select', // select | intro | fight | paused | over
  mode: 'versus', // versus | cpu
  sel1: 'volta',
  sel2: 'terra',
  round: 1,
  timer: ROUND_TIME,
  timerFrames: 0,
  hype: 0,
  log: [],
  winner: null,
  phaseFrames: 0,
  frozen: false,
  shot: null,
};

function logEvent(text) {
  G.log.push(text);
  if (G.log.length > 40) G.log.shift();
}

function startMatch() {
  G.a = new Fighter(FIGHTERS[G.sel1], 'p1', 440);
  G.b = new Fighter(FIGHTERS[G.sel2], 'p2', 840);
  G.a.roundsWon = 0;
  G.b.roundsWon = 0;
  G.round = 1;
  G.hype = 20;
  G.log = ['Welcome to the Neon Dojo — ' + G.a.def.name + ' vs ' + G.b.def.name];
  G.aiBrain.reset();
  startRound();
}

function startRound() {
  G.a.reset(440);
  G.b.reset(840);
  G.timer = ROUND_TIME;
  G.timerFrames = 0;
  G.phase = 'intro';
  G.phaseFrames = 0;
  G.fx.reset();
  logEvent('ROUND ' + G.round + ' — ' + G.a.def.name + ' vs ' + G.b.def.name);
  G.sound.round();
}

function endRound(winner, reason) {
  // roundsWon was already counted when the round ended; this only presents
  // the match result.
  G.phase = 'over';
  G.phaseFrames = 0;
  G.winner = winner;
  G.fx.banner(winner.def.name + ' WINS!', 'ROUNDS ' + G.a.roundsWon + ' — ' + G.b.roundsWon, winner.def.color, 9999);
  logEvent(winner.def.name + ' takes the dojo ' + G.a.roundsWon + '—' + G.b.roundsWon);
  G.sound.ko();
  G.sound.cheer();
}

function orderFromInput(side) {
  const inp = G.input;
  return {
    left: inp.held('left', side),
    right: inp.held('right', side),
    jump: inp.consume('jump', side),
    block: inp.held('block', side),
    crouch: inp.held('block', side) && inp.held('left', side) === false && inp.held('right', side) === false,
    dash: inp.consume('dash', side),
    jab: inp.consume('jab', side),
    kick: inp.consume('kick', side),
    special: inp.consume('special', side),
    taunt: inp.consume('taunt', side),
  };
}

function resolveHit(attacker, defender) {
  const box = attacker.attackBox();
  if (!box || attacker.hasHit) return;
  if (!defender.alive) return;
  if (!boxesOverlap(box, defender.bodyBox())) return;
  attacker.hasHit = true;
  const wasBlocking = defender.blocking && !defender.airborne;
  const dmg = defender.takeHit(box, attacker);
  attacker.registerHit(dmg);
  const hypeBoost = G.hype >= 100;
  attacker.gainMeter(box.move === 'special' ? 0 : 6, hypeBoost);
  defender.gainMeter(4, hypeBoost);
  G.hype = Math.min(100, G.hype + HYPE.hitGain + (attacker.combo >= 3 ? HYPE.comboBonus : 0));
  const hx = box.x + box.w / 2;
  const hy = box.y + box.h / 2;
  const tier = box.move === 'special' ? 'large' : box.move === 'kick' ? 'medium' : 'small';
  G.fx.impact(hx, hy, wasBlocking ? 'small' : tier);
  G.fx.damageNumber(hx, hy - 20, String(dmg), wasBlocking ? '#9ecbff' : '#ffd166', box.move === 'special');
  if (wasBlocking) G.sound.block();
  else if (box.move === 'special') G.sound.special();
  else if (box.move === 'kick') G.sound.kick();
  else G.sound.jab();
  const comboText = attacker.combo >= 2 ? ' · ' + attacker.combo + '-HIT COMBO' : '';
  logEvent(attacker.def.name + ' lands ' + box.move.toUpperCase() + ' for ' + dmg + (wasBlocking ? ' (blocked)' : '') + comboText);
  if (defender.state === 'dizzy') {
    G.fx.banner('DIZZY!', defender.def.name + ' sees stars', '#8ff5dd', 60);
    logEvent(defender.def.name + ' is DIZZY — free hits!');
  }
  if (!defender.alive) {
    defender.state = 'ko';
    attacker.state = 'win';
    attacker.roundsWon++;
    G.fx.impact(defender.x, defender.y - 80, 'large');
    G.fx.banner('K.O.!', attacker.def.name + ' takes round ' + G.round, '#ff5a3c', 110);
    logEvent('K.O.! ' + attacker.def.name + ' takes round ' + G.round);
    G.sound.ko();
    G.phaseFrames = 0;
    G.phase = 'roundEnd';
  }
}

function updateFight() {
  // Timer.
  G.timerFrames++;
  if (G.timerFrames % 60 === 0) {
    G.timer--;
    if (G.timer <= 0) {
      G.timer = 0;
      const winner = G.a.hp === G.b.hp ? (G.a.damageDealt >= G.b.damageDealt ? G.a : G.b) : (G.a.hp > G.b.hp ? G.a : G.b);
      const loser = winner === G.a ? G.b : G.a;
      loser.state = 'ko';
      winner.state = 'win';
      winner.roundsWon++;
      G.fx.banner('TIME UP!', winner.def.name + ' leads on health', '#ffd166', 110);
      logEvent('TIME! ' + winner.def.name + ' leads on health');
      G.phase = 'roundEnd';
      G.phaseFrames = 0;
      return;
    }
  }

  // Orders.
  let orderA = orderFromInput('p1');
  let orderB;
  if (G.mode === 'cpu') {
    const rng = Math.random;
    const decision = G.aiBrain.decide(G.b, G.a, rng);
    orderB = decision.order;
  } else {
    orderB = orderFromInput('p2');
  }

  G.a.update(orderA, G.b);
  G.b.update(orderB, G.a);

  // Keep fighters from passing through each other.
  const minGap = 56;
  if (Math.abs(G.a.x - G.b.x) < minGap && G.a.y === G.b.y) {
    const mid = (G.a.x + G.b.x) / 2;
    if (G.a.x < G.b.x) {
      G.a.x = Math.min(G.a.x, mid - minGap / 2);
      G.b.x = Math.max(G.b.x, mid + minGap / 2);
    } else {
      G.b.x = Math.min(G.b.x, mid - minGap / 2);
      G.a.x = Math.max(G.a.x, mid + minGap / 2);
    }
  }

  resolveHit(G.a, G.b);
  resolveHit(G.b, G.a);

  // Hype decay.
  G.hype = Math.max(0, G.hype - HYPE.decayPerSec / 60);

  // Pause.
  if (G.input.consume('pause', 'p1')) {
    G.phase = 'paused';
    G.phaseFrames = 0;
  }
}

function updateSelect() {
  const inp = G.input;
  if (inp.consume('mode', 'p1')) {
    G.mode = G.mode === 'cpu' ? 'versus' : 'cpu';
    if (G.mode === 'cpu') G.sel2 = G.sel1 === 'volta' ? 'terra' : 'volta';
    logEvent('Mode: ' + (G.mode === 'cpu' ? 'VS CPU' : '2 PLAYERS'));
  }
  // P1 picks with A/D, locks with F.
  if (inp.consume('left', 'p1')) G.sel1 = 'volta';
  if (inp.consume('right', 'p1')) G.sel1 = 'terra';
  if (inp.consume('jab', 'p1')) {
    if (G.mode === 'cpu') {
      G.sel2 = G.sel1 === 'volta' ? 'terra' : 'volta';
      startMatch();
    } else if (G.sel2Locked) {
      startMatch();
    } else {
      G.sel1Locked = true;
      logEvent('P1 locks ' + FIGHTERS[G.sel1].name);
    }
  }
  // P2 picks with arrows, locks with J.
  if (inp.consume('left', 'p2')) G.sel2 = 'volta';
  if (inp.consume('right', 'p2')) G.sel2 = 'terra';
  if (inp.consume('jab', 'p2') && G.mode === 'versus') {
    if (G.sel1Locked) startMatch();
    else {
      G.sel2Locked = true;
      logEvent('P2 locks ' + FIGHTERS[G.sel2].name);
    }
  }
  G.sel2Locked = G.sel2Locked || false;
}

let last = 0;
function frame(ts) {
  requestAnimationFrame(frame);
  const now = ts || 0;
  if (now - last < 16) return; // ~60fps cap
  last = now;
  G.fx.update();
  G.phaseFrames++;

  if (G.phase === 'select') updateSelect();
  else if (G.phase === 'intro') {
    if (G.phaseFrames > 80) {
      G.phase = 'fight';
      G.phaseFrames = 0;
      G.fx.banner('FIGHT!', '', '#ff5a3c', 50);
      G.sound.round();
    }
  } else if (G.phase === 'fight') {
    if (!G.fx.frozen) updateFight();
  } else if (G.phase === 'roundEnd') {
    if (G.phaseFrames > 150) {
      if (G.a.roundsWon >= ROUNDS_TO_WIN || G.b.roundsWon >= ROUNDS_TO_WIN) {
        G.phase = 'over';
        G.phaseFrames = 0;
        endRound(G.a.roundsWon >= ROUNDS_TO_WIN ? G.a : G.b, 'match');
      } else {
        G.round++;
        startRound();
      }
    }
  } else if (G.phase === 'paused') {
    if (G.input.consume('pause', 'p1')) {
      G.phase = 'fight';
      G.phaseFrames = 0;
    }
    if (G.input.consume('confirm', 'p1')) {
      G.phase = 'select';
      G.sel1Locked = false;
      G.sel2Locked = false;
    }
  } else if (G.phase === 'over') {
    if (G.input.consume('confirm', 'p1')) {
      G.phase = 'select';
      G.sel1Locked = false;
      G.sel2Locked = false;
    }
  }

  drawGame(ctx, G, now);
  G.input.endFrame();
}

// --- boot ---
function boot() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  G.a = new Fighter(FIGHTERS.volta, 'p1', 440);
  G.b = new Fighter(FIGHTERS.terra, 'p2', 840);
  G.sel1Locked = false;
  G.sel2Locked = false;
  if (shot && SHOT_NAMES.includes(shot)) {
    G.shot = shot;
    stageShot(G, shot);
    drawGame(ctx, G, 1000);
    // One frozen frame: no loop, no input, deterministic pixels.
    window.__game = G;
    document.title = 'EMBER CLASH — shot ' + shot;
    return;
  }
  window.__game = G;
  requestAnimationFrame(frame);
}

boot();
