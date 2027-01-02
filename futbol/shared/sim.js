/* =====================================================================
   ONE FUTBOL — UMUMIY FIZIKA YADROSI (shared/sim.js)
   Bir xil kod ham brauzerda (bot rejimi + onlayn prognoz), ham serverda
   (avtoritar hisob) ishlaydi. Three.js yoki DOM'ga bog'liq emas.
   ===================================================================== */

export const C = {
  FIELD_HALF: 11,
  GOAL_H: 3.4,
  GOAL_D: 1.4,
  BALL_R: 0.5,
  PLAY_TOP: 7.5,
  HIP_Y: 1.02,
  HEAD_R: 0.66,
  FIXED: 1 / 120,
  MATCH_TIME: 90,
  PLAYER_SPEED: 6.4,
  SUPER_MAX: 100,
  SUPER_RATE: 9,
  SUPER_MULT: 1.6,
  GRAV_BALL: 21,
  GRAV_PLAYER: 26,
  BALL_DRAG: 1.0,
  /* to'qnashuv: tana a'zolari bo'yicha aylanalar (model o'lchamlaridan olingan).
     dx — oldinga (facing) siljish, dy — yerdan balandlik, r — radius.
     Model: chanoq HIP_Y=1.02, yelka +0.78, bosh markazi ≈ +2.93, oyoq/butsa yerga yaqin. */
  /* to'qnashuv shakllari (model o'lchamlaridan):
     tana — vertikal kapsula (chanoqdan yelkagacha), bosh — aylana,
     oyoqlar — yugurish fazasiga bog'liq ikkita aylana. */
  BODY: { y0: 0.20, y1: 2.24, r: 0.47 },   // tana + qo'l
  HEAD: { dx: 0.02, dy: 2.95, r: 0.72 },
  FEET: [
    { dx: 0.12, dy: 0.16, r: 0.33, swing: 1.0 },
    { dx: 0.12, dy: 0.16, r: 0.33, swing: -1.0 }
  ],
  COLL_REST: 0.35,      // tana bilan to'qnashuvda qaytish koeffitsiyenti
  COLL_HEAD_REST: 0.55, // bosh bilan (header)
  FOOT_SWING: 0.42,     // yugurishda oyoqning oldinga/orqaga siljishi
  KICK_TOLERANCE: 0.3,  // tepish masofasiga kechikish uchun qo'shimcha toqat
  KICK_LAG_MAX: 250,    // kechikish kompensatsiyasining yuqori chegarasi (ms)
  KICK: { range: 2.3, highRange: 2.8, power: 6.6, highPower: 8.2, lift: 4.2, highLift: 8.2 },
  /* daraja sozlamalari — bot shu yerdan oladi */
  DIFF: {
    easy: { speed: 4.6, react: 0.42, err: 2.2, jump: 0.28, kickCd: 0.85, lazy: 0.35 },
    medium: { speed: 5.9, react: 0.24, err: 1.0, jump: 0.55, kickCd: 0.5, lazy: 0.15 },
    hard: { speed: 7.1, react: 0.13, err: 0.45, jump: 0.8, kickCd: 0.34, lazy: 0.04 }
  }
};

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;

export const EMPTY_INPUT = { dir: 0, k: 0, h: 0, j: 0 };

/* ------------------------------------------------------------ to'qnashuv
   O'yinchi tanasi — animatsiyaga bog'langan 4 ta shakl:
   tana kapsulasi, bosh aylanasi va ikkita oyoq aylanasi.
   `p.phase` — yugurish fazasi (server ham, klient ham bir xil hisoblaydi). */

const _shapes = [];
export function playerShapes(p, out) {
  const o = out || _shapes;
  o.length = 0;
  if (!p) return o;
  const f = p.facing >= 0 ? 1 : -1;
  const runAmt = Math.min(1, Math.abs(p.vx || 0) / 6);
  const swing = Math.sin(p.phase || 0) * C.FOOT_SWING * runAmt;
  o.push({ kind: 'capsule', part: 'body', x: p.x, y0: p.y + C.BODY.y0, y1: p.y + C.BODY.y1, r: C.BODY.r });
  o.push({ kind: 'circle', part: 'head', x: p.x + f * C.HEAD.dx, y: p.y + C.HEAD.dy, r: C.HEAD.r });
  for (let i = 0; i < C.FEET.length; i++) {
    const ft = C.FEET[i];
    o.push({
      kind: 'circle', part: 'foot',
      x: p.x + f * (ft.dx + ft.swing * swing),
      y: p.y + ft.dy + 0.05 * runAmt,
      r: ft.r + 0.02 * runAmt
    });
  }
  return o;
}

