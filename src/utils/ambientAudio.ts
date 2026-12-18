/**
 * Lightweight browser-native Web Audio Moroccan High Atlas ambient soundscape
 * (warm drone + gentle oud-inspired Hijaz scale intervals + breeze texture).
 * Runs locally with zero external audio files or API dependencies.
 */

class AtlasAmbientEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private intervalId: number | null = null;
  private playing = false;

  // Hijaz / Moroccan-inspired frequencies centered around D3 (146.83 Hz)
  private readonly scale = [146.83, 155.56, 185.0, 196.0, 220.0, 233.08, 277.18, 293.66, 311.13, 369.99];

  start(): void {
    if (this.playing) return;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    const ctx = this.ctx;

    this.masterGain = ctx.createGain();
    this.masterGain.gain.setValueAtTime(0.0001, ctx.currentTime);
    this.masterGain.gain.exponentialRampToValueAtTime(0.18, ctx.currentTime + 2.2);
    this.masterGain.connect(ctx.destination);

    // Warm low drone oscillators (D2 + A2)
    const droneFreqs = [73.42, 110.0, 146.83];
    droneFreqs.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = idx === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      osc.detune.setValueAtTime((idx - 1) * 3, ctx.currentTime);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(360, ctx.currentTime);

      gain.gain.setValueAtTime(idx === 0 ? 0.25 : 0.08, ctx.currentTime);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain!);
      osc.start();
    });

    // Soft Atlas mountain breeze noise
    const bufferSize = ctx.sampleRate * 3;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      output[i] = (lastOut + 0.02 * white) / 1.02;
      lastOut = output[i];
      output[i] *= 0.8;
    }
    const breeze = ctx.createBufferSource();
    breeze.buffer = noiseBuffer;
    breeze.loop = true;

    const breezeFilter = ctx.createBiquadFilter();
    breezeFilter.type = 'bandpass';
    breezeFilter.frequency.setValueAtTime(420, ctx.currentTime);
    breezeFilter.Q.setValueAtTime(1.4, ctx.currentTime);

    const breezeGain = ctx.createGain();
    breezeGain.gain.setValueAtTime(0.06, ctx.currentTime);

    breeze.connect(breezeFilter);
    breezeFilter.connect(breezeGain);
    breezeGain.connect(this.masterGain);
    breeze.start();

    // Gentle plucked oud-like notes every few seconds
    const pluck = () => {
      if (!this.ctx || !this.masterGain || !this.playing) return;
      const now = this.ctx.currentTime;
      const freq = this.scale[Math.floor(Math.random() * this.scale.length)];

      const osc = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const env = this.ctx.createGain();

      osc.type = 'triangle';
      osc2.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      osc2.frequency.setValueAtTime(freq * 2, now);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1350, now);
      filter.frequency.exponentialRampToValueAtTime(280, now + 3.4);

      env.gain.setValueAtTime(0.0001, now);
      env.gain.exponentialRampToValueAtTime(0.22, now + 0.04);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 4.2);

      osc.connect(filter);
      osc2.connect(filter);
      filter.connect(env);
      env.connect(this.masterGain);

      osc.start(now);
      osc2.start(now);
      osc.stop(now + 4.4);
      osc2.stop(now + 4.4);
    };

    pluck();
    this.intervalId = window.setInterval(() => {
      if (Math.random() > 0.28) {
        pluck();
      }
    }, 3100);

    this.playing = true;
  }

  stop(): void {
    if (!this.playing) return;
    this.playing = false;
    if (this.intervalId !== null) {
      window.clearInterval(this.intervalId);
      this.intervalId = null;
    }
    if (this.ctx && this.masterGain) {
      const ctx = this.ctx;
      try {
        this.masterGain.gain.cancelScheduledValues(ctx.currentTime);
        this.masterGain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.8);
      } catch {
        // ignore audio scheduling edge cases
      }
      window.setTimeout(() => {
        ctx.close().catch(() => {});
        if (this.ctx === ctx) {
          this.ctx = null;
          this.masterGain = null;
        }
      }, 900);
    }
  }

  isPlaying(): boolean {
    return this.playing;
  }
}

export const ambientEngine = new AtlasAmbientEngine();
