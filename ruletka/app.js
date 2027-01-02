/* =====================================================================
   ONE COIN — Sovg'a ruletkasi (klient)
   Hamma natija serverda: bu fayl faqat ko'rsatadi va animatsiya qiladi.
   ===================================================================== */
const API = 'https://one-coin.timaau90.workers.dev';
const COIN = '../assets/one-coin-256.png';
const COIN_S = '../assets/one-coin-small.svg';

const $ = (id) => document.getElementById(id);
const el = {
  blocked: $('blocked'), loading: $('loading'), main: $('main'),
  date: $('dateLbl'), reel: $('reel'), track: $('reelTrack'), frame: $('frame'),
  spinBtn: $('spinBtn'), hint: $('spinHint'), result: $('result'),
  balChip: $('balVal'), ptable: $('ptable'), tableNote: $('tableNote'),
  shopPrem: $('shopPremium'), shopGifts: $('shopGifts'),
  rateTop: $('rateTop'), rateRich: $('rateRich'),
  meName: $('meName'), meId: $('meId'), meBal: $('meBal'), meStreak: $('meStreak'),
  meSpins: $('meSpins'), hist: $('histList'), gameToday: $('gameToday'),
  nav: $('nav'), betTabs: $('betTabs'), title: $('pageTitle'),
  winModal: $('winModal'), winCard: $('winCard'), winTitle: $('winTitle'),
  winAmount: $('winAmount'), winOk: $('winOk'), confetti: $('confetti')
};

const S = {
  init: '', me: null, tab: 'free', cfg: null, hist: [], name: '',
  spinning: false, pane: 'game', trackX: 0, cdTimer: 0, tickAt: 0
};

const FREE_TABLE = [
  { amount: 5, pct: 40 }, { amount: 10, pct: 30 }, { amount: 20, pct: 18 },
  { amount: 50, pct: 8 }, { amount: 100, pct: 3.5 }, { amount: 500, pct: 0.5 }
];
const PAID_TABLE = [
  { mult: 0, pct: 50 }, { mult: 0.5, pct: 23.1 }, { mult: 1, pct: 16.9 },
  { mult: 2, pct: 7.7 }, { mult: 5, pct: 2.1 }, { mult: 10, pct: 0.2 }
];

/* ------------------------------------------------------------ telegram */
function tgInit() {
  try {
    const t = window.Telegram && window.Telegram.WebApp;
    if (t && t.initData) return t.initData;
  } catch (e) {}
  const qs = new URLSearchParams(location.search);
  return qs.get('initData') || '';
}

function tgStartParam() {
  try {
    const t = window.Telegram && window.Telegram.WebApp;
    return (t && t.initDataUnsafe && t.initDataUnsafe.start_param) || '';
  } catch (e) { return ''; }
}

/* Bosh sahifa (assets/one-home.js) bilan bir xil ism manbasi:
   avval saqlangan ism, keyin Telegram @username, keyin first_name+last_name */
function homeName() {
  let saved = '';
  try { saved = (localStorage.getItem('one_name_v1') || '').trim(); } catch (e) {}
  if (saved) return saved.slice(0, 32);
  try {
    const t = window.Telegram && window.Telegram.WebApp;
    const u = t && t.initDataUnsafe && t.initDataUnsafe.user;
    if (u) {
      if (u.username) return ('@' + u.username).slice(0, 32);
      const full = [u.first_name, u.last_name].filter(Boolean).join(' ').trim();
      if (full) return full.slice(0, 32);
    }
  } catch (e) {}
  /* zaxira: initData ichidagi user (WebApp.initDataUnsafe bo'sh bo'lsa) */
  try {
    const raw = new URLSearchParams(S.init).get('user');
    if (raw) {
      const u = JSON.parse(raw);
      if (u.username) return ('@' + u.username).slice(0, 32);
      const full = [u.first_name, u.last_name].filter(Boolean).join(' ').trim();
      if (full) return full.slice(0, 32);
    }
  } catch (e) {}
  return 'Mehmon';
}

