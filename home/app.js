// Olam HOME — bosh sahifa: yangi loyiha, loyihalarim, shablonlar, oxirgilar, sevimlilar, sozlamalar.
import { newProject, PROJECT_TYPES, stats, fmtArea, clone, uid } from './model.js?v=h3';
import { listProjects, getProject, saveProject, deleteProject, settings, storageKind, hooks } from './store.js?v=h3';
import { prem, openPremium, activatedText } from './premium.js?v=h3';
import { cloudOK, pushSoon, removeRemote, syncAll, syncState } from './sync.js?v=h3';
import { sheet, busy, copyText, shareTelegram } from './ui.js?v=h3';
import { parseProjectJSON, freshCopy, unpackProject, shareLink } from './export.js?v=h3';
import { TEMPLATES, makeFromTemplate } from './templates.js?v=h3';
import { thumbnail } from './plan2d.js?v=h3';
import { IC } from './icons.js?v=h3';

const app = document.getElementById('app');
const tg = window.Telegram?.WebApp;
try { tg?.ready(); tg?.expand(); tg?.setHeaderColor?.('#ffffff'); tg?.setBackgroundColor?.('#faf9ff'); tg?.disableVerticalSwipes?.(); } catch { }
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtDate = t => { if (!t) return '—'; const d = new Date(t), now = new Date(), diff = (now - d) / 1000; if (diff < 60) return 'hozirgina'; if (diff < 3600) return `${Math.floor(diff / 60)} daqiqa oldin`; if (d.toDateString() === now.toDateString()) return 'bugun ' + d.toTimeString().slice(0, 5); const y = new Date(now - 864e5); if (d.toDateString() === y.toDateString()) return 'kecha ' + d.toTimeString().slice(0, 5); return d.toLocaleDateString('uz-UZ', { day: '2-digit', month: '2-digit', year: 'numeric' }); };

// ---------------------------------------------------------------- toast va modal
const toastBox = document.createElement('div'); toastBox.className = 'toasts'; document.body.appendChild(toastBox);
export function toast(msg) { const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; toastBox.appendChild(t); setTimeout(() => t.classList.add('out'), 2300); setTimeout(() => t.remove(), 2700); while (toastBox.children.length > 3) toastBox.firstChild.remove(); try { tg?.HapticFeedback?.selectionChanged(); } catch { } }
export function modal({ title, text = '', input = null, ok = 'OK', cancel = 'Bekor qilish', danger = false }) {
  return new Promise(res => {
    const m = document.createElement('div'); m.className = 'modal';
    m.innerHTML = `<div class="mbox" role="dialog" aria-modal="true"><h3>${esc(title)}</h3>${text ? `<p>${esc(text)}</p>` : ''}${input != null ? `<input class="minput" maxlength="60" value="${esc(input)}">` : ''}<div class="mact"><button class="btn ghost" data-r="0">${esc(cancel)}</button><button class="btn ${danger ? 'danger' : 'pri'}" data-r="1">${esc(ok)}</button></div></div>`;
    document.body.appendChild(m); const inp = m.querySelector('input'); if (inp) { setTimeout(() => { inp.focus(); inp.select(); }, 50); inp.addEventListener('keydown', e => { if (e.key === 'Enter') done(true); if (e.key === 'Escape') done(false); }); }
    const done = y => { m.remove(); res(y ? (inp ? inp.value.trim() : true) : (inp ? null : false)); };
    m.addEventListener('click', e => { if (e.target === m) done(false); const r = e.target.closest('[data-r]'); if (r) done(r.dataset.r === '1'); });
  });
}

// ---------------------------------------------------------------- holat
let projects = [], tab = 'home', q = '', sortBy = 'updated';
const tplThumbs = new Map();
const tplInfo = new Map();
const tpl3d = new Map();
hooks.afterSave = p => pushSoon(p);
hooks.afterDelete = id => removeRemote(id);
function tplData(t) { if (!tplInfo.has(t.id)) { const p = t.make(); tplInfo.set(t.id, stats(p)); tplThumbs.set(t.id, thumbnail(p, 320, 210)); } return { st: tplInfo.get(t.id), img: tplThumbs.get(t.id) }; }

