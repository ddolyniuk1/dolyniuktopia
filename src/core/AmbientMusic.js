/**
 * Procedural Web Audio Ambient Music Engine for Dolyniuktopia.
 * Generates 8 lush, calming, theme-matched ambient soundscapes completely offline
 * with dual-tap ambient echo, breathing harmonic pads, generative melodies,
 * subtle nature textures, smooth theme transitions, and automatic TTS voice ducking.
 */

export const AMBIENT_TRACKS = [
  { id: 'auto', name: 'Auto (Follows World)', emoji: '🌍' },
  { id: 'center', name: 'Starlight Plaza', emoji: '✨' },
  { id: 'physics', name: "Tinkerer's Dream", emoji: '🧩' },
  { id: 'christmas', name: 'Aurora Music Box', emoji: '❄️' },
  { id: 'hanukkah', name: 'Festival of Lights', emoji: '🕎' },
  { id: 'spooky', name: 'Cozy Spooky Waltz', emoji: '🎃' },
  { id: 'police', name: 'Midnight City Chill', emoji: '🌧️' },
  { id: 'avatar', name: 'Republic City Zen', emoji: '🌀' },
  { id: 'blocks', name: 'Sunny Playroom', emoji: '🧱' },
  { id: 'george', name: 'Tropical Breeze', emoji: '🌴' },
  { id: 'minecraft', name: 'Peaceful Overworld', emoji: '⛏️' },
  { id: 'circuit', name: 'Synth Circuit Lab', emoji: '🔌' },
  { id: 'legoland', name: 'Brick Builder Playtime', emoji: '🧱' },
  { id: 'mickey', name: 'Clubhouse Sunshine', emoji: '🐭' },
  { id: 'arcade', name: 'Neon Arcade Chiptune', emoji: '🕹️' }
];

