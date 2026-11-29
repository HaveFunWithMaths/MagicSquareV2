class SoundEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;

  public isEnabled(): boolean {
    return this.enabled;
  }

  public setEnabled(next: boolean): void {
    this.enabled = next;
    if (next) {
      this.ensureContext();
      this.playBlip(740, 0.055, 0.045);
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  private playBlip(freq: number, durationSec: number, gainPeak: number, delaySec = 0): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime + delaySec;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.12, now + durationSec);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + durationSec + 0.01);
    } catch {
      // Ignore Web Audio errors safely
    }
  }

  public playPatternStep(stepIndex = 0): void {
    const scale = [523.25, 587.33, 659.25, 698.46, 783.99, 880.0, 987.77, 1046.5, 1174.66];
    const freq = scale[stepIndex % scale.length];
    this.playBlip(freq, 0.065, 0.035);
  }

  public playDateLock(): void {
    this.playBlip(440, 0.11, 0.032, 0);
    this.playBlip(554.37, 0.12, 0.028, 0.035);
    this.playBlip(659.25, 0.15, 0.032, 0.07);
  }

  public playSecretUnlock(): void {
    this.playBlip(392, 0.09, 0.038, 0);
    this.playBlip(523.25, 0.09, 0.038, 0.06);
    this.playBlip(783.99, 0.18, 0.042, 0.12);
  }

  public playSecretLock(): void {
    this.playBlip(659.25, 0.08, 0.035, 0);
    this.playBlip(440, 0.12, 0.035, 0.055);
  }

  public playCollision(): void {
    this.playBlip(220, 0.09, 0.035, 0);
    this.playBlip(196, 0.11, 0.035, 0.08);
  }
}

export const soundEngine = new SoundEngine();
