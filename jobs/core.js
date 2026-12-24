// Olam JOBS — yadro: server bilan aloqa (Telegram initData), real vaqt, holat, til, UI yordamchilari, ikonlar.
import { tr } from './i18n.js?v=j2';

const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
const qs = new URLSearchParams(location.search);
export const API = (local && qs.get('api')) || 'https://playrell-mars.timaau90.workers.dev';
export const tg = window.Telegram?.WebApp;
if (local && qs.get('devinit')) sessionStorage.setItem('onejobs:dev-init', qs.get('devinit')); // faqat localhost sinovi
export const initData = () => tg?.initData || (local && sessionStorage.getItem('onejobs:dev-init')) || '';
export const inTelegram = () => !!initData();

// ---------- til (hozircha o‘zbekcha; ru/en lug‘ati i18n.js ga qo‘shiladi)
let LANG = 'uz';
try {
  const l = localStorage.getItem('olam-language');
  if (['uz', 'ru', 'en'].includes(l)) LANG = l;
} catch {}
export const lang = () => LANG;
export const t = (s, v) => {
  let out = tr(LANG, s);
  if (v) for (const k in v) out = out.replaceAll('{' + k + '}', v[k]);
  return out;
};

// ---------- holat
export const S = {
  me: null,
  company: null,
  counts: { notif: 0, msgs: 0, newApps: 0 },
  plan: {},
  ref: null,
  payments: null,
  ready: false,
  listeners: new Set()
};
export const emit = (ev, d) => S.listeners.forEach(f => f(ev, d));
export const on = f => (S.listeners.add(f), () => S.listeners.delete(f));
export const REF = {
  region: id => S.ref?.regions.find(r => r.id === id),
  regionName: id => REF.region(id)?.name || '',
  cat: id => S.ref?.categories.find(c => c.id === id),
  catName: id => REF.cat(id)?.name || '',
  pair: (list, id) => (S.ref?.[list] || []).find(x => x[0] === id)?.[1] || ''
};

