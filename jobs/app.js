// Olam JOBS — ilova qobig‘i, marshrutlash, ro‘yxatdan o‘tish, ish qidiruvchi sahifalari, profil.
import {
  S,
  REF,
  t,
  esc,
  nl,
  ic,
  call,
  toast,
  errMsg,
  sheet,
  pick,
  confirmBox,
  loading,
  empty,
  errorBox,
  salary,
  ago,
  date,
  phoneFmt,
  money,
  haptic,
  tg,
  on,
  connect,
  setCounts,
  chooseFile,
  compressImage,
  openLink,
  inTelegram,
  fixUz,
  $,
  $$
} from './core.js?v=j2';
import {
  vacCard,
  candCard,
  compCard,
  logo,
  avatar,
  vbadge,
  appTag,
  stars,
  reviewsBlock,
  cvView,
  cvSheet,
  reportSheet,
  verifyPhone,
  phoneLine,
  field,
  selectBtn,
  skillsInput,
  bindSkills,
  readSkills,
  testBadge
} from './ui.js?v=j2';
import { HIRE } from './hire.js?v=j2';
import { CHAT } from './chat.js?v=j2';

const view = $('#view'),
  nav = $('#nav');
let cleanup = null,
  renderId = 0;

// ---------- marshrutlar
const SEEK_TABS = [
  ['/', 'home', 'Bosh sahifa'],
  ['/search', 'search', 'Qidiruv'],
  ['/saved', 'bookmark', 'Saqlanganlar'],
  ['/chats', 'chat', 'Xabarlar'],
  ['/profile', 'user', 'Profil']
];
const HIRE_TABS = [
  ['/hire', 'grid', 'Dashboard'],
  ['/hire/vacs', 'brief', 'Vakansiyalar'],
  ['/cands', 'users', 'Ishchilar'],
  ['/chats', 'chat', 'Xabarlar'],
  ['/profile', 'user', 'Profil']
];
const ROUTES = [
  [/^\/$/, p => home(p)],
  [/^\/onboard$/, p => onboard(p)],
  [/^\/search$/, p => search(p)],
  [/^\/vac\/([a-z0-9]+)$/, p => vacancy(p)],
  [/^\/saved$/, p => saved(p)],
  [/^\/profile$/, p => profile(p)],
  [/^\/profile\/edit$/, p => profileEdit(p)],
  [/^\/profile\/card$/, p => candEdit(p)],
  [/^\/cv$/, p => myCvs(p)],
  [/^\/myapps$/, p => myApps(p)],
  [/^\/myapp\/([a-z0-9]+)$/, p => myApp(p)],
  [/^\/company\/(?!edit$)([a-z0-9]+)$/, p => companyPage(p)],
  [/^\/notif$/, p => notifs(p)],
  [/^\/pricing$/, p => pricing(p)],
  ...HIRE.routes,
  ...CHAT.routes
];
function parse() {
  const h = location.hash.slice(1) || '/';
  const [path, q] = h.split('?');
  return { path: path || '/', q: new URLSearchParams(q || '') };
}
const isTab = path => [...SEEK_TABS, ...HIRE_TABS].some(([p]) => p === path);

async function render() {
  const { path, q } = parse();
  if (!S.ready) return;
  if (!S.me.onboarded && path !== '/onboard') return location.replace('#/onboard');
  const id = ++renderId;
  if (cleanup) {
    try {
      cleanup();
    } catch {}
    cleanup = null;
  }
  const r = ROUTES.find(([re]) => re.test(path));
  const m = r ? path.match(r[0]) : null;
  // ish beruvchi sahifalari ish beruvchi rejimini yoqadi va aksincha
  const hirePath = /^\/(hire|cands|cand\/|app\/|company\/edit)/.test(path);
  if (hirePath && S.me.mode !== 'hire') setMode('hire', false);
  drawNav(path);
  const tabbed = isTab(path) || path === '/' || path === '/hire';
  document.body.classList.toggle(
    'no-nav',
    path === '/onboard' ||
      /^\/chat\//.test(path) ||
      /^\/vac\//.test(path) ||
      /\/(new|edit)$/.test(path) ||
      /^\/hire\/vac\//.test(path)
  );
  try {
    tg?.BackButton?.[tabbed || path === '/onboard' ? 'hide' : 'show']();
  } catch {}
  view.scrollTop = 0;
  window.scrollTo(0, 0);
  view.innerHTML = loading(4);
  view.className = 'view enter';
  requestAnimationFrame(() => view.classList.remove('enter'));
  if (!r) {
    view.innerHTML = empty(
      'alert',
      t('Sahifa topilmadi'),
      '',
      `<a class="btn" href="#/">${t('Bosh sahifa')}</a>`
    );
    return;
  }
  try {
    const c = await r[1]({ m, q, id, path, alive: () => id === renderId });
    if (id === renderId) cleanup = typeof c === 'function' ? c : null;
  } catch (e) {
    if (id === renderId) view.innerHTML = errorBox(e);
  }
}
export const alive = id => id === renderId;
export function rerender() {
  render();
}

function drawNav(path) {
  const tabs = S.me?.mode === 'hire' ? HIRE_TABS : SEEK_TABS;
  const cur =
    tabs
      .slice()
      .sort((a, b) => b[0].length - a[0].length)
      .find(([p]) => (p === '/' ? path === '/' : path === p || path.startsWith(p + '/'))) ||
    (path === '/' ? tabs[0] : null);
  nav.innerHTML = tabs
    .map(([p, i, l]) => {
      const badge =
        p === '/chats' ? S.counts.msgs : p === '/hire' ? S.counts.newApps : p === '/profile' ? 0 : 0;
      return `<a href="#${p}" class="${cur && cur[0] === p ? 'on' : ''}">${ic(i)}<span>${esc(t(l))}</span>${badge ? `<b class="badge">${badge > 99 ? '99+' : badge}</b>` : ''}</a>`;
    })
    .join('');
}
on(ev => {
  if (ev === 'counts') {
    drawNav(parse().path);
    $$('[data-notif-badge]').forEach(b => {
      b.textContent = S.counts.notif || '';
      b.hidden = !S.counts.notif;
    });
  }
});
export async function setMode(mode, go = true) {
  S.me.mode = mode;
  call('profile.save', { mode }).catch(() => {});
  if (go) location.hash = mode === 'hire' ? '#/hire' : '#/';
  else drawNav(parse().path);
}

// ---------- umumiy bosishlar
document.addEventListener('click', async e => {
  const save = e.target.closest('[data-save-job],[data-save-cand]');
  if (save) {
    e.preventDefault();
    e.stopPropagation();
    const job = save.dataset.saveJob,
      onNow = !save.classList.contains('on');
    save.classList.toggle('on', onNow);
    haptic();
    try {
      await call('save.toggle', { kind: job ? 'job' : 'cand', id: job || save.dataset.saveCand, on: onNow });
      toast(onNow ? t('Saqlanganlarga qo‘shildi') : t('Saqlanganlardan olindi'));
    } catch (er) {
      save.classList.toggle('on', !onNow);
      toast(errMsg(er), 'err');
    }
    return;
  }
  const rep = e.target.closest('[data-report]');
  if (rep) {
    e.preventDefault();
    const [k, id] = rep.dataset.report.split(':');
    return reportSheet(k, id);
  }
  if (e.target.closest('[data-retry]')) return render();
  const ext = e.target.closest('[data-ext]');
  if (ext) {
    e.preventDefault();
    return openLink(ext.dataset.ext);
  }
  const href = e.target.closest('[data-href]');
  if (href && !e.target.closest('a,button,input,label,textarea')) location.hash = href.dataset.href;
});

