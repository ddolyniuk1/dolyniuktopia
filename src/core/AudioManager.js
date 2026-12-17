import { AmbientMusic, AMBIENT_TRACKS } from './AmbientMusic.js';
import { PocketTTS, StreamingPlayer } from '../../vendor/pocket-tts/index.js';
import {
  saveVoiceSample,
  loadVoiceSample,
  deleteVoiceSample,
  getCachedClonedClip,
  putCachedClonedClip
} from './VoiceCloneStore.js';
import {
  STUDIO_AI_VOICES,
  VOICE_PERSONAS,
  prepareTextForSpeech,
  rankSystemVoices,
  pickSystemVoiceCast,
  isHighQualityNeuralVoice
} from './VoiceProfiles.js';

export { STUDIO_AI_VOICES, VOICE_PERSONAS };

/**
 * Procedural Web Audio synthesizer + Triple-Engine Expressive Voice Narrator
 * (Smart Quality-Ranked System Voices + Local Studio AI Kokoro-82M Neural Voices
 *  + 100% In-Browser "My AI Voice" Zero-Shot Voice Cloning via Kyutai Pocket TTS ONNX)
 * + Ambient Music engine.
 */
export class AudioManager {
  constructor(progressStore) {
    this.progress = progressStore;
    this.ctx = null;
    this.preferredVoice = null;
    this._systemVoices = [];
    this._systemVoiceCast = {};
    this._defaultPersona = 'narrator';
    this.lastSpoken = '';
    this.lastSpokenOpts = {};
    this._speaking = false;
    this._speechMuteUntil = 0;
    this._speakTimer = null;
    this._speakSeq = 0;
    this._activeUtterance = null;
    this._activeAiSource = null;

    // Local Studio AI (Kokoro-82M) worker state + 64-clip LRU PCM cache
    this._ttsWorker = null;
    this._aiState = 'idle'; // 'idle' | 'loading' | 'ready' | 'error'
    this._aiProgress = 0;
    this._aiDevice = '';
    this._aiError = '';
    this._aiAudioCache = new Map();

    // Local 100% In-Browser Voice Cloning ("My AI Voice" via Kyutai Pocket TTS ONNX)
    this._pocketTts = null;
    this._pocketPlayer = null;
    this._pocketInitPromise = null;
    this._cloneSample = null; // { pcm, sampleRate, durationSec, hash, label }
    this._clonedVoiceRef = null;
    this._cloneState = 'idle'; // 'idle' | 'no-sample' | 'loading' | 'encoding' | 'ready' | 'error'
    this._cloneProgress = 0;
    this._cloneStage = '';
    this._cloneError = '';
    this._cloneGeneratingSeq = 0;
    this._pocketGenTail = Promise.resolve();

    this._voiceStatusListeners = new Set();

    this.music = new AmbientMusic();
    this.music.setEnabled(this.musicEnabled);
    this.music.setMode(this.musicTrack);
    this._initVoices();
    this._restoreSavedCloneSample();

    // Auto-warm chosen neural voice engine in the background if previously enabled
    if (this.voiceEngine === 'ai') {
      this._ensureAIWorker();
    }
  }

  async _restoreSavedCloneSample() {
    try {
      const saved = await loadVoiceSample();
      if (saved && saved.pcm && saved.pcm.length > 0) {
        this._cloneSample = saved;
        if (this.voiceEngine === 'clone') {
          this._ensurePocketCloneReady();
        } else {
          this._notifyVoiceStatus();
        }
      } else if (this.voiceEngine === 'clone') {
        this._cloneState = 'no-sample';
        this._notifyVoiceStatus();
      }
    } catch {
      // Ignore storage errors
    }
  }

  _initVoices() {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const pickVoice = () => {
      const voices = window.speechSynthesis.getVoices() || [];
      if (!voices.length) return;
      this._systemVoices = voices;
      this._systemVoiceCast = pickSystemVoiceCast(voices);
      this._resolvePreferredSystemVoice();
      this._notifyVoiceStatus();
    };
    pickVoice();
    window.speechSynthesis.onvoiceschanged = pickVoice;
  }

