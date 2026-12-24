// Olam QR — QR yaratish, dizayn, skanerlash, saqlash. Qora/oq/binafsha, mobil, Telegram Mini App.
import { TYPES, T, icon, detect, linkRisk } from './types.js?v=q1';
import { TEMPLATES, DOTS, CORNERS, CDOTS, MARGINS, SIZES, defaultDesign, fromTemplate, options, make, exportBlob, verify, contrast, capacity, decode, decodeBlob, loadJsQR } from './design.js?v=q1';
import * as st from './store.js?v=q1';
const { S } = st;

const tg = window.Telegram?.WebApp;
try { tg?.ready(); tg?.expand(); tg?.setHeaderColor?.('#ffffff'); tg?.setBackgroundColor?.('#ffffff'); } catch {}
const app = document.getElementById('app');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const rid = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), b => 'abcdefghijklmnopqrstuvwxyz0123456789'[b % 36]).join('');
const p2 = n => String(n).padStart(2, '0');
const fmtD = t => { const d = new Date(t); return `${p2(d.getDate())}.${p2(d.getMonth() + 1)}.${d.getFullYear()} · ${p2(d.getHours())}:${p2(d.getMinutes())}`; };
const OY = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];
const fmtDay = t => { const d = new Date(t), n = new Date(), y = new Date(n - 864e5), same = (a, b) => a.toDateString() === b.toDateString(); return same(d, n) ? 'Bugun' : same(d, y) ? 'Kecha' : `${d.getDate()}-${OY[d.getMonth()]}${d.getFullYear() !== n.getFullYear() ? ' ' + d.getFullYear() : ''}`; };
const fileName = (it, ext) => (String(it.name || 'qr').toLowerCase().replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').slice(0, 30) || 'qr') + '-one-qr.' + ext;
const haptic = k => { try { tg?.HapticFeedback?.notificationOccurred?.(k); } catch {} };
const SV = {
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>',
  go: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  scan: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2M4 12h16"/></svg>',
  list: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><path d="M14 14h2.5v2.5H14zM18 18h2M20 14v2"/></svg>',
  star: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><path d="M12 3.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z"/></svg>',
  starF: '<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><path d="M12 3.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z"/></svg>',
  clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>',
  dl: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11M7 10.5l5 5 5-5M5 20h14"/></svg>',
  share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="17.5" cy="5.5" r="2.5"/><circle cx="6.5" cy="12" r="2.5"/><circle cx="17.5" cy="18.5" r="2.5"/><path d="M8.7 10.8l6.6-4M8.7 13.2l6.6 4"/></svg>',
  copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><rect x="8.5" y="8.5" width="11" height="11" rx="2.5"/><path d="M15.5 8.5V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v7.5a2 2 0 0 0 2 2h2.5"/></svg>',
  edit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z"/></svg>',
  trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13"/></svg>',
  img: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><circle cx="9" cy="10" r="1.8"/><path d="M20.5 16l-5-5-8.5 8.5"/></svg>',
  cam: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8.5h3l1.8-2.5h6.4L17 8.5h3v10.5H4z"/><circle cx="12" cy="13.3" r="3.4"/></svg>',
  bolt: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><path d="M13 3L5 13.5h6L10 21l8-10.5h-6z"/></svg>',
  ok: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  warn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4l9 16H3z"/><path d="M12 10v4.5M12 17.3v.2"/></svg>',
  pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3"/></svg>',
  dyn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12a8 8 0 0 1 13.7-5.6L20 8.7M20 4v4.7h-4.7M20 12a8 8 0 0 1-13.7 5.6L4 15.3M4 20v-4.7h4.7"/></svg>',
};

// ------------------------------------------------------------ umumiy UI
let toastT = 0;
function toast(msg, bad) {
  let el = $('.toast'); if (!el) { el = document.createElement('div'); el.className = 'toast'; document.body.append(el); }
  el.textContent = msg; el.classList.toggle('bad', !!bad); el.classList.add('on');
  clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 2600);
}
function modal(html, onMount) {
  const w = document.createElement('div'); w.className = 'sheet-wrap';
  w.innerHTML = `<div class="sheet" role="dialog">${html}</div>`;
  document.body.append(w); requestAnimationFrame(() => w.classList.add('on'));
  const close = () => { w.classList.remove('on'); setTimeout(() => w.remove(), 180); };
  w.addEventListener('click', e => { if (e.target === w || e.target.closest('[data-close]')) close(); });
  onMount?.(w, close); return close;
}
const confirmBox = (title, text, yes = 'Ha', danger) => new Promise(ok => modal(`<h3>${esc(title)}</h3><p class="sub">${esc(text)}</p><div class="row2"><button class="btn ghost" data-close data-v="0">Bekor qilish</button><button class="btn ${danger ? 'danger' : 'pri'}" data-close data-v="1">${esc(yes)}</button></div>`, (w) => w.addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (b) ok(b.dataset.v === '1'); else if (e.target === w) ok(false); })));
async function copy(text, label = 'Nusxalandi') {
  try { await navigator.clipboard.writeText(text); toast(label); }
  catch { const t = document.createElement('textarea'); t.value = text; document.body.append(t); t.select(); try { document.execCommand('copy'); toast(label); } catch { toast('Nusxalab bo‘lmadi', 1); } t.remove(); }
}
function openUrl(u) {
  try {
    if (/^https:\/\/t\.me\//i.test(u) && tg?.openTelegramLink) return tg.openTelegramLink(u);
    if (/^https?:/i.test(u) && tg?.openLink) return tg.openLink(u);
  } catch {}
  if (/^https?:/i.test(u)) window.open(u, '_blank', 'noopener'); else location.href = u;
}
// Fayl yetkazish: Telegram 8.0+ → downloadFile; eski Telegram → bot chatga yuboradi; brauzer → oddiy yuklab olish.
async function deliver(blob, name, caption) {
  if (tg?.initData && tg.isVersionAtLeast?.('8.0') && typeof tg.downloadFile === 'function') {
    const url = await st.fileUrl(blob, name);
    await new Promise(ok => { try { tg.downloadFile({ url, file_name: name }, acc => { if (acc) toast('Yuklab olinmoqda…'); ok(); }); } catch { ok(); } });
    return;
  }
  if (tg?.initData) { await st.sendToChat(blob, name, caption); toast('Fayl Telegram chatingizga yuborildi'); return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000); toast('Fayl yuklab olindi');
}
const busy = async (btn, fn) => { if (!btn || btn.disabled) return; const t = btn.innerHTML; btn.disabled = true; btn.classList.add('busy'); try { await fn(); } catch (e) { toast(e.message || 'Xatolik', 1); } finally { btn.disabled = false; btn.classList.remove('busy'); btn.innerHTML = t; } };

// ------------------------------------------------------------ qobiq va marshrut
let cleanup = null;
function shell(title, body, { back = true, foot = '' } = {}) {
  app.innerHTML = `<header class="top"><div class="wrap">${back ? `<button class="ib" data-back aria-label="Orqaga">${SV.back}</button>` : `<a class="brand" href="../"><img class="m" src="../assets/one-icon.png" alt=""><img class="w" src="../assets/one-text.png" alt="Olam"></a>`}<h1>${esc(title)}</h1><span class="tag">QR</span></div></header><main class="wrap page">${body}</main>${foot ? `<footer class="foot"><div class="wrap">${foot}</div></footer>` : ''}`;
  $('[data-back]')?.addEventListener('click', goBack);
  try { if (back) { tg?.BackButton?.show(); } else tg?.BackButton?.hide(); } catch {}
}
function goBack() { if (history.length > 1 && sessionStorage.getItem('oneqr:nav')) history.back(); else location.hash = '#/'; }
try { tg?.BackButton?.onClick(goBack); } catch {}
function route() {
  if (cleanup) { try { cleanup(); } catch {} cleanup = null; }
  $$('.sheet-wrap').forEach(x => x.remove());
  const [, a = '', b = ''] = location.hash.replace(/^#/, '').split('/');
  window.scrollTo(0, 0);
  if (!S.loaded) return;
  if (a === 'new' && b.endsWith('?p')) {
    let o = null; try { o = JSON.parse(sessionStorage.getItem('oneqr:prefill') || 'null'); } catch {}
    sessionStorage.removeItem('oneqr:prefill');
    if (o && T[o.type]) { history.replaceState(null, '', '#/new/' + o.type); return editor({ type: o.type, fields: o.fields, name: o.name }); }
  }
  if (a === 'new' && b && T[b]) return editor({ type: b });
  if (a === 'new') return types();
  if (a === 'edit') { const it = S.items.find(x => x.id === b); return it ? editor(it) : (location.hash = '#/my'); }
  if (a === 'qr') { const it = S.items.find(x => x.id === b); return it ? detail(it) : (location.hash = '#/my'); }
  if (a === 'scan') return scanner();
  if (a === 'my') return library('my');
  if (a === 'fav') return library('fav');
  if (a === 'hist') return history_();
  return home();
}
addEventListener('hashchange', () => { sessionStorage.setItem('oneqr:nav', '1'); route(); });

// ------------------------------------------------------------ QR rasm (svg) joylash
function mount(el, content, d, size) {
  if (!el || !window.QRCodeStyling) return null;
  el.innerHTML = '';
  try { const q = make(content, d, size, 'svg'); q.append(el); return q; } catch { el.innerHTML = '<div class="qr-err">QR chizib bo‘lmadi</div>'; return null; }
}
function thumbs(root = document) {
  $$('[data-thumb]', root).forEach(el => { const it = S.items.find(x => x.id === el.dataset.thumb); if (it) mount(el, st.qrContent(it), it.design || defaultDesign(), 120); });
}

// ------------------------------------------------------------ bosh sahifa
function home() {
  const fav = S.items.filter(x => x.fav).length, recent = S.items.slice(0, 3);
  shell('Olam QR', `
  <section class="hero"><h2>QR kod yarating,<br>dizayn bering va skanerlang</h2><p>11 xil tur, o‘z dizayningiz, PNG · JPG · SVG yuklab olish.</p></section>
  <div class="acts">
    <a class="act pri" href="#/new"><span class="ai">${SV.plus}</span><b>QR yaratish</b><small>Havola, Wi‑Fi, kontakt…</small></a>
    <a class="act dark" href="#/scan"><span class="ai">${SV.scan}</span><b>Skanerlash</b><small>Kamera yoki galereya</small></a>
  </div>
  <nav class="menu">
    <a href="#/my"><span class="mi">${SV.list}</span><span class="mt"><b>Mening QR kodlarim</b><small>${S.items.length ? S.items.length + ' ta saqlangan' : 'Hali QR yaratilmagan'}</small></span>${SV.go}</a>
    <a href="#/fav"><span class="mi">${SV.star}</span><span class="mt"><b>Sevimlilar</b><small>${fav ? fav + ' ta' : 'Yulduzcha bilan belgilang'}</small></span>${SV.go}</a>
    <a href="#/hist"><span class="mi">${SV.clock}</span><span class="mt"><b>QR tarixi</b><small>Yaratish va skanerlash tarixi</small></span>${SV.go}</a>
  </nav>
  ${recent.length ? `<h3 class="sec">So‘nggi QR kodlar</h3><div class="rows">${recent.map(row).join('')}</div>` : ''}
  ${st.online() ? (S.error ? `<p class="note bad">${esc(S.error)}</p>` : `<p class="note">${SV.ok}<span>QR kodlaringiz Olam hisobingizda saqlanadi${st.userName() ? ' · ' + esc(st.userName()) : ''}.</span></p>`) : `<p class="note warnn">${SV.warn}<span>Brauzer rejimi: QR kodlar faqat shu qurilmada saqlanadi. Hisobingizga saqlash uchun @onesuperapp orqali oching.</span></p>`}
  <div class="prem"><b>Premium — tez orada</b><span>Maxsus shablonlar, kengaytirilgan statistika va biznes imkoniyatlari. Asosiy funksiyalar bepul qoladi.</span></div>
  `, { back: false });
  thumbs(); bindRows();
}
const row = it => `<div class="qrow" data-open="${it.id}"><div class="th" data-thumb="${it.id}"></div><div class="rt"><b>${esc(it.name)}</b><small>${icon(it.type, 's')}${esc(T[it.type]?.title || '')}${it.dyn ? ' · Dynamic' : ''} · ${fmtD(it.created)}</small></div><button class="ib fav ${it.fav ? 'on' : ''}" data-fav="${it.id}" aria-label="Sevimli">${it.fav ? SV.starF : SV.star}</button></div>`;
function bindRows(root = document) {
  $$('[data-open]', root).forEach(el => el.addEventListener('click', e => { if (e.target.closest('[data-fav]')) return; location.hash = '#/qr/' + el.dataset.open; }));
  $$('[data-fav]', root).forEach(b => b.addEventListener('click', () => busy(b, async () => {
    const it = S.items.find(x => x.id === b.dataset.fav); const v = !it.fav; await st.fav(it.id, v);
    b.classList.toggle('on', v); b.innerHTML = v ? SV.starF : SV.star; toast(v ? 'Sevimlilarga qo‘shildi' : 'Sevimlilardan olindi');
    if (location.hash.startsWith('#/fav') && !v) route();
  })));
}

// ------------------------------------------------------------ tur tanlash
function types() {
  shell('QR yaratish', `<p class="lead">Qanday QR kod kerak?</p><div class="types">${TYPES.map(t => `<a class="ty" href="#/new/${t.id}"><span class="ti">${icon(t.id)}</span><b>${esc(t.title)}</b><small>${esc(t.desc)}</small></a>`).join('')}</div>`);
}

// ------------------------------------------------------------ muharrir (ma’lumot + dizayn)
function fieldHtml(f, v) {
  const id = 'f-' + f.k, val = esc(v ?? f.def ?? '');
  if (f.type === 'seg') return `<div class="fld" data-k="${f.k}"><label>${esc(f.label)}</label><div class="seg">${f.opts.map(([k, l]) => `<button type="button" data-seg="${f.k}" data-v="${k}" class="${(v ?? f.def) === k ? 'on' : ''}">${esc(l)}</button>`).join('')}</div></div>`;
  if (f.type === 'toggle') return `<div class="fld" data-k="${f.k}"><label class="tgl"><input type="checkbox" id="${id}" data-in="${f.k}" ${v ? 'checked' : ''}><span></span>${esc(f.label)}</label></div>`;
  if (f.type === 'textarea') return `<div class="fld" data-k="${f.k}"><label for="${id}">${esc(f.label)}${f.req ? ' <i>*</i>' : ''}</label><textarea id="${id}" data-in="${f.k}" rows="4" maxlength="${f.max || 1000}" placeholder="${esc(f.ph || '')}">${val}</textarea></div>`;
  const type = f.type === 'password' ? 'text' : f.type === 'url' ? 'url' : f.type === 'tel' ? 'tel' : f.type === 'email' ? 'email' : 'text';
  return `<div class="fld" data-k="${f.k}"><label for="${id}">${esc(f.label)}${f.req ? ' <i>*</i>' : ''}</label><div class="inrow"><input id="${id}" data-in="${f.k}" type="${type}" value="${val}" placeholder="${esc(f.ph || '')}" autocomplete="off" autocapitalize="off" spellcheck="false" ${f.mode ? `inputmode="${f.mode}"` : ''}>${f.geo ? `<button type="button" class="mini" data-geo>${SV.pin}<span>Joriy joy</span></button>` : ''}</div></div>`;
}
function editor(src) {
  const isNew = !src.id, t = T[src.type];
  const E = { id: src.id || rid(), type: src.type, name: src.name || '', named: !!(src.id || src.name), fields: { ...(src.fields || {}) }, design: { ...defaultDesign(), ...(src.design || {}) }, content: src.content || '', err: '', tab: 'data', dyn: src.dyn || null };
  t.fields.forEach(f => { if (f.def !== undefined && E.fields[f.k] === undefined) E.fields[f.k] = f.def; });
  shell(isNew ? t.title + ' QR' : 'Tahrirlash', `
  <div class="pv-card"><div class="pv" id="pv"></div><div class="pv-st" id="pvst"></div></div>
  <div class="tabs"><button data-tab="data" class="on">Ma’lumot</button><button data-tab="design">Dizayn</button></div>
  <section id="tab-data">
    <div class="fld"><label for="f-name">QR nomi</label><input id="f-name" value="${esc(E.name)}" maxlength="60" placeholder="Masalan: Do‘kon Wi‑Fi"></div>
    <div id="flds"></div><p class="ferr" id="ferr"></p>
    ${E.dyn ? `<p class="note">${SV.dyn}<span>Bu Dynamic QR. Havolani o‘zgartirsangiz, chop etilgan QR ham yangi manzilga olib boradi.</span></p>` : ''}
  </section>
  <section id="tab-design" hidden></section>`, { foot: `<button class="btn pri wide" id="save">${isNew ? 'Saqlash' : 'O‘zgarishlarni saqlash'}</button>` });
  const pv = $('#pv'), pvst = $('#pvst'); let q = null, vT = 0, vSeq = 0, rT = 0;
  const content = () => (E.dyn ? st.S.base + E.dyn.slug : E.content);
  function compute() {
    try { E.content = t.encode(E.fields); E.err = ''; } catch (e) { E.err = e.message; }
    if (!E.err) { const c = capacity(content(), E.design); if (!c.ok) E.err = `Ma’lumot QR sig‘imidan oshdi (${c.n}/${c.cap} bayt). Matnni qisqartiring${E.design.logo !== 'none' ? ' yoki logoni olib tashlang' : ''}.`; }
    if (!E.named) E.name = ''; $('#ferr').textContent = E.err && E.touched ? E.err : '';
  }
  function draw() {
    compute(); clearTimeout(rT); rT = setTimeout(() => {
      const c = content();
      if (!c || E.err) { pv.innerHTML = `<div class="pv-empty">${icon(E.type)}<span>Ma’lumotni kiriting — QR shu yerda paydo bo‘ladi</span></div>`; q = null; status(); return; }
      if (q) { try { q.update(options(c, E.design, 260, 'svg')); } catch { q = mount(pv, c, E.design, 260); } } else q = mount(pv, c, E.design, 260);
      status();
    }, 90);
  }
  function status() {
    const c = content(), k = contrast(E.design), notes = [];
    if (!c || E.err) { pvst.innerHTML = ''; return; }
    if (k.inverted) notes.push('Teskari ranglar: QR rangi fondan ochroq. Ba’zi skanerlar o‘qimaydi.');
    else if (k.weak) notes.push(`Kontrast past (${k.r}:1). QR rangini to‘qroq yoki fonni ochroq qiling.`);
    if (c.length > 900) notes.push('Ma’lumot juda ko‘p — QR zich bo‘ladi. Kattaroq chop eting.');
    pvst.innerHTML = `<span class="chk wait"><i class="spin s"></i>Skanerlanishi tekshirilmoqda…</span>${notes.map(n => `<span class="chk bad">${SV.warn}${esc(n)}</span>`).join('')}`;
    clearTimeout(vT); const seq = ++vSeq; E.verified = null;
    vT = setTimeout(async () => {
      let r; try { r = await verify(c, E.design); } catch { r = { ok: false, err: 1 }; }
      if (seq !== vSeq) return;
      const el = $('.chk.wait', pvst); if (!el) return;
      E.verified = r.err ? undefined : r.ok;
      el.outerHTML = r.ok ? `<span class="chk ok">${SV.ok}Skanerlanadi — tekshirildi</span>` : `<span class="chk bad">${SV.warn}${r.err ? 'Tekshirib bo‘lmadi (skaner kutubxonasi yuklanmadi)' : 'O‘qilmadi: kontrastni oshiring, logoni kichraytiring yoki boshqa shakl tanlang'}</span>`;
    }, 450);
  }
  function renderFields() {
    $('#flds').innerHTML = t.fields.filter(f => !f.show || f.show(E.fields)).map(f => fieldHtml(f, E.fields[f.k])).join('');
  }
  renderFields(); compute(); draw();
  const nameIn = $('#f-name');
  nameIn.addEventListener('input', () => { E.name = nameIn.value; E.named = !!nameIn.value.trim(); });
  $('#tab-data').addEventListener('input', e => {
    const k = e.target.dataset.in; if (!k) return;
    E.fields[k] = e.target.type === 'checkbox' ? e.target.checked : e.target.value; E.touched = true; compute(); draw();
  });
  $('#tab-data').addEventListener('click', e => {
    const b = e.target.closest('[data-seg]');
    if (b) { E.fields[b.dataset.seg] = b.dataset.v; renderFields(); compute(); draw(); return; }
    const g = e.target.closest('[data-geo]');
    if (g) {
      if (!navigator.geolocation) return toast('Qurilma joylashuvni aniqlay olmaydi', 1);
      g.classList.add('busy');
      navigator.geolocation.getCurrentPosition(p => { g.classList.remove('busy'); E.fields.lat = p.coords.latitude.toFixed(6); E.fields.lng = p.coords.longitude.toFixed(6); renderFields(); compute(); draw(); toast('Joylashuv aniqlandi'); },
        er => { g.classList.remove('busy'); toast(er.code === 1 ? 'Joylashuvga ruxsat berilmadi' : 'Joylashuvni aniqlab bo‘lmadi', 1); }, { enableHighAccuracy: true, timeout: 12000 });
    }
  });
  $$('[data-tab]').forEach(b => b.addEventListener('click', () => {
    E.tab = b.dataset.tab; $$('[data-tab]').forEach(x => x.classList.toggle('on', x === b));
    $('#tab-data').hidden = E.tab !== 'data'; $('#tab-design').hidden = E.tab !== 'design';
    if (E.tab === 'design') designPanel();
  }));
  function designPanel() {
    const d = E.design, c = content() || 'https://olam-miniapp.vercel.app';
    const chips = (key, list) => `<div class="chips">${list.map(([k, l]) => `<button type="button" data-d="${key}" data-v="${k}" class="${d[key] === k ? 'on' : ''}">${esc(l)}</button>`).join('')}</div>`;
    const col = (key, label) => `<label class="col"><input type="color" data-dc="${key}" value="${d[key] || '#000000'}"><span>${esc(label)}</span><code>${esc((d[key] || '').toUpperCase())}</code></label>`;
    $('#tab-design').innerHTML = `
      <h4>Tayyor shablonlar</h4><div class="tpls">${TEMPLATES.map(x => `<button type="button" class="tpl ${d.tpl === x.id ? 'on' : ''}" data-tpl="${x.id}"><span class="tq" data-tq="${x.id}"></span><small>${esc(x.name)}</small></button>`).join('')}</div>
      <h4>Ranglar</h4><div class="cols">${col('fg', 'QR rangi')}${col('bg', 'Fon rangi')}</div>
      <label class="tgl"><input type="checkbox" data-dt="grad" ${d.fg2 ? 'checked' : ''}><span></span>Gradient</label>${d.fg2 ? `<div class="cols">${col('fg2', 'Ikkinchi rang')}</div>` : ''}
      <label class="tgl"><input type="checkbox" data-dt="eye" ${d.eye ? 'checked' : ''}><span></span>Burchaklar alohida rangda</label>${d.eye ? `<div class="cols">${col('eye', 'Burchak rangi')}</div>` : ''}
      <h4>Nuqtalar shakli</h4>${chips('dot', DOTS)}
      <h4>Burchak ramkasi</h4>${chips('cs', CORNERS)}
      <h4>Burchak markazi</h4>${chips('cd', CDOTS)}
      <h4>Markazdagi logo</h4><div class="chips"><button type="button" data-logo="none" class="${d.logo === 'none' ? 'on' : ''}">Yo‘q</button><button type="button" data-logo="one" class="${d.logo === 'one' ? 'on' : ''}"><img src="../assets/one-icon.png" alt="">Olam</button><button type="button" data-logo="pick" class="${d.logo === 'custom' ? 'on' : ''}">${SV.img}${d.logo === 'custom' ? 'Rasm ✓' : 'Rasm yuklash'}</button></div>
      <input type="file" accept="image/*" id="logo-file" class="vh" aria-label="Rasm fayli">
      ${d.logo !== 'none' ? `<label class="rng"><span>Logo o‘lchami</span><input type="range" min="0.15" max="0.4" step="0.01" value="${d.logoSize}" data-dr="logoSize"><b>${Math.round(d.logoSize * 100)}%</b></label><p class="hint">Logo QR ma’lumotini yopmasligi uchun xatoga chidamlilik avtomatik “H” (30%) darajaga oshiriladi va logo ostidagi nuqtalar olib tashlanadi.</p>` : ''}
      <h4>Chet bo‘shlig‘i</h4>${chips('margin', MARGINS.map(([k, l]) => [k, l]))}
      <h4>Yuklab olish o‘lchami</h4><div class="chips">${SIZES.map(s => `<button type="button" data-size="${s}" class="${d.size === s ? 'on' : ''}">${s}×${s}</button>`).join('')}</div>
      <button type="button" class="btn ghost wide sm" data-reset>Standart dizaynga qaytarish</button>`;
    TEMPLATES.forEach(x => mount($(`[data-tq="${x.id}"]`), c, { ...x.d, logoData: d.logoData, logo: x.d.logo }, 76));
  }
  const setD = (patch, re = true) => { Object.assign(E.design, patch); if (!('tpl' in patch)) E.design.tpl = ''; draw(); if (re) designPanel(); };
  const dz = $('#tab-design');
  dz.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.tpl) return setD(fromTemplate(b.dataset.tpl, E.design));
    if (b.dataset.d) return setD({ [b.dataset.d]: b.dataset.v });
    if (b.dataset.size) return setD({ size: +b.dataset.size });
    if (b.dataset.reset) return setD({ ...defaultDesign() });
    if (b.dataset.logo === 'none' || b.dataset.logo === 'one') return setD({ logo: b.dataset.logo });
    if (b.dataset.logo === 'pick') $('#logo-file').click();
  });
  dz.addEventListener('input', e => {
    const el = e.target;
    if (el.dataset.dc) { E.design[el.dataset.dc] = el.value; E.design.tpl = ''; const code = el.parentElement.querySelector('code'); if (code) code.textContent = el.value.toUpperCase(); draw(); }
    if (el.dataset.dr) { E.design[el.dataset.dr] = +el.value; el.parentElement.querySelector('b').textContent = Math.round(el.value * 100) + '%'; draw(); }
  });
  dz.addEventListener('change', async e => {
    const el = e.target;
    if (el.dataset.dt === 'grad') setD({ fg2: el.checked ? '#14051f' : '' });
    if (el.dataset.dt === 'eye') setD({ eye: el.checked ? '#7c3aed' : '' });
    if (el.id === 'logo-file' && el.files[0]) {
      try { const data = await logoData(el.files[0]); setD({ logo: 'custom', logoData: data, logoSize: Math.min(E.design.logoSize, 0.3) }); toast('Logo qo‘shildi'); }
      catch (er) { toast(er.message, 1); }
      el.value = '';
    }
  });
  $('#save').addEventListener('click', e => busy(e.currentTarget, async () => {
    E.touched = true; compute();
    if (E.err) { $('#ferr').textContent = E.err; if (E.tab !== 'data') $('[data-tab="data"]').click(); throw new Error(E.err); }
    const k = contrast(E.design);
    if (E.verified === null) { const r = await verify(content(), E.design).catch(() => ({ err: 1 })); E.verified = r.err ? undefined : r.ok; }
    if ((k.weak || k.inverted || E.verified === false) && !(await confirmBox('QR o‘qilmasligi mumkin', 'Dizayn skanerlanish ishonchliligini pasaytirmoqda. Baribir saqlaysizmi?', 'Saqlash'))) return;
    const it = await st.save({ id: E.id, type: E.type, name: (E.name || '').trim() || t.name(E.fields) || t.title, fields: E.fields, content: E.content, design: E.design });
    if (E.dyn && /^https?:\/\//i.test(E.content) && E.content !== E.dyn.target) await st.dyn(it.id, { target: E.content });
    haptic('success'); toast('Saqlandi');
    history.replaceState(null, '', '#/qr/' + it.id); route();
  }));
}
async function logoData(file) {
  if (!/^image\//.test(file.type)) throw new Error('Rasm faylini tanlang');
  if (file.size > 15e6) throw new Error('Rasm juda katta (15 MB dan oshmasin)');
  const bmp = await createImageBitmap(file).catch(() => { throw new Error('Rasmni ochib bo‘lmadi'); });
  for (const [px, fmt, qq] of [[220, 'image/webp', 0.86], [180, 'image/webp', 0.8], [160, 'image/png'], [140, 'image/jpeg', 0.82], [110, 'image/jpeg', 0.75]]) {
    const k = Math.min(1, px / Math.max(bmp.width, bmp.height)), c = document.createElement('canvas');
    c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    const x = c.getContext('2d'); if (fmt === 'image/jpeg') { x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); }
    x.drawImage(bmp, 0, 0, c.width, c.height);
    const url = c.toDataURL(fmt, qq);
    if (url.startsWith('data:' + fmt) && url.length < 42000) return url;
  }
  throw new Error('Rasmni siqib bo‘lmadi. Boshqa rasm tanlang.');
}

