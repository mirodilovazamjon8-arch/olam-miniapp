// Olam Finance — ilova: kirish, PIN, sozlash, marshrutlash, bosh sahifa, tranzaksiyalar.
import { call, t, esc, money, tg, inTelegram, tgName, pinToken, CURS, CUR_SIGN, CUR_NAME, dateLong, dateShort, weekday, rangeOf, addDays, sumIn, convert, setLang, monthTitle } from './core.js?v=f2';
import { icon } from './icons.js?v=f2';
import { bars } from './charts.js?v=f2';
import { S, reload, onChange, P, base, accById, catById, cats, activeAccs, m, haptic, ACC_TYPE, METHOD, catChip, toast, sheet, closeSheet, sheetOpen, sheetHead, confirmBox, field, moneyInput, textInput, select, curSelect, accOptions, seg, bindSeg, segVal, bindMoney, readMoney, val, busy, empty, loading, errBox } from './ui.js?v=f2';
import * as pages from './pages.js?v=f2';
import { exportMenu } from './export.js?v=f2';

const app = document.getElementById('app');
try { tg?.ready(); tg?.expand(); tg?.disableVerticalSwipes?.(); } catch {}

// ---------- mavzu
function applyTheme() {
  const th = S.st?.profile?.theme || localStorage.getItem('onefin:theme') || 'dark';
  const dark = th === 'auto' ? (tg?.colorScheme ? tg.colorScheme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches) : th !== 'light';
  document.documentElement.dataset.theme = dark ? 'dark' : 'light'; localStorage.setItem('onefin:theme', th);
  const bg = dark ? '#111116' : '#F6F5FA';
  try { tg?.setHeaderColor?.(bg); tg?.setBackgroundColor?.(bg); tg?.setBottomBarColor?.(bg); } catch {}
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', bg);
}
applyTheme();
onChange(applyTheme);

// ---------- ishga tushirish
async function boot() {
  if (!inTelegram()) { app.innerHTML = `<div class="gate">${logo()}<h1>Olam Finance</h1><p>${t('Shaxsiy moliyangiz xavfsiz saqlanishi uchun Olam Finance faqat Telegram orqali ochiladi — hisobingiz Telegram orqali tasdiqlanadi.')}</p><a class="btn pri" href="https://t.me/onesuperapp">${t('Telegram’da ochish')}</a><a class="btn ghost" href="../">${t('Olam bosh sahifasi')}</a></div>`; return; }
  app.innerHTML = `<div class="gate">${logo()}<span class="spin"></span></div>`;
  try { await reload(); } catch (e) { app.innerHTML = `<div class="gate">${logo()}${errBox(e.message)}</div>`; app.querySelector('[data-act=retry]')?.addEventListener('click', boot); return; }
  setLang(S.st.profile?.lang || 'uz'); applyTheme();
  if (S.st.locked) return lockScreen();
  if (!S.st.profile) return onboarding();
  shell(); route();
}
const logo = () => `<div class="logo"><img src="../assets/one-icon.png" alt="" width="44" height="44"><span>Olam <b>Finance</b></span></div>`;
window.addEventListener('fin:locked', () => { pinToken.set(''); if (S.st?.profile) S.st.locked = true; lockScreen(); });

