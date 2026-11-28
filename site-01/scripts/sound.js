(() => {
  class SoundEngine {
    constructor() {
      this.enabled = true;
      this.ctx = null;
    }

    ensureContext() {
      if (!this.enabled) return null;
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    toggle() {
      this.enabled = !this.enabled;
      return this.enabled;
    }

    tone(freq, duration = 0.08, type = "triangle", gainPeak = 0.08, delay = 0) {
      const ctx = this.ensureContext();
      if (!ctx) return;

      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    click() {
      this.tone(420, 0.045, "triangle", 0.045);
    }

    correct() {
      this.tone(523.25, 0.09, "triangle", 0.07, 0);
      this.tone(659.25, 0.12, "triangle", 0.07, 0.07);
    }

    wrong() {
      this.tone(240, 0.11, "sawtooth", 0.045, 0);
      this.tone(185, 0.14, "sawtooth", 0.045, 0.08);
    }

    catchGift() {
      this.tone(587.33, 0.06, "sine", 0.065);
    }

    catchGold() {
      this.tone(783.99, 0.08, "triangle", 0.07, 0);
      this.tone(1046.5, 0.1, "triangle", 0.065, 0.055);
    }

    catchBoost() {
      this.tone(440, 0.07, "sine", 0.06, 0);
      this.tone(659.25, 0.07, "sine", 0.06, 0.05);
      this.tone(880, 0.11, "sine", 0.06, 0.1);
    }

    hitHazard() {
      this.tone(150, 0.14, "sawtooth", 0.065);
    }

    finish() {
      this.tone(523.25, 0.1, "triangle", 0.07, 0);
      this.tone(659.25, 0.1, "triangle", 0.07, 0.09);
      this.tone(783.99, 0.12, "triangle", 0.075, 0.18);
      this.tone(1046.5, 0.24, "triangle", 0.08, 0.28);
    }
  }

  window.IvanQuestSound = new SoundEngine();
})();
