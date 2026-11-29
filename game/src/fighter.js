// Fighter: the combat state machine. One job: turn inputs (or AI orders) into
// positions, hitboxes and damage, with distinct reach and recovery per move.
// States: idle, walk, jump, crouch, block, attack, hitstun, dizzy, ko, win.

import { MOVES, GROUND_Y, STUN } from './config.js';

export const FIGHTER_STATES = [
  'idle', 'walk', 'jump', 'crouch', 'block', 'attack', 'hitstun', 'dizzy', 'ko', 'win',
];

let NEXT_ID = 1;

export class Fighter {
  constructor(def, side, x) {
    this.id = NEXT_ID++;
    this.def = def;
    this.side = side; // 'p1' | 'p2'
    this.facing = side === 'p1' ? 1 : -1;
    this.x = x;
    this.y = GROUND_Y;
    this.vx = 0;
    this.vy = 0;
    this.w = 64;
    this.h = 132;
    this.hp = 100;
    this.meter = 0;
    this.state = 'idle';
    this.stateFrames = 0;
    this.move = null; // active move key
    this.movePhase = null; // 'startup' | 'active' | 'recovery'
    this.moveFrame = 0;
    this.hasHit = false;
    this.combo = 0;
    this.comboTimer = 0;
    this.comboDamage = 0;
    this.maxCombo = 0;
    this.hitsLanded = 0;
    this.damageDealt = 0;
    this.damageTaken = 0;
    this.stunDamage = 0;
    this.stunWindow = 0;
    this.roundsWon = 0;
    this.tauntText = null;
    this.tauntTimer = 0;
    this.blocking = false;
    this.crouching = false;
    this.airborne = false;
    this.walkCycle = 0;
    this.flash = 0; // white hit flash frames
  }

  reset(x) {
    this.x = x;
    this.y = GROUND_Y;
    this.vx = 0;
    this.vy = 0;
    this.hp = 100;
    this.meter = 0;
    this.state = 'idle';
    this.stateFrames = 0;
    this.move = null;
    this.combo = 0;
    this.comboTimer = 0;
    this.comboDamage = 0;
    this.stunDamage = 0;
    this.stunWindow = 0;
    this.tauntText = null;
    this.tauntTimer = 0;
    this.blocking = false;
    this.crouching = false;
    this.airborne = false;
    this.flash = 0;
  }

  get alive() { return this.hp > 0 && this.state !== 'ko'; }
  get busy() { return ['attack', 'hitstun', 'dizzy', 'ko', 'win'].includes(this.state); }

  startMove(key) {
    const m = MOVES[key];
    if (!m) return false;
    if (key === 'special' && this.meter < 50) return false;
    if (key === 'special') this.meter -= 50;
    this.move = key;
    this.movePhase = 'startup';
    this.moveFrame = 0;
    this.state = 'attack';
    this.stateFrames = 0;
    this.hasHit = false;
    return true;
  }

  startTaunt() {
    if (this.busy || this.airborne) return false;
    this.tauntText = this.def.taunt;
    this.tauntTimer = 45;
    this.meter = Math.min(100, this.meter + 15);
    return true;
  }

  // The attack hitbox while the move is in its active frames, else null.
  attackBox() {
    if (this.state !== 'attack' || this.movePhase !== 'active' || !this.move) return null;
    const m = MOVES[this.move];
    const reach = this.move === 'special' ? this.def.specialRange : m.range;
    const w = reach - 30;
    const x0 = this.facing === 1 ? this.x + 20 : this.x - 20 - w;
    const y0 = this.move === 'kick' ? this.y - 95 : this.y - 105;
    const h = this.move === 'kick' ? 34 : 30;
    return { x: x0, y: y0, w, h, dmg: m.dmg, push: m.push, move: this.move };
  }

  // Body box the opponent's attacks test against.
  bodyBox() {
    const h = this.crouching ? 92 : this.h;
    return { x: this.x - 30, y: this.y - h, w: 60, h };
  }

  takeHit(box, attacker) {
    if (!this.alive) return 0;
    let dmg = box.dmg;
    let blocked = false;
    if (this.blocking && this.state !== 'hitstun' && !this.airborne) {
      dmg = Math.max(1, Math.round(dmg * 0.2));
      blocked = true;
    }
    this.hp = Math.max(0, this.hp - dmg);
    this.damageTaken += dmg;
    this.flash = blocked ? 2 : 5;
    this.stunDamage += dmg;
    this.stunWindow = STUN.windowFrames;
    if (!blocked) {
      this.x += (this.facing === 1 ? -1 : 1) * box.push * (this.def.weight || 1) * 0.4;
      if (this.hp <= 0) {
        this.state = 'ko';
        this.stateFrames = 0;
      } else if (this.stunDamage >= STUN.damage && this.stunWindow > 0) {
        this.state = 'dizzy';
        this.stateFrames = 0;
        this.stunDamage = 0;
      } else {
        this.state = 'hitstun';
        this.stateFrames = 0;
      }
      this.move = null;
    }
    return dmg;
  }

