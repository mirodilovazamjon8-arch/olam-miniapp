// Olam CV — saqlash. Telegram ichida: Olam serverida (faqat o‘z hisobingiz) + qurilmada kesh va saqlanmagan o‘zgarishlar navbati.
// Brauzerda (Telegram’siz): faqat shu qurilmada. Har o‘zgarish darhol qurilmaga yoziladi, ~1 soniyadan so‘ng serverga yuboriladi.
const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
const qs = new URLSearchParams(location.search);
export const API = (local && qs.get('api')) || 'https://playrell-mars.timaau90.workers.dev';
export const PAY = (local && qs.get('pay')) || '/api/home';
export const tg = window.Telegram?.WebApp;
if (local && qs.get('devinit')) localStorage.setItem('onecv:dev-init', qs.get('devinit')); // faqat localhost sinovi
const initData = () => tg?.initData || (local && localStorage.getItem('onecv:dev-init')) || '';
export const online = () => !!initData();
const uid = () => { try { return JSON.parse(new URLSearchParams(initData()).get('user') || '{}').id || 'dev'; } catch { return 'dev'; } };
const LOCAL_PLAN = { id: 'free', cv: 1, letters: 1, premium: false, until: 0 };

export const S = { docs: [], plan: { ...LOCAL_PLAN }, caps: { translate: false }, loaded: false, error: '', sync: 'idle', listeners: new Set() };
const emit = () => S.listeners.forEach(f => { try { f(S.sync); } catch {} });
const ck = () => (online() ? 'onecv:cache:' + uid() : 'onecv:local');
const pk = () => (online() ? 'onecv:pending:' + uid() : 'onecv:pending:local');
const rj = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch { return null; } };
const wj = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
function writeCache() { if (!wj(ck(), { docs: S.docs, plan: S.plan })) wj(ck(), { docs: S.docs.map(d => ({ ...d, data: { ...d.data, p: { ...d.data.p, photo: '' } } })), plan: S.plan }); }
let pending = {};
const savePending = () => wj(pk(), pending);

export async function call(op, body, opt = {}) {
  let r;
  try {
    r = await fetch(API + '/cv/api/' + op, { method: body ? 'POST' : 'GET', headers: { 'X-Init-Data': initData(), ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined, keepalive: !!opt.keepalive });
  } catch { const e = new Error('Internet aloqasi yo‘q. Ulanishni tekshiring.'); e.net = true; throw e; }
  let j = {}; try { j = await r.json(); } catch {}
  if (!r.ok) { const e = new Error(j.message || (r.status === 401 ? 'Hisobni tasdiqlab bo‘lmadi. Olam ilovasini qayta oching.' : 'Serverda xatolik (' + r.status + ')')); e.code = j.error; e.status = r.status; e.body = j; throw e; }
  return j;
}

export async function load() {
  const c = rj(ck()) || {}; S.docs = c.docs || []; if (c.plan) S.plan = c.plan;
  pending = rj(pk()) || {};
  if (!online()) { S.loaded = true; return; }
  try {
    const [me, list] = await Promise.all([call('me'), call('list')]);
    S.plan = me.plan; S.caps = me.caps || S.caps;
    const server = (list.docs || []).map(d => ({ ...d, base: d.updated }));
    // qurilmada qolgan (serverga yetmagan) o‘zgarishlar: serverdagidan yangi bo‘lsa yuboriladi
    for (const [id, p] of Object.entries(pending)) {
      const s = server.find(d => d.id === id);
      if (p.deleted) { delete pending[id]; if (s) { call('del', { id }).catch(() => {}); server.splice(server.indexOf(s), 1); } continue; }
      if (!s || p.ts > s.updated) { const d = { ...(s || {}), ...p.doc, base: s ? s.updated : undefined }; if (s) server[server.indexOf(s)] = d; else server.unshift(d); queue(id, 10); }
      else delete pending[id];
    }
    savePending();
    S.docs = server.sort((a, b) => b.updated - a.updated); S.error = '';
    writeCache();
  } catch (e) { S.error = e.message; }
  S.loaded = true;
}
export const cvs = () => S.docs.filter(d => d.kind === 'cv');
export const letters = () => S.docs.filter(d => d.kind === 'letter');
export const get = id => S.docs.find(d => d.id === id);
export const limit = kind => (kind === 'cv' ? S.plan.cv : S.plan.letters);
export const canCreate = kind => S.docs.filter(d => d.kind === kind).length < limit(kind);
export const premium = () => !!S.plan.premium;
const ABC = '23456789abcdefghijkmnpqrstuvwxyz';
const newId = () => { const a = new Uint8Array(16); crypto.getRandomValues(a); return [...a].map(b => ABC[b % 32]).join(''); };

export async function create(kind, data) {
  if (!canCreate(kind)) { const e = new Error('limit'); e.code = 'limit'; throw e; }
  const now = Date.now(), id = newId();
  const doc = { id, kind, title: data.title || (kind === 'cv' ? 'Mening CV' : 'Motivatsion xat'), tpl: data.tpl, created: now, updated: now, data };
  if (online()) {
    const j = await call('save', { kind, id, title: doc.title, data });
    doc.base = j.updated; doc.updated = j.updated;
  }
  S.docs.unshift(doc); writeCache();
  return doc;
}
// tahrir: darhol keshga, keyin serverga (debounce)
const timers = {};
export function update(id, data) {
  const d = get(id); if (!d) return;
  d.data = data; d.title = data.title || d.title; d.tpl = data.tpl; d.updated = Date.now();
  S.docs.sort((a, b) => b.updated - a.updated);
  pending[id] = { ts: d.updated, doc: { id, kind: d.kind, title: d.title, tpl: d.tpl, created: d.created, updated: d.updated, data } };
  savePending(); writeCache();
  if (online()) queue(id, 1000); else { delete pending[id]; savePending(); setSync('saved'); }
}
function queue(id, ms) { clearTimeout(timers[id]); setSync('saving'); timers[id] = setTimeout(() => flush(id), ms); }
function setSync(s) { if (S.sync !== s) { S.sync = s; emit(); } }
const inflight = {};
export async function flush(id, keepalive = false) {
  clearTimeout(timers[id]);
  const p = pending[id], d = get(id); if (!p || !d || !online()) return;
  if (inflight[id]) { queue(id, 600); return; }
  inflight[id] = true;
  try {
    const j = await call('save', { kind: d.kind, id, title: d.title, data: p.doc.data, base: d.base, force: true }, { keepalive });
    d.base = j.updated;
    if (pending[id] && pending[id].ts === p.ts) { delete pending[id]; savePending(); }
    setSync(Object.keys(pending).length ? 'saving' : 'saved');
  } catch (e) {
    if (e.net) { setSync('offline'); timers[id] = setTimeout(() => flush(id), 6000); }
    else { setSync('error'); S.error = e.message; emit(); if (e.status === 402) { delete pending[id]; savePending(); } }
  } finally { inflight[id] = false; }
  if (pending[id] && !timers[id]) queue(id, 400);
}
export function flushAll(keepalive = false) { for (const id of Object.keys(pending)) flush(id, keepalive); }
addEventListener('pagehide', () => flushAll(true));
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flushAll(true); });
addEventListener('online', () => flushAll());