// ---------- ONBOARDING
async function onboard() {
  const me = S.me;
  let step = me.first ? 1 : 0;
  const d = {
    first: me.first || (me.tgName || '').split(' ')[0] || '',
    last: me.last || (me.tgName || '').split(' ').slice(1).join(' '),
    phone: me.phone,
    region: me.region,
    district: me.district,
    goal: me.goal
  };
  const draw = () => {
    const steps = [
      () => `<div class="ob-hero"><div class="ob-logo">${jobsLogo(true)}</div><h1>${t('Ishingizni toping.<br>Jamoangizni yig‘ing.')}</h1><p>${t('O‘zbekiston bo‘ylab vakansiyalar, ishchilar katalogi, arizalar va to‘g‘ridan-to‘g‘ri chat — barchasi Telegram ichida.')}</p>
        <div class="ob-feats">${[
          ['search', 'Ish qidirish', 'Viloyat, tuman, maosh va jadval bo‘yicha'],
          ['users', 'Ishchi topish', 'Kasb, tajriba va ko‘nikma bo‘yicha'],
          ['shield', 'Ishonch', 'Telegram orqali tasdiqlangan telefon, avtomatik moderatsiya']
        ]
          .map(
            ([i, a, b]) =>
              `<div class="ob-f glass">${ic(i)}<div><b>${t(a)}</b><small>${t(b)}</small></div></div>`
          )
          .join('')}</div></div>`,
      () =>
        `<h2>${t('Ismingiz')}</h2><p class="muted">${t('Ish beruvchi va nomzodlar sizni shu ism bilan ko‘radi.')}</p>${field(t('Ism'), `<input class="input" data-k="first" value="${esc(d.first)}" maxlength="40" autocomplete="given-name">`)}${field(t('Familiya'), `<input class="input" data-k="last" value="${esc(d.last)}" maxlength="40" autocomplete="family-name">`)}`,
      () => `<h2>${t('Telefon raqami')}</h2><p class="muted">${t('Raqamni Telegram orqali ulashsangiz, profilingizda «Tasdiqlangan» belgisi chiqadi. E’lon joylashtirish uchun tasdiqlash shart.')}</p>
        <button class="btn wide" data-verify>${ic('phone')}${S.me.phoneVerified ? t('Tasdiqlangan: ') + esc(phoneFmt(S.me.phone)) : t('Telegram orqali ulashish')}</button>
        <div class="or"><span>${t('yoki qo‘lda kiriting')}</span></div>${field(t('Telefon'), `<input class="input" data-k="phone" inputmode="tel" value="${esc(phoneFmt(d.phone))}" placeholder="+998 90 123 45 67" maxlength="20">`)}`,
      () =>
        `<h2>${t('Yashash hududingiz')}</h2><p class="muted">${t('Yaqin atrofdagi ishlarni ko‘rsatamiz.')}</p>${field(t('Viloyat'), selectBtn('region', REF.regionName(d.region), d.region, t('Viloyatni tanlang')))}${d.region ? field(t('Shahar / tuman'), selectBtn('district', d.district, d.district, t('Tanlang (ixtiyoriy)'))) : ''}`,
      () =>
        `<h2>${t('Maqsadingiz')}</h2><p class="muted">${t('Keyin profil orqali istalgan vaqtda almashtirasiz.')}</p><div class="goal-list">${[
          ['seek', 'search', 'Ish qidiraman', 'Vakansiyalar, arizalar, CV'],
          ['hire', 'users', 'Ishchi qidiraman', 'Vakansiya joylashtirish, nomzodlar'],
          ['both', 'swap', 'Ikkalasidan foydalanaman', 'Ikki rejim orasida almashish']
        ]
          .map(
            ([v, i, a, b]) =>
              `<button class="goal glass ${d.goal === v ? 'on' : ''}" data-goal="${v}">${ic(i)}<div><b>${t(a)}</b><small>${t(b)}</small></div><span class="radio-dot"></span></button>`
          )
          .join('')}</div>`
    ];
    view.innerHTML = `<div class="onboard"><div class="ob-prog">${steps.map((_, i) => `<i class="${i <= step ? 'on' : ''}"></i>`).join('')}</div><div class="ob-body">${steps[step]()}</div>
      <div class="ob-foot">${step ? `<button class="btn ghost" data-prev>${ic('back')}</button>` : ''}<button class="btn grow" data-next>${step === 0 ? t('Boshlash') : step === steps.length - 1 ? t('Tayyor') : t('Davom etish')}</button></div></div>`;
    $$('[data-k]', view).forEach(i => (i.oninput = () => (d[i.dataset.k] = i.value)));
  };
  view.onclick = async e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.goal) {
      d.goal = b.dataset.goal;
      haptic();
      return draw();
    }
    if (b.dataset.pick === 'region') {
      const v = await pick(
        t('Viloyat'),
        S.ref.regions.map(r => [r.id, r.name]),
        d.region
      );
      if (v !== undefined) ((d.region = v), (d.district = ''));
      return draw();
    }
    if (b.dataset.pick === 'district') {
      const v = await pick(
        t('Shahar / tuman'),
        REF.region(d.region).d.map(x => [x, x]),
        d.district
      );
      if (v !== undefined) d.district = v;
      return draw();
    }
    if (b.hasAttribute('data-verify')) {
      if (await verifyPhone()) ((d.phone = S.me.phone), draw());
      return;
    }
    if (b.hasAttribute('data-prev')) return (step--, draw());
    if (b.hasAttribute('data-next')) {
      if (step === 1 && !d.first.trim()) return toast(t('Ismingizni kiriting'), 'err');
      if (step === 2 && !d.phone && !S.me.phoneVerified)
        return toast(t('Telefon raqamini kiriting yoki ulashing'), 'err');
      if (step === 3 && !d.region) return toast(t('Viloyatni tanlang'), 'err');
      if (step < 4) return (step++, draw());
      if (!d.goal) return toast(t('Maqsadni tanlang'), 'err');
      b.disabled = true;
      try {
        const body = {
          onboard: true,
          first: fixUz(d.first),
          last: fixUz(d.last),
          region: d.region,
          district: d.district || '',
          goal: d.goal
        };
        if (!S.me.phoneVerified || (d.phone && d.phone.replace(/\D/g, '') !== S.me.phone.replace(/\D/g, '')))
          body.phone = d.phone;
        const j = await call('profile.save', body);
        S.me = j.me;
        haptic('ok');
        view.onclick = null;
        location.replace(S.me.mode === 'hire' ? '#/hire' : '#/');
      } catch (er) {
        toast(errMsg(er), 'err');
        b.disabled = false;
      }
    }
  };
  draw();
  return () => (view.onclick = null);
}
export const jobsLogo = big =>
  `<span class="jlogo ${big ? 'big' : ''}"><img src="../assets/one-icon.png" alt=""><b>Olam</b><i>JOBS</i></span>`;

// ---------- BOSH SAHIFA (ish qidiruvchi)
async function home({ alive }) {
  if (S.me.mode === 'hire') return location.replace('#/hire');
  const j = await call('vac.home');
  if (!alive()) return;
  const me = S.me;
  const sec = (title, list, more = '') =>
    list.length
      ? `<section class="block"><div class="bh"><h3>${esc(title)}</h3>${more}</div><div class="hscroll">${list.map(v => vacCard(v)).join('')}</div></section>`
      : '';
  const allCats = S.ref.categories;
  const pop = j.popular.length ? j.popular : [];
  const popMap = new Map(pop.map(p => [p.id, p.n]));
  const cats = [...pop.map(p => REF.cat(p.id)), ...allCats.filter(c => !popMap.has(c.id))].slice(0, 8);
  const noJobs = !j.stats.vacancies;
  view.innerHTML = `
  <header class="topbar">${jobsLogo()}<div class="tb-r">
    <button class="chip-btn" data-region>${ic('pin')}${esc(me.region ? REF.regionName(me.region) : t('Hudud'))}</button>
    <a href="#/notif" class="icon-btn" aria-label="${t('Bildirishnomalar')}">${ic('bell')}<b class="badge" data-notif-badge ${S.counts.notif ? '' : 'hidden'}>${S.counts.notif || ''}</b></a>
    <a href="#/profile" class="ava-link">${avatar(S.avatar, me.first || me.tgName, 'sm')}</a></div></header>
  <section class="hero">
    <p class="hello">${t('Salom, {n}', { n: esc(me.first || me.tgName || '') })} 👋</p>
    <h1>${t('Qanday ish qidiryapsiz?')}</h1>
    <form class="bigsearch glass" data-search>${ic('search')}<input name="q" placeholder="${t('Lavozim, kasb yoki kompaniya')}" enterkeyhint="search" autocomplete="off"><button class="btn sm">${t('Topish')}</button></form>
    <div class="duo"><a href="#/search" class="duo-b a">${ic('search')}<b>${t('ISH QIDIRAMAN')}</b><small>${t('{n} ta faol vakansiya', { n: money(j.stats.vacancies) })}</small></a>
      <button class="duo-b b" data-hire>${ic('users')}<b>${t('ISHCHI QIDIRAMAN')}</b><small>${t('{n} ta nomzod', { n: money(j.stats.candidates) })}</small></button></div>
  </section>
  ${noJobs ? `<section class="block"><div class="glass note-card">${ic('spark')}<div><b>${t('Platforma endigina ishga tushdi')}</b><p>${t('Hozircha faol vakansiyalar yo‘q. Ish beruvchi bo‘lsangiz — birinchi e’lonni joylashtiring. Ish qidirsangiz — obuna bo‘ling, mos ish chiqqanda Telegram orqali xabar beramiz.')}</p><div class="row gap wrap"><button class="btn sm" data-hire>${t('Vakansiya joylashtirish')}</button><a class="btn sm ghost" href="#/search?alert=1">${t('Obuna bo‘lish')}</a></div></div></div></section>` : ''}
  ${sec(t('Siz uchun tavsiya'), j.recommended, `<a href="#/search?category=${esc(me.category)}" class="more">${t('Barchasi')}</a>`)}
  ${!me.profession && !noJobs ? `<a class="glass tip" href="#/profile/card">${ic('spark')}<span>${t('Kasbingizni kiriting — sizga mos vakansiyalarni tavsiya qilamiz')}</span>${ic('chev')}</a>` : ''}
  ${sec(t('Yangi e’lonlar'), j.fresh, `<a href="#/search" class="more">${t('Barchasi')}</a>`)}
  <section class="block"><div class="bh"><h3>${t('Mashhur kasblar')}</h3><a href="#/search" class="more">${t('Barchasi')}</a></div>
    <div class="catgrid">${cats.map(c => `<a class="cat glass" href="#/search?category=${c.id}"><span class="cat-ic">${c.ic}</span><b>${esc(c.name)}</b><small>${popMap.get(c.id) ? t('{n} ta vakansiya', { n: popMap.get(c.id) }) : t('Vakansiyalar')}</small></a>`).join('')}</div></section>
  ${sec(me.region ? t('{r} bo‘yicha ishlar', { r: REF.regionName(me.region) }) : t('Yaqin hududdagi ishlar'), j.near, `<a href="#/search?region=${esc(me.region)}" class="more">${t('Barchasi')}</a>`)}
  ${j.companies.length ? `<section class="block"><div class="bh"><h3>${t('Tasdiqlangan kompaniyalar')}</h3></div><div class="hscroll comps">${j.companies.map(compCard).join('')}</div></section>` : ''}
  <section class="block"><a class="catalog-card" data-hire href="#/cands">${ic('users')}<div><b>${t('Ishchilar katalogi')}</b><small>${t('Kasb, tajriba va hudud bo‘yicha nomzodlarni toping')}</small></div>${ic('chev')}</a></section>
  ${sec(t('Oxirgi ko‘rilganlar'), j.recent)}
  <div class="footnote">${t('Olam JOBS — O‘zbekiston uchun ish va ishchi topish platformasi')}</div>`;
  view.querySelector('[data-search]').onsubmit = e => {
    e.preventDefault();
    const q = new FormData(e.target).get('q').trim();
    location.hash = '#/search' + (q ? '?q=' + encodeURIComponent(q) : '');
  };
  view.querySelectorAll('[data-hire]').forEach(b =>
    b.addEventListener('click', e => {
      e.preventDefault();
      S.me.mode = 'hire';
      call('profile.save', { mode: 'hire' }).catch(() => {});
      location.hash = b.getAttribute('href') === '#/cands' ? '#/cands' : '#/hire';
    })
  );
  view.querySelector('[data-region]').onclick = async () => {
    const v = await pick(
      t('Hududingiz'),
      S.ref.regions.map(r => [r.id, r.name]),
      me.region
    );
    if (v === undefined) return;
    try {
      const r = await call('profile.save', { region: v });
      S.me = r.me;
      render();
    } catch (e) {
      toast(errMsg(e), 'err');
    }
  };
}

