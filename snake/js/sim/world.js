// Olam SNAKE — avtoritativ simulyatsiya. DOM/Three.js ishlatmaydi:
// xuddi shu fayl keyinchalik multiplayer serverda (Node / Cloudflare Durable Object) ishlaydi.
import { mulberry32 } from './rng.js';

export const SIM = {
  R: 72,               // arena radiusi
  TICK: 1 / 30,        // qat'iy qadam (sekund)
  START_LEN: 12,       // boshlang‘ich segmentlar
  SPACING: 0.5,        // segmentlar orasidagi masofa
  SPEED: 7.5,
  BOOST_SPEED: 13.5,
  BOOST_COST: 3.2,     // tezlanishda sekundiga yo‘qotiladigan uzunlik
  MIN_BOOST_LEN: 14,
  TURN: 4.4,           // rad/s
  FOOD: 280,           // tabiiy ovqat soni
  FOOD_CAP: 950,
  GROW: 0.6,           // ovqat qiymati 1 → +0.6 uzunlik
  SPAWN_SHIELD: 2.2,   // paydo bo‘lgandan keyin himoya (s)
  CELL: 4              // fazoviy to‘r katakchasi
};

const TAU = Math.PI * 2;
const wrap = a => { a %= TAU; if (a > Math.PI) a -= TAU; if (a < -Math.PI) a += TAU; return a; };
export const radiusOf = len => 0.42 + Math.min(0.95, Math.max(0, len - SIM.START_LEN) * 0.0055);
export const scoreOf = s => Math.max(0, Math.floor((s.len - SIM.START_LEN) * 10));

export class World {
  constructor(seed = 1, opts = {}) {
    this.cfg = { ...SIM, ...opts };
    this.rnd = mulberry32(seed);
    this.snakes = new Map();
    this.food = [];
    this.nextId = 1; this.foodId = 1;
    this.time = 0; this.tick = 0;
    this.events = [];
    this.grid = new Map();
    for (let i = 0; i < this.cfg.FOOD; i++) this.spawnFood();
  }

  randPoint(maxR) { const a = this.rnd() * TAU, r = Math.sqrt(this.rnd()) * maxR; return [Math.cos(a) * r, Math.sin(a) * r]; }

  spawnFood(x, z, v = 1, c, drop = false) {
    if (x === undefined) [x, z] = this.randPoint(this.cfg.R - 2.5);
    if (this.food.length >= this.cfg.FOOD_CAP) {               // eng eski tushgan ovqatni olib tashlaymiz
      const i = this.food.findIndex(f => f.drop);
      if (i >= 0) this.food.splice(i, 1); else return null;
    }
    const f = { id: this.foodId++, x, z, v, c: c ?? (this.rnd() * 6 | 0), drop, ph: this.rnd() * TAU };
    this.food.push(f);
    return f;
  }

  minDistToSnakes(x, z) {
    let m = Infinity;
    for (const s of this.snakes.values()) if (s.alive) for (let i = 0; i < s.segs.length; i += 3) {
      const d = Math.hypot(s.segs[i][0] - x, s.segs[i][1] - z); if (d < m) m = d;
    }
    return m;
  }

  addSnake({ name = 'O‘yinchi', skin = 0, bot = false, id, len, shield, magnet = 0, acc = 'none' } = {}) {
    const sid = id ?? this.nextId++;
    let best = null;
    for (let k = 0; k < 14; k++) {
      const p = this.randPoint(this.cfg.R * 0.72);
      const d = this.minDistToSnakes(p[0], p[1]);
      if (!best || d > best.d) best = { p, d };
    }
    const a = Math.atan2(-best.p[1], -best.p[0]) + (this.rnd() - 0.5);   // markazga qarab
    const s = {
      id: sid, name, skin, bot, alive: true,
      x: best.p[0], z: best.p[1], a, ta: a, boost: false, boosting: false,
      len: len ?? this.cfg.START_LEN, segs: [], kills: 0, born: this.time, deadAt: 0,
      shield: shield ?? this.cfg.SPAWN_SHIELD, dropT: 0, best: len ?? this.cfg.START_LEN, magnet, acc
    };
    for (let i = 0; i < Math.floor(s.len); i++) s.segs.push([s.x - Math.cos(a) * i * this.cfg.SPACING, s.z - Math.sin(a) * i * this.cfg.SPACING]);
    this.snakes.set(sid, s);
    this.events.push({ t: 'spawn', id: sid });
    return s;
  }

  removeSnake(id) { this.snakes.delete(id); }

  // Kiritish: burchak (radian, dunyo koordinatasi) va tezlanish
  setInput(id, angle, boost) {
    const s = this.snakes.get(id); if (!s || !s.alive) return;
    if (Number.isFinite(angle)) s.ta = angle;
    s.boost = !!boost;
  }

  buildGrid() {
    const g = this.grid; g.clear();
    const C = this.cfg.CELL;
    for (const s of this.snakes.values()) {
      if (!s.alive) continue;
      const r = radiusOf(s.len);
      for (let i = 0; i < s.segs.length; i++) {
        const p = s.segs[i];
        const k = ((p[0] / C + 1000) | 0) * 4096 + ((p[1] / C + 1000) | 0);
        let cell = g.get(k); if (!cell) g.set(k, cell = []);
        cell.push(s.id, i, p[0], p[1], r);
      }
    }
  }

