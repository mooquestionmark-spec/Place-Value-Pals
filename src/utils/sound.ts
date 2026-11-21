import { PlaceKey } from '../types/game';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private playTone(freq: number, duration = 0.12, type: OscillatorType = 'triangle', gainPeak = 0.14, delay = 0) {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playBlockAdd(place: PlaceKey) {
    const freqs: Record<PlaceKey, number> = {
      tenThousands: 261.63, // C4
      thousands: 329.63,    // E4
      hundreds: 392.0,      // G4
      tens: 523.25,         // C5
      ones: 659.25,         // E5
    };
    this.playTone(freqs[place], 0.11, 'triangle', 0.12);
  }

  public playBlockRemove() {
    this.playTone(280, 0.09, 'sine', 0.1);
  }

  public playTrade() {
    this.playTone(440, 0.1, 'triangle', 0.12, 0);
    this.playTone(554.37, 0.1, 'triangle', 0.12, 0.07);
    this.playTone(659.25, 0.16, 'triangle', 0.14, 0.14);
  }

  public playCorrect() {
    this.playTone(523.25, 0.12, 'triangle', 0.15, 0);
    this.playTone(659.25, 0.14, 'triangle', 0.15, 0.09);
    this.playTone(783.99, 0.22, 'sine', 0.16, 0.18);
  }

  public playRetry() {
    this.playTone(293.66, 0.14, 'sine', 0.11, 0);
    this.playTone(246.94, 0.18, 'sine', 0.1, 0.1);
  }

  public playHint() {
    this.playTone(587.33, 0.14, 'sine', 0.11, 0);
    this.playTone(880, 0.18, 'sine', 0.09, 0.08);
  }

  public playFanfare(stars: number) {
    const notes = stars >= 3
      ? [523.25, 659.25, 783.99, 1046.5]
      : stars === 2
      ? [440, 554.37, 659.25]
      : [392, 493.88, 523.25];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.22, 'triangle', 0.15, idx * 0.11);
    });
  }
}

export const soundEngine = new SoundEngine();
