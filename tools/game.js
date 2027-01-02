/* =====================================================================
   ONE RANGLAR — suyuqlik ranglarini saralash o'yini
   Bitta sahifa, Canvas. Hamma daraja oldindan solver bilan tekshirilgan.
   ===================================================================== */
(function () {
'use strict';

const API = '/api/rang';   /* o'z serverimiz (Vercel funksiyasi) */
/* --- yordamchilar limiti: har 10 daraja uchun kvota --- */
const BLOCK = 10;                                    /* nechta darajada bir yangilanadi */
const QUOTA = { undo: 3, restart: 1, hint: 1, bottle: 1 };
const QUOTA_KEY = 'one_ranglar_quota_v2';
const MAX_UNDO = QUOTA.undo;
const EXTRA_PER_LEVEL = QUOTA.bottle;

const COLORS = [
  { c: '#E23E45', s: '●' }, { c: '#F2993D', s: '▲' }, { c: '#F4DE4C', s: '★' },
  { c: '#4CB55E', s: '■' }, { c: '#28C3C0', s: '◆' }, { c: '#2F7FE0', s: '✚' },
  { c: '#7B5CF0', s: '♥' }, { c: '#E0489B', s: '⬟' }, { c: '#8B5A2B', s: '☾' },
  { c: '#A8C22B', s: '✿' }, { c: '#C8D2DE', s: '✦' }, { c: '#5B4BD6', s: '✧' }
];

/* ---------------- darajalar ---------------- */
let LEVELS = [];
try { LEVELS = JSON.parse(document.getElementById('levelsData').textContent).levels; } catch (e) { LEVELS = []; }

const $ = (id) => document.getElementById(id);
const el = {
  cv: $('cv'), stage: $('stage'), title: $('title'),
  stLevel: $('stLevel'), stMoves: $('stMoves'), stPar: $('stPar'), stUndo: $('stUndo'),
  qUndo: $('qUndo'), qRestart: $('qRestart'), qHint: $('qHint'), qBottle: $('qBottle'),
  starVal: $('starVal'), toast: $('toast'),
  mapSheet: $('mapSheet'), mapGrid: $('mapGrid'), mapSub: $('mapSub'), mapPlay: $('mapPlay'),
  introSheet: $('introSheet'), introTitle: $('introTitle'), introText: $('introText'), introStart: $('introStart'), introMascot: $('introMascot'),
  winSheet: $('winSheet'), winStars: $('winStars'), winMeta: $('winMeta'), winSub: $('winSub'),
  winNext: $('winNext'), winMap: $('winMap'), winTitle: $('winTitle'), winConfetti: $('winConfetti'),
  finalSheet: $('finalSheet'), finalSub: $('finalSub'), finalMap: $('finalMap'),
  boardSheet: $('boardSheet'), boardList: $('boardList'), boardClose: $('boardClose'),
  gateSheet: $('gateSheet'),
  undoBtn: $('undoBtn'), restartBtn: $('restartBtn'), hintBtn: $('hintBtn'), bottleBtn: $('bottleBtn')
};

const G = {
  init: '', done: {}, stars: {}, unlockedMax: 1,
  idx: 0, level: null, bottles: [], locked: [], frozen: [], hidden: [],
  free: false, sel: -1, moves: 0, undos: MAX_UNDO, extra: 0, quota: null,
  stack: [], seq: [], anim: null, hint: null, particles: [], busy: false,
  layout: null, t: 0, started: false
};

/* ---------------- yordam limitlari (har 10 darajada yangilanadi) ---------------- */
function blockOf(idx) { return Math.floor(idx / BLOCK); }
function readQuota() {
  try {
    const q = JSON.parse(localStorage.getItem(QUOTA_KEY) || 'null');
    if (q && typeof q.block === 'number') return q;
  } catch (e) {}
  return null;
}
function saveQuota() {
  try { localStorage.setItem(QUOTA_KEY, JSON.stringify(G.quota)); } catch (e) {}
}
/* joriy daraja blokiga mos kvotani oladi; yangi blokda to'liq yangilanadi */
function syncQuota(idx) {
  const blk = blockOf(idx);
  const q = readQuota();
  const fresh = !q || q.block !== blk ||
    typeof q.undo !== 'number' || typeof q.restart !== 'number' ||
    typeof q.hint !== 'number' || typeof q.bottle !== 'number';
  if (fresh) {
    G.quota = { block: blk, undo: QUOTA.undo, restart: QUOTA.restart, hint: QUOTA.hint, bottle: QUOTA.bottle };
    saveQuota();
  } else {
    G.quota = q;
  }
  G.undos = G.quota.undo;
  return fresh && blk > 0;
}

const FULL = 4;
const top = (b) => (b.length ? b[b.length - 1] : -1);
const uniform = (b) => b.length > 0 && b.every((c) => c === b[0]);
const complete = (b) => b.length === FULL && uniform(b);
const won = () => G.bottles.every((b) => b.length === 0 || complete(b));

/* ---------------- telegram ---------------- */
function tgInit() {
  try { const t = window.Telegram && window.Telegram.WebApp; if (t && t.initData) return t.initData; } catch (e) {}
  return new URLSearchParams(location.search).get('initData') || '';
}
function haptic(kind) {
  try {
    const t = window.Telegram && window.Telegram.WebApp;
    const h = t && t.HapticFeedback; if (!h) return;
    if (kind === 'light') h.impactOccurred('light');
    else if (kind === 'medium') h.impactOccurred('medium');
    else if (kind === 'success') h.notificationOccurred('success');
    else if (kind === 'warning') h.notificationOccurred('warning');
    else if (kind === 'select') h.selectionChanged();
  } catch (e) {}
}

/* ---------------- ovoz ---------------- */
let AC = null;
function ac() {
  if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { AC = null; } }
  return AC;
}
function tone(freq, dur, type, gain, when) {
  const a = ac(); if (!a) return;
  const t0 = a.currentTime + (when || 0);
  const o = a.createOscillator(), g = a.createGain();
  o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t0);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain || 0.08, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(a.destination);
  o.start(t0); o.stop(t0 + dur + 0.02);
}
function splash(strength) {
  const a = ac(); if (!a) return;
  const dur = 0.34;
  const buf = a.createBuffer(1, Math.floor(a.sampleRate * dur), a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) {
    const k = i / d.length;
    d[i] = (Math.random() * 2 - 1) * Math.pow(1 - k, 2.2);
  }
  const src = a.createBufferSource(); src.buffer = buf;
  const f = a.createBiquadFilter(); f.type = 'bandpass';
  f.frequency.setValueAtTime(1200 + 500 * (strength || 1), a.currentTime);
  f.frequency.exponentialRampToValueAtTime(420, a.currentTime + dur);
  f.Q.value = 1.4;
  const g = a.createGain(); g.gain.setValueAtTime(0.18, a.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + dur);
  src.connect(f); f.connect(g); g.connect(a.destination);
  src.start();
}
function sfx(kind, n) {
  if (kind === 'select') tone(680, 0.07, 'sine', 0.05);
  else if (kind === 'pour') { splash(n || 1); tone(320 + (n || 1) * 40, 0.16, 'triangle', 0.05); }
  else if (kind === 'win') { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.24, 'triangle', 0.07, i * 0.09)); }
  else if (kind === 'err') tone(150, 0.12, 'sawtooth', 0.05);
  else if (kind === 'star') tone(880, 0.1, 'sine', 0.05);
}

