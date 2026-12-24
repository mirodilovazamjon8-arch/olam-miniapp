// Olam HALAL — yadro: server bilan aloqa (Telegram initData), til, oflayn kesh, yordamchilar.
import { DICT } from './i18n.js?v=h1';

const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
const qs = new URLSearchParams(location.search);
export const API = (local && qs.get('api')) || 'https://playrell-mars.timaau90.workers.dev';
export const tg = window.Telegram?.WebApp;
if (local && qs.get('devinit')) localStorage.setItem('onehalal:dev-init', qs.get('devinit')); // faqat localhost sinovi
const initData = () => tg?.initData || (local && localStorage.getItem('onehalal:dev-init')) || '';
export const inTelegram = () => !!initData();
const tgUser = () => {
  try {
    return JSON.parse(new URLSearchParams(initData()).get('user') || '{}');
  } catch {
    return {};
  }
};
export const uid = () => String(tgUser().id || '');
export const tgName = () => tgUser().first_name || '';

// ---------- til
export const LANGS = [
  ['uz', 'O‘zbekcha'],
  ['ru', 'Русский'],
  ['en', 'English'],
  ['ar', 'العربية']
];
const IDX = { uz: 0, ru: 1, en: 2, ar: 3 };
let LANG = 'uz';
export const lang = () => LANG;
export function setLang(l) {
  LANG = IDX[l] !== undefined ? l : 'uz';
  document.documentElement.lang = LANG;
  document.documentElement.dir = LANG === 'ar' ? 'rtl' : 'ltr';
  try {
    localStorage.setItem('onehalal:lang', LANG);
  } catch {}
}
export function t(k, v) {
  const row = DICT[k];
  let r = row ? row[IDX[LANG]] || row[2] || row[0] : k;
  if (v) for (const x in v) r = r.split('{' + x + '}').join(v[x]);
  return r;
}
// Server matnlari: {uz,ru,en,ar} — yo‘q tilda inglizcha, keyin o‘zbekcha
export const L = o =>
  o == null ? '' : typeof o === 'string' ? o : o[LANG] || o.en || o.uz || Object.values(o)[0] || '';
