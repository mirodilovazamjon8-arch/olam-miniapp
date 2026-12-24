// Olam JOBS — ish beruvchi: dashboard, vakansiyalar, vakansiya formasi, arizalar, ishchilar katalogi, nomzod profili, kompaniya profili.
import {
  refreshCounts,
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
  chooseFile,
  compressImage,
  fixUz,
  $,
  $$
} from './core.js?v=j2';
import {
  vacCard,
  candCard,
  logo,
  avatar,
  vbadge,
  appTag,
  statusTag,
  stars,
  reviewsBlock,
  cvView,
  cvSheet,
  verifyPhone,
  phoneLine,
  field,
  selectBtn,
  skillsInput,
  bindSkills,
  readSkills
} from './ui.js?v=j2';

const view = document.getElementById('view');
const back = `<button class="icon-btn" onclick="history.length>1?history.back():location.hash='#/hire'">${ic('back')}</button>`;
const lazy = () => import('./app.js?v=j2');

function needCompany() {
  return `<div class="glass note-card">${ic('building')}<div><b>${t('Kompaniya profilini yarating')}</b><p>${t('Vakansiya joylashtirish va nomzodlarga taklif yuborish uchun kompaniya (yoki shaxsiy ish beruvchi) profili kerak. 1 daqiqa vaqt oladi.')}</p><a class="btn sm" href="#/company/edit">${t('Profil yaratish')}</a></div></div>`;
}

// ---------- DASHBOARD
async function dash({ alive }) {
  const j = await call('emp.dash');
  if (!alive()) return;
  const s = j.stats,
    c = j.company;
  const kpi = (n, l, icn, href, hot) =>
    `<a class="kpi glass ${hot ? 'hot' : ''}" href="${href}">${ic(icn)}<b>${money(n)}</b><small>${esc(t(l))}</small></a>`;
  view.innerHTML = `<header class="topbar">${(await lazy()).jobsLogo()}<div class="tb-r"><a href="#/notif" class="icon-btn">${ic('bell')}<b class="badge" data-notif-badge ${S.counts.notif ? '' : 'hidden'}>${S.counts.notif || ''}</b></a><a href="#/profile" class="ava-link">${avatar(S.avatar, S.me.first, 'sm')}</a></div></header>
  <section class="hero emp">
    <p class="hello">${t('Ish beruvchi kabineti')}</p>
    <h1>${c ? esc(c.name) : t('Xush kelibsiz!')}${c ? vbadge(c.verified) : ''}</h1>
    ${c && !c.verified ? `<button class="glass tip" data-verify-c>${ic('shield')}<span>${S.me.phoneVerified ? t('Kompaniya telefonini Telegram’da tasdiqlangan raqamingizga moslang — «Tasdiqlangan» belgisi chiqadi') : t('Telefoningizni Telegram orqali tasdiqlang — e’lon joylashtirish uchun shart')}</span>${ic('chev')}</button>` : ''}
    <a class="btn wide big" href="#/hire/vac/new">${ic('plus')}${t('VAKANSIYA JOYLASHTIRISH')}</a>
  </section>
  ${c ? '' : needCompany()}
  <section class="kpis">
    ${kpi(s.active, 'Faol vakansiyalar', 'brief', '#/hire/vacs')}
    ${kpi(s.apps, 'Jami arizalar', 'inbox', '#/hire/apps')}
    ${kpi(s.newApps, 'Yangi arizalar', 'spark', '#/hire/apps?status=new', s.newApps > 0)}
    ${kpi(s.seen, 'Ko‘rilgan nomzodlar', 'eye', '#/hire/apps')}
    ${kpi(s.saved, 'Saqlangan ishchilar', 'bookmark', '#/saved?tab=cands')}
    ${kpi(s.msgs, 'Yangi xabarlar', 'chat', '#/chats', s.msgs > 0)}
  </section>
  <section class="block"><div class="bh"><h3>${t('So‘nggi arizalar')}</h3><a class="more" href="#/hire/apps">${t('Barchasi')}</a></div>
    <div class="list">${j.recent.length ? j.recent.map(appRow).join('') : empty('inbox', t('Hali arizalar yo‘q'), t('Vakansiya joylashtiring — nomzodlar arizalari shu yerda chiqadi.'))}</div></section>
  <section class="block"><a class="catalog-card" href="#/cands">${ic('users')}<div><b>${t('Ishchilar katalogi')}</b><small>${t('Nomzodlarni o‘zingiz toping va suhbatga taklif qiling')}</small></div>${ic('chev')}</a></section>
  <section class="block"><a class="glass tip" href="#/pricing">${ic('crown')}<span>${t('VIP, ko‘tarish va Kompaniya Premium — tez kunda (hozir test rejimi)')}</span>${ic('chev')}</a></section>
  <p class="footnote">${t('Ko‘rishlar: {n} marta', { n: money(s.views) })}</p>`;
  view.querySelector('[data-verify-c]')?.addEventListener('click', async () => {
    if (!S.me.phoneVerified) {
      if (await verifyPhone()) (await lazy()).rerender();
    } else location.hash = '#/company/edit';
  });
}
const appRow = a =>
  `<a class="glass arow ${a.seen ? '' : 'unseen'}" href="#/app/${a.id}">${avatar(a.cand.avatar, a.cand.name)}<div class="grow"><b>${esc(a.cand.name)}${vbadge(a.cand.verified, t('Telefon tasdiqlangan'))}</b><small>${esc(a.title)} · ${esc(ago(a.created))}</small></div>${appTag(a.status)}</a>`;

