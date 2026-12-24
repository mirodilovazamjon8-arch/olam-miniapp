// Olam Finance — SVG diagrammalar (haqiqiy ma'lumotdan chiziladi, kutubxonasiz).
import { short, esc } from './core.js?v=f2';

// Daromad va xarajat ustunlari: series = [{k, label, inc, exp}]
export function bars(series, cur, o = {}) {
  const W = 340, H = o.h || 170, pl = 4, pb = 22, pt = 18;
  if (!series.length) return '';
  const max = Math.max(1, ...series.map(s => Math.max(s.inc, s.exp)));
  const n = series.length, slot = (W - pl * 2) / n, bw = Math.max(1.5, Math.min(12, slot * 0.34));
  const y = v => pt + (H - pt - pb) * (1 - v / max);
  const every = Math.ceil(n / (o.labels || 7));
  let g = '';
  for (let i = 0; i < 3; i++) { const yy = pt + (H - pt - pb) * i / 2; g += `<line x1="0" x2="${W}" y1="${yy.toFixed(1)}" y2="${yy.toFixed(1)}" class="ch-grid"/>`; }
  series.forEach((s, i) => {
    const cx = pl + slot * i + slot / 2;
    const hi = H - pb - y(s.inc), he = H - pb - y(s.exp);
    if (s.inc > 0) g += `<rect x="${(cx - bw - 1).toFixed(1)}" y="${y(s.inc).toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(1.5, hi).toFixed(1)}" rx="${Math.min(3, bw / 2).toFixed(1)}" class="ch-inc"><title>${esc(s.label)}: +${esc(short(s.inc, cur))}</title></rect>`;
    if (s.exp > 0) g += `<rect x="${(cx + 1).toFixed(1)}" y="${y(s.exp).toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(1.5, he).toFixed(1)}" rx="${Math.min(3, bw / 2).toFixed(1)}" class="ch-exp"><title>${esc(s.label)}: −${esc(short(s.exp, cur))}</title></rect>`;
    if (i % every === 0) g += `<text x="${cx.toFixed(1)}" y="${H - 6}" class="ch-lbl" text-anchor="middle">${esc(s.label)}</text>`;
  });
  g += `<text x="${W}" y="11" class="ch-lbl" text-anchor="end">${esc(short(max, cur))}</text>`;
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Daromad va xarajat grafigi">${g}</svg>`;
}

// Halqa (donut): parts = [{v, color, label}]
export function donut(parts, center = '', sub = '') {
  const R = 42, C = 2 * Math.PI * R, total = parts.reduce((a, p) => a + p.v, 0);
  let off = 0, g = `<circle cx="60" cy="60" r="${R}" class="dn-bg" stroke-width="14" fill="none"/>`;
  if (total > 0) for (const p of parts) {
    const len = (p.v / total) * C; if (len < 0.3) continue;
    g += `<circle cx="60" cy="60" r="${R}" fill="none" stroke="${p.color}" stroke-width="14" stroke-dasharray="${Math.max(0, len - 1.2).toFixed(2)} ${(C - len + 1.2).toFixed(2)}" stroke-dashoffset="${(-off).toFixed(2)}" transform="rotate(-90 60 60)"><title>${esc(p.label)}</title></circle>`;
    off += len;
  }
  g += `<text x="60" y="${sub ? 58 : 64}" text-anchor="middle" class="dn-c">${esc(center)}</text>`;
  if (sub) g += `<text x="60" y="74" text-anchor="middle" class="dn-s">${esc(sub)}</text>`;
  return `<svg class="donut" viewBox="0 0 120 120" role="img">${g}</svg>`;
}

// Progress halqasi (jamg‘arma)
export function ring(pct, color = 'var(--acc)', size = 64, label) {
  const R = 26, C = 2 * Math.PI * R, p = Math.max(0, Math.min(100, pct));
  return `<svg class="ring" width="${size}" height="${size}" viewBox="0 0 64 64" role="img" aria-label="${p}%"><circle cx="32" cy="32" r="${R}" fill="none" class="dn-bg" stroke-width="6"/><circle cx="32" cy="32" r="${R}" fill="none" stroke="${color}" stroke-width="6" stroke-linecap="round" stroke-dasharray="${(C * p / 100).toFixed(2)} ${C.toFixed(2)}" transform="rotate(-90 32 32)"/><text x="32" y="36.5" text-anchor="middle" class="rg-t">${esc(label ?? Math.round(p) + '%')}</text></svg>`;
}

// Ufqiy progress chizig‘i (budjet)
export function bar(pct, level) {
  return `<div class="pbar ${level}"><i style="width:${Math.max(0, Math.min(100, pct)).toFixed(1)}%"></i></div>`;
}
