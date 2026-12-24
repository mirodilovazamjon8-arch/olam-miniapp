// Olam HOME — yagona loyiha modeli. Barcha o'lchovlar santimetrda (cm). 2D: x o'ngga, y pastga.
// 3D shu modeldan quriladi (view3d.js). Loyiha strukturali JSON sifatida saqlanadi.
export const VERSION = 1;
export const uid = () => Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
export const clone = o => JSON.parse(JSON.stringify(o));

export const ROOM_TYPES = {
  living: { name: 'Mehmonxona', fill: '#efe7ff', floor: 'parquet' },
  bedroom: { name: 'Yotoqxona', fill: '#e7f0ff', floor: 'laminate' },
  kitchen: { name: 'Oshxona', fill: '#fff3e2', floor: 'tile' },
  bath: { name: 'Hammom', fill: '#e2f6f7', floor: 'tile' },
  wc: { name: 'Hojatxona', fill: '#e8f4ee', floor: 'tile' },
  hall: { name: 'Koridor', fill: '#f2f0f5', floor: 'laminate' },
  kids: { name: 'Bolalar xonasi', fill: '#fdeaf2', floor: 'carpet' },
  office: { name: 'Ish xonasi', fill: '#eef0e2', floor: 'parquet' },
  storage: { name: 'Ombor', fill: '#eeeeee', floor: 'concrete' },
  garage: { name: 'Garaj', fill: '#e6e6e9', floor: 'concrete' },
  balcony: { name: 'Balkon', fill: '#e9f6e4', floor: 'tile' },
  terrace: { name: 'Terassa', fill: '#f3ecdf', floor: 'wood_dark' },
  shop: { name: 'Savdo zali', fill: '#f0eaff', floor: 'marble' },
  room: { name: 'Xona', fill: '#f4f1fa', floor: 'laminate' }
};
export const FLOOR_MATS = {
  parquet: { name: 'Parket', color: '#c89f6f' }, laminate: { name: 'Laminat', color: '#b98b5e' },
  wood_dark: { name: 'To‘q yog‘och', color: '#7a5234' }, tile: { name: 'Kafel', color: '#dcd9d2' },
  marble: { name: 'Marmar', color: '#efece6' }, concrete: { name: 'Beton', color: '#a7a7a3' },
  carpet: { name: 'Gilam', color: '#a497c0' }, stone: { name: 'Tosh', color: '#8d8a83' }
};
export const WALL_COLORS = ['#f7f5f2', '#ffffff', '#ece6f8', '#e3ecf7', '#f6e9dc', '#e6f1e6', '#d9d4cc', '#5b4a7a', '#2f3440'];
export const WALL_TEX = { paint: 'Bo‘yoq', plaster: 'Dekorativ suvoq', wallpaper: 'Gulqog‘oz', brick: 'G‘isht', wood: 'Yog‘och panel', tile: 'Kafel', stone: 'Tosh', concrete: 'Beton' };
export const FACADE_MATS = { plaster: 'Suvoq', brick: 'G‘isht', stone: 'Tosh', wood: 'Yog‘och', panel: 'Kompozit panel', concrete: 'Beton' };
export const SITE_GROUND = { grass: 'Maysa', gravel: 'Shag‘al', paving: 'Plitka', soil: 'Tuproq' };
export const CEIL_COLORS = ['#fbfaf8', '#ffffff', '#f3eee6', '#ece6f8', '#e3ecf7', '#d9d4cc', '#3a3442'];
export const DOOR_COLORS = ['#a37a55', '#6b4a2f', '#d9c3a3', '#f4f2ee', '#ffffff', '#2f2f38', '#5b4a7a', '#8a8f99'];
export const FRAME_COLORS = ['#ffffff', '#efe9df', '#8b5e3c', '#3d3a45', '#1d1d22', '#9aa0a8'];
export const ROOF_TYPES = { gable: 'Ikki nishabli', hip: 'To‘rt nishabli', flat: 'Tekis', none: 'Tomsiz' };

export const PROJECT_TYPES = {
  blank: 'Bo‘sh loyiha', house: 'Tayyor uy', apartment: 'Kvartira', yard: 'Hovlili uy',
  two: 'Ikki qavatli uy', multi: 'Ko‘p qavatli bino', commercial: 'Tijorat binosi', interior: 'Interyer', exterior: 'Eksteryer'
};

