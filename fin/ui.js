// Olam Finance — umumiy holat va UI yordamchilari (pastdan chiquvchi oyna, bildirish, tasdiqlash, shakl maydonlari).
import { call, t, esc, money, parseMoney, toInput, CURS, CUR_SIGN, tg } from './core.js?v=f2';
import { icon, CAT_ICONS } from './icons.js?v=f2';

export const S = { st: null, busy: false, hide: localStorage.getItem('onefin:hide') === '1', dash: localStorage.getItem('onefin:dash') || 'month' };
const listeners = new Set();
export const onChange = f => listeners.add(f);
export async function reload() { S.st = await call('state', null, { tz: -new Date().getTimezoneOffset() }); listeners.forEach(f => f()); return S.st; }
export const P = () => S.st.profile;
export const base = () => S.st.profile.base_cur;
export const accById = id => S.st.accounts.find(a => a.id === id);
export const catById = id => S.st.categories.find(c => c.id === id);
export const cats = kind => S.st.categories.filter(c => c.kind === kind);
export const activeAccs = () => S.st.accounts.filter(a => !a.archived);
export const m = (v, cur, o) => (S.hide && !o?.show ? '•••••' : money(v, cur, o));
export const haptic = (k = 'light') => { try { k === 'ok' || k === 'err' ? tg?.HapticFeedback?.notificationOccurred(k === 'ok' ? 'success' : 'error') : tg?.HapticFeedback?.impactOccurred(k); } catch {} };

export const ACC_TYPE = { cash: 'Naqd pul', card: 'Bank kartasi', savings: 'Jamg‘arma', other: 'Boshqa' };
export const ACC_ICON = { cash: 'cash', card: 'card', savings: 'savings', other: 'wallet' };
export const METHOD = { cash: 'Naqd', card: 'Karta', transfer: 'O‘tkazma', other: 'Boshqa' };
export const COLORS = ['#A98BFF', '#7C5CFF', '#3B82F6', '#06B6D4', '#14B8A6', '#22C55E', '#84CC16', '#F59E0B', '#F97316', '#EF4444', '#EC4899', '#9CA3AF'];

export function catChip(c, size = 40) {
  const col = c?.color || '#9CA3AF';
  return `<span class="cic" style="--c:${col};width:${size}px;height:${size}px">${icon(c?.icon || 'dots', Math.round(size * 0.5))}</span>`;
}
export function accChip(a, size = 40) { return `<span class="cic" style="--c:${a?.color || '#A98BFF'};width:${size}px;height:${size}px">${icon(ACC_ICON[a?.type] || 'wallet', Math.round(size * 0.5))}</span>`; }

// ---------- bildirish (toast)
let toastT;
export function toast(msg, kind = '') {
  let el = document.getElementById('toast');
  if (!el) { el = document.createElement('div'); el.id = 'toast'; el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite'); document.body.append(el); }
  el.className = 'toast show ' + kind; el.innerHTML = (kind === 'err' ? icon('alert', 18) : kind === 'ok' ? icon('check', 18) : icon('info', 18)) + `<span>${esc(msg)}</span>`;
  clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('show'), kind === 'err' ? 4200 : 2400);
  if (kind) haptic(kind);
}

// ---------- pastdan chiquvchi oyna
const stack = [];
export function sheet(html, mount, o = {}) {
  const wrap = document.createElement('div'); wrap.className = 'sh-wrap';
  wrap.innerHTML = `<div class="sh-bg" data-x></div><section class="sheet${o.tall ? ' tall' : ''}" role="dialog" aria-modal="true"><div class="sh-grab"></div>${html}</section>`;
  document.body.append(wrap); stack.push(wrap); document.body.classList.add('noscroll');
  requestAnimationFrame(() => wrap.classList.add('on'));
  const close = () => closeSheet(wrap);
  wrap.addEventListener('click', e => { if (e.target.closest('[data-x]')) close(); });
  wrap.close = close;
  try { tg?.BackButton?.show(); } catch {}
  mount?.(wrap.querySelector('.sheet'), close);
  setTimeout(() => wrap.querySelector('[autofocus]')?.focus(), 260);
  return wrap;
}
export function closeSheet(w = stack[stack.length - 1]) {
  if (!w) return; const i = stack.indexOf(w); if (i >= 0) stack.splice(i, 1);
  w.classList.remove('on'); setTimeout(() => w.remove(), 230);
  if (!stack.length) document.body.classList.remove('noscroll');
  window.dispatchEvent(new Event('fin:sheet'));
}
export const sheetOpen = () => stack.length > 0;
export const sheetHead = (title, sub = '') => `<header class="sh-head"><div><h3>${esc(title)}</h3>${sub ? `<p>${esc(sub)}</p>` : ''}</div><button class="ib" data-x aria-label="${t('Yopish')}">${icon('x', 20)}</button></header>`;

export function confirmBox(title, text, okLabel = t('Ha'), danger = true) {
  return new Promise(res => {
    let done = false;
    const w = sheet(`${sheetHead(title)}<p class="sh-text">${esc(text)}</p><div class="sh-actions"><button class="btn ghost" data-no>${t('Bekor qilish')}</button><button class="btn ${danger ? 'danger' : 'pri'}" data-yes>${esc(okLabel)}</button></div>`, (el, close) => {
      el.querySelector('[data-no]').onclick = () => { done = true; close(); res(false); };
      el.querySelector('[data-yes]').onclick = () => { done = true; close(); res(true); };
    });
    const obs = () => { if (!document.body.contains(w)) { window.removeEventListener('fin:sheet', obs); if (!done) res(false); } };
    window.addEventListener('fin:sheet', obs);
  });
}