// ---------- MENING VAKANSIYALARIM
async function vacs({ alive }) {
  const j = await call('vac.mine');
  if (!alive()) return;
  const act = j.items.filter(v => v.status === 'active').length;
  view.innerHTML = `<header class="pagehead"><h2>${t('Vakansiyalar')}</h2><a class="btn sm" href="#/hire/vac/new">${ic('plus')}${t('Yangi')}</a></header>
  <p class="muted pad-x">${t('Faol: {a} / {b} ta', { a: act, b: j.plan.slots })}</p>
  <div class="list">${
    j.items.length
      ? j.items
          .map(
            v => `<div class="glass myvac">
      <a href="#/vac/${v.id}" class="mv-top"><div class="grow"><b>${esc(v.title)}</b><small>${esc([v.district, v.regionName].filter(Boolean).join(', '))} · ${esc(salary(v))}</small></div>${statusTag(v.status)}</a>
      ${v.mod_reason ? `<p class="modr">${ic('info')}${esc(v.mod_reason)}</p>` : ''}
      <div class="mv-stats"><span>${ic('eye')}${v.views}</span><a href="#/hire/apps?vac=${v.id}">${ic('inbox')}${v.apps}${v.newApps ? ` <b class="badge static">+${v.newApps}</b>` : ''}</a><span>${ic('clock')}${esc(ago(v.published || v.created))}</span></div>
      <div class="mv-act">
        <a class="btn xs ghost" href="#/hire/vac/${v.id}/edit">${ic('edit')}${t('Tahrirlash')}</a>
        ${v.status === 'active' ? `<button class="btn xs ghost" data-act="pause" data-id="${v.id}">${ic('pause')}${t('To‘xtatish')}</button>` : ''}
        ${['paused', 'closed'].includes(v.status) ? `<button class="btn xs ghost" data-act="resume" data-id="${v.id}">${ic('play')}${t('Yoqish')}</button>` : ''}
        ${v.status === 'active' ? `<button class="btn xs ghost" data-boost="${v.id}">${ic('spark')}${t('Ko‘tarish')}</button>` : ''}
        <button class="btn xs ghost danger-t" data-act="delete" data-id="${v.id}">${ic('trash')}</button>
      </div></div>`
          )
          .join('')
      : empty(
          'brief',
          t('Hali vakansiya yo‘q'),
          t('Birinchi vakansiyangizni joylashtiring.'),
          `<a class="btn sm" href="#/hire/vac/new">${ic('plus')}${t('Vakansiya joylashtirish')}</a>`
        )
  }</div>`;
  view.onclick = async e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.boost) return (location.hash = '#/pricing');
    if (!b.dataset.act) return;
    if (
      b.dataset.act === 'delete' &&
      !(await confirmBox(t('Vakansiyani o‘chirasizmi? Bu amalni qaytarib bo‘lmaydi.'), t('O‘chirish'), true))
    )
      return;
    b.disabled = true;
    try {
      const r = await call('vac.status', { id: b.dataset.id, action: b.dataset.act });
      toast(
        r.status === 'rejected' ? t('Moderatsiyadan o‘tmadi: ') + r.reason : t('Bajarildi'),
        r.status === 'rejected' ? 'err' : 'ok'
      );
      (await lazy()).rerender();
    } catch (er) {
      toast(errMsg(er), 'err');
      b.disabled = false;
    }
  };
  return () => (view.onclick = null);
}

