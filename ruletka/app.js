/* =====================================================================
   ONE COIN — Sovg'a ruletkasi (klient)
   Hamma natija serverda: bu fayl faqat ko'rsatadi va animatsiya qiladi.
   ===================================================================== */
const API = 'https://one-coin.timaau90.workers.dev';

const $ = (id) => document.getElementById(id);
const el = {
  blocked: $('blocked'), loading: $('loading'), main: $('main'),
  date: $('dateLbl'), reel: $('reel'), track: $('reelTrack'),
  spinBtn: $('spinBtn'), hint: $('spinHint'), result: $('result'),
  bal1: $('balVal'), bal2: $('balVal2'), ptable: $('ptable'), tableNote: $('tableNote'),
  shopPrem: $('shopPremium'), shopGifts: $('shopGifts'),
  rateTop: $('rateTop'), rateRich: $('rateRich'),
  meName: $('meName'), meId: $('meId'), meBal: $('meBal'), meStreak: $('meStreak'),
  meSpins: $('meSpins'), hist: $('histList'), gameToday: $('gameToday'),
  nav: $('nav'), betTabs: $('betTabs'), title: $('pageTitle')
};

const S = {
  init: '', user: null, me: null, tab: 'free', cfg: null,
  spinning: false, pane: 'game', lastPrize: 0
};

const FREE_TABLE = [
  { amount: 5, pct: 40 }, { amount: 10, pct: 30 }, { amount: 20, pct: 18 },
  { amount: 50, pct: 8 }, { amount: 100, pct: 3.5 }, { amount: 500, pct: 0.5 }
];
const PAID_TABLE = [
  { mult: 0, pct: 35 }, { mult: 0.5, pct: 30 }, { mult: 1, pct: 22 },
  { mult: 2, pct: 10 }, { mult: 5, pct: 2.7 }, { mult: 10, pct: 0.3 }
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

/* ------------------------------------------------------------ api */
async function api(path, body) {
  const r = await fetch(API + path, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ initData: S.init, ...(body || {}) })
  });
  return r.json().catch(() => ({ ok: false, code: 'json' }));
}

/* ------------------------------------------------------------ format */
const fmtN = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
const coin = (n) => fmtN(n);
function fmtDate(ts) {
  const d = new Date(ts);
  const p = (x) => String(x).padStart(2, '0');
  return p(d.getDate()) + '.' + p(d.getMonth() + 1) + '.' + d.getFullYear();
}
function fmtTime(ts) {
  const d = new Date(ts);
  const p = (x) => String(x).padStart(2, '0');
  return p(d.getHours()) + ':' + p(d.getMinutes());
}

const KIND_TXT = {
  daily: 'Kunlik kirish', spin_cost: 'Aylantirish', spin_win: 'Yutuq',
  game: "O'yin uchun", invite: "Do'st taklifi", order: 'Buyurtma',
  refund: 'Buyurtma qaytdi', grant: 'Tuzatish'
};

/* ------------------------------------------------------------ g'ildirak */
const CELLW = 94, GAP = 8;

function cellHTML(amount, isPaid) {
  return '<div class="cell"><img src="../assets/one-coin.svg" alt=""><b>' +
    (isPaid ? (amount ? '+' + coin(amount) : '0') : '+' + coin(amount)) + '</b>' +
    (isPaid ? '<small>' + (amount ? 'yutuq' : 'bo\'sh') + '</small>' : '<small>coin</small>') + '</div>';
}

function buildStrip(prizeIdx, cost, isPaid) {
  const table = isPaid ? PAID_TABLE : FREE_TABLE;
  const N = 26;
  let html = '';
  for (let i = 0; i < N; i++) {
    let amount;
    if (i === N - 3) amount = isPaid ? Math.round(cost * table[prizeIdx].mult) : table[prizeIdx].amount;
    else {
      const r = table[Math.floor(Math.random() * table.length)];
      amount = isPaid ? Math.round(cost * r.mult) : r.amount;
    }
    html += cellHTML(amount, isPaid);
  }
  el.track.innerHTML = html;
  el.track.style.transition = 'none';
  el.track.style.transform = 'translateX(0px)';
  return N - 3;
}

