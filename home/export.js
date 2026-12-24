// Olam HOME — eksport: 2D reja PNG, 3D rasm, PDF (kutubxonasiz), JSON, ulashish havolasi, fayl yetkazish.
import { drawPlan, fitView } from './plan2d.js?v=h3';
import { stats, fmtArea, area, ROOM_TYPES, PROJECT_TYPES, clone, uid, VERSION } from './model.js?v=h3';

const tgw = () => window.Telegram?.WebApp;
export const safeName = s => (String(s || 'loyiha').normalize('NFKD').replace(/[‘’ʻʼ']/g, '').replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-').slice(0, 40) || 'loyiha');
const fmtD = t => new Date(t || Date.now()).toLocaleDateString('uz-UZ', { day: '2-digit', month: '2-digit', year: 'numeric' });

// ---------------------------------------------------------------- 2D reja rasmi
export function planCanvas(p, fi, { W = 1200, H = 850, scale = 2, unit = 'm' } = {}) {
  const c = document.createElement('canvas'); c.width = W * scale; c.height = H * scale; const ctx = c.getContext('2d'); ctx.scale(scale, scale);
  const head = 70, foot = 40, f = p.floors[fi], s = stats(p);
  ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.translate(0, head); const ph = H - head - foot;
  const v = fitView(p, fi, W, ph, 50);
  drawPlan(ctx, p, fi, v, { W, H: ph, grid: false, dims: true, unit, bgColor: '#ffffff', ghost: false });
  ctx.restore();
  ctx.fillStyle = '#7c3aed'; ctx.fillRect(0, 0, W, 6);
  ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
  ctx.fillStyle = '#7c3aed'; ctx.font = '900 15px Inter, system-ui, sans-serif'; ctx.fillText('Olam HOME', 28, 32);
  ctx.fillStyle = '#17131f'; ctx.font = '800 22px Inter, system-ui, sans-serif'; ctx.fillText(p.name, 28, 58);
  const fa = f.rooms.filter(r => !['balcony', 'terrace'].includes(r.type)).reduce((a, r) => a + area(r.poly), 0);
  ctx.textAlign = 'right'; ctx.fillStyle = '#615b70'; ctx.font = '600 14px Inter, system-ui, sans-serif';
  ctx.fillText(`${f.name} · ${fmtArea(fa)} · ${f.rooms.length} xona`, W - 28, 32); ctx.fillText(`Jami: ${fmtArea(s.area)} · ${s.floors} qavat · ${fmtD(p.updatedAt)}`, W - 28, 56);
  // masshtab chizig'i
  let m = 1; while (m * 100 * v.s < 70) m *= m === 1 ? 2 : m === 2 ? 2.5 : 2; const bw = m * 100 * v.s, y = H - 18;
  ctx.fillStyle = '#17131f'; ctx.fillRect(28, y - 6, bw, 6); ctx.fillStyle = '#fff'; ctx.fillRect(28 + bw / 2, y - 5, bw / 2 - 1, 4);
  ctx.textAlign = 'left'; ctx.fillStyle = '#615b70'; ctx.font = '600 12px Inter, system-ui, sans-serif'; ctx.fillText(`${m} m`, 36 + bw, y);
  ctx.textAlign = 'right'; ctx.fillText('olam-miniapp.vercel.app/home', W - 28, y);
  return c;
}
export const canvasBlob = (c, type = 'image/png', q = .92) => new Promise(res => c.toBlob(b => res(b), type, q));
export const dataURLBlob = url => { const [h, d] = url.split(','), mime = /:(.*?);/.exec(h)[1], bin = atob(d), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new Blob([u], { type: mime }); };
const dataURLBytes = url => { const bin = atob(url.split(',')[1]), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; };

// ---------------------------------------------------------------- PDF (minimal yozuvchi: Helvetica + JPEG)
const latin = s => String(s ?? '').replace(/[‘’ʻʼ`´]/g, "'").replace(/[“”«»]/g, '"').replace(/[–—]/g, '-').replace(/…/g, '...').replace(/·/g, '-');
function pdfStr(s) { let o = ''; for (const ch of latin(s)) { const c = ch.charCodeAt(0); if (c > 255) { o += '?'; continue; } o += ch === '(' || ch === ')' || ch === '\\' ? '\\' + ch : ch; } return '(' + o + ')'; }
class PDF {
  constructor() { this.objs = []; this.pages = []; this.fonts = [this.add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'), this.add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>')]; this.pagesId = this.add(null); }
  add(body) { this.objs.push(body); return this.objs.length; }
  image(jpeg, w, h) { return { id: this.add({ dict: `<< /Type /XObject /Subtype /Image /Width ${w} /Height ${h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>`, bin: jpeg }), w, h }; }
  page(W = 842, H = 595) { const pg = { W, H, ops: [], imgs: [] }; this.pages.push(pg); const api = {
    rect: (x, y, w, h, rgb) => { pg.ops.push(`${rgb.map(v => (v / 255).toFixed(3)).join(' ')} rg ${x} ${H - y - h} ${w} ${h} re f`); return api; },
    line: (x1, y1, x2, y2, rgb = [230, 225, 240], wd = .8) => { pg.ops.push(`${rgb.map(v => (v / 255).toFixed(3)).join(' ')} RG ${wd} w ${x1} ${H - y1} m ${x2} ${H - y2} l S`); return api; },
    text: (t, x, y, size = 11, { bold = false, rgb = [23, 19, 31], align = 'left', maxW = 0 } = {}) => {
      let s = latin(t); const wOf = str => str.length * size * (bold ? .56 : .52);
      if (maxW) while (s.length > 3 && wOf(s) > maxW) s = s.slice(0, -2) + '…'.replace('…', '.');
      const xx = align === 'right' ? x - wOf(s) : align === 'center' ? x - wOf(s) / 2 : x;
      pg.ops.push(`BT /F${bold ? 2 : 1} ${size} Tf ${rgb.map(v => (v / 255).toFixed(3)).join(' ')} rg ${xx.toFixed(1)} ${(H - y).toFixed(1)} Td ${pdfStr(s)} Tj ET`); return api;
    },
    img: (im, x, y, w, h) => { const n = 'Im' + im.id; pg.imgs.push([n, im.id]); pg.ops.push(`q ${w.toFixed(1)} 0 0 ${h.toFixed(1)} ${x.toFixed(1)} ${(H - y - h).toFixed(1)} cm /${n} Do Q`); return api; },
    fitImg: (im, x, y, w, h) => { const k = Math.min(w / im.w, h / im.h), iw = im.w * k, ih = im.h * k; return api.img(im, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih); }
  }; return api; }
  build() {
    const enc = s => { const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i) & 255; return u; };
    const kids = [];
    for (const pg of this.pages) {
      const content = pg.ops.join('\n'), cid = this.add({ dict: `<< /Length ${content.length} >>`, bin: enc(content) });
      const xo = pg.imgs.length ? `/XObject << ${[...new Map(pg.imgs).entries()].map(([n, id]) => `/${n} ${id} 0 R`).join(' ')} >>` : '';
      kids.push(this.add(`<< /Type /Page /Parent ${this.pagesId} 0 R /MediaBox [0 0 ${pg.W} ${pg.H}] /Resources << /Font << /F1 ${this.fonts[0]} 0 R /F2 ${this.fonts[1]} 0 R >> ${xo} >> /Contents ${cid} 0 R >>`));
    }
    this.objs[this.pagesId - 1] = `<< /Type /Pages /Kids [${kids.map(k => k + ' 0 R').join(' ')}] /Count ${kids.length} >>`;
    const cat = this.add(`<< /Type /Catalog /Pages ${this.pagesId} 0 R >>`), info = this.add(`<< /Producer (Olam HOME) /Title ${pdfStr('Olam HOME loyiha')} >>`);
    const parts = [enc('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n')], offs = []; let pos = parts[0].length;
    this.objs.forEach((o, i) => {
      offs.push(pos); let chunk;
      if (typeof o === 'string') chunk = [enc(`${i + 1} 0 obj\n${o}\nendobj\n`)];
      else chunk = [enc(`${i + 1} 0 obj\n${o.dict}\nstream\n`), o.bin, enc('\nendstream\nendobj\n')];
      chunk.forEach(c => { parts.push(c); pos += c.length; });
    });
    const xref = `xref\n0 ${this.objs.length + 1}\n0000000000 65535 f \n` + offs.map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('') + `trailer\n<< /Size ${this.objs.length + 1} /Root ${cat} 0 R /Info ${info} 0 R >>\nstartxref\n${pos}\n%%EOF`;
    parts.push(enc(xref)); return new Blob(parts, { type: 'application/pdf' });
  }
}
// img3d: dataURL (jpeg), w, h
export function buildPDF(p, { img3d, w3d, h3d, unit = 'm' } = {}) {
  const pdf = new PDF(), s = stats(p), PUR = [124, 58, 237], SUB = [97, 91, 112];
  const cover = pdf.page();
  cover.rect(0, 0, 842, 64, PUR).text('Olam HOME', 36, 40, 20, { bold: true, rgb: [255, 255, 255] }).text(fmtD(Date.now()), 806, 40, 11, { rgb: [235, 228, 255], align: 'right' });
  cover.text(p.name, 36, 108, 24, { bold: true, maxW: 520 }).text(`${PROJECT_TYPES[p.type] || 'Loyiha'} - ${fmtArea(s.area)} - ${s.rooms} xona - ${s.floors} qavat`, 36, 130, 12, { rgb: SUB });
  if (img3d) cover.fitImg(pdf.image(dataURLBytes(img3d), w3d, h3d), 36, 148, 520, 390);
  const box = (x, y, v, l) => { cover.rect(x, y, 226, 54, [243, 239, 253]).text(v, x + 14, y + 25, 16, { bold: true }).text(l, x + 14, y + 43, 10, { rgb: SUB }); };
  box(580, 148, fmtArea(s.area), 'Yashash maydoni'); box(580, 210, String(s.rooms), 'Xonalar soni'); box(580, 272, String(s.floors), 'Qavatlar'); box(580, 334, `${((p.floors[0]?.height || 280) / 100).toFixed(2)} m`, 'Shift balandligi');
  let y = 412; cover.text('Xonalar', 580, y, 11, { bold: true }); y += 16;
  outer: for (const f of p.floors) for (const r of f.rooms) { if (y > 560) { cover.text('...', 580, y, 10, { rgb: SUB }); break outer; } cover.text(`${f.name}: ${r.name}`, 580, y, 9.5, { maxW: 160, rgb: SUB }).text(fmtArea(area(r.poly)), 806, y, 9.5, { align: 'right' }); y += 13; }
  cover.text('Olam HOME - olam-miniapp.vercel.app/home', 36, 578, 9, { rgb: [143, 137, 160] });
  p.floors.forEach((f, fi) => {
    const pg = pdf.page(), c = planCanvas(p, fi, { W: 1100, H: 840, scale: 2, unit }), jpg = c.toDataURL('image/jpeg', .9);
    pg.rect(0, 0, 842, 6, PUR).text('Olam HOME', 36, 32, 11, { bold: true, rgb: PUR }).text(`${p.name} - ${f.name}`, 806, 32, 11, { align: 'right', rgb: SUB, maxW: 500 });
    pg.fitImg(pdf.image(dataURLBytes(jpg), c.width, c.height), 30, 44, 560, 520);
    let yy = 60; pg.text('Xonalar', 612, yy, 12, { bold: true }); yy += 18;
    for (const r of f.rooms) { if (yy > 548) { pg.text('...', 612, yy, 10); break; } pg.text(r.name, 612, yy, 10, { maxW: 130 }).text(ROOM_TYPES[r.type]?.name || '', 612, yy + 11, 8, { rgb: SUB, maxW: 130 }).text(fmtArea(area(r.poly)), 806, yy, 10, { align: 'right', bold: true }); pg.line(612, yy + 16, 806, yy + 16); yy += 26; }
    pg.text(`${fi + 2} / ${p.floors.length + 1}`, 806, 578, 9, { align: 'right', rgb: [143, 137, 160] });
  });
  return pdf.build();
}

// ---------------------------------------------------------------- JSON va ulashish havolasi
export function projectJSON(p) { const d = clone(p); delete d.preview; return JSON.stringify({ app: 'Olam HOME', format: 1, v: VERSION, project: d }, null, 1); }
export function parseProjectJSON(text) {
  let o; try { o = JSON.parse(text); } catch { throw new Error('JSON fayl noto‘g‘ri'); }
  const p = o && o.project ? o.project : o;
  if (!p || !Array.isArray(p.floors) || !p.floors.length || !p.floors.every(f => Array.isArray(f.walls) && Array.isArray(f.rooms))) throw new Error('Bu Olam HOME loyihasi emas');
  return freshCopy(p);
}
export function freshCopy(p, suffix = '') {
  const c = clone(p), now = Date.now();
  c.id = uid(); c.createdAt = c.updatedAt = c.openedAt = now; c.fav = false; c.preview = ''; if (suffix) c.name = (c.name || 'Loyiha') + suffix;
  c.floors.forEach(f => { f.openings = f.openings || []; f.items = f.items || []; f.height = f.height || 280; });
  c.roof = c.roof || { type: 'gable', color: '#6b4f9e', pitch: 28, overhang: 40 }; c.facade = c.facade || { color: '#f4f1ea' }; c.wallH = c.wallH || 280; c.wallT = c.wallT || 15; c.v = VERSION;
  return c;
}
const b64u = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 32768) s += String.fromCharCode.apply(null, u8.subarray(i, i + 32768)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const unb64u = s => { const b = atob(s.replace(/-/g, '+').replace(/_/g, '/')), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
async function z(bytes, dir) { const S = dir ? CompressionStream : DecompressionStream; const st = new Blob([bytes]).stream().pipeThrough(new S('deflate-raw')); return new Uint8Array(await new Response(st).arrayBuffer()); }
export async function packProject(p) {
  const d = clone(p); delete d.preview; delete d.fav; delete d.openedAt;
  const raw = new TextEncoder().encode(JSON.stringify(d));
  if (typeof CompressionStream === 'function') { try { return 'z' + b64u(await z(raw, true)); } catch { } }
  return 'j' + b64u(raw);
}
export async function unpackProject(s) {
  const kind = s[0], bytes = unb64u(s.slice(1));
  const raw = kind === 'z' ? await z(bytes, false) : bytes;
  return JSON.parse(new TextDecoder().decode(raw));
}
export async function shareLink(p) { return location.origin + location.pathname.replace(/[^/]*$/, '') + '#/s/' + await packProject(p); }

// ---------------------------------------------------------------- fayl yetkazish
const blobB64 = b => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1]); r.onerror = rej; r.readAsDataURL(b); });
export function downloadBlob(blob, name) {
  const url = URL.createObjectURL(blob), a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 8000);
}
// Telegram ichida: fayl bot orqali chatga yuboriladi (WebView yuklab olishni qo'llamaydi). Brauzerda: oddiy yuklab olish.
export async function deliver(blob, name, token, pid = '') {
  const T = tgw();
  if (T?.initData) {
    if (blob.size > 3.2e6) throw new Error('Fayl juda katta (3 MB dan oshiq)');
    const r = await fetch('/api/home', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'file', initData: T.initData, token, pid, name, mime: blob.type || 'application/octet-stream', data: await blobB64(blob) }) }).catch(() => { throw new Error('Internet aloqasini tekshiring'); });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.ok) throw new Error(j.error || `Server xatosi (${r.status})`);
    return 'bot';
  }
  downloadBlob(blob, name); return 'download';
}
