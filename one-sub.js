// Olam — majburiy obuna (@onesuperapp). Telegram ichida server orqali tekshiriladi.
const CHANNEL = 'https://t.me/onesuperapp';
const OK_KEY = 'one-sub-ok', WEB_KEY = 'one-sub-web', NAME_KEY = 'olam-display-name';
const tg = () => window.Telegram?.WebApp;
const clean = s => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, 64);

// Ism endi so‘ralmaydi: Telegram nomi bo‘lsa, jimgina saqlanadi (bosh sahifadagi tugma bilan o‘zgartiriladi).
export function autoName() {
  try {
    if (clean(localStorage.getItem(NAME_KEY))) return;
    const u = tg()?.initDataUnsafe?.user;
    const n = u ? (clean(u.username) ? '@' + clean(u.username) : clean([u.first_name, u.last_name].filter(Boolean).join(' '))) : '';
    if (n) { localStorage.setItem(NAME_KEY, n); window.dispatchEvent(new Event('olam-name-changed')); }
  } catch {}
}

async function check(initData) {
  try {
    const r = await fetch('/api/bot?sub=1', { headers: { 'x-init-data': initData }, cache: 'no-store' });
    const j = await r.json().catch(() => ({}));
    if (r.ok && j.ok) return j.member ? 'yes' : 'no';
    return 'err';
  } catch { return 'err'; }
}

function openChannel() {
  const w = tg();
  try { if (w?.openTelegramLink && w.initData) { w.openTelegramLink(CHANNEL); return; } } catch {}
  window.open(CHANNEL, '_blank', 'noopener');
}

function overlay() {
  const o = document.createElement('div');
  o.className = 'name-overlay sub-overlay';
  o.innerHTML = `<section class="name-dialog sub-dialog" role="dialog" aria-modal="true" aria-labelledby="sub-title">
    <div class="name-dialog-icon">📢</div><span class="name-kicker">Olam’GA XUSH KELIBSIZ</span>
    <h1 id="sub-title">Kanalimizga obuna bo‘ling</h1>
    <p class="name-explain">Olam’dan foydalanish uchun @onesuperapp kanaliga obuna bo‘ling, so‘ng «Tekshirish» tugmasini bosing.</p>
    <p class="sub-msg" role="status" aria-live="polite"></p>
    <div class="name-actions sub-actions">
      <button type="button" class="name-continue sub-join">📢 Kanalga obuna bo‘lish</button>
      <button type="button" class="name-change sub-check">✅ Tekshirish</button>
    </div></section>`;
  document.body.append(o);
  document.documentElement.style.overflow = 'hidden';
  return o;
}
function close(o) { o.remove(); document.documentElement.style.overflow = ''; }

export async function subGate() {
  const initData = tg()?.initData || '';
  if (initData) {
    try { const t = Number(sessionStorage.getItem(OK_KEY)); if (t && Date.now() - t < 30 * 60e3) return; } catch {}
    const o = overlay();
    const msg = o.querySelector('.sub-msg'), btnCheck = o.querySelector('.sub-check');
    o.classList.add('sub-loading'); msg.textContent = 'Obuna tekshirilmoqda…';
    const pass = () => { try { sessionStorage.setItem(OK_KEY, String(Date.now())); } catch {} close(o); };
    const first = await check(initData);
    o.classList.remove('sub-loading');
    if (first === 'yes' || first === 'err') { pass(); return; }   // server ishlamasa foydalanuvchini bloklamaymiz
    msg.textContent = '';
    o.querySelector('.sub-join').addEventListener('click', openChannel);
    btnCheck.addEventListener('click', async () => {
      btnCheck.disabled = true; msg.textContent = 'Tekshirilmoqda…';
      const r = await check(initData);
      btnCheck.disabled = false;
      if (r === 'yes' || r === 'err') { pass(); return; }
      msg.textContent = '❌ Hali obuna bo‘lmagansiz. Avval kanalga obuna bo‘ling.';
      try { tg()?.HapticFeedback?.notificationOccurred('error'); } catch {}
    });
    return;
  }
  // Brauzerda (Telegram’siz) tekshirib bo‘lmaydi: kanalni ochgandan keyin davom etish mumkin.
  try { if (localStorage.getItem(WEB_KEY)) return; } catch {}
  const o = overlay();
  const msg = o.querySelector('.sub-msg'), btnCheck = o.querySelector('.sub-check');
  let opened = false;
  o.querySelector('.sub-join').addEventListener('click', () => { opened = true; openChannel(); msg.textContent = ''; });
  btnCheck.addEventListener('click', () => {
    if (!opened) { msg.textContent = 'Avval «Kanalga obuna bo‘lish» tugmasini bosing.'; return; }
    try { localStorage.setItem(WEB_KEY, '1'); } catch {}
    close(o);
  });
}
