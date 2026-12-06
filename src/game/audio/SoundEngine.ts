import { saveStore } from '../systems/SaveStore';

export type BgmTrack = 'title' | 'forest' | 'autumn' | 'living' | 'victory';

const TRACK_NOTES: Record<BgmTrack, { tempoMs: number; melody: number[]; bass: number[] }> = {
  title: {
    tempoMs: 240,
    melody: [523, 659, 784, 659, 880, 784, 659, 587, 523, 587, 659, 784, 659, 0, 587, 0],
    bass: [262, 0, 196, 0, 220, 0, 196, 0, 175, 0, 196, 0, 262, 0, 196, 0],
  },
  forest: {
    tempoMs: 185,
    melody: [523, 659, 784, 1046, 880, 784, 659, 784, 587, 698, 880, 784, 659, 587, 523, 0],
    bass: [262, 196, 262, 196, 220, 165, 220, 165, 175, 131, 196, 147, 262, 196, 262, 0],
  },
  autumn: {
    tempoMs: 205,
    melody: [440, 523, 659, 587, 523, 440, 392, 440, 523, 659, 784, 659, 587, 523, 440, 0],
    bass: [220, 0, 165, 220, 175, 0, 196, 0, 220, 0, 196, 165, 147, 0, 220, 0],
  },
  living: {
    tempoMs: 210,
    melody: [392, 494, 587, 784, 659, 587, 494, 523, 587, 659, 784, 659, 587, 494, 392, 0],
    bass: [196, 0, 247, 0, 220, 0, 196, 0, 175, 0, 196, 0, 147, 0, 196, 0],
  },
  victory: {
    tempoMs: 280,
    melody: [523, 659, 784, 1046, 988, 880, 784, 0, 659, 784, 880, 784, 659, 587, 523, 0],
    bass: [262, 0, 196, 0, 220, 0, 175, 0, 196, 0, 220, 0, 196, 0, 262, 0],
  },
};

/**
 * Zero-dependency Web Audio API retro-modern SFX & chiptune BGM synthesizer.
 * Features Sõssu's signature high-pitched bright European Sheltie bark ("yip-boof!"),
 * friendly dog chimes, cat/crow reactions, and 3 distinct world BGM loops.
 */
class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted: boolean = saveStore.get().muted;
  private bgmTimer: ReturnType<typeof setInterval> | null = null;
  private currentTrack: BgmTrack | null = null;
  private stepIndex = 0;

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    saveStore.setMuted(muted);
    if (muted) {
      this.stopBgmTimer();
    } else if (this.currentTrack) {
      this.startBgmLoop(this.currentTrack);
    }
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  public unlock(): void {
    const ctx = this.ensureContext();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    if (!this.muted && this.currentTrack && !this.bgmTimer) {
      this.startBgmLoop(this.currentTrack);
    }
  }

  public playBgm(track: BgmTrack): void {
    if (this.currentTrack === track && this.bgmTimer) return;
    this.currentTrack = track;
    this.stepIndex = 0;
    this.stopBgmTimer();
    if (!this.muted) {
      this.startBgmLoop(track);
    }
  }

  public stopBgm(): void {
    this.currentTrack = null;
    this.stopBgmTimer();
  }

  public playJump(): void {
    this.tone(280, 590, 0.13, 'square', 0.08);
  }

  public playStomp(): void {
    this.tone(210, 620, 0.14, 'triangle', 0.12);
    this.tone(420, 780, 0.09, 'square', 0.06, 0.04);
  }

  /** High-pitched, bright European Shetland Sheepdog bark ("yip-boof!") */
  public playSheltieBoof(): void {
    this.tone(860, 1340, 0.075, 'triangle', 0.14);
    this.tone(1180, 740, 0.085, 'square', 0.07, 0.045);
  }

  public playDogFriend(): void {
    [523, 659, 784, 1046].forEach((freq, i) => {
      this.tone(freq, freq, 0.11, 'triangle', 0.1, i * 0.065);
    });
  }

  public playCatStartle(): void {
    this.tone(960, 620, 0.14, 'sawtooth', 0.06);
    this.tone(660, 880, 0.1, 'triangle', 0.06, 0.1);
  }

  public playCrowStartle(): void {
    this.tone(460, 310, 0.12, 'sawtooth', 0.07);
    this.tone(420, 290, 0.1, 'sawtooth', 0.06, 0.13);
  }

  public playBone(): void {
    this.tone(987, 987, 0.06, 'square', 0.07);
    this.tone(1318, 1318, 0.12, 'square', 0.07, 0.055);
  }

  public playDiamond(): void {
    [784, 987, 1175, 1568].forEach((f, i) => {
      this.tone(f, f, 0.13, 'triangle', 0.12, i * 0.07);
    });
  }

  public playZoomies(): void {
    this.tone(340, 920, 0.16, 'triangle', 0.09);
    this.noise(0.14, 0.05);
  }

  public playLeafRustle(): void {
    this.noise(0.16, 0.07);
  }

  public playSplash(): void {
    this.noise(0.24, 0.09);
    this.tone(360, 140, 0.22, 'sine', 0.09);
  }

  public playHurt(): void {
    this.tone(420, 180, 0.19, 'sawtooth', 0.09);
  }

  public playCheckpoint(): void {
    [587, 740, 880, 1175].forEach((f, i) => {
      this.tone(f, f, 0.12, 'square', 0.07, i * 0.07);
    });
  }

  public playLevelClear(): void {
    [523, 659, 784, 1046, 784, 1046].forEach((f, i) => {
      this.tone(f, f, i === 5 ? 0.34 : 0.12, 'square', 0.08, i * 0.095);
    });
  }

  private startBgmLoop(track: BgmTrack): void {
    const def = TRACK_NOTES[track];
    this.bgmTimer = setInterval(() => {
      if (this.muted) return;
      const ctx = this.ensureContext();
      if (!ctx || ctx.state !== 'running') return;

      const idx = this.stepIndex % def.melody.length;
      const mFreq = def.melody[idx];
      const bFreq = def.bass[idx];
      const dur = (def.tempoMs / 1000) * 0.85;

      if (mFreq > 0) this.tone(mFreq, mFreq, dur, 'square', 0.032);
      if (bFreq > 0) this.tone(bFreq, bFreq, dur, 'triangle', 0.042);

      this.stepIndex += 1;
    }, def.tempoMs);
  }

  private stopBgmTimer(): void {
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtor =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtor) return null;
      try {
        this.ctx = new AudioCtor();
      } catch {
        return null;
      }
    }
    return this.ctx;
  }

  private tone(
    startFreq: number,
    endFreq: number,
    durationSec: number,
    type: OscillatorType,
    volume: number,
    delaySec = 0,
  ): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;

    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, now);
    if (endFreq !== startFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + durationSec);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }

  private noise(durationSec: number, volume: number): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;

    const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * durationSec));
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const channel = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      channel[i] = (Math.random() * 2 - 1) * (1 - i / sampleCount);
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + durationSec);
    src.connect(gain);
    gain.connect(ctx.destination);
    src.start();
  }
}

export const soundEngine = new SoundEngine();