  // (x,z) nuqtasi atrofida boshqa ilon segmenti bormi? (botlar va to‘qnashuv uchun)
  query(x, z, rad, ignoreId, fn) {
    const C = this.cfg.CELL;
    const cx = (x / C + 1000) | 0, cz = (z / C + 1000) | 0;
    for (let ix = cx - 1; ix <= cx + 1; ix++) for (let iz = cz - 1; iz <= cz + 1; iz++) {
      const cell = this.grid.get(ix * 4096 + iz); if (!cell) continue;
      for (let j = 0; j < cell.length; j += 5) {
        if (cell[j] === ignoreId) continue;
        const dx = cell[j + 2] - x, dz = cell[j + 3] - z, rr = rad + cell[j + 4];
        if (dx * dx + dz * dz < rr * rr && fn(cell[j], cell[j + 1]) === true) return true;
      }
    }
    return false;
  }

  kill(s, byId) {
    if (!s.alive) return;
    s.alive = false; s.deadAt = this.time; s.boost = false; s.boosting = false;
    const killer = byId != null ? this.snakes.get(byId) : null;
    if (killer && killer.alive) killer.kills++;
    // jasad ovqatga aylanadi (massasining ~70%)
    const n = s.segs.length, total = (s.len - 4) * 0.7 / this.cfg.GROW;
    const step = 2, cnt = Math.max(1, Math.floor(n / step)), v = Math.max(1, Math.round(total / cnt));
    for (let i = 0; i < n; i += step) {
      const p = s.segs[i];
      this.spawnFood(p[0] + (this.rnd() - 0.5) * 0.9, p[1] + (this.rnd() - 0.5) * 0.9, Math.min(v, 6), s.skin % 6, true);
    }
    this.events.push({ t: 'death', id: s.id, by: killer ? killer.id : null, len: s.len, kills: s.kills });
  }

  step(dt = this.cfg.TICK) {
    const c = this.cfg;
    this.time += dt; this.tick++;
    for (const s of this.snakes.values()) {
      if (!s.alive) continue;
      if (s.shield > 0) s.shield -= dt;
      const turn = c.TURN / (1 + (s.len - c.START_LEN) * 0.0025);
      const d = wrap(s.ta - s.a);
      s.a = wrap(s.a + Math.max(-turn * dt, Math.min(turn * dt, d)));
      s.boosting = s.boost && s.len > c.MIN_BOOST_LEN;
      const sp = s.boosting ? c.BOOST_SPEED : c.SPEED;
      if (s.boosting) {
        s.len -= c.BOOST_COST * dt;
        s.dropT += dt;
        if (s.dropT > 0.2) { s.dropT = 0; const t = s.segs[s.segs.length - 1]; this.spawnFood(t[0], t[1], 1, s.skin % 6, true); }
      }
      s.x += Math.cos(s.a) * sp * dt; s.z += Math.sin(s.a) * sp * dt;
      const segs = s.segs;
      segs[0][0] = s.x; segs[0][1] = s.z;
      for (let i = 1; i < segs.length; i++) {
        const p = segs[i], q = segs[i - 1];
        const dx = p[0] - q[0], dz = p[1] - q[1], dd = Math.hypot(dx, dz);
        if (dd > c.SPACING) { const k = c.SPACING / dd; p[0] = q[0] + dx * k; p[1] = q[1] + dz * k; }
      }
      const target = Math.max(4, Math.floor(s.len));
      while (segs.length < target) { const t = segs[segs.length - 1]; segs.push([t[0], t[1]]); }
      while (segs.length > target) segs.pop();
      if (s.len > s.best) s.best = s.len;
    }

    // ovqat yeyish
    for (const s of this.snakes.values()) {
      if (!s.alive) continue;
      const r = radiusOf(s.len) + 0.55 + (s.magnet || 0), r2 = r * r;
      for (let i = this.food.length - 1; i >= 0; i--) {
        const f = this.food[i], dx = f.x - s.x, dz = f.z - s.z;
        if (dx * dx + dz * dz < r2) {
          s.len += f.v * c.GROW;
          this.events.push({ t: 'eat', id: s.id, v: f.v, x: f.x, z: f.z, c: f.c });
          this.food[i] = this.food[this.food.length - 1]; this.food.pop();
        }
      }
    }
    let natural = 0; for (const f of this.food) if (!f.drop) natural++;
    for (let k = 0; k < 4 && natural < c.FOOD; k++, natural++) this.spawnFood();

    // to‘qnashuvlar
    this.buildGrid();
    for (const s of this.snakes.values()) {
      if (!s.alive) continue;
      if (Math.hypot(s.x, s.z) > c.R - radiusOf(s.len) * 0.6) { this.kill(s, null); continue; }
      if (s.shield > 0) continue;
      let by = null;
      const hit = this.query(s.x, s.z, radiusOf(s.len) * 0.9, s.id, (oid) => {
        const o = this.snakes.get(oid);
        if (!o || !o.alive || o.shield > 0) return false;
        by = oid; return true;
      });
      if (hit) this.kill(s, by);
    }
  }

  drainEvents() { const e = this.events; this.events = []; return e; }

  leaderboard(n = 5) {
    return [...this.snakes.values()].filter(s => s.alive).sort((a, b) => b.len - a.len).slice(0, n);
  }
  rankOf(id) {
    const arr = [...this.snakes.values()].filter(s => s.alive).sort((a, b) => b.len - a.len);
    return { rank: arr.findIndex(s => s.id === id) + 1, total: arr.length };
  }
}
