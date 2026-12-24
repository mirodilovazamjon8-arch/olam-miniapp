// Meta-progress: daraja, kunlik vazifalar, kirish seriyasi, turnirlar, do‘st chaqiruvlari.
// Hammasi sof funksiyalar + Store — keyin server API bilan almashtirish oson.
import { MISSION_POOL, TOURNAMENTS, STREAK_REWARDS, BOT_NAMES, NICKS, levelInfo } from '../config.js';
import { mulberry32 } from '../sim/rng.js';
import { Store } from '../storage.js';

const pad = n => String(n).padStart(2, '0');
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
function monday(d = new Date()) { const m = new Date(d.getFullYear(), d.getMonth(), d.getDate()); m.setDate(m.getDate() - ((m.getDay() + 6) % 7)); return m; }
export const weekKey = (d = new Date()) => 'W' + dayKey(monday(d));
export const periodKey = per => per === 'week' ? weekKey() : dayKey();
export function periodBounds(per) {
  const now = new Date();
  const start = per === 'week' ? monday(now) : new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const end = new Date(start); end.setDate(end.getDate() + (per === 'week' ? 7 : 1));
  return { start: +start, end: +end };
}
export function leftText(ms) {
  const m = Math.max(0, Math.floor(ms / 60000)), d = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60);
  return d ? `${d} kun ${h} soat` : h ? `${h} soat ${m % 60} daqiqa` : `${m % 60} daqiqa`;
}
export function hash(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

// ---------- Daraja ----------
export const level = () => levelInfo(Store.get().xp);

// ---------- Kunlik vazifalar ----------
export function ensureDaily() {
  const d = Store.get(), today = dayKey();
  if (d.daily.day === today && d.daily.missions.length) return d.daily;
  const rnd = mulberry32(hash('missions' + today));
  const pool = MISSION_POOL.slice().sort(() => rnd() - 0.5).slice(0, 4);
  d.daily = { day: today, bonus: false, missions: pool.map(m => ({ id: m.id, tier: (rnd() * 3) | 0, prog: 0, claimed: false })) };
  Store.save();
  return d.daily;
}
export function missionDef(m) {
  const p = MISSION_POOL.find(x => x.id === m.id);
  const goal = p.n[m.tier];
  return { ...p, goal, text: p.text.replace('{n}', goal), coin: p.coin[m.tier], xp: 20 + m.tier * 15, done: p.type === 'rank' ? m.prog >= 1 : m.prog >= goal };
}
export function claimMission(i) {
  const d = Store.get(), m = d.daily.missions[i]; if (!m || m.claimed) return null;
  const def = missionDef(m); if (!def.done) return null;
  m.claimed = true; d.coins += def.coin; d.xp += def.xp; Store.save();
  return def;
}
export const allClaimed = () => ensureDaily().missions.every(m => m.claimed);
export function claimBonus() {
  const d = Store.get(); if (d.daily.bonus || !allClaimed()) return 0;
  d.daily.bonus = true; d.coins += 150; d.xp += 60; Store.save(); return 150;
}
export function claimableCount() {
  const d = ensureDaily();
  let n = d.missions.filter(m => !m.claimed && missionDef(m).done).length;
  if (allClaimed() && !d.bonus) n++;
  if (streakState().canClaim) n++;
  return n;
}

// ---------- Kirish seriyasi (7 kun) ----------
export function streakState() {
  const s = Store.get().streak, today = dayKey();
  const y = new Date(); y.setDate(y.getDate() - 1);
  const continues = s.last === dayKey(y);
  const canClaim = s.last !== today;
  const count = canClaim ? (continues ? s.count : 0) : s.count;   // olingan kunlar soni (joriy seriyada)
  const dayIndex = canClaim ? count % 7 : (count - 1) % 7;
  return { canClaim, count, dayIndex, reward: STREAK_REWARDS[count % 7] };
}
export function claimStreak() {
  const st = streakState(); if (!st.canClaim) return 0;
  const d = Store.get();
  d.streak = { last: dayKey(), count: st.count + 1 };
  d.coins += st.reward; d.xp += 15; Store.save();
  return st.reward;
}

// ---------- O‘yin natijasini vazifalarga qo‘llash ----------
// st: { score, kills, eaten, boost, alive, bestRank, mode }
export function applyMatch(st) {
  const daily = ensureDaily(), done = [];
  const vals = { ...st, games: 1, blitzScore: st.mode === 'blitz' ? st.score : 0 };
  for (const m of daily.missions) {
    const def = missionDef(m); if (def.done) continue;
    if (def.type === 'sum') m.prog = Math.min(def.goal, m.prog + Math.floor(vals[def.key] || 0));
    else if (def.type === 'max') m.prog = Math.max(m.prog, Math.min(def.goal, Math.floor(vals[def.key] || 0)));
    else if (def.type === 'rank' && st.mode !== 'solo' && st.bestRank && st.bestRank <= def.goal) m.prog = 1;
    if (missionDef(m).done) done.push(def.text);
  }
  Store.save();
  return done;
}

// ---------- Turnirlar ----------
// Raqiblar — Olam botlari: natijalari turnir va davr bo‘yicha deterministik, davr o‘tgan sari "o‘sadi".
export function tourBoard(t, pkey = periodKey(t.period), final = false) {
  const rnd = mulberry32(hash(t.id + pkey));
  const { start, end } = periodBounds(t.period);
  const k = final ? 1 : Math.min(1, 0.35 + 0.65 * (Date.now() - start) / (end - start));
  const names = [...BOT_NAMES, ...NICKS].sort(() => rnd() - 0.5).slice(0, 29);
  return names.map((name, i) => ({ name, score: Math.floor(t.top * Math.pow(rnd(), 1.6) * (0.55 + 0.45 * rnd()) * k / 10) * 10 + (i % 3) * 10 }))
    .sort((a, b) => b.score - a.score);
}
export function tourEntry(t) {
  const d = Store.get(), p = periodKey(t.period);
  let e = d.tours[t.id];
  if (!e || e.p !== p) e = { p, best: 0, att: 0 };
  return e;
}
export function tourRank(t, best, board = tourBoard(t)) {
  if (!best) return 0;
  return board.filter(r => r.score > best).length + 1;
}
export const attemptsLeft = t => t.attempts ? Math.max(0, t.attempts - tourEntry(t).att) : Infinity;
export function prizeFor(t, rank) { if (!rank) return 0; return rank <= 3 ? t.prizes[rank - 1] : rank <= 10 ? t.prizes[3] : 0; }
export function startTourAttempt(t) {
  const d = Store.get();
  settleTours();
  const e = tourEntry(t);
  if (t.attempts && e.att >= t.attempts) return false;
  e.att++; d.tours[t.id] = e; Store.save();
  return true;
}
export function recordTour(t, score) {
  const d = Store.get(), e = tourEntry(t);
  const improved = score > e.best;
  if (improved) e.best = score;
  d.tours[t.id] = e; Store.save();
  return { improved, rank: tourRank(t, e.best), best: e.best };
}
// Tugagan davrlar uchun mukofot beradi. Qaytaradi: [{ t, rank, prize }]
export function settleTours() {
  const d = Store.get(), out = [];
  for (const t of TOURNAMENTS) {
    const e = d.tours[t.id];
    if (!e || e.p === periodKey(t.period) || e.settled) continue;
    const rank = tourRank(t, e.best, tourBoard(t, e.p, true));
    const prize = prizeFor(t, rank);
    if (prize) d.coins += prize;
    delete d.tours[t.id];
    if (e.best) out.push({ t, rank, prize });
  }
  if (out.length) Store.save();
  return out;
}

// ---------- Umumiy reyting (Olam botlari + siz) ----------
export function globalBoard() {
  const rnd = mulberry32(hash('global-v1'));
  const names = [...NICKS, ...BOT_NAMES].sort(() => rnd() - 0.5).slice(0, 40);
  return names.map(name => {
    const score = Math.floor(4200 * Math.pow(rnd(), 2.1) / 10) * 10 + 60;
    return { name, score, level: 1 + Math.floor(Math.sqrt(score / 30)) };
  }).sort((a, b) => b.score - a.score);
}

// ---------- Do‘st chaqiruvi ----------
// Kod: <seed36>-<ochko36>. Seed bir xil → boshlang‘ich arena, ovqat va raqiblar bir xil.
export function encodeChallenge(seed, score) { return `${(seed >>> 0).toString(36).toUpperCase()}-${Math.max(0, score | 0).toString(36).toUpperCase()}`; }
export function decodeChallenge(code) {
  const m = String(code || '').trim().toUpperCase().match(/^([0-9A-Z]{1,8})-([0-9A-Z]{1,6})$/);
  if (!m) return null;
  const seed = parseInt(m[1], 36), target = parseInt(m[2], 36);
  return Number.isFinite(seed) && Number.isFinite(target) ? { seed, target, code: m[0] } : null;
}
export const newSeed = () => (Math.random() * 2 ** 31) | 0;
export function saveChallenge(c) {
  const d = Store.get();
  d.challenges = [c, ...d.challenges.filter(x => !(x.code === c.code && x.from === c.from))].slice(0, 8);
  Store.save();
}