// ------------------------------------------------------------ QR sahifasi: ko‘rish, yuklab olish, ulashish, dynamic
function detail(it) {
  const t = T[it.type], d = it.design || defaultDesign(), canDyn = t.dyn && /^https?:\/\//i.test(it.content);
  const fmt = { f: localStorage.getItem('oneqr:fmt') || 'png', s: d.size || 1024 };
  shell(it.name, `
  <div class="pv-card big"><div class="pv" id="pv"></div><div class="pv-st" id="pvst"><span class="chk wait"><i class="spin s"></i>Tekshirilmoqda…</span></div></div>
  <div class="meta"><span class="pill">${icon(it.type, 's')}${esc(t.title)}</span>${it.dyn ? `<span class="pill pri">${SV.dyn}Dynamic</span>` : ''}<span class="dim">${fmtD(it.created)}</span></div>
  <div class="box"><h4>Yuklab olish</h4>
    <div class="seg" id="fmt">${['png', 'jpg', 'svg'].map(f => `<button data-f="${f}" class="${fmt.f === f ? 'on' : ''}">${f.toUpperCase()}</button>`).join('')}</div>
    <div class="seg sm" id="sz">${SIZES.map(s => `<button data-s="${s}" class="${fmt.s === s ? 'on' : ''}">${s}px</button>`).join('')}</div>
    <button class="btn pri wide" id="dl">${SV.dl}<span>Yuklab olish</span></button>
    ${tg?.initData ? `<button class="btn ghost wide" id="tochat">${icon('telegram', 's')}<span>Telegram chatga yuborish</span></button>` : ''}
  </div>
  <div class="box"><h4>Ulashish</h4><div class="shares">
    <button data-sh="native">${SV.share}<span>Ulashish</span></button>
    <button data-sh="tg">${icon('telegram')}<span>Telegram</span></button>
    <button data-sh="wa">${icon('whatsapp')}<span>WhatsApp</span></button>
    <button data-sh="copy">${SV.copy}<span>Nusxalash</span></button>
  </div></div>
  <div class="box"><h4>${it.dyn ? 'Ochiladigan manzil' : 'QR ichidagi ma’lumot'}</h4><pre class="data" id="qdata">${esc(it.dyn ? it.dyn.target : it.content)}</pre>${it.dyn ? `<p class="hint">QR rasmida qisqa havola: <b>${esc(st.dynLink(it))}</b></p>` : ''}</div>
  ${canDyn || it.dyn ? `<div class="box" id="dynbox"></div>` : ''}
  <div class="row3">
    <button class="btn ghost" id="fv">${it.fav ? SV.starF : SV.star}<span>${it.fav ? 'Sevimli' : 'Sevimlilarga'}</span></button>
    <a class="btn ghost" href="#/edit/${it.id}">${SV.edit}<span>Tahrirlash</span></a>
    <button class="btn ghost danger-t" id="rm">${SV.trash}<span>O‘chirish</span></button>
  </div>`);
  const content = st.qrContent(it);
  mount($('#pv'), content, d, 300);
  verify(content, d).then(r => { const el = $('#pvst'); if (el) el.innerHTML = r.ok ? `<span class="chk ok">${SV.ok}Skanerlanadi — tekshirildi</span>` : `<span class="chk bad">${SV.warn}Skaner o‘qimadi. Dizaynni o‘zgartirib ko‘ring.</span>`; }).catch(() => { const el = $('#pvst'); if (el) el.innerHTML = ''; });
  $('#fmt').addEventListener('click', e => { const b = e.target.closest('[data-f]'); if (!b) return; fmt.f = b.dataset.f; localStorage.setItem('oneqr:fmt', fmt.f); $$('#fmt button').forEach(x => x.classList.toggle('on', x === b)); });
  $('#sz').addEventListener('click', e => { const b = e.target.closest('[data-s]'); if (!b) return; fmt.s = +b.dataset.s; $$('#sz button').forEach(x => x.classList.toggle('on', x === b)); });
  const blob = () => exportBlob(content, d, fmt.f, fmt.s);
  $('#dl').addEventListener('click', e => busy(e.currentTarget, async () => {
    const b = await blob();
    modal(`<h3>Yuklab olishdan oldin</h3><div class="prev"><img src="${URL.createObjectURL(b)}" alt="QR"></div><p class="sub">${fmt.f.toUpperCase()} · ${fmt.s}×${fmt.s} px · ${Math.max(1, Math.round(b.size / 1024))} KB</p><div class="row2"><button class="btn ghost" data-close>Bekor qilish</button><button class="btn pri" id="dl2">${SV.dl}<span>Yuklab olish</span></button></div>`,
      (w, close) => $('#dl2', w).addEventListener('click', ev => busy(ev.currentTarget, async () => { await deliver(b, fileName(it, fmt.f), it.name + ' — Olam QR'); close(); })));
  }));
  $('#tochat')?.addEventListener('click', e => busy(e.currentTarget, async () => { await st.sendToChat(await blob(), fileName(it, fmt.f), it.name + ' — Olam QR'); toast('Telegram chatingizga yuborildi'); }));
  const shareText = /^https?:\/\//i.test(content) ? content : it.content;
  $('.shares').addEventListener('click', e => {
    const b = e.target.closest('[data-sh]'); if (!b) return; const k = b.dataset.sh;
    if (k === 'copy') return copy(shareText, 'Ma’lumot nusxalandi');
    if (k === 'tg') return openUrl(/^https?:\/\//i.test(shareText) ? `https://t.me/share/url?url=${encodeURIComponent(shareText)}&text=${encodeURIComponent(it.name)}` : `https://t.me/share/url?url=${encodeURIComponent(' ')}&text=${encodeURIComponent(shareText)}`);
    if (k === 'wa') return openUrl('https://wa.me/?text=' + encodeURIComponent(/^https?:\/\//i.test(shareText) ? it.name + '\n' + shareText : shareText));
    busy(b, async () => {
      const png = await exportBlob(content, d, 'png', 1024), file = new File([png], fileName(it, 'png'), { type: 'image/png' });
      if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file], title: it.name }); } catch (er) { if (er.name !== 'AbortError') throw er; } }
      else if (tg?.initData) { await st.sendToChat(png, fileName(it, 'png'), it.name + ' — Olam QR'); toast('Rasm chatingizga yuborildi — u yerdan istalgan joyga ulashing'); }
      else if (navigator.share) await navigator.share({ title: it.name, text: shareText }).catch(() => {});
      else { await deliver(png, fileName(it, 'png')); }
    });
  });
  $('#fv').addEventListener('click', e => busy(e.currentTarget, async () => { const v = !it.fav; await st.fav(it.id, v); it.fav = v; toast(v ? 'Sevimlilarga qo‘shildi' : 'Sevimlilardan olindi'); const y = window.scrollY; route(); window.scrollTo(0, y); }));
  $('#rm').addEventListener('click', async () => {
    if (!(await confirmBox('QR o‘chirilsinmi?', it.dyn ? 'Bu Dynamic QR. O‘chirilsa, chop etilgan QR ishlamay qoladi.' : '“' + it.name + '” butunlay o‘chiriladi.', 'O‘chirish', true))) return;
    try { await st.del(it.id); toast('O‘chirildi'); location.hash = '#/my'; } catch (er) { toast(er.message, 1); }
  });
  if ($('#dynbox')) dynBox(it);
}
async function dynBox(it) {
  const box = $('#dynbox');
  if (!it.dyn) {
    box.innerHTML = `<h4>${SV.dyn}Dynamic QR</h4><p class="sub">QR rasmini o‘zgartirmasdan manzilni keyin almashtirish, skanerlashlar sonini ko‘rish va vaqtincha o‘chirish imkoniyati. QR qisqa havolaga o‘tadi: <b>${esc(S.base)}…</b></p>${st.online() ? `<button class="btn dark wide" id="mkdyn">Dynamic QR’ga aylantirish</button><p class="hint">Diqqat: avval chop etilgan oddiy QR o‘zgarmaydi — yangi rasmni yuklab oling. Hozircha ${S.plan.dyn} ta Dynamic QR bepul.</p>` : `<p class="note warnn">${SV.warn}<span>Dynamic QR uchun hisob kerak: @onesuperapp orqali oching.</span></p>`}`;
    $('#mkdyn')?.addEventListener('click', e => busy(e.currentTarget, async () => { await st.dyn(it.id, { target: it.content }); toast('Dynamic QR yoqildi'); route(); }));
    return;
  }
  const dy = it.dyn;
  box.innerHTML = `<h4>${SV.dyn}Dynamic QR</h4>
    <div class="fld"><label>Yo‘naltirish manzili</label><div class="inrow"><input id="dyn-t" type="url" value="${esc(dy.target)}" autocomplete="off"><button class="mini pri" id="dyn-s">Saqlash</button></div></div>
    <label class="tgl"><input type="checkbox" id="dyn-a" ${dy.active ? 'checked' : ''}><span></span>${dy.active ? 'Faol — skanerlaganda ochiladi' : 'Vaqtincha o‘chirilgan'}</label>
    <div class="stats" id="stats"><div><b>${dy.scans}</b><small>Jami skanerlash</small></div><div><b>${dy.last ? fmtD(dy.last) : '—'}</b><small>Oxirgi skanerlash</small></div></div><div class="bars" id="bars"></div>`;
  $('#dyn-s').addEventListener('click', e => busy(e.currentTarget, async () => {
    const v = $('#dyn-t').value.trim(); if (!/^https?:\/\/\S+\.\S+/i.test(v)) throw new Error('Havola https:// bilan boshlansin');
    await st.dyn(it.id, { target: v }); const q = $('#qdata'); if (q) q.textContent = v; toast('Manzil yangilandi — QR rasmi o‘zgarmaydi');
  }));
  $('#dyn-a').addEventListener('change', async e => { try { await st.dyn(it.id, { active: e.target.checked }); toast(e.target.checked ? 'QR yoqildi' : 'QR vaqtincha o‘chirildi'); e.target.closest('label').lastChild.textContent = e.target.checked ? 'Faol — skanerlaganda ochiladi' : 'Vaqtincha o‘chirilgan'; } catch (er) { e.target.checked = !e.target.checked; toast(er.message, 1); } });
  try {
    const s = await st.stats(it.id), days = [];
    for (let i = 13; i >= 0; i--) { const dd = new Date(Date.now() + 5 * 3600e3 - i * 864e5).toISOString().slice(0, 10); days.push([dd, (s.days.find(x => x.d === dd) || {}).n || 0]); }
    const mx = Math.max(1, ...days.map(x => x[1]));
    const el = $('#bars'); if (el) el.innerHTML = `<div class="bw">${days.map(([dd, n]) => `<i title="${dd}: ${n}" style="height:${Math.max(3, Math.round(n / mx * 100))}%" class="${n ? '' : 'z'}"></i>`).join('')}</div><small class="dim">So‘nggi 14 kun</small>`;
    const sb = $('#stats b'); if (sb) sb.textContent = s.total;
  } catch {}
}

