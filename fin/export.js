// Olam Finance — haqiqiy PDF (jsPDF + Inter shrift, matn tanlanadi) va Excel (.xlsx) hisobotlar.
import { call, t, esc, money, tg, API, CURS, convert, dateLong, rangeOf, addDays, monthTitle } from './core.js?v=f2';
import { icon } from './icons.js?v=f2';
import { makeXlsx } from './xlsx.js?v=f2';
import { S, P, base, accById, catById, cats, toast, sheet, sheetHead, field, textInput, select, seg, bindSeg, segVal, busy, haptic, ACC_TYPE, METHOD } from './ui.js?v=f2';

const TYPE = { income: 'Daromad', expense: 'Xarajat', transfer: 'O‘tkazma' };
const plain = s => String(s).replace(/[\u00a0\u202f]/g, ' ').replace(/\u2212/g, '-');
const num = v => Math.round(v) / 100;
const b64 = bytes => { let s = ''; const c = 0x8000; for (let i = 0; i < bytes.length; i += c) s += String.fromCharCode.apply(null, bytes.subarray(i, i + c)); return btoa(s); };
const stamp = () => { const d = new Date(), p = n => String(n).padStart(2, '0'); return `${p(d.getDate())}.${p(d.getMonth() + 1)}.${d.getFullYear()}, ${p(d.getHours())}:${p(d.getMinutes())}`; };

// Ma'lumot: filtrlangan operatsiyalar + asosiy valyutadagi jami (kurs bo‘lmasa alohida)
async function collect(o) {
  const r = await call('tx/list', null, { q: o.q, type: o.type, cat: o.cat, acc: o.acc, from: o.from, to: o.to, sort: o.sort === 'big' ? 'big' : o.sort === 'old' ? 'old' : 'new', all: 1, limit: 20000 });
  const b = base(), rates = S.st.rates, tot = { income: 0, expense: 0 }, unconv = {}, byCat = new Map();
  for (const x of r.items) {
    if (x.type === 'transfer') continue;
    const v = convert(x.amount, x.currency, b, rates);
    if (v == null) { const u = (unconv[x.currency] ||= { income: 0, expense: 0 }); u[x.type] += x.amount; continue; }
    tot[x.type] += v;
    const c = byCat.get(x.category_id) || { id: x.category_id, type: x.type, sum: 0, n: 0 }; c.sum += v; c.n++; byCat.set(x.category_id, c);
  }
  const dates = r.items.map(x => x.date).sort();
  return { items: r.items, total: r.total, base: b, tot, unconv, cats: [...byCat.values()].sort((a, c) => c.sum - a.sum), from: o.from || dates[0] || S.st.today, to: o.to || dates[dates.length - 1] || S.st.today };
}
const catName = id => t(catById(id)?.name || 'Boshqa');
const accName = id => accById(id)?.name || '—';
function filterLine(o) {
  const f = [];
  if (o.type) f.push(t(TYPE[o.type])); if (o.cat) f.push(catName(o.cat)); if (o.acc) f.push(accName(o.acc)); if (o.q) f.push(`“${o.q}”`);
  return f.join(' · ');
}

