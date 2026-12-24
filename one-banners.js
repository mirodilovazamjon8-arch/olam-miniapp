// Olam — animatsiyali bannerlar: har 3 soniyada almashadi. Bosh sahifa, O‘yinlar, Foydali bo‘limlar, Retseptlar.
const D = './assets/desert/';
const NEWS = 'https://t.me/onesuperapp';
const lang = () => { try { const l = localStorage.getItem('olam-language') || 'uz'; return ['uz', 'ru', 'en'].includes(l) ? l : 'uz'; } catch { return 'uz'; } };
const tr = v => (v && typeof v === 'object' ? v[lang()] || v.uz : v || '');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const CTA = {
  open: { uz: 'Ochish', ru: 'Открыть', en: 'Open' },
  play: { uz: 'O‘ynash', ru: 'Играть', en: 'Play' },
  sub: { uz: 'Obuna bo‘lish', ru: 'Подписаться', en: 'Subscribe' },
  cook: { uz: 'Retseptni ko‘rish', ru: 'Смотреть рецепт', en: 'View recipe' }
};
const K = {
  game: { uz: 'O‘YIN', ru: 'ИГРА', en: 'GAME' },
  tool: { uz: 'FOYDALI', ru: 'ПОЛЕЗНОЕ', en: 'USEFUL' },
  recipe: { uz: 'RETSEPT', ru: 'РЕЦЕПТ', en: 'RECIPE' },
  isnew: { uz: 'YANGI', ru: 'НОВОЕ', en: 'NEW' }
};

const G = {
  mafia: { img: D + 'mafia-banner-sharp.webp', href: '/mafia-lobby/index.html?v=om-1', title: 'Mafia', cta: 'play',
    text: { uz: 'Do‘stlar bilan onlayn o‘ynang', ru: 'Играйте онлайн с друзьями', en: 'Play online with friends' } },
  snake: { img: D + 'snake.webp', href: './snake/', title: 'Olam SNAKE', cta: 'play',
    text: { uz: 'Neon ilon arenasi — 3D', ru: 'Неоновая арена змейки — 3D', en: 'Neon snake arena — 3D' } },
  pet: { img: D + 'pet-world.webp', href: './pet/', title: 'Pet World', cta: 'play',
    text: { uz: '3D uy hayvoningizni boqing', ru: 'Ухаживайте за 3D-питомцем', en: 'Take care of your 3D pet' } },
  bowling: { img: D + 'bowling.webp', href: './bowling/', title: 'Olam BOWLING', cta: 'play',
    text: { uz: 'Do‘stlar bilan onlayn bouling', ru: 'Онлайн-боулинг с друзьями', en: 'Online bowling with friends' } },
  territory: { img: './assets/games/territory.webp', href: './territory/', title: 'Olam TERRITORY', cta: 'play', pos: 'center',
    text: { uz: 'Hududlar jangi — real vaqtda xarita strategiyasi', ru: 'Битва за территории — стратегия в реальном времени', en: 'Territory battle — real-time map strategy' } }
};
const T = {
  home: { img: D + 'c-home.webp', href: './home/', title: 'Olam HOME',
    text: { uz: 'Uy va interyerni 2D/3D loyihalang', ru: 'Проектируйте дом и интерьер в 2D/3D', en: 'Design your home and interior in 2D/3D' } },
  til: { img: D + 'c-til.webp', href: './til/', title: 'Olam TA’LIM',
    text: { uz: 'Ingliz, rus va turk tillarini mashq qilib o‘rganing', ru: 'Учите английский, русский и турецкий', en: 'Learn English, Russian and Turkish' } },
  qr: { img: D + 'c-qr.webp', href: './qr/', title: 'Olam QR',
    text: { uz: 'QR kod yarating, dizayn bering va skanerlang', ru: 'Создавайте, оформляйте и сканируйте QR-коды', en: 'Create, style and scan QR codes' } },
  cv: { img: D + 'c-cv.webp', href: './cv/', title: 'Olam CV',
    text: { uz: 'Professional rezyume va A4 PDF bir necha daqiqada', ru: 'Профессиональное резюме и PDF A4 за минуты', en: 'A professional resume and A4 PDF in minutes' } },
  fin: { img: D + 'c-fin.webp', href: './fin/', title: 'Olam FINANCE',
    text: { uz: 'Daromad, xarajat, budjet va jamg‘arma — nazoratda', ru: 'Доходы, расходы, бюджет и накопления под контролем', en: 'Income, spending, budgets and savings under control' } },
  halal: { img: D + 'c-halal.webp', href: './halal/', title: 'Olam HALAL', isnew: true,
    text: { uz: 'Mahsulotni skanerlang: halollik va boykot — manbalar bilan', ru: 'Сканируйте товар: халяль и бойкот — с источниками', en: 'Scan a product: halal and boycott — with sources' } },
  stiker: { img: D + 'c-stickers.webp', href: './stiker/', title: { uz: 'Stiker va emoji', ru: 'Стикеры и эмодзи', en: 'Stickers & emoji' },
    text: { uz: 'O‘z stiker paketingizni yarating', ru: 'Создайте свой стикерпак', en: 'Create your own sticker pack' } }
};
const R = [
  ['palov', { uz: 'Choyxona palov', ru: 'Чайханский плов', en: 'Teahouse plov' }, { uz: 'Milliy osh — bosqichma-bosqich', ru: 'Национальный плов — шаг за шагом', en: 'The national dish — step by step' }],
  ['somsa', { uz: 'Qatlamali go‘shtli somsa', ru: 'Слоёная самса с мясом', en: 'Flaky meat somsa' }, { uz: 'Tandirdagidek qarsildoq', ru: 'Хрустящая, как из тандыра', en: 'Crispy like from a tandoor' }],
  ['lagmon', { uz: 'Uycha lag‘mon', ru: 'Домашний лагман', en: 'Homemade lagman' }, { uz: 'Qo‘lda cho‘zilgan ugra bilan', ru: 'С лапшой ручной работы', en: 'With hand-pulled noodles' }],
  ['manti', { uz: 'Go‘shtli manti', ru: 'Манты с мясом', en: 'Meat manti' }, { uz: 'Bug‘da pishgan, sersuv manti', ru: 'Сочные манты на пару', en: 'Juicy steamed dumplings' }],
  ['khachapuri', { uz: 'Ajaracha xachapuri', ru: 'Хачапури по-аджарски', en: 'Adjarian khachapuri' }, { uz: 'Pishloq va tuxumli qayiqcha', ru: 'Лодочка с сыром и яйцом', en: 'A cheese-and-egg boat' }],
  ['baklava', { uz: 'Pistali paxlava', ru: 'Пахлава с фисташками', en: 'Pistachio baklava' }, { uz: 'Turkcha shirinlik — uyda', ru: 'Турецкая сладость дома', en: 'Turkish dessert at home' }]
];