function haptic(type, style) {
  try {
    const t = window.Telegram && window.Telegram.WebApp;
    const h = t && t.HapticFeedback;
    if (!h) return;
    if (type === 'impact') h.impactOccurred(style || 'light');
    else if (type === 'success') h.notificationOccurred('success');
    else if (type === 'warning') h.notificationOccurred('warning');
    else if (type === 'select') h.selectionChanged();
  } catch (e) {}
}

/* ------------------------------------------------------------ api */
async function api(path, body) {
  const r = await fetch(API + path, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ initData: S.init, name: S.name, ...(body || {}) })
  });
  return r.json().catch(() => ({ ok: false, code: 'json' }));
}

/* ------------------------------------------------------------ format */
const fmtN = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
const coin = (n) => fmtN(n);
const p2 = (x) => String(x).padStart(2, '0');
function fmtDate(ts) {
  const d = new Date(ts);
  return p2(d.getDate()) + '.' + p2(d.getMonth() + 1) + '.' + d.getFullYear();
}
function fmtTime(ts) {
  const d = new Date(ts);
  return p2(d.getHours()) + ':' + p2(d.getMinutes());
}

const KIND_TXT = {
  daily: 'Kunlik kirish', spin_cost: 'Aylantirish', spin_win: 'Yutuq',
  game: "O'yin uchun", invite: "Do'st taklifi", order: 'Buyurtma',
  refund: 'Buyurtma qaytdi', grant: 'Tuzatish'
};

/* ------------------------------------------------------------ bepul taymer */
const TASH_OFF = 5 * 3600 * 1000; /* Asia/Tashkent = UTC+5 */
function nextFreeAt() {
  const t = Date.now() + TASH_OFF;
  const day = Math.floor(t / 86400000);
  return (day + 1) * 86400000 - TASH_OFF;
}
function cdText() {
  let s = Math.max(0, Math.floor((nextFreeAt() - Date.now()) / 1000));
  const h = Math.floor(s / 3600); s -= h * 3600;
  const m = Math.floor(s / 60); s -= m * 60;
  return p2(h) + ':' + p2(m) + ':' + p2(s);
}
function startCd() {
  if (S.cdTimer) return;
  S.cdTimer = setInterval(() => {
    const t = document.getElementById('cdText');
    if (!t) { clearInterval(S.cdTimer); S.cdTimer = 0; return; }
    const left = nextFreeAt() - Date.now();
    t.textContent = cdText();
    if (left <= 0) {
      clearInterval(S.cdTimer); S.cdTimer = 0;
      refreshMe();
    }
  }, 1000);
}

/* ------------------------------------------------------------ g'ildirak */
const CELLW = 106, GAP = 10;
const RARITY = ['c1', 'c2', 'c3', 'c4', 'c5', 'c6'];

function cellHTML(amount, isPaid, idx) {
  const r = RARITY[idx] || 'c1';
  const label = isPaid ? (amount ? '+' + coin(amount) : '0x') : '+' + coin(amount);
  const sub = isPaid ? (amount ? 'yutuq' : "bo'sh") : 'coin';
  return '<div class="cell ' + r + '"><img src="' + COIN + '" alt="">' +
    '<b>' + label + '</b><small>' + sub + '</small></div>';
}

function randIdx(table) { return Math.floor(Math.random() * table.length); }

function buildStrip(prizeIdx, cost, isPaid) {
  const table = isPaid ? PAID_TABLE : FREE_TABLE;
  const N = 30;
  let html = '';
  for (let i = 0; i < N; i++) {
    const k = i === N - 3 ? prizeIdx : randIdx(table);
    const amount = isPaid ? Math.round(cost * table[k].mult) : table[k].amount;
    html += cellHTML(amount, isPaid, k);
  }
  el.track.innerHTML = html;
  setTrack(0, false);
  return N - 3;
}

function setTrack(x, anim) {
  S.trackX = x;
  el.track.style.transition = anim || 'none';
  el.track.style.transform = 'translateX(' + x + 'px)';
}

function centerOffset(index) {
  const w = el.reel.clientWidth;
  const centerOfCell = index * (CELLW + GAP) + CELLW / 2;
  return Math.round(w / 2 - centerOfCell);
}

function flashFrame() {
  el.frame.classList.add('tick');
  setTimeout(() => el.frame.classList.remove('tick'), 90);
}

