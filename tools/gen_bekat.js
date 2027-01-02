/* =====================================================================
   ONE BEKAT — daraja generatori + solver.
   1) Layout seed bilan quriladi (qatorlar, burchaklar, garajlar).
   2) Navbat "qurilgan yechim" usulida yasaladi: simulyatsiya o'ynaladi va
      yo'lovchi guruhlari navbat dumiga qo'shib boriladi -> daraja
      KAFOLATLANGAN yechiladi.
   3) Har bir daraja DFS-solver bilan qayta tekshiriladi (mustaqil nazorat).
   Natija: bekat/levels.json
   ===================================================================== */
import fs from 'fs';
import path from 'path';
import { makeRng, shuffle, take, solve, makeLevel, createState, settle,
         legalMoves, lotList, pathClear, COLORS } from '../bekat/engine.js';

const HERE = path.dirname(new URL(import.meta.url).pathname);
const OUT = path.join(HERE, '..', 'bekat', 'levels.json');
const COUNT = Number(process.argv[2] || 200);

/* ------------------------------------------------------------ params */
function params(L) {
  const p = { rows: 1, nV: 3, colors: 2, caps: [4], covered: 0, garages: 0, locked: [], group: true };
  if (L <= 5) {
    p.nV = 3; p.colors = 2 + (L > 3 ? 1 : 0); p.rows = 1; p.group = true;
  } else if (L <= 10) {
    p.nV = 4 + (L > 7 ? 1 : 0); p.colors = 3; p.rows = 2; p.group = L <= 7;
  } else if (L <= 20) {
    p.nV = 5 + (L > 15 ? 1 : 0); p.colors = 4; p.rows = 2;
    p.caps = L > 12 ? [4, 6] : [4];
  } else if (L <= 30) {
    p.nV = 6 + (L > 25 ? 1 : 0); p.colors = 5; p.rows = 2; p.caps = [4, 6]; p.covered = 1;
  } else if (L <= 45) {
    p.nV = 7 + (L > 40 ? 1 : 0); p.colors = 5; p.rows = 3; p.caps = [4, 6]; p.covered = 1;
    p.garages = L >= 32 ? 1 : 0;
  } else if (L <= 70) {
    p.nV = 8 + (L > 60 ? 1 : 0); p.colors = 6; p.rows = 3; p.caps = [4, 6, 10];
    p.covered = 2; p.garages = 1; p.locked = L >= 41 ? [[4, 2]] : [];
  } else if (L <= 110) {
    p.nV = 9 + (L > 95 ? 1 : 0); p.colors = 6; p.rows = 3; p.caps = [4, 6, 10];
    p.covered = 2; p.garages = 1; p.locked = [[4, 2]];
    if (L > 90) p.covered = 3;
  } else if (L <= 155) {
    p.nV = 10 + (L > 135 ? 1 : 0); p.colors = 7; p.rows = 3;
    p.caps = [4, 6, 10]; p.covered = 3; p.garages = 2; p.locked = [[4, 2], [3, 1]];
  } else {
    p.nV = 11 + (L > 175 ? 1 : 0) + (L > 190 ? 1 : 0); p.colors = 7 + (L > 185 ? 1 : 0);
    p.rows = 3; p.caps = [4, 6, 10];
    p.covered = 3; p.garages = 2; p.locked = [[4, 2], [3, 1]];
  }
  return p;
}

/* ------------------------------------------------------------ layout */
const ROW_Z = [-1.70, -4.42, -7.14];
const SLOT_X = [-4.32, -2.59, -0.86, 0.86, 2.59, 4.32];

/* to'xtash burchagi: qiyshiq mashinalar qo'shnisining yo'lini to'sadi */
function pickAngle(rng, L) {
  const t = Math.min(1, (L - 1) / 60);
  const r = rng();
  const spread = 0.16 + 0.40 * t;
  if (r < 0.45) return (rng() - 0.5) * 0.10;
  const sgn = rng() < 0.5 ? -1 : 1;
  if (r < 0.80) return sgn * spread;
  return sgn * spread * 1.6;
}