/* ---------------- api ---------------- */
async function api(action, body) {
  try {
    const r = await fetch(API, {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify(Object.assign({ initData: G.init, action: action }, body || {}))
    });
    return await r.json();
  } catch (e) { return { ok: false, code: 'net' }; }
}

/* ---------------- toast ---------------- */
let toastT = 0;
function toast(msg) {
  el.toast.textContent = msg;
  el.toast.classList.add('on');
  clearTimeout(toastT);
  toastT = setTimeout(() => el.toast.classList.remove('on'), 2000);
}

/* ---------------- canvas ---------------- */
const cv = el.cv, ctx = cv.getContext('2d');
let CW = 0, CH = 0, DPR = 1, GL = null;

function computeLayout() {
  const box = el.stage.getBoundingClientRect();
  const w = Math.max(280, Math.floor(box.width));
  const boxH = Math.max(300, Math.floor(box.height));
  const n = G.bottles.length || 5;
  const cols = n <= 7 ? n : Math.ceil(n / 2);
  const rows = Math.ceil(n / cols);
  const padX = 8, padY = 8;
  const cellW = (w - padX * 2) / cols;
  const cellH = (boxH - padY * 2) / rows;
  const bw = Math.min(cellW * 0.86, 72);
  const bh = Math.min(cellH * 0.86, bw * 3.4);
  GL = { w: w, h: boxH, cols, rows, cellW, cellH, bw, bh, padX, padY };
}

function resize() {
  computeLayout();
  const h = GL.h;
  DPR = Math.min(2.5, window.devicePixelRatio || 1);
  cv.width = Math.floor(GL.w * DPR); cv.height = Math.floor(h * DPR);
  cv.style.width = GL.w + 'px'; cv.style.height = h + 'px';
  CW = GL.w; CH = h;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  G.layout = GL;
}
window.addEventListener('resize', () => { resize(); draw(); });

function bottleGeom() {
  const n = G.bottles.length || 5;
  const cols = GL ? GL.cols : n;
  const out = [];
  const bw = GL ? GL.bw : 48, bh = GL ? GL.bh : 150;
  const cellW = GL ? GL.cellW : (CW - 16) / cols;
  const cellH = GL ? GL.cellH : (CH - 16) / Math.ceil(n / cols);
  for (let k = 0; k < n; k++) {
    const row = Math.floor(k / cols);
    const inRow = Math.min(cols, n - row * cols);
    const col = k - row * cols;
    const rowW = inRow * cellW;
    const x0 = (CW - rowW) / 2;
    out.push({
      x: x0 + col * cellW + cellW / 2,
      y: (GL ? GL.padY : 8) + row * cellH + cellH / 2 - 4,
      w: bw, h: bh
    });
  }
  return out;
}

function shapePath(x, y, w, h) {
  const r = Math.max(4, w * 0.34);
  const mouth = w * 0.56;
  const neck = h * 0.1;
  const shoulder = h * 0.09;
  const p = new Path2D();
  p.moveTo(x - mouth / 2, y - h / 2);
  p.lineTo(x - mouth / 2, y - h / 2 + neck);
  p.quadraticCurveTo(x - w / 2, y - h / 2 + neck + shoulder * 0.35, x - w / 2, y - h / 2 + neck + shoulder);
  p.lineTo(x - w / 2, y + h / 2 - r);
  p.quadraticCurveTo(x - w / 2, y + h / 2, x - w / 2 + r, y + h / 2);
  p.lineTo(x + w / 2 - r, y + h / 2);
  p.quadraticCurveTo(x + w / 2, y + h / 2, x + w / 2, y + h / 2 - r);
  p.lineTo(x + w / 2, y - h / 2 + neck + shoulder);
  p.quadraticCurveTo(x + w / 2, y - h / 2 + neck + shoulder * 0.35, x + mouth / 2, y - h / 2 + neck);
  p.lineTo(x + mouth / 2, y - h / 2);
  return p;
}

function liquidBox(g, slotH, k) {
  /* k = 0 (eng pastki) .. 3 */
  const neck = g.h * 0.1, shoulder = g.h * 0.09;
  const bodyTop = g.y - g.h / 2 + neck + shoulder;
  const bodyBottom = g.y + g.h / 2;
  const innerTop = bodyTop + 3;
  const innerBottom = bodyBottom - 4;
  const total = innerBottom - innerTop;
  const hh = total / 4;
  return { x: g.x - g.w / 2 + 3, w: g.w - 6, y: innerBottom - hh * (k + 1), h: hh };
}

