// Olam · Sovg‘a ruletkasi. Natijani faqat server tanlaydi; bu yerda faqat ko‘rsatish (DEMO — sovg‘asiz, qurilmada).
// Coin sotilmaydi: kunlik kirish, do‘st taklifi, Olam TERRITORY va guruh Mafia o‘yinlari uchun beriladi.
const tg = window.Telegram?.WebApp;
const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
const qs = new URLSearchParams(location.search);
const API = (local && qs.get('api')) || 'https://playrell-mars.timaau90.workers.dev';
if (local && qs.get('devinit')) localStorage.setItem('onerul:dev-init', qs.get('devinit')); // faqat localhost sinovi
const initData = () => tg?.initData || (local && localStorage.getItem('onerul:dev-init')) || '';
const COIN = '../assets/ruletka/one-coin-96.webp';
const COIN_L = '../assets/ruletka/one-coin-256.webp';

let lang = 'uz';
try {
  lang = localStorage.getItem('olam-language') || 'uz';
} catch {}
const L = {
  uz: {
    dU: 'kun',
    hU: 'soat',
    title: 'Sovg‘a ruletkasi',
    free: 'Bugun bepul',
    demo: 'Demo rejim',
    tryFree: 'Omadingizni bepul sinang',
    spinFor: 'Aylantirish',
    spinDemo: 'Demo aylantirish',
    canWin: 'Yutish mumkin',
    nav: ['O‘yin', 'Do‘kon', 'Reyting', 'Profil'],
    nextFree: 'Keyingi bepul aylantirish',
    usedFree: 'Bugungi bepul aylantirish ishlatildi',
    needCoins: 'Coin yetarli emas',
    demoHint: 'DEMO: sovg‘a ham, coin ham berilmaydi',
    weekOff: 'Bu hafta tugadi',
    offWhy: { week: 'Bu hafta tugadi', mine: 'Siz bu hafta yutgansiz', stars: 'Vaqtincha yo‘q', catalog: 'Vaqtincha yo‘q', off: 'O‘chirilgan' },
    percentNote: 'Ehtimollar ochiq va jami 100%. Natijani server tanlaydi. Telegram sovg‘alari haftasiga 3 ta; tugasa ularning foizi coinga o‘tadi.',
    won: 'Tabriklaymiz!',
    wonCoin: 'coin hisobingizga qo‘shildi',
    wonGift: 'Telegram sovg‘asi profilingizga yuborildi',
    giftPending: 'Sovg‘a navbatda — tez orada yuboriladi',
    demoWon: 'DEMO natija — hech narsa berilmaydi',
    ok: 'Zo‘r!',
    shopInfo: 'Yig‘ilgan coinni Telegram sovg‘asiga almashtiring. Sovg‘a darhol Telegram profilingizga yuboriladi.',
    shopNote: 'Bot yuborgan sovg‘ani Telegram’da ⭐ ga aylantirib bo‘lmaydi. Har bir sovg‘adan haftasiga cheklangan son bor.',
    giftsH: 'Telegram sovg‘alari',
    left: 'Qoldi',
    swap: 'Almashtirish',
    sold: 'Tugadi',
    weekLimit: 'Bu hafta almashtirdingiz',
    mineLeft: 'Bu hafta yana almashtirish mumkin',
    resetIn: 'Yangilanadi',
    confirm: n => `${n} sovg‘asiga almashtirasizmi?`,
    sent: 'Sovg‘a yuborildi! Telegram profilingizni tekshiring.',
    refunded: 'Sovg‘ani yuborib bo‘lmadi — coin qaytarildi.',
    topTitle: 'Haftalik reyting',
    topInfo: 'Shu hafta eng ko‘p coin yig‘ganlar. Mukofot yo‘q — faqat faxr uchun. Dushanba 00:00 (Toshkent) da yangilanadi.',
    you: 'Siz',
    rank: 'O‘rningiz',
    noTop: 'Bu hafta hali hech kim coin yig‘magan',
    balance: 'Balans',
    earned: 'Jami yig‘ilgan',
    week: 'Shu hafta',
    spins: 'Aylantirish',
    earnTitle: 'Coin qanday yig‘iladi',
    earn: r => [
      ['📅', `Har kuni kirish`, `+${r.daily}`],
      ['🎡', 'Kunlik bepul aylantirish', '5–500'],
      ['🗺️', 'Olam TERRITORY o‘yini (tugatilgan)', `+${r.game}`],
      ['🕵️', 'Guruhda Mafia o‘yini (tugatilgan)', `+${r.game}`],
      ['👥', `Do‘st taklifi (obuna + ${r.refDays} kun faol)`, `+${r.ref}`]
    ],
    earnNote: r => `O‘yinlardan kuniga ${r.gameCap} coingacha, takliflar kuniga ${r.refPerDay} tagacha. Coin sotilmaydi va pulga almashtirilmaydi.`,
    refTitle: 'Do‘st taklif qilish',
    refInfo: 'Havolani do‘stingizga yuboring. Do‘st botga birinchi marta shu havola orqali kirib, kanalga obuna bo‘lsa va ruletkani 3 kun ochsa — coin beriladi.',
    copy: 'Nusxa',
    share: 'Ulashish',
    copied: 'Nusxalandi',
    refStat: (p, d) => `Kutilmoqda: ${p} · Hisoblangan: ${d}`,
    hist: 'Tarix',
    gifts: 'Sovg‘alarim',
    noHist: 'Hali tarix yo‘q',
    reason: { daily: 'Kunlik kirish', win: 'Yutuq', spin: 'Aylantirish', shop: 'Do‘kon', refund: 'Qaytarildi', ref: 'Do‘st taklifi', game: 'O‘yin', test: 'Sinov' },
    gst: { sent: 'Yuborildi', manual: 'Navbatda', pending: 'Navbatda', sending: 'Yuborilmoqda', failed: 'Xato', refunded: 'Qaytarildi' },
    src: { drum: 'Ruletka', shop: 'Do‘kon' },
    openTg: 'Ruletka Telegram orqali ishlaydi. @onesuperapp botini oching. Hozir faqat DEMO rejim mavjud.',
    frozen: 'Hisobingiz vaqtincha to‘xtatilgan. Savol bo‘lsa: @onesuperapp',
    err: 'Xatolik. Qayta urinib ko‘ring',
    net: 'Internet bilan aloqa yo‘q',
    bonus: n => `Kunlik bonus: +${n} coin`,
    admin: '⚙️ Boshqaruv'
  },
  ru: {
    dU: 'д',
    hU: 'ч',
    title: 'Рулетка подарков',
    free: 'Сегодня бесплатно',
    demo: 'Демо-режим',
    tryFree: 'Испытайте удачу бесплатно',
    spinFor: 'Крутить',
    spinDemo: 'Демо-прокрутка',
    canWin: 'Можно выиграть',
    nav: ['Игра', 'Магазин', 'Рейтинг', 'Профиль'],
    nextFree: 'Следующая бесплатная прокрутка',
    usedFree: 'Бесплатная прокрутка на сегодня использована',
    needCoins: 'Недостаточно монет',
    demoHint: 'ДЕМО: ни подарков, ни монет не начисляется',
    weekOff: 'На этой неделе закончились',
    offWhy: { week: 'На неделе закончились', mine: 'Вы уже выиграли на неделе', stars: 'Временно нет', catalog: 'Временно нет', off: 'Выключено' },
    percentNote: 'Вероятности открыты, в сумме 100%. Результат выбирает сервер. Подарков Telegram — 3 в неделю; когда закончатся, их доля переходит в монеты.',
    won: 'Поздравляем!',
    wonCoin: 'монет зачислено',
    wonGift: 'Подарок Telegram отправлен в ваш профиль',
    giftPending: 'Подарок в очереди — скоро будет отправлен',
    demoWon: 'ДЕМО-результат — ничего не начисляется',
    ok: 'Отлично!',
    shopInfo: 'Обменивайте накопленные монеты на подарки Telegram. Подарок сразу приходит в ваш профиль.',
    shopNote: 'Подарок от бота нельзя конвертировать в ⭐. Количество каждого подарка в неделю ограничено.',
    giftsH: 'Подарки Telegram',
    left: 'Осталось',
    swap: 'Обменять',
    sold: 'Закончились',
    weekLimit: 'Вы уже обменяли на этой неделе',
    mineLeft: 'На этой неделе ещё можно обменять',
    resetIn: 'Обновится',
    confirm: n => `Обменять на «${n}»?`,
    sent: 'Подарок отправлен! Проверьте профиль Telegram.',
    refunded: 'Не удалось отправить — монеты возвращены.',
    topTitle: 'Рейтинг недели',
    topInfo: 'Больше всего монет за неделю. Без наград — только ради славы. Обновляется в понедельник 00:00 (Ташкент).',
    you: 'Вы',
    rank: 'Ваше место',
    noTop: 'На этой неделе пока никто не набрал монет',
    balance: 'Баланс',
    earned: 'Всего',
    week: 'За неделю',
    spins: 'Прокруток',
    earnTitle: 'Как получить монеты',
    earn: r => [
      ['📅', 'Ежедневный вход', `+${r.daily}`],
      ['🎡', 'Бесплатная прокрутка', '5–500'],
      ['🗺️', 'Игра Olam TERRITORY (завершённая)', `+${r.game}`],
      ['🕵️', 'Мафия в группе (завершённая)', `+${r.game}`],
      ['👥', `Приглашение друга (подписка + ${r.refDays} дня)`, `+${r.ref}`]
    ],
    earnNote: r => `Из игр — до ${r.gameCap} монет в день, приглашений — до ${r.refPerDay} в день. Монеты не продаются и не обмениваются на деньги.`,
    refTitle: 'Пригласить друга',
    refInfo: 'Отправьте ссылку другу. Если он впервые зайдёт в бота по ссылке, подпишется на канал и откроет рулетку 3 дня — вы получите монеты.',
    copy: 'Копировать',
    share: 'Поделиться',
    copied: 'Скопировано',
    refStat: (p, d) => `Ожидают: ${p} · Засчитано: ${d}`,
    hist: 'История',
    gifts: 'Мои подарки',
    noHist: 'Истории пока нет',
    reason: { daily: 'Ежедневный вход', win: 'Выигрыш', spin: 'Прокрутка', shop: 'Магазин', refund: 'Возврат', ref: 'Приглашение', game: 'Игра', test: 'Тест' },
    gst: { sent: 'Отправлен', manual: 'В очереди', pending: 'В очереди', sending: 'Отправляется', failed: 'Ошибка', refunded: 'Возврат' },
    src: { drum: 'Рулетка', shop: 'Магазин' },
    openTg: 'Рулетка работает через Telegram. Откройте бота @onesuperapp. Сейчас доступен только ДЕМО-режим.',
    frozen: 'Аккаунт временно приостановлен. Вопросы: @onesuperapp',
    err: 'Ошибка. Попробуйте ещё раз',
    net: 'Нет связи с интернетом',
    bonus: n => `Ежедневный бонус: +${n} монет`,
    admin: '⚙️ Управление'
  },
  en: {
    dU: 'd',
    hU: 'h',
    title: 'Gift roulette',
    free: 'Free today',
    demo: 'Demo mode',
    tryFree: 'Try your luck for free',
    spinFor: 'Spin',
    spinDemo: 'Demo spin',
    canWin: 'You can win',
    nav: ['Play', 'Shop', 'Ranking', 'Profile'],
    nextFree: 'Next free spin',
    usedFree: 'Today’s free spin is used',
    needCoins: 'Not enough coins',
    demoHint: 'DEMO: no gifts or coins are given',
    weekOff: 'Out for this week',
    offWhy: { week: 'Out this week', mine: 'You already won this week', stars: 'Temporarily unavailable', catalog: 'Temporarily unavailable', off: 'Disabled' },
    percentNote: 'Odds are public and add up to 100%. The server picks the result. Telegram gifts: 3 per week; when they run out, their share goes to coins.',
    won: 'Congratulations!',
    wonCoin: 'coins added to your balance',
    wonGift: 'A Telegram gift was sent to your profile',
    giftPending: 'Gift is queued — it will be sent soon',
    demoWon: 'DEMO result — nothing is given',
    ok: 'Great!',
    shopInfo: 'Exchange your coins for Telegram gifts. The gift is sent to your Telegram profile right away.',
    shopNote: 'Gifts sent by a bot cannot be converted to ⭐. Each gift has a limited weekly stock.',
    giftsH: 'Telegram gifts',
    left: 'Left',
    swap: 'Exchange',
    sold: 'Sold out',
    weekLimit: 'You already exchanged this week',
    mineLeft: 'Exchanges left this week',
    resetIn: 'Resets',
    confirm: n => `Exchange for “${n}”?`,
    sent: 'Gift sent! Check your Telegram profile.',
    refunded: 'Could not send the gift — coins returned.',
    topTitle: 'Weekly ranking',
    topInfo: 'Top coin earners this week. No rewards — just for glory. Resets Monday 00:00 (Tashkent).',
    you: 'You',
    rank: 'Your place',
    noTop: 'Nobody has earned coins this week yet',
    balance: 'Balance',
    earned: 'Total earned',
    week: 'This week',
    spins: 'Spins',
    earnTitle: 'How to earn coins',
    earn: r => [
      ['📅', 'Daily login', `+${r.daily}`],
      ['🎡', 'Daily free spin', '5–500'],
      ['🗺️', 'Olam TERRITORY game (finished)', `+${r.game}`],
      ['🕵️', 'Group Mafia game (finished)', `+${r.game}`],
      ['👥', `Invite a friend (subscribed + ${r.refDays} days)`, `+${r.ref}`]
    ],
    earnNote: r => `Games give up to ${r.gameCap} coins a day, invites up to ${r.refPerDay} a day. Coins are not sold and cannot be exchanged for money.`,
    refTitle: 'Invite a friend',
    refInfo: 'Send the link to a friend. If they open the bot for the first time with it, subscribe to the channel and open the roulette on 3 days — you get coins.',
    copy: 'Copy',
    share: 'Share',
    copied: 'Copied',
    refStat: (p, d) => `Pending: ${p} · Counted: ${d}`,
    hist: 'History',
    gifts: 'My gifts',
    noHist: 'No history yet',
    reason: { daily: 'Daily login', win: 'Win', spin: 'Spin', shop: 'Shop', refund: 'Refund', ref: 'Invite', game: 'Game', test: 'Test' },
    gst: { sent: 'Sent', manual: 'Queued', pending: 'Queued', sending: 'Sending', failed: 'Error', refunded: 'Refunded' },
    src: { drum: 'Roulette', shop: 'Shop' },
    openTg: 'The roulette works inside Telegram. Open the @onesuperapp bot. Only DEMO mode is available here.',
    frozen: 'Your account is temporarily suspended. Questions: @onesuperapp',
    err: 'Error. Please try again',
    net: 'No internet connection',
    bonus: n => `Daily bonus: +${n} coins`,
    admin: '⚙️ Admin'
  }
};
if (!L[lang]) lang = 'uz';
document.documentElement.lang = lang;
const t = L[lang];
const GN = {
  heart: ['💝', 'Yurak', 'Сердце', 'Heart'],
  teddy: ['🧸', 'Ayiqcha', 'Мишка', 'Teddy bear'],
  box: ['🎁', 'Sovg‘a qutisi', 'Подарок', 'Gift box'],
  rose: ['🌹', 'Atirgul', 'Роза', 'Rose'],
  cake: ['🎂', 'Tort', 'Торт', 'Cake'],
  bouquet: ['💐', 'Guldasta', 'Букет', 'Bouquet'],
  rocket: ['🚀', 'Raketa', 'Ракета', 'Rocket'],
  trophy: ['🏆', 'Kubok', 'Кубок', 'Trophy'],
  ring: ['💍', 'Uzuk', 'Кольцо', 'Ring'],
  diamond: ['💎', 'Olmos', 'Бриллиант', 'Diamond'],
  p1: ['', 'Premium · 1 oy', 'Premium · 1 мес', 'Premium · 1 month'],
  p3: ['', 'Premium · 3 oy', 'Premium · 3 мес', 'Premium · 3 months'],
  p6: ['', 'Premium · 6 oy', 'Premium · 6 мес', 'Premium · 6 months'],
  p12: ['', 'Premium · 12 oy', 'Premium · 12 мес', 'Premium · 12 months']
};
const PREM = ['p1', 'p3', 'p6', 'p12'];
const PREM_M = { p1: 1, p3: 3, p6: 6, p12: 12 };
// Telegram Premium yulduzi (inline SVG)
const premIc = (m, big) =>
  `<span class="pic${big ? ' big' : ''}"><svg viewBox="0 0 24 24"><defs><linearGradient id="pg${m}${big ? 'b' : ''}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6fb1ff"/><stop offset=".5" stop-color="#9d6bff"/><stop offset="1" stop-color="#e36bd8"/></linearGradient></defs><path fill="url(#pg${m}${big ? 'b' : ''})" d="M12 1.8l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 16.6l-5.9 3.3 1.3-6.6L2.5 8.7l6.6-.8z"/></svg>${big ? `<b>${m}</b>` : ''}</span>`;
