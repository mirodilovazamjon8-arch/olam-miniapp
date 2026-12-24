// Olam QR — dizayn: shablonlar, QRCodeStyling sozlamalari, kontrast va skanerlanishni tekshirish.

export const DOTS = [['square', 'Kvadrat'], ['dots', 'Nuqta'], ['rounded', 'Yumaloq'], ['extra-rounded', 'Silliq'], ['classy', 'Klassik'], ['classy-rounded', 'Nafis']];
export const CORNERS = [['square', 'Kvadrat'], ['extra-rounded', 'Yumaloq'], ['dot', 'Doira']];
export const CDOTS = [['square', 'Kvadrat'], ['dot', 'Doira']];
export const MARGINS = [['s', 'Kichik', 0.04], ['m', 'O‘rta', 0.07], ['l', 'Katta', 0.11]];
export const SIZES = [512, 1024, 2048];

const base = { fg: '#0e0b14', fg2: '', eye: '', bg: '#ffffff', dot: 'square', cs: 'square', cd: 'square', logo: 'none', logoData: '', logoSize: 0.28, margin: 'm', size: 1024 };
// premium:true bo‘lgan shablonlar kelajakda Premium uchun (hozir hammasi bepul).
export const TEMPLATES = [
  { id: 'classic', name: 'Klassik', d: { fg: '#000000' } },
  { id: 'one', name: 'Olam', d: { fg: '#7c3aed', eye: '#0e0b14', dot: 'rounded', cs: 'extra-rounded', cd: 'dot', logo: 'one' } },
  { id: 'dots', name: 'Nuqtali', d: { fg: '#0e0b14', dot: 'dots', cs: 'extra-rounded', cd: 'dot' } },
  { id: 'smooth', name: 'Silliq', d: { fg: '#1f1b2e', dot: 'extra-rounded', cs: 'extra-rounded', cd: 'square' } },
  { id: 'grad', name: 'Gradient', d: { fg: '#7c3aed', fg2: '#14051f', dot: 'rounded', cs: 'extra-rounded', cd: 'dot' } },
  { id: 'night', name: 'Tun', d: { fg: '#0e0b14', eye: '#7c3aed', bg: '#f3effa', dot: 'classy-rounded', cs: 'extra-rounded', cd: 'dot' } },
  { id: 'gold', name: 'Oltin', d: { fg: '#5a3a12', eye: '#9a5b14', bg: '#fff8ec', dot: 'rounded', cs: 'extra-rounded', cd: 'dot' } },
  { id: 'ocean', name: 'Okean', d: { fg: '#0b4f6c', fg2: '#0a6f96', dot: 'classy', cs: 'square', cd: 'square' } },
  { id: 'ruby', name: 'Yoqut', d: { fg: '#8f1d3a', dot: 'extra-rounded', cs: 'dot', cd: 'dot' } },
  { id: 'mono', name: 'Mono', d: { fg: '#111111', bg: '#f7f7f7', dot: 'square', cs: 'extra-rounded', cd: 'square', logo: 'one' } },
].map(t => ({ premium: false, ...t, d: { ...base, ...t.d } }));
export const defaultDesign = () => ({ ...TEMPLATES[1].d, tpl: 'one' });
export const fromTemplate = (id, cur = {}) => { const t = TEMPLATES.find(x => x.id === id) || TEMPLATES[0]; return { ...t.d, logoData: cur.logoData || '', logo: t.d.logo === 'one' ? 'one' : (cur.logo === 'custom' && cur.logoData ? 'custom' : t.d.logo), size: cur.size || 1024, tpl: t.id }; };
export const ONE_LOGO = '../assets/one-icon.png';