function drawBottle(g, bottle, opts) {
  opts = opts || {};
  const x = opts.x != null ? opts.x : g.x;
  const y = opts.y != null ? opts.y : g.y;
  const rot = opts.rot || 0;
  const gg = { x: x, y: y, w: g.w, h: g.h };
  ctx.save();
  if (rot) { ctx.translate(x, y); ctx.rotate(rot); ctx.translate(-x, -y); }

  const path = shapePath(gg.x, gg.y, gg.w, gg.h);
  /* shisha tanasi (suyuqlik ko'rinadigan) */
  ctx.save();
  ctx.clip(path);

  /* ichki fon */
  const bg = ctx.createLinearGradient(gg.x - gg.w / 2, gg.y - gg.h / 2, gg.x + gg.w / 2, gg.y + gg.h / 2);
  bg.addColorStop(0, '#2c1c0f'); bg.addColorStop(0.45, '#1b1009'); bg.addColorStop(1, '#241509');
  ctx.fillStyle = bg; ctx.fillRect(gg.x - gg.w, gg.y - gg.h, gg.w * 2, gg.h * 2);

  /* qatlamlar */
  const shown = opts.shown != null ? opts.shown : bottle.length;
  for (let k = 0; k < Math.min(shown, bottle.length); k++) {
    const b = liquidBox(gg, 0, k);
    const cid = bottle[k];
    const col = COLORS[cid % COLORS.length];
    const isHidden = opts.hideSet && opts.hideSet.has(k) && k !== bottle.length - 1;
    const lg = ctx.createLinearGradient(0, b.y, 0, b.y + b.h);
    if (isHidden) {
      lg.addColorStop(0, '#241708'); lg.addColorStop(1, '#160d06');
    } else {
      lg.addColorStop(0, col.c); lg.addColorStop(0.72, col.c);
      lg.addColorStop(1, shade(col.c, -26));
    }
    ctx.fillStyle = lg;
    ctx.fillRect(b.x, b.y, b.w, b.h + 0.6);
    /* yorug' qirra */
    if (!isHidden) {
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fillRect(b.x, b.y, b.w, 1.6);
      /* belgi */
      ctx.fillStyle = 'rgba(255,255,255,0.62)';
      ctx.font = '900 ' + Math.max(7, Math.round(b.w * 0.42)) + 'px Poppins, system-ui, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(col.s, b.x + b.w / 2, b.y + b.h / 2 + 0.5);
    } else {
      ctx.fillStyle = 'rgba(248,221,184,0.75)';
      ctx.font = '900 ' + Math.max(8, Math.round(b.w * 0.46)) + 'px Poppins, system-ui, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('?', b.x + b.w / 2, b.y + b.h / 2 + 0.5);
    }
  }

  /* quyilayotgan qism */
  if (opts.pending && opts.pending.n > 0) {
    const b = liquidBox(gg, 0, shown);
    const fh = b.h * Math.max(0, Math.min(1, opts.pending.fill || 0));
    const col = COLORS[opts.pending.c % COLORS.length];
    const pg = ctx.createLinearGradient(0, b.y + b.h - fh, 0, b.y + b.h);
    pg.addColorStop(0, col.c); pg.addColorStop(1, shade(col.c, -26));
    ctx.fillStyle = pg;
    ctx.fillRect(b.x, b.y + b.h - fh, b.w, fh);
    if (fh > 1) { ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.fillRect(b.x, b.y + b.h - fh, b.w, 1.6); }
  }

  /* shisha yorug'ligi */
  const gl = ctx.createLinearGradient(gg.x - gg.w / 2, 0, gg.x + gg.w / 2, 0);
  gl.addColorStop(0, 'rgba(255,255,255,0.20)');
  gl.addColorStop(0.16, 'rgba(255,255,255,0.06)');
  gl.addColorStop(0.55, 'rgba(255,255,255,0.02)');
  gl.addColorStop(0.86, 'rgba(255,255,255,0.10)');
  gl.addColorStop(1, 'rgba(255,255,255,0.26)');
  ctx.fillStyle = gl; ctx.fillRect(gg.x - gg.w, gg.y - gg.h, gg.w * 2, gg.h * 2);
  /* oq yorug' chiziqlar */
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(gg.x - gg.w * 0.3, gg.y - gg.h / 2 + gg.h * 0.14, Math.max(1.8, gg.w * 0.07), gg.h * 0.66);
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  ctx.fillRect(gg.x + gg.w * 0.26, gg.y - gg.h / 2 + gg.h * 0.2, Math.max(1.2, gg.w * 0.04), gg.h * 0.5);
  /* pastki soya */
  const sh = ctx.createLinearGradient(0, gg.y + gg.h * 0.2, 0, gg.y + gg.h / 2);
  sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,0.45)');
  ctx.fillStyle = sh; ctx.fillRect(gg.x - gg.w, gg.y, gg.w * 2, gg.h / 2);
  ctx.restore();

  /* kontur */
  ctx.strokeStyle = 'rgba(240,205,150,0.42)';
  ctx.lineWidth = 1.4;
  ctx.stroke(path);
  /* og'iz qirrasi */
  ctx.beginPath();
  ctx.ellipse(gg.x, gg.y - gg.h / 2 + 1, gg.w * 0.28, Math.max(1.6, gg.w * 0.07), 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(240,205,150,0.20)'; ctx.fill();
  ctx.strokeStyle = 'rgba(240,205,150,0.55)'; ctx.stroke();

  /* muz / qulf */
  if (opts.frozen) {
    ctx.save(); ctx.clip(path);
    ctx.fillStyle = 'rgba(150,225,255,0.17)';
    ctx.fillRect(gg.x - gg.w, gg.y - gg.h, gg.w * 2, gg.h * 2);
    ctx.restore();
    ctx.fillStyle = 'rgba(210,245,255,0.92)';
    ctx.font = '900 ' + Math.round(gg.w * 0.42) + 'px Poppins, system-ui';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('❄', gg.x, gg.y);
  }
  if (opts.locked) {
    ctx.fillStyle = 'rgba(10,6,3,0.55)';
    ctx.fill(path);
    ctx.fillStyle = 'rgba(248,221,184,0.95)';
    ctx.font = '900 ' + Math.round(gg.w * 0.42) + 'px Poppins, system-ui';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('🔒', gg.x, gg.y);
  }
  if (opts.sel) {
    ctx.save();
    ctx.shadowColor = 'rgba(255,214,140,0.9)'; ctx.shadowBlur = 16;
    ctx.strokeStyle = 'rgba(255,232,190,0.95)'; ctx.lineWidth = 2.4;
    ctx.stroke(path);
    ctx.restore();
  }
  if (opts.hint) {
    const pulse = 0.5 + 0.5 * Math.sin(G.t / 180);
    ctx.save();
    ctx.strokeStyle = 'rgba(124,245,192,' + (0.35 + 0.5 * pulse) + ')';
    ctx.lineWidth = 2.2;
    ctx.stroke(path);
    ctx.restore();
  }
  ctx.restore();
}