const gName = k => GN[k]?.[{ uz: 1, ru: 2, en: 3 }[lang]] || k;
const gEm = (k, big) => (PREM_M[k] ? premIc(PREM_M[k], big) : GN[k]?.[0] || '🎁');
// Serverdagi jadval nusxasi — faqat Telegramdan tashqarida DEMO ko‘rsatish uchun (haqiqiy jadval serverdan keladi)
const DEMO_TIERS = {
  free: { cost: 0, items: [[5, 4000], [10, 3000], [20, 1800], [50, 800], [100, 350], [500, 50]] },
  t10: { cost: 10, items: [[5, 4800], [10, 3000], [15, 1400], [20, 650], [50, 150]] },
  t50: { cost: 50, items: [[20, 4500], [40, 2800], [60, 1500], [100, 870], [200, 300], ['trophy', 10], ['ring', 10], ['diamond', 10]] },
  t100: { cost: 100, items: [[40, 4600], [70, 2800], [120, 1400], [200, 750], [400, 300], [1000, 50], ['trophy', 34], ['ring', 33], ['diamond', 33]] }
};
const demoTiers = () =>
  Object.fromEntries(
    Object.entries(DEMO_TIERS).map(([k, v]) => [
      k,
      { cost: v.cost, items: v.items.map(([x, w]) => (typeof x === 'number' ? { k: 'c' + x, c: x, w } : { k: 'g_' + x, g: x, w, stars: 100 })) }
    ])
  );