// ---------- QIDIRUV
const QUICK = [
  ['new', 'Eng yangi'],
  ['salary', 'Eng yuqori maosh'],
  ['negotiable', 'Maosh kelishiladi'],
  ['noexp', 'Tajribasiz'],
  ['remote', 'Masofaviy'],
  ['daily', 'Kunlik ishlar'],
  ['full', 'To‘liq stavka'],
  ['part', 'Yarim stavka'],
  ['shift', 'Smenali ish']
];
async function search({ q, alive }) {
  const st = {
    q: q.get('q') || '',
    category: q.get('category') || '',
    region: q.get('region') ?? '',
    district: q.get('district') || '',
    salary: Number(q.get('salary')) || 0,
    exp: q.get('exp') || '',
    work: q.get('work') || '',
    schedule: q.get('schedule') || '',
    sort: q.get('sort') || 'new',
    filters: (q.get('f') || '').split(',').filter(Boolean),
    page: 0
  };
  let items = [],
    total = 0,
    more = false,
    ctrl = null;
  const syncUrl = () => {
    const p = new URLSearchParams();
    for (const k of ['q', 'category', 'region', 'district', 'exp', 'work', 'schedule'])
      if (st[k]) p.set(k, st[k]);
    if (st.salary) p.set('salary', st.salary);
    if (st.sort !== 'new') p.set('sort', st.sort);
    if (st.filters.length) p.set('f', st.filters.join(','));
    history.replaceState(null, '', '#/search' + (p.toString() ? '?' + p : ''));
  };
  const nFilters = () =>
    ['category', 'region', 'exp', 'work', 'schedule'].filter(k => st[k]).length + (st.salary ? 1 : 0);
  view.innerHTML = `<header class="pagehead"><h2>${t('Vakansiyalar')}</h2><button class="icon-btn" data-alert aria-label="${t('Obuna')}">${ic('bell')}</button></header>
    <form class="searchbar glass" data-form>${ic('search')}<input name="q" value="${esc(st.q)}" placeholder="${t('Lavozim, kasb yoki kompaniya')}" enterkeyhint="search" autocomplete="off"><button type="button" class="icon-btn f" data-filters aria-label="${t('Filtrlar')}">${ic('filter')}<b class="badge" data-fc hidden></b></button></form>
    <div class="qchips hscroll-x">${QUICK.map(([k, l]) => `<button class="qchip" data-q="${k}">${esc(t(l))}</button>`).join('')}</div>
    <div class="active-f" data-active></div>
    <div class="res-head"><span data-total></span></div>
    <div class="list" data-list>${loading(4)}</div>`;
  const listEl = $('[data-list]', view);
  const paintChips = () => {
    $$('[data-q]', view).forEach(b => {
      const k = b.dataset.q;
      b.classList.toggle('on', k === 'new' || k === 'salary' ? st.sort === k : st.filters.includes(k));
    });
    const fc = $('[data-fc]', view);
    fc.textContent = nFilters();
    fc.hidden = !nFilters();
    const act = [];
    if (st.category) act.push(['category', REF.catName(st.category)]);
    if (st.region) act.push(['region', REF.regionName(st.region) + (st.district ? ', ' + st.district : '')]);
    if (st.salary) act.push(['salary', t('{n} so‘mdan', { n: money(st.salary) })]);
    if (st.exp) act.push(['exp', REF.pair('exp', st.exp)]);
    if (st.work) act.push(['work', REF.pair('work', st.work)]);
    if (st.schedule) act.push(['schedule', REF.pair('schedules', st.schedule)]);
    $('[data-active]', view).innerHTML = act
      .map(([k, l]) => `<button class="af" data-rmf="${k}">${esc(l)}${ic('x')}</button>`)
      .join('');
  };
  const load = async (append = false) => {
    ctrl?.abort();
    ctrl = new AbortController();
    if (!append) {
      st.page = 0;
      listEl.innerHTML = loading(4);
    }
    syncUrl();
    paintChips();
    try {
      const j = await call('vac.search', st, { signal: ctrl.signal });
      if (!alive()) return;
      items = append ? items.concat(j.items) : j.items;
      total = j.total;
      more = j.more;
      $('[data-total]', view).textContent = t('{n} ta vakansiya topildi', { n: money(total) });
      listEl.innerHTML = items.length
        ? items.map(v => vacCard(v)).join('') +
          (more ? `<button class="btn ghost wide" data-more>${t('Yana ko‘rsatish')}</button>` : '')
        : empty(
            'search',
            t('Hech narsa topilmadi'),
            t('Filtrlarni kamaytiring yoki obuna bo‘ling — mos vakansiya chiqqanda xabar beramiz.'),
            `<button class="btn sm" data-alert>${ic('bell')}${t('Obuna bo‘lish')}</button>`
          );
    } catch (e) {
      if (e.name !== 'AbortError' && alive()) listEl.innerHTML = errorBox(e);
    }
  };
  let tmr = 0;
  const form = $('[data-form]', view);
  form.q.oninput = () => {
    clearTimeout(tmr);
    tmr = setTimeout(() => ((st.q = form.q.value.trim()), load()), 450);
  };
  form.onsubmit = e => {
    e.preventDefault();
    form.q.blur();
    st.q = form.q.value.trim();
    load();
  };
  view.onclick = async e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.q) {
      const k = b.dataset.q;
      if (k === 'new' || k === 'salary') st.sort = k;
      else st.filters = st.filters.includes(k) ? st.filters.filter(x => x !== k) : [...st.filters, k];
      haptic();
      return load();
    }
    if (b.dataset.rmf) {
      st[b.dataset.rmf] = b.dataset.rmf === 'salary' ? 0 : '';
      if (b.dataset.rmf === 'region') st.district = '';
      return load();
    }
    if (b.hasAttribute('data-more')) {
      st.page++;
      b.disabled = true;
      return load(true);
    }
    if (b.hasAttribute('data-filters')) return filterSheet(st, load);
    if (b.hasAttribute('data-alert')) return alertSheet(st);
  };
  load();
  if (q.get('alert')) alertSheet(st);
  return () => {
    view.onclick = null;
    ctrl?.abort();
  };
}
function filterSheet(st, apply) {
  const d = { ...st };
  const s = sheet('', { title: t('Filtrlar'), cls: 'tall' });
  const body = s.querySelector('.sheet-body');
  const opt = (list, k) =>
    `<div class="seg wrap">${list.map(([v, l]) => `<button class="sg ${d[k] === v ? 'on' : ''}" data-set="${k}" data-v="${v}">${esc(t(l))}</button>`).join('')}</div>`;
  const draw = () => {
    body.innerHTML = `${field(t('Kategoriya'), selectBtn('category', REF.catName(d.category), d.category, t('Barcha kasblar')))}
      ${field(t('Viloyat'), selectBtn('region', REF.regionName(d.region), d.region, t('Butun O‘zbekiston')))}
      ${d.region ? field(t('Shahar / tuman'), selectBtn('district', d.district, d.district, t('Barchasi'))) : ''}
      ${field(t('Maosh (dan, so‘m)'), `<input class="input" inputmode="numeric" data-salary value="${d.salary ? money(d.salary) : ''}" placeholder="${t('Masalan: 3 000 000')}">`)}
      ${field(t('Ish jadvali'), opt(S.ref.schedules, 'schedule'))}
      ${field(t('Tajriba'), opt(S.ref.exp, 'exp'))}
      ${field(t('Ish formati'), opt(S.ref.work, 'work'))}
      <div class="row gap sticky-foot"><button class="btn ghost grow" data-reset>${t('Tozalash')}</button><button class="btn grow" data-apply>${t('Ko‘rsatish')}</button></div>`;
    const sal = body.querySelector('[data-salary]');
    sal.oninput = () => {
      const n = Number(sal.value.replace(/\D/g, '')) || 0;
      d.salary = n;
      sal.value = n ? money(n) : '';
    };
  };
  body.onclick = async e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.set) {
      d[b.dataset.set] = d[b.dataset.set] === b.dataset.v ? '' : b.dataset.v;
      return draw();
    }
    if (b.dataset.pick === 'category') {
      const v = await pick(
        t('Kategoriya'),
        [['', t('Barcha kasblar')], ...S.ref.categories.map(c => [c.id, c.ic + '  ' + c.name])],
        d.category
      );
      if (v !== undefined) d.category = v;
      return draw();
    }
    if (b.dataset.pick === 'region') {
      const v = await pick(
        t('Viloyat'),
        [['', t('Butun O‘zbekiston')], ...S.ref.regions.map(r => [r.id, r.name])],
        d.region
      );
      if (v !== undefined) ((d.region = v), (d.district = ''));
      return draw();
    }
    if (b.dataset.pick === 'district') {
      const v = await pick(
        t('Shahar / tuman'),
        [['', t('Barchasi')], ...REF.region(d.region).d.map(x => [x, x])],
        d.district
      );
      if (v !== undefined) d.district = v;
      return draw();
    }
    if (b.hasAttribute('data-reset')) {
      Object.assign(d, {
        category: '',
        region: '',
        district: '',
        salary: 0,
        schedule: '',
        exp: '',
        work: ''
      });
      return draw();
    }
    if (b.hasAttribute('data-apply')) {
      Object.assign(st, d);
      s.close();
      apply();
    }
  };
  draw();
}
function alertSheet(st) {
  const s = sheet(
    `<p class="muted">${t('Shu shartlarga mos yangi vakansiya joylashtirilganda Telegram orqali xabar yuboramiz (kuniga ko‘pi bilan 10 ta).')}</p>
    ${field(t('Kalit so‘z'), `<input class="input" data-q value="${esc(st.q)}" placeholder="${t('Masalan: buxgalter')}">`)}
    <div class="sum glass"><div><small>${t('Kategoriya')}</small><b>${esc(REF.catName(st.category) || t('Barchasi'))}</b></div><div><small>${t('Hudud')}</small><b>${esc(REF.regionName(st.region) || t('Butun O‘zbekiston'))}</b></div></div>
    <label class="switch-row"><span>${t('Faqat masofaviy')}</span><input type="checkbox" data-remote ${st.filters.includes('remote') ? 'checked' : ''}><i></i></label>
    <button class="btn wide mt" data-save>${ic('bell')}${t('Obuna bo‘lish')}</button>`,
    { title: t('Yangi ishlar haqida xabar') }
  );
  s.querySelector('[data-save]').onclick = async e => {
    e.currentTarget.disabled = true;
    try {
      await call('alert.save', {
        q: s.querySelector('[data-q]').value,
        category: st.category,
        region: st.region,
        remote: s.querySelector('[data-remote]').checked
      });
      toast(t('Obuna yoqildi'), 'ok');
      haptic('ok');
      s.close();
    } catch (er) {
      toast(errMsg(er), 'err');
      e.currentTarget.disabled = false;
    }
  };
}