function shade(hex, amt) {
  const h = hex.replace('#', '');
  const r = Math.max(0, Math.min(255, parseInt(h.slice(0, 2), 16) + amt));
  const g = Math.max(0, Math.min(255, parseInt(h.slice(2, 4), 16) + amt));
  const b = Math.max(0, Math.min(255, parseInt(h.slice(4, 6), 16) + amt));
  return '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('');
}

function draw() {
  if (!CW) return;
  ctx.clearRect(0, 0, CW, CH);

  /* fon */
  const bg = ctx.createLinearGradient(0, 0, 0, CH);
  bg.addColorStop(0, '#241509'); bg.addColorStop(1, '#150c06');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, CW, CH);

  if (!G.bottles.length) return;
  const geo = bottleGeom();

  for (let k = 0; k < G.bottles.length; k++) {
    const g = geo[k];
    const isAnimSrc = G.anim && G.anim.i === k;
    const isDst = G.anim && G.anim.j === k;
    const hideSet = G.hiddenSet[k];
    const opts = {
      sel: G.sel === k,
      locked: !G.free && G.locked.indexOf(k) >= 0,
      frozen: !G.free && G.frozen.indexOf(k) >= 0,
      hideSet: hideSet,
      hint: G.hint && (G.hint[0] === k || G.hint[1] === k)
    };
    if (isDst && G.anim) {
      opts.pending = { c: G.anim.color, n: G.anim.n, fill: G.anim.fill };
      opts.shown = G.bottles[k].length;
    }
    if (isAnimSrc) continue;
    const y = G.sel === k && !G.anim ? g.y - 8 : g.y;
    drawBottle(g, G.bottles[k], Object.assign({}, opts, { y: y }));
  }

  /* animatsiya: ko'tarilib quyish */
  if (G.anim) drawPour(geo);

  /* zarralar (splash) */
  for (let i = G.particles.length - 1; i >= 0; i--) {
    const p = G.particles[i];
    p.x += p.vx; p.y += p.vy; p.vy += 0.22; p.life--;
    if (p.life <= 0) { G.particles.splice(i, 1); continue; }
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.c;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  }
}

function drawPour(geo) {
  const a = G.anim;
  const src = geo[a.i], dst = geo[a.j];
  const t = a.t;
  const p1 = Math.min(1, t / 170);
  const p2 = Math.min(1, Math.max(0, (t - 170) / 300));
  const p3 = Math.min(1, Math.max(0, (t - 470) / 210));
  const ease = (v) => 1 - Math.pow(1 - v, 3);
  const th = 0.5 * ease(p2) * (1 - ease(p3));
  const right = a.i < a.j;

  /* quyish joyi: og'iz manzil shishaning og'zi ustida bo'ladi */
  const h = src.h, w = src.w;
  const moX = (h / 2) * Math.sin(th) * (right ? 1 : -1);
  const moY = -(h / 2) * Math.cos(th);
  const aimX = dst.x + (right ? -1 : 1) * dst.w * 0.22;
  const aimY = dst.y - dst.h / 2 - 18;
  let tx = aimX - moX;
  let ty = aimY - moY;
  tx = Math.max(w * 0.55, Math.min(CW - w * 0.55, tx));

  let x = src.x + (tx - src.x) * ease(p1);
  let y = src.y + (ty - src.y) * ease(p1) - 16 * Math.sin(Math.PI * ease(p1));
  let rot = th * (right ? 1 : -1);

  /* suyuqlik oqimi */
  if (p2 > 0.04 && p2 < 0.99) {
    const col = COLORS[a.color % COLORS.length];
    const mouthX = x + (h / 2) * Math.sin(rot);
    const mouthY = y - (h / 2) * Math.cos(rot);
    const shownL = G.bottles[a.j].length;
    const gb = { x: dst.x, y: dst.y, w: dst.w, h: dst.h };
    const lb0 = liquidBox(gb, 0, Math.max(0, shownL - 1));
    const surfaceY = shownL > 0 ? lb0.y : lb0.y + lb0.h;
    const dropX = dst.x + (right ? 1 : -1) * dst.w * 0.08;
    const dropY = surfaceY + 2;
    ctx.save();
    ctx.strokeStyle = col.c;
    ctx.lineCap = 'round';
    ctx.lineWidth = Math.max(4, w * 0.16);
    ctx.beginPath();
    ctx.moveTo(mouthX, mouthY);
    ctx.quadraticCurveTo(mouthX + (dropX - mouthX) * 0.35, mouthY + (dropY - mouthY) * 0.55, dropX, dropY);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.30)';
    ctx.lineWidth = Math.max(1.2, w * 0.05);
    ctx.stroke();
    ctx.restore();
    a.fill = p2;
  } else {
    a.fill = 0;
  }

  drawBottle({ x: src.x, y: src.y, w: src.w, h: src.h }, G.bottles[a.i], {
    x: x, y: y, rot: rot,
    hideSet: G.hiddenSet[a.i],
    shown: G.bottles[a.i].length
  });
}

/* ---------------- holat ---------------- */
function loadLevel(idx) {
  const lv = LEVELS[idx];
  if (!lv) return;
  G.idx = idx;
  G.level = lv;
  G.bottles = lv.bottles.map((s) => s.split('').map((ch) => ch.charCodeAt(0) - 97));
  G.locked = (lv.locked || []).slice();
  G.frozen = (lv.frozen || []).slice();
  G.hiddenSet = G.bottles.map(() => new Set());
  (lv.hidden || []).forEach((h) => { if (G.hiddenSet[h[0]]) G.hiddenSet[h[0]].add(h[1]); });
  G.free = false; G.sel = -1; G.moves = 0; G.extra = false;
  const refreshed = syncQuota(idx);
  G.stack = []; G.seq = []; G.anim = null; G.hint = null; G.busy = false; G.particles = [];
  updateStars();
  G.started = false;
  el.stLevel.textContent = lv.id;
  el.stPar.textContent = lv.par;
  el.stUndo.textContent = G.undos;
  el.stMoves.textContent = 0;
  el.title.textContent = 'Daraja ' + lv.id + (lv.boss ? ' 👑' : '');
  G.layout = null;
  resize();
  draw();
  updateToolbar();
  if (refreshed) setTimeout(() => toast('Yordamlar yangilandi: 3 undo · 1 qaytadan · 1 maslahat · 1 shisha'), 500);
}