const lum = hex => { const v = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
// Kontrast: eng yomon rang juftligi bo‘yicha. inverted — oldingi rang fondan ochroq.
export function contrast(d) {
  const cols = [d.fg, d.fg2, d.eye].filter(Boolean);
  const r = Math.min(...cols.map(c => ratio(c, d.bg)));
  const inverted = cols.some(c => lum(c) > lum(d.bg));
  return { r: Math.round(r * 10) / 10, inverted, ok: r >= 3.2 && !inverted, weak: r < 3.2 };
}

// qrcode-generator matnni UTF-8 ga o‘girmaydi (‘ ’ — “ kabi belgilar buziladi) — baytlarni o‘zimiz tayyorlaymiz.
const enc = new TextEncoder();
export const utf8 = s => { const b = enc.encode(s); if (b.length === s.length) return s; let o = ''; for (let i = 0; i < b.length; i += 4096) o += String.fromCharCode.apply(null, b.subarray(i, i + 4096)); return o; };
const CAP = { L: 2953, M: 2331, Q: 1663, H: 1273 };
export const ecLevel = d => (d.logo === 'one' || (d.logo === 'custom' && d.logoData) ? 'H' : 'Q');
// Sig‘imni tekshirish: { n: baytlar, cap: maksimum, ok }
export function capacity(content, d) { const n = enc.encode(content || '').length, cap = CAP[ecLevel(d)]; return { n, cap, ok: n <= cap }; }

export function options(content, d, size = 300, type = 'svg') {
  const logo = d.logo === 'one' ? ONE_LOGO : d.logo === 'custom' && d.logoData ? d.logoData : '';
  const m = (MARGINS.find(x => x[0] === d.margin) || MARGINS[1])[2];
  const grad = d.fg2 ? { type: 'linear', rotation: Math.PI / 4, colorStops: [{ offset: 0, color: d.fg }, { offset: 1, color: d.fg2 }] } : undefined;
  return {
    width: size, height: size, type, data: utf8(content), margin: Math.round(size * m),
    qrOptions: { errorCorrectionLevel: ecLevel(d) },
    image: logo || undefined,
    imageOptions: { hideBackgroundDots: true, imageSize: Math.min(0.4, Math.max(0.15, +d.logoSize || 0.28)), margin: Math.round(size / 110), crossOrigin: 'anonymous', saveAsBlob: true },
    dotsOptions: { type: d.dot, color: d.fg, gradient: grad },
    cornersSquareOptions: { type: d.cs, color: d.eye || d.fg, gradient: d.eye ? undefined : grad },
    cornersDotOptions: { type: d.cd, color: d.eye || d.fg, gradient: d.eye ? undefined : grad },
    backgroundOptions: { color: d.bg },
  };
}
export const make = (content, d, size, type) => new window.QRCodeStyling(options(content, d, size, type));

// Fayl: png | jpg | svg → Blob
export async function exportBlob(content, d, fmt, size) {
  const q = make(content, d, size, fmt === 'svg' ? 'svg' : 'canvas');
  const blob = await q.getRawData(fmt === 'jpg' ? 'jpeg' : fmt);
  if (!blob || !blob.size) throw new Error('Faylni tayyorlab bo‘lmadi');
  return fmt === 'svg' ? new Blob([await blob.text()], { type: 'image/svg+xml' }) : blob;
}

// ------------------------------------------------------------ QR o‘qish (skaner va tekshiruv uchun)
let jsqrP = null;
export function loadJsQR() {
  if (window.jsQR) return Promise.resolve(window.jsQR);
  return jsqrP ||= new Promise((ok, no) => { const s = document.createElement('script'); s.src = './lib/jsqr.js?v=1'; s.onload = () => ok(window.jsQR); s.onerror = () => { jsqrP = null; no(new Error('Skaner kutubxonasi yuklanmadi. Internetni tekshiring.')); }; document.head.append(s); });
}
let bd = null;
async function native() {
  if (bd !== null) return bd;
  try { bd = 'BarcodeDetector' in window && (await window.BarcodeDetector.getSupportedFormats()).includes('qr_code') ? new window.BarcodeDetector({ formats: ['qr_code'] }) : false; } catch { bd = false; }
  return bd;
}
// source: canvas | ImageBitmap | HTMLVideoElement. Qaytaradi: matn yoki null.
const work = document.createElement('canvas'), wctx = work.getContext('2d', { willReadFrequently: true });
export async function decode(source, w, h, { tries = 1 } = {}) {
  const det = await native();
  if (det) { try { const r = await det.detect(source); if (r && r[0] && r[0].rawValue) return r[0].rawValue; } catch {} }
  const jsQR = await loadJsQR();
  const scales = tries > 1 ? [900, 600, 1400, 400] : [720];
  for (const max of scales) {
    const k = Math.min(1, max / Math.max(w, h)), cw = Math.max(1, Math.round(w * k)), ch = Math.max(1, Math.round(h * k));
    work.width = cw; work.height = ch; wctx.fillStyle = '#fff'; wctx.fillRect(0, 0, cw, ch); wctx.drawImage(source, 0, 0, cw, ch);
    const img = wctx.getImageData(0, 0, cw, ch);
    const r = jsQR(img.data, cw, ch, { inversionAttempts: tries > 1 ? 'attemptBoth' : 'dontInvert' });
    if (r && r.data) return r.data;
    if (tries < 2) break;
  }
  return null;
}
export async function decodeBlob(blob) {
  const bmp = await createImageBitmap(blob);
  try { return await decode(bmp, bmp.width, bmp.height, { tries: 3 }); } finally { bmp.close?.(); }
}
// Yaratilgan QR haqiqatan o‘qiladimi: PNG ga chizib, qayta dekodlab, matn bilan solishtiradi.
export async function verify(content, d) {
  const blob = await exportBlob(content, d, 'png', 640);
  const got = await decodeBlob(blob);
  return { ok: got === content, got };
}
