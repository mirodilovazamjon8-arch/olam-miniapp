// Olam HOME — umumiy UI yordamchilari: oyna (sheet), nusxa olish, Telegram havolasi.
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const tg = () => window.Telegram?.WebApp;
export function sheet(title, html = '', { wide = false, cls = '' } = {}) {
  const m = document.createElement('div'); m.className = 'modal';
  m.innerHTML = `<div class="mbox sheet ${wide ? 'wide' : ''} ${cls}" role="dialog" aria-modal="true"><div class="sh-h"><h3>${esc(title)}</h3><button class="ib sh-x" aria-label="Yopish"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div><div class="sh-b">${html}</div></div>`;
  document.body.appendChild(m);
  const api = { el: m, body: m.querySelector('.sh-b'), closed: false, onClose: null, close() { if (api.closed) return; api.closed = true; m.remove(); api.onClose?.(); } };
  m.addEventListener('click', e => { if (e.target === m || e.target.closest('.sh-x')) api.close(); });
  return api;
}
export async function copyText(t) {
  try { await navigator.clipboard.writeText(t); return true; } catch { }
  try { const i = document.createElement('textarea'); i.value = t; i.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(i); i.select(); const ok = document.execCommand('copy'); i.remove(); return ok; } catch { return false; }
}
export function shareTelegram(url, text) {
  const link = `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text || '')}`;
  try { if (tg()?.openTelegramLink && tg().initData) { tg().openTelegramLink(link); return true; } } catch { }
  if (navigator.share) { navigator.share({ title: 'Olam HOME', text, url }).catch(() => { }); return true; }
  window.open(link, '_blank'); return true;
}
export const busy = (on, text = 'Tayyorlanmoqda…') => {
  let b = document.querySelector('.busy');
  if (!on) { b?.remove(); return; }
  if (!b) { b = document.createElement('div'); b.className = 'busy'; document.body.appendChild(b); }
  b.innerHTML = `<div><span class="spin"></span><b>${esc(text)}</b></div>`;
};
export const nextFrame = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 16)));