// ---------- VAKANSIYA
async function vacancy({ m, alive }) {
  const { vacancy: v } = await call('vac.get', { id: m[1] });
  if (!alive()) return;
  const c = v.companyFull || v.company;
  const place = [v.address, v.district, v.regionName].filter(Boolean).join(', ');
  const list = s => {
    const ls = String(s || '')
      .split(/\n+/)
      .map(x => x.replace(/^\s*[-•*·]\s*/, '').trim())
      .filter(Boolean);
    return ls.length > 1
      ? `<ul class="bul">${ls.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`
      : `<p>${nl(s)}</p>`;
  };
  const ct = v.contact;
  view.innerHTML = `<header class="pagehead clear"><button class="icon-btn" onclick="history.length>1?history.back():location.hash='#/'" aria-label="${t('Orqaga')}">${ic('back')}</button><div class="row">
      ${v.owner ? '' : `<button class="icon-btn save-btn ${v.saved ? 'on' : ''}" data-save-job="${v.id}">${ic('bookmark')}</button>`}
      <button class="icon-btn" data-share>${ic('link')}</button>${v.owner ? '' : `<button class="icon-btn" data-report="vacancy:${v.id}" aria-label="${t('Shikoyat')}">${ic('flag')}</button>`}</div></header>
  <section class="vhero">
    ${logo(c.logo, c.name, 'xl')}
    <h1>${esc(v.title)}</h1>
    <a class="vcomp" href="#/company/${c.id}">${esc(c.name)}${vbadge(c.verified)}</a>
    <div class="vsal">${esc(salary(v))}</div>
    <div class="chips center">
      <span class="chip">${ic('pin')}${esc([v.district, v.regionName].filter(Boolean).join(', '))}</span>
      <span class="chip">${ic('clock')}${esc(REF.pair('schedules', v.schedule))}</span>
      <span class="chip lav">${esc(REF.pair('work', v.work))}</span>
      <span class="chip">${ic('brief')}${esc(REF.pair('exp', v.exp))}</span>
    </div>
    <small class="muted">${t('E’lon qilingan')}: ${esc(date(v.published))} · ${ic('eye')} ${v.views}</small>
    ${v.vip ? `<span class="tag vipt">${ic('crown')}VIP</span>` : ''}${testBadge(v.is_test)}
    ${v.owner && v.status !== 'active' ? `<div class="glass warnbox">${ic('info')}<div><b>${t('Holat')}: ${esc(t({ moderation: 'Tekshiruvda', draft: 'Qoralama', paused: 'To‘xtatilgan', closed: 'Yopilgan', rejected: 'Rad etildi', hidden: 'Yashirilgan' }[v.status] || v.status))}</b>${v.mod_reason ? `<p>${esc(v.mod_reason)}</p>` : ''}</div></div>` : ''}
  </section>
  <section class="block glass pad"><h3>${t('Vazifalar')}</h3>${list(v.duties)}</section>
  ${v.reqs ? `<section class="block glass pad"><h3>${t('Talablar')}</h3>${list(v.reqs)}<p class="muted sm">${t('Tajriba')}: ${esc(REF.pair('exp', v.exp))}</p></section>` : ''}
  ${v.benefits ? `<section class="block glass pad"><h3>${t('Imtiyozlar')}</h3>${list(v.benefits)}</section>` : ''}
  ${v.skills.length ? `<section class="block glass pad"><h3>${t('Ko‘nikmalar')}</h3><div class="skills">${v.skills.map(s => `<span>${esc(s)}</span>`).join('')}</div></section>` : ''}
  <section class="block glass pad"><h3>${t('Ish joyi')}</h3><p class="row gap">${ic('pin')}${esc(place)}</p><p class="row gap">${ic('clock')}${esc(REF.pair('schedules', v.schedule))} · ${esc(REF.pair('work', v.work))}</p></section>
  <section class="block"><h3 class="pad-x">${t('Ish beruvchi')}</h3><a class="glass empcard" href="#/company/${c.id}">${logo(c.logo, c.name, 'lg')}<div><b>${esc(c.name)}${vbadge(c.verified)}</b><small>${esc([c.sphereName, c.regionName].filter(Boolean).join(' · '))}</small>${c.rating ? `<small>${stars(c.rating, 'sm')} ${c.rating} (${c.reviews})</small>` : ''}<small>${t('{n} ta faol vakansiya', { n: c.active })}</small></div>${ic('chev')}</a></section>
  ${ct ? `<section class="block glass pad"><h3>${t('Aloqa')}</h3>${ct.name ? `<p class="row gap">${ic('user')}${esc(ct.name)}</p>` : ''}${ct.phone ? `<a class="row gap link" href="tel:${esc(ct.phone)}">${ic('phone')}${esc(phoneFmt(ct.phone))}</a>` : ''}${ct.telegram ? `<button class="row gap link" data-ext="https://t.me/${esc(ct.telegram.replace(/^@/, ''))}">${ic('send')}${esc(ct.telegram)}</button>` : ''}</section>` : v.contactHidden ? `<section class="block glass pad lockbox">${ic('shield')}<p>${t('Aloqa ma’lumotlari ariza yuborgandan keyin ochiladi')}</p></section>` : ''}
  ${v.similar.length ? `<section class="block"><div class="bh"><h3>${t('O‘xshash vakansiyalar')}</h3></div><div class="list">${v.similar.map(x => vacCard(x)).join('')}</div></section>` : ''}
  <div class="spacer"></div>
  <div class="sticky-cta">${v.owner ? `<a class="btn wide ghost" href="#/hire/apps?vac=${v.id}">${ic('inbox')}${t('Arizalar')} (${v.apps || 0})</a><a class="btn wide" href="#/hire/vac/${v.id}/edit">${ic('edit')}${t('Tahrirlash')}</a>` : v.applied ? `<a class="btn wide ghost" href="#/myapp/${v.applied.id}">${ic('check')}${t('Ariza yuborilgan')} · ${esc(t(REF.pair('appStatus', v.applied.status)))}</a>` : `<button class="btn wide big" data-apply>${t('ARIZA YUBORISH')}</button>`}</div>`;
  view.querySelector('[data-apply]')?.addEventListener('click', () => applyFlow(v));
  view.querySelector('[data-share]').onclick = () => {
    const url = `https://t.me/onesuperapp?startapp=job_${v.id}`;
    if (tg?.openTelegramLink)
      tg.openTelegramLink(
        `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(v.title + ' — ' + c.name + ' (Olam JOBS)')}`
      );
    else navigator.clipboard?.writeText(url).then(() => toast(t('Havola nusxalandi')));
  };
}