// ---------- holat
const S = {
  view: qs.get('adm') ? 'admin' : 'play',
  tier: 'free',
  demo: false,
  online: !!initData(),
  st: null, // /state
  tiers: demoTiers(),
  shop: null,
  top: null,
  hist: null,
  adm: null,
  spinning: false
};

// ---------- yordamchilar
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const num = n => Number(n || 0).toLocaleString('ru-RU').replace(/,/g, ' ');
const coinImg = (c = 's') => `<img class="coin ${c}" src="${COIN}" alt="coin">`;
const pct = w => {
  const v = w / 100;
  return (v >= 1 ? v.toFixed(v % 1 ? 1 : 0) : v.toFixed(2).replace(/0$/, '')) + '%';
};
const haptic = k => {
  try {
    k === 'ok' ? tg?.HapticFeedback?.notificationOccurred('success') : tg?.HapticFeedback?.impactOccurred(k || 'light');
  } catch {}
};
function toast(m) {
  document.querySelector('.toast')?.remove();
  const d = document.createElement('div');
  d.className = 'toast';
  d.textContent = m;
  document.body.appendChild(d);
  setTimeout(() => d.remove(), 3200);
}
const dur = ms => {
  ms = Math.max(0, ms);
  const h = Math.floor(ms / 3600e3),
    m = Math.floor((ms % 3600e3) / 60e3),
    s = Math.floor((ms % 60e3) / 1000);
  if (h >= 24) return `${Math.floor(h / 24)} ${t.dU} ${h % 24} ${t.hU}`;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};