// ---------- shakl maydonlari
export const field = (label, inner, hint = '') => `<label class="fld"><span>${esc(label)}</span>${inner}${hint ? `<small>${hint}</small>` : ''}</label>`;
export const moneyInput = (name, v, o = {}) => `<input class="inp amt${o.big ? ' big' : ''}" name="${name}" inputmode="decimal" autocomplete="off" placeholder="${o.ph || '0'}" value="${v != null ? esc(toInput(v)) : ''}"${o.autofocus ? ' autofocus' : ''}>`;
export const textInput = (name, v, o = {}) => `<input class="inp" name="${name}" type="${o.type || 'text'}" ${o.max ? `maxlength="${o.max}"` : ''} placeholder="${esc(o.ph || '')}" value="${esc(v ?? '')}"${o.attr || ''}>`;
export const select = (name, opts, v) => `<div class="sel"><select class="inp" name="${name}">${opts.map(([val, lab, dis]) => `<option value="${esc(val)}"${String(val) === String(v ?? '') ? ' selected' : ''}${dis ? ' disabled' : ''}>${esc(lab)}</option>`).join('')}</select>${icon('down', 16)}</div>`;
export const curSelect = (name, v) => select(name, CURS.map(c => [c, c]), v);
export const accOptions = (incArchived, curId) => S.st.accounts.filter(a => !a.archived || incArchived || a.id === curId).map(a => [a.id, `${a.name} · ${money(a.balance, a.currency)}${a.archived ? ' · arxiv' : ''}`]);
export const seg = (name, opts, v) => `<div class="seg" data-seg="${name}">${opts.map(([val, lab]) => `<button type="button" class="${val === v ? 'on' : ''}" data-v="${esc(val)}">${esc(lab)}</button>`).join('')}</div>`;
export function bindSeg(root, cb) {
  root.querySelectorAll('[data-seg]').forEach(s => s.addEventListener('click', e => { const b = e.target.closest('button[data-v]'); if (!b) return; s.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); haptic(); cb?.(s.dataset.seg, b.dataset.v); }));
}
export const segVal = (root, name) => root.querySelector(`[data-seg="${name}"] .on`)?.dataset.v;
export function bindMoney(root) { // jonli guruhlash: 1 250 000,50
  root.querySelectorAll('input.amt').forEach(inp => inp.addEventListener('input', () => {
    const pos = inp.value.length - inp.selectionStart;
    let s = inp.value.replace(/[^\d.,]/g, '').replace(',', '.'); const i = s.indexOf('.'); if (i >= 0) s = s.slice(0, i + 1) + s.slice(i + 1).replace(/\./g, '').slice(0, 2);
    const [a, b] = s.split('.'); const g = (a || '').replace(/^0+(?=\d)/, '').replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    inp.value = g + (b != null ? ',' + b : ''); const np = Math.max(0, inp.value.length - pos); inp.setSelectionRange(np, np);
  }));
}
export const readMoney = (root, name) => parseMoney(root.querySelector(`[name="${name}"]`)?.value.replace(',', '.'));
export const val = (root, name) => root.querySelector(`[name="${name}"]`)?.value ?? '';
export function iconPicker(name, v, list = CAT_ICONS) { return `<div class="icgrid" data-pick="${name}">${list.map(n => `<button type="button" class="${n === v ? 'on' : ''}" data-v="${n}" aria-label="${n}">${icon(n, 20)}</button>`).join('')}</div>`; }
export function colorPicker(name, v) { return `<div class="colgrid" data-pick="${name}">${COLORS.map(c => `<button type="button" class="${c === v ? 'on' : ''}" data-v="${c}" style="--c:${c}" aria-label="${c}"></button>`).join('')}</div>`; }
export function bindPick(root, cb) { root.querySelectorAll('[data-pick]').forEach(g => g.addEventListener('click', e => { const b = e.target.closest('button[data-v]'); if (!b) return; g.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); haptic(); cb?.(g.dataset.pick, b.dataset.v); })); }
export const picked = (root, name) => root.querySelector(`[data-pick="${name}"] .on`)?.dataset.v;

// Saqlash tugmasi: yuklanish holati, xato xabari, muvaffaqiyat
export async function busy(btn, fn) {
  if (!btn || btn.disabled) return;
  const old = btn.innerHTML; btn.disabled = true; btn.innerHTML = '<span class="spin sm"></span>';
  try { return await fn(); } catch (e) { toast(e.message || t('Xatolik'), 'err'); if (e.code === 'no_rate') setTimeout(() => toast(t('Profil → Valyuta kurslari bo‘limida kurs kiriting'), 'err'), 2200); throw e; } finally { if (document.body.contains(btn)) { btn.disabled = false; btn.innerHTML = old; } }
}
export const empty = (ic, title, text, action = '') => `<div class="empty">${icon(ic, 34, 1.5)}<b>${esc(title)}</b><p>${esc(text)}</p>${action}</div>`;
export const loading = () => '<div class="loading"><span class="spin"></span></div>';
export const errBox = (msg, retry = true) => `<div class="empty err">${icon('alert', 32, 1.5)}<b>${t('Yuklab bo‘lmadi')}</b><p>${esc(msg)}</p>${retry ? `<button class="btn ghost sm" data-act="retry">${t('Qayta urinish')}</button>` : ''}</div>`;