// ---------- ARIZA YUBORISH (4 qadam)
async function applyFlow(v) {
  const s = sheet(loading(2), { title: t('Ariza yuborish'), cls: 'tall' });
  const body = s.querySelector('.sheet-body');
  const d = { cv: '', message: '', phone: S.me.phone, step: 0 };
  let cvs = [],
    cvAvail = true;
  try {
    const j = await call('cv.list');
    cvs = j.docs;
    cvAvail = j.available;
    if (cvs[0]) d.cv = cvs[0].id;
  } catch (e) {
    cvAvail = false;
  }
  const steps = ['CV', 'Xabar', 'Telefon', 'Yuborish'];
  const draw = () => {
    const head = `<div class="steps">${steps.map((x, i) => `<span class="${i < d.step ? 'done' : i === d.step ? 'on' : ''}"><i>${i < d.step ? ic('check') : i + 1}</i>${esc(t(x))}</span>`).join('')}</div>`;
    let inner = '';
    if (d.step === 0)
      inner = `<p class="muted">${t('Ish beruvchiga qaysi rezyumeni yuborasiz?')}</p><div class="pick-list">
        ${cvs.map(c => `<label class="radio card glass"><input type="radio" name="cv" value="${c.id}" ${d.cv === c.id ? 'checked' : ''}><span><b>${esc(c.title)}</b><small>${esc(c.headline || '')}${c.exp ? ' · ' + t('{n} ta ish joyi', { n: c.exp }) : ''}</small></span></label>`).join('')}
        <label class="radio card glass"><input type="radio" name="cv" value="" ${!d.cv ? 'checked' : ''}><span><b>${t('CV’siz yuborish')}</b><small>${t('Faqat profil ma’lumotlari va xabar')}</small></span></label></div>
        ${!cvAvail ? `<p class="hint">${t('Olam CV bilan aloqa bo‘lmadi. Keyinroq urinib ko‘ring.')}</p>` : ''}
        <a class="btn ghost wide" href="/cv/#/new">${ic('plus')}${t('Olam CV’da yangi rezyume yaratish')}</a>`;
    if (d.step === 1)
      inner = `<p class="muted">${t('Qisqacha o‘zingiz haqingizda yozing (ixtiyoriy).')}</p><textarea class="input" rows="6" maxlength="1000" data-msg placeholder="${t('Assalomu alaykum! Ushbu vakansiya bo‘yicha…')}">${esc(d.message)}</textarea>`;
    if (d.step === 2)
      inner = `<p class="muted">${t('Ish beruvchi siz bilan shu raqam orqali bog‘lanadi.')}</p><div class="glass sum"><div><small>${t('Telefon')}</small><b>${phoneLine({ ...S.me, phone: d.phone, phoneVerified: S.me.phoneVerified && d.phone === S.me.phone })}</b></div></div>
        ${S.me.phoneVerified && d.phone === S.me.phone ? '' : `<button class="btn wide" data-verify>${ic('phone')}${t('Telegram orqali tasdiqlash')}</button>`}
        ${field(t('Boshqa raqam'), `<input class="input" inputmode="tel" data-phone value="${esc(phoneFmt(d.phone))}" placeholder="+998 90 123 45 67">`)}`;
    if (d.step === 3) {
      const cv = cvs.find(c => c.id === d.cv);
      inner = `<div class="glass sum col"><div><small>${t('Vakansiya')}</small><b>${esc(v.title)}</b></div><div><small>${t('Kompaniya')}</small><b>${esc(v.company.name)}</b></div><div><small>${t('Rezyume')}</small><b>${esc(cv ? cv.title : t('CV’siz'))}</b></div><div><small>${t('Telefon')}</small><b>${esc(phoneFmt(d.phone))}</b></div>${d.message ? `<div><small>${t('Xabar')}</small><p>${nl(d.message)}</p></div>` : ''}</div>
        <p class="hint">${t('Yuborilgach, ish beruvchi rezyumengiz, xabaringiz va telefon raqamingizni ko‘radi. Bir vakansiyaga faqat bir marta ariza yuboriladi.')}</p>`;
    }
    body.innerHTML =
      head +
      `<div class="step-body">${inner}</div><div class="row gap sticky-foot">${d.step ? `<button class="btn ghost" data-prev>${ic('back')}</button>` : ''}<button class="btn grow" data-next>${d.step === 3 ? t('Arizani yuborish') : t('Davom etish')}</button></div>`;
    body.querySelectorAll('input[name=cv]').forEach(r => (r.onchange = () => (d.cv = r.value)));
    const msg = body.querySelector('[data-msg]');
    if (msg) msg.oninput = () => (d.message = msg.value);
    const ph = body.querySelector('[data-phone]');
    if (ph) ph.oninput = () => (d.phone = ph.value);
  };
  body.onclick = async e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.hasAttribute('data-prev')) return (d.step--, draw());
    if (b.hasAttribute('data-verify')) {
      if (await verifyPhone()) ((d.phone = S.me.phone), draw());
      return;
    }
    if (b.hasAttribute('data-next')) {
      if (d.step === 2 && d.phone.replace(/\D/g, '').length < 9)
        return toast(t('Telefon raqamini kiriting'), 'err');
      if (d.step < 3) return (d.step++, draw());
      b.disabled = true;
      b.innerHTML = `<span class="spin"></span>`;
      try {
        const r = await call('app.create', {
          vacancy: v.id,
          cv: d.cv,
          message: fixUz(d.message),
          phone: d.phone
        });
        haptic('ok');
        body.innerHTML = `<div class="success"><div class="ok-ring">${ic('check')}</div><h3>${t('Ariza yuborildi!')}</h3><p>${t('Ish beruvchi arizani ko‘rib chiqqach, holat o‘zgarishi haqida Telegram orqali xabar beramiz.')}</p><a class="btn wide" href="#/myapp/${r.id}">${t('Arizani kuzatish')}</a><button class="btn ghost wide" data-close>${t('Yopish')}</button></div>`;
        s.addEventListener('click', ev => ev.target.closest('[data-close]') && render(), { once: true });
      } catch (er) {
        toast(errMsg(er), 'err');
        b.disabled = false;
        b.textContent = t('Arizani yuborish');
      }
    }
  };
  draw();
}

// ---------- SAQLANGANLAR
async function saved({ q, alive }) {
  const j = await call('saved.list');
  if (!alive()) return;
  const hire = S.me.mode === 'hire';
  let tab = q.get('tab') || (hire ? 'cands' : 'jobs');
  const tabs = [
    ['jobs', 'Vakansiyalar', j.jobs.length],
    ['companies', 'Kompaniyalar', j.companies.length],
    ['alerts', 'Obunalar', j.alerts.length],
    ...(hire || j.candidates.length ? [['cands', 'Nomzodlar', j.candidates.length]] : [])
  ];
  const draw = () => {
    let inner = '';
    if (tab === 'jobs')
      inner = j.jobs.length
        ? j.jobs.map(v => vacCard(v)).join('')
        : empty(
            'bookmark',
            t('Saqlangan vakansiyalar yo‘q'),
            t('Vakansiya kartasidagi belgini bosib saqlang.'),
            `<a class="btn sm" href="#/search">${t('Vakansiyalarni ko‘rish')}</a>`
          );
    if (tab === 'companies')
      inner = j.companies.length
        ? `<div class="comp-list">${j.companies.map(compCard).join('')}</div>`
        : empty(
            'building',
            t('Kuzatilayotgan kompaniyalar yo‘q'),
            t('Kompaniya sahifasida «Kuzatish»ni bosing — yangi vakansiyalari haqida xabar olasiz.')
          );
    if (tab === 'alerts')
      inner =
        (j.alerts.length
          ? j.alerts
              .map(
                a =>
                  `<div class="glass alert-row"><div>${ic('bell')}<span><b>${esc(a.q || REF.catName(a.category) || t('Barcha vakansiyalar'))}</b><small>${esc([a.q && REF.catName(a.category), REF.regionName(a.region) || t('Butun O‘zbekiston'), a.remote ? t('Masofaviy') : ''].filter(Boolean).join(' · '))}</small></span></div><button class="icon-btn" data-del-alert="${a.id}">${ic('trash')}</button></div>`
              )
              .join('')
          : empty(
              'bell',
              t('Obunalar yo‘q'),
              t('Qidiruv sahifasida «Obuna» tugmasini bosing — mos ish chiqqanda xabar beramiz.')
            )) + `<a class="btn ghost wide mt" href="#/search?alert=1">${ic('plus')}${t('Yangi obuna')}</a>`;
    if (tab === 'cands')
      inner = j.candidates.length
        ? j.candidates.map(c => candCard(c)).join('')
        : empty(
            'users',
            t('Saqlangan nomzodlar yo‘q'),
            '',
            `<a class="btn sm" href="#/cands">${t('Ishchilar katalogi')}</a>`
          );
    view.innerHTML = `<header class="pagehead"><h2>${t('Saqlanganlar')}</h2></header><div class="tabs">${tabs.map(([k, l, n]) => `<button class="${tab === k ? 'on' : ''}" data-tab="${k}">${esc(t(l))}${n ? ` <b>${n}</b>` : ''}</button>`).join('')}</div><div class="list">${inner}</div>`;
  };
  view.onclick = async e => {
    const b = e.target.closest('button');
    if (b?.dataset.tab) {
      tab = b.dataset.tab;
      history.replaceState(null, '', '#/saved?tab=' + tab);
      return draw();
    }
    if (b?.dataset.delAlert) {
      await call('alert.del', { id: b.dataset.delAlert }).catch(() => {});
      j.alerts = j.alerts.filter(a => a.id !== b.dataset.delAlert);
      draw();
    }
  };
  draw();
  return () => (view.onclick = null);
}