function centerOffset(index) {
  const w = el.reel.clientWidth;
  const centerOfCell = index * (CELLW + GAP) + CELLW / 2;
  return Math.round(w / 2 - centerOfCell);
}

function spinReel(prizeIdx, cost, isPaid, cb) {
  const index = buildStrip(prizeIdx, cost, isPaid);
  void el.track.offsetWidth;
  const x = centerOffset(index);
  el.track.style.transition = 'transform 3.4s cubic-bezier(.12,.74,.05,1)';
  el.track.style.transform = 'translateX(' + x + 'px)';
  setTimeout(cb, 3500);
}

/* ------------------------------------------------------------ render */
function renderBalance() {
  const b = (S.me && S.me.balance) || 0;
  if (el.bal1) el.bal1.textContent = coin(b);
  if (el.bal2) el.bal2.textContent = coin(b);
}

function renderTables() {
  const tab = S.tab === 'free' ? 'free' : S.tab;
  const isPaid = tab !== 'free';
  const cost = isPaid ? Number(tab) : 0;
  const table = isPaid ? PAID_TABLE : FREE_TABLE;
  el.ptable.innerHTML = table.map((r) => {
    const amount = isPaid ? Math.round(cost * r.mult) : r.amount;
    return '<div class="prow">' +
      '<img src="../assets/one-coin.svg" alt="">' +
      '<span class="pct">' + r.pct + '%</span>' +
      '<span class="nm">One coin</span>' +
      '<span class="amt"><img src="../assets/one-coin.svg" alt="">' + coin(amount) + '</span>' +
      '</div>';
  }).join('');
  el.tableNote.textContent = isPaid
    ? cost + " coinga aylantirish: yutuq stavkaning ko'paytmasi (0x–10x). Ehtimollar jami 100%."
    : 'Bepul aylantirish: kuniga 1 marta, 00:00 (Toshkent) da yangilanadi. Ehtimollar jami 100%.';
}

