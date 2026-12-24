// UI yordamchilari
export const $ = id => document.getElementById(id);
export const tg = window.Telegram?.WebApp;
export const tgUser = tg?.initDataUnsafe?.user || null;
export const fmt = n => Math.floor(n || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const coin = (n, cls = '') => `<span class="cval ${cls}"><span class="coin"></span>${fmt(n)}</span>`;

export function toast(msg, ms = 2000) {
  const t = $('toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), ms);
}
export function confirmBox(title, text, yes = 'Ha') {
  return new Promise(res => {
    $('cfTitle').textContent = title; $('cfText').textContent = text; $('cfYes').textContent = yes;
    const el = $('confirm'); el.classList.add('show');
    const done = v => { el.classList.remove('show'); $('cfYes').onclick = $('cfNo').onclick = null; res(v); };
    $('cfYes').onclick = () => done(true); $('cfNo').onclick = () => done(false);
  });
}
// Telegram ichida — ulashish oynasi, brauzerda — navigator.share yoki nusxa
export async function share(url, text) {
  const tgLink = `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`;
  try { if (tg?.openTelegramLink && tg.initData) { tg.openTelegramLink(tgLink); return 'tg'; } } catch {}
  try { if (navigator.share) { await navigator.share({ title: 'Olam SNAKE', text, url }); return 'native'; } } catch (e) { if (e?.name === 'AbortError') return 'abort'; }
  window.open(tgLink, '_blank');
  return 'web';
}
export async function copy(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch {}
  const ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
  document.body.appendChild(ta); ta.select();
  let ok = false; try { ok = document.execCommand('copy'); } catch {}
  ta.remove(); return ok;
}
export function playerName(Store) {
  const d = Store.get();
  if (d.name) return d.name;
  const n = tgUser ? [tgUser.first_name, tgUser.last_name].filter(Boolean).join(' ') : '';
  return (n || 'O‘yinchi').slice(0, 16);
}
export function setAva(el, name) {
  if (tgUser?.photo_url) {
    el.innerHTML = ''; const i = new Image(); i.src = tgUser.photo_url; i.alt = '';
    i.onerror = () => { el.textContent = (name[0] || 'O').toUpperCase(); }; el.appendChild(i);
  } else el.textContent = (name[0] || 'O').toUpperCase();
}
