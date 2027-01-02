/* =====================================================================
   ONE BEKAT — sof o'yin mantiqi (dvijok).
   Brauzerda ham, Node'da ham (daraja generatori + solver) ishlaydi.
   Hech qanday DOM / Three.js yo'q — faqat holat va qoidalar.
   ===================================================================== */

/* ------------------------------------------------------------ geometry */
export const HL = 1.26;      /* mashina yarim uzunligi (harakat yo'nalishi) */
export const HW = 0.70;      /* mashina yarim kengligi */
export const CLEAR = 0.11;   /* yo'l tozaligi uchun qo'shimcha chegara */

/* to'xtash maydoni (lot) to'g'ri to'rtburchagi — mashinalar shu yerdan chiqadi */
export const LOT = { x0: -5.05, x1: 5.05, z0: -9.15, z1: -0.02 };

export const COLORS = [
  { id: 0, uz: 'Qizil', hex: 0xe04a3f },
  { id: 1, uz: "Ko'k", hex: 0x2f74c8 },
  { id: 2, uz: 'Yashil', hex: 0x2fa456 },
  { id: 3, uz: 'Sariq', hex: 0xf0c23c },
  { id: 4, uz: 'Pushti', hex: 0xe4639a },
  { id: 5, uz: 'Binafsha', hex: 0x8450c6 },
  { id: 6, uz: 'Feruza', hex: 0x24b8c4 },
  { id: 7, uz: "To'q sariq", hex: 0xeb8a2c }
];

export const capName = (c) => (c >= 10 ? 'Katta avtobus' : c >= 6 ? 'Minibus' : 'Taksi');

