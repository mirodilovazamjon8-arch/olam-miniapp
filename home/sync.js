// Olam HOME — Telegram CloudStorage orqali sinxronlash (qurilmalar o'rtasida). Backend kerak emas.
// Kalitlar: "idx" — {p:{id:[updatedAt, bo'laklar, nom]}, d:{id: o'chirilgan vaqti}}, "p_<id>_<n>" — siqilgan loyiha bo'laklari.
import { packProject, unpackProject } from './export.js?v=h3';

const T = () => window.Telegram?.WebApp;
const CH = 4000;
export const cloudOK = () => { const t = T(); try { return !!(t?.initData && t.CloudStorage && t.isVersionAtLeast?.('6.9')); } catch { return false; } };
const call = (m, ...a) => new Promise((res, rej) => { try { T().CloudStorage[m](...a, (err, v) => err ? rej(new Error(String(err))) : res(v)); } catch (e) { rej(e); } });
export const cloudGet = k => cloudOK() ? call('getItem', k).catch(() => null) : Promise.resolve(null);
export const cloudSet = (k, v) => cloudOK() ? call('setItem', k, v).then(() => true).catch(() => false) : Promise.resolve(false);
const getMany = ks => ks.length ? call('getItems', ks) : Promise.resolve({});
const delMany = ks => ks.length ? call('removeItems', ks).catch(() => false) : Promise.resolve(true);

export const syncState = { last: 0, busy: false, error: '' };
let chain = Promise.resolve();
const serial = fn => (chain = chain.then(fn, fn));
async function readIdx() { try { const s = await cloudGet('idx'); const o = s ? JSON.parse(s) : {}; return { p: o.p || {}, d: o.d || {} }; } catch { return { p: {}, d: {} }; } }
async function writeIdx(idx) {
  // 4096 belgidan oshmasligi uchun eng eski yozuvlar indeksdan chiqariladi (lokal nusxalar qoladi)
  const ids = Object.keys(idx.d).sort((a, b) => idx.d[b] - idx.d[a]); ids.slice(40).forEach(k => delete idx.d[k]);
  let s = JSON.stringify(idx);
  while (s.length > 4000) { const old = Object.entries(idx.p).sort((a, b) => a[1][0] - b[1][0])[0]; if (!old) break; delete idx.p[old[0]]; s = JSON.stringify(idx); }
  return cloudSet('idx', s);
}
async function pushOne(p, idx) {
  const data = await packProject(p), n = Math.ceil(data.length / CH), prev = idx.p[p.id]?.[1] || 0;
  for (let i = 0; i < n; i++) if (!(await cloudSet(`p_${p.id}_${i}`, data.slice(i * CH, (i + 1) * CH)))) throw new Error('Bulutga yozib bo‘lmadi');
  if (prev > n) await delMany(Array.from({ length: prev - n }, (_, i) => `p_${p.id}_${n + i}`));
  idx.p[p.id] = [p.updatedAt || Date.now(), n, String(p.name || '').slice(0, 24)]; delete idx.d[p.id];
}
const timers = new Map();
export function pushSoon(p, delay = 3500) {
  if (!cloudOK() || !p?.id) return;
  clearTimeout(timers.get(p.id));
  timers.set(p.id, setTimeout(() => { timers.delete(p.id); serial(async () => { try { const idx = await readIdx(); await pushOne(p, idx); await writeIdx(idx); syncState.last = Date.now(); syncState.error = ''; } catch (e) { syncState.error = e.message; } }); }, delay));
}
export function removeRemote(id) {
  if (!cloudOK()) return; clearTimeout(timers.get(id));
  serial(async () => { const idx = await readIdx(); const n = idx.p[id]?.[1] || 0; await delMany(Array.from({ length: n }, (_, i) => `p_${id}_${i}`)); delete idx.p[id]; idx.d[id] = Date.now(); await writeIdx(idx); });
}
// to'liq sinxronlash: bulutdagi yangiroq loyihalar yuklanadi, lokal yangiroqlari yuboriladi
export function syncAll(local, { save, remove }) {
  if (!cloudOK()) return Promise.resolve({ ok: false, reason: 'Telegram bulutini faqat bot ichida ishlatish mumkin' });
  return serial(async () => {
    syncState.busy = true; let got = 0, sent = 0, del = 0;
    try {
      const idx = await readIdx(), byId = new Map(local.map(p => [p.id, p]));
      for (const [id, ts] of Object.entries(idx.d)) { const l = byId.get(id); if (l && (l.updatedAt || 0) <= ts) { await remove(id); byId.delete(id); del++; } }
      for (const [id, [ts, n]] of Object.entries(idx.p)) {
        const l = byId.get(id); if (l && (l.updatedAt || 0) >= ts) continue;
        try {
          const keys = Array.from({ length: n }, (_, i) => `p_${id}_${i}`), vals = await getMany(keys), data = keys.map(k => vals[k] || '').join('');
          const p = await unpackProject(data); if (!p?.floors) continue; p.id = id; p.updatedAt = ts; await save(p); byId.set(id, p); got++;
        } catch (e) { console.warn('sync pull', id, e); }
      }
      for (const p of byId.values()) { const r = idx.p[p.id]; if (!r || (p.updatedAt || 0) > r[0]) { await pushOne(p, idx); sent++; } }
      await writeIdx(idx); syncState.last = Date.now(); syncState.error = '';
      return { ok: true, got, sent, del };
    } catch (e) { syncState.error = e.message; return { ok: false, reason: e.message }; } finally { syncState.busy = false; }
  });
}