// ------------------------------------------------------------ ro‘yxatlar
function library(kind) {
  const F = { q: '', type: '' };
  shell(kind === 'fav' ? 'Sevimlilar' : 'Mening QR kodlarim', `
    <div class="search"><input id="q" type="search" placeholder="Nomi yoki ma’lumot bo‘yicha qidirish"></div>
    <div class="chips scroll" id="tf"></div><div class="rows" id="list"></div>`, { foot: kind === 'my' ? `<a class="btn pri wide" href="#/new">${SV.plus}<span>Yangi QR yaratish</span></a>` : '' });
  const base = () => S.items.filter(x => kind !== 'fav' || x.fav);
  const used = [...new Set(base().map(x => x.type))];
  $('#tf').innerHTML = used.length > 1 ? `<button data-t="" class="on">Hammasi</button>${used.map(k => `<button data-t="${k}">${esc(T[k].title)}</button>`).join('')}` : '';
  function draw() {
    const q = F.q.toLowerCase(), list = base().filter(x => (!F.type || x.type === F.type) && (!q || (x.name + ' ' + x.content).toLowerCase().includes(q)));
    $('#list').innerHTML = list.length ? list.map(row).join('') : `<div class="empty">${kind === 'fav' ? SV.star : SV.list}<b>${S.items.length && (q || F.type) ? 'Hech narsa topilmadi' : kind === 'fav' ? 'Sevimli QR yo‘q' : 'Hali QR yaratilmagan'}</b><span>${kind === 'fav' ? 'QR kod yonidagi yulduzchani bosing.' : 'Birinchi QR kodingizni yarating.'}</span></div>`;
    thumbs($('#list')); bindRows($('#list'));
  }
  $('#q').addEventListener('input', e => { F.q = e.target.value; draw(); });
  $('#tf').addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (!b) return; F.type = b.dataset.t; $$('#tf button').forEach(x => x.classList.toggle('on', x === b)); draw(); });
  draw();
}
const KIND = { create: ['Yaratildi', SV.plus], edit: ['Tahrirlandi', SV.edit], delete: ['O‘chirildi', SV.trash], scan: ['Skanerlandi', SV.scan] };
function history_() {
  shell('QR tarixi', `<div class="tl" id="tl"></div>`, { foot: S.hist.length ? `<button class="btn ghost wide" id="clr">${SV.trash}<span>Tarixni tozalash</span></button>` : '' });
  if (!S.hist.length) { $('#tl').innerHTML = `<div class="empty">${SV.clock}<b>Tarix bo‘sh</b><span>Yaratilgan, tahrirlangan va skanerlangan QR kodlar shu yerda ko‘rinadi.</span></div>`; return; }
  let last = '';
  $('#tl').innerHTML = S.hist.map((h, i) => {
    const dd = fmtDay(h.ts), head = dd !== last ? `<h4 class="tlh">${esc(dd)}</h4>` : ''; last = dd;
    const [lab, ic] = KIND[h.kind] || ['', SV.clock], live = h.qid && S.items.some(x => x.id === h.qid);
    return `${head}<button class="tli" data-h="${i}" ${h.kind !== 'scan' && !live ? 'disabled' : ''}><span class="k k-${h.kind}">${ic}</span><span class="rt"><b>${esc(h.title || T[h.type]?.title || 'QR')}</b><small>${lab}${h.type && T[h.type] ? ' · ' + esc(T[h.type].title) : ''} · ${new Date(h.ts).toTimeString().slice(0, 5)}</small>${h.content && h.kind === 'scan' ? `<code>${esc(h.content.slice(0, 90))}</code>` : ''}</span></button>`;
  }).join('');
  $('#tl').addEventListener('click', e => {
    const b = e.target.closest('[data-h]'); if (!b) return; const h = S.hist[+b.dataset.h];
    if (h.kind === 'scan') showResult(h.content, false); else if (h.qid) location.hash = '#/qr/' + h.qid;
  });
  $('#clr')?.addEventListener('click', async e => { if (!(await confirmBox('Tarix tozalansinmi?', 'QR kodlaringiz o‘chmaydi, faqat tarix yozuvlari o‘chadi.', 'Tozalash', true))) return; busy(e.target.closest('button'), async () => { await st.histClear(); toast('Tarix tozalandi'); route(); }); });
}