export const esc = s =>
  String(s ?? '').replace(
    /[&<>"']/g,
    c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
  );
export const safeHref = u => (/^https?:\/\//i.test(String(u || '')) ? esc(u) : '#');
const UZ_M = ['yan', 'fev', 'mar', 'apr', 'may', 'iyun', 'iyul', 'avg', 'sen', 'okt', 'noy', 'dek'];
export function fmtDate(s) {
  if (!s) return '—';
  const d = typeof s === 'number' ? new Date(s) : new Date(s + (String(s).length === 10 ? 'T00:00:00' : ''));
  if (isNaN(d)) return esc(s);
  if (LANG === 'uz') return `${d.getDate()}-${UZ_M[d.getMonth()]}, ${d.getFullYear()}`;
  try {
    return d.toLocaleDateString(LANG, { day: 'numeric', month: 'short', year: 'numeric' });
  } catch {
    return d.toISOString().slice(0, 10);
  }
}
export function ago(ms) {
  const s = Math.max(1, Math.round((Date.now() - ms) / 1000));
  if (s < 60) return t('ago_now');
  if (s < 3600) return t('ago_min', { n: Math.round(s / 60) });
  if (s < 86400) return t('ago_h', { n: Math.round(s / 3600) });
  return fmtDate(ms);
}

// ---------- server
export class ApiError extends Error {
  constructor(m, code, status) {
    super(m);
    this.code = code;
    this.status = status;
  }
}
export async function call(op, body = {}) {
  let r;
  try {
    r = await fetch(`${API}/halal/api/${op}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Init-Data': initData() },
      body: JSON.stringify(body)
    });
  } catch {
    throw new ApiError(t('err_net'), 'net', 0);
  }
  let j = {};
  try {
    j = await r.json();
  } catch {}
  if (!r.ok) {
    const m =
      r.status === 401
        ? t('err_auth')
        : r.status === 429
          ? t('err_rate')
          : r.status === 503
            ? t('err_upstream')
            : j.message || t('err_server') + ` (${r.status})`;
    throw new ApiError(m, j.error || 'http', r.status);
  }
  return j;
}

// ---------- oflayn kesh (qurilma + Telegram CloudStorage)
const K = k => 'onehalal:' + uid() + ':' + k;
export const store = {
  get(k, d) {
    try {
      const v = localStorage.getItem(K(k));
      return v ? JSON.parse(v) : d;
    } catch {
      return d;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem(K(k), JSON.stringify(v));
    } catch {}
  }
};
const cs = () => (tg?.CloudStorage && tg.isVersionAtLeast?.('6.9') ? tg.CloudStorage : null);
export function cloudSet(k, v) {
  const c = cs();
  if (!c) return;
  try {
    const s = JSON.stringify(v);
    if (s.length <= 4000) c.setItem(k, s, () => {});
  } catch {}
}
export function cloudGet(k) {
  return new Promise(res => {
    const c = cs();
    if (!c) return res(null);
    try {
      c.getItem(k, (e, v) => {
        try {
          res(!e && v ? JSON.parse(v) : null);
        } catch {
          res(null);
        }
      });
    } catch {
      res(null);
    }
    setTimeout(() => res(null), 2500);
  });
}
// Oxirgi skanlar (oflayn ko‘rish uchun ixcham ro‘yxat)
export function saveRecent(items) {
  const slim = (items || [])
    .slice(0, 40)
    .map(i => ({
      id: i.id,
      code: i.code,
      name: (i.name || '').slice(0, 60),
      brand: (i.brand || '').slice(0, 40),
      image: i.image || '',
      halal: i.halal,
      boycott: i.boycott,
      method: i.method,
      created: i.created
    }));
  store.set('recent', slim);
  cloudSet(
    'recent',
    slim.slice(0, 18).map(i => ({ ...i, image: '' }))
  );
}
export async function loadRecent() {
  const l = store.get('recent', null);
  if (l && l.length) return l;
  return (await cloudGet('recent')) || [];
}
export function cacheProduct(code, data) {
  if (!code || !data) return;
  store.set('p:' + code, { t: Date.now(), d: data });
  const idx = store.get('pidx', []).filter(c => c !== code);
  idx.unshift(code);
  for (const c of idx.slice(20))
    try {
      localStorage.removeItem(K('p:' + c));
    } catch {}
  store.set('pidx', idx.slice(0, 20));
}
export const cachedProduct = code => store.get('p:' + code, null);

export const haptic = (k = 'light') => {
  try {
    if (k === 'ok' || k === 'err' || k === 'warn')
      tg?.HapticFeedback?.notificationOccurred(k === 'ok' ? 'success' : k === 'err' ? 'error' : 'warning');
    else tg?.HapticFeedback?.impactOccurred(k);
  } catch {}
};
export function openLink(u) {
  if (!/^https?:\/\//.test(u)) return;
  try {
    if (tg?.openLink) return tg.openLink(u);
  } catch {}
  window.open(u, '_blank', 'noopener');
}

// GTIN nazorat raqami
export function gtinOk(s) {
  if (!/^\d{8}$|^\d{12,14}$/.test(s)) return false;
  const d = s.split('').map(Number);
  const chk = d.pop();
  let sum = 0;
  d.reverse().forEach((n, i) => (sum += n * (i % 2 === 0 ? 3 : 1)));
  return (10 - (sum % 10)) % 10 === chk;
}
// Skaner natijasidan mahsulot kodini ajratish (GS1 Digital Link QR ham)
export function extractCode(raw) {
  const s = String(raw || '').trim();
  if (/^\d{6,14}$/.test(s)) return s;
  const m =
    s.match(/\/01\/(\d{8,14})(?:[/?#]|$)/) ||
    s.match(/^\(01\)(\d{14})/) ||
    s.match(/^(?:\]Q3|\]d2)?01(\d{14})/);
  if (m) return m[1].replace(/^0+(?=\d{13}$)/, '');
  return null;
}