/* shakl bo'yicha eng kichik chiqarish vektori (MTV) */
function shapeMTV(s, b) {
  let cx, cy;
  if (s.kind === 'capsule') {
    cx = s.x;
    cy = b.y < s.y0 ? s.y0 : b.y > s.y1 ? s.y1 : b.y;
  } else { cx = s.x; cy = s.y; }
  let dx = b.x - cx, dy = b.y - cy;
  let d = Math.hypot(dx, dy);
  const need = s.r + C.BALL_R;
  if (d >= need) return null;
  if (d < 0.0001) { dx = b.x >= s.x ? 1 : -1; dy = 0; d = 0.0001; }
  return { nx: dx / d, ny: dy / d, pen: need - d };
}

/* to'pni o'yinchilar tanasidan chiqarish + tezlikni qaytarish.
   Har qadamda eng chuqur kirish hal qilinadi; oxirida qattiq kafolat. */
export function resolveBallVsPlayers(b, players, ev, tag) {
  let touched = 0;
  let headHit = -1, headX = 0, headY = 0;
  let popped = false;
  let lastBody = -1, lastPvx = 0;
  for (let iter = 0; iter < 6; iter++) {
    let best = null;
    for (let i = 0; i < players.length; i++) {
      const p = players[i];
      if (!p) continue;
      const shapes = playerShapes(p);
      for (let k = 0; k < shapes.length; k++) {
        const mtv = shapeMTV(shapes[k], b);
        if (!mtv) continue;
        if (!best || mtv.pen > best.pen) best = { i: i, p: p, s: shapes[k], nx: mtv.nx, ny: mtv.ny, pen: mtv.pen };
      }
    }
    if (!best) break;
    const nx = best.nx, ny = best.ny, p = best.p, sh = best.s;
    b.x += nx * (best.pen + 0.006);
    b.y += ny * (best.pen + 0.006);
    const rel = (b.vx - (p.vx || 0)) * nx + b.vy * ny;
    if (rel < 0) {
      const rest = sh.part === 'head' ? C.COLL_HEAD_REST : C.COLL_REST;
      b.vx -= (1 + rest) * rel * nx;
      b.vy -= (1 + rest) * rel * ny;
    }
    const toward = (p.vx || 0) * nx;
    if (toward > 0) b.vx += nx * Math.min(2.4, toward * 0.5);
    if (sh.part === 'head' && ny > -0.2) b.vy += 1.5;
    b.vx = clamp(b.vx, -22, 22);
    b.vy = clamp(b.vy, -16, 17);
    touched |= (1 << best.i);
    lastBody = best.i;
    lastPvx = p.vx || 0;
    if (sh.part === 'head') { headHit = best.i; headX = b.x; headY = b.y; }
  }
  /* oxirgi kafolat: baribir ichida qolsa — to'p qisilib qolgan.
     Uni tanadan tepaga chiqaramiz va ochiq tomonga suramiz. */
  {
    let deep = null;
    let topMost = 0;
    for (let i = 0; i < players.length; i++) {
      const p = players[i];
      if (!p) continue;
      const shapes = playerShapes(p);
      for (let k = 0; k < shapes.length; k++) {
        const sh = shapes[k];
        const top = sh.kind === 'capsule' ? sh.y1 + sh.r : sh.y + sh.r;
        if (top > topMost) topMost = top;
        const mtv = shapeMTV(sh, b);
        if (!mtv) continue;
        if (!deep || mtv.pen > deep.pen) deep = { i: i, nx: mtv.nx, ny: mtv.ny, pen: mtv.pen };
        touched |= (1 << i);
      }
    }
    if (deep) {
      const mid = (players[0] && players[1]) ? (players[0].x + players[1].x) / 2 : 0;
      const away = b.x >= mid ? 1 : -1;
      b.y = Math.max(b.y, topMost + C.BALL_R + 0.03);
      b.vx = away * 3.0;
      b.vy = Math.max(b.vy, 5.4);
      popped = true;
    }
  }
  if (ev && touched) {
    if (headHit >= 0) ev.push({ e: 'head', s: headHit, x: headX, y: headY });
    if (popped) ev.push({ e: 'pop', x: b.x, y: b.y });
  }
  return touched ? { side: lastBody, head: headHit, popped: popped } : null;
}

