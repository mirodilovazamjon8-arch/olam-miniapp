// Olam HOME — loyiha muharriri: 2D reja + 3D, asboblar, xususiyatlar paneli, undo/redo, autosave.
import * as Mo from './model.js?v=h3';
import { ITEMS, CATS, byKind, search, drawSymbol } from './catalog.js?v=h3';
import { drawPlan, fitView, thumbnail, openingPos, C } from './plan2d.js?v=h3';
import { saveProject, settings, addVersion, listVersions, getVersion } from './store.js?v=h3';
import { prem, ensurePremium, openPremium } from './premium.js?v=h3';
import { sheet, copyText, shareTelegram, busy, nextFrame } from './ui.js?v=h3';
import { pushSoon, cloudOK } from './sync.js?v=h3';
import * as Ex from './export.js?v=h3';
import { IC } from './icons.js?v=h3';

const { ROOM_TYPES, FLOOR_MATS, WALL_COLORS, ROOF_TYPES, uid, clone, dist, wallLen, area, centroid, segInfo, pointInPoly, pointInItem, itemCorners } = Mo;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const ITEM_COLORS = ['#ffffff', '#f2efe9', '#d9c3a3', '#b58e5b', '#8b5e3c', '#5a3d2b', '#2f2f38', '#8a8f99', '#6d5a9c', '#7c3aed', '#c9b8e8', '#2e86c1', '#3f8f4f', '#c0392b', '#e05f9a', '#f4d35e'];

const TOOLS2D = [
  ['select', 'Tanlash', 'Elementni tanlang va suring. Bo‘sh joyni surib — ko‘rinishni siljiting.'],
  ['wall', 'Devor', 'Boshlang‘ich nuqtaga bosing, so‘ng keyingi nuqtalarga. Yopilsa — xona avtomatik yaratiladi.'],
  ['room', 'Xona', 'To‘rtburchak chizing (surib) yoki bosing — 4×3 m xona qo‘shiladi.'],
  ['door', 'Eshik', 'Devor ustiga bosing — eshik qo‘yiladi.'],
  ['window', 'Deraza', 'Devor ustiga bosing — deraza qo‘yiladi.'],
  ['stairs', 'Zina', 'Zina qo‘yiladigan joyga bosing.'],
  ['furniture', 'Mebel', 'Katalogdan buyumni tanlang.'],
  ['merge', 'Birlashtirish', 'Ikki qo‘shni xonani ketma-ket bosing.'],
  ['split', 'Ajratish', 'Xonani kesib o‘tadigan chiziq torting.'],
  ['measure', 'O‘lchash', 'Ikki nuqta orasini o‘lchash uchun surib torting.'],
  ['site', 'Hovli', 'Hovli (tashqi chegara) to‘rtburchagini chizing.'],
  ['walk', 'Yurish', ''],
  ['export', 'Eksport', ''],
  ['project', 'Loyiha', '']
];
const ICON_OF = { select: 'select', wall: 'wall', room: 'room', door: 'door', window: 'window', stairs: 'stairs', furniture: 'sofa', merge: 'merge', split: 'split', measure: 'measure', site: 'site', project: 'project', walk: 'walk', export: 'share', scene: 'sun', render: 'camera' };
const QN = { low: 'Low', medium: 'Medium', high: 'High' };
const fmtTime = t => `${String(Math.floor(t) % 24).padStart(2, '0')}:${String(Math.round((t % 1) * 60)).padStart(2, '0')}`;
const fmtDT = t => new Date(t).toLocaleString('uz-UZ', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });

