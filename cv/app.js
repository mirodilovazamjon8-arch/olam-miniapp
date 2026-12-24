// Olam CV — Professional Resume Builder (Telegram Mini App).
import * as E from './engine.js?v=c1';
import * as P from './pdf.js?v=c1';
import { SAMPLES, COLORS, FREE_COLORS, LETTERS, LETTER_ORDER, letterText, fromCv } from './data.js?v=c1';
import * as st from './store.js?v=c1';
const { S, tg } = st;

try { tg?.ready(); tg?.expand(); tg?.setHeaderColor?.('#ffffff'); tg?.setBackgroundColor?.('#f5f4f9'); tg?.disableVerticalSwipes?.(); } catch {}
const app = document.getElementById('app');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clone = o => JSON.parse(JSON.stringify(o));
const wide = () => matchMedia('(min-width: 960px)').matches;
const haptic = t => { try { tg?.HapticFeedback?.impactOccurred?.(t || 'light'); } catch {} };
const I = {
  back: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',
  plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
  doc: '<svg viewBox="0 0 24 24"><path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 13h6M10 17h6"/></svg>',
  grid: '<svg viewBox="0 0 24 24"><rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/></svg>',
  mail: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="M4 7l8 6 8-6"/></svg>',
  star: '<svg viewBox="0 0 24 24"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/></svg>',
  eye: '<svg viewBox="0 0 24 24"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
  dl: '<svg viewBox="0 0 24 24"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>',
  tg: '<svg viewBox="0 0 24 24"><path d="M21 4L3 11l6 2 2 6 3-4 5 4z"/></svg>',
  share: '<svg viewBox="0 0 24 24"><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="M8.2 11l7.6-3.8M8.2 13l7.6 3.8"/></svg>',
  edit: '<svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>',
  copy: '<svg viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V4H4v12h4"/></svg>',
  trash: '<svg viewBox="0 0 24 24"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>',
  up: '<svg viewBox="0 0 24 24"><path d="M6 15l6-6 6 6"/></svg>',
  down: '<svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg>',
  lock: '<svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/></svg>',
  check: '<svg viewBox="0 0 24 24"><path d="M5 12l5 5 9-10"/></svg>',
  open: '<svg viewBox="0 0 24 24"><path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6"/></svg>',
  cam: '<svg viewBox="0 0 24 24"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>',
  zoomIn: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5M11 8v6M8 11h6"/></svg>',
  zoomOut: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5M8 11h6"/></svg>',
};

// ---------- umumiy UI ----------
let toastT;
function toast(msg, kind = '') { let t = $('#toast'); if (!t) { t = document.createElement('div'); t.id = 'toast'; document.body.append(t); } t.className = 'toast show ' + kind; t.textContent = msg; clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2600); }
function sheet(html, opt = {}) {
  closeSheet();
  const w = document.createElement('div'); w.className = 'sheet-wrap'; w.innerHTML = `<div class="sheet-bg"></div><div class="sheet ${opt.cls || ''}" role="dialog"><div class="sheet-grip"></div>${html}</div>`;
  document.body.append(w); requestAnimationFrame(() => w.classList.add('open'));
  w.querySelector('.sheet-bg').onclick = closeSheet;
  return w.querySelector('.sheet');
}
function closeSheet() { const w = $('.sheet-wrap'); if (w) { w.classList.remove('open'); setTimeout(() => w.remove(), 200); } }
function ask(title, text, okText = 'Ha', danger = false) {
  return new Promise(res => {
    const s = sheet(`<h3>${esc(title)}</h3>${text ? `<p class="muted">${esc(text)}</p>` : ''}<div class="row2"><button class="btn ghost" data-a="no">Bekor qilish</button><button class="btn ${danger ? 'danger' : 'pri'}" data-a="ok">${esc(okText)}</button></div>`);
    s.onclick = e => { const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return; closeSheet(); res(a === 'ok'); };
  });
}
let busyEl;
function busy(on, text = '') { if (on) { busyEl ||= document.createElement('div'); busyEl.className = 'busy'; busyEl.innerHTML = `<div><span class="spin"></span><b>${esc(text)}</b></div>`; document.body.append(busyEl); } else busyEl?.remove(); }
const fmtD = t => { const d = new Date(t), M = ['yan', 'fev', 'mar', 'apr', 'may', 'iyn', 'iyl', 'avg', 'sen', 'okt', 'noy', 'dek']; const today = new Date(); const hm = d.toTimeString().slice(0, 5); if (d.toDateString() === today.toDateString()) return 'bugun ' + hm; return `${d.getDate()} ${M[d.getMonth()]} ${d.getFullYear()}`; };
function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36) + s.length; }
const tplFree = id => !!E.TPL[id]?.free;
const canTpl = id => tplFree(id) || st.premium();

// ---------- jonli ko‘rinishlar ----------
let svgN = 0;
const thumbCache = new Map(); let tq = Promise.resolve();
function thumb(el, data) {
  if (!el) return;
  const key = hash(JSON.stringify(data)); if (el.dataset.k === key && el.firstChild) return; el.dataset.k = key;
  const hit = thumbCache.get(key); if (hit) { el.innerHTML = hit; el.classList.add('ok'); return; }
  tq = tq.then(async () => {
    if (!el.isConnected || el.dataset.k !== key) return;
    try { const L = await P.render(data); const svg = E.toSVG(L.pages[0], { id: 't' + (++svgN) }); if (thumbCache.size > 120) thumbCache.clear(); thumbCache.set(key, svg); if (el.dataset.k === key) { el.innerHTML = svg; el.classList.add('ok'); } }
    catch (e) { console.error(e); el.innerHTML = '<span class="thumb-err">Ko‘rinish yuklanmadi</span>'; }
    await new Promise(r => setTimeout(r, 16));
  });
}
async function pagesInto(el, data, letter) {
  if (!el) return 0;
  const my = (el._seq = (el._seq || 0) + 1);
  try {
    const L = letter ? await P.renderLetter(letter, data) : await P.render(data);
    if (el._seq !== my || !el.isConnected) return 0;
    el.innerHTML = L.pages.map((pg, i) => `<div class="page" data-n="${i + 1} / ${L.pages.length}">${E.toSVG(pg, { id: 'v' + (++svgN) + '_' + i })}</div>`).join('');
    return L.pages.length;
  } catch (e) { console.error(e); el.innerHTML = '<p class="muted pad">Ko‘rinishni chizib bo‘lmadi. Internetni tekshirib, qayta oching.</p>'; return 0; }
}