const SETS = {
  home: () => [
    { id: 'news', img: D + 'c-news.webp', href: NEWS, tg: true, pos: 'right', kicker: { uz: 'RASMIY KANAL', ru: 'ОФИЦИАЛЬНЫЙ КАНАЛ', en: 'OFFICIAL CHANNEL' },
      title: '@onesuperapp', text: { uz: 'Yangiliklar va sovg‘alarni birinchi bo‘lib biling', ru: 'Новости и подарки — узнавайте первыми', en: 'Be the first to get news and gifts' }, cta: 'sub' },
    { id: 'mars', img: D + 'c-mars.webp', href: './mars/', kicker: { uz: 'Olam MARS', ru: 'Olam MARS', en: 'Olam MARS' }, title: 'Olam MARS',
      text: { uz: 'Umumiy 3D Mars shahri: yer, uy, mashina', ru: 'Общий 3D-город на Марсе: земля, дом, машина', en: 'A shared 3D Mars city: land, house, car' }, cta: 'open' },
    { id: 'mafia', ...G.mafia, kicker: K.game },
    { id: 'halal', ...T.halal, kicker: K.isnew, cta: 'open' },
    { id: 'recipes', img: D + 'c-recipes.webp', href: '#recipes', kicker: { uz: 'RETSEPTLAR', ru: 'РЕЦЕПТЫ', en: 'RECIPES' },
      title: { uz: '50 ta retsept', ru: '50 рецептов', en: '50 recipes' }, text: { uz: 'O‘zbek va dunyo taomlari — rasm va bosqichlar bilan', ru: 'Узбекская и мировая кухня — с фото и шагами', en: 'Uzbek and world dishes — with photos and steps' }, cta: 'open' }
  ],
  games: () => Object.entries(G).map(([id, g]) => ({ id, ...g, kicker: K.game })),
  tools: () => Object.entries(T).map(([id, t]) => ({ id, ...t, kicker: t.isnew ? K.isnew : K.tool, cta: 'open' })),
  recipes: () => R.map(([id, title, text]) => ({ id, img: D + 'recipes/' + id + '.webp?v=2', href: '#recipes', recipe: id, kicker: K.recipe, title, text, cta: 'cook', pos: 'center' }))
};