const TYPES = [
  ['blank', 'Bo‘sh loyiha', 'Noldan chizing', IC.plus],
  ['house', 'Tayyor uy', '3 xonali, 120 m²', IC.home],
  ['apartment', 'Kvartira', '2 xonali + balkon', IC.room],
  ['yard', 'Hovlili uy', 'Basseyn, bog‘, darvoza', IC.site],
  ['two', 'Ikki qavatli', 'Zina, garaj, balkon', IC.layers],
  ['multi', 'Ko‘p qavatli', '4 qavat, 8 kvartira', IC.stairs],
  ['commercial', 'Tijorat', 'Do‘kon va ofis', IC.grid]
];
const TYPE_TPL = { house: 'house', apartment: 'apartment', yard: 'yard', two: 'two', multi: 'multi', commercial: 'commercial' };

async function load() { projects = await listProjects(); }

function card(p) {
  const s = stats(p);
  return `<article class="pc" data-id="${p.id}">
    <button class="pc-img" data-open="${p.id}" aria-label="Ochish">${p.preview ? `<img src="${p.preview}" alt="" loading="lazy">` : `<span class="pc-empty">${IC.plan}</span>`}</button>
    <button class="pc-fav ${p.fav ? 'on' : ''}" data-fav="${p.id}" title="Sevimli">${IC.star}</button>
    <div class="pc-b"><div class="pc-t"><b title="${esc(p.name)}">${esc(p.name)}</b><button class="ib sm" data-menu="${p.id}" title="Amallar">${IC.dots}</button></div>
    <small>${esc(PROJECT_TYPES[p.type] || 'Loyiha')} · ${fmtArea(s.area)} · ${s.rooms} xona</small>
    <small class="dim">Tahrir: ${fmtDate(p.updatedAt)}</small></div>
  </article>`;
}
function tplCard(t) {
  const { st, img } = tplData(t);
  return `<article class="tc"><button class="tc-img" data-tpld="${t.id}" aria-label="Ko‘rish"><img src="${img}" alt=""><span class="tag">${esc(t.tag)}</span></button>
    <div class="tc-b"><b>${esc(t.name)}</b><small>${fmtArea(st.area)} · ${st.rooms} xona · ${st.floors} qavat</small>
    <button class="btn pri sm" data-tpl="${t.id}">${IC.edit}<span>Tahrirlash</span></button></div></article>`;
}
const section = (title, body, more) => `<section class="sec-h"><div class="sh"><h2>${title}</h2>${more ? `<button class="link" data-tab="${more}">Barchasi</button>` : ''}</div>${body}</section>`;

