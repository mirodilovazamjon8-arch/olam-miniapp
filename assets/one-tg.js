/* =====================================================================
   ONE — Telegram launch-params qatlami
   Muammo: Telegram WebApp initData faqat OCHILGAN sahifa URL hash'ida
   (#tgWebAppData=...) keladi. Hub -> /stiker kabi ichki o'tishlarda hash
   yo'qoladi va initData bo'sh qoladi.
   Yechim: startupda (app kodidan oldin) o'qib, session+local storage'da
   saqlaymiz; keyingi barcha sahifalarda shu manbadan olinadi.
   ===================================================================== */
(function () {
  var KEY = 'one_tg_init_v1';
  var TTL = 23 * 3600 * 1000; // Telegram auth_date 24 soat amal qiladi

  function parseHash(h) {
    try {
      var p = new URLSearchParams(String(h || '').replace(/^#/, ''));
      var d = p.get('tgWebAppData');
      if (d) return d;
    } catch (e) {}
    return '';
  }

  function fromStorage() {
    try {
      var raw = sessionStorage.getItem(KEY) || localStorage.getItem(KEY);
      if (!raw) return '';
      var o = JSON.parse(raw);
      if (!o || !o.d || !o.t) return '';
      if (Date.now() - o.t > TTL) return '';
      return o.d;
    } catch (e) { return ''; }
  }

  function save(d) {
    if (!d) return;
    try {
      var o = JSON.stringify({ d: d, t: Date.now() });
      sessionStorage.setItem(KEY, o);
      localStorage.setItem(KEY, o);
    } catch (e) {}
  }

  function fromInitParams() {
    try {
      var ip = window.Telegram && window.Telegram.WebView && window.Telegram.WebView.initParams;
      if (ip && ip.tgWebAppData) return decodeURIComponent(ip.tgWebAppData);
    } catch (e) {}
    return '';
  }

  function current() {
    var d = '';
    try {
      var tg = window.Telegram && window.Telegram.WebApp;
      if (tg && tg.initData) d = tg.initData;
    } catch (e) {}
    if (!d) d = parseHash(location.hash);
    if (!d) d = fromInitParams();
    if (!d) d = fromStorage();
    if (d) save(d);
    return d;
  }

  var cached = current();

  window.ONE_TG = {
    get initData() {
      var d = current();
      if (d) cached = d;
      return cached || '';
    },
    get hasLaunchParams() {
      return !!(parseHash(location.hash) || fromInitParams() || fromStorage());
    },
    user: function () {
      try {
        var t = window.Telegram && window.Telegram.WebApp;
        if (t && t.initDataUnsafe && t.initDataUnsafe.user) return t.initDataUnsafe.user;
      } catch (e) {}
      try {
        var u = new URLSearchParams(cached).get('user');
        if (u) return JSON.parse(u);
      } catch (e) {}
      return null;
    },
    platform: function () {
      try {
        return (window.Telegram && window.Telegram.WebApp && window.Telegram.WebApp.platform) || 'web';
      } catch (e) { return 'web'; }
    },
    ready: function () {
      try {
        var t = window.Telegram && window.Telegram.WebApp;
        if (t) { t.ready(); t.expand(); }
      } catch (e) {}
    },
    /* nosozlikni tekshirish uchun (maxfiy ma'lumot yuborilmaydi) */
    diag: function () {
      var d = this.initData || '';
      return {
        href: location.href.replace(/#.*/, '') + (location.hash ? '#(hash ' + location.hash.length + ' belgi)' : ''),
        hash: location.hash.length,
        hasData: !!parseHash(location.hash),
        tg: typeof window.Telegram,
        wa: !!(window.Telegram && window.Telegram.WebApp),
        initLen: d.length,
        cached: !!fromStorage(),
        platform: this.platform()
      };
    }
  };

  // Telegram mini-app ishga tushdimi
  try {
    var tg = window.Telegram && window.Telegram.WebApp;
    if (tg) { tg.ready(); tg.expand(); }
  } catch (e) {}
})();