/* debug uchun: shakllarni aylanalar bilan taqdim etish */
export function colliderCircles(p, out) {
  const o = out || [];
  o.length = 0;
  const shapes = playerShapes(p, []);
  for (let i = 0; i < shapes.length; i++) {
    const s = shapes[i];
    if (s.kind === 'capsule') {
      const n = 3;
      for (let k = 0; k < n; k++) {
        o.push({ part: s.part, x: s.x, y: s.y0 + (s.y1 - s.y0) * (k / (n - 1)), r: s.r });
      }
    } else o.push({ part: s.part, x: s.x, y: s.y, r: s.r });
  }
  return o;
}

/* tez to'p uchun kichik qadamlar soni (tunnel effektini yo'qotish) */
export function ballSubsteps(b, dt) {
  const sp = Math.hypot(b.vx || 0, b.vy || 0);
  const maxStep = 0.09;
  let n = Math.ceil((sp * dt) / maxStep);
  if (!(n > 1)) n = 1;
  if (n > 12) n = 12;
  return n;
}

export function createMatch(opts) {
  opts = opts || {};
  const time = opts.time || C.MATCH_TIME;
  return {
    tick: 0,
    time: time,
    golden: false,
    state: 'play',            // play | goal | end
    goalTimer: 0,
    goalSide: -1,
    score: [0, 0],
    super: [0, 0],
    players: [
      { x: -3.6, y: 0, vx: 0, vy: 0, facing: 1, onGround: true, kickCd: 0, speed: C.PLAYER_SPEED },
      { x: 3.6, y: 0, vx: 0, vy: 0, facing: -1, onGround: true, kickCd: 0, speed: C.PLAYER_SPEED }
    ],
    ball: { x: 0, y: 5.2, vx: 0, vy: 0 },
    winner: -1,
    events: []
  };
}

export function kickOff(m) {
  m.ball.x = 0; m.ball.y = 5.2; m.ball.vx = 0; m.ball.vy = 0;
  const p0 = m.players[0], p1 = m.players[1];
  p0.x = -3.6; p0.y = 0; p0.vx = 0; p0.vy = 0; p0.facing = 1; p0.onGround = true; p0.kickCd = 0;
  p1.x = 3.6; p1.y = 0; p1.vx = 0; p1.vy = 0; p1.facing = -1; p1.onGround = true; p1.kickCd = 0;
  m.state = 'play';
  m.goalTimer = 0;
  m.goalSide = -1;
}

/* bitta sobit qadam (1/120 s) */
export function stepMatch(m, inputs, opts) {
  const ev = m.events;
  ev.length = 0;
  if (m.state === 'end') return ev;

  const [i0, i1] = inputs || [EMPTY_INPUT, EMPTY_INPUT];

  if (m.state === 'goal') {
    m.goalTimer -= C.FIXED;
    if (m.goalTimer <= 0) {
      if (m.golden) { endMatch(m, ev); return ev; }
      kickOff(m);
      ev.push({ e: 'kickoff' });
    }
    return ev;
  }

  /* --- vaqt va super zarba --- */
  if (!m.golden) {
    m.time -= C.FIXED;
    m.super[0] = Math.min(C.SUPER_MAX, m.super[0] + C.FIXED * C.SUPER_RATE);
    m.super[1] = Math.min(C.SUPER_MAX, m.super[1] + C.FIXED * C.SUPER_RATE);
    if (m.time <= 0) {
      m.time = 0;
      if (m.score[0] === m.score[1]) {
        m.golden = true;
        ev.push({ e: 'golden' });
      } else { endMatch(m, ev); return ev; }
    }
  }

  const refs = (opts && opts.ref) || null;
  movePlayer(m, 0, inputs[0] || EMPTY_INPUT, ev, refs ? refs[0] : null);
  movePlayer(m, 1, inputs[1] || EMPTY_INPUT, ev, refs ? refs[1] : null);
  moveBall(m, ev);
  m.tick++;
  return ev;
}

