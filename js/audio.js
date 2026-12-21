// Procedural Web Audio API sound effects (no external audio files needed)
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.rainNode = null;
    this.rainGain = null;
    try {
      this.muted = localStorage.getItem('ssj_muted') === '1';
    } catch (_) {}
  }

  ensureCtx() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  toggleMute() {
    this.muted = !this.muted;
    try {
      localStorage.setItem('ssj_muted', this.muted ? '1' : '0');
    } catch (_) {}
    if (this.muted) {
      this.stopRain();
    }
    return this.muted;
  }

  tone(freq, dur = 0.12, type = 'sine', vol = 0.12, slideTo = null) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + dur);
    }
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  noiseBurst(dur = 0.15, vol = 0.06, cutoff = 1800) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const sr = ctx.sampleRate;
    const buf = ctx.createBuffer(1, Math.floor(sr * dur), sr);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = cutoff;
    filter.Q.value = 0.9;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start();
  }

  doorBell() {
    this.tone(880, 0.22, 'triangle', 0.1);
    setTimeout(() => this.tone(1174.66, 0.36, 'triangle', 0.1), 130);
  }

  click() {
    this.tone(520, 0.045, 'square', 0.04, 340);
  }

  cash() {
    this.tone(1046.5, 0.09, 'triangle', 0.11);
    setTimeout(() => this.tone(1318.5, 0.1, 'triangle', 0.11), 75);
    setTimeout(() => this.tone(1568, 0.28, 'sine', 0.12), 150);
  }

  perfect() {
    this.tone(587.3, 0.1, 'triangle', 0.12);
    setTimeout(() => this.tone(880, 0.12, 'triangle', 0.12), 80);
    setTimeout(() => this.tone(1174.6, 0.22, 'sine', 0.12), 160);
  }

  good() {
    this.tone(660, 0.1, 'triangle', 0.09);
    setTimeout(() => this.tone(880, 0.15, 'triangle', 0.09), 75);
  }

  miss() {
    this.tone(220, 0.16, 'sawtooth', 0.09, 130);
    setTimeout(() => this.tone(160, 0.22, 'sawtooth', 0.08, 95), 110);
  }

  screwTick() {
    this.tone(320 + Math.random() * 80, 0.035, 'square', 0.03, 180);
  }

  solderSizzle() {
    this.noiseBurst(0.14, 0.055, 4200);
  }

  brushSweep() {
    this.noiseBurst(0.08, 0.035, 2200);
  }

  probeBeep(abnormal = false) {
    if (abnormal) {
      this.tone(920, 0.16, 'square', 0.06);
    } else {
      this.tone(1480, 0.08, 'sine', 0.05);
    }
  }

  powerOut() {
    this.tone(150, 0.45, 'sawtooth', 0.1, 45);
  }

  powerOn() {
    this.tone(240, 0.18, 'triangle', 0.09, 680);
    setTimeout(() => this.tone(880, 0.18, 'sine', 0.08), 160);
  }

  starFanfare(stars) {
    const notes = stars >= 4.5 ? [523, 659, 784, 1046] : stars >= 3 ? [440, 554, 659] : [260, 220, 180];
    notes.forEach((n, i) => {
      setTimeout(() => this.tone(n, i === notes.length - 1 ? 0.34 : 0.12, 'triangle', 0.1), i * 95);
    });
  }

  startRain() {
    if (this.muted || this.rainNode) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 950;
    const gain = ctx.createGain();
    gain.gain.value = 0.025;
    src.connect(lp);
    lp.connect(gain);
    gain.connect(ctx.destination);
    src.start();
    this.rainNode = src;
    this.rainGain = gain;
  }

  stopRain() {
    if (this.rainNode) {
      try { this.rainNode.stop(); } catch (_) {}
      this.rainNode = null;
      this.rainGain = null;
    }
  }
}

export const sound = new SoundEngine();