  _resolvePreferredSystemVoice() {
    const savedName = this.systemVoiceName;
    if (savedName && savedName !== 'auto') {
      const exact = this._systemVoices.find((v) => v.name === savedName);
      if (exact) {
        this.preferredVoice = exact;
        return;
      }
    }
    this.preferredVoice = this._systemVoiceCast.narrator || this._systemVoices[0] || null;
  }

  get voiceEngine() {
    return this.progress ? this.progress.get('voiceEngine', 'system') : 'system';
  }

  get aiVoiceId() {
    return this.progress ? this.progress.get('aiVoiceId', 'af_heart') : 'af_heart';
  }

  get systemVoiceName() {
    return this.progress ? this.progress.get('systemVoiceName', 'auto') : 'auto';
  }

  get voiceSpeed() {
    const v = this.progress ? Number(this.progress.get('voiceSpeed', 1.0)) : 1.0;
    return Number.isFinite(v) ? Math.max(0.75, Math.min(1.3, v)) : 1.0;
  }

  get characterVoices() {
    return this.progress ? this.progress.get('characterVoices', true) : true;
  }

  setVoiceEngine(mode) {
    const next = mode === 'ai' || mode === 'clone' ? mode : 'system';
    if (this.progress) this.progress.set('voiceEngine', next);
    if (next === 'ai') {
      this._ensureAIWorker();
    } else if (next === 'clone') {
      if (this._cloneSample) {
        this._ensurePocketCloneReady();
      } else {
        this._cloneState = 'no-sample';
      }
    }
    this._notifyVoiceStatus();
    return next;
  }

  setAIVoiceId(voiceId) {
    const valid = STUDIO_AI_VOICES.some((v) => v.id === voiceId) ? voiceId : 'af_heart';
    if (this.progress) this.progress.set('aiVoiceId', valid);
    this._notifyVoiceStatus();
    return valid;
  }

  setSystemVoiceName(name) {
    if (this.progress) this.progress.set('systemVoiceName', name || 'auto');
    this._resolvePreferredSystemVoice();
    this._notifyVoiceStatus();
  }

  setVoiceSpeed(speed) {
    const clamped = Math.max(0.75, Math.min(1.3, Number(speed) || 1.0));
    if (this.progress) this.progress.set('voiceSpeed', clamped);
    this._notifyVoiceStatus();
  }

  setCharacterVoices(enabled) {
    if (this.progress) this.progress.set('characterVoices', Boolean(enabled));
    this._notifyVoiceStatus();
  }

  setDefaultPersona(persona = 'narrator') {
    this._defaultPersona = VOICE_PERSONAS[persona] ? persona : 'narrator';
  }

  getAvailableSystemVoices(limit = 14) {
    if (!this._systemVoices.length && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      const voices = window.speechSynthesis.getVoices() || [];
      if (voices.length) {
        this._systemVoices = voices;
        this._systemVoiceCast = pickSystemVoiceCast(voices);
        this._resolvePreferredSystemVoice();
      }
    }
    return rankSystemVoices(this._systemVoices, 'narrator')
      .slice(0, limit)
      .map(({ voice, score }) => ({
        name: voice.name,
        lang: voice.lang,
        neural: isHighQualityNeuralVoice(voice),
        score
      }));
  }

  getVoiceStatus() {
    const aiVoiceMeta = STUDIO_AI_VOICES.find((v) => v.id === this.aiVoiceId) || STUDIO_AI_VOICES[0];
    return {
      engine: this.voiceEngine,
      aiState: this._aiState,
      aiProgress: this._aiProgress,
      aiDevice: this._aiDevice,
      aiError: this._aiError,
      aiVoiceId: aiVoiceMeta.id,
      aiVoiceName: `${aiVoiceMeta.emoji} ${aiVoiceMeta.name}`,
      systemVoiceName: this.systemVoiceName,
      activeSystemVoice: this.preferredVoice?.name || 'Default',
      activeSystemIsNeural: isHighQualityNeuralVoice(this.preferredVoice),
      voiceSpeed: this.voiceSpeed,
      characterVoices: this.characterVoices,
      hasCloneSample: Boolean(this._cloneSample),
      cloneDurationSec: this._cloneSample?.durationSec || 0,
      cloneSampleLabel: this._cloneSample?.label || '',
      cloneState: this._cloneState,
      cloneProgress: this._cloneProgress,
      cloneStage: this._cloneStage,
      cloneError: this._cloneError
    };
  }