// ---------- PROFIL
async function profile({ alive }) {
  const j = await call('profile.get');
  if (!alive()) return;
  S.me = j.me;
  S.avatar = j.avatar;
  S.company = j.company;
  const me = j.me,
    hire = me.mode === 'hire';
  const row = (href, icn, label, sub = '', extra = '') =>
    `<a class="mrow" href="${href}">${ic(icn)}<span><b>${esc(label)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</span>${extra}${ic('chev')}</a>`;
  view.innerHTML = `<header class="pagehead"><h2>${t('Profil')}</h2><a class="icon-btn" href="#/notif">${ic('bell')}<b class="badge" data-notif-badge ${S.counts.notif ? '' : 'hidden'}>${S.counts.notif || ''}</b></a></header>
  <section class="prof-card glass">
    <button class="ava-edit" data-ava>${avatar(j.avatar, me.first || me.tgName, 'xl')}<span>${ic('camera')}</span></button>
    <h3>${esc([me.first, me.last].filter(Boolean).join(' ') || me.tgName)}</h3>
    <p class="muted">${esc(me.profession || (hire ? S.company?.name || t('Ish beruvchi') : t('Kasb ko‘rsatilmagan')))}</p>
    <div class="prof-phone">${phoneLine(me)}</div>
    ${me.phoneVerified ? '' : `<button class="btn sm" data-verify>${ic('phone')}${t('Telegram orqali tasdiqlash')}</button>`}
  </section>
  <section class="mode-sw glass"><button class="${!hire ? 'on' : ''}" data-mode="seek">${ic('search')}${t('Ish qidiruvchi')}</button><button class="${hire ? 'on' : ''}" data-mode="hire">${ic('building')}${t('Ish beruvchi')}</button></section>
  <section class="menu glass">
    ${row('#/profile/edit', 'user', t('Shaxsiy ma’lumotlar'), [phoneFmt(me.phone), REF.regionName(me.region)].filter(Boolean).join(' · '))}
    ${hire ? row('#/company/edit', 'building', t('Kompaniya profili'), S.company ? S.company.name + (S.company.verified ? ' · ' + t('Tasdiqlangan') : '') : t('Hali yaratilmagan')) + row('#/hire/vacs', 'brief', t('Mening vakansiyalarim')) + row('#/hire/apps', 'inbox', t('Kelgan arizalar'), '', S.counts.newApps ? `<b class="badge static">${S.counts.newApps}</b>` : '') + row('#/saved?tab=cands', 'bookmark', t('Saqlangan nomzodlar')) : row('#/profile/card', 'spark', t('Nomzod kartam'), me.visible ? t('Ishchilar katalogida ko‘rinadi') : t('Katalogda yashirin')) + row('#/cv', 'doc', t('Mening CV’larim'), t('Olam CV bilan bog‘langan')) + row('#/myapps', 'inbox', t('Mening arizalarim'))}
    ${row('#/notif', 'bell', t('Bildirishnomalar'), '', S.counts.notif ? `<b class="badge static">${S.counts.notif}</b>` : '')}
    ${row('#/pricing', 'crown', t('Pullik xizmatlar'), t('Test rejimi'))}
  </section>
  <section class="menu glass">
    <label class="mrow sw">${ic('send')}<span><b>${t('Telegram xabarnomalari')}</b><small>${t('Arizalar, xabarlar va mos vakansiyalar')}</small></span><span class="switch"><input type="checkbox" data-notify ${me.notify ? 'checked' : ''}><i></i></span></label>
    <button class="mrow" data-ext="https://t.me/onesuperapp">${ic('info')}<span><b>${t('Qo‘llab-quvvatlash')}</b><small>@onesuperapp</small></span>${ic('chev')}</button>
    <a class="mrow" href="/">${ic('logout')}<span><b>${t('Olam bosh sahifasi')}</b></span>${ic('chev')}</a>
  </section>
  <p class="footnote">${t('Shaxsiy telefon va CV faqat sizning ruxsatingiz bilan ko‘rsatiladi.')}</p>`;
  view.onclick = async e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.mode) return setMode(b.dataset.mode);
    if (b.hasAttribute('data-verify')) return (await verifyPhone()) && render();
    if (b.hasAttribute('data-ava')) {
      const f = await chooseFile('image/*');
      if (!f) return;
      try {
        const p = await compressImage(f, 512, 0.85);
        const r = await call('profile.avatar', p);
        S.avatar = r.avatar;
        toast(t('Rasm yangilandi'), 'ok');
        render();
      } catch (er) {
        toast(errMsg(er), 'err');
      }
    }
  };
  view.querySelector('[data-notify]').onchange = async e => {
    try {
      await call('profile.save', { notify: e.target.checked });
      toast(e.target.checked ? t('Xabarnomalar yoqildi') : t('Xabarnomalar o‘chirildi'));
    } catch (er) {
      toast(errMsg(er), 'err');
    }
  };
  return () => (view.onclick = null);
}
async function profileEdit() {
  const me = S.me;
  const d = {
    first: me.first,
    last: me.last,
    phone: phoneFmt(me.phone),
    region: me.region,
    district: me.district,
    goal: me.goal
  };
  const draw = () => {
    view.innerHTML = `<header class="pagehead"><button class="icon-btn" onclick="history.back()">${ic('back')}</button><h2>${t('Shaxsiy ma’lumotlar')}</h2><span></span></header>
    <div class="form glass pad">
      ${field(t('Ism'), `<input class="input" data-k="first" value="${esc(d.first)}" maxlength="40">`)}
      ${field(t('Familiya'), `<input class="input" data-k="last" value="${esc(d.last)}" maxlength="40">`)}
      ${field(t('Telefon'), `<input class="input" data-k="phone" inputmode="tel" value="${esc(d.phone)}" maxlength="20">`, me.phoneVerified ? t('Raqamni o‘zgartirsangiz, qayta tasdiqlash kerak bo‘ladi') : t('Tasdiqlash uchun profil sahifasida «Telegram orqali tasdiqlash»ni bosing'))}
      ${field(t('Viloyat'), selectBtn('region', REF.regionName(d.region), d.region, t('Tanlang')))}
      ${d.region ? field(t('Shahar / tuman'), selectBtn('district', d.district, d.district, t('Tanlang'))) : ''}
      ${field(
        t('Maqsad'),
        `<div class="seg">${[
          ['seek', 'Ish qidiraman'],
          ['hire', 'Ishchi qidiraman'],
          ['both', 'Ikkalasi']
        ]
          .map(([v, l]) => `<button class="sg ${d.goal === v ? 'on' : ''}" data-goal="${v}">${t(l)}</button>`)
          .join('')}</div>`
      )}
    </div><div class="sticky-cta"><button class="btn wide" data-save>${t('Saqlash')}</button></div>`;
    $$('[data-k]', view).forEach(i => (i.oninput = () => (d[i.dataset.k] = i.value)));
  };
  view.onclick = async e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.goal) return ((d.goal = b.dataset.goal), draw());
    if (b.dataset.pick === 'region') {
      const v = await pick(
        t('Viloyat'),
        S.ref.regions.map(r => [r.id, r.name]),
        d.region
      );
      if (v !== undefined) ((d.region = v), (d.district = ''));
      return draw();
    }
    if (b.dataset.pick === 'district') {
      const v = await pick(
        t('Shahar / tuman'),
        REF.region(d.region).d.map(x => [x, x]),
        d.district
      );
      if (v !== undefined) d.district = v;
      return draw();
    }
    if (b.hasAttribute('data-save')) {
      b.disabled = true;
      try {
        const body = {
          first: fixUz(d.first),
          last: fixUz(d.last),
          region: d.region,
          district: d.district,
          goal: d.goal
        };
        if (d.phone.replace(/\D/g, '') !== me.phone.replace(/\D/g, '')) body.phone = d.phone;
        const j = await call('profile.save', body);
        S.me = j.me;
        toast(t('Saqlandi'), 'ok');
        history.back();
      } catch (er) {
        toast(errMsg(er), 'err');
        b.disabled = false;
      }
    }
  };
  draw();
  return () => (view.onclick = null);
}
// Nomzod kartasi (ishchilar katalogi uchun)
async function candEdit() {
  const me = S.me;
  const d = {
    profession: me.profession,
    category: me.category,
    exp: me.exp,
    salary: me.salary,
    schedule: me.schedule,
    start: me.start,
    about: me.about,
    visible: me.visible,
    showPhone: me.showPhone
  };
  const seg = (list, k) =>
    `<div class="seg wrap">${list.map(([v, l]) => `<button class="sg ${d[k] === v ? 'on' : ''}" data-set="${k}" data-v="${v}">${esc(t(l))}</button>`).join('')}</div>`;
  const draw = () => {
    view.innerHTML = `<header class="pagehead"><button class="icon-btn" onclick="history.back()">${ic('back')}</button><h2>${t('Nomzod kartam')}</h2><span></span></header>
    <p class="muted pad-x">${t('Bu ma’lumotlar ishchilar katalogida ko‘rinadi. Telefon raqamingiz faqat ruxsat bersangiz yoki ariza yuborgan ish beruvchiga ochiladi.')}</p>
    <div class="form glass pad">
      <label class="switch-row"><span><b>${t('Katalogda ko‘rinish')}</b><small>${t('Ish beruvchilar sizni topishi va taklif yuborishi mumkin')}</small></span><input type="checkbox" data-c="visible" ${d.visible ? 'checked' : ''}><i></i></label>
      ${field(t('Kasb / lavozim'), `<input class="input" data-k="profession" value="${esc(d.profession)}" maxlength="80" placeholder="${t('Masalan: Sotuv menejeri')}">`)}
      ${field(t('Kategoriya'), selectBtn('category', REF.catName(d.category), d.category, t('Tanlang')))}
      ${field(t('Tajriba'), seg(S.ref.exp, 'exp'))}
      ${field(t('Kutilayotgan maosh (so‘m)'), `<input class="input" inputmode="numeric" data-salary value="${d.salary ? money(d.salary) : ''}" placeholder="5 000 000">`)}
      ${field(t('Ish jadvali'), seg(S.ref.schedules, 'schedule'))}
      ${field(t('Ish boshlash vaqti'), seg(S.ref.start, 'start'))}
      ${field(t('Ko‘nikmalar'), skillsInput('sk', me.skills))}
      ${field(t('O‘zingiz haqingizda'), `<textarea class="input" rows="4" data-k="about" maxlength="1500">${esc(d.about)}</textarea>`)}
      <label class="switch-row"><span><b>${t('Telefonimni ko‘rsatish')}</b><small>${t('O‘chiq bo‘lsa, raqam faqat siz ariza yuborgan ish beruvchiga ko‘rinadi')}</small></span><input type="checkbox" data-c="showPhone" ${d.showPhone ? 'checked' : ''}><i></i></label>
    </div><div class="sticky-cta"><button class="btn wide" data-save>${t('Saqlash')}</button></div>`;
    $$('[data-k]', view).forEach(i => (i.oninput = () => (d[i.dataset.k] = i.value)));
    $$('[data-c]', view).forEach(i => (i.onchange = () => (d[i.dataset.c] = i.checked)));
    const sal = $('[data-salary]', view);
    sal.oninput = () => {
      d.salary = Number(sal.value.replace(/\D/g, '')) || 0;
      sal.value = d.salary ? money(d.salary) : '';
    };
    bindSkills(view);
  };
  view.onclick = async e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.set) {
      const keep = readSkills(view, 'sk');
      me.skills = keep;
      d[b.dataset.set] = d[b.dataset.set] === b.dataset.v ? '' : b.dataset.v;
      return draw();
    }
    if (b.dataset.pick === 'category') {
      me.skills = readSkills(view, 'sk');
      const v = await pick(
        t('Kategoriya'),
        S.ref.categories.map(c => [c.id, c.ic + '  ' + c.name]),
        d.category
      );
      if (v !== undefined) d.category = v;
      return draw();
    }
    if (b.hasAttribute('data-save')) {
      b.disabled = true;
      try {
        const j = await call('profile.save', {
          ...d,
          profession: fixUz(d.profession),
          about: fixUz(d.about),
          skills: readSkills(view, 'sk')
        });
        S.me = j.me;
        toast(t('Saqlandi'), 'ok');
        history.back();
      } catch (er) {
        toast(errMsg(er), 'err');
        b.disabled = false;
      }
    }
  };
  draw();
  return () => (view.onclick = null);
}