// ---------- VAKANSIYA FORMASI
async function vacForm({ m, alive }) {
  if (!S.company) {
    const p = await call('profile.get');
    S.company = p.company;
  }
  if (!alive()) return;
  if (!S.company) {
    view.innerHTML = `<header class="pagehead">${back}<h2>${t('Yangi vakansiya')}</h2><span></span></header>${needCompany()}`;
    return;
  }
  let v = {
    title: '',
    category: S.company.sphere || '',
    region: S.company.region || S.me.region,
    district: S.company.district || '',
    address: S.company.address || '',
    salary_min: 0,
    salary_max: 0,
    negotiable: false,
    schedule: 'full',
    work: 'office',
    exp: 'none',
    duties: '',
    reqs: '',
    benefits: '',
    skills: [],
    contact: {
      name: [S.me.first, S.me.last].filter(Boolean).join(' '),
      phone: S.company.phone || S.me.phone,
      telegram: S.me.username ? '@' + S.me.username : ''
    }
  };
  const editId = m[1];
  if (editId) {
    const j = await call('vac.get', { id: editId });
    if (!alive()) return;
    v = { ...v, ...j.vacancy, contact: j.vacancy.contact || v.contact };
  }
  const seg = (list, k) =>
    `<div class="seg wrap">${list.map(([x, l]) => `<button type="button" class="sg ${v[k] === x ? 'on' : ''}" data-set="${k}" data-v="${x}">${esc(t(l))}</button>`).join('')}</div>`;
  const keep = () => {
    $$('[data-k]', view).forEach(i => (v[i.dataset.k] = i.value));
    $$('[data-c]', view).forEach(i => (v.contact[i.dataset.c] = i.value));
    v.skills = readSkills(view, 'vs');
    const neg = $('[data-neg]', view);
    if (neg) v.negotiable = neg.checked;
  };
  const draw = () => {
    view.innerHTML = `<header class="pagehead">${back}<h2>${editId ? t('Vakansiyani tahrirlash') : t('Yangi vakansiya')}</h2><span></span></header>
    <form class="form" data-form novalidate onsubmit="return false">
      <section class="glass pad"><h3>${t('Asosiy')}</h3>
        ${field(t('Lavozim nomi') + ' *', `<input class="input" data-k="title" value="${esc(v.title)}" maxlength="90" placeholder="${t('Masalan: Sotuv menejeri')}">`)}
        ${field(t('Kompaniya'), `<div class="input ro">${logo(S.company.logo, S.company.name, 'xs')}${esc(S.company.name)}<a href="#/company/edit" class="link sm">${t('o‘zgartirish')}</a></div>`)}
        ${field(t('Kategoriya') + ' *', selectBtn('category', REF.catName(v.category), v.category, t('Tanlang')))}
        ${field(t('Ko‘nikmalar'), skillsInput('vs', v.skills), t('Qidiruvda topilish uchun 3–6 ta kalit ko‘nikma'))}
      </section>
      <section class="glass pad"><h3>${t('Ish joyi')}</h3>
        ${field(t('Viloyat') + ' *', selectBtn('region', REF.regionName(v.region), v.region, t('Tanlang')))}
        ${v.region ? field(t('Shahar / tuman'), selectBtn('district', v.district, v.district, t('Tanlang'))) : ''}
        ${field(t('Ish manzili'), `<input class="input" data-k="address" value="${esc(v.address)}" maxlength="160" placeholder="${t('Ko‘cha, uy, mo‘ljal')}">`)}
        ${field(t('Ish turi') + ' *', seg(S.ref.work, 'work'))}
      </section>
      <section class="glass pad"><h3>${t('Maosh')} <small class="muted">UZS</small></h3>
        <div class="row gap">${field(t('Minimal'), `<input class="input" inputmode="numeric" data-money="salary_min" value="${v.salary_min ? money(v.salary_min) : ''}" placeholder="3 000 000">`)}${field(t('Maksimal'), `<input class="input" inputmode="numeric" data-money="salary_max" value="${v.salary_max ? money(v.salary_max) : ''}" placeholder="6 000 000">`)}</div>
        <label class="switch-row"><span>${t('Maosh kelishiladi')}</span><input type="checkbox" data-neg ${v.negotiable ? 'checked' : ''}><i></i></label>
      </section>
      <section class="glass pad"><h3>${t('Shartlar')}</h3>
        ${field(t('Ish jadvali') + ' *', seg(S.ref.schedules, 'schedule'))}
        ${field(t('Tajriba') + ' *', seg(S.ref.exp, 'exp'))}
      </section>
      <section class="glass pad"><h3>${t('Tavsif')}</h3>
        ${field(t('Vazifalar') + ' *', `<textarea class="input" rows="5" data-k="duties" maxlength="3000" placeholder="${t('Har bir vazifani yangi qatordan yozing')}">${esc(v.duties)}</textarea>`)}
        ${field(t('Talablar'), `<textarea class="input" rows="4" data-k="reqs" maxlength="3000">${esc(v.reqs)}</textarea>`)}
        ${field(t('Imtiyozlar'), `<textarea class="input" rows="3" data-k="benefits" maxlength="2000" placeholder="${t('Masalan: rasmiy ishga joylashtirish, tushlik, transport')}">${esc(v.benefits)}</textarea>`)}
      </section>
      <section class="glass pad"><h3>${t('Aloqa ma’lumotlari')}</h3><p class="hint">${t('Faqat ariza yuborgan nomzodlarga ko‘rinadi.')}</p>
        ${field(t('Mas’ul shaxs'), `<input class="input" data-c="name" value="${esc(v.contact.name || '')}" maxlength="60">`)}
        ${field(t('Telefon'), `<input class="input" inputmode="tel" data-c="phone" value="${esc(phoneFmt(v.contact.phone || ''))}" maxlength="20">`)}
        ${field(t('Telegram'), `<input class="input" data-c="telegram" value="${esc(v.contact.telegram || '')}" maxlength="40" placeholder="@username">`)}
      </section>
      <div class="glass note-card sm">${ic('shield')}<div><p>${t('E’lon avtomatik moderatsiyadan o‘tadi: ishga kirish uchun pul so‘rash, piramida, taqiqlangan faoliyat va spam belgilari bo‘lsa, rad etiladi. E’lon joylashtirish uchun telefoningiz Telegram orqali tasdiqlangan bo‘lishi kerak.')}</p></div></div>
    </form>
    <div class="sticky-cta"><button class="btn ghost" data-draft>${t('Qoralama')}</button><button class="btn grow" data-pub>${editId && v.status === 'active' ? t('Saqlash') : t('E’lon qilish')}</button></div>`;
    bindSkills(view);
    $$('[data-money]', view).forEach(i => {
      i.oninput = () => {
        const n = Number(i.value.replace(/\D/g, '')) || 0;
        v[i.dataset.money] = n;
        i.value = n ? money(n) : '';
      };
    });
  };
  view.onclick = async e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.set) {
      keep();
      v[b.dataset.set] = b.dataset.v;
      return draw();
    }
    if (b.dataset.pick) {
      keep();
      const k = b.dataset.pick;
      const opts =
        k === 'category'
          ? S.ref.categories.map(c => [c.id, c.ic + '  ' + c.name])
          : k === 'region'
            ? S.ref.regions.map(r => [r.id, r.name])
            : [['', t('Ko‘rsatilmagan')], ...REF.region(v.region).d.map(x => [x, x])];
      const val = await pick(
        t({ category: 'Kategoriya', region: 'Viloyat', district: 'Shahar / tuman' }[k]),
        opts,
        v[k]
      );
      if (val !== undefined) {
        v[k] = val;
        if (k === 'region') v.district = '';
      }
      return draw();
    }
    if (b.hasAttribute('data-draft') || b.hasAttribute('data-pub')) {
      keep();
      const draft = b.hasAttribute('data-draft');
      if (!draft && !S.me.phoneVerified) {
        if (
          await confirmBox(
            t('E’lon joylashtirish uchun telefoningizni Telegram orqali tasdiqlang. Hozir tasdiqlaysizmi?'),
            t('Tasdiqlash')
          )
        ) {
          if (!(await verifyPhone())) return;
        } else return;
      }
      b.disabled = true;
      try {
        const r = await call('vac.save', {
          ...v,
          id: editId || undefined,
          draft,
          title: fixUz(v.title),
          duties: fixUz(v.duties),
          reqs: fixUz(v.reqs),
          benefits: fixUz(v.benefits)
        });
        if (r.status === 'rejected') {
          haptic('error');
          sheet(
            `<div class="success"><div class="ok-ring bad">${ic('x')}</div><h3>${t('Moderatsiyadan o‘tmadi')}</h3><p>${esc(r.reason)}</p><button class="btn wide" data-close>${t('Tahrirlash')}</button></div>`
          );
          if (!editId) history.replaceState(null, '', '#/hire/vac/' + r.id + '/edit');
          b.disabled = false;
          return;
        }
        haptic('ok');
        toast(draft ? t('Qoralama saqlandi') : t('Vakansiya e’lon qilindi!'), 'ok');
        location.replace('#/vac/' + r.id);
      } catch (er) {
        toast(errMsg(er), 'err');
        b.disabled = false;
      }
    }
  };
  draw();
  return () => (view.onclick = null);
}