/* yordam tugmalari: qolgan soni + bloklangan holati */
function updateToolbar() {
  const q = G.quota || QUOTA;
  el.undoBtn.disabled = q.undo <= 0 || !G.stack.length;
  el.bottleBtn.disabled = q.bottle <= 0 || G.busy || won();
  el.restartBtn.disabled = q.restart <= 0 || G.busy;
  el.hintBtn.disabled = q.hint <= 0 || G.busy;
  const setQ = (node, n) => {
    if (!node) return;
    node.textContent = n;
    node.classList.toggle('off', n <= 0);
  };
  setQ(el.qUndo, q.undo);
  setQ(el.qRestart, q.restart);
  setQ(el.qHint, q.hint);
  setQ(el.qBottle, q.bottle);
}

function snapshot() {
  G.stack.push({ b: G.bottles.map((x) => x.slice()), m: G.moves, s: G.seq.slice(), f: G.free });
  if (G.stack.length > 40) G.stack.shift();
}

function canPour(i, j) {
  if (i === j) return false;
  const s = G.bottles[i], d = G.bottles[j];
  if (!s.length || d.length >= FULL) return false;
  if (!G.free) {
    if (G.locked.indexOf(i) >= 0 || G.locked.indexOf(j) >= 0) return false;
    if (G.frozen.indexOf(i) >= 0) return false;
  }
  return !d.length || top(d) === top(s);
}

function runPour(i, j) {
  const s = G.bottles[i], d = G.bottles[j];
  const c = top(s);
  let n = 0;
  for (let k = s.length - 1; k >= 0 && s[k] === c; k--) n++;
  n = Math.min(n, FULL - d.length);
  return { c, n };
}

function doPour(i, j) {
  const { c, n } = runPour(i, j);
  snapshot();
  G.bottles[i] = G.bottles[i].slice(0, G.bottles[i].length - n);
  G.moves++;
  G.seq.push([i, j]);
  G.sel = -1;
  G.busy = true;
  el.stMoves.textContent = G.moves;
  updateToolbar();
  sfx('pour', n);
  haptic('light');
  G.anim = { i, j, n, color: c, t: 0, fill: 0 };
  setTimeout(() => {
    G.bottles[j] = G.bottles[j].concat(new Array(n).fill(c));
    G.anim = null;
    G.busy = false;
    /* splash zarralari */
    if (G.layout) {
      const g = bottleGeom()[j];
      for (let p = 0; p < 8; p++) {
        G.particles.push({
          x: g.x + (Math.random() - 0.5) * g.w, y: g.y - g.h * 0.4,
          vx: (Math.random() - 0.5) * 1.8, vy: -Math.random() * 1.6 - 0.4,
          r: 1.2 + Math.random() * 1.8, c: COLORS[c % COLORS.length].c,
          life: 26, max: 26
        });
      }
    }
    if (!G.free && G.bottles.some(complete) && (G.locked.length || G.frozen.length)) {
      const was = G.locked.length + G.frozen.length;
      G.locked = []; G.frozen = []; G.free = true;
      if (was) toast('🔓 Qulflar ochildi — davom eting!');
    }
    revealTop();
    updateToolbar();
    if (won()) onWin();
  }, 520);
}

function revealTop() {
  G.bottles.forEach((b, i) => {
    const topIdx = b.length - 1;
    if (topIdx >= 0 && G.hiddenSet[i].has(topIdx)) {
      G.hiddenSet[i].delete(topIdx);
    }
  });
}

/* ---------------- bosish ---------------- */
cv.addEventListener('pointerdown', (e) => {
  if (G.busy || !G.bottles.length) return;
  const r = cv.getBoundingClientRect();
  const px = e.clientX - r.left, py = e.clientY - r.top;
  const geo = bottleGeom();
  let hit = -1;
  for (let k = 0; k < geo.length; k++) {
    const g = geo[k];
    if (Math.abs(px - g.x) <= g.w * 0.62 && Math.abs(py - g.y) <= g.h * 0.58) { hit = k; break; }
  }
  if (hit < 0) return;
  if (!ac()) {} else if (AC.state === 'suspended') AC.resume();
  G.hint = null;

  if (G.sel === -1) {
    if (!G.bottles[hit].length) { haptic('warning'); sfx('err'); return; }
    if (!G.free && (G.locked.indexOf(hit) >= 0 || G.frozen.indexOf(hit) >= 0)) {
      toast(G.locked.indexOf(hit) >= 0 ? '🔒 Bu shisha qulflangan — avval bir rangni tugating' : '❄️ Muzlagan shisha — avval bir rangni tugating');
      haptic('warning'); sfx('err'); return;
    }
    G.sel = hit; sfx('select'); haptic('select'); return;
  }
  if (G.sel === hit) { G.sel = -1; sfx('select'); return; }
  if (canPour(G.sel, hit)) { doPour(G.sel, hit); return; }
  /* ruxsat yo'q */
  G.sel = -1; sfx('err'); haptic('warning');
  draw();
});

/* ---------------- undo / restart / hint / extra ---------------- */
el.undoBtn.addEventListener('click', () => {
  if (!G.stack.length || G.undos <= 0 || G.busy) return;
  const s = G.stack.pop();
  G.bottles = s.b; G.moves = s.m; G.seq = s.s; G.free = s.f;
  G.undos--;
  if (G.quota) { G.quota.undo = Math.max(0, G.quota.undo - 1); saveQuota(); }
  el.stUndo.textContent = G.undos;
  el.stMoves.textContent = G.moves;
  G.sel = -1; G.hint = null;
  revealTop();
  haptic('light'); sfx('select');
  updateToolbar();
  draw();
});

el.restartBtn.addEventListener('click', () => {
  if (G.busy) return;
  if (!G.quota || G.quota.restart <= 0) {
    toast('Qaytadan: limit tugadi (har 10 darajada 1 marta)');
    return;
  }
  G.quota.restart--;
  saveQuota();
  loadLevel(G.idx);
  toast('Qaytadan boshlandi · qoldi: ' + G.quota.restart);
  haptic('light');
});