let styled = false;
function style() {
  if (styled || document.querySelector('style[data-onb]')) return; styled = true;
  const s = document.createElement('style'); s.dataset.onb = '1';
  s.textContent = `.onb{position:relative;margin:0 0 18px;border-radius:20px;overflow:hidden;border:1px solid #f3d6b42e;box-shadow:0 12px 30px #0007;background:#140b07;height:clamp(178px,30vw,330px);touch-action:pan-y;user-select:none;-webkit-user-select:none;isolation:isolate}
.onb-s{position:absolute;inset:0;display:block;color:#fff;text-decoration:none;opacity:0;visibility:hidden;transition:opacity .7s ease,visibility 0s .7s}
.onb-s.on{opacity:1;visibility:visible;transition:opacity .7s ease,visibility 0s;z-index:1}
.onb-s img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transform:scale(1.1);transition:transform 3.6s ease-out}
.onb-s.on img{transform:scale(1)}
.onb-s::after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,#0c0604f2 0%,#0c0604c8 40%,#0c060440 70%,#0c060400 100%),linear-gradient(0deg,#0c0604cc 0%,#0c060400 45%)}
.onb-c{position:absolute;z-index:2;left:clamp(16px,4vw,40px);bottom:clamp(30px,4vw,44px);max-width:min(62%,460px)}
.onb-c>*{opacity:0;transform:translateY(14px);transition:opacity .5s ease,transform .5s ease}
.onb-s.on .onb-c>*{opacity:1;transform:none}
.onb-s.on .onb-c>:nth-child(2){transition-delay:.08s}.onb-s.on .onb-c>:nth-child(3){transition-delay:.16s}.onb-s.on .onb-c>:nth-child(4){transition-delay:.24s}
.onb-k{display:inline-flex;align-items:center;gap:6px;font-size:10px;font-weight:800;letter-spacing:1.4px;color:#ffd9b0;background:#2a170cbf;border:1px solid #f3d6b440;padding:5px 9px;border-radius:999px;backdrop-filter:blur(6px)}
.onb-k i{width:6px;height:6px;border-radius:50%;background:#ffb169;box-shadow:0 0 10px #ffb169}
.onb-t{display:block;font:800 clamp(21px,4.2vw,40px)/1.05 Outfit,system-ui,sans-serif;letter-spacing:-.6px;margin:9px 0 5px;text-shadow:0 2px 14px #0009}
.onb-p{display:block;font-size:clamp(12px,1.5vw,15px);line-height:1.4;color:#f1dfcf;margin:0 0 12px;text-shadow:0 1px 8px #000a}
.onb-b{display:inline-flex;align-items:center;gap:7px;padding:9px 14px;border-radius:12px;background:linear-gradient(135deg,#f0bd8c,#d98b4a);color:#fff;font-weight:800;font-size:13px;box-shadow:0 4px 0 #8a4f24,0 8px 18px #0006}
.onb-d{position:absolute;z-index:3;left:0;right:0;bottom:12px;display:flex;justify-content:center;gap:6px}
.onb-d button{position:relative;width:7px;height:7px;padding:0;border:0;border-radius:99px;background:#ffffff55;overflow:hidden;transition:width .3s ease;cursor:pointer}
.onb-d button.on{width:24px;background:#ffffff3a}
.onb-d button.on::after{content:"";position:absolute;inset:0;border-radius:inherit;background:#ffd2a6;transform-origin:left;animation:onbfill var(--onb-ms,3000ms) linear forwards}
.onb.paused .onb-d button.on::after{animation-play-state:paused}
@keyframes onbfill{from{transform:scaleX(0)}to{transform:scaleX(1)}}
.onb-n{position:absolute;z-index:3;top:12px;right:12px;font-size:11px;font-weight:800;color:#fff;background:#0007;border-radius:99px;padding:4px 9px;backdrop-filter:blur(6px)}
@media(max-width:700px){.onb{margin-bottom:16px}.onb-c{max-width:64%}.onb-b{padding:8px 12px;font-size:12px}}
@media(prefers-reduced-motion:reduce){.onb-s img,.onb-s.on img{transform:none;transition:none}.onb-c>*{transition:none}.onb-s{transition:none}}`;
  document.head.append(s);
}

function slideHTML(s, i) {
  const attrs = s.recipe ? ` data-recipe-open="${esc(s.recipe)}"` : s.tg ? ' data-onb-tg target="_blank" rel="noopener"' : '';
  return `<a class="onb-s${i === 0 ? ' on' : ''}" href="${esc(s.href)}"${attrs} aria-hidden="${i !== 0}"${i !== 0 ? ' tabindex="-1"' : ''} data-i="${i}">` +
    `<img src="${esc(s.img)}" alt="" loading="${i === 0 ? 'eager' : 'lazy'}" decoding="async" draggable="false" style="object-position:${s.pos || 'right center'}">` +
    `<span class="onb-c"><span class="onb-k"><i></i>${esc(tr(s.kicker))}</span><strong class="onb-t">${esc(tr(s.title))}</strong>` +
    `<span class="onb-p">${esc(tr(s.text))}</span>${s.cta ? `<span class="onb-b">${esc(tr(CTA[s.cta]))} →</span>` : ''}</span></a>`;
}

