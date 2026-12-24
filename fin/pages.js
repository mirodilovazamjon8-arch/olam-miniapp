// Olam Finance — ichki sahifalar.
import { call, t, esc, money, tg, pinToken, CURS, CUR_SIGN, CUR_NAME, LANGS, dateLong, dateShort, rangeOf, addDays, addMonths, monthTitle, shiftPeriod, periodRange, rateStr, sumIn, convert, tgName, toInput, weekday } from './core.js?v=f2';
import { icon, CAT_ICONS } from './icons.js?v=f2';
import { bars, donut, ring, bar } from './charts.js?v=f2';
import { S, reload, P, base, accById, catById, cats, activeAccs, m, haptic, ACC_TYPE, ACC_ICON, catChip, accChip, toast, sheet, closeSheet, sheetHead, confirmBox, field, moneyInput, textInput, select, curSelect, accOptions, seg, bindSeg, segVal, bindMoney, readMoney, val, iconPicker, colorPicker, bindPick, picked, busy, empty, loading, errBox } from './ui.js?v=f2';
import { txRow, openTx, alerts, lbl, route } from './app.js?v=f2';
import { exportMenu, backupFull } from './export.js?v=f2';

const lvl = pct => (pct >= 100 ? 'over' : pct >= 80 ? 'warn' : 'ok');
const pctTxt = (cur, prev) => { if (!prev) return cur ? '' : ''; const d = Math.round(((cur - prev) / prev) * 100); return `${d > 0 ? '+' : ''}${d}%`; };
const retry = (box, fn) => box.querySelector('[data-act=retry]')?.addEventListener('click', fn);
const curTotals = list => { const o = {}; for (const [v, c] of list) o[c] = (o[c] || 0) + v; return Object.entries(o).filter(([, v]) => v).map(([c, v]) => m(v, c)).join(' · ') || m(0, base()); };

// ================= BUDJET
let bPeriod = null;
export async function budgetPage(ctx) {
  ctx.setTitle(t('Budjet'), false);
  if (!bPeriod) bPeriod = S.st.period;
  const view = ctx.view; view.innerHTML = loading();
  let d, h;
  try { [d, h] = await Promise.all([call('budgets', null, { period: bPeriod }), call('budget/history', null, { n: 6, period: bPeriod })]); } catch (e) { view.innerHTML = errBox(e.message); return retry(view, ctx.rerender); }
  if (!ctx.alive()) return;
  const overall = d.list.find(x => !x.category_id), byCat = d.list.filter(x => x.category_id).sort((a, b) => b.pct - a.pct);
  const isCur = bPeriod === S.st.period;
  const row = x => { const c = x.category_id ? catById(x.category_id) : null, L = lvl(x.pct); return `<button class="brow" data-b="${x.id}">${c ? catChip(c, 40) : `<span class="cic" style="--c:#A98BFF">${icon('pie', 20)}</span>`}<div class="brow-m"><div class="brow-t"><b>${esc(c ? t(c.name) : t('Umumiy oylik budjet'))}</b><span class="pc ${L}">${Math.round(x.pct)}%</span></div>${bar(x.pct, L)}<div class="brow-s"><span>${m(x.spent, x.currency)} / ${m(x.amount, x.currency)}</span><span class="${x.left < 0 ? 'neg' : ''}">${x.left < 0 ? t('Oshdi') + ' ' + m(-x.left, x.currency) : t('Qoldi') + ' ' + m(x.left, x.currency)}</span></div>${x.missing.length ? `<small class="miss">${icon('info', 12)} ${t('Kurssiz hisoblanmadi:')} ${x.missing.map(z => m(z.amount, z.currency)).join(', ')}</small>` : ''}${L !== 'ok' ? `<small class="warn-t ${L}">${icon('alert', 12)} ${L === 'over' ? t('Limit oshib ketdi') : t('Limitning 80% qismi sarflandi')}</small>` : ''}</div></button>`; };
  const maxH = Math.max(1, ...h.history.map(x => Math.max(x.limit, x.spent)));
  view.innerHTML = `<section>
    <div class="pnav"><button class="ib" data-sh="-1" aria-label="${t('Oldingi oy')}">${icon('left', 20)}</button><div><b>${monthTitle(bPeriod)}</b><small>${dateShort(d.from)} — ${dateShort(d.to)}</small></div><button class="ib" data-sh="1" aria-label="${t('Keyingi oy')}">${icon('right', 20)}</button></div>
    ${!isCur ? `<button class="btn ghost sm center" data-sh="0">${t('Joriy oyga qaytish')}</button>` : ''}
    <p class="muted small">${t('Budjetga faqat shu davrdagi xarajatlar hisoblanadi. O‘tkazmalar va jamg‘armaga qo‘yilgan pul xarajat emas.')}</p>
    ${overall ? row(overall) : `<button class="card add-big" data-add="overall">${icon('plus', 20)} ${t('Umumiy oylik limit qo‘yish')}</button>`}
    <div class="sec-h"><h3>${t('Kategoriyalar bo‘yicha')}</h3><button class="lnk" data-add="cat">${icon('plus', 16)} ${t('Limit')}</button></div>
    ${byCat.length ? `<div class="card list">${byCat.map(row).join('')}</div>` : empty('pie', t('Kategoriya limitlari yo‘q'), t('Masalan, “Oziq-ovqat” uchun oylik limit qo‘ying — 80% va 100% da ogohlantiramiz.'), `<button class="btn pri sm" data-add="cat">${t('Limit qo‘shish')}</button>`)}
    ${!d.list.length ? `<button class="btn ghost wide" data-act="copy">${icon('repeat', 17)} ${t('{m} budjetidan nusxa olish', { m: monthTitle(d.prev) })}</button>` : ''}
    <div class="sec-h"><h3>${t('Oylar taqqoslamasi')}</h3></div>
    <div class="card hist">${h.history.some(x => x.count) ? h.history.slice().reverse().map(x => `<div class="hrow ${x.period === bPeriod ? 'cur' : ''}"><span>${monthTitle(x.period).replace(/ \d+$/, '').slice(0, 3)} ${x.period.slice(2, 4)}</span><div class="hbars"><i class="lim" style="width:${(x.limit / maxH * 100).toFixed(1)}%"></i><i class="sp ${x.limit && x.spent > x.limit ? 'over' : ''}" style="width:${(x.spent / maxH * 100).toFixed(1)}%"></i></div><b>${x.count ? (x.limit ? Math.round(x.spent * 100 / x.limit) + '%' : '—') : '—'}</b></div>`).join('') + `<div class="lg"><i class="lim"></i>${t('Limit')} <i class="sp"></i>${t('Sarflangan')}</div><p class="muted small">${t('Umumiy limit bo‘lsa — u bilan, bo‘lmasa kategoriya limitlari yig‘indisi bilan taqqoslanadi.')}</p>` : `<p class="muted small">${t('Budjet qo‘yilgan oylar bu yerda taqqoslanadi.')}</p>`}</div>
  </section>`;
  view.querySelectorAll('[data-sh]').forEach(b => b.onclick = () => { const n = +b.dataset.sh; bPeriod = n ? shiftPeriod(bPeriod, n) : S.st.period; haptic(); ctx.rerender(); });
  view.querySelectorAll('[data-add]').forEach(b => b.onclick = () => budgetSheet(null, b.dataset.add, d, ctx));
  view.querySelectorAll('[data-b]').forEach(b => b.onclick = () => budgetSheet(d.list.find(x => x.id === b.dataset.b), null, d, ctx));
  view.querySelector('[data-act=copy]')?.addEventListener('click', e => busy(e.currentTarget, async () => { const r = await call('budget/copy', { from: d.prev, to: bPeriod }); toast(t('{n} ta limit ko‘chirildi', { n: r.copied }), 'ok'); await reload(); ctx.rerender(); }));
}
function budgetSheet(b, kind, d, ctx) {
  const used = new Set(d.list.map(x => x.category_id));
  const isOverall = b ? !b.category_id : kind === 'overall';
  const opts = cats('expense').filter(c => !used.has(c.id) || c.id === b?.category_id).map(c => [c.id, t(c.name)]);
  if (!isOverall && !opts.length) return toast(t('Barcha kategoriyalarga limit qo‘yilgan'), 'err');
  sheet(`${sheetHead(b ? t('Limitni tahrirlash') : t('Yangi limit'), monthTitle(d.period))}<form class="form">
    ${isOverall ? `<p class="sh-text">${t('Oy davomidagi barcha xarajatlar uchun umumiy limit.')}</p>` : field(t('Kategoriya'), select('cat', opts, b?.category_id))}
    ${field(t('Oylik limit'), `<div class="row2">${moneyInput('amount', b?.amount, { autofocus: true })}${curSelect('cur', b?.currency || base())}</div>`, t('Boshqa valyutadagi xarajatlar kurs bo‘yicha hisoblanadi; kurs bo‘lmasa alohida ko‘rsatiladi.'))}
    <div class="sh-actions">${b ? `<button type="button" class="btn danger ghost" data-act="del">${icon('trash', 18)}</button>` : ''}<button class="btn pri grow">${t('Saqlash')}</button></div></form>`, (el, close) => {
    const f = el.querySelector('form'); bindMoney(f);
    el.querySelector('[data-act=del]')?.addEventListener('click', async e => { if (!(await confirmBox(t('Limitni o‘chirish'), t('Bu limit o‘chiriladi. Xarajatlar o‘zgarmaydi.'), t('O‘chirish')))) return; busy(e.target.closest('button'), async () => { await call('budget/del', { id: b.id }); close(); await reload(); ctx.rerender(); }); });
    f.addEventListener('submit', e => { e.preventDefault(); const amount = readMoney(f, 'amount'); if (!amount) return toast(t('Limit summasini kiriting'), 'err');
      busy(f.querySelector('.btn.pri'), async () => { await call('budget/save', { id: b?.id, period: d.period, category_id: isOverall ? '' : val(f, 'cat'), amount, currency: val(f, 'cur') }); toast(t('Saqlandi'), 'ok'); close(); await reload(); ctx.rerender(); }); });
  });
}

