// Olam HALAL — kamera skaneri (BarcodeDetector → ZXing zaxira) va tarkib OCR (tesseract.js).
const FORMATS = ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'qr_code'];
let zxP = null,
  tessP = null;
const loadScript = src =>
  new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = src;
    s.onload = res;
    s.onerror = () => rej(new Error('load ' + src));
    document.head.appendChild(s);
  });
const libUrl = f => new URL('./lib/' + f, import.meta.url).href;
export const loadZXing = () =>
  (zxP ||= window.ZXing
    ? Promise.resolve(window.ZXing)
    : loadScript(libUrl('zxing.min.js?v=0.21.3'))
        .then(() => window.ZXing)
        .catch(e => {
          zxP = null;
          throw e;
        }));

async function nativeDetector() {
  if (!('BarcodeDetector' in window)) return null;
  try {
    const sup = await window.BarcodeDetector.getSupportedFormats();
    const f = FORMATS.filter(x => sup.includes(x));
    if (!f.includes('ean_13')) return null;
    return new window.BarcodeDetector({ formats: f });
  } catch {
    return null;
  }
}
function zxReader(ZX) {
  const hints = new Map();
  const F = ZX.BarcodeFormat;
  hints.set(ZX.DecodeHintType.POSSIBLE_FORMATS, [F.EAN_13, F.EAN_8, F.UPC_A, F.UPC_E, F.QR_CODE]);
  hints.set(ZX.DecodeHintType.TRY_HARDER, true);
  const r = new ZX.MultiFormatReader();
  r.setHints(hints);
  return r;
}
function zxDecodeCanvas(ZX, reader, canvas) {
  try {
    const src = new ZX.HTMLCanvasElementLuminanceSource(canvas);
    const bmp = new ZX.BinaryBitmap(new ZX.HybridBinarizer(src));
    const res = reader.decodeWithState(bmp);
    return {
      text: res.getText(),
      format: String(ZX.BarcodeFormat[res.getBarcodeFormat()] || '').toLowerCase()
    };
  } catch {
    return null;
  } finally {
    try {
      reader.reset();
    } catch {}
  }
}

// Jonli skaner. onResult({text, format}) bir marta chaqiriladi.
export class Scanner {
  constructor(video, { onResult, onError, onState }) {
    this.video = video;
    this.onResult = onResult;
    this.onError = onError;
    this.onState = onState || (() => {});
    this.stream = null;
    this.stopped = false;
    this.canvas = document.createElement('canvas');
    this.ctx = this.canvas.getContext('2d', { willReadFrequently: true });
    this.torchOn = false;
  }
  async start() {
    if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error('nocam'), { code: 'nocam' });
    this.onState('starting');
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } }
      });
    } catch (e) {
      const code =
        e && (e.name === 'NotAllowedError' || e.name === 'SecurityError')
          ? 'denied'
          : e && e.name === 'NotFoundError'
            ? 'nocam'
            : 'camfail';
      throw Object.assign(new Error(code), { code });
    }
    if (this.stopped) return this.stop();
    this.video.srcObject = this.stream;
    this.video.setAttribute('playsinline', '');
    this.video.muted = true;
    await this.video.play().catch(() => {});
    this.track = this.stream.getVideoTracks()[0];
    try {
      const caps = this.track.getCapabilities?.() || {};
      this.canTorch = !!caps.torch;
      if (caps.focusMode && caps.focusMode.includes('continuous'))
        await this.track.applyConstraints({ advanced: [{ focusMode: 'continuous' }] });
    } catch {}
    this.det = await nativeDetector();
    if (!this.det) {
      try {
        const ZX = await loadZXing();
        this.ZX = ZX;
        this.reader = zxReader(ZX);
      } catch {
        throw Object.assign(new Error('lib'), { code: 'lib' });
      }
    }
    this.onState('running', { engine: this.det ? 'native' : 'zxing', torch: this.canTorch });
    this.loop();
  }
  async loop() {
    let lastHit = '',
      hits = 0;
    while (!this.stopped) {
      const t0 = performance.now();
      const v = this.video;
      if (v.readyState >= 2 && v.videoWidth) {
        let res = null;
        try {
          if (this.det) {
            const r = await this.det.detect(v);
            if (r && r[0]) res = { text: r[0].rawValue, format: r[0].format };
          } else {
            // Markaziy qism (tezroq) — kadrning 80% x 60%
            const W = v.videoWidth,
              H = v.videoHeight;
            const cw = Math.round(W * 0.8),
              ch = Math.round(H * 0.6);
            const sc = Math.min(1, 900 / cw);
            this.canvas.width = Math.round(cw * sc);
            this.canvas.height = Math.round(ch * sc);
            this.ctx.drawImage(
              v,
              (W - cw) / 2,
              (H - ch) / 2,
              cw,
              ch,
              0,
              0,
              this.canvas.width,
              this.canvas.height
            );
            res = zxDecodeCanvas(this.ZX, this.reader, this.canvas);
          }
        } catch {}
        if (res && res.text) {
          // 1D kodlar uchun ikki marta bir xil o‘qilishini kutamiz (xato o‘qishni kamaytiradi)
          const oneD = res.format !== 'qr_code';
          if (!oneD || res.text === lastHit) hits++;
          else hits = 1;
          lastHit = res.text;
          if (!oneD || hits >= 2) {
            this.stop();
            this.onResult(res);
            return;
          }
        }
      }
      const dt = performance.now() - t0;
      await new Promise(r => setTimeout(r, Math.max(60, (this.det ? 120 : 180) - dt)));
    }
  }
  async torch() {
    if (!this.track || !this.canTorch) return false;
    this.torchOn = !this.torchOn;
    try {
      await this.track.applyConstraints({ advanced: [{ torch: this.torchOn }] });
    } catch {
      this.torchOn = false;
    }
    return this.torchOn;
  }
  stop() {
    this.stopped = true;
    try {
      this.stream?.getTracks().forEach(t => t.stop());
    } catch {}
    this.stream = null;
    try {
      this.video.srcObject = null;
    } catch {}
  }
}

