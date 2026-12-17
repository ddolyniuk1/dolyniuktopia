/**
 * Persistent IndexedDB storage + Microphone Recorder + Audio File Decoder
 * for 100% in-browser zero-shot AI voice cloning ("My AI Voice").
 * Everything stays 100% private on the user's device — zero servers, zero uploads.
 */

import { resampleLinear } from '../../vendor/pocket-tts/index.js';

const DB_NAME = 'dolyniuktopia_voice_clone_v1';
const DB_VERSION = 1;
const STORE_SAMPLES = 'samples';
const STORE_CLIPS = 'clips';
const TARGET_RATE = 24000;
const MAX_SAMPLE_SEC = 10;
const MAX_CACHED_CLIPS = 120;

let _dbPromise = null;

function openDB() {
  if (_dbPromise) return _dbPromise;
  _dbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      resolve(null);
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_SAMPLES)) {
        db.createObjectStore(STORE_SAMPLES, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_CLIPS)) {
        const s = db.createObjectStore(STORE_CLIPS, { keyPath: 'key' });
        s.createIndex('ts', 'ts', { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => resolve(null);
  });
  return _dbPromise;
}

function quickHash(pcm) {
  let h = 2166136261 >>> 0;
  const step = Math.max(1, Math.floor(pcm.length / 256));
  for (let i = 0; i < pcm.length; i += step) {
    const v = Math.round((pcm[i] + 1) * 1000) & 0xffff;
    h ^= v;
    h = Math.imul(h, 16777619) >>> 0;
  }
  return `${pcm.length}_${h.toString(36)}`;
}

/**
 * Trims leading/trailing silence, normalizes level cleanly, resamples to 24kHz mono,
 * and caps to 10 seconds for optimal Kyutai Pocket TTS voice cloning quality.
 */
export function prepareReferenceAudio(rawSamples, inputSampleRate = TARGET_RATE) {
  let pcm = rawSamples instanceof Float32Array ? rawSamples : new Float32Array(rawSamples || []);
  if (!pcm.length) return new Float32Array(0);

  if (inputSampleRate && inputSampleRate !== TARGET_RATE) {
    pcm = resampleLinear(pcm, inputSampleRate, TARGET_RATE);
  }

  // Trim quiet leading/trailing silence (keep a 120ms breath cushion)
  const pad = Math.round(TARGET_RATE * 0.12);
  let start = 0;
  let end = pcm.length - 1;
  while (start < end && Math.abs(pcm[start]) < 0.012) start++;
  while (end > start && Math.abs(pcm[end]) < 0.012) end--;
  start = Math.max(0, start - pad);
  end = Math.min(pcm.length - 1, end + pad);

  if (end - start > TARGET_RATE * 1.0) {
    pcm = pcm.slice(start, end + 1);
  }

  // Cap at 10 seconds (Pocket TTS reference limit)
  const maxSamples = TARGET_RATE * MAX_SAMPLE_SEC;
  if (pcm.length > maxSamples) {
    pcm = pcm.slice(0, maxSamples);
  }

  // Gentle DC-offset removal + peak normalization to 0.88 so encoder gets crisp dynamics
  let sum = 0;
  for (let i = 0; i < pcm.length; i++) sum += pcm[i];
  const mean = sum / pcm.length;
  let peak = 0;
  for (let i = 0; i < pcm.length; i++) {
    const v = pcm[i] - mean;
    pcm[i] = v;
    const av = v < 0 ? -v : v;
    if (av > peak) peak = av;
  }
  if (peak > 0.005) {
    const gain = Math.min(8.0, 0.88 / peak);
    for (let i = 0; i < pcm.length; i++) {
      pcm[i] = Math.max(-1, Math.min(1, pcm[i] * gain));
    }
  }
  return pcm;
}