// ---------- ARIZALAR
async function apps({ q, alive }) {
  const st = { vacancy: q.get('vac') || '', status: q.get('status') || '' };
  const [j, mine] = await Promise.all([call('app.forEmployer', st), call('vac.mine')]);
  if (!alive()) return;
  const vac = mine.items.find(x => x.id === st.vacancy);
  view.innerHTML = `<header class="pagehead">${back}<h2>${t('Arizalar')}</h2><span></span></header>
  <div class="row gap pad-x"><button class="input select grow" data-vac>${esc(vac ? vac.title : t('Barcha vakansiyalar'))}${ic('down')}</button></div>
  <div class="qchips hscroll-x"><button class="qchip ${!st.status ? 'on' : ''}" data-st="">${t('Barchasi')}</button>${S.ref.appStatus.map(([k, l]) => `<button class="qchip ${st.status === k ? 'on' : ''}" data-st="${k}">${esc(t(l))}</button>`).join('')}</div>
  <div class="list">${j.items.length ? j.items.map(a => appRow({ ...a, cand: a.cand })).join('') : empty('inbox', t('Arizalar yo‘q'), st.status || st.vacancy ? t('Filtrni o‘zgartiring.') : t('Vakansiyangizga kelgan arizalar shu yerda ko‘rinadi.'))}</div>`;
  view.onclick = async e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.hasAttribute('data-st')) {
      const p = new URLSearchParams();
      if (st.vacancy) p.set('vac', st.vacancy);
      if (b.dataset.st) p.set('status', b.dataset.st);
      location.hash = '#/hire/apps' + (p.toString() ? '?' + p : '');
    }
    if (b.hasAttribute('data-vac')) {
      const v = await pick(
        t('Vakansiya'),
        [['', t('Barcha vakansiyalar')], ...mine.items.map(x => [x.id, x.title])],
        st.vacancy
      );
      if (v === undefined) return;
      const p = new URLSearchParams();
      if (v) p.set('vac', v);
      if (st.status) p.set('status', st.status);
      location.hash = '#/hire/apps' + (p.toString() ? '?' + p : '');
    }
  };
  return () => (view.onclick = null);
}
async function appDetail({ m, alive }) {
  const { app: a } = await call('app.get', { id: m[1] });
  if (!alive()) return;
  const A = await lazy();
  refreshCounts();
  if (!a.isEmployer) return location.replace('#/myapp/' + a.id);
  const c = a.cand;
  view.innerHTML = `<header class="pagehead">${back}<h2>${t('Ariza')}</h2><button class="icon-btn" data-report="user:${c.uid}">${ic('flag')}</button></header>
  <a class="glass cand-head" href="#/cand/${c.uid}">${avatar(c.avatar, c.name, 'lg')}<div class="grow"><b>${esc(c.name)}${vbadge(c.verified, t('Telefon tasdiqlangan'))}</b><small>${esc(c.profession || '')}</small><small>${esc([c.district, c.regionName].filter(Boolean).join(', '))}</small></div>${ic('chev')}</a>
  <section class="block glass pad"><div class="row between"><h3>${t('Holat')}</h3>${appTag(a.status)}</div>
    <div class="st-btns">${[
      ['review', 'eye', 'Ko‘rib chiqilmoqda'],
      ['interview', 'chat', 'Suhbatga taklif'],
      ['accepted', 'check', 'Qabul qilish'],
      ['rejected', 'x', 'Rad etish']
    ]
      .map(
        ([k, i, l]) =>
          `<button class="stb ${a.status === k ? 'on' : ''} st-${k}" data-status="${k}">${ic(i)}${esc(t(l))}</button>`
      )
      .join('')}</div>
    <small class="muted">${t('Nomzodga har bir o‘zgarish haqida Telegram orqali xabar boradi.')}</small></section>
  <section class="block glass pad"><h3>${t('Aloqa')}</h3><a class="row gap link" href="tel:${esc(a.phone)}">${ic('phone')}${esc(phoneFmt(a.phone))}</a><small class="muted">${t('Nomzod ariza yuborishda shu raqamni tasdiqlagan')}</small></section>
  ${a.message ? `<section class="block glass pad"><h3>${t('Nomzod xabari')}</h3><p>${nl(a.message)}</p></section>` : ''}
  ${a.cv ? `<section class="block glass pad"><div class="row between"><h3>${t('Rezyume')}</h3><button class="btn xs ghost" data-cvpdf>${ic('download')}PDF</button></div>${cvView(a.cv)}</section>` : `<section class="block glass pad"><p class="muted">${t('Nomzod CV biriktirmagan.')}</p></section>`}
  ${A.vacCardMini(a.vacancy)}
  ${A.reviewPart(a)}
  <div class="sticky-cta"><button class="btn wide" data-chat>${ic('chat')}${t('Nomzodga yozish')}</button></div>`;
  view.onclick = async e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.status) {
      if (b.classList.contains('on')) return;
      let note = '';
      if (b.dataset.status === 'interview') {
        note = await new Promise(res => {
          const s = sheet(
            `${field(t('Suhbat vaqti va joyi'), `<textarea class="input" rows="3" maxlength="300" data-note placeholder="${t('Masalan: Ertaga soat 10:00, ofisimizda (Chilonzor, Bunyodkor 1)')}"></textarea>`)}<button class="btn wide mt" data-ok>${t('Taklif yuborish')}</button>`,
            { title: t('Suhbatga taklif'), onClose: () => res(null) }
          );
          s.querySelector('[data-ok]').onclick = () => {
            res(s.querySelector('[data-note]').value);
            s.close();
          };
        });
        if (note === null) return;
      }
      if (
        b.dataset.status === 'rejected' &&
        !(await confirmBox(t('Arizani rad etasizmi? Nomzodga xabar boradi.'), t('Rad etish'), true))
      )
        return;
      try {
        await call('app.status', { id: a.id, status: b.dataset.status, note });
        haptic('ok');
        toast(t('Holat yangilandi'), 'ok');
        A.rerender();
      } catch (er) {
        toast(errMsg(er), 'err');
      }
    }
    if (b.hasAttribute('data-cvpdf')) return (await import('./ui.js?v=j2')).cvPdfToChat(a.cv, b);
    if (b.hasAttribute('data-chat')) return A.openAppChat(a);
  };
  A.bindReview(a);
  return () => (view.onclick = null);
}