const dt = ms => {
  const d = new Date(ms + 5 * 3600e3);
  const p = x => String(x).padStart(2, '0');
  return `${p(d.getUTCDate())}.${p(d.getUTCMonth() + 1)} ${p(d.getUTCHours())}:${p(d.getUTCMinutes())}`;
};
let skew = 0; // server vaqti farqi
async function call(op, body = {}) {
  let r;
  try {
    r = await fetch(`${API}/rul/api/${op}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Init-Data': initData() },
      body: JSON.stringify(body)
    });
  } catch {
    throw new Error(t.net);
  }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) {
    const e = new Error(j.error === 'frozen' ? t.frozen : j.message || t.err);
    e.code = j.error;
    e.status = r.status;
    throw e;
  }
  if (j.me?.now) skew = j.me.now - Date.now();
  return j;
}
const now = () => Date.now() + skew;

// ---------- ko‘rinishlar
function header() {
  const c = S.st?.me?.coins;
  return `<div class="hd"><button class="bk" id="back" aria-label="back">←</button><h1>${esc(t.title)}</h1>${
    S.online ? `<div class="bal">${coinImg('')}<span id="bal">${c == null ? '…' : num(c)}</span></div>` : ''
  }</div>`;
}
const tierLabel = k => (k === 'free' ? t.free : `${S.tiers[k].cost}`);
function itemHtml(it) {
  if (it.g) return `<div class="it g" data-s="${it.stars || 100}"><span class="em">${gEm(it.g)}</span><b>${esc(gName(it.g))}</b></div>`;
  return `<div class="it"><img src="${COIN}" alt=""><b>+${num(it.c)}</b></div>`;
}
function playView() {
  const tier = S.tiers[S.tier];
  const me = S.st?.me;
  const today = new Date(now() + 5 * 3600e3);
  const p = x => String(x).padStart(2, '0');
  const date = `${p(today.getUTCDate())}.${p(today.getUTCMonth() + 1)}.${today.getUTCFullYear()}`;
  const tabs = Object.keys(S.tiers)
    .map(
      k =>
        `<button data-tier="${k}" class="${k === S.tier ? 'on' : ''}">${k === 'free' ? '' : coinImg()}${esc(tierLabel(k))}</button>`
    )
    .join('');
  const list = tier.items
    .filter(x => x.w > 0 || x.off)
    .map(
      x =>
        `<div class="row${x.off ? ' off' : ''}"><span class="ic">${x.g ? gEm(x.g) : `<img src="${COIN}" alt="">`}</span><span class="pc">${
          x.off ? '—' : pct(x.w)
        }</span><span class="nm">${x.g ? `${esc(gName(x.g))} <small>Telegram · ⭐ ${x.stars}${x.off ? ' · ' + esc(t.offWhy[x.off] || t.weekOff) : ''}</small>` : 'Olam coin'}</span><span class="vl">${
          x.g ? '⭐ ' + x.stars : `${coinImg()} ${num(x.c)}`
        }</span></div>`
    )
    .join('');
  return `${header()}
  <div class="sub">${S.demo || !S.online ? '<span class="demo-tag">DEMO</span>' : ''}<span class="dt">📅 ${date}</span></div>
  <div class="tabs" id="tabs">${tabs}</div>
  <div class="reel" id="reel"><div class="strip" id="strip"></div><div class="frame"></div></div>
  <div class="demo"><button class="sw${S.demo || !S.online ? ' on' : ''}" id="demo" role="switch" aria-checked="${S.demo}" ${
    S.online ? '' : 'disabled'
  }></button><span>${esc(t.demo)}</span></div>
  <button class="go" id="go"></button>
  <p class="hint" id="hint"></p>
  ${!S.online ? `<div class="info" style="margin-top:12px">${esc(t.openTg)}</div>` : ''}
  ${me?.frozen ? `<div class="info" style="margin-top:12px">${esc(t.frozen)}</div>` : ''}
  <h2>${esc(t.canWin)}</h2>
  <div class="box">${list}</div>
  <p class="note">${esc(t.percentNote)}</p>`;
}
function goState() {
  const b = $('#go'),
    h = $('#hint');
  if (!b) return;
  const tier = S.tiers[S.tier],
    me = S.st?.me;
  const demo = S.demo || !S.online;
  let label,
    dis = S.spinning,
    hint = '';
  if (demo) {
    label = S.tier === 'free' ? t.tryFree : `${t.spinDemo} · ${tier.cost}`;
    hint = t.demoHint;
  } else if (S.tier === 'free') {
    label = t.tryFree;
    if (!me) dis = true;
    else if (!me.freeOk) {
      dis = true;
      hint = `${t.nextFree}: <b>${dur(me.nextFree - now())}</b>`;
    }
  } else {
    label = `${t.spinFor} · ${coinImg()} ${tier.cost}`;
    if ((me?.coins || 0) < tier.cost) {
      dis = true;
      hint = `${t.needCoins} · ${num(me?.coins || 0)} / ${tier.cost}`;
    }
  }
  if (me?.frozen && !demo) dis = true;
  b.innerHTML = label;
  b.disabled = dis;
  h.innerHTML = hint;
}
// Baraban tasmasi: tasodifiy (vaznli) bezak, g‘olib element WIN_AT o‘rnida
const WIN_AT = 42,
  STEP = 124;
function weighted(items) {
  const all = items.filter(x => x.w > 0 || x.g);
  // ko‘rinish uchun: kam chiqadiganlar ham ko‘rinsin
  const vis = all.map(x => ({ x, w: Math.max(x.w, 350) }));
  const tot = vis.reduce((s, v) => s + v.w, 0);
  let r = Math.random() * tot;
  for (const v of vis) if ((r -= v.w) < 0) return v.x;
  return all[0];
}
function buildStrip(win, keepPos) {
  const items = S.tiers[S.tier].items;
  const arr = [];
  for (let i = 0; i < WIN_AT + 6; i++) arr.push(i === WIN_AT && win ? win : weighted(items));
  const strip = $('#strip');
  if (!strip) return;
  strip.innerHTML = arr.map(itemHtml).join('');
  if (!keepPos) {
    strip.style.transition = 'none';
    strip.style.transform = `translateX(${offsetFor(2)}px)`;
  }
}
function offsetFor(i) {
  const w = $('#reel')?.clientWidth || 360;
  return w / 2 - 56 - i * STEP;
}
// Kutish holati: eng qimmat yutuqlar markazda ko‘rinadi (sovg‘alar bo‘lsa — ular)
function idleStrip() {
  const strip = $('#strip');
  if (!strip) return;
  const items = S.tiers[S.tier].items.filter(x => x.w > 0 || x.g);
  const val = x => (x.g ? 1e6 + (x.stars || 0) : x.c);
  const top = [...items].sort((a, b) => val(b) - val(a));
  const seq = [];
  for (let i = 0; i < 9; i++) seq.push(top[i % top.length]);
  // markaz (4-o‘rin) = eng qimmati, yonlarida keyingilari
  const arr = [seq[3], seq[1], seq[0], seq[2], seq[4], seq[5], seq[6], seq[7], seq[8]].filter(Boolean);
  strip.innerHTML = arr.map(itemHtml).join('');
  strip.style.transition = 'none';
  strip.style.transform = `translateX(${offsetFor(2)}px)`;
}
function animateTo(win) {
  return new Promise(res => {
    const strip = $('#strip');
    buildStrip(win, true);
    strip.style.transition = 'none';
    strip.style.transform = `translateX(${offsetFor(2)}px)`;
    void strip.offsetWidth;
    const jitter = Math.round((Math.random() - 0.5) * 70);
    strip.style.transition = 'transform 4.6s cubic-bezier(0.12, 0.72, 0.1, 1)';
    strip.style.transform = `translateX(${offsetFor(WIN_AT) + jitter}px)`;
    let ticks = 0;
    const tk = setInterval(() => {
      if (ticks++ < 30) haptic('light');
    }, 140);
    setTimeout(() => {
      clearInterval(tk);
      strip.style.transition = 'transform 0.35s ease-out';
      strip.style.transform = `translateX(${offsetFor(WIN_AT)}px)`;
      setTimeout(res, 380);
    }, 4650);
  });
}
async function spin() {
  if (S.spinning) return;
  const demo = S.demo || !S.online;
  S.spinning = true;
  goState();
  try {
    let item, gift;
    if (demo) {
      const items = S.tiers[S.tier].items.filter(x => x.w > 0);
      const tot = items.reduce((s, x) => s + x.w, 0);
      const a = new Uint32Array(1);
      crypto.getRandomValues(a);
      let r = a[0] % tot;
      item = items.find(x => (r -= x.w) < 0);
    } else {
      const j = await call('spin', { tier: S.tier });
      item = j.item.g ? { g: j.item.g, stars: S.tiers[S.tier].items.find(x => x.g === j.item.g)?.stars || 100 } : { c: j.item.c };
      gift = j.gift;
      S.pendingMe = j.me;
    }
    await animateTo(item);
    if (S.pendingMe) {
      S.st.me = S.pendingMe;
      S.pendingMe = null;
      const b = $('#bal');
      if (b) b.textContent = num(S.st.me.coins);
    }
    haptic('ok');
    showWin(item, gift, demo);
    if (item.g && !demo) refresh().then(() => S.view === 'play' && !S.spinning && render());
  } catch (e) {
    toast(e.message);
    if (e.code === 'free_used' || e.code === 'coins') await refresh();
  } finally {
    S.spinning = false;
    goState();
  }
}
function showWin(item, gift, demo) {
  const d = document.createElement('div');
  d.className = 'ov';
  const big = item.g ? `<div class="em">${gEm(item.g)}</div>` : `<img src="${COIN_L}" alt="">`;
  const title = item.g ? gName(item.g) : `+${num(item.c)}`;
  const msg = demo ? t.demoWon : item.g ? (gift?.status === 'sent' ? t.wonGift : t.giftPending) : t.wonCoin;
  d.innerHTML = `<div class="win">${demo ? '<span class="demo-tag">DEMO</span>' : ''}${big}<h3>${esc(title)}</h3><p>${esc(
    t.won
  )} ${esc(msg)}</p><button class="go">${esc(t.ok)}</button></div>`;
  d.addEventListener('click', e => {
    if (e.target === d || e.target.closest('button')) d.remove();
  });
  document.body.appendChild(d);
}

function shopView() {
  const sh = S.shop;
  if (!S.online) return `${header()}<div class="info">${esc(t.openTg)}</div>${shopCards(null)}`;
  if (!sh) return `${header()}<div class="skel"></div>`;
  return `${header()}
  <div class="info">${esc(t.shopInfo)}<br><b>${esc(sh.mineLeft ? t.mineLeft : t.weekLimit)}: ${sh.mineLeft}/${sh.perUser}</b> · ${esc(
    t.resetIn
  )}: ${dur(sh.reset - now())}</div>
  ${shopCards(sh)}
  <p class="note">${esc(t.shopNote)}</p>`;
}
function shopCards(sh) {
  const list =
    sh?.items ||
    ['heart', 'teddy', 'box', 'rose', 'cake', 'bouquet', 'rocket'].map(k => ({
      k,
      stars: { heart: 15, teddy: 15, box: 25, rose: 25 }[k] || 50,
      price: ({ heart: 15, teddy: 15, box: 25, rose: 25 }[k] || 50) * 100,
      left: 0,
      stock: 0,
      off: 'off'
    })).concat(PREM.map(k => ({ k, months: PREM_M[k], stars: 0, price: { p1: 20000, p3: 60000, p6: 100000, p12: 180000 }[k], left: 0, stock: 0, off: 'off' })));
  const coins = S.st?.me?.coins || 0;
  const card = x => {
    const dis = !sh || x.off || !sh.mineLeft || coins < x.price || S.st?.me?.frozen;
    const lab = x.off === 'sold' ? t.sold : x.off ? t.offWhy[x.off] || t.sold : t.swap;
    const pm = !!x.months;
    return `<div class="gc${pm ? ' prem' : ''}"><span class="em">${gEm(x.k, true)}</span><strong>${esc(gName(x.k))}</strong><span class="st">${pm ? (sh ? `${esc(t.left)} ${x.left}/${x.stock}` : '&nbsp;') : '⭐ ' + x.stars + (sh ? ` · ${esc(t.left)} ${x.left}/${x.stock}` : '')}</span><span class="pr">${coinImg()} ${num(x.price)}</span><button class="btn" data-buy="${x.k}" ${
      dis ? 'disabled' : ''
    }>${esc(lab)}</button></div>`;
  };
  const gifts = list.filter(x => !x.months),
    prem = list.filter(x => x.months);
  return `${prem.length ? `<h2 class="prem-h">${premIc(0)} Telegram Premium</h2><div class="shop">${prem.map(card).join('')}</div><h2>${esc(t.giftsH)}</h2>` : ''}<div class="shop">${gifts.map(card).join('')}</div>`;
}
async function buy(k) {
  const it = S.shop?.items.find(x => x.k === k);
  if (!it) return;
  const okk = await new Promise(res => {
    const m = t.confirm(gName(k)) + ` (${num(it.price)} coin)`;
    if (tg?.showConfirm && tg.initData) tg.showConfirm(m, res);
    else res(confirm(m));
  });
  if (!okk) return;
  try {
    const j = await call('buy', { gift: k });
    S.st.me = j.me;
    S.shop = j.shop;
    haptic('ok');
    toast(j.status === 'sent' ? t.sent : j.status === 'manual' ? t.giftPending : t.refunded);
  } catch (e) {
    toast(e.message);
    await loadShop();
  }
  render();
}

function topView() {
  const tp = S.top;
  if (!S.online) return `${header()}<div class="info">${esc(t.openTg)}</div>`;
  if (!tp) return `${header()}<div class="skel"></div>`;
  const medal = n => (n <= 3 ? `<span class="medal">${['🥇', '🥈', '🥉'][n - 1]}</span>` : n);
  return `${header()}
  <h2 style="margin-top:6px">${esc(t.topTitle)}</h2>
  <div class="info">${esc(t.topInfo)}<br>${esc(t.resetIn)}: ${dur(tp.reset - now())}</div>
  <div class="box" style="margin-bottom:10px"><div class="row"><span class="ic">🏅</span><span class="nm">${esc(t.rank)}</span><span class="vl">${
    tp.rank || '—'
  } · ${coinImg()} ${num(tp.mine)}</span></div></div>
  <div class="box top">${
    tp.list.length
      ? tp.list
          .map(
            r =>
              `<div class="row${r.me ? ' me' : ''}"><span class="n">${medal(r.n)}</span><span class="nm">${esc(r.name)}${
                r.me ? ` <small>${esc(t.you)}</small>` : ''
              }</span><span class="vl">${coinImg()} ${num(r.earned)}</span></div>`
          )
          .join('')
      : `<div class="empty">${esc(t.noTop)}</div>`
  }</div>`;
}

function profView() {
  if (!S.online) return `${header()}<div class="info">${esc(t.openTg)}</div>${earnBox({ daily: 5, game: 2, ref: 30, refDays: 3, gameCap: 20, refPerDay: 5 })}`;
  const st = S.st;
  if (!st) return `${header()}<div class="skel"></div>`;
  const me = st.me,
    h = S.hist;
  const link = `https://t.me/onesuperapp?start=${st.ref}`;
  return `${header()}
  <div class="hero"><img src="${COIN_L}" alt=""><div><small>${esc(t.balance)}</small><b>${num(me.coins)}</b><small>${
    me.freeOk ? '🎁 ' + esc(t.free) : `${esc(t.nextFree)}: ${dur(me.nextFree - now())}`
  }</small></div></div>
  <div class="stat"><div><b>${num(me.earned)}</b><small>${esc(t.earned)}</small></div><div><b>${num(me.week)}</b><small>${esc(
    t.week
  )}</small></div><div><b>${num(me.spins)}</b><small>${esc(t.spins)}</small></div></div>
  ${st.admin ? `<button class="btn ghost" id="toAdm" style="width:100%;margin-top:10px">${esc(t.admin)}</button>` : ''}
  <h2>${esc(t.refTitle)}</h2>
  <div class="box" style="padding:12px 14px"><div style="font-size:13px;color:var(--sub)">${esc(t.refInfo)}</div>
  <div class="refl"><input id="refl" readonly value="${esc(link)}"><button class="btn ghost" id="copy">${esc(t.copy)}</button><button class="btn" id="share">${esc(
    t.share
  )}</button></div>
  <div class="note">${esc(t.refStat(me.refs.pending, me.refs.paid))}</div></div>
  ${earnBox(st.rules)}
  <h2>${esc(t.gifts)}</h2>
  <div class="box">${
    h?.gifts?.length
      ? h.gifts
          .map(
            g =>
              `<div class="row"><span class="ic">${gEm(g.gift)}</span><span class="nm">${esc(gName(g.gift))}<small>${esc(t.src[g.source] || g.source)} · ${dt(
                g.created
              )}</small></span><span class="vl st-${g.status}">${esc(t.gst[g.status] || g.status)}</span></div>`
          )
          .join('')
      : `<div class="empty">${esc(h ? t.noHist : '…')}</div>`
  }</div>
  <h2>${esc(t.hist)}</h2>
  <div class="box">${
    h?.log?.length
      ? h.log
          .map(
            l =>
              `<div class="row"><span class="nm">${esc(t.reason[l.reason] || l.reason)}<small>${dt(l.created)}</small></span><span class="vl" style="color:${
                l.delta > 0 ? 'var(--ok)' : 'var(--bad)'
              }">${l.delta > 0 ? '+' : ''}${num(l.delta)}</span></div>`
          )
          .join('')
      : `<div class="empty">${esc(h ? t.noHist : '…')}</div>`
  }</div>`;
}
function earnBox(r) {
  return `<h2>${esc(t.earnTitle)}</h2><div class="box">${t
    .earn(r)
    .map(([i, n, v]) => `<div class="row"><span class="ic">${i}</span><span class="nm">${esc(n)}</span><span class="vl">${coinImg()} ${esc(v)}</span></div>`)
    .join('')}</div><p class="note">${esc(t.earnNote(r))}</p>`;
}

// ---------- admin (faqat server admin deb tasdiqlagan foydalanuvchi; har amal serverda qayta tekshiriladi)
function admView() {
  const a = S.adm;
  if (!S.online) return `${header()}<div class="info">${esc(t.openTg)}</div>`;
  if (!a) return `${header()}<div class="skel"></div>`;
  const c = a.cfg;
  const found = Object.keys(a.catalog || {}).length;
  const free = a.balance == null ? null : a.balance - a.reserved;
  return `${header()}
  <h2 style="margin-top:6px">⚙️ Ruletka boshqaruvi</h2>
  <div class="stat"><div><b>${a.balance == null ? '?' : num(a.balance)}</b><small>Bot ⭐ balansi</small></div><div><b>${num(
    a.reserved
  )}</b><small>Navbatda ⭐</small></div><div><b>${found}/10</b><small>Sovg‘a katalogi</small></div></div>
  ${
    free != null && free < 300
      ? `<div class="info" style="margin-top:10px">⚠️ Bot ⭐ balansi kam (${num(free)}). Sovg‘alar avtomatik o‘chadi. Balansni Telegram’da botga Stars o‘tkazib to‘ldiring.</div>`
      : ''
  }
  <div class="box" style="margin-top:10px">
   <div class="row"><span class="nm">Foydalanuvchilar</span><span class="vl">${num(a.users)}</span></div>
   <div class="row"><span class="nm">Bugun: faol / aylantirish</span><span class="vl">${num(a.today.active)} / ${num(a.today.spins)}</span></div>
   <div class="row"><span class="nm">Hafta: aylantirish</span><span class="vl">${num(a.week.spins)}</span></div>
   <div class="row"><span class="nm">Hafta: berilgan coin</span><span class="vl">${num(a.week.coinsIn)}</span></div>
   <div class="row"><span class="nm">Hafta: yuborilgan sovg‘a</span><span class="vl">${num(a.week.sent)} · ⭐ ${num(a.week.starsSent)}</span></div>
   <div class="row"><span class="nm">Jami coin (hisoblarda)</span><span class="vl">${num(a.coinsTotal)}</span></div>
  </div>
  <h2>Sozlamalar</h2>
  <div class="box" style="padding:14px"><div class="af">
   <label>🏆💍💎 haftasiga (jami)<input type="number" id="c_drumWeek" min="0" max="100" value="${c.drumWeek}"></label>
   <label>1 kishiga 🏆💍💎 / hafta<input type="number" id="c_userDrumWeek" min="0" max="10" value="${c.userDrumWeek}"></label>
   <label>Do‘kon: har sovg‘a stoki / hafta<input type="number" id="c_shopStock" min="0" max="500" value="${c.shopStock}"></label>
   <label>Premium: har turi stoki / hafta<input type="number" id="c_premStock" min="0" max="100" value="${c.premStock ?? 2}"></label>
   <label>Do‘kon: 1 kishiga / hafta<input type="number" id="c_userShopWeek" min="0" max="10" value="${c.userShopWeek}"></label>
   <label class="ck"><input type="checkbox" id="c_giftsOn" ${c.giftsOn ? 'checked' : ''}> Barabanda sovg‘alar</label>
   <label class="ck"><input type="checkbox" id="c_shopOn" ${c.shopOn ? 'checked' : ''}> Do‘kon ochiq</label>
  </div><button class="btn" id="saveCfg" style="width:100%;margin-top:12px">Saqlash</button></div>
  <h2>Sovg‘alar (7 kun + navbat)</h2>
  <div class="box">${
    a.gifts.length
      ? a.gifts
          .map(
            g =>
              `<div class="row"><span class="ic">${gEm(g.gift)}</span><span class="nm">${esc(g.name || g.uid)} <small>${esc(g.uid)} · ${esc(
                t.src[g.source] || g.source
              )} · ${dt(g.created)}${g.err ? ' · ' + esc(g.err) : ''}</small></span>${
                g.status === 'manual'
                  ? `<span class="mini"><button class="btn" data-done="${g.id}">✓</button><button class="btn red" data-refund="${g.id}">✕</button></span>`
                  : ['pending', 'failed'].includes(g.status) && g.source === 'drum'
                  ? `<span class="mini"><button class="btn" data-retry="${g.id}">↻</button><button class="btn red" data-cancel="${g.id}">✕</button></span>`
                  : `<span class="vl st-${g.status}">${esc(t.gst[g.status] || g.status)}</span>`
              }</div>`
          )
          .join('')
      : '<div class="empty">Hali sovg‘a yo‘q</div>'
  }</div>
  <p class="note">↻ — qayta yuborish. ✕ — bekor qilish (o‘rniga 1⭐ = 100 coin beriladi).<br>Premium 1 oy: ✓ — berdim. ✕ — coin qaytarish.</p>
  <h2>Foydalanuvchi</h2>
  <div class="box" style="padding:12px 14px"><div class="refl" style="margin:0"><input class="ain" id="uq" inputmode="numeric" placeholder="Telegram ID"><button class="btn" id="uFind">Topish</button></div><div id="uRes"></div></div>`;
}
async function admUser() {
  const uid = $('#uq').value.trim();
  if (!/^\d{3,16}$/.test(uid)) return toast('ID noto‘g‘ri');
  try {
    const j = await call('adm_user', { uid });
    const u = j.user;
    $('#uRes').innerHTML = `<div class="row"><span class="nm">${esc(u.name || u.uid)}<small>@${esc(u.uname || '—')} · ${num(u.coins)} coin · ${num(
      u.spins
    )} aylantirish · ${j.refs.length} taklif</small></span><button class="btn ${u.frozen ? 'ghost' : 'red'}" id="uFrz" data-on="${u.frozen ? 0 : 1}">${
      u.frozen ? 'Ochish' : 'Muzlatish'
    }</button></div>${j.log
      .slice(0, 8)
      .map(l => `<div class="row"><span class="nm">${esc(l.reason)}<small>${dt(l.created)}</small></span><span class="vl">${l.delta > 0 ? '+' : ''}${l.delta}</span></div>`)
      .join('')}`;
    $('#uFrz').onclick = async e => {
      try {
        await call('adm_freeze', { uid, on: e.target.dataset.on === '1' });
        admUser();
      } catch (er) {
        toast(er.message);
      }
    };
  } catch (e) {
    $('#uRes').innerHTML = `<div class="empty">${esc(e.message)}</div>`;
  }
}

// ---------- chizish
const ICON = {
  play: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="2.5" y="7" width="19" height="11" rx="5.5"/><path d="M7.5 11v3M6 12.5h3"/><circle cx="15.5" cy="11.5" r="1" fill="currentColor"/><circle cx="17.5" cy="13.8" r="1" fill="currentColor"/></svg>',
  shop: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><rect x="3.5" y="9" width="17" height="11.5" rx="2"/><path d="M2.5 9h19v-2.5h-19zM12 6.5v14M12 6.5C10 3 6.5 3.5 7.5 6.5M12 6.5c2-3.5 5.5-3 4.5 0"/></svg>',
  top: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/></svg>',
  prof: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9.2"/><circle cx="12" cy="10" r="3.2"/><path d="M6 18.3c1.5-2.2 3.6-3.3 6-3.3s4.5 1.1 6 3.3"/></svg>'
};
function nav() {
  const v = ['play', 'shop', 'top', 'prof'];
  $('#nav').innerHTML = v
    .map((k, i) => `<button data-v="${k}" class="${S.view === k ? 'on' : ''}">${ICON[k]}<span>${esc(t.nav[i])}</span></button>`)
    .join('');
}
function render() {
  const app = $('#app');
  const V = { play: playView, shop: shopView, top: topView, prof: profView, admin: admView }[S.view] || playView;
  app.innerHTML = V();
  nav();
  if (S.view === 'play') {
    idleStrip();
    goState();
  }
}
async function refresh() {
  if (!S.online) return;
  try {
    const j = await call('state');
    S.st = j;
    S.tiers = j.tiers;
    if (j.bonus) toast(t.bonus(j.bonus));
    if (S.view === 'admin' && !j.admin) S.view = 'play';
  } catch (e) {
    if (e.status === 401) S.online = false;
    toast(e.message);
  }
}
async function loadShop() {
  try {
    const j = await call('shop');
    S.shop = j.shop;
    S.st && (S.st.me = j.me);
  } catch (e) {
    toast(e.message);
  }
}
async function go(v) {
  if (S.spinning) return;
  S.view = v;
  render();
  if (!S.online) return;
  if (v === 'shop') await loadShop();
  if (v === 'top')
    try {
      S.top = await call('top');
    } catch (e) {
      toast(e.message);
    }
  if (v === 'prof')
    try {
      S.hist = await call('history');
    } catch (e) {
      toast(e.message);
    }
  if (v === 'admin')
    try {
      S.adm = await call('adm_state');
    } catch (e) {
      toast(e.message);
      S.view = 'play';
    }
  if (v === S.view) render();
}
function back() {
  if (S.view !== 'play') return go('play');
  location.href = '../#games';
}
document.addEventListener('click', async e => {
  const el = e.target.closest('button, [data-tier]');
  if (!el || el.disabled) return;
  if (el.id === 'back') return back();
  if (el.dataset.v) return go(el.dataset.v);
  if (el.dataset.tier && !S.spinning) {
    S.tier = el.dataset.tier;
    haptic();
    return render();
  }
  if (el.id === 'demo') {
    S.demo = !S.demo;
    return render();
  }
  if (el.id === 'go') return spin();
  if (el.dataset.buy) return buy(el.dataset.buy);
  if (el.id === 'toAdm') return go('admin');
  if (el.id === 'copy') {
    const v = $('#refl').value;
    try {
      await navigator.clipboard.writeText(v);
    } catch {
      $('#refl').select();
      document.execCommand?.('copy');
    }
    return toast(t.copied);
  }
  if (el.id === 'share') {
    const v = $('#refl').value;
    const u = `https://t.me/share/url?url=${encodeURIComponent(v)}&text=${encodeURIComponent('🎡 Olam · ' + t.title)}`;
    if (tg?.openTelegramLink) tg.openTelegramLink(u);
    else open(u, '_blank');
    return;
  }
  if (el.id === 'saveCfg') {
    const body = {};
    for (const k of ['drumWeek', 'userDrumWeek', 'shopStock', 'premStock', 'userShopWeek']) body[k] = Number($('#c_' + k).value);
    for (const k of ['giftsOn', 'shopOn']) body[k] = $('#c_' + k).checked;
    try {
      S.adm = await call('adm_cfg', body);
      await refresh();
      toast('✅ Saqlandi');
      render();
    } catch (er) {
      toast(er.message);
    }
    return;
  }
  if (el.dataset.done || el.dataset.refund) {
    const rf = !!el.dataset.refund;
    if (!confirm(rf ? 'Coin qaytarilsinmi?' : 'Premium berildimi?')) return;
    try {
      S.adm = await call(rf ? 'adm_refund' : 'adm_done', { id: el.dataset.refund || el.dataset.done });
      render();
    } catch (er) {
      toast(er.message);
    }
    return;
  }
  if (el.dataset.retry || el.dataset.cancel) {
    const cancel = !!el.dataset.cancel;
    if (cancel && !confirm('Bekor qilib, o‘rniga coin berilsinmi?')) return;
    try {
      S.adm = await call(cancel ? 'adm_cancel' : 'adm_retry', { id: el.dataset.cancel || el.dataset.retry });
      render();
    } catch (er) {
      toast(er.message);
    }
    return;
  }
  if (el.id === 'uFind') return admUser();
});
addEventListener('resize', () => S.view === 'play' && !S.spinning && idleStrip());
setInterval(() => {
  if (S.view === 'play' && !S.spinning) {
    const me = S.st?.me;
    if (me && !me.freeOk && me.nextFree - now() <= 0) refresh().then(() => S.view === 'play' && !S.spinning && goState());
    else goState();
  }
}, 1000);

try {
  tg?.ready();
  tg?.expand();
  tg?.setHeaderColor?.('#140b07');
  tg?.setBackgroundColor?.('#140b07');
  tg?.BackButton?.show();
  tg?.BackButton?.onClick(back);
} catch {}
render();
(async () => {
  await refresh();
  if (S.view === 'admin') await go('admin');
  else render();
})();