// MIDI note to Hz helper
function mtof(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

const SOUNDSCAPES = {
  center: {
    name: 'Starlight Plaza',
    chords: [
      [48, 55, 60, 64, 67, 71], // Cmaj9
      [45, 52, 57, 60, 64, 67], // Am9
      [41, 48, 53, 57, 60, 64], // Fmaj7
      [43, 50, 55, 59, 62, 67]  // G6
    ],
    scale: [60, 62, 64, 67, 69, 71, 72, 74, 76, 79],
    stepMs: 680,
    chordBeats: 12,
    padWave: 'sine',
    padCutoff: 1100,
    melodyTimbre: 'celesta',
    melodyChance: 0.56,
    sparkleChance: 0.25,
    noiseType: 'none',
    noiseGain: 0
  },
  physics: {
    name: "Tinkerer's Dream",
    chords: [
      [41, 48, 53, 57, 60, 64], // Fmaj7
      [43, 50, 55, 57, 62, 64], // G6sus
      [40, 47, 52, 55, 59, 62], // Em7
      [45, 52, 57, 60, 64, 67]  // Am7
    ],
    scale: [60, 62, 64, 65, 67, 69, 71, 72, 74, 76],
    stepMs: 620,
    chordBeats: 12,
    padWave: 'triangle',
    padCutoff: 900,
    melodyTimbre: 'felt-piano',
    melodyChance: 0.62,
    sparkleChance: 0.22,
    noiseType: 'none',
    noiseGain: 0
  },
  christmas: {
    name: 'Aurora Music Box',
    chords: [
      [43, 50, 55, 59, 62, 66], // Gmaj7
      [40, 47, 52, 55, 59, 62], // Em7
      [48, 55, 60, 64, 67, 71], // Cmaj7
      [50, 57, 62, 66, 69, 72]  // D9
    ],
    scale: [67, 69, 71, 74, 76, 78, 79, 81, 83],
    stepMs: 580,
    chordBeats: 12,
    padWave: 'sine',
    padCutoff: 1400,
    melodyTimbre: 'musicbox',
    melodyChance: 0.65,
    sparkleChance: 0.38,
    noiseType: 'wind',
    noiseGain: 0.016
  },
  spooky: {
    name: 'Cozy Spooky Waltz',
    chords: [
      [38, 45, 50, 53, 57, 60], // Dm7
      [46, 53, 58, 62, 65, 69], // Bbmaj7
      [43, 50, 55, 58, 62, 65], // Gm7
      [45, 52, 57, 60, 64, 67]  // Am7
    ],
    scale: [57, 60, 62, 64, 65, 69, 72, 74, 76],
    stepMs: 650,
    chordBeats: 12,
    padWave: 'triangle',
    padCutoff: 850,
    melodyTimbre: 'waltz-bell',
    melodyChance: 0.58,
    sparkleChance: 0.2,
    noiseType: 'wind',
    noiseGain: 0.012
  },
  police: {
    name: 'Midnight City Chill',
    chords: [
      [46, 53, 58, 62, 65, 69], // Bbmaj7
      [43, 50, 55, 58, 62, 65], // Gm7
      [48, 55, 60, 63, 67, 70], // Cm7
      [41, 48, 53, 57, 60, 63]  // F9
    ],
    scale: [58, 60, 62, 65, 67, 70, 72, 74, 77],
    stepMs: 740,
    chordBeats: 10,
    padWave: 'sine',
    padCutoff: 950,
    melodyTimbre: 'rhodes',
    melodyChance: 0.52,
    sparkleChance: 0.16,
    noiseType: 'rain',
    noiseGain: 0.022
  },
  avatar: {
    name: 'Republic City Zen',
    chords: [
      [38, 45, 50, 57, 62, 64], // Dsus2
      [43, 50, 55, 59, 62, 67], // Gsus2
      [45, 52, 57, 64, 67, 69], // A7sus4
      [47, 54, 59, 62, 66, 69]  // Bm7
    ],
    scale: [62, 64, 67, 69, 71, 74, 76, 79, 81],
    stepMs: 720,
    chordBeats: 14,
    padWave: 'sine',
    padCutoff: 1050,
    melodyTimbre: 'kalimba',
    melodyChance: 0.54,
    sparkleChance: 0.3,
    noiseType: 'wind',
    noiseGain: 0.014
  },
  blocks: {
    name: 'Sunny Playroom',
    chords: [
      [48, 55, 60, 64, 67, 72], // C
      [41, 48, 53, 57, 60, 65], // F
      [43, 50, 55, 59, 62, 67], // G
      [45, 52, 57, 60, 64, 69]  // Am
    ],
    scale: [60, 62, 64, 67, 69, 72, 74, 76, 79],
    stepMs: 520,
    chordBeats: 12,
    padWave: 'sine',
    padCutoff: 1350,
    melodyTimbre: 'marimba',
    melodyChance: 0.66,
    sparkleChance: 0.24,
    noiseType: 'none',
    noiseGain: 0
  },
  george: {
    name: 'Tropical Breeze',
    chords: [
      [43, 50, 55, 59, 62, 67], // G
      [48, 55, 60, 64, 67, 72], // C
      [45, 52, 57, 60, 64, 69], // Am7
      [50, 57, 62, 66, 69, 72]  // D7
    ],
    scale: [62, 64, 67, 69, 71, 74, 76, 79, 81],
    stepMs: 560,
    chordBeats: 12,
    padWave: 'sine',
    padCutoff: 1300,
    melodyTimbre: 'kalimba',
    melodyChance: 0.64,
    sparkleChance: 0.26,
    noiseType: 'breeze',
    noiseGain: 0.015
  },
  hanukkah: {
    name: 'Festival of Lights',
    chords: [
      [40, 47, 52, 55, 59, 64], // Em9
      [45, 52, 57, 60, 64, 67], // Am7
      [48, 55, 60, 64, 67, 71], // Cmaj7
      [47, 54, 59, 63, 66, 71]  // B7 warm cadence
    ],
    scale: [64, 66, 67, 69, 71, 72, 74, 76, 79],
    stepMs: 600,
    chordBeats: 12,
    padWave: 'sine',
    padCutoff: 1250,
    melodyTimbre: 'celesta',
    melodyChance: 0.62,
    sparkleChance: 0.34,
    noiseType: 'wind',
    noiseGain: 0.013
  },
  minecraft: {
    name: 'Peaceful Overworld',
    chords: [
      [48, 55, 60, 64, 67, 71], // Cmaj7
      [45, 52, 57, 60, 64, 67], // Am7
      [41, 48, 53, 57, 60, 64], // Fmaj7
      [43, 50, 55, 59, 62, 67]  // G6
    ],
    scale: [60, 62, 64, 67, 69, 71, 72, 74, 76],
    stepMs: 880,
    chordBeats: 10,
    padWave: 'sine',
    padCutoff: 880,
    melodyTimbre: 'felt-piano',
    melodyChance: 0.44,
    sparkleChance: 0.14,
    noiseType: 'none',
    noiseGain: 0
  },
  circuit: {
    name: 'Synth Circuit Lab',
    chords: [
      [48, 55, 60, 64, 67, 71], // Cmaj9
      [40, 47, 52, 55, 59, 64], // Em9
      [45, 52, 57, 60, 64, 67], // Am7
      [43, 50, 55, 59, 62, 67]  // G6
    ],
    scale: [60, 62, 64, 67, 69, 72, 74, 76, 79, 81],
    stepMs: 540,
    chordBeats: 12,
    padWave: 'triangle',
    padCutoff: 1180,
    melodyTimbre: 'kalimba',
    melodyChance: 0.64,
    sparkleChance: 0.28,
    noiseType: 'none',
    noiseGain: 0
  },
  legoland: {
    name: 'Brick Builder Playtime',
    chords: [
      [48, 55, 60, 64, 67, 72], // C
      [43, 50, 55, 59, 62, 67], // G6
      [45, 52, 57, 60, 64, 69], // Am7
      [41, 48, 53, 57, 60, 64]  // Fmaj7
    ],
    scale: [60, 62, 64, 67, 69, 72, 74, 76, 79],
    stepMs: 560,
    chordBeats: 12,
    padWave: 'sine',
    padCutoff: 1320,
    melodyTimbre: 'marimba',
    melodyChance: 0.65,
    sparkleChance: 0.24,
    noiseType: 'none',
    noiseGain: 0
  },
  mickey: {
    name: 'Clubhouse Sunshine',
    chords: [
      [41, 48, 53, 57, 60, 65], // F
      [48, 55, 60, 64, 67, 72], // C
      [50, 57, 62, 65, 69, 72], // Dm7
      [43, 50, 55, 59, 62, 67]  // G6
    ],
    scale: [60, 62, 65, 67, 69, 72, 74, 77, 79],
    stepMs: 540,
    chordBeats: 12,
    padWave: 'sine',
    padCutoff: 1360,
    melodyTimbre: 'musicbox',
    melodyChance: 0.66,
    sparkleChance: 0.28,
    noiseType: 'breeze',
    noiseGain: 0.012
  },
  arcade: {
    name: 'Neon Arcade Chiptune',
    chords: [
      [45, 52, 57, 60, 64, 67], // Am7
      [41, 48, 53, 57, 60, 64], // Fmaj7
      [48, 55, 60, 64, 67, 71], // Cmaj7
      [43, 50, 55, 59, 62, 67]  // G6
    ],
    scale: [60, 62, 64, 67, 69, 72, 74, 76, 79, 81],
    stepMs: 500,
    chordBeats: 12,
    padWave: 'triangle',
    padCutoff: 1220,
    melodyTimbre: 'celesta',
    melodyChance: 0.68,
    sparkleChance: 0.3,
    noiseType: 'none',
    noiseGain: 0
  }
};

export class AmbientMusic {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.duckGain = null;
    this.dryGain = null;
    this.wetGain = null;
    this.noiseGain = null;
    this.noiseFilter = null;
    this.noiseSource = null;

    this.enabled = true;
    this.mode = 'auto'; // 'auto' or specific track id
    this.worldTheme = 'center';
    this.activeTheme = 'center';

    this.baseVolume = 0.22;
    this._ducked = false;
    this._running = false;
    this._timerId = null;
    this._stepCount = 0;
    this._chordIndex = 0;
    this._lastNoteIdx = 2;
    this._initialized = false;
  }

  attachContext(audioCtx) {
    if (!audioCtx) return;
    if (this.ctx === audioCtx && this._initialized) {
      if (this.enabled && !this._running) this.start();
      return;
    }

    this.ctx = audioCtx;
    this._setupAudioGraph();
    this._initialized = true;
    if (this.enabled) {
      this.start();
    }
  }

  _setupAudioGraph() {
    const ctx = this.ctx;

    this.masterGain = ctx.createGain();
    this.masterGain.gain.setValueAtTime(0.0001, ctx.currentTime);

    this.duckGain = ctx.createGain();
    this.duckGain.gain.setValueAtTime(1.0, ctx.currentTime);

    // Warm master lowpass filter so synth tones always feel cozy & soft
    this.warmFilter = ctx.createBiquadFilter();
    this.warmFilter.type = 'lowpass';
    this.warmFilter.frequency.setValueAtTime(3400, ctx.currentTime);
    this.warmFilter.Q.setValueAtTime(0.5, ctx.currentTime);

    this.dryGain = ctx.createGain();
    this.dryGain.gain.setValueAtTime(0.76, ctx.currentTime);

    // Dual-tap diffused ambient echo (lush reverb-like tail)
    this.wetGain = ctx.createGain();
    this.wetGain.gain.setValueAtTime(0.42, ctx.currentTime);

    const delayL = ctx.createDelay(1.5);
    delayL.delayTime.setValueAtTime(0.42, ctx.currentTime);
    const delayR = ctx.createDelay(1.5);
    delayR.delayTime.setValueAtTime(0.67, ctx.currentTime);

    const fbFilter = ctx.createBiquadFilter();
    fbFilter.type = 'lowpass';
    fbFilter.frequency.setValueAtTime(1850, ctx.currentTime);

    const fbGain = ctx.createGain();
    fbGain.gain.setValueAtTime(0.36, ctx.currentTime);

    this.warmFilter.connect(this.dryGain);
    this.dryGain.connect(this.duckGain);

    this.warmFilter.connect(delayL);
    delayL.connect(fbFilter);
    fbFilter.connect(delayR);
    delayR.connect(fbGain);
    fbGain.connect(delayL);

    delayL.connect(this.wetGain);
    delayR.connect(this.wetGain);
    this.wetGain.connect(this.duckGain);

    this.duckGain.connect(this.masterGain);
    this.masterGain.connect(ctx.destination);

    // Subtle looping pink-noise texture for gentle rain/wind/breeze layers
    this._setupNoiseLayer();
  }

  _setupNoiseLayer() {
    const ctx = this.ctx;
    const bufferSize = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    // Paul Kellet's pink noise filter for warm organic ambience
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.045;
      b6 = white * 0.115926;
    }

    this.noiseSource = ctx.createBufferSource();
    this.noiseSource.buffer = buffer;
    this.noiseSource.loop = true;

    this.noiseFilter = ctx.createBiquadFilter();
    this.noiseFilter.type = 'bandpass';
    this.noiseFilter.frequency.setValueAtTime(600, ctx.currentTime);
    this.noiseFilter.Q.setValueAtTime(0.8, ctx.currentTime);

    this.noiseGain = ctx.createGain();
    this.noiseGain.gain.setValueAtTime(0.0001, ctx.currentTime);

    this.noiseSource.connect(this.noiseFilter);
    this.noiseFilter.connect(this.noiseGain);
    this.noiseGain.connect(this.duckGain);
    this.noiseSource.start();
  }

  _resolveEffectiveTheme() {
    if (this.mode && this.mode !== 'auto' && SOUNDSCAPES[this.mode]) {
      return this.mode;
    }
    return SOUNDSCAPES[this.worldTheme] ? this.worldTheme : 'center';
  }

  getActiveTrackInfo() {
    const id = this._resolveEffectiveTheme();
    const track = AMBIENT_TRACKS.find((t) => t.id === id) || AMBIENT_TRACKS[1];
    return {
      mode: this.mode,
      activeId: id,
      name: track.name,
      emoji: track.emoji
    };
  }

  setWorldTheme(themeId) {
    const normalized = SOUNDSCAPES[themeId] ? themeId : 'center';
    if (this.worldTheme === normalized) return;
    this.worldTheme = normalized;
    this._syncThemeChange();
  }

  setMode(mode) {
    const valid = mode === 'auto' || Boolean(SOUNDSCAPES[mode]);
    this.mode = valid ? mode : 'auto';
    this._syncThemeChange();
  }

  _syncThemeChange() {
    const next = this._resolveEffectiveTheme();
    if (next === this.activeTheme) return;
    this.activeTheme = next;
    this._chordIndex = 0;
    this._stepCount = 0;
    this._updateNoiseTexture();
    if (this._running) {
      this._rescheduleLoop();
      this._triggerPadChord();
    }
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(this.enabled ? this.baseVolume : 0.0001, now, 0.18);
    if (this.enabled) {
      this.start();
    } else {
      this.stop();
    }
  }

  setDucking(isDucked) {
    this._ducked = Boolean(isDucked);
    if (!this.ctx || !this.duckGain) return;
    const now = this.ctx.currentTime;
    this.duckGain.gain.cancelScheduledValues(now);
    this.duckGain.gain.setTargetAtTime(this._ducked ? 0.28 : 1.0, now, isDucked ? 0.09 : 0.38);
  }

  start() {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(this.baseVolume, now, 0.35);

    this.activeTheme = this._resolveEffectiveTheme();
    this._updateNoiseTexture();

    if (this._running) return;
    this._running = true;
    this._stepCount = 0;
    this._triggerPadChord();
    this._rescheduleLoop();
  }

  stop() {
    this._running = false;
    if (this._timerId) {
      window.clearInterval(this._timerId);
      this._timerId = null;
    }
    if (this.ctx && this.noiseGain) {
      this.noiseGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.18);
    }
  }

  _rescheduleLoop() {
    if (this._timerId) {
      window.clearInterval(this._timerId);
      this._timerId = null;
    }
    if (!this._running) return;
    const spec = SOUNDSCAPES[this.activeTheme] || SOUNDSCAPES.center;
    this._timerId = window.setInterval(() => this._tickStep(), spec.stepMs);
  }

  _updateNoiseTexture() {
    if (!this.ctx || !this.noiseGain || !this.noiseFilter) return;
    const spec = SOUNDSCAPES[this.activeTheme] || SOUNDSCAPES.center;
    const now = this.ctx.currentTime;
    if (!this.enabled || spec.noiseType === 'none' || spec.noiseGain <= 0) {
      this.noiseGain.gain.setTargetAtTime(0.0001, now, 0.4);
      return;
    }
    if (spec.noiseType === 'rain') {
      this.noiseFilter.type = 'bandpass';
      this.noiseFilter.frequency.setTargetAtTime(1450, now, 0.4);
      this.noiseFilter.Q.setTargetAtTime(0.55, now, 0.4);
    } else if (spec.noiseType === 'breeze') {
      this.noiseFilter.type = 'lowpass';
      this.noiseFilter.frequency.setTargetAtTime(520, now, 0.4);
      this.noiseFilter.Q.setTargetAtTime(1.1, now, 0.4);
    } else {
      // wind
      this.noiseFilter.type = 'bandpass';
      this.noiseFilter.frequency.setTargetAtTime(420, now, 0.4);
      this.noiseFilter.Q.setTargetAtTime(1.4, now, 0.4);
    }
    this.noiseGain.gain.setTargetAtTime(spec.noiseGain, now, 0.6);
  }

  _tickStep() {
    if (!this._running || !this.enabled || !this.ctx || this.ctx.state !== 'running') return;
    const spec = SOUNDSCAPES[this.activeTheme] || SOUNDSCAPES.center;

    if (this._stepCount > 0 && this._stepCount % spec.chordBeats === 0) {
      this._chordIndex = (this._chordIndex + 1) % spec.chords.length;
      this._triggerPadChord();
    }

    // Gentle melodic note with stepwise organic walk
    if (Math.random() < spec.melodyChance) {
      const scale = spec.scale;
      const stepDelta = [-2, -1, -1, 0, 1, 1, 2][Math.floor(Math.random() * 7)];
      this._lastNoteIdx = Math.max(0, Math.min(scale.length - 1, this._lastNoteIdx + stepDelta));
      const midi = scale[this._lastNoteIdx];
      this._playMelodyNote(mtof(midi), spec.melodyTimbre);
    }

    // Occasional high bell sparkle or chord harmonic
    if (Math.random() < spec.sparkleChance) {
      const chord = spec.chords[this._chordIndex];
      const pick = chord[Math.floor(Math.random() * chord.length)];
      const freq = mtof(pick + 12);
      this._playSparkle(freq);
    }

    this._stepCount += 1;
  }

  _triggerPadChord() {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const spec = SOUNDSCAPES[this.activeTheme] || SOUNDSCAPES.center;
    const chord = spec.chords[this._chordIndex % spec.chords.length];
    const now = this.ctx.currentTime + 0.04;
    const totalDur = (spec.stepMs / 1000) * spec.chordBeats * 1.18;

    // Pick 4 voices from chord (root + 3 upper harmonics) for warm, uncluttered cushion
    const voices = [chord[0], chord[2], chord[3], chord[chord.length - 1]];
    voices.forEach((midi, idx) => {
      const freq = mtof(midi);
      const osc = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const env = this.ctx.createGain();

      osc.type = idx === 0 ? 'sine' : spec.padWave;
      osc2.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      osc2.frequency.setValueAtTime(freq * 1.0025, now); // lush gentle chorus detune

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(spec.padCutoff * 0.7, now);
      filter.frequency.linearRampToValueAtTime(spec.padCutoff, now + totalDur * 0.45);
      filter.frequency.linearRampToValueAtTime(spec.padCutoff * 0.65, now + totalDur);

      const peak = idx === 0 ? 0.11 : 0.065;
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(peak, now + Math.min(2.2, totalDur * 0.32));
      env.gain.setValueAtTime(peak * 0.9, now + totalDur * 0.62);
      env.gain.exponentialRampToValueAtTime(0.0001, now + totalDur);

      osc.connect(filter);
      osc2.connect(filter);
      filter.connect(env);
      env.connect(this.warmFilter);

      osc.start(now);
      osc2.start(now);
      osc.stop(now + totalDur + 0.08);
      osc2.stop(now + totalDur + 0.08);
    });
  }

  _playMelodyNote(freq, timbre = 'celesta') {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime + 0.02;
    const osc = this.ctx.createOscillator();
    const overtone = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    const overEnv = this.ctx.createGain();

    let dur = 1.6;
    let peak = 0.095;
    if (timbre === 'musicbox') {
      osc.type = 'sine';
      overtone.type = 'sine';
      overtone.frequency.setValueAtTime(freq * 3, now);
      dur = 1.9;
      peak = 0.08;
    } else if (timbre === 'felt-piano') {
      osc.type = 'triangle';
      overtone.type = 'sine';
      overtone.frequency.setValueAtTime(freq * 2, now);
      dur = 2.1;
      peak = 0.095;
    } else if (timbre === 'marimba') {
      osc.type = 'sine';
      overtone.type = 'triangle';
      overtone.frequency.setValueAtTime(freq * 4, now);
      dur = 0.72;
      peak = 0.11;
    } else if (timbre === 'kalimba') {
      osc.type = 'sine';
      overtone.type = 'sine';
      overtone.frequency.setValueAtTime(freq * 2.756, now); // resonant tine harmonic
      dur = 1.45;
      peak = 0.095;
    } else if (timbre === 'rhodes') {
      osc.type = 'sine';
      overtone.type = 'triangle';
      overtone.frequency.setValueAtTime(freq * 2, now);
      dur = 2.2;
      peak = 0.09;
    } else if (timbre === 'waltz-bell') {
      osc.type = 'triangle';
      overtone.type = 'sine';
      overtone.frequency.setValueAtTime(freq * 2, now);
      dur = 1.75;
      peak = 0.085;
    } else {
      // celesta
      osc.type = 'sine';
      overtone.type = 'triangle';
      overtone.frequency.setValueAtTime(freq * 2, now);
      dur = 1.7;
      peak = 0.09;
    }

    osc.frequency.setValueAtTime(freq, now);

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(peak, now + 0.025);
    env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    overEnv.gain.setValueAtTime(0.0001, now);
    overEnv.gain.linearRampToValueAtTime(peak * 0.25, now + 0.015);
    overEnv.gain.exponentialRampToValueAtTime(0.0001, now + dur * 0.35);

    osc.connect(env);
    overtone.connect(overEnv);
    overEnv.connect(env);
    env.connect(this.warmFilter);

    osc.start(now);
    overtone.start(now);
    osc.stop(now + dur + 0.05);
    overtone.stop(now + dur * 0.4 + 0.05);
  }

  _playSparkle(freq) {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime + 0.04;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(Math.min(2600, freq), now);
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.038, now + 0.04);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 1.8);
    osc.connect(env);
    env.connect(this.warmFilter);
    osc.start(now);
    osc.stop(now + 1.85);
  }
}
