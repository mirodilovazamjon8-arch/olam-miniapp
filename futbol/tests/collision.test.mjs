/* To'qnashuv sinovi: to'p hech qachon tana kollayderlari ichida qolmasligi kerak */
import { createMatch, stepMatch, colliderCircles, C } from '../shared/sim.js';

const E = 0.03;
function overlap(m) {
  let worst = null;
  for (let i = 0; i < m.players.length; i++) {
    const p = m.players[i];
    const cs = colliderCircles(p);
    for (const c of cs) {
      const d = Math.hypot(m.ball.x - c.x, m.ball.y - c.y);
      const need = c.r + C.BALL_R;
      const pen = need - d;
      if (pen > E && (!worst || pen > worst.pen)) worst = { pen, i, part: c.part, ball: [+m.ball.x.toFixed(2), +m.ball.y.toFixed(2)], px: +p.x.toFixed(2) };
    }
  }
  return worst;
}

function run(name, setup, inputFn, steps = 600) {
  const m = createMatch({});
  m.state = 'play';
  setup(m);
  let worst = null, hits = 0;
  for (let s = 0; s < steps; s++) {
    const ev = stepMatch(m, inputFn(m, s));
    if (ev.some(e => e.e === 'kick' || e.e === 'head' || e.e === 'pop')) hits++;
    const o = overlap(m);
    if (o && (!worst || o.pen > worst.pen)) worst = o;
  }
  console.log(
    (worst ? 'X ' : 'OK ') + name.padEnd(34),
    'eng katta kirish:', worst ? worst.pen.toFixed(3) + ' (' + worst.part + ', to\'p ' + worst.ball + ')' : '0',
    '| teginish:', hits
  );
  return !worst;
}

const noIn = () => [{ dir: 0, k: 0, h: 0, j: 0 }, { dir: 0, k: 0, h: 0, j: 0 }];
let pass = 0, total = 0;
const t = (...a) => { total++; if (run(...a)) pass++; };

/* 1. yugurib kelib to'pga urilish */
t('yugurib to\'pga urilish', (m) => { m.ball.x = 2; m.ball.y = 0.5; m.players[0].x = -1; },
  (m) => [{ dir: 1, k: 0, h: 0, j: 0 }, { dir: 0, k: 0, h: 0, j: 0 }]);

/* 2. sakrab to'p ustiga tushish */
t('sakrab tushish', (m) => { m.ball.x = 30, m.players[0].x = 0; m.players[0].y = 2.2; m.players[0].vy = -3; m.players[0].onGround = false; },
  (m, s) => [{ dir: 0, k: 0, h: 0, j: 0 }, { dir: 0, k: 0, h: 0, j: 0 }], 300);

/* 3. tepish (oldinga va baland) */
t('tepish (past/baland)', (m) => { m.ball.x = -2.2; m.ball.y = 0.5; m.players[0].x = -3.6; },
  (m, s) => [{ dir: 0, k: s < 3 ? 1 : 0, h: s > 200 && s < 204 ? 1 : 0, j: 0 }, { dir: 0, k: 0, h: 0, j: 0 }], 500);

/* 4. tez to'p kishi ustiga uchib kelishi (tunnel) */
t('tez to\'p (22 m/s) odamga', (m) => { m.ball.x = -8; m.ball.y = 2.2; m.ball.vx = 22; m.ball.vy = 4; m.players[1].x = 4; },
  noIn, 400);

/* 5. ikki o'yinchi orasida qisilish */
t('ikki o\'yinchi orasida qisilish', (m) => {
  m.players[0].x = -0.5; m.players[1].x = 0.5; m.ball.x = 0; m.ball.y = 0.5;
}, noIn, 300);

/* 6. to'pni devorga qisish */
t('devorga qisish', (m) => { m.players[0].x = 9.5; m.ball.x = 10.2; m.ball.y = 0.5; }, () => [{ dir: 1, k: 0, h: 0, j: 0 }, { dir: 0, k: 0, h: 0, j: 0 }], 400);

/* 7. darvoza oldida */
t('darvoza oldida', (m) => { m.players[1].x = 9.6; m.ball.x = 10.4; m.ball.y = 1.2; m.ball.vx = 6; }, noIn, 300);

/* 8. tasodifiy o'yin (2 daqiqa) */
t('tasodifiy o\'yin 60 s', (m) => { m.ball.x = 0; m.ball.y = 0.5; }, (m, s) => {
  const r = (n) => Math.floor(((Math.sin(s * 12.9898 + n) * 43758.5453) % 1 + 1) % 1 * 3) - 1;
  const a = { dir: r(1), k: s % 47 === 0 ? 1 : 0, h: s % 89 === 0 ? 1 : 0, j: s % 131 === 0 ? 1 : 0 };
  const b = { dir: r(7), k: s % 53 === 0 ? 1 : 0, h: s % 97 === 0 ? 1 : 0, j: s % 151 === 0 ? 1 : 0 };
  return [a, b];
}, 7200);

console.log('\nNatija:', pass + '/' + total, 'test o\'tdi');
process.exit(pass === total ? 0 : 1);