  subscribeVoiceStatus(cb) {
    this._voiceStatusListeners.add(cb);
    cb(this.getVoiceStatus());
    return () => this._voiceStatusListeners.delete(cb);
  }

  _notifyVoiceStatus() {
    const status = this.getVoiceStatus();
    for (const cb of this._voiceStatusListeners) cb(status);
  }

  _ensureAIWorker() {
    if (this._ttsWorker || typeof Worker === 'undefined') return this._ttsWorker;
    this._aiState = 'loading';
    this._aiProgress = 0;
    this._aiError = '';
    this._notifyVoiceStatus();

    try {
      const worker = new Worker(new URL('./ttsWorker.js', import.meta.url), { type: 'module' });
      worker.onmessage = (event) => {
        const msg = event.data || {};
        if (msg.type === 'progress') {
          this._aiState = 'loading';
          this._aiProgress = msg.progress || 0;
          this._notifyVoiceStatus();
        } else if (msg.type === 'ready') {
          this._aiState = 'ready';
          this._aiProgress = 100;
          this._aiDevice = msg.device || 'wasm';
          this._notifyVoiceStatus();
        } else if (msg.type === 'audio') {
          if (msg.cacheKey && msg.pcm && msg.pcm.length > 0) {
            this._cacheAiClip(msg.cacheKey, { pcm: msg.pcm, sampleRate: msg.sampleRate || 24000 });
          }
          if (msg.id === this._speakSeq && this.voiceEnabled) {
            this._playPcmAudio(msg.pcm, msg.sampleRate || 24000, msg.id, this._pendingDsp);
          }
        } else if (msg.type === 'error') {
          if (this._aiState !== 'ready') {
            this._aiState = 'error';
            this._aiError = msg.error || 'Could not load AI voice';
            this._notifyVoiceStatus();
          }
          // Fall back gracefully to system voice for this utterance if it's still active
          if (msg.id && msg.id === this._speakSeq && this._pendingFallback) {
            const fb = this._pendingFallback;
            this._pendingFallback = null;
            this._speakWithSystem(fb.cleanText, fb.opts, msg.id);
          }
        }
      };
      worker.onerror = (err) => {
        this._aiState = 'error';
        this._aiError = err?.message || 'Worker failed';
        this._notifyVoiceStatus();
      };
      this._ttsWorker = worker;
      worker.postMessage({ type: 'init' });
    } catch (err) {
      this._aiState = 'error';
      this._aiError = err?.message || 'Workers unavailable';
      this._notifyVoiceStatus();
    }
    return this._ttsWorker;
  }

  _cacheAiClip(key, clip) {
    if (this._aiAudioCache.has(key)) this._aiAudioCache.delete(key);
    this._aiAudioCache.set(key, clip);
    if (this._aiAudioCache.size > 64) {
      const oldest = this._aiAudioCache.keys().next().value;
      this._aiAudioCache.delete(oldest);
    }
  }

  _ensurePocketCloneReady() {
    if (this._pocketInitPromise) return this._pocketInitPromise;
    if (this._pocketTts?.ready && this._clonedVoiceRef) {
      this._cloneState = 'ready';
      this._notifyVoiceStatus();
      return Promise.resolve(this._clonedVoiceRef);
    }

    this._cloneState = 'loading';
    this._cloneProgress = 0;
    this._cloneStage = 'runtime';
    this._cloneError = '';
    this._notifyVoiceStatus();

    const weights = {
      tokenizer: 0.02,
      mimi_encoder: 0.16,
      text_conditioner: 0.08,
      flow_lm_main: 0.44,
      flow_lm_flow: 0.12,
      mimi_decoder: 0.18
    };
    const fileFracs = {};

    this._pocketInitPromise = (async () => {
      try {
        if (!this._pocketTts) {
          this._pocketTts = new PocketTTS({
            language: 'english_2026-04',
            quantized: true,
            voiceCloning: true,
            cache: true
          });
        }
        if (!this._pocketTts.ready) {
          await this._pocketTts.load((p) => {
            if (!p) return;
            if (p.type === 'status') {
              this._cloneStage = p.status || 'loading';
              this._notifyVoiceStatus();
              return;
            }
            if (p.label && typeof p.loaded === 'number' && typeof p.total === 'number' && p.total > 0) {
              fileFracs[p.label] = Math.min(1, p.loaded / p.total);
              let pct = 0;
              for (const [k, w] of Object.entries(weights)) {
                pct += (fileFracs[k] || 0) * w;
              }
              this._cloneStage = p.label;
              this._cloneProgress = Math.min(96, Math.round(pct * 100));
              this._notifyVoiceStatus();
            }
          });
        }

        if (this._cloneSample?.pcm) {
          this._cloneState = 'encoding';
          this._cloneStage = 'encoding your voice';
          this._cloneProgress = 98;
          this._notifyVoiceStatus();
          this._clonedVoiceRef = await this._pocketTts.cloneVoice(this._cloneSample.pcm, {
            inputSampleRate: this._cloneSample.sampleRate || 24000,
            name: `dad-${this._cloneSample.hash}`
          });
          this._cloneState = 'ready';
          this._cloneProgress = 100;
          this._cloneStage = 'ready';
          this._notifyVoiceStatus();
          return this._clonedVoiceRef;
        } else {
          this._cloneState = 'no-sample';
          this._notifyVoiceStatus();
          return null;
        }
      } catch (err) {
        this._cloneState = 'error';
        this._cloneError = err?.message || String(err);
        this._notifyVoiceStatus();
        return null;
      } finally {
        this._pocketInitPromise = null;
      }
    })();

    return this._pocketInitPromise;
  }

