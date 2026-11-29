// Sound: synthesized WebAudio effects, no audio files. One job: every combat
// event gets a sound without a single network request or shipped asset.

export class Sound {
  constructor() {
    this.ctx = null;
    this.enabled = true;
  }

  ensure() {
    if (!this.ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AC();
      } catch (e) {
        this.ctx = null;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  }

  tone(freq, dur, type, vol, slideTo) {
    if (!this.enabled) return;
    const ctx = this.ensure();
    if (!ctx) return;
    try {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = type || 'square';
      o.frequency.setValueAtTime(freq, ctx.currentTime);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
      g.gain.setValueAtTime(vol || 0.12, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
      o.connect(g);
      g.connect(ctx.destination);
      o.start();
      o.stop(ctx.currentTime + dur);
    } catch (e) { /* audio is best-effort */ }
  }

  noise(dur, vol, lowpass) {
    if (!this.enabled) return;
    const ctx = this.ensure();
    if (!ctx) return;
    try {
      const len = Math.floor(ctx.sampleRate * dur);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = lowpass || 1200;
      const g = ctx.createGain();
      g.gain.value = vol || 0.2;
      src.connect(f);
      f.connect(g);
      g.connect(ctx.destination);
      src.start();
    } catch (e) { /* audio is best-effort */ }
  }

  jab() { this.tone(220, 0.07, 'square', 0.10, 140); }
  kick() { this.tone(160, 0.12, 'square', 0.14, 70); this.noise(0.08, 0.10, 900); }
  special() { this.tone(90, 0.35, 'sawtooth', 0.18, 320); this.noise(0.3, 0.16, 2400); }
  block() { this.tone(520, 0.05, 'triangle', 0.08, 480); }
  ko() { this.tone(70, 0.6, 'sawtooth', 0.22, 30); this.noise(0.5, 0.25, 800); }
  round() { this.tone(660, 0.12, 'square', 0.12); setTimeout(() => this.tone(880, 0.18, 'square', 0.12), 130); }
  cheer() { this.noise(0.8, 0.10, 3000); }
}
