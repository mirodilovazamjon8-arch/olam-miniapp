// Olam TERRITORY — o‘yin qoidalari (server va mijoz uchun umumiy, DOMsiz).
// Server shu fayl bilan o‘yinni hisoblaydi; mijoz faqat ko‘rsatish uchun yordamchi funksiyalarni oladi.

export const CFG = {
  speed: 62,                                   // qo‘shin tezligi: xarita birligi / soniya
  grow: { '': 1, city: 2, fort: 0.8 },         // o‘sish: qo‘shin / soniya
  cap: { '': 60, city: 90, fort: 60 },         // shu songacha o‘sadi
  def: { '': 1, city: 1, fort: 1.5 },          // himoya koeffitsiyenti
  neutral: { '': [8, 16], city: [20, 26], fort: [16, 22] },
  start: 20,                                   // boshlang‘ich hududdagi qo‘shin
  pcts: [0.25, 0.5, 0.75, 1],                  // yuboriladigan ulush
  luck: 0.12,                                  // jangdagi tasodif: ±12%
  reserveEvery: 6000,                          // zaxira har 6 s da keladi
  reserveCap: 99,
  duration: 6 * 60 * 1000,                     // 6 daqiqa; keyin eng ko‘p hudud egasi g‘olib
  maxArmies: 160,
};

// Bir-biridan aniq ajraladigan yorqin ranglar (ko‘k-binafsha Olam rangiga yaqin birinchisi — sizniki emas, tartib bo‘yicha)
export const COLORS = ['#7c3aed', '#ef4444', '#10b981', '#f59e0b', '#3b82f6', '#ec4899', '#14b8a6', '#f97316', '#84cc16', '#06b6d4'];
export const COLOR_NAMES = ['Binafsha', 'Qizil', 'Yashil', 'Sariq', 'Ko‘k', 'Pushti', 'Firuza', 'To‘q sariq', 'Laym', 'Moviy'];
export const TEAM_COLORS = [['#3b82f6', '#60a5fa', '#1d4ed8'], ['#ef4444', '#f87171', '#b91c1c']];

export function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

const dist = (m, a, b) => Math.hypot(m.regions[a].x - m.regions[b].x, m.regions[a].y - m.regions[b].y);
export const travelMs = (m, a, b) => Math.round((dist(m, a, b) / CFG.speed) * 1000);
export const isNeighbor = (m, a, b) => !!m.regions[a] && m.regions[a].n.includes(b);

// Graf bo‘yicha masofa (qadamlar)
export function hops(m, from) {
  const d = new Array(m.regions.length).fill(Infinity), q = [];
  for (const f of [].concat(from)) { d[f] = 0; q.push(f); }
  for (let i = 0; i < q.length; i++) for (const j of m.regions[q[i]].n) if (d[j] === Infinity) { d[j] = d[q[i]] + 1; q.push(j); }
  return d;
}

// Boshlang‘ich hududlar: bir-biridan imkon qadar uzoq; jamoadoshlar yonma-yon.
function pickStarts(m, players, teams, rnd) {
  const R = m.regions.length, ok = i => m.regions[i].t === '';
  const pool = [...Array(R).keys()].filter(ok);
  const far = (used, cands) => {
    if (!used.length) return cands[Math.floor(rnd() * cands.length)];
    const d = hops(m, used); let best = -1, bi = cands[0];
    for (const c of cands) { const v = d[c] + rnd() * 0.5; if (v > best && !used.includes(c)) { best = v; bi = c; } }
    return bi;
  };
  const out = new Array(players.length);
  if (!teams) {
    const used = [];
    players.forEach((p, i) => { const s = far(used, pool); used.push(s); out[i] = s; });
    return out;
  }
  const anchors = []; anchors.push(far([], pool)); anchors.push(far(anchors, pool));
  const used = new Set();
  [0, 1].forEach(tm => {
    const order = hops(m, anchors[tm]).map((d, i) => [d, i]).filter(([d, i]) => ok(i)).sort((x, y) => x[0] - y[0]).map(x => x[1]);
    let k = 0;
    players.forEach((p, i) => {
      if (p.team !== tm) return;
      while (k < order.length - 1 && used.has(order[k])) k++;
      out[i] = order[k]; used.add(order[k]); k++;
    });
  });
  return out;
}

