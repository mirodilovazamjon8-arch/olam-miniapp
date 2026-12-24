// Olam Finance — yadro: server bilan aloqa (Telegram initData), PIN tokeni, pul va sana formatlari, til.
const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
const qs = new URLSearchParams(location.search);
export const API = (local && qs.get('api')) || 'https://playrell-mars.timaau90.workers.dev';
export const tg = window.Telegram?.WebApp;
if (local && qs.get('devinit')) localStorage.setItem('onefin:dev-init', qs.get('devinit')); // faqat localhost sinovi
const initData = () => tg?.initData || (local && localStorage.getItem('onefin:dev-init')) || '';
export const inTelegram = () => !!initData();
export const uid = () => { try { return String(JSON.parse(new URLSearchParams(initData()).get('user') || '{}').id || ''); } catch { return ''; } };
export const tgName = () => { try { return JSON.parse(new URLSearchParams(initData()).get('user') || '{}').first_name || ''; } catch { return ''; } };

// PIN ochish tokeni faqat shu sessiya davomida (ilova yopilsa qayta PIN so‘raladi)
const PK = () => 'onefin:pin:' + uid();
export const pinToken = { get: () => sessionStorage.getItem(PK()) || '', set: t => (t ? sessionStorage.setItem(PK(), t) : sessionStorage.removeItem(PK())) };