function render() {
  const recent = [...projects].sort((a, b) => (b.openedAt || b.updatedAt || 0) - (a.openedAt || a.updatedAt || 0)).slice(0, 8);
  const favs = projects.filter(p => p.fav);
  const groups = { house: TEMPLATES.filter(t => t.group === 'house'), interior: TEMPLATES.filter(t => t.group === 'interior'), exterior: TEMPLATES.filter(t => t.group === 'exterior') };
  let body = '';
  if (tab === 'home') {
    body += `<section class="hero"><div class="hero-t"><span class="kicker">Olam HOME</span><h1>Uyingizni 2D va 3D’da loyihalang</h1><p>Devor, xona, eshik, deraza va mebellar — barchasi bitta modelda. 2D rejadan 3D avtomatik quriladi.</p></div><img src="../assets/one-icon.png" alt="" class="hero-cat"></section>`;
    body += section('Yangi loyiha', `<div class="types">${TYPES.map(([id, n, d, ic]) => `<button class="type" data-new="${id}"><span class="ti">${ic}</span><b>${n}</b><small>${d}</small></button>`).join('')}</div>`);
    body += section('Oxirgi loyihalar', recent.length ? `<div class="row">${recent.map(card).join('')}</div>` : `<div class="empty">${IC.folder}<p>Hali loyiha yo‘q. Yuqoridan yangi loyiha yarating yoki shablonni oching.</p></div>`, projects.length ? 'projects' : '');
    if (favs.length) body += section('Sevimlilar', `<div class="row">${favs.map(card).join('')}</div>`, 'favs');
    body += section('Uy shablonlari', `<div class="row">${groups.house.map(tplCard).join('')}</div>`, 'templates');
    body += section('Interyer shablonlari', `<div class="row">${groups.interior.map(tplCard).join('')}</div>`, 'templates');
    body += section('Eksteryer shablonlari', `<div class="row">${groups.exterior.map(tplCard).join('')}</div>`, 'templates');
  } else if (tab === 'projects' || tab === 'favs') {
    let list = tab === 'favs' ? favs : projects; const qq = q.trim().toLowerCase(); if (qq) list = list.filter(p => p.name.toLowerCase().includes(qq));
    list = [...list].sort(sortBy === 'name' ? (a, b) => a.name.localeCompare(b.name) : sortBy === 'created' ? (a, b) => b.createdAt - a.createdAt : (a, b) => b.updatedAt - a.updatedAt);
    body += `<div class="pg-h"><h1>${tab === 'favs' ? 'Sevimlilar' : 'Mening loyihalarim'}</h1><div class="pg-a">${tab === 'projects' ? `<button class="btn ghost" data-import>${IC.upload}<span>JSON import</span></button>` : ''}<button class="btn pri" data-new="blank">${IC.plus}<span>Yangi loyiha</span></button></div></div>
      <div class="filters"><div class="search">${IC.search}<input id="q" placeholder="Loyiha nomini qidirish" value="${esc(q)}"></div><select id="sort"><option value="updated" ${sortBy === 'updated' ? 'selected' : ''}>Oxirgi tahrir</option><option value="created" ${sortBy === 'created' ? 'selected' : ''}>Yaratilgan sana</option><option value="name" ${sortBy === 'name' ? 'selected' : ''}>Nomi (A–Z)</option></select></div>`;
    body += list.length ? `<div class="grid">${list.map(card).join('')}</div>` : `<div class="empty">${tab === 'favs' ? IC.star : IC.folder}<p>${tab === 'favs' ? 'Sevimli loyiha yo‘q. Loyiha kartasidagi ★ ni bosing.' : qq ? 'Hech narsa topilmadi.' : 'Hali loyiha yo‘q.'}</p></div>`;
  } else if (tab === 'templates') {
    body += `<div class="pg-h"><h1>Shablonlar</h1></div><p class="lead">Shablon ochilganda uning nusxasi yaratiladi — asl shablon o‘zgarmaydi.</p>`;
    body += section('Uy shablonlari', `<div class="grid">${groups.house.map(tplCard).join('')}</div>`);
    body += section('Interyer shablonlari', `<div class="grid">${groups.interior.map(tplCard).join('')}</div>`);
    body += section('Eksteryer shablonlari', `<div class="grid">${groups.exterior.map(tplCard).join('')}</div>`);
  } else if (tab === 'settings') {
    const s = settings.get();
    body += `<div class="pg-h"><h1>Sozlamalar</h1></div>
      <div class="set">
        <label class="sr"><div><b>O‘lchov birligi</b><small>Devor va xona o‘lchamlari</small></div><select data-set="unit"><option value="m" ${s.unit === 'm' ? 'selected' : ''}>Metr (m)</option><option value="cm" ${s.unit === 'cm' ? 'selected' : ''}>Santimetr (cm)</option></select></label>
        <label class="sr"><div><b>To‘r (grid)</b><small>2D rejada katakchalar</small></div><input type="checkbox" class="sw-t" data-set="grid" ${s.grid ? 'checked' : ''}></label>
        <label class="sr"><div><b>Yopishish (snap)</b><small>Nuqtalar, burchaklar va to‘rga yopishish</small></div><input type="checkbox" class="sw-t" data-set="snap" ${s.snap ? 'checked' : ''}></label>
        <div class="sr"><div><b>Saqlash joyi</b><small id="sk">Qurilmada (avtomatik saqlash)</small></div><span class="badge">${projects.length} loyiha</span></div>
        <div class="sr"><div><b>Olam HOME Premium</b><small>${prem.active() ? `Faol · ${prem.until()} gacha · PNG, PDF, HD render, JSON yuklab olish` : 'Oylik 29 000 so‘m · yillik 199 000 so‘m · bir martalik eksport 9 900 so‘m'}</small></div><button class="btn ${prem.active() ? 'ghost' : 'pri'} sm" data-prem>${IC.crown}<span>${prem.active() ? 'Faol' : 'Premium olish'}</span></button></div>
        <div class="sr"><div><b>Telegram bulut (sinxronlash)</b><small>${cloudOK() ? `Yoqilgan · ${syncState.last ? 'oxirgi: ' + fmtDate(syncState.last) : 'hali sinxronlanmagan'}${syncState.error ? ' · xato: ' + esc(syncState.error) : ''}` : 'Faqat @onesuperapp ichida ishlaydi — loyihalar boshqa qurilmalarda ham ochiladi'}</small></div><button class="btn ghost sm" data-sync ${cloudOK() ? '' : 'disabled'}>${IC.cloud}<span>Sinxronlash</span></button></div>
        <div class="sr"><div><b>Barcha loyihalarni o‘chirish</b><small>Bu qurilmadagi barcha loyihalar o‘chadi</small></div><button class="btn danger sm" data-wipe>${IC.trash}<span>O‘chirish</span></button></div>
      </div>`;
  }
  app.innerHTML = `<div class="home">
    <aside class="side"><a class="brand" href="#/"><img src="../assets/one-icon.png" alt=""><span><b>Olam</b> HOME</span></a>
      <nav>${[['home', 'Bosh sahifa', IC.home, 'Asosiy'], ['projects', 'Loyihalarim', IC.folder, 'Loyihalar'], ['templates', 'Shablonlar', IC.grid, 'Shablonlar'], ['favs', 'Sevimlilar', IC.star, 'Sevimli'], ['settings', 'Sozlamalar', IC.gear, 'Sozlama']].map(([id, n, ic, sh]) => `<button class="nv ${tab === id ? 'on' : ''}" data-tab="${id}">${ic}<span class="nl">${n}</span><span class="ns">${sh}</span></button>`).join('')}</nav>
      <a class="back-one" href="../">${IC.back}<span>Olam ga qaytish</span></a></aside>
    <main class="main"><header class="mtop"><a class="brand" href="#/"><img src="../assets/one-icon.png" alt=""><span><b>Olam</b> HOME</span></a><a class="ib" href="../" title="Olam ga qaytish">${IC.back}</a></header>${body}</main>
  </div>`;
  if (tab === 'settings') storageKind().then(k => { const e = document.getElementById('sk'); if (e) e.textContent = `Qurilmada · ${k} · avtomatik saqlash`; });
}

