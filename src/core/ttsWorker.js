/**
 * Local Browser Studio AI Text-to-Speech Web Worker powered by Kokoro-82M (ONNX).
 * Runs 100% locally in the browser via WebGPU or single-threaded WASM (cached permanently
 * after first download; zero API keys, works on Chrome, Safari, iPad, Edge, & Firefox).
 */

const KOKORO_CDN = 'https://cdn.jsdelivr.net/npm/kokoro-js@1/+esm';
const MODEL_ID = 'onnx-community/Kokoro-82M-v1.0-ONNX';

let initPromise = null;
let ttsEngine = null;
let activeDevice = 'wasm';
let busy = false;
let pendingJob = null;

async function detectBestDevice() {
  try {
    if (typeof navigator !== 'undefined' && navigator.gpu) {
      const adapter = await navigator.gpu.requestAdapter();
      if (adapter) return 'webgpu';
    }
  } catch {
    // Fall back safely to WASM
  }
  return 'wasm';
}

async function ensureTTS() {
  if (ttsEngine) return ttsEngine;
  if (!initPromise) {
    initPromise = (async () => {
      const mod = await import(KOKORO_CDN);
      const KokoroTTS = mod.KokoroTTS || mod.default?.KokoroTTS || mod.default;
      if (!KokoroTTS || typeof KokoroTTS.from_pretrained !== 'function') {
        throw new Error('KokoroTTS module failed to expose from_pretrained');
      }

      const fileTotals = new Map();
      const fileLoaded = new Map();
      let lastPct = -1;

      const onProgress = (info) => {
        if (!info?.file) return;
        if (typeof info.loaded === 'number' && typeof info.total === 'number' && info.total > 0) {
          fileLoaded.set(info.file, info.loaded);
          fileTotals.set(info.file, info.total);
          let sumLoaded = 0;
          let sumTotal = 0;
          for (const f of fileTotals.keys()) {
            sumLoaded += fileLoaded.get(f) || 0;
            sumTotal += fileTotals.get(f) || 0;
          }
          const pct = Math.min(99, Math.round((sumLoaded / Math.max(1, sumTotal)) * 100));
          if (pct !== lastPct) {
            lastPct = pct;
            self.postMessage({ type: 'progress', progress: pct, file: info.file });
          }
        }
      };

      const preferredDevice = await detectBestDevice();
      try {
        activeDevice = preferredDevice;
        ttsEngine = await KokoroTTS.from_pretrained(MODEL_ID, {
          dtype: preferredDevice === 'webgpu' ? 'fp32' : 'q8',
          device: preferredDevice,
          progress_callback: onProgress
        });
      } catch (firstErr) {
        if (preferredDevice !== 'wasm') {
          activeDevice = 'wasm';
          ttsEngine = await KokoroTTS.from_pretrained(MODEL_ID, {
            dtype: 'q8',
            device: 'wasm',
            progress_callback: onProgress
          });
        } else {
          throw firstErr;
        }
      }

      const voices = ttsEngine.voices ? Object.keys(ttsEngine.voices) : [];
      self.postMessage({ type: 'ready', model: MODEL_ID, device: activeDevice, voices });
      return ttsEngine;
    })();
  }
  return initPromise;
}

async function processQueue() {
  if (busy || !pendingJob) return;
  busy = true;
  while (pendingJob) {
    const job = pendingJob;
    pendingJob = null;
    try {
      const tts = await ensureTTS();
      const voice = tts.voices && tts.voices[job.voice] ? job.voice : 'af_heart';
      const result = await tts.generate(job.text, {
        voice,
        speed: job.speed || 1.0
      });
      const pcm = result?.audio instanceof Float32Array ? result.audio : new Float32Array(result?.audio || []);
      const sampleRate = result?.sampling_rate || 24000;
      // Copy into fresh buffer so transfer is always safe
      const out = new Float32Array(pcm.length);
      out.set(pcm);
      self.postMessage(
        { type: 'audio', id: job.id, cacheKey: job.cacheKey, pcm: out, sampleRate },
        [out.buffer]
      );
    } catch (err) {
      self.postMessage({ type: 'error', id: job.id, error: err?.message || String(err) });
    }
  }
  busy = false;
}

self.onmessage = async (event) => {
  const msg = event.data || {};
  if (msg.type === 'init') {
    try {
      await ensureTTS();
    } catch (err) {
      initPromise = null;
      self.postMessage({ type: 'error', error: err?.message || String(err) });
    }
    return;
  }

  if (msg.type === 'cancel') {
    pendingJob = null;
    return;
  }

  if (msg.type === 'speak') {
    // Latest-wins queue: skip stale prompts if user rapidly clicks
    pendingJob = {
      id: msg.id,
      text: msg.text,
      voice: msg.voice || 'af_heart',
      speed: msg.speed || 1.0,
      cacheKey: msg.cacheKey || ''
    };
    processQueue();
  }
};
