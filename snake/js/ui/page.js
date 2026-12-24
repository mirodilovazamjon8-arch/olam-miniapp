// Sahifa qolipi: sarlavha + orqaga tugmasi + (ixtiyoriy) Olam Coin balansi + tana.
import { register } from './router.js';
import { Store } from '../storage.js';
import { fmt } from './common.js';

export function makePage(id, title, { coins = false, render, leave, onClick } = {}) {
  const sec = document.createElement('section');
  sec.id = id; sec.className = 'screen page';
  sec.innerHTML = `<header class="page-head"><button class="round-btn" data-back data-sfx aria-label="Orqaga">‹</button><h2>${title}</h2>${coins ? '<button class="pill coins" data-go="market" data-sfx><span class="coin"></span><b data-coins>0</b></button>' : '<span class="ph-r"></span>'}</header><div class="page-body" id="${id}Body"></div>`;
  document.getElementById('pages').appendChild(sec);
  const body = sec.querySelector('.page-body');
  if (onClick) body.addEventListener('click', e => { const a = e.target.closest('[data-act]'); if (a && !a.disabled) onClick(a.dataset.act, a, e); });
  register(id, { kind: 'page', render: () => { render?.(body); refreshCoins(); }, leave });
  return body;
}
export function refreshCoins() {
  const c = fmt(Store.get().coins);
  document.querySelectorAll('[data-coins]').forEach(el => { el.textContent = c; });
}
export const tabs = (list, cur) => `<div class="tabs">${list.map(([id, label]) => `<button data-act="tab" data-tab="${id}" class="${id === cur ? 'on' : ''}" data-sfx>${label}</button>`).join('')}</div>`;
export const bar = (pct, cls = '') => `<div class="pbar ${cls}"><i style="width:${Math.max(0, Math.min(100, pct * 100)).toFixed(1)}%"></i></div>`;
