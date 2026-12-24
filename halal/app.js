// Olam HALAL — universal mahsulot skaneri (Telegram Mini App). Halollik va boykot — ikki MUSTAQIL tekshiruv.
import {
  tg,
  inTelegram,
  call,
  t,
  L,
  esc,
  safeHref,
  fmtDate,
  ago,
  setLang,
  lang,
  LANGS,
  haptic,
  openLink,
  saveRecent,
  loadRecent,
  cacheProduct,
  cachedProduct,
  extractCode,
  gtinOk,
  tgName,
  store
} from './core.js?v=h1';
import { Scanner, decodeImageFile, compressImage, ocr, OCR_LANGS } from './scan.js?v=h1';
import { icon } from './icons.js?v=h1';

const app = document.getElementById('app');
const S = {
  me: null,
  recent: [],
  boycott: null,
  sources: null,
  news: null,
  last: null,
  scanner: null,
  online: navigator.onLine
};
try {
  tg?.ready();
  tg?.expand();
  tg?.setHeaderColor?.('#111116');
  tg?.setBackgroundColor?.('#111116');
  tg?.disableVerticalSwipes?.();
} catch {}
setLang(
  localStorage.getItem('onehalal:lang') || (tg?.initDataUnsafe?.user?.language_code || '').slice(0, 2) || 'uz'
);

// ---------- holat belgilari
const HAL = {
  halal: ['g', 'st_halal', 'check'],
  haram: ['r', 'st_haram', 'x'],
  doubt: ['y', 'st_doubt', 'alert'],
  unknown: ['n', 'st_unknown', 'help']
};
const BOY = {
  official: ['r', 'b_official', 'ban'],
  recommendation: ['o', 'b_rec', 'flag'],
  not_found: ['g', 'b_nf', 'check'],
  no_data: ['n', 'b_nd', 'help']
};
const hal = s => HAL[s] || HAL.unknown;
const boy = s => BOY[s] || BOY.no_data;
const pill = (m, small) =>
  `<span class="pill ${m[0]}${small ? ' sm' : ''}">${icon(m[2], small ? 12 : 14, 2.6)}${t(m[1])}</span>`;
const logo = (sub = 'HALAL') =>
  `<div class="logo"><img src="../assets/one-icon.png" alt="" width="34" height="34"><span>Olam <b>${sub}</b></span></div>`;
const spinner = () => `<div class="loading"><span class="spin"></span></div>`;
const PTYPES = ['food', 'cosmetic', 'medicine', 'hygiene', 'household', 'clothing', 'other'];

// ---------- bildirish / oyna
let toastT;
function toast(m, kind = '') {
  let el = document.querySelector('.toast');
  if (!el) {
    el = document.createElement('div');
    el.className = 'toast';
    document.body.appendChild(el);
  }
  el.className = 'toast show ' + kind;
  el.textContent = m;
  clearTimeout(toastT);
  toastT = setTimeout(() => el.classList.remove('show'), 2600);
}
function sheet(html, onMount) {
  closeSheet();
  const w = document.createElement('div');
  w.className = 'sheet-w';
  w.innerHTML = `<div class="sheet-bg"></div><div class="sheet" role="dialog"><div class="grab"></div>${html}</div>`;
  document.body.appendChild(w);
  document.body.classList.add('noscroll');
  requestAnimationFrame(() => w.classList.add('open'));
  w.querySelector('.sheet-bg').onclick = closeSheet;
  w.querySelectorAll('[data-close]').forEach(b => (b.onclick = closeSheet));
  try {
    tg?.BackButton?.show();
  } catch {}
  onMount?.(w.querySelector('.sheet'));
  return w;
}
function closeSheet() {
  const w = document.querySelector('.sheet-w');
  if (!w) return false;
  w.classList.remove('open');
  document.body.classList.remove('noscroll');
  setTimeout(() => w.remove(), 220);
  syncBack();
  return true;
}
function confirmBox(msg, okText) {
  return new Promise(res => {
    sheet(
      `<h3>${esc(msg)}</h3><div class="row mt"><button class="btn ghost grow" data-close>${t('cancel')}</button><button class="btn danger grow" data-ok>${esc(okText || t('ok'))}</button></div>`,
      s => {
        s.querySelector('[data-ok]').onclick = () => {
          closeSheet();
          res(true);
        };
        s.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', () => res(false)));
      }
    );
  });
}
const errBox = (m, retry = true) =>
  `<div class="empty err">${icon('alert', 34)}<b>${t('err_title')}</b><p>${esc(m)}</p>${retry ? `<button class="btn ghost sm" data-act="retry">${icon('refresh', 16)}${t('retry')}</button>` : ''}</div>`;