function buildLayout(L, relax, attempt) {
  const rng = makeRng(((L * 2654435761 + 1013904223) ^ ((attempt || 0) * 2246822519)) >>> 0);
  const p = params(L);
  const nV = Math.max(2, p.nV - relax.nv);
  const rows = Math.max(1, p.rows - relax.rows);
  const nCov = Math.max(0, p.covered - relax.cov);
  const nGar = Math.max(0, p.garages - relax.gar);
  const locked = relax.lock ? [] : p.locked.slice();

  const garages = [];
  const usedSlots = new Set();
  for (let g = 0; g < nGar; g++) {
    const slot = g === 0 ? 0 : 5;
    /* garaj ustuni: shu x bo'ylab barcha qatorlar bo'sh qoladi -> chiqish yo'li ochiq */
    if (usedSlots.has('c' + slot)) continue;
    usedSlots.add('c' + slot);
    for (let r = 0; r < rows; r++) usedSlots.add(r + ':' + slot);
    garages.push({ x: SLOT_X[slot], z: ROW_Z[Math.max(0, rows - 1)] - 0.6, a: 0, n: g === 0 ? 2 : 3 });
  }
  const garCap = garages.reduce((s, g) => s + g.n, 0);

  const free = [];
  for (let r = 0; r < rows; r++) {
    for (let s = 0; s < SLOT_X.length; s++) {
      if (usedSlots.has(r + ':' + s)) continue;
      free.push({ r, s });
    }
  }
  const freeV = Math.max(1, nV - garCap);
  const chosen = shuffle(rng, free).slice(0, Math.min(freeV, free.length));

  /* birinchi qatorda kamida 2 ta mashina bo'lsin (chiqish yo'li ochiq bo'lsin) */
  const pool = shuffle(rng, COLORS.map((c) => c.id)).slice(0, Math.max(2, p.colors));
  const colorSeq = shuffle(rng, chosen.map((_, i) => pool[i % pool.length]));
  /* bir rangdagi mashinalar bir xil sig'imda bo'ladi (o'yinchi ham, generator ham
     hisobni aniq yuritadi) */
  const capOf = {};
  pool.forEach((c) => { capOf[c] = p.caps[Math.floor(rng() * p.caps.length)]; });
  const covSet = new Set(shuffle(rng, chosen.map((_, i) => i)).slice(0, nCov));

  const vehicles = [];
  for (let i = 0; i < chosen.length; i++) {
    const slot = chosen[i];
    vehicles.push({
      x: +(SLOT_X[slot.s] + (rng() - 0.5) * 0.12).toFixed(2),
      z: +(ROW_Z[slot.r] + (rng() - 0.5) * 0.10).toFixed(2),
      a: +pickAngle(rng, L).toFixed(3),
      c: colorSeq[i],
      cap: capOf[colorSeq[i]],
      cov: covSet.has(i) ? 1 : 0,
      g: -1, gi: 0
    });
  }
  garages.forEach((g, gIdx) => {
    for (let k = 0; k < g.n; k++) {
      const gc = pool[Math.floor(rng() * pool.length)];
      vehicles.push({ x: g.x, z: g.z + 1.05, a: 0, c: gc, cap: capOf[gc], cov: 0, g: gIdx, gi: k });
    }
  });
  /* layout to'liq bo'shatilishi mumkinmi? (o'zaro to'sib qolish bo'lmasin)
     bo'lmasa — burchaklarni yumshatamiz (0 burchak doim bo'shatiladi) */
  const clearable = () => {
    const lvProbe = makeLevel({ bays: 5, vehicles, garages, locked, queue: [] });
    const stProbe = createState(lvProbe);
    let cleared = 0;
    for (let step = 0; step < 40; step++) {
      const free = lotList(stProbe).filter((i) => pathClear(stProbe, i));
      if (!free.length) break;
      const i = free[0];
      stProbe.lot[i] = 0;
      const v = stProbe.lv.veh[i];
      if (v.g >= 0) stProbe.garFront[v.g] = Math.min(v.gi + 1, 99);
      cleared++;
    }
    return cleared >= vehicles.length;
  };
  for (let k = 0; k < 7 && !clearable(); k++) {
    for (const v of vehicles) if (v.g < 0) v.a = +(v.a * 0.6).toFixed(3);
  }
  if (!clearable()) { if (process.env.BEKAT_DBG) console.log('  layout: unclearable nv=' + vehicles.length + ' rows=' + rows + ' gar=' + garages.length); return null; }

  return {
    n: L, seed: (L * 2654435761 + 1013904223) >>> 0,
    bays: 5, colors: pool.length, caps: p.caps,
    garages, locked, vehicles, queue: []
  };
}

