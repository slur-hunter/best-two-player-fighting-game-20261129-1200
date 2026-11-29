// CPU brain: a visible state machine. One job: decide what the computer
// fighter does, and expose its current state + reasoning so the HUD can show
// the AI thinking — the same pattern the turkey-run winners showed with their
// farmer mood lists.

import { AI_STATES } from './config.js';

export class CpuBrain {
  constructor() {
    this.state = 'IDLE';
    this.stateFrames = 0;
    this.thinking = 'Sizing up my opponent…';
    this.decisionTimer = 0;
    this.skill = 0.55; // 0..1, how often it picks the best move
    this.aggression = 0.6;
  }

  reset() {
    this.state = 'IDLE';
    this.stateFrames = 0;
    this.thinking = 'Sizing up my opponent…';
    this.decisionTimer = 0;
  }

  // Decide an order for this frame. `me` and `foe` are Fighters.
  decide(me, foe, rng) {
    this.stateFrames++;
    this.decisionTimer--;
    const dist = Math.abs(foe.x - me.x);
    const dir = foe.x > me.x ? 1 : -1;

    const order = {
      left: false, right: false, jump: false, block: false, crouch: false,
      dash: false, jab: false, kick: false, special: false, taunt: false,
    };
    if (!me.alive || me.busy) {
      if (me.state === 'dizzy') this.state = 'STUNNED';
      return { order, state: this.state };
    }

    if (this.decisionTimer <= 0) {
      this.decisionTimer = 18 + Math.floor(rng() * 22);
      // Pick a new state from the situation.
      const roll = rng();
      if (foe.state === 'attack' && dist < 160 && roll < 0.45) {
        this.state = 'BLOCK';
        this.thinking = 'He is swinging — guard up!';
      } else if (dist > 240) {
        this.state = roll < 0.7 ? 'APPROACH' : 'JUMP-IN';
        this.thinking = dist > 320 ? 'Closing the gap…' : 'Too far — moving in.';
      } else if (dist < 90) {
        this.state = roll < 0.55 ? 'ATTACK' : 'RETREAT';
        this.thinking = this.state === 'ATTACK' ? 'In range — punish!' : 'Too close — reset spacing.';
      } else if (me.meter >= 50 && roll < 0.3) {
        this.state = 'ATTACK';
        this.thinking = 'Meter full — special time!';
      } else if (roll < 0.12) {
        this.state = 'TAUNT';
        this.thinking = 'Is that all you have?';
      } else {
        this.state = 'ATTACK';
        this.thinking = 'Reading the rhythm…';
      }
      this.stateFrames = 0;
    }

    switch (this.state) {
      case 'APPROACH':
        if (dir > 0) order.right = true; else order.left = true;
        if (dist > 300 && rng() < 0.1) order.dash = true;
        break;
      case 'RETREAT':
        if (dir > 0) order.left = true; else order.right = true;
        break;
      case 'JUMP-IN':
        if (dir > 0) order.right = true; else order.left = true;
        order.jump = true;
        if (dist < 150) order.kick = true;
        break;
      case 'BLOCK':
        order.block = true;
        if (foe.state !== 'attack' && rng() < 0.3) {
          this.state = 'ATTACK';
          this.thinking = 'Opening! Strike now.';
        }
        break;
      case 'ATTACK': {
        const skilled = rng() < this.skill;
        if (me.meter >= 50 && dist < 170 && skilled) {
          order.special = true;
          this.thinking = me.def.specialName + ' — NOW!';
        } else if (dist < 85) {
          order.jab = true;
        } else if (dist < 130) {
          order.kick = true;
        } else {
          if (dir > 0) order.right = true; else order.left = true;
        }
        break;
      }
      case 'TAUNT':
        order.taunt = true;
        break;
      default:
        break;
    }
    return { order, state: this.state };
  }

  get states() { return AI_STATES; }
}
