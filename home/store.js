// Olam HOME — saqlash: IndexedDB (asosiy) + localStorage (zaxira / crash-recovery).
const DB = 'one-home', STORE = 'projects', VSTORE = 'versions', LS = 'onehome:';
export const hooks = { afterSave: null, afterDelete: null };
let dbp = null;
function open() {
  if (dbp) return dbp;
  dbp = new Promise((res) => {
    if (!('indexedDB' in self)) return res(null);
    let req; try { req = indexedDB.open(DB, 2); } catch { return res(null); }
    req.onupgradeneeded = () => { const db = req.result; if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: 'id' }); if (!db.objectStoreNames.contains(VSTORE)) db.createObjectStore(VSTORE, { keyPath: 'id' }); };
    req.onsuccess = () => res(req.result);
    req.onerror = () => res(null);
    req.onblocked = () => res(null);
    setTimeout(() => res(null), 4000);
  });
  return dbp;
}
function tx(db, mode, fn, store = STORE) {
  return new Promise((res, rej) => {
    const t = db.transaction(store, mode), s = t.objectStore(store); let out;
    const r = fn(s); if (r) r.onsuccess = () => { out = r.result; };
    t.oncomplete = () => res(out); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error);
  });
}
const lsAll = () => { const out = []; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith(LS + 'p:')) { try { out.push(JSON.parse(localStorage.getItem(k))); } catch { } } } } catch { } return out; };
const lsPut = p => { try { localStorage.setItem(LS + 'p:' + p.id, JSON.stringify(p)); return true; } catch { return false; } };
const lsDel = id => { try { localStorage.removeItem(LS + 'p:' + id); } catch { } };

export async function listProjects() {
  const db = await open(); let arr = [];
  if (db) { try { arr = await tx(db, 'readonly', s => s.getAll()) || []; } catch { arr = []; } }
  // localStorage dagi yangiroq nusxalar (masalan IDB yozilmay qolgan bo'lsa) ustun
  const map = new Map(arr.map(p => [p.id, p]));
  for (const p of lsAll()) { const c = map.get(p.id); if (!c || (p.updatedAt || 0) > (c.updatedAt || 0)) map.set(p.id, p); }
  return [...map.values()].filter(p => p && p.id && p.floors).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
}
export async function getProject(id) { return (await listProjects()).find(p => p.id === id) || null; }
export async function saveProject(p, opts = {}) {
  const db = await open(); let ok = false;
  if (db) { try { await tx(db, 'readwrite', s => s.put(JSON.parse(JSON.stringify(p)))); ok = true; } catch { ok = false; } }
  // IDB ishlasa — localStorage faqat kichik loyihalar uchun zaxira; ishlamasa — asosiy joy
  const lsOk = lsPut(ok ? { ...p, preview: '' } : p);
  if (ok && lsOk) lsDel('__x');
  if ((ok || lsOk) && !opts.quiet) try { hooks.afterSave?.(p); } catch { }
  return ok || lsOk;
}
export async function deleteProject(id, opts = {}) {
  const db = await open();
  if (db) { try { await tx(db, 'readwrite', s => s.delete(id)); } catch { } try { await tx(db, 'readwrite', s => s.delete(id), VSTORE); } catch { } }
  lsDel(id);
  if (!opts.quiet) try { hooks.afterDelete?.(id); } catch { }
}
export const settings = {
  get() { try { return { unit: 'm', grid: true, snap: true, theme: 'light', ...JSON.parse(localStorage.getItem(LS + 'settings') || '{}') }; } catch { return { unit: 'm', grid: true, snap: true }; } },
  set(s) { try { localStorage.setItem(LS + 'settings', JSON.stringify(s)); } catch { } }
};
export const storageKind = async () => (await open()) ? 'IndexedDB' : 'localStorage';

// ---------------------------------------------------------------- versiyalar tarixi (har loyiha uchun oxirgi 20 ta)
const lsV = id => { try { return JSON.parse(localStorage.getItem(LS + 'v:' + id) || 'null'); } catch { return null; } };
async function getRec(id) { const db = await open(); if (db) { try { return await tx(db, 'readonly', s => s.get(id), VSTORE) || { id, list: [] }; } catch { } } return lsV(id) || { id, list: [] }; }
async function putRec(rec) { const db = await open(); if (db) { try { await tx(db, 'readwrite', s => s.put(rec), VSTORE); return true; } catch { } } try { rec.list = rec.list.slice(0, 3); localStorage.setItem(LS + 'v:' + rec.id, JSON.stringify(rec)); return true; } catch { return false; } }
export async function addVersion(p, label) {
  const rec = await getRec(p.id), data = JSON.stringify({ ...p, preview: '' });
  if (rec.list[0] && rec.list[0].data === data) return false;
  rec.list.unshift({ ts: Date.now(), label, data }); rec.list = rec.list.slice(0, 20); return putRec(rec);
}
export async function listVersions(id) { return (await getRec(id)).list.map(v => ({ ts: v.ts, label: v.label, size: v.data.length })); }
export async function getVersion(id, ts) { const v = (await getRec(id)).list.find(x => x.ts === ts); return v ? JSON.parse(v.data) : null; }
