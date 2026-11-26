/**
 * 100% Offline Procedural WebAudio Cozy Ambient Synthesizer (Pro feature).
 * Synthesizes soft hearth fire crackle and gentle rainfall without any external audio files or CDN calls.
 */
export class CozyAudioSynth {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private crackleTimer: number | null = null;
  private active = false;
  private volume = 0.35;
  private rainMix = 0.45;

  isActive(): boolean {
    return this.active;
  }

  setVolume(vol: number, rainMix = this.rainMix): void {
    this.volume = Math.max(0, Math.min(1, vol));
    this.rainMix = Math.max(0, Math.min(1, rainMix));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.volume * 0.4, this.ctx.currentTime, 0.08);
    }
  }

  start(volume = 0.35, rainMix = 0.45): boolean {
    if (this.active) return true;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return false;

    try {
      this.ctx = new AudioCtx();
      this.volume = volume;
      this.rainMix = rainMix;

      const master = this.ctx.createGain();
      master.gain.value = this.volume * 0.4;
      master.connect(this.ctx.destination);
      this.masterGain = master;

      // Generate warm pink-ish noise buffer (3s seamless loop)
      const sr = this.ctx.sampleRate;
      const len = sr * 3;
      const buffer = this.ctx.createBuffer(1, len, sr);
      const data = buffer.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.04;
        b6 = white * 0.115926;
      }

      // Layer 1: Warm Hearth Rumble (lowpass ~190Hz)
      const fireSrc = this.ctx.createBufferSource();
      fireSrc.buffer = buffer;
      fireSrc.loop = true;
      const fireFilter = this.ctx.createBiquadFilter();
      fireFilter.type = 'lowpass';
      fireFilter.frequency.value = 190;
      const fireGain = this.ctx.createGain();
      fireGain.gain.value = 0.75;
      fireSrc.connect(fireFilter);
      fireFilter.connect(fireGain);
      fireGain.connect(master);
      fireSrc.start();

      // Layer 2: Soft Rain Mist (bandpass ~950Hz)
      const rainSrc = this.ctx.createBufferSource();
      rainSrc.buffer = buffer;
      rainSrc.loop = true;
      const rainFilter = this.ctx.createBiquadFilter();
      rainFilter.type = 'bandpass';
      rainFilter.frequency.value = 950;
      rainFilter.Q.value = 0.65;
      const rainGain = this.ctx.createGain();
      rainGain.gain.value = this.rainMix * 0.55;
      rainSrc.connect(rainFilter);
      rainFilter.connect(rainGain);
      rainGain.connect(master);
      rainSrc.start();

      // Layer 3: Occasional organic wood ember pop
      this.crackleTimer = window.setInterval(() => {
        if (!this.ctx || !this.masterGain || Math.random() > 0.42) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const env = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(1100 + Math.random() * 1400, now);
        osc.frequency.exponentialRampToValueAtTime(180, now + 0.025);
        env.gain.setValueAtTime(0.06, now);
        env.gain.exponentialRampToValueAtTime(0.0001, now + 0.03);
        osc.connect(env);
        env.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.035);
      }, 280);

      this.active = true;
      return true;
    } catch {
      this.stop();
      return false;
    }
  }

  playCompletionChime(): void {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    try {
      const ctx = this.ctx || new AudioCtx();
      const notes = [523.25, 659.25, 783.99]; // C5 E5 G5 warm triad
      notes.forEach((freq, idx) => {
        const now = ctx.currentTime + idx * 0.11;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.08, now + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.46);
      });
    } catch {
      // Ignore audio block in headless contexts
    }
  }

  stop(): void {
    if (this.crackleTimer !== null) {
      window.clearInterval(this.crackleTimer);
      this.crackleTimer = null;
    }
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
    this.masterGain = null;
    this.active = false;
  }
}