// ---------- server
export class ApiError extends Error {
  constructor(status, j) {
    super(j?.message || t('Server bilan aloqa yo‘q'));
    this.status = status;
    this.code = j?.error || 'net';
    this.data = j || {};
  }
}
export async function call(op, body = {}, opt = {}) {
  if (!initData())
    throw new ApiError(401, {
      error: 'auth',
      message: t('Olam JOBS faqat Telegram ichida ishlaydi. @onesuperapp botini oching.')
    });
  let r;
  try {
    r = await fetch(`${API}/jobs/api/${op}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Init-Data': initData() },
      body: JSON.stringify(body),
      signal: opt.signal
    });
  } catch (e) {
    if (e.name === 'AbortError') throw e;
    throw new ApiError(0, { error: 'net', message: t('Internet aloqasi yo‘q. Qayta urinib ko‘ring.') });
  }
  let j = {};
  try {
    j = await r.json();
  } catch {}
  if (!r.ok) throw new ApiError(r.status, j);
  if (j.counts) setCounts(j.counts);
  return j;
}
export function setCounts(c) {
  S.counts = { ...S.counts, ...c };
  emit('counts', S.counts);
}

// ---------- real vaqt (WebSocket + zaxira so‘rov)
let ws = null,
  wsTimer = 0,
  pingT = 0,
  tries = 0;
export function connect() {
  if (!initData() || (ws && ws.readyState <= 1)) return;
  try {
    ws = new WebSocket(API.replace(/^http/, 'ws') + '/jobs/ws?init=' + encodeURIComponent(initData()));
  } catch {
    return retry();
  }
  ws.onopen = () => {
    tries = 0;
    clearInterval(pingT);
    pingT = setInterval(() => ws?.readyState === 1 && ws.send('{"t":"ping"}'), 25000);
    emit('ws', true);
  };
  ws.onmessage = e => {
    let m;
    try {
      m = JSON.parse(e.data);
    } catch {
      return;
    }
    if (m.t === 'pong') return;
    if (m.t === 'msg' || m.t === 'notif' || m.t === 'counts') refreshCounts();
    emit('rt', m);
  };
  ws.onclose = () => {
    clearInterval(pingT);
    emit('ws', false);
    retry();
  };
  ws.onerror = () => {};
}
function retry() {
  clearTimeout(wsTimer);
  wsTimer = setTimeout(connect, Math.min(30000, 1500 * 2 ** tries++));
}
export const wsLive = () => ws?.readyState === 1;
export function sendWs(o) {
  if (ws?.readyState === 1) ws.send(JSON.stringify(o));
}
let cT = 0;
export function refreshCounts() {
  clearTimeout(cT);
  cT = setTimeout(
    () =>
      call('profile.get')
        .then(j => {
          S.me = j.me;
          S.company = j.company;
          S.plan = j.plan;
        })
        .catch(() => {}),
    400
  );
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') {
    connect();
    refreshCounts();
  }
});

// ---------- formatlash
export const esc = s =>
  String(s ?? '').replace(
    /[&<>"']/g,
    c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
  );
export const nl = s => esc(s).replace(/\n/g, '<br>');
export const money = n => String(Math.round(n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
export function salary(v) {
  if (v.negotiable && !v.salary_min && !v.salary_max) return t('Maosh kelishiladi');
  const a = v.salary_min,
    b = v.salary_max;
  const m = x =>
    x >= 1e6 ? (Math.round(x / 1e5) / 10).toString().replace('.', ',') + ' ' + t('mln') : money(x);
  if (a && b) return `${m(a)} – ${m(b)} ${t('so‘m')}`;
  if (a) return `${t('{n} dan', { n: m(a) })} ${t('so‘m')}`;
  if (b) return `${t('{n} gacha', { n: m(b) })} ${t('so‘m')}`;
  return t('Maosh kelishiladi');
}
export function ago(ts) {
  const d = (Date.now() - ts) / 1000;
  if (d < 60) return t('hozirgina');
  if (d < 3600) return t('{n} daqiqa oldin', { n: Math.floor(d / 60) });
  if (d < 86400) return t('{n} soat oldin', { n: Math.floor(d / 3600) });
  if (d < 86400 * 2) return t('kecha');
  if (d < 86400 * 30) return t('{n} kun oldin', { n: Math.floor(d / 86400) });
  return date(ts);
}
const MON = [
  'yanvar',
  'fevral',
  'mart',
  'aprel',
  'may',
  'iyun',
  'iyul',
  'avgust',
  'sentabr',
  'oktabr',
  'noyabr',
  'dekabr'
];
export const date = ts => {
  const d = new Date(ts);
  return `${d.getDate()}-${t(MON[d.getMonth()])}${d.getFullYear() !== new Date().getFullYear() ? ' ' + d.getFullYear() : ''}`;
};
export const time = ts => new Date(ts).toTimeString().slice(0, 5);
export const initials = n =>
  (
    String(n || '?')
      .trim()
      .split(/\s+/)
      .map(w => w[0])
      .slice(0, 2)
      .join('') || '?'
  ).toUpperCase();
export const phoneFmt = p => {
  const m = /^\+998(\d{2})(\d{3})(\d{2})(\d{2})$/.exec(p || '');
  return m ? `+998 ${m[1]} ${m[2]} ${m[3]} ${m[4]}` : p || '';
};
export const fold = s =>
  String(s || '')
    .toLowerCase()
    .replace(/[‘’ʻʼ`´']/g, "'");
export const fixUz = s => String(s || '').replace(/([OoGg])['`ʻʼ’]/g, '$1‘');

// ---------- UI yordamchilari
export const $ = (s, el = document) => el.querySelector(s);
export const $$ = (s, el = document) => [...el.querySelectorAll(s)];
export function haptic(k = 'light') {
  try {
    if (k === 'ok' || k === 'error' || k === 'warning')
      tg?.HapticFeedback?.notificationOccurred(k === 'ok' ? 'success' : k);
    else tg?.HapticFeedback?.impactOccurred(k);
  } catch {}
}
let toastT = 0;
export function toast(msg, kind = '') {
  let el = $('#toast');
  if (!el) {
    el = document.createElement('div');
    el.id = 'toast';
    el.setAttribute('role', 'status');
    document.body.append(el);
  }
  el.className = 'toast show ' + kind;
  el.textContent = msg;
  clearTimeout(toastT);
  toastT = setTimeout(() => (el.className = 'toast ' + kind), 2800);
  if (kind === 'err') haptic('error');
}
export const errMsg = e => (e?.name === 'AbortError' ? '' : e?.message || t('Xatolik yuz berdi'));
export function sheet(html, opt = {}) {
  const wrap = document.createElement('div');
  wrap.className = 'sheet-wrap';
  wrap.innerHTML = `<div class="sheet-bg" data-close></div><div class="sheet ${opt.cls || ''}" role="dialog" aria-modal="true"><div class="sheet-grip"></div>${opt.title ? `<div class="sheet-head"><h3>${esc(opt.title)}</h3><button class="icon-btn" data-close aria-label="${t('Yopish')}">${ic('x')}</button></div>` : ''}<div class="sheet-body">${html}</div></div>`;
  document.body.append(wrap);
  requestAnimationFrame(() => wrap.classList.add('open'));
  const close = () => {
    wrap.classList.remove('open');
    setTimeout(() => wrap.remove(), 250);
    opt.onClose?.();
    removeEventListener('hashchange', close);
  };
  wrap.addEventListener('click', e => {
    if (e.target.closest('[data-close]')) close();
  });
  addEventListener('hashchange', close);
  wrap.close = close;
  return wrap;
}
export function confirmBox(text, okLabel = t('Ha'), danger = false) {
  return new Promise(res => {
    const s = sheet(
      `<p class="confirm-text">${esc(text)}</p><div class="row gap"><button class="btn ghost grow" data-no>${t('Bekor qilish')}</button><button class="btn grow ${danger ? 'danger' : ''}" data-yes>${esc(okLabel)}</button></div>`,
      { onClose: () => res(false) }
    );
    s.querySelector('[data-yes]').onclick = () => {
      res(true);
      s.close();
    };
    s.querySelector('[data-no]').onclick = () => s.close();
  });
}
export function pick(title, options, current) {
  // options: [[value,label,sub?]]
  return new Promise(res => {
    let done = false;
    const s = sheet(
      `${options.length > 8 ? `<input class="input search-in" placeholder="${t('Qidirish')}…" data-filter>` : ''}<div class="pick-list">${options.map(([v, l, sub]) => `<button class="pick ${v === current ? 'on' : ''}" data-v="${esc(v)}"><span>${esc(l)}${sub ? `<small>${esc(sub)}</small>` : ''}</span>${v === current ? ic('check') : ''}</button>`).join('')}</div>`,
      {
        title,
        onClose: () => !done && res(undefined)
      }
    );
    s.addEventListener('click', e => {
      const b = e.target.closest('[data-v]');
      if (!b) return;
      done = true;
      res(b.dataset.v);
      s.close();
    });
    const f = s.querySelector('[data-filter]');
    if (f)
      f.oninput = () => {
        const q = fold(f.value);
        s.querySelectorAll('.pick').forEach(b => (b.hidden = q && !fold(b.textContent).includes(q)));
      };
  });
}
export const loading = (n = 3) => `<div class="skel-list">${'<div class="skel"></div>'.repeat(n)}</div>`;
export const empty = (icon, title, sub = '', action = '') =>
  `<div class="empty"><div class="empty-ic">${ic(icon)}</div><h4>${esc(title)}</h4>${sub ? `<p>${esc(sub)}</p>` : ''}${action}</div>`;
export const errorBox = (e, retry = true) =>
  `<div class="empty err"><div class="empty-ic">${ic('alert')}</div><h4>${esc(errMsg(e))}</h4>${retry ? `<button class="btn ghost sm" data-retry>${t('Qayta urinish')}</button>` : ''}</div>`;

// ---------- fayllar
export function readFile(file) {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(String(r.result).split(',')[1]);
    r.onerror = () => rej(new Error(t('Faylni o‘qib bo‘lmadi')));
    r.readAsDataURL(file);
  });
}
export async function compressImage(file, max = 1600, q = 0.82) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = () => rej(new Error(t('Rasmni ochib bo‘lmadi')));
      i.src = url;
    });
    const k = Math.min(1, max / Math.max(img.width, img.height));
    const c = document.createElement('canvas');
    c.width = Math.round(img.width * k);
    c.height = Math.round(img.height * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    const blob = await new Promise(res => c.toBlob(res, 'image/jpeg', q));
    return { name: file.name.replace(/\.\w+$/, '') + '.jpg', mime: 'image/jpeg', b64: await readFile(blob) };
  } finally {
    URL.revokeObjectURL(url);
  }
}
export async function fileToPayload(file) {
  if (/^image\/(jpeg|png|webp|heic|heif)$/.test(file.type)) return compressImage(file);
  if (file.size > 5 * 1024 * 1024) throw new Error(t('Fayl hajmi 5 MB dan oshmasin'));
  return { name: file.name, mime: file.type || 'application/octet-stream', b64: await readFile(file) };
}
export function chooseFile(accept) {
  return new Promise(res => {
    const i = document.createElement('input');
    i.type = 'file';
    i.accept = accept;
    i.onchange = () => res(i.files?.[0] || null);
    i.click();
  });
}
export function openLink(url) {
  if (/^https:\/\/t\.me\//.test(url) && tg?.openTelegramLink) tg.openTelegramLink(url);
  else if (tg?.openLink) tg.openLink(url);
  else window.open(url, '_blank', 'noopener');
}

// ---------- ikonlar (inline SVG)
const P = {
  home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  bookmark: '<path d="M6 3h12v18l-6-4-6 4z"/>',
  chat: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
  brief:
    '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18"/>',
  users:
    '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c1-3.5 3.5-5 6.5-5s5.5 1.5 6.5 5"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 15c2 .6 3.2 2.2 3.8 5"/>',
  bell: '<path d="M6 16V11a6 6 0 1 1 12 0v5l2 2H4z"/><path d="M10 21h4"/>',
  pin: '<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  wallet:
    '<path d="M3 7a2 2 0 0 1 2-2h13v4"/><rect x="3" y="7" width="18" height="13" rx="2"/><circle cx="16.5" cy="13.5" r="1.3"/>',
  star: '<path d="m12 3 2.8 5.8 6.2.9-4.5 4.4 1 6.2L12 17.4l-5.5 2.9 1-6.2L3 9.7l6.2-.9z"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  verified:
    '<path d="M12 2.5 14.6 4l3 .1.9 2.9 2.2 2-1 2.9 1 2.9-2.2 2-.9 2.9-3 .1L12 21.5 9.4 20l-3-.1-.9-2.9-2.2-2 1-2.9-1-2.9 2.2-2 .9-2.9 3-.1z"/><path d="m8.5 12 2.3 2.3 4.7-4.6"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  back: '<path d="M15 5 8 12l7 7"/>',
  chev: '<path d="m9 5 7 7-7 7"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  filter: '<path d="M4 5h16M7 12h10M10 19h4"/>',
  send: '<path d="M4 12 20 4l-6 16-3-7z"/><path d="m11 13 9-9"/>',
  clip: '<path d="m20 11.5-8.5 8.5a5 5 0 0 1-7-7L13 4.5a3.3 3.3 0 0 1 4.7 4.7L9.3 17.6a1.7 1.7 0 0 1-2.4-2.4l7.8-7.8"/>',
  image:
    '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-8 9"/>',
  file: '<path d="M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8z"/><path d="M14 3v5h5M8 13h8M8 17h5"/>',
  doc: '<path d="M7 3h7l5 5v12a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z"/><path d="M14 3v5h5M9 12h6M9 16h6"/>',
  phone:
    '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A16 16 0 0 1 4 5a1 1 0 0 1 1-1z"/>',
  globe:
    '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z"/>',
  building:
    '<path d="M4 21V5a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v16M15 9h4a1 1 0 0 1 1 1v11M3 21h18M8 8h3M8 12h3M8 16h3"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  pause: '<rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/>',
  play: '<path d="M7 5v14l12-7z"/>',
  eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  eyeoff:
    '<path d="M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4M6.2 6.2A17 17 0 0 0 2 12s3.6 7 10 7a10 10 0 0 0 5.8-1.8"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
  flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
  block: '<circle cx="12" cy="12" r="9"/><path d="m5.6 5.6 12.8 12.8"/>',
  more: '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',
  alert: '<circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.5M12 16.5v.01"/>',
  spark: '<path d="M12 3c.6 4.6 2.4 6.4 7 7-4.6.6-6.4 2.4-7 7-.6-4.6-2.4-6.4-7-7 4.6-.6 6.4-2.4 7-7z"/>',
  crown: '<path d="m3 8 4.5 4L12 5l4.5 7L21 8l-2 11H5z"/>',
  swap: '<path d="M7 4 3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  inbox: '<path d="M3 13h5l1.5 3h5L16 13h5M5 5h14l2 8v6a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-6z"/>',
  logout: '<path d="M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4M10 8l-4 4 4 4M6 12h10"/>',
  camera:
    '<path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.5" r="3.5"/>',
  download: '<path d="M12 4v11M7 10.5l5 5 5-5M5 20h14"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7L11.5 6.8"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1.5-1.5"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.01"/>',
  shield: '<path d="M12 3 4 6v6c0 4.5 3.3 8 8 9 4.7-1 8-4.5 8-9V6z"/><path d="m8.5 12 2.5 2.5 4.5-4.5"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/>'
};
export const ic = (n, cls = '') =>
  `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true">${P[n] || P.info}</svg>`;
