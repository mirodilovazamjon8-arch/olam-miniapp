// Olam CV — shriftlar, o‘lchash va PDF yaratish (jsPDF, matn tanlanadigan, A4).
import { layout, layoutLetter, drawPDF, fontsFor, FONTS, fullName } from './engine.js?v=c1';

const FILES = {}; // 'inter:r' → base64
let loader = (key) => fetch(new URL(`./fonts/${key.replace(':', '-')}.ttf?v=1`, import.meta.url)).then(r => { if (!r.ok) throw new Error('Shrift yuklanmadi'); return r.arrayBuffer(); }).then(b64);
export function setFontLoader(fn) { loader = fn; } // node testlari uchun
function b64(buf) { const u = new Uint8Array(buf); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); }
const pending = {};
export async function ensureFonts(fams) {
  const keys = []; for (const f of fams) keys.push(f + ':r', f + ':b');
  await Promise.all(keys.map(k => FILES[k] || (pending[k] ||= loader(k).then(d => { FILES[k] = d; }).finally(() => { delete pending[k]; }))));
}
let JS = null;
export function setJsPDF(ctor) { JS = ctor; }
const ctor = () => JS || window.jspdf.jsPDF;
function register(doc, added) {
  return (f, b) => {
    const key = f + (b ? ':b' : ':r');
    if (!added.has(key)) {
      if (!FILES[key]) throw new Error('Shrift yuklanmagan: ' + key);
      doc.addFileToVFS(key.replace(':', '-') + '.ttf', FILES[key]);
      doc.addFont(key.replace(':', '-') + '.ttf', f, b ? 'bold' : 'normal');
      added.add(key);
    }
    doc.setFont(f, b ? 'bold' : 'normal');
  };
}
// o‘lchagich: bitta jsPDF hujjati, kesh bilan
let MD = null, MS = null; const cache = new Map();
export function measurer() {
  if (!MD) { MD = new (ctor())({ unit: 'pt', format: 'a4' }); MS = register(MD, new Set()); }
  return {
    w(s, f, b, z) {
      const k = f + (b ? 1 : 0) + '|' + z + '|' + s; let v = cache.get(k);
      if (v === undefined) { MS(f, b); MD.setFontSize(z); v = MD.getTextWidth(s); if (cache.size > 40000) cache.clear(); cache.set(k, v); }
      return v;
    },
  };
}
export async function render(cv) { await ensureFonts(fontsFor(cv)); return layout(cv, measurer()); }
export async function renderLetter(letter, cv) { await ensureFonts(fontsFor(cv || {})); return layoutLetter(letter, cv, measurer()); }

function newDoc(title, lang, subject) {
  const doc = new (ctor())({ unit: 'pt', format: 'a4', orientation: 'portrait', compress: true, putOnlyUsedFonts: true });
  doc.setProperties({ title, subject, author: title.split(' — ')[0], creator: 'Olam CV · @onesuperapp', keywords: 'CV, resume' });
  try { doc.setLanguage({ uz: 'uz', ru: 'ru', en: 'en-US', tr: 'tr', de: 'de' }[lang] || 'en-US'); } catch {}
  return doc;
}
export async function makePdf(cv) {
  const L = await render(cv);
  const name = fullName(L.cv.p) || 'CV';
  const doc = newDoc(name + ' — CV', L.cv.lang, L.cv.p.headline || 'CV');
  drawPDF(doc, L.pages, register(doc, new Set()));
  return { bytes: doc.output('arraybuffer'), pages: L.pages.length, name: (name + ' CV').trim() };
}
export async function makeLetterPdf(letter, cv) {
  const L = await renderLetter(letter, cv);
  const p = { ...(cv?.p || {}) }; for (const [k, v] of Object.entries(letter.p || {})) if (v) p[k] = v;
  const name = fullName(p) || 'Cover letter';
  const doc = newDoc(name + ' — Cover letter', letter.lang, letter.company || '');
  drawPDF(doc, L.pages, register(doc, new Set()));
  return { bytes: doc.output('arraybuffer'), pages: L.pages.length, name: (name + ' Cover letter').trim() };
}
export { FONTS };