function movePlayer(m, idx, inp, ev, ref) {
  const p = m.players[idx];
  const dt = C.FIXED;
  const dir = inp.dir > 0 ? 1 : inp.dir < 0 ? -1 : 0;

  if (dir !== 0) p.vx += (dir * p.speed - p.vx) * Math.min(1, 9 * dt);
  else p.vx = lerp(p.vx, 0, Math.min(1, 13 * dt));
  p.x = clamp(p.x + p.vx * dt, -C.FIELD_HALF + 0.9, C.FIELD_HALF - 0.9);

  if (!p.onGround) {
    p.vy -= C.GRAV_PLAYER * dt;
    p.y += p.vy * dt;
    if (p.y <= 0) {
      p.y = 0; p.vy = 0; p.onGround = true;
      ev.push({ e: 'land', s: idx, x: p.x });
    }
  }
  p.kickCd = Math.max(0, p.kickCd - dt);
  /* yugurish fazasi — animatsiya va kollayderlar bir xil bo'lishi uchun */
  p.phase = (p.phase || 0) + (7 + 6 * Math.min(1, Math.abs(p.vx) / 6)) * dt;

  if (inp.j) {
    if (p.onGround) {
      p.vy = 10.4; p.onGround = false;
      ev.push({ e: 'jump', s: idx });
    }
  }
  if (inp.k || inp.h) tryKick(m, idx, !!inp.h, ev, ref);
}

/* `ref` — klient ko'rgan to'p pozitsiyasi (kechikish kompensatsiyasi) */
export function tryKick(m, idx, high, ev, ref) {
  const p = m.players[idx];
  if (p.kickCd > 0) return false;
  const K = C.KICK;
  const range = (high ? K.highRange : K.range) + C.KICK_TOLERANCE;
  const inRange = (bx, by) => {
    const ky = p.y + (high ? 1.9 : 0.7);
    return Math.hypot(bx - p.x, by - ky) <= range;
  };
  if (!inRange(m.ball.x, m.ball.y) && !(ref && inRange(ref.x, ref.y))) return false;

  p.kickCd = high ? 0.85 : 0.55;
  const sup = m.super[idx] >= C.SUPER_MAX;
  const mult = sup ? C.SUPER_MULT : 1;
  m.ball.vx = p.facing * (high ? K.highPower : K.power) * mult;
  m.ball.vy = (high ? K.highLift : K.lift) * (sup ? 0.95 : 1);
  m.ball.y = Math.max(m.ball.y, C.BALL_R + 0.05);
  if (sup) m.super[idx] = 0;
  ev.push({
    e: 'kick', s: idx, high: !!high, sup: sup, x: m.ball.x, y: m.ball.y,
    vx: +m.ball.vx.toFixed(2), vy: +m.ball.vy.toFixed(2)
  });
  return true;
}

function moveBall(m, ev) {
  const b = m.ball;
  const n = ballSubsteps(b, C.FIXED);
  const h = C.FIXED / n;
  for (let i = 0; i < n; i++) {
    b.vy -= C.GRAV_BALL * h;
    b.vx *= (1 - C.BALL_DRAG * h);
    b.x += b.vx * h;
    b.y += b.vy * h;
    ballBounds(m, b, ev);
    resolveBallVsPlayers(b, m.players, ev, 'sim');
  }
}

/* maydon chegaralari, pol, to'sin, darvoza */
function ballBounds(m, b, ev) {
  if (b.y < C.BALL_R) {
    b.y = C.BALL_R;
    if (b.vy < 0) {
      if (Math.abs(b.vy) > 1.4) ev.push({ e: 'bounce', x: b.x, y: b.y });
      b.vy = -b.vy * 0.6;
      b.vx *= 0.92;
      if (Math.abs(b.vy) < 1.0) b.vy = 0;
    }
  }
  if (b.y > C.PLAY_TOP) { b.y = C.PLAY_TOP; b.vy = -Math.abs(b.vy) * 0.45; }

  const inMouth = b.y < C.GOAL_H - C.BALL_R * 0.3;
  if (b.x > C.FIELD_HALF) {
    if (inMouth) {
      if (m.state === 'play') scoreGoal(m, 0, ev);
      if (b.x > C.FIELD_HALF + C.GOAL_D * 0.8) { b.x = C.FIELD_HALF + C.GOAL_D * 0.8; b.vx = -Math.abs(b.vx) * 0.12; }
    } else {
      b.x = C.FIELD_HALF; b.vx = -Math.abs(b.vx) * 0.7;
      ev.push({ e: 'post' });
    }
  }
  if (b.x < -C.FIELD_HALF) {
    if (inMouth) {
      if (m.state === 'play') scoreGoal(m, 1, ev);
      if (b.x < -C.FIELD_HALF - C.GOAL_D * 0.8) { b.x = -C.FIELD_HALF - C.GOAL_D * 0.8; b.vx = Math.abs(b.vx) * 0.12; }
    } else {
      b.x = -C.FIELD_HALF; b.vx = Math.abs(b.vx) * 0.7;
      ev.push({ e: 'post' });
    }
  }
  /* to'sin */
  for (const gx of [C.FIELD_HALF, -C.FIELD_HALF]) {
    if (Math.abs(b.x - gx) < C.BALL_R + 0.16 && Math.abs(b.y - C.GOAL_H) < C.BALL_R + 0.16) {
      b.vy = -Math.abs(b.vy) * 0.55 - 1;
      b.vx *= 0.8;
      ev.push({ e: 'bar' });
    }
  }
}

