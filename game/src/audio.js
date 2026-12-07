// Synthesized sound for Emberfield Strikers — no audio files.
// Everything is built with the Web Audio API: whistles, kicks,
// crowd swells and a goal horn. Audio starts only after a gesture.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.crowdGain = null;
    this.crowdNodes = null;
  }

  unlock() {
    if (this.ctx) {
      if (this.ctx.state === "suspended") this.ctx.resume();
      return;
    }
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    this.ctx = new AudioContext();
    this.startCrowdBed();
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.ctx) this.ctx.suspend();
    if (this.ctx && !this.muted) this.ctx.resume();
    return this.muted;
  }

  startCrowdBed() {
    const ctx = this.ctx;
    const bufferSize = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 480;
    filter.Q.value = 0.6;
    this.crowdGain = ctx.createGain();
    this.crowdGain.gain.value = 0.015;
    source.connect(filter).connect(this.crowdGain).connect(ctx.destination);
    source.start();
    this.crowdNodes = { source, filter };
  }

  setCrowdExcitement(level) {
    if (!this.crowdGain) return;
    const target = 0.012 + level * 0.05;
    this.crowdGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.4);
  }

  blip(frequency, duration, type, volume) {
    if (!this.ctx || this.muted) return;
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || "sine";
    osc.frequency.value = frequency;
    gain.gain.setValueAtTime(volume || 0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  }

  kick(power) {
    this.blip(150 + power * 120, 0.09, "triangle", 0.16 + power * 0.1);
  }

  pass() {
    this.blip(320, 0.07, "triangle", 0.1);
  }

  bounce() {
    this.blip(95, 0.05, "sine", 0.07);
  }

  whistle(times) {
    if (!this.ctx || this.muted) return;
    const ctx = this.ctx;
    for (let i = 0; i < times; i++) {
      const start = ctx.currentTime + i * 0.35;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "square";
      osc.frequency.setValueAtTime(2350, start);
      osc.frequency.setValueAtTime(2650, start + 0.08);
      gain.gain.setValueAtTime(0.05, start);
      gain.gain.setValueAtTime(0.05, start + 0.22);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.28);
      osc.connect(gain).connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.3);
    }
  }

  goalCheer() {
    if (!this.ctx || this.muted) return;
    this.setCrowdExcitement(1);
    this.blip(392, 0.5, "sawtooth", 0.08);
    this.blip(523, 0.5, "sawtooth", 0.08);
    this.blip(659, 0.7, "sawtooth", 0.09);
    window.setTimeout(() => this.setCrowdExcitement(0.25), 2600);
  }
}