// ---------- PDF
let fontsP, logoP;
const fontB64 = n => fetch(new URL(`../cv/fonts/inter-${n}.ttf?v=1`, import.meta.url)).then(r => { if (!r.ok) throw new Error(t('Shrift yuklanmadi')); return r.arrayBuffer(); }).then(buf => b64(new Uint8Array(buf)));
async function makePdf(o, d) {
  if (!window.jspdf?.jsPDF) throw new Error(t('PDF kutubxonasi yuklanmadi. Internetni tekshirib qayta oching.'));
  fontsP ||= Promise.all([fontB64('r'), fontB64('b')]).catch(e => { fontsP = null; throw e; });
  const [fr, fb] = await fontsP;
  const doc = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4', compress: true });
  doc.addFileToVFS('inter-r.ttf', fr); doc.addFont('inter-r.ttf', 'Inter', 'normal');
  doc.addFileToVFS('inter-b.ttf', fb); doc.addFont('inter-b.ttf', 'Inter', 'bold');
  doc.setProperties({ title: `Olam Finance — ${o.title}`, creator: 'Olam Finance', author: P().name || '' });
  const W = 210, M = 14, CW = W - 2 * M, ACC = [109, 79, 224], INK = [25, 25, 35], MUT = [120, 120, 135], LINE = [228, 226, 236];
  const font = (st = 'normal', sz = 10, col = INK) => { doc.setFont('Inter', st); doc.setFontSize(sz); doc.setTextColor(...col); };
  const txt = (s, x, y, opt) => doc.text(plain(s), x, y, opt);
  const fit = (s, w) => { s = plain(s); if (doc.getTextWidth(s) <= w) return s; while (s.length > 1 && doc.getTextWidth(s + '…') > w) s = s.slice(0, -1); return s + '…'; };
  const b = d.base;
  // sarlavha
  doc.setFillColor(17, 17, 22); doc.rect(0, 0, W, 34, 'F');
  try { logoP ||= fetch(new URL('../assets/one-icon.png', import.meta.url)).then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(buf => 'data:image/png;base64,' + b64(new Uint8Array(buf))); doc.addImage(await logoP, 'PNG', M, 10, 14, 14); }
  catch { logoP = null; doc.setFillColor(...ACC); doc.roundedRect(M, 10, 14, 14, 3, 3, 'F'); }
  font('bold', 16, [255, 255, 255]); txt('Olam', M + 18, 17.5); const ow = doc.getTextWidth('Olam '); font('normal', 16, [169, 139, 255]); txt('Finance', M + 18 + ow, 17.5);
  font('normal', 9, [190, 190, 205]); txt(o.title, M + 18, 23.5);
  font('normal', 8.5, [190, 190, 205]); txt(`${dateLong(d.from)} — ${dateLong(d.to)}`, W - M, 17.5, { align: 'right' }); txt(`${t('Tuzilgan')}: ${stamp()}`, W - M, 23.5, { align: 'right' });
  let y = 44;
  font('bold', 12); txt(P().name || '', M, y); const fl = filterLine(o); if (fl) { font('normal', 9, MUT); txt(`${t('Filtr')}: ${fl}`, W - M, y, { align: 'right' }); }
  y += 6;
  // jami kartalar
  const net = d.tot.income - d.tot.expense, bw = (CW - 8) / 3;
  [[t('Daromad'), d.tot.income, [22, 163, 74]], [t('Xarajat'), d.tot.expense, [220, 38, 38]], [t('Sof pul oqimi'), net, net < 0 ? [220, 38, 38] : ACC]].forEach(([l, v, c], i) => {
    const x = M + i * (bw + 4); doc.setFillColor(246, 244, 252); doc.roundedRect(x, y, bw, 20, 3, 3, 'F');
    font('normal', 8.5, MUT); txt(l, x + 4, y + 7); font('bold', 12.5, c); txt(fit(money(v, b, { sign: i === 2 && v !== 0 }), bw - 8), x + 4, y + 15);
  });
  y += 26;
  const uc = Object.entries(d.unconv);
  if (uc.length) { font('normal', 8.5, [180, 83, 9]); const s = `${t('Kurs kiritilmagani uchun jamiga qo‘shilmadi')}: ` + uc.map(([c, v]) => `${v.income ? '+' + money(v.income, c) : ''} ${v.expense ? '-' + money(v.expense, c) : ''}`.trim()).join(', '); doc.splitTextToSize(plain(s), CW).forEach(l => { txt(l, M, y); y += 4.5; }); y += 2; }
  font('normal', 8.5, MUT); txt(`${t('Operatsiyalar soni')}: ${d.items.length} · ${t('Summalar')} ${b} ${t('da (kurs bo‘yicha)')}`, M, y); y += 8;
  const page = () => { doc.addPage(); y = 18; };
  // kategoriyalar
  const ex = d.cats.filter(c => c.type === 'expense'), inc = d.cats.filter(c => c.type === 'income');
  const catBlock = (title, list, total, col) => {
    if (!list.length) return;
    if (y > 250) page();
    font('bold', 11); txt(title, M, y); y += 6;
    for (const c of list) {
      if (y > 280) page();
      const cc = catById(c.id), pct = total ? c.sum / total : 0, hex = (cc?.color || '#9CA3AF').slice(1);
      font('normal', 9.5); txt(fit(catName(c.id), 60), M, y);
      doc.setFillColor(238, 236, 244); doc.roundedRect(M + 64, y - 3, 60, 3.2, 1.6, 1.6, 'F');
      doc.setFillColor(parseInt(hex.slice(0, 2), 16), parseInt(hex.slice(2, 4), 16), parseInt(hex.slice(4, 6), 16)); if (pct > 0) doc.roundedRect(M + 64, y - 3, Math.max(1.6, 60 * pct), 3.2, 1.6, 1.6, 'F');
      font('normal', 8.5, MUT); txt(`${(pct * 100).toFixed(1)}% · ${c.n}`, M + 128, y);
      font('bold', 9.5, col); txt(money(c.sum, b), W - M, y, { align: 'right' }); y += 6.5;
    }
    y += 3;
  };
  catBlock(t('Xarajatlar kategoriyalar bo‘yicha'), ex, d.tot.expense, INK);
  catBlock(t('Daromad manbalari'), inc, d.tot.income, INK);
  // operatsiyalar jadvali
  if (y > 240) page();
  font('bold', 11); txt(t('Operatsiyalar'), M, y); y += 4;
  const cols = [[t('Sana'), 20], [t('Turi'), 19], [t('Kategoriya'), 34], [t('Hisob'), 33], [t('Izoh'), 42], [t('Summa'), CW - 148]];
  const head = () => { doc.setFillColor(...ACC); doc.rect(M, y, CW, 7, 'F'); font('bold', 8.5, [255, 255, 255]); let x = M + 2; cols.forEach(([l, w], i) => { i === 5 ? txt(l, M + CW - 2, y + 4.8, { align: 'right' }) : txt(l, x, y + 4.8); x += w; }); y += 7; };
  head();
  if (!d.items.length) { font('normal', 9, MUT); txt(t('Tanlangan davrda operatsiya yo‘q'), M + 2, y + 6); y += 10; }
  d.items.forEach((x, i) => {
    if (y > 282) { page(); head(); }
    if (i % 2) { doc.setFillColor(248, 247, 252); doc.rect(M, y, CW, 6.4, 'F'); }
    const tr = x.type === 'transfer', a = accById(x.account_id);
    const cells = [x.date.split('-').reverse().join('.'), t(TYPE[x.type]), tr ? '—' : catName(x.category_id), tr ? `${accName(x.account_id)} → ${accName(x.to_account_id)}` : accName(x.account_id), x.note || ''];
    font('normal', 8.2); let cx = M + 2; cells.forEach((c, k) => { txt(fit(c, cols[k][1] - 3), cx, y + 4.4); cx += cols[k][1]; });
    font('bold', 8.4, x.type === 'income' ? [22, 163, 74] : x.type === 'expense' ? [220, 38, 38] : ACC);
    txt(money(tr ? x.amount : x.type === 'income' ? x.amount : -x.amount, x.currency, { sign: !tr }), M + CW - 2, y + 4.4, { align: 'right' });
    y += 6.4;
  });
  doc.setDrawColor(...LINE); doc.line(M, y + 1, M + CW, y + 1);
  // pastki yozuv
  const n = doc.getNumberOfPages();
  for (let i = 1; i <= n; i++) { doc.setPage(i); font('normal', 7.5, MUT); txt(`Olam Finance · ${t('shaxsiy moliyaviy hisobot')} · @onesuperapp`, M, 291); txt(`${i} / ${n}`, W - M, 291, { align: 'right' }); }
  return { bytes: new Uint8Array(doc.output('arraybuffer')), pages: n };
}