function spinReel(prizeIdx, cost, isPaid, done) {
  const index = buildStrip(prizeIdx, cost, isPaid);
  void el.track.offsetWidth;
  const from = S.trackX;
  const to = centerOffset(index);
  const dur = 3600;
  const t0 = performance.now();
  let lastCell = null;

  const step = (now) => {
    const p = Math.min(1, (now - t0) / dur);
    const e = 1 - Math.pow(1 - p, 3.6);
    const x = from + (to - from) * e;
    S.trackX = x;
    el.track.style.transform = 'translateX(' + x + 'px)';

    if (p < 0.985) {
      const idx = Math.floor((el.reel.clientWidth / 2 - x) / (CELLW + GAP));
      if (idx !== lastCell) {
        lastCell = idx;
        flashFrame();
        if (now - S.tickAt > 42) { S.tickAt = now; haptic('impact', 'light'); }
      }
    }
    if (p < 1) requestAnimationFrame(step);
    else { S.trackX = to; el.track.style.transform = 'translateX(' + to + 'px)'; done(); }
  };
  requestAnimationFrame(step);
}

/* ------------------------------------------------------------ yutuq oynasi */
const CONF = ['#ffd479', '#f5a623', '#fff3dc', '#ff6b9d', '#7bdff2', '#a97bff', '#7cf5c0'];
function confetti() {
  let html = '';
  for (let i = 0; i < 44; i++) {
    const c = CONF[Math.floor(Math.random() * CONF.length)];
    html += '<i style="left:' + (Math.random() * 100).toFixed(1) + '%;background:' + c +
      ';animation-duration:' + (1.5 + Math.random() * 1.5).toFixed(2) + 's' +
      ';animation-delay:' + (Math.random() * 0.45).toFixed(2) + 's' +
      ';--dx:' + (Math.random() * 120 - 60).toFixed(0) + 'px' +
      ';width:' + (5 + Math.random() * 5).toFixed(0) + 'px' +
      ';height:' + (9 + Math.random() * 10).toFixed(0) + 'px"></i>';
  }
  el.confetti.innerHTML = html;
}

function showWin(prize) {
  el.winTitle.textContent = 'Tabriklaymiz!';
  el.winAmount.textContent = '+' + coin(prize) + ' One coin';
  el.winAmount.style.fontSize = prize >= 100 ? '30px' : '34px';
  confetti();
  el.winModal.hidden = false;
  haptic('success');
}
function hideWin() {
  el.winModal.hidden = true;
  el.confetti.innerHTML = '';
}

/* ------------------------------------------------------------ render */
function renderBalance() {
  const b = (S.me && S.me.balance) || 0;
  if (el.balChip) el.balChip.textContent = coin(b);
}

function renderTables() {
  const isPaid = S.tab !== 'free';
  const cost = isPaid ? Number(S.tab) : 0;
  const table = isPaid ? PAID_TABLE : FREE_TABLE;
  el.ptable.innerHTML = table.map((r, i) => {
    const amount = isPaid ? Math.round(cost * r.mult) : r.amount;
    return '<div class="prow">' +
      '<img src="' + COIN + '" alt="">' +
      '<span class="pct">' + r.pct + '%</span>' +
      '<span class="nm">' + (isPaid ? r.mult + 'x' : 'One coin') + '</span>' +
      '<span class="amt"><img src="' + COIN_S + '" alt="">' + coin(amount) + '</span>' +
      '</div>';
  }).join('');
  el.tableNote.textContent = isPaid
    ? cost + " coinga aylantirish: yutuq stavkaning ko'paytmasi (0x–10x). Ehtimollar jami 100%."
    : 'Bepul aylantirish: kuniga 1 marta, 00:00 (Toshkent) da yangilanadi. Ehtimollar jami 100%.';
}