  /** Saves a freshly recorded or uploaded reference voice clip and prepares the cloned AI voice! */
  async enrollVoiceSample(rawPcm, { inputSampleRate = 24000, label = 'My Voice' } = {}) {
    this.unlock();
    this.stopSpeech();
    await this._pocketGenTail.catch(() => {});
    const saved = await saveVoiceSample(rawPcm, { inputSampleRate, label });
    this._cloneSample = saved;
    this._clonedVoiceRef = null;
    this._aiAudioCache.clear();
    if (this.progress) this.progress.set('voiceEngine', 'clone');
    this._notifyVoiceStatus();

    const ref = await this._ensurePocketCloneReady();
    return { saved, ready: Boolean(ref) };
  }

  /** Plays back the raw recorded reference sample so the user can verify recording clarity. */
  playSavedVoiceSample() {
    if (!this._cloneSample?.pcm) return false;
    this.unlock();
    this.stopSpeech();
    const seqId = ++this._speakSeq;
    this._playPcmAudio(this._cloneSample.pcm, this._cloneSample.sampleRate || 24000, seqId, null);
    return true;
  }

  async clearSavedVoiceSample() {
    this.stopSpeech();
    await deleteVoiceSample();
    this._cloneSample = null;
    this._clonedVoiceRef = null;
    this._aiAudioCache.clear();
    this._cloneState = 'no-sample';
    this._cloneProgress = 0;
    if (this.voiceEngine === 'clone') {
      this.setVoiceEngine('system');
    } else {
      this._notifyVoiceStatus();
    }
  }

  _stopAiPlayback() {
    if (this._activeAiSource) {
      try {
        this._activeAiSource.onended = null;
        this._activeAiSource.stop();
      } catch {
        // Ignore already-stopped source
      }
      this._activeAiSource = null;
    }
    if (this._pocketPlayer) {
      try {
        this._pocketPlayer.reset();
      } catch {
        // Ignore
      }
    }
    if (this._pocketTts && this._cloneGeneratingSeq > 0) {
      this._cloneGeneratingSeq = 0;
      this._pocketTts.stop().catch(() => {});
    }
    if (this._ttsWorker) {
      try {
        this._ttsWorker.postMessage({ type: 'cancel' });
      } catch {
        // Ignore
      }
    }
  }