// ---------- Excel
function makeExcel(o, d) {
  const b = d.base, net = d.tot.income - d.tot.expense;
  const sum = { name: t('Hisobot'), cols: [34, 22, 14], rows: [
    [{ v: `Olam Finance — ${o.title}`, s: 'title' }], [`${t('Davr')}: ${dateLong(d.from)} — ${dateLong(d.to)}`], [`${t('Tuzilgan')}: ${stamp()}`], filterLine(o) ? [`${t('Filtr')}: ${filterLine(o)}`] : [], [],
    [{ v: t('Ko‘rsatkich'), s: 'head' }, { v: `${t('Summa')} (${b})`, s: 'head' }],
    [t('Daromad'), { v: num(d.tot.income), s: 'money' }], [t('Xarajat'), { v: num(d.tot.expense), s: 'money' }], [{ v: t('Sof pul oqimi'), s: 'bold' }, { v: num(net), s: 'moneyb' }], [t('Operatsiyalar soni'), d.items.length], [],
    ...(Object.keys(d.unconv).length ? [[{ v: t('Kurs yo‘qligi sababli jamiga qo‘shilmagan'), s: 'bold' }], [{ v: t('Valyuta'), s: 'head' }, { v: t('Daromad'), s: 'head' }, { v: t('Xarajat'), s: 'head' }], ...Object.entries(d.unconv).map(([c, v]) => [c, { v: num(v.income), s: 'money' }, { v: num(v.expense), s: 'money' }]), []] : []),
    [{ v: t('Hisoblar (hozirgi balans)'), s: 'bold' }], [{ v: t('Hisob'), s: 'head' }, { v: t('Balans'), s: 'head' }, { v: t('Valyuta'), s: 'head' }],
    ...S.st.accounts.map(a => [a.name + (a.archived ? ` (${t('arxiv')})` : ''), { v: num(a.balance), s: 'money' }, a.currency]),
  ] };
  const ops = { name: t('Operatsiyalar'), freeze: 1, cols: [12, 11, 20, 20, 20, 14, 9, 16, 10, 11, 36], rows: [
    [t('Sana'), t('Turi'), t('Kategoriya'), t('Hisob'), t('Qabul qiluvchi hisob'), t('Summa'), t('Valyuta'), t('Hisobdagi summa'), t('Hisob valyutasi'), t('To‘lov usuli'), t('Izoh')].map(v => ({ v, s: 'head' })),
    ...d.items.map(x => { const tr = x.type === 'transfer', a = accById(x.account_id); const sign = x.type === 'expense' ? -1 : 1; return [x.date, t(TYPE[x.type]), tr ? '' : catName(x.category_id), accName(x.account_id), tr ? accName(x.to_account_id) : '', { v: num(sign * x.amount), s: 'money' }, x.currency, { v: num(sign * (x.acc_amount ?? x.amount)), s: 'money' }, a?.currency || '', tr ? '' : t(METHOD[x.method] || ''), x.note || '']; }),
  ] };
  const ct = { name: t('Kategoriyalar'), freeze: 1, cols: [26, 12, 18, 12, 10], rows: [
    [t('Kategoriya'), t('Turi'), `${t('Summa')} (${b})`, t('Ulushi'), t('Soni')].map(v => ({ v, s: 'head' })),
    ...d.cats.map(c => [catName(c.id), t(TYPE[c.type]), { v: num(c.sum), s: 'money' }, { v: (c.type === 'income' ? d.tot.income : d.tot.expense) ? c.sum / (c.type === 'income' ? d.tot.income : d.tot.expense) : 0, s: 'pct' }, c.n]),
  ] };
  return makeXlsx([sum, ops, ct]);
}

