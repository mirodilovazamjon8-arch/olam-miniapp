/* ONE | SUPER APP — LIQUID GLASS runtime
   - aurora fon, sahifa identifikatori, press feedback, sticky header holati,
     scroll-reveal va Telegram WebApp ranglarini sozlash.
   Hech qanday mavjud logikani o'zgartirmaydi (faqat vizual qatlam). */
(function () {
  'use strict';
  var doc = document;
  var html = doc.documentElement;
  // favqulodda o'chirish: ?lg=off  (yoki localStorage.lg=off)
  try {
    if (/[?&]lg=off/.test(location.search) || localStorage.getItem('lg') === 'off') {
      html.classList.remove('lg');
      html.removeAttribute('id');
      return;
    }
  } catch (e) {}
  if (window.__lgInit) return; // ikki marta yuklanmasin
  window.__lgInit = 1;
  html.classList.add('lg');

  var reduced = false;
  try { reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  // ---------- sahifa identifikatori ----------
  var path = location.pathname.replace(/index\.html$/, '');
  if (path.length > 1) path = path.replace(/\/$/, '') || '/';
  html.setAttribute('data-lg-page', path);

  // ---------- aurora fon ----------
  function bg() {
    if (doc.getElementById('lg-bg')) return;
    if (/^\/mars/.test(path)) return;   // 3D sahifa: WebGL canvas ustiga qatlam qo'ymaymiz
    var el = doc.createElement('div');
    el.id = 'lg-bg';
    el.setAttribute('aria-hidden', 'true');
    if (!reduced) {
      el.innerHTML = '<span class="lg-blob b1"></span><span class="lg-blob b2"></span><span class="lg-blob b3"></span>';
    }
    doc.body.insertBefore(el, doc.body.firstChild);
  }
  if (doc.body) bg(); else doc.addEventListener('DOMContentLoaded', bg);

  // ---------- Telegram WebApp ----------
  function tg() {
    var w = window.Telegram && window.Telegram.WebApp;
    if (!w) return;
    try { w.setHeaderColor('#080b2d'); } catch (e) {}
    try { w.setBackgroundColor('#080b2d'); } catch (e) {}
    try { w.setBottomBarColor && w.setBottomBarColor('#080b2d'); } catch (e) {}
    try { if (!w.isExpanded) w.expand(); } catch (e) {}
  }
  tg();

  // ---------- press feedback ----------
  var PRESS_SEL = 'button, .btn, .pri, .om-btn, a[class*="tile"], .platform-tile, .chip, .tab, .onb-s, .mode, [role="button"]';
  var pressed = null;
  function clearPress() {
    if (pressed) { pressed.classList.remove('lg-pressed'); pressed = null; }
  }
  doc.addEventListener('pointerdown', function (e) {
    var t = e.target && e.target.closest ? e.target.closest(PRESS_SEL) : null;
    if (!t || t.disabled) return;
    clearPress();
    pressed = t;
    t.classList.add('lg-pressed');
  }, { passive: true });
  doc.addEventListener('pointerup', clearPress, { passive: true });
  doc.addEventListener('pointercancel', clearPress, { passive: true });
  doc.addEventListener('pointerleave', clearPress, { passive: true });

  // ---------- sticky header ----------
  var heads = Array.prototype.slice.call(doc.querySelectorAll('.topbar, .top, .om-top, header'));
  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      var y = window.scrollY || doc.documentElement.scrollTop || 0;
      for (var i = 0; i < heads.length; i++) heads[i].classList.toggle('lg-scrolled', y > 12);
      ticking = false;
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // ---------- scroll reveal (yengil, IO bilan) ----------
  function reveal() {
    if (reduced || !('IntersectionObserver' in window)) return;
    var els = doc.querySelectorAll(
      '.platform-tile, .om-card, .card, [class*="-card"], .tc, .mode, .om-row'
    );
    if (!els.length) return;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add('lg-in');
          io.unobserve(en.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.06 });
    Array.prototype.slice.call(els, 0, 120).forEach(function (el) {
      if (el.classList.contains('lg-in')) return;
      io.observe(el);
    });
  }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', reveal);
  else reveal();


  // ------------------------------------------------------------------
  // PALITRA DVIGATELI
  // Butun ilovadagi "cho'l" (amber/qum/jigarrang) ranglarni Liquid Glass
  // navy/binafsha palitrasiga o'giradi. Layout, o'lcham va funksiyalarga
  // tegmaydi — faqat rang qiymatlarini almashtiradi.
  // ------------------------------------------------------------------
  var WARM_LO = 8, WARM_HI = 72;       // amber / qum / jigarrang / oltin
  var seen = new WeakSet();

  function rgb2hsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    var mx = Math.max(r, g, b), mn = Math.min(r, g, b), h = 0, s = 0, l = (mx + mn) / 2;
    var d = mx - mn;
    if (d) {
      s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
      if (mx === r) h = ((g - b) / d + (g < b ? 6 : 0));
      else if (mx === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      h *= 60;
    }
    return [h, s, l];
  }

  function mapRgb(r, g, b, mode) {
    var hsl = rgb2hsl(r, g, b), h = hsl[0], s = hsl[1], l = hsl[2];
    if (l < 0.07) return null;                    // deyarli qora
    // KO'RINISHDAGI OQ/KULRANG FONLAR -> shisha (light mode -> dark glass)
    if (mode === 'bg' && s < 0.24 && l > 0.6) {
      var dl = l > 0.9 ? 0.17 : 0.21;
      return [259, 34, Math.round(dl * 100)];
    }
    if (s < 0.1) return null;                     // kulrang matn — tegmaymiz
    if (l > 0.9) {                                // juda och iliq fon (krem/sariq)
      if (mode === 'bg') return [262, 44, 18];
      return null;
    }
    var warm = false;
    if (h >= WARM_LO && h <= WARM_HI) warm = true;             // sariq-jigarrang
    else if (h > WARM_HI && h < 96 && s > 0.35) warm = true;   // sarg'ish-yashil
    if (!warm) return null;
    // amber (~35°) -> binafsha-ko'k (~262°), qizg'ish (~10°) -> ~276°
    var nh = 262 - (h - 35) * 0.55;
    if (nh > 288) nh = 288;
    if (nh < 232) nh = 232;
    if (mode === 'text') {
      // iliq matn -> och lavanda (aksent)
      var ts = Math.min(0.6, Math.max(0.25, s * 0.8));
      var tl = Math.min(0.88, Math.max(0.68, l > 0.6 ? 0.82 : 0.78));
      return [Math.round(nh), Math.round(ts * 100), Math.round(tl * 100)];
    }
    // FON: butun ilova qorong'i bo'lgani uchun hamma iliq fon
    // chuqur navy/binafsha diapazoniga tushiriladi
    var bs = Math.min(0.72, Math.max(0.28, s * 0.8));
    var bl = 0.10 + Math.min(1, l) * 0.26;   // 0.10 .. 0.36
    return [Math.round(nh), Math.round(bs * 100), Math.round(bl * 100)];
  }

  function mapColorString(str, mode) {
    if (!str || str.indexOf('rgb') === -1) return null;
    var changed = false;
    var out = str.replace(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*([\d.]+)\s*)?\)/g,
      function (m, r, g, b, a) {
        var mapped = mapRgb(+r, +g, +b, mode);
        if (!mapped) return m;
        changed = true;
        var css = 'hsl(' + mapped[0] + ' ' + mapped[1] + '% ' + mapped[2] + '%' + ')';
        if (a === undefined) return css;
        return 'color-mix(in srgb, ' + css + ' ' + Math.round(parseFloat(a) * 100) + '%, transparent)';
      });
    return changed ? out : null;
  }

  function recolorEl(el) {
    if (!el || el.nodeType !== 1) return;
    var tag = el.tagName;
    if (tag === 'IMG' || tag === 'SVG' || tag === 'CANVAS' || tag === 'VIDEO' ||
        tag === 'IFRAME' || tag === 'SCRIPT' || tag === 'STYLE' || tag === 'PATH') return;
    // QR kod / skaner / 3D sahnasi: oq fon saqlanadi (skanerlash uchun zarur)
    var cn = (el.className || '') + ' ' + (el.id || '');
    if (/canvas|preview|stage|map|three|gl-|webgl|plate|swatch|color-pick/i.test(cn)) return;
    if (el.querySelector && el.querySelector('canvas')) return;
    var cs;
    try { cs = getComputedStyle(el); } catch (e) { return; }

    var bgChanged = false;
    var PRI = 'important';
    var GLASSEL = '.card,[class~="card"],[class~="tile"],[class~="panel"],.row,[class~="row"],.item,[class~="item"],.btn,.pri,.om-btn,button,.chip,.tab,.mode,.mi,.topbar,.top,.sidebar,.om-top,.platform-tile,.home-greeting,.home-wheel,.top-support,[role="dialog"],[class*="modal"]';
    var lite = false;
    try { lite = el.matches(GLASSEL); } catch (e) {}
    var pr = lite ? '' : PRI;
    // fon rangi
    var bg = cs.backgroundColor;
    if (bg && bg.indexOf('rgb') === 0) {
      var m = mapColorString(bg, 'bg');
      if (m) { el.style.setProperty('background-color', m, pr); bgChanged = true; }
    }
    // gradient fonlar
    var bi = cs.backgroundImage;
    if (bi && bi.indexOf('gradient') !== -1) {
      var gi = mapColorString(bi, 'bg');
      if (gi) { el.style.setProperty('background-image', gi, pr); bgChanged = true; }
    }
    // fon qorong'ilashdi -> ichidagi qorong'i matnni oqartirish
    if (bgChanged) {
      var ccol = cs.color;
      var cm = ccol && ccol.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/);
      if (cm) {
        var chsl = rgb2hsl(+cm[1], +cm[2], +cm[3]);
        if (chsl[2] < 0.62) el.style.setProperty('color', 'rgba(240,244,255,.94)', pr);
      }
    }
    // ramka
    ['borderTopColor', 'borderRightColor', 'borderBottomColor', 'borderLeftColor'].forEach(function (p) {
      var v = cs[p];
      if (v && v.indexOf('rgb') === 0) {
        var mm = mapColorString(v);
        if (mm) el.style.setProperty(p.replace(/[A-Z]/g, function (c) { return '-' + c.toLowerCase(); }), mm);
      }
    });
    // matn rangi (faqat iliq accentlar)
    var col = cs.color;
    if (col && col.indexOf('rgb') === 0) {
      var mc = mapColorString(col, 'text');
      if (mc) { el.style.setProperty('color', mc); col = mc; }
    }
    // UMUMIY KONTRAST: qorong'i fonda qorong'i matn qolmasin
    var ncs;
    try { ncs = getComputedStyle(el); } catch (e) { return; }
    var lum = function (str) {
      var m2 = str && str.match(/rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/);
      if (!m2) return null;
      var h2 = rgb2hsl(+m2[1], +m2[2], +m2[3]);
      return h2[2];
    };
    var bgL = lum(ncs.backgroundColor);
    if (bgL === null || bgL > 0.9) {
      // ota-elementlardan izlaymiz
      var up = el.parentElement, hops = 0;
      while (up && hops < 4 && (bgL === null || bgL > 0.9)) {
        var ucs; try { ucs = getComputedStyle(up); } catch (e) { break; }
        var t = lum(ucs.backgroundColor);
        if (t !== null && t <= 0.9) { bgL = t; break; }
        var ug = ucs.backgroundImage;
        if (ug && ug.indexOf('gradient') !== -1) {
          var uall = ug.match(/rgba?\(\s*\d+\s*,\s*\d+\s*,\s*\d+/g) || [];
          var umn = null;
          uall.forEach(function (st) {
            var mm3 = st.match(/(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/);
            if (!mm3) return;
            var L3 = rgb2hsl(+mm3[1], +mm3[2], +mm3[3])[2];
            if (umn === null || L3 < umn) umn = L3;
          });
          if (umn !== null) { bgL = umn; break; }
        }
        up = up.parentElement; hops++;
      }
    }
    if (bgL === null || bgL > 0.9) {
      // shaffof fon: ota-elementlardan meros olinmaydi, lekin gradientli fonni tekshiramiz
      var g = ncs.backgroundImage;
      if (g && g.indexOf('gradient') !== -1) {
        var all = g.match(/rgba?\(\s*\d+\s*,\s*\d+\s*,\s*\d+/g) || [];
        var mn = null;
        all.forEach(function (st) {
          var mm2 = st.match(/(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/);
          if (!mm2) return;
          var L2 = rgb2hsl(+mm2[1], +mm2[2], +mm2[3])[2];
          if (mn === null || L2 < mn) mn = L2;
        });
        if (mn !== null) bgL = mn;
      }
    }
    var txL = lum(ncs.color);
    var hasText = el.firstChild && el.firstChild.nodeType === 3 && el.textContent.trim().length > 0;
    if (hasText && bgL !== null && bgL < 0.7 && txL !== null && txL < 0.56) {
      el.style.setProperty('color', 'rgba(242,245,255,.95)');
    }
  }

  function recolorAll(root) {
    var scope = root || doc.body;
    if (!scope) return;
    var list = scope.querySelectorAll ? scope.querySelectorAll('*') : [];
    var n = Math.min(list.length, 1800);
    for (var i = 0; i < n; i++) {
      var el = list[i];
      if (seen.has(el)) continue;
      seen.add(el);
      recolorEl(el);
    }
  }

  function schedule(root) {
    clearTimeout(schedule._t);
    schedule._t = setTimeout(function () { recolorAll(root); }, 260);
  }

  if (doc.readyState === 'loading') {
    doc.addEventListener('DOMContentLoaded', function () { schedule(); setTimeout(recolorAll, 900); });
  } else { schedule(); setTimeout(recolorAll, 900); }
  window.addEventListener('hashchange', function () { setTimeout(recolorAll, 500); });
  window.addEventListener('load', function () { setTimeout(recolorAll, 700); });

  // yangi DOM tugunlari (modal, o'yin fazalari) uchun
  var isHeavy = !!doc.querySelector('canvas') || /^\/mars/.test(path);
  var rmo = new MutationObserver(function (muts) {
    if (isHeavy) return;   // 3D/WebGL sahifalarda asosiy oqimni band qilmaymiz
    for (var i = 0; i < muts.length; i++) {
      var added = muts[i].addedNodes;
      for (var j = 0; j < Math.min(added.length, 25); j++) {
        if (added[j].nodeType !== 1) continue;
        recolorEl(added[j]);
        if (added[j].querySelectorAll) {
          var kids = added[j].querySelectorAll('*');
          for (var k = 0; k < Math.min(kids.length, 120); k++) {
            if (seen.has(kids[k])) continue;
            seen.add(kids[k]); recolorEl(kids[k]);
          }
        }
      }
    }
  });
  if (doc.body) rmo.observe(doc.body, { childList: true, subtree: true });

  // Dinamik sahifalar (SPA) uchun qayta skanerlash
  var mo = new MutationObserver(function () { clearTimeout(mo._t); mo._t = setTimeout(reveal, 300); });
  if (doc.body) mo.observe(doc.body, { childList: true, subtree: false });
})();