// ---------- ISHCHILAR KATALOGI
async function cands({ q, alive }) {
  const st = {
    q: q.get('q') || '',
    category: q.get('category') || '',
    region: q.get('region') || '',
    district: '',
    exp: '',
    schedule: '',
    start: '',
    salary: 0,
    skills: [],
    hasCv: false,
    verified: false,
    page: 0
  };
  let items = [],
    ctrl;
  view.innerHTML = `<header class="pagehead"><h2>${t('Ishchilar katalogi')}</h2><span></span></header>
  <form class="searchbar glass" data-form>${ic('search')}<input name="q" value="${esc(st.q)}" placeholder="${t('Kasb, ko‘nikma yoki ism')}" enterkeyhint="search" autocomplete="off"><button type="button" class="icon-btn f" data-filters>${ic('filter')}<b class="badge" data-fc hidden></b></button></form>
  <div class="qchips hscroll-x"><button class="qchip" data-tg="hasCv">${ic('doc')}${t('CV bor')}</button><button class="qchip" data-tg="verified">${ic('verified')}${t('Tasdiqlangan')}</button>${S.ref.start.map(([k, l]) => `<button class="qchip" data-start="${k}">${esc(t(l))}</button>`).join('')}</div>
  <div class="res-head"><span data-total></span></div><div class="list" data-list>${loading(4)}</div>`;
  const listEl = $('[data-list]', view);
  const paint = () => {
    $$('[data-tg]', view).forEach(b => b.classList.toggle('on', !!st[b.dataset.tg]));
    $$('[data-start]', view).forEach(b => b.classList.toggle('on', st.start === b.dataset.start));
    const n =
      ['category', 'region', 'exp', 'schedule'].filter(k => st[k]).length +
      (st.salary ? 1 : 0) +
      (st.skills.length ? 1 : 0);
    const fc = $('[data-fc]', view);
    fc.textContent = n;
    fc.hidden = !n;
  };
  const load = async (append = false) => {
    ctrl?.abort();
    ctrl = new AbortController();
    if (!append) ((st.page = 0), (listEl.innerHTML = loading(4)));
    paint();
    try {
      const j = await call('cand.search', st, { signal: ctrl.signal });
      if (!alive()) return;
      items = append ? items.concat(j.items) : j.items;
      $('[data-total]', view).textContent = t('{n} ta nomzod', { n: money(j.total) });
      listEl.innerHTML = items.length
        ? items.map(c => candCard(c)).join('') +
          (j.more ? `<button class="btn ghost wide" data-more>${t('Yana ko‘rsatish')}</button>` : '')
        : empty(
            'users',
            t('Nomzodlar topilmadi'),
            t('Filtrlarni o‘zgartiring. Katalogga faqat o‘zi rozilik bergan nomzodlar chiqadi.')
          );
    } catch (e) {
      if (e.name !== 'AbortError' && alive()) listEl.innerHTML = errorBox(e);
    }
  };
  const form = $('[data-form]', view);
  let tm = 0;
  form.q.oninput = () => {
    clearTimeout(tm);
    tm = setTimeout(() => ((st.q = form.q.value.trim()), load()), 450);
  };
  form.onsubmit = e => {
    e.preventDefault();
    st.q = form.q.value.trim();
    load();
  };
  view.onclick = async e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.tg) return ((st[b.dataset.tg] = !st[b.dataset.tg]), load());
    if (b.dataset.start) return ((st.start = st.start === b.dataset.start ? '' : b.dataset.start), load());
    if (b.hasAttribute('data-more')) return (st.page++, (b.disabled = true), load(true));
    if (b.hasAttribute('data-filters')) return candFilter(st, load);
  };
  load();
  return () => {
    view.onclick = null;
    ctrl?.abort();
  };
}
function candFilter(st, apply) {
  const d = { ...st, skills: [...st.skills] };
  const s = sheet('', { title: t('Filtrlar'), cls: 'tall' });
  const body = s.querySelector('.sheet-body');
  const seg = (list, k) =>
    `<div class="seg wrap">${list.map(([v, l]) => `<button class="sg ${d[k] === v ? 'on' : ''}" data-set="${k}" data-v="${v}">${esc(t(l))}</button>`).join('')}</div>`;
  const draw = () => {
    body.innerHTML = `${field(t('Kasb kategoriyasi'), selectBtn('category', REF.catName(d.category), d.category, t('Barchasi')))}
    ${field(t('Hudud'), selectBtn('region', REF.regionName(d.region), d.region, t('Butun O‘zbekiston')))}
    ${d.region ? field(t('Shahar / tuman'), selectBtn('district', d.district, d.district, t('Barchasi'))) : ''}
    ${field(t('Tajriba'), seg(S.ref.exp, 'exp'))}
    ${field(t('Ish jadvali'), seg(S.ref.schedules, 'schedule'))}
    ${field(t('Kutilayotgan maosh (gacha, so‘m)'), `<input class="input" inputmode="numeric" data-sal value="${d.salary ? money(d.salary) : ''}" placeholder="8 000 000">`)}
    ${field(t('Ko‘nikmalar'), skillsInput('fs', d.skills))}
    <div class="row gap sticky-foot"><button class="btn ghost grow" data-reset>${t('Tozalash')}</button><button class="btn grow" data-apply>${t('Ko‘rsatish')}</button></div>`;
    bindSkills(body);
    const sal = body.querySelector('[data-sal]');
    sal.oninput = () => {
      d.salary = Number(sal.value.replace(/\D/g, '')) || 0;
      sal.value = d.salary ? money(d.salary) : '';
    };
  };
  body.onclick = async e => {
    const b = e.target.closest('button');
    if (!b) return;
    d.skills = readSkills(body, 'fs');
    if (b.dataset.set)
      return ((d[b.dataset.set] = d[b.dataset.set] === b.dataset.v ? '' : b.dataset.v), draw());
    if (b.dataset.pick) {
      const k = b.dataset.pick;
      const opts =
        k === 'category'
          ? [['', t('Barchasi')], ...S.ref.categories.map(c => [c.id, c.ic + '  ' + c.name])]
          : k === 'region'
            ? [['', t('Butun O‘zbekiston')], ...S.ref.regions.map(r => [r.id, r.name])]
            : [['', t('Barchasi')], ...REF.region(d.region).d.map(x => [x, x])];
      const v = await pick(t('Tanlang'), opts, d[k]);
      if (v !== undefined) {
        d[k] = v;
        if (k === 'region') d.district = '';
      }
      return draw();
    }
    if (b.hasAttribute('data-reset'))
      return (
        Object.assign(d, {
          category: '',
          region: '',
          district: '',
          exp: '',
          schedule: '',
          salary: 0,
          skills: []
        }),
        draw()
      );
    if (b.hasAttribute('data-apply')) {
      Object.assign(st, d);
      s.close();
      apply();
    }
  };
  draw();
}
async function candPage({ m, alive }) {
  const { cand: c } = await call('cand.get', { uid: m[1] });
  if (!alive()) return;
  view.innerHTML = `<header class="pagehead clear">${back}<div class="row"><button class="icon-btn save-btn ${c.saved ? 'on' : ''}" data-save-cand="${c.uid}">${ic('bookmark')}</button><button class="icon-btn" data-report="user:${c.uid}">${ic('flag')}</button></div></header>
  <section class="vhero">${avatar(c.avatar, c.name, 'xl')}<h1>${esc(c.name)}${vbadge(c.verified, t('Telefon tasdiqlangan'))}</h1><p class="lavt">${esc(c.profession || '')}</p>
    ${c.rating ? `<div>${stars(c.rating)} <b>${c.rating}</b> <small class="muted">(${c.reviews})</small></div>` : ''}
    <div class="chips center">${c.region ? `<span class="chip">${ic('pin')}${esc([c.district, c.regionName].filter(Boolean).join(', '))}</span>` : ''}${c.exp ? `<span class="chip">${ic('brief')}${esc(REF.pair('exp', c.exp))}</span>` : ''}${c.schedule ? `<span class="chip">${ic('clock')}${esc(REF.pair('schedules', c.schedule))}</span>` : ''}${c.start ? `<span class="chip lav">${t('Boshlash')}: ${esc(REF.pair('start', c.start))}</span>` : ''}</div>
    ${c.salary ? `<div class="vsal sm">${esc(salary({ salary_min: c.salary }))}</div>` : ''}
  </section>
  ${c.about ? `<section class="block glass pad"><h3>${t('O‘zi haqida')}</h3><p>${nl(c.about)}</p></section>` : ''}
  ${c.skills.length ? `<section class="block glass pad"><h3>${t('Ko‘nikmalar')}</h3><div class="skills">${c.skills.map(s => `<span>${esc(s)}</span>`).join('')}</div></section>` : ''}
  <section class="block glass pad"><h3>${t('Aloqa')}</h3>${c.phone ? `<a class="row gap link" href="tel:${esc(c.phone)}">${ic('phone')}${esc(phoneFmt(c.phone))}</a>` : `<p class="row gap muted">${ic('shield')}${t('Telefon raqami nomzod ruxsatisiz ko‘rsatilmaydi. Taklif yuboring — nomzod chatda javob beradi.')}</p>`}</section>
  ${
    c.resumes.length
      ? `<section class="block"><h3 class="pad-x">${t('Rezyumelar')}</h3>${c.resumes
          .map(
            r =>
              `<div class="glass cvrow"><div class="cv-ic">${ic('doc')}</div><div class="grow"><b>${esc(r.title)}</b><small>${esc(r.headline || '')}</small>${r.exp
                .slice(0, 2)
                .map(e => `<small>• ${esc(e.role)}${e.company ? ' — ' + esc(e.company) : ''}</small>`)
                .join(
                  ''
                )}</div><button class="btn xs ghost" data-cv="${r.id}">${ic('eye')}${t('Ochish')}</button></div>`
          )
          .join('')}</section>`
      : `<section class="block glass pad"><p class="muted">${t('Nomzod hali ochiq CV joylamagan.')}</p></section>`
  }
  ${reviewsBlock(c.reviewsList)}
  <div class="spacer"></div>
  <div class="sticky-cta">${c.conv ? `<a class="btn ghost" href="#/chat/${c.conv}">${ic('chat')}</a>` : ''}<button class="btn grow" data-invite>${ic('send')}${t('Suhbatga taklif qilish')}</button></div>`;
  view.onclick = async e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.cv) {
      try {
        const r = await call('cand.cv', { id: b.dataset.cv });
        cvSheet(r.cv, r.cv.title);
      } catch (er) {
        toast(errMsg(er), 'err');
      }
    }
    if (b.hasAttribute('data-invite')) return inviteSheet(c);
  };
  return () => (view.onclick = null);
}
async function inviteSheet(c) {
  if (!S.company) {
    const p = await call('profile.get');
    S.company = p.company;
  }
  if (!S.company) return sheet(needCompany(), { title: t('Taklif') });
  const mine = await call('vac.mine').catch(() => ({ items: [] }));
  const act = mine.items.filter(v => v.status === 'active');
  let vac = act[0]?.id || '';
  const s = sheet(
    `<p class="muted">${t('Nomzodga chatda taklif boradi va Telegram orqali xabar qilinadi. Nomzod javob bermaguncha qo‘shimcha 2 ta xabar yozish mumkin.')}</p>
    ${field(t('Vakansiya'), `<button class="input select" data-v>${esc(act.find(v => v.id === vac)?.title || t('Vakansiyasiz (umumiy taklif)'))}${ic('down')}</button>`)}
    ${field(t('Xabar'), `<textarea class="input" rows="4" maxlength="400" data-text placeholder="${t('Assalomu alaykum! Profilingiz bizga yoqdi…')}"></textarea>`)}
    <button class="btn wide mt" data-send>${ic('send')}${t('Taklif yuborish')}</button>`,
    { title: t('Suhbatga taklif') }
  );
  s.querySelector('[data-v]').onclick = async e => {
    const v = await pick(
      t('Vakansiya'),
      [['', t('Vakansiyasiz (umumiy taklif)')], ...act.map(x => [x.id, x.title])],
      vac
    );
    if (v === undefined) return;
    vac = v;
    e.target.closest('[data-v]').firstChild.textContent =
      act.find(x => x.id === vac)?.title || t('Vakansiyasiz (umumiy taklif)');
  };
  s.querySelector('[data-send]').onclick = async e => {
    e.currentTarget.disabled = true;
    try {
      const r = await call('cand.invite', {
        uid: c.uid,
        vacancy: vac,
        text: fixUz(s.querySelector('[data-text]').value)
      });
      haptic('ok');
      toast(t('Taklif yuborildi'), 'ok');
      s.close();
      location.hash = '#/chat/' + r.conv;
    } catch (er) {
      toast(errMsg(er), 'err');
      e.currentTarget.disabled = false;
    }
  };
}