// ---------- yetkazish: Telegram yuklab olish oynasi / chatga yuborish / ochish
const fixUrl = u => u.replace('https://playrell-mars.timaau90.workers.dev', API);
async function deliver(bytes, kind, name, how, caption) {
  const mime = kind === 'pdf' ? 'application/pdf' : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
  if (how === 'chat') { await call('send', { kind, b64: b64(bytes), name, caption }); toast(t('Yuborildi! Bot chatini oching'), 'ok'); return; }
  if (!tg?.initData) { // brauzer (localhost sinovi)
    const u = URL.createObjectURL(new Blob([bytes], { type: mime })); const l = document.createElement('a'); l.href = u; l.download = name; document.body.append(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 30000); toast(t('Yuklab olindi'), 'ok'); return;
  }
  const r = await call('file', { kind, b64: b64(bytes), name }); const url = fixUrl(r.url);
  if (how === 'save' && tg.isVersionAtLeast?.('8.0') && typeof tg.downloadFile === 'function') await new Promise(ok => { try { tg.downloadFile({ url, file_name: r.name }, acc => { if (acc) toast(t('Yuklab olinmoqda…'), 'ok'); ok(); }); } catch { tg.openLink(url); ok(); } });
  else tg.openLink(url);
}

export function exportMenu(o = {}) {
  const fixed = !!(o.from || o.to);
  const p = P(), ranges = { month: rangeOf('month', S.st.today, p.month_start), year: rangeOf('year', S.st.today, p.month_start) };
  ranges.last = rangeOf('month', addDays(ranges.month[0], -1), p.month_start);
  sheet(`${sheetHead(t('Hisobotni yuklab olish'), o.title)}<form class="form">
    ${fixed ? `<p class="sh-text">${icon('calendar', 14)} ${o.from ? dateLong(o.from) : '…'} — ${o.to ? dateLong(o.to) : '…'}${filterLine(o) ? ` · ${esc(filterLine(o))}` : ''}</p>` : `<div class="fld"><span>${t('Davr')}</span>${seg('per', [['month', t('Shu oy')], ['last', t('O‘tgan oy')], ['year', t('Shu yil')], ['all', t('Hammasi')]], 'month')}</div>${filterLine(o) ? `<p class="sh-text">${t('Filtr')}: ${esc(filterLine(o))}</p>` : ''}`}
    <div class="fld"><span>${t('Format')}</span>${seg('fmt', [['pdf', 'PDF'], ['xlsx', 'Excel (.xlsx)']], 'pdf')}</div>
    <div class="acts">
      <button type="button" class="act" data-a="save">${icon('download', 22)}<span><b>${t('Telefonga saqlash')}</b><small>${tg?.initData ? t('Telegram yuklab olish oynasi') : t('Qurilmaga yuklab olish')}</small></span></button>
      ${tg?.initData ? `<button type="button" class="act" data-a="chat">${icon('send', 22)}<span><b>${t('Telegram chatga yuborish')}</b><small>${t('Bot faylni sizga yuboradi')}</small></span></button><button type="button" class="act" data-a="open">${icon('file', 22)}<span><b>${t('Ochish')}</b><small>${t('Brauzerda ko‘rish')}</small></span></button>` : ''}
    </div><p class="form-hint" data-st></p></form>`, el => {
    const f = el.querySelector('form'); bindSeg(f);
    el.querySelectorAll('[data-a]').forEach(btn => btn.onclick = () => busy(btn, async () => {
      const q = { ...o }; if (!fixed) { const per = segVal(f, 'per'); if (per === 'all') { q.from = ''; q.to = ''; } else [q.from, q.to] = ranges[per]; }
      const kind = segVal(f, 'fmt'), st = el.querySelector('[data-st]');
      st.textContent = t('Ma’lumotlar yig‘ilmoqda…'); const d = await collect(q);
      if (d.total > d.items.length) toast(t('Juda ko‘p operatsiya: birinchi {n} tasi kiritildi', { n: d.items.length }), 'err');
      st.textContent = kind === 'pdf' ? t('PDF tayyorlanmoqda…') : t('Excel tayyorlanmoqda…');
      const name = `ONE_Finance_${d.from}_${d.to}.${kind}`;
      const bytes = kind === 'pdf' ? (await makePdf(q, d)).bytes : makeExcel(q, d);
      st.textContent = `${name} · ${Math.max(1, Math.round(bytes.length / 1024))} KB`;
      await deliver(bytes, kind, name, btn.dataset.a, `💳 Olam Finance · ${q.title || ''} · ${dateLong(d.from)} — ${dateLong(d.to)}`);
      haptic('ok');
    }));
  }, { tall: true });
}