export function emptyFloor(level = 0, height = 280) {
  return { id: uid(), name: `${level + 1}-qavat`, level, height, walls: [], rooms: [], openings: [], items: [] };
}
export function newProject(type = 'blank', name) {
  const now = Date.now();
  return {
    id: uid(), v: VERSION, name: name || PROJECT_TYPES[type] || 'Yangi loyiha', type, createdAt: now, updatedAt: now, openedAt: now,
    fav: false, preview: '', wallH: 280, wallT: 15,
    floors: [emptyFloor(0)], site: null, roof: { type: 'gable', color: '#6b4f9e', pitch: 28, overhang: 40 },
    facade: { color: '#f4f1ea' }
  };
}

// ---------------------------------------------------------------- geometriya
export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const wallLen = w => dist(w.a, w.b);
export function area(poly) { let s = 0; for (let i = 0; i < poly.length; i++) { const p = poly[i], q = poly[(i + 1) % poly.length]; s += p.x * q.y - q.x * p.y; } return Math.abs(s) / 2; }
export function centroid(poly) {
  let a = 0, cx = 0, cy = 0;
  for (let i = 0; i < poly.length; i++) { const p = poly[i], q = poly[(i + 1) % poly.length], f = p.x * q.y - q.x * p.y; a += f; cx += (p.x + q.x) * f; cy += (p.y + q.y) * f; }
  if (Math.abs(a) < 1e-6) { const n = poly.length || 1; return { x: poly.reduce((s, p) => s + p.x, 0) / n, y: poly.reduce((s, p) => s + p.y, 0) / n }; }
  return { x: cx / (3 * a), y: cy / (3 * a) };
}
export function pointInPoly(pt, poly) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j];
    if ((a.y > pt.y) !== (b.y > pt.y) && pt.x < (b.x - a.x) * (pt.y - a.y) / (b.y - a.y) + a.x) c = !c;
  }
  return c;
}
export function segInfo(p, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y, L2 = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / L2));
  const proj = { x: a.x + dx * t, y: a.y + dy * t };
  return { d: dist(p, proj), t, proj, len: Math.sqrt(L2) };
}
export function bbox(pts) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const p of pts) { x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y); }
  return { x0, y0, x1, y1, w: x1 - x0, h: y1 - y0 };
}
export function floorBBox(f) {
  const pts = [];
  f.walls.forEach(w => pts.push(w.a, w.b)); f.rooms.forEach(r => pts.push(...r.poly));
  return pts.length ? bbox(pts) : null;
}
export function projectBBox(p) {
  const pts = [];
  p.floors.forEach(f => { f.walls.forEach(w => pts.push(w.a, w.b)); f.rooms.forEach(r => pts.push(...r.poly)); f.items.forEach(i => pts.push({ x: i.x - i.w / 2, y: i.y - i.d / 2 }, { x: i.x + i.w / 2, y: i.y + i.d / 2 })); });
  if (p.site) pts.push(...p.site.poly);
  return pts.length ? bbox(pts) : { x0: -500, y0: -500, x1: 500, y1: 500, w: 1000, h: 1000 };
}
// mebelning burchaklari (aylantirilgan)
export function itemCorners(it) {
  const r = (it.rot || 0) * Math.PI / 180, c = Math.cos(r), s = Math.sin(r), hw = it.w / 2, hd = it.d / 2;
  return [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]].map(([x, y]) => ({ x: it.x + x * c - y * s, y: it.y + x * s + y * c }));
}
export function pointInItem(p, it) {
  const r = -(it.rot || 0) * Math.PI / 180, dx = p.x - it.x, dy = p.y - it.y;
  const lx = dx * Math.cos(r) - dy * Math.sin(r), ly = dx * Math.sin(r) + dy * Math.cos(r);
  return Math.abs(lx) <= it.w / 2 && Math.abs(ly) <= it.d / 2;
}