/* ------------------------------------------------------------ navbat */
/* simulyatsiya: navbatni o'zimiz quramiz -> kafolatlangan yechim.
   Muhim: guruh rangini "hozir xizmat qilsa bo'ladigan" ranglardan emas,
   umumiy byudjetdan tanlaymiz — shunda oldingi rangdagi mashina to'silgan
   holatlar paydo bo'ladi va bekатlarni ushlab turish kerak bo'ladi. */
function constructQueue(lv, rng, maxBays) {
  let st = createState(lv);
  st.queue = [];
  const queue = st.queue;
  const V = lv.veh.length;
  const budget = {};
  lv.veh.forEach((v) => { budget[v.c] = (budget[v.c] || 0) + v.cap; });
  const brought = new Set();
  const capOf = {};
  lv.veh.forEach((v) => { capOf[v.c] = v.cap; });
  let peak = 0, blockers = 0;

  const takeOne = (i) => {
    const busyBefore = st.bays.filter(Boolean).length;
    const r = take(st, i);
    if (!r.ok) return false;
    st = r.st;
    brought.add(i);
    peak = Math.max(peak, busyBefore + 1, st.bays.filter(Boolean).length);
    return true;
  };

  for (let step = 0; step < 300; step++) {
    settle(st, []);
    const busy = st.bays.filter(Boolean).length;
    const left = Object.keys(budget).reduce((a, k) => a + budget[k], 0);
    if (brought.size === V && busy === 0 && st.qpos >= queue.length && left === 0) break;
    st.status = 'play';

    const front = queue[st.qpos];
    const legal = legalMoves(st);
    if (!legal.length) return null;

    if (front == null) {
      /* navbat bo'sh: keyingi rangni byudjetdan tanlaymiz */
      const colors = Object.keys(budget).filter((k) => budget[k] > 0).map(Number);
      if (!colors.length) {
        if (busy === 0) break;
        return null;
      }
      /* qiyinroq bo'lsin: to'silgan rangni tanlash ehtimoli yuqori */
      const blockedColors = colors.filter((c) =>
        !legal.some((i) => lv.veh[i].c === c));
      const pool = blockedColors.length && rng() < 0.55 ? blockedColors : colors;
      const c = pool[Math.floor(rng() * pool.length)];
      const n = Math.min(budget[c], capOf[c] || 4);
      for (let k = 0; k < n; k++) queue.push(c);
      budget[c] -= n;
      continue;
    }

    const match = legal.filter((i) => lv.veh[i].c === front && budget[front] !== undefined);
    if (match.length) {
      if (!takeOne(match[Math.floor(rng() * match.length)])) return null;
      continue;
    }
    /* oldingi rangdagi mashina hozir chiqa olmaydi -> to'siqni olib tashlaymiz */
    if (busy >= maxBays) return null;
    const others = legal.filter((i) => lv.veh[i].c !== front);
    if (!others.length) return null;
    /* foydaliroq to'siqni tanlaymiz (oldidagi mashinani bo'shatadigan) */
    const useful = others.filter((i) => {
      const lot2 = st.lot.slice();
      st.lot[i] = 0;
      const v = st.lv.veh[i];
      const wasG = v.g >= 0 ? st.garFront[v.g] : -1;
      if (v.g >= 0) st.garFront[v.g] = Math.min(v.gi + 1, 99);
      const any = lotList(st).some((j) => st.lv.veh[j].c === front && pathClear(st, j));
      st.lot = lot2;
      if (wasG >= 0) st.garFront[v.g] = wasG;
      return any;
    });
    const pickFrom = useful.length && rng() < 0.75 ? useful : others;
    if (!takeOne(pickFrom[Math.floor(rng() * pickFrom.length)])) return null;
    blockers++;
  }

  settle(st, []);
  if (brought.size !== V) return null;
  if (queue.length === 0) return null;
  return { queue: queue.slice(), peak, blockers };
}

/* ------------------------------------------------------------ verify */
function verify(raw) {
  const lv = makeLevel(raw);
  const st0 = createState(lv);
  settle(st0, []);
  if (st0.status === 'stuck') return { ok: false, why: 'boshidanoq tiqilib qolgan' };
  const t0 = Date.now();
  const r = solve(lv, { budget: 250000 });
  return { ok: r.ok, visited: r.visited, ms: Date.now() - t0 };
}

/* ------------------------------------------------------------ main */
const levels = [];
const stats = [];
let totalMs = 0, totalNodes = 0, totalAttempts = 0;

