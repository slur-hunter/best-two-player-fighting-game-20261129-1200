// Rendering: canvas drawing for the stage, the fighters and every HUD panel.
// One job: turn game state into a frame a judge can read at contact-sheet
// size — two fighters, health, meters, timer, combos, AI brain, log, controls.

import { VIEW_W, VIEW_H, GROUND_Y, STAGE, MOVES } from './config.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function bar(ctx, x, y, w, h, frac, fill, back) {
  ctx.fillStyle = back || 'rgba(0,0,0,0.55)';
  rr(ctx, x, y, w, h, h / 2);
  ctx.fill();
  if (frac > 0) {
    ctx.fillStyle = fill;
    rr(ctx, x, y, Math.max(h, w * Math.min(1, frac)), h, h / 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1;
  rr(ctx, x, y, w, h, h / 2);
  ctx.stroke();
}

// ---------- stage ----------

export function drawStage(ctx, t) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, STAGE.skyTop);
  g.addColorStop(0.55, STAGE.skyMid);
  g.addColorStop(0.82, STAGE.skyLow);
  g.addColorStop(1, '#2a1608');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // Setting sun.
  ctx.fillStyle = STAGE.sunColor;
  ctx.beginPath();
  ctx.arc(640, 430, 56, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,209,102,0.25)';
  ctx.beginPath();
  ctx.arc(640, 430, 80, 0, Math.PI * 2);
  ctx.fill();

  // City skyline, bases on the horizon just above the floor.
  ctx.fillStyle = '#241335';
  const skyline = [90, 150, 110, 200, 140, 175, 100, 210, 160, 120, 190, 115, 170, 145];
  let sx = 0;
  for (const h of skyline) {
    ctx.fillRect(sx, 560 - h, 88, h + 30);
    sx += 92;
  }
  // Lit windows.
  ctx.fillStyle = 'rgba(255,209,102,0.75)';
  for (let i = 0; i < 46; i++) {
    const wx = (i * 173) % 1260 + 8;
    const wy = 360 + ((i * 97) % 170);
    ctx.fillRect(wx, wy, 5, 7);
  }

  // Neon torii gate behind the fighters.
  ctx.save();
  ctx.strokeStyle = '#ff4d6d';
  ctx.lineWidth = 10;
  ctx.shadowColor = '#ff4d6d';
  ctx.shadowBlur = 18;
  ctx.beginPath();
  ctx.moveTo(420, 200);
  ctx.quadraticCurveTo(640, 168, 860, 200);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(470, 240);
  ctx.lineTo(810, 240);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(500, 240);
  ctx.lineTo(500, 560);
  ctx.moveTo(780, 240);
  ctx.lineTo(780, 560);
  ctx.stroke();
  ctx.restore();

  // Paper lanterns.
  for (const [lx, ly, s] of [[180, 210, 1], [1100, 190, 1.15], [330, 260, 0.8], [950, 250, 0.85]]) {
    const sway = Math.sin(t * 0.02 + lx) * 4;
    ctx.fillStyle = '#ff5a3c';
    ctx.beginPath();
    ctx.ellipse(lx + sway, ly, 26 * s, 32 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(lx + sway - 18 * s, ly - 6, 36 * s, 5);
    ctx.fillRect(lx + sway - 18 * s, ly + 8, 36 * s, 5);
    ctx.fillStyle = '#3a1c10';
    ctx.fillRect(lx + sway - 6, ly - 38 * s, 12, 8);
  }

  // Wooden dojo floor.
  const fg = ctx.createLinearGradient(0, GROUND_Y - 40, 0, VIEW_H);
  fg.addColorStop(0, STAGE.floorTop);
  fg.addColorStop(1, STAGE.floorLow);
  ctx.fillStyle = fg;
  ctx.fillRect(0, GROUND_Y - 8, VIEW_W, VIEW_H - GROUND_Y + 8);
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 9; i++) {
    ctx.beginPath();
    ctx.moveTo(0, GROUND_Y + 14 + i * 12);
    ctx.lineTo(VIEW_W, GROUND_Y + 14 + i * 12);
    ctx.stroke();
  }
  // Centre line mark on the floor.
  ctx.fillStyle = 'rgba(255,209,102,0.8)';
  ctx.fillRect(636, GROUND_Y - 8, 8, 10);
}