export async function saveVoiceSample(rawPcm, { inputSampleRate = TARGET_RATE, label = 'My Voice' } = {}) {
  const pcm = prepareReferenceAudio(rawPcm, inputSampleRate);
  if (pcm.length < TARGET_RATE * 1.2) {
    throw new Error('Voice sample is too short — please record at least 3 to 8 seconds of clear speech.');
  }
  const record = {
    id: 'my-voice',
    label,
    pcm,
    sampleRate: TARGET_RATE,
    durationSec: Number((pcm.length / TARGET_RATE).toFixed(2)),
    hash: quickHash(pcm),
    createdAt: Date.now()
  };

  const db = await openDB();
  if (db) {
    await new Promise((resolve) => {
      const tx = db.transaction([STORE_SAMPLES, STORE_CLIPS], 'readwrite');
      tx.objectStore(STORE_SAMPLES).put(record);
      // Clear stale cached phrases from any previous voice sample
      tx.objectStore(STORE_CLIPS).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  }
  return record;
}

export async function loadVoiceSample() {
  const db = await openDB();
  if (!db) return null;
  return new Promise((resolve) => {
    const tx = db.transaction(STORE_SAMPLES, 'readonly');
    const req = tx.objectStore(STORE_SAMPLES).get('my-voice');
    req.onsuccess = () => {
      const rec = req.result;
      if (rec && rec.pcm) {
        rec.pcm = rec.pcm instanceof Float32Array ? rec.pcm : new Float32Array(rec.pcm);
        resolve(rec);
      } else {
        resolve(null);
      }
    };
    req.onerror = () => resolve(null);
  });
}

export async function deleteVoiceSample() {
  const db = await openDB();
  if (!db) return;
  await new Promise((resolve) => {
    const tx = db.transaction([STORE_SAMPLES, STORE_CLIPS], 'readwrite');
    tx.objectStore(STORE_SAMPLES).delete('my-voice');
    tx.objectStore(STORE_CLIPS).clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => resolve();
  });
}

export async function getCachedClonedClip(key) {
  const db = await openDB();
  if (!db) return null;
  return new Promise((resolve) => {
    const tx = db.transaction(STORE_CLIPS, 'readonly');
    const req = tx.objectStore(STORE_CLIPS).get(key);
    req.onsuccess = () => {
      const rec = req.result;
      if (rec && rec.pcm) {
        resolve({
          pcm: rec.pcm instanceof Float32Array ? rec.pcm : new Float32Array(rec.pcm),
          sampleRate: rec.sampleRate || TARGET_RATE
        });
      } else {
        resolve(null);
      }
    };
    req.onerror = () => resolve(null);
  });
}

export async function putCachedClonedClip(key, pcm, sampleRate = TARGET_RATE) {
  const db = await openDB();
  if (!db || !pcm || !pcm.length) return;
  try {
    await new Promise((resolve) => {
      const tx = db.transaction(STORE_CLIPS, 'readwrite');
      const store = tx.objectStore(STORE_CLIPS);
      store.put({ key, pcm, sampleRate, ts: Date.now() });
      const countReq = store.count();
      countReq.onsuccess = () => {
        if (countReq.result > MAX_CACHED_CLIPS) {
          const excess = countReq.result - MAX_CACHED_CLIPS;
          let removed = 0;
          const curReq = store.index('ts').openCursor();
          curReq.onsuccess = (ev) => {
            const cursor = ev.target.result;
            if (cursor && removed < excess) {
              cursor.delete();
              removed++;
              cursor.continue();
            }
          };
        }
      };
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // Ignore quota errors gracefully
  }
}

/** Decodes an uploaded WAV / MP3 / M4A / WebM / OGG file into 24kHz mono Float32Array. */
export async function decodeAudioFileTo24k(file) {
  const arrBuf = await file.arrayBuffer();
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  const ctx = new AudioCtx();
  try {
    const decoded = await ctx.decodeAudioData(arrBuf);
    const ch0 = decoded.getChannelData(0);
    let mono;
    if (decoded.numberOfChannels > 1) {
      const ch1 = decoded.getChannelData(1);
      mono = new Float32Array(ch0.length);
      for (let i = 0; i < ch0.length; i++) mono[i] = (ch0[i] + ch1[i]) * 0.5;
    } else {
      mono = new Float32Array(ch0);
    }
    return { pcm: prepareReferenceAudio(mono, decoded.sampleRate), sampleRate: TARGET_RATE };
  } finally {
    try { await ctx.close(); } catch { /* Ignore */ }
  }
}

/**
 * Interactive microphone voice recorder returning a `{ stop() -> Promise<{ pcm, sampleRate }> }` handle.
 * Works cleanly across Chrome, Safari/iPadOS, Edge, and Firefox.
 */
export async function startMicVoiceRecorder({ maxSeconds = 10, onLevel = null, onTick = null, onAutoStop = null } = {}) {
  if (!navigator.mediaDevices?.getUserMedia) {
    throw new Error('Microphone recording is not supported in this browser.');
  }
  const stream = await navigator.mediaDevices.getUserMedia({
    video: false,
    audio: {
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true,
      channelCount: 1
    }
  });

  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  const ctx = new AudioCtx();
  if (ctx.state === 'suspended') {
    await ctx.resume().catch(() => {});
  }

  const source = ctx.createMediaStreamSource(stream);
  const proc = ctx.createScriptProcessor(2048, 1, 1);
  const mute = ctx.createGain();
  mute.gain.value = 0;

  const chunks = [];
  const srcRate = ctx.sampleRate;
  let capturedSamples = 0;
  let stopped = false;

  const cleanup = () => {
    try { proc.onaudioprocess = null; proc.disconnect(); } catch { /* Ignore */ }
    try { mute.disconnect(); } catch { /* Ignore */ }
    try { source.disconnect(); } catch { /* Ignore */ }
    try { stream.getTracks().forEach((t) => t.stop()); } catch { /* Ignore */ }
    try { ctx.close(); } catch { /* Ignore */ }
  };

  const finalize = () => {
    if (stopped) return null;
    stopped = true;
    cleanup();
    const merged = new Float32Array(capturedSamples);
    let off = 0;
    for (const c of chunks) {
      merged.set(c, off);
      off += c.length;
    }
    return { pcm: prepareReferenceAudio(merged, srcRate), sampleRate: TARGET_RATE };
  };

  proc.onaudioprocess = (ev) => {
    if (stopped) return;
    const input = ev.inputBuffer.getChannelData(0);
    const copy = new Float32Array(input);
    chunks.push(copy);
    capturedSamples += copy.length;

    let sumSq = 0;
    for (let i = 0; i < copy.length; i++) sumSq += copy[i] * copy[i];
    const rms = Math.sqrt(sumSq / copy.length);
    const elapsedSec = capturedSamples / srcRate;

    if (onLevel) onLevel(Math.min(1, rms * 6.5));
    if (onTick) onTick(elapsedSec);

    if (elapsedSec >= maxSeconds) {
      const res = finalize();
      if (onAutoStop && res) onAutoStop(res);
    }
  };

  source.connect(proc);
  proc.connect(mute);
  mute.connect(ctx.destination);

  return {
    stop() {
      return finalize();
    },
    cancel() {
      if (stopped) return;
      stopped = true;
      cleanup();
    }
  };
}