el.hintBtn.addEventListener('click', () => {
  if (G.busy) return;
  if (!G.quota || G.quota.hint <= 0) {
    toast('Maslahat: limit tugadi (har 10 darajada 1 marta)');
    return;
  }
  toast('O\'ylanmoqda…');
  setTimeout(() => {
    const mv = hintMove();
    if (mv) {
      G.hint = [mv[0], mv[1]];
      G.quota.hint = Math.max(0, G.quota.hint - 1);
      saveQuota();
      updateToolbar();
      toast('Maslahat: yorqin shishaga quying · qoldi: ' + G.quota.hint);
      haptic('light');
    } else {
      toast('Maslahat topilmadi — boshqa yo\'lni sinab ko\'ring');
    }
    draw();
    setTimeout(() => { G.hint = null; draw(); }, 2600);
  }, 60);
});

/* maslahat: avval tayyor yechimdan, bo'lmasa qidiruvdan */
function hintMove() {
  const sol = G.level && G.level.sol;
  if (sol && sol.length) {
    let k = 0;
    while (k < G.seq.length && k < sol.length && G.seq[k][0] === sol[k][0] && G.seq[k][1] === sol[k][1]) k++;
    if (k === G.seq.length && k < sol.length) {
      const m = sol[k];
      if (canPour(m[0], m[1])) return m;
    }
    /* yechimdan chetlashdik — birinchi qonuniy yurishni taklif qilamiz */
    for (const m of sol) if (canPour(m[0], m[1])) return m;
  }
  const found = clientSolve(G.bottles, G.locked, G.frozen, G.free);
  if (found && found.length) return found[0];
  for (let i = 0; i < G.bottles.length; i++) {
    for (let j = 0; j < G.bottles.length; j++) if (canPour(i, j)) return [i, j];
  }
  return null;
}

el.bottleBtn.addEventListener('click', () => {
  if (G.busy || won()) return;
  if (!G.quota || G.quota.bottle <= 0) {
    toast('Qo\'shimcha shisha: limit tugadi (har 10 darajada 1 marta)');
    return;
  }
  G.quota.bottle--;
  saveQuota();
  G.extra++;
  G.bottles.push([]);
  G.hiddenSet.push(new Set());
  resize(); draw();
  updateToolbar();
  toast('➕ Bo\'sh shisha qo\'shildi · qoldi: ' + G.quota.bottle);
  haptic('success');
  sfx('select');
});

/* ---------------- yechim topuvchi (maslahat uchun) ---------------- */
function clientSolve(bottles, locked, frozen, free) {
  const seen = new Set();
  let nodes = 0;
  const path = [];
  const keyOf = (bs) => bs.map((b) => b.join(',')).sort().join('|');
  function moves(bs) {
    const out = [];
    for (let i = 0; i < bs.length; i++) {
      const s = bs[i];
      if (!s.length || complete(s)) continue;
      if (!free && (locked.indexOf(i) >= 0 || frozen.indexOf(i) >= 0)) continue;
      const c = top(s);
      let run = 0;
      for (let k = s.length - 1; k >= 0 && s[k] === c; k--) run++;
      for (let j = 0; j < bs.length; j++) {
        if (i === j) continue;
        const d = bs[j];
        if (!free && locked.indexOf(j) >= 0) continue;
        if (d.length >= FULL) continue;
        if (d.length && top(d) !== c) continue;
        if (!d.length && uniform(s)) continue;
        const n = Math.min(run, FULL - d.length);
        let sc = n + (d.length ? 10 : 0);
        if (d.length + n === FULL && uniform(d.concat(new Array(n).fill(c)))) sc += 40;
        out.push({ i, j, sc });
      }
    }
    out.sort((a, b) => b.sc - a.sc);
    return out;
  }
  const isWin = (bs) => bs.every((b) => !b.length || complete(b));
  function dfs(bs, depth) {
    if (++nodes > 60000) throw new Error('cap');
    if (isWin(bs)) return true;
    if (depth > 120) return false;
    const k = keyOf(bs);
    if (seen.has(k)) return false;
    seen.add(k);
    const mv = moves(bs);
    for (const m of mv) {
      const c = top(bs[m.i]);
      let n = 0;
      for (let kk = bs[m.i].length - 1; kk >= 0 && bs[m.i][kk] === c; kk--) n++;
      n = Math.min(n, FULL - bs[m.j].length);
      const nb = bs.map((x) => x.slice());
      nb[m.i] = nb[m.i].slice(0, nb[m.i].length - n);
      nb[m.j] = nb[m.j].concat(new Array(n).fill(c));
      path.push([m.i, m.j]);
      if (dfs(nb, depth + 1)) return true;
      path.pop();
    }
    return false;
  }
  try { return dfs(bottles, 0) ? path.slice() : null; } catch (e) { return null; }
}

/* ---------------- yutuq ---------------- */
const fmt = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

function starsFor(level, moves) {
  const par = level.par;
  if (moves <= par) return 3;
  if (moves <= Math.ceil(par * 1.45)) return 2;
  return 1;
}

function updateStars() {
  const total = Object.values(G.stars).reduce((a, b) => a + b, 0);
  if (el.starVal) el.starVal.textContent = total;
}

async function onWin() {
  if (G.busy) draw();
  sfx('win'); haptic('success');
  const stars = starsFor(G.level, G.moves);
  G.done[G.level.id] = true;
  G.stars[G.level.id] = Math.max(G.stars[G.level.id] || 0, stars);
  G.unlockedMax = Math.max(G.unlockedMax, Math.min(LEVELS.length, G.level.id + 1));
  updateStars();

  el.winStars.querySelectorAll('i').forEach((n, i) => {
    n.classList.remove('on');
    setTimeout(() => { n.classList.add('on'); sfx('star'); }, 180 + i * 180);
  });
  el.winMeta.textContent = 'Yurishlar: ' + G.moves + ' · Maqsad: ' + G.level.par +
    (G.level.boss ? ' · 👑 boss daraja' : '');
  el.winSub.textContent = stars === 3 ? 'Maqsadga yetdingiz — 3 yulduz!'
    : stars === 2 ? 'Yaxshi! 3 yulduz uchun ' + Math.max(0, G.moves - G.level.par) + ' yurish kam qildi.'
    : 'O\'tildi. Keyingi safar kamroq yurish bilan 3 yulduz oling.';
  el.winTitle.textContent = G.level.id === LEVELS.length ? 'So\'nggi daraja!' : 'Barakalla!';
  el.winSheet.hidden = false;
  confetti(el.winConfetti);
  draw();

  const res = await api('complete', {
    level: G.level.id,
    moves: G.moves,
    bottles: G.level.bottles,
    locked: G.level.locked || [],
    frozen: G.level.frozen || [],
    seq: G.seq
  });
  if (res && res.ok) {
    if (res.stars) { G.stars[G.level.id] = Math.max(G.stars[G.level.id] || 0, res.stars); updateStars(); }
  } else if (res && res.code === 'verify') {
    el.winSub.textContent = 'Yurishlar serverda tasdiqlanmadi — natija saqlanmadi.';
  } else if (res && (res.code === 'auth' || res.code === 'net')) {
    el.winSub.textContent = 'Aloqa yo\'q — natija keyinroq saqlanadi.';
  }
}

