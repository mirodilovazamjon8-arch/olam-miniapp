// Olam — fonni olib tashlash. Brauzer ichida ishlaydi, rasm hech qayerga yuborilmaydi.
// Model: U²-Net-p (Apache-2.0), 4.5 MB, 320×320.
const ORT = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.20.1/dist/';
const MODEL_URL = 'https://huggingface.co/BritishWerewolf/U-2-Netp/resolve/7112208dbac3a3642496c8d54e2f0f9bb3dc1dc8/onnx/model.onnx';
const S = 320, MEAN = [0.485, 0.456, 0.406], STD = [0.229, 0.224, 0.225];

importScripts(ORT + 'ort.wasm.min.js');
ort.env.wasm.wasmPaths = ORT;
ort.env.wasm.numThreads = 1;

let session = null, loading = null;

async function fetchModel() {
  let cache = null;
  try { cache = await caches.open('olam-bg-v1'); const hit = await cache.match(MODEL_URL); if (hit) return new Uint8Array(await hit.arrayBuffer()); } catch (_) { cache = null; }
  const r = await fetch(MODEL_URL, { mode: 'cors' });
  if (!r.ok || !r.body) throw new Error('model ' + r.status);
  const total = +r.headers.get('content-length') || 4574861;
  const reader = r.body.getReader(); const parts = []; let got = 0, last = -1;
  for (;;) {
    const { done, value } = await reader.read(); if (done) break;
    parts.push(value); got += value.length;
    const pct = Math.min(99, Math.round(got / total * 100)); if (pct !== last) { last = pct; postMessage({ type: 'progress', pct }); }
  }
  const buf = new Uint8Array(got); let o = 0; for (const p of parts) { buf.set(p, o); o += p.length; }
  if (cache) { try { await cache.put(MODEL_URL, new Response(buf.slice(), { headers: { 'content-type': 'application/octet-stream' } })); } catch (_) {} }
  return buf;
}

function load() {
  if (session) return Promise.resolve(session);
  if (!loading) {
    loading = fetchModel()
      .then(b => ort.InferenceSession.create(b, { executionProviders: ['wasm'], graphOptimizationLevel: 'all' }))
      .then(s => { session = s; postMessage({ type: 'ready' }); return s; })
      .catch(e => { loading = null; throw e; });
  }
  return loading;
}

self.onmessage = async e => {
  const { id, buf } = e.data || {};
  try {
    const s = await load();
    const px = new Uint8ClampedArray(buf); // 320×320 RGBA
    const x = new Float32Array(3 * S * S);
    for (let i = 0; i < S * S; i++) for (let c = 0; c < 3; c++) x[c * S * S + i] = (px[i * 4 + c] / 255 - MEAN[c]) / STD[c];
    const out = await s.run({ [s.inputNames[0]]: new ort.Tensor('float32', x, [1, 3, S, S]) });
    const d = out[s.outputNames[0]].data;
    let mn = Infinity, mx = -Infinity; for (let i = 0; i < d.length; i++) { const v = d[i]; if (v < mn) mn = v; if (v > mx) mx = v; }
    const k = 1 / ((mx - mn) || 1);
    const m = new Uint8ClampedArray(S * S * 4);
    for (let i = 0; i < S * S; i++) { let a = (d[i] - mn) * k; a = a < 0.04 ? 0 : a > 0.96 ? 1 : a; m[i * 4 + 3] = Math.round(a * 255); }
    self.postMessage({ type: 'done', id, w: S, h: S, buf: m.buffer }, [m.buffer]);
  } catch (err) {
    self.postMessage({ type: 'error', id, msg: String((err && err.message) || err) });
  }
};