// ---------- PIN ekrani
function lockScreen() {
  document.querySelectorAll('.sh-wrap').forEach(w => w.remove()); document.body.classList.remove('noscroll');
  let pin = '';
  app.innerHTML = `<div class="gate lock">${logo()}<h2>${t('PIN-kodni kiriting')}</h2><div class="dots" aria-live="polite"></div><p class="lock-err"></p>
    <div class="pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button data-n="${n}">${n}</button>`).join('')}<button data-act="forgot" class="pad-s">${t('Unutdim')}</button><button data-n="0">0</button><button data-act="del" class="pad-s" aria-label="${t('O‘chirish')}">⌫</button></div>
    <button class="btn pri wide" data-act="ok" disabled>${t('Ochish')}</button></div>`;
  const dots = app.querySelector('.dots'), err = app.querySelector('.lock-err'), ok = app.querySelector('[data-act=ok]');
  const draw = () => { dots.innerHTML = Array.from({ length: Math.max(4, pin.length) }, (_, i) => `<i class="${i < pin.length ? 'on' : ''}"></i>`).join(''); ok.disabled = pin.length < 4; };
  draw();
  const submit = async () => {
    ok.disabled = true; err.textContent = '';
    try { const r = await call('unlock', { pin }); pinToken.set(r.token); haptic('ok'); await reload(); applyTheme(); shell(); route(); }
    catch (e) { haptic('err'); err.textContent = e.message; pin = ''; draw(); dots.classList.add('shake'); setTimeout(() => dots.classList.remove('shake'), 400); }
  };
  app.querySelector('.pad').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; haptic();
    if (b.dataset.n && pin.length < 6) pin += b.dataset.n;
    if (b.dataset.act === 'del') pin = pin.slice(0, -1);
    if (b.dataset.act === 'forgot') return forgotPin();
    draw();
  });
  ok.onclick = submit;
}
function forgotPin() {
  sheet(`${sheetHead(t('PIN-kodni tiklash'))}<p class="sh-text">${t('Telegram’dagi @onesuperapp botiga 6 xonali kod yuboramiz. Kodni kiriting — PIN o‘chiriladi, ma’lumotlaringiz saqlanib qoladi.')}</p>
    <div class="sh-actions"><button class="btn ghost" data-act="send">${t('Kod yuborish')}</button></div>${field(t('Koddan nusxa'), textInput('code', '', { attr: ' inputmode="numeric" maxlength="6" autocomplete="one-time-code"' }))}<button class="btn pri wide" data-act="reset">${t('Tasdiqlash')}</button>`, el => {
    el.querySelector('[data-act=send]').onclick = e => busy(e.currentTarget, async () => { await call('pin/forgot', {}); toast(t('Kod Telegram’ga yuborildi'), 'ok'); });
    el.querySelector('[data-act=reset]').onclick = e => busy(e.currentTarget, async () => { await call('pin/reset', { code: val(el, 'code') }); pinToken.set(''); toast(t('PIN o‘chirildi'), 'ok'); closeSheet(); boot(); });
  });
}

// ---------- boshlang‘ich sozlash (demo ma'lumot yo‘q: foydalanuvchi o‘z hisobini o‘zi kiritadi)
function onboarding() {
  app.innerHTML = `<div class="onb">${logo()}<h1>${t('Moliyangizni nazorat qiling')}</h1><p class="muted">${t('Daromad, xarajat, budjet, jamg‘arma va qarzlar — hammasi bir joyda. Ma’lumotlaringizni faqat siz ko‘rasiz.')}</p>
    <form class="card form" novalidate>
      ${field(t('Ismingiz'), textInput('name', tgName(), { max: 40 }))}
      <div class="fld"><span>${t('Asosiy valyuta')}</span>${seg('base', CURS.map(c => [c, c]), 'UZS')}<small>${t('Jami balans va hisobotlar shu valyutada ko‘rsatiladi')}</small></div>
      <h4>${t('Birinchi hisobingiz')}</h4>
      ${field(t('Hisob nomi'), textInput('acc', t('Naqd pul'), { max: 40 }))}
      <div class="fld"><span>${t('Turi')}</span>${seg('type', Object.entries(ACC_TYPE).map(([k, v]) => [k, t(v)]), 'cash')}</div>
      ${field(t('Hozirgi balans'), `<div class="row2">${moneyInput('initial', null, { ph: '0' })}${curSelect('cur', 'UZS')}</div>`, t('Hozir shu hisobda qancha pul bor bo‘lsa, shuni kiriting. 0 ham bo‘ladi.'))}
      ${field(t('Oy boshlanish kuni'), select('ms', Array.from({ length: 28 }, (_, i) => [i + 1, i === 0 ? t('1 (oy boshi)') : String(i + 1)]), 1), t('Masalan, maosh 10-sanada kelsa — 10 ni tanlang'))}
      <button class="btn pri wide" type="submit">${t('Boshlash')}</button>
    </form></div>`;
  const f = app.querySelector('form'); bindSeg(f, (n, v) => { if (n === 'base') f.querySelector('[name=cur]').value = v; }); bindMoney(f);
  f.addEventListener('submit', e => {
    e.preventDefault();
    const initial = f.querySelector('[name=initial]').value.trim() ? readMoney(f, 'initial') : 0;
    if (initial == null) return toast(t('Balansni to‘g‘ri kiriting'), 'err');
    busy(f.querySelector('[type=submit]'), async () => {
      await call('setup', { name: val(f, 'name'), base_cur: segVal(f, 'base'), month_start: Number(val(f, 'ms')), tz: -new Date().getTimezoneOffset(), theme: document.documentElement.dataset.theme, account: { name: val(f, 'acc'), type: segVal(f, 'type'), currency: val(f, 'cur'), initial } });
      await reload(); haptic('ok'); shell(); location.hash = '#/'; route();
    });
  });
}

// ---------- qobiq va marshrutlash
const TABS = [['', 'home', 'Bosh sahifa'], ['tx', 'list', 'Tranzaksiyalar'], ['budget', 'pie', 'Budjet'], ['goals', 'target', 'Jamg‘arma'], ['more', 'user', 'Profil']];
function shell() {
  app.innerHTML = `<header class="top"><div class="top-l"></div><button class="ib bell" data-go="#/notifs" aria-label="${t('Bildirishnomalar')}">${icon('bell', 21)}<em class="badge" hidden></em></button></header>
    <main id="view" class="view"></main>
    <nav class="tabs">${TABS.map(([r, ic, lab]) => `<a href="#/${r}" data-tab="${r}">${icon(ic, 22)}<span>${t(lab)}</span></a>`).join('')}</nav>`;
  updBadge();
}
function updBadge() { const b = app.querySelector('.bell .badge'); if (!b || !S.st) return; const n = S.st.unread || 0; b.hidden = !n; b.textContent = n > 9 ? '9+' : n; }
onChange(updBadge);

const ROUTES = {
  '': { tab: '', page: dashPage }, tx: { tab: 'tx', page: txPage }, budget: { tab: 'budget', page: pages.budgetPage }, goals: { tab: 'goals', page: pages.goalsPage },
  goal: { tab: 'goals', sub: true, page: pages.goalPage }, more: { tab: 'more', page: pages.morePage }, accounts: { tab: 'more', sub: true, page: pages.accountsPage },
  account: { tab: 'more', sub: true, page: pages.accountPage }, debts: { tab: 'more', sub: true, page: pages.debtsPage }, debt: { tab: 'more', sub: true, page: pages.debtPage },
  stats: { tab: 'more', sub: true, page: pages.statsPage }, recurring: { tab: 'more', sub: true, page: pages.recurringPage }, categories: { tab: 'more', sub: true, page: pages.categoriesPage },
  rates: { tab: 'more', sub: true, page: pages.ratesPage }, notifs: { tab: 'more', sub: true, page: pages.notifsPage }, settings: { tab: 'more', sub: true, page: pages.settingsPage },
  privacy: { tab: 'more', sub: true, page: pages.privacyPage },
};
let renderId = 0;
export async function route() {
  if (!S.st || S.st.locked || !S.st.profile) return;
  const parts = location.hash.replace(/^#\/?/, '').split('/'); const r = ROUTES[parts[0]] || ROUTES[''];
  const view = document.getElementById('view'); if (!view) return;
  const id = ++renderId;
  app.querySelectorAll('.tabs a').forEach(a => a.classList.toggle('on', a.dataset.tab === r.tab));
  const ctx = { args: parts.slice(1), view, setTitle: (title, sub) => setTop(title, sub ?? r.sub), alive: () => id === renderId, rerender: () => route() };
  setTop('', r.sub);
  try { tg?.BackButton?.[r.sub ? 'show' : 'hide'](); } catch {}
  try { await r.page(ctx); } catch (e) { if (id === renderId) { view.innerHTML = errBox(e.message); view.querySelector('[data-act=retry]')?.addEventListener('click', () => route()); } }
  if (id === renderId && !ctx.keepScroll) window.scrollTo(0, 0);
}
function setTop(title, sub) {
  const l = app.querySelector('.top-l'); if (!l) return;
  l.innerHTML = sub ? `<button class="ib" data-act="back" aria-label="${t('Orqaga')}">${icon('left', 22)}</button><h1>${esc(title)}</h1>` : `<a class="brand" href="#/"><img src="../assets/one-icon.png" alt="" width="30" height="30"><span>Olam <b>Finance</b></span></a>`;
}
const goBack = () => { if (sheetOpen()) return closeSheet(); if (history.length > 1) history.back(); else location.hash = '#/more'; };
try { tg?.BackButton?.onClick(() => { if (sheetOpen()) closeSheet(); else goBack(); }); } catch {}
window.addEventListener('fin:sheet', () => { try { const r = ROUTES[location.hash.replace(/^#\/?/, '').split('/')[0]] || ROUTES['']; if (!sheetOpen() && !r.sub) tg?.BackButton?.hide(); } catch {} });
addEventListener('hashchange', () => { if (sheetOpen()) document.querySelectorAll('.sh-wrap').forEach(w => w.close?.()); route(); });
document.addEventListener('click', e => {
  const g = e.target.closest('[data-go]'); if (g) { e.preventDefault(); haptic(); location.hash = g.dataset.go; return; }
  if (e.target.closest('[data-act=back]')) { haptic(); goBack(); return; }
  if (e.target.closest('.tabs a')) haptic();
  const a = e.target.closest('[data-new]'); if (a) { e.preventDefault(); haptic(); openTx(null, a.dataset.new); }
  const tx = e.target.closest('[data-tx]'); if (tx) { e.preventDefault(); haptic(); openTxById(tx.dataset.tx); }
  if (e.target.closest('[data-act=hide]')) { S.hide = !S.hide; localStorage.setItem('onefin:hide', S.hide ? '1' : '0'); haptic(); route(); }
});
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && S.st?.profile && !S.st.locked) reload().then(() => route()).catch(() => {}); });

// ---------- tranzaksiya qatori
export function txRow(x) {
  const acc = accById(x.account_id), c = catById(x.category_id);
  let title, sub, amt, cls;
  if (x.type === 'transfer') { const to = accById(x.to_account_id); title = t('O‘tkazma'); sub = `${acc?.name || '—'} → ${to?.name || '—'}`; amt = m(x.amount, x.currency); cls = 'tr'; }
  else { title = c ? t(c.name) : t('Kategoriyasiz'); sub = acc?.name || ''; amt = m(x.type === 'income' ? x.amount : -x.amount, x.currency, { sign: true }); cls = x.type === 'income' ? 'in' : 'out'; }
  const extra = x.type !== 'transfer' && acc && acc.currency !== x.currency ? `<small>${m(x.acc_amount, acc.currency)}</small>` : x.type === 'transfer' && x.to_amount !== x.amount ? `<small>→ ${m(x.to_amount, accById(x.to_account_id)?.currency)}</small>` : '';
  return `<button class="txr" data-tx="${x.id}">${x.type === 'transfer' ? `<span class="cic" style="--c:#A98BFF">${icon('swap', 19)}</span>` : catChip(c)}<span class="txr-m"><b>${esc(title)}${x.rec_id ? ` ${icon('repeat', 12)}` : ''}</b><small>${esc(sub)}${x.note ? ' · ' + esc(x.note) : ''}</small></span><span class="txr-a ${cls}">${amt}${extra}</span></button>`;
}
function groupByDate(items) {
  let out = '', cur = '';
  for (const x of items) { if (x.date !== cur) { cur = x.date; out += `${out ? '</div>' : ''}<h5 class="dh">${x.date === S.st.today ? t('Bugun') : x.date === addDays(S.st.today, -1) ? t('Kecha') : dateLong(x.date)} <span>${weekday(x.date)}</span></h5><div class="card list">`; } out += txRow(x); }
  return out ? out + '</div>' : '';
}

// ---------- BOSH SAHIFA
const DASH = [['day', 'Bugun'], ['week', 'Hafta'], ['month', 'Oy'], ['year', 'Yil']];
function greet() { const h = new Date().getHours(); return h < 5 ? 'Xayrli tun' : h < 12 ? 'Xayrli tong' : h < 18 ? 'Xayrli kun' : 'Xayrli kech'; }
function totals() {
  const st = S.st, b = base();
  const acc = sumIn(st.accounts.map(a => ({ v: a.balance, cur: a.currency })), b, st.rates);
  const sav = sumIn(st.goals.map(g => ({ v: g.saved, cur: g.currency })), b, st.rates);
  const missing = { ...acc.missing }; for (const k in sav.missing) missing[k] = (missing[k] || 0) + sav.missing[k];
  return { acc: acc.total, sav: sav.total, total: acc.total + sav.total, missing };
}
const missLine = mis => Object.keys(mis).length ? `<p class="miss">${icon('info', 14)} ${t('Kurs kiritilmagan, jamiga qo‘shilmadi:')} ${Object.entries(mis).map(([c, v]) => m(v, c)).join(', ')} · <a href="#/rates">${t('Kurs kiritish')}</a></p>` : '';
async function dashPage(ctx) {
  const st = S.st, p = P(), b = base(), [from, to] = rangeOf(S.dash, st.today, p.month_start), tt = totals();
  const due = st.recurring.filter(r => r.due);
  ctx.view.innerHTML = `<section class="dash">
    <div class="hello"><div><p class="muted">${t(greet())},</p><h2>${esc(p.name || tgName() || t('do‘stim'))}</h2></div><button class="ib" data-act="hide" aria-label="${t('Summalarni yashirish')}">${icon(S.hide ? 'eyeoff' : 'eye', 21)}</button></div>
    <div class="balance"><span>${t('Jami balans')}</span><strong>${m(tt.total, b)}</strong><div class="bal-sub"><span>${icon('wallet', 14)} ${t('Hisoblarda')} ${m(tt.acc, b)}</span>${st.goals.length ? `<span>${icon('target', 14)} ${t('Jamg‘armada')} ${m(tt.sav, b)}</span>` : ''}</div>${missLine(tt.missing)}</div>
    <div class="quick"><button data-new="income">${icon('plus', 20)}<span>${t('Daromad')}</span></button><button data-new="expense">${icon('minus', 20)}<span>${t('Xarajat')}</span></button><button data-new="transfer">${icon('swap', 20)}<span>${t('O‘tkazma')}</span></button></div>
    ${due.length ? `<div class="card due">${due.slice(0, 3).map(r => `<div class="due-r">${catChip(catById(r.category_id), 36)}<div><b>${esc(r.title)}</b><small>${dateShort(r.next)} · ${m(r.type === 'income' ? r.amount : -r.amount, r.currency, { sign: true })}</small></div><button class="btn sm pri" data-rc="${r.id}">${t('Tasdiqlash')}</button></div>`).join('')}${due.length > 3 ? `<a class="more-l" href="#/recurring">${t('Yana {n} ta', { n: due.length - 3 })}</a>` : ''}</div>` : ''}
    <div class="seg-wrap">${seg('dash', DASH.map(([k, l]) => [k, t(l)]), S.dash)}<span class="range">${from === to ? dateLong(from) : `${dateShort(from)} — ${dateShort(to)}`}</span></div>
    <div id="dstats">${loading()}</div>
    ${budgetMini()}
    <div class="sec-h"><h3>${t('Oxirgi tranzaksiyalar')}</h3>${st.count ? `<a href="#/tx">${t('Hammasi')}</a>` : ''}</div>
    ${st.recent.length ? `<div class="card list">${st.recent.map(txRow).join('')}</div>` : empty('list', t('Hali operatsiya yo‘q'), t('Birinchi daromad yoki xarajatingizni qo‘shing — balans darhol yangilanadi.'), `<button class="btn pri sm" data-new="expense">${t('Xarajat qo‘shish')}</button>`)}
    <div class="links">${[['#/accounts', 'wallet', 'Hisoblar'], ['#/debts', 'hand', 'Qarzlar'], ['#/stats', 'chart', 'Statistika'], ['#/recurring', 'repeat', 'Takroriy']].map(([h, ic, l]) => `<a href="${h}">${icon(ic, 21)}<span>${t(l)}</span></a>`).join('')}</div>
  </section>`;
  ctx.setTitle('');
  bindSeg(ctx.view, (n, v) => { S.dash = v; localStorage.setItem('onefin:dash', v); route(); });
  ctx.view.querySelectorAll('[data-rc]').forEach(btn => btn.onclick = () => busy(btn, async () => { const r = await call('rec/confirm', { id: btn.dataset.rc }); toast(t('Operatsiya yozildi'), 'ok'); alerts(r.alerts); await reload(); route(); }));
  const box = ctx.view.querySelector('#dstats');
  try {
    const s = await call('stats', null, { from, to });
    if (!ctx.alive()) return;
    const left = s.income - s.expense, uc = Object.entries(s.unconv);
    box.innerHTML = `<div class="kpis"><div class="kpi in"><span>${icon('up', 15)} ${t('Daromad')}</span><b>${m(s.income, b)}</b></div><div class="kpi out"><span>${icon('dn', 15)} ${t('Xarajat')}</span><b>${m(s.expense, b)}</b></div><div class="kpi ${left < 0 ? 'neg' : ''} wide"><span>${t('Qolgan mablag‘')} <small>${t('(daromad − xarajat)')}</small></span><b>${m(left, b, { sign: left !== 0 })}</b></div></div>
      ${uc.length ? `<p class="miss">${icon('info', 14)} ${t('Kurssiz:')} ${uc.map(([c, v]) => `${v.income ? '+' + m(v.income, c) : ''} ${v.expense ? '−' + m(v.expense, c) : ''}`).join(', ')}</p>` : ''}
      <div class="card chart-c"><div class="ch-h"><h4>${t('Daromad va xarajat')}</h4><span class="lg"><i class="in"></i>${t('Daromad')}<i class="out"></i>${t('Xarajat')}</span></div>${s.count ? bars(s.series.map(x => ({ ...x, label: lbl(x.k, s.group) })), b) : `<p class="muted ch-empty">${t('Bu davrda operatsiya yo‘q')}</p>`}</div>`;
  } catch (e) { box.innerHTML = errBox(e.message); box.querySelector('[data-act=retry]')?.addEventListener('click', () => route()); }
}
export const lbl = (k, g) => g === 'month' ? monthTitle(k).slice(0, 3) : g === 'week' ? `${Number(k.slice(8))}.${k.slice(5, 7)}` : String(Number(k.slice(8)));
function budgetMini() {
  const bs = S.st.budgets.list; if (!bs.length) return '';
  const top = [...bs].sort((a, b) => b.pct - a.pct).slice(0, 3);
  return `<div class="sec-h"><h3>${t('Budjet')} · ${monthTitle(S.st.budgets.period)}</h3><a href="#/budget">${t('Batafsil')}</a></div><div class="card bmini">${top.map(x => { const c = x.category_id ? catById(x.category_id) : null; const lv = x.pct >= 100 ? 'over' : x.pct >= 80 ? 'warn' : ''; return `<div class="bm-r"><div class="bm-t"><span>${esc(c ? t(c.name) : t('Umumiy budjet'))}</span><b class="${lv}">${Math.round(x.pct)}%</b></div><div class="pbar ${lv}"><i style="width:${Math.min(100, x.pct)}%"></i></div></div>`; }).join('')}</div>`;
}
export function alerts(list) { for (const a of list || []) toast(a.level >= 100 ? t('Budjet limiti oshib ketdi!') : t('Budjetning 80% qismi sarflandi'), 'err'); }

// ---------- TRANZAKSIYALAR
const F = { q: '', type: '', cat: '', acc: '', from: '', to: '', sort: 'new' };
async function txPage(ctx) {
  const st = S.st;
  ctx.view.innerHTML = `<section class="txp">
    <div class="search">${icon('search', 18)}<input type="search" placeholder="${t('Qidirish: izoh, kategoriya')}" value="${esc(F.q)}" enterkeyhint="search"><button class="ib ${F.cat || F.acc || F.from || F.to || F.sort !== 'new' ? 'dot' : ''}" data-act="filters" aria-label="${t('Filtrlar')}">${icon('filter', 19)}</button></div>
    ${seg('type', [['', t('Hammasi')], ['expense', t('Xarajat')], ['income', t('Daromad')], ['transfer', t('O‘tkazma')]], F.type)}
    <div class="chips">${chipList()}</div>
    <div id="tsum"></div><div id="tlist">${loading()}</div>
    <div class="exp-row"><button class="btn ghost sm" data-act="export">${icon('download', 17)} ${t('PDF / Excel eksport')}</button></div>
  </section><button class="fab" data-new="expense" aria-label="${t('Operatsiya qo‘shish')}">${icon('plus', 26, 2.2)}</button>`;
  ctx.setTitle('');
  const inp = ctx.view.querySelector('.search input'); let tmr;
  inp.addEventListener('input', () => { clearTimeout(tmr); tmr = setTimeout(() => { F.q = inp.value.trim(); load(true); }, 300); });
  bindSeg(ctx.view, (n, v) => { F.type = v; load(true); });
  ctx.view.querySelector('[data-act=filters]').onclick = () => filterSheet(() => route());
  ctx.view.querySelector('[data-act=export]').onclick = () => exportMenu({ ...F, title: t('Tranzaksiyalar hisoboti') });
  ctx.view.querySelector('.chips').addEventListener('click', e => { const b = e.target.closest('[data-clr]'); if (!b) return; for (const k of b.dataset.clr.split(',')) F[k] = k === 'sort' ? 'new' : ''; route(); });
  let off = 0, items = [];
  async function load(reset) {
    const box = ctx.view.querySelector('#tlist'); if (reset) { off = 0; items = []; box.innerHTML = loading(); }
    try {
      const r = await call('tx/list', null, { q: F.q, type: F.type, cat: F.cat, acc: F.acc, from: F.from, to: F.to, sort: F.sort, limit: 50, offset: off });
      if (!ctx.alive()) return;
      items = items.concat(r.items); off += r.items.length;
      const inc = r.sums.filter(s => s.type === 'income'), exp = r.sums.filter(s => s.type === 'expense');
      ctx.view.querySelector('#tsum').innerHTML = r.total ? `<div class="tsum"><span>${t('{n} ta operatsiya', { n: r.total })}</span>${inc.length ? `<b class="in">+${inc.map(s => m(s.s, s.currency)).join(' · +')}</b>` : ''}${exp.length ? `<b class="out">−${exp.map(s => m(s.s, s.currency)).join(' · −')}</b>` : ''}</div>` : '';
      box.innerHTML = items.length ? (F.sort === 'big' ? `<div class="card list">${items.map(txRow).join('')}</div>` : groupByDate(items)) + (r.more ? `<button class="btn ghost wide" data-act="more">${t('Yana yuklash')}</button>` : '')
        : (F.q || F.type || F.cat || F.acc || F.from || F.to) ? empty('search', t('Hech narsa topilmadi'), t('Filtr yoki qidiruvni o‘zgartirib ko‘ring.')) : empty('list', t('Hali operatsiya yo‘q'), t('Pastdagi + tugmasi bilan birinchi operatsiyani qo‘shing.'));
      box.querySelector('[data-act=more]')?.addEventListener('click', e => busy(e.currentTarget, () => load(false)));
    } catch (e) { box.innerHTML = errBox(e.message); box.querySelector('[data-act=retry]')?.addEventListener('click', () => load(true)); }
  }
  load(true);
}
function chipList() {
  const out = [];
  if (F.from || F.to) out.push(`<button data-clr="from,to">${icon('calendar', 14)} ${F.from ? dateShort(F.from) : '…'} — ${F.to ? dateShort(F.to) : '…'} ${icon('x', 13)}</button>`);
  if (F.cat) out.push(`<button data-clr="cat">${esc(t(catById(F.cat)?.name || ''))} ${icon('x', 13)}</button>`);
  if (F.acc) out.push(`<button data-clr="acc">${esc(accById(F.acc)?.name || '')} ${icon('x', 13)}</button>`);
  if (F.sort !== 'new') out.push(`<button data-clr="sort">${F.sort === 'old' ? t('Eskidan yangiga') : t('Kattadan kichikka')} ${icon('x', 13)}</button>`);
  return out.join('');
}
function filterSheet(done) {
  sheet(`${sheetHead(t('Filtrlar'))}<form class="form">
    <div class="row2">${field(t('Dan'), textInput('from', F.from, { type: 'date' }))}${field(t('Gacha'), textInput('to', F.to, { type: 'date' }))}</div>
    <div class="qd">${[['month', 'Shu oy'], ['last', 'O‘tgan oy'], ['week', 'Shu hafta'], ['year', 'Shu yil']].map(([k, l]) => `<button type="button" data-q="${k}">${t(l)}</button>`).join('')}</div>
    ${field(t('Kategoriya'), select('cat', [['', t('Barcha kategoriyalar')], ...cats('expense').map(c => [c.id, '− ' + t(c.name)]), ...cats('income').map(c => [c.id, '+ ' + t(c.name)])], F.cat))}
    ${field(t('Hisob'), select('acc', [['', t('Barcha hisoblar')], ...S.st.accounts.map(a => [a.id, a.name])], F.acc))}
    ${field(t('Saralash'), select('sort', [['new', t('Eng yangisi birinchi')], ['old', t('Eng eskisi birinchi')], ['big', t('Eng katta summa birinchi')]], F.sort))}
    <div class="sh-actions"><button type="button" class="btn ghost" data-act="clear">${t('Tozalash')}</button><button class="btn pri" type="submit">${t('Qo‘llash')}</button></div></form>`, (el, close) => {
    const f = el.querySelector('form');
    el.querySelector('.qd').addEventListener('click', e => { const b = e.target.closest('[data-q]'); if (!b) return; const p = P(); let r = rangeOf(b.dataset.q === 'last' ? 'month' : b.dataset.q, S.st.today, p.month_start); if (b.dataset.q === 'last') r = rangeOf('month', addDays(r[0], -1), p.month_start); f.from.value = r[0]; f.to.value = r[1]; haptic(); });
    el.querySelector('[data-act=clear]').onclick = () => { Object.assign(F, { cat: '', acc: '', from: '', to: '', sort: 'new' }); close(); done(); };
    f.addEventListener('submit', e => { e.preventDefault(); if (f.from.value && f.to.value && f.to.value < f.from.value) return toast(t('Sana oralig‘i noto‘g‘ri'), 'err'); Object.assign(F, { from: f.from.value, to: f.to.value, cat: f.cat.value, acc: f.acc.value, sort: f.sort.value }); close(); done(); });
  });
}

// ---------- OPERATSIYA OYNASI (qo‘shish / tahrirlash / o‘chirish)
async function openTxById(id) {
  const local = [...(S.st.recent || [])].find(x => x.id === id);
  if (local) return openTx(local);
  try { const r = await call('tx/get', null, { id }); openTx(r.tx); } catch (e) { toast(e.message, 'err'); }
}
export function openTx(tx, type = 'expense', preset = {}) {
  if (!activeAccs().length) return toast(t('Avval hisob qo‘shing'), 'err');
  const edit = !!tx; let ty = tx?.type || type;
  const accs = activeAccs(), defAcc = tx?.account_id || preset.account_id || accs[0].id;
  const html = () => {
    const acc = accById(defAcc);
    return `${sheetHead(edit ? t('Operatsiyani tahrirlash') : t('Yangi operatsiya'))}
    <form class="form txf" novalidate>
      ${seg('ty', [['expense', t('Xarajat')], ['income', t('Daromad')], ['transfer', t('O‘tkazma')]], ty)}
      <div class="amt-row">${moneyInput('amount', tx?.amount, { big: true, autofocus: !edit })}<div class="cur-sel">${curSelect('currency', tx?.currency || acc?.currency || base())}</div></div>
      <div data-only="ie">${field(t('Hisob'), select('account_id', accOptions(false, tx?.account_id), defAcc))}</div>
      <div data-only="tr"><div class="row2">${field(t('Qaysi hisobdan'), select('from_id', accOptions(false, tx?.account_id), defAcc))}${field(t('Qaysi hisobga'), select('to_id', accOptions(false, tx?.to_account_id), tx?.to_account_id || accs.find(a => a.id !== defAcc)?.id || ''))}</div>
        <div data-only="tamt">${field(t('Qabul qilinadigan summa'), moneyInput('to_amount', tx?.type === 'transfer' && tx.to_amount !== tx.amount ? tx.to_amount : null, { ph: t('bo‘sh qolsa — kurs bo‘yicha') }), t('Valyutalar har xil: bank qancha o‘tkazgan bo‘lsa, shuni yozing'))}</div></div>
      <div data-only="ie" class="fld"><span>${t('Kategoriya')}</span><div class="catgrid" data-cats></div></div>
      <div class="row2">${field(t('Sana'), textInput('date', tx?.date || preset.date || S.st.today, { type: 'date', attr: ` max="${addDays(S.st.today, 366)}"` }))}<div data-only="ie">${field(t('To‘lov usuli'), select('method', Object.entries(METHOD).map(([k, v]) => [k, t(v)]), tx?.method || (acc?.type === 'cash' ? 'cash' : 'card')))}</div></div>
      ${field(t('Izoh'), textInput('note', tx?.note || preset.note || '', { max: 300, ph: t('Masalan: bozor, taksi, maosh') }))}
      <p class="form-hint" data-hint></p>
      <div class="sh-actions">${edit ? `<button type="button" class="btn danger ghost" data-act="del">${icon('trash', 18)}</button>` : ''}<button class="btn pri grow" type="submit">${edit ? t('Saqlash') : t('Qo‘shish')}</button></div>
    </form>`;
  };
  sheet(html(), (el, close) => {
    const f = el.querySelector('form'); bindMoney(f);
    let catSel = tx?.category_id || preset.category_id || '';
    const drawCats = () => {
      const list = ty === 'transfer' ? [] : cats(ty); if (!list.find(c => c.id === catSel)) catSel = list[0]?.id || '';
      el.querySelector('[data-cats]').innerHTML = list.map(c => `<button type="button" class="${c.id === catSel ? 'on' : ''}" data-c="${c.id}">${catChip(c, 38)}<span>${esc(t(c.name))}</span></button>`).join('') + `<button type="button" data-go="#/categories" class="addc"><span class="cic" style="--c:#6b6b7b">${icon('plus', 18)}</span><span>${t('Yangi')}</span></button>`;
    };
    const sync = () => {
      el.querySelectorAll('[data-only]').forEach(x => { const o = x.dataset.only; x.hidden = o === 'ie' ? ty === 'transfer' : o === 'tr' ? ty !== 'transfer' : false; });
      const tamt = el.querySelector('[data-only=tamt]'); const fa = accById(f.from_id.value), ta = accById(f.to_id.value);
      if (tamt) tamt.hidden = ty !== 'transfer' || !fa || !ta || fa.currency === ta.currency;
      const cs = f.currency, src = ty === 'transfer' ? fa : accById(f.account_id.value);
      if (ty === 'transfer' && fa) { cs.value = fa.currency; cs.disabled = true; } else cs.disabled = false;
      const hint = el.querySelector('[data-hint]'); hint.textContent = '';
      if (ty !== 'transfer' && src && cs.value !== src.currency) { const c = convert(1e4, cs.value, src.currency, S.st.rates); hint.innerHTML = c == null ? `${icon('alert', 14)} ${t('{a} → {b} kursi kiritilmagan.', { a: cs.value, b: src.currency })} <a href="#/rates">${t('Kurs kiritish')}</a>` : `${icon('info', 14)} ${t('Hisobdan kurs bo‘yicha yechiladi')}: 100 ${cs.value} = ${money(c, src.currency)}`; }
    };
    drawCats(); sync();
    bindSeg(f, (n, v) => { if (n === 'ty') { ty = v; drawCats(); sync(); } });
    f.addEventListener('change', e => { if (['account_id', 'from_id', 'to_id'].includes(e.target.name)) { const a = accById(e.target.value); if (a && e.target.name !== 'to_id') f.currency.value = a.currency; } sync(); });
    el.querySelector('[data-cats]').addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (!b) return; catSel = b.dataset.c; haptic(); el.querySelectorAll('[data-cats] [data-c]').forEach(x => x.classList.toggle('on', x === b)); });
    el.querySelector('[data-act=del]')?.addEventListener('click', async e => {
      if (!(await confirmBox(t('Operatsiyani o‘chirish'), t('Bu operatsiya o‘chiriladi va hisob balansi qayta hisoblanadi.'), t('O‘chirish')))) return;
      busy(e.target.closest('button'), async () => { await call('tx/del', { id: tx.id }); toast(t('O‘chirildi'), 'ok'); close(); await reload(); route(); });
    });
    f.addEventListener('submit', e => {
      e.preventDefault();
      const amount = readMoney(f, 'amount'); if (!amount) return toast(t('Summani kiriting'), 'err');
      const b = { id: tx?.id, type: ty, amount, date: f.date.value, note: f.note.value };
      if (ty === 'transfer') { b.account_id = f.from_id.value; b.to_account_id = f.to_id.value; if (!b.to_account_id || b.to_account_id === b.account_id) return toast(t('Boshqa hisobni tanlang'), 'err'); b.currency = accById(b.account_id).currency; const ta = f.to_amount.value.trim() ? readMoney(f, 'to_amount') : null; if (f.to_amount.value.trim() && !ta) return toast(t('Qabul qilinadigan summa noto‘g‘ri'), 'err'); if (ta && !el.querySelector('[data-only=tamt]').hidden) b.to_amount = ta; }
      else { b.account_id = f.account_id.value; b.category_id = catSel; b.currency = f.currency.value; b.method = val(f, 'method'); if (!catSel) return toast(t('Kategoriyani tanlang'), 'err'); }
      busy(f.querySelector('[type=submit]'), async () => { const r = await call('tx/save', b); toast(edit ? t('Saqlandi') : t('Qo‘shildi'), 'ok'); alerts(r.alerts); close(); await reload(); route(); });
    });
  }, { tall: true });
}

boot();
