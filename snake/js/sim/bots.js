// Bot miyasi: ovqat izlaydi, devor va boshqa ilonlardan qochadi. Serverda ham ishlatsa bo‘ladi.
import { radiusOf } from './world.js';

const TAU = Math.PI * 2;

export function thinkBot(world, s, dt) {
  if (!s.alive) return;
  s.brainT = (s.brainT || 0) - dt;
  if (s.brainT > 0) return;
  s.brainT = 0.12 + world.rnd() * 0.08;
  const R = world.cfg.R, r = radiusOf(s.len);

  // 1) maqsad: eng "foydali" ovqat (yaqin va katta)
  let goal = s.goal && world.food.includes(s.goal) ? s.goal : null;
  if (!goal || world.rnd() < 0.15) {
    let best = -Infinity;
    for (const f of world.food) {
      const dx = f.x - s.x, dz = f.z - s.z, d2 = dx * dx + dz * dz;
      if (d2 > 900) continue;
      const sc = f.v * 6 - Math.sqrt(d2);
      if (sc > best) { best = sc; goal = f; }
    }
    s.goal = goal;
  }
  let want = goal ? Math.atan2(goal.z - s.z, goal.x - s.x) : s.a + (world.rnd() - 0.5) * 0.8;
  if (Math.hypot(s.x, s.z) > R * 0.82) want = Math.atan2(-s.z, -s.x);   // markazga qaytish

  // 2) xavfni baholash: 9 ta yo‘nalish × 3 masofa
  let bestA = want, bestCost = Infinity;
  for (let k = -4; k <= 4; k++) {
    const a = s.a + k * 0.42;
    let danger = 0;
    for (const dist of [1.6, 3.2, 5.2]) {
      const px = s.x + Math.cos(a) * dist, pz = s.z + Math.sin(a) * dist;
      if (Math.hypot(px, pz) > R - 2.5) danger += 6 / dist;
      if (world.query(px, pz, r + 0.7, s.id, () => true)) danger += 10 / dist;
    }
    let diff = Math.abs(((want - a) % TAU + TAU + Math.PI) % TAU - Math.PI);
    const cost = danger * 10 + diff;
    if (cost < bestCost) { bestCost = cost; bestA = a; }
  }
  s.ta = bestA;
  // 3) tezlanish: maqsad yaqin va katta bo‘lsa, ba’zan
  s.boost = s.len > 26 && bestCost < 1 && goal && goal.v >= 3 && world.rnd() < 0.5;
}