// ---------- MENING CV’LARIM (Olam CV integratsiyasi)
async function myCvs({ alive }) {
  const j = await call('cv.list');
  if (!alive()) return;
  const draw = () => {
    view.innerHTML = `<header class="pagehead"><button class="icon-btn" onclick="history.back()">${ic('back')}</button><h2>${t('Mening CV’larim')}</h2><span></span></header>
    <div class="glass note-card sm">${ic('doc')}<div><p>${t('Rezyumelar Olam CV bo‘limida yaratiladi va tahrirlanadi (shablonlar, PDF). Bu yerda ularni ish beruvchilarga ko‘rsatish yoki yashirishni boshqarasiz.')}</p></div></div>
    ${!j.available ? errorBox({ message: t('Olam CV bilan aloqa bo‘lmadi') }) : ''}
    <div class="list">${
      j.docs.length
        ? j.docs
            .map(
              c => `<div class="glass cvrow"><div class="cv-ic">${ic('doc')}</div><div class="grow"><b>${esc(c.title)}</b><small>${esc(c.headline || t('Lavozim ko‘rsatilmagan'))} · ${esc(date(c.updated))}</small>
      <label class="switch-row mini"><span>${c.visible ? t('Ish beruvchilarga ko‘rinadi') : t('Yashirin')}</span><input type="checkbox" data-vis="${c.id}" ${c.visible ? 'checked' : ''}><i></i></label></div>
      <div class="col gap-s"><button class="icon-btn" data-view="${c.id}" aria-label="${t('Ko‘rish')}">${ic('eye')}</button><a class="icon-btn" href="/cv/#/edit/${c.id}" aria-label="${t('Tahrirlash')}">${ic('edit')}</a></div></div>`
            )
            .join('')
        : empty('doc', t('Hali CV yo‘q'), t('Olam CV’da 3 daqiqada professional rezyume yarating.'))
    }</div>
    <a class="btn wide mt" href="/cv/#/new">${ic('plus')}${t('Olam CV’da yangi rezyume')}</a>
    ${j.plan && !j.plan.premium ? `<p class="hint center">${t('Bepul tarifda 1 ta CV. Bir nechta CV — Olam CV Premium.')}</p>` : ''}`;
  };
  view.onchange = async e => {
    const i = e.target.closest('[data-vis]');
    if (!i) return;
    try {
      await call('cv.visible', { id: i.dataset.vis, on: i.checked });
      j.docs.find(c => c.id === i.dataset.vis).visible = i.checked;
      toast(i.checked ? t('CV ish beruvchilarga ko‘rinadi') : t('CV yashirildi'));
      draw();
    } catch (er) {
      i.checked = !i.checked;
      toast(errMsg(er), 'err');
    }
  };
  view.onclick = async e => {
    const b = e.target.closest('[data-view]');
    if (!b) return;
    const r = await fetch(`${(await import('./core.js?v=j2')).API}/cv/api/get?id=${b.dataset.view}`, {
      headers: { 'X-Init-Data': (await import('./core.js?v=j2')).initData() }
    })
      .then(r => r.json())
      .catch(() => null);
    if (r?.doc) cvSheet(r.doc, r.doc.title);
    else toast(t('CV ochilmadi'), 'err');
  };
  draw();
  return () => {
    view.onclick = null;
    view.onchange = null;
  };
}

// ---------- MENING ARIZALARIM
async function myApps({ alive }) {
  const j = await call('app.mine');
  if (!alive()) return;
  view.innerHTML = `<header class="pagehead"><button class="icon-btn" onclick="history.back()">${ic('back')}</button><h2>${t('Mening arizalarim')}</h2><span></span></header>
  <div class="list">${j.items.length ? j.items.map(a => `<a class="glass arow" href="#/myapp/${a.id}">${logo(a.company.logo, a.company.name)}<div class="grow"><b>${esc(a.title)}</b><small>${esc(a.company.name || '')}${vbadge(a.company.verified)} · ${esc(ago(a.created))}</small></div>${appTag(a.status)}</a>`).join('') : empty('inbox', t('Hali ariza yubormagansiz'), '', `<a class="btn sm" href="#/search">${t('Vakansiyalarni ko‘rish')}</a>`)}</div>`;
}
const FLOW = ['new', 'review', 'interview', 'accepted'];
async function myApp({ m, alive }) {
  const { app: a } = await call('app.get', { id: m[1] });
  if (!alive()) return;
  const idx = a.status === 'rejected' ? -1 : FLOW.indexOf(a.status);
  view.innerHTML = `<header class="pagehead"><button class="icon-btn" onclick="history.back()">${ic('back')}</button><h2>${t('Ariza')}</h2><span></span></header>
  ${vacCardMini(a.vacancy)}
  <section class="block glass pad"><h3>${t('Holat')}</h3>
    ${a.status === 'rejected' ? `<div class="rejbox">${ic('x')}<b>${t('Afsuski, arizangiz rad etildi')}</b><p class="muted">${t('Boshqa vakansiyalarni ko‘rib chiqing — sizga mos ish albatta topiladi.')}</p></div>` : `<div class="timeline">${FLOW.map((s, i) => `<div class="tl ${i <= idx ? 'done' : ''} ${i === idx ? 'cur' : ''}"><i>${i <= idx ? ic('check') : ''}</i><span>${esc(t(REF.pair('appStatus', s)))}</span></div>`).join('')}</div>`}
    <small class="muted">${t('Yuborilgan')}: ${esc(date(a.created))} · ${t('Yangilangan')}: ${esc(ago(a.updated))}</small></section>
  ${a.message ? `<section class="block glass pad"><h3>${t('Xabaringiz')}</h3><p>${nl(a.message)}</p></section>` : ''}
  ${a.cv ? `<section class="block glass pad row between"><div><h3>${t('Yuborilgan rezyume')}</h3><small class="muted">${esc(a.cv.title || '')}</small></div><button class="btn sm ghost" data-cv>${ic('eye')}${t('Ko‘rish')}</button></section>` : ''}
  ${reviewPart(a)}
  <div class="sticky-cta"><button class="btn wide" data-chat>${ic('chat')}${t('Ish beruvchiga yozish')}</button></div>`;
  view.querySelector('[data-cv]')?.addEventListener('click', () => cvSheet(a.cv, a.cv.title));
  view.querySelector('[data-chat]').onclick = () => openAppChat(a);
  bindReview(a);
}
export async function openAppChat(a) {
  try {
    const r = a.conv ? { conv: a.conv } : await call('conv.open', { app: a.id });
    location.hash = '#/chat/' + r.conv;
  } catch (e) {
    toast(errMsg(e), 'err');
  }
}
export const vacCardMini = v =>
  `<a class="glass vmini" href="#/vac/${v.id}">${logo(v.company.logo, v.company.name)}<div><b>${esc(v.title)}</b><small>${esc(v.company.name)}${vbadge(v.company.verified)}</small><small class="lavt">${esc(salary(v))}</small></div>${ic('chev')}</a>`;
export function reviewPart(a) {
  if (a.review)
    return `<section class="block glass pad"><h3>${t('Sizning bahoingiz')}</h3>${stars(a.review.stars)}${a.review.body ? `<p>${nl(a.review.body)}</p>` : ''}</section>`;
  if (a.canReview)
    return `<section class="block glass pad" data-review><h3>${a.isEmployer ? t('Nomzodni baholang') : t('Ish beruvchini baholang')}</h3><div class="star-in">${[1, 2, 3, 4, 5].map(i => `<button data-star="${i}">${ic('star')}</button>`).join('')}</div><textarea class="input" rows="3" maxlength="800" placeholder="${t('Izoh (ixtiyoriy)')}" data-rtext></textarea><button class="btn wide mt" data-rsend>${t('Bahoni yuborish')}</button><p class="hint">${t('Baho faqat haqiqiy ish munosabatidan keyin beriladi va har bir ish bo‘yicha bir marta.')}</p></section>`;
  if (a.reviewWhen)
    return `<section class="block glass pad"><p class="muted">${ic('info')} ${t('Baholash {d} dan keyin ochiladi', { d: date(a.reviewWhen) })}</p></section>`;
  return '';
}
export function bindReview(a) {
  const box = view.querySelector('[data-review]');
  if (!box) return;
  let n = 0;
  box.onclick = async e => {
    const s = e.target.closest('[data-star]');
    if (s) {
      n = Number(s.dataset.star);
      box.querySelectorAll('[data-star]').forEach(b => b.classList.toggle('on', Number(b.dataset.star) <= n));
      return haptic();
    }
    if (e.target.closest('[data-rsend]')) {
      if (!n) return toast(t('Yulduzni tanlang'), 'err');
      try {
        await call('review.create', { app: a.id, stars: n, text: box.querySelector('[data-rtext]').value });
        toast(t('Rahmat! Baho qabul qilindi'), 'ok');
        render();
      } catch (er) {
        toast(errMsg(er), 'err');
      }
    }
  };
}

