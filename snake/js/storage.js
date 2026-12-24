// O‘yinchi ma'lumotlari. localStorage + Telegram CloudStorage (Telegram ichida qurilmalar orasida saqlanadi).
// Keyinchalik ma'lumotlar bazasi: Store.sync() → serverdagi API (ARCHITECTURE.md).
import { STORE_KEY } from './config.js';

const DEFAULTS = {
  v: 2, updatedAt: 0,
  coins: 150, xp: 0,
  owned: [0], skin: 0,
  accOwned: ['none'], acc: 'none',
  boosters: { magnet: 1, shield: 1, start: 0, coin2: 0 },   // yangi o‘yinchiga sovg‘a
  active: [],
  name: '',
  best: 0, bestKills: 0, bestLen: 12,
  games: 0, totalScore: 0, totalKills: 0, totalEaten: 0,
  history: [],                 // oxirgi 10 o‘yin
  daily: { day: '', missions: [], bonus: false },
  streak: { last: '', count: 0 },
  gift: '', promo: [],
  tours: {},                   // { daily: { p, best, att } }
  challenges: [],              // { code, from, target, my, win, at }
  settings: { sound: true, vibro: true, quality: 'auto', camera: 'near', control: 'joystick', hand: 'right' }
};

const tg = window.Telegram?.WebApp;
const cloud = tg?.CloudStorage && tg.isVersionAtLeast?.('6.9') ? tg.CloudStorage : null;
let data = normalize(read());
let cloudT = 0;

function read() { try { return JSON.parse(localStorage.getItem(STORE_KEY) || 'null'); } catch { return null; } }
function normalize(raw) {
  const d = structuredClone(DEFAULTS);
  if (!raw || typeof raw !== 'object') return d;
  for (const k of Object.keys(DEFAULTS)) if (raw[k] !== undefined) d[k] = raw[k];
  d.settings = { ...DEFAULTS.settings, ...(raw.settings || {}) };
  d.boosters = { ...DEFAULTS.boosters, ...(raw.boosters || {}) };
  if (!d.accOwned.includes('none')) d.accOwned.unshift('none');
  return d;
}
function save() {
  data.updatedAt = Date.now();
  const json = JSON.stringify(data);
  try { localStorage.setItem(STORE_KEY, json); } catch {}
  if (cloud) {
    clearTimeout(cloudT);
    cloudT = setTimeout(() => {
      let j = json;
      if (j.length > 4000) { data.history = data.history.slice(0, 4); data.challenges = data.challenges.slice(0, 4); j = JSON.stringify(data); }
      try { cloud.setItem(STORE_KEY, j, () => {}); } catch {}
    }, 800);
  }
}

export const Store = {
  get: () => data,
  save,
  set(patch) { Object.assign(data, patch); save(); },
  setting(k, v) { data.settings[k] = v; save(); },
  spend(n) { if (data.coins < n) return false; data.coins -= n; save(); return true; },
  addCoins(n) { data.coins += n; save(); },
  buy(skin, price) {
    if (data.owned.includes(skin)) return true;
    if (data.coins < price) return false;
    data.coins -= price; data.owned.push(skin); data.skin = skin; save(); return true;
  },
  buyAcc(id, price) {
    if (data.accOwned.includes(id)) return true;
    if (data.coins < price) return false;
    data.coins -= price; data.accOwned.push(id); data.acc = id; save(); return true;
  },
  buyBooster(id, price) {
    if (data.coins < price) return false;
    data.coins -= price; data.boosters[id] = (data.boosters[id] || 0) + 1; save(); return true;
  },
  toggleBooster(id) {
    const i = data.active.indexOf(id);
    if (i >= 0) data.active.splice(i, 1); else if ((data.boosters[id] || 0) > 0) data.active.push(id);
    save();
  },
  // O‘yin boshida faol kuchaytirgichlarni sarflaydi
  consumeActive() {
    const used = [];
    for (const id of data.active) if ((data.boosters[id] || 0) > 0) { data.boosters[id]--; used.push(id); }
    data.active = data.active.filter(id => data.boosters[id] > 0);
    save(); return used;
  },
  recordGame({ score, kills, rank, coins, xp, len, eaten }) {
    const isBest = score > data.best;
    data.games++; data.totalScore += score; data.totalKills += kills; data.totalEaten += eaten || 0;
    data.coins += coins; data.xp += xp;
    if (isBest) data.best = score;
    if (kills > data.bestKills) data.bestKills = kills;
    if (len > data.bestLen) data.bestLen = Math.floor(len);
    data.history.unshift({ score, kills, rank, at: Date.now() });
    data.history = data.history.slice(0, 10);
    save();
    return isBest;
  },
  reset() { const s = data.settings; data = structuredClone(DEFAULTS); data.settings = s; save(); },
  // Telegram bulutidan yuklash (yangiroq bo‘lsa). 2.5 s dan oshsa — mahalliy ma'lumot bilan davom.
  async init() {
    if (!cloud) return false;
    const val = await new Promise(res => {
      const t = setTimeout(() => res(null), 2500);
      try { cloud.getItem(STORE_KEY, (err, v) => { clearTimeout(t); res(err ? null : v); }); } catch { clearTimeout(t); res(null); }
    });
    if (!val) { save(); return false; }
    try {
      const remote = JSON.parse(val);
      if ((remote.updatedAt || 0) > (data.updatedAt || 0)) { data = normalize(remote); try { localStorage.setItem(STORE_KEY, JSON.stringify(data)); } catch {} return true; }
      save();
    } catch {}
    return false;
  }
};