// ---------------------------------------------------------------- amallar
async function openProject(id) { location.hash = '#/p/' + id; }
async function createNew(type) {
  const p = TYPE_TPL[type] ? makeFromTemplate(TYPE_TPL[type]) : newProject('blank', 'Yangi loyiha');
  if (type === 'blank') { const n = projects.filter(x => /^Yangi loyiha/.test(x.name)).length; if (n) p.name = `Yangi loyiha ${n + 1}`; }
  p.preview = thumbnail(p); await saveProject(p); openProject(p.id);
}
async function fromTemplate(id) { const p = makeFromTemplate(id); p.preview = thumbnail(p); await saveProject(p); toast('Shablon nusxasi yaratildi'); openProject(p.id); }
function menu(id, anchor) {
  document.querySelector('.pop')?.remove(); const p = projects.find(x => x.id === id); if (!p) return;
  const r = anchor.getBoundingClientRect(), m = document.createElement('div'); m.className = 'pop';
  m.innerHTML = [['open', 'Ochish', IC.edit], ['rename', 'Nomini o‘zgartirish', IC.edit], ['dup', 'Nusxa olish', IC.dup], ['fav', p.fav ? 'Sevimlilardan olish' : 'Sevimlilarga', IC.star], ['share', 'Ulashish havolasi', IC.link], ['del', 'O‘chirish', IC.trash]].map(([a, n, ic]) => `<button data-pa="${a}" class="${a === 'del' ? 'danger' : ''}">${ic}<span>${n}</span></button>`).join('');
  document.body.appendChild(m); const mw = m.offsetWidth, mh = m.offsetHeight;
  m.style.left = Math.max(8, Math.min(innerWidth - mw - 8, r.right - mw)) + 'px'; m.style.top = (r.bottom + mh + 8 > innerHeight ? r.top - mh - 4 : r.bottom + 4) + 'px';
  const close = () => { m.remove(); document.removeEventListener('pointerdown', out, true); };
  const out = e => { if (!m.contains(e.target)) close(); }; setTimeout(() => document.addEventListener('pointerdown', out, true), 0);
  m.onclick = async e => {
    const a = e.target.closest('[data-pa]')?.dataset.pa; if (!a) return; close();
    if (a === 'open') openProject(id);
    else if (a === 'rename') { const n = await modal({ title: 'Nomini o‘zgartirish', input: p.name, ok: 'Saqlash' }); if (n) { p.name = n; p.updatedAt = Date.now(); await saveProject(p); toast('Nomi o‘zgartirildi'); refreshHome(); } }
    else if (a === 'dup') { const c = clone(p); c.id = uid(); c.name = p.name + ' (nusxa)'; c.createdAt = c.updatedAt = c.openedAt = Date.now(); c.fav = false; await saveProject(c); toast('Nusxa yaratildi'); refreshHome(); }
    else if (a === 'fav') { p.fav = !p.fav; await saveProject(p); refreshHome(); }
    else if (a === 'share') shareSheet(p);
    else if (a === 'del') { if (await modal({ title: `«${p.name}» o‘chirilsinmi?`, text: 'Bu amalni qaytarib bo‘lmaydi.', ok: 'O‘chirish', danger: true })) { await deleteProject(id); toast('Loyiha o‘chirildi'); refreshHome(); } }
  };
}
async function refreshHome() { await load(); render(); }