  async _speakWithClonedVoice(cleanText, seqId, fallbackOpts) {
    const hash = this._cloneSample?.hash || 'v1';
    const cacheKey = `clone|${hash}|${cleanText}`;

    // 1. Instant 0ms memory LRU cache hit
    const memCached = this._aiAudioCache.get(cacheKey);
    if (memCached) {
      if (seqId === this._speakSeq) {
        this._playPcmAudio(memCached.pcm, memCached.sampleRate, seqId, null);
      }
      return;
    }

    // 2. Persistent IndexedDB phrase cache hit (~5ms offline replay!)
    const dbCached = await getCachedClonedClip(cacheKey);
    if (seqId !== this._speakSeq) return;
    if (dbCached && dbCached.pcm?.length) {
      this._cacheAiClip(cacheKey, dbCached);
      this._playPcmAudio(dbCached.pcm, dbCached.sampleRate, seqId, null);
      return;
    }

    // 3. Real-time streaming synthesis via Kyutai Pocket TTS using the user's cloned voice!
    // Serialize generations behind _pocketGenTail so interrupted runs finish stopping cleanly
    // before the next generate() attaches its chunk handler.
    const runGeneration = async () => {
      if (seqId !== this._speakSeq) return;
      if (!this._pocketTts?.ready || !this._clonedVoiceRef) {
        this._speakWithSystem(cleanText, fallbackOpts, seqId);
        return;
      }

      this.unlock();
      if (!this.ctx) {
        this._speakWithSystem(cleanText, fallbackOpts, seqId);
        return;
      }

      try {
        if (!this._pocketPlayer || this._pocketPlayer.audioContext !== this.ctx) {
          this._pocketPlayer = new StreamingPlayer({
            sampleRate: this._pocketTts.sampleRate || 24000,
            audioContext: this.ctx,
            primeSeconds: 0.32,
            leadSeconds: 0.04
          });
        }
        await this._pocketPlayer.resume();
        if (seqId !== this._speakSeq) return;

        this._pocketPlayer.reset();
        this._speaking = true;
        this._speechMuteUntil = performance.now() + 9000;
        if (this.music) this.music.setDucking(true);
        this._cloneGeneratingSeq = seqId;

        const recordedChunks = [];
        let totalSamples = 0;
        const sampleRate = this._pocketTts.sampleRate || 24000;

        await this._pocketTts.generate(cleanText, {
          voice: this._clonedVoiceRef,
          onChunk: (chunk, meta) => {
            if (seqId !== this._speakSeq) return;
            const copy = new Float32Array(chunk.length);
            copy.set(chunk);
            recordedChunks.push(copy);
            totalSamples += copy.length;
            this._pocketPlayer.play(chunk, meta);
          }
        });

        this._cloneGeneratingSeq = 0;
        if (seqId !== this._speakSeq) return;
        this._pocketPlayer.flush();

        // Persist synthesized phrase into both memory & IndexedDB for instant 0ms replays!
        if (totalSamples > 0) {
          const merged = new Float32Array(totalSamples);
          let off = 0;
          for (const c of recordedChunks) {
            merged.set(c, off);
            off += c.length;
          }
          this._cacheAiClip(cacheKey, { pcm: merged, sampleRate });
          putCachedClonedClip(cacheKey, merged, sampleRate);
        }

        const remainingMs = Math.max(
          400,
          Math.ceil(((this._pocketPlayer._nextStartTime || this.ctx.currentTime) - this.ctx.currentTime) * 1000) + 250
        );
        this._speechMuteUntil = performance.now() + remainingMs + 350;
        if (this._speakTimer) window.clearTimeout(this._speakTimer);
        this._speakTimer = window.setTimeout(() => this._finishSpeaking(seqId), remainingMs);
      } catch {
        this._cloneGeneratingSeq = 0;
        if (seqId === this._speakSeq) {
          this._speakWithSystem(cleanText, fallbackOpts, seqId);
        }
      }
    };

    this._pocketGenTail = this._pocketGenTail.catch(() => {}).then(runGeneration);
    return this._pocketGenTail;
  }

