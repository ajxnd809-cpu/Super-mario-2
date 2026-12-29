import { WorldBiome } from './types';
import { SoundEvent } from './physics';

// 8 Distinct chiptune melodies (MIDI note numbers, 0 = rest) for the 8 worlds!
const BIOME_MELODIES: Record<WorldBiome, { tempoMs: number; wave: OscillatorType; notes: number[] }> = {
  grassland: {
    tempoMs: 145,
    wave: 'square',
    notes: [76, 76, 0, 76, 0, 72, 76, 0, 79, 0, 0, 0, 67, 0, 0, 0, 72, 0, 0, 67, 0, 0, 64, 0, 0, 69, 0, 71, 0, 70, 69, 0],
  },
  underground: {
    tempoMs: 155,
    wave: 'triangle',
    notes: [48, 60, 45, 57, 46, 58, 0, 0, 48, 60, 45, 57, 46, 58, 0, 0, 41, 53, 38, 50, 39, 51, 0, 0, 44, 43, 42, 41, 40, 0, 0, 0],
  },
  sky: {
    tempoMs: 135,
    wave: 'triangle',
    notes: [72, 76, 79, 84, 79, 76, 74, 77, 81, 86, 81, 77, 72, 76, 79, 83, 84, 0, 79, 0, 76, 0, 72, 0],
  },
  castle: {
    tempoMs: 130,
    wave: 'sawtooth',
    notes: [55, 62, 61, 62, 55, 62, 60, 62, 54, 62, 59, 62, 53, 60, 58, 60],
  },
  jungle: {
    tempoMs: 150,
    wave: 'square',
    notes: [67, 67, 70, 72, 0, 70, 67, 65, 67, 0, 72, 74, 75, 74, 72, 70, 67, 67, 70, 72, 0, 74, 75, 79],
  },
  water: {
    tempoMs: 190,
    wave: 'sine',
    notes: [64, 67, 72, 71, 69, 67, 64, 62, 64, 67, 71, 69, 67, 64, 60, 0],
  },
  snow: {
    tempoMs: 165,
    wave: 'triangle',
    notes: [76, 79, 84, 0, 83, 79, 76, 0, 74, 77, 81, 0, 79, 76, 72, 0],
  },
  final: {
    tempoMs: 120,
    wave: 'sawtooth',
    notes: [52, 59, 64, 63, 64, 59, 52, 0, 55, 62, 67, 66, 67, 62, 55, 0, 53, 60, 65, 64, 65, 60, 52, 59],
  },
};

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

class RetroAudioEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private bgmTimer: number | null = null;
  private currentBiome: WorldBiome | null = null;
  private stepIdx = 0;

  private ensureContext(allowResume = false): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (allowResume && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  unlockFromGesture() {
    if (this.muted) return;
    this.ensureContext(true);
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    if (muted) {
      this.stopBgm();
    }
  }

  isMuted(): boolean {
    return this.muted;
  }

  startBgm(biome: WorldBiome) {
    if (this.muted) return;
    if (this.currentBiome === biome && this.bgmTimer !== null) return;
    this.stopBgm();
    this.currentBiome = biome;
    this.stepIdx = 0;
    const spec = BIOME_MELODIES[biome];

    const tick = () => {
      if (this.muted || this.currentBiome !== biome) return;
      const ctx = this.ensureContext(false);
      if (ctx && ctx.state === 'running') {
        const note = spec.notes[this.stepIdx % spec.notes.length];
        this.stepIdx++;
        if (note > 0) {
          this.playTone(ctx, midiToFreq(note), spec.wave, 0.04, spec.tempoMs / 1200);
        }
      }
      this.bgmTimer = window.setTimeout(tick, spec.tempoMs);
    };

    this.bgmTimer = window.setTimeout(tick, 120);
  }

  stopBgm() {
    if (this.bgmTimer !== null) {
      clearTimeout(this.bgmTimer);
      this.bgmTimer = null;
    }
    this.currentBiome = null;
  }

  private playTone(
    ctx: AudioContext,
    freq: number,
    type: OscillatorType,
    volume: number,
    duration: number,
    endFreq?: number,
    delay = 0
  ) {
    if (ctx.state !== 'running') return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playSfx(ev: SoundEvent) {
    const ctx = this.ensureContext(true);
    if (!ctx || ctx.state !== 'running') return;

    const jitter = 0.96 + Math.random() * 0.08;

    switch (ev) {
      case 'jump':
        this.playTone(ctx, 260 * jitter, 'square', 0.08, 0.16, 620);
        break;
      case 'coin':
        this.playTone(ctx, 987.77, 'square', 0.08, 0.07, undefined, 0);
        this.playTone(ctx, 1318.51, 'square', 0.08, 0.18, undefined, 0.065);
        break;
      case 'bump':
        this.playTone(ctx, 130, 'triangle', 0.11, 0.09, 80);
        break;
      case 'brick':
        this.playTone(ctx, 190, 'sawtooth', 0.1, 0.12, 70);
        break;
      case 'mushroom_appear':
        this.playTone(ctx, 320, 'square', 0.07, 0.25, 680);
        break;
      case 'powerup':
        [523, 659, 784, 1046].forEach((f, i) =>
          this.playTone(ctx, f, 'square', 0.08, 0.09, undefined, i * 0.055)
        );
        break;
      case 'oneup':
        [659, 784, 1318, 1046, 1175, 1568].forEach((f, i) =>
          this.playTone(ctx, f, 'square', 0.08, 0.08, undefined, i * 0.055)
        );
        break;
      case 'stomp':
        this.playTone(ctx, 360 * jitter, 'square', 0.09, 0.11, 140);
        break;
      case 'kick':
        this.playTone(ctx, 480, 'sawtooth', 0.09, 0.1, 210);
        break;
      case 'pipe':
        this.playTone(ctx, 340, 'square', 0.08, 0.22, 110);
        break;
      case 'hurt':
        this.playTone(ctx, 300, 'sawtooth', 0.11, 0.28, 95);
        break;
      case 'boss_hit':
        this.playTone(ctx, 180, 'sawtooth', 0.12, 0.22, 65);
        break;
      case 'flagpole':
        this.playTone(ctx, 440, 'square', 0.08, 0.35, 880);
        break;
      case 'stage_clear':
        [523, 659, 784, 1046, 784, 1046].forEach((f, i) =>
          this.playTone(ctx, f, 'square', 0.09, 0.13, undefined, i * 0.09)
        );
        break;
      case 'gameover':
        [392, 370, 349, 330].forEach((f, i) =>
          this.playTone(ctx, f, 'sawtooth', 0.09, 0.22, undefined, i * 0.18)
        );
        break;
      case 'fireball':
        this.playTone(ctx, 520 * jitter, 'square', 0.08, 0.08, 190);
        break;
      case 'fire_hit':
        this.playTone(ctx, 280 * jitter, 'sawtooth', 0.09, 0.12, 90);
        break;
    }
  }
}

export const audioEngine = new RetroAudioEngine();
