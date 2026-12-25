/* ONE | SUPER APP — fon runtime
   Vazifasi: Telegram WebApp sarlavha/fon rangini yangi slanets rangga moslash.
   To'liq "liquid glass" tizimi: sahifaga ?lg=full qo'shilsa yuklanadi. */
(function () {
  'use strict';
  var doc = document, html = doc.documentElement;
  if (window.__lgInit) return;
  window.__lgInit = 1;
  html.classList.add('lg');

  var BG = '#1a2b34';

  function tg() {
    var w = window.Telegram && window.Telegram.WebApp;
    if (!w) return;
    try { w.setHeaderColor(BG); } catch (e) {}
    try { w.setBackgroundColor(BG); } catch (e) {}
    try { w.setBottomBarColor && w.setBottomBarColor(BG); } catch (e) {}
  }
  tg();

  // Sahifa o'z matni to'q (yorug' fon kutilgan) bo'lsa — fonning yorug' variantini beramiz
  function lum(rgbStr) {
    var m = rgbStr && rgbStr.match(/rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/);
    if (!m) return null;
    return (0.2126 * +m[1] + 0.7152 * +m[2] + 0.0722 * +m[3]) / 255;
  }
  function pickBgVariant() {
    var body = doc.body;
    if (!body) return;
    var L = lum(getComputedStyle(body).color);
    if (L === null) return;
    html.classList.toggle('lgb-lightbg', L < 0.5);   // sahifa yorug' fon kutadi
    html.classList.toggle('lgb-darkbg', L >= 0.5);   // sahifa to'q fon kutadi
  }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', pickBgVariant);
  else pickBgVariant();
  window.addEventListener('load', function () { setTimeout(pickBgVariant, 400); });
  window.addEventListener('hashchange', function () { setTimeout(pickBgVariant, 400); });

  // yorqinroq variant: ?lg=light  (referens rasmga yaqinroq, ochroq slate)
  try { if (/[?&]lg=light/.test(location.search)) html.classList.add('lgb-light'); } catch (e) {}

  // ixtiyoriy: to'liq shisha dizayn (sinov uchun)
  try {
    if (/[?&]lg=full/.test(location.search)) {
      var l = doc.createElement('link');
      l.rel = 'stylesheet';
      l.href = '/assets/lg/lg-full.css?v=9';
      doc.head.appendChild(l);
      var s = doc.createElement('script');
      s.src = '/assets/lg/lg-full.js?v=14';
      doc.body.appendChild(s);
    }
  } catch (e) {}
})();
