import type { AudioContext, GainNode } from 'react-native-audio-api';
import type { SfxName } from '@/game/core/types';

type OscillatorType = 'sine' | 'square' | 'sawtooth' | 'triangle';
type Tone = { f: number; to?: number; d: number; type?: OscillatorType; g?: number; delay?: number };

const SFX: Record<SfxName, Tone[] | 'noise-chop' | 'noise-mine'> = {
  chop: 'noise-chop',
  mine: 'noise-mine',
  pick: [{ f: 900, to: 1300, d: 0.08, type: 'triangle', g: 0.25 }],
  deplete: [{ f: 220, to: 110, d: 0.35, type: 'triangle', g: 0.45 }, { f: 330, to: 160, d: 0.3, type: 'sine', g: 0.25, delay: 0.05 }],
  deposit: [{ f: 520, d: 0.08, type: 'triangle' }, { f: 660, d: 0.08, type: 'triangle', delay: 0.07 }, { f: 780, d: 0.12, type: 'triangle', delay: 0.14 }],
  build: [{ f: 392, d: 0.15, type: 'triangle' }, { f: 523, d: 0.15, type: 'triangle', delay: 0.12 }, { f: 659, d: 0.15, type: 'triangle', delay: 0.24 }, { f: 784, d: 0.35, type: 'triangle', delay: 0.36 }],
  upgrade: [{ f: 523, d: 0.12, type: 'triangle' }, { f: 784, d: 0.12, type: 'triangle', delay: 0.1 }, { f: 1046, d: 0.3, type: 'triangle', delay: 0.2 }],
  levelup: [{ f: 587, d: 0.14, type: 'square', g: 0.12 }, { f: 740, d: 0.14, type: 'square', g: 0.12, delay: 0.12 }, { f: 880, d: 0.14, type: 'square', g: 0.12, delay: 0.24 }, { f: 1175, d: 0.45, type: 'triangle', g: 0.3, delay: 0.36 }],
  unlock: [{ f: 392, d: 0.2, type: 'triangle' }, { f: 494, d: 0.2, type: 'triangle', delay: 0.15 }, { f: 587, d: 0.2, type: 'triangle', delay: 0.3 }, { f: 784, d: 0.6, type: 'triangle', delay: 0.45 }, { f: 392, d: 0.8, type: 'sine', g: 0.2, delay: 0.45 }],
  discover: [{ f: 659, d: 0.25, type: 'sine', g: 0.3 }, { f: 988, d: 0.25, type: 'sine', g: 0.25, delay: 0.12 }, { f: 1318, d: 0.5, type: 'triangle', g: 0.2, delay: 0.24 }, { f: 1760, d: 0.7, type: 'sine', g: 0.12, delay: 0.38 }, { f: 330, d: 0.9, type: 'sine', g: 0.18, delay: 0.24 }],
  coin: [{ f: 1318, d: 0.07, type: 'square', g: 0.08 }, { f: 1760, d: 0.18, type: 'square', g: 0.08, delay: 0.06 }],
  plant: [{ f: 300, to: 200, d: 0.12, type: 'sine', g: 0.4 }, { f: 400, d: 0.1, type: 'triangle', delay: 0.1, g: 0.2 }],
  harvest: [{ f: 659, d: 0.1, type: 'triangle' }, { f: 880, d: 0.1, type: 'triangle', delay: 0.08 }, { f: 988, d: 0.25, type: 'triangle', delay: 0.16 }],
  error: [{ f: 220, d: 0.12, type: 'square', g: 0.08 }, { f: 180, d: 0.16, type: 'square', g: 0.08, delay: 0.1 }],
  tap: [{ f: 700, d: 0.04, type: 'triangle', g: 0.15 }],
  travel: [{ f: 330, to: 660, d: 0.3, type: 'sine', g: 0.3 }, { f: 494, to: 988, d: 0.35, type: 'triangle', g: 0.2, delay: 0.12 }, { f: 1318, d: 0.4, type: 'sine', g: 0.15, delay: 0.3 }],
};

const SCALE = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33];
const CHORDS = [[130.81, 196.0, 261.63], [110.0, 164.81, 220.0], [146.83, 220.0, 293.66], [98.0, 146.83, 196.0]];