// ---------- PDF yetkazish ----------
const canShareFiles = () => { try { return !!navigator.canShare && navigator.canShare({ files: [new File([new Uint8Array([37])], 'a.pdf', { type: 'application/pdf' })] }); } catch { return false; } };
async function pdfFor(doc) {
  if (doc.kind === 'cv') {
    if (!canTpl(doc.data.tpl)) { premiumSheet(`«${E.TPL[doc.data.tpl].name}» shabloni Premium’da. Premium muddati tugagan bo‘lsa ham CV’ngiz saqlanadi — bepul shablonga o‘tib PDF olishingiz mumkin.`, doc); return null; }
    return P.makePdf(doc.data);
  }
  if (!st.premium() && !LETTERS[doc.data.tpl]?.free) { premiumSheet('Bu xat shabloni Premium’da. «Standart» shablonga o‘tib PDF olishingiz mumkin.'); return null; }
  return P.makeLetterPdf(doc.data, letterCv(doc.data));
}
async function exportPdf(doc) {
  let r;
  busy(true, 'PDF tayyorlanmoqda…');
  try { r = await pdfFor(doc); } catch (e) { console.error(e); toast('PDF yaratib bo‘lmadi: ' + e.message, 'err'); } finally { busy(false); }
  if (!r) return;
  const file = (r.name || 'Olam CV').replace(/[\\/:*?"<>|]+/g, ' ').trim() + '.pdf';
  const kb = Math.max(1, Math.round(r.bytes.byteLength / 1024));
  const s = sheet(`<h3>PDF tayyor ✅</h3><p class="muted">${esc(file)} · ${r.pages} sahifa · ${kb} KB · A4, matn tanlanadi</p>
    <div class="acts">
      <button class="act" data-a="save">${I.dl}<span><b>Telefonga saqlash</b><small>${st.online() ? 'Telegram yuklab olish oynasi' : 'Qurilmaga yuklab olish'}</small></span></button>
      ${st.online() ? `<button class="act" data-a="chat">${I.tg}<span><b>Telegram chatga yuborish</b><small>Bot PDF’ni sizga yuboradi — u yerdan istalgan kishiga ulashing</small></span></button>` : ''}
      ${canShareFiles() ? `<button class="act" data-a="share">${I.share}<span><b>Ulashish</b><small>Boshqa ilovalarga yuborish</small></span></button>` : ''}
      <button class="act" data-a="open">${I.open}<span><b>PDF’ni ochish</b><small>Brauzerda ko‘rish</small></span></button>
    </div>`);
  s.onclick = async e => {
    const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return;
    const btn = e.target.closest('[data-a]'); btn.classList.add('wait');
    try {
      if (a === 'save') {
        if (st.online() && tg) {
          const { url } = await st.fileLink(r.bytes, file);
          if (tg.isVersionAtLeast?.('8.0') && typeof tg.downloadFile === 'function') await new Promise(ok => { try { tg.downloadFile({ url, file_name: file }, acc => { if (acc) toast('Yuklab olinmoqda…'); ok(); }); } catch { tg.openLink(url); ok(); } });
          else tg.openLink(url);
        } else { const u = URL.createObjectURL(new Blob([r.bytes], { type: 'application/pdf' })); const l = document.createElement('a'); l.href = u; l.download = file; document.body.append(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 30000); toast('PDF yuklab olindi'); }
      } else if (a === 'chat') { await st.sendToChat(r.bytes, file, doc.kind === 'cv' ? '📄 Olam CV · ' + file : '✉️ Olam CV · Motivatsion xat'); toast('Yuborildi! Bot chatini oching ✅'); haptic('medium'); }
      else if (a === 'share') { await navigator.share({ files: [new File([r.bytes], file, { type: 'application/pdf' })], title: file }); }
      else if (a === 'open') {
        if (st.online() && tg) { const { url } = await st.fileLink(r.bytes, file); tg.openLink(url); }
        else window.open(URL.createObjectURL(new Blob([r.bytes], { type: 'application/pdf' })), '_blank');
      }
    } catch (err) { if (err?.name !== 'AbortError') toast(err.message || 'Xatolik', 'err'); }
    finally { btn.classList.remove('wait'); }
  };
}

// ---------- Premium ----------
function premiumSheet(reason, doc) {
  const s = sheet(`<div class="prem-ic">${I.star}</div><h3>Olam CV Premium</h3><p class="muted">${esc(reason || '')}</p>
    <ul class="ticks"><li>Barcha 10 ta professional shablon</li><li>30 tagacha CV va xat saqlash</li><li>Barcha ranglar, shriftlar, 1/2 ustun</li><li>Cover Letter shablonlari</li></ul>
    <div class="row2">${doc && doc.kind === 'cv' ? '<button class="btn ghost" data-a="free">Bepul shablonga o‘tish</button>' : '<button class="btn ghost" data-a="no">Keyinroq</button>'}<a class="btn pri" href="#/premium" data-a="go">Premium’ni ko‘rish</a></div>`);
  s.onclick = e => {
    const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return;
    if (a === 'free' && doc) { const d = clone(doc.data); d.tpl = E.TPL[d.tpl]?.cols === 2 ? 'modern' : 'classic'; st.update(doc.id, d); toast('Shablon: ' + E.TPL[d.tpl].name); route(); }
    closeSheet();
  };
}

// ---------- marshrutlash ----------
let cur = { name: '' };
function go(h) { if (location.hash === h) route(); else location.hash = h; }
addEventListener('hashchange', () => route());
function setBack(show) { try { if (show) tg?.BackButton?.show(); else tg?.BackButton?.hide(); } catch {} }
function goBack() { const parts = location.hash.replace(/^#\/?/, '').split('/'); if (parts[0] === 'edit' && Number(parts[2]) > 1) return go(`#/edit/${parts[1]}/${Number(parts[2]) - 1}`); if (parts[0] === 'letter' && Number(parts[2]) > 1) return go(`#/letter/${parts[1]}/${Number(parts[2]) - 1}`); if (['view'].includes(parts[0]) && parts[1]) { const d = st.get(parts[1]); return go(d?.kind === 'letter' ? `#/letter/${parts[1]}/3` : `#/edit/${parts[1]}/9`); } if (parts[0] === 'sample') return go('#/samples'); go('#/'); }
try { tg?.BackButton?.onClick(goBack); } catch {}
function tt(d) { const t = d?.title || ''; if (d?.kind === 'cv' && (!t || t === 'Mening CV')) { const p = d.data?.p || {}; const n = [p.first, p.last].filter(Boolean).join(' ').trim(); if (n) return (n + (p.headline ? ' — ' + p.headline : '')).slice(0, 80); } return t || 'CV'; }
function shell(title, body, opt = {}) {
  const sync = opt.sync ? `<span class="sync" id="sync"></span>` : '';
  app.innerHTML = `<header class="bar">${opt.home ? `<a class="brand" href="#/"><img src="../assets/one-icon.png" alt=""><b>Olam</b><span>CV</span></a>` : `<button class="ib" id="back" aria-label="Orqaga">${I.back}</button><h1>${esc(title)}</h1>`}${sync}${opt.right || ''}</header><main class="${opt.cls || ''}">${body}</main>`;
  $('#back')?.addEventListener('click', goBack);
  setBack(!opt.home);
  if (opt.sync) paintSync();
  window.scrollTo(0, 0);
}
function paintSync() {
  const el = $('#sync'); if (!el) return;
  const m = { saving: ['Saqlanmoqda…', 'saving'], saved: ['Saqlandi', 'saved'], offline: ['Oflayn — qurilmada saqlandi', 'off'], error: ['Saqlanmadi', 'err'], idle: [st.online() ? 'Saqlangan' : 'Qurilmada', 'saved'] }[S.sync] || ['', ''];
  el.textContent = m[0]; el.className = 'sync ' + m[1];
}
S.listeners.add(() => { paintSync(); if (S.sync === 'error' && S.error) toast(S.error, 'err'); });

function route() {
  closeSheet();
  const parts = location.hash.replace(/^#\/?/, '').split('?')[0].split('/').map(decodeURIComponent);
  const [r, a, b] = parts;
  cur = { name: r || 'home', a, b };
  if (!r) return viewHome();
  if (r === 'new') return viewNew(a);
  if (r === 'edit') return viewEdit(a, Number(b) || 1);
  if (r === 'view') return viewPreview(a);
  if (r === 'my') return viewMy();
  if (r === 'templates') return viewTemplates(a);
  if (r === 'samples') return viewSamples();
  if (r === 'sample') return viewSample(a);
  if (r === 'letters') return viewLetters();
  if (r === 'letter') return a === 'new' ? newLetter() : viewLetter(a, Number(b) || 1);
  if (r === 'premium') return viewPremium(parts.slice(1).join('/'));
  viewHome();
}

// ---------- BOSH SAHIFA ----------
function viewHome() {
  const my = st.cvs(), last = my[0];
  const show = ['manager', 'dev', 'teacher', 'design', 'engineer', 'sales'].map(k => SAMPLES.find(s => s.key === k));
  shell('', `
  <section class="hero">
    <div class="hero-txt"><span class="kicker">Olam · KARYERA</span><h2>Professional rezyume<br>telefoningizda</h2><p>10 ta shablon, 5 til, jonli ko‘rinish va haqiqiy A4 PDF — bir necha daqiqada.</p>
    <a class="btn pri big" href="#/new">${I.plus}<span>Yangi CV yaratish</span></a></div>
    <div class="hero-pages" aria-hidden="true"><div class="hp hp1 thumb" id="hp1"></div><div class="hp hp2 thumb" id="hp2"></div></div>
  </section>
  ${last ? `<a class="resume" href="#/edit/${last.id}/1"><div class="thumb mini" data-doc="${last.id}"></div><div><small>Davom ettirish</small><b>${esc(tt(last))}</b><span>Oxirgi tahrir: ${fmtD(last.updated)}</span></div><i>${I.edit}</i></a>` : ''}
  <section class="quick">
    <a href="#/my" class="qk"><i>${I.doc}</i><b>Mening CV’larim</b><small>${my.length ? my.length + ' ta CV' : 'Hali yo‘q'}${st.letters().length ? ' · ' + st.letters().length + ' xat' : ''}</small></a>
    <a href="#/templates" class="qk"><i>${I.grid}</i><b>CV shablonlari</b><small>10 ta dizayn</small></a>
    <a href="#/letters" class="qk"><i>${I.mail}</i><b>Cover Letter</b><small>Motivatsion xat</small></a>
    <a href="#/samples" class="qk"><i>${I.eye}</i><b>CV namunalari</b><small>10 ta kasb</small></a>
  </section>
  <section class="sec"><div class="sec-h"><h3>Zamonaviy namunalar</h3><a href="#/samples">Barchasi</a></div>
    <div class="hscroll">${show.map(s => `<a class="card-s" href="#/sample/${s.key}"><div class="thumb" data-sample="${s.key}"></div><b>${s.icon} ${esc(s.job)}</b><small>${E.TPL[s.tpl].name}</small></a>`).join('')}</div></section>
  ${st.premium() ? `<section class="prem-on">${I.star}<div><b>Olam CV Premium faol</b><small>${new Date(S.plan.until).toLocaleDateString('ru-RU')} gacha</small></div></section>`
    : `<a class="prem-banner" href="#/premium"><div><span class="kicker">Olam CV PREMIUM</span><b>10 shablon va 30 tagacha CV</b><small>Oyiga 9 900 so‘m</small></div><i>${I.star}</i></a>`}
  ${!st.online() ? `<p class="note">ℹ️ Siz brauzerdasiz: CV’lar faqat shu qurilmada saqlanadi. Hisobingizga saqlash va Premium uchun <a href="https://t.me/onesuperapp">@onesuperapp</a> orqali oching.</p>` : S.error ? `<p class="note err">${esc(S.error)}</p>` : ''}
  <p class="foot">Olam CV · <a href="../">Olam bosh sahifa</a></p>`, { home: true });
  thumb($('#hp1'), SAMPLES.find(s => s.key === 'manager').data);
  thumb($('#hp2'), SAMPLES.find(s => s.key === 'design').data);
  $$('[data-sample]').forEach(el => thumb(el, SAMPLES.find(s => s.key === el.dataset.sample).data));
  $$('[data-doc]').forEach(el => { const d = st.get(el.dataset.doc); if (d) thumb(el, d.data); });
}

// ---------- YANGI CV ----------
async function startCv(data) {
  if (!st.canCreate('cv')) { limitSheet('cv'); return; }
  busy(true, 'CV yaratilmoqda…');
  try { const d = await st.create('cv', E.norm(data)); haptic('medium'); go(`#/edit/${d.id}/1`); }
  catch (e) { if (e.code === 'limit') limitSheet('cv'); else toast(e.message, 'err'); }
  finally { busy(false); }
}
function limitSheet(kind) {
  const n = st.limit(kind), what = kind === 'cv' ? 'CV' : 'xat';
  const s = sheet(`<h3>${st.premium() ? 'Limit to‘ldi' : 'Bepul tarifda ' + n + ' ta ' + what}</h3><p class="muted">${st.premium() ? `Premium’da ${n} tagacha ${what} saqlanadi. Keraksizini o‘chirib, yangisini yarating.` : `Mavjud ${what}ingizni tahrirlashingiz yoki nusxalab boshqa vakansiyaga moslashingiz mumkin. Bir nechta ${what} saqlash — Olam CV Premium’da.`}</p>
    <div class="row2"><a class="btn ghost" href="${kind === 'cv' ? '#/my' : '#/letters'}">Mavjudini ochish</a>${st.premium() ? '' : '<a class="btn pri" href="#/premium">Premium</a>'}</div>`);
  s.onclick = e => { if (e.target.closest('a')) closeSheet(); };
}
function viewNew(lang) {
  const L = lang && E.LANGS[lang] ? lang : 'uz';
  shell('Yangi CV', `
  <div class="pad">
    <h2 class="h2">CV qaysi tilda bo‘ladi?</h2>
    <div class="seg langs">${Object.entries(E.LANGS).map(([k, v]) => `<a href="#/new/${k}" class="${k === L ? 'on' : ''}">${v}</a>`).join('')}</div>
    <p class="muted small">Sarlavhalar, oylar va daraja nomlari shu tilda chiqadi. Keyin Dizayn bo‘limida o‘zgartirsa bo‘ladi.</p>
    <h2 class="h2">Qanday boshlaymiz?</h2>
    <button class="choice" id="blank"><i>${I.plus}</i><div><b>Bo‘sh CV</b><small>Ma’lumotlarni bosqichma-bosqich kiritasiz</small></div></button>
    <a class="choice" href="#/samples"><i>${I.eye}</i><div><b>Namunadan boshlash</b><small>10 ta kasb namunasi — o‘zingizniki bilan almashtirasiz</small></div></a>
    <a class="choice" href="#/templates"><i>${I.grid}</i><div><b>Avval shablon tanlash</b><small>Dizaynni ko‘rib, keyin to‘ldirish</small></div></a>
    <p class="muted small">Bepul: ${st.limit('cv')} ta CV · Hozir: ${st.cvs().length}</p>
  </div>`);
  $('#blank').onclick = () => startCv({ lang: L, tpl: 'modern', title: '' });
}

// ---------- CV MUHARRIRI (bosqichlar) ----------
const STEPS = [
  [1, 'Shaxsiy'], [2, 'Haqingizda'], [3, 'Tajriba'], [4, 'Ta’lim'], [5, 'Ko‘nikmalar'], [6, 'Tillar'], [7, 'Qo‘shimcha'], [8, 'Dizayn'], [9, 'Tayyor'],
];
const SEC_NAME = { summary: 'O‘zingiz haqingizda', experience: 'Ish tajribasi', education: 'Ta’lim', skills: 'Ko‘nikmalar', languages: 'Tillar', projects: 'Loyihalar', certs: 'Sertifikatlar', courses: 'Kurslar', awards: 'Mukofotlar', interests: 'Qiziqishlar', license: 'Haydovchilik guvohnomasi' };
let ed = null; // { id, data, step }
const getP = (o, path) => path.split('.').reduce((x, k) => (x == null ? x : x[k]), o);
function setP(o, path, v) { const ks = path.split('.'); let x = o; for (let i = 0; i < ks.length - 1; i++) { x = x[ks[i]] ??= (/^\d+$/.test(ks[i + 1]) ? [] : {}); } x[ks.at(-1)] = v; }
const fv = path => esc(getP(ed.data, path) ?? '');
const inp = (path, label, o = {}) => `<label class="fl ${o.cls || ''}"><span>${label}${o.opt ? ' <em>ixtiyoriy</em>' : ''}</span><input data-f="${path}" value="${fv(path)}" type="${o.type || 'text'}" ${o.ph ? `placeholder="${esc(o.ph)}"` : ''} ${o.im ? `inputmode="${o.im}"` : ''} ${o.ac ? `autocomplete="${o.ac}"` : ''} ${o.list ? `list="${o.list}"` : ''} ${o.dis ? 'disabled' : ''} maxlength="${o.max || 200}"></label>`;
const area = (path, label, o = {}) => `<label class="fl"><span>${label}${o.opt ? ' <em>ixtiyoriy</em>' : ''}</span><textarea data-f="${path}" rows="${o.rows || 3}" ${o.ph ? `placeholder="${esc(o.ph)}"` : ''} maxlength="${o.max || 1500}">${fv(path)}</textarea>${o.hint ? `<small class="hint">${o.hint}</small>` : ''}</label>`;
const showToggle = key => `<label class="switch"><input type="checkbox" data-show="${key}" ${ed.data.hidden[key] ? '' : 'checked'}><i></i><span>CV’da ko‘rsatish</span></label>`;

function viewEdit(id, step) {
  const doc = st.get(id);
  if (!doc || doc.kind !== 'cv') { shell('CV', `<div class="empty"><b>CV topilmadi</b><p>U o‘chirilgan bo‘lishi mumkin.</p><a class="btn pri" href="#/my">Mening CV’larim</a></div>`); return; }
  step = Math.min(9, Math.max(1, step));
  if (!ed || ed.id !== id) ed = { id, data: E.norm(clone(doc.data)) };
  ed.step = step;
  const nav = `<nav class="steps" id="steps">${STEPS.map(([n, t]) => `<a href="#/edit/${id}/${n}" class="${n === step ? 'on' : ''} ${n < step ? 'done' : ''}"><i>${n < step ? '✓' : n}</i>${t}</a>`).join('')}</nav>`;
  shell(tt(doc), `${nav}<div class="ed"><form class="form" id="form" autocomplete="on" onsubmit="return false">${STEP_HTML[step]()}</form>
    <aside class="side-prev"><div class="sp-head"><b>Jonli ko‘rinish</b><a href="#/view/${id}">To‘liq ${I.open}</a></div><div class="pages" id="live"></div></aside></div>
    <div class="ebar"><button class="btn ghost" id="prev" ${step === 1 ? 'disabled' : ''}>${I.back}</button><a class="mini-live" href="#/view/${id}" aria-label="Ko‘rish"><div class="thumb" id="mini"></div><span>${I.eye} Ko‘rish</span></a><button class="btn pri" id="next">${step === 9 ? 'Tayyor' : step === 8 ? 'Yakunlash' : 'Keyingi'}</button></div>`, { sync: true, cls: 'edit-main' });
  $('#steps .on')?.scrollIntoView({ inline: 'center', block: 'nearest' });
  $('#prev').onclick = () => go(`#/edit/${id}/${step - 1}`);
  $('#next').onclick = () => (step === 9 ? go('#/my') : go(`#/edit/${id}/${step + 1}`));
  bindForm(); STEP_INIT[step]?.(); refresh(true);
}
let rT;
function refresh(now) {
  clearTimeout(rT);
  rT = setTimeout(() => {
    if (wide()) pagesInto($('#live'), ed.data); else thumb($('#mini'), ed.data);
    if (ed.step === 9) pagesInto($('#final'), ed.data).then(n => { const c = $('#pcount'); if (c) c.textContent = n ? n + ' sahifa · A4' : ''; });
  }, now ? 0 : 260);
}
function commit() { st.update(ed.id, clone(ed.data)); refresh(); }
function bindForm() {
  const f = $('#form');
  f.addEventListener('input', e => {
    const t = e.target;
    if (t.dataset.f) { setP(ed.data, t.dataset.f, t.type === 'checkbox' ? t.checked : t.value); if (t.dataset.f.endsWith('.now')) { const end = f.querySelector(`[data-f="${t.dataset.f.replace('.now', '.end')}"]`); if (end) end.disabled = t.checked; } if (t.dataset.f === 'title') $('.bar h1').textContent = t.value || 'CV'; const card = t.closest('[data-card]'); if (card) { const [l, ix] = t.dataset.f.split('.'); const it = ed.data[l]?.[ix]; const hb = card.querySelector('.ih b'); const nm = it && (it.role || it.company || it.school || it.field || it.name); if (hb && nm) hb.textContent = `${Number(ix) + 1}. ${nm}`; } commit(); }
    else if (t.dataset.show) { if (t.checked) delete ed.data.hidden[t.dataset.show]; else ed.data.hidden[t.dataset.show] = true; commit(); }
    else if (t.dataset.style) { const k = t.dataset.style; ed.data.style[k] = k === 'size' ? Number(t.value) : t.value; if (k === 'size') { const o = $('#sizeOut'); if (o) o.textContent = t.value + '%'; } commit(); }
  });
  f.addEventListener('click', e => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    e.preventDefault(); const [act, list, i] = b.dataset.act.split(':'); const n = Number(i);
    const L = list ? (ed.data[list] ||= []) : null;
    if (act === 'add') { L.push(NEW_ITEM[list]()); commit(); rerender(); setTimeout(() => { const cards = $$(`[data-card="${list}"]`); cards.at(-1)?.scrollIntoView({ block: 'center', behavior: 'smooth' }); cards.at(-1)?.querySelector('input')?.focus(); }, 60); }
    else if (act === 'del') { ask('O‘chirilsinmi?', '', 'O‘chirish', true).then(ok => { if (ok) { L.splice(n, 1); commit(); rerender(); } }); }
    else if (act === 'up' && n > 0) { [L[n - 1], L[n]] = [L[n], L[n - 1]]; commit(); rerender(); }
    else if (act === 'down' && n < L.length - 1) { [L[n + 1], L[n]] = [L[n], L[n + 1]]; commit(); rerender(); }
    else if (act === 'lvl') { L[n].level = Number(b.dataset.v); commit(); rerender(); }
    else if (act === 'sug') { const path = b.dataset.path, cur0 = String(getP(ed.data, path) || ''), has = cur0.split(/[\n,;]+/).map(s => s.trim().toLowerCase()); if (!has.includes(b.dataset.v.toLowerCase())) { setP(ed.data, path, (cur0.trim() ? cur0.trim().replace(/[,;]$/, '') + ', ' : '') + b.dataset.v); commit(); const ta = f.querySelector(`[data-f="${path}"]`); if (ta) ta.value = getP(ed.data, path); b.classList.add('used'); } }
    else if (act === 'lic') { const set = new Set(ed.data.license.split(/[,\s]+/).filter(Boolean)); set.has(b.dataset.v) ? set.delete(b.dataset.v) : set.add(b.dataset.v); ed.data.license = LIC.filter(x => set.has(x)).join(', '); commit(); rerender(); }
    else if (STEP_ACT[act]) STEP_ACT[act](b);
  });
}
function rerender() { const y = window.scrollY; $('#form').innerHTML = STEP_HTML[ed.step](); STEP_INIT[ed.step]?.(); window.scrollTo(0, y); }
const NEW_ITEM = { exp: () => ({ company: '', role: '', city: '', start: '', end: '', now: false, tasks: '', results: '' }), edu: () => ({ school: '', field: '', start: '', end: '', degree: '', info: '' }), langs: () => ({ name: '', level: 2 }), certs: () => ({ name: '', org: '', date: '' }), courses: () => ({ name: '', org: '', date: '' }), projects: () => ({ name: '', link: '', desc: '' }), awards: () => ({ name: '', org: '', date: '' }) };
const itemHead = (list, i, title, n) => `<div class="ih"><b>${i + 1}. ${esc(title)}</b><span><button class="ib s" data-act="up:${list}:${i}" ${i === 0 ? 'disabled' : ''} aria-label="Yuqoriga">${I.up}</button><button class="ib s" data-act="down:${list}:${i}" ${i === n - 1 ? 'disabled' : ''} aria-label="Pastga">${I.down}</button><button class="ib s red" data-act="del:${list}:${i}" aria-label="O‘chirish">${I.trash}</button></span></div>`;
const LIC = ['A', 'B', 'BE', 'C', 'CE', 'D', 'DE'];
const SUG = {
  pro: ['Muzokara', 'Loyiha boshqaruvi', 'Mijozlar bilan ishlash', 'Hisobot tayyorlash', 'Savdo', 'Tahlil'],
  computer: ['MS Word', 'Excel', 'PowerPoint', 'Google Docs', '1C', 'Canva', 'Telegram'],
  tech: ['Git', 'SQL', 'Python', 'AutoCAD', 'Photoshop', 'Figma'],
  personal: ['Mas’uliyatli', 'Jamoada ishlay oladi', 'Tez o‘rganadi', 'Stressga chidamli', 'Muloqotchan', 'Tashabbuskor', 'Vaqtni to‘g‘ri boshqaradi'],
};
const STEP_HTML = {
  1: () => `<h2 class="h2">Shaxsiy ma’lumotlar</h2>
    <div class="photo-row"><div class="ph" id="ph">${ed.data.p.photo ? `<img src="${ed.data.p.photo}" alt="">` : I.cam}</div><div><b>Profil rasmi</b> <em>ixtiyoriy</em><div class="row-btn"><label class="btn ghost sm">${ed.data.p.photo ? 'Almashtirish' : 'Rasm tanlash'}<input type="file" accept="image/*" id="photo" class="vh" aria-label="Rasm fayli"></label>${ed.data.p.photo ? '<button class="btn ghost sm" data-act="rmPhoto">Olib tashlash</button>' : ''}</div><small class="hint">Kvadrat qilib qirqiladi va siqiladi</small></div></div>
    <div class="g2">${inp('p.first', 'Ism', { ac: 'given-name', ph: 'Ali' })}${inp('p.last', 'Familiya', { ac: 'family-name', ph: 'Valiyev' })}</div>
    ${inp('p.headline', 'Lavozim / kasb', { ph: 'Masalan: Buxgalter, Frontend dasturchi', max: 90 })}
    <div class="g2">${inp('p.phone', 'Telefon raqami', { type: 'tel', im: 'tel', ac: 'tel', ph: '+998 90 123 45 67', max: 40 })}${inp('p.email', 'Email', { type: 'email', im: 'email', ac: 'email', ph: 'ism@mail.uz', max: 90 })}</div>
    ${inp('p.address', 'Yashash manzili', { ac: 'address-level2', ph: 'Toshkent, O‘zbekiston', max: 120 })}
    <div class="g2">${inp('p.birth', 'Tug‘ilgan sana', { type: 'date', opt: true })}${inp('p.link', 'Portfolio yoki LinkedIn', { type: 'url', im: 'url', ph: 'linkedin.com/in/...', opt: true })}</div>
    ${inp('p.link2', 'Qo‘shimcha havola', { type: 'url', im: 'url', ph: 'github.com/... yoki sayt', opt: true })}`,
  2: () => `<div class="h2row"><h2 class="h2">O‘zingiz haqingizda</h2>${showToggle('summary')}</div>
    ${area('about.summary', 'Qisqa professional tanishtiruv', { rows: 4, ph: 'Masalan: 5 yillik tajribaga ega buxgalter. 1C va soliq hisobotlarini mukammal bilaman…', hint: '2–4 gap: kimsiz, tajribangiz va kuchli tomoningiz' })}
    ${area('about.goal', 'Kasbiy maqsad', { rows: 2, opt: true, ph: 'Masalan: Moliya bo‘limida yetakchi mutaxassis bo‘lish' })}
    ${area('about.bio', 'O‘zingiz haqingizda qisqacha', { rows: 3, opt: true, ph: 'Qo‘shimcha: qadriyatlaringiz, ish uslubingiz' })}
    <div class="tip">💡 Ish beruvchi CV’ni o‘rtacha 7 soniya ko‘radi. Tanishtiruvda raqamlar ishlating: “3 yil”, “50+ mijoz”, “savdo 20% o‘sdi”.</div>`,
  3: () => { const L = ed.data.exp; return `<div class="h2row"><h2 class="h2">Ish tajribasi</h2>${showToggle('experience')}</div>
    ${L.map((e, i) => `<div class="card" data-card="exp">${itemHead('exp', i, e.role || e.company || 'Yangi ish joyi', L.length)}
      <div class="g2">${inp(`exp.${i}.role`, 'Lavozim', { ph: 'Sotuv menejeri' })}${inp(`exp.${i}.company`, 'Kompaniya nomi', { ph: '“Misol” MChJ' })}</div>
      ${inp(`exp.${i}.city`, 'Shahar', { opt: true, ph: 'Toshkent' })}
      <div class="g2">${inp(`exp.${i}.start`, 'Boshlagan sana', { type: 'month', ph: '2021-03' })}${inp(`exp.${i}.end`, 'Tugagan sana', { type: 'month', ph: '2023-08', dis: e.now })}</div>
      <label class="check"><input type="checkbox" data-f="exp.${i}.now" ${e.now ? 'checked' : ''}><span>Hozir ham shu yerda ishlayman</span></label>
      ${area(`exp.${i}.tasks`, 'Bajarilgan vazifalar', { rows: 3, ph: 'Har bir vazifa yangi qatorda', hint: 'Har qator — alohida punkt' })}
      ${area(`exp.${i}.results`, 'Erishilgan natijalar', { rows: 2, opt: true, ph: 'Masalan: Savdo 25% oshdi' })}
    </div>`).join('')}
    <button class="btn add" data-act="add:exp">${I.plus} Ish tajribasini qo‘shish</button>
    ${L.length ? '' : '<p class="muted small">Tajriba yo‘q bo‘lsa — bu bosqichni o‘tkazib yuboring yoki amaliyot/volontyorlikni yozing.</p>'}`; },
  4: () => { const L = ed.data.edu; return `<div class="h2row"><h2 class="h2">Ta’lim</h2>${showToggle('education')}</div>
    ${L.map((e, i) => `<div class="card" data-card="edu">${itemHead('edu', i, e.school || 'Yangi o‘quv muassasasi', L.length)}
      ${inp(`edu.${i}.school`, 'O‘quv muassasasi', { ph: 'Toshkent davlat iqtisodiyot universiteti', max: 120 })}
      <div class="g2">${inp(`edu.${i}.field`, 'Mutaxassislik', { ph: 'Buxgalteriya hisobi', max: 120 })}${inp(`edu.${i}.degree`, 'Diplom yoki daraja', { ph: 'Bakalavr', list: 'degrees' })}</div>
      <div class="g2">${inp(`edu.${i}.start`, 'Boshlangan', { type: 'month' })}${inp(`edu.${i}.end`, 'Tugatilgan', { type: 'month' })}</div>
      ${area(`edu.${i}.info`, 'Qo‘shimcha ma’lumot', { rows: 2, opt: true, ph: 'GPA, imtiyozli diplom, diplom ishi…', max: 800 })}
    </div>`).join('')}
    <datalist id="degrees"><option>Bakalavr</option><option>Magistr</option><option>PhD</option><option>O‘rta maxsus</option><option>Kollej</option><option>Litsey</option><option>Maktab</option><option>Kurs</option></datalist>
    <button class="btn add" data-act="add:edu">${I.plus} Ta’lim qo‘shish</button>`; },
  5: () => `<div class="h2row"><h2 class="h2">Ko‘nikmalar</h2>${showToggle('skills')}</div><p class="muted small">Vergul bilan ajrating yoki tavsiyalarni bosing.</p>
    ${[['pro', 'Kasbiy ko‘nikmalar'], ['computer', 'Kompyuter bilimlari'], ['tech', 'Texnik ko‘nikmalar'], ['personal', 'Shaxsiy fazilatlar']].map(([k, t]) => `${area('skills.' + k, t, { rows: 2, ph: SUG[k].slice(0, 3).join(', '), max: 800 })}<div class="sugs">${SUG[k].map(v => `<button class="sug" data-act="sug" data-path="skills.${k}" data-v="${esc(v)}">+ ${esc(v)}</button>`).join('')}</div>`).join('')}`,
  6: () => { const L = ed.data.langs; const lv = E.LBL.uz.levels; return `<div class="h2row"><h2 class="h2">Tillar</h2>${showToggle('languages')}</div>
    ${L.map((l, i) => `<div class="card lang" data-card="langs">${itemHead('langs', i, l.name || 'Til', L.length)}${inp(`langs.${i}.name`, 'Til nomi', { list: 'langlist', ph: 'Ingliz', max: 40 })}
      <div class="lv">${lv.map((t, k) => `<button class="${l.level === k + 1 ? 'on' : ''}" data-act="lvl:langs:${i}" data-v="${k + 1}"><i>${'●'.repeat(k + 1)}${'○'.repeat(3 - k)}</i>${t}</button>`).join('')}</div></div>`).join('')}
    <datalist id="langlist">${['O‘zbek', 'Rus', 'Ingliz', 'Turk', 'Nemis', 'Koreys', 'Arab', 'Xitoy', 'Fransuz', 'Ispan', 'Qozoq', 'Tojik', 'Yapon'].map(x => `<option>${x}</option>`).join('')}</datalist>
    <button class="btn add" data-act="add:langs">${I.plus} Til qo‘shish</button>`; },
  7: () => {
    const sub = (key, list, t, f) => `<div class="xsec"><div class="h2row"><h3>${t}</h3>${showToggle(key)}</div>${ed.data[list].map((it, i) => `<div class="card" data-card="${list}">${itemHead(list, i, it.name || t, ed.data[list].length)}${f(i)}</div>`).join('')}<button class="btn add sm" data-act="add:${list}">${I.plus} Qo‘shish</button></div>`;
    const nod = (list, a, b) => i => `${inp(`${list}.${i}.name`, a, { max: 120 })}<div class="g2">${inp(`${list}.${i}.org`, b, { opt: true, max: 90 })}${inp(`${list}.${i}.date`, 'Sana', { type: 'month', opt: true })}</div>`;
    return `<h2 class="h2">Qo‘shimcha ma’lumotlar</h2><p class="muted small">Barchasi ixtiyoriy — bo‘sh bo‘limlar CV’da chiqmaydi.</p>
    ${sub('certs', 'certs', 'Sertifikatlar', nod('certs', 'Sertifikat nomi', 'Kim bergan'))}
    ${sub('courses', 'courses', 'Kurslar', nod('courses', 'Kurs nomi', 'O‘quv markazi'))}
    ${sub('projects', 'projects', 'Loyihalar', i => `${inp(`projects.${i}.name`, 'Loyiha nomi', { max: 120 })}${inp(`projects.${i}.link`, 'Havola', { type: 'url', im: 'url', opt: true })}${area(`projects.${i}.desc`, 'Qisqa tavsif', { rows: 2, opt: true, max: 800 })}`)}
    ${sub('awards', 'awards', 'Mukofotlar', nod('awards', 'Mukofot nomi', 'Kim bergan'))}
    <div class="xsec"><div class="h2row"><h3>Qiziqishlar</h3>${showToggle('interests')}</div>${area('interests', 'Qiziqishlaringiz', { rows: 2, ph: 'Kitob, sport, sayohat', max: 400 })}</div>
    <div class="xsec"><div class="h2row"><h3>Haydovchilik guvohnomasi</h3>${showToggle('license')}</div><div class="lic">${LIC.map(x => `<button class="${ed.data.license.split(/[,\s]+/).includes(x) ? 'on' : ''}" data-act="lic" data-v="${x}">${x}</button>`).join('')}</div></div>`;
  },
  8: () => {
    const s = ed.data.style, prem = st.premium(), T = E.TPL[ed.data.tpl];
    const cols = s.cols || T.cols;
    return `<h2 class="h2">Dizayn</h2>
    <h3 class="h3">Shablon</h3><div class="tgrid">${E.TPL_ORDER.map(k => `<button class="tcard ${k === ed.data.tpl ? 'on' : ''}" data-act="tpl" data-v="${k}"><div class="thumb" data-tthumb="${k}"></div><b>${E.TPL[k].name}</b>${E.TPL[k].free ? '<em class="free">Bepul</em>' : `<em class="pro">${prem ? 'Premium' : I.lock + ' Premium'}</em>`}</button>`).join('')}</div>
    <h3 class="h3">Rang</h3><div class="swatches">${['', ...COLORS].map(c => { const lock = c && !prem && !FREE_COLORS.includes(c); return `<button class="sw ${(s.color || '') === c ? 'on' : ''} ${lock ? 'lk' : ''}" data-act="color" data-v="${c}" style="--c:${c || T.color}" aria-label="${c || 'Shablon rangi'}">${c ? '' : 'A'}${lock ? I.lock : ''}</button>`; }).join('')}<label class="sw custom ${prem ? '' : 'lk'}" style="--c:${s.color || T.color}">${prem ? '' : I.lock}<input type="color" data-style="color" value="${s.color || T.color}" ${prem ? '' : 'disabled'}></label></div>
    <h3 class="h3">Shrift</h3><div class="fonts">${['', ...E.FONT_CHOICES].map(f => { const lock = f && !prem && !E.FREE_FONTS.includes(f); const name = f ? E.FONTS[f].name : 'Shablon shrifti'; return `<button class="fchip ${(s.font || '') === f ? 'on' : ''} ${lock ? 'lk' : ''}" data-act="font" data-v="${f}" style="${f ? `font-family:'${E.FONTS[f].css}'` : ''}">${lock ? I.lock : ''}${name}</button>`; }).join('')}</div>
    <h3 class="h3">Matn o‘lchami <output id="sizeOut">${s.size}%</output></h3><input type="range" min="88" max="115" step="1" data-style="size" value="${s.size}" class="range">
    <h3 class="h3">Ustunlar ${prem ? '' : '<em class="pro">' + I.lock + ' Premium</em>'}</h3><div class="seg">${[[1, 'Bir ustun'], [2, 'Ikki ustun']].map(([v, t]) => `<button class="${cols === v ? 'on' : ''}" data-act="cols" data-v="${v}">${t}</button>`).join('')}</div>
    <h3 class="h3">Zichlik ${prem ? '' : '<em class="pro">' + I.lock + ' Premium</em>'}</h3><div class="seg">${[['compact', 'Zich'], ['normal', 'Oddiy'], ['airy', 'Keng']].map(([v, t]) => `<button class="${s.density === v ? 'on' : ''}" data-act="density" data-v="${v}">${t}</button>`).join('')}</div>
    <label class="switch big"><input type="checkbox" id="photoOn" ${s.photo ? 'checked' : ''}><i></i><span>Profil rasmi yoki bosh harflar ko‘rinsin</span></label>
    <h3 class="h3">CV tili</h3><div class="seg langs">${Object.entries(E.LANGS).map(([k, v]) => `<button class="${ed.data.lang === k ? 'on' : ''}" data-act="lang" data-v="${k}">${v}</button>`).join('')}</div>
    <p class="muted small">Sarlavhalar, oylar va darajalar avtomatik shu tilga o‘tadi. Siz yozgan matnlar o‘zgarmaydi${S.caps.translate ? '' : ' — ularni kerakli tilda yozing'}.</p>
    ${S.caps.translate ? `<button class="btn ghost" data-act="translate">🌐 Matnlarni ${E.LANGS[ed.data.lang]} tiliga tarjima qilish</button>` : ''}
    <h3 class="h3">Bo‘limlar tartibi va ko‘rinishi</h3><div class="order">${ed.data.order.map((k, i) => `<div class="ord ${ed.data.hidden[k] ? 'off' : ''}"><label class="switch"><input type="checkbox" data-show="${k}" ${ed.data.hidden[k] ? '' : 'checked'}><i></i></label><b>${SEC_NAME[k]}</b><span><button class="ib s" data-act="oup" data-v="${i}" ${i === 0 ? 'disabled' : ''}>${I.up}</button><button class="ib s" data-act="odown" data-v="${i}" ${i === ed.data.order.length - 1 ? 'disabled' : ''}>${I.down}</button></span></div>`).join('')}</div>
    <p class="muted small">Ikki ustunli shablonlarda ko‘nikma, til, sertifikat, qiziqish va guvohnoma yon ustunda chiqadi.</p>`;
  },
  9: () => `<div class="done-top"><h2 class="h2">CV tayyor 🎉</h2><span class="muted small" id="pcount"></span></div>
    ${inp('title', 'CV nomi (faqat sizga ko‘rinadi)', { ph: 'Masalan: Menejer — Uzum', max: 80 })}
    <div class="final-acts"><button class="btn pri big" data-act="pdf">${I.dl}<span>PDF yuklab olish</span></button><a class="btn ghost" href="#/view/${ed.id}">${I.eye} To‘liq ko‘rish</a><a class="btn ghost" href="#/letter/new?cv=${ed.id}">${I.mail} Cover letter</a></div>
    <div class="pages final" id="final"></div>`,
};
const STEP_INIT = {
  1: () => {
    $('#photo')?.addEventListener('change', async e => {
      const file = e.target.files?.[0]; if (!file) return;
      try { busy(true, 'Rasm tayyorlanmoqda…'); ed.data.p.photo = await squarePhoto(file); if (!ed.data.style.photo) ed.data.style.photo = true; commit(); rerender(); toast('Rasm qo‘shildi'); }
      catch { toast('Rasmni o‘qib bo‘lmadi', 'err'); } finally { busy(false); }
    });
  },
  8: () => { $$('[data-tthumb]').forEach(el => { const d = clone(ed.data); d.tpl = el.dataset.tthumb; d.style = { ...d.style, cols: 0 }; thumb(el, d); }); $('#photoOn')?.addEventListener('change', e => { ed.data.style.photo = e.target.checked; commit(); }); },
};
const needPrem = msg => { if (st.premium()) return false; premiumSheet(msg); return true; };
const STEP_ACT = {
  rmPhoto() { ed.data.p.photo = ''; commit(); rerender(); },
  tpl(b) { const v = b.dataset.v; if (!canTpl(v)) return premiumSheet(`«${E.TPL[v].name}» — Premium shablon. Bepul: Classic, Modern, Minimal.`); ed.data.tpl = v; ed.data.style.cols = 0; commit(); rerender(); haptic(); },
  color(b) { const v = b.dataset.v; if (v && !FREE_COLORS.includes(v) && needPrem('Barcha ranglar va o‘z rangingizni tanlash — Premium’da.')) return; ed.data.style.color = v; commit(); rerender(); },
  font(b) { const v = b.dataset.v; if (v && !E.FREE_FONTS.includes(v) && needPrem('Barcha shriftlar — Premium’da. Bepul: Inter va PT Serif.')) return; ed.data.style.font = v; commit(); rerender(); },
  cols(b) { if (needPrem('Bir/ikki ustunli dizaynni almashtirish — Premium’da. Har shablonning o‘z standart ko‘rinishi bepul.')) return; const v = Number(b.dataset.v); ed.data.style.cols = v === E.TPL[ed.data.tpl].cols ? 0 : v; commit(); rerender(); },
  density(b) { if (needPrem('Zichlik sozlamasi — Premium’da.')) return; ed.data.style.density = b.dataset.v; commit(); rerender(); },
  lang(b) { ed.data.lang = b.dataset.v; commit(); rerender(); },
  oup(b) { const i = Number(b.dataset.v), o = ed.data.order; if (i > 0) { [o[i - 1], o[i]] = [o[i], o[i - 1]]; commit(); rerender(); } },
  odown(b) { const i = Number(b.dataset.v), o = ed.data.order; if (i < o.length - 1) { [o[i + 1], o[i]] = [o[i], o[i + 1]]; commit(); rerender(); } },
  pdf() { st.flush(ed.id); exportPdf({ ...st.get(ed.id), data: clone(ed.data) }); },
  async translate() {
    const from = await pickLang('Matnlar hozir qaysi tilda?', ed.data.lang === 'uz' ? 'ru' : 'uz'); if (!from || from === ed.data.lang) return;
    const paths = []; const walk = (o, pre) => { for (const [k, v] of Object.entries(o)) { const p = pre ? pre + '.' + k : k; if (['photo', 'email', 'phone', 'link', 'link2', 'start', 'end', 'date', 'birth', 'tpl', 'lang', 'title', 'level', 'now', 'first', 'last'].includes(k)) continue; if (typeof v === 'string' && v.trim()) paths.push(p); else if (v && typeof v === 'object') walk(v, p); } };
    walk({ p: { headline: ed.data.p.headline, address: ed.data.p.address }, about: ed.data.about, exp: ed.data.exp, edu: ed.data.edu, skills: ed.data.skills, langs: ed.data.langs, certs: ed.data.certs, courses: ed.data.courses, projects: ed.data.projects, awards: ed.data.awards, interests: ed.data.interests }, '');
    busy(true, 'Tarjima qilinmoqda…');
    try { const out = await st.translate(paths.map(p => getP(ed.data, p)), from, ed.data.lang); paths.forEach((p, i) => setP(ed.data, p, out[i])); commit(); rerender(); toast('Tarjima tayyor — tekshirib chiqing'); }
    catch (e) { toast(e.message, 'err'); } finally { busy(false); }
  },
};
function pickLang(title, def) { return new Promise(res => { const s = sheet(`<h3>${esc(title)}</h3><div class="seg langs col">${Object.entries(E.LANGS).map(([k, v]) => `<button data-v="${k}" class="${k === def ? 'on' : ''}">${v}</button>`).join('')}</div>`); s.onclick = e => { const v = e.target.closest('[data-v]')?.dataset.v; if (v) { closeSheet(); res(v); } }; }); }
async function squarePhoto(file) {
  if (file.size > 25e6) throw new Error('big');
  const url = URL.createObjectURL(file);
  try {
    const img = new Image(); img.src = url; await img.decode();
    const w = img.naturalWidth, h = img.naturalHeight, s = Math.min(w, h), sx = (w - s) / 2, sy = h > w ? (h - s) * 0.25 : 0;
    const cv = document.createElement('canvas'); cv.width = cv.height = 420; const x = cv.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, 420, 420); x.imageSmoothingQuality = 'high'; x.drawImage(img, sx, sy, s, s, 0, 0, 420, 420);
    let q = 0.86, out = cv.toDataURL('image/jpeg', q); while (out.length > 90000 && q > 0.5) { q -= 0.08; out = cv.toDataURL('image/jpeg', q); }
    return out;
  } finally { URL.revokeObjectURL(url); }
}

// ---------- TO‘LIQ KO‘RINISH ----------
function viewPreview(id) {
  const doc = st.get(id); if (!doc) return go('#/my');
  const isL = doc.kind === 'letter';
  shell(tt(doc), `<div class="viewer"><div class="zoom"><button class="ib" data-z="-1">${I.zoomOut}</button><span id="zv">100%</span><button class="ib" data-z="1">${I.zoomIn}</button></div><div class="pages full" id="full"></div></div>
    <div class="vbar"><a class="btn ghost" href="${isL ? `#/letter/${id}/1` : `#/edit/${id}/1`}">${I.edit} Tahrirlash</a><button class="btn pri" id="vpdf">${I.dl} PDF</button></div>`, { cls: 'view-main' });
  const el = $('#full'); let z = 1;
  isL ? pagesInto(el, letterCv(doc.data), doc.data) : pagesInto(el, doc.data);
  $('.zoom').onclick = e => { const b = e.target.closest('[data-z]'); if (!b) return; z = Math.min(2.5, Math.max(1, z + Number(b.dataset.z) * 0.5)); el.style.width = z * 100 + '%'; $('#zv').textContent = Math.round(z * 100) + '%'; };
  $('#vpdf').onclick = () => exportPdf(st.get(id));
}

// ---------- MENING CV’LARIM ----------
function viewMy() {
  const L = st.cvs(), lim = st.limit('cv');
  shell('Mening CV’larim', `<div class="pad">
    <div class="lim"><span>${L.length} / ${lim} CV ${st.premium() ? '· Premium' : '· bepul tarif'}</span>${st.premium() ? '' : '<a href="#/premium">Ko‘proq CV →</a>'}</div>
    ${L.length ? L.map(d => docCard(d)).join('') : `<div class="empty"><b>Hali CV yo‘q</b><p>Birinchi rezyumengizni 5 daqiqada yarating.</p><a class="btn pri" href="#/new">${I.plus} Yangi CV</a></div>`}
    ${L.length ? `<a class="btn add" href="#/new">${I.plus} Yangi CV</a>` : ''}
    <div class="sec-h"><h3>Motivatsion xatlar</h3><a href="#/letters">Barchasi</a></div>
    ${st.letters().slice(0, 3).map(d => docCard(d)).join('') || '<p class="muted small">Hali xat yo‘q. <a href="#/letter/new">Yaratish →</a></p>'}
  </div>`);
  bindDocCards();
}
function docCard(d) {
  const isL = d.kind === 'letter';
  return `<div class="doc" data-id="${d.id}"><a class="thumb dthumb" href="#/view/${d.id}" data-doc="${d.id}"></a><div class="dinfo"><b>${esc(tt(d))}</b>
    <small>${isL ? (LETTERS[d.data.tpl]?.name || 'Xat') + ' · ' + (E.LANGS[d.data.lang] || '') : (E.TPL[d.data.tpl]?.name || '') + ' · ' + (E.LANGS[d.data.lang] || '')}</small>
    <small>Yaratilgan: ${fmtD(d.created)}</small><small>Oxirgi tahrir: ${fmtD(d.updated)}</small>
    <div class="dacts"><a class="ib s" href="${isL ? `#/letter/${d.id}/1` : `#/edit/${d.id}/1`}" title="Tahrirlash">${I.edit}</a><button class="ib s" data-a="dup" title="Nusxa olish">${I.copy}</button><button class="ib s" data-a="pdf" title="PDF">${I.dl}</button><button class="ib s red" data-a="del" title="O‘chirish">${I.trash}</button></div></div></div>`;
}
function bindDocCards() {
  $$('.doc').forEach(el => {
    const d = st.get(el.dataset.id); if (!d) return;
    const t = el.querySelector('[data-doc]'); d.kind === 'cv' ? thumb(t, d.data) : letterThumb(t, d.data);
    el.onclick = async e => {
      const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return;
      if (a === 'pdf') return exportPdf(st.get(d.id));
      if (a === 'del') { if (await ask('«' + tt(d) + '» o‘chirilsinmi?', 'Bu amalni qaytarib bo‘lmaydi.', 'O‘chirish', true)) { try { await st.remove(d.id); if (ed?.id === d.id) ed = null; toast('O‘chirildi'); route(); } catch (err) { toast(err.message, 'err'); } } return; }
      if (a === 'dup') { if (!st.canCreate(d.kind)) return limitSheet(d.kind); busy(true, 'Nusxa olinmoqda…'); try { await st.duplicate(d.id, tt(d)); toast('Nusxa yaratildi'); route(); } catch (err) { err.code === 'limit' ? limitSheet(d.kind) : toast(err.message, 'err'); } finally { busy(false); } }
    };
  });
}

// ---------- SHABLONLAR ----------
function viewTemplates(forId) {
  const forDoc = forId ? st.get(forId) : null;
  const sample = k => { const s = SAMPLES.find(x => x.tpl === k) || SAMPLES[0]; const d = clone(forDoc ? forDoc.data : s.data); d.tpl = k; d.style = { ...(d.style || {}), cols: 0, color: '' }; return d; };
  shell('CV shablonlari', `<div class="pad"><p class="muted">${forDoc ? 'CV’ngiz har bir dizaynda qanday ko‘rinishi:' : '10 ta professional dizayn. Bepul: Classic, Modern, Minimal.'}</p>
    <div class="tgrid big">${E.TPL_ORDER.map(k => `<button class="tcard" data-k="${k}"><div class="thumb" data-tt="${k}"></div><b>${E.TPL[k].name}</b><small>${E.TPL[k].desc}</small>${E.TPL[k].free ? '<em class="free">Bepul</em>' : `<em class="pro">${st.premium() ? '' : I.lock} Premium</em>`}</button>`).join('')}</div></div>`);
  $$('[data-tt]').forEach(el => thumb(el, sample(el.dataset.tt)));
  $('.tgrid').onclick = e => {
    const k = e.target.closest('[data-k]')?.dataset.k; if (!k) return;
    const s = sheet(`<h3>${E.TPL[k].name} <small class="muted">· ${E.TPL[k].desc}</small></h3><div class="pages sheet-pages" id="tpv"></div>
      <div class="row2">${forDoc ? `<button class="btn pri" data-a="apply">${canTpl(k) ? '' : I.lock + ' '}CV’ga qo‘llash</button>` : `<button class="btn pri" data-a="new">${canTpl(k) ? '' : I.lock + ' '}Shu shablonda yangi CV</button>`}</div>`, { cls: 'tall' });
    pagesInto($('#tpv'), sample(k));
    s.onclick = ev => {
      const a = ev.target.closest('[data-a]')?.dataset.a; if (!a) return;
      if (!canTpl(k)) return premiumSheet(`«${E.TPL[k].name}» — Premium shablon.`);
      if (a === 'apply') { const d = clone(forDoc.data); d.tpl = k; d.style.cols = 0; st.update(forDoc.id, d); ed = null; closeSheet(); go(`#/edit/${forDoc.id}/8`); }
      if (a === 'new') { closeSheet(); startCv({ lang: 'uz', tpl: k, title: '' }); }
    };
  };
}

// ---------- NAMUNALAR ----------
function viewSamples() {
  shell('CV namunalari', `<div class="pad"><p class="muted">Tayyor namunani oching va o‘z CV’ngizga asos qilib oling — keyin ma’lumotlarni o‘zingiznikiga almashtirasiz.</p>
    <div class="sgrid">${SAMPLES.map(s => `<a class="card-s" href="#/sample/${s.key}"><div class="thumb" data-sample="${s.key}"></div><b>${s.icon} ${esc(s.job)}</b><small>${E.TPL[s.tpl].name}${E.TPL[s.tpl].free ? '' : ' · Premium'}</small></a>`).join('')}</div></div>`);
  $$('[data-sample]').forEach(el => thumb(el, SAMPLES.find(s => s.key === el.dataset.sample).data));
}
function viewSample(key) {
  const s = SAMPLES.find(x => x.key === key); if (!s) return go('#/samples');
  shell(s.icon + ' ' + s.job, `<div class="viewer"><div class="pages full" id="full"></div></div>
    <div class="vbar"><a class="btn ghost" href="#/samples">Boshqa namunalar</a><button class="btn pri" id="use">Asos qilib olish</button></div>`, { cls: 'view-main' });
  pagesInto($('#full'), s.data);
  $('#use').onclick = () => {
    const d = clone(s.data); d.title = s.job + ' CV';
    if (!canTpl(d.tpl)) { const was = E.TPL[d.tpl].name; d.tpl = E.TPL[d.tpl].cols === 2 ? 'modern' : 'classic'; toast(`${was} — Premium. ${E.TPL[d.tpl].name} shablonida ochildi`); }
    startCv(d);
  };
}

// ---------- MOTIVATSION XAT ----------
function letterCv(L) {
  const base = L.cvId && st.get(L.cvId)?.kind === 'cv' ? clone(st.get(L.cvId).data) : { tpl: 'modern' };
  const p = { ...(base.p || {}) }; for (const [k, v] of Object.entries(L.p || {})) if (v) p[k] = v;
  return { ...base, p, lang: L.lang };
}
function letterThumb(el, L) {
  if (!el) return; const key = hash('L' + JSON.stringify(L) + JSON.stringify(letterCv(L).p)); if (el.dataset.k === key) return; el.dataset.k = key;
  tq = tq.then(async () => { if (!el.isConnected) return; try { const R = await P.renderLetter(L, letterCv(L)); el.innerHTML = E.toSVG(R.pages[0], { id: 'l' + (++svgN) }); el.classList.add('ok'); } catch (e) { console.error(e); } });
}
function viewLetters() {
  const L = st.letters();
  shell('Cover Letter', `<div class="pad">
    <div class="hero sm"><div class="hero-txt"><span class="kicker">MOTIVATSION XAT</span><h2>Ishga murojaat xati</h2><p>Kompaniya, lavozim va o‘zingiz haqingizda yozing — tayyor shablon asosida xat tuziladi, keyin xohlagancha tahrirlaysiz va PDF olasiz.</p><a class="btn pri" href="#/letter/new">${I.plus} Yangi xat</a></div></div>
    <div class="lim"><span>${L.length} / ${st.limit('letter')} xat</span>${st.premium() ? '' : '<a href="#/premium">Premium →</a>'}</div>
    ${L.map(d => docCard(d)).join('') || '<p class="muted small">Hali xat yo‘q.</p>'}
    <h3 class="h3">Xat shablonlari</h3><div class="lt-list">${LETTER_ORDER.map(k => `<div class="lt"><b>${LETTERS[k].name}</b><small>${LETTERS[k].desc}</small>${LETTERS[k].free ? '<em class="free">Bepul</em>' : `<em class="pro">${st.premium() ? '' : I.lock} Premium</em>`}</div>`).join('')}</div>
  </div>`);
  bindDocCards();
}
async function newLetter() {
  if (!st.canCreate('letter')) { limitSheet('letter'); return go('#/letters'); }
  const q = new URLSearchParams(location.hash.split('?')[1] || ''); const cvId = q.get('cv') || st.cvs()[0]?.id || '';
  const cv = cvId ? st.get(cvId)?.data : null;
  const d = { title: 'Motivatsion xat', lang: cv?.lang || 'uz', tpl: 'standard', cvId, company: '', role: cv?.p?.headline || '', recipient: '', intro: '', why: '', skills: cv ? fromCv(cv).skills : '', years: cv ? fromCv(cv).years : '', body: '', date: new Date().toISOString().slice(0, 10), p: {} };
  busy(true, 'Xat yaratilmoqda…');
  try { const doc = await st.create('letter', d); history.replaceState(null, '', `#/letter/${doc.id}/1`); route(); }
  catch (e) { e.code === 'limit' ? limitSheet('letter') : toast(e.message, 'err'); go('#/letters'); }
  finally { busy(false); }
}
let le = null;
function viewLetter(id, step) {
  const doc = st.get(id); if (!doc || doc.kind !== 'letter') return go('#/letters');
  if (!le || le.id !== id) le = { id, data: clone(doc.data) };
  step = Math.min(3, Math.max(1, step)); le.step = step;
  const d = le.data, prem = st.premium(), myCvs = st.cvs();
  const li = (k, label, o = {}) => `<label class="fl"><span>${label}${o.opt ? ' <em>ixtiyoriy</em>' : ''}</span>${o.area ? `<textarea data-l="${k}" rows="${o.rows || 3}" placeholder="${esc(o.ph || '')}" maxlength="${o.max || 1200}">${esc(d[k] || '')}</textarea>` : `<input data-l="${k}" value="${esc(d[k] || '')}" placeholder="${esc(o.ph || '')}" type="${o.type || 'text'}" maxlength="${o.max || 120}">`}</label>`;
  const nav = `<nav class="steps">${[[1, 'Ma’lumot'], [2, 'Matn'], [3, 'Tayyor']].map(([n, t]) => `<a href="#/letter/${id}/${n}" class="${n === step ? 'on' : ''} ${n < step ? 'done' : ''}"><i>${n < step ? '✓' : n}</i>${t}</a>`).join('')}</nav>`;
  const body = {
    1: `<h2 class="h2">Xat uchun ma’lumot</h2>
      <label class="fl"><span>Shaxsiy ma’lumotlar qaysi CV’dan olinsin</span><select data-l="cvId"><option value="">— CV’siz (qo‘lda yozaman) —</option>${myCvs.map(c => `<option value="${c.id}" ${c.id === d.cvId ? 'selected' : ''}>${esc(tt(c))}</option>`).join('')}</select></label>
      ${!d.cvId ? `<div class="g2">${['first', 'last'].map((k, i) => `<label class="fl"><span>${i ? 'Familiya' : 'Ism'}</span><input data-lp="${k}" value="${esc(d.p?.[k] || '')}" maxlength="60"></label>`).join('')}</div><div class="g2"><label class="fl"><span>Telefon</span><input data-lp="phone" type="tel" value="${esc(d.p?.phone || '')}" maxlength="40"></label><label class="fl"><span>Email</span><input data-lp="email" type="email" value="${esc(d.p?.email || '')}" maxlength="90"></label></div>` : '<p class="muted small">Ism, aloqa ma’lumotlari, rang va shrift tanlangan CV’dan olinadi.</p>'}
      <h3 class="h3">Xat tili</h3><div class="seg langs">${Object.entries(E.LANGS).map(([k, v]) => `<button class="${d.lang === k ? 'on' : ''}" data-la="lang" data-v="${k}">${v}</button>`).join('')}</div>
      <h3 class="h3">Shablon</h3><div class="lt-list pick">${LETTER_ORDER.map(k => `<button class="lt ${d.tpl === k ? 'on' : ''}" data-la="tpl" data-v="${k}"><b>${LETTERS[k].name}</b><small>${LETTERS[k].desc}</small>${LETTERS[k].free ? '<em class="free">Bepul</em>' : `<em class="pro">${prem ? '' : I.lock} Premium</em>`}</button>`).join('')}</div>
      <div class="g2">${li('company', 'Kompaniya nomi', { ph: '“Misol” MChJ' })}${li('role', 'Lavozim', { ph: 'Sotuv menejeri' })}</div>
      ${li('recipient', 'Kimga (ishga oluvchi shaxs)', { opt: true, ph: 'Aliyev Bobur yoki HR menejer' })}
      ${li('intro', 'Qisqa tanishtiruv', { area: true, rows: 3, ph: 'Masalan: Men 3 yillik tajribaga ega savdo mutaxassisiman, oxirgi ish joyimda…' })}
      ${li('why', 'Nima uchun aynan shu ishga qiziqasiz', { area: true, rows: 3, ph: 'Masalan: Kompaniyangizning mijozlarga yondashuvi menga juda yaqin…' })}
      <div class="g2">${li('skills', 'Asosiy ko‘nikmalar', { ph: 'muzokara, CRM, Excel' })}${li('years', 'Tajriba (yil)', { opt: true, type: 'number', ph: '3', max: 2 })}</div>
      <p class="muted small">Matn tayyor shablon asosida yig‘iladi (sun’iy intellekt emas). Keyingi bosqichda uni xohlagancha tahrirlaysiz.</p>`,
    2: `<div class="h2row"><h2 class="h2">Xat matni</h2><button class="btn ghost sm" data-la="gen">↻ Shablondan qayta yig‘ish</button></div>
      <label class="fl"><textarea data-l="body" rows="18" class="letter-body" maxlength="6000">${esc(d.body)}</textarea><small class="hint">Xatboshilar orasida bo‘sh qator qoldiring.</small></label>
      ${inp2('date', 'Sana', d.date)}`,
    3: `<div class="done-top"><h2 class="h2">Xat tayyor ✉️</h2></div>
      <label class="fl"><span>Xat nomi (faqat sizga)</span><input data-l="title" value="${esc(d.title)}" maxlength="80"></label>
      <div class="final-acts"><button class="btn pri big" data-la="pdf">${I.dl}<span>PDF yuklab olish</span></button><a class="btn ghost" href="#/view/${id}">${I.eye} To‘liq ko‘rish</a></div>
      <div class="pages final" id="final"></div>`,
  }[step];
  shell(d.title, `${nav}<div class="ed"><form class="form" id="lform" onsubmit="return false">${body}</form><aside class="side-prev"><div class="sp-head"><b>Jonli ko‘rinish</b></div><div class="pages" id="live"></div></aside></div>
    <div class="ebar"><button class="btn ghost" id="prev" ${step === 1 ? 'disabled' : ''}>${I.back}</button><a class="mini-live" href="#/view/${id}"><div class="thumb" id="mini"></div><span>${I.eye} Ko‘rish</span></a><button class="btn pri" id="next">${step === 3 ? 'Tayyor' : 'Keyingi'}</button></div>`, { sync: true, cls: 'edit-main' });
  const lrefresh = () => { clearTimeout(rT); rT = setTimeout(() => { const cvd = letterCv(d); if (wide()) pagesInto($('#live'), cvd, d); else letterThumb($('#mini'), d); if (step === 3) pagesInto($('#final'), cvd, d); }, 250); };
  const lcommit = () => { st.update(id, clone(d)); lrefresh(); };
  const gen = () => { d.body = letterText(d.tpl, d.lang, { ...d, name: E.fullName(letterCv(d).p) }); };
  $('#prev').onclick = () => go(`#/letter/${id}/${step - 1}`);
  $('#next').onclick = () => { if (step === 1 && !d.body.trim()) { gen(); lcommit(); } if (step === 3) go('#/letters'); else go(`#/letter/${id}/${step + 1}`); };
  const f = $('#lform');
  f.addEventListener('input', e => { const t = e.target; if (t.dataset.l) { d[t.dataset.l] = t.value; if (t.dataset.l === 'cvId') { const c = st.get(t.value)?.data; if (c) { d.lang = c.lang; if (!d.role) d.role = c.p.headline; const fc = fromCv(c); if (!d.skills) d.skills = fc.skills; if (!d.years) d.years = fc.years; } lcommit(); return viewLetter(id, step); } lcommit(); } else if (t.dataset.lp) { d.p = { ...(d.p || {}), [t.dataset.lp]: t.value }; lcommit(); } });
  f.addEventListener('change', e => { if (e.target.dataset.l === 'cvId') return; });
  f.addEventListener('click', async e => {
    const b = e.target.closest('[data-la]'); if (!b) return; e.preventDefault(); const a = b.dataset.la, v = b.dataset.v;
    if (a === 'lang') { d.lang = v; if (d.body.trim() && await ask('Matn ham shu tilda qayta yig‘ilsinmi?', 'Hozirgi matn almashtiriladi.', 'Ha, yig‘ish')) gen(); lcommit(); viewLetter(id, step); }
    if (a === 'tpl') { if (!LETTERS[v].free && !prem) return premiumSheet('Cover Letter shablonlari — Premium’da. «Standart» shablon bepul.'); d.tpl = v; if (d.body.trim() && await ask('Matn yangi shablon bo‘yicha qayta yig‘ilsinmi?', 'Hozirgi matn almashtiriladi.', 'Ha, yig‘ish')) gen(); lcommit(); viewLetter(id, step); }
    if (a === 'gen') { if (!d.body.trim() || await ask('Matn qayta yig‘ilsinmi?', 'Siz qilgan tahrirlar o‘chadi.', 'Qayta yig‘ish')) { gen(); lcommit(); viewLetter(id, step); } }
    if (a === 'pdf') { st.flush(id); exportPdf({ ...st.get(id), data: clone(d) }); }
  });
  lrefresh();
}
const inp2 = (k, label, v) => `<label class="fl"><span>${label}</span><input data-l="${k}" type="date" value="${esc(v || '')}"></label>`;

// ---------- PREMIUM ----------
async function viewPremium(token) {
  shell('Olam CV Premium', `<div class="pad prem">
    <div class="prem-hero"><div class="prem-ic">${I.star}</div><h2>Olam CV Premium</h2><p>Har bir vakansiya uchun alohida, mukammal CV.</p></div>
    <div id="pstate"></div>
    <div class="cmp"><div><b>Bepul</b><ul class="ticks"><li>3 ta shablon (Classic, Modern, Minimal)</li><li>CV yaratish va tahrirlash</li><li>Jonli ko‘rinish</li><li>PDF eksport (A4, matnli)</li><li>1 ta CV va 1 ta xat saqlash</li></ul></div>
    <div class="pro"><b>Premium</b><ul class="ticks"><li>Barcha 10 ta shablon</li><li>30 tagacha CV va xat</li><li>Barcha ranglar, shriftlar, maxsus rang</li><li>1/2 ustun va zichlik sozlamalari</li><li>4 ta qo‘shimcha Cover Letter shabloni</li></ul></div></div>
    <div id="plans"><div class="spin c"></div></div>
    <details class="code"><summary>Menda faollashtirish kodi bor</summary><textarea id="code" rows="3" placeholder="Bot yuborgan kodni joylang"></textarea><button class="btn pri" id="act">Faollashtirish</button></details>
    <p class="muted small">Premium muddati tugasa ham CV’laringiz o‘chmaydi — faqat yangi CV qo‘shish va premium shablonni tanlash yopiladi. Savollar: <a href="https://t.me/onesuperapp">@onesuperapp</a></p>
  </div>`);
  const paint = () => { $('#pstate').innerHTML = st.premium() ? `<div class="prem-on">${I.check}<div><b>Premium faol</b><small>${new Date(S.plan.until).toLocaleDateString('ru-RU')} gacha</small></div></div>` : S.plan.expired ? '<p class="note">Premium muddati tugagan. CV’laringiz saqlangan — uzaytirish uchun tarif tanlang.</p>' : ''; };
  paint();
  const doAct = async code => {
    if (!st.online()) return toast('Faollashtirish uchun Olam’ni Telegram orqali oching', 'err');
    busy(true, 'Tekshirilmoqda…');
    try { await st.activate(code.trim()); paint(); toast('Premium faollashdi! 🎉'); haptic('heavy'); history.replaceState(null, '', '#/premium'); }
    catch (e) { toast(e.message, 'err'); } finally { busy(false); }
  };
  $('#act').onclick = () => doAct($('#code').value);
  if (token) doAct(token);
  if (st.online()) st.refreshPlan().then(paint).catch(() => {});
  try {
    const j = await st.prices();
    const fmt = n => Number(n).toLocaleString('ru-RU').replace(/\u00a0/g, ' ') + ' so‘m';
    $('#plans').innerHTML = (j.plans || []).map(p => `<button class="plan" data-p="${p.id}"><div><b>${esc(p.title.replace('Olam CV Premium — ', ''))}</b><small>${esc(p.sub)}</small></div><span>${fmt(p.a)}</span>${p.tag ? `<em>${esc(p.tag)}</em>` : ''}</button>`).join('') + (j.payable ? '' : '<p class="note">To‘lov vaqtincha sozlanmoqda. @onesuperapp ga yozing.</p>');
    $('#plans').onclick = e => { const b = e.target.closest('[data-p]'); if (b) buy(b.dataset.p); };
  } catch { $('#plans').innerHTML = '<p class="note">Narxlarni yuklab bo‘lmadi. Internetni tekshiring.</p>'; }
}
async function buy(plan) {
  if (!st.online()) return toast('To‘lov uchun Olam’ni Telegram orqali oching (@onesuperapp)', 'err');
  busy(true, 'Buyurtma yaratilmoqda…');
  let j; try { j = await st.payApi({ action: 'create', plan }); } catch (e) { busy(false); return toast(e.message, 'err'); }
  busy(false);
  const fmt = n => Number(n).toLocaleString('ru-RU').replace(/\u00a0/g, ' ') + ' so‘m';
  const s = sheet(`<h3>Buyurtma #${esc(j.order.id)}</h3><p class="muted">${esc(j.order.title)}</p>
    <div class="paybox"><small>To‘lov summasi</small><b>${fmt(j.order.amount)}</b><small>Karta raqami</small><button class="card-no" id="cno">${esc(j.card)} <span>nusxa</span></button>${j.cardName ? `<small>${esc(j.cardName)}</small>` : ''}</div>
    <ol class="steps-l"><li>Yuqoridagi kartaga aniq summani o‘tkazing (Click, Payme, bank ilovasi).</li><li>«To‘ladim» tugmasini bosing.</li><li>Admin tekshiradi va bot sizga «Premiumni faollashtirish» tugmasini yuboradi.</li></ol>
    <button class="btn pri big" id="paid">To‘ladim</button><p class="muted small">Buyurtma 2 soat amal qiladi.</p>`);
  $('#cno').onclick = () => { navigator.clipboard?.writeText(j.card.replace(/\s/g, '')).then(() => toast('Karta raqami nusxalandi')); };
  $('#paid').onclick = async () => {
    busy(true, 'Yuborilmoqda…');
    try { await st.payApi({ action: 'paid', ticket: j.ticket }); closeSheet(); sheet(`<h3>Rahmat! ⏳</h3><p class="muted">To‘lov tekshirilmoqda. Tasdiqlangach @onesuperapp botida «Premiumni faollashtirish» tugmasi keladi — uni bosing.</p><button class="btn pri" onclick="this.closest('.sheet-wrap').remove()">Tushunarli</button>`); }
    catch (e) { toast(e.message, 'err'); } finally { busy(false); }
  };
  void s;
}

// ---------- ishga tushirish ----------
(async () => {
  app.innerHTML = '<div class="boot"><span class="spin"></span><b>Olam CV</b></div>';
  await st.load();
  const sp = tg?.initDataUnsafe?.start_param || '';
  if (/^cvp_/.test(sp) && !location.hash) location.hash = '#/premium/' + sp.slice(4);
  route();
})();