// players: [{ pid, name, bot?, lvl?, team? }]
export function createGame(map, players, opts = {}) {
  const seed = opts.seed ?? Math.floor(Math.random() * 2 ** 31);
  const rnd = rng(seed), teams = !!opts.teams;
  const regs = map.regions.map(r => { const [lo, hi] = CFG.neutral[r.t]; return { o: -1, tr: Math.round(lo + rnd() * (hi - lo)) }; });
  const ps = players.map((p, i) => ({
    pid: p.pid, name: p.name, bot: !!p.bot, lvl: p.lvl || 0, team: teams ? (p.team | 0) : i,
    color: teams ? TEAM_COLORS[p.team | 0][players.slice(0, i).filter(q => (q.team | 0) === (p.team | 0)).length % 3] : COLORS[i % COLORS.length],
    alive: true, reserve: 0, place: 0, st: { cap: 0, lost: 0, sent: 0, peak: 1 },
  }));
  pickStarts(map, ps, teams, rnd).forEach((r, i) => { regs[r].o = i; regs[r].tr = CFG.start; });
  return { map, seed, teams, regs, p: ps, armies: [], nid: 1, t: 0, lastRes: 0, dur: opts.duration || CFG.duration, over: false, result: null, elimOrder: [], events: [], rs: seed ^ 0x5bd1e995 };
}

