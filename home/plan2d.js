// Olam HOME — 2D reja chizish (editor va preview uchun umumiy). Model: cm. Ekran: px = x*s + tx.
import { ROOM_TYPES, area, centroid, wallLen, fmtLen, fmtArea, projectBBox, floorBBox, bbox } from './model.js?v=h3';
import { byKind, drawSymbol } from './catalog.js?v=h3';

export const C = { bg: '#fbfaff', grid: '#ece8f6', gridMajor: '#dcd5ee', wall: '#2b2540', wallSel: '#7c3aed', text: '#2b2540', sub: '#7a7390', purple: '#7c3aed', win: '#5aa9e6', site: '#e3f2da', siteLine: '#8cc56b' };

export function fitView(p, fi, W, H, pad = 40, all = false) {
  const b = all ? projectBBox(p) : (floorBBox(p.floors[fi]) || projectBBox(p));
  const bw = Math.max(200, b.w), bh = Math.max(200, b.h);
  const s = Math.min((W - pad * 2) / bw, (H - pad * 2) / bh);
  return { s, tx: W / 2 - (b.x0 + b.w / 2) * s, ty: H / 2 - (b.y0 + b.h / 2) * s };
}

function openingPos(w, o) {
  const L = wallLen(w) || 1, ux = (w.b.x - w.a.x) / L, uy = (w.b.y - w.a.y) / L;
  return { x: w.a.x + ux * o.off, y: w.a.y + uy * o.off, ux, uy, nx: -uy, ny: ux };
}
export { openingPos };

