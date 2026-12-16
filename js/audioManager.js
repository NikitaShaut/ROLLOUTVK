export class AudioManager {
  constructor(saveManager) {
    this.saveManager = saveManager;
    this.ctx = null;
    this.unlocked = false;
    this.musicTimer = null;
    this.currentWorld = 0;
    this.rollGain = null;
  }

  unlock() {
    if (this.unlocked && this.ctx) {
      if (this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    this.ctx = new AudioCtx();
    this.unlocked = true;
    this.setupRollHum();
    this.startWorldMusic(this.currentWorld);
  }

  setupRollHum() {
    if (!this.ctx || this.rollGain) return;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = "triangle";
    osc.frequency.value = 55;
    filter.type = "lowpass";
    filter.frequency.value = 180;
    gain.gain.value = 0;
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start();
    this.rollOsc = osc;
    this.rollGain = gain;
  }

  updateRollSound(speedRatio, grounded, isPlaying) {
    if (!this.ctx || !this.rollGain || !this.rollOsc) return;
    const sfxVol = this.saveManager.data.settings.sfxVolume;
    if (!isPlaying || !grounded || speedRatio < 0.05 || sfxVol <= 0) {
      this.rollGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.06);
      return;
    }
    this.rollOsc.frequency.setTargetAtTime(48 + speedRatio * 75, this.ctx.currentTime, 0.05);
    this.rollGain.gain.setTargetAtTime(Math.min(0.06, speedRatio * 0.05 * sfxVol), this.ctx.currentTime, 0.05);
  }

  playTone(freq, endFreq, duration, type = "sine", volScale = 0.25) {
    if (!this.ctx || !this.unlocked) return;
    const vol = this.saveManager.data.settings.sfxVolume * volScale;
    if (vol <= 0.001) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playJump() { this.playTone(210, 520, 0.18, "sine", 0.26); }
  playLand(impact = 0.5) { this.playTone(130 + impact * 40, 55, 0.11, "triangle", Math.min(0.28, 0.1 + impact * 0.15)); }
  playCrystal() {
    this.playTone(660, 990, 0.12, "sine", 0.22);
    setTimeout(() => this.playTone(990, 1320, 0.14, "triangle", 0.18), 55);
  }
  playCheckpoint() {
    this.playTone(440, 554, 0.12, "triangle", 0.22);
    setTimeout(() => this.playTone(659, 880, 0.2, "sine", 0.24), 90);
  }
  playBoost() { this.playTone(240, 780, 0.25, "sawtooth", 0.14); }
  playFall() { this.playTone(320, 65, 0.42, "sawtooth", 0.22); }
  playWin() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      setTimeout(() => this.playTone(n, n * 1.02, 0.25, "triangle", 0.22), idx * 95);
    });
  }

  startWorldMusic(worldIndex) {
    this.currentWorld = worldIndex;
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    const scales = [
      [261.63, 329.63, 392.0, 523.25], // Sky Islands (C major)
      [196.0, 233.08, 293.66, 349.23], // Lava World (G minor)
      [293.66, 349.23, 440.0, 587.33], // Frozen Peak (D minor)
      [220.0, 277.18, 329.63, 493.88]  // Neon City (A synth)
    ];
    const scale = scales[worldIndex % scales.length];
    let step = 0;

    this.musicTimer = setInterval(() => {
      if (!this.ctx || !this.unlocked || this.ctx.state !== "running") return;
      const mVol = this.saveManager.data.settings.musicVolume;
      if (mVol <= 0.005) return;
      const note = scale[step % scale.length] * (step % 8 === 0 ? 0.5 : 1);
      step++;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = worldIndex === 3 ? "square" : "sine";
      osc.frequency.setValueAtTime(note, now);
      gain.gain.setValueAtTime(mVol * 0.045, now);
      gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.36);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.38);
    }, 420);
  }
}