function confetti(host) {
  const COLS = ['#ffd479', '#f5a623', '#fff3dc', '#ff6b9d', '#7bdff2', '#a97bff', '#7cf5c0'];
  let html = '';
  for (let i = 0; i < 40; i++) {
    html += '<i style="left:' + (Math.random() * 100).toFixed(1) + '%;background:' +
      COLS[Math.floor(Math.random() * COLS.length)] +
      ';animation-duration:' + (1.4 + Math.random() * 1.5).toFixed(2) + 's' +
      ';animation-delay:' + (Math.random() * 0.5).toFixed(2) + 's' +
      ';--dx:' + (Math.random() * 120 - 60).toFixed(0) + 'px"></i>';
  }
  host.innerHTML = html;
}

el.winNext.addEventListener('click', () => {
  el.winSheet.hidden = true;
  el.winConfetti.innerHTML = '';
  if (G.idx + 1 >= LEVELS.length) {
    el.finalSheet.hidden = false;
    el.finalSub.textContent = '200 daraja — hammasi tugadi! Yulduzlaringiz: ' +
      Object.values(G.stars).reduce((a, b) => a + b, 0) + ' / ' + (LEVELS.length * 3) +
      '. Yangi darajalar tez orada.';
    return;
  }
  startLevel(G.idx + 1, true);
});
el.winMap.addEventListener('click', () => {
  el.winSheet.hidden = true; el.winConfetti.innerHTML = '';
  openMap();
});
el.finalMap.addEventListener('click', () => { el.finalSheet.hidden = true; openMap(); });

/* ---------------- xarita ---------------- */
function openMap() {
  const cur = nextLevelIndex();
  let html = '';
  let lastBand = '';
  const bands = [[1, 5, '1–5 · Boshlang\'ich'], [6, 30, '6–30 · Oson'], [31, 80, '31–80 · O\'rta'],
    [81, 140, '81–140 · Qiyin'], [141, 200, '141–200 · Juda qiyin']];
  for (const [a, b, label] of bands) {
    html += '<div class="bandlbl">' + label + '</div>';
    for (let id = a; id <= b; id++) {
      const lv = LEVELS[id - 1];
      if (!lv) continue;
      const st = G.stars[id] || 0;
      const cls = ['mnode'];
      if (G.done[id]) cls.push('done');
      if (id === LEVELS[cur].id) cls.push('next');
      if (lv.boss) cls.push('boss');
      html += '<button class="' + cls.join(' ') + '" data-lv="' + id + '">' + id +
        (st ? '<span class="st">' + st + '★</span>' : '') + '</button>';
    }
  }
  el.mapGrid.innerHTML = html;
  const doneN = Object.keys(G.done).length;
  const starsN = Object.values(G.stars).reduce((a, b) => a + b, 0);
  el.mapSub.textContent = 'Tugatilgan: ' + doneN + ' / ' + LEVELS.length +
    ' · Yulduzlar: ' + starsN + ' / ' + (LEVELS.length * 3);
  el.mapSheet.hidden = false;
  el.mapSheet.querySelectorAll('.mnode').forEach((n) => {
    n.addEventListener('click', () => {
      el.mapSheet.hidden = true;
      startLevel(Number(n.dataset.lv) - 1);
    });
  });
  const curLv = LEVELS[cur];
  el.mapPlay.textContent = G.done[curLv.id] ? 'Qayta o\'ynash: ' + curLv.id + '-daraja' : 'Davom etish: ' + curLv.id + '-daraja';
  el.mapPlay.onclick = () => { el.mapSheet.hidden = true; startLevel(cur); };
}

function nextLevelIndex() {
  for (let i = 0; i < LEVELS.length; i++) if (!G.done[LEVELS[i].id]) return i;
  return LEVELS.length - 1;
}

/* ---------------- tutorial / intro ---------------- */
const TIPS = {
  1: 'Shishaga bosing — u ko\'tariladi. Keyin boshqa shishaga bosing: yuqoridagi rang quyiladi. Faqat bir xil rang ustiga yoki bo\'sh shishaga quyish mumkin. Har bir shisha 4 qatlamdan iborat — hammasi bitta rang bo\'lsa, daraja tugaydi.',
  2: 'Bo\'sh shisha — eng katta yordamchingiz. Undan foydalanib ranglarni bo\'shating.',
  3: 'Avval bitta rangni to\'liq yig\'ishga harakat qiling, keyin keyingisiga o\'ting.',
  4: 'Ustki qatlamlarni oldindan hisoblang: 3 yulduz uchun yurishlar soni maqsadga yaqin bo\'lsin.',
  5: '3 yulduz uchun yurishlarni tejang — maqsad raqamiga yaqin tugatsangiz 3 yulduz olasiz.',
  6: '6 rang — endi shishalar ko\'payadi. Bo\'sh joylarni tejab ishlating.',
  31: '8–9 rang: har bir yurishni oldindan o\'ylab qiling.',
  40: '❓ Yashirin qatlam: shisha ichidagi rang noma\'lum bo\'lishi mumkin. Ustiga chiqqanda ochiladi.',
  81: '🔒 Qulflangan shisha: birinchi rangni to\'liq tugatmaguningizcha bu shishaga tegib bo\'lmaydi.',
  141: '❄️ Muzlagan shisha: birinchi rang tugagach erib ketadi, undan quyib bo\'lmaydi.'
};