function renderSpinBtn() {
  const isPaid = S.tab !== 'free';
  const freeLeft = S.me ? S.me.freeLeft > 0 : true;

  if (S.spinning) {
    el.spinBtn.disabled = true;
    el.spinBtn.classList.remove('locked');
    el.spinBtn.textContent = 'Aylanmoqda…';
    return;
  }

  if (!isPaid && !freeLeft) {
    el.spinBtn.disabled = true;
    el.spinBtn.classList.add('locked');
    el.spinBtn.innerHTML = '<span class="cdl">Keyingi bepul aylantirish</span>' +
      '<span class="cdv" id="cdText">' + cdText() + '</span>';
    el.hint.textContent = 'Har kuni 00:00 (Toshkent) da yangilanadi · natijani server tanlaydi';
    startCd();
    return;
  }

  el.spinBtn.classList.remove('locked');
  el.spinBtn.disabled = false;
  if (!isPaid) {
    el.spinBtn.textContent = 'Omadingizni bepul sinang';
    el.hint.textContent = 'Har kuni 00:00 (Toshkent) yangilanadi · natijani server tanlaydi';
  } else {
    el.spinBtn.textContent = S.tab + ' coinga aylantirish';
    const bal = (S.me && S.me.balance) || 0;
    el.hint.textContent = bal < Number(S.tab)
      ? 'Balans yetarli emas — ' + coin(Number(S.tab) - bal) + ' coin kerak'
      : 'Yutuq stavkaga ko\'paytiriladi · natijani server tanlaydi';
  }
}

function showResult(text, bad) {
  el.result.textContent = text;
  el.result.classList.toggle('bad', !!bad);
  el.result.classList.add('on');
}

function renderShop() {
  const shop = (S.cfg && S.cfg.shop) || {};
  const prem = [], gifts = [];
  Object.keys(shop).forEach((id) => (shop[id].kind === 'premium' ? prem : gifts).push([id, shop[id]]));

  el.shopPrem.innerHTML = prem.map(([id, it]) => (
    '<div class="sitem prem">' +
      '<div class="stars">⭐</div>' +
      '<div class="star">' + it.stars + ' oy</div>' +
      '<b>' + it.name + '</b>' +
      '<div class="pr"><img src="' + COIN_S + '" alt="">' + fmtN(it.price) + '</div>' +
      '<button class="buy" data-item="' + id + '">Buyurtma</button>' +
    '</div>'
  )).join('');

  el.shopGifts.innerHTML = gifts.map(([id, it]) => (
    '<div class="sitem">' +
      '<div class="em">' + (it.emoji || '🎁') + '</div>' +
      '<div class="star">⭐ ' + it.stars + '</div>' +
      '<b>' + it.name + '</b>' +
      '<div class="pr"><img src="' + COIN_S + '" alt="">' + fmtN(it.price) + '</div>' +
      '<button class="buy" data-item="' + id + '">Buyurtma</button>' +
    '</div>'
  )).join('');

  document.querySelectorAll('.buy').forEach((b) => {
    b.addEventListener('click', () => orderItem(b.dataset.item, b));
  });
}

async function orderItem(item, btn) {
  if (btn.disabled) return;
  btn.disabled = true;
  btn.textContent = 'Yuborilmoqda…';
  const r = await api('/api/order', { item });
  btn.disabled = false;
  btn.textContent = 'Buyurtma';
  if (r.ok) {
    S.me.balance = r.balance;
    renderBalance();
    haptic('success');
    alert('Buyurtma qabul qilindi: ' + r.name + '\n' + fmtN(r.price) + ' One coin ushlab qolindi.\nAdmin tasdiqlashini kuting.');
  } else {
    haptic('warning');
    const msgs = {
      notenough: 'Balans yetarli emas: kerak ' + coin(r.need) + ', sizda ' + coin(r.balance),
      weeklimit: "Sovg'a haftasiga 3 tadan oshmaydi",
      noitem: 'Mahsulot topilmadi'
    };
    alert(msgs[r.code] || ('Xatolik: ' + (r.code || '?')));
  }
}