// ---------- marshrutlash
const TABS = [
  ['', 'home', 'nav_home'],
  ['scan', 'scan', 'nav_scan'],
  ['boycott', 'ban', 'nav_boycott'],
  ['history', 'history', 'nav_history'],
  ['profile', 'user', 'nav_profile']
];
const ROUTES = {
  '': { r: pageHome },
  scan: { r: pageScan, full: true },
  boycott: { r: pageBoycott },
  history: { r: pageHistory },
  profile: { r: pageProfile },
  p: { r: pageProduct, sub: true },
  text: { r: pageText, sub: true },
  ocr: { r: pageOcr, sub: true },
  search: { r: pageSearch, sub: true },
  add: { r: pageAdd, sub: true },
  sources: { r: pageSources, sub: true },
  ingredients: { r: pageIngredients, sub: true },
  result: { r: pageResult, sub: true },
  about: { r: pageAbout, sub: true }
};
const parseHash = () => {
  const h = location.hash.replace(/^#\/?/, '');
  const [path, q] = h.split('?');
  const parts = path.split('/').map(decodeURIComponent);
  return { name: parts[0] || '', arg: parts[1] || '', q: new URLSearchParams(q || '') };
};
export const go = (h, replace) => {
  const u = '#/' + h;
  if (replace) {
    history.replaceState(null, '', u);
    render();
  } else if (location.hash !== u) location.hash = u;
  else render();
};
function syncBack() {
  try {
    const r = ROUTES[parseHash().name] || ROUTES[''];
    if (document.querySelector('.sheet-w') || r.sub || r.full) tg?.BackButton?.show();
    else tg?.BackButton?.hide();
  } catch {}
}
function goBack() {
  if (history.length > 1 && parseHash().name !== '') history.back();
  else go('', true);
}
try {
  tg?.BackButton?.onClick(() => {
    if (!closeSheet()) goBack();
  });
} catch {}
window.addEventListener('hashchange', render);
// Tashqi rasm yuklanmasa — zaxira ikonka
window.addEventListener(
  'error',
  e => {
    const im = e.target;
    if (im?.tagName === 'IMG' && im.parentElement?.matches('.ph-img,.li-img,.rc-img'))
      im.outerHTML = icon('barcode', 22);
  },
  true
);
window.addEventListener('online', () => {
  S.online = true;
  document.body.classList.remove('offline');
});
window.addEventListener('offline', () => {
  S.online = false;
  document.body.classList.add('offline');
});

function shell(title, body, opts = {}) {
  const { name } = parseHash();
  const sub = opts.sub;
  return `<header class="top">${sub ? `<div class="top-l"><button class="ib" data-act="back" aria-label="${t('back')}">${icon('back', 22)}</button><h1>${esc(title)}</h1></div>` : `${logo()}<button class="ib" data-go="search" aria-label="${t('search')}">${icon('search', 21)}</button>`}</header>
  <div class="offline-bar">${icon('globe', 14)}${t('offline')}</div>
  <main class="view">${body}</main>
  <nav class="tabs">${TABS.map(([h, ic, lb]) => `<a href="#/${h}" class="${name === h || (h === '' && !ROUTES[name]) ? 'on' : ''}">${icon(ic, 22)}<span>${t(lb)}</span></a>`).join('')}</nav>`;
}
function bind(root = app) {
  root.querySelectorAll('[data-go]').forEach(b =>
    b.addEventListener('click', e => {
      e.preventDefault();
      haptic();
      go(b.dataset.go);
    })
  );
  root.querySelectorAll('[data-act=back]').forEach(b => b.addEventListener('click', goBack));
  root.querySelectorAll('[data-href]').forEach(b =>
    b.addEventListener('click', e => {
      e.preventDefault();
      openLink(b.dataset.href);
    })
  );
  root.querySelectorAll('a.ext').forEach(a =>
    a.addEventListener('click', e => {
      e.preventDefault();
      openLink(a.getAttribute('href'));
    })
  );
}
let renderSeq = 0;
async function render() {
  closeSheet();
  if (S.scanner && parseHash().name !== 'scan') {
    S.scanner.stop();
    S.scanner = null;
  }
  const { name, arg, q } = parseHash();
  const r = ROUTES[name] || ROUTES[''];
  const seq = ++renderSeq;
  document.body.classList.toggle('full', !!r.full);
  syncBack();
  window.scrollTo(0, 0);
  try {
    await r.r(arg, q, () => seq === renderSeq);
  } catch (e) {
    if (seq !== renderSeq) return;
    app.innerHTML = shell(t('err_title'), errBox(e.message), { sub: r.sub });
    bind();
    app.querySelector('[data-act=retry]')?.addEventListener('click', render);
  }
}

// =====================================================================================
// BOSH SAHIFA
// =====================================================================================
async function pageHome(arg, q, alive) {
  const rec = S.recent.length ? S.recent : await loadRecent();
  app.innerHTML = shell(
    '',
    `
    <section class="hero">
      <p class="hello">${t('hello', { name: esc(S.me?.profile?.name || tgName() || '') })}</p>
      <h2>${t('home_title')}</h2>
      <button class="scanbig" data-go="scan" aria-label="${t('scan_now')}">
        <span class="ring r1"></span><span class="ring r2"></span>
        <span class="core">${icon('scan', 46, 1.8)}<b>${t('scan_now')}</b><small>${t('scan_sub')}</small></span>
      </button>
    </section>
    <div class="quick">
      <button data-go="ocr">${icon('camera', 24)}<span>${t('q_ocr')}</span></button>
      <button data-go="search">${icon('search', 24)}<span>${t('q_search')}</span></button>
      <button data-act="code">${icon('keyboard', 24)}<span>${t('q_code')}</span></button>
      <button data-go="text">${icon('type', 24)}<span>${t('q_text')}</span></button>
    </div>
    <div class="sec-h"><h3>${t('recent')}</h3>${rec.length ? `<a href="#/history">${t('all')}</a>` : ''}</div>
    <div class="hscroll" id="recent">${rec.length ? rec.slice(0, 10).map(recentCard).join('') : `<div class="empty slim">${icon('history', 26)}<p>${t('recent_empty')}</p></div>`}</div>
    <button class="card link-card" data-go="boycott">
      <span class="lc-ic r">${icon('ban', 22)}</span>
      <span class="lc-t"><b>${t('boycott_list')}</b><small>${t('boycott_home_sub')}</small></span>${icon('chev', 18)}
    </button>
    <div class="card link-card static">
      <span class="lc-ic g">${icon('leaf', 22)}</span>
      <span class="lc-t"><b>${t('alternatives')}</b><small>${t('alt_home_sub')}</small></span>
    </div>
    <button class="card link-card" data-go="ingredients">
      <span class="lc-ic v">${icon('db', 22)}</span>
      <span class="lc-t"><b>${t('ingr_db')}</b><small>${t('ingr_db_sub')}</small></span>${icon('chev', 18)}
    </button>
    <div class="sec-h"><h3>${t('news')}</h3><a href="https://iifa-aifi.org/en/" class="ext">IIFA ${icon('ext', 13)}</a></div>
    <div class="card list" id="news">${spinner()}</div>
    <p class="disc">${icon('info', 14)}${t('disclaimer')}</p>
  `
  );
  bind();
  app.querySelector('[data-act=code]').onclick = codeSheet;
  bindRecent(app.querySelector('#recent'));
  loadNews(alive);
}
const recentCard = i => `<button class="rc" data-code="${esc(i.code || '')}">
  <span class="rc-img">${i.image ? `<img src="${esc(i.image)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : icon(i.code ? 'barcode' : 'type', 24)}</span>
  <b>${esc(i.name || i.code || t('text_analysis'))}</b>
  <span class="rc-st"><i class="dot ${hal(i.halal)[0]}"></i><i class="dot ${i.boycott ? boy(i.boycott)[0] : 'n'}"></i>${esc(ago(i.created))}</span></button>`;
function bindRecent(root) {
  root?.querySelectorAll('.rc,[data-code]').forEach(b =>
    b.addEventListener('click', () => {
      if (b.dataset.code) go('p/' + b.dataset.code + '?m=history');
      else toast(t('text_no_code'));
    })
  );
}
async function loadNews(alive) {
  const el = app.querySelector('#news');
  try {
    S.news ||= await call('news');
    if (!alive()) return;
    el.innerHTML = S.news.items.length
      ? S.news.items
          .slice(0, 5)
          .map(
            n =>
              `<a class="li ext" href="${safeHref(n.url)}"><span class="li-ic">${icon('news', 18)}</span><span class="li-t"><b>${esc(n.title)}</b><small>${esc(n.source)} · ${fmtDate(n.date)}</small></span>${icon('ext', 15)}</a>`
          )
          .join('')
      : `<p class="muted pad">${t('news_empty')}</p>`;
    bind(el);
  } catch (e) {
    if (alive()) el.innerHTML = `<p class="muted pad">${esc(e.message)}</p>`;
  }
}
function codeSheet() {
  sheet(
    `<h3>${t('enter_code')}</h3><p class="muted small">${t('enter_code_sub')}</p>
    <input class="inp mt" id="code" inputmode="numeric" autocomplete="off" maxlength="14" placeholder="4600000000000">
    <p class="small err-t" id="cerr"></p>
    <button class="btn pri wide mt" id="cgo">${icon('search', 18)}${t('check')}</button>`,
    s => {
      const inp = s.querySelector('#code');
      setTimeout(() => inp.focus(), 250);
      const sub = () => {
        const c = inp.value.replace(/\D/g, '');
        if (!/^\d{6,14}$/.test(c)) {
          s.querySelector('#cerr').textContent = t('code_bad');
          haptic('err');
          return;
        }
        if ([8, 12, 13, 14].includes(c.length) && !gtinOk(c)) {
          s.querySelector('#cerr').textContent = t('code_checksum');
        }
        closeSheet();
        go('p/' + c + '?m=manual');
      };
      s.querySelector('#cgo').onclick = sub;
      inp.onkeydown = e => {
        if (e.key === 'Enter') sub();
      };
    }
  );
}

// =====================================================================================
// SKANER
// =====================================================================================
async function pageScan(arg, q, alive) {
  app.innerHTML = `<div class="scanner">
    <video id="vid" playsinline muted autoplay></video>
    <div class="scan-ov"><div class="frame"><i></i><i></i><i></i><i></i><span class="laser"></span></div></div>
    <div class="scan-top"><button class="ib glass" data-act="close" aria-label="${t('close')}">${icon('x', 22)}</button><span class="scan-title">${t('scan_title')}</span><button class="ib glass" id="torch" hidden aria-label="${t('torch')}">${icon('flash', 20)}</button></div>
    <div class="scan-msg" id="smsg">${t('scan_starting')}</div>
    <div class="scan-bot">
      <label class="sb">${icon('image', 22)}<span>${t('from_photo')}</span><input type="file" accept="image/*" id="pic" hidden></label>
      <button class="sb" data-act="code">${icon('keyboard', 22)}<span>${t('q_code')}</span></button>
      <button class="sb" data-go="ocr">${icon('camera', 22)}<span>${t('q_ocr')}</span></button>
    </div>
  </div>`;
  bind();
  app.querySelector('[data-act=close]').onclick = goBack;
  app.querySelector('[data-act=code]').onclick = () => {
    S.scanner?.stop();
    codeSheet();
  };
  const msg = app.querySelector('#smsg');
  const onResult = res => {
    haptic('ok');
    handleScan(res.text, res.format);
  };
  app.querySelector('#pic').onchange = async e => {
    const f = e.target.files[0];
    if (!f) return;
    msg.textContent = t('decoding');
    try {
      const r = await decodeImageFile(f);
      if (r) onResult(r);
      else {
        msg.innerHTML = t('photo_no_code');
        haptic('err');
      }
    } catch {
      msg.textContent = t('photo_no_code');
    }
  };
  const sc = new Scanner(app.querySelector('#vid'), {
    onResult,
    onState: (st, info) => {
      if (st === 'running') {
        msg.textContent = t('scan_hint');
        if (info.torch) {
          const tb = app.querySelector('#torch');
          tb.hidden = false;
          tb.onclick = async () => tb.classList.toggle('on', await sc.torch());
        }
      }
    }
  });
  S.scanner = sc;
  try {
    await sc.start();
  } catch (e) {
    if (!alive()) return;
    const k = { denied: 'cam_denied', nocam: 'cam_none', lib: 'cam_lib' }[e.code] || 'cam_fail';
    app.querySelector('.scan-ov').innerHTML =
      `<div class="cam-err">${icon('camera', 40)}<b>${t(k)}</b><p>${t(k + '_sub')}</p><button class="btn pri" id="retry">${icon('refresh', 18)}${t('retry')}</button><label class="btn ghost">${icon('camera', 18)}${t('take_photo')}<input type="file" accept="image/*" capture="environment" id="pic2" hidden></label></div>`;
    msg.textContent = '';
    app.querySelector('#retry').onclick = () => render();
    app.querySelector('#pic2').onchange = app.querySelector('#pic').onchange;
  }
}
function handleScan(text, format) {
  const code = extractCode(text);
  S.scanner?.stop();
  if (code) return go('p/' + code + '?m=barcode', true);
  // Mahsulot kodi bo‘lmagan QR
  const isUrl = /^https?:\/\//i.test(text);
  sheet(
    `<h3>${icon('qr', 20)} ${t('qr_title')}</h3><p class="muted small">${t('qr_not_product')}</p><pre class="qr-txt">${esc(String(text).slice(0, 600))}</pre>
    ${isUrl ? `<p class="small warn-t">${t('qr_link_warn')}</p><button class="btn ghost wide" id="qopen">${icon('ext', 16)}${t('open_link')}</button>` : ''}
    <button class="btn pri wide mt" id="qagain">${icon('scan', 18)}${t('scan_again')}</button>`,
    s => {
      s.querySelector('#qopen')?.addEventListener('click', () => openLink(text));
      s.querySelector('#qagain').onclick = () => {
        closeSheet();
        render();
      };
    }
  );
}

// =====================================================================================
// MAHSULOT SAHIFASI
// =====================================================================================
async function pageProduct(code, q, alive) {
  if (!/^\d{6,14}$/.test(code)) return go('', true);
  app.innerHTML = shell(
    t('product'),
    `<div class="skel"><div class="sk-img"></div><div class="sk-l w70"></div><div class="sk-l w40"></div><div class="duo"><div class="sk-card"></div><div class="sk-card"></div></div><p class="muted center small">${t('checking')}</p></div>`,
    { sub: true }
  );
  bind();
  let res,
    offline = false;
  try {
    res = await call('product', { code, method: q.get('m') || 'barcode' });
  } catch (e) {
    const c = cachedProduct(code);
    if (e.code === 'net' && c) {
      res = c.d;
      offline = c.t;
    } else throw e;
  }
  if (!alive()) return;
  if (!res.found) return renderNotFound(code, res);
  cacheProduct(code, res);
  refreshRecent();
  app.innerHTML = shell(
    t('product'),
    (offline
      ? `<div class="banner">${icon('globe', 16)}${t('offline_cached', { d: fmtDate(offline) })}</div>`
      : '') + resultHtml(res),
    { sub: true }
  );
  bind();
  bindResult(res);
  haptic(res.halal.status === 'haram' || res.boycott.status === 'official' ? 'warn' : 'light');
}
function renderNotFound(code, res) {
  app.innerHTML = shell(
    t('product'),
    `
    <div class="nf">${icon('search', 40)}<h2>${t('nf_title')}</h2><p class="muted">${t('nf_sub')}</p><span class="chip mono">${esc(code)}</span>
    ${res.gtin_valid === false && [8, 12, 13, 14].includes(code.length) ? `<p class="small warn-t">${t('code_checksum')}</p>` : ''}</div>
    <div class="card list">
      <button class="li" data-go="add/${esc(code)}"><span class="li-ic">${icon('image', 18)}</span><span class="li-t"><b>${t('nf_add')}</b><small>${t('nf_add_sub')}</small></span>${icon('chev', 16)}</button>
      <button class="li" data-go="ocr?code=${esc(code)}"><span class="li-ic">${icon('camera', 18)}</span><span class="li-t"><b>${t('q_ocr')}</b><small>${t('nf_ocr_sub')}</small></span>${icon('chev', 16)}</button>
      <button class="li" data-go="search"><span class="li-ic">${icon('search', 18)}</span><span class="li-t"><b>${t('q_search')}</b><small>${t('nf_search_sub')}</small></span>${icon('chev', 16)}</button>
      <button class="li" data-act="code"><span class="li-ic">${icon('keyboard', 18)}</span><span class="li-t"><b>${t('nf_recode')}</b><small>${t('nf_recode_sub')}</small></span>${icon('chev', 16)}</button>
      <button class="li" data-go="text?code=${esc(code)}"><span class="li-ic">${icon('type', 18)}</span><span class="li-t"><b>${t('q_text')}</b><small>${t('nf_text_sub')}</small></span>${icon('chev', 16)}</button>
    </div>
    <p class="disc">${icon('info', 14)}${t('nf_sources')}</p>`,
    { sub: true }
  );
  bind();
  app.querySelector('[data-act=code]').onclick = codeSheet;
  refreshRecent();
}

const ORIGIN = {
  plant: 'o_plant',
  animal: 'o_animal',
  insect: 'o_insect',
  mineral: 'o_mineral',
  synthetic: 'o_synthetic',
  microbial: 'o_microbial',
  mixed: 'o_mixed',
  alcohol: 'o_alcohol'
};
const VERDICT = {
  allow: ['g', 'v_allow'],
  forbid: ['r', 'v_forbid'],
  conditional: ['y', 'v_cond'],
  differ: ['o', 'v_differ']
};
const REASON = {
  haram_ingredient: 'r_haram',
  alcoholic_category: 'r_alcohol_cat',
  no_ingredients: 'r_no_ingr',
  meat_no_cert: 'r_meat',
  doubt_ingredient: 'r_doubt',
  alcohol_free_drink: 'r_alcfree',
  unknown_ingredients: 'r_unknown',
  all_known_permissible: 'r_ok',
  halal_label: 'r_label'
};
function resultHtml(res) {
  const p = res.product,
    h = res.halal,
    b = res.boycott;
  const fat = Object.fromEntries((h.fatwas || []).map(f => [f.id, f]));
  const flagged = h.items.filter(i => i.st !== 'halal' || i.note);
  const user = p.source === 'user';
  const needAlt =
    p.code &&
    !res.manual &&
    p.source === 'off' &&
    (h.status === 'doubt' ||
      h.status === 'haram' ||
      b.status === 'official' ||
      b.status === 'recommendation');
  return `
  <div class="phero">
    <div class="ph-img">${p.image ? `<img src="${esc(p.image)}" alt="" referrerpolicy="no-referrer">` : icon(res.manual ? 'type' : 'barcode', 40, 1.6)}</div>
    <div class="ph-t">
      <h2>${esc(p.name || (res.manual ? t('text_analysis') : t('no_name')))}</h2>
      ${p.brand ? `<p class="muted">${esc(p.brand)}</p>` : ''}
      <div class="chips">${p.code ? `<span class="chip mono">${icon('barcode', 12)}${esc(p.code)}</span>` : ''}${p.ptype ? `<span class="chip">${t('pt_' + p.ptype)}</span>` : ''}${user ? `<span class="chip warn">${icon('alert', 12)}${t('unverified')}</span>` : ''}</div>
    </div>
  </div>
  <div class="duo">
    <a class="stc ${hal(h.status)[0]}" href="#s-halal" data-scroll="s-halal"><small>${t('halal_status')}</small><span class="stc-i">${icon(hal(h.status)[2], 26, 2.4)}</span><b>${t(hal(h.status)[1])}</b></a>
    <a class="stc ${boy(b.status)[0]}" href="#s-boy" data-scroll="s-boy"><small>${t('boycott_status')}</small><span class="stc-i">${icon(boy(b.status)[2], 26, 2.4)}</span><b>${t(boy(b.status)[1])}</b></a>
  </div>
  <p class="sep-note">${icon('info', 13)}${t('two_checks')}</p>

  <section class="card" id="s-halal">
    <div class="ch"><h4>${icon('shield', 18)}${t('halal_status')}</h4>${pill(hal(h.status))}</div>
    <p class="reason">${h.reason.map(r => esc(t(REASON[r] || r, { n: h.counts.unknown }))).join(' ')}</p>
    ${h.ctx === 'cosmetic' || h.ctx === 'medicine' ? `<p class="small muted">${t('ctx_' + h.ctx)}</p>` : ''}
    <div class="cert">${icon('award', 18)}<div><b>${t('certificate')}</b><p class="small">${res.certificate.verified.length ? res.certificate.verified.map(c => `${esc(c.body)} ${esc(c.cert_no)} <a class="ext" href="${safeHref(c.url)}">${t('link')}</a>`).join('<br>') : res.certificate.label.length ? t('cert_label') : t('cert_none')}</p></div></div>
    ${flagged.length ? `<h5 class="mt">${t('attention')}</h5>${flagged.map(i => ingRow(i, fat)).join('')}` : ''}
    ${h.unknown.length ? `<h5 class="mt">${t('not_in_db')} (${h.unknown.length})</h5><p class="small muted">${t('not_in_db_sub')}</p><div class="unk">${h.unknown.map(u => `<span>${esc(u)}</span>`).join('')}</div>` : ''}
    ${h.items.length ? `<a href="#s-ingr" data-scroll="s-ingr" class="lnk mt">${t('full_ingr')} (${h.items.length}) ${icon('chev', 14)}</a>` : ''}
  </section>

  <section class="card" id="s-boy">
    <div class="ch"><h4>${icon('ban', 18)}${t('boycott_status')}</h4>${pill(boy(b.status))}</div>
    ${b.matches.length ? b.matches.map(boyMatch).join('') : `<p class="reason">${t(b.status === 'no_data' ? 'b_nd_sub' : 'b_nf_sub')}</p>${b.scanned?.length ? `<p class="small muted">${t('b_checked_names')}: ${b.scanned.map(esc).join(', ')}</p>` : ''}<p class="small muted">${t('b_checked_src')}: <a class="ext" href="https://bdsmovement.net/Guide-to-BDS-Boycott">BDS Guide</a> (${fmtDate('2024-11-30')}) · ${t('checked')} ${fmtDate(b.checked)}</p>`}
  </section>

  <section class="card" id="s-ingr">
    <div class="ch"><h4>${icon('list', 18)}${t('ingr_analysis')}</h4><span class="muted small">${h.items.length}</span></div>
    ${
      h.source === 'none'
        ? `<p class="reason">${t('no_ingr_text')}</p>${p.code ? `<button class="btn ghost sm" data-go="ocr?code=${esc(p.code)}">${icon('camera', 16)}${t('q_ocr')}</button>` : ''}`
        : `
    <div class="legend"><span><i class="dot r"></i>${t('st_haram')}</span><span><i class="dot y"></i>${t('st_doubt')}</span><span><i class="dot n"></i>${t('st_unknown')}</span><span><i class="dot g"></i>${t('st_halal')}</span></div>
    ${h.items.map(i => ingRow(i, fat)).join('')}
    ${p.ingredients_text ? `<details class="raw"><summary>${t('raw_text')}</summary><p>${esc(p.ingredients_text)}</p></details>` : ''}`
    }
  </section>

  ${
    !res.manual
      ? `<section class="card">
    <div class="ch"><h4>${icon('info', 18)}${t('product_info')}</h4></div>
    <dl class="kv">
      ${kv(t('brand'), p.brand)}${kv(t('manufacturer'), p.manufacturer)}${kv(t('made_in'), p.country)}
      ${kv(
        t('sold_in'),
        (p.sold_in || [])
          .map(c => c.replace(/^[a-z]{2}:/, '').replace(/-/g, ' '))
          .slice(0, 6)
          .join(', ')
      )}
      ${kv(t('barcode'), p.code)}${kv(t('updated'), p.updated ? fmtDate(p.updated) : '')}
    </dl>
  </section>`
      : ''
  }

  ${needAlt ? `<section class="card" id="s-alt"><div class="ch"><h4>${icon('leaf', 18)}${t('alternatives')}</h4></div><p class="small muted">${t('alt_note')}</p><button class="btn ghost wide mt" id="altbtn">${icon('sparkle', 16)}${t('alt_load')}</button><div id="altlist"></div></section>` : ''}

  <section class="card" id="s-src">
    <div class="ch"><h4>${icon('book', 18)}${t('sources')}</h4></div>
    ${p.source_url ? srcRow('db', p.source_name, p.source_url, t('src_product') + ' · ODbL') : user ? `<div class="src">${icon('user', 16)}<div><b>${t('src_user')}</b><small>${t('src_user_sub')}</small></div></div>` : ''}
    ${(h.fatwas || []).map(f => srcRow('book', `${L(f.inst_name)} — ${f.number}`, f.url, `${L(f.title)} · ${f.date ? fmtDate(f.date) + ' · ' : ''}${t('checked')} ${fmtDate(f.checked)}`)).join('')}
    ${b.matches.map(m => srcRow('ban', m.org.name, m.org.doc_url, `${m.org.doc} · ${fmtDate(m.org.published)} · ${t('checked')} ${fmtDate(m.checked)}`)).join('')}
    ${b.matches
      .filter(m => m.via)
      .map(m =>
        srcRow('link', m.via.parent, m.via.url, `${t('rel_src')} · ${t('checked')} ${fmtDate(m.via.checked)}`)
      )
      .join('')}
  </section>
  <p class="disc">${icon('info', 14)}${t('disclaimer')}</p>
  <div class="row">
    ${p.code ? `<button class="btn ghost grow sm" id="report">${icon('flag', 16)}${t('report_err')}</button>` : ''}
    <button class="btn pri grow sm" data-go="scan">${icon('scan', 16)}${t('scan_again')}</button>
  </div>`;
}
const kv = (k, v) => (v ? `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>` : '');
const srcRow = (ic, title, url, sub) =>
  `<a class="src ext" href="${safeHref(url)}">${icon(ic, 16)}<div><b>${esc(title)}</b><small>${esc(sub)}</small></div>${icon('ext', 14)}</a>`;
function ingRow(i, fat) {
  const m = hal(i.st);
  return `<details class="ing ${m[0]}"><summary><i class="dot ${m[0]}"></i><span class="ing-n"><b>${esc(L(i.names))}${i.e ? ` <em>${esc(i.e)}</em>` : ''}</b><small>${esc(i.text)}</small></span>${pill(m, true)}</summary>
    <dl class="kv">
      ${i.use ? `<dt>${t('function')}</dt><dd>${esc(L(i.use))}</dd>` : ''}
      <dt>${t('origin')}</dt><dd>${t(ORIGIN[i.origin] || 'o_mixed')}</dd>
      ${i.why ? `<dt>${t('impact')}</dt><dd>${esc(L(i.why))}</dd>` : ''}
      ${i.note ? `<dt>${t('note')}</dt><dd>${t('n_' + i.note)}</dd>` : ''}
    </dl>
    ${(i.refs || []).length ? `<div class="refs">${i.refs.map(r => refRow(r, fat)).join('')}</div>` : i.plain ? '' : `<p class="small muted">${t('no_ruling_found')}</p>`}
  </details>`;
}
function refRow(r, fat) {
  const f = fat?.[r.src];
  const v = VERDICT[r.verdict] || VERDICT.differ;
  if (!f) return `<div class="ref"><p>${esc(L(r.text))}</p></div>`;
  return `<div class="ref"><div class="ref-h"><b>${esc(L(f.inst_name))}</b><span class="tag ${v[0]}">${t(v[1])}</span></div>
    <p class="small">${esc(f.number)}${r.point ? ', ' + esc(r.point) : ''}${f.date ? ' · ' + fmtDate(f.date) : ''}</p>
    <p>${esc(L(r.text))}</p>
    <a class="lnk ext" href="${safeHref(f.url)}">${t('official_src')} ${icon('ext', 12)}</a><span class="small muted"> · ${t('checked')} ${fmtDate(f.checked)}</span></div>`;
}
function boyMatch(m) {
  const lv = m.level === 'official' ? BOY.official : BOY.recommendation;
  return `<div class="bm ${lv[0]}">
    <div class="bm-h"><b>${esc(L(m.company))}</b>${pill(lv, true)}</div>
    ${m.via ? `<p class="small via">${icon('link', 13)}${t('via_brand', { brand: esc(m.via.brand), parent: esc(m.via.parent) })} — <a class="ext" href="${safeHref(m.via.url)}">${t('rel_src')}</a></p>` : ''}
    <dl class="kv">
      <dt>${t('organization')}</dt><dd>${esc(m.org.name)}</dd>
      <dt>${t('products')}</dt><dd>${esc(L(m.products))}</dd>
      <dt>${t('reason')}</dt><dd>${esc(L(m.reason))}${m.grassroots ? ` <em class="muted">(${t('grassroots')})</em>` : ''}</dd>
      <dt>${t('published')}</dt><dd>${fmtDate(m.published)}</dd>
      <dt>${t('checked')}</dt><dd>${fmtDate(m.checked)}</dd>
    </dl>
    <div class="row wrap"><a class="lnk ext" href="${safeHref(m.url)}">${t('official_src')} ${icon('ext', 12)}</a><a class="lnk ext" href="${safeHref(m.org.doc_url)}">${t('org_doc')} ${icon('ext', 12)}</a></div>
  </div>`;
}
function bindResult(res) {
  app.querySelectorAll('[data-scroll]').forEach(a =>
    a.addEventListener('click', e => {
      e.preventDefault();
      const el = document.getElementById(a.dataset.scroll);
      el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      if (el?.id === 's-ingr') el.querySelector('details')?.setAttribute('open', '');
    })
  );
  const ab = app.querySelector('#altbtn');
  if (ab)
    ab.onclick = async () => {
      const box = app.querySelector('#altlist');
      ab.disabled = true;
      box.innerHTML = spinner();
      try {
        const r = await call('alternatives', { code: res.product.code });
        ab.remove();
        box.innerHTML = r.items.length
          ? `<p class="small muted mt">${t('alt_found', { cat: esc((r.category || '').replace(/^en:/, '').replace(/-/g, ' ')) })}</p>` +
            r.items
              .map(
                a =>
                  `<button class="li" data-go="p/${esc(a.code)}?m=search"><span class="li-img">${a.image ? `<img src="${esc(a.image)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : icon('barcode', 18)}</span><span class="li-t"><b>${esc(a.name)}</b><small>${esc(a.brand || '')}</small><span class="mini">${pill(hal(a.halal), true)}${pill(boy(a.boycott), true)}</span></span>${icon('chev', 16)}</button>`
              )
              .join('') +
            `<p class="small muted">${t('alt_label_note')}</p>`
          : `<p class="muted small mt">${t(r.reason === 'no_category' ? 'alt_no_cat' : 'alt_none')}</p>`;
        bind(box);
      } catch (e) {
        ab.disabled = false;
        box.innerHTML = `<p class="small err-t">${esc(e.message)}</p>`;
      }
    };
  app.querySelector('#report')?.addEventListener('click', () => reportSheet(res.product));
}
function reportSheet(p) {
  sheet(
    `<h3>${t('report_err')}</h3><p class="muted small">${t('report_sub')}</p>
    <select class="inp mt" id="rk"><option value="wrong_data">${t('rk_wrong')}</option><option value="certificate">${t('rk_cert')}</option><option value="other">${t('rk_other')}</option></select>
    <textarea class="inp mt" id="rn" rows="4" maxlength="1000" placeholder="${t('report_ph')}"></textarea>
    <button class="btn pri wide mt" id="rs">${t('send')}</button>`,
    s => {
      s.querySelector('#rs').onclick = async () => {
        const note = s.querySelector('#rn').value.trim();
        if (note.length < 3) return toast(t('report_ph'), 'err');
        try {
          await call('report', { kind: s.querySelector('#rk').value, code: p.code, name: p.name, note });
          closeSheet();
          toast(t('report_ok'), 'ok');
          haptic('ok');
        } catch (e) {
          toast(e.message, 'err');
        }
      };
    }
  );
}