// ---------------------------------------------------------------- devorlar
const near = (a, b, e = 1) => Math.abs(a.x - b.x) <= e && Math.abs(a.y - b.y) <= e;
// [a,b] kesmasining mavjud kollinear devorlar qoplamagan qismlari
function uncovered(a, b, walls) {
  const L = dist(a, b); if (L < 1) return [];
  const ux = (b.x - a.x) / L, uy = (b.y - a.y) / L;
  const iv = [];
  for (const w of walls) {
    const da = Math.abs((w.a.x - a.x) * uy - (w.a.y - a.y) * ux), db = Math.abs((w.b.x - a.x) * uy - (w.b.y - a.y) * ux);
    if (da > 2 || db > 2) continue;
    let t0 = (w.a.x - a.x) * ux + (w.a.y - a.y) * uy, t1 = (w.b.x - a.x) * ux + (w.b.y - a.y) * uy;
    if (t0 > t1) [t0, t1] = [t1, t0];
    iv.push([Math.max(0, t0), Math.min(L, t1)]);
  }
  iv.sort((p, q) => p[0] - q[0]);
  const out = []; let cur = 0;
  for (const [s, e] of iv) { if (e <= cur) continue; if (s > cur + 4) out.push([cur, s]); cur = Math.max(cur, e); }
  if (L - cur > 4) out.push([cur, L]);
  return out.map(([s, e]) => [{ x: Math.round(a.x + ux * s), y: Math.round(a.y + uy * s) }, { x: Math.round(a.x + ux * e), y: Math.round(a.y + uy * e) }]);
}
export function addWall(floor, a, b, t = 15, h) {
  const added = [];
  for (const [p, q] of uncovered(a, b, floor.walls)) { const w = { id: uid(), a: p, b: q, t }; if (h) w.h = h; floor.walls.push(w); added.push(w); }
  return added;
}
export function addRoom(floor, poly, type = 'room', t = 15) {
  const T = ROOM_TYPES[type] || ROOM_TYPES.room;
  const room = { id: uid(), type, name: T.name, poly: poly.map(p => ({ x: Math.round(p.x), y: Math.round(p.y) })), floor: T.floor, wall: '#f7f5f2' };
  floor.rooms.push(room);
  for (let i = 0; i < poly.length; i++) addWall(floor, room.poly[i], room.poly[(i + 1) % poly.length], t);
  return room;
}
export const rectPoly = (x, y, w, h) => [{ x, y }, { x: x + w, y }, { x: x + w, y: y + h }, { x, y: y + h }];

export function removeWall(floor, id) {
  floor.walls = floor.walls.filter(w => w.id !== id);
  floor.openings = floor.openings.filter(o => o.wall !== id);
}
// devor uchlari bilan ustma-ust tushgan barcha nuqtalar (devor uchlari va xona burchaklari)
export function linkedPoints(floor, pt) {
  const out = [];
  floor.walls.forEach(w => { if (near(w.a, pt)) out.push(w.a); if (near(w.b, pt)) out.push(w.b); });
  floor.rooms.forEach(r => r.poly.forEach(p => { if (near(p, pt)) out.push(p); }));
  return out;
}
// devor uzunligini o'zgartirish: b uchi yo'nalish bo'yicha suriladi (ulangan nuqtalar ham)
export function setWallLength(floor, w, L) {
  L = Math.max(10, Math.round(L));
  const cur = wallLen(w) || 1, ux = (w.b.x - w.a.x) / cur, uy = (w.b.y - w.a.y) / cur;
  const nb = { x: Math.round(w.a.x + ux * L), y: Math.round(w.a.y + uy * L) };
  const pts = linkedPoints(floor, w.b);
  pts.forEach(p => { p.x = nb.x; p.y = nb.y; });
  clampOpenings(floor);
}
export function clampOpenings(floor) {
  for (const o of floor.openings) {
    const w = floor.walls.find(x => x.id === o.wall); if (!w) continue;
    const L = wallLen(w); o.w = Math.min(o.w, Math.max(30, L - 10)); o.off = Math.max(o.w / 2 + 2, Math.min(L - o.w / 2 - 2, o.off));
  }
  floor.openings = floor.openings.filter(o => floor.walls.some(w => w.id === o.wall));
}