// To‘liq zaxira: barcha jadvallar alohida varaqlarda (.xlsx)
export async function backupFull() {
  const x = await call('export');
  const money2 = new Set(['amount', 'acc_amount', 'to_amount', 'initial', 'target', 'balance']);
  const sheets = [];
  const names = { accounts: 'Hisoblar', categories: 'Kategoriyalar', transactions: 'Operatsiyalar', rates: 'Kurslar', budgets: 'Budjetlar', savings_goals: 'Jamg‘arma', savings_entries: 'Jamg‘arma tarixi', debts: 'Qarzlar', debt_payments: 'Qarz to‘lovlari', recurring: 'Takroriy', notifications: 'Bildirishnomalar' };
  sheets.push({ name: 'Profil', cols: [22, 30], rows: [[{ v: 'Olam Finance — to‘liq zaxira', s: 'title' }], [t('Sana'), stamp()], ...Object.entries(x.profile || {}).map(([k, v]) => [k, typeof v === 'boolean' ? (v ? 'ha' : 'yo‘q') : v])] });
  for (const [k, title] of Object.entries(names)) {
    const rows = x[k] || []; const keys = rows.length ? Object.keys(rows[0]) : ['—'];
    sheets.push({ name: t(title), freeze: 1, rows: [keys.map(v => ({ v, s: 'head' })), ...rows.map(r => keys.map(c => { const v = r[c]; if (money2.has(c) && typeof v === 'number') return { v: num(v), s: 'money' }; if (c === 'rate' && typeof v === 'number') return v / 1e6; if ((c === 'created' || c === 'updated' || c === 'closed_at') && v) return new Date(v).toISOString().replace('T', ' ').slice(0, 19); return v; }))] });
  }
  const bytes = makeXlsx(sheets);
  await deliver(bytes, 'xlsx', `ONE_Finance_zaxira_${S.st.today}.xlsx`, 'save');
}

export { collect as _collect, makePdf as _makePdf, makeExcel as _makeExcel }; // sinov uchun
