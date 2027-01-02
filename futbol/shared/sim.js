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
export function stepMatch(m, inputs) {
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

  movePlayer(m, 0, inputs[0] || EMPTY_INPUT, ev);
  movePlayer(m, 1, inputs[1] || EMPTY_INPUT, ev);
  moveBall(m, ev);
  m.tick++;
  return ev;
}

function movePlayer(m, idx, inp, ev) {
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

  if (inp.j) {
    if (p.onGround) {
      p.vy = 10.4; p.onGround = false;
      ev.push({ e: 'jump', s: idx });
    }
  }
  if (inp.k || inp.h) tryKick(m, idx, !!inp.h, ev);
}

export function tryKick(m, idx, high, ev) {
  const p = m.players[idx];
  if (p.kickCd > 0) return false;
  const K = C.KICK;
  const ky = p.y + (high ? 1.9 : 0.7);
  const dist = Math.hypot(m.ball.x - p.x, m.ball.y - ky);
  if (dist > (high ? K.highRange : K.range)) return false;

  p.kickCd = high ? 0.85 : 0.55;
  const sup = m.super[idx] >= C.SUPER_MAX;
  const mult = sup ? C.SUPER_MULT : 1;
  m.ball.vx = p.facing * (high ? K.highPower : K.power) * mult;
  m.ball.vy = (high ? K.highLift : K.lift) * (sup ? 0.95 : 1);
  m.ball.y = Math.max(m.ball.y, C.BALL_R + 0.05);
  if (sup) m.super[idx] = 0;
  ev.push({ e: 'kick', s: idx, high: !!high, sup: sup, x: m.ball.x, y: m.ball.y });
  return true;
}

function moveBall(m, ev) {
  const b = m.ball;
  const dt = C.FIXED;
  b.vy -= C.GRAV_BALL * dt;
  b.vx *= (1 - C.BALL_DRAG * dt);
  b.x += b.vx * dt;
  b.y += b.vy * dt;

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

  /* bosh bilan to'qnashuv */
  for (let i = 0; i < 2; i++) {
    const p = m.players[i];
    const hx = p.x + p.facing * 0.1;
    const hy = p.y + C.HIP_Y + 0.52 + C.HEAD_R * 0.92;
    const dx = b.x - hx, dy = b.y - hy;
    const d = Math.hypot(dx, dy);
    const minD = C.HEAD_R + C.BALL_R * 0.9;
    if (d < minD && d > 0.001) {
      const nx = dx / d, ny = dy / d;
      b.x += nx * (minD - d + 0.02);
      b.y += ny * (minD - d + 0.02);
      const rel = b.vx * nx + b.vy * ny;
      if (rel < 0) { b.vx -= 1.65 * rel * nx; b.vy -= 1.65 * rel * ny; }
      b.vx += nx * 3.0 + p.vx * 0.45;
      b.vy += Math.max(0.5, ny * 2.8);
      b.vx = clamp(b.vx, -22, 22);
      b.vy = clamp(b.vy, -16, 17);
      ev.push({ e: 'head', s: i, x: b.x, y: b.y });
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