// ================= JAMG‘ARMA
export async function goalsPage(ctx) {
  ctx.setTitle(t('Jamg‘arma'), false);
  const gs = S.st.goals, b = base(), tot = sumIn(gs.map(g => ({ v: g.saved, cur: g.currency })), b, S.st.rates);
  ctx.view.innerHTML = `<section>
    <div class="balance sm"><span>${t('Jami jamg‘arilgan')}</span><strong>${m(tot.total, b)}</strong>${Object.keys(tot.missing).length ? `<p class="miss">${icon('info', 14)} ${t('Kurssiz:')} ${Object.entries(tot.missing).map(([c, v]) => m(v, c)).join(', ')}</p>` : ''}</div>
    <p class="muted small">${icon('shield', 13)} ${t('Maqsadga qo‘yilgan pul tanlangan hisobdan ayriladi va jami balansda bir marta — “Jamg‘armada” sifatida ko‘rinadi. Ikki marta sanalmaydi.')}</p>
    ${gs.length ? `<div class="goals">${gs.map(g => `<a class="card goal" href="#/goal/${g.id}">${ring(g.pct, g.color, 64)}<div><b>${icon(g.icon, 15)} ${esc(g.name)}</b><span>${m(g.saved, g.currency)} <small>/ ${m(g.target, g.currency)}</small></span>${g.done ? `<em class="ok">${icon('check', 12)} ${t('Erishildi')}</em>` : g.deadline ? `<em class="${g.deadline < S.st.today ? 'neg' : ''}">${icon('calendar', 12)} ${dateLong(g.deadline)}</em>` : ''}</div>${icon('right', 18)}</a>`).join('')}</div>`
      : empty('target', t('Jamg‘arma maqsadi yo‘q'), t('Masalan: “Yangi telefon — 8 000 000 so‘m”. Pulni hisobdan maqsadga qo‘yib boring.'))}
    <button class="btn pri wide" data-act="add">${icon('plus', 18)} ${t('Yangi maqsad')}</button></section>`;
  ctx.view.querySelector('[data-act=add]').onclick = () => goalSheet(null, ctx);
}
function goalSheet(g, ctx) {
  sheet(`${sheetHead(g ? t('Maqsadni tahrirlash') : t('Yangi maqsad'))}<form class="form">
    ${field(t('Nomi'), textInput('name', g?.name, { max: 48, ph: t('Masalan: Noutbuk'), attr: g ? '' : ' autofocus' }))}
    ${field(t('Maqsad summasi'), `<div class="row2">${moneyInput('target', g?.target)}${curSelect('cur', g?.currency || base())}</div>`)}
    ${field(t('Yakuniy sana (ixtiyoriy)'), textInput('deadline', g?.deadline, { type: 'date', attr: ` min="${S.st.today}"` }))}
    ${field(t('Izoh'), textInput('note', g?.note, { max: 300 }))}
    <div class="fld"><span>${t('Belgi')}</span>${iconPicker('icon', g?.icon || 'target', ['target', 'phone', 'laptop', 'car', 'home', 'plane', 'gift', 'heart', 'book', 'baby', 'shirt', 'savings'])}</div>
    <div class="fld"><span>${t('Rang')}</span>${colorPicker('color', g?.color || '#A98BFF')}</div>
    <div class="sh-actions">${g ? `<button type="button" class="btn danger ghost" data-act="del">${icon('trash', 18)}</button>` : ''}<button class="btn pri grow">${t('Saqlash')}</button></div></form>`, (el, close) => {
    const f = el.querySelector('form'); bindMoney(f); bindPick(f);
    el.querySelector('[data-act=del]')?.addEventListener('click', async e => { if (!(await confirmBox(t('Maqsadni o‘chirish'), t('Maqsad va uning tarixi o‘chiriladi.'), t('O‘chirish')))) return; busy(e.target.closest('button'), async () => { await call('goal/del', { id: g.id }); close(); await reload(); location.hash = '#/goals'; }); });
    f.addEventListener('submit', e => { e.preventDefault(); const target = readMoney(f, 'target'); if (!val(f, 'name').trim()) return toast(t('Maqsad nomini kiriting'), 'err'); if (!target) return toast(t('Maqsad summasini kiriting'), 'err');
      busy(f.querySelector('.btn.pri'), async () => { const r = await call('goal/save', { id: g?.id, name: val(f, 'name'), target, currency: val(f, 'cur'), deadline: val(f, 'deadline'), note: val(f, 'note'), icon: picked(f, 'icon'), color: picked(f, 'color') }); toast(t('Saqlandi'), 'ok'); close(); await reload(); if (!g) location.hash = '#/goal/' + r.id; else ctx.rerender(); }); });
  });
}
export async function goalPage(ctx) {
  const id = ctx.args[0]; ctx.view.innerHTML = loading();
  let r; try { r = await call('goal/get', null, { id }); } catch (e) { ctx.view.innerHTML = errBox(e.message); return retry(ctx.view, ctx.rerender); }
  if (!ctx.alive()) return;
  const g = r.goal; ctx.setTitle(g.name);
  const left = Math.max(0, g.target - g.saved);
  let perMonth = '';
  if (g.deadline && left > 0 && g.deadline >= S.st.today) { const mo = Math.max(1, Math.ceil((new Date(g.deadline) - new Date(S.st.today)) / (30.44 * 86400e3))); perMonth = `<p class="muted small">${icon('calendar', 13)} ${t('Muddatga ulgurish uchun oyiga taxminan {v}', { v: m(Math.ceil(left / mo), g.currency) })}</p>`; }
  // progress grafigi: yozuvlar bo‘yicha jamg‘arilgan summa
  const ent = [...r.entries].reverse(); let run = 0; const pts = ent.map(e => (run += e.kind === 'dep' ? e.amount : -e.amount));
  const W = 320, H = 110, mx = Math.max(g.target, ...pts, 1);
  const line = pts.length ? pts.map((v, i) => `${(pts.length === 1 ? W / 2 : (i / (pts.length - 1)) * W).toFixed(1)},${(H - 6 - (v / mx) * (H - 16)).toFixed(1)}`).join(' ') : '';
  ctx.view.innerHTML = `<section>
    <div class="card goal-h">${ring(g.pct, g.color, 96)}<div><span class="muted">${t('Jamg‘arilgan')}</span><strong>${m(g.saved, g.currency, { show: false })}</strong><span>${t('Maqsad')}: ${m(g.target, g.currency)}</span><span class="${left ? '' : 'ok'}">${left ? t('Yana kerak') + ': ' + m(left, g.currency) : '🎉 ' + t('Maqsadga erishildi')}</span>${g.deadline ? `<span>${icon('calendar', 13)} ${dateLong(g.deadline)}</span>` : ''}</div></div>
    ${perMonth}${g.note ? `<p class="note">${esc(g.note)}</p>` : ''}
    <div class="row2 gap"><button class="btn pri" data-k="dep">${icon('plus', 18)} ${t('Pul qo‘shish')}</button><button class="btn ghost" data-k="wd" ${g.saved ? '' : 'disabled'}>${icon('minus', 18)} ${t('Qaytarib olish')}</button></div>
    ${pts.length > 1 ? `<div class="card chart-c"><h4>${t('O‘sish grafigi')}</h4><svg class="chart" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><line x1="0" x2="${W}" y1="${(H - 6 - (g.target / mx) * (H - 16)).toFixed(1)}" y2="${(H - 6 - (g.target / mx) * (H - 16)).toFixed(1)}" class="ch-target"/><polyline points="${line}" fill="none" stroke="${g.color}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/></svg><div class="lg"><i style="background:${g.color}"></i>${t('Jamg‘arilgan')} <i class="tgt"></i>${t('Maqsad')}</div></div>` : ''}
    <div class="sec-h"><h3>${t('Tarix')}</h3><button class="lnk" data-act="edit">${icon('edit', 15)} ${t('Tahrirlash')}</button></div>
    ${r.entries.length ? `<div class="card list">${r.entries.map(e => { const a = accById(e.account_id); return `<div class="txr static"><span class="cic" style="--c:${e.kind === 'dep' ? '#22C55E' : '#F59E0B'}">${icon(e.kind === 'dep' ? 'plus' : 'minus', 18)}</span><span class="txr-m"><b>${e.kind === 'dep' ? t('Qo‘shildi') : t('Qaytarib olindi')}</b><small>${dateLong(e.date)} · ${esc(a?.name || '')}${e.note ? ' · ' + esc(e.note) : ''}</small></span><span class="txr-a ${e.kind === 'dep' ? 'in' : 'out'}">${m(e.kind === 'dep' ? e.amount : -e.amount, g.currency, { sign: true })}${a && a.currency !== g.currency ? `<small>${m(e.acc_amount, a.currency)}</small>` : ''}</span><button class="ib sm" data-del="${e.id}" aria-label="${t('O‘chirish')}">${icon('trash', 16)}</button></div>`; }).join('')}</div>` : empty('target', t('Hali yozuv yo‘q'), t('“Pul qo‘shish” bilan hisobingizdan maqsadga mablag‘ o‘tkazing.'))}
  </section>`;
  ctx.view.querySelectorAll('[data-k]').forEach(b => b.onclick = () => entrySheet(g, b.dataset.k, ctx));
  ctx.view.querySelector('[data-act=edit]').onclick = () => goalSheet(g, ctx);
  ctx.view.querySelectorAll('[data-del]').forEach(b => b.onclick = async () => { if (!(await confirmBox(t('Yozuvni o‘chirish'), t('Yozuv o‘chiriladi va hisob balansi qayta hisoblanadi.'), t('O‘chirish')))) return; busy(b, async () => { await call('goal/entry-del', { id: b.dataset.del }); await reload(); ctx.rerender(); }); });
}
function entrySheet(g, kind, ctx) {
  const accs = activeAccs(), def = accs.find(a => a.currency === g.currency) || accs[0];
  sheet(`${sheetHead(kind === 'dep' ? t('Maqsadga pul qo‘shish') : t('Maqsaddan qaytarib olish'), g.name)}<form class="form">
    ${field(t('Summa') + ` (${g.currency})`, moneyInput('amount', null, { big: true, autofocus: true }), kind === 'wd' ? t('Maqsadda: {v}', { v: money(g.saved, g.currency) }) : '')}
    ${field(kind === 'dep' ? t('Qaysi hisobdan') : t('Qaysi hisobga'), select('acc', accOptions(false), def?.id))}
    <p class="form-hint" data-hint></p>
    <div class="row2">${field(t('Sana'), textInput('date', S.st.today, { type: 'date' }))}${field(t('Izoh'), textInput('note', '', { max: 200 }))}</div>
    <button class="btn pri wide">${t('Tasdiqlash')}</button></form>`, (el, close) => {
    const f = el.querySelector('form'); bindMoney(f);
    const hint = () => { const a = accById(val(f, 'acc')); const h = el.querySelector('[data-hint]'); h.innerHTML = a && a.currency !== g.currency ? (convert(10000, g.currency, a.currency, S.st.rates) == null ? `${icon('alert', 14)} ${t('{a} → {b} kursi kiritilmagan.', { a: g.currency, b: a.currency })} <a href="#/rates">${t('Kurs kiritish')}</a>` : `${icon('info', 14)} ${t('Hisob valyutasi boshqa — kurs bo‘yicha hisoblanadi')}`) : ''; };
    hint(); f.addEventListener('change', hint);
    f.addEventListener('submit', e => { e.preventDefault(); const amount = readMoney(f, 'amount'); if (!amount) return toast(t('Summani kiriting'), 'err');
      busy(f.querySelector('.btn.pri'), async () => { await call('goal/entry', { goal_id: g.id, kind, amount, account_id: val(f, 'acc'), date: val(f, 'date'), note: val(f, 'note') }); toast(t('Saqlandi'), 'ok'); close(); await reload(); ctx.rerender(); }); });
  });
}

// ================= PROFIL / KO‘PROQ
export async function morePage(ctx) {
  ctx.setTitle(t('Profil'), false);
  const p = P(), n = S.st.unread || 0, dueRec = S.st.recurring.filter(r => r.due).length, openDebts = S.st.debts.filter(d => d.status === 'open').length;
  const item = (h, ic, l, extra = '') => `<a href="${h}" class="mi">${icon(ic, 21)}<span>${t(l)}</span>${extra}${icon('right', 17)}</a>`;
  ctx.view.innerHTML = `<section>
    <div class="card prof"><span class="av">${esc((p.name || tgName() || 'O').slice(0, 1).toUpperCase())}</span><div><b>${esc(p.name || tgName())}</b><small>${t('Asosiy valyuta')}: ${p.base_cur} · ${t('Oy boshi')}: ${p.month_start}</small></div><a class="ib" href="#/settings" aria-label="${t('Sozlamalar')}">${icon('gear', 20)}</a></div>
    <div class="card menu">${item('#/accounts', 'wallet', 'Hisoblar', `<em>${S.st.accounts.filter(a => !a.archived).length}</em>`)}${item('#/stats', 'chart', 'Statistika va hisobotlar')}${item('#/debts', 'hand', 'Qarzlar', openDebts ? `<em>${openDebts}</em>` : '')}${item('#/recurring', 'repeat', 'Takroriy to‘lovlar', dueRec ? `<em class="hot">${dueRec}</em>` : '')}</div>
    <div class="card menu">${item('#/categories', 'tag', 'Kategoriyalar')}${item('#/rates', 'globe', 'Valyuta kurslari')}${item('#/notifs', 'bell', 'Bildirishnomalar', n ? `<em class="hot">${n}</em>` : '')}${item('#/settings', 'gear', 'Sozlamalar')}${item('#/privacy', 'shield', 'Maxfiylik siyosati')}</div>
    <a class="btn ghost wide" href="../">${icon('home', 18)} ${t('Olam bosh sahifasi')}</a>
    <p class="muted small center">Olam Finance · ${t('barcha funksiyalar bepul')}</p></section>`;
}

// ================= HISOBLAR
export async function accountsPage(ctx) {
  ctx.setTitle(t('Hisoblar'));
  const all = S.st.accounts, act = all.filter(a => !a.archived), arc = all.filter(a => a.archived), b = base(), tot = sumIn(act.map(a => ({ v: a.balance, cur: a.currency })), b, S.st.rates);
  const card = a => `<a class="card acc" href="#/account/${a.id}">${accChip(a, 44)}<div><b>${esc(a.name)}</b><small>${t(ACC_TYPE[a.type])} · ${a.currency}</small></div><strong class="${a.balance < 0 ? 'neg' : ''}">${m(a.balance, a.currency)}</strong></a>`;
  ctx.view.innerHTML = `<section>
    <div class="balance sm"><span>${t('Hisoblardagi jami')}</span><strong>${m(tot.total, b)}</strong>${Object.keys(tot.missing).length ? `<p class="miss">${icon('info', 14)} ${t('Kurs kiritilmagan, qo‘shilmadi:')} ${Object.entries(tot.missing).map(([c, v]) => m(v, c)).join(', ')} · <a href="#/rates">${t('Kurs kiritish')}</a></p>` : ''}</div>
    <div class="row2 gap"><button class="btn pri" data-act="add">${icon('plus', 18)} ${t('Yangi hisob')}</button><button class="btn ghost" data-new="transfer" ${act.length < 2 ? 'disabled' : ''}>${icon('swap', 18)} ${t('O‘tkazma')}</button></div>
    <div class="accs">${act.map(card).join('')}</div>
    ${arc.length ? `<div class="sec-h"><h3>${t('Arxiv')}</h3></div><div class="accs dim">${arc.map(card).join('')}</div>` : ''}</section>`;
  ctx.view.querySelector('[data-act=add]').onclick = () => accSheet(null, ctx);
}
function accSheet(a, ctx) {
  sheet(`${sheetHead(a ? t('Hisobni tahrirlash') : t('Yangi hisob'))}<form class="form">
    ${field(t('Nomi'), textInput('name', a?.name, { max: 40, ph: t('Masalan: Humo karta'), attr: a ? '' : ' autofocus' }))}
    <div class="fld"><span>${t('Turi')}</span>${seg('type', Object.entries(ACC_TYPE).map(([k, v]) => [k, t(v)]), a?.type || 'card')}</div>
    ${field(t('Boshlang‘ich balans'), `<div class="row2">${moneyInput('initial', a?.initial ?? null)}${curSelect('cur', a?.currency || base())}</div>`, a ? t('Hozirgi balans = boshlang‘ich balans + barcha operatsiyalar. Hozirgi: {v}', { v: money(a.balance, a.currency) }) : t('Hisob ochilgan paytdagi summa. Manfiy (karta qarzi) uchun − belgisini qo‘ying.'))}
    <label class="chk"><input type="checkbox" name="neg" ${a?.initial < 0 ? 'checked' : ''}> ${t('Manfiy balans (qarz)')}</label>
    <div class="fld"><span>${t('Rang')}</span>${colorPicker('color', a?.color || '#A98BFF')}</div>
    <button class="btn pri wide">${t('Saqlash')}</button></form>`, (el, close) => {
    const f = el.querySelector('form'); bindMoney(f); bindSeg(f); bindPick(f);
    f.querySelector('[name=initial]').value = a ? toInput(Math.abs(a.initial)) : '';
    f.addEventListener('submit', e => { e.preventDefault(); if (!val(f, 'name').trim()) return toast(t('Hisob nomini kiriting'), 'err');
      const raw = val(f, 'initial').trim(); let initial = raw ? readMoney(f, 'initial') : 0; if (initial == null) return toast(t('Balansni to‘g‘ri kiriting'), 'err'); if (f.neg.checked) initial = -initial;
      busy(f.querySelector('.btn.pri'), async () => { await call('acc/save', { id: a?.id, name: val(f, 'name'), type: segVal(f, 'type'), currency: val(f, 'cur'), initial, color: picked(f, 'color') }); toast(t('Saqlandi'), 'ok'); close(); await reload(); ctx.rerender(); }); });
  });
}
const SRC = { tx: { income: 'Daromad', expense: 'Xarajat', transfer: 'O‘tkazma' }, goal: { dep: 'Jamg‘armaga', wd: 'Jamg‘armadan' }, debt: { lent: 'Qarz berildi', borrowed: 'Qarz olindi' }, pay: { lent: 'Qarz qaytarildi', borrowed: 'Qarz to‘landi' } };
export async function accountPage(ctx) {
  const id = ctx.args[0]; ctx.view.innerHTML = loading();
  let r; try { r = await call('acc/history', null, { id, limit: 300 }); } catch (e) { ctx.view.innerHTML = errBox(e.message); return retry(ctx.view, ctx.rerender); }
  if (!ctx.alive()) return;
  const a = r.account; ctx.setTitle(a.name);
  ctx.view.innerHTML = `<section>
    <div class="balance sm acc-h">${accChip(a, 46)}<span>${t(ACC_TYPE[a.type])} · ${a.currency}${a.archived ? ' · ' + t('arxivda') : ''}</span><strong class="${a.balance < 0 ? 'neg' : ''}">${m(a.balance, a.currency)}</strong><small class="muted">${t('Boshlang‘ich')}: ${m(a.initial, a.currency)}</small></div>
    ${a.archived ? '' : `<div class="quick"><button data-q="income">${icon('plus', 20)}<span>${t('Daromad')}</span></button><button data-q="expense">${icon('minus', 20)}<span>${t('Xarajat')}</span></button><button data-q="transfer">${icon('swap', 20)}<span>${t('O‘tkazma')}</span></button></div>`}
    <div class="sec-h"><h3>${t('Hisob tarixi')}</h3></div>
    ${r.items.length ? `<div class="card list">${r.items.map(x => { const c = x.src === 'tx' && x.kind !== 'transfer' ? catById(x.ref) : null; const title = c ? t(c.name) : t(SRC[x.src]?.[x.kind] || ''); const sub = (x.src === 'debt' || x.src === 'pay') ? esc(x.note) : x.src === 'goal' ? esc(S.st.goals.find(g => g.id === x.ref)?.name || '') : esc(x.note || ''); const go = x.src === 'tx' ? `data-tx="${x.id}"` : x.src === 'goal' ? `data-go="#/goal/${x.ref}"` : `data-go="#/debt/${x.ref}"`; return `<button class="txr" ${go}>${c ? catChip(c) : `<span class="cic" style="--c:#A98BFF">${icon(x.src === 'tx' ? 'swap' : x.src === 'goal' ? 'target' : 'hand', 19)}</span>`}<span class="txr-m"><b>${esc(title)}</b><small>${dateLong(x.date)}${sub ? ' · ' + sub : ''}</small></span><span class="txr-a ${x.delta >= 0 ? 'in' : 'out'}">${m(x.delta, a.currency, { sign: true })}</span></button>`; }).join('')}</div>${r.items.length >= 300 ? `<p class="muted small center">${t('Oxirgi 300 ta harakat ko‘rsatildi')}</p>` : ''}` : empty('list', t('Bu hisobda harakat yo‘q'), t('Operatsiyalar shu yerda ko‘rinadi.'))}
    <div class="row2 gap mt"><button class="btn ghost" data-act="edit">${icon('edit', 17)} ${t('Tahrirlash')}</button><button class="btn ghost" data-act="arc">${icon('file', 17)} ${a.archived ? t('Arxivdan chiqarish') : t('Arxivlash')}</button></div>
    <button class="btn danger ghost wide" data-act="del">${icon('trash', 17)} ${t('Hisobni o‘chirish')}</button></section>`;
  ctx.view.querySelectorAll('[data-q]').forEach(b => b.onclick = () => openTx(null, b.dataset.q, { account_id: a.id }));
  ctx.view.querySelector('[data-act=edit]').onclick = () => accSheet(a, ctx);
  ctx.view.querySelector('[data-act=arc]').onclick = e => busy(e.currentTarget, async () => { await call('acc/archive', { id: a.id, archived: !a.archived }); toast(a.archived ? t('Hisob faollashtirildi') : t('Hisob arxivlandi'), 'ok'); await reload(); ctx.rerender(); });
  ctx.view.querySelector('[data-act=del]').onclick = async e => {
    if (!(await confirmBox(t('Hisobni o‘chirish'), t('Faqat harakatlari yo‘q hisobni o‘chirish mumkin. Tarixi bor hisobni arxivlang — ma’lumot yo‘qolmaydi.'), t('O‘chirish')))) return;
    busy(e.target.closest('button'), async () => { await call('acc/del', { id: a.id }); toast(t('O‘chirildi'), 'ok'); await reload(); location.hash = '#/accounts'; });
  };
}

// ================= QARZLAR
let dTab = 'lent';
export async function debtsPage(ctx) {
  ctx.setTitle(t('Qarzlar'));
  const list = S.st.debts.filter(d => d.dir === dTab), open = list.filter(d => d.status === 'open'), closed = list.filter(d => d.status !== 'open');
  const row = d => { const pct = d.amount ? Math.round(d.paid * 100 / d.amount) : 0, late = d.status === 'open' && d.due && d.due < S.st.today; return `<a class="card debt" href="#/debt/${d.id}"><span class="av sm">${esc(d.person.slice(0, 1).toUpperCase())}</span><div class="debt-m"><div class="brow-t"><b>${esc(d.person)}</b><strong>${m(d.left, d.currency)}</strong></div>${bar(pct, d.status === 'open' ? '' : 'ok')}<small>${d.status === 'open' ? `${t('Jami')} ${m(d.amount, d.currency)} · ${t('to‘landi')} ${m(d.paid, d.currency)}${d.due ? ` · <span class="${late ? 'neg' : ''}">${late ? t('muddati o‘tgan') : t('muddat')} ${dateShort(d.due)}</span>` : ''}` : `${icon('check', 12)} ${t('Yopilgan')} · ${m(d.amount, d.currency)}`}</small></div></a>`; };
  ctx.view.innerHTML = `<section>
    ${seg('dir', [['lent', t('Men qarz berdim')], ['borrowed', t('Men qarz oldim')]], dTab)}
    <div class="balance sm"><span>${dTab === 'lent' ? t('Sizga qaytarilishi kerak') : t('Siz qaytarishingiz kerak')}</span><strong class="dsum">${curTotals(open.map(d => [d.left, d.currency]))}</strong><small class="muted">${t('{n} ta ochiq qarz', { n: open.length })}</small></div>
    <button class="btn pri wide" data-act="add">${icon('plus', 18)} ${dTab === 'lent' ? t('Qarz berdim') : t('Qarz oldim')}</button>
    ${open.length ? `<div class="debts">${open.map(row).join('')}</div>` : empty('hand', t('Ochiq qarz yo‘q'), dTab === 'lent' ? t('Kimgadir qarz bersangiz, shu yerga yozib qo‘ying — muddatida eslatamiz.') : t('Qarz olsangiz, yozib qo‘ying — qisman to‘lovlarni ham kuzatasiz.'))}
    ${closed.length ? `<div class="sec-h"><h3>${t('Yopilganlar')}</h3></div><div class="debts dim">${closed.map(row).join('')}</div>` : ''}</section>`;
  bindSeg(ctx.view, (n, v) => { dTab = v; ctx.rerender(); });
  ctx.view.querySelector('[data-act=add]').onclick = () => debtSheet(null, ctx);
}
function debtSheet(d, ctx) {
  const dir = d?.dir || dTab;
  sheet(`${sheetHead(d ? t('Qarzni tahrirlash') : dir === 'lent' ? t('Men qarz berdim') : t('Men qarz oldim'))}<form class="form">
    ${field(dir === 'lent' ? t('Kimga') : t('Kimdan'), textInput('person', d?.person, { max: 60, ph: t('Ism'), attr: d ? '' : ' autofocus' }))}
    ${field(t('Summa'), `<div class="row2">${moneyInput('amount', d?.amount)}${curSelect('cur', d?.currency || base())}</div>`)}
    <div class="row2">${field(t('Sana'), textInput('date', d?.date || S.st.today, { type: 'date' }))}${field(t('Qaytarish muddati'), textInput('due', d?.due, { type: 'date' }))}</div>
    ${field(t('Hisob (ixtiyoriy)'), select('acc', [['', t('Hisobga bog‘lamaslik')], ...accOptions(false, d?.account_id)], d?.account_id || ''), dir === 'lent' ? t('Tanlansa, summa shu hisobdan ayriladi; qaytarilganda qo‘shiladi.') : t('Tanlansa, summa shu hisobga qo‘shiladi; to‘laganingizda ayriladi.'))}
    ${field(t('Izoh'), textInput('note', d?.note, { max: 300 }))}
    <button class="btn pri wide">${t('Saqlash')}</button></form>`, (el, close) => {
    const f = el.querySelector('form'); bindMoney(f);
    f.addEventListener('submit', e => { e.preventDefault(); const amount = readMoney(f, 'amount'); if (!val(f, 'person').trim()) return toast(t('Shaxs ismini kiriting'), 'err'); if (!amount) return toast(t('Summani kiriting'), 'err');
      busy(f.querySelector('.btn.pri'), async () => { const r = await call('debt/save', { id: d?.id, dir, person: val(f, 'person'), amount, currency: val(f, 'cur'), date: val(f, 'date'), due: val(f, 'due'), account_id: val(f, 'acc'), note: val(f, 'note') }); toast(t('Saqlandi'), 'ok'); close(); await reload(); if (!d) location.hash = '#/debt/' + r.id; else ctx.rerender(); }); });
  });
}
export async function debtPage(ctx) {
  const id = ctx.args[0]; ctx.view.innerHTML = loading();
  let r; try { r = await call('debt/get', null, { id }); } catch (e) { ctx.view.innerHTML = errBox(e.message); return retry(ctx.view, ctx.rerender); }
  if (!ctx.alive()) return;
  const d = r.debt; ctx.setTitle(d.person);
  const pct = d.amount ? Math.round(d.paid * 100 / d.amount) : 0, acc = accById(d.account_id), late = d.status === 'open' && d.due && d.due < S.st.today;
  ctx.view.innerHTML = `<section>
    <div class="card debt-h"><span class="tag ${d.dir}">${d.dir === 'lent' ? t('Men qarz berdim') : t('Men qarz oldim')}</span>${ring(pct, d.status === 'open' ? '#A98BFF' : '#22C55E', 92)}<div><span class="muted">${t('Qolgan')}</span><strong>${m(d.left, d.currency)}</strong><span>${t('Jami')}: ${m(d.amount, d.currency)} · ${t('To‘langan')}: ${m(d.paid, d.currency)}</span><span>${icon('calendar', 13)} ${dateLong(d.date)}${d.due ? ` → <b class="${late ? 'neg' : ''}">${dateLong(d.due)}</b>` : ''}</span>${acc ? `<span>${icon('wallet', 13)} ${esc(acc.name)}</span>` : ''}<span class="st ${d.status}">${d.status === 'open' ? (late ? t('Muddati o‘tgan') : t('Ochiq')) : t('Yopilgan')}</span></div></div>
    ${d.note ? `<p class="note">${esc(d.note)}</p>` : ''}
    ${d.status === 'open' ? `<div class="row2 gap"><button class="btn pri" data-act="pay">${icon('plus', 18)} ${d.dir === 'lent' ? t('Qaytarildi') : t('To‘ladim')}</button><button class="btn ghost" data-act="full">${icon('check', 18)} ${t('To‘liq yopish')}</button></div>` : ''}
    <div class="sec-h"><h3>${t('To‘lovlar tarixi')}</h3><button class="lnk" data-act="edit">${icon('edit', 15)} ${t('Tahrirlash')}</button></div>
    ${r.payments.length ? `<div class="card list">${r.payments.map(p => { const a = accById(p.account_id); return `<div class="txr static"><span class="cic" style="--c:#22C55E">${icon('check', 18)}</span><span class="txr-m"><b>${m(p.amount, d.currency)}</b><small>${dateLong(p.date)}${a ? ' · ' + esc(a.name) : ''}${p.note ? ' · ' + esc(p.note) : ''}</small></span><button class="ib sm" data-del="${p.id}" aria-label="${t('O‘chirish')}">${icon('trash', 16)}</button></div>`; }).join('')}</div>` : `<p class="muted small">${t('Hali to‘lov yo‘q. Qisman to‘lovlarni ham alohida yozishingiz mumkin.')}</p>`}
    <button class="btn danger ghost wide mt" data-act="del">${icon('trash', 17)} ${t('Qarzni o‘chirish')}</button></section>`;
  const pay = full => sheet(`${sheetHead(d.dir === 'lent' ? t('Qarz qaytarildi') : t('Qarz to‘landi'), d.person)}<form class="form">
      ${field(t('Summa') + ` (${d.currency})`, moneyInput('amount', full ? d.left : null, { big: true, autofocus: !full }), t('Qolgan: {v}', { v: money(d.left, d.currency) }))}
      ${field(t('Hisob (ixtiyoriy)'), select('acc', [['', t('Hisobga bog‘lamaslik')], ...accOptions(false)], d.account_id || ''), d.dir === 'lent' ? t('Qaytgan pul shu hisobga qo‘shiladi') : t('To‘lov shu hisobdan ayriladi'))}
      <div class="row2">${field(t('Sana'), textInput('date', S.st.today, { type: 'date' }))}${field(t('Izoh'), textInput('note', '', { max: 200 }))}</div>
      <button class="btn pri wide">${t('Saqlash')}</button></form>`, (el, close) => {
    const f = el.querySelector('form'); bindMoney(f);
    f.addEventListener('submit', e => { e.preventDefault(); const amount = readMoney(f, 'amount'); if (!amount) return toast(t('Summani kiriting'), 'err');
      busy(f.querySelector('.btn.pri'), async () => { const x = await call('debt/pay', { debt_id: d.id, amount, account_id: val(f, 'acc'), date: val(f, 'date'), note: val(f, 'note') }); toast(x.debt.status === 'closed' ? t('Qarz to‘liq yopildi') : t('To‘lov yozildi'), 'ok'); close(); await reload(); ctx.rerender(); }); });
  });
  ctx.view.querySelector('[data-act=pay]')?.addEventListener('click', () => pay(false));
  ctx.view.querySelector('[data-act=full]')?.addEventListener('click', () => pay(true));
  ctx.view.querySelector('[data-act=edit]').onclick = () => debtSheet(d, ctx);
  ctx.view.querySelectorAll('[data-del]').forEach(b => b.onclick = async () => { if (!(await confirmBox(t('To‘lovni o‘chirish'), t('To‘lov o‘chiriladi, qarz qoldig‘i qayta hisoblanadi.'), t('O‘chirish')))) return; busy(b, async () => { await call('debt/pay-del', { id: b.dataset.del }); await reload(); ctx.rerender(); }); });
  ctx.view.querySelector('[data-act=del]').onclick = async e => { if (!(await confirmBox(t('Qarzni o‘chirish'), t('Qarz va uning barcha to‘lovlari o‘chiriladi. Bog‘langan hisob balansi qayta hisoblanadi.'), t('O‘chirish')))) return; busy(e.target.closest('button'), async () => { await call('debt/del', { id: d.id }); await reload(); location.hash = '#/debts'; }); };
}

// ================= STATISTIKA
const SP = { kind: 'month', anchor: null, from: '', to: '', acc: '', cat: '' };
function spRange() {
  const p = P(), a = SP.anchor || S.st.today;
  if (SP.kind === 'custom') return [SP.from || S.st.today, SP.to || S.st.today];
  return rangeOf(SP.kind, a, p.month_start);
}
function spShift(n) {
  const [f, to] = spRange(), a = SP.anchor || S.st.today;
  SP.anchor = SP.kind === 'day' ? addDays(a, n) : SP.kind === 'week' ? addDays(a, 7 * n) : SP.kind === 'year' ? addMonths(a, 12 * n) : n < 0 ? addDays(f, -1) : addDays(to, 1);
}
export async function statsPage(ctx) {
  ctx.setTitle(t('Statistika'));
  const [from, to] = spRange(), b = base();
  ctx.view.innerHTML = `<section>
    ${seg('k', [['day', t('Kun')], ['week', t('Hafta')], ['month', t('Oy')], ['year', t('Yil')], ['custom', t('Oraliq')]], SP.kind)}
    ${SP.kind === 'custom' ? `<div class="row2">${field(t('Dan'), textInput('from', from, { type: 'date' }))}${field(t('Gacha'), textInput('to', to, { type: 'date' }))}</div>` : `<div class="pnav"><button class="ib" data-sh="-1" aria-label="${t('Oldingi')}">${icon('left', 20)}</button><div><b>${SP.kind === 'month' && from.slice(8) === '01' ? monthTitle(from.slice(0, 7)) : SP.kind === 'year' ? from.slice(0, 4) : from === to ? dateLong(from) : `${dateShort(from)} — ${dateShort(to)}`}</b><small>${SP.kind === 'year' ? t('yil') : SP.kind === 'month' && from.slice(8) === '01' ? `${dateShort(from)} — ${dateShort(to)}` : from === to ? weekday(from) : dateLong(to).replace(/^.*, /, '')}</small></div><button class="ib" data-sh="1" aria-label="${t('Keyingi')}">${icon('right', 20)}</button></div>`}
    <div class="row2">${select('acc', [['', t('Barcha hisoblar')], ...S.st.accounts.map(a => [a.id, a.name])], SP.acc)}${select('cat', [['', t('Barcha kategoriyalar')], ...cats('expense').map(c => [c.id, '− ' + t(c.name)]), ...cats('income').map(c => [c.id, '+ ' + t(c.name)])], SP.cat)}</div>
    <div id="sbody">${loading()}</div></section>`;
  bindSeg(ctx.view, (n, v) => { SP.kind = v; SP.anchor = null; if (v === 'custom' && !SP.from) { const r = rangeOf('month', S.st.today, P().month_start); SP.from = r[0]; SP.to = r[1]; } ctx.rerender(); });
  ctx.view.querySelectorAll('[data-sh]').forEach(x => x.onclick = () => { spShift(+x.dataset.sh); haptic(); ctx.rerender(); });
  ctx.view.querySelectorAll('select[name=acc], select[name=cat], input[type=date]').forEach(x => x.addEventListener('change', () => { if (x.name === 'acc') SP.acc = x.value; else if (x.name === 'cat') SP.cat = x.value; else { SP[x.name] = x.value; if (SP.from && SP.to && SP.to < SP.from) return toast(t('Sana oralig‘i noto‘g‘ri'), 'err'); } ctx.rerender(); }));
  const box = ctx.view.querySelector('#sbody');
  let s; try { s = await call('stats', null, { from, to, acc: SP.acc, cat: SP.cat }); } catch (e) { box.innerHTML = errBox(e.message); return retry(box, ctx.rerender); }
  if (!ctx.alive()) return;
  const cmp = (cur, prev, good) => { const p = pctTxt(cur, prev); if (!p) return `<small class="muted">${t('oldingi davr')}: ${m(prev, b)}</small>`; const up = cur > prev; return `<small class="${(up === good) ? 'ok' : 'neg'}">${up ? '↑' : '↓'} ${p} <span class="muted">${t('oldingi davrga nisbatan')}</span></small>`; };
  const ex = s.categories.filter(c => c.type === 'expense'), inc = s.categories.filter(c => c.type === 'income');
  const parts = (list, tot) => list.slice(0, 7).map(c => { const cc = catById(c.category_id); return { v: c.sum, color: cc?.color || '#9CA3AF', label: `${t(cc?.name || 'Boshqa')}: ${money(c.sum, b)}` }; }).concat(list.length > 7 ? [{ v: list.slice(7).reduce((a, c) => a + c.sum, 0), color: '#6B7280', label: t('Boshqalar') }] : []);
  const catList = (list, tot) => list.map(c => { const cc = catById(c.category_id), pct = tot ? Math.round(c.sum * 1000 / tot) / 10 : 0; return `<div class="crow">${catChip(cc, 36)}<div class="crow-m"><div class="brow-t"><b>${esc(t(cc?.name || 'Boshqa'))}</b><strong>${m(c.sum, b)}</strong></div><div class="pbar"><i style="width:${pct}%;background:${cc?.color || '#9CA3AF'}"></i></div><small>${pct}% · ${t('{n} ta operatsiya', { n: c.n })}</small></div></div>`; }).join('');
  const uc = Object.entries(s.unconv);
  box.innerHTML = `
    <div class="kpis"><div class="kpi in"><span>${icon('up', 15)} ${t('Daromad')}</span><b>${m(s.income, b)}</b>${cmp(s.income, s.prev.income, true)}</div><div class="kpi out"><span>${icon('dn', 15)} ${t('Xarajat')}</span><b>${m(s.expense, b)}</b>${cmp(s.expense, s.prev.expense, false)}</div>
    <div class="kpi wide ${s.net < 0 ? 'neg' : ''}"><span>${t('Sof pul oqimi')} <small>${t('(daromad − xarajat)')}</small></span><b>${m(s.net, b, { sign: s.net !== 0 })}</b>${cmp(s.net, s.prev.net, true)}</div></div>
    ${uc.length ? `<p class="miss">${icon('info', 14)} ${t('Kurs yo‘qligi sababli jamiga qo‘shilmadi:')} ${uc.map(([c, v]) => `${v.income ? '+' + m(v.income, c) : ''} ${v.expense ? '−' + m(v.expense, c) : ''}`).join(', ')} · <a href="#/rates">${t('Kurs kiritish')}</a></p>` : ''}
    ${s.prev.unconv ? `<p class="miss">${icon('info', 14)} ${t('Oldingi davrning bir qismi kurssiz — taqqoslash to‘liq emas.')}</p>` : ''}
    ${s.count ? `
    <div class="card chart-c"><div class="ch-h"><h4>${t('Daromad va xarajat')}</h4><span class="lg"><i class="in"></i>${t('Daromad')}<i class="out"></i>${t('Xarajat')}</span></div>${bars(s.series.map(x => ({ ...x, label: lbl(x.k, s.group) })), b, { labels: 6 })}<p class="muted small">${t('Kunlik o‘rtacha xarajat')}: <b>${m(s.avg_day_expense, b)}</b></p></div>
    ${ex.length ? `<div class="card"><h4>${t('Xarajatlar kategoriyalar bo‘yicha')}</h4><div class="dn-wrap">${donut(parts(ex, s.expense), S.hide ? '•••' : money(s.expense, b).replace(/,\d\d/, ''), t('xarajat'))}<div class="dn-lg">${parts(ex).map(p => `<span><i style="background:${p.color}"></i>${esc(p.label.split(':')[0])}</span>`).join('')}</div></div>${catList(ex, s.expense)}</div>` : ''}
    ${s.top.length ? `<div class="card"><h4>${t('Eng katta xarajatlar')}</h4><ol class="toplist">${s.top.map(c => { const cc = catById(c.category_id); return `<li>${catChip(cc, 30)}<span>${esc(t(cc?.name || 'Boshqa'))}</span><b>${m(c.sum, b)}</b></li>`; }).join('')}</ol></div>` : ''}
    ${inc.length ? `<div class="card"><h4>${t('Daromad manbalari')}</h4>${catList(inc, s.income)}</div>` : ''}` : empty('chart', t('Bu davrda operatsiya yo‘q'), t('Boshqa davrni tanlang yoki operatsiya qo‘shing.'))}
    <div class="card exp"><div><b>${icon('file', 18)} ${t('Hisobot yuklab olish')}</b><small>${t('Tanlangan davr va filtrlar bo‘yicha haqiqiy PDF yoki Excel fayl')}</small></div><button class="btn pri" data-act="export">${icon('download', 18)} PDF / Excel</button></div>`;
  box.querySelector('[data-act=export]').onclick = () => exportMenu({ from, to, acc: SP.acc, cat: SP.cat, title: t('Moliyaviy hisobot') });
}

// ================= TAKRORIY
const FREQ = { day: 'Har kuni', week: 'Har hafta', month: 'Har oy', year: 'Har yil' }, FREQN = { day: 'kunda', week: 'haftada', month: 'oyda', year: 'yilda' };
const freqTxt = r => (r.every > 1 ? t('Har {n} {u}', { n: r.every, u: t(FREQN[r.freq]) }) : t(FREQ[r.freq]));
const PRESETS = [['Ijara', 'expense', 'home', 'house'], ['Internet', 'expense', 'net', 'wifi'], ['Telefon', 'expense', 'net', 'phone'], ['Obuna', 'expense', 'fun', 'film'], ['Kredit', 'expense', 'other', 'bank'], ['Maosh', 'income', 'salary', 'briefcase']];
export async function recurringPage(ctx) {
  ctx.setTitle(t('Takroriy to‘lovlar'));
  const rs = S.st.recurring, due = rs.filter(r => r.due), rest = rs.filter(r => !r.due);
  const row = r => { const c = catById(r.category_id), a = accById(r.account_id); return `<div class="card rec ${r.active ? '' : 'dim'}">${catChip(c, 42)}<div class="rec-m"><div class="brow-t"><b>${esc(r.title)}</b><strong class="${r.type === 'income' ? 'in' : 'out'}">${m(r.type === 'income' ? r.amount : -r.amount, r.currency, { sign: true })}</strong></div><small>${freqTxt(r)} · ${esc(a?.name || '—')} · ${r.auto ? `<span class="tag auto">${t('Avtomatik')}</span>` : `<span class="tag">${t('Tasdiqlash bilan')}</span>`}</small><small>${r.active ? `${t('Keyingisi')}: <b>${dateLong(r.next)}</b>` : r.ended ? t('Tugagan') : t('To‘xtatilgan')}${r.end ? ` · ${t('tugashi')} ${dateShort(r.end)}` : ''}</small>
    <div class="rec-a">${r.due ? `<button class="btn pri sm" data-c="${r.id}">${icon('check', 15)} ${t('Tasdiqlash')}</button><button class="btn ghost sm" data-s="${r.id}">${t('O‘tkazib yuborish')}</button>` : ''}<button class="btn ghost sm" data-e="${r.id}">${icon('edit', 15)}</button></div></div></div>`; };
  ctx.view.innerHTML = `<section>
    <p class="muted small">${icon('shield', 13)} ${t('Takroriy operatsiyalar jimgina yozilmaydi: “Tasdiqlash bilan” rejimida har safar siz tasdiqlaysiz. “Avtomatik” rejimni faqat o‘zingiz yoqasiz. Bir sana ikki marta yozilmaydi.')}</p>
    ${due.length ? `<div class="sec-h"><h3>${t('Tasdiqlash kutilmoqda')}</h3></div>${due.map(row).join('')}` : ''}
    <button class="btn pri wide" data-act="add">${icon('plus', 18)} ${t('Takroriy to‘lov qo‘shish')}</button>
    ${rest.length ? `<div class="sec-h"><h3>${t('Barchasi')}</h3></div>${rest.map(row).join('')}` : !due.length ? empty('repeat', t('Takroriy to‘lov yo‘q'), t('Ijara, internet, telefon, obuna, kredit yoki maosh — vaqti kelganda eslatamiz.')) : ''}</section>`;
  ctx.view.querySelector('[data-act=add]').onclick = () => recSheet(null, ctx);
  ctx.view.querySelectorAll('[data-e]').forEach(b => b.onclick = () => recSheet(rs.find(r => r.id === b.dataset.e), ctx));
  ctx.view.querySelectorAll('[data-c]').forEach(b => b.onclick = () => busy(b, async () => { const r = await call('rec/confirm', { id: b.dataset.c }); toast(t('Operatsiya yozildi'), 'ok'); alerts(r.alerts); await reload(); ctx.rerender(); }));
  ctx.view.querySelectorAll('[data-s]').forEach(b => b.onclick = () => busy(b, async () => { await call('rec/skip', { id: b.dataset.s }); toast(t('Bu safar o‘tkazib yuborildi'), 'ok'); await reload(); ctx.rerender(); }));
}
function recSheet(r, ctx) {
  let ty = r?.type || 'expense';
  sheet(`${sheetHead(r ? t('Takroriy to‘lovni tahrirlash') : t('Yangi takroriy to‘lov'))}<form class="form">
    ${r ? '' : `<div class="presets">${PRESETS.map(([n, , , ic]) => `<button type="button" data-p="${n}">${icon(ic, 16)} ${t(n)}</button>`).join('')}</div>`}
    ${seg('ty', [['expense', t('Xarajat')], ['income', t('Daromad')]], ty)}
    ${field(t('Nomi'), textInput('title', r?.title, { max: 48, ph: t('Masalan: Ijara') }))}
    ${field(t('Summa'), `<div class="row2">${moneyInput('amount', r?.amount)}${curSelect('cur', r?.currency || base())}</div>`)}
    <div class="row2">${field(t('Hisob'), select('acc', accOptions(false, r?.account_id), r?.account_id || activeAccs()[0]?.id))}${field(t('Kategoriya'), '<div class="sel"><select class="inp" name="cat"></select></div>')}</div>
    <div class="row2">${field(t('Davriylik'), select('freq', Object.entries(FREQ).map(([k, v]) => [k, t(v)]), r?.freq || 'month'))}${field(t('Har nechtada'), select('every', Array.from({ length: 12 }, (_, i) => [i + 1, String(i + 1)]), r?.every || 1))}</div>
    <div class="row2">${field(t('Boshlanish'), textInput('start', r?.start || S.st.today, { type: 'date' }))}${field(t('Tugash (ixtiyoriy)'), textInput('end', r?.end, { type: 'date' }))}</div>
    <div class="fld"><span>${t('Rejim')}</span>${seg('auto', [['0', t('Tasdiqlash bilan')], ['1', t('Avtomatik')]], r?.auto ? '1' : '0')}<small data-ah></small></div>
    ${r ? `<label class="chk"><input type="checkbox" name="active" ${r.active ? 'checked' : ''}> ${t('Faol')}</label>` : ''}
    <div class="sh-actions">${r ? `<button type="button" class="btn danger ghost" data-act="del">${icon('trash', 18)}</button>` : ''}<button class="btn pri grow">${t('Saqlash')}</button></div></form>`, (el, close) => {
    const f = el.querySelector('form'); bindMoney(f);
    const fillCats = (code) => { const list = cats(ty), cur = code ? list.find(c => c.code === code)?.id : f.cat.value || r?.category_id; f.cat.innerHTML = list.map(c => `<option value="${c.id}" ${c.id === cur ? 'selected' : ''}>${esc(t(c.name))}</option>`).join(''); };
    const ah = () => { el.querySelector('[data-ah]').textContent = segVal(f, 'auto') === '1' ? t('Sana kelganda operatsiya o‘zi yoziladi va sizga xabar beriladi.') : t('Sana kelganda eslatamiz — siz tasdiqlaganingizdan keyin yoziladi.'); };
    fillCats(); ah();
    bindSeg(f, (n, v) => { if (n === 'ty') { ty = v; fillCats(); } if (n === 'auto') ah(); });
    el.querySelector('.presets')?.addEventListener('click', e => { const b = e.target.closest('[data-p]'); if (!b) return; const p = PRESETS.find(x => x[0] === b.dataset.p); ty = p[1]; f.querySelectorAll('[data-seg=ty] button').forEach(x => x.classList.toggle('on', x.dataset.v === ty)); f.title.value = t(p[0]); fillCats(p[2]); haptic(); f.amount.focus(); });
    el.querySelector('[data-act=del]')?.addEventListener('click', async e => { if (!(await confirmBox(t('Takroriy to‘lovni o‘chirish'), t('Jadval o‘chiriladi. Avval yozilgan operatsiyalar saqlanib qoladi.'), t('O‘chirish')))) return; busy(e.target.closest('button'), async () => { await call('rec/del', { id: r.id }); close(); await reload(); ctx.rerender(); }); });
    f.addEventListener('submit', e => { e.preventDefault(); const amount = readMoney(f, 'amount'); if (!f.title.value.trim()) return toast(t('Nomini kiriting'), 'err'); if (!amount) return toast(t('Summani kiriting'), 'err');
      busy(f.querySelector('.btn.pri'), async () => { const x = await call('rec/save', { id: r?.id, type: ty, title: f.title.value, amount, currency: val(f, 'cur'), account_id: val(f, 'acc'), category_id: val(f, 'cat'), freq: val(f, 'freq'), every: Number(val(f, 'every')), start: val(f, 'start'), end: val(f, 'end'), auto: segVal(f, 'auto') === '1', active: r ? f.active.checked : true }); toast(x.made ? t('Saqlandi · {n} ta operatsiya yozildi', { n: x.made }) : t('Saqlandi'), 'ok'); close(); await reload(); ctx.rerender(); }); });
  }, { tall: true });
}

// ================= KATEGORIYALAR
let cTab = 'expense';
export async function categoriesPage(ctx) {
  ctx.setTitle(t('Kategoriyalar'));
  const list = cats(cTab);
  ctx.view.innerHTML = `<section>${seg('k', [['expense', t('Xarajat')], ['income', t('Daromad')]], cTab)}
    <div class="card list">${list.map(c => `<button class="txr" data-c="${c.id}">${catChip(c)}<span class="txr-m"><b>${esc(t(c.name))}</b>${c.code === 'other' ? `<small>${t('Asosiy — o‘chirilmaydi')}</small>` : ''}</span>${icon('edit', 17)}</button>`).join('')}</div>
    <button class="btn pri wide" data-act="add">${icon('plus', 18)} ${t('Yangi kategoriya')}</button></section>`;
  bindSeg(ctx.view, (n, v) => { cTab = v; ctx.rerender(); });
  ctx.view.querySelector('[data-act=add]').onclick = () => catSheet(null, ctx);
  ctx.view.querySelectorAll('[data-c]').forEach(b => b.onclick = () => catSheet(list.find(c => c.id === b.dataset.c), ctx));
}
function catSheet(c, ctx) {
  sheet(`${sheetHead(c ? t('Kategoriyani tahrirlash') : t('Yangi kategoriya'), t(cTab === 'expense' ? 'Xarajat' : 'Daromad'))}<form class="form">
    <div class="cat-prev">${catChip(c || { icon: 'cart', color: '#A98BFF' }, 56)}</div>
    ${field(t('Nomi'), textInput('name', c ? t(c.name) : '', { max: 32, attr: c ? '' : ' autofocus' }))}
    <div class="fld"><span>${t('Belgi')}</span>${iconPicker('icon', c?.icon || 'cart')}</div>
    <div class="fld"><span>${t('Rang')}</span>${colorPicker('color', c?.color || '#A98BFF')}</div>
    <div class="sh-actions">${c && c.code !== 'other' ? `<button type="button" class="btn danger ghost" data-act="del">${icon('trash', 18)}</button>` : ''}<button class="btn pri grow">${t('Saqlash')}</button></div></form>`, (el, close) => {
    const f = el.querySelector('form'); const prev = () => { el.querySelector('.cat-prev').innerHTML = catChip({ icon: picked(f, 'icon'), color: picked(f, 'color') }, 56); };
    bindPick(f, prev);
    el.querySelector('[data-act=del]')?.addEventListener('click', async e => { if (!(await confirmBox(t('Kategoriyani o‘chirish'), t('Bu kategoriyadagi operatsiyalar “Boshqa” kategoriyasiga o‘tkaziladi, summalar o‘zgarmaydi.'), t('O‘chirish')))) return; busy(e.target.closest('button'), async () => { const r = await call('cat/del', { id: c.id }); toast(r.moved ? t('{n} ta operatsiya “Boshqa”ga o‘tdi', { n: r.moved }) : t('O‘chirildi'), 'ok'); close(); await reload(); ctx.rerender(); }); });
    f.addEventListener('submit', e => { e.preventDefault(); if (!val(f, 'name').trim()) return toast(t('Nomini kiriting'), 'err');
      busy(f.querySelector('.btn.pri'), async () => { await call('cat/save', { id: c?.id, kind: cTab, name: val(f, 'name'), icon: picked(f, 'icon'), color: picked(f, 'color') }); toast(t('Saqlandi'), 'ok'); close(); await reload(); ctx.rerender(); }); });
  });
}

// ================= KURSLAR
export async function ratesPage(ctx) {
  ctx.setTitle(t('Valyuta kurslari')); ctx.view.innerHTML = loading();
  let r; try { r = await call('rates'); } catch (e) { ctx.view.innerHTML = errBox(e.message); return retry(ctx.view, ctx.rerender); }
  if (!ctx.alive()) return;
  ctx.view.innerHTML = `<section>
    <p class="muted small">${icon('info', 13)} ${t('Kurslarni o‘zingiz kiritasiz (bank yoki ayirboshlash shoxobchasidagi kurs). Kurs bo‘lmasa, turli valyutalar hech qachon bir-biriga qo‘shilmaydi va alohida ko‘rsatiladi.')}</p>
    <div class="sec-h"><h3>${t('Amaldagi kurslar')}</h3></div>
    ${r.rates.length ? `<div class="card list">${r.rates.map(x => `<div class="txr static"><span class="cic" style="--c:#A98BFF">${icon('globe', 18)}</span><span class="txr-m"><b>1 ${x.from_cur} = ${rateStr(x.rate)} ${x.to_cur}</b><small>${dateLong(x.date)}</small></span><button class="btn ghost sm" data-up="${x.from_cur}-${x.to_cur}">${t('Yangilash')}</button></div>`).join('')}</div>` : empty('globe', t('Kurs kiritilmagan'), t('Masalan: 1 USD = 12 650 UZS. Teskari yo‘nalish avtomatik hisoblanadi.'))}
    <button class="btn pri wide" data-act="add">${icon('plus', 18)} ${t('Kurs kiritish')}</button>
    ${r.history.length ? `<div class="sec-h"><h3>${t('Kurslar tarixi')}</h3></div><div class="card list">${r.history.map(x => `<div class="txr static"><span class="txr-m"><b>1 ${x.from_cur} = ${rateStr(x.rate)} ${x.to_cur}</b><small>${dateLong(x.date)}</small></span><button class="ib sm" data-del="${x.id}" aria-label="${t('O‘chirish')}">${icon('trash', 16)}</button></div>`).join('')}</div>` : ''}</section>`;
  const add = (from = 'USD', to = base() === 'USD' ? 'UZS' : base()) => sheet(`${sheetHead(t('Kurs kiritish'))}<form class="form">
      <div class="row2">${field(t('1 birlik'), curSelect('from', from))}${field(t('qancha'), curSelect('to', to))}</div>
      ${field(t('Kurs'), textInput('rate', '', { ph: '12650,50', attr: ' inputmode="decimal" autofocus' }), t('Kasr uchun vergul yoki nuqta (6 xonagacha)'))}
      ${field(t('Sana'), textInput('date', S.st.today, { type: 'date' }))}
      <p class="form-hint" data-h></p><button class="btn pri wide">${t('Saqlash')}</button></form>`, (el, close) => {
    const f = el.querySelector('form'); const h = () => { el.querySelector('[data-h]').textContent = f.from.value === f.to.value ? t('Ikki xil valyutani tanlang') : `1 ${f.from.value} = ${f.rate.value || '…'} ${f.to.value}`; }; h(); f.addEventListener('input', h);
    f.addEventListener('submit', e => { e.preventDefault(); if (f.from.value === f.to.value) return toast(t('Ikki xil valyutani tanlang'), 'err'); const rate = f.rate.value.replace(/\s/g, '').replace(',', '.'); if (!/^\d+(\.\d{1,6})?$/.test(rate) || !(+rate > 0)) return toast(t('Kurs noto‘g‘ri'), 'err');
      busy(f.querySelector('.btn.pri'), async () => { await call('rate/save', { from: f.from.value, to: f.to.value, rate, date: f.date.value }); toast(t('Kurs saqlandi'), 'ok'); close(); await reload(); ctx.rerender(); }); });
  });
  ctx.view.querySelector('[data-act=add]').onclick = () => add();
  ctx.view.querySelectorAll('[data-up]').forEach(b => b.onclick = () => { const [a, c] = b.dataset.up.split('-'); add(a, c); });
  ctx.view.querySelectorAll('[data-del]').forEach(b => b.onclick = async () => { if (!(await confirmBox(t('Kursni o‘chirish'), t('Bu yozuv o‘chiriladi. Avval yozilgan operatsiyalar o‘zgarmaydi.'), t('O‘chirish')))) return; busy(b, async () => { await call('rate/del', { id: b.dataset.del }); await reload(); ctx.rerender(); }); });
}

// ================= BILDIRISHNOMALAR
const when = ms => { const d = new Date(ms), p = n => String(n).padStart(2, '0'); return `${dateShort(`${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`)}, ${p(d.getHours())}:${p(d.getMinutes())}`; };
const NI = { budget: 'pie', debt: 'hand', rec: 'repeat', goal: 'target' };
export async function notifsPage(ctx) {
  ctx.setTitle(t('Bildirishnomalar')); ctx.view.innerHTML = loading();
  let r; try { r = await call('notifs'); } catch (e) { ctx.view.innerHTML = errBox(e.message); return retry(ctx.view, ctx.rerender); }
  if (!ctx.alive()) return;
  const p = P();
  ctx.view.innerHTML = `<section>
    <div class="card tgn">${icon('send', 20)}<div><b>${t('Telegram orqali eslatma')}</b><small>${p.tg_notify ? t('Yoqilgan — @onesuperapp bot xabar yuboradi. Yuborilmasa, eslatma shu yerda qoladi.') : t('O‘chirilgan — eslatmalar faqat shu yerda.')}</small></div><label class="sw"><input type="checkbox" ${p.tg_notify ? 'checked' : ''} data-act="tg"><i></i></label></div>
    ${r.unread ? `<button class="btn ghost sm" data-act="all">${icon('check', 15)} ${t('Hammasini o‘qilgan deb belgilash')}</button>` : ''}
    ${r.list.length ? `<div class="card list">${r.list.map(n => `<button class="nt ${n.read ? '' : 'new'}" data-n="${n.id}" data-k="${n.kind}" data-r="${esc(n.ref)}"><span class="cic" style="--c:${n.kind === 'budget' ? '#F59E0B' : n.kind === 'debt' ? '#EF4444' : n.kind === 'goal' ? '#22C55E' : '#A98BFF'}">${icon(NI[n.kind] || 'bell', 18)}</span><span class="txr-m"><b>${esc(n.title)}</b><small>${esc(n.body)}</small><small class="muted">${when(n.created)}</small></span></button>`).join('')}</div>` : empty('bell', t('Bildirishnoma yo‘q'), t('Budjet limiti, qarz muddati, takroriy to‘lov va jamg‘arma eslatmalari shu yerda chiqadi.'))}</section>`;
  ctx.view.querySelector('[data-act=tg]').onchange = async e => { try { await call('profile/save', { tg_notify: e.target.checked }); await reload(); toast(t('Saqlandi'), 'ok'); ctx.rerender(); } catch (x) { e.target.checked = !e.target.checked; toast(x.message, 'err'); } };
  ctx.view.querySelector('[data-act=all]')?.addEventListener('click', e => busy(e.currentTarget, async () => { await call('notif/read', { all: true }); await reload(); ctx.rerender(); }));
  ctx.view.querySelectorAll('[data-n]').forEach(b => b.onclick = async () => {
    haptic(); call('notif/read', { id: b.dataset.n }).then(() => reload()).catch(() => {});
    const k = b.dataset.k, ref = b.dataset.r;
    location.hash = k === 'budget' ? '#/budget' : k === 'debt' && ref ? '#/debt/' + ref : k === 'goal' && ref ? '#/goal/' + ref : k === 'rec' ? '#/recurring' : '#/';
  });
}

// ================= SOZLAMALAR
export async function settingsPage(ctx) {
  ctx.setTitle(t('Sozlamalar'));
  const p = P();
  ctx.view.innerHTML = `<section><form class="card form" data-f="prof">
    ${field(t('Ismingiz'), textInput('name', p.name, { max: 40 }))}
    ${field(t('Til'), select('lang', LANGS.map(([k, n, on]) => [k, on ? n : `${n} — ${t('tayyorlanmoqda')}`, !on]), p.lang))}
    ${field(t('Asosiy valyuta'), select('base', CURS.map(c => [c, `${c} — ${t(CUR_NAME[c])}`]), p.base_cur), t('Jami balans va statistika shu valyutada. Boshqa valyutalar faqat kurs bo‘lsa qo‘shiladi.'))}
    ${field(t('Oy boshlanish kuni'), select('ms', Array.from({ length: 28 }, (_, i) => [i + 1, String(i + 1)]), p.month_start), t('Budjet va “Oy” davri shu kundan boshlanadi'))}
    <div class="fld"><span>${t('Mavzu')}</span>${seg('theme', [['dark', t('Qorong‘i')], ['light', t('Yorug‘')], ['auto', t('Telegram kabi')]], p.theme)}</div>
    <button class="btn pri wide">${t('Saqlash')}</button></form>
    <div class="sec-h"><h3>${t('Xavfsizlik')}</h3></div>
    <div class="card menu"><button class="mi" data-act="pin">${icon('lock', 21)}<span>${p.pin ? t('PIN-kodni o‘zgartirish') : t('PIN-kod o‘rnatish')}</span>${p.pin ? `<em>${t('yoqilgan')}</em>` : ''}${icon('right', 17)}</button>${p.pin ? `<button class="mi" data-act="pinoff">${icon('x', 21)}<span>${t('PIN-kodni o‘chirish')}</span>${icon('right', 17)}</button>` : ''}</div>
    <div class="sec-h"><h3>${t('Ma’lumotlar')}</h3></div>
    <div class="card menu"><button class="mi" data-act="exp">${icon('download', 21)}<span>${t('PDF / Excel hisobot')}</span>${icon('right', 17)}</button><button class="mi" data-act="json">${icon('file', 21)}<span>${t('To‘liq zaxira nusxa (Excel)')}</span>${icon('right', 17)}</button><a class="mi" href="#/privacy">${icon('shield', 21)}<span>${t('Maxfiylik siyosati')}</span>${icon('right', 17)}</a><button class="mi danger" data-act="wipe">${icon('trash', 21)}<span>${t('Barcha ma’lumotlarni o‘chirish')}</span>${icon('right', 17)}</button></div></section>`;
  const f = ctx.view.querySelector('[data-f=prof]'); bindSeg(f);
  f.addEventListener('submit', e => { e.preventDefault(); busy(f.querySelector('.btn.pri'), async () => { await call('profile/save', { name: val(f, 'name'), lang: val(f, 'lang'), base_cur: val(f, 'base'), month_start: Number(val(f, 'ms')), theme: segVal(f, 'theme') }); await reload(); document.dispatchEvent(new Event('fin:theme')); toast(t('Saqlandi'), 'ok'); ctx.rerender(); }); });
  ctx.view.querySelector('[data-act=pin]').onclick = () => pinSheet(p.pin, ctx);
  ctx.view.querySelector('[data-act=pinoff]')?.addEventListener('click', () => sheet(`${sheetHead(t('PIN-kodni o‘chirish'))}<form class="form">${field(t('Joriy PIN'), textInput('pin', '', { type: 'password', attr: ' inputmode="numeric" maxlength="6" autofocus autocomplete="off"' }))}<button class="btn danger wide">${t('O‘chirish')}</button></form>`, (el, close) => { const fm = el.querySelector('form'); fm.addEventListener('submit', e => { e.preventDefault(); busy(fm.querySelector('.btn'), async () => { await call('pin/off', { pin: fm.pin.value }); pinToken.set(''); toast(t('PIN o‘chirildi'), 'ok'); close(); await reload(); ctx.rerender(); }); }); }));
  ctx.view.querySelector('[data-act=exp]').onclick = () => exportMenu({ title: t('Moliyaviy hisobot') });
  ctx.view.querySelector('[data-act=json]').onclick = e => busy(e.currentTarget, backupFull);
  ctx.view.querySelector('[data-act=wipe]').onclick = () => sheet(`${sheetHead(t('Barcha ma’lumotlarni o‘chirish'))}<p class="sh-text">${t('Hisoblar, operatsiyalar, budjet, jamg‘arma, qarzlar va sozlamalar butunlay o‘chiriladi. Buni qaytarib bo‘lmaydi. Avval zaxira nusxa olishni tavsiya qilamiz.')}</p><form class="form">${field(t('Tasdiqlash uchun O‘CHIRISH deb yozing'), textInput('c', '', { attr: ' autocomplete="off"' }))}<button class="btn danger wide">${t('Butunlay o‘chirish')}</button></form>`, (el, close) => {
    const fm = el.querySelector('form'); fm.addEventListener('submit', e => { e.preventDefault(); const c = fm.c.value.trim().toUpperCase().replace(/[`'ʻʼ’‘]/g, '‘'); if (c !== 'O‘CHIRISH') return toast(t('O‘CHIRISH deb yozing'), 'err'); busy(fm.querySelector('.btn'), async () => { await call('wipe', { confirm: 'O‘CHIRISH' }); pinToken.set(''); toast(t('Ma’lumotlar o‘chirildi'), 'ok'); close(); location.hash = '#/'; location.reload(); }); });
  });
}
function pinSheet(has, ctx) {
  sheet(`${sheetHead(has ? t('PIN-kodni o‘zgartirish') : t('PIN-kod o‘rnatish'))}<form class="form">
    <p class="sh-text">${t('Olam Finance har safar ochilganda PIN so‘raladi. PIN serverda shifrlangan (xesh) holda saqlanadi.')}</p>
    ${has ? field(t('Joriy PIN'), textInput('old', '', { type: 'password', attr: ' inputmode="numeric" maxlength="6" autocomplete="off"' })) : ''}
    ${field(t('Yangi PIN (4–6 raqam)'), textInput('pin', '', { type: 'password', attr: ' inputmode="numeric" maxlength="6" autocomplete="off"' }))}
    ${field(t('Yangi PIN’ni takrorlang'), textInput('pin2', '', { type: 'password', attr: ' inputmode="numeric" maxlength="6" autocomplete="off"' }))}
    <button class="btn pri wide">${t('Saqlash')}</button></form>`, (el, close) => {
    const f = el.querySelector('form');
    f.addEventListener('submit', e => { e.preventDefault(); if (!/^\d{4,6}$/.test(f.pin.value)) return toast(t('PIN-kod 4–6 ta raqam bo‘lsin'), 'err'); if (f.pin.value !== f.pin2.value) return toast(t('PIN-kodlar mos emas'), 'err');
      busy(f.querySelector('.btn'), async () => { const r = await call('pin/set', { pin: f.pin.value, old: f.old?.value }); if (r.token) pinToken.set(r.token); toast(t('PIN-kod saqlandi'), 'ok'); close(); await reload(); ctx.rerender(); }); });
  });
}