const ONLY = Number(process.env.BEKAT_ONLY || 0);
for (let L = ONLY || 1; L <= (ONLY || COUNT); L++) {
  const relaxSteps = [
    { nv: 0, rows: 0, cov: 0, gar: 0, lock: false },
    { nv: 1, rows: 0, cov: 0, gar: 0, lock: false },
    { nv: 1, rows: 1, cov: 1, gar: 1, lock: false },
    { nv: 2, rows: 1, cov: 99, gar: 99, lock: true },
    { nv: 3, rows: 2, cov: 99, gar: 99, lock: true }
  ];
  const t = Math.min(1, (L - 1) / 199);
  const wantPeak = L <= 5 ? 1 : Math.min(5, 1 + Math.round(t * 6));
  let best = null;

  for (let attempt = 0; attempt < 260; attempt++) {
    totalAttempts++;
    const relaxIdx = Math.min(relaxSteps.length - 1, Math.floor(attempt / 60));
    const relax = relaxSteps[relaxIdx];
    const raw = buildLayout(L, relax, attempt);
    if (!raw) { if (process.env.BEKAT_DBG) console.log('L'+L+' a'+attempt+' layout null'); continue; }
    const lv = makeLevel(raw);
    const rng = makeRng((L * 7919 + attempt * 104729 + 17) >>> 0);
    const hardMax = 5 - raw.locked.length;
    const built = constructQueue(lv, rng, hardMax);
    if (!built) { if (process.env.BEKAT_DBG) console.log('L'+L+' a'+attempt+' construct null'); continue; }
    raw.queue = built.queue;
    const v = verify(raw);
    if (!v.ok) { if (process.env.BEKAT_DBG) console.log('L'+L+' a'+attempt+' verify fail'); continue; }
    const score = built.peak * 3 + Math.min(6, built.blockers) +
      (built.peak >= wantPeak ? 3 : 0) - relaxIdx * 40;
    if (!best || score > best.score) best = { raw, built, v, score };
    if (built.peak >= wantPeak && attempt > 6) break;
  }

  if (!best) { console.error('DARAJA ' + L + ' qurilmadi'); process.exit(1); }
  const { raw, built, v } = best;
  levels.push(raw);
  totalMs += v.ms; totalNodes += v.visited;
  stats.push({
    n: L, veh: raw.vehicles.length, col: raw.colors, q: raw.queue.length,
    cov: raw.vehicles.filter((x) => x.cov).length, gar: raw.garages.length,
    lock: raw.locked.length, peak: built.peak, blockers: built.blockers,
    nodes: v.visited, ms: v.ms,
    blocked: (function () {
      const lv2 = makeLevel(raw);
      const st2 = createState(lv2);
      const lot = lotList(st2);
      return lot.length - lot.filter((i) => pathClear(st2, i)).length;
    })()
  });
  if (L % 25 === 0) console.log('... ' + L + '/' + COUNT);
}

fs.writeFileSync(OUT, JSON.stringify(levels));
console.log('\nYozildi: ' + OUT + '  (' + (fs.statSync(OUT).size / 1024).toFixed(1) + ' KB)');
console.log('Solver: ' + totalMs + ' ms, ' + totalNodes + ' tugun, ' + totalAttempts + ' urinish');
console.log('\nn   veh col   q cov gar lock  peak blk  blkd nodes    ms');
for (const s of stats) {
  if ([1, 2, 3, 4, 5, 6, 10, 20, 21, 25, 30, 32, 40, 41, 50, 70, 90, 100, 120, 150, 175, 200].includes(s.n)) {
    console.log(String(s.n).padStart(3) + '  ' + String(s.veh).padStart(3) + '  ' +
      String(s.col).padStart(2) + '  ' + String(s.q).padStart(3) + '  ' +
      String(s.cov).padStart(3) + '  ' + String(s.gar).padStart(2) + '  ' +
      String(s.lock).padStart(3) + '  ' + String(s.peak).padStart(4) + '  ' +
      String(s.blockers).padStart(3) + '  ' + String(s.blocked).padStart(3) + '  ' + String(s.nodes).padStart(6) + '  ' + String(s.ms).padStart(5));
  }
}
const peaks = stats.map((s) => s.peak);
console.log('\npeak taqsimoti: ' + JSON.stringify(peaks.reduce((a, p) => { a[p] = (a[p] || 0) + 1; return a; }, {})));
