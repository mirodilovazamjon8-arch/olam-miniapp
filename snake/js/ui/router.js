// Ekranlar marshrutizatori: silliq almashinuv (oldinga — o‘ngdan, orqaga — chapdan), Telegram BackButton.
import { tg } from './common.js';

const defs = new Map();          // name → { el, kind: 'home'|'page'|'modal'|'hud', render, leave }
export const R = { current: null, stack: [], keepHud: () => false, onBack: null, onChange: null };

export function register(name, def) { defs.set(name, { el: document.getElementById(name), kind: 'page', ...def }); }
export const kindOf = name => defs.get(name)?.kind;

function visible(name, target) { return name === target || (name === 'hud' && R.keepHud(target)); }

export function go(name, { back = false, replace = false } = {}) {
  const prev = R.current;
  if (prev === name) { defs.get(name)?.render?.(); return; }
  if (!replace && !back && prev) R.stack.push(prev);
  R.current = name;
  for (const [n, d] of defs) {
    const on = visible(n, name);
    if (on) {
      if (!d.el.classList.contains('show') || d.el.classList.contains('leaving')) {
        d.el.classList.remove('leaving', 'anim-fwd', 'anim-back');
        d.el.classList.add('show'); void d.el.offsetWidth;
        if (n === name) d.el.classList.add(back ? 'anim-back' : 'anim-fwd');
      }
    } else if (d.el.classList.contains('show') && !d.el.classList.contains('leaving')) {
      d.el.classList.add('leaving'); d.el.classList.remove('anim-fwd', 'anim-back');
      setTimeout(() => { if (!visible(n, R.current)) d.el.classList.remove('show', 'leaving'); else d.el.classList.remove('leaving'); }, 220);
      if (n === prev) d.leave?.();
    }
  }
  defs.get(name)?.render?.();
  syncBack();
  R.onChange?.(name, prev);
}
export function back() {
  if (R.onBack && R.onBack(R.current) === true) return;
  const prev = R.stack.pop() || 'home';
  go(prev, { back: true });
}
export function resetTo(name) { R.stack = []; go(name, { replace: true }); }

function syncBack() {
  try {
    const k = defs.get(R.current)?.kind;
    (k === 'page') ? tg?.BackButton?.show() : tg?.BackButton?.hide();
  } catch {}
}
export function initRouter() {
  try { tg?.BackButton?.onClick(() => back()); } catch {}
  document.addEventListener('click', e => {
    const goEl = e.target.closest('[data-go]'); if (goEl) { e.preventDefault(); go(goEl.dataset.go); }
    if (e.target.closest('[data-back]')) back();
  });
}
