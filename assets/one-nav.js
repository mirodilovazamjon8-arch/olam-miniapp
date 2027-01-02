/* ONE — "bosh menyuga qaytish" tugmasi (barcha o'yinlar uchun umumiy)
 *
 * Foydalanish:
 *   <script src="../assets/one-nav.js"></script>
 *   ixtiyoriy sozlash:
 *   <script>window.ONE_NAV = {after:['#backHome','#backPause'], href:'/'};</script>
 *
 *   after : sahifadagi tugma(lar)dan KEYIN qo'yiladi (bir nechta bo'lishi mumkin)
 *   mode:'sticky' : hech qanday tugma yo'q sahifalar uchun — oqimda, tepada yopishadi
 *   left/top : sahifada tayanch tugma bo'lmasa — qat'iy (fixed) joylashuv
 *
 * Agar sozlama berilmasa, sahifadagi birinchi "orqaga" tugmasi avtomatik izlanadi.
 */
(function () {
  if (window.__ONE_NAV__) return;
  window.__ONE_NAV__ = 1;

  var cfg = window.ONE_NAV || {};
  var HREF = cfg.href || '/';
  var LEFT = typeof cfg.left === 'number' ? cfg.left : 10;
  var TOP = typeof cfg.top === 'number' ? cfg.top : 8;

  /* sahifadagi mavjud orqaga-tugmalar (sozlama berilmagan bo'lsa) */
  var CANDIDATES = [
    '#backBtn', '#backHome', '#back', '.backbtn',
    '.topbar > a.icon-btn', 'header .back', '.s-head > .back', 'a.back'
  ];

  var ICON =
    '<svg viewBox="0 0 24 24" aria-hidden="true">' +
    '<path d="M3.6 10.6 12 3.9l8.4 6.7V20a1 1 0 0 1-1 1h-4.7v-5.6h-5.4V21H4.6a1 1 0 0 1-1-1z"' +
    ' fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round"/></svg>';

  var CSS =
    '#oneNavHome,.one-nav-inline{box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;' +
    'width:38px;height:38px;padding:0;margin:0;border:1px solid rgba(233,192,138,.55);border-radius:12px;' +
    'background:linear-gradient(180deg,rgba(233,192,138,.22),rgba(233,192,138,.08));' +
    'color:#f4d9ae;-webkit-tap-highlight-color:transparent;cursor:pointer;' +
    'font:600 13px/1 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;' +
    'box-shadow:0 2px 8px rgba(0,0,0,.28);transition:transform .12s ease,background .12s ease;' +
    'flex:0 0 auto;vertical-align:middle;position:relative;z-index:2147483000;align-self:center}' +
    '#oneNavHome svg,.one-nav-inline svg{width:19px;height:19px;display:block}' +
    '#oneNavHome:active,.one-nav-inline:active{transform:scale(.92);background:rgba(233,192,138,.3)}' +
    '#oneNavHome.one-nav-fixed{position:fixed;top:calc(env(safe-area-inset-top,0px) + ' + TOP + 'px);' +
    'left:calc(env(safe-area-inset-left,0px) + ' + LEFT + 'px);z-index:2147483001}' +
    '#oneNavHome.one-nav-sticky{position:sticky;top:calc(env(safe-area-inset-top,0px) + ' + TOP + 'px);' +
    'margin:calc(env(safe-area-inset-top,0px) + ' + TOP + 'px) 0 0 calc(env(safe-area-inset-left,0px) + ' + LEFT + 'px);' +
    'z-index:2147483001}' +
    '@media (min-width:520px){#oneNavHome.one-nav-fixed{left:50%;margin-left:-260px}}';

  function haptic() {
    try {
      if (window.Telegram && Telegram.WebApp && Telegram.WebApp.HapticFeedback) {
        Telegram.WebApp.HapticFeedback.impactOccurred('light');
      } else if (navigator.vibrate) { navigator.vibrate(8); }
    } catch (e) {}
  }

  function go() {
    haptic();
    try { location.href = HREF; } catch (e) { location.assign(HREF); }
  }

  function makeBtn(primary) {
    var b = document.createElement('button');
    if (primary) b.id = 'oneNavHome';
    b.type = 'button';
    b.title = 'Bosh menyu';
    b.setAttribute('aria-label', 'Bosh menyu — ONE');
    b.innerHTML = ICON;
    b.addEventListener('click', function (ev) { ev.preventDefault(); go(); });
    b.addEventListener('touchend', function (ev) { ev.preventDefault(); go(); }, { passive: false });
    return b;
  }

  function findAnchor() {
    for (var i = 0; i < CANDIDATES.length; i++) {
      var el = document.querySelector(CANDIDATES[i]);
      if (el && el.parentNode) return el;
    }
    return null;
  }

  function anchors() {
    var list = [];
    if (cfg.after) {
      [].concat(cfg.after).forEach(function (sel) {
        try { var e = document.querySelector(sel); if (e && e.parentNode) list.push(e); } catch (_) {}
      });
      return list;
    }
    var a = findAnchor();
    return a ? [a] : [];
  }

  function ensureStyle() {
    if (document.getElementById('oneNavStyle')) return;
    var st = document.createElement('style');
    st.id = 'oneNavStyle';
    st.textContent = CSS;
    (document.head || document.documentElement).appendChild(st);
  }

  function mounted() {
    return document.getElementById('oneNavHome') || document.querySelector('.one-nav-inline');
  }

  /* inline rejim: mavjud tugmalardan keyin qo'yish. true — joylashtirildi */
  function placeInline() {
    if (cfg.mode === 'sticky') return false;
    var list = anchors();
    if (!list.length) return false;
    ensureStyle();
    var first = list[0];
    if (!first.parentNode.querySelector('#oneNavHome, .one-nav-inline')) {
      var b = makeBtn(true);
      b.className = 'one-nav-inline';
      first.parentNode.insertBefore(b, first.nextSibling);
    }
    /* qo'shimcha ekranlar (masalan pauza menyusi) uchun nusxalar */
    for (var i = 1; i < list.length; i++) {
      var host = list[i].parentNode;
      if (!host.querySelector('#oneNavHome, .one-nav-inline')) {
        var c = makeBtn(false);
        c.className = 'one-nav-inline';
        host.insertBefore(c, list[i].nextSibling);
      }
    }
    return true;
  }

  function placeFallback() {
    ensureStyle();
    if (mounted()) return;
    if (cfg.mode === 'sticky') {
      var s = makeBtn(true);
      s.className = 'one-nav-sticky';
      document.body.insertBefore(s, document.body.firstChild);
      return;
    }
    var f = makeBtn(true);
    f.className = 'one-nav-fixed';
    document.body.appendChild(f);
  }

  function mount() {
    if (!document.body) return false;
    if (placeInline()) return true;
    if (cfg.after) {
      /* sozlangan tayanch hali chizilmagan (dinamik sahifa) — biroz kutamiz */
      return false;
    }
    placeFallback();
    return true;
  }

  if (!mount()) document.addEventListener('DOMContentLoaded', mount);
  if (document.readyState !== 'loading') mount();

  /* dinamik chiziladigan sarlavhalar (masalan Ta'lim ilovasi) uchun kuzatuv */
  var tries = 0;
  var iv = setInterval(function () {
    tries++;
    var b = document.getElementById('oneNavHome');
    if (!b) {
      mount();
    } else if (b.classList.contains('one-nav-fixed') && cfg.mode !== 'sticky') {
      /* sahifa o'z sarlavhasini keyinroq chizdi — tugmani o'sha qatorga ko'chiramiz */
      var list = cfg.after ? [] : anchors();
      if (list.length) {
        b.className = 'one-nav-inline';
        b.style.top = '';
        b.style.left = '';
        b.style.marginLeft = '';
        list[0].parentNode.insertBefore(b, list[0].nextSibling);
      }
    }
    if (tries > 24) clearInterval(iv);
  }, 250);
})();