  _playPcmAudio(pcm, sampleRate, seqId, dsp = null) {
    this.unlock();
    if (!this.ctx || !pcm || !pcm.length) {
      if (seqId === this._speakSeq) this._finishSpeaking(seqId);
      return;
    }

    this._stopAiPlayback();
    try {
      const buffer = this.ctx.createBuffer(1, pcm.length, sampleRate);
      buffer.getChannelData(0).set(pcm);

      const src = this.ctx.createBufferSource();
      src.buffer = buffer;

      // Clean warm vocal output stage (clear on tablet speakers) + optional playful character DSP
      const masterGain = this.ctx.createGain();
      masterGain.gain.value = 1.08;
      masterGain.connect(this.ctx.destination);

      if (dsp === 'robot' && this.characterVoices) {
        const bp = this.ctx.createBiquadFilter();
        bp.type = 'peaking';
        bp.frequency.value = 1450;
        bp.Q.value = 2.6;
        bp.gain.value = 6;

        const slap = this.ctx.createDelay(0.05);
        slap.delayTime.value = 0.017;
        const wetGain = this.ctx.createGain();
        wetGain.gain.value = 0.34;

        src.connect(bp);
        bp.connect(masterGain);
        bp.connect(slap);
        slap.connect(wetGain);
        wetGain.connect(masterGain);
      } else if (dsp === 'ghost' && this.characterVoices) {
        const echo = this.ctx.createDelay(0.25);
        echo.delayTime.value = 0.11;
        const wetGain = this.ctx.createGain();
        wetGain.gain.value = 0.24;

        src.connect(masterGain);
        src.connect(echo);
        echo.connect(wetGain);
        wetGain.connect(masterGain);
      } else {
        src.connect(masterGain);
      }

      const durationMs = Math.ceil((pcm.length / sampleRate) * 1000);
      this._speaking = true;
      this._speechMuteUntil = performance.now() + durationMs + 380;
      if (this.music) this.music.setDucking(true);
      if (this._speakTimer) window.clearTimeout(this._speakTimer);
      this._speakTimer = window.setTimeout(() => this._finishSpeaking(seqId), durationMs + 500);

      src.onended = () => {
        if (this._activeAiSource === src) this._activeAiSource = null;
        this._finishSpeaking(seqId);
      };
      this._activeAiSource = src;
      src.start();
    } catch {
      this._finishSpeaking(seqId);
    }
  }

  _finishSpeaking(seqId) {
    if (seqId !== undefined && seqId !== this._speakSeq) return;
    this._speaking = false;
    this._speechMuteUntil = performance.now() + 360;
    if (this.music) this.music.setDucking(false);
    if (this._speakTimer) {
      window.clearTimeout(this._speakTimer);
      this._speakTimer = null;
    }
  }

  previewVoice(sampleText = null) {
    this.unlock();
    if (!sampleText && this.voiceEngine === 'clone' && !this._cloneSample) {
      this.speak('Record or upload an eight second clip of your voice, then tap Test Voice to hear your AI narrator!', {
        interrupt: true,
        persona: 'narrator'
      });
      return;
    }
    const text = sampleText || 'Hi buddy! Welcome to Dolyniuktopia! Let us play, count, and explore together!';
    this.speak(text, { interrupt: true, persona: 'narrator' });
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
    // Gently resume paused iOS/Chrome speechSynthesis engine on user gesture
    if ('speechSynthesis' in window) {
      try {
        if (window.speechSynthesis.paused) window.speechSynthesis.resume();
      } catch {
        // Ignore
      }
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

  speak(text, opts = {}) {
    const { interrupt = true, rate = null, pitch = null, persona = null } = opts;
    if (!text) return;
    const cleanText = prepareTextForSpeech(text);
    if (!cleanText) return;

    this.lastSpoken = text;
    this.lastSpokenOpts = opts;
    if (!this.voiceEnabled) return;

    const personaKey = persona || this._defaultPersona || 'narrator';
    const profile = VOICE_PERSONAS[personaKey] || VOICE_PERSONAS.narrator;
    const useChars = this.characterVoices;
    const speedBase = this.voiceSpeed;

    const seqId = ++this._speakSeq;
    this._pendingDsp = useChars ? profile.dsp : null;

    if (interrupt) {
      this._stopAiPlayback();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // Ignore
        }
      }
    }

    // Route through 100% In-Browser Cloned "My AI Voice" (Kyutai Pocket TTS) when active & ready!
    if (this.voiceEngine === 'clone') {
      if (this._cloneSample && this._cloneState === 'idle') {
        this._ensurePocketCloneReady();
      }
      if (this._cloneState === 'ready' && this._clonedVoiceRef) {
        this._speakWithClonedVoice(cleanText, seqId, { rate, pitch, persona: personaKey });
        return;
      }
    }

    // Route through Local Studio AI Voice (Kokoro-82M) when enabled & ready!
    if (this.voiceEngine === 'ai') {
      if (!this._ttsWorker && this._aiState === 'idle') {
        this._ensureAIWorker();
      }
      if (this._aiState === 'ready' && this._ttsWorker) {
        const aiVoice = (useChars && profile.aiVoice) ? profile.aiVoice : this.aiVoiceId;
        const aiSpeed = Math.max(0.75, Math.min(1.3, speedBase * (useChars ? profile.rateMul : 1.0)));
        const cacheKey = `${aiVoice}|${aiSpeed.toFixed(2)}|${cleanText}`;

        const cached = this._aiAudioCache.get(cacheKey);
        if (cached) {
          this._playPcmAudio(cached.pcm, cached.sampleRate, seqId, this._pendingDsp);
          return;
        }

        // Duck music cleanly while worker synthesizes (~150-400ms), with instant system fallback on error
        this._speaking = true;
        this._speechMuteUntil = performance.now() + 5000;
        if (this.music) this.music.setDucking(true);
        this._pendingFallback = { cleanText, opts: { rate, pitch, persona: personaKey } };
        this._ttsWorker.postMessage({
          type: 'speak',
          id: seqId,
          text: cleanText,
          voice: aiVoice,
          speed: aiSpeed,
          cacheKey
        });
        return;
      }
    }

    this._speakWithSystem(cleanText, { rate, pitch, persona: personaKey }, seqId);
  }