function renderSpinBtn() {
  const isPaid = S.tab !== 'free';
  const freeLeft = S.me && S.me.freeLeft > 0;
  el.spinBtn.disabled = S.spinning || (!isPaid && !freeLeft);
  if (!isPaid) {
    el.spinBtn.textContent = freeLeft ? 'Omadingizni bepul sinang' : 'Bugun bepul aylantirish tugadi';
    el.hint.textContent = freeLeft
      ? 'Har kuni 00:00 (Toshkent) yangilanadi · natijani server tanlaydi'
      : 'Ertaga 00:00 (Toshkent) da yana bepul aylantirish ochiladi';
  } else {
    el.spinBtn.textContent = S.spinning ? 'Aylanmoqda…' : (S.tab + ' coinga aylantirish');
    el.hint.textContent = 'Balans: ' + coin((S.me && S.me.balance) || 0) + ' One coin · natijani server tanlaydi';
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
  const stars = (n) => '★'.repeat(Math.min(5, Math.round(n / 3))) || '★';

  el.shopPrem.innerHTML = prem.map(([id, it]) => (
    '<div class="sitem prem">' +
      '<div class="stars">⭐</div>' +
      '<div class="star">' + it.stars + ' oy</div>' +
      '<b>' + it.name + '</b>' +
      '<div class="pr"><img src="../assets/one-coin.svg" alt="">' + fmtN(it.price) + '</div>' +
      '<button class="buy" data-item="' + id + '">Buyurtma</button>' +
    '</div>'
  )).join('');

  el.shopGifts.innerHTML = gifts.map(([id, it]) => (
    '<div class="sitem">' +
      '<div class="em">' + (it.emoji || '🎁') + '</div>' +
      '<div class="star">⭐ ' + it.stars + '</div>' +
      '<b>' + it.name + '</b>' +
      '<div class="pr"><img src="../assets/one-coin.svg" alt="">' + fmtN(it.price) + '</div>' +
      '<button class="buy" data-item="' + id + '">Buyurtma</button>' +
    '</div>'
  )).join('');

  document.querySelectorAll('.buy').forEach((b) => {
    b.addEventListener('click', () => orderItem(b.dataset.item, b));
  });
}

async function orderItem(item, btn) {
  if (btn.disabled) return;
  const bal = (S.me && S.me.balance) || 0;
  btn.disabled = true;
  btn.textContent = 'Yuborilmoqda…';
  const r = await api('/api/order', { item });
  btn.disabled = false;
  btn.textContent = 'Buyurtma';
  if (r.ok) {
    S.me.balance = r.balance;
    renderBalance();
    alert('Buyurtma qabul qilindi: ' + r.name + '\n' + fmtN(r.price) + ' One coin ushlab qolindi.\nAdmin tasdiqlashini kuting.');
  } else {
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
    '<span class="val"><img src="../assets/one-coin.svg" alt="">' + fmtN(val) + '</span></div>'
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
    showResult('Balans yetarli emas — ' + S.tab + ' coin kerak', true);
    return;
  }

  S.spinning = true;
  el.result.classList.remove('on');
  el.spinBtn.disabled = true;
  el.spinBtn.textContent = 'Aylanmoqda…';

  const r = await api('/api/spin', { tab: S.tab });
  if (!r.ok) {
    S.spinning = false;
    renderSpinBtn();
    const msgs = {
      nofree: 'Bugun bepul aylantirish allaqachon ishlatilgan',
      notenough: 'Balans yetarli emas: kerak ' + coin(r.need),
      slow: 'Biroz sekinroq — 1 soniyadan keyin',
      auth: 'Telegram orqali kiring'
    };
    showResult(msgs[r.code] || ('Xatolik: ' + r.code), true);
    return;
  }

  const cost = r.tab === 'free' ? 0 : r.cost;
  spinReel(r.idx, cost, r.tab !== 'free', () => {
    S.spinning = false;
    S.me.balance = r.balance;
    S.lastPrize = r.prize;
    if (r.tab === 'free') S.me.freeLeft = 0;
    renderBalance();
    renderSpinBtn();
    showResult('🎉 Yutuq: +' + coin(r.prize) + ' One coin · balans ' + coin(r.balance), false);
    try {
      if (window.Telegram && window.Telegram.WebApp && window.Telegram.WebApp.HapticFeedback) {
        window.Telegram.WebApp.HapticFeedback.notificationOccurred('success');
      }
    } catch (e) {}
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
  if (!S.init) {
    el.loading.hidden = true;
    el.blocked.hidden = false;
    return;
  }
  el.date.textContent = fmtDate(Date.now());

  const cfg = await fetch(API + '/api/config').then((r) => r.json()).catch(() => null);
  if (cfg && cfg.ok) S.cfg = cfg; else S.cfg = { shop: {} };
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
  el.track.innerHTML = FREE_TABLE.map((r) => cellHTML(r.amount, false)).join('');
  el.track.style.transition = 'none';
  el.track.style.transform = 'translateX(' + centerOffset(1) + 'px)';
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
  const isPaid = S.tab !== 'free';
  el.track.innerHTML = (isPaid ? PAID_TABLE.map((r) => Math.round(Number(S.tab) * r.mult)) : FREE_TABLE.map((r) => r.amount))
    .map((a) => cellHTML(a, isPaid)).join('');
  el.track.style.transition = 'none';
  el.track.style.transform = 'translateX(' + centerOffset(1) + 'px)';
  try {
    const t = window.Telegram && window.Telegram.WebApp;
    if (t && t.HapticFeedback) t.HapticFeedback.selectionChanged();
  } catch (e) {}
});

el.spinBtn.addEventListener('click', doSpin);

el.nav.addEventListener('click', (e) => {
  const b = e.target.closest('button[data-nav]');
  if (b) setPane(b.dataset.nav);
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
  if (!S.spinning) {
    el.track.style.transition = 'none';
    el.track.style.transform = 'translateX(' + centerOffset(1) + 'px)';
  }
});

try {
  const t = window.Telegram && window.Telegram.WebApp;
  if (t) { t.ready(); t.expand(); t.setHeaderColor && t.setHeaderColor('#170d07'); }
} catch (e) {}

boot();
