// Olam QR — saqlash: Telegram ichida Olam serverida (faqat o‘z hisobingiz), brauzerda — shu qurilmada.
const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
const qs = new URLSearchParams(location.search);
export const API = (local && qs.get('api')) || 'https://playrell-mars.timaau90.workers.dev';
const tg = window.Telegram?.WebApp;
if (local && qs.get('devinit')) localStorage.setItem('oneqr:dev-init', qs.get('devinit')); // faqat localhost sinovi uchun
const initData = () => tg?.initData || (local && localStorage.getItem('oneqr:dev-init')) || '';
export const online = () => !!initData();
export const userName = () => tg?.initDataUnsafe?.user?.first_name || '';

const LKEY = 'oneqr:v1';
export const S = { items: [], hist: [], plan: { id: 'free', dyn: 5, items: 500 }, base: API + '/q/', loaded: false, error: '' };
const cacheKey = () => 'oneqr:cache:' + (tg?.initDataUnsafe?.user?.id || 'dev');
function readLocal() { try { return JSON.parse(localStorage.getItem(online() ? cacheKey() : LKEY) || 'null') || {}; } catch { return {}; } }
function writeLocal() { try { localStorage.setItem(online() ? cacheKey() : LKEY, JSON.stringify({ items: S.items, hist: S.hist.slice(0, 200) })); } catch { /* joy tugagan */ } }

async function call(op, body, method = body ? 'POST' : 'GET') {
  let r;
  try {
    r = await fetch(API + '/qr/api/' + op, { method, headers: { 'X-Init-Data': initData(), ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined });
  } catch { throw new Error('Internet aloqasi yo‘q. Ulanishni tekshirib, qayta urinib ko‘ring.'); }
  let j = {}; try { j = await r.json(); } catch {}
  if (!r.ok) throw new Error(j.message || (r.status === 401 ? 'Hisobni tasdiqlab bo‘lmadi. Olam ilovasini qayta oching.' : 'Serverda xatolik (' + r.status + ')'));
  return j;
}

export async function load() {
  const c = readLocal(); S.items = c.items || []; S.hist = c.hist || [];
  if (!online()) { S.loaded = true; return; }
  try {
    const j = await call('list');
    S.items = j.items || []; S.hist = j.hist || []; S.plan = j.plan || S.plan; S.base = j.base || S.base; S.error = '';
    writeLocal();
  } catch (e) { S.error = e.message; }
  S.loaded = true;
}
const upsert = it => { const i = S.items.findIndex(x => x.id === it.id); if (i >= 0) S.items[i] = it; else S.items.unshift(it); S.items.sort((a, b) => b.updated - a.updated); };
const lhist = (kind, it, content) => { S.hist.unshift({ id: Date.now(), kind, qid: it?.id || null, type: it?.type || '', title: it?.name || '', content: content ?? it?.content ?? '', ts: Date.now() }); S.hist = S.hist.slice(0, 200); };

export async function save(item) {
  if (online()) {
    const j = await call('save', { item: { id: item.id, name: item.name, type: item.type, fields: item.fields, content: item.content, design: item.design } });
    const old = S.items.find(x => x.id === item.id);
    upsert(j.item); lhist(old ? 'edit' : 'create', j.item); writeLocal(); return j.item;
  }
  const now = Date.now(), old = S.items.find(x => x.id === item.id);
  const it = { ...old, ...item, fav: old?.fav || false, created: old?.created || now, updated: now, dyn: null };
  upsert(it); lhist(old ? 'edit' : 'create', it); writeLocal(); return it;
}
export async function del(id) {
  const it = S.items.find(x => x.id === id);
  if (online()) await call('del', { id });
  S.items = S.items.filter(x => x.id !== id); lhist('delete', it, ''); writeLocal();
}
export async function fav(id, v) {
  if (online()) await call('fav', { id, fav: v });
  const it = S.items.find(x => x.id === id); if (it) it.fav = v; writeLocal();
}
export async function dyn(id, patch) {
  if (!online()) throw new Error('Dynamic QR uchun Olam ilovasini Telegram orqali oching.');
  const j = await call('dyn', { id, ...patch }); upsert(j.item); writeLocal(); return j.item;
}
export const stats = id => call('stats?id=' + encodeURIComponent(id));
export async function histScan(r, content) {
  const h = { kind: 'scan', type: r.type, title: r.title, content };
  lhist('scan', { type: r.type, name: r.title }, content); writeLocal();
  if (online()) call('hist', h).catch(() => {});
}
export async function histClear() { if (online()) await call('hist-clear', {}); S.hist = []; writeLocal(); }

const b64 = blob => new Promise((ok, no) => { const f = new FileReader(); f.onload = () => ok(String(f.result).split(',')[1]); f.onerror = () => no(new Error('Faylni o‘qib bo‘lmadi')); f.readAsDataURL(blob); });
export async function fileUrl(blob, name) { return (await call('file', { name, b64: await b64(blob) })).url; }
export async function sendToChat(blob, name, caption) { await call('send', { name, b64: await b64(blob), caption }); }
export const dynLink = it => (it?.dyn?.slug ? S.base + it.dyn.slug : '');
export const qrContent = it => dynLink(it) || it.content;