/* ------------------------------------------------------------ rng */
export function makeRng(seed) {
  let a = seed >>> 0;
  return function () {
    a += 0x6d2b79f5;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const rint = (rng, n) => Math.floor(rng() * n);
export const pick = (rng, arr) => arr[rint(rng, arr.length)];

export function shuffle(rng, arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = rint(rng, i + 1);
    const t = a[i]; a[i] = a[j]; a[j] = t;
  }
  return a;
}

/* ------------------------------------------------------------ obb */
/* a — gradusda emas, radian; +z dan boshlab soat strelkasi bo'yicha */
export function dirOf(a) { return { x: Math.sin(a), z: Math.cos(a) }; }

function corners(x, z, a, hl, hw) {
  const d = dirOf(a), p = { x: d.z, z: -d.x };
  return [
    { x: x + d.x * hl + p.x * hw, z: z + d.z * hl + p.z * hw },
    { x: x + d.x * hl - p.x * hw, z: z + d.z * hl - p.z * hw },
    { x: x - d.x * hl + p.x * hw, z: z - d.z * hl + p.z * hw },
    { x: x - d.x * hl - p.x * hw, z: z - d.z * hl - p.z * hw }
  ];
}

function project(cs, ax, az) {
  let mn = Infinity, mx = -Infinity;
  for (let i = 0; i < cs.length; i++) {
    const v = cs[i].x * ax + cs[i].z * az;
    if (v < mn) mn = v;
    if (v > mx) mx = v;
  }
  return [mn, mx];
}

/* ikki qavariq to'rtburchak kesishadimi (SAT) */
export function obbHit(A, B) {
  const axes = [];
  for (const box of [A, B]) {
    const d = dirOf(box.a);
    axes.push([d.x, d.z], [d.z, -d.x]);
  }
  const ca = corners(A.x, A.z, A.a, A.hl, A.hw);
  const cb = corners(B.x, B.z, B.a, B.hl, B.hw);
  for (const [ax, az] of axes) {
    const [a0, a1] = project(ca, ax, az);
    const [b0, b1] = project(cb, ax, az);
    if (a1 <= b0 + 1e-9 || b1 <= a0 + 1e-9) return false;
  }
  return true;
}

/* yo'nalish bo'yicha lot chegarasigacha masofa */
export function rayExit(x, z, a) {
  const d = dirOf(a);
  let t = Infinity;
  if (d.x > 1e-6) t = Math.min(t, (LOT.x1 - x) / d.x);
  if (d.x < -1e-6) t = Math.min(t, (LOT.x0 - x) / d.x);
  if (d.z > 1e-6) t = Math.min(t, (LOT.z1 - z) / d.z);
  if (d.z < -1e-6) t = Math.min(t, (LOT.z0 - z) / d.z);
  return Math.max(0, Math.min(t, 26));
}

/* mashina oldidagi yo'lkoridori (to'g'ri to'rtburchak) */
export function corridor(v) {
  const len = rayExit(v.x, v.z, v.a);
  const d = dirOf(v.a);
  const half = len / 2 + 0.75;
  return {
    x: v.x + d.x * (len / 2 + 0.55),
    z: v.z + d.z * (len / 2 + 0.55),
    a: v.a,
    hl: half,
    hw: HW + CLEAR
  };
}

/* ------------------------------------------------------------ level view */
export function makeLevel(raw) {
  const lv = JSON.parse(JSON.stringify(raw));
  lv.veh = lv.vehicles.map((v, i) => ({
    id: i, x: v.x, z: v.z, a: v.a, c: v.c, cap: v.cap,
    covered: !!v.cov, g: v.g == null ? -1 : v.g,
    gi: v.gi == null ? 0 : v.gi
  }));
  lv.gar = (lv.garages || []).map((g, i) => ({ id: i, x: g.x, z: g.z, a: g.a, n: g.n }));
  lv.veh.forEach((v) => {
    if (v.g >= 0) {
      const g = lv.gar[v.g];
      const d = dirOf(g.a);
      v.x = g.x + d.x * 1.05;
      v.z = g.z + d.z * 1.05;
      v.a = g.a;
    }
  });
  lv.locked = lv.locked || [];
  return lv;
}

/* ------------------------------------------------------------ state */
export function createState(level) {
  const lv = level.veh ? level : makeLevel(level);
  const V = lv.veh.length;
  const st = {
    lv,
    lot: new Uint8Array(V),
    revealed: new Uint8Array(V),
    garFront: new Int8Array(lv.gar.length),
    bays: [],
    extra: 0,
    qpos: 0,
    departed: 0,
    status: 'play',
    queue: lv.queue.slice()
  };
  for (let i = 0; i < V; i++) {
    st.lot[i] = 1;
    if (lv.veh[i].g < 0) st.garFront[0] = st.garFront[0];
  }
  for (let i = 0; i < st.garFront.length; i++) st.garFront[i] = 0;
  st.bays = new Array(bayCount(st)).fill(null);
  return st;
}

export function bayCount(st) { return st.lv.bays + st.extra; }

export function bayLocked(st, i) {
  for (const [idx, need] of st.lv.locked) if (idx === i && st.departed < need) return true;
  return false;
}

export function freeBay(st) {
  const n = bayCount(st);
  for (let i = 0; i < n; i++) {
    if (st.bays[i]) continue;
    if (bayLocked(st, i)) continue;
    return i;
  }
  return -1;
}

/* mashina hozir maydondami (garajdagilar navbat bilan chiqadi) */
export function inLot(st, i) {
  const v = st.lv.veh[i];
  if (!st.lot[i]) return false;
  if (v.g < 0) return true;
  return st.garFront[v.g] === v.gi;
}

export function lotList(st) {
  const out = [];
  for (let i = 0; i < st.lv.veh.length; i++) if (inLot(st, i)) out.push(i);
  return out;
}

export function pathClear(st, i) {
  const v = st.lv.veh[i];
  const cor = corridor(v);
  const others = lotList(st);
  for (const j of others) {
    if (j === i) continue;
    const o = st.lv.veh[j];
    if (obbHit(cor, { x: o.x, z: o.z, a: o.a, hl: HL, hw: HW })) return false;
  }
  for (const g of st.lv.gar) {
    if (v.g >= 0 && v.g === g.id) continue;      /* o'z garajining qutisi to'smaydi */
    if (obbHit(cor, { x: g.x, z: g.z, a: g.a, hl: 1.25, hw: 1.45 })) return false;
  }
  return true;
}

export function colorOf(st, i) {
  const v = st.lv.veh[i];
  if (v.covered && !st.revealed[i]) return -1;
  return v.c;
}

export function canTake(st, i) {
  if (st.status !== 'play') return false;
  if (!inLot(st, i)) return false;
  if (freeBay(st) < 0) return false;
  return pathClear(st, i);
}

export function legalMoves(st) {
  const out = [];
  if (st.status !== 'play') return out;
  for (const i of lotList(st)) if (canTake(st, i)) out.push(i);
  return out;
}

/* ------------------------------------------------------------ boarding */
function bestBoarder(st) {
  const front = st.queue[st.qpos];
  if (front == null) return -1;
  let best = -1, bestScore = -1;
  for (let i = 0; i < st.bays.length; i++) {
    const b = st.bays[i];
    if (!b) continue;
    const v = st.lv.veh[b.v];
    if (v.c !== front) continue;
    if (b.boarded >= v.cap) continue;
    const score = b.boarded * 10 - i * 0.1;
    if (score > bestScore) { bestScore = score; best = i; }
  }
  return best;
}

/* avtomatik: oldingi yo'lovchilar o'z rangidagi bekаtga chiqadi */
export function settle(st, ev) {
  const events = ev || [];
  let guard = 0;
  while (guard++ < 400) {
    if (st.qpos >= st.queue.length) { st.status = 'win'; events.push({ t: 'win' }); return events; }
    const bi = bestBoarder(st);
    if (bi < 0) break;
    const b = st.bays[bi];
    const v = st.lv.veh[b.v];
    b.boarded++;
    events.push({ t: 'board', v: b.v, bay: bi, q: st.qpos, color: v.c });
    st.qpos++;
    if (b.boarded >= v.cap) {
      st.bays[bi] = null;
      st.departed++;
      events.push({ t: 'depart', v: b.v, bay: bi });
    }
  }
  if (st.qpos >= st.queue.length) { st.status = 'win'; events.push({ t: 'win' }); return events; }
  if (legalMoves(st).length === 0) { st.status = 'stuck'; events.push({ t: 'stuck' }); }
  return events;
}

/* ------------------------------------------------------------ actions */
export function take(stIn, i) {
  const st = clone(stIn);
  const events = [];
  if (!canTake(st, i)) return { st: stIn, ev: events, ok: false };
  const bay = freeBay(st);
  const v = st.lv.veh[i];
  st.lot[i] = 0;
  st.revealed[i] = 1;
  st.bays[bay] = { v: i, boarded: 0 };
  if (v.g >= 0) st.garFront[v.g] = Math.min(v.gi + 1, 99);
  events.push({ t: 'take', v: i, bay });
  settle(st, events);
  return { st, ev: events, ok: true };
}

export function extraBay(stIn) {
  const st = clone(stIn);
  if (st.extra >= 2) return { st: stIn, ok: false, ev: [] };
  st.extra++;
  st.bays.push(null);
  const ev = settle(st, []);
  return { st, ok: true, ev };
}

/* ranglarni aralashtirish: maydondagi (bekатda emas) mashinalar ranglari */
export function shuffleColors(stIn, rng) {
  const st = clone(stIn);
  const ids = [];
  for (let i = 0; i < st.lv.veh.length; i++) if (st.lot[i]) ids.push(i);
  const cs = ids.map((i) => st.lv.veh[i].c);
  for (let k = cs.length - 1; k > 0; k--) {
    const j = rint(rng, k + 1);
    const t = cs[k]; cs[k] = cs[j]; cs[j] = t;
  }
  ids.forEach((i, k) => { st.lv.veh[i].c = cs[k]; });
  const ev = settle(st, []);
  return { st, ok: true, ev };
}

export function clone(st) {
  return {
    lv: st.lv,                 /* daraja umumiy, o'zgarmaydi (shuffle nusxada) */
    lot: st.lot.slice(),
    revealed: st.revealed.slice(),
    garFront: st.garFront.slice(),
    bays: st.bays.map((b) => (b ? { v: b.v, boarded: b.boarded } : null)),
    extra: st.extra,
    qpos: st.qpos,
    departed: st.departed,
    status: st.status,
    queue: st.queue
  };
}

/* shuffle daraja nusxasini o'zgartiradi — undo uchun chuqur nusxa */
export function deepClone(st) {
  const c = clone(st);
  c.lv = JSON.parse(JSON.stringify(st.lv));
  c.lv.veh = c.lv.veh.map((v) => ({ ...v }));
  return c;
}

/* ------------------------------------------------------------ solver */
export function solve(level, opts) {
  const o = opts || {};
  let budget = o.budget || 120000;
  const seen = new Set();
  const path = [];

  function key(st) {
    let bays = '';
    for (let i = 0; i < st.bays.length; i++) {
      const b = st.bays[i];
      bays += b ? b.v + ':' + b.boarded : '-';
      bays += ',';
    }
    let m = 0;
    for (let i = 0; i < st.lot.length; i++) if (st.lot[i]) m |= 1 << i;
    return m + '|' + st.qpos + '|' + bays + '|' + st.departed;
  }

  function dfs(st) {
    if (budget-- <= 0) return false;
    if (st.status === 'win') return true;
    if (st.status === 'stuck') return false;
    const k = key(st);
    if (seen.has(k)) return false;
    seen.add(k);
    const moves = legalMoves(st);
    if (!moves.length) return false;
    const front = st.queue[st.qpos];
    /* evristika: oldingi yo'lovchi rangiga mos mashina birinchi */
    moves.sort((a, b) => {
      const sa = st.lv.veh[a].c === front ? 0 : 20 + st.lv.veh[a].cap;
      const sb = st.lv.veh[b].c === front ? 0 : 20 + st.lv.veh[b].cap;
      return sa - sb;
    });
    for (const i of moves) {
      const r = take(st, i);
      if (!r.ok) continue;
      path.push(i);
      if (dfs(r.st)) return true;
      path.pop();
    }
    return false;
  }

  const st0 = createState(level);
  const ev = settle(st0, []);
  const ok = dfs(st0);
  return { ok, order: ok ? path.slice() : null, ev, visited: seen.size };
}