function introFor(lv) {
  const isBoss = lv.boss;
  let title = lv.id + '-daraja';
  let text = '';
  if (TIPS[lv.id]) text = TIPS[lv.id];
  else if (isBoss) text = '👑 Boss daraja — mukofot ikki barobar, lekin yurishlar ko\'p kerak bo\'ladi.';
  else if (lv.id === 161) text = '❄️🔒 Endi muz va qulf birga keladi. Avval bitta rangni tugatishga shoshiling.';
  else if (lv.id === 31) text = '8 rang, 2 bo\'sh shisha. Har yurish muhim!';
  else if (lv.id === 141) text = '11 rang + muzlagan shishalar.';
  else return null;
  const meta = lv.colors + ' rang · ' + (lv.bottles.length) + ' shisha · maqsad ' + lv.par + ' yurish';
  return { title, text: text + '\n\n' + meta, mascot: lv.boss ? 'boss' : 'tip' };
}

function mascotSVG(kind) {
  const glow = kind === 'boss' ? '#ffd479' : '#f8ddb8';
  return '<svg viewBox="0 0 120 120" class="mascot" aria-hidden="true">' +
    '<defs><linearGradient id="mg" x1="0" y1="0" x2="0.4" y2="1">' +
    '<stop offset="0" stop-color="#FFF3CE"/><stop offset="0.5" stop-color="#F2C276"/>' +
    '<stop offset="1" stop-color="#B0762A"/></linearGradient></defs>' +
    '<ellipse cx="60" cy="104" rx="30" ry="6" fill="#000" opacity="0.35"/>' +
    '<path d="M60 12 C 82 42, 96 56, 96 74 a 36 36 0 0 1 -72 0 C 24 56, 38 42, 60 12 Z" fill="url(#mg)" stroke="#8A5518" stroke-width="2.5"/>' +
    '<ellipse cx="47" cy="64" rx="7" ry="9" fill="#241509"/><ellipse cx="73" cy="64" rx="7" ry="9" fill="#241509"/>' +
    '<circle cx="49.5" cy="60.5" r="2.6" fill="#fff"/><circle cx="75.5" cy="60.5" r="2.6" fill="#fff"/>' +
    '<path d="M50 80 q10 9 20 0" stroke="#241509" stroke-width="3.4" fill="none" stroke-linecap="round"/>' +
    '<circle cx="36" cy="76" r="4" fill="#E0489B" opacity="0.35"/><circle cx="84" cy="76" r="4" fill="#E0489B" opacity="0.35"/>' +
    (kind === 'boss' ? '<path d="M40 26 l6 10 8-12 8 12 6-10 4 16 -32 0 z" fill="' + glow + '" stroke="#8A5518" stroke-width="1.6"/>' : '') +
    '</svg>';
}

function startLevel(idx, skipIntro) {
  const lv = LEVELS[idx];
  if (!lv) return;
  G.idx = idx;
  loadLevel(idx);            // maydon darhol chiziladi (varaq ustida ko'rinadi)
  const info = skipIntro ? null : introFor(lv);
  if (info) {
    el.introTitle.textContent = info.title;
    el.introText.textContent = info.text;
    el.introMascot.innerHTML = mascotSVG(info.mascot);
    el.introSheet.hidden = false;
    el.introStart.onclick = () => { el.introSheet.hidden = true; beginLevel(idx); };
  } else {
    beginLevel(idx);
  }
}

function beginLevel(idx) {
  loadLevel(idx);
  el.mapSheet.hidden = true;
  el.winSheet.hidden = true;
  el.finalSheet.hidden = true;
  el.started = true;
  haptic('light');
  /* yashirin qatlamlar bo'lsa eslatma */
  if ((LEVELS[idx].hidden || []).length) setTimeout(() => toast('❓ "?" — yashirin qatlamlar'), 700);
  else if ((LEVELS[idx].locked || []).length) setTimeout(() => toast('🔒 Qulflangan shisha balki bor'), 700);
  else if ((LEVELS[idx].frozen || []).length) setTimeout(() => toast('❄️ Muzlagan shisha balki bor'), 700);
}

/* ---------------- reyting ---------------- */
async function openBoard() {
  el.boardSheet.hidden = false;
  el.boardList.innerHTML = '<div class="psub">Yuklanmoqda…</div>';
  const r = await api('board');
  if (!r || !r.ok || !r.top) { el.boardList.innerHTML = '<div class="psub">Reyting yuklanmadi</div>'; return; }
  el.boardList.innerHTML = r.top.map((x, i) =>
    '<div class="rrow"><span class="pos ' + (i < 3 ? 'm' + (i + 1) : '') + '">' + (i + 1) + '</span>' +
    '<span class="nm">' + (x.name || x.uid) + '</span>' +
    '<span class="val">' + x.levels + ' · ★' + x.stars + '</span></div>').join('') ||
    '<div class="psub">Hozircha bo\'sh</div>';
}
el.boardClose.addEventListener('click', () => { el.boardSheet.hidden = true; });
$('mapBoard').addEventListener('click', () => { el.mapSheet.hidden = true; openBoard(); });

/* ---------------- sikl ---------------- */
function tick(ts) {
  G.t = ts;
  if (G.anim) G.anim.t = ts - (G.anim.start || (G.anim.start = ts));
  draw();
  requestAnimationFrame(tick);
}

/* ---------------- ishga tushirish ---------------- */
async function boot() {
  resize();
  G.init = tgInit();
  if (!G.init) {
    el.gateSheet.hidden = false;
    requestAnimationFrame(tick);
    return;
  }
  requestAnimationFrame(tick);
  const qs = new URLSearchParams(location.search);
  const me = await api('me');
  if (me && me.ok) {
    (me.progress || []).forEach((r) => {
      G.done[r.level] = true;
      G.stars[r.level] = r.stars;
    });
    G.unlockedMax = Math.min(LEVELS.length, (Object.keys(G.done).length ? Math.max.apply(null, Object.keys(G.done).map(Number)) : 0) + 1);
    updateStars();
  }
  const lvParam = qs.get('level');
  if (lvParam) {
    const idx = Math.max(0, Math.min(LEVELS.length - 1, Number(lvParam) - 1));
    startLevel(idx, qs.get('go') === '1');
  } else if (qs.get('map') === '1') {
    openMap();
  } else {
    const idx = nextLevelIndex();
    if (Object.keys(G.done).length) openMap(); else startLevel(idx);
  }
}

$('backBtn').addEventListener('click', () => {
  if (!el.mapSheet.hidden) { location.href = '../'; return; }
  openMap();
});

boot();
})();