export function bannerHTML(kind) {
  const list = (SETS[kind] || (() => []))();
  if (!list.length) return '';
  return `<section class="onb" data-onb="${kind}" aria-roledescription="carousel" aria-label="Olam">${list.map(slideHTML).join('')}` +
    `<span class="onb-n" aria-hidden="true">1 / ${list.length}</span>` +
    `<div class="onb-d">${list.map((_, i) => `<button type="button" class="${i === 0 ? 'on' : ''}" data-go="${i}" aria-label="${i + 1}"></button>`).join('')}</div></section>`;
}

const MS = 3000;
const live = new Set();
function start(el) {
  const slides = [...el.querySelectorAll('.onb-s')], dots = [...el.querySelectorAll('.onb-d button')], num = el.querySelector('.onb-n');
  let cur = 0, timer = 0, held = false, x0 = null, y0 = 0, moved = false;
  el.style.setProperty('--onb-ms', MS + 'ms');
  const show = n => {
    cur = (n + slides.length) % slides.length;
    slides.forEach((s, i) => { const on = i === cur; s.classList.toggle('on', on); s.setAttribute('aria-hidden', String(!on)); if (on) s.removeAttribute('tabindex'); else s.tabIndex = -1; });
    dots.forEach((d, i) => { d.classList.remove('on'); if (i === cur) { void d.offsetWidth; d.classList.add('on'); } });
    if (num) num.textContent = cur + 1 + ' / ' + slides.length;
  };
  const stop = () => { clearInterval(timer); timer = 0; };
  const run = () => { stop(); if (slides.length < 2) return; timer = setInterval(() => { if (!el.isConnected) { kill(); return; } if (!held && !document.hidden) show(cur + 1); }, MS); };
  const kill = () => { stop(); live.delete(kill); };
  el.addEventListener('click', e => {
    const d = e.target.closest('[data-go]'); if (d) { e.preventDefault(); show(+d.dataset.go); run(); return; }
    if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; return; }
    const tg = e.target.closest('[data-onb-tg]');
    if (tg) { const w = window.Telegram?.WebApp; if (w?.openTelegramLink && w.initData) { e.preventDefault(); w.openTelegramLink(tg.href); } }
  }, true);
  const down = (x, y) => { x0 = x; y0 = y; moved = false; held = true; el.classList.add('paused'); };
  const up = x => { if (x0 !== null) { const dx = x - x0; if (Math.abs(dx) > 40) { moved = true; show(cur + (dx < 0 ? 1 : -1)); } } x0 = null; held = false; el.classList.remove('paused'); run(); };
  el.addEventListener('touchstart', e => down(e.touches[0].clientX, e.touches[0].clientY), { passive: true });
  el.addEventListener('touchend', e => up(e.changedTouches[0].clientX), { passive: true });
  el.addEventListener('touchcancel', () => { x0 = null; held = false; el.classList.remove('paused'); run(); }, { passive: true });
  el.addEventListener('mousedown', e => { if (e.button === 0) down(e.clientX, e.clientY); });
  el.addEventListener('mouseup', e => up(e.clientX));
  el.addEventListener('mouseleave', () => { if (x0 !== null) { x0 = null; held = false; el.classList.remove('paused'); } });
  live.add(kill); run();
}

// Bannerni sahifaga qo‘yish: bosh sahifada salomlashuvdan keyin, bo‘limlarda "← Bosh sahifaga" havolasidan keyin.
export function mountBanner(kind, root = document.querySelector('#main')) {
  [...live].forEach(k => k());
  if (!root) return;
  const anchor = kind === 'home' ? root.querySelector('.home-greeting') : root.querySelector('.recipes-page > .back');
  if (!anchor || root.querySelector('.onb')) return;
  style();
  anchor.insertAdjacentHTML('afterend', bannerHTML(kind));
  const el = root.querySelector('.onb'); if (el) start(el);
}

// Til almashsa — banner matnlarini yangilash.
let langHook = false;
export function bannerLangHook(rerender) {
  if (langHook) return; langHook = true;
  addEventListener('click', e => { if (e.target.closest('[data-language]')) setTimeout(rerender, 30); });
}