app.addEventListener('click', async e => {
  const t = e.target;
  const tb = t.closest('[data-tab]'); if (tb) { tab = tb.dataset.tab; render(); scrollTo(0, 0); return; }
  const nb = t.closest('[data-new]'); if (nb) { nb.disabled = true; await createNew(nb.dataset.new); return; }
  const td = t.closest('[data-tpld]'); if (td) return tplDetail(td.dataset.tpld);
  const tp = t.closest('[data-tpl]'); if (tp) { tp.disabled = true; await fromTemplate(tp.dataset.tpl); return; }
  if (t.closest('[data-import]')) return importJSON();
  if (t.closest('[data-prem]')) { const s = openPremium('', toast); s.onClose = () => render(); return; }
  if (t.closest('[data-sync]')) return runSync(true);
  const op = t.closest('[data-open]'); if (op) return openProject(op.dataset.open);
  const fv = t.closest('[data-fav]'); if (fv) { const p = projects.find(x => x.id === fv.dataset.fav); if (p) { p.fav = !p.fav; await saveProject(p); toast(p.fav ? 'Sevimlilarga qo‘shildi' : 'Sevimlilardan olindi'); render(); } return; }
  const mn = t.closest('[data-menu]'); if (mn) return menu(mn.dataset.menu, mn);
  if (t.closest('[data-wipe]')) { if (await modal({ title: 'Barcha loyihalar o‘chirilsinmi?', text: `${projects.length} ta loyiha butunlay o‘chadi.`, ok: 'Hammasini o‘chirish', danger: true })) { for (const p of projects) await deleteProject(p.id); toast('Barcha loyihalar o‘chirildi'); refreshHome(); } }
});
app.addEventListener('input', e => { if (e.target.id === 'q') { q = e.target.value; const pos = e.target.selectionStart; render(); const i = document.getElementById('q'); i.focus(); i.setSelectionRange(pos, pos); } });
app.addEventListener('change', e => {
  if (e.target.id === 'sort') { sortBy = e.target.value; render(); }
  const k = e.target.dataset?.set; if (k) { const s = settings.get(); s[k] = e.target.type === 'checkbox' ? e.target.checked : e.target.value; settings.set(s); toast('Saqlandi'); }
});