// =====================================================================================
// TARKIB: OCR va qo‘lda kiritish
// =====================================================================================
const ptypeSel = (v = 'food') =>
  `<select class="inp" id="pt">${PTYPES.map(x => `<option value="${x}"${x === v ? ' selected' : ''}>${t('pt_' + x)}</option>`).join('')}</select>`;
async function pageOcr(arg, q) {
  const code = /^\d{6,14}$/.test(q.get('code') || '') ? q.get('code') : '';
  const defL = { uz: 'uzb+eng', ru: 'rus+eng', en: 'eng', ar: 'ara+eng' }[lang()];
  app.innerHTML = shell(
    t('q_ocr'),
    `
    <div class="card">
      <p class="small muted">${t('ocr_sub')}</p>
      <label class="lbl mt">${t('label_lang')}</label>
      <select class="inp" id="ol">${OCR_LANGS.map(([v, n]) => `<option value="${v}"${v === defL ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select>
      <div class="row mt">
        <label class="btn pri grow">${icon('camera', 18)}${t('take_photo')}<input type="file" accept="image/*" capture="environment" id="of1" hidden></label>
        <label class="btn ghost grow">${icon('image', 18)}${t('gallery')}<input type="file" accept="image/*" id="of2" hidden></label>
      </div>
      <p class="small muted mt">${icon('shield', 12)} ${t('ocr_privacy')}</p>
    </div>
    <div id="oprev"></div>
    <div class="card" id="obox" hidden>
      <label class="lbl">${t('recognized')}</label>
      <textarea class="inp mono" id="otext" rows="8" maxlength="5000"></textarea>
      <p class="small muted" id="oconf"></p>
      <label class="lbl mt">${t('ptype')}</label>${ptypeSel()}
      <button class="btn pri wide mt" id="oan">${icon('shield', 18)}${t('analyze')}</button>
    </div>`,
    { sub: true }
  );
  bind();
  const run = async f => {
    if (!f) return;
    const pv = app.querySelector('#oprev');
    const url = URL.createObjectURL(f);
    pv.innerHTML = `<div class="card ocr-p"><img src="${url}" alt=""><div class="prog"><i style="width:0%"></i></div><p class="small muted" id="ost">${t('ocr_loading')}</p></div>`;
    const bar = pv.querySelector('.prog i'),
      st = pv.querySelector('#ost');
    try {
      const r = await ocr(f, app.querySelector('#ol').value, (s, p) => {
        bar.style.width = Math.round(p * 100) + '%';
        st.textContent = /recogniz/.test(s) ? t('ocr_reading') : t('ocr_loading');
      });
      bar.style.width = '100%';
      st.textContent = t('ocr_done');
      app.querySelector('#obox').hidden = false;
      app.querySelector('#otext').value = r.text;
      app.querySelector('#oconf').textContent = t('ocr_conf', { n: r.confidence });
      if (!r.text) toast(t('ocr_empty'), 'err');
      haptic('ok');
    } catch (e) {
      st.textContent = t('ocr_fail');
      haptic('err');
    }
  };
  app.querySelector('#of1').onchange = e => run(e.target.files[0]);
  app.querySelector('#of2').onchange = e => run(e.target.files[0]);
  app.querySelector('#oan').onclick = () =>
    analyzeAndShow({
      text: app.querySelector('#otext').value,
      ptype: app.querySelector('#pt').value,
      code,
      ocr: true
    });
}
async function analyzeAndShow(b) {
  if (String(b.text || '').trim().length < 2) return toast(t('need_text'), 'err');
  try {
    const r = await call('analyze', { ...b, save: true });
    S.last = r;
    refreshRecent();
    go('result');
  } catch (e) {
    toast(e.message, 'err');
  }
}
async function pageText(arg, q) {
  const code = /^\d{6,14}$/.test(q.get('code') || '') ? q.get('code') : '';
  app.innerHTML = shell(
    t('q_text'),
    `
    <div class="card">
      <p class="small muted">${t('text_sub')}</p>
      <label class="lbl mt">${t('ingredients')}</label>
      <textarea class="inp" id="tt" rows="7" maxlength="5000" placeholder="${t('text_ph')}"></textarea>
      <label class="lbl mt">${t('ptype')}</label>${ptypeSel()}
      <label class="lbl mt">${t('name_opt')}</label><input class="inp" id="tn" maxlength="160">
      <label class="lbl mt">${t('brand_opt')}</label><input class="inp" id="tb" maxlength="120">
      <p class="small muted">${t('brand_opt_sub')}</p>
      <button class="btn pri wide mt" id="tgo">${icon('shield', 18)}${t('analyze')}</button>
    </div>`,
    { sub: true }
  );
  bind();
  app.querySelector('#tgo').onclick = () =>
    analyzeAndShow({
      text: app.querySelector('#tt').value,
      ptype: app.querySelector('#pt').value,
      name: app.querySelector('#tn').value,
      brand: app.querySelector('#tb').value,
      code
    });
}
async function pageResult() {
  if (!S.last) return go('', true);
  app.innerHTML = shell(
    t('result'),
    `<div class="banner">${icon('info', 16)}${t('manual_banner')}</div>` + resultHtml(S.last),
    { sub: true }
  );
  bind();
  bindResult(S.last);
}

// =====================================================================================
// QIDIRUV
// =====================================================================================
async function pageSearch(arg, q) {
  app.innerHTML = shell(
    t('search'),
    `
    <form class="sbar" id="sf">${icon('search', 18)}<input class="inp" id="sq" type="search" enterkeyhint="search" maxlength="80" placeholder="${t('search_ph')}" value="${esc(q.get('q') || '')}"><button class="btn pri sm" type="submit">${t('find')}</button></form>
    <div id="sr"><p class="muted small center pad">${t('search_hint')}</p></div>
    <p class="disc">${icon('info', 14)}${t('search_src')}</p>`,
    { sub: true }
  );
  bind();
  const inp = app.querySelector('#sq');
  setTimeout(() => inp.focus(), 200);
  const run = async () => {
    const v = inp.value.trim();
    if (v.length < 2) return;
    if (/^\d{6,14}$/.test(v)) return go('p/' + v + '?m=manual');
    history.replaceState(null, '', '#/search?q=' + encodeURIComponent(v));
    const box = app.querySelector('#sr');
    box.innerHTML = spinner();
    try {
      const r = await call('search', { q: v });
      box.innerHTML = r.items.length
        ? `<div class="card list">${r.items.map(i => `<button class="li" data-go="p/${esc(i.code)}?m=search"><span class="li-img">${i.image ? `<img src="${esc(i.image)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : icon('barcode', 18)}</span><span class="li-t"><b>${esc(i.name || i.code)}</b><small>${esc(i.brand || '')} · ${esc(i.code)}${i.source === 'user' ? ' · ' + t('unverified') : ''}</small></span>${icon('chev', 16)}</button>`).join('')}</div>`
        : `<div class="empty">${icon('search', 30)}<b>${t('search_none')}</b><p>${t('search_none_sub')}</p><button class="btn ghost sm" data-go="text">${t('q_text')}</button></div>`;
      if (!r.upstream)
        box.insertAdjacentHTML('afterbegin', `<p class="small warn-t">${t('err_upstream')}</p>`);
      bind(box);
    } catch (e) {
      box.innerHTML = errBox(e.message);
      box.querySelector('[data-act=retry]').onclick = run;
    }
  };
  app.querySelector('#sf').onsubmit = e => {
    e.preventDefault();
    run();
  };
  if (inp.value) run();
}

// =====================================================================================
// BOYKOT
// =====================================================================================
async function pageBoycott(arg, q, alive) {
  app.innerHTML = shell(t('nav_boycott'), spinner());
  bind();
  S.boycott ||= await call('boycott');
  if (!alive()) return;
  const d = S.boycott;
  const org = d.orgs[0];
  const flt = q.get('f') || 'official';
  const recs = d.records.filter(r => r.level === flt);
  app.innerHTML = shell(
    t('nav_boycott'),
    `
    <div class="card org">
      <div class="ch"><h4>${icon('ban', 18)}${esc(org.name)}</h4></div>
      <p class="small">${esc(L(org.about))}</p>
      <dl class="kv mt"><dt>${t('document')}</dt><dd>${esc(org.doc)}</dd><dt>${t('published')}</dt><dd>${fmtDate(org.published)}</dd><dt>${t('checked')}</dt><dd>${fmtDate(org.checked)}</dd></dl>
      <div class="row wrap"><a class="lnk ext" href="${safeHref(org.doc_url)}">${t('org_doc')} ${icon('ext', 12)}</a><a class="lnk ext" href="${safeHref(org.url)}">${t('org_site')} ${icon('ext', 12)}</a></div>
    </div>
    <div class="card">
      <h4>${t('brand_check')}</h4>
      <form class="sbar" id="bf"><input class="inp" id="bq" maxlength="120" placeholder="${t('brand_ph')}"><button class="btn pri sm">${t('check')}</button></form>
      <div id="br"></div>
    </div>
    <div class="legend4">
      ${['official', 'recommendation', 'not_found', 'no_data'].map(s => `<div>${pill(boy(s), true)}<small>${t('lg_' + s)}</small></div>`).join('')}
    </div>
    <div class="seg"><a href="#/boycott?f=official" class="${flt === 'official' ? 'on' : ''}">${t('b_official')} · ${d.records.filter(r => r.level === 'official').length}</a><a href="#/boycott?f=recommendation" class="${flt === 'recommendation' ? 'on' : ''}">${t('b_rec')} · ${d.records.filter(r => r.level === 'recommendation').length}</a></div>
    ${recs
      .map(
        r => `<div class="card bm ${r.level === 'official' ? 'r' : 'o'}">
      <div class="bm-h"><b>${esc(L(r.company))}</b>${r.grassroots ? `<span class="chip">${t('grassroots_s')}</span>` : ''}</div>
      ${r.brands.length ? `<p class="small muted">${t('brands')}: ${r.brands.map(esc).join(', ')}</p>` : ''}
      <dl class="kv"><dt>${t('products')}</dt><dd>${esc(L(r.products))}</dd><dt>${t('reason')}</dt><dd>${esc(L(r.reason))}</dd></dl>
      ${!r.auto ? `<p class="small warn-t">${t('not_auto')}</p>` : ''}
      <a class="lnk ext" href="${safeHref(r.url)}">${t('official_src')} ${icon('ext', 12)}</a>
    </div>`
      )
      .join('')}
    <div class="sec-h"><h3>${t('relations')}</h3></div>
    <p class="small muted">${t('relations_sub')}</p>
    ${d.relations.map(x => `<div class="card"><div class="bm-h"><b>${esc(x.parent)}</b><span class="chip">${t('rk_' + x.kind)}</span></div>${x.brands.length ? `<p class="small">${x.brands.map(esc).join(', ')}</p>` : ''}<p class="small muted">${esc(L(x.note))}</p><a class="lnk ext" href="${safeHref(x.url)}">${t('rel_src')} ${icon('ext', 12)}</a> <span class="small muted">· ${t('checked')} ${fmtDate(x.checked)}</span></div>`).join('')}
    <p class="disc">${icon('info', 14)}${t('boycott_disc')}</p>`
  );
  bind();
  app.querySelector('#bf').onsubmit = async e => {
    e.preventDefault();
    const v = app.querySelector('#bq').value.trim();
    const box = app.querySelector('#br');
    if (v.length < 2) return;
    box.innerHTML = spinner();
    try {
      const r = await call('brand', { brand: v });
      const b = r.boycott;
      box.innerHTML =
        `<div class="mt">${pill(boy(b.status))}</div>` +
        (b.matches.length
          ? b.matches.map(boyMatch).join('')
          : `<p class="small muted mt">${t(b.status === 'no_data' ? 'b_nd_sub' : 'b_nf_sub')}</p>`);
      bind(box);
    } catch (er) {
      box.innerHTML = `<p class="small err-t">${esc(er.message)}</p>`;
    }
  };
}

// =====================================================================================
// TARIX
// =====================================================================================
async function refreshRecent() {
  try {
    const r = await call('history', {});
    S.recent = r.items;
    saveRecent(r.items);
  } catch {}
}
async function pageHistory(arg, q, alive) {
  app.innerHTML = shell(t('nav_history'), spinner());
  bind();
  let items,
    offline = false;
  try {
    const r = await call('history', {});
    items = r.items;
    S.recent = items;
    saveRecent(items);
  } catch (e) {
    if (e.code !== 'net') throw e;
    items = await loadRecent();
    offline = true;
  }
  if (!alive()) return;
  const f = q.get('f') || 'all';
  const F = {
    all: () => true,
    halal: i => i.halal === 'halal',
    doubt: i => i.halal === 'doubt' || i.halal === 'unknown',
    haram: i => i.halal === 'haram',
    boycott: i => i.boycott === 'official' || i.boycott === 'recommendation'
  };
  const list = items.filter(F[f] || F.all);
  app.innerHTML = shell(
    t('nav_history'),
    `
    ${offline ? `<div class="banner">${icon('globe', 16)}${t('offline_hist')}</div>` : ''}
    <div class="chips-f">${Object.keys(F)
      .map(k => `<a href="#/history?f=${k}" class="${k === f ? 'on' : ''}">${t('hf_' + k)}</a>`)
      .join('')}</div>
    ${
      list.length
        ? `<div class="card list">${list
            .map(
              i => `<div class="li hi" data-code="${esc(i.code || '')}">
      <span class="li-img">${i.image ? `<img src="${esc(i.image)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : icon(i.code ? 'barcode' : 'type', 18)}</span>
      <span class="li-t"><b>${esc(i.name || i.code || t('text_analysis'))}</b><small>${esc(i.brand || '')}${i.brand ? ' · ' : ''}${t('m_' + (i.method || 'barcode'))} · ${esc(ago(i.created))}</small>
      <span class="mini">${i.halal ? pill(hal(i.halal), true) : `<span class="pill n sm">${t('nf_short')}</span>`}${i.boycott ? pill(boy(i.boycott), true) : ''}</span></span>
      ${offline ? '' : `<button class="ib sm" data-del="${esc(i.id)}" aria-label="${t('delete')}">${icon('trash', 16)}</button>`}</div>`
            )
            .join('')}</div>
      ${!offline && items.length ? `<button class="btn danger ghost wide" id="clr">${icon('trash', 16)}${t('clear_hist')}</button>` : ''}`
        : `<div class="empty">${icon('history', 32)}<b>${t('hist_empty')}</b><p>${t('recent_empty')}</p><button class="btn pri sm" data-go="scan">${t('scan_now')}</button></div>`
    }`
  );
  bind();
  app.querySelectorAll('.hi').forEach(el =>
    el.addEventListener('click', e => {
      if (e.target.closest('[data-del]')) return;
      if (el.dataset.code) go('p/' + el.dataset.code + '?m=history');
      else toast(t('text_no_code'));
    })
  );
  app.querySelectorAll('[data-del]').forEach(b =>
    b.addEventListener('click', async () => {
      try {
        await call('history/del', { id: b.dataset.del });
        haptic();
        b.closest('.li').remove();
        refreshRecent();
      } catch (e) {
        toast(e.message, 'err');
      }
    })
  );
  app.querySelector('#clr')?.addEventListener('click', async () => {
    if (!(await confirmBox(t('clear_hist_q'), t('delete')))) return;
    try {
      await call('history/del', { all: true });
      S.recent = [];
      saveRecent([]);
      render();
    } catch (e) {
      toast(e.message, 'err');
    }
  });
}

// =====================================================================================
// PROFIL, MANBALAR, INGREDIENTLAR, QO‘SHISH
// =====================================================================================
async function pageProfile(arg, q, alive) {
  app.innerHTML = shell(t('nav_profile'), spinner());
  bind();
  try {
    S.me = await call('me');
  } catch (e) {
    if (e.code !== 'net' || !S.me) throw e;
  }
  if (!alive()) return;
  const m = S.me,
    st = m.stats;
  const nm = m.profile?.name || tgName() || 'Olam';
  app.innerHTML = shell(
    t('nav_profile'),
    `
    <div class="card prof"><span class="av">${esc(nm.slice(0, 1).toUpperCase())}</span><div><b>${esc(nm)}</b><small class="muted">${t('scans_total', { n: st.total })}</small></div></div>
    <div class="stats">
      <div><b>${st.total}</b><small>${t('hf_all')}</small></div><div class="g"><b>${st.halal}</b><small>${t('st_halal')}</small></div>
      <div class="y"><b>${st.doubt}</b><small>${t('st_doubt')}</small></div><div class="r"><b>${st.haram}</b><small>${t('st_haram')}</small></div><div class="o"><b>${st.boycott}</b><small>${t('hf_boycott')}</small></div>
    </div>
    <div class="card"><h4>${icon('globe', 18)} ${t('language')}</h4><div class="langs">${LANGS.map(([c, n]) => `<button data-lang="${c}" class="${c === lang() ? 'on' : ''}">${esc(n)}</button>`).join('')}</div></div>
    <div class="card list">
      <button class="li" data-go="sources"><span class="li-ic">${icon('book', 18)}</span><span class="li-t"><b>${t('sources_page')}</b><small>${t('sources_page_sub', { n: m.seed.fatwas })}</small></span>${icon('chev', 16)}</button>
      <button class="li" data-go="ingredients"><span class="li-ic">${icon('db', 18)}</span><span class="li-t"><b>${t('ingr_db')}</b><small>${t('ingr_count', { n: m.seed.ingredients })}</small></span>${icon('chev', 16)}</button>
      <button class="li" data-go="boycott"><span class="li-ic">${icon('ban', 18)}</span><span class="li-t"><b>${t('boycott_list')}</b><small>${t('boy_count', { n: m.seed.boycott })}</small></span>${icon('chev', 16)}</button>
      <button class="li" data-go="about"><span class="li-ic">${icon('info', 18)}</span><span class="li-t"><b>${t('about')}</b><small>${t('about_sub')}</small></span>${icon('chev', 16)}</button>
    </div>
    <div class="card"><h4>${icon('shield', 18)} ${t('privacy')}</h4><p class="small muted">${t('privacy_txt')}</p><button class="btn danger ghost wide mt" id="delme">${icon('trash', 16)}${t('delete_data')}</button></div>
    <p class="disc">${icon('info', 14)}${t('disclaimer')}</p>
    <p class="muted center small">Olam HALAL · ${t('db_checked')} ${fmtDate(m.seed.checked)}</p>`
  );
  bind();
  app.querySelectorAll('[data-lang]').forEach(b =>
    b.addEventListener('click', async () => {
      setLang(b.dataset.lang);
      haptic();
      call('profile', { lang: b.dataset.lang }).catch(() => {});
      render();
    })
  );
  app.querySelector('#delme').onclick = async () => {
    if (!(await confirmBox(t('delete_data_q'), t('delete')))) return;
    try {
      await call('delete-me');
      S.recent = [];
      saveRecent([]);
      toast(t('deleted'), 'ok');
      go('', true);
    } catch (e) {
      toast(e.message, 'err');
    }
  };
}
async function pageSources(arg, q, alive) {
  app.innerHTML = shell(t('sources_page'), spinner(), { sub: true });
  bind();
  S.sources ||= await call('sources');
  if (!alive()) return;
  const d = S.sources;
  app.innerHTML = shell(
    t('sources_page'),
    `
    <p class="small muted">${t('sources_intro')}</p>
    ${d.institutions
      .map(i => {
        const fs = d.fatwas.filter(f => f.inst === i.id);
        return `<div class="card"><div class="ch"><h4>${esc(L(i.name))}</h4></div><a class="lnk ext small" href="${safeHref(i.url)}">${esc(i.url.replace(/^https?:\/\//, ''))} ${icon('ext', 12)}</a>
      ${fs.map(f => `<details class="fw"><summary><b>${esc(f.number)}</b><small>${esc(L(f.title))}</small></summary>${f.summary ? `<p class="small">${esc(L(f.summary))}</p>` : ''}<dl class="kv"><dt>${t('published')}</dt><dd>${f.date ? fmtDate(f.date) : '—'}</dd><dt>${t('checked')}</dt><dd>${fmtDate(f.checked)}</dd></dl><a class="lnk ext" href="${safeHref(f.url)}">${t('official_src')} ${icon('ext', 12)}</a></details>`).join('')}</div>`;
      })
      .join('')}
    <div class="sec-h"><h3>${t('data_sources')}</h3></div>
    <div class="card list">${d.data.map(s => `<a class="li ext" href="${safeHref(s.url)}"><span class="li-ic">${icon(s.type === 'api' ? 'db' : 'book', 18)}</span><span class="li-t"><b>${esc(s.name)}</b><small>${t(s.type === 'api' ? 'src_api' : 'src_manual')} · ${esc(L(s.freq))}</small><small>${s.last_success ? t('last_ok') + ': ' + ago(s.last_success) : s.checked ? t('checked') + ': ' + fmtDate(s.checked) : ''}${s.last_error_at > s.last_success ? ' · ' + t('last_err') : ''}</small></span>${icon('ext', 14)}</a>`).join('')}</div>
    <p class="disc">${icon('info', 14)}${t('sources_disc')}</p>`,
    { sub: true }
  );
  bind();
}
async function pageIngredients(arg, q, alive) {
  app.innerHTML = shell(
    t('ingr_db'),
    `
    <form class="sbar" id="if">${icon('search', 18)}<input class="inp" id="iq" maxlength="60" placeholder="${t('ingr_ph')}" value="${esc(q.get('q') || '')}"><button class="btn pri sm">${t('find')}</button></form>
    <p class="small muted">${t('ingr_intro')}</p><div id="il">${spinner()}</div>`,
    { sub: true }
  );
  bind();
  const run = async () => {
    const v = app.querySelector('#iq').value.trim();
    const box = app.querySelector('#il');
    box.innerHTML = spinner();
    try {
      const r = await call('ingredients', { q: v });
      if (!alive()) return;
      const fat = Object.fromEntries(r.fatwas.map(f => [f.id, f]));
      box.innerHTML = r.items.length
        ? `<div class="card">${r.items
            .map(i =>
              ingRow(
                {
                  ...i,
                  text:
                    [i.e, ...(i.codes || [])]
                      .filter(Boolean)
                      .filter((x, k, a) => a.indexOf(x) === k)
                      .slice(0, 6)
                      .join(', ') || L(i.names)
                },
                fat
              )
            )
            .join('')}</div>`
        : `<div class="empty">${icon('search', 28)}<b>${t('search_none')}</b><p>${t('ingr_none')}</p></div>`;
    } catch (e) {
      box.innerHTML = errBox(e.message);
      box.querySelector('[data-act=retry]').onclick = run;
    }
  };
  app.querySelector('#if').onsubmit = e => {
    e.preventDefault();
    run();
  };
  run();
}
async function pageAdd(code) {
  const c = /^\d{6,14}$/.test(code) ? code : '';
  app.innerHTML = shell(
    t('nf_add'),
    `
    <div class="card">
      <p class="small muted">${t('add_sub')}</p>
      <label class="lbl mt">${t('barcode')}</label><input class="inp mono" id="ac" inputmode="numeric" maxlength="14" value="${esc(c)}">
      <label class="lbl mt">${t('name')}</label><input class="inp" id="an" maxlength="160">
      <label class="lbl mt">${t('brand')}</label><input class="inp" id="ab" maxlength="120">
      <label class="lbl mt">${t('ptype')}</label>${ptypeSel()}
      <label class="lbl mt">${t('ingredients')}</label><textarea class="inp" id="ai" rows="5" maxlength="5000" placeholder="${t('text_ph')}"></textarea>
      <label class="lbl mt">${t('photo')}</label>
      <label class="btn ghost wide">${icon('camera', 18)}<span id="apl">${t('add_photo')}</span><input type="file" accept="image/*" capture="environment" id="ap" hidden></label>
      <img id="apv" class="apv" hidden alt="">
      <label class="lbl mt">${t('note_opt')}</label><textarea class="inp" id="ano" rows="2" maxlength="1000"></textarea>
      <button class="btn pri wide mt" id="asub">${icon('check', 18)}${t('send')}</button>
      <p class="small muted mt">${t('add_unverified')}</p>
    </div>`,
    { sub: true }
  );
  bind();
  let photo = null;
  app.querySelector('#ap').onchange = async e => {
    const f = e.target.files[0];
    if (!f) return;
    try {
      photo = await compressImage(f);
      const im = app.querySelector('#apv');
      im.src = photo;
      im.hidden = false;
      app.querySelector('#apl').textContent = t('photo_ok');
    } catch {
      photo = null;
      toast(t('photo_bad'), 'err');
    }
  };
  app.querySelector('#asub').onclick = async e => {
    const btn = e.currentTarget;
    const b = {
      code: app.querySelector('#ac').value.replace(/\D/g, ''),
      name: app.querySelector('#an').value,
      brand: app.querySelector('#ab').value,
      ptype: app.querySelector('#pt').value,
      ingredients: app.querySelector('#ai').value,
      note: app.querySelector('#ano').value,
      photo
    };
    if (b.code && !/^\d{6,14}$/.test(b.code)) return toast(t('code_bad'), 'err');
    if (!b.name.trim() && !b.ingredients.trim() && !photo) return toast(t('add_need'), 'err');
    b.kind = b.code && (b.name.trim() || b.ingredients.trim()) ? 'missing_product' : 'other';
    if (!b.code) delete b.code;
    btn.disabled = true;
    try {
      const r = await call('report', b);
      haptic('ok');
      toast(t('add_ok'), 'ok');
      if (r.result) {
        S.last = r.result;
        refreshRecent();
        go('p/' + b.code + '?m=history', true);
      } else goBack();
    } catch (er) {
      btn.disabled = false;
      toast(er.message, 'err');
    }
  };
}
function pageAbout() {
  app.innerHTML = shell(
    t('about'),
    `
    <div class="card"><h4>${t('about_h1')}</h4><p class="small">${t('about_p1')}</p></div>
    <div class="card"><h4>${t('about_h2')}</h4>
      <div class="legend4">${['halal', 'haram', 'doubt', 'unknown'].map(s => `<div>${pill(hal(s), true)}<small>${t('lgh_' + s)}</small></div>`).join('')}</div>
      <p class="small mt">${t('about_p2')}</p></div>
    <div class="card"><h4>${t('about_h3')}</h4><div class="legend4">${['official', 'recommendation', 'not_found', 'no_data'].map(s => `<div>${pill(boy(s), true)}<small>${t('lg_' + s)}</small></div>`).join('')}</div><p class="small mt">${t('about_p3')}</p></div>
    <div class="card"><h4>${t('about_h4')}</h4><p class="small">${t('about_p4')}</p></div>
    <p class="disc">${icon('info', 14)}${t('disclaimer')}</p>`,
    { sub: true }
  );
  bind();
}

// =====================================================================================
// ISHGA TUSHIRISH
// =====================================================================================
async function boot() {
  if (!navigator.onLine) document.body.classList.add('offline');
  if (!inTelegram()) {
    app.innerHTML = `<div class="gate">${logo()}<h1>Olam HALAL</h1><p>${t('gate_txt')}</p><a class="btn pri" href="https://t.me/onesuperapp">${t('open_tg')}</a><a class="btn ghost" href="../">${t('home_site')}</a></div>`;
    return;
  }
  app.innerHTML = `<div class="gate">${logo()}<span class="spin"></span></div>`;
  try {
    S.me = await call('me');
    S.recent = S.me.recent;
    saveRecent(S.recent);
    if (!localStorage.getItem('onehalal:lang') && S.me.profile?.lang) setLang(S.me.profile.lang);
  } catch (e) {
    if (e.code !== 'net') {
      app.innerHTML = `<div class="gate">${logo()}${errBox(e.message)}</div>`;
      app.querySelector('[data-act=retry]')?.addEventListener('click', boot);
      return;
    }
  }
  const sp = tg?.initDataUnsafe?.start_param || '';
  const m = /^halal_?(\d{6,14})$/.exec(sp);
  if (m && !location.hash) history.replaceState(null, '', '#/p/' + m[1] + '?m=manual');
  render();
}
boot();