const luck = st => { st.rs = (st.rs + 0x6d2b79f5) >>> 0; let t = st.rs; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const friendly = (st, i, j) => i >= 0 && j >= 0 && (i === j || (st.teams && st.p[i].team === st.p[j].team));
export const owned = (st, pi) => st.regs.reduce((n, r) => n + (r.o === pi ? 1 : 0), 0);

// Buyruqni tekshirish va bajarish. Xato bo‘lsa — matn qaytaradi.
export function command(st, pi, c) {
  if (st.over) return 'O‘yin tugagan';
  const P = st.p[pi]; if (!P || !P.alive) return 'Siz o‘yindan chiqqansiz';
  if (!c || typeof c !== 'object') return 'Noto‘g‘ri buyruq';
  const R = st.regs.length;
  if (c.k === 'send') {
    const a = c.a | 0, b = c.b | 0, p = +c.p;
    if (!(a >= 0 && a < R && b >= 0 && b < R) || a === b) return 'Noto‘g‘ri hudud';
    if (st.regs[a].o !== pi) return 'Bu hudud sizniki emas';
    if (!isNeighbor(st.map, a, b)) return 'Faqat qo‘shni hududga yuborish mumkin';
    if (!CFG.pcts.includes(p)) return 'Noto‘g‘ri miqdor';
    if (st.armies.length >= CFG.maxArmies) return 'Juda ko‘p qo‘shin yo‘lda';
    const have = Math.floor(st.regs[a].tr);
    const n = Math.min(have - 1, Math.max(1, Math.floor(have * p)));   // hududda kamida 1 himoyachi qoladi
    if (n < 1) return 'Qo‘shin yetarli emas';
    st.regs[a].tr -= n; P.st.sent += n;
    const army = { id: st.nid++, o: pi, a, b, n, t0: st.t, dur: travelMs(st.map, a, b) };
    st.armies.push(army);
    st.events.push({ k: 'send', o: pi, a, b, n });
    return null;
  }
  if (c.k === 'deploy') {
    const r = c.r | 0;
    if (!(r >= 0 && r < R) || st.regs[r].o !== pi) return 'Zaxirani faqat o‘z hududingizga joylashtirasiz';
    if (P.reserve < 1) return 'Zaxira bo‘sh';
    const n = P.reserve; P.reserve = 0; st.regs[r].tr += n;
    st.events.push({ k: 'deploy', o: pi, r, n });
    return null;
  }
  if (c.k === 'surrender') { eliminate(st, pi, true); checkEnd(st); return null; }
  return 'Noma’lum buyruq';
}

function eliminate(st, pi, gaveUp) {
  const P = st.p[pi]; if (!P.alive) return;
  P.alive = false; st.elimOrder.push(pi);
  if (gaveUp) { st.regs.forEach(r => { if (r.o === pi) r.o = -1; }); st.armies = st.armies.filter(a => a.o !== pi); }
  st.events.push({ k: 'elim', o: pi, gaveUp: !!gaveUp });
}

function arrive(st, a) {
  const r = st.regs[a.b], t = st.map.regions[a.b].t;
  if (friendly(st, r.o, a.o)) { r.tr += a.n; st.events.push({ k: 'join', o: a.o, r: a.b, n: a.n }); return; }
  const def = r.tr * CFG.def[t];
  const att = a.n * (1 + (luck(st) * 2 - 1) * CFG.luck);
  if (att > def) {
    const prev = r.o;
    r.o = a.o; r.tr = att - def;
    st.p[a.o].st.cap++; if (prev >= 0) st.p[prev].st.lost++;
    st.events.push({ k: 'own', r: a.b, o: a.o, from: prev });
  } else {
    r.tr = Math.max(0, (def - att) / CFG.def[t]);
    st.events.push({ k: 'hold', r: a.b, o: r.o, by: a.o });
  }
}

export function step(st, dt) {
  if (st.over) return;
  st.t += dt;
  const s = dt / 1000, map = st.map;
  // o‘sish
  st.regs.forEach((r, i) => {
    if (r.o < 0) return;
    const t = map.regions[i].t, cap = CFG.cap[t];
    if (r.tr < cap) r.tr = Math.min(cap, r.tr + CFG.grow[t] * s);
    else if (r.tr > cap) r.tr = Math.max(cap, r.tr - Math.max(0.5, (r.tr - cap) * 0.03) * s);
  });
  // zaxira
  if (st.t - st.lastRes >= CFG.reserveEvery) {
    st.lastRes += CFG.reserveEvery;
    st.p.forEach((P, i) => { if (P.alive) P.reserve = Math.min(CFG.reserveCap, P.reserve + 1 + Math.floor(owned(st, i) / 3)); });
  }
  // qarama-qarshi yo‘nalishdagi qo‘shinlar yo‘lda to‘qnashadi
  const A = st.armies;
  for (let i = 0; i < A.length; i++) {
    const x = A[i]; if (x.n <= 0) continue;
    for (let j = i + 1; j < A.length; j++) {
      const y = A[j]; if (y.n <= 0 || x.a !== y.b || x.b !== y.a || friendly(st, x.o, y.o)) continue;
      if ((st.t - x.t0) / x.dur + (st.t - y.t0) / y.dur >= 1) {
        const m = Math.min(x.n, y.n); x.n -= m; y.n -= m;
        st.events.push({ k: 'clash', a: x.a, b: x.b, n: m });
        if (x.n <= 0) break;
      }
    }
  }
  // yetib kelish
  const keep = [];
  for (const a of A) {
    if (a.n <= 0) continue;
    if (st.t - a.t0 >= a.dur) arrive(st, a); else keep.push(a);
  }
  st.armies = keep;
  // eng ko‘p hudud — statistika
  st.p.forEach((P, i) => { if (P.alive) P.st.peak = Math.max(P.st.peak, owned(st, i)); });
  // yo‘q bo‘lganlar
  st.p.forEach((P, i) => { if (P.alive && !st.regs.some(r => r.o === i) && !st.armies.some(a => a.o === i)) eliminate(st, i, false); });
  checkEnd(st);
}

function checkEnd(st) {
  if (st.over) return;
  const alive = st.p.map((P, i) => (P.alive ? i : -1)).filter(i => i >= 0);
  const sides = new Set(alive.map(i => st.p[i].team));
  if (sides.size <= 1 || st.t >= st.dur) finish(st, st.t >= st.dur && sides.size > 1 ? 'time' : 'conquest');
}

export function finish(st, why) {
  if (st.over) return;
  st.over = true;
  const score = i => owned(st, i) * 1000 + st.regs.reduce((n, r) => n + (r.o === i ? r.tr : 0), 0);
  const alive = st.p.map((P, i) => i).filter(i => st.p[i].alive).sort((a, b) => score(b) - score(a));
  const order = [...alive, ...st.elimOrder.slice().reverse()];
  order.forEach((pi, k) => { st.p[pi].place = k + 1; });
  let winTeam = null, winners;
  if (st.teams) {
    const ts = [0, 1].map(tm => st.p.reduce((n, P, i) => n + (P.team === tm ? (P.alive ? 1e9 : 0) + score(i) : 0), 0));
    winTeam = ts[0] >= ts[1] ? 0 : 1;
    winners = st.p.map((P, i) => i).filter(i => st.p[i].team === winTeam);
  } else winners = [order[0]];
  st.result = { why, order, winners, winTeam, t: st.t };
  st.events.push({ k: 'end', why, winners });
}

// Mijoz/serverda qo‘shin joylashuvi
export function armyPos(map, a, t) {
  const p = Math.max(0, Math.min(1, (t - a.t0) / a.dur)), A = map.regions[a.a], B = map.regions[a.b];
  return { x: A.x + (B.x - A.x) * p, y: A.y + (B.y - A.y) * p, p };
}

// Uzatish uchun ixcham holat (xarita yo‘llari yuborilmaydi)
export function pack(st) {
  return {
    t: Math.round(st.t), dur: st.dur, over: st.over, teams: st.teams,
    o: st.regs.map(r => r.o), tr: st.regs.map(r => Math.floor(r.tr)),
    ar: st.armies.map(a => [a.id, a.o, a.a, a.b, a.n, Math.round(a.t0), a.dur]),
    p: st.p.map(P => [P.alive ? 1 : 0, P.reserve, P.place]),
  };
}
// Serverda saqlash / tiklash
export const save = st => JSON.stringify({ ...st, map: st.map.id, events: [] });
export function load(json, maps) { const o = JSON.parse(json); o.map = maps[o.map]; o.events = []; return o; }