// opts: {unit, grid, sel:{type,id}, hover, ghost:boolean, labels, dims, W, H}
export function drawPlan(ctx, p, fi, view, opts = {}) {
  const { s, tx, ty } = view, W = opts.W, H = opts.H, f = p.floors[fi];
  const X = x => x * s + tx, Y = y => y * s + ty;
  ctx.save();
  ctx.fillStyle = opts.bgColor || C.bg; ctx.fillRect(0, 0, W, H);
  // to'r
  if (opts.grid) {
    let step = 10; while (step * s < 9) step *= step === 10 ? 5 : 2;
    const major = step >= 100 ? step * 5 : 100;
    const x0 = Math.floor(-tx / s / step) * step, y0 = Math.floor(-ty / s / step) * step;
    ctx.lineWidth = 1;
    for (let pass = 0; pass < 2; pass++) {
      ctx.strokeStyle = pass ? C.gridMajor : C.grid; ctx.beginPath();
      for (let x = x0; X(x) < W; x += step) { if ((Math.abs(x) % major < 0.01) !== !!pass) continue; const sx = Math.round(X(x)) + .5; ctx.moveTo(sx, 0); ctx.lineTo(sx, H); }
      for (let y = y0; Y(y) < H; y += step) { if ((Math.abs(y) % major < 0.01) !== !!pass) continue; const sy = Math.round(Y(y)) + .5; ctx.moveTo(0, sy); ctx.lineTo(W, sy); }
      ctx.stroke();
    }
  }
  // hovli chegarasi
  if (p.site && fi === 0) {
    ctx.beginPath(); p.site.poly.forEach((q, i) => i ? ctx.lineTo(X(q.x), Y(q.y)) : ctx.moveTo(X(q.x), Y(q.y))); ctx.closePath();
    ctx.fillStyle = C.site; ctx.globalAlpha = .7; ctx.fill(); ctx.globalAlpha = 1;
    ctx.setLineDash([8, 6]); ctx.strokeStyle = opts.sel?.type === 'site' ? C.purple : C.siteLine; ctx.lineWidth = 2; ctx.stroke(); ctx.setLineDash([]);
  }
  // pastki qavat soyasi
  if (fi > 0 && opts.ghost !== false) {
    const g = p.floors[fi - 1]; ctx.strokeStyle = '#2b254022'; ctx.lineCap = 'square';
    g.walls.forEach(w => { ctx.lineWidth = Math.max(1, (w.t || 15) * s); ctx.beginPath(); ctx.moveTo(X(w.a.x), Y(w.a.y)); ctx.lineTo(X(w.b.x), Y(w.b.y)); ctx.stroke(); });
  }
  // xonalar
  for (const r of f.rooms) {
    ctx.beginPath(); r.poly.forEach((q, i) => i ? ctx.lineTo(X(q.x), Y(q.y)) : ctx.moveTo(X(q.x), Y(q.y))); ctx.closePath();
    ctx.fillStyle = (ROOM_TYPES[r.type] || ROOM_TYPES.room).fill; ctx.fill();
    if (opts.sel?.type === 'room' && opts.sel.id === r.id) { ctx.fillStyle = '#7c3aed1f'; ctx.fill(); ctx.strokeStyle = C.purple; ctx.lineWidth = 2; ctx.setLineDash([6, 4]); ctx.stroke(); ctx.setLineDash([]); }
    if (opts.pick?.includes(r.id)) { ctx.fillStyle = '#7c3aed33'; ctx.fill(); }
  }
  // mebel (pol darajasidagi), keyin devor ustida osilganlar
  const items = [...f.items].sort((a, b) => (byKind[a.kind]?.flat ? 0 : 1) - (byKind[b.kind]?.flat ? 0 : 1) || (a.elev || 0) - (b.elev || 0));
  for (const it of items) {
    const c = byKind[it.kind]; if (!c) continue;
    ctx.save(); ctx.translate(X(it.x), Y(it.y)); ctx.rotate((it.rot || 0) * Math.PI / 180);
    if (c.ceil) ctx.globalAlpha = .75;
    drawSymbol(ctx, { ...c, ...it }, s);
    if (opts.sel?.type === 'item' && opts.sel.id === it.id) { ctx.strokeStyle = C.purple; ctx.lineWidth = 2; ctx.setLineDash([5, 3]); ctx.strokeRect(-it.w * s / 2 - 3, -it.d * s / 2 - 3, it.w * s + 6, it.d * s + 6); ctx.setLineDash([]); }
    ctx.restore();
  }
  // devorlar
  ctx.lineCap = 'square';
  for (const w of f.walls) {
    const sel = opts.sel?.type === 'wall' && opts.sel.id === w.id;
    ctx.strokeStyle = sel ? C.wallSel : C.wall; ctx.lineWidth = Math.max(2, (w.t || 15) * s);
    ctx.beginPath(); ctx.moveTo(X(w.a.x), Y(w.a.y)); ctx.lineTo(X(w.b.x), Y(w.b.y)); ctx.stroke();
  }
  // eshik va derazalar
  ctx.lineCap = 'butt';
  for (const o of f.openings) {
    const w = f.walls.find(x => x.id === o.wall); if (!w) continue;
    const q = openingPos(w, o), t = (w.t || 15), hw = o.w / 2, sel = opts.sel?.type === 'opening' && opts.sel.id === o.id;
    const P = (a, n) => [X(q.x + q.ux * a + q.nx * n), Y(q.y + q.uy * a + q.ny * n)];
    // devorni "kesish"
    ctx.fillStyle = '#ffffff'; ctx.beginPath();
    [P(-hw, -t / 2 - 1), P(hw, -t / 2 - 1), P(hw, t / 2 + 1), P(-hw, t / 2 + 1)].forEach(([a, b], i) => i ? ctx.lineTo(a, b) : ctx.moveTo(a, b)); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = sel ? C.purple : (o.kind === 'window' ? C.win : C.wall); ctx.lineWidth = Math.max(1.2, 2 * Math.min(1, s * 2));
    if (o.kind === 'window') {
      for (const n of [-t / 2, 0, t / 2]) { ctx.beginPath(); ctx.moveTo(...P(-hw, n)); ctx.lineTo(...P(hw, n)); ctx.stroke(); }
      ctx.beginPath(); ctx.moveTo(...P(-hw, -t / 2)); ctx.lineTo(...P(-hw, t / 2)); ctx.moveTo(...P(hw, -t / 2)); ctx.lineTo(...P(hw, t / 2)); ctx.stroke();
    } else {
      const sgn = o.flip ? -1 : 1, st = o.style || 'single';
      ctx.beginPath(); ctx.moveTo(...P(-hw, -t / 2)); ctx.lineTo(...P(-hw, t / 2)); ctx.moveTo(...P(hw, -t / 2)); ctx.lineTo(...P(hw, t / 2)); ctx.stroke();
      if (st === 'sliding' || st === 'garage') {
        ctx.beginPath(); ctx.moveTo(...P(-hw, -2)); ctx.lineTo(...P(hw * .15, -2)); ctx.moveTo(...P(-hw * .15, 3)); ctx.lineTo(...P(hw, 3)); ctx.stroke();
      } else {
        const leaves = st === 'double' ? [[-hw, 1, hw], [hw, -1, hw]] : [[-hw, 1, o.w]];
        for (const [a0, dir, L] of leaves) {
          const hx = q.x + q.ux * a0, hy = q.y + q.uy * a0, ang0 = Math.atan2(q.uy * dir, q.ux * dir), ang1 = Math.atan2(q.ny * sgn, q.nx * sgn);
          ctx.beginPath(); ctx.moveTo(X(hx), Y(hy)); ctx.lineTo(X(hx + q.nx * sgn * L), Y(hy + q.ny * sgn * L)); ctx.stroke();
          ctx.save(); ctx.setLineDash([3, 3]); ctx.lineWidth = 1; ctx.beginPath();
          let d = ang1 - ang0; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
          ctx.arc(X(hx), Y(hy), L * s, ang0, ang0 + d, d < 0); ctx.stroke(); ctx.restore();
        }
      }
    }
  }
  // xona yozuvlari
  if (opts.labels !== false) {
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const r of f.rooms) {
      const c = centroid(r.poly), a = area(r.poly), big = Math.sqrt(a) * s;
      if (big < 46) continue;
      const rb = bbox(r.poly), maxW = Math.min(rb.w, rb.h * 2) * s - 10;
      let fs = Math.max(9, Math.min(15, big / 9)); ctx.font = `600 ${fs}px Inter, system-ui, sans-serif`; const tw = ctx.measureText(r.name).width; if (tw > maxW) fs = Math.max(8, fs * maxW / tw); if (fs < 8.5) continue;
      ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 3;
      ctx.font = `600 ${fs}px Inter, system-ui, sans-serif`; ctx.strokeText(r.name, X(c.x), Y(c.y) - fs * .6); ctx.fillStyle = C.text; ctx.fillText(r.name, X(c.x), Y(c.y) - fs * .6);
      ctx.font = `500 ${fs * .85}px Inter, system-ui, sans-serif`; ctx.strokeText(fmtArea(a), X(c.x), Y(c.y) + fs * .6); ctx.fillStyle = C.sub; ctx.fillText(fmtArea(a), X(c.x), Y(c.y) + fs * .6);
    }
  }
  // devor o'lchamlari
  if (opts.dims) {
    ctx.font = '600 10.5px Inter, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const w of f.walls) {
      const L = wallLen(w); if (L * s < 48) continue;
      const mx = (w.a.x + w.b.x) / 2, my = (w.a.y + w.b.y) / 2, ux = (w.b.x - w.a.x) / L, uy = (w.b.y - w.a.y) / L;
      const off = (w.t || 15) / 2 * s + 9; let ang = Math.atan2(uy, ux); if (ang > Math.PI / 2 || ang < -Math.PI / 2) ang += Math.PI;
      ctx.save(); ctx.translate(X(mx) - uy * off, Y(my) + ux * off); ctx.rotate(ang);
      const txt = fmtLen(L, opts.unit), tw = ctx.measureText(txt).width + 8;
      ctx.fillStyle = '#ffffffd9'; ctx.fillRect(-tw / 2, -7, tw, 14); ctx.fillStyle = C.sub; ctx.fillText(txt, 0, 0.5); ctx.restore();
    }
  }
  ctx.restore();
}

// Loyiha preview rasmi (dataURL)
export function thumbnail(p, W = 320, H = 210) {
  const c = document.createElement('canvas'), dpr = 1.5; c.width = W * dpr; c.height = H * dpr;
  const ctx = c.getContext('2d'); ctx.scale(dpr, dpr);
  const v = fitView(p, 0, W, H, 18, !p.floors[0].walls.length);
  drawPlan(ctx, p, 0, v, { W, H, grid: false, labels: false, ghost: false, bgColor: '#f6f3ff' });
  try { return c.toDataURL('image/webp', 0.8); } catch { return c.toDataURL('image/png'); }
}
