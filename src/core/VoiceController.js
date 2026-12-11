const SMALL_NUMS = {
  zero: 0, oh: 0,
  one: 1, won: 1,
  two: 2, to: 2, too: 2,
  three: 3, tree: 3, free: 3,
  four: 4, for: 4, fore: 4,
  five: 5,
  six: 6, sex: 6, sicks: 6,
  seven: 7,
  eight: 8, ate: 8,
  nine: 9, nein: 9,
  ten: 10,
  eleven: 11,
  twelve: 12,
  thirteen: 13,
  fourteen: 14,
  fifteen: 15,
  sixteen: 16,
  seventeen: 17,
  eighteen: 18,
  nineteen: 19
};

const TENS_NUMS = {
  twenty: 20,
  thirty: 30,
  forty: 40,
  fourty: 40,
  fifty: 50,
  sixty: 60,
  seventy: 70,
  eighty: 80,
  ninety: 90
};

const LETTER_ALIASES = {
  A: ['a', 'ay', 'eh', 'hey'],
  B: ['b', 'be', 'bee'],
  C: ['c', 'see', 'sea', 'si'],
  D: ['d', 'dee'],
  E: ['e', 'ee'],
  F: ['f', 'ef', 'eff'],
  G: ['g', 'gee', 'ji'],
  H: ['h', 'aitch', 'ach', 'etch'],
  I: ['i', 'eye', 'aye'],
  J: ['j', 'jay'],
  K: ['k', 'kay', 'okay'],
  L: ['l', 'el', 'ell'],
  M: ['m', 'em'],
  N: ['n', 'en'],
  O: ['o', 'oh', 'owe'],
  P: ['p', 'pe', 'pea', 'pee'],
  Q: ['q', 'cue', 'queue', 'kew'],
  R: ['r', 'are', 'ar'],
  S: ['s', 'es', 'ess'],
  T: ['t', 'tea', 'tee', 'ti'],
  U: ['u', 'you', 'ewe', 'ew'],
  V: ['v', 'vee'],
  W: ['w', 'double u', 'double you', 'doubleu', 'doubleyou'],
  X: ['x', 'ex', 'eggs'],
  Y: ['y', 'why', 'wai'],
  Z: ['z', 'zee', 'zed'],
  SH: ['sh', 'shh', 's h', 'shush'],
  CH: ['ch', 'c h', 'chuh'],
  TH: ['th', 't h', 'thuh'],
  ST: ['st', 's t'],
  TR: ['tr', 't r'],
  FR: ['fr', 'f r'],
  BL: ['bl', 'b l'],
  OO: ['oo', 'ooh', 'o o'],
  EE: ['ee', 'e e'],
  AR: ['ar', 'a r'],
  CK: ['ck', 'c k']
};

const ORDINAL_INDEX = {
  first: 0, '1st': 0,
  second: 1, '2nd': 1,
  third: 2, '3rd': 2,
  fourth: 3, '4th': 3, forth: 3,
  fifth: 4, '5th': 4
};

const ISLAND_KEYWORDS = [
  { id: 'christmas', words: ['christmas', 'winter', 'snow', 'santa', 'gingerbread', 'cocoa', 'snowman', 'holiday'] },
  { id: 'hanukkah', words: ['hanukkah', 'hannukah', 'chanukah', 'menorah', 'dreidel', 'gelt', 'festival of lights'] },
  { id: 'george', words: ['george', 'curious george', 'monkey', 'banana', 'bananas', 'jungle', 'market'] },
  { id: 'blocks', words: ['numberblocks', 'number blocks', 'alphablocks', 'alpha blocks', 'blocks'] },
  { id: 'spooky', words: ['spooky', 'halloween', 'skeleton', 'skeletons', 'ghost', 'pumpkin', 'goosebumps', 'monster'] },
  { id: 'police', words: ['police', 'cruiser', 'cop', 'siren', 'patrol'] },
  { id: 'avatar', words: ['republic city', 'republic', 'avatar', 'korra', 'aang', 'airbender', 'waterbender', 'earthbender', 'firebender', 'metal', 'metalbender', 'element', 'elements', 'spirit portal', 'bison', 'appa', 'toph'] },
  { id: 'physics', words: ['physics', 'puzzle', 'puzzles', 'slingshot', 'angry birds', 'draw', 'marble', 'balance', 'shapes', 'workshop'] },
  { id: 'minecraft', words: ['minecraft', 'minecraft town', 'voxel', 'craft', 'builder', 'building', 'sheep', 'villager'] },
  { id: 'circuit', words: ['circuit', 'code', 'coding', 'tron', 'robot', 'wire', 'pcb'] },
  { id: 'legoland', words: ['legoland', 'lego land', 'lego', 'brick', 'bricks'] },
  { id: 'mickey', words: ['mickey', 'mickey mouse', 'clubhouse', 'toodles', 'minnie', 'donald', 'goofy'] },
  { id: 'arcade', words: ['arcade', 'retro', 'retro arcade', 'pac', 'pacman', 'invaders', 'frogger', 'tetris', 'snake'] },
  { id: 'center', words: ['plaza', 'center', 'middle', 'dolyniuktopia', 'hub', 'start'] }
];