export async function remove(id) {
  const d = get(id); if (!d) return;
  if (online()) {
    try { await call('del', { id }); } catch (e) { if (!e.net) throw e; pending[id] = { deleted: true, ts: Date.now() }; savePending(); }
  }
  if (pending[id] && !pending[id].deleted) { delete pending[id]; savePending(); }
  S.docs = S.docs.filter(x => x.id !== id); writeCache();
}
export async function duplicate(id, name) {
  const d = get(id); if (!d) return null;
  if (!canCreate(d.kind)) { const e = new Error('limit'); e.code = 'limit'; throw e; }
  await flush(id);
  if (online()) {
    await call('dup', { id, title: name || '' });
    const list = await call('list'); S.docs = (list.docs || []).map(x => ({ ...x, base: x.updated })); writeCache();
    return S.docs[0];
  }
  return create(d.kind, { ...JSON.parse(JSON.stringify(d.data)), title: ((name || d.title) + ' (nusxa)').slice(0, 80) });
}
export async function refreshPlan() { if (!online()) return S.plan; const me = await call('me'); S.plan = me.plan; S.caps = me.caps || S.caps; writeCache(); return S.plan; }
export async function activate(token) { const j = await call('activate', { token }); S.plan = j.plan; writeCache(); return j.plan; }

// to‘lov (Olam HOME bilan umumiy /api/home, prod: 'cv')
export async function payApi(body) {
  let r; try { r = await fetch(PAY, { method: body ? 'POST' : 'GET', headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify({ ...body, prod: 'cv', initData: initData() }) : undefined }); } catch { throw new Error('Internet aloqasi yo‘q'); }
  let j = {}; try { j = await r.json(); } catch {}
  if (!r.ok || j.ok === false) throw new Error(j.error || 'Xatolik (' + r.status + ')');
  return j;
}
export const prices = () => fetch(PAY + '?prices=1&prod=cv').then(r => r.json());

// fayllar
function bytesB64(bytes) { const u = new Uint8Array(bytes); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); }
export const fileLink = (bytes, name) => call('file', { name, b64: bytesB64(bytes) });
export const sendToChat = (bytes, name, caption) => call('send', { name, b64: bytesB64(bytes), caption });
export async function translate(q, source, target) { const j = await call('translate', { q, source, target }); return j.translations; }
