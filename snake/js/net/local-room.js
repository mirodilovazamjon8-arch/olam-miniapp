// LocalRoom — o‘yin xonasi qurilmaning o‘zida (botlar bilan).
// WsRoom (net/ws-room.js) bilan bir xil interfeysga ega: UI qaysi biri ishlayotganini bilmaydi.
//   room.join() / room.setInput(angle, boost) / room.update(dt) / room.view / room.meId
//   room.on('eat'|'death'|'spawn', fn) / room.leaderboard(n) / room.rank() / room.leave()
import { World, SIM } from '../sim/world.js';
import { thinkBot } from '../sim/bots.js';
import { BOT_NAMES, SKINS, MODES, ACCESSORIES } from '../config.js';

export class LocalRoom {
  constructor({ mode = 'arena', name = 'O‘yinchi', skin = 0, acc = 'none', seed } = {}) {
    this.mode = mode;
    const m = MODES[mode] || MODES.arena;
    this.world = new World(seed ?? ((Math.random() * 1e9) | 0), { FOOD: m.food });
    this.meId = null;
    this.player = { name, skin, acc };
    this.seed = seed;
    this.botCount = m.bots;
    this.handlers = {};
    this.acc = 0;
    this.respawnQueue = [];
    this.usedNames = new Set();
    for (let i = 0; i < this.botCount; i++) this.addBot();
  }
  get view() { return this.world; }
  on(ev, fn) { (this.handlers[ev] ||= []).push(fn); return this; }
  emit(ev, data) { (this.handlers[ev] || []).forEach(f => f(data)); }

  addBot() {
    const free = BOT_NAMES.filter(n => !this.usedNames.has(n));
    const name = free.length ? free[(this.world.rnd() * free.length) | 0] : 'Bot';
    this.usedNames.add(name);
    const acc = this.world.rnd() < 0.35 ? ACCESSORIES[1 + ((this.world.rnd() * (ACCESSORIES.length - 1)) | 0)].id : 'none';
    const s = this.world.addSnake({ name, skin: (this.world.rnd() * SKINS.length) | 0, bot: true, acc });
    // ba’zi botlar biroz kattaroq boshlaydi — arena jonliroq ko‘rinadi
    s.len += this.world.rnd() * 30;
    return s;
  }

  // opts: { len, shield, magnet } — kuchaytirgichlar
  join(opts = {}) {
    if (this.meId != null) this.world.removeSnake(this.meId);
    const s = this.world.addSnake({ name: this.player.name, skin: this.player.skin, acc: this.player.acc, ...opts });
    this.meId = s.id;
    return s;
  }
  me() { return this.meId != null ? this.world.snakes.get(this.meId) : null; }
  setInput(angle, boost) { if (this.meId != null) this.world.setInput(this.meId, angle, boost); }

  update(dt) {
    this.acc += Math.min(dt, 0.25);
    const T = SIM.TICK;
    while (this.acc >= T) {
      this.acc -= T;
      for (const s of this.world.snakes.values()) if (s.bot) thinkBot(this.world, s, T);
      this.world.step(T);
      for (const e of this.world.drainEvents()) {
        if (e.t === 'death') {
          const s = this.world.snakes.get(e.id);
          if (s && s.bot) { this.usedNames.delete(s.name); this.respawnQueue.push({ id: e.id, at: this.world.time + 2.5 }); }
        }
        this.emit(e.t, e);
      }
      // o‘lgan botlar o‘rniga yangilari
      for (let i = this.respawnQueue.length - 1; i >= 0; i--) {
        const q = this.respawnQueue[i];
        if (this.world.time >= q.at) { this.world.removeSnake(q.id); this.addBot(); this.respawnQueue.splice(i, 1); }
      }
    }
  }
  leaderboard(n = 5) { return this.world.leaderboard(n); }
  rank() { return this.world.rankOf(this.meId); }
  leave() { this.handlers = {}; }
}