// Rasmdan (galereya/kamera surati) shtrix-kodni o‘qish
export async function decodeImageFile(file) {
  const img = await fileToImage(file);
  const det = await nativeDetector();
  if (det) {
    try {
      const r = await det.detect(img);
      if (r && r[0]) return { text: r[0].rawValue, format: r[0].format };
    } catch {}
  }
  const ZX = await loadZXing();
  const reader = zxReader(ZX);
  const c = document.createElement('canvas');
  const ctx = c.getContext('2d', { willReadFrequently: true });
  for (const max of [1400, 900, 2000]) {
    const sc = Math.min(1, max / Math.max(img.width, img.height));
    c.width = Math.round(img.width * sc);
    c.height = Math.round(img.height * sc);
    ctx.drawImage(img, 0, 0, c.width, c.height);
    const r = zxDecodeCanvas(ZX, reader, c);
    if (r) return r;
  }
  return null;
}
export function fileToImage(file) {
  return new Promise((res, rej) => {
    if (!file || !/^image\//.test(file.type || 'image/')) return rej(new Error('type'));
    const u = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      res(img);
      setTimeout(() => URL.revokeObjectURL(u), 2000);
    };
    img.onerror = () => {
      URL.revokeObjectURL(u);
      rej(new Error('img'));
    };
    img.src = u;
  });
}
// Xavfsiz yuklash: rasmni qayta chizib (EXIF/metama’lumotlarsiz) JPEG’ga siqish
export async function compressImage(file, max = 1280, quality = 0.82, limit = 650e3) {
  const img = await fileToImage(file);
  let sc = Math.min(1, max / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  for (let i = 0; i < 5; i++) {
    c.width = Math.round(img.width * sc);
    c.height = Math.round(img.height * sc);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    const url = c.toDataURL('image/jpeg', quality);
    if (url.length * 0.75 < limit) return url;
    sc *= 0.75;
    quality = Math.max(0.6, quality - 0.08);
  }
  throw new Error('big');
}

// ---------- OCR
export const OCR_LANGS = [
  ['uzb+eng', 'O‘zbek (lotin)'],
  ['uzb_cyrl+rus', 'Ўзбек (кирилл)'],
  ['rus+eng', 'Русский'],
  ['eng', 'English'],
  ['ara+eng', 'العربية']
];
const loadTess = () =>
  (tessP ||= window.Tesseract
    ? Promise.resolve(window.Tesseract)
    : loadScript(libUrl('tesseract.min.js?v=7.0.0'))
        .then(() => window.Tesseract)
        .catch(e => {
          tessP = null;
          throw e;
        }));
// OCR uchun tasvirni tayyorlash: kulrang + kontrast, 1800px gacha
async function prepForOcr(file) {
  const img = await fileToImage(file);
  const sc = Math.min(1, 1800 / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = Math.round(img.width * sc);
  c.height = Math.round(img.height * sc);
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, c.width, c.height);
  try {
    const d = ctx.getImageData(0, 0, c.width, c.height);
    const a = d.data;
    for (let i = 0; i < a.length; i += 4) {
      let g = 0.299 * a[i] + 0.587 * a[i + 1] + 0.114 * a[i + 2];
      g = Math.max(0, Math.min(255, (g - 128) * 1.35 + 128));
      a[i] = a[i + 1] = a[i + 2] = g;
    }
    ctx.putImageData(d, 0, 0);
  } catch {}
  return c;
}
export async function ocr(file, langs, onProgress) {
  const T = await loadTess();
  const canvas = await prepForOcr(file);
  const worker = await T.createWorker(langs.split('+'), 1, {
    workerPath: libUrl('tesseract-worker.min.js?v=7.0.0'),
    logger: m => {
      if (onProgress && m && typeof m.progress === 'number') onProgress(m.status, m.progress);
    }
  });
  try {
    const { data } = await worker.recognize(canvas);
    return {
      text: (data.text || '')
        .replace(/[ \t]+/g, ' ')
        .replace(/\n{2,}/g, '\n')
        .trim(),
      confidence: Math.round(data.confidence || 0)
    };
  } finally {
    try {
      await worker.terminate();
    } catch {}
  }
}