// ---------- fighters ----------

function drawFighter(ctx, f, t) {
  const def = f.def;
  const dir = f.facing;
  const bob = f.state === 'idle' ? Math.sin(t * 0.08 + f.id) * 2 : 0;
  const flash = f.flash > 0;
  ctx.save();
  ctx.translate(f.x + (f.state === 'hitstun' ? -dir * 4 : 0), f.y);
  ctx.scale(1.22, 1.22); // Fighters read at contact-sheet size.
  if (f.state === 'ko') {
    // Lying flat.
    ctx.translate(0, -14);
    ctx.rotate(dir * 0.06);
    ctx.fillStyle = def.dark;
    rr(ctx, -70, -26, 140, 26, 12);
    ctx.fill();
    ctx.fillStyle = def.color;
    ctx.beginPath();
    ctx.arc(62 * dir, -26, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('× ×', 62 * dir, -20);
    ctx.restore();
    return;
  }

  const crouch = f.crouching || f.state === 'crouch' ? 0.82 : 1;
  const hipY = -72 * crouch + bob;
  const shoulderY = -112 * crouch + bob;
  const headY = -128 * crouch + bob;
  const lean = f.state === 'attack' ? dir * 10 : f.state === 'hitstun' ? -dir * 12 : f.state === 'block' ? dir * 4 : 0;

  // Aura for a ready special.
  if (f.meter >= 50 && f.state !== 'ko') {
    ctx.fillStyle = def.id === 'volta' ? 'rgba(255,176,32,0.18)' : 'rgba(46,196,165,0.18)';
    ctx.beginPath();
    ctx.ellipse(0, -70, 62, 78, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Legs.
  ctx.strokeStyle = def.dark;
  ctx.lineWidth = 15;
  ctx.lineCap = 'round';
  const step = f.state === 'walk' ? Math.sin(f.walkCycle) * 14 : 0;
  const jumpTuck = f.airborne ? -18 : 0;
  ctx.beginPath();
  ctx.moveTo(-6, hipY);
  ctx.lineTo(-14 + step, -2 + jumpTuck);
  ctx.moveTo(8, hipY);
  ctx.lineTo(16 - step, -2 + jumpTuck);
  ctx.stroke();

  // Torso.
  ctx.fillStyle = flash ? '#ffffff' : def.color;
  ctx.save();
  ctx.translate(lean * 0.4, 0);
  rr(ctx, -24, shoulderY, 48, hipY - shoulderY + 8, 12);
  ctx.fill();
  // Belt.
  ctx.fillStyle = def.dark;
  ctx.fillRect(-24, hipY - 8, 48, 8);
  ctx.restore();

  // Arms: guard pose, extended on attack.
  ctx.strokeStyle = flash ? '#ffffff' : def.color;
  ctx.lineWidth = 13;
  const ext = f.state === 'attack' && f.move === 'jab' ? 46 : f.state === 'attack' && f.move === 'kick' ? 8 : 0;
  const extY = f.state === 'attack' && f.move === 'jab' ? shoulderY + 6 : shoulderY + 16;
  const guard = f.state === 'block';
  ctx.beginPath();
  // Back arm.
  ctx.moveTo(-10 * dir, shoulderY + 8);
  ctx.lineTo((-34 - (guard ? 10 : 0)) * dir, shoulderY + 26);
  // Front arm.
  ctx.moveTo(10 * dir, shoulderY + 8);
  if (f.state === 'attack' && f.move === 'jab') {
    ctx.lineTo((34 + ext) * dir, extY);
  } else if (guard) {
    ctx.lineTo(30 * dir, shoulderY - 6);
    ctx.lineTo(6 * dir, shoulderY - 14);
  } else {
    ctx.lineTo((30 + ext * 0.4) * dir, shoulderY + 22);
  }
  ctx.stroke();

  // Kick leg.
  if (f.state === 'attack' && f.move === 'kick') {
    ctx.strokeStyle = flash ? '#ffffff' : def.dark;
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.moveTo(8, hipY);
    ctx.lineTo((20 + 78) * dir, hipY - 38);
    ctx.stroke();
  }
  if (f.state === 'attack' && f.move === 'special') {
    // Special: glowing fist / shockwave ring.
    ctx.strokeStyle = def.accent;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc((40) * dir, shoulderY + 10, 18 + Math.sin(t * 0.4) * 4, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Head.
  const hx = lean * 0.6;
  ctx.fillStyle = flash ? '#ffffff' : def.color;
  ctx.beginPath();
  ctx.arc(hx, headY, 20, 0, Math.PI * 2);
  ctx.fill();
  // Ears: fox points for Volta, round badger ears for Terra.
  ctx.fillStyle = flash ? '#ffffff' : def.dark;
  if (def.id === 'volta') {
    ctx.beginPath();
    ctx.moveTo(hx - 14, headY - 12);
    ctx.lineTo(hx - 18, headY - 32);
    ctx.lineTo(hx - 4, headY - 18);
    ctx.closePath();
    ctx.moveTo(hx + 14, headY - 12);
    ctx.lineTo(hx + 18, headY - 32);
    ctx.lineTo(hx + 4, headY - 18);
    ctx.closePath();
    ctx.fill();
    // Headband.
    ctx.fillStyle = def.accent;
    ctx.fillRect(hx - 20, headY - 12, 40, 5);
  } else {
    ctx.beginPath();
    ctx.arc(hx - 14, headY - 16, 8, 0, Math.PI * 2);
    ctx.arc(hx + 14, headY - 16, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f5f0e6';
    ctx.fillRect(hx - 4, headY - 20, 8, 26);
    // Stone shoulder pads.
    ctx.fillStyle = '#7a8a99';
    rr(ctx, -30, shoulderY - 4, 16, 14, 5);
    ctx.fill();
    rr(ctx, 14, shoulderY - 4, 16, 14, 5);
    ctx.fill();
  }
  // Eyes.
  ctx.fillStyle = '#1a1a1a';
  const ex = dir * 5;
  ctx.beginPath();
  ctx.arc(hx - 7 + ex, headY - 2, 3, 0, Math.PI * 2);
  ctx.arc(hx + 7 + ex, headY - 2, 3, 0, Math.PI * 2);
  ctx.fill();
  if (f.state === 'dizzy') {
    // Circling stars.
    ctx.fillStyle = '#ffe066';
    for (let i = 0; i < 3; i++) {
      const a = t * 0.12 + (i * Math.PI * 2) / 3;
      ctx.beginPath();
      ctx.arc(hx + Math.cos(a) * 26, headY - 14 + Math.sin(a) * 8, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Taunt bubble.
  if (f.tauntText) {
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = '#1a1a1a';
    ctx.lineWidth = 2;
    const bw = ctx.measureText(f.tauntText).width + 24;
    ctx.font = 'bold 15px sans-serif';
    const tw = ctx.measureText(f.tauntText).width + 24;
    const bx = hx - tw / 2;
    const by = headY - 62;
    rr(ctx, bx, by, tw, 30, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#1a1a1a';
    ctx.textAlign = 'center';
    ctx.fillText(f.tauntText, hx, by + 20);
    void bw;
  }
  ctx.restore();
}

// ---------- HUD ----------

function drawPortrait(ctx, def, x, y, size) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = def.dark;
  rr(ctx, 0, 0, size, size, 8);
  ctx.fill();
  ctx.fillStyle = def.color;
  ctx.beginPath();
  ctx.arc(size / 2, size / 2 + 4, size * 0.32, 0, Math.PI * 2);
  ctx.fill();
  if (def.id === 'volta') {
    ctx.fillStyle = def.dark;
    ctx.beginPath();
    ctx.moveTo(size * 0.3, size * 0.32);
    ctx.lineTo(size * 0.24, size * 0.08);
    ctx.lineTo(size * 0.44, size * 0.26);
    ctx.closePath();
    ctx.moveTo(size * 0.7, size * 0.32);
    ctx.lineTo(size * 0.76, size * 0.08);
    ctx.lineTo(size * 0.56, size * 0.26);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillStyle = '#f5f0e6';
    ctx.fillRect(size * 0.44, size * 0.22, size * 0.12, size * 0.4);
  }
  ctx.fillStyle = '#1a1a1a';
  ctx.beginPath();
  ctx.arc(size * 0.4, size * 0.48, 2.5, 0, Math.PI * 2);
  ctx.arc(size * 0.6, size * 0.48, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHealthSide(ctx, f, x, y, flip) {
  const w = 420;
  const hx = flip ? x - w : x;
  ctx.textAlign = flip ? 'right' : 'left';
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(f.def.name, flip ? x : x, y - 22);
  ctx.font = '11px sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.fillText(f.def.title, flip ? x : x, y - 6);
  const frac = Math.max(0, f.hp / 100);
  const col = frac > 0.5 ? '#7ee081' : frac > 0.25 ? '#ffb020' : '#ff5a3c';
  // Health bar drains toward the centre: P2's fill anchors at its right edge.
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  rr(ctx, hx, y, w, 22, 11);
  ctx.fill();
  if (frac > 0) {
    const fw = Math.max(22, w * frac);
    const fx = flip ? hx + w - fw : hx;
    ctx.fillStyle = col;
    rr(ctx, fx, y, fw, 22, 11);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1;
  rr(ctx, hx, y, w, 22, 11);
  ctx.stroke();
  // Meter.
  const mfrac = f.meter / 100;
  bar(ctx, hx, y + 28, w, 10, mfrac, f.meter >= 50 ? f.def.accent : '#4d9de0');
  ctx.fillStyle = f.meter >= 50 ? '#ffd166' : 'rgba(255,255,255,0.6)';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = flip ? 'right' : 'left';
  ctx.fillText(f.meter >= 50 ? 'SPECIAL READY — ' + f.def.specialName : 'METER ' + Math.round(f.meter) + '%', flip ? x : x, y + 52);
}

function drawRoundPips(ctx, G) {
  // Round pips flank the timer: P1's on the left, P2's on the right.
  ctx.textAlign = 'center';
  ctx.font = 'bold 10px sans-serif';
  for (let i = 0; i < 2; i++) {
    const p1x = 590 - i * 22;
    const p2x = 690 + i * 22;
    ctx.fillStyle = i < G.a.roundsWon ? '#ffb020' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(p1x, 96, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = i < G.b.roundsWon ? '#2ec4a5' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(p2x, 96, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.fillText('P1', 556, 99);
  ctx.fillText('P2', 724, 99);
}

export function drawHUD(ctx, G) {
  const { a, b } = G;
  // Top bar background.
  ctx.fillStyle = 'rgba(10,6,24,0.72)';
  ctx.fillRect(0, 0, VIEW_W, 116);

  drawPortrait(ctx, a.def, 16, 12, 56);
  drawHealthSide(ctx, a, 84, 52, false);
  drawPortrait(ctx, b.def, VIEW_W - 72, 12, 56);
  drawHealthSide(ctx, b, VIEW_W - 84, 52, true);

  // Timer.
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.font = 'bold 11px sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.fillText('TIME', 640, 16);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 44px sans-serif';
  ctx.fillText(String(Math.max(0, Math.ceil(G.timer))), 640, 58);
  ctx.font = 'bold 11px sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.fillText('ROUND ' + G.round + ' / 3 · BEST OF 3', 640, 76);
  drawRoundPips(ctx, G);

  // Range readout under the timer.
  const dist = Math.abs(a.x - b.x);
  const inRange = dist < 130;
  ctx.fillStyle = inRange ? '#7ee081' : '#ffb020';
  ctx.font = 'bold 11px sans-serif';
  ctx.fillText('RANGE ' + Math.round(dist) + 'px — ' + (inRange ? 'IN RANGE' : 'TOO FAR'), 640, 112);

  // Crowd hype strip.
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('CROWD HYPE', 16, 128);
  bar(ctx, 110, 118, 200, 10, G.hype / 100, G.hype >= 100 ? '#ff5a3c' : '#ff8fab');
  if (G.hype >= 100) {
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText('CROWD ROARS — METER ×2', 320, 128);
  }

  // Damage dealt totals.
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.font = 'bold 12px sans-serif';
  ctx.fillText('DMG DEALT ' + a.damageDealt + '  ·  HITS ' + a.hitsLanded, VIEW_W - 16, 128);
}

function drawMoveList(ctx, f, x, y, alignRight) {
  ctx.save();
  ctx.textAlign = alignRight ? 'right' : 'left';
  const w = 250;
  const bx = alignRight ? x - w : x;
  ctx.fillStyle = 'rgba(10,6,24,0.66)';
  rr(ctx, bx, y, w, 108, 8);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 12px sans-serif';
  ctx.fillText(f.def.name + ' — MOVES', alignRight ? bx + w - 10 : bx + 10, y + 16);
  ctx.font = '11px sans-serif';
  const rows = [
    ['JAB', '5 dmg · 78px · fast'],
    ['KICK', '9 dmg · 118px · slow'],
    ['SPECIAL', f.def.specialName + ' · ' + f.def.specialRange + 'px'],
    ['BLOCK', 'hold · 80% less dmg'],
  ];
  rows.forEach(([name, desc], i) => {
    const ry = y + 36 + i * 18;
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(name, bx + 10, ry);
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(desc, bx + w - 10, ry);
  });
  ctx.restore();
}

function drawAiPanel(ctx, G) {
  const brain = G.aiBrain;
  if (!brain) return;
  const x = VIEW_W - 226;
  const y = 236;
  ctx.fillStyle = 'rgba(10,6,24,0.72)';
  rr(ctx, x, y, 210, 196, 8);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('CPU BRAIN — ' + G.b.def.name, x + 10, y + 18);
  ctx.font = '11px sans-serif';
  brain.states.forEach((s, i) => {
    const sy = y + 38 + i * 16;
    const active = brain.state === s;
    ctx.fillStyle = active ? '#ffd166' : 'rgba(255,255,255,0.45)';
    ctx.beginPath();
    ctx.arc(x + 16, sy - 3, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = (active ? 'bold ' : '') + '11px sans-serif';
    ctx.fillText(s, x + 26, sy);
    if (active) {
      ctx.fillStyle = '#ffd166';
      ctx.fillText('◀', x + 180, sy);
    }
  });
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = 'italic 11px sans-serif';
  ctx.fillText('“' + brain.thinking + '”', x + 10, y + 182);
}

function drawLog(ctx, G) {
  const x = 16;
  const y = 470;
  ctx.fillStyle = 'rgba(10,6,24,0.6)';
  rr(ctx, x, y, 300, 96, 8);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('MATCH LOG', x + 10, y + 16);
  ctx.font = '11px sans-serif';
  G.log.slice(-4).forEach((line, i) => {
    ctx.fillStyle = i === G.log.slice(-4).length - 1 ? '#ffd166' : 'rgba(255,255,255,0.7)';
    ctx.fillText(line, x + 10, y + 36 + i * 16);
  });
}

function drawControlsBar(ctx, G) {
  const y = VIEW_H - 34;
  ctx.fillStyle = 'rgba(10,6,24,0.78)';
  ctx.fillRect(0, y, VIEW_W, 34);
  const c1 = G.controls.p1;
  const c2 = G.controls.p2;
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'left';
  const parts = [
    ['P1 ' + c1.left + c1.right + ' MOVE', c1.jump + ' JUMP', c1.jab + ' JAB', c1.kick + ' KICK', c1.special + ' SPECIAL' + (G.a.meter >= 50 ? ' ✓' : ''), c1.block + ' BLOCK', c1.taunt + ' TAUNT'],
    ['P2 ←→ MOVE', '↑ JUMP', 'J JAB', 'K KICK', 'L SPECIAL' + (G.b.meter >= 50 ? ' ✓' : ''), '↓ BLOCK', 'U TAUNT'],
  ];
  ctx.fillStyle = '#ffb020';
  ctx.fillText('P1:', 16, y + 21);
  ctx.fillStyle = '#fff';
  ctx.fillText(parts[0].join('   ·   '), 44, y + 21);
  ctx.fillStyle = '#2ec4a5';
  const p2x = 640;
  ctx.fillText('P2:', p2x, y + 21);
  ctx.fillStyle = '#fff';
  ctx.fillText(parts[1].join('   ·   '), p2x + 28, y + 21);
  void c2;
}

function drawCombo(ctx, G) {
  for (const f of [G.a, G.b]) {
    if (f.combo >= 2) {
      const left = f.side === 'p1';
      const x = left ? 330 : VIEW_W - 330;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffd166';
      ctx.font = 'bold 34px sans-serif';
      ctx.fillText(f.combo + ' HITS', x, 180);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 16px sans-serif';
      ctx.fillText('COMBO +' + f.comboDamage, x, 204);
    }
  }
}

function drawBanners(ctx, G) {
  G.fx.banners.forEach((b, i) => {
    const alpha = Math.min(1, b.frames / 20);
    const scale = b.frames > b.max - 8 ? 1.25 : 1;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(640, 300 + i * 64);
    ctx.scale(scale, scale);
    ctx.textAlign = 'center';
    ctx.font = 'bold 64px sans-serif';
    ctx.lineWidth = 10;
    ctx.strokeStyle = 'rgba(0,0,0,0.6)';
    ctx.strokeText(b.text, 0, 0);
    ctx.fillStyle = b.color;
    ctx.fillText(b.text, 0, 0);
    if (b.sub) {
      ctx.font = 'bold 20px sans-serif';
      ctx.fillStyle = '#fff';
      ctx.fillText(b.sub, 0, 34);
    }
    ctx.restore();
  });
}

export function drawGame(ctx, G, t) {
  ctx.save();
  ctx.translate(G.fx.shakeX, G.fx.shakeY);
  drawStage(ctx, t);
  drawFighter(ctx, G.a, t);
  drawFighter(ctx, G.b, t);
  // Particles.
  for (const p of G.fx.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Damage numbers.
  for (const n of G.fx.numbers) {
    ctx.globalAlpha = Math.max(0, n.life / 50);
    ctx.font = (n.big ? 'bold 30px' : 'bold 20px') + ' sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(0,0,0,0.6)';
    ctx.strokeText(n.text, n.x, n.y);
    ctx.fillStyle = n.color;
    ctx.fillText(n.text, n.x, n.y);
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  if (G.phase !== 'select') drawHUD(ctx, G);
  if (G.phase !== 'select') {
    drawMoveList(ctx, G.a, 16, 236, false);
    if (G.mode === 'cpu') {
      drawAiPanel(ctx, G);
    } else {
      drawMoveList(ctx, G.b, VIEW_W - 16, 236, true);
    }
    drawLog(ctx, G);
    drawCombo(ctx, G);
  }
  drawBanners(ctx, G);
  drawControlsBar(ctx, G);

  // Phase overlays.
  if (G.phase === 'select') {
    drawSelect(ctx, G);
  } else if (G.phase === 'intro') {
    ctx.textAlign = 'center';
    ctx.font = 'bold 72px sans-serif';
    ctx.lineWidth = 12;
    ctx.strokeStyle = 'rgba(0,0,0,0.65)';
    ctx.strokeText('ROUND ' + G.round, 640, 330);
    ctx.fillStyle = '#ffd166';
    ctx.fillText('ROUND ' + G.round, 640, 330);
    ctx.font = 'bold 24px sans-serif';
    ctx.fillStyle = '#fff';
    ctx.fillText(G.a.def.name + '  VS  ' + G.b.def.name, 640, 372);
  } else if (G.phase === 'over') {
    ctx.fillStyle = 'rgba(5,2,16,0.55)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.textAlign = 'center';
    ctx.font = 'bold 84px sans-serif';
    ctx.lineWidth = 12;
    ctx.strokeStyle = 'rgba(0,0,0,0.7)';
    const w = G.winner;
    ctx.strokeText(w.def.name + ' WINS!', 640, 300);
    ctx.fillStyle = w.def.color;
    ctx.fillText(w.def.name + ' WINS!', 640, 300);
    ctx.font = 'bold 22px sans-serif';
    ctx.fillStyle = '#fff';
    ctx.fillText('ROUNDS ' + G.a.roundsWon + ' — ' + G.b.roundsWon + '   ·   MAX COMBO P1 ×' + G.a.maxCombo + ' · P2 ×' + G.b.maxCombo, 640, 350);
    ctx.fillText('DMG P1 ' + G.a.damageDealt + ' · P2 ' + G.b.damageDealt + '   ·   PRESS ENTER FOR REMATCH', 640, 382);
  } else if (G.phase === 'paused') {
    ctx.fillStyle = 'rgba(5,2,16,0.6)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.textAlign = 'center';
    ctx.font = 'bold 56px sans-serif';
    ctx.fillStyle = '#fff';
    ctx.fillText('PAUSED', 640, 340);
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('ESC to resume · ENTER for rematch', 640, 380);
  }
}

function drawSelect(ctx, G) {
  ctx.fillStyle = 'rgba(8,4,20,0.82)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText('EMBER CLASH', 640, 110);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('NEON DOJO DUEL — TWO PLAYERS, ONE KEYBOARD', 640, 148);
  ctx.font = '16px sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fillText('Pick your fighter. P1: A/D + F to lock in · P2: ←/→ + J to lock in · 1 toggles VS CPU', 640, 178);

  const defs = [G.fighters.volta, G.fighters.terra];
  defs.forEach((def, i) => {
    const cx = 400 + i * 480;
    const sel1 = G.sel1 === def.id;
    const sel2 = G.sel2 === def.id;
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    rr(ctx, cx - 190, 210, 380, 300, 14);
    ctx.fill();
    ctx.strokeStyle = sel1 ? '#ffb020' : sel2 ? '#2ec4a5' : 'rgba(255,255,255,0.3)';
    ctx.lineWidth = sel1 || sel2 ? 4 : 2;
    rr(ctx, cx - 190, 210, 380, 300, 14);
    ctx.stroke();
    // Big portrait.
    ctx.save();
    ctx.translate(cx, 330);
    ctx.fillStyle = def.color;
    ctx.beginPath();
    ctx.arc(0, 0, 64, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = def.dark;
    if (def.id === 'volta') {
      ctx.beginPath();
      ctx.moveTo(-40, -40);
      ctx.lineTo(-52, -86);
      ctx.lineTo(-18, -56);
      ctx.closePath();
      ctx.moveTo(40, -40);
      ctx.lineTo(52, -86);
      ctx.lineTo(18, -56);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(-40, -46, 16, 0, Math.PI * 2);
      ctx.arc(40, -46, 16, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath();
    ctx.arc(-20, -6, 6, 0, Math.PI * 2);
    ctx.arc(20, -6, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText(def.name, cx, 440);
    ctx.font = 'bold 14px sans-serif';
    ctx.fillStyle = def.accent;
    ctx.fillText(def.title, cx, 464);
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.font = '14px sans-serif';
    ctx.fillText(def.specialName + ' — ' + def.specialDesc, cx, 488);
    if (sel1) {
      ctx.fillStyle = '#ffb020';
      ctx.font = 'bold 16px sans-serif';
      ctx.fillText('◀ P1 LOCKED', cx, 232);
    }
    if (sel2) {
      ctx.fillStyle = '#2ec4a5';
      ctx.font = 'bold 16px sans-serif';
      ctx.fillText('P2 LOCKED ▶', cx, 232);
    }
  });
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(G.mode === 'cpu' ? 'MODE: VS CPU — YOU FIGHT THE MACHINE' : 'MODE: 2 PLAYERS — SHARE THE KEYBOARD', 640, 560);
  ctx.font = '16px sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fillText('First to 2 rounds takes the dojo. 99 seconds a round. Block, dash, taunt, and read your rival.', 640, 592);
}