export function openEditor(root, project, { onExit, toast, modal }) {
  const cfg = settings.get();
  const st = { p: project, fi: 0, mode: '2d', tool: 'select', sel: null, unit: cfg.unit || 'm', grid: cfg.grid !== false, snap: cfg.snap !== false,
    hist: [], fut: [], clip: null, draft: null, measure: null, pick: [], view: null, saveState: 'saved', cat: '', q: '',
    time: 13, lights: true, quality: cfg.quality || 'medium' };
  let v3 = null, v3drag = false, dead = false, walker = null, lastVer = Date.now();
  const F = () => st.p.floors[st.fi];

  const el = h(`<div class="ed">
    <header class="ed-top">
      <button class="ib" data-a="exit" title="Orqaga">${IC.back}</button>
      <input class="ed-name" maxlength="60" aria-label="Loyiha nomi">
      <span class="ed-save" data-save></span>
      <div class="ed-top-r">
        <button class="ib" data-a="undo" title="Bekor qilish (Ctrl+Z)">${IC.undo}</button>
        <button class="ib" data-a="redo" title="Qaytarish (Ctrl+Y)">${IC.redo}</button>
        <button class="ib hide-sm" data-a="save" title="Saqlash (Ctrl+S)">${IC.save}</button>
        <select class="ed-floor" aria-label="Qavat"></select>
        <div class="seg"><button data-mode="2d">${IC.plan}<span>2D</span></button><button data-mode="3d">${IC.cube}<span>3D</span></button></div>
      </div>
    </header>
    <div class="ed-body">
      <nav class="ed-tools"></nav>
      <main class="ed-stage">
        <canvas class="c2d"></canvas><div class="h3d"></div>
        <div class="ed-hint"></div>
        <div class="ed-draft"><button class="pill" data-a="draftUndo">${IC.undo}<span>Oxirgi nuqta</span></button><button class="pill pri" data-a="draftEnd">${IC.check}<span>Tugatish</span></button></div>
        <div class="ed-zoom"><button class="ib" data-a="zin" title="Kattalashtirish">${IC.plus}</button><button class="ib" data-a="zout" title="Kichiklashtirish">${IC.minus}</button><button class="ib" data-a="zfit" title="Hammasini ko‘rsatish">${IC.fit}</button></div>
        <div class="ed-3dbar"></div>
        <div class="ed-loading">3D yuklanmoqda…</div>
      </main>
      <aside class="ed-panel"><div class="ed-panel-in"></div></aside>
    </div>
  </div>`);
  root.innerHTML = ''; root.appendChild(el);
  const $ = s => el.querySelector(s);
  const cv = $('.c2d'), ctx = cv.getContext('2d'), stage = $('.ed-stage'), panel = $('.ed-panel'), pin = $('.ed-panel-in'), host3d = $('.h3d');
  const nameIn = $('.ed-name'); nameIn.value = st.p.name;
  nameIn.addEventListener('change', () => { st.p.name = nameIn.value.trim() || 'Nomsiz loyiha'; nameIn.value = st.p.name; scheduleSave(); });
  nameIn.addEventListener('keydown', e => { if (e.key === 'Enter') nameIn.blur(); });

  // ---------------------------------------------------------------- tarix (undo/redo)
  const snap = () => JSON.stringify({ floors: st.p.floors, site: st.p.site, roof: st.p.roof, facade: st.p.facade, wallH: st.p.wallH, wallT: st.p.wallT });
  function mark() { st.hist.push(snap()); if (st.hist.length > 100) st.hist.shift(); st.fut = []; }
  function restore(s) { Object.assign(st.p, JSON.parse(s)); st.fi = Math.min(st.fi, st.p.floors.length - 1); if (st.sel && !findSel(st.sel)) st.sel = null; }
  function undo() { if (!st.hist.length) return toast('Bekor qiladigan amal yo‘q'); st.fut.push(snap()); restore(st.hist.pop()); changed(); }
  function redo() { if (!st.fut.length) return toast('Qaytaradigan amal yo‘q'); st.hist.push(snap()); restore(st.fut.pop()); changed(); }

  // ---------------------------------------------------------------- saqlash
  let saveT = 0, lastThumb = 0;
  function setSave(s) { st.saveState = s; const e = $('[data-save]'); e.className = 'ed-save ' + s; e.textContent = { saved: 'Saqlandi', saving: 'Saqlanmoqda…', dirty: 'O‘zgartirildi', error: 'Saqlanmadi!' }[s]; }
  function scheduleSave() { setSave('dirty'); clearTimeout(saveT); saveT = setTimeout(doSave, 700); }
  async function doSave(force) {
    clearTimeout(saveT); setSave('saving'); st.p.updatedAt = Date.now();
    if (force || Date.now() - lastThumb > 2500) { try { st.p.preview = thumbnail(st.p); lastThumb = Date.now(); } catch { } }
    const ok = await saveProject(st.p); if (!dead || force) setSave(ok ? 'saved' : 'error');
    if (ok && Date.now() - lastVer > 600000) { lastVer = Date.now(); addVersion(st.p, 'Avtomatik'); }
    return ok;
  }
  async function manualSave() { const ok = await doSave(true); toast(ok ? 'Loyiha saqlandi' : 'Saqlab bo‘lmadi'); if (ok) { addVersion(st.p, 'Qo‘lda saqlash'); lastVer = Date.now(); } return ok; }
  setSave('saved');

  // ---------------------------------------------------------------- tanlov
  function findSel(sel) {
    if (!sel) return null; const f = F();
    if (sel.type === 'wall') return f.walls.find(w => w.id === sel.id);
    if (sel.type === 'room') return f.rooms.find(r => r.id === sel.id);
    if (sel.type === 'opening') return f.openings.find(o => o.id === sel.id);
    if (sel.type === 'item') return f.items.find(i => i.id === sel.id);
    if (sel.type === 'site') return st.p.site;
    if (sel.type === 'roof') return st.p.roof;
    return null;
  }
  function select(sel) {
    if (sel && sel.fi != null && sel.fi !== st.fi) { st.fi = sel.fi; }
    st.sel = sel && findSel(sel) ? { type: sel.type, id: sel.id } : null;
    refresh();
  }

  // ---------------------------------------------------------------- yangilash
  let raf3 = 0;
  function changed() { refresh(); scheduleSave(); }
  function refresh(o = {}) {
    if (dead) return;
    $('[data-a=undo]').disabled = !st.hist.length; $('[data-a=redo]').disabled = !st.fut.length;
    floorSel();
    if (st.mode === '2d') draw();
    if (o.panel !== false) renderPanel();
    if (st.mode === '3d' && v3) { cancelAnimationFrame(raf3); raf3 = requestAnimationFrame(() => { v3.setProject(st.p, st.fi); v3.setSelection(st.sel ? { ...st.sel } : null); }); }
    renderHint();
  }
  function floorSel() {
    const s = $('.ed-floor'); const html = st.p.floors.map((f, i) => `<option value="${i}">${esc(f.name)}</option>`).join('') + '<option value="add">+ Qavat qo‘shish</option>';
    if (s.dataset.h !== html) { s.innerHTML = html; s.dataset.h = html; } s.value = String(st.fi);
  }
  $('.ed-floor').addEventListener('change', e => { if (e.target.value === 'add') { addFloor(true); } else { st.fi = +e.target.value; st.sel = null; refresh(); } });
  function addFloor(copyWalls) {
    mark(); const prev = st.p.floors[st.p.floors.length - 1], nf = Mo.emptyFloor(st.p.floors.length, prev.height || st.p.wallH);
    if (copyWalls) { const outer = prev.walls.filter(w => !prev.rooms.some(r => ['balcony', 'terrace'].includes(r.type) && onPolyEdge(w, r.poly)) ); outer.forEach(w => Mo.addWall(nf, { ...w.a }, { ...w.b }, w.t)); prev.rooms.filter(r => !['balcony', 'terrace'].includes(r.type)).forEach(r => nf.rooms.push({ ...clone(r), id: uid() })); }
    st.p.floors.push(nf); st.fi = st.p.floors.length - 1; st.sel = null; changed(); zoomFit(); toast(`${nf.name} qo‘shildi`);
  }
  const onPolyEdge = (w, poly) => { const m = { x: (w.a.x + w.b.x) / 2, y: (w.a.y + w.b.y) / 2 }; return poly.some((q, i) => segInfo(m, q, poly[(i + 1) % poly.length]).d < 2); };

  // ---------------------------------------------------------------- asboblar paneli
  function renderTools() {
    const nav = $('.ed-tools');
    if (st.mode === '2d') nav.innerHTML = TOOLS2D.map(([id, name]) => `<button class="tool ${st.tool === id ? 'on' : ''}" data-tool="${id}">${IC[ICON_OF[id]]}<span>${name}</span></button>`).join('');
    else nav.innerHTML = [['select', 'Tanlash', 'select'], ['furniture', 'Mebel', 'sofa'], ['project', 'Loyiha', 'project'], ['walk', 'Yurish', 'walk'], ['scene', 'Sahna', 'moon'], ['render', 'Render', 'camera'], ['export', 'Eksport', 'share']].map(([id, n, ic]) => `<button class="tool ${st.tool === id ? 'on' : ''}" data-tool="${id}">${IC[ic]}<span>${n}</span></button>`).join('')
      + `<span class="tool-sep"></span>` + [['top', 'Yuqoridan', 'top'], ['hideWalls', 'Devorsiz', 'eye'], ['section', 'Kesim', 'cut'], ['allFloors', 'Qavatlar', 'layers'], ['fit3', 'Markaz', 'fit']].map(([id, n, ic]) => `<button class="tool ${v3 && v3.opts[id] === true ? 'on' : ''}" data-v3="${id}">${IC[ic]}<span>${n}</span></button>`).join('');
    el.querySelectorAll('.seg button').forEach(b => b.classList.toggle('on', b.dataset.mode === st.mode));
  }
  function setTool(t) {
    if (t === 'walk') { startWalk(); return; }
    if (t === 'render') { doRender(); return; }
    st.tool = t; st.draft = null; st.pick = []; if (t !== 'measure') st.measure = null;
    if (t === 'furniture') st.target = st.sel?.type === 'room' ? st.sel.id : null;
    if (['wall', 'room', 'door', 'window', 'stairs', 'merge', 'split', 'measure', 'site', 'furniture', 'project', 'scene', 'export'].includes(t)) st.sel = null;
    renderTools(); refresh();
  }
  function renderHint() {
    const hint = $('.ed-hint'), t = TOOLS2D.find(x => x[0] === st.tool);
    let txt = st.mode === '2d' && t && !['select', 'project', 'furniture', 'export'].includes(st.tool) ? t[2] : '';
    if (st.mode === '3d' && !st.sel) txt = 'Aylantirish — suring · Kattalashtirish — 2 barmoq / g‘ildirak · Tanlangan mebelni surib ko‘chiring';
    if (st.tool === 'merge' && st.pick.length === 1) txt = 'Endi qo‘shni ikkinchi xonani bosing.';
    hint.textContent = txt; hint.classList.toggle('show', !!txt);
    $('.ed-draft').classList.toggle('show', st.tool === 'wall' && !!st.draft && st.mode === '2d');
  }

  // ---------------------------------------------------------------- 2D chizish
  let cw = 0, ch = 0;
  function resize2d() {
    const r = stage.getBoundingClientRect(); cw = Math.max(1, r.width); ch = Math.max(1, r.height); const dpr = Math.min(2.5, devicePixelRatio || 1);
    cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr); cv.style.width = cw + 'px'; cv.style.height = ch + 'px'; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!st.view) zoomFit(); else draw();
  }
  function zoomFit() { if (!cw) return; const f = F(); const empty = !f.walls.length && !f.rooms.length && !f.items.length; st.view = empty ? { s: Math.min(cw, ch) / 1400, tx: cw / 2, ty: ch / 2 } : fitView(st.p, st.fi, cw, ch, Math.min(70, cw * .08)); draw(); }
  function zoomAt(k, sx = cw / 2, sy = ch / 2) { const v = st.view, ns = Math.max(.03, Math.min(6, v.s * k)); v.tx = sx - (sx - v.tx) * ns / v.s; v.ty = sy - (sy - v.ty) * ns / v.s; v.s = ns; draw(); }
  const W2S = p => ({ x: p.x * st.view.s + st.view.tx, y: p.y * st.view.s + st.view.ty });
  const S2W = (x, y) => ({ x: (x - st.view.tx) / st.view.s, y: (y - st.view.ty) / st.view.s });
  function draw() {
    if (!st.view || st.mode !== '2d') return;
    drawPlan(ctx, st.p, st.fi, st.view, { W: cw, H: ch, grid: st.grid, sel: st.sel, unit: st.unit, dims: true, pick: st.pick });
    const s = st.view.s; ctx.save();
    const dot = (p, r = 6, fill = '#fff') => { const q = W2S(p); ctx.beginPath(); ctx.arc(q.x, q.y, r, 0, 7); ctx.fillStyle = fill; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = C.purple; ctx.stroke(); };
    const label = (txt, x, y) => { ctx.font = '700 12px Inter, system-ui, sans-serif'; const w = ctx.measureText(txt).width + 12; ctx.fillStyle = C.purple; ctx.beginPath(); ctx.roundRect(x - w / 2, y - 11, w, 22, 11); ctx.fill(); ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, x, y + .5); };
    const o = findSel(st.sel);
    if (o && st.sel.type === 'wall') { dot(o.a); dot(o.b); const m = W2S({ x: (o.a.x + o.b.x) / 2, y: (o.a.y + o.b.y) / 2 }); label(Mo.fmtLen(wallLen(o), st.unit), m.x, m.y - 22); }
    if (o && (st.sel.type === 'room' || st.sel.type === 'site')) o.poly.forEach(p => dot(p, 5));
    if (o && st.sel.type === 'item') { const hd = itemHandles(o); ctx.strokeStyle = C.purple; ctx.lineWidth = 1.5; const a = W2S(hd.top), b = W2S(hd.rot); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); dot(hd.rot, 9); ctx.fillStyle = C.purple; ctx.font = '700 12px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('↻', b.x, b.y + 1); const c = W2S(hd.size); ctx.fillStyle = '#fff'; ctx.fillRect(c.x - 7, c.y - 7, 14, 14); ctx.strokeRect(c.x - 7, c.y - 7, 14, 14); }
    if (o && st.sel.type === 'opening') { const w = F().walls.find(x => x.id === o.wall); if (w) { const q = openingPos(w, o), m = W2S(q); label(Mo.fmtLen(o.w, st.unit), m.x, m.y - 24); } }
    // qoralamalar
    const d = st.draft;
    if (d && d.kind === 'wall') {
      const pts = [...d.pts, d.cur]; ctx.strokeStyle = '#7c3aedaa'; ctx.lineWidth = Math.max(3, st.p.wallT * s); ctx.lineCap = 'square'; ctx.beginPath(); pts.forEach((p, i) => { const q = W2S(p); i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y); }); ctx.stroke();
      pts.forEach(p => dot(p, 4)); const a = d.pts[d.pts.length - 1], L = dist(a, d.cur); if (L > 1) { const m = W2S({ x: (a.x + d.cur.x) / 2, y: (a.y + d.cur.y) / 2 }); label(Mo.fmtLen(L, st.unit), m.x, m.y - 20); }
      if (d.pts.length >= 3 && dist(d.cur, d.pts[0]) < 2) dot(d.pts[0], 9, '#7c3aed55');
    }
    if (d && (d.kind === 'rect' || d.kind === 'siteRect')) {
      const a = W2S(d.a), b = W2S(d.b); ctx.fillStyle = d.kind === 'site' ? '#8cc56b33' : '#7c3aed1a'; ctx.strokeStyle = C.purple; ctx.lineWidth = 2; ctx.setLineDash([6, 4]); ctx.fillRect(a.x, a.y, b.x - a.x, b.y - a.y); ctx.strokeRect(a.x, a.y, b.x - a.x, b.y - a.y); ctx.setLineDash([]);
      const w = Math.abs(d.b.x - d.a.x), hh = Math.abs(d.b.y - d.a.y); label(`${Mo.fmtLen(w, st.unit)} × ${Mo.fmtLen(hh, st.unit)} · ${Mo.fmtArea(w * hh)}`, (a.x + b.x) / 2, (a.y + b.y) / 2);
    }
    const ln = d && d.kind === 'line' ? d : st.measure;
    if (ln) { const a = W2S(ln.a), b = W2S(ln.b); ctx.strokeStyle = C.purple; ctx.lineWidth = 2; ctx.setLineDash(d && d.split ? [6, 4] : []); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); ctx.setLineDash([]); dot(ln.a, 4); dot(ln.b, 4); label(Mo.fmtLen(dist(ln.a, ln.b), st.unit), (a.x + b.x) / 2, (a.y + b.y) / 2 - 16); }
    ctx.restore();
  }
  function itemHandles(it) {
    const r = (it.rot || 0) * Math.PI / 180, c = Math.cos(r), s = Math.sin(r), k = 30 / st.view.s;
    const L = (x, y) => ({ x: it.x + x * c - y * s, y: it.y + x * s + y * c });
    return { top: L(0, -it.d / 2), rot: L(0, -it.d / 2 - k), size: L(it.w / 2, it.d / 2) };
  }

  // ---------------------------------------------------------------- snapping
  function gridSnap(p) { if (!st.snap) return { x: Math.round(p.x), y: Math.round(p.y) }; const g = st.view.s > 1.2 ? 1 : 5; return { x: Math.round(p.x / g) * g, y: Math.round(p.y / g) * g }; }
  function snapPt(p, from, excl) {
    const tol = 14 / st.view.s, f = F();
    if (st.snap) {
      let best = null; const cand = []; f.walls.forEach(w => cand.push(w.a, w.b)); f.rooms.forEach(r => cand.push(...r.poly)); if (st.draft?.pts) cand.push(st.draft.pts[0]);
      for (const c of cand) { if (excl && excl.includes(c)) continue; const d = dist(c, p); if (d < tol && (!best || d < best.d)) best = { d, c }; }
      if (best) return { x: best.c.x, y: best.c.y };
      if (from) { // 0/45/90 burchak
        const ang = Math.atan2(p.y - from.y, p.x - from.x), L = dist(p, from), a2 = Math.round(ang / (Math.PI / 4)) * (Math.PI / 4);
        if (Math.abs(ang - a2) < .12) { const Ls = Math.round(L / 5) * 5; return { x: Math.round(from.x + Math.cos(a2) * Ls), y: Math.round(from.y + Math.sin(a2) * Ls) }; }
      }
      const hit = !excl && Mo.nearestWall(f, p, tol); if (hit) return { x: Math.round(hit.proj.x), y: Math.round(hit.proj.y) };
    }
    return gridSnap(p);
  }

  // ---------------------------------------------------------------- hit test
  function hitTest(p) {
    const f = F(), tol = 10 / st.view.s;
    const o = findSel(st.sel);
    if (o && st.sel.type === 'item') { const hd = itemHandles(o); if (dist(p, hd.rot) < tol * 1.6) return { type: 'itemRot', obj: o }; if (dist(p, hd.size) < tol * 1.4) return { type: 'itemSize', obj: o }; }
    if (o && st.sel.type === 'wall') { if (dist(p, o.a) < tol * 1.4) return { type: 'wallEnd', obj: o, end: 'a' }; if (dist(p, o.b) < tol * 1.4) return { type: 'wallEnd', obj: o, end: 'b' }; }
    if (o && (st.sel.type === 'room' || st.sel.type === 'site')) { const v = o.poly.find(q => dist(p, q) < tol * 1.4); if (v) return { type: 'vertex', obj: o, v }; }
    const items = [...f.items].reverse();
    for (const it of items) if (!byKind[it.kind]?.flat && pointInItem(p, it)) return { type: 'item', obj: it };
    for (const op of f.openings) { const w = f.walls.find(x => x.id === op.wall); if (!w) continue; const q = openingPos(w, op), s = segInfo(p, w.a, w.b); if (s.d < (w.t || 15) / 2 + tol && Math.abs(s.t * s.len - op.off) < op.w / 2) return { type: 'opening', obj: op }; }
    let bw = null; for (const w of f.walls) { const s = segInfo(p, w.a, w.b); if (s.d < (w.t || 15) / 2 + tol * .6 && (!bw || s.d < bw.d)) bw = { d: s.d, w }; } if (bw) return { type: 'wall', obj: bw.w };
    for (const it of items) if (byKind[it.kind]?.flat && pointInItem(p, it)) return { type: 'item', obj: it };
    for (const r of [...f.rooms].reverse()) if (pointInPoly(p, r.poly)) return { type: 'room', obj: r };
    if (st.p.site && st.fi === 0 && pointInPoly(p, st.p.site.poly)) return { type: 'site', obj: st.p.site };
    return null;
  }
  const isFree = it => { const c = byKind[it.kind]; return it.free || c?.outdoor || c?.flat || c?.ceil; };

  // ---------------------------------------------------------------- 2D pointer
  const ptrs = new Map(); let g = null, pinch = null;
  const evPt = e => { const r = cv.getBoundingClientRect(); return { sx: e.clientX - r.left, sy: e.clientY - r.top }; };
  cv.addEventListener('pointerdown', e => {
    if (e.button === 2) return; cv.setPointerCapture(e.pointerId); const { sx, sy } = evPt(e); ptrs.set(e.pointerId, { sx, sy });
    if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = { d: Math.hypot(a.sx - b.sx, a.sy - b.sy), mx: (a.sx + b.sx) / 2, my: (a.sy + b.sy) / 2 }; if (g?.kind === 'pan' || !g?.moved) g = null; return; }
    if (ptrs.size > 2) return;
    const p = S2W(sx, sy); g = { sx, sy, p, moved: false, marked: false, kind: 'pan', tx: st.view.tx, ty: st.view.ty, mid: e.button === 1 };
    if (e.button === 1) return;
    const t = st.tool;
    if (t === 'select' || t === 'furniture' || t === 'project') {
      const hit = hitTest(p);
      if (hit) {
        g.hit = hit;
        if (hit.type === 'item') { if (st.sel?.id !== hit.obj.id) select({ type: 'item', id: hit.obj.id }); g.kind = 'item'; g.off = { x: hit.obj.x - p.x, y: hit.obj.y - p.y }; }
        else if (hit.type === 'itemRot') g.kind = 'itemRot';
        else if (hit.type === 'itemSize') { g.kind = 'itemSize'; g.orig = { w: hit.obj.w, d: hit.obj.d }; }
        else if (hit.type === 'wallEnd') { g.kind = 'wallEnd'; g.pts = Mo.linkedPoints(F(), hit.obj[hit.end]); }
        else if (hit.type === 'vertex') { g.kind = 'vertex'; g.pts = hit.obj === st.p.site ? [hit.v] : Mo.linkedPoints(F(), hit.v); if (!g.pts.includes(hit.v)) g.pts.push(hit.v); }
        else if (hit.type === 'wall') { if (st.sel?.id !== hit.obj.id) select({ type: 'wall', id: hit.obj.id }); g.kind = 'wall'; const w = hit.obj; g.pts = [...new Set([...Mo.linkedPoints(F(), w.a), ...Mo.linkedPoints(F(), w.b)])]; g.orig = g.pts.map(q => ({ x: q.x, y: q.y })); }
        else if (hit.type === 'opening') { if (st.sel?.id !== hit.obj.id) select({ type: 'opening', id: hit.obj.id }); g.kind = 'opening'; }
        else { g.kind = 'pan'; g.selOnTap = hit; }
      } else g.selOnTap = 'none';
    } else if (t === 'wall') {
      const q = snapPt(p, st.draft?.pts?.at(-1)); if (!st.draft) { st.draft = { kind: 'wall', pts: [q], cur: q }; g.kind = 'wallNew'; } else { st.draft.cur = q; g.kind = 'wallNext'; } draw(); renderHint();
    } else if (t === 'room' || t === 'site') { const q = gridSnap(snapPt(p)); st.draft = { kind: t === 'site' ? 'siteRect' : 'rect', a: q, b: q }; g.kind = 'rect'; }
    else if (t === 'split' || t === 'measure') { const q = snapPt(p); st.draft = { kind: 'line', a: q, b: q, split: t === 'split' }; g.kind = 'line'; }
    else g.kind = 'tap';
  });
  cv.addEventListener('pointermove', e => {
    const { sx, sy } = evPt(e);
    if (!ptrs.has(e.pointerId)) { // sichqoncha bilan devor oldindan ko'rish
      if (st.tool === 'wall' && st.draft && e.pointerType === 'mouse') { st.draft.cur = snapPt(S2W(sx, sy), st.draft.pts.at(-1)); draw(); } return;
    }
    ptrs.set(e.pointerId, { sx, sy });
    if (pinch && ptrs.size === 2) { const [a, b] = [...ptrs.values()], d = Math.hypot(a.sx - b.sx, a.sy - b.sy), mx = (a.sx + b.sx) / 2, my = (a.sy + b.sy) / 2; st.view.tx += mx - pinch.mx; st.view.ty += my - pinch.my; zoomAt(d / Math.max(10, pinch.d), mx, my); pinch = { d, mx, my }; return; }
    if (!g) return; const p = S2W(sx, sy);
    if (!g.moved && Math.hypot(sx - g.sx, sy - g.sy) < 5) return; g.moved = true;
    const mk = () => { if (!g.marked) { mark(); g.marked = true; } };
    switch (g.kind) {
      case 'pan': st.view.tx = g.tx + sx - g.sx; st.view.ty = g.ty + sy - g.sy; draw(); return;
      case 'item': { mk(); const it = g.hit.obj, q = gridSnap({ x: p.x + g.off.x, y: p.y + g.off.y }); it.x = q.x; it.y = q.y; if (!isFree(it)) { if (byKind[it.kind]?.wall) Mo.snapItemToWall(F(), it, 40); Mo.resolveItem(F(), it); } break; }
      case 'itemRot': { mk(); const it = g.hit.obj; let a = Math.atan2(p.y - it.y, p.x - it.x) * 180 / Math.PI + 90; if (st.snap) a = Math.round(a / 15) * 15; it.rot = ((Math.round(a) % 360) + 360) % 360; if (!isFree(it)) Mo.resolveItem(F(), it); break; }
      case 'itemSize': { mk(); const it = g.hit.obj, r = -(it.rot || 0) * Math.PI / 180, dx = p.x - it.x, dy = p.y - it.y; const lx = dx * Math.cos(r) - dy * Math.sin(r), ly = dx * Math.sin(r) + dy * Math.cos(r); const gs = st.snap ? 5 : 1; it.w = Math.max(10, Math.round(Math.abs(lx) * 2 / gs) * gs); it.d = Math.max(byKind[it.kind]?.flat ? 10 : 2, Math.round(Math.abs(ly) * 2 / gs) * gs); break; }
      case 'wallEnd': case 'vertex': { mk(); const q = snapPt(p, null, g.pts); g.pts.forEach(v => { v.x = q.x; v.y = q.y; }); Mo.clampOpenings(F()); break; }
      case 'wall': { mk(); const w = g.hit.obj, L = wallLen(w) || 1, nx = -(w.b.y - w.a.y) / L, ny = (w.b.x - w.a.x) / L; let d = (p.x - g.p.x) * nx + (p.y - g.p.y) * ny; if (st.snap) d = Math.round(d / 5) * 5; g.pts.forEach((v, i) => { v.x = Math.round(g.orig[i].x + nx * d); v.y = Math.round(g.orig[i].y + ny * d); }); Mo.clampOpenings(F()); break; }
      case 'opening': { mk(); const op = g.hit.obj, hit = Mo.nearestWall(F(), p, 80); if (hit) { op.wall = hit.w.id; op.off = hit.t * hit.len; Mo.clampOpenings(F()); } break; }
      case 'wallNew': case 'wallNext': st.draft.cur = snapPt(p, st.draft.pts.length > 1 || g.kind === 'wallNext' ? st.draft.pts.at(-1) : st.draft.pts[0]); break;
      case 'rect': st.draft.b = gridSnap(snapPt(p)); break;
      case 'line': st.draft.b = snapPt(p, st.draft.a); break;
    }
    draw();
  });
  const pUp = e => {
    if (!ptrs.has(e.pointerId)) return; ptrs.delete(e.pointerId);
    if (pinch) { if (ptrs.size < 2) pinch = null; if (ptrs.size === 0) g = null; return; }
    if (!g) return; const G = g; g = null; const f = F();
    const { sx, sy } = evPt(e), p = S2W(sx, sy);
    switch (G.kind) {
      case 'pan': if (!G.moved && G.selOnTap) select(G.selOnTap === 'none' ? null : { type: G.selOnTap.type, id: G.selOnTap.type === 'site' ? 'site' : G.selOnTap.obj.id }); return;
      case 'item': case 'itemRot': case 'itemSize': case 'wallEnd': case 'vertex': case 'wall': case 'opening':
        if (G.moved) { if (G.kind === 'vertex' || G.kind === 'wallEnd' || G.kind === 'wall') cleanupWalls(); changed(); } else if (G.hit && ['item', 'wall', 'opening'].includes(G.hit.type)) select({ type: G.hit.type, id: G.hit.obj.id }); return;
      case 'wallNew': if (G.moved) commitWallSeg(); else draw(); renderHint(); return;
      case 'wallNext': commitWallSeg(); renderHint(); return;
      case 'rect': {
        const d = st.draft; st.draft = null; let { a, b } = d;
        if (!G.moved || Math.abs(b.x - a.x) < 30 || Math.abs(b.y - a.y) < 30) { if (st.tool === 'site') { toast('Hovli chegarasini surib chizing'); draw(); return; } const c = gridSnap(snapPt(p)); a = { x: c.x - 200, y: c.y - 150 }; b = { x: c.x + 200, y: c.y + 150 }; }
        const x = Math.min(a.x, b.x), y = Math.min(a.y, b.y), w = Math.abs(b.x - a.x), hh = Math.abs(b.y - a.y); mark();
        if (st.tool === 'site') { st.p.site = { poly: Mo.rectPoly(x, y, w, hh), grass: st.p.site?.grass || '#8cc56b' }; setTool('select'); select({ type: 'site', id: 'site' }); changed(); toast('Hovli chegarasi belgilandi'); return; }
        const r = Mo.addRoom(f, Mo.rectPoly(x, y, w, hh), 'room', st.p.wallT); r.poly.forEach(q => Mo.splitWallAt(f, q)); st.sel = { type: 'room', id: r.id }; changed(); toast(`Xona qo‘shildi · ${Mo.fmtArea(area(r.poly))}`); return;
      }
      case 'line': {
        const d = st.draft; st.draft = null;
        if (st.tool === 'measure') { st.measure = G.moved ? { a: d.a, b: d.b } : null; draw(); return; }
        if (!G.moved) { draw(); return; }
        const mid = { x: (d.a.x + d.b.x) / 2, y: (d.a.y + d.b.y) / 2 }; let room = f.rooms.find(r => pointInPoly(mid, r.poly));
        if (!room) { toast('Chiziq xona ichidan o‘tishi kerak'); draw(); return; }
        // chiziqni xona chegarasigacha uzaytirish
        const L = dist(d.a, d.b), ux = (d.b.x - d.a.x) / L, uy = (d.b.y - d.a.y) / L, big = 1e5; const a = { x: mid.x - ux * big, y: mid.y - uy * big }, b = { x: mid.x + ux * big, y: mid.y + uy * big };
        const before = snap(); const err = Mo.splitRoom(f, room, a, b, st.p.wallT);
        if (err) { toast(err); draw(); return; } st.hist.push(before); st.fut = []; changed(); toast('Xona ikkiga ajratildi'); return;
      }
      case 'tap': if (G.moved) { draw(); return; } tapTool(S2W(G.sx, G.sy)); return;
    }
  };
  cv.addEventListener('pointerup', pUp); cv.addEventListener('pointercancel', pUp);
  cv.addEventListener('wheel', e => { e.preventDefault(); const { sx, sy } = evPt(e); zoomAt(Math.exp(-e.deltaY * .0015), sx, sy); }, { passive: false });
  cv.addEventListener('contextmenu', e => e.preventDefault());
  cv.addEventListener('dblclick', () => { if (st.tool === 'wall' && st.draft) endDraft(); });

  function cleanupWalls() { const f = F(); f.walls = f.walls.filter(w => wallLen(w) >= 2); Mo.clampOpenings(f); f.rooms = f.rooms.filter(r => area(r.poly) > 100); }
  function commitWallSeg() {
    const d = st.draft, f = F(); if (!d) return; const a = d.pts.at(-1), b = d.cur;
    if (dist(a, b) < 10) { draw(); return; }
    mark(); Mo.splitWallAt(f, a); Mo.splitWallAt(f, b); Mo.addWall(f, { ...a }, { ...b }, st.p.wallT);
    d.pts.push({ ...b });
    if (d.pts.length >= 4 && dist(b, d.pts[0]) < 2) {
      const poly = d.pts.slice(0, -1); st.draft = null;
      if (area(poly) > 1e4 && !f.rooms.some(r => pointInPoly(Mo.centroid(poly), r.poly))) { const r = Mo.addRoom(f, poly, 'room', st.p.wallT); st.sel = { type: 'room', id: r.id }; toast(`Xona yaratildi · ${Mo.fmtArea(area(poly))}`); }
    }
    changed();
  }
  function endDraft() { st.draft = null; refresh(); }
  function tapTool(p) {
    const f = F(), t = st.tool;
    if (t === 'door' || t === 'window') {
      const hit = Mo.nearestWall(f, p, 30 / st.view.s + 10); if (!hit) return toast(t === 'door' ? 'Eshikni devor ustiga qo‘ying' : 'Derazani devor ustiga qo‘ying');
      mark(); const o = Mo.addOpening(f, t, p, { maxD: 30 / st.view.s + 10 }); if (!o) { st.hist.pop(); return toast('Devor juda qisqa'); }
      st.sel = { type: 'opening', id: o.id }; changed(); return;
    }
    if (t === 'stairs') { mark(); const it = newItem('stairs', gridSnap(p)); it.h = f.height || 280; Mo.resolveItem(f, it); st.sel = { type: 'item', id: it.id }; changed(); toast('Zina qo‘yildi — burish uchun ↻ ni suring'); return; }
    if (t === 'merge') {
      const r = f.rooms.find(r => pointInPoly(p, r.poly)); if (!r) return toast('Xonani bosing');
      if (!st.pick.length) { st.pick = [r.id]; draw(); renderHint(); return; }
      if (st.pick[0] === r.id) { st.pick = []; draw(); renderHint(); return; }
      const r1 = f.rooms.find(x => x.id === st.pick[0]); const before = snap(); const err = Mo.mergeRooms(f, r1, r); st.pick = [];
      if (err) { toast(err); refresh(); return; } st.hist.push(before); st.fut = []; st.sel = { type: 'room', id: r1.id }; changed(); toast('Xonalar birlashtirildi'); return;
    }
  }
  function newItem(kind, at) {
    const c = byKind[kind], f = F(); const it = { id: uid(), kind, x: Math.round(at.x), y: Math.round(at.y), rot: 0, w: c.w, d: c.d, h: c.h, color: c.color, elev: c.elev || 0 };
    f.items.push(it); return it;
  }
  function placeFromCatalog(kind) {
    const f = F(), c = byKind[kind]; let at = st.view ? S2W(cw / 2, ch / 2) : { x: 0, y: 0 };
    const rs = st.target && f.rooms.find(r => r.id === st.target); if (rs) at = centroid(rs.poly);
    else if (!c.outdoor) { const r = f.rooms.find(r => pointInPoly(at, r.poly)) || f.rooms[0]; if (r && !pointInPoly(at, r.poly)) at = centroid(r.poly); }
    mark(); const it = newItem(kind, gridSnap(at)); if (kind === 'stairs') it.h = f.height || 280;
    if (c.wall) Mo.snapItemToWall(f, it, 400); if (!isFree(it)) Mo.resolveItem(f, it);
    st.sel = { type: 'item', id: it.id }; st.tool = 'select'; renderTools(); changed(); toast(`${c.name} qo‘shildi`);
    if (st.mode === '2d') { const q = W2S(it); if (q.x < 0 || q.y < 0 || q.x > cw || q.y > ch) { st.view.tx += cw / 2 - q.x; st.view.ty += ch / 2 - q.y; draw(); } }
  }

  // ---------------------------------------------------------------- amallar
  function del() {
    const o = findSel(st.sel); if (!o) return; const f = F(); mark();
    const t = st.sel.type;
    if (t === 'item') f.items = f.items.filter(x => x !== o);
    else if (t === 'opening') f.openings = f.openings.filter(x => x !== o);
    else if (t === 'wall') Mo.removeWall(f, o.id);
    else if (t === 'room') f.rooms = f.rooms.filter(x => x !== o);
    else if (t === 'site') st.p.site = null;
    st.sel = null; changed();
  }
  function delRoomWithWalls() {
    const r = findSel(st.sel); if (!r) return; const f = F(); mark();
    const others = f.rooms.filter(x => x !== r);
    for (const w of [...f.walls]) if (onPolyEdge(w, r.poly) && !others.some(o => onPolyEdge(w, o.poly))) Mo.removeWall(f, w.id);
    f.items = f.items.filter(i => !pointInPoly(i, r.poly)); f.rooms = others; st.sel = null; changed(); toast('Xona devorlari va mebeli bilan o‘chirildi');
  }
  function copy() {
    const o = findSel(st.sel); if (!o || !['item', 'room', 'wall'].includes(st.sel.type)) return toast('Nusxalash uchun mebel, xona yoki devorni tanlang');
    const f = F(); st.clip = { type: st.sel.type, data: clone(o), items: st.sel.type === 'room' ? clone(f.items.filter(i => pointInPoly(i, o.poly))) : [] , openings: [] };
    toast('Nusxa olindi');
  }
  function paste() {
    const c = st.clip; if (!c) return toast('Bufer bo‘sh'); const f = F(); mark();
    if (c.type === 'item') { const it = { ...clone(c.data), id: uid(), x: c.data.x + 40, y: c.data.y + 40 }; f.items.push(it); if (!isFree(it)) Mo.resolveItem(f, it); st.sel = { type: 'item', id: it.id }; c.data = clone(it); }
    else if (c.type === 'room') { const b = Mo.bbox(c.data.poly), dx = b.w + 100; const r = Mo.addRoom(f, c.data.poly.map(q => ({ x: q.x + dx, y: q.y })), c.data.type, st.p.wallT); r.name = c.data.name; r.floor = c.data.floor; r.wall = c.data.wall; c.items.forEach(i => f.items.push({ ...clone(i), id: uid(), x: i.x + dx })); st.sel = { type: 'room', id: r.id }; c.data = clone(r); c.items = c.items.map(i => ({ ...i, x: i.x + dx })); }
    else if (c.type === 'wall') { const n = Mo.addWall(f, { x: c.data.a.x + 50, y: c.data.a.y + 50 }, { x: c.data.b.x + 50, y: c.data.b.y + 50 }, c.data.t); if (n[0]) { st.sel = { type: 'wall', id: n[0].id }; c.data = clone(n[0]); } }
    changed(); toast('Qo‘yildi');
  }
  function duplicate() { const o = findSel(st.sel); if (!o) return; const prev = st.clip; copy(); paste(); st.clip = prev; }
  function rotateItem(dg) { const it = findSel(st.sel); if (!it || st.sel.type !== 'item') return; mark(); it.rot = (((it.rot || 0) + dg) % 360 + 360) % 360; if (!isFree(it)) Mo.resolveItem(F(), it); changed(); }

  // ---------------------------------------------------------------- xususiyatlar paneli
  const toUnit = cm => st.unit === 'm' ? (cm / 100).toFixed(2) : String(Math.round(cm));
  const fromUnit = v => { const n = parseFloat(String(v).replace(',', '.')); if (!isFinite(n)) return null; return st.unit === 'm' ? n * 100 : n; };
  const U = () => st.unit === 'm' ? 'm' : 'cm';
  function numRow(label, cm, onSet, opt = {}) {
    const row = h(`<label class="fr"><span>${label}</span><div class="num"><input inputmode="decimal" value="${opt.raw != null ? opt.raw : toUnit(cm)}"><em>${opt.suffix || U()}</em></div></label>`);
    const inp = row.querySelector('input'); inp.addEventListener('change', () => { const v = opt.raw != null ? parseFloat(inp.value.replace(',', '.')) : fromUnit(inp.value); if (v == null || !isFinite(v)) { toast('Noto‘g‘ri qiymat'); renderPanel(); return; } mark(); onSet(v); changed(); }); inp.addEventListener('keydown', e => { if (e.key === 'Enter') inp.blur(); }); return row;
  }
  function colorRow(label, cur, list, onSet) {
    const row = h(`<div class="fr col"><span>${label}</span><div class="sw">${list.map(c => `<button style="--c:${c}" class="${c.toLowerCase() === String(cur).toLowerCase() ? 'on' : ''}" data-c="${c}" title="${c}"></button>`).join('')}<label class="sw-pick" title="Boshqa rang"><input type="color" value="${/^#[0-9a-f]{6}$/i.test(cur) ? cur : '#7c3aed'}"></label></div></div>`);
    row.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { mark(); onSet(b.dataset.c); changed(); });
    row.querySelector('input').addEventListener('change', e => { mark(); onSet(e.target.value); changed(); }); return row;
  }
  function selectRow(label, cur, opts, onSet) {
    const row = h(`<label class="fr"><span>${label}</span><select>${Object.entries(opts).map(([k, v]) => `<option value="${k}" ${k === cur ? 'selected' : ''}>${esc(v)}</option>`).join('')}</select></label>`);
    row.querySelector('select').addEventListener('change', e => { mark(); onSet(e.target.value); changed(); }); return row;
  }
  function textRow(label, cur, onSet) { const row = h(`<label class="fr"><span>${label}</span><input class="txt" maxlength="40" value="${esc(cur)}"></label>`); const i = row.querySelector('input'); i.addEventListener('change', () => { mark(); onSet(i.value.trim() || cur); changed(); }); i.addEventListener('keydown', e => { if (e.key === 'Enter') i.blur(); }); return row; }
  function actions(list) { const row = h(`<div class="acts"></div>`); list.forEach(([ic, name, fn, cls]) => { const b = h(`<button class="act ${cls || ''}">${IC[ic]}<span>${name}</span></button>`); b.onclick = fn; row.appendChild(b); }); return row; }
  function head(title, sub) { const e = h(`<div class="ph"><div><b>${esc(title)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</div><button class="ib ph-x" title="Yopish">${IC.close}</button></div>`); e.querySelector('.ph-x').onclick = () => { st.sel = null; if (['furniture', 'project', 'scene', 'export'].includes(st.tool)) st.tool = 'select'; renderTools(); refresh(); }; return e; }

  function renderPanel() {
    const o = findSel(st.sel); pin.innerHTML = ''; let open = true;
    if (o && st.sel.type === 'item') panelItem(o);
    else if (o && st.sel.type === 'wall') panelWall(o);
    else if (o && st.sel.type === 'room') panelRoom(o);
    else if (o && st.sel.type === 'opening') panelOpening(o);
    else if (o && st.sel.type === 'site') panelSite(o);
    else if (o && st.sel.type === 'roof') panelProject();
    else if (st.tool === 'scene') panelScene();
    else if (st.tool === 'export') panelExport();
    else if (st.tool === 'furniture') panelCatalog();
    else if (st.tool === 'project') panelProject();
    else { open = false; panelProject(true); }
    panel.classList.toggle('open', open); el.classList.toggle('has-panel', open);
  }
  function panelItem(it) {
    const c = byKind[it.kind];
    pin.append(head(c.name, 'Mebel · ' + (CATS.find(x => x.id === c.cat)?.name || '')));
    pin.append(numRow('Eni', it.w, v => it.w = Math.max(5, Math.round(v))), numRow('Chuqurligi', it.d, v => it.d = Math.max(1, Math.round(v))), numRow('Balandligi', it.h, v => it.h = Math.max(1, Math.round(v))));
    if (c.wall || c.elev || it.elev) pin.append(numRow('Poldan balandlik', it.elev || 0, v => it.elev = Math.max(0, Math.round(v))));
    pin.append(numRow('Burilish', 0, v => { it.rot = ((Math.round(v) % 360) + 360) % 360; if (!isFree(it)) Mo.resolveItem(F(), it); }, { raw: it.rot || 0, suffix: '°' }));
    pin.append(actions([['rotL', '−90°', () => rotateItem(-90)], ['rotL', '−15°', () => rotateItem(-15)], ['rotR', '+15°', () => rotateItem(15)], ['rotR', '+90°', () => rotateItem(90)]]));
    pin.append(colorRow('Rang', it.color, ITEM_COLORS, v => it.color = v));
    pin.append(actions([['dup', 'Dublikat', duplicate], ['copy', 'Nusxa', copy], ['paste', 'Qo‘yish', paste], ['wall', 'Devorga', () => { mark(); if (!Mo.snapItemToWall(F(), it, 300)) { st.hist.pop(); toast('Yaqinda devor yo‘q'); return; } changed(); }], ['trash', 'O‘chirish', del, 'danger']]));
  }
  function panelWall(w) {
    pin.append(head('Devor', Mo.fmtLen(wallLen(w), st.unit)));
    pin.append(numRow('Uzunligi', wallLen(w), v => Mo.setWallLength(F(), w, v)), numRow('Qalinligi', w.t || 15, v => w.t = Math.max(5, Math.min(80, Math.round(v)))), numRow('Balandligi', w.h || F().height, v => { w.h = Math.max(30, Math.min(1000, Math.round(v))); }));
    pin.append(actions([['door', 'Eshik', () => { mark(); const o = Mo.addOpening(F(), 'door', { x: (w.a.x + w.b.x) / 2, y: (w.a.y + w.b.y) / 2 }); if (o) { st.sel = { type: 'opening', id: o.id }; changed(); } else { st.hist.pop(); toast('Devor juda qisqa'); } }], ['window', 'Deraza', () => { mark(); const o = Mo.addOpening(F(), 'window', { x: (w.a.x + w.b.x) / 2, y: (w.a.y + w.b.y) / 2 }); if (o) { st.sel = { type: 'opening', id: o.id }; changed(); } else { st.hist.pop(); toast('Devor juda qisqa'); } }],
      ['split', 'Bo‘lish', () => { mark(); Mo.splitWallAt(F(), { x: Math.round((w.a.x + w.b.x) / 2), y: Math.round((w.a.y + w.b.y) / 2) }); changed(); toast('Devor ikkiga bo‘lindi'); }], ['copy', 'Nusxa', copy], ['trash', 'O‘chirish', del, 'danger']]));
  }
  function panelRoom(r) {
    const a = area(r.poly), b = Mo.bbox(r.poly), rect = r.poly.length === 4;
    pin.append(head(r.name, `${ROOM_TYPES[r.type]?.name || 'Xona'} · ${Mo.fmtArea(a)}`));
    pin.append(textRow('Nomi', r.name, v => r.name = v));
    pin.append(selectRow('Turi', r.type, Object.fromEntries(Object.entries(ROOM_TYPES).map(([k, v]) => [k, v.name])), v => { const old = ROOM_TYPES[r.type]?.name; if (r.name === old || /^Xona/.test(r.name)) r.name = ROOM_TYPES[v].name; r.type = v; r.floor = ROOM_TYPES[v].floor; }));
    pin.append(h(`<div class="fr"><span>Maydoni</span><b class="val">${Mo.fmtArea(a)}</b></div>`), h(`<div class="fr"><span>Perimetri</span><b class="val">${Mo.fmtLen(r.poly.reduce((s, q, i) => s + dist(q, r.poly[(i + 1) % r.poly.length]), 0), st.unit)}</b></div>`));
    if (rect) {
      const resize = (nw, nh) => { // o'ng/pastki tomonni surib, ulangan devorlar bilan
        const f = F(), dx = nw - b.w, dy = nh - b.h;
        const xs = r.poly.filter(q => q.x === b.x1).map(q => ({ ...q })), ys = r.poly.filter(q => q.y === b.y1).map(q => ({ ...q }));
        const moveSet = (pts, fn) => { const all = new Set(); pts.forEach(q => Mo.linkedPoints(f, q).forEach(v => all.add(v))); all.forEach(fn); };
        if (dx) moveSet(xs, v => v.x += dx); if (dy) moveSet(ys, v => v.y += dy); Mo.clampOpenings(f);
      };
      pin.append(numRow('Eni', b.w, v => resize(Math.max(50, Math.round(v)), b.h)), numRow('Bo‘yi', b.h, v => resize(b.w, Math.max(50, Math.round(v)))));
    }
    pin.append(selectRow('Pol materiali', r.floor || ROOM_TYPES[r.type]?.floor, Object.fromEntries(Object.entries(FLOOR_MATS).map(([k, v]) => [k, v.name])), v => r.floor = v));
    pin.append(colorRow('Devor rangi', r.wall || '#f7f5f2', WALL_COLORS, v => r.wall = v));
    pin.append(selectRow('Devor qoplamasi', r.wallTex || 'paint', Mo.WALL_TEX, v => r.wallTex = v));
    if (!['balcony', 'terrace'].includes(r.type)) pin.append(colorRow('Shift rangi', r.ceil || '#fbfaf8', Mo.CEIL_COLORS, v => r.ceil = v));
    pin.append(actions([['sofa', 'Mebel', () => setTool('furniture')], ['merge', 'Birlashtirish', () => { st.tool = 'merge'; st.pick = [r.id]; st.sel = null; renderTools(); refresh(); }], ['split', 'Ajratish', () => setTool('split')], ['copy', 'Nusxa', copy], ['paste', 'Qo‘yish', paste]]));
    pin.append(actions([['trash', 'Xonani o‘chirish', del, 'danger'], ['trash', 'Devorlari bilan', delRoomWithWalls, 'danger']]));
  }
  function panelOpening(o) {
    const isDoor = o.kind === 'door';
    pin.append(head(isDoor ? 'Eshik' : 'Deraza', Mo.fmtLen(o.w, st.unit)));
    pin.append(numRow('Eni', o.w, v => { o.w = Math.max(30, Math.round(v)); Mo.clampOpenings(F()); }), numRow('Balandligi', o.h, v => o.h = Math.max(30, Math.min(F().height - (o.sill || 0), Math.round(v)))));
    if (!isDoor) pin.append(numRow('Poldan balandlik', o.sill, v => o.sill = Math.max(0, Math.min(F().height - 30, Math.round(v)))));
    pin.append(selectRow('Turi', o.style, isDoor ? { single: 'Bir tabaqali', double: 'Ikki tabaqali', sliding: 'Surma (oyna)', garage: 'Garaj darvozasi' } : { standard: 'Standart', wide: 'Keng (panorama)' }, v => { o.style = v; if (v === 'wide') { o.sill = 30; o.h = Math.min(F().height - 40, 220); } if (v === 'garage') { o.w = Math.max(o.w, 240); o.h = Math.min(220, F().height - 20); Mo.clampOpenings(F()); } }));
    if (isDoor) pin.append(colorRow(o.style === 'garage' ? 'Darvoza rangi' : 'Eshik rangi', o.color || (o.style === 'garage' ? '#d9d6de' : '#a37a55'), Mo.DOOR_COLORS, v => o.color = v));
    pin.append(colorRow(isDoor ? 'Rom (kosyak) rangi' : 'Rom rangi', o.frame || (isDoor ? '#efe9df' : '#ffffff'), Mo.FRAME_COLORS, v => o.frame = v));
    pin.append(actions([...(isDoor ? [['rotR', 'Ochilish tomoni', () => { mark(); o.flip = !o.flip; changed(); }]] : []), ['trash', 'O‘chirish', del, 'danger']]));
  }
  function panelSite(s) {
    const b = Mo.bbox(s.poly);
    pin.append(head('Hovli', `${Mo.fmtLen(b.w, st.unit)} × ${Mo.fmtLen(b.h, st.unit)} · ${Mo.fmtArea(area(s.poly))}`));
    pin.append(selectRow('Qoplama', s.ground || 'grass', Mo.SITE_GROUND, v => s.ground = v));
    pin.append(colorRow('Maysa rangi', s.grass || '#8cc56b', ['#8cc56b', '#6fae55', '#a8cf8e', '#c9c3b8', '#d8cfb8', '#9a9a94'], v => s.grass = v));
    pin.append(h(`<p class="note">Burchaklarni surib hovli shaklini o‘zgartiring. Daraxt, gul, basseyn, yo‘lak — «Mebel» → «Hovli va bog‘».</p>`));
    pin.append(actions([['sofa', 'Bog‘ buyumlari', () => { st.cat = 'outdoor'; setTool('furniture'); }], ['trash', 'O‘chirish', del, 'danger']]));
  }
  function panelProject(quiet) {
    const s = Mo.stats(st.p), f = F();
    pin.append(head(st.p.name, `${s.floors} qavat · ${s.rooms} xona · ${Mo.fmtArea(s.area)}`));
    if (quiet) pin.querySelector('.ph-x').remove();
    const box = h(`<div class="stats"><div><b>${Mo.fmtArea(s.area)}</b><small>Yashash maydoni</small></div><div><b>${s.rooms}</b><small>Xonalar</small></div><div><b>${s.floors}</b><small>Qavatlar</small></div></div>`); pin.append(box);
    pin.append(h(`<div class="sec">Joriy qavat</div>`));
    pin.append(textRow('Qavat nomi', f.name, v => f.name = v), numRow('Shift balandligi', f.height, v => { f.height = Math.max(200, Math.min(600, Math.round(v))); f.items.forEach(i => { if (i.kind === 'stairs') i.h = f.height; }); }));
    pin.append(actions([['plus', 'Qavat (nusxa)', () => addFloor(true)], ['plus', 'Bo‘sh qavat', () => addFloor(false)], ...(st.p.floors.length > 1 ? [['trash', 'Qavatni o‘chirish', () => modal({ title: `${f.name} o‘chirilsinmi?`, text: 'Qavatdagi barcha devor, xona va mebellar o‘chadi. Bekor qilish (undo) mumkin.', ok: 'O‘chirish', danger: true }).then(y => { if (!y) return; mark(); st.p.floors.splice(st.fi, 1); st.p.floors.forEach((x, i) => x.level = i); st.fi = Math.max(0, st.fi - 1); st.sel = null; changed(); zoomFit(); }), 'danger']] : [])]));
    pin.append(h(`<div class="sec">Bino</div>`));
    pin.append(selectRow('Tom turi', st.p.roof.type, ROOF_TYPES, v => st.p.roof.type = v));
    pin.append(colorRow('Tom rangi', st.p.roof.color, ['#6b4f9e', '#3d3a45', '#8c3b2e', '#5b6b7a', '#a0522d', '#2f4f4f'], v => st.p.roof.color = v));
    pin.append(selectRow('Fasad materiali', st.p.facade.mat || 'plaster', Mo.FACADE_MATS, v => st.p.facade.mat = v));
    pin.append(colorRow('Fasad rangi', st.p.facade.color, ['#f4f1ea', '#ffffff', '#e8e2d6', '#d9cfc1', '#c9b8e8', '#9aa3ad', '#3d3a45'], v => st.p.facade.color = v));
    pin.append(numRow('Yangi devor qalinligi', st.p.wallT, v => st.p.wallT = Math.max(5, Math.min(60, Math.round(v)))));
    pin.append(h(`<div class="sec">Muharrir</div>`));
    const opts = h(`<div class="toggles"><button data-k="grid" class="${st.grid ? 'on' : ''}">${IC.grid}<span>To‘r</span></button><button data-k="snap" class="${st.snap ? 'on' : ''}">${IC.magnet}<span>Yopishish</span></button><button data-k="unit">${IC.measure}<span>${st.unit === 'm' ? 'Metr (m)' : 'Santimetr (cm)'}</span></button></div>`);
    opts.querySelectorAll('button').forEach(b => b.onclick = () => { const k = b.dataset.k; if (k === 'unit') st.unit = st.unit === 'm' ? 'cm' : 'm'; else st[k] = !st[k]; settings.set({ ...settings.get(), unit: st.unit, grid: st.grid, snap: st.snap }); refresh(); });
    pin.append(opts);
    pin.append(actions([['save', 'Saqlash', manualSave], ['share', 'Eksport', () => setTool('export')], ['copy', 'Nusxa', copy], ['paste', 'Qo‘yish', paste]]));
  }
  function panelCatalog() {
    pin.append(head('Mebel katalogi', `${ITEMS.length} ta buyum`));
    const top = h(`<div class="cat-top"><div class="search">${IC.search}<input placeholder="Qidirish: divan, stol, gul…" value="${esc(st.q)}"></div><div class="chips"><button data-c="" class="${!st.cat ? 'on' : ''}">Barchasi</button>${CATS.map(c => `<button data-c="${c.id}" class="${st.cat === c.id ? 'on' : ''}">${c.icon} ${c.name}</button>`).join('')}</div></div>`);
    const grid = h(`<div class="cat-grid"></div>`);
    const fill = () => {
      grid.innerHTML = ''; const list = search(st.q, st.cat);
      if (!list.length) grid.innerHTML = '<p class="note">Hech narsa topilmadi.</p>';
      list.forEach(c => {
        const b = h(`<button class="ci" title="${esc(c.name)}"><canvas width="120" height="90"></canvas><span>${esc(c.name)}</span><small>${Math.round(c.w)}×${Math.round(c.d)} cm</small></button>`);
        const g2 = b.querySelector('canvas').getContext('2d'), sc = Math.min(100 / c.w, 70 / c.d); g2.translate(60, 45); drawSymbol(g2, c, sc);
        b.onclick = () => placeFromCatalog(c.kind); grid.appendChild(b);
      });
    };
    top.querySelector('input').addEventListener('input', e => { st.q = e.target.value; fill(); });
    top.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { st.cat = b.dataset.c; top.querySelectorAll('[data-c]').forEach(x => x.classList.toggle('on', x === b)); fill(); });
    pin.append(top, grid); fill();
  }


  // ---------------------------------------------------------------- sahna: kun/tun, chiroqlar, sifat
  function setTime(t, panel = true) { st.time = t; v3?.setTime(t); if (panel) renderPanel(); }
  function panelScene() {
    pin.append(head('Sahna va render', 'Kun/tun · chiroqlar · sifat'));
    const presets = [['Tong', 7, 'sun'], ['Kun', 13, 'sun'], ['Kechqurun', 18.5, 'sun'], ['Tun', 22, 'moon']];
    const row = h(`<div class="fr col"><span>Vaqt: <b data-tv>${fmtTime(st.time)}</b></span><input type="range" class="rng" min="0" max="23.75" step="0.25" value="${st.time}" aria-label="Kun vaqti"><div class="toggles">${presets.map(([n, v, ic]) => `<button data-t="${v}" class="${Math.abs(st.time - v) < .3 ? 'on' : ''}">${IC[ic]}<span>${n}</span></button>`).join('')}</div></div>`);
    const rng = row.querySelector('input'); rng.oninput = () => { setTime(+rng.value, false); row.querySelector('[data-tv]').textContent = fmtTime(+rng.value); }; rng.onchange = () => renderPanel();
    row.querySelectorAll('[data-t]').forEach(b => b.onclick = () => setTime(+b.dataset.t));
    pin.append(row);
    const lt = h(`<div class="toggles"><button class="${st.lights ? 'on' : ''}">${IC.bulb}<span>Chiroqlar: ${st.lights ? 'yoqilgan' : 'o‘chiq'}</span></button></div>`);
    lt.querySelector('button').onclick = () => { st.lights = !st.lights; if (v3) { v3.opts.lights = st.lights; v3._applyLight(); } renderPanel(); };
    pin.append(lt, h(`<p class="note">Tunda shift chirog‘i, torsher, lampa va tashqi chiroqlar yonadi («Mebel» → «Chiroqlar»).</p>`));
    pin.append(h(`<div class="sec">Sifat</div>`));
    const q = h(`<div class="seg q3">${['low', 'medium', 'high'].map(k => `<button data-q="${k}" class="${st.quality === k ? 'on' : ''}">${QN[k]}</button>`).join('')}</div>`);
    q.querySelectorAll('button').forEach(b => b.onclick = () => { st.quality = b.dataset.q; settings.set({ ...settings.get(), quality: st.quality }); v3?.setQuality(st.quality); renderPanel(); toast(`Sifat: ${QN[st.quality]}`); });
    pin.append(q, h(`<p class="note">Low — tez, soyasiz. Medium — soyalar. High — yumshoq soyalar va aks ettirish (marmar, oyna, metall).</p>`));
    pin.append(actions([['camera', 'HD render', doRender], ['walk', 'Yurish', startWalk]]));
  }
  async function doRender() {
    if (st.mode !== '3d') await setMode('3d'); if (!v3) return;
    const sm = matchMedia('(max-width: 700px)').matches, [w, hh] = st.quality === 'high' ? (sm ? [1600, 900] : [1920, 1080]) : st.quality === 'medium' ? [1600, 900] : [1280, 720];
    busy(true, 'Render qilinmoqda…'); await nextFrame();
    let url = ''; try { url = await v3.renderHD(w, hh, st.quality); } catch (e) { console.error(e); } busy(false);
    if (!url) return toast('Render qilib bo‘lmadi');
    const s = sheet('HD render', `<img class="render-img" src="${url}" alt="Render"><p class="note">${w}×${hh} · ${fmtTime(st.time)} · ${QN[st.quality]}</p><div class="mact"><button class="btn ghost" data-x>Yopish</button><button class="btn pri" data-dl>${IC.download}<span>Yuklab olish</span>${prem.canExport(st.p.id) ? '' : '<em class="pbadge">Premium</em>'}</button></div>`, { wide: true });
    s.body.querySelector('[data-x]').onclick = () => s.close();
    s.body.querySelector('[data-dl]').onclick = () => sendFile(() => Ex.dataURLBlob(url), `${Ex.safeName(st.p.name)}-render.jpg`, 'HD render');
  }
  // ---------------------------------------------------------------- yurish rejimi
  async function startWalk() {
    if (walker) return; if (st.mode !== '3d') await setMode('3d'); if (!v3) return;
    let Walk; try { ({ Walk } = await import('./walk.js?v=h3')); } catch (e) { return toast('Yurish rejimi yuklanmadi'); }
    st.sel = null; st.tool = 'select'; el.classList.add('walking'); renderTools(); renderPanel(); v3.setSelection(null);
    walker = new Walk(v3, st.p, st.fi, { toast, icons: { close: IC.close, run: IC.run, door: IC.door, cam: IC.camera }, onExit: () => { walker = null; el.classList.remove('walking'); v3.setOptions({ walk: false }); v3.fit(false); refresh(); } });
    v3.walk = walker; v3.setOptions({ walk: true }); v3.resize();
    toast('Yurish: eshikni ochish — «Eshik» tugmasi yoki eshik ustiga bosing');
  }
  // ---------------------------------------------------------------- eksport, ulashish, tarix
  async function shot3d(w, hh, type = 'image/jpeg') {
    if (v3 && st.mode === '3d') return v3.renderImage(w, hh, null, type);
    const { View3D } = await import('./view3d.js?v=h3'); return View3D.snapshotProject(st.p, w, hh, { quality: st.quality === 'low' ? 'medium' : st.quality, time: st.time });
  }
  async function sendFile(make, name, label) {
    if (!ensurePremium(label, toast, st.p)) return;
    busy(true, 'Fayl tayyorlanmoqda…'); await nextFrame();
    try { const blob = await make(); const via = await Ex.deliver(blob, name, prem.tokenFor(st.p.id), st.p.id); busy(false); toast(via === 'bot' ? 'Fayl @onesuperapp chatiga yuborildi' : 'Fayl yuklab olindi'); }
    catch (e) { busy(false); console.error(e); toast(e.message || 'Xatolik'); }
  }
  function panelExport() {
    const nm = Ex.safeName(st.p.name), pa = prem.canExport(st.p.id);
    pin.append(head('Eksport va ulashish', prem.active() ? `Premium faol · ${prem.until()} gacha` : pa ? `Bir martalik eksport · ${prem.oneUntil(st.p.id)} gacha` : 'Yuklab olish — Premium'));
    if (!pa) { const pb = h(`<button class="prem-cta">${IC.crown}<div><b>Olam HOME Premium</b><small>Oylik 29 000 · yillik 199 000 · bitta loyiha 9 900 so‘m</small></div></button>`); pb.onclick = () => { const m = openPremium('', toast, st.p); m.onClose = () => { if (!dead && st.tool === 'export') renderPanel(); }; }; pin.append(pb); }
    pin.append(h(`<div class="sec">Yuklab olish</div>`));
    const rows = [
      ['image', '2D reja (PNG)', `${F().name}, o‘lchamlar bilan`, () => sendFile(() => Ex.canvasBlob(Ex.planCanvas(st.p, st.fi, { unit: st.unit })), `${nm}-${Ex.safeName(F().name)}-reja.png`, '2D reja PNG')],
      ['cube', '3D rasm (PNG)', 'Joriy 3D ko‘rinish', () => sendFile(async () => Ex.dataURLBlob(await shot3d(1600, 1000, 'image/png')), `${nm}-3d.png`, '3D rasm')],
      ['camera', 'HD render (JPG)', `${QN[st.quality]} sifat, ${fmtTime(st.time)}`, doRender],
      ['file', 'PDF hujjat', 'Muqova, 3D, har qavat rejasi va xonalar', () => sendFile(async () => Ex.buildPDF(st.p, { img3d: await shot3d(1200, 800), w3d: 1200, h3d: 800, unit: st.unit }), `${nm}.pdf`, 'PDF hujjat')],
      ['file', 'JSON (tahrirlanadigan)', 'Loyiha ma’lumotlari — qayta import qilish mumkin', () => sendFile(() => new Blob([Ex.projectJSON(st.p)], { type: 'application/json' }), `${nm}.onehome.json`, 'JSON fayl')]
    ];
    const list = h(`<div class="exp"></div>`);
    rows.forEach(([ic, t, sub, fn]) => { const b = h(`<button class="exp-r">${IC[ic]}<div><b>${t}</b><small>${esc(sub)}</small></div>${pa ? IC.download : '<em class="pbadge">Premium</em>'}</button>`); b.onclick = fn; list.appendChild(b); });
    pin.append(list);
    pin.append(h(`<div class="sec">Ulashish va sinxronlash</div>`));
    pin.append(actions([['link', 'Havola', shareProject], ['cloud', 'Bulutga', () => { if (!cloudOK()) return toast('Telegram bulut — faqat @onesuperapp ichida'); pushSoon(st.p, 0); toast('Telegram bulutiga saqlanmoqda'); }], ['save', 'Versiya', async () => { await doSave(true); const ok = await addVersion(st.p, 'Qo‘lda versiya'); toast(ok ? 'Versiya saqlandi' : 'O‘zgarish yo‘q — versiya bir xil'); fillHist(); }]]));
    pin.append(h(`<p class="note">${cloudOK() ? 'Loyihalar Telegram bulutiga avtomatik saqlanadi — boshqa qurilmada ham ochiladi.' : 'Brauzerda loyihalar shu qurilmada saqlanadi. Telegram ichida bulut sinxronlash avtomatik ishlaydi.'}</p>`));
    pin.append(h(`<div class="sec">Tarix (versiyalar)</div>`));
    const hb = h(`<div class="vers"><p class="note">Yuklanmoqda…</p></div>`); pin.append(hb);
    const fillHist = async () => {
      const vs = await listVersions(st.p.id);
      hb.innerHTML = vs.length ? '' : '<p class="note">Hali versiya yo‘q. Versiyalar loyiha ochilganda, qo‘lda saqlaganda va har 10 daqiqada avtomatik yaratiladi.</p>';
      vs.forEach(v => { const r = h(`<div class="ver"><div><b>${esc(v.label)}</b><small>${fmtDT(v.ts)} · ${(v.size / 1024).toFixed(0)} KB</small></div><button class="btn ghost sm">${IC.history}<span>Tiklash</span></button></div>`); r.querySelector('button').onclick = () => restoreVersion(v.ts); hb.appendChild(r); });
    };
    fillHist();
  }
  async function restoreVersion(ts) {
    const v = await getVersion(st.p.id, ts); if (!v) return toast('Versiya topilmadi');
    if (!(await modal({ title: 'Versiya tiklansinmi?', text: `${fmtDT(ts)} holatiga qaytariladi. Joriy holatni «Bekor qilish» (undo) bilan qaytarish mumkin.`, ok: 'Tiklash' }))) return;
    mark(); Object.assign(st.p, { floors: v.floors, site: v.site, roof: v.roof, facade: v.facade, wallH: v.wallH, wallT: v.wallT }); st.fi = 0; st.sel = null; changed(); zoomFit(); toast('Versiya tiklandi');
  }
  async function shareProject() {
    busy(true, 'Havola tayyorlanmoqda…'); let url = ''; try { url = await Ex.shareLink(st.p); } catch (e) { console.error(e); } busy(false);
    if (!url) return toast('Havola yaratib bo‘lmadi');
    const long = url.length > 3800;
    const s = sheet('Ulashish havolasi', `<p class="note">Havolani ochgan kishi loyihaning tahrirlanadigan nusxasini oladi — sizning loyihangiz o‘zgarmaydi.${long ? ` Loyiha katta (${(url.length / 1000).toFixed(1)}k belgi) — Telegram xabariga sig‘masa, «Nusxa olish» ni ishlating.` : ''}</p><input class="minput" readonly value="${esc(url)}"><div class="mact"><button class="btn ghost" data-cp>${IC.copy}<span>Nusxa olish</span></button><button class="btn pri" data-tg>${IC.share}<span>Telegramda</span></button></div>`);
    s.body.querySelector('input').onclick = e => e.target.select();
    s.body.querySelector('[data-cp]').onclick = async () => toast(await copyText(url) ? 'Havola nusxalandi' : 'Nusxa olib bo‘lmadi');
    s.body.querySelector('[data-tg]').onclick = () => shareTelegram(url, `Olam HOME loyihasi: ${st.p.name}`);
  }

  // ---------------------------------------------------------------- 2D / 3D
  async function setMode(m) {
    if (m === st.mode) return; if (walker && m === '2d') walker.exit(); st.mode = m; el.classList.toggle('m3d', m === '3d'); st.draft = null; if (!['select', 'furniture', 'project', 'export', ...(m === '3d' ? ['scene'] : [])].includes(st.tool)) st.tool = 'select';
    if (m === '3d') {
      if (!v3) {
        el.classList.add('loading3d');
        try {
          const { View3D } = await import('./view3d.js?v=h3');
          v3 = new View3D(host3d, {
            onSelect: sel => select(sel),
            onItemDrag: (id, x, y) => { const it = F().items.find(i => i.id === id); if (!it) return null; if (!v3drag) { mark(); v3drag = true; } const q = gridSnap({ x, y }); it.x = q.x; it.y = q.y; if (!isFree(it)) { if (byKind[it.kind]?.wall) Mo.snapItemToWall(F(), it, 40); Mo.resolveItem(F(), it); } return it; },
            onItemDragEnd: () => { v3drag = false; changed(); }
          }, { quality: st.quality });
          v3.time = st.time; v3.opts.lights = st.lights; v3.setProject(st.p, st.fi); v3.fit();
        } catch (e) { console.error(e); toast('3D ishga tushmadi: ' + (e.message || e)); st.mode = '2d'; el.classList.remove('m3d'); }
        el.classList.remove('loading3d');
      }
      if (v3) { v3.resize(); v3.setProject(st.p, st.fi); v3.start(); }
    } else { v3?.stop(); requestAnimationFrame(resize2d); }
    renderTools(); refresh();
  }
  el.querySelectorAll('.seg button').forEach(b => b.onclick = () => setMode(b.dataset.mode));

  // ---------------------------------------------------------------- tugmalar
  el.addEventListener('click', e => {
    const tb = e.target.closest('[data-tool]'); if (tb) { const t = tb.dataset.tool; if (t === st.tool && ['furniture', 'project', 'scene', 'export'].includes(t)) setTool('select'); else setTool(t); return; }
    const vb = e.target.closest('[data-v3]'); if (vb && v3) { const k = vb.dataset.v3; if (k === 'top') v3.fit(true); else if (k === 'fit3') v3.fit(false); else { v3.setOptions({ [k]: !v3.opts[k] }); if (k === 'allFloors') v3.fit(false); } renderTools(); return; }
    const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return;
    if (a === 'exit') exit(); else if (a === 'undo') undo(); else if (a === 'redo') redo();
    else if (a === 'save') manualSave();
    else if (a === 'zin') zoomAt(1.25); else if (a === 'zout') zoomAt(.8); else if (a === 'zfit') zoomFit();
    else if (a === 'draftEnd') endDraft();
    else if (a === 'draftUndo') { const d = st.draft; if (!d) return; if (d.pts.length > 1) { undo(); d.pts.pop(); st.draft = d; } else st.draft = null; refresh(); }
  });
  const onKey = e => {
    if (dead || walker || document.querySelector('.modal')) return; const tag = (e.target.tagName || '').toLowerCase(); if (tag === 'input' || tag === 'select' || tag === 'textarea') return;
    const k = e.key.toLowerCase(), mod = e.ctrlKey || e.metaKey;
    if (mod && k === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); }
    else if (mod && k === 'y') { e.preventDefault(); redo(); }
    else if (mod && k === 'c') { e.preventDefault(); copy(); }
    else if (mod && k === 'v') { e.preventDefault(); paste(); }
    else if (mod && k === 'd') { e.preventDefault(); duplicate(); }
    else if (mod && k === 's') { e.preventDefault(); manualSave(); }
    else if (k === 'delete' || k === 'backspace') { if (st.sel) { e.preventDefault(); del(); } }
    else if (k === 'escape') { if (st.draft) endDraft(); else if (st.tool !== 'select') setTool('select'); else select(null); }
    else if (k === 'enter' && st.draft) endDraft();
    else if (k === 'r' && st.sel?.type === 'item') rotateItem(e.shiftKey ? -90 : 90);
    else if (!mod && st.mode === '2d') { const map = { v: 'select', w: 'wall', x: 'room', d: 'door', o: 'window', m: 'measure' }; if (map[k]) setTool(map[k]); }
  };
  document.addEventListener('keydown', onKey);
  const flush = () => { if (st.saveState === 'dirty') doSave(true); };
  const onVis = () => { if (document.visibilityState === 'hidden') flush(); };
  document.addEventListener('visibilitychange', onVis); addEventListener('pagehide', flush);
  const ro = new ResizeObserver(() => { if (st.mode === '2d') resize2d(); }); ro.observe(stage);

  async function exit() {
    if (dead) return; walker?.exit(); dead = true; await doSave(true); document.removeEventListener('keydown', onKey); document.removeEventListener('visibilitychange', onVis); removeEventListener('pagehide', flush); ro.disconnect(); v3?.dispose(); onExit?.(st.p);
  }
  renderTools(); resize2d(); refresh();
  if (!F().walls.length && !F().rooms.length) setTimeout(() => { if (!dead) { setTool('room'); toast('Boshlash: «Xona» bilan to‘rtburchak chizing yoki «Devor» bilan erkin chizing'); } }, 300);
  addVersion(st.p, 'Ochilganda');
  return { exit, back: () => { if (walker) walker.exit(); else if (document.querySelector('.modal')) document.querySelector('.modal').click(); else exit(); }, st };
}
