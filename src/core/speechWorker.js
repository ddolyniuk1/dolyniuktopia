/**
 * Web Worker running local browser speech-to-text for browsers without native
 * Web SpeechRecognition (such as Mozilla Firefox).
 * Uses Transformers.js + onnx-community/moonshine-tiny-ONNX (~27 MB q8, cached in browser).
 */

const TRANSFORMERS_CDN = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3/dist/transformers.min.js';
const MODEL_ID = 'onnx-community/moonshine-tiny-ONNX';

let pipelinePromise = null;
let transcriber = null;

async function ensureTranscriber() {
  if (transcriber) return transcriber;
  if (!pipelinePromise) {
    pipelinePromise = (async () => {
      const { pipeline, env } = await import(TRANSFORMERS_CDN);
      // Single-threaded WASM avoids SharedArrayBuffer COOP/COEP header requirements
      if (env?.backends?.onnx?.wasm) {
        env.backends.onnx.wasm.numThreads = 1;
        env.backends.onnx.wasm.proxy = false;
      }

      const fileTotals = new Map();
      const fileLoaded = new Map();
      let lastPct = -1;

      transcriber = await pipeline('automatic-speech-recognition', MODEL_ID, {
        dtype: 'q8',
        device: 'wasm',
        progress_callback: (info) => {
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
        }
      });
      self.postMessage({ type: 'ready', model: MODEL_ID });
      return transcriber;
    })();
  }
  return pipelinePromise;
}

self.onmessage = async (event) => {
  const msg = event.data || {};
  if (msg.type === 'init') {
    try {
      await ensureTranscriber();
    } catch (err) {
      pipelinePromise = null;
      self.postMessage({ type: 'error', error: err?.message || String(err) });
    }
    return;
  }

  if (msg.type === 'transcribe') {
    try {
      const model = await ensureTranscriber();
      const pcm = msg.audio instanceof Float32Array ? msg.audio : new Float32Array(msg.audio);
      const out = await model(pcm);
      const raw = (out?.text || '').replace(/\[[^\]]*\]|\([^)]*\)/g, ' ').trim();
      self.postMessage({ type: 'transcript', id: msg.id, text: raw });
    } catch (err) {
      self.postMessage({ type: 'error', id: msg.id, error: err?.message || String(err) });
    }
  }
};