  gainMeter(n, hypeBoost) {
    this.meter = Math.min(100, this.meter + n * (hypeBoost ? 2 : 1));
  }

  // Advance one frame. `order` is { left, right, jump, block, crouch, dash,
  // jab, kick, special, taunt } already resolved for this fighter.
  update(order, foe) {
    this.stateFrames++;
    if (this.flash > 0) this.flash--;
    if (this.tauntTimer > 0) {
      this.tauntTimer--;
      if (this.tauntTimer === 0) this.tauntText = null;
    }
    if (this.stunWindow > 0) {
      this.stunWindow--;
      if (this.stunWindow === 0) this.stunDamage = 0;
    }
    if (this.comboTimer > 0) {
      this.comboTimer--;
      if (this.comboTimer === 0) {
        this.maxCombo = Math.max(this.maxCombo, this.combo);
        this.combo = 0;
        this.comboDamage = 0;
      }
    }

    // Face the foe.
    this.facing = foe.x >= this.x ? 1 : -1;

    if (this.state === 'ko' || this.state === 'win') {
      this.vx = 0;
      this.applyPhysics();
      return;
    }
    if (this.state === 'dizzy') {
      if (this.stateFrames >= STUN.dizzyFrames) {
        this.state = 'idle';
        this.stateFrames = 0;
      }
      this.applyPhysics();
      return;
    }
    if (this.state === 'hitstun') {
      if (this.stateFrames >= 14) {
        this.state = 'idle';
        this.stateFrames = 0;
      }
      this.applyPhysics();
      return;
    }
    if (this.state === 'attack') {
      const m = MOVES[this.move];
      this.moveFrame++;
      if (this.movePhase === 'startup' && this.moveFrame > m.startup) {
        this.movePhase = 'active';
      } else if (this.movePhase === 'active' && this.moveFrame > m.startup + m.active) {
        this.movePhase = 'recovery';
      } else if (this.movePhase === 'recovery' && this.moveFrame > m.startup + m.active + m.recovery) {
        this.move = null;
        this.movePhase = null;
        this.state = 'idle';
        this.stateFrames = 0;
      }
      // Special lunges forward during startup.
      if (this.move === 'special' && this.movePhase === 'startup') {
        this.x += this.facing * 6;
      }
      this.applyPhysics();
      return;
    }

    // Free states: idle / walk / jump / crouch / block.
    this.blocking = !!order.block && !this.airborne;
    this.crouching = !!order.crouch && !this.airborne;
    if (this.blocking) {
      this.state = 'block';
      this.vx = 0;
    } else if (this.crouching) {
      this.state = 'crouch';
      this.vx = 0;
    } else if (this.airborne) {
      this.state = 'jump';
    } else if (order.left || order.right) {
      this.state = 'walk';
      const dir = order.left ? -1 : 1;
      this.vx = dir * this.def.speed;
      this.walkCycle += 0.35;
    } else {
      this.state = 'idle';
      this.vx = 0;
    }

    if (order.jump && !this.airborne && this.y >= GROUND_Y) {
      this.vy = this.def.jumpV;
      this.airborne = true;
      this.state = 'jump';
    }
    if (order.dash && !this.airborne) {
      this.x += (order.left ? -1 : 1) * 90;
    }
    if (order.jab) this.startMove('jab');
    else if (order.kick) this.startMove('kick');
    else if (order.special) this.startMove('special');
    else if (order.taunt) this.startTaunt();

    this.applyPhysics();
  }

  applyPhysics() {
    this.x += this.vx;
    this.vx *= 0.8;
    if (this.airborne) {
      this.vy += 0.7;
      this.y += this.vy;
      if (this.y >= GROUND_Y) {
        this.y = GROUND_Y;
        this.vy = 0;
        this.airborne = false;
      }
    }
    // Keep inside the arena and apart from the foe is handled by the match.
    this.x = Math.max(90, Math.min(1190, this.x));
  }

  registerHit(dmg) {
    this.combo++;
    this.comboTimer = 45;
    this.comboDamage += dmg;
    this.hitsLanded++;
    this.damageDealt += dmg;
    this.gainMeter(MOVES.jab.meter, false);
  }
}

export function boxesOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}
