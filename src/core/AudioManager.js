import { AmbientMusic, AMBIENT_TRACKS } from './AmbientMusic.js';

/**
 * Procedural Web Audio synthesizer + Web Speech API voice narrator + Ambient Music engine.
 * Zero external sound files needed; works offline and unlocks cleanly on first tap.
 */
export class AudioManager {
  constructor(progressStore) {
    this.progress = progressStore;
    this.ctx = null;
    this.preferredVoice = null;
    this.lastSpoken = '';
    this._speaking = false;
    this._speechMuteUntil = 0;
    this._speakTimer = null;
    this.music = new AmbientMusic();
    this.music.setEnabled(this.musicEnabled);
    this.music.setMode(this.musicTrack);
    this._initVoices();
  }

  _initVoices() {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const pickVoice = () => {
      const voices = window.speechSynthesis.getVoices() || [];
      if (!voices.length) return;
      const english = voices.filter((v) => /^en/i.test(v.lang));
      this.preferredVoice =
        english.find((v) => /google|samantha|daniel|karen|zira|natural/i.test(v.name)) ||
        english[0] ||
        voices[0];
    };
    pickVoice();
    window.speechSynthesis.onvoiceschanged = pickVoice;
  }

  unlock() {
    if (typeof window === 'undefined') return;
    if (navigator.userActivation && !navigator.userActivation.hasBeenActive) {
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (AudioCtx && !this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (this.ctx && this.music) {
      this.music.setEnabled(this.musicEnabled);
      this.music.setMode(this.musicTrack);
      this.music.attachContext(this.ctx);
    }
  }

  get sfxEnabled() {
    return this.progress ? this.progress.get('sfxEnabled', true) : true;
  }

  get voiceEnabled() {
    return this.progress ? this.progress.get('voiceEnabled', true) : true;
  }

  get musicEnabled() {
    return this.progress ? this.progress.get('musicEnabled', true) : true;
  }

  get musicTrack() {
    return this.progress ? this.progress.get('musicTrack', 'auto') : 'auto';
  }

  setMusicEnabled(enabled) {
    if (this.progress) this.progress.set('musicEnabled', Boolean(enabled));
    this.unlock();
    this.music.setEnabled(Boolean(enabled));
  }

  setMusicTrack(trackId) {
    if (this.progress) this.progress.set('musicTrack', trackId || 'auto');
    this.unlock();
    this.music.setMode(trackId || 'auto');
  }

  cycleMusicTrack() {
    const idx = AMBIENT_TRACKS.findIndex((t) => t.id === this.musicTrack);
    const next = AMBIENT_TRACKS[(idx + 1) % AMBIENT_TRACKS.length];
    this.setMusicTrack(next.id);
    if (!this.musicEnabled) {
      this.setMusicEnabled(true);
    }
    return next;
  }

  setAmbientTheme(themeId) {
    if (this.music) {
      this.music.setWorldTheme(themeId);
    }
  }

  getAmbientInfo() {
    return this.music ? this.music.getActiveTrackInfo() : { mode: 'auto', activeId: 'center', name: 'Starlight Plaza', emoji: '✨' };
  }

  isSpeakingNow() {
    return this._speaking || performance.now() < this._speechMuteUntil;
  }

  speak(text, { interrupt = true, rate = 0.92, pitch = 1.12 } = {}) {
    if (!text) return;
    this.lastSpoken = text;
    if (!this.voiceEnabled) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      const synth = window.speechSynthesis;
      if (interrupt) {
        synth.cancel();
      }
      const estimatedMs = Math.min(8000, Math.max(900, text.length * 68));
      this._speaking = true;
      this._speechMuteUntil = performance.now() + estimatedMs + 450;
      if (this.music) this.music.setDucking(true);
      if (this._speakTimer) window.clearTimeout(this._speakTimer);
      this._speakTimer = window.setTimeout(() => {
        this._speaking = false;
        if (this.music) this.music.setDucking(false);
      }, estimatedMs);

      const utter = new SpeechSynthesisUtterance(text);
      if (this.preferredVoice) utter.voice = this.preferredVoice;
      utter.rate = rate;
      utter.pitch = pitch;
      utter.volume = 1;
      utter.onend = () => {
        this._speaking = false;
        this._speechMuteUntil = performance.now() + 450;
        if (this.music) this.music.setDucking(false);
      };
      utter.onerror = () => {
        this._speaking = false;
        this._speechMuteUntil = performance.now() + 250;
        if (this.music) this.music.setDucking(false);
      };
      synth.speak(utter);
    } catch {
      this._speaking = false;
      if (this.music) this.music.setDucking(false);
      // Ignore speech errors in restricted environments
    }
  }

  repeatLast() {
    if (this.lastSpoken) {
      this.speak(this.lastSpoken, { interrupt: true });
    }
  }

  stopSpeech() {
    this._speaking = false;
    this._speechMuteUntil = 0;
    if (this.music) this.music.setDucking(false);
    if (this._speakTimer) {
      window.clearTimeout(this._speakTimer);
      this._speakTimer = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
    }
  }

  _playTone(freq, { duration = 0.16, type = 'sine', gain = 0.22, delay = 0, slideTo = null } = {}) {
    if (!this.sfxEnabled) return;
    this.unlock();
    if (!this.ctx) return;

    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
    }

    env.gain.setValueAtTime(0.001, now);
    env.gain.exponentialRampToValueAtTime(gain, now + 0.015);
    env.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(env);
    env.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playClick() {
    this._playTone(540, { duration: 0.07, type: 'triangle', gain: 0.16, slideTo: 720 });
  }

  playXylophone(index = 0) {
    const scale = [523.25, 587.33, 659.25, 698.46, 783.99, 880.0, 987.77, 1046.5];
    const freq = scale[((index % scale.length) + scale.length) % scale.length];
    this._playTone(freq, { duration: 0.28, type: 'sine', gain: 0.24 });
    this._playTone(freq * 2, { duration: 0.14, type: 'triangle', gain: 0.09 });
  }

  playMetalBend() {
    // Metallic clang + earth/seismic thump
    this._playTone(95, { duration: 0.28, type: 'triangle', gain: 0.3, slideTo: 52 });
    this._playTone(620, { duration: 0.35, type: 'square', gain: 0.08, slideTo: 580 });
    this._playTone(930, { duration: 0.26, type: 'sine', gain: 0.12, delay: 0.03 });
  }

  playSirenChirp() {
    // Cheerful cartoon police cruiser chirp
    this._playTone(660, { duration: 0.13, type: 'triangle', gain: 0.18, slideTo: 880 });
    this._playTone(880, { duration: 0.14, type: 'triangle', gain: 0.18, delay: 0.13, slideTo: 660 });
  }

  playSlimePop() {
    this._playTone(240, { duration: 0.14, type: 'sine', gain: 0.24, slideTo: 690 });
    this._playTone(480, { duration: 0.09, type: 'sine', gain: 0.12, delay: 0.07, slideTo: 920 });
  }

  playElementWhoosh(element = 'air') {
    if (element === 'fire') {
      this._playTone(320, { duration: 0.22, type: 'sawtooth', gain: 0.09, slideTo: 680 });
    } else if (element === 'water') {
      this._playTone(440, { duration: 0.2, type: 'sine', gain: 0.2, slideTo: 660 });
      this._playTone(660, { duration: 0.18, type: 'sine', gain: 0.14, delay: 0.08, slideTo: 880 });
    } else if (element === 'earth') {
      this._playTone(110, { duration: 0.24, type: 'triangle', gain: 0.3, slideTo: 60 });
    } else {
      this._playTone(500, { duration: 0.26, type: 'sine', gain: 0.16, slideTo: 980 });
    }
  }

  playSuccess() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, idx) => {
      this._playTone(f, { duration: 0.2, type: 'triangle', gain: 0.2, delay: idx * 0.08 });
    });
  }

  playVictory() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5, 1318.5];
    notes.forEach((f, idx) => {
      this._playTone(f, {
        duration: idx === notes.length - 1 ? 0.48 : 0.16,
        type: 'triangle',
        gain: 0.22,
        delay: idx * 0.095
      });
    });
  }

  playWrong() {
    // Gentle funny boing — never harsh or alarming
    this._playTone(280, { duration: 0.18, type: 'sine', gain: 0.18, slideTo: 185 });
  }

  playHolidayChime() {
    const bells = [783.99, 987.77, 1174.66, 1567.98];
    bells.forEach((f, idx) => {
      this._playTone(f, { duration: 0.22, type: 'sine', gain: 0.15, delay: idx * 0.065 });
    });
  }

  playSnowSplat() {
    this._playTone(210, { duration: 0.12, type: 'triangle', gain: 0.2, slideTo: 90 });
    this._playTone(420, { duration: 0.08, type: 'sine', gain: 0.12, delay: 0.03, slideTo: 650 });
  }

  playWoodHit(intensity = 0.6) {
    const g = Math.min(0.28, Math.max(0.05, intensity * 0.22));
    this._playTone(190 + Math.random() * 55, { duration: 0.09, type: 'triangle', gain: g, slideTo: 95 });
    this._playTone(390 + Math.random() * 80, { duration: 0.05, type: 'sine', gain: g * 0.45, slideTo: 220 });
  }

  playGlassBreak() {
    const freqs = [1180, 1520, 1980, 2460];
    freqs.forEach((f, idx) => {
      this._playTone(f + Math.random() * 160, { duration: 0.11, type: 'sine', gain: 0.11, delay: idx * 0.022, slideTo: f * 0.72 });
    });
  }

  playStoneThud(intensity = 0.7) {
    const g = Math.min(0.32, Math.max(0.06, intensity * 0.26));
    this._playTone(105, { duration: 0.16, type: 'triangle', gain: g, slideTo: 48 });
    this._playTone(72, { duration: 0.18, type: 'sine', gain: g * 0.8, slideTo: 38 });
  }

  playBoing() {
    this._playTone(220, { duration: 0.24, type: 'sine', gain: 0.24, slideTo: 580 });
    this._playTone(340, { duration: 0.16, type: 'triangle', gain: 0.12, delay: 0.04, slideTo: 720 });
  }

  playLaunchWhoosh() {
    this._playTone(260, { duration: 0.26, type: 'sine', gain: 0.2, slideTo: 740 });
    this._playTone(420, { duration: 0.18, type: 'triangle', gain: 0.12, delay: 0.05, slideTo: 920 });
  }

  playExplosion() {
    this._playTone(140, { duration: 0.42, type: 'sawtooth', gain: 0.22, slideTo: 36 });
    this._playTone(95, { duration: 0.48, type: 'triangle', gain: 0.28, slideTo: 28 });
    this._playTone(320, { duration: 0.18, type: 'square', gain: 0.1, delay: 0.02, slideTo: 70 });
  }

  playPopTarget() {
    this._playTone(380, { duration: 0.12, type: 'sine', gain: 0.24, slideTo: 860 });
    this._playTone(760, { duration: 0.14, type: 'triangle', gain: 0.16, delay: 0.06, slideTo: 1240 });
  }

  playDrawDrop() {
    this._playTone(320, { duration: 0.1, type: 'sine', gain: 0.16, slideTo: 460 });
  }

  playBrickSnap() {
    this._playTone(340, { duration: 0.05, type: 'square', gain: 0.11, slideTo: 520 });
    this._playTone(760, { duration: 0.07, type: 'triangle', gain: 0.16, delay: 0.035, slideTo: 980 });
  }

  playLaserPew() {
    this._playTone(960, { duration: 0.14, type: 'sawtooth', gain: 0.11, slideTo: 240 });
  }

  playArcadeChomp() {
    this._playTone(440, { duration: 0.07, type: 'triangle', gain: 0.16, slideTo: 620 });
    this._playTone(620, { duration: 0.07, type: 'triangle', gain: 0.14, delay: 0.06, slideTo: 360 });
  }

  playHop() {
    this._playTone(280, { duration: 0.13, type: 'triangle', gain: 0.18, slideTo: 640 });
  }
}
