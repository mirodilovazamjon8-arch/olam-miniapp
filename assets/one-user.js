/* =====================================================================
   ONE — header'dagi foydalanuvchi bloki
   - Avatar: Telegram profili (rasm bo'lsa — rasm, bo'lmasa — bosh harf)
   - Coin balansi: yagona manbadan o'qiladi
       window.ONE_COINS  (agar mavjud bo'lsa)
       localStorage['one_coins']  (masalan boshqa ilova yozgan bo'lsa)
     Hozircha hamyon tizimi yo'q — qiymat 0 bo'lsa 0 ko'rinadi.
   Navigatsiya o'zgarmaydi: avatar — tugma emas, faqat ko'rsatkich.
   ===================================================================== */
(function () {
  'use strict';

  var COIN_KEY = 'one_coins';

  function $(id) { return document.getElementById(id); }

  function fmt(n) {
    var v = Math.max(0, Math.floor(Number(n) || 0));
    return String(v).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  }

  function readCoins() {
    try {
      if (typeof window.ONE_COINS === 'number') return window.ONE_COINS;
      if (typeof window.ONE_COINS === 'string' && window.ONE_COINS.trim() !== '') return Number(window.ONE_COINS);
    } catch (e) {}
    try {
      var raw = localStorage.getItem(COIN_KEY);
      if (raw != null && raw !== '') return Number(raw);
    } catch (e) {}
    return 0;
  }

  function setCoins(n) {
    var el = $('coinsVal');
    if (!el) return;
    el.textContent = fmt(n);
    var chip = $('coinsChip');
    if (chip) chip.setAttribute('aria-label', 'Coin balansi: ' + fmt(n));
  }

  function tgUser() {
    try {
      if (window.ONE_TG && typeof window.ONE_TG.user === 'function') {
        var u = window.ONE_TG.user();
        if (u && (u.first_name || u.username)) return u;
      }
    } catch (e) {}
    try {
      var t = window.Telegram && window.Telegram.WebApp;
      if (t && t.initDataUnsafe && t.initDataUnsafe.user) return t.initDataUnsafe.user;
    } catch (e) {}
    return null;
  }

  function setUser(u) {
    var box = $('userAva');
    var ini = $('userInit');
    if (!box) return;
    var name = u ? (u.first_name || u.username || '') : '';
    var letter = name ? name.trim().charAt(0).toUpperCase() : 'O';
    if (ini) ini.textContent = letter;
    if (u && u.photo_url) {
      var img = new Image();
      img.alt = '';
      img.onload = function () {
        box.innerHTML = '';
        box.appendChild(img);
      };
      img.onerror = function () { /* bosh harf qoladi */ };
      img.src = u.photo_url;
    }
    var full = u ? [u.first_name, u.last_name].filter(Boolean).join(' ') : '';
    box.setAttribute('aria-label', full ? 'Profil: ' + full : 'Foydalanuvchi profili');
    box.title = full || 'Profil';
  }

  function boot() {
    setCoins(readCoins());
    setUser(tgUser());
    /* boshqa oynada balans o'zgarsa yangilanadi */
    window.addEventListener('storage', function (e) {
      if (e && e.key === COIN_KEY) setCoins(readCoins());
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  /* tashqi kod uchun: window.ONE_USER.setCoins(120) */
  window.ONE_USER = { setCoins: setCoins, refresh: boot, coins: readCoins };
})();