// ---------- KOMPANIYA PROFILI (tahrirlash)
async function companyEdit({ alive }) {
  const p = await call('profile.get');
  if (!alive()) return;
  S.company = p.company;
  S.me = p.me;
  const c = p.company || {};
  const d = {
    name: c.name || '',
    sphere: c.sphere || '',
    about: c.about || '',
    region: c.region || S.me.region,
    district: c.district || '',
    address: c.address || '',
    phone: phoneFmt(c.phone || S.me.phone),
    website: c.website || '',
    socials: { telegram: '', instagram: '', facebook: '', ...(c.socials || {}) }
  };
  const keep = () => {
    $$('[data-k]', view).forEach(i => (d[i.dataset.k] = i.value));
    $$('[data-s]', view).forEach(i => (d.socials[i.dataset.s] = i.value));
  };
  const draw = () => {
    const phoneMatch =
      S.me.phoneVerified &&
      !!S.me.phone &&
      d.phone.replace(/\D/g, '').endsWith(S.me.phone.replace(/\D/g, '').slice(-9));
    view.innerHTML = `<header class="pagehead">${back}<h2>${t('Kompaniya profili')}</h2><span></span></header>
    <section class="glass pad center-col">
      <button class="ava-edit sq" data-logo ${c.id ? '' : 'disabled'}>${logo(c.logo, d.name || '?', 'xl')}<span>${ic('camera')}</span></button>
      <small class="muted">${c.id ? t('Logotipni o‘zgartirish uchun bosing') : t('Logotipni profil saqlangandan keyin yuklaysiz')}</small>
    </section>
    <form class="form glass pad" novalidate>
      ${field(t('Kompaniya nomi') + ' *', `<input class="input" data-k="name" value="${esc(d.name)}" maxlength="80" placeholder="${t('Yakka tartibdagi ish beruvchi bo‘lsangiz — ismingiz')}">`)}
      ${field(t('Faoliyat sohasi'), selectBtn('sphere', REF.catName(d.sphere), d.sphere, t('Tanlang')))}
      ${field(t('Tavsif'), `<textarea class="input" rows="4" data-k="about" maxlength="2000" placeholder="${t('Kompaniya nima bilan shug‘ullanadi, jamoa, qadriyatlar')}">${esc(d.about)}</textarea>`)}
      ${field(t('Viloyat'), selectBtn('region', REF.regionName(d.region), d.region, t('Tanlang')))}
      ${d.region ? field(t('Shahar / tuman'), selectBtn('district', d.district, d.district, t('Tanlang'))) : ''}
      ${field(t('Manzil'), `<input class="input" data-k="address" value="${esc(d.address)}" maxlength="160">`)}
      ${field(t('Telefon'), `<input class="input" inputmode="tel" data-k="phone" value="${esc(d.phone)}" maxlength="20">`, phoneMatch ? '✓ ' + t('Telegram’da tasdiqlangan raqamingiz bilan mos — «Tasdiqlangan» belgisi beriladi') : t('«Tasdiqlangan» belgisi uchun Telegram orqali tasdiqlangan raqamingizni kiriting'))}
      ${field(t('Veb-sayt'), `<input class="input" data-k="website" value="${esc(d.website)}" maxlength="120" placeholder="example.uz">`)}
      ${field('Telegram', `<input class="input" data-s="telegram" value="${esc(d.socials.telegram)}" maxlength="60" placeholder="@kanal">`)}
      ${field('Instagram', `<input class="input" data-s="instagram" value="${esc(d.socials.instagram)}" maxlength="60" placeholder="@sahifa">`)}
      ${field('Facebook', `<input class="input" data-s="facebook" value="${esc(d.socials.facebook)}" maxlength="100">`)}
    </form>
    <div class="glass note-card sm">${ic('shield')}<div><p>${t('Tasdiqlash: kompaniya telefoni egasining Telegram orqali tasdiqlangan raqami bilan bir xil bo‘lsa, «Tasdiqlangan telefon» belgisi avtomatik beriladi. Hujjat tekshiruvi (admin) hozircha yo‘q, shuning uchun boshqa tasdiq belgisi berilmaydi.')}</p>${S.me.phoneVerified ? '' : `<button class="btn xs" data-verify>${ic('phone')}${t('Telefonni tasdiqlash')}</button>`}</div></div>
    ${c.id ? `<a class="btn ghost wide" href="#/company/${c.id}">${ic('eye')}${t('Ommaviy sahifani ko‘rish')}</a>` : ''}
    <div class="spacer"></div><div class="sticky-cta"><button class="btn wide" data-save>${t('Saqlash')}</button></div>`;
  };
  view.onclick = async e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.pick) {
      keep();
      const k = b.dataset.pick;
      const opts =
        k === 'sphere'
          ? S.ref.categories.map(x => [x.id, x.ic + '  ' + x.name])
          : k === 'region'
            ? S.ref.regions.map(r => [r.id, r.name])
            : [['', t('Ko‘rsatilmagan')], ...REF.region(d.region).d.map(x => [x, x])];
      const v = await pick(t('Tanlang'), opts, d[k]);
      if (v !== undefined) {
        d[k] = v;
        if (k === 'region') d.district = '';
      }
      return draw();
    }
    if (b.hasAttribute('data-verify')) {
      keep();
      if (await verifyPhone()) draw();
      return;
    }
    if (b.hasAttribute('data-logo')) {
      const f = await chooseFile('image/*');
      if (!f) return;
      try {
        const pl = await compressImage(f, 512, 0.88);
        const r = await call('company.logo', pl);
        c.logo = r.logo;
        toast(t('Logotip yangilandi'), 'ok');
        keep();
        draw();
      } catch (er) {
        toast(errMsg(er), 'err');
      }
      return;
    }
    if (b.hasAttribute('data-save')) {
      keep();
      b.disabled = true;
      try {
        const r = await call('company.save', { ...d, name: fixUz(d.name), about: fixUz(d.about) });
        S.company = r.company;
        toast(r.company.verified ? t('Saqlandi · Tasdiqlangan') : t('Saqlandi'), 'ok');
        haptic('ok');
        history.length > 1 ? history.back() : (location.hash = '#/hire');
      } catch (er) {
        toast(errMsg(er), 'err');
        b.disabled = false;
      }
    }
  };
  draw();
  return () => (view.onclick = null);
}

export const HIRE = {
  routes: [
    [/^\/hire$/, p => dash(p)],
    [/^\/hire\/vacs$/, p => vacs(p)],
    [/^\/hire\/vac\/new$/, p => vacForm({ ...p, m: [] })],
    [/^\/hire\/vac\/([a-z0-9]+)\/edit$/, p => vacForm(p)],
    [/^\/hire\/apps$/, p => apps(p)],
    [/^\/app\/([a-z0-9]+)$/, p => appDetail(p)],
    [/^\/cands$/, p => cands(p)],
    [/^\/cand\/([0-9]+)$/, p => candPage(p)],
    [/^\/company\/edit$/, p => companyEdit(p)]
  ]
};