// ---------------------------------------------------------------- xonalarni birlashtirish / ajratish
function traceCells(xs, ys, filled) {
  const nx = xs.length - 1, ny = ys.length - 1, F = (i, j) => i >= 0 && j >= 0 && i < nx && j < ny && filled[j * nx + i];
  const edges = new Map(); const key = p => p.x + ',' + p.y;
  const push = (a, b) => { const k = key(a); if (!edges.has(k)) edges.set(k, []); edges.get(k).push(b); };
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    if (!F(i, j)) continue;
    const x0 = xs[i], x1 = xs[i + 1], y0 = ys[j], y1 = ys[j + 1];
    if (!F(i, j - 1)) push({ x: x0, y: y0 }, { x: x1, y: y0 });
    if (!F(i + 1, j)) push({ x: x1, y: y0 }, { x: x1, y: y1 });
    if (!F(i, j + 1)) push({ x: x1, y: y1 }, { x: x0, y: y1 });
    if (!F(i - 1, j)) push({ x: x0, y: y1 }, { x: x0, y: y0 });
  }
  const loops = [];
  while (edges.size) {
    const [k0, arr0] = edges.entries().next().value; const start = arr0.pop(); if (!arr0.length) edges.delete(k0);
    const [sx, sy] = k0.split(',').map(Number); const loop = [{ x: sx, y: sy }]; let cur = start, guard = 0;
    while (key(cur) !== k0 && guard++ < 10000) {
      loop.push(cur); const arr = edges.get(key(cur)); if (!arr) break;
      const nxt = arr.pop(); if (!arr.length) edges.delete(key(cur)); cur = nxt;
    }
    loops.push(simplify(loop));
  }
  return loops;
}
function simplify(poly) {
  const out = [];
  for (let i = 0; i < poly.length; i++) {
    const p = poly[(i - 1 + poly.length) % poly.length], c = poly[i], n = poly[(i + 1) % poly.length];
    if (Math.abs((c.x - p.x) * (n.y - c.y) - (c.y - p.y) * (n.x - c.x)) > 0.01) out.push(c);
  }
  return out;
}
const isRect = poly => poly.every((p, i) => { const q = poly[(i + 1) % poly.length]; return Math.abs(p.x - q.x) < 0.5 || Math.abs(p.y - q.y) < 0.5; });
export function mergeRooms(floor, r1, r2) {
  if (!isRect(r1.poly) || !isRect(r2.poly)) return 'Faqat to‘g‘ri burchakli xonalarni birlashtirish mumkin.';
  const xs = [...new Set([...r1.poly, ...r2.poly].map(p => p.x))].sort((a, b) => a - b);
  const ys = [...new Set([...r1.poly, ...r2.poly].map(p => p.y))].sort((a, b) => a - b);
  const nx = xs.length - 1, filled = [];
  for (let j = 0; j < ys.length - 1; j++) for (let i = 0; i < nx; i++) {
    const c = { x: (xs[i] + xs[i + 1]) / 2, y: (ys[j] + ys[j + 1]) / 2 };
    filled[j * nx + i] = pointInPoly(c, r1.poly) || pointInPoly(c, r2.poly);
  }
  const loops = traceCells(xs, ys, filled);
  if (loops.length !== 1) return 'Xonalar bir-biriga tegib turishi kerak.';
  const poly = loops[0];
  // ichida qolgan devorlarni olib tashlash
  const inside = p => pointInPoly(p, poly) && !poly.some((q, i) => segInfo(p, q, poly[(i + 1) % poly.length]).d < 2);
  for (const w of [...floor.walls]) {
    const m = { x: (w.a.x + w.b.x) / 2, y: (w.a.y + w.b.y) / 2 };
    if (inside(m)) removeWall(floor, w.id);
  }
  r1.poly = poly; floor.rooms = floor.rooms.filter(r => r !== r2);
  return null;
}
export function splitRoom(floor, room, p1, p2, t = 15) {
  const dx = p2.x - p1.x, dy = p2.y - p1.y; if (Math.hypot(dx, dy) < 10) return 'Chiziq juda qisqa.';
  const side = p => { const s = dx * (p.y - p1.y) - dy * (p.x - p1.x); return Math.abs(s) < 1e-6 ? 1e-6 : s; };
  const P = room.poly, hits = [];
  for (let i = 0; i < P.length; i++) {
    const a = P[i], b = P[(i + 1) % P.length], sa = side(a), sb = side(b);
    if ((sa > 0) !== (sb > 0)) { const t = sa / (sa - sb); hits.push({ i, p: { x: Math.round(a.x + (b.x - a.x) * t), y: Math.round(a.y + (b.y - a.y) * t) } }); }
  }
  if (hits.length !== 2) return 'Chiziq xonani aniq ikki joyda kesib o‘tishi kerak.';
  const [h1, h2] = hits, A = [h1.p], B = [h2.p];
  for (let k = h1.i + 1; k <= h2.i; k++) A.push(P[k]); A.push(h2.p);
  for (let k = h2.i + 1; k <= h1.i + P.length; k++) B.push(P[k % P.length]); B.push(h1.p);
  if (area(A) < 1e4 || area(B) < 1e4) return 'Hosil bo‘ladigan xona juda kichik (1 m² dan kam).';
  room.poly = simplify(A).map(p => ({ ...p }));
  const r2 = { ...clone(room), id: uid(), poly: simplify(B).map(p => ({ ...p })), name: room.name + ' 2' };
  floor.rooms.push(r2);
  // kesish nuqtalarida mavjud devorlarni bo'lish, keyin yangi devor
  splitWallAt(floor, h1.p); splitWallAt(floor, h2.p);
  addWall(floor, h1.p, h2.p, t);
  return null;
}
export function splitWallAt(floor, p) {
  const w = floor.walls.find(w => segInfo(p, w.a, w.b).d < 2 && !near(p, w.a, 2) && !near(p, w.b, 2)); if (!w) return;
  const L = wallLen(w), cut = dist(w.a, p);
  const w2 = { ...clone(w), id: uid(), a: { ...p }, b: { ...w.b } }; w.b = { ...p };
  floor.walls.push(w2);
  floor.openings.forEach(o => { if (o.wall === w.id && o.off > cut) { o.wall = w2.id; o.off -= cut; } });
  void L; clampOpenings(floor);
}