const FILLER_REGEX = /\b(the|a|an|is|it|its|that|this|please|pick|choose|select|click|tap|press|throw|letter|number|word|answer|option|button|cents|cent|oclock|o clock)\b/g;

function cleanText(raw = '') {
  return String(raw)
    .toLowerCase()
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, ' ')
    .replace(/['’]/g, '')
    .replace(/o\s+clock/g, 'oclock')
    .replace(/[^a-z0-9:<>=\-\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseSpokenNumber(cleanStr, allowHomophones = true) {
  // Check explicit digit runs first
  const digitMatch = cleanStr.match(/\b(\d{1,3})\b/);
  if (digitMatch) return Number(digitMatch[1]);

  const tokens = cleanStr.split(/\s+/).filter(Boolean);
  for (let i = 0; i < tokens.length; i++) {
    const w = tokens[i];
    if (w in TENS_NUMS) {
      const base = TENS_NUMS[w];
      const next = tokens[i + 1];
      if (next && next in SMALL_NUMS && SMALL_NUMS[next] >= 1 && SMALL_NUMS[next] <= 9) {
        return base + SMALL_NUMS[next];
      }
      return base;
    }
    if (w in SMALL_NUMS) {
      if (!allowHomophones && ['won', 'to', 'too', 'tree', 'free', 'for', 'fore', 'ate', 'oh', 'sex', 'nein'].includes(w)) {
        continue;
      }
      return SMALL_NUMS[w];
    }
  }
  return null;
}

function parseSpokenTime(cleanStr) {
  // Direct HH:MM format from SpeechRecognition (e.g., "7:30", "12:15")
  const colon = cleanStr.match(/\b(1[0-2]|0?[1-9]):([0-5]\d)\b/);
  if (colon) {
    return `${Number(colon[1])}:${colon[2]}`;
  }

  // "half past 7" -> "7:30", "quarter past 6" -> "6:15", "quarter to 3" -> "2:45"
  const halfMatch = cleanStr.match(/half\s+past\s+([a-z0-9]+)/);
  if (halfMatch) {
    const h = parseSpokenNumber(halfMatch[1], true);
    if (h >= 1 && h <= 12) return `${h}:30`;
  }
  const qPastMatch = cleanStr.match(/quarter\s+past\s+([a-z0-9]+)/);
  if (qPastMatch) {
    const h = parseSpokenNumber(qPastMatch[1], true);
    if (h >= 1 && h <= 12) return `${h}:15`;
  }
  const qToMatch = cleanStr.match(/quarter\s+(?:to|till|before)\s+([a-z0-9]+)/);
  if (qToMatch) {
    const h = parseSpokenNumber(qToMatch[1], true);
    if (h >= 1 && h <= 12) {
      const prev = h === 1 ? 12 : h - 1;
      return `${prev}:45`;
    }
  }

  // Pair of numbers like "seven thirty" / "twelve fifteen" / "six forty five" / "ten oclock"
  const oclockMatch = cleanStr.match(/\b([a-z0-9]+)\s+oclock\b/);
  if (oclockMatch) {
    const h = parseSpokenNumber(oclockMatch[1], true);
    if (h >= 1 && h <= 12) return `${h}:00`;
  }

  // Extract words after removing non-number words
  const tokens = cleanStr.split(/\s+/);
  const nums = [];
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (/^\d{1,2}$/.test(t)) {
      nums.push(Number(t));
    } else if (t in TENS_NUMS) {
      const nxt = tokens[i + 1];
      if (nxt && nxt in SMALL_NUMS && SMALL_NUMS[nxt] >= 1 && SMALL_NUMS[nxt] <= 9) {
        nums.push(TENS_NUMS[t] + SMALL_NUMS[nxt]);
        i += 1;
      } else {
        nums.push(TENS_NUMS[t]);
      }
    } else if (t in SMALL_NUMS) {
      nums.push(SMALL_NUMS[t]);
    }
  }
  if (nums.length >= 2 && nums[0] >= 1 && nums[0] <= 12 && nums[1] >= 0 && nums[1] < 60) {
    return `${nums[0]}:${String(nums[1]).padStart(2, '0')}`;
  }
  if (nums.length === 1 && nums[0] >= 1 && nums[0] <= 12) {
    return `${nums[0]}:00`;
  }
  return null;
}

/**
 * Kid-friendly continuous voice command controller powered by the Web Speech API
 * (`SpeechRecognition` / `webkitSpeechRecognition`).
 * Coordinates with `AudioManager` so speaker output does not self-trigger answers.
 */
export class VoiceController {
  constructor({ audio, registry, hubWorld, hubOverlay, hud, getActiveGame, launchGame, goHome }) {
    this.audio = audio;
    this.registry = registry;
    this.hubWorld = hubWorld;
    this.hubOverlay = hubOverlay;
    this.hud = hud;
    this.getActiveGame = getActiveGame;
    this.launchGame = launchGame;
    this.goHome = goHome;

    this.SpeechRecognition =
      typeof window !== 'undefined'
        ? window.SpeechRecognition || window.webkitSpeechRecognition || null
        : null;

    this.enabled = false;
    this.statusText = 'Voice Off';
    this.lastTranscript = '';
    this.lastActionFeedback = '';
    this.recognition = null;
    this._manualStop = false;
    this._restartTimer = null;
    this._feedbackTimer = null;
    this._lastTriggerAt = 0;
    this._lastTriggerSig = '';
    this._listeners = new Set();

    // Local WASM Speech-to-Text state for browsers without native SpeechRecognition (e.g. Firefox)
    this.canUseMicFallback = Boolean(
      typeof navigator !== 'undefined' &&
      navigator.mediaDevices?.getUserMedia &&
      typeof Worker !== 'undefined' &&
      (window.AudioContext || window.webkitAudioContext)
    );
    this._worker = null;
    this._workerReady = false;
    this._workerBusy = false;
    this._workerReqId = 0;
    this._mediaStream = null;
    this._audioCtx = null;
    this._scriptProc = null;
    this._muteGain = null;
  }

  getEngineMode() {
    if (this.SpeechRecognition) return 'native';
    if (this.canUseMicFallback) return 'local-ai';
    return 'unsupported';
  }

  isSupported() {
    return Boolean(this.SpeechRecognition || this.canUseMicFallback);
  }

  subscribe(cb) {
    this._listeners.add(cb);
    cb(this.getState());
    return () => this._listeners.delete(cb);
  }

  getState() {
    return {
      enabled: this.enabled,
      supported: this.isSupported(),
      mode: this.getEngineMode(),
      statusText: this.statusText,
      lastTranscript: this.lastTranscript,
      lastActionFeedback: this.lastActionFeedback
    };
  }

  _notify() {
    const state = this.getState();
    for (const cb of this._listeners) cb(state);
  }

  _setFeedback(transcript, actionMsg = '', autoClearMs = 2400) {
    this.lastTranscript = transcript;
    this.lastActionFeedback = actionMsg;
    this._notify();
    if (this._feedbackTimer) window.clearTimeout(this._feedbackTimer);
    if (autoClearMs > 0) {
      this._feedbackTimer = window.setTimeout(() => {
        this.lastTranscript = '';
        this.lastActionFeedback = '';
        this._notify();
      }, autoClearMs);
    }
  }

  toggle() {
    if (this.enabled) {
      this.stop();
    } else {
      this.start();
    }
  }

  start() {
    if (!this.isSupported()) {
      this.statusText = 'Unsupported';
      this._setFeedback('', '🎤 Microphone speech is not supported in this browser!');
      this.audio.speak('Microphone speech is not supported in this browser!', { interrupt: true });
      return false;
    }
    if (typeof window !== 'undefined' && !window.isSecureContext && window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') {
      this.statusText = 'Needs HTTPS/localhost';
      this._setFeedback('', '🎤 Open localhost or HTTPS for mic access!');
      this.audio.speak('Open on localhost or HTTPS to use the microphone!', { interrupt: true });
      return false;
    }

    if (this.enabled) return true;
    this._manualStop = false;
    this.enabled = true;

    if (this.SpeechRecognition) {
      this.statusText = 'Listening...';
      this._notify();
      this._createAndStartRecognition();
      this._setFeedback('', '🎤 Listening! Say a number, letter, island, or "play"!');
    } else {
      this._startLocalSpeechAI();
    }
    return true;
  }

  stop(reason = 'Voice Off') {
    this._manualStop = true;
    this.enabled = false;
    this.statusText = reason;
    if (this._restartTimer) {
      window.clearTimeout(this._restartTimer);
      this._restartTimer = null;
    }
    if (this.recognition) {
      try {
        this.recognition.abort();
      } catch {
        // Ignore
      }
      this.recognition = null;
    }
    this._teardownLocalAudioPipeline();
    this._notify();
  }

  _ensureSpeechWorker() {
    if (this._worker) return this._worker;
    const worker = new Worker(new URL('./speechWorker.js', import.meta.url), { type: 'module' });
    worker.onmessage = (event) => {
      const msg = event.data || {};
      if (msg.type === 'progress') {
        if (this.enabled && !this._workerReady) {
          this.statusText = `Loading ${msg.progress}%`;
          this._setFeedback('', `🎤 Loading Firefox Voice AI (${msg.progress}%)…`, 0);
        }
      } else if (msg.type === 'ready') {
        this._workerReady = true;
        if (this.enabled) {
          this.statusText = 'Listening...';
          this._setFeedback('', '🎤 Voice AI Ready! Say a number, letter, island, or "play"!');
        }
      } else if (msg.type === 'transcript') {
        this._workerBusy = false;
        if (!this.enabled) return;
        const text = (msg.text || '').trim();
        if (!text) {
          this._setFeedback('', '🎤 Didn’t catch that — try again!');
          return;
        }
        const matched = this.processTranscript(text, { isFinal: true, fromMic: true });
        if (!matched) {
          this._setFeedback(text, '');
        }
      } else if (msg.type === 'error') {
        this._workerBusy = false;
        if (this.enabled && !this._workerReady) {
          this.stop('AI Load Failed');
          this._setFeedback('', `🎤 Voice AI could not load (${msg.error || 'network error'}).`);
        }
      }
    };
    worker.onerror = (err) => {
      this._workerBusy = false;
      if (this.enabled && !this._workerReady) {
        this.stop('AI Worker Error');
        this._setFeedback('', `🎤 Voice AI worker error: ${err?.message || 'failed'}`);
      }
    };
    this._worker = worker;
    worker.postMessage({ type: 'init' });
    return worker;
  }

  async _startLocalSpeechAI() {
    this.statusText = this._workerReady ? 'Listening...' : 'Loading AI...';
    this._setFeedback('', this._workerReady ? '🎤 Starting microphone…' : '🎤 Starting Firefox Voice AI (first load ~27MB)…', 0);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: false,
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          channelCount: 1
        }
      });
      if (!this.enabled || this._manualStop) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      this._mediaStream = stream;
      this._ensureSpeechWorker();
      this._attachLocalAudioPipeline(stream);
      if (this._workerReady) {
        this.statusText = 'Listening...';
        this._setFeedback('', '🎤 Listening! Speak aloud to play!');
      }
    } catch (err) {
      this.stop('Mic Blocked');
      this._setFeedback('', `🎤 Microphone access blocked or missing (${err?.name || 'Error'}).`);
    }
  }

  _resampleTo16k(samples, srcRate) {
    if (srcRate === 16000) return samples;
    const ratio = srcRate / 16000;
    const outLen = Math.max(1, Math.round(samples.length / ratio));
    const out = new Float32Array(outLen);
    for (let i = 0; i < outLen; i++) {
      const pos = i * ratio;
      const idx = Math.floor(pos);
      const frac = pos - idx;
      const s0 = samples[idx] || 0;
      const s1 = samples[Math.min(idx + 1, samples.length - 1)] || s0;
      out[i] = s0 + (s1 - s0) * frac;
    }
    return out;
  }

  _attachLocalAudioPipeline(stream) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    const ctx = new AudioCtx();
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    const source = ctx.createMediaStreamSource(stream);
    const proc = ctx.createScriptProcessor(2048, 1, 1);
    const muteGain = ctx.createGain();
    muteGain.gain.value = 0;

    const chunkMs = (2048 / ctx.sampleRate) * 1000;
    const preRoll = [];
    const maxPreRoll = Math.max(4, Math.round(320 / chunkMs));
    let speechChunks = [];
    let inSpeech = false;
    let silenceMs = 0;
    let utteranceMs = 0;
    let noiseFloor = 0.008;

    proc.onaudioprocess = (ev) => {
      if (!this.enabled || !this._workerReady) return;
      if (this.audio && this.audio.isSpeakingNow()) {
        inSpeech = false;
        speechChunks = [];
        silenceMs = 0;
        utteranceMs = 0;
        return;
      }

      const input = ev.inputBuffer.getChannelData(0);
      let sumSq = 0;
      let peak = 0;
      for (let i = 0; i < input.length; i++) {
        const v = input[i];
        sumSq += v * v;
        const av = v < 0 ? -v : v;
        if (av > peak) peak = av;
      }
      const rms = Math.sqrt(sumSq / input.length);
      const copy = new Float32Array(input);

      if (!inSpeech) {
        noiseFloor = noiseFloor * 0.96 + Math.min(rms, 0.04) * 0.04;
        preRoll.push(copy);
        if (preRoll.length > maxPreRoll) preRoll.shift();

        const triggerThreshold = Math.max(0.015, noiseFloor * 2.8);
        if (rms > triggerThreshold && peak > 0.03) {
          inSpeech = true;
          speechChunks = [...preRoll];
          preRoll.length = 0;
          silenceMs = 0;
          utteranceMs = speechChunks.length * chunkMs;
          this._setFeedback('', '🎤 Hearing you…', 0);
        }
      } else {
        speechChunks.push(copy);
        utteranceMs += chunkMs;

        const silenceThreshold = Math.max(0.011, noiseFloor * 2.0);
        if (rms < silenceThreshold) {
          silenceMs += chunkMs;
        } else {
          silenceMs = 0;
        }

        if (silenceMs >= 460 || utteranceMs >= 4000) {
          const totalSamples = speechChunks.reduce((acc, c) => acc + c.length, 0);
          const merged = new Float32Array(totalSamples);
          let off = 0;
          for (const c of speechChunks) {
            merged.set(c, off);
            off += c.length;
          }
          const pcm16k = this._resampleTo16k(merged, ctx.sampleRate);

          inSpeech = false;
          speechChunks = [];
          silenceMs = 0;
          utteranceMs = 0;

          if (pcm16k.length >= 2400 && !this._workerBusy && this._worker) {
            this._workerBusy = true;
            this._setFeedback('', '🎤 Thinking…', 0);
            this._worker.postMessage(
              { type: 'transcribe', id: ++this._workerReqId, audio: pcm16k },
              [pcm16k.buffer]
            );
          }
        }
      }
    };

    source.connect(proc);
    proc.connect(muteGain);
    muteGain.connect(ctx.destination);

    this._audioCtx = ctx;
    this._scriptProc = proc;
    this._muteGain = muteGain;
  }

  _teardownLocalAudioPipeline() {
    this._workerBusy = false;
    if (this._scriptProc) {
      try {
        this._scriptProc.onaudioprocess = null;
        this._scriptProc.disconnect();
      } catch {
        // Ignore
      }
      this._scriptProc = null;
    }
    if (this._muteGain) {
      try {
        this._muteGain.disconnect();
      } catch {
        // Ignore
      }
      this._muteGain = null;
    }
    if (this._audioCtx) {
      try {
        this._audioCtx.close();
      } catch {
        // Ignore
      }
      this._audioCtx = null;
    }
    if (this._mediaStream) {
      try {
        this._mediaStream.getTracks().forEach((t) => t.stop());
      } catch {
        // Ignore
      }
      this._mediaStream = null;
    }
  }

  _createAndStartRecognition() {
    if (!this.enabled || !this.SpeechRecognition) return;
    if (this.recognition) {
      try {
        this.recognition.onresult = null;
        this.recognition.onend = null;
        this.recognition.onerror = null;
        this.recognition.abort();
      } catch {
        // Ignore
      }
    }

    const rec = new this.SpeechRecognition();
    rec.lang = 'en-US';
    rec.continuous = true;
    rec.interimResults = true;
    rec.maxAlternatives = 3;

    rec.onresult = (event) => {
      if (!this.enabled) return;
      if (this.audio && this.audio.isSpeakingNow()) {
        // Skip computer TTS echo coming through speakers
        return;
      }
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        const alternatives = [];
        for (let a = 0; a < result.length; a++) {
          if (result[a]?.transcript) alternatives.push(result[a].transcript);
        }
        if (!alternatives.length) continue;

        let acted = false;
        for (const alt of alternatives) {
          if (this.processTranscript(alt, { isFinal: result.isFinal, fromMic: true })) {
            acted = true;
            break;
          }
        }
        if (!acted && result.isFinal) {
          this._setFeedback(alternatives[0].trim(), '');
        }
      }
    };

    rec.onerror = (ev) => {
      if (!this.enabled) return;
      if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed' || ev.error === 'audio-capture') {
        this.stop('Mic Blocked');
        this._setFeedback('', '🎤 Please allow microphone access in your browser!');
      }
    };

    rec.onend = () => {
      if (this.enabled && !this._manualStop) {
        if (this._restartTimer) window.clearTimeout(this._restartTimer);
        this._restartTimer = window.setTimeout(() => {
          if (this.enabled && !this._manualStop) {
            this._createAndStartRecognition();
          }
        }, 250);
      }
    };

    this.recognition = rec;
    try {
      rec.start();
    } catch {
      // Handle rapid restart gracefully
    }
  }

  _canFire(sig) {
    const now = performance.now();
    if (sig === this._lastTriggerSig && now - this._lastTriggerAt < 750) return false;
    if (now - this._lastTriggerAt < 40) return false;
    this._lastTriggerSig = sig;
    this._lastTriggerAt = now;
    return true;
  }

  /**
   * Parse and execute a spoken phrase cleanly in either Active Game or Hub World.
   * Returns `true` if a command or choice matched and executed.
   */
  processTranscript(rawTranscript, { isFinal = true, fromMic = false } = {}) {
    const clean = cleanText(rawTranscript);
    if (!clean) return false;
    if (fromMic && this.audio && this.audio.isSpeakingNow()) return false;

    const activeGame = this.getActiveGame ? this.getActiveGame() : null;
    if (activeGame) {
      return this._handleInGameTranscript(clean, rawTranscript.trim(), { isFinal, activeGame });
    }
    return this._handleHubTranscript(clean, rawTranscript.trim(), { isFinal });
  }

  _handleInGameTranscript(clean, rawDisplay, { isFinal }) {
    if (/\b(stop listening|voice off|turn off mic|mute mic)\b/.test(clean)) {
      if (!this._canFire('mic-off')) return false;
      this.stop();
      return true;
    }

    if (/\b(hear again|repeat|say again|what did you say)\b/.test(clean)) {
      if (!this._canFire('repeat')) return false;
      this.audio.repeatLast();
      this._setFeedback(rawDisplay, '🔊 Repeating prompt');
      return true;
    }

    if (/\b(go home|back to games|exit game|quit game|leave game|hub|main menu)\b/.test(clean)) {
      if (!this._canFire('home')) return false;
      this.audio.stopSpeech();
      this.hud.hideVictoryModal();
      this.goHome();
      this._setFeedback(rawDisplay, '🏠 Back to Dolyniuktopia!');
      return true;
    }

    if (this.hud.isVictoryOpen()) {
      if (/\b(play again|again|one more)\b/.test(clean)) {
        if (!this._canFire('play-again')) return false;
        this.hud.triggerPlayAgain();
        this._setFeedback(rawDisplay, '🔄 Playing again!');
        return true;
      }
      if (/\b(more games|home|games)\b/.test(clean)) {
        if (!this._canFire('more-games')) return false;
        this.hud.triggerGoHome();
        this._setFeedback(rawDisplay, '🏠 Back to games!');
        return true;
      }
    }

    const choices = this.hud.getChoices();
    if (!choices || !choices.length) return false;

    const matchIdx = this._matchChoiceIndex(clean, choices, { isFinal });
    if (matchIdx >= 0) {
      const choice = choices[matchIdx];
      const sig = `choice:${matchIdx}:${choice.label}`;
      if (!this._canFire(sig)) return false;

      this.hud.highlightChoice(matchIdx);
      this._setFeedback(rawDisplay, `✓ Selected ${choice.label}`);
      choice.onClick();
      return true;
    }

    return false;
  }

  _matchChoiceIndex(clean, choices, { isFinal }) {
    const stripped = clean.replace(FILLER_REGEX, ' ').replace(/\s+/g, ' ').trim() || clean;
    const words = stripped.split(/\s+/).filter(Boolean);

    // 1. Ordinal / "option N" / "choice N" commands (only exact when spoken clearly)
    if (words.length <= 2) {
      for (const w of words) {
        if (w in ORDINAL_INDEX && ORDINAL_INDEX[w] < choices.length) {
          return ORDINAL_INDEX[w];
        }
      }
    }
    const optNum = clean.match(/\b(?:option|choice|button)\s+(\w+)\b/);
    if (optNum) {
      const n = parseSpokenNumber(optNum[1], true);
      if (n !== null && n >= 1 && n <= choices.length) return n - 1;
    }

    // 2. Clock time choices (e.g. "7:30", "12:00")
    const hasTimeChoices = choices.some((c) => /^\d{1,2}:\d{2}$/.test(String(c.label).trim()));
    if (hasTimeChoices) {
      const spokenTime = parseSpokenTime(clean);
      if (spokenTime) {
        const idx = choices.findIndex((c) => String(c.label).trim() === spokenTime);
        if (idx >= 0) return idx;
      }
    }

    // 3. Number / Cents choices (e.g. "12", "15¢")
    const numericMap = choices.map((c) => {
      const m = cleanText(c.label).match(/^(\d{1,3})$/);
      return m ? Number(m[1]) : null;
    });
    const hasNumericChoices = numericMap.some((v) => v !== null);
    if (hasNumericChoices) {
      const spokenNum = parseSpokenNumber(clean, isFinal || words.length === 1);
      if (spokenNum !== null) {
        const idx = numericMap.findIndex((v) => v === spokenNum);
        if (idx >= 0) return idx;
      }
    }

    // 4. Single-letter / digraph choices (e.g. "B", "SH", "CH")
    const letterChoices = choices.map((c) => String(c.label).trim().toUpperCase());
    const hasLetterChoices = letterChoices.some((lbl) => /^[A-Z]{1,2}$/.test(lbl));
    if (hasLetterChoices && words.length <= 3) {
      // Exact uppercase token check first (even on interim!)
      for (let i = 0; i < letterChoices.length; i++) {
        const lbl = letterChoices[i];
        if (!/^[A-Z]{1,2}$/.test(lbl)) continue;
        const aliases = LETTER_ALIASES[lbl] || [lbl.toLowerCase()];
        for (const alias of aliases) {
          if (stripped === alias || (isFinal && words.includes(alias))) {
            return i;
          }
        }
      }
    }

    // 5. Direct label or sublabel text match (colors, shapes, tools, comparison symbols, words)
    const symbolSynonyms = {
      '<': ['less', 'less than', 'smaller', 'smaller than', 'fewer'],
      '=': ['equal', 'equals', 'same', 'same as'],
      '>': ['greater', 'greater than', 'bigger', 'bigger than', 'more']
    };

    for (let i = 0; i < choices.length; i++) {
      const rawLbl = String(choices[i].label || '').trim();
      const lbl = cleanText(rawLbl);
      const sub = cleanText(choices[i].sublabel || '');

      if (rawLbl in symbolSynonyms) {
        if (symbolSynonyms[rawLbl].some((syn) => stripped === syn || stripped.includes(syn))) {
          return i;
        }
      }

      if (lbl && lbl.length >= 2) {
        if (stripped === lbl || clean === lbl) return i;
        if (words.includes(lbl)) return i;
      }
      if (sub && sub.length >= 3) {
        if (stripped === sub || (words.length <= 3 && sub.split(/\s+/).some((sw) => sw.length >= 3 && words.includes(sw)))) {
          return i;
        }
      }
    }

    return -1;
  }

  _handleHubTranscript(clean, rawDisplay, { isFinal }) {
    if (/\b(stop listening|voice off|turn off mic|mute mic)\b/.test(clean)) {
      if (!this._canFire('mic-off')) return false;
      this.stop();
      return true;
    }

    // 1. Directional walking & jumping
    if (/\b(jump|hop)\b/.test(clean)) {
      if (!this._canFire('jump')) return false;
      this.hubWorld.jump();
      this._setFeedback(rawDisplay, '⬆️ Jump!');
      return true;
    }
    if (/\bstop\b/.test(clean) && clean.split(/\s+/).length <= 2) {
      if (!this._canFire('stop')) return false;
      this.hubWorld.autoWalkQueue = [];
      this.hubWorld.autoLaunchGameId = null;
      this._setFeedback(rawDisplay, '🛑 Stopped');
      return true;
    }

    const dirMap = [
      { re: /\b(north|up|forward)\b/, dx: 0, dz: -4.2, label: '⬆️ Walking North' },
      { re: /\b(south|down|backward|back)\b/, dx: 0, dz: 4.2, label: '⬇️ Walking South' },
      { re: /\b(west|left)\b/, dx: -4.2, dz: 0, label: '⬅️ Walking Left' },
      { re: /\b(east|right)\b/, dx: 4.2, dz: 0, label: '➡️ Walking Right' }
    ];
    for (const d of dirMap) {
      if (d.re.test(clean) && isFinal) {
        if (!this._canFire(`dir:${d.label}`)) return false;
        this.hubWorld.nudgeToward(d.dx, d.dz);
        this._setFeedback(rawDisplay, d.label);
        return true;
      }
    }

    // 2. UI tray / Stickers / Filters
    if (/\b(show games|open games|game list|games list|show menu)\b/.test(clean)) {
      if (!this._canFire('dock-show')) return false;
      this.hubOverlay.setDockVisible(true);
      this._setFeedback(rawDisplay, '🕹️ Opened games list');
      return true;
    }
    if (/\b(hide games|close games|hide list|hide menu)\b/.test(clean)) {
      if (!this._canFire('dock-hide')) return false;
      this.hubOverlay.setDockVisible(false);
      this._setFeedback(rawDisplay, '✖ Hid games list');
      return true;
    }
    if (/\b(stickers|sticker book)\b/.test(clean)) {
      if (!this._canFire('stickers')) return false;
      this.hubOverlay.stickerBook.open();
      this._setFeedback(rawDisplay, '🎨 Opening Sticker Book');
      return true;
    }

    // 3. Play / Enter nearby game if player is standing at a station
    if (/^(play|start|open|enter|go|yes|this one)$/.test(clean) && this.hubWorld.nearbyStation) {
      const st = this.hubWorld.nearbyStation;
      if (!this._canFire(`launch:${st.meta.id}`)) return false;
      this.audio.playClick();
      this.launchGame(st.meta.id);
      this._setFeedback(rawDisplay, `🎮 Launching ${st.meta.title}`);
      return true;
    }

    // 4. Match a specific minigame by title when prefixed or clearly final
    const strippedQuery = clean
      .replace(/^(play|open|start|launch|go to|lets play|let us play)\s+/, '')
      .trim();
    if ((isFinal || /^(play|open|start|launch)\s+/.test(clean)) && strippedQuery.length >= 4) {
      const qWords = strippedQuery.split(/\s+/).filter((w) => w.length >= 3);
      let bestGame = null;
      let bestScore = 0;

      for (const meta of this.registry.getAllMetas()) {
        const titleClean = cleanText(meta.title);
        if (titleClean === strippedQuery) {
          bestGame = meta;
          bestScore = 99;
          break;
        }
        let hits = 0;
        for (const w of qWords) {
          if (titleClean.includes(w)) hits += 1;
        }
        if (hits >= 2 || (hits === 1 && qWords.length === 1 && strippedQuery.length >= 5 && titleClean.includes(strippedQuery))) {
          if (hits > bestScore) {
            bestScore = hits;
            bestGame = meta;
          }
        }
      }

      if (bestGame && (!this._isIslandOnlyPhrase(strippedQuery) || /^(play|open|start|launch)\s+/.test(clean))) {
        if (!this._canFire(`game:${bestGame.id}`)) return false;
        const st = this.hubWorld._stations.find((s) => s.meta.id === bestGame.id);
        this.audio.playClick();
        if (st && /^(walk|visit)/.test(clean)) {
          this.hubWorld.walkToStationAndSelect(st);
        } else {
          this.launchGame(bestGame.id);
        }
        this._setFeedback(rawDisplay, `🎮 Playing ${bestGame.title}!`);
        return true;
      }
    }

    // 5. Island navigation ("go to Christmas Island", "Christmas", "Curious George", etc.)
    for (const isl of ISLAND_KEYWORDS) {
      for (const kw of isl.words) {
        const re = new RegExp(`\\b${kw.replace(/\s+/g, '\\s+')}\\b`);
        if (re.test(clean)) {
          if (!this._canFire(`island:${isl.id}`)) return false;
          this.hubWorld.walkToIsland(isl.id);
          this._setFeedback(rawDisplay, `🧭 Walking to ${isl.id} island!`);
          return true;
        }
      }
    }

    return false;
  }

  _isIslandOnlyPhrase(query) {
    return ISLAND_KEYWORDS.some((isl) => isl.words.some((w) => query === w || query === `${w} island` || query === `${w} isle`));
  }
}