// ---------- KOMPANIYA SAHIFASI
async function companyPage({ m, alive }) {
  const { company: c } = await call('company.get', { id: m[1] });
  if (!alive()) return;
  const so = c.socials || {};
  view.innerHTML = `<header class="pagehead clear"><button class="icon-btn" onclick="history.back()">${ic('back')}</button><div class="row">${c.own ? `<a class="icon-btn" href="#/company/edit">${ic('edit')}</a>` : `<button class="icon-btn" data-report="company:${c.id}">${ic('flag')}</button>`}</div></header>
  <section class="vhero">${logo(c.logo, c.name, 'xl')}<h1>${esc(c.name)}${vbadge(c.verified)}</h1><p class="muted">${esc([c.sphereName, c.regionName].filter(Boolean).join(' · '))}</p>
    ${c.rating ? `<div>${stars(c.rating)} <b>${c.rating}</b> <small class="muted">(${c.reviews})</small></div>` : ''}
    <div class="stat-row"><div><b>${c.active}</b><small>${t('vakansiya')}</small></div><div><b>${c.followers}</b><small>${t('kuzatuvchi')}</small></div><div><b>${c.reviews}</b><small>${t('baho')}</small></div></div>
    ${c.own ? '' : `<button class="btn ${c.following ? 'ghost' : ''}" data-follow>${c.following ? ic('check') + t('Kuzatilmoqda') : ic('plus') + t('Kuzatish')}</button>`}
    ${c.verified ? `<p class="hint center">${ic('verified')} ${t('Kompaniya telefoni Telegram orqali tasdiqlangan')}</p>` : `<p class="hint center">${t('Kompaniya ma’lumotlari hali tasdiqlanmagan')}</p>`}
  </section>
  ${c.about ? `<section class="block glass pad"><h3>${t('Kompaniya haqida')}</h3><p>${nl(c.about)}</p></section>` : ''}
  <section class="block glass pad"><h3>${t('Aloqa')}</h3>
    ${c.address || c.district ? `<p class="row gap">${ic('pin')}${esc([c.address, c.district, c.regionName].filter(Boolean).join(', '))}</p>` : ''}
    ${c.phone ? `<a class="row gap link" href="tel:${esc(c.phone)}">${ic('phone')}${esc(phoneFmt(c.phone))}</a>` : ''}
    ${c.website ? `<button class="row gap link" data-ext="${esc(/^https?:/.test(c.website) ? c.website : 'https://' + c.website)}">${ic('globe')}${esc(c.website)}</button>` : ''}
    ${so.telegram ? `<button class="row gap link" data-ext="https://t.me/${esc(so.telegram.replace(/^@/, ''))}">${ic('send')}${esc(so.telegram)}</button>` : ''}
    ${so.instagram ? `<button class="row gap link" data-ext="https://instagram.com/${esc(so.instagram.replace(/^@/, ''))}">${ic('camera')}${esc(so.instagram)}</button>` : ''}
    ${so.facebook ? `<button class="row gap link" data-ext="${esc(/^https?:/.test(so.facebook) ? so.facebook : 'https://facebook.com/' + so.facebook)}">${ic('globe')}${esc(so.facebook)}</button>` : ''}
  </section>
  <section class="block"><div class="bh"><h3>${t('Faol vakansiyalar')}</h3></div><div class="list">${c.vacancies.length ? c.vacancies.map(v => vacCard(v)).join('') : empty('brief', t('Hozircha faol vakansiya yo‘q'))}</div></section>
  ${reviewsBlock(c.reviewsList)}`;
  view.querySelector('[data-follow]')?.addEventListener('click', async e => {
    const onNow = !c.following;
    try {
      await call('save.toggle', { kind: 'company', id: c.id, on: onNow });
      toast(onNow ? t('Endi yangi vakansiyalar haqida xabar olasiz') : t('Kuzatish to‘xtatildi'));
      render();
    } catch (er) {
      toast(errMsg(er), 'err');
    }
  });
}

// ---------- BILDIRISHNOMALAR
async function notifs({ alive }) {
  const j = await call('notif.list');
  if (!alive()) return;
  const icn = {
    application: 'inbox',
    status: 'check',
    message: 'chat',
    alert: 'bell',
    follow: 'building',
    invite: 'spark',
    moderation: 'shield',
    review: 'star'
  };
  view.innerHTML = `<header class="pagehead"><button class="icon-btn" onclick="history.back()">${ic('back')}</button><h2>${t('Bildirishnomalar')}</h2>${j.items.some(n => !n.read) ? `<button class="link-btn" data-all>${t('Hammasi o‘qildi')}</button>` : '<span></span>'}</header>
  <div class="list">${j.items.length ? j.items.map(n => `<a class="glass nrow ${n.read ? '' : 'unread'}" href="#${esc(n.link || '/')}" data-nid="${n.id}"><span class="n-ic">${ic(icn[n.kind] || 'bell')}</span><div class="grow"><b>${esc(n.title)}</b>${n.body ? `<p>${esc(n.body)}</p>` : ''}<small>${esc(ago(n.created))}</small></div></a>`).join('') : empty('bell', t('Bildirishnomalar yo‘q'), t('Arizalar, xabarlar va mos vakansiyalar haqida shu yerda xabar beramiz.'))}</div>`;
  view.onclick = async e => {
    if (e.target.closest('[data-all]')) {
      await call('notif.read', { all: true }).catch(() => {});
      return render();
    }
    const a = e.target.closest('[data-nid]');
    if (a && a.classList.contains('unread'))
      call('notif.read', { id: Number(a.dataset.nid) }).catch(() => {});
  };
  return () => (view.onclick = null);
}

// ---------- PULLIK XIZMATLAR (test rejimi)
async function pricing() {
  const live = S.payments?.live;
  view.innerHTML = `<header class="pagehead"><button class="icon-btn" onclick="history.back()">${ic('back')}</button><h2>${t('Pullik xizmatlar')}</h2><span></span></header>
  ${live ? '' : `<div class="glass warnbox">${ic('info')}<div><b>${t('Test rejimi')}</b><p>${t('To‘lov tizimi hali ulanmagan. Tugmalar ishlaydi, lekin pul yechilmaydi va xizmat yoqilmaydi. Ish izlovchilar uchun barcha asosiy funksiyalar bepul.')}</p></div></div>`}
  <div class="list">${S.ref.products.map(p => `<div class="glass prod"><div class="prod-ic">${ic({ vip: 'crown', boost: 'spark', company: 'building', search: 'users', slots: 'layers', ads: 'chart' }[p.id] || 'spark')}</div><div class="grow"><b>${esc(t(p.name))}</b><small>${esc(t(p.desc))}</small><div class="price">${p.price ? `${money(p.price)} ${t('so‘m')}${p.days ? ` / ${p.days} ${t('kun')}` : ''}` : t('Kelishuv asosida')}</div></div><button class="btn sm ${live ? '' : 'ghost'}" data-buy="${p.id}">${p.id === 'ads' ? t('Bog‘lanish') : t('Olish')}</button></div>`).join('')}</div>
  <p class="footnote">${t('Narxlar so‘mda. To‘lov ulanganidan so‘ng xizmatlar avtomatik yoqiladi.')}</p>`;
  view.onclick = async e => {
    const b = e.target.closest('[data-buy]');
    if (!b) return;
    if (b.dataset.buy === 'ads') return openLink('https://t.me/onesuperapp');
    b.disabled = true;
    try {
      const r = await call('pay.start', { product: b.dataset.buy });
      sheet(
        `<div class="success"><div class="ok-ring warn">${ic('info')}</div><h3>${t('Test rejimi')}</h3><p>${esc(r.message)}</p><button class="btn wide" data-close>${t('Tushunarli')}</button></div>`
      );
    } catch (er) {
      toast(errMsg(er), 'err');
    }
    b.disabled = false;
  };
  return () => (view.onclick = null);
}

// ---------- ISHGA TUSHIRISH
async function boot() {
  try {
    tg?.ready();
    tg?.expand();
    tg?.setHeaderColor?.('#111116');
    tg?.setBackgroundColor?.('#111116');
    tg?.BackButton?.onClick(() =>
      history.length > 1 ? history.back() : (location.hash = S.me?.mode === 'hire' ? '#/hire' : '#/')
    );
  } catch {}
  if (!inTelegram()) {
    view.innerHTML = `<div class="gate">${jobsLogo(true)}<h2>${t('Olam JOBS Telegram ichida ishlaydi')}</h2><p class="muted">${t('Xavfsizlik uchun kirish faqat Telegram orqali: @onesuperapp botini oching va «Olam JOBS» bo‘limini tanlang.')}</p><button class="btn" data-ext="https://t.me/onesuperapp">${t('Botni ochish')}</button></div>`;
    document.body.classList.add('no-nav');
    return;
  }
  view.innerHTML = `<div class="splash">${jobsLogo(true)}<span class="spin big"></span></div>`;
  document.body.classList.add('no-nav');
  try {
    const j = await call('boot');
    Object.assign(S, {
      me: j.me,
      company: j.company,
      plan: j.plan,
      ref: j.ref,
      payments: j.payments,
      ready: true
    });
    setCounts(j.counts);
    call('profile.get')
      .then(p => (S.avatar = p.avatar))
      .catch(() => {});
  } catch (e) {
    view.innerHTML = `<div class="gate">${jobsLogo(true)}${errorBox(e)}</div>`;
    view.querySelector('[data-retry]')?.addEventListener('click', boot);
    return;
  }
  // bot havolasidan kelgan vakansiya: startapp=job_<id>
  const sp = tg?.initDataUnsafe?.start_param || '';
  const jm = /^job_([a-z0-9]{8,24})$/.exec(sp);
  if (jm && !sessionStorage.getItem('jobs-sp')) {
    sessionStorage.setItem('jobs-sp', '1');
    location.hash = '#/vac/' + jm[1];
  }
  connect();
  addEventListener('hashchange', render);
  render();
}
boot();