function renderMe() {
  const m = S.me || {};
  el.meName.textContent = m.name || '—';
  el.meId.textContent = 'Telegram ID: ' + (m.uid || '—');
  el.meBal.textContent = coin(m.balance || 0);
  el.meStreak.textContent = m.streak || 0;
  el.meSpins.textContent = m.spins || 0;
  el.gameToday.textContent = (m.gameToday || 0);
  const h = (S.hist || []);
  el.hist.innerHTML = h.length ? h.map((x) => (
    '<div class="hrow"><span class="k">' + (KIND_TXT[x.kind] || x.kind) + '</span>' +
    '<span class="d ' + (x.delta >= 0 ? 'plus' : 'minus') + '">' + (x.delta >= 0 ? '+' : '') + fmtN(x.delta) + '</span>' +
    '<span class="t">' + fmtTime(x.ts) + '</span></div>'
  )).join('') : '<div class="prow"><span class="nm">Hozircha bo\'sh</span></div>';
}

async function renderRating() {
  const r = await api('/api/rating', {});
  const row = (x, i, val) => (
    '<div class="rrow"><span class="pos ' + (i < 3 ? 'm' + (i + 1) : '') + '">' + (i + 1) + '</span>' +
    '<span class="nm">' + (x.name || x.uid) + '</span>' +
    '<span class="val"><img src="' + COIN_S + '" alt="">' + fmtN(val) + '</span></div>'
  );
  el.rateTop.innerHTML = (r.top || []).map((x, i) => row(x, i, x.won)).join('') ||
    '<div class="prow"><span class="nm">Hozircha ma\'lumot yo\'q</span></div>';
  el.rateRich.innerHTML = (r.rich || []).map((x, i) => row(x, i, x.balance)).join('') ||
    '<div class="prow"><span class="nm">Hozircha ma\'lumot yo\'q</span></div>';
}

/* ------------------------------------------------------------ aylantirish */
async function doSpin() {
  if (S.spinning) return;
  const isPaid = S.tab !== 'free';
  if (!isPaid && !(S.me && S.me.freeLeft > 0)) return;
  if (isPaid && (S.me.balance || 0) < Number(S.tab)) {
    haptic('warning');
    showResult('Balans yetarli emas — ' + S.tab + ' coin kerak', true);
    return;
  }

  S.spinning = true;
  el.result.classList.remove('on');
  el.spinBtn.disabled = true;
  el.spinBtn.classList.remove('locked');
  el.spinBtn.textContent = 'Aylanmoqda…';
  haptic('impact', 'medium');

  const r = await api('/api/spin', { tab: S.tab });
  if (!r.ok) {
    S.spinning = false;
    renderSpinBtn();
    haptic('warning');
    const msgs = {
      nofree: 'Bugun bepul aylantirish allaqachon ishlatilgan',
      notenough: 'Balans yetarli emas: kerak ' + coin(r.need),
      slow: 'Biroz sekinroq — 1 soniyadan keyin',
      auth: 'Telegram orqali kiring'
    };
    showResult(msgs[r.code] || ('Xatolik: ' + r.code), true);
    if (r.code === 'nofree') refreshMe();
    return;
  }

  const cost = r.tab === 'free' ? 0 : r.cost;
  spinReel(r.idx, cost, r.tab !== 'free', () => {
    S.spinning = false;
    S.me.balance = r.balance;
    if (r.tab === 'free') S.me.freeLeft = 0;
    renderBalance();
    renderSpinBtn();
    if (r.prize > 0) {
      el.result.classList.remove('on');
      showWin(r.prize);
    } else {
      haptic('impact', 'heavy');
      showResult("Yutuq yo'q — keyingi safar omad kuladi", true);
    }
    refreshMe();
  });
}

/* ------------------------------------------------------------ menyu */
function setPane(name) {
  S.pane = name;
  ['game', 'shop', 'rating', 'me'].forEach((p) => { $('tab-' + p).hidden = p !== name; });
  [...el.nav.children].forEach((b) => b.classList.toggle('on', b.dataset.nav === name));
  const titles = { game: "Sovg'a ruletkasi", shop: "Do'kon", rating: 'Reyting', me: 'Profil' };
  el.title.textContent = titles[name];
  window.scrollTo(0, 0);
  if (name === 'rating') renderRating();
  if (name === 'me') renderMe();
}