export class ApiError extends Error { constructor(m, code, status, body) { super(m); this.code = code; this.status = status; this.body = body; } }
export async function call(op, body, query) {
  const q = query ? '?' + new URLSearchParams(Object.entries(query).filter(([, v]) => v !== '' && v != null)).toString() : '';
  let r;
  try {
    r = await fetch(`${API}/fin/api/${op}${q}`, { method: body ? 'POST' : 'GET', headers: { 'X-Init-Data': initData(), 'X-Pin': pinToken.get(), ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined });
  } catch { throw new ApiError(t('Internet aloqasi yo‘q. Ulanishni tekshiring.'), 'net', 0); }
  let j = {}; try { j = await r.json(); } catch {}
  if (!r.ok) {
    if (r.status === 423) window.dispatchEvent(new CustomEvent('fin:locked'));
    throw new ApiError(j.message || (r.status === 401 ? t('Hisobni tasdiqlab bo‘lmadi. Olam ilovasini qayta oching.') : t('Serverda xatolik') + ` (${r.status})`), j.error || 'http', r.status, j);
  }
  return j;
}

// ---------- til (gettext uslubi: kalit = o‘zbekcha matn; ru/en lug‘atlari qo‘shilsa avtomatik ishlaydi)
const DICT = { uz: {}, ru: {}, en: {} };
let LANG = 'uz';
export const setLang = l => { LANG = DICT[l] ? l : 'uz'; document.documentElement.lang = LANG; };
export const addDict = (l, d) => Object.assign((DICT[l] ||= {}), d);
export function t(s, v) { let r = (DICT[LANG] && DICT[LANG][s]) || s; if (v) for (const k in v) r = r.split('{' + k + '}').join(v[k]); return r; }
export const LANGS = [['uz', 'O‘zbekcha', true], ['ru', 'Русский', false], ['en', 'English', false]];

// ---------- pul: butun son, 1/100 ulushlarda
export const CURS = ['UZS', 'USD', 'EUR', 'RUB'];
export const CUR_NAME = { UZS: 'So‘m', USD: 'AQSH dollari', EUR: 'Yevro', RUB: 'Rossiya rubli' };
export const CUR_SIGN = { UZS: 'so‘m', USD: '$', EUR: '€', RUB: '₽' };
export function parseMoney(str) {
  const s = String(str ?? '').replace(/[\s\u00a0\u202f']/g, '').replace(',', '.');
  if (!/^\d{1,12}(\.\d{0,2})?$/.test(s)) return null;
  const [i, f = ''] = s.split('.');
  return Number(i) * 100 + Number((f + '00').slice(0, 2));
}
const group = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0');
export function money(v, cur, o = {}) {
  if (v == null || !Number.isFinite(v)) return '—';
  const neg = v < 0, a = Math.abs(Math.round(v)), i = Math.floor(a / 100), f = a % 100;
  let s = group(i) + (f || o.dec ? ',' + String(f).padStart(2, '0') : '');
  const sign = o.sign ? (neg ? '−' : '+') : neg ? '−' : '';
  if (cur === 'USD' || cur === 'EUR') return sign + CUR_SIGN[cur] + s;
  return sign + s + ' ' + (CUR_SIGN[cur] || cur || '');
}
export function short(v, cur) { // grafiklar uchun: 1,2 mln
  const a = Math.abs(v) / 100, s = v < 0 ? '−' : '';
  const n = a >= 1e9 ? (a / 1e9).toFixed(a >= 1e10 ? 0 : 1) + ' mlrd' : a >= 1e6 ? (a / 1e6).toFixed(a >= 1e7 ? 0 : 1) + ' mln' : a >= 1e3 ? Math.round(a / 1e3) + ' ming' : String(Math.round(a));
  return s + n.replace('.', ',') + (cur && cur !== 'UZS' ? ' ' + CUR_SIGN[cur] : '');
}
export const toInput = v => (v == null ? '' : (v / 100).toFixed(2).replace(/\.00$/, '').replace(/\B(?=(\d{3})+(?!\d))/g, ' '));
export function rateStr(r) { const i = Math.floor(r / 1e6), f = String(r % 1e6).padStart(6, '0').replace(/0+$/, ''); return group(i) + (f ? ',' + f : ''); }
// Kurs: server bilan bir xil qoida (to‘g‘ri juftlik yoki teskari; bo‘lmasa null — qo‘shilmaydi)
const bdiv = (a, b) => { const q = a / b, r = a % b; return r * 2n >= b ? q + 1n : r * 2n <= -b ? q - 1n : q; };
export function convert(v, from, to, rates) {
  if (from === to) return v;
  const d = rates.find(r => r.from_cur === from && r.to_cur === to);
  if (d) return Number(bdiv(BigInt(v) * BigInt(d.rate), 1000000n));
  const i = rates.find(r => r.from_cur === to && r.to_cur === from);
  if (i) return Number(bdiv(BigInt(v) * 1000000n, BigInt(i.rate)));
  return null;
}
export function sumIn(items, base, rates) { // [{v, cur}] → { total, missing: {CUR: v} }
  let total = 0; const missing = {};
  for (const x of items) { const c = convert(x.v, x.cur, base, rates); if (c == null) missing[x.cur] = (missing[x.cur] || 0) + x.v; else total += c; }
  return { total, missing };
}

// ---------- sana
const MON = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];
const MON_T = ['Yanvar', 'Fevral', 'Mart', 'Aprel', 'May', 'Iyun', 'Iyul', 'Avgust', 'Sentabr', 'Oktabr', 'Noyabr', 'Dekabr'];
const WD = ['Yakshanba', 'Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba'];
const pad = n => String(n).padStart(2, '0');
export const ymd = d => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
export const pd = s => { const [y, m, d] = s.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)); };
export const addDays = (s, n) => { const d = pd(s); d.setUTCDate(d.getUTCDate() + n); return ymd(d); };
export const dim = (y, m) => new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
export const addMonths = (s, n) => { const d = pd(s), m = d.getUTCMonth() + n, y = d.getUTCFullYear() + Math.floor(m / 12), mm = ((m % 12) + 12) % 12; return ymd(new Date(Date.UTC(y, mm, Math.min(d.getUTCDate(), dim(y, mm))))); };
export const dateLong = s => { if (!s) return ''; const d = pd(s); return `${d.getUTCDate()}-${t(MON[d.getUTCMonth()])}, ${d.getUTCFullYear()}`; };
export const dateShort = s => { if (!s) return ''; const d = pd(s); return `${d.getUTCDate()}-${t(MON[d.getUTCMonth()])}`; };
export const weekday = s => t(WD[pd(s).getUTCDay()]);
export const monthTitle = p => { const [y, m] = p.split('-').map(Number); return `${t(MON_T[m - 1])} ${y}`; };
export const monShort = k => { const [y, m] = k.split('-').map(Number); return t(MON_T[m - 1]).slice(0, 3) + (k.length === 7 ? '' : ''); };
export function periodRange(period, start) {
  const [y, m] = period.split('-').map(Number);
  const from = ymd(new Date(Date.UTC(y, m - 1, Math.min(start, dim(y, m - 1)))));
  const ny = m === 12 ? y + 1 : y, nm = m === 12 ? 0 : m;
  return [from, addDays(ymd(new Date(Date.UTC(ny, nm, Math.min(start, dim(ny, nm))))), -1)];
}
export function periodOf(date, start) { const d = pd(date); let y = d.getUTCFullYear(), m = d.getUTCMonth(); if (d.getUTCDate() < Math.min(start, dim(y, m))) { m--; if (m < 0) { m = 11; y--; } } return `${y}-${pad(m + 1)}`; }
export const shiftPeriod = (p, n) => { let [y, m] = p.split('-').map(Number); m += n; while (m > 12) { m -= 12; y++; } while (m < 1) { m += 12; y--; } return `${y}-${pad(m)}`; };
export function rangeOf(kind, today, monthStart) { // dashboard va statistika davrlari
  if (kind === 'day') return [today, today];
  if (kind === 'week') { const wd = (pd(today).getUTCDay() + 6) % 7; const f = addDays(today, -wd); return [f, addDays(f, 6)]; }
  if (kind === 'year') return [today.slice(0, 4) + '-01-01', today.slice(0, 4) + '-12-31'];
  return periodRange(periodOf(today, monthStart), monthStart);
}
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