/** Original procedurally synthesized sound effects and ambient music. */
export class AudioManager {
  private ctx: AudioContext | null = null;
  private sfxGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private musicTimer: ReturnType<typeof setInterval> | null = null;
  private step = 0;
  private settings = { sound: true, music: true, soundVolume: 0.7, musicVolume: 0.35 };

  unlock() {
    if (!this.ctx) {
      try {
        // Loaded lazily: Expo Go lacks this native module and importing it eagerly crashes the app at startup.
        const { AudioContext: Ctx } = require('react-native-audio-api') as typeof import('react-native-audio-api');
        this.ctx = new Ctx();
      } catch {
        return;
      }
      this.sfxGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain.connect(this.ctx.destination);
      this.musicGain.connect(this.ctx.destination);
      this.applyVolumes();
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    this.syncMusic();
  }

  configure(s: { sound: boolean; music: boolean; soundVolume: number; musicVolume: number }) {
    this.settings = { ...s };
    this.applyVolumes();
    this.syncMusic();
  }

  dispose() {
    if (this.musicTimer !== null) clearInterval(this.musicTimer);
    this.musicTimer = null;
    void this.ctx?.close();
    this.ctx = null;
    this.sfxGain = null;
    this.musicGain = null;
  }

  suspend(paused: boolean) {
    if (!this.ctx) return;
    if (paused) void this.ctx.suspend();
    else void this.ctx.resume();
  }

  private applyVolumes() {
    if (!this.sfxGain || !this.musicGain) return;
    this.sfxGain.gain.value = this.settings.sound ? this.settings.soundVolume * 0.5 : 0;
    this.musicGain.gain.value = this.settings.music ? this.settings.musicVolume * 0.4 : 0;
  }

  private syncMusic() {
    if (!this.ctx) return;
    if (this.settings.music && this.musicTimer === null) {
      this.musicTimer = setInterval(() => this.musicStep(), 520);
    } else if (!this.settings.music && this.musicTimer !== null) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  private musicStep() {
    const ctx = this.ctx;
    if (!ctx || !this.musicGain || ctx.state !== 'running') return;
    const bar = Math.floor(this.step / 8);
    if (this.step % 8 === 0) {
      for (const f of CHORDS[bar % CHORDS.length]) this.tone({ f, d: 4.2, type: 'sine', g: 0.12 }, this.musicGain, 0.8);
    }
    const pattern = [0, -1, 2, 4, -1, 3, 1, -1];
    const idx = pattern[this.step % 8];
    if (idx >= 0) {
      const n = SCALE[(idx + bar * 2) % SCALE.length];
      this.tone({ f: n, d: 0.9, type: 'triangle', g: 0.14 }, this.musicGain, 0.02);
    }
    this.step++;
  }

  play(name: SfxName) {
    const ctx = this.ctx;
    if (!ctx || !this.sfxGain || !this.settings.sound || ctx.state !== 'running') return;
    const def = SFX[name];
    if (def === 'noise-chop' || def === 'noise-mine') {
      this.noise(def === 'noise-chop' ? 900 : 2600, def === 'noise-chop' ? 0.09 : 0.06);
      this.tone(def === 'noise-chop' ? { f: 180, to: 90, d: 0.1, type: 'triangle', g: 0.5 } : { f: 1400, to: 900, d: 0.08, type: 'square', g: 0.06 }, this.sfxGain);
      return;
    }
    for (const t of def) this.tone(t, this.sfxGain);
  }

  private tone(t: Tone, out: GainNode, attack = 0.005) {
    const ctx = this.ctx!;
    const start = ctx.currentTime + (t.delay ?? 0);
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = t.type ?? 'sine';
    osc.frequency.setValueAtTime(t.f, start);
    if (t.to) osc.frequency.exponentialRampToValueAtTime(t.to, start + t.d);
    g.gain.setValueAtTime(0, start);
    g.gain.linearRampToValueAtTime(t.g ?? 0.3, start + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, start + t.d + attack);
    osc.connect(g).connect(out);
    osc.start(start);
    osc.stop(start + t.d + attack + 0.05);
  }

  private noise(freq: number, d: number) {
    const ctx = this.ctx!;
    const len = Math.floor(ctx.sampleRate * d);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.value = 0.7;
    src.connect(filter).connect(g).connect(this.sfxGain!);
    src.start();
  }
}