/* ------------------------------------------------------------ start */
async function refreshMe() {
  const r = await api('/api/me', {});
  if (!r.ok) return;
  S.me = r.me;
  S.hist = r.history || [];
  renderBalance();
  renderSpinBtn();
  if (S.pane === 'me') renderMe();
  if (r.bonus && r.bonus.daily) {
    setTimeout(() => showResult('🎁 Kunlik kirish: +' + r.bonus.daily + ' One coin', false), 600);
  }
  if (r.bonus && r.bonus.invite) {
    setTimeout(() => showResult('🎁 Do\'st taklifi: +' + r.bonus.invite + ' One coin', false), 900);
  }
}

async function boot() {
  S.init = tgInit();
  S.name = homeName();
  if (!S.init) {
    el.loading.hidden = true;
    el.blocked.hidden = false;
    return;
  }
  el.date.textContent = fmtDate(Date.now());

  const cfg = await fetch(API + '/api/config').then((r) => r.json()).catch(() => null);
  S.cfg = (cfg && cfg.ok) ? cfg : { shop: {} };
  renderShop();

  const me = await api('/api/me', {});
  if (!me.ok) {
    el.loading.textContent = me.code === 'auth'
      ? 'Telegram ma\'lumoti tasdiqlanmadi. Ilovani bot orqali qayta oching.'
      : 'Server bilan aloqa yo\'q. Qayta urinib ko\'ring.';
    return;
  }
  S.me = me.me;
  S.hist = me.history || [];

  /* taklif: start_param = ref_<uid> */
  const sp = tgStartParam();
  if (sp && sp.indexOf('ref_') === 0) {
    const ref = sp.slice(4);
    if (ref && ref !== S.me.uid) await api('/api/invite', { refUid: ref });
  }

  el.loading.hidden = true;
  el.main.hidden = false;

  renderBalance();
  renderTables();
  renderSpinBtn();
  renderMe();
  const qs0 = new URLSearchParams(location.search);
  setPane(qs0.get('pane') || 'game');

  el.track.innerHTML = FREE_TABLE.map((a, i) => cellHTML(a.amount, false, i)).join('');
  setTrack(centerOffset(1), false);
  if (S.me.freeLeft <= 0) startCd();
  if (location.hash === '#bottom') setTimeout(() => window.scrollTo(0, document.documentElement.scrollHeight), 1500);
}

/* ------------------------------------------------------------ hodisalar */
el.betTabs.addEventListener('click', (e) => {
  const b = e.target.closest('.bet');
  if (!b || S.spinning) return;
  S.tab = b.dataset.tab;
  [...el.betTabs.children].forEach((x) => x.classList.toggle('on', x === b));
  el.result.classList.remove('on');
  renderTables();
  renderSpinBtn();
  haptic('select');
  const isPaid = S.tab !== 'free';
  const table = isPaid ? PAID_TABLE : FREE_TABLE;
  el.track.innerHTML = table.map((r, i) => cellHTML(isPaid ? Math.round(Number(S.tab) * r.mult) : r.amount, isPaid, i)).join('');
  setTrack(centerOffset(1), false);
});

el.spinBtn.addEventListener('click', doSpin);
el.winOk.addEventListener('click', hideWin);
el.winModal.addEventListener('click', (e) => { if (e.target === el.winModal) hideWin(); });

el.nav.addEventListener('click', (e) => {
  const b = e.target.closest('button[data-nav]');
  if (b) { setPane(b.dataset.nav); haptic('select'); }
});

$('inviteBtn').addEventListener('click', () => {
  const link = 'https://t.me/onesuperapp?startapp=ref_' + ((S.me && S.me.uid) || '');
  const text = 'One | Super App — o\'yin, tarjima, tillar va One coin. Qo\'shil: ' + link;
  try {
    if (navigator.share) { navigator.share({ text: text, url: link }); return; }
  } catch (e) {}
  try {
    if (navigator.clipboard) { navigator.clipboard.writeText(text); alert('Havola nusxalandi'); return; }
  } catch (e) {}
  alert(text);
});

window.addEventListener('resize', () => {
  if (!S.spinning) setTrack(centerOffset(1), false);
});

try {
  const t = window.Telegram && window.Telegram.WebApp;
  if (t) { t.ready(); t.expand(); t.setHeaderColor && t.setHeaderColor('#170d07'); }
} catch (e) {}

boot();
