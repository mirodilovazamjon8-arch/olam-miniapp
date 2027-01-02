/* O'yin sifati: bot vs bot 60 s — pop/teleport statistikasi */
import { createMatch, stepMatch, botInput, C } from '../shared/sim.js';
const m = createMatch({}); m.state = 'play';
const memA = {}, memB = {};
let pops = 0, heads = 0, kicks = 0, goals = 0, maxDy = 0, maxDx = 0;
let prev = { x: m.ball.x, y: m.ball.y };
for (let s = 0; s < 7200; s++) {
  const ia = botInput(m, 0, 'hard', memA);
  const ib = botInput(m, 1, 'hard', memB);
  const ev = stepMatch(m, [ia, ib]);
  for (const e of ev) {
    if (e.e === 'pop') pops++;
    if (e.e === 'head') heads++;
    if (e.e === 'kick') kicks++;
    if (e.e === 'goal') goals++;
  }
  maxDy = Math.max(maxDy, Math.abs(m.ball.y - prev.y));
  maxDx = Math.max(maxDx, Math.abs(m.ball.x - prev.x));
  prev = { x: m.ball.x, y: m.ball.y };
}
console.log('60 s bot-vs-bot: tepish', kicks, '| bosh', heads, '| pop', pops, '| gol', goals,
  '| maks dy/qadam', maxDy.toFixed(2), '| maks dx/qadam', maxDx.toFixed(2));
console.log('hisob', JSON.stringify(m.score), 'holat', m.state, 'to\'p', JSON.stringify(m.ball));