// ---------------------------------------------------------------- eshik / deraza / mebel
export function nearestWall(floor, p, maxD = 40) {
  let best = null;
  for (const w of floor.walls) { const s = segInfo(p, w.a, w.b); if (s.d <= maxD && (!best || s.d < best.d)) best = { w, ...s }; }
  return best;
}
export function addOpening(floor, kind, p, opts = {}) {
  const hit = nearestWall(floor, p, opts.maxD || 60); if (!hit) return null;
  const L = hit.len, w = Math.min(opts.w || (kind === 'door' ? 90 : 140), L - 10); if (w < 30) return null;
  const o = { id: uid(), kind, wall: hit.w.id, off: Math.max(w / 2 + 2, Math.min(L - w / 2 - 2, hit.t * L)), w,
    h: opts.h || (kind === 'door' ? 210 : 140), sill: kind === 'door' ? 0 : (opts.sill ?? 90), style: opts.style || (kind === 'door' ? 'single' : 'standard'), flip: !!opts.flip };
  floor.openings.push(o); return o;
}
// mebelni devor ichiga kirib ketmasligini ta'minlash (devor yuzasiga itarib chiqaradi)
export function resolveItem(floor, it) {
  if (it.free) return;
  for (let pass = 0; pass < 4; pass++) {
    let moved = false;
    for (const w of floor.walls) {
      const L = wallLen(w); if (L < 1) continue;
      const ux = (w.b.x - w.a.x) / L, uy = (w.b.y - w.a.y) / L, nx = -uy, ny = ux;
      const cs = itemCorners(it); let tmin = Infinity, tmax = -Infinity, smin = Infinity, smax = -Infinity;
      for (const c of cs) { const t = (c.x - w.a.x) * ux + (c.y - w.a.y) * uy, s = (c.x - w.a.x) * nx + (c.y - w.a.y) * ny; tmin = Math.min(tmin, t); tmax = Math.max(tmax, t); smin = Math.min(smin, s); smax = Math.max(smax, s); }
      const half = (w.t || 15) / 2;
      if (tmax <= 1 || tmin >= L - 1 || smax <= -half || smin >= half) continue;
      // markaz qaysi tomonda bo'lsa, o'sha tomonga itariladi
      const sc = (it.x - w.a.x) * nx + (it.y - w.a.y) * ny;
      const push = sc >= 0 ? half - smin + 0.5 : -(smax + half) - 0.5;
      it.x = Math.round(it.x + nx * push); it.y = Math.round(it.y + ny * push); moved = true;
    }
    if (!moved) break;
  }
}
// devorga yaqin buyumni devorga parallel qilib, unga tiraladi (TV, javon, karavot boshi)
export function snapItemToWall(floor, it, maxD = 30) {
  const hit = nearestWall(floor, it, Math.max(it.w, it.d) / 2 + maxD); if (!hit) return false;
  const w = hit.w, L = hit.len, ux = (w.b.x - w.a.x) / L, uy = (w.b.y - w.a.y) / L;
  let nx = -uy, ny = ux; const sc = (it.x - w.a.x) * nx + (it.y - w.a.y) * ny; if (sc < 0) { nx = -nx; ny = -ny; }
  const gap = Math.abs(sc) - (w.t || 15) / 2 - it.d / 2;
  if (gap > maxD) return false;
  it.rot = Math.round(Math.atan2(ny, nx) * 180 / Math.PI - 90 + 360) % 360;
  const d = (w.t || 15) / 2 + it.d / 2 + 1;
  it.x = Math.round(hit.proj.x + nx * d); it.y = Math.round(hit.proj.y + ny * d);
  return true;
}

export function fmtLen(cm, unit = 'm') { return unit === 'cm' ? `${Math.round(cm)} cm` : `${(cm / 100).toFixed(2)} m`; }
export const fmtArea = cm2 => `${(cm2 / 10000).toFixed(1)} m²`;

export function stats(p) {
  let a = 0, rooms = 0;
  p.floors.forEach(f => f.rooms.forEach(r => { if (!['balcony', 'terrace'].includes(r.type)) { a += area(r.poly); } rooms++; }));
  return { area: a, rooms, floors: p.floors.length };
}