export async function privacyPage(ctx) {
  ctx.setTitle(t('Maxfiylik siyosati'));
  ctx.view.innerHTML = `<section class="card prose">
    <h3>${t('Olam Finance maxfiylik siyosati')}</h3>
    <p>${t('Olam Finance — shaxsiy moliyani qo‘lda yuritish vositasi. Bank hisoblaringizga ulanmaymiz, karta ma’lumotlarini so‘ramaymiz va saqlamaymiz.')}</p>
    <h4>${t('Qanday ma’lumot saqlanadi')}</h4>
    <p>${t('Faqat siz kiritgan ma’lumotlar: hisoblar, operatsiyalar, kategoriyalar, budjet, jamg‘arma, qarzlar, takroriy to‘lovlar, kurslar va sozlamalar. Shuningdek Telegram ID’ingiz (hisobni aniqlash uchun) va ismingiz.')}</p>
    <h4>${t('Qanday himoyalanadi')}</h4>
    <p>${t('Har bir so‘rov Telegram imzosi (initData) bilan serverda tekshiriladi — boshqa foydalanuvchi sizning ma’lumotingizni ko‘ra olmaydi. Har bir foydalanuvchining ma’lumoti alohida bazada saqlanadi. PIN-kod faqat xesh ko‘rinishida saqlanadi.')}</p>
    <h4>${t('Kimga beriladi')}</h4>
    <p>${t('Ma’lumotlaringiz hech kimga sotilmaydi va reklama uchun ishlatilmaydi. Pullik AI xizmatlariga yuborilmaydi.')}</p>
    <h4>${t('Sizning huquqlaringiz')}</h4>
    <p>${t('Istalgan vaqtda Sozlamalar bo‘limidan to‘liq zaxira nusxani yuklab olishingiz yoki barcha ma’lumotlarni butunlay o‘chirishingiz mumkin.')}</p>
    <p>${t('Savollar bo‘yicha')}: <a href="https://t.me/onesuperapp">@onesuperapp</a></p></section>`;
}
