/* =====================================================================
   ONE — «Yordam va fikr bildirish» oynasi (support · FAQ · xatolik)
   - Header'dagi 🛟 tugma ochadi
   - 1) Telegram support (t.me/by_timur)
   - 2) Ko'p so'raladigan savollar (akkordeon, ONE bo'limlari)
   - 3) Xatolik haqida xabar (matn + ixtiyoriy skrinshot) → /api/feedback
   Barcha matn o'zbek tilida. Tashqi kutubxona yo'q.
   ===================================================================== */
(function () {
  'use strict';

  var SUPPORT_URL = 'https://t.me/by_timur';
  var LIMIT_PER_DAY = 5;
  var MAX_TEXT = 1200;

  /* ---------------- matnlar ---------------- */
  var T = {
    title: 'Yordam va fikr bildirish',
    sub: "Support · FAQ · Xatolik haqida xabar",
    support: 'Telegram support',
    supportSub: '@by_timur — savol va muammolar uchun',
    faq: "Ko'p so'raladigan savollar",
    faqSub: "Tez-tez beriladigan savollarga javoblar",
    report: 'Xatolik haqida xabar berish',
    reportSub: "Xatolik, taklif yoki fikringizni yuboring",
    back: 'Orqaga',
    close: 'Yopish',
    faqTitle: 'Savol-javob',
    repTitle: 'Xatolik haqida xabar',
    kindLabel: 'Turi',
    kinds: [
      { id: 'bug', em: '🐞', label: 'Xatolik' },
      { id: 'idea', em: '💡', label: 'Taklif' },
      { id: 'note', em: '💬', label: 'Fikr' }
    ],
    textLabel: "Nima bo'ldi?",
    textPh: "Masalan: One Ta'lim'da darsni tugatdim, lekin reytingda XP yangilanmadi…",
    shot: "📷 Skrinshot qo'shish (ixtiyoriy)",
    shotChange: "📷 Boshqa rasm tanlash",
    shotRemove: 'Olib tashlash',
    send: 'Yuborish',
    sending: 'Yuborilmoqda…',
    okTitle: 'Rahmat!',
    ok: "Murojaatingiz yuborildi. Tez orada ko'rib chiqamiz.",
    left: 'Bugun yana {n} ta murojaat yuborish mumkin.',
    limit: "Bugun uchun 5 ta murojaat yubordingiz. Ertaga qayta urinib ko'ring.",
    noTg: 'Xabar yuborish uchun ilovani Telegram ichida oching.',
    tooShort: 'Matn juda qisqa — kamida 10 belgi yozing.',
    tooLong: 'Matn juda uzun — {n} belgidan oshmasin.',
    netErr: "Serverga ulanmadi. Internetni tekshirib, keyinroq urinib ko'ring.",
    shotErr: "Rasmni o'qib bo'lmadi. Boshqa rasm tanlang.",
    shotBig: 'Rasm juda katta. Kichikroq rasm tanlang.'
  };

  /* ---------------- FAQ (ONE bo'limlari) ---------------- */
  var FAQ = [
    {
      q: 'ONE nima va qanday ishlaydi?',
      a: "ONE — bitta ilovada bir nechta vosita: Ta'lim (ingliz, rus, turk tillari), Tarjima, Stiker va emoji, Pool, Puzzle. Bosh sahifadagi bo'limlardan birini tanlaysiz — kerakli ilova o'sha yerda ochiladi."
    },
    {
      q: "ONE Ta'lim: kurslar qanday o'tadi?",
      a: "Har dars ~5 daqiqa: qisqa nazariya, lug'at va mashqlar. Bo'lim oxirida test bor — o'tish uchun 80% to'g'ri javob kerak. Har dars uchun XP beriladi, XP reytingga ta'sir qiladi."
    },
    {
      q: 'Reyting qanday hisoblanadi?',
      a: "Reyting faqat haqiqiy natijalardan tuziladi — demo ishtirokchilar yo'q. XP darsdan keyin avtomatik yuboriladi, jadval har hafta yangidan boshlanadi. O'z o'rningizni «(siz)» belgisi bilan ko'rasiz."
    },
    {
      q: 'Tarjima qanday tillarda ishlaydi?',
      a: 'ONE Tarjima 24 tilni qo\'llaydi: matn va ovoz bilan. Tilni yuqoridagi ro\'yxatdan tanlab, matnni yozasiz yoki mikrofon bilan aytasiz.'
    },
    {
      q: 'Stiker va emoji qanday yasaladi?',
      a: "Rasm yuklaysiz — ilova fonni olib tashlaydi va Telegram o'lchamidagi stiker tayyorlaydi. So'ng uni o'z nomingiz bilan Telegram'ga qo'shishingiz mumkin. Emoji uchun Premium akkaunt kerak bo'ladi."
    },
    {
      q: "ONE POOL — onlayn o'ynasa bo'ladimi?",
      a: "Ha. Xona yaratib, 4 xonali kodni do'stingizga yuborasiz — u shu kod bilan xonaga kiradi. O'yin tugagach xona holati tozalanadi."
    },
    {
      q: 'Natijalarim qayerda saqlanadi?',
      a: "Darslar progressi va sozlamalar qurilma xotirasida saqlanadi. Brauzer ma'lumotlarini tozalasangiz, progress ham o'chadi — shuning uchun ilovani doim bitta qurilmada ishlatish qulay."
    }
  ];

  /* ---------------- yordamchi ---------------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function tg() {
    try { return (window.Telegram && window.Telegram.WebApp) || null; } catch (e) { return null; }
  }
  function haptic(kind) {
    var t = tg();
    try {
      if (!t || !t.HapticFeedback) return;
      if (kind === 'ok') t.HapticFeedback.notificationOccurred('success');
      else if (kind === 'bad') t.HapticFeedback.notificationOccurred('error');
      else t.HapticFeedback.impactOccurred('light');
    } catch (e) {}
  }
  function initData() {
    try { if (window.ONE_TG && window.ONE_TG.initData) return window.ONE_TG.initData; } catch (e) {}
    try { var t = tg(); if (t && t.initData) return t.initData; } catch (e) {}
    return '';
  }

  /* ---------------- markup ---------------- */
  function build() {
    var wrap = document.createElement('div');
    wrap.className = 'oh';
    wrap.id = 'oneHelp';
    wrap.hidden = true;
    wrap.innerHTML =
      '<div class="oh-veil" data-oh-close></div>' +
      '<div class="oh-sheet" role="dialog" aria-modal="true" aria-labelledby="ohTitle">' +
        '<div class="oh-grab" aria-hidden="true"></div>' +
        '<div class="oh-head">' +
          '<div class="oh-head-tx">' +
            '<h2 id="ohTitle">' + esc(T.title) + '</h2>' +
            '<p>' + esc(T.sub) + '</p>' +
          '</div>' +
          '<button type="button" class="oh-x" data-oh-close aria-label="' + esc(T.close) + '">✕</button>' +
        '</div>' +
        '<div class="oh-body" id="ohBody"></div>' +
      '</div>';
    document.body.appendChild(wrap);
    return wrap;
  }

  var VIEWS = {};

  VIEWS.menu = function () {
    return '<div class="oh-rows">' +
      '<a class="oh-row" href="' + SUPPORT_URL + '" target="_blank" rel="noopener" id="ohSupport">' +
        '<span class="oh-ic">💬</span>' +
        '<span class="oh-tx"><b>' + esc(T.support) + '</b><i>' + esc(T.supportSub) + '</i></span>' +
        '<span class="oh-go" aria-hidden="true">›</span>' +
      '</a>' +
      '<button type="button" class="oh-row" data-oh-view="faq">' +
        '<span class="oh-ic">❓</span>' +
        '<span class="oh-tx"><b>' + esc(T.faq) + '</b><i>' + esc(T.faqSub) + '</i></span>' +
        '<span class="oh-go" aria-hidden="true">›</span>' +
      '</button>' +
      '<button type="button" class="oh-row" data-oh-view="report">' +
        '<span class="oh-ic">🐞</span>' +
        '<span class="oh-tx"><b>' + esc(T.report) + '</b><i>' + esc(T.reportSub) + '</i></span>' +
        '<span class="oh-go" aria-hidden="true">›</span>' +
      '</button>' +
    '</div>';
  };

  VIEWS.faq = function () {
    var items = FAQ.map(function (f, i) {
      return '<div class="oh-acc">' +
        '<button type="button" class="oh-acc-q" data-oh-acc="' + i + '" aria-expanded="false">' +
          '<span>' + esc(f.q) + '</span><i aria-hidden="true">+</i>' +
        '</button>' +
        '<div class="oh-acc-a" hidden><p>' + esc(f.a) + '</p></div>' +
      '</div>';
    }).join('');
    return subHead(T.faqTitle) + '<div class="oh-faq">' + items + '</div>';
  };

  VIEWS.report = function () {
    var chips = T.kinds.map(function (k, i) {
      return '<button type="button" class="oh-kind' + (i === 0 ? ' on' : '') + '" data-oh-kind="' + k.id + '">' +
        k.em + ' ' + esc(k.label) + '</button>';
    }).join('');
    return subHead(T.repTitle) +
      '<div class="oh-form">' +
        '<div class="oh-lab">' + esc(T.kindLabel) + '</div>' +
        '<div class="oh-kinds" id="ohKinds">' + chips + '</div>' +
        '<div class="oh-lab">' + esc(T.textLabel) + '</div>' +
        '<textarea class="oh-ta" id="ohText" maxlength="' + MAX_TEXT + '" rows="4" placeholder="' + esc(T.textPh) + '"></textarea>' +
        '<div class="oh-shotline">' +
          '<label class="oh-file" for="ohFile" id="ohFileLab">' + esc(T.shot) + '</label>' +
          '<input type="file" id="ohFile" accept="image/png,image/jpeg,image/webp" hidden>' +
        '</div>' +
        '<div class="oh-prev" id="ohPrev" hidden></div>' +
        '<button type="button" class="oh-send" id="ohSend">' + esc(T.send) + '</button>' +
        '<p class="oh-hint" id="ohHint">' + esc(T.left.replace('{n}', String(LIMIT_PER_DAY))) + '</p>' +
      '</div>';
  };

  function subHead(title) {
    return '<div class="oh-sub">' +
      '<button type="button" class="oh-back" data-oh-view="menu">‹ <span>' + esc(T.back) + '</span></button>' +
      '<b>' + esc(title) + '</b>' +
    '</div>';
  }

  /* ---------------- holat ---------------- */
  var root = null;
  var body = null;
  var state = { view: 'menu', kind: 'bug', shot: null, open: false, sent: 0, scrollLock: 0 };

  function render(view) {
    state.view = view;
    body.innerHTML = (VIEWS[view] || VIEWS.menu)();
    body.scrollTop = 0;
    wire(view);
  }

  function open(startView) {
    if (!root) return;
    state.open = true;
    root.hidden = false;
    /* scrollni qulflash */
    state.scrollLock = window.scrollY || 0;
    document.documentElement.style.overflow = 'hidden';
    render(startView || 'menu');
    /* reflow -> class darhol qo'shiladi (rAF fon oynada ishlamasligi mumkin) */
    void root.offsetHeight;
    root.classList.add('on');
    /* Ba'zi WebView'larda transition "muzlab" qolsa ham oyna ko'rinishi shart */
    var sh = root.querySelector('.oh-sheet');
    if (sh) {
      sh.style.transform = '';
      clearTimeout(state.fixT);
      state.fixT = setTimeout(function () {
        if (state.open) sh.style.transform = 'none';
      }, 420);
    }
    /* Telegram «orqaga» tugmasi oynani yopadi */
    try {
      if (window.history && history.pushState) history.pushState({ oneHelp: 1 }, '', location.href);
    } catch (e) {}
    haptic();
  }

  function close(fromPop) {
    if (!root || !state.open) return;
    state.open = false;
    clearTimeout(state.fixT);
    var sh2 = root.querySelector('.oh-sheet');
    if (sh2) sh2.style.transform = '';
    root.classList.remove('on');
    document.documentElement.style.overflow = '';
    setTimeout(function () { if (!state.open) root.hidden = true; }, 240);
    if (!fromPop) {
      try { if (history.state && history.state.oneHelp) history.back(); } catch (e) {}
    }
  }

  window.addEventListener('popstate', function () {
    if (state.open) close(true);
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && state.open) close();
  });

  /* ---------------- wiring ---------------- */
  function wire(view) {
    Array.prototype.forEach.call(body.querySelectorAll('[data-oh-close]'), function (b) {
      b.addEventListener('click', function () { close(); });
    });
    Array.prototype.forEach.call(root.querySelectorAll('[data-oh-close]'), function (b) {
      if (b.closest('.oh-body')) return;
      b.addEventListener('click', function () { close(); });
    });
    Array.prototype.forEach.call(body.querySelectorAll('[data-oh-view]'), function (b) {
      b.addEventListener('click', function () {
        haptic();
        render(b.getAttribute('data-oh-view'));
      });
    });
    if (view === 'faq') wireFaq();
    if (view === 'report') wireReport();
  }

  function wireFaq() {
    Array.prototype.forEach.call(body.querySelectorAll('[data-oh-acc]'), function (b) {
      b.addEventListener('click', function () {
        var acc = b.parentNode;
        var ans = acc.querySelector('.oh-acc-a');
        var isOpen = !ans.hidden;
        /* boshqalarni yopamiz — akkordeon */
        Array.prototype.forEach.call(body.querySelectorAll('.oh-acc'), function (x) {
          x.classList.remove('open');
          x.querySelector('.oh-acc-a').hidden = true;
          var q = x.querySelector('.oh-acc-q');
          q.setAttribute('aria-expanded', 'false');
          q.querySelector('i').textContent = '+';
        });
        if (!isOpen) {
          acc.classList.add('open');
          ans.hidden = false;
          b.setAttribute('aria-expanded', 'true');
          b.querySelector('i').textContent = '−';
        }
        haptic();
      });
    });
  }

  function wireReport() {
    var ta = body.querySelector('#ohText');
    var file = body.querySelector('#ohFile');
    var lab = body.querySelector('#ohFileLab');
    var prev = body.querySelector('#ohPrev');
    var send = body.querySelector('#ohSend');
    var hint = body.querySelector('#ohHint');

    Array.prototype.forEach.call(body.querySelectorAll('[data-oh-kind]'), function (b) {
      b.addEventListener('click', function () {
        Array.prototype.forEach.call(body.querySelectorAll('[data-oh-kind]'), function (x) { x.classList.remove('on'); });
        b.classList.add('on');
        state.kind = b.getAttribute('data-oh-kind');
        haptic();
      });
    });

    file.addEventListener('change', function () {
      var f = file.files && file.files[0];
      if (!f) return;
      prepImage(f).then(function (res) {
        state.shot = res;
        prev.hidden = false;
        prev.innerHTML = '<img src="' + res.dataUrl + '" alt="skrinshot">' +
          '<button type="button" class="oh-prev-x" id="ohPrevX">' + esc(T.shotRemove) + '</button>';
        lab.textContent = T.shotChange;
        prev.querySelector('#ohPrevX').addEventListener('click', function () {
          state.shot = null;
          prev.hidden = true;
          prev.innerHTML = '';
          lab.textContent = T.shot;
          try { file.value = ''; } catch (e) {}
        });
      }).catch(function (err) {
        setHint(err && err.message === 'big' ? T.shotBig : T.shotErr, true);
      });
    });

    function setHint(msg, bad) {
      hint.textContent = msg;
      hint.classList.toggle('bad', !!bad);
    }

    send.addEventListener('click', function () {
      var text = String(ta.value || '').trim();
      if (text.length < 10) { setHint(T.tooShort, true); ta.focus(); haptic('bad'); return; }
      var data = initData();
      if (!data) { setHint(T.noTg, true); haptic('bad'); return; }
      send.disabled = true;
      send.textContent = T.sending;
      setHint('', false);

      fetch('/api/feedback', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          initData: data,
          text: text,
          kind: state.kind,
          section: currentSection(),
          image: state.shot ? state.shot.dataUrl : ''
        })
      }).then(function (r) {
        return r.json().catch(function () { return null; }).then(function (j) {
          return { ok: r.ok, j: j };
        });
      }).then(function (res) {
        var j = res.j || {};
        if (res.ok && j.ok) {
          haptic('ok');
          body.innerHTML = '<div class="oh-done">' +
            '<div class="oh-done-ic">✓</div>' +
            '<b>' + esc(T.okTitle) + '</b>' +
            '<p>' + esc(T.ok) + '</p>' +
            (typeof j.left === 'number' && j.left > 0
              ? '<p class="oh-done-left">' + esc(T.left.replace('{n}', String(j.left))) + '</p>'
              : '') +
            '<button type="button" class="oh-send" data-oh-view="menu">' + esc(T.back) + '</button>' +
            '</div>';
          Array.prototype.forEach.call(body.querySelectorAll('[data-oh-view]'), function (b) {
            b.addEventListener('click', function () { render('menu'); });
          });
          return;
        }
        /* xato */
        var msg = (j && j.error) ? j.error : T.netErr;
        if (j && j.code === 'limit') msg = T.limit;
        if (j && j.code === 'no_init') msg = T.noTg;
        send.disabled = false;
        send.textContent = T.send;
        setHint(msg, true);
        haptic('bad');
        if (typeof j.left === 'number' && j.left >= 0) {
          send.disabled = j.left === 0;
        }
      }).catch(function () {
        send.disabled = false;
        send.textContent = T.send;
        setHint(T.netErr, true);
        haptic('bad');
      });
    });
  }

  function currentSection() {
    try {
      var id = (location.hash || '').replace(/^#\/?/, '');
      var names = { oyinlar: "O'yinlar", ilovalar: 'Ilovalar', talim: "Ta'lim" };
      return names[id] || 'Bosh sahifa';
    } catch (e) { return 'Bosh sahifa'; }
  }

  /* Rasmni kichraytirish: Telegram foto chegarasi va tez yuklash uchun */
  function prepImage(file) {
    return new Promise(function (resolve, reject) {
      if (!/^image\//.test(file.type)) { reject(new Error('type')); return; }
      if (file.size > 12 * 1024 * 1024) { reject(new Error('big')); return; }
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        try {
          var max = 1280;
          var w = img.naturalWidth || img.width;
          var h = img.naturalHeight || img.height;
          var k = Math.min(1, max / Math.max(w, h));
          var c = document.createElement('canvas');
          c.width = Math.max(1, Math.round(w * k));
          c.height = Math.max(1, Math.round(h * k));
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          var dataUrl = c.toDataURL('image/jpeg', 0.82);
          URL.revokeObjectURL(url);
          if (dataUrl.length > 3.2 * 1024 * 1024) { reject(new Error('big')); return; }
          resolve({ dataUrl: dataUrl, w: c.width, h: c.height });
        } catch (e) { URL.revokeObjectURL(url); reject(new Error('read')); }
      };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('read')); };
      img.src = url;
    });
  }

  /* ---------------- ishga tushirish ---------------- */
  function boot() {
    root = build();
    body = root.querySelector('#ohBody');

    var btn = document.getElementById('helpBtn');
    if (btn) {
      btn.addEventListener('click', function () { open('menu'); });
    }
    /* klaviatura bilan ham ishlaydi */
    document.addEventListener('keydown', function (e) {
      if (e.key === 'F1') { e.preventDefault(); open('menu'); }
    });
    render('menu');
    state.open = false;
    root.hidden = true;
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  /* sinov/avtomatlashtirish uchun */
  window.ONE_HELP = {
    open: open,
    close: function () { close(); },
    state: function () { return { view: state.view, kind: state.kind, open: state.open, hasShot: !!state.shot }; }
  };
})();