// ------------------------------------------------------------ skaner
function scanner() {
  shell('Skanerlash', `
  <div class="cam" id="cam"><video id="vid" playsinline muted></video><div class="frame"><i></i><i></i><i></i><i></i><span class="laser"></span></div>
    <div class="cam-idle" id="idle">${SV.cam}<b>QR kodni kameraga tuting</b><span>Kamera faqat skanerlash uchun ishlatiladi, rasm hech qayerga yuborilmaydi.</span><button class="btn pri" id="start">${SV.cam}<span>Kamerani yoqish</span></button></div>
    <button class="ib torch" id="torch" hidden aria-label="Chiroq">${SV.bolt}</button></div>
  <p class="ferr" id="camerr"></p>
  <div class="row2 sc-acts"><button class="btn ghost" id="gal">${SV.img}<span>Galereyadan tanlash</span></button>${tg?.showScanQrPopup && tg.isVersionAtLeast?.('6.4') ? `<button class="btn ghost" id="tgscan">${icon('telegram', 's')}<span>Telegram skaneri</span></button>` : ''}</div>
  <input type="file" accept="image/*" id="gfile" class="vh" aria-label="Rasm fayli">
  <p class="hint c">Wi‑Fi, kontakt, telefon, email, joylashuv, havola va matnli QR kodlar avtomatik aniqlanadi.</p>`);
  let stream = null, raf = 0, alive = true, track = null, torchOn = false, busyDec = false, lastT = 0;
  const vid = $('#vid');
  async function start() {
    $('#camerr').textContent = '';
    if (!navigator.mediaDevices?.getUserMedia) { $('#camerr').textContent = 'Bu qurilmada kamera orqali skanerlash ishlamaydi. Galereyadan rasm tanlang.'; return; }
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
      if (!alive) return stop();
      vid.srcObject = stream; await vid.play(); $('#idle').hidden = true; $('#cam').classList.add('live');
      track = stream.getVideoTracks()[0];
      try { if (track.getCapabilities?.().torch) $('#torch').hidden = false; } catch {}
      loadJsQR().catch(() => {}); loop();
    } catch (e) {
      const denied = e.name === 'NotAllowedError' || e.name === 'SecurityError';
      $('#camerr').innerHTML = denied ? 'Kamera ruxsati berilmadi. Telefon sozlamalarida Telegram (yoki brauzer) uchun kameraga ruxsat bering — yoki pastdagi <b>Galereyadan tanlash</b> tugmasidan foydalaning.' : e.name === 'NotFoundError' ? 'Kamera topilmadi. Galereyadan rasm tanlang.' : 'Kamerani ochib bo‘lmadi. Galereyadan rasm tanlang.';
    }
  }
  function loop() {
    if (!alive || !stream) return;
    raf = requestAnimationFrame(loop);
    const now = performance.now(); if (busyDec || now - lastT < 160 || vid.readyState < 2 || !vid.videoWidth) return;
    lastT = now; busyDec = true;
    decode(vid, vid.videoWidth, vid.videoHeight).then(txt => { busyDec = false; if (txt && alive) { haptic('success'); stop(); showResult(txt, true); } }).catch(() => { busyDec = false; });
  }
  function stop() { cancelAnimationFrame(raf); if (stream) stream.getTracks().forEach(t => t.stop()); stream = null; track = null; $('#cam')?.classList.remove('live'); const i = $('#idle'); if (i) i.hidden = false; const tb = $('#torch'); if (tb) tb.hidden = true; }
  cleanup = () => { alive = false; stop(); };
  $('#start').addEventListener('click', start);
  $('#torch').addEventListener('click', async () => { try { torchOn = !torchOn; await track.applyConstraints({ advanced: [{ torch: torchOn }] }); $('#torch').classList.toggle('on', torchOn); } catch { toast('Chiroqni yoqib bo‘lmadi', 1); } });
  $('#gal').addEventListener('click', () => $('#gfile').click());
  $('#gfile').addEventListener('change', async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    const b = $('#gal'); b.classList.add('busy');
    try { const txt = await decodeBlob(f); if (txt) { haptic('success'); stop(); showResult(txt, true); } else toast('Rasmda QR kod topilmadi. Aniqroq rasm tanlang.', 1); }
    catch { toast('Rasmni o‘qib bo‘lmadi', 1); } finally { b.classList.remove('busy'); }
  });
  $('#tgscan')?.addEventListener('click', () => {
    stop();
    try { tg.showScanQrPopup({ text: 'QR kodni ramkaga tuting' }, txt => { if (txt) { try { tg.closeScanQrPopup(); } catch {} setTimeout(() => showResult(txt, true), 50); return true; } }); } catch { toast('Telegram skanerini ochib bo‘lmadi', 1); }
  });
}
function showResult(txt, fresh) {
  const r = detect(txt);
  if (fresh) st.histScan(r, txt);
  const risk = r.url && /^https?:/i.test(r.url) ? linkRisk(r.url) : r.odd ? { level: 'warn', notes: ['Bu oddiy sayt havolasi emas. Faqat ishonsangiz oching.'] } : null;
  const acts = [];
  if (r.url) acts.push(`<button class="btn ${risk?.level === 'warn' ? 'danger' : 'pri'} wide" data-a="open">${risk?.level === 'warn' ? SV.warn : SV.go}<span>${r.type === 'location' ? 'Xaritada ochish' : 'Havolani ochish'}</span></button>`);
  if (r.type === 'wifi') acts.push(`<p class="hint">Ulanish: telefon sozlamalari → Wi‑Fi → “${esc(r.rows[0][1])}” tarmog‘ini tanlang va parolni kiriting. Ko‘p telefonlar kameradan to‘g‘ridan‑to‘g‘ri ulanadi.</p>`);
  if (r.copy) acts.push(`<button class="btn pri wide" data-a="copy2">${SV.copy}<span>${esc(r.copyLabel)}</span></button>`);
  if (r.tel) acts.push(`<button class="btn ${r.type === 'phone' ? 'pri' : 'ghost'} wide" data-a="call">${icon('phone', 's')}<span>Qo‘ng‘iroq qilish</span></button>`);
  if (r.vcard) acts.push(`<button class="btn pri wide" data-a="vcf">${icon('contact', 's')}<span>Kontaktni saqlash (.vcf)</span></button>`);
  if (r.mail) acts.push(`<button class="btn pri wide" data-a="mail">${icon('email', 's')}<span>Email yozish</span></button>`);
  if (r.sms) acts.push(`<button class="btn pri wide" data-a="sms">${icon('text', 's')}<span>SMS yozish</span></button>`);
  acts.push(`<div class="row2"><button class="btn ghost" data-a="copy">${SV.copy}<span>Nusxalash</span></button><button class="btn ghost" data-a="keep">${SV.plus}<span>QR sifatida saqlash</span></button></div>`);
  modal(`<div class="res-h"><span class="ti">${icon(r.type)}</span><div><small>${fresh ? 'Aniqlandi' : 'Skanerlangan'} · ${esc(T[r.type]?.title || 'Matn')}</small><h3>${esc(r.title)}</h3></div></div>
    <dl class="kv">${r.rows.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
    ${risk ? `<div class="risk ${risk.level}">${risk.level === 'safe' ? SV.ok : SV.warn}<div><b>${risk.level === 'safe' ? 'Ishonchli manzil' : risk.level === 'warn' ? 'Ehtiyot bo‘ling' : 'Noma’lum sayt'}${risk.host ? ' · ' + esc(risk.host) : ''}</b>${risk.notes.map(n => `<span>${esc(n)}</span>`).join('')}</div></div>` : ''}
    <div class="acts2">${acts.join('')}</div>${fresh ? `<button class="btn ghost wide sm" data-a="again">${SV.scan}<span>Yana skanerlash</span></button>` : ''}`,
  (w, close) => w.addEventListener('click', async e => {
    const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a;
    if (a === 'open') { if (risk?.level === 'warn' && !(await confirmBox('Havolani ochasizmi?', r.url, 'Baribir ochish', true))) return; openUrl(r.url); }
    if (a === 'copy') copy(txt); if (a === 'copy2') copy(r.copy, 'Nusxalandi');
    if (a === 'call') location.href = 'tel:' + r.tel.replace(/[^\d+]/g, '');
    if (a === 'mail') location.href = r.mail; if (a === 'sms') location.href = r.sms.replace(/^smsto:/i, 'sms:');
    if (a === 'vcf') busy(b, () => deliver(new Blob([r.vcard], { type: 'text/vcard' }), (r.title || 'kontakt').replace(/[^\w]+/g, '-').slice(0, 30) + '.vcf', r.title));
    if (a === 'keep') { close(); keepScanned(txt, r); }
    if (a === 'again') { close(); route(); }
  }));
}
function keepScanned(txt, r) {
  const map = { link: ['link', { url: txt }], telegram: ['link', { url: txt }], instagram: ['link', { url: txt }], whatsapp: ['link', { url: txt }], location: ['link', { url: txt }], payment: r.url ? ['link', { url: txt }] : ['text', { text: txt }] };
  let [type, fields] = r.fields && T[r.type] ? [r.type, r.fields] : map[r.type] || ['text', { text: txt }];
  try { T[type].encode(fields); } catch { type = 'text'; fields = { text: txt }; }
  if (txt.length > 1200) { type = 'text'; fields = { text: txt.slice(0, 1200) }; }
  sessionStorage.setItem('oneqr:prefill', JSON.stringify({ type, fields, name: r.title }));
  location.hash = '#/new/' + type + '?p';
}

// ------------------------------------------------------------ ishga tushirish
(async function boot() {
  app.innerHTML = '<div class="boot"><span class="spin"></span></div>';
  await st.load();
  route();
})();
