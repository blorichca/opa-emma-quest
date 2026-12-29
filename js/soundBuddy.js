// Mobile Video-Game Audio, Rising Combo Scale, Background Kalimba Loop, Read-Aloud & Haptics

const COMBO_SCALE = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5]; // C5 D5 E5 G5 A5 C6

class SoundBuddy {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.musicOn = false;
    this.musicTimer = null;
    this.melodyStep = 0;
  }

  _ensureCtx() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  haptic(ms = 18) {
    try {
      if (!this.muted && navigator.vibrate) navigator.vibrate(ms);
    } catch (_) {}
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.muted) {
      this._stopMusicLoop();
      if (window.speechSynthesis) window.speechSynthesis.cancel();
    } else if (this.musicOn) {
      this._startMusicLoop();
    }
    return this.muted;
  }

  toggleMusic() {
    this.musicOn = !this.musicOn;
    if (this.musicOn && !this.muted) {
      this._startMusicLoop();
    } else {
      this._stopMusicLoop();
    }
    return this.musicOn;
  }

  _startMusicLoop() {
    this._stopMusicLoop();
    // Cheerful gentle kalimba pattern (C major pentatonic)
    const pattern = [523.25, 659.25, 783.99, 659.25, 587.33, 783.99, 880.0, 783.99];
    this.musicTimer = setInterval(() => {
      if (this.muted || !this.musicOn) return;
      const ctx = this._ensureCtx();
      if (!ctx) return;
      const freq = pattern[this.melodyStep % pattern.length];
      this.melodyStep++;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.038, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.34);
    }, 380);
  }

  _stopMusicLoop() {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  playPop(pitch = 540) {
    this.haptic(12);
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(pitch, now);
    osc.frequency.exponentialRampToValueAtTime(pitch * 1.5, now + 0.075);
    gain.gain.setValueAtTime(0.17, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  playCoin() {
    this.haptic(15);
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(987.77, now);        // B5
    osc.frequency.setValueAtTime(1318.51, now + 0.07); // E6
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.33);
  }

  playComboHit(combo = 1) {
    this.haptic([18, 25, 18]);
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const root = COMBO_SCALE[Math.min(combo - 1, COMBO_SCALE.length - 1)];
    const now = ctx.currentTime;
    [root, root * 1.25, root * 1.5].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.055;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.2, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.24);
    });
  }

  playSuccess() {
    this.playComboHit(2);
  }

  playSplash() {
    this.haptic(14);
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [440, 587.33, 783.99].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.025);
      gain.gain.setValueAtTime(0.13, now + i * 0.025);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.025 + 0.13);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.025);
      osc.stop(now + i * 0.025 + 0.14);
    });
  }

  playStarSlam(starNum = 1) {
    this.haptic(30);
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const pitches = [523.25, 659.25, 880.0];
    const base = pitches[Math.min(2, starNum - 1)];
    const now = ctx.currentTime;
    [base, base * 1.5].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(f, now);
      gain.gain.setValueAtTime(0.24, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.34);
    });
  }

  playFanfare() {
    this.haptic([30, 40, 30, 40, 60]);
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + idx * 0.095;
      const dur = idx === notes.length - 1 ? 0.55 : 0.22;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.24, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    });
  }

  playGentleOops() {
    this.haptic(25);
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [349.23, 293.66].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + idx * 0.085;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.14, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.17);
    });
  }

  speak(text) {
    if (this.muted || !window.speechSynthesis) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.rate = 0.96;
      utter.pitch = 1.15;
      const voices = window.speechSynthesis.getVoices();
      const preferred = voices.find(v =>
        /Samantha|Flo|Karen|Moira|Tessa|Google US English/i.test(v.name) && /^en/i.test(v.lang)
      ) || voices.find(v => /^en/i.test(v.lang));
      if (preferred) utter.voice = preferred;
      window.speechSynthesis.speak(utter);
    } catch (_) {}
  }
}

export const sound = new SoundBuddy();
