import { loadSoundPackBytes, loadSoundPackConfig } from './soundAssets';

export type SoundProfile = 'cherry' | 'thock' | 'tactile' | 'typewriter' | 'muted';

// Map DOM KeyboardEvent.code -> Mechvibes scancode strings used in config.json
const CODE_TO_SCANCODE: Record<string, string> = {
  Escape: '1',
  Digit1: '2',
  Digit2: '3',
  Digit3: '4',
  Digit4: '5',
  Digit5: '6',
  Digit6: '7',
  Digit7: '8',
  Digit8: '9',
  Digit9: '10',
  Digit0: '11',
  Minus: '12',
  Equal: '13',
  Backspace: '14',
  Tab: '15',
  KeyQ: '16',
  KeyW: '17',
  KeyE: '18',
  KeyR: '19',
  KeyT: '20',
  KeyY: '21',
  KeyU: '22',
  KeyI: '23',
  KeyO: '24',
  KeyP: '25',
  BracketLeft: '26',
  BracketRight: '27',
  Enter: '28',
  ControlLeft: '29',
  KeyA: '30',
  KeyS: '31',
  KeyD: '32',
  KeyF: '33',
  KeyG: '34',
  KeyH: '35',
  KeyJ: '36',
  KeyK: '37',
  KeyL: '38',
  Semicolon: '39',
  Quote: '40',
  Backquote: '41',
  ShiftLeft: '42',
  Backslash: '43',
  KeyZ: '44',
  KeyX: '45',
  KeyC: '46',
  KeyV: '47',
  KeyB: '48',
  KeyN: '49',
  KeyM: '50',
  Comma: '51',
  Period: '52',
  Slash: '53',
  ShiftRight: '54',
  AltLeft: '56',
  Space: '57',
  CapsLock: '58',
};

class SoundEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private cherryBuffer: AudioBuffer | null = null;
  private cherryDefines: Record<string, [number, number]> | null = null;
  private cherryLoading = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    if (!this.noiseBuffer && this.ctx) {
      const bufferSize = this.ctx.sampleRate * 0.08;
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buffer;
    }
    return this.ctx;
  }

  private async ensureCherryLoaded() {
    if (this.cherryBuffer || this.cherryLoading) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.cherryLoading = true;
    try {
      const [cfg, bytes] = await Promise.all([
        loadSoundPackConfig(),
        loadSoundPackBytes(),
      ]);
      if (cfg?.defines) this.cherryDefines = cfg.defines;
      if (bytes) {
        this.cherryBuffer = await ctx.decodeAudioData(bytes.slice(0));
      }
    } catch {
      // Ignore asset fetch errors cleanly
    } finally {
      this.cherryLoading = false;
    }
  }

  playKey(
    profile: SoundProfile,
    options: { isSpace?: boolean; isError?: boolean; isBackspace?: boolean; code?: string } = {}
  ) {
    if (profile === 'muted') return;
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;

    const now = ctx.currentTime;
    const { isSpace = false, isError = false, isBackspace = false, code } = options;

    if (isError) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(165, now);
      osc.frequency.exponentialRampToValueAtTime(92, now + 0.08);

      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.09);
      return;
    }

    if (profile === 'cherry') {
      void this.ensureCherryLoaded();
      if (!this.cherryBuffer || !this.cherryDefines) return;
      const scancode = (code && CODE_TO_SCANCODE[code]) || (isSpace ? '57' : '30');
      const slice = this.cherryDefines[scancode] || this.cherryDefines['30'];
      if (!slice) return;
      const [startMs, durMs] = slice;
      const source = ctx.createBufferSource();
      source.buffer = this.cherryBuffer;
      source.connect(ctx.destination);
      source.start(0, startMs / 1000, Math.min(0.14, durMs / 1000));
      return;
    }

    const pitchJitter = 0.94 + Math.random() * 0.12;

    if (profile === 'thock') {
      const osc = ctx.createOscillator();
      const oscGain = ctx.createGain();
      osc.type = 'sine';
      const baseFreq = isSpace ? 115 : isBackspace ? 140 : 175 * pitchJitter;
      osc.frequency.setValueAtTime(baseFreq, now);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.42, now + 0.055);

      oscGain.gain.setValueAtTime(isSpace ? 0.22 : 0.16, now);
      oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);

      osc.connect(oscGain);
      oscGain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.065);

      const noise = ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(isSpace ? 900 : 1400 * pitchJitter, now);
      filter.Q.setValueAtTime(1.8, now);

      const noiseGain = ctx.createGain();
      noiseGain.gain.setValueAtTime(0.055, now);
      noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.025);

      noise.connect(filter);
      filter.connect(noiseGain);
      noiseGain.connect(ctx.destination);
      noise.start(now);
      noise.stop(now + 0.03);
    } else if (profile === 'tactile') {
      const osc = ctx.createOscillator();
      const oscGain = ctx.createGain();
      osc.type = 'triangle';
      const baseFreq = isSpace ? 210 : 320 * pitchJitter;
      osc.frequency.setValueAtTime(baseFreq, now);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.45, now + 0.035);

      oscGain.gain.setValueAtTime(0.11, now);
      oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);

      osc.connect(oscGain);
      oscGain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.045);

      const noise = ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.setValueAtTime(2200 * pitchJitter, now);

      const noiseGain = ctx.createGain();
      noiseGain.gain.setValueAtTime(0.06, now);
      noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.018);

      noise.connect(filter);
      filter.connect(noiseGain);
      noiseGain.connect(ctx.destination);
      noise.start(now);
      noise.stop(now + 0.02);
    } else if (profile === 'typewriter') {
      const noise = ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime((isSpace ? 1300 : 2900) * pitchJitter, now);
      filter.Q.setValueAtTime(2.6, now);

      const noiseGain = ctx.createGain();
      noiseGain.gain.setValueAtTime(0.14, now);
      noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.038);

      noise.connect(filter);
      filter.connect(noiseGain);
      noiseGain.connect(ctx.destination);
      noise.start(now);
      noise.stop(now + 0.04);
    }
  }

  playComplete(profile: SoundProfile) {
    if (profile === 'muted') return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const start = now + idx * 0.055;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.06, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.3);
    });
  }
}

export const soundEngine = new SoundEngine();