function scoreGoal(m, side, ev) {
  m.score[side]++;
  m.state = 'goal';
  m.goalTimer = 2.1;
  m.goalSide = side;
  ev.push({ e: 'goal', s: side, score: [m.score[0], m.score[1]] });
}

function endMatch(m, ev) {
  m.state = 'end';
  m.winner = m.score[0] > m.score[1] ? 0 : m.score[1] > m.score[0] ? 1 : -1;
  ev.push({ e: 'end', score: [m.score[0], m.score[1]], winner: m.winner });
}

/* ------------------------------------------------------------------ bot AI
   Bot rejimida ham, serverda ham ishlatiladi. `mem` — bot xotirasi (obyekt). */
export function botInput(m, idx, diffKey, mem) {
  const d = C.DIFF[diffKey] || C.DIFF.medium;
  const p = m.players[idx];
  const b = m.ball;
  mem.think = (mem.think || 0) - C.FIXED;
  p.speed = d.speed;

  if (mem.think <= 0) {
    mem.think = d.react * (0.8 + Math.random() * 0.5);
    if (Math.random() < d.lazy) {
      mem.target = p.x;
      mem.want = EMPTY_INPUT;
    } else {
      const pred = b.x + b.vx * 0.2;
      mem.target = clamp(pred + 1.5, -C.FIELD_HALF + 1.0, C.FIELD_HALF - 1.0);
      const inp = { dir: 0, k: 0, h: 0, j: 0 };
      const ky = p.y + (b.y > 2.2 ? 1.9 : 0.7);
      const dist = Math.hypot(b.x - p.x, b.y - ky);
      if (dist < (b.y > 2.2 ? C.KICK.highRange : C.KICK.range) && b.x < p.x + 1.2 && p.kickCd <= 0) {
        if (Math.random() < 0.55 + d.jump * 0.35) {
          if (b.y > 1.9) inp.h = 1; else inp.k = 1;
        }
      }
      if (b.y > 2.6 && b.y < 5.4 && Math.abs(b.x - p.x) < 2.2 && p.onGround && Math.random() < d.jump * 0.5) inp.j = 1;
      mem.want = inp;
    }
  }

  const diff = (mem.target || p.x) - p.x;
  const dir = Math.abs(diff) > 0.2 ? (diff > 0 ? 1 : -1) : 0;
  const w = mem.want || EMPTY_INPUT;
  /* bir martalik buyruqlar faqat bir qadamda yuboriladi */
  const out = { dir: dir, k: w.k, h: w.h, j: w.j };
  mem.want = { dir: 0, k: 0, h: 0, j: 0 };
  return out;
}

/* ------------------------------------------------------------------ snapshot */
export function snapshot(m) {
  return {
    t: m.tick,
    x: m.time,
    g: m.golden ? 1 : 0,
    s: m.state,
    gt: +m.goalTimer.toFixed(3),
    sc: [m.score[0], m.score[1]],
    su: [+m.super[0].toFixed(1), +m.super[1].toFixed(1)],
    b: [+m.ball.x.toFixed(3), +m.ball.y.toFixed(3), +m.ball.vx.toFixed(2), +m.ball.vy.toFixed(2)],
    p: m.players.map((p) => [+p.x.toFixed(3), +p.y.toFixed(3), +p.vx.toFixed(2), +p.vy.toFixed(2), p.onGround ? 1 : 0])
  };
}

export function applySnapshot(m, s) {
  m.tick = s.t;
  m.time = s.x;
  m.golden = !!s.g;
  m.state = s.s;
  m.goalTimer = s.gt;
  m.score[0] = s.sc[0]; m.score[1] = s.sc[1];
  m.super[0] = s.su[0]; m.super[1] = s.su[1];
  m.ball.x = s.b[0]; m.ball.y = s.b[1]; m.ball.vx = s.b[2]; m.ball.vy = s.b[3];
  for (let i = 0; i < 2; i++) {
    const p = m.players[i], q = s.p[i];
    p.x = q[0]; p.y = q[1]; p.vx = q[2]; p.vy = q[3]; p.onGround = !!q[4];
  }
}