  _speakWithSystem(cleanText, { rate = null, pitch = null, persona = 'narrator' } = {}, seqId) {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      const synth = window.speechSynthesis;
      if (synth.paused) {
        try { synth.resume(); } catch { /* Ignore */ }
      }

      const profile = VOICE_PERSONAS[persona] || VOICE_PERSONAS.narrator;
      const useChars = this.characterVoices;

      // Choose role-matched OS voice if character voices are enabled, otherwise user/best narrator
      let chosenVoice = this.preferredVoice;
      if (useChars && profile.systemRole && profile.systemRole !== 'narrator') {
        chosenVoice = this._systemVoiceCast[profile.systemRole] || this.preferredVoice;
      }

      const isNeural = isHighQualityNeuralVoice(chosenVoice);
      // Keep high-quality neural voices warm & undistorted (avoid artificial chipmunk pitch!)
      const defaultRate = (isNeural ? 0.98 : 0.95) * this.voiceSpeed * (useChars ? profile.rateMul : 1.0);
      const basePitch = isNeural ? 1.0 : 1.04;
      const charPitchDelta = useChars ? (isNeural ? profile.pitchOffset * 0.55 : profile.pitchOffset) : 0;
      const finalRate = Math.max(0.7, Math.min(1.35, rate !== null ? rate * this.voiceSpeed : defaultRate));
      const finalPitch = Math.max(0.72, Math.min(1.38, pitch !== null ? (isNeural ? 1.0 + (pitch - 1.0) * 0.45 : pitch) : basePitch + charPitchDelta));

      const estimatedMs = Math.min(9000, Math.max(950, (cleanText.length * 66) / Math.max(0.75, finalRate)));
      this._speaking = true;
      this._speechMuteUntil = performance.now() + estimatedMs + 420;
      if (this.music) this.music.setDucking(true);
      if (this._speakTimer) window.clearTimeout(this._speakTimer);
      this._speakTimer = window.setTimeout(() => this._finishSpeaking(seqId), estimatedMs);

      const utter = new SpeechSynthesisUtterance(cleanText);
      if (chosenVoice) {
        utter.voice = chosenVoice;
        if (chosenVoice.lang) utter.lang = chosenVoice.lang;
      }
      utter.rate = finalRate;
      utter.pitch = finalPitch;
      utter.volume = 1;
      utter.onend = () => {
        if (this._activeUtterance === utter) this._activeUtterance = null;
        this._finishSpeaking(seqId);
      };
      utter.onerror = () => {
        if (this._activeUtterance === utter) this._activeUtterance = null;
        this._finishSpeaking(seqId);
      };
      // Hold strong reference so Chrome/Safari doesn't GC utterance before onend!
      this._activeUtterance = utter;
      synth.speak(utter);
    } catch {
      this._finishSpeaking(seqId);
    }
  }

  repeatLast() {
    if (this.lastSpoken) {
      this.speak(this.lastSpoken, { ...this.lastSpokenOpts, interrupt: true });
    }
  }

  stopSpeech() {
    this._speakSeq += 1;
    this._pendingFallback = null;
    this._activeUtterance = null;
    this._stopAiPlayback();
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
