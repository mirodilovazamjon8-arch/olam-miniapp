/* Kechikish kompensatsiyasi: klient kechikkan holatda bosgan tepish serverda qabul qilinishi */
import { createMatch, stepMatch, tryKick, C } from '../shared/sim.js';

function setup() {
  const m = createMatch({}); m.state = 'play';
  m.players[0].x = -3.0; m.players[0].facing = 1;
  m.ball.x = -1.0; m.ball.y = 0.5; m.ball.vx = 8.0; m.ball.vy = 0;   // to'p uzoqlashmoqda
  return m;
}
const N = 0;
const E = [{ dir: 0, k: 0, h: 0, j: 0 }, { dir: 0, k: 0, h: 0, j: 0 }];

/* 1) kechikishsiz: klient hozirgi holatni ko'radi */
{
  const m = setup();
  const refAtPress = { x: m.ball.x, y: m.ball.y };
  const r = tryKick(m, 0, false, [], refAtPress);
  console.log('kechikish 0 ms  → qabul:', r, '| to\'p vx', m.ball.vx.toFixed(2));
}
/* 2) 200 ms kechikish: klient 200 ms oldingi to'pni ko'rgan, keyin 200 ms o'tgan */
for (const lag of [100, 200]) {
  const m = setup();
  const refAtPress = { x: m.ball.x, y: m.ball.y };
  const steps = Math.round((lag / 1000) / C.FIXED);
  for (let i = 0; i < steps; i++) stepMatch(m, E);      // klientning kechikishi
  const dNow = Math.hypot(m.ball.x - m.players[0].x, m.ball.y - (m.players[0].y + 0.7));
  const m2 = setup();
  for (let i = 0; i < steps; i++) stepMatch(m2, E);
  const rNo = tryKick(m, 0, false, [], null);
  const rLag = tryKick(m2, 0, false, [], refAtPress);
  console.log(`kechikish ${lag} ms → to'p masofasi ${dNow.toFixed(2)} (range ${(C.KICK.range + C.KICK_TOLERANCE).toFixed(1)})`,
    '| kompensatsiyasiz:', rNo, '| kompensatsiya bilan:', rLag);
}
/* 3) haqiqatan uzoqdagi to'p — kompensatsiya ham qabul qilmasligi kerak */
{
  const m = setup();
  m.ball.x = 8; m.ball.vx = 0;
  const r = tryKick(m, 0, false, [], { x: 8, y: 0.5 });
  console.log('haqiqatan uzoq to\'p → qabul:', r, '(false bo\'lishi kerak)');
}