// ---------------------------------------------------------------- marshrut
let editor = null;
async function route() {
  document.querySelectorAll('.modal').forEach(m => m.remove());
  const sh = location.hash.match(/^#\/s\/([\w-]+)/);
  if (sh) {
    busy(true, 'Ulashilgan loyiha ochilmoqda…');
    try { const raw = await unpackProject(sh[1]); const p = freshCopy(raw); p.name = (raw.name || 'Loyiha') + ' (ulashilgan)'; p.preview = thumbnail(p); await saveProject(p); busy(false); toast('Ulashilgan loyiha nusxasi yaratildi'); location.replace('#/p/' + p.id); }
    catch (e) { busy(false); console.error(e); toast('Havola buzilgan yoki to‘liq emas'); location.replace('#/'); }
    return;
  }
  const pm = location.hash.match(/^#\/premium\/([\w.-]+)/);
  if (pm) {
    let r = null; try { r = await prem.activate(pm[1]); toast(activatedText(r)); } catch (e) { toast(e.message); }
    location.replace(r?.kind === 'one' && r.pid ? '#/p/' + r.pid : '#/'); return;
  }
  const m = location.hash.match(/^#\/p\/([\w-]+)/);
  if (m) {
    const p = await getProject(m[1]); if (!p) { toast('Loyiha topilmadi'); location.hash = '#/'; return; }
    p.openedAt = Date.now(); document.body.classList.add('in-editor');
    const { openEditor } = await import('./editor.js?v=h3');
    editor = openEditor(app, p, { toast, modal, onExit: () => { editor = null; if (location.hash.startsWith('#/p/')) location.hash = '#/'; } });
    try { tg?.BackButton?.show(); } catch { }
    return;
  }
  if (editor) { const ed = editor; editor = null; await ed.exit(); }
  document.body.classList.remove('in-editor'); try { tg?.BackButton?.hide(); } catch { }
  await refreshHome();
}
try { tg?.BackButton?.onClick(() => { if (editor) (editor.back || editor.exit)(); else location.href = '../'; }); } catch { }
addEventListener('hashchange', route);
route();
// Telegram bulut: premium va loyihalarni tiklash/sinxronlash
async function runSync(manual) {
  if (!cloudOK()) { if (manual) toast('Telegram bulut faqat @onesuperapp ichida ishlaydi'); return; }
  if (manual) toast('Sinxronlanmoqda…');
  const r = await syncAll(await listProjects(), { save: async p => { try { p.preview = thumbnail(p); } catch { } await saveProject(p, { quiet: true }); }, remove: id => deleteProject(id, { quiet: true }) });
  if (manual) toast(r.ok ? `Tayyor · ${r.got} ta yuklandi, ${r.sent} ta yuborildi` : (r.reason || 'Sinxronlab bo‘lmadi'));
  if (!editor && (r.got || r.del || manual)) refreshHome();
}
prem.restore().then(() => { if (!editor && tab === 'settings') render(); });
setTimeout(() => runSync(false), 600);

// ---------------------------------------------------------------- shablon tafsiloti (2D / 3D), JSON import, ulashish
function tplDetail(id) {
  const t = TEMPLATES.find(x => x.id === id); if (!t) return; const { st } = tplData(t);
  const big2d = thumbnail(t.make(), 720, 470);
  const s = sheet(t.name, `<div class="tpl-d"><div class="seg tpl-tabs"><button class="on" data-v="2d">${IC.plan}<span>2D reja</span></button><button data-v="3d">${IC.cube}<span>3D ko‘rinish</span></button></div>
    <div class="tpl-img"><img src="${big2d}" alt=""><div class="tpl-load">3D tayyorlanmoqda…</div></div>
    <div class="stats"><div><b>${fmtArea(st.area)}</b><small>Maydon</small></div><div><b>${st.rooms}</b><small>Xonalar</small></div><div><b>${st.floors}</b><small>Qavatlar</small></div></div>
    <p class="note">${esc(t.tag)} · shablon ochilganda uning nusxasi yaratiladi — asl shablon o‘zgarmaydi.</p>
    <div class="mact"><button class="btn ghost" data-x>Yopish</button><button class="btn pri" data-go>${IC.edit}<span>Tahrirlash</span></button></div></div>`, { wide: true });
  const img = s.body.querySelector('.tpl-img img'), box = s.body.querySelector('.tpl-img');
  s.body.querySelectorAll('[data-v]').forEach(b => b.onclick = async () => {
    s.body.querySelectorAll('[data-v]').forEach(x => x.classList.toggle('on', x === b));
    if (b.dataset.v === '2d') { img.src = big2d; return; }
    if (!tpl3d.has(id)) {
      box.classList.add('loading'); await new Promise(r => setTimeout(r, 30));
      try { const { View3D } = await import('./view3d.js?v=h3'); tpl3d.set(id, View3D.snapshotProject(t.make(), 900, 590, { quality: 'medium' })); } catch (e) { console.error(e); toast('3D ko‘rinishni yaratib bo‘lmadi'); }
      box.classList.remove('loading');
    }
    if (tpl3d.has(id) && s.body.querySelector('[data-v="3d"]').classList.contains('on')) img.src = tpl3d.get(id);
  });
  s.body.querySelector('[data-x]').onclick = () => s.close();
  s.body.querySelector('[data-go]').onclick = () => { s.close(); fromTemplate(id); };
}
function importJSON() {
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json,application/json';
  inp.onchange = async () => {
    const f = inp.files[0]; if (!f) return; if (f.size > 5e6) return toast('Fayl juda katta');
    try { const p = parseProjectJSON(await f.text()); p.preview = thumbnail(p); await saveProject(p); toast(`«${p.name}» import qilindi`); refreshHome(); }
    catch (e) { toast(e.message || 'Import xatosi'); }
  };
  inp.click();
}
async function shareSheet(p) {
  busy(true, 'Havola tayyorlanmoqda…'); let url = ''; try { url = await shareLink(p); } catch { } busy(false);
  if (!url) return toast('Havola yaratib bo‘lmadi');
  const s = sheet('Ulashish havolasi', `<p class="note">Havolani ochgan kishi «${esc(p.name)}» loyihasining tahrirlanadigan nusxasini oladi.${url.length > 3800 ? ' Havola uzun — Telegram xabariga sig‘masa, «Nusxa olish» ni ishlating.' : ''}</p><input class="minput" readonly value="${esc(url)}"><div class="mact"><button class="btn ghost" data-cp>${IC.copy}<span>Nusxa olish</span></button><button class="btn pri" data-tg>${IC.share}<span>Telegramda</span></button></div>`);
  s.body.querySelector('[data-cp]').onclick = async () => toast(await copyText(url) ? 'Havola nusxalandi' : 'Nusxa olib bo‘lmadi');
  s.body.querySelector('[data-tg]').onclick = () => shareTelegram(url, `Olam HOME loyihasi: ${p.name}`);
}
