/* =====================================================================
   ONE — bosh sahifa mantiqi: til, ism (aniqlash + o'zgartirish), ruletka.
   Telegram bergan ma'lumot asosida foydalanuvchini taniydi:
     username bo'lsa → @username, bo'lmasa → ismi; saqlangan ism ustuvor.
   ===================================================================== */
(function () {
  'use strict';

  var K_NAME = 'one_name_v1';
  var K_LANG = 'one_lang_v1';
  var K_ASKED = 'one_name_asked_v1';

  /* ------------------------------ tarjimalar ------------------------------ */
  var T = {
    uz: {
      help: 'Yordam va fikr', helpSub: 'Support · FAQ',
      ruletka: 'Ruletka', ruletkaSub: 'Bugun bepul',
      welcome: "ONE'GA XUSH KELIBSIZ",
      hello: 'Salom, {n}!',
      pick: "O'ZINGIZGA YOQQANINI TANLANG",
      sections: "Bo'limlar",
      edit: "Ismni o'zgartirish",
      now: 'Hozir: {n}',
      guest: 'Mehmon',
      sheetT: 'Ismingizni tasdiqlang',
      sheetSubTg: 'Telegram sizni shunday taniydi: {u}',
      sheetSubOld: 'Oldingi ism: {o}',
      sheetSubNew: "Ismingizni o'zgartirasizmi yoki shu ism bilan qolasizmi?",
      keep: 'Shu ism bilan qolaman',
      keepOld: 'Eski ism bilan qolaman',
      change: "O'zgartirish",
      cancel: 'Bekor qilish',
      save: 'Saqlash',
      saved: 'Ism saqlandi ✓',
      empty: "Ism kamida 2 harf bo'lishi kerak",
      ph: 'Ismingiz',
      spin: 'Ruletka: {n} tanlandi!'
    },
    ru: {
      help: 'Помощь и отзыв', helpSub: 'Support · FAQ',
      ruletka: 'Рулетка', ruletkaSub: 'Сегодня бесплатно',
      welcome: 'ДОБРО ПОЖАЛОВАТЬ В ONE',
      hello: 'Привет, {n}!',
      pick: 'ВЫБЕРИТЕ СВОЁ',
      sections: 'Разделы',
      edit: 'Изменить имя',
      now: 'Сейчас: {n}',
      guest: 'Гость',
      sheetT: 'Подтвердите имя',
      sheetSubTg: 'Telegram знает вас как: {u}',
      sheetSubOld: 'Прошлое имя: {o}',
      sheetSubNew: 'Изменить имя или остаться с этим?',
      keep: 'Остаюсь с этим именем',
      keepOld: 'Оставить прошлое имя',
      change: 'Изменить',
      cancel: 'Отмена',
      save: 'Сохранить',
      saved: 'Имя сохранено ✓',
      empty: 'Имя должно быть не короче 2 букв',
      ph: 'Ваше имя',
      spin: 'Рулетка: выбрано {n}!'
    },
    en: {
      help: 'Help & feedback', helpSub: 'Support · FAQ',
      ruletka: 'Roulette', ruletkaSub: 'Free today',
      welcome: 'WELCOME TO ONE',
      hello: 'Hi, {n}!',
      pick: 'PICK WHAT YOU LIKE',
      sections: 'Sections',
      edit: 'Change name',
      now: 'Now: {n}',
      guest: 'Guest',
      sheetT: 'Confirm your name',
      sheetSubTg: 'Telegram knows you as: {u}',
      sheetSubOld: 'Previous name: {o}',
      sheetSubNew: 'Change your name or keep this one?',
      keep: 'Keep this name',
      keepOld: 'Keep the old name',
      change: 'Change',
      cancel: 'Cancel',
      save: 'Save',
      saved: 'Name saved ✓',
      empty: 'Name must be at least 2 characters',
      ph: 'Your name',
      spin: 'Roulette: {n} picked!'
    }
  };

  var lang = 'uz';
  try { lang = localStorage.getItem(K_LANG) || 'uz'; } catch (e) {}
  if (!T[lang]) lang = 'uz';

  function t(key) {
    var d = T[lang] || T.uz;
    return d[key] != null ? d[key] : (T.uz[key] != null ? T.uz[key] : key);
  }
  function fmt(str, vars) {
    return String(str).replace(/\{(\w+)\}/g, function (m, k) {
      return vars && vars[k] != null ? vars[k] : '';
    });
  }

  /* ------------------------------ foydalanuvchi ------------------------------ */
  function tgUser() {
    try {
      var wa = window.Telegram && window.Telegram.WebApp;
      var un = wa && wa.initDataUnsafe;
      if (un && un.user) return un.user;
    } catch (e) {}
    try {
      if (window.ONE_TG && window.ONE_TG.user) {
        var u = window.ONE_TG.user();
        if (u) return u;
      }
    } catch (e) {}
    /* zaxira: initData satridan o'zimiz ajratamiz */
    try {
      var d = (window.ONE_TG && window.ONE_TG.initData) || '';
      if (d) {
        var raw = new URLSearchParams(d).get('user');
        if (raw) {
          try { return JSON.parse(raw); } catch (e2) { return JSON.parse(decodeURIComponent(raw)); }
        }
      }
    } catch (e3) {}
    return null;
  }

  /* Telegram bergan ism: username bo'lsa @username, bo'lmasa ism */
  function detectedName() {
    var u = tgUser();
    if (!u) return '';
    if (u.username) return '@' + String(u.username);
    var full = [u.first_name, u.last_name].filter(Boolean).join(' ').trim();
    return full || '';
  }

  function storedName() {
    try { return localStorage.getItem(K_NAME) || ''; } catch (e) { return ''; }
  }
  function saveName(v) {
    try { localStorage.setItem(K_NAME, v); } catch (e) {}
  }

  var detected = detectedName();
  var display = storedName() || detected || t('guest');

  /* ------------------------------ DOM ------------------------------ */
  var el = {
    helloName: document.getElementById('helloName'),
    nameCurrent: document.getElementById('nameCurrent'),
    nameCard: document.getElementById('nameCard'),
    langSeg: document.getElementById('langSeg'),
    roul: document.getElementById('ruletkaBtn'),
    sheet: document.getElementById('nameSheet'),
    veil: document.getElementById('nmVeil'),
    sub: document.getElementById('nmSub'),
    big: document.getElementById('nmCurrentBig'),
    ask: document.getElementById('nmAsk'),
    keep: document.getElementById('nmKeep'),
    change: document.getElementById('nmChange'),
    form: document.getElementById('nmForm'),
    input: document.getElementById('nmInput'),
    cancel: document.getElementById('nmCancel'),
    save: document.getElementById('nmSave')
  };

  function paint() {
    /* statik matnlar */
    var nodes = document.querySelectorAll('[data-t]');
    for (var i = 0; i < nodes.length; i++) {
      var k = nodes[i].getAttribute('data-t');
      nodes[i].textContent = t(k);
    }
    /* dinamik matnlar */
    if (el.helloName) el.helloName.textContent = fmt(t('hello'), { n: display });
    if (el.nameCurrent) el.nameCurrent.textContent = fmt(t('now'), { n: display });
    if (el.input) el.input.placeholder = t('ph');
    if (el.sub) {
      if (detected && detected !== display) {
        el.sub.textContent = fmt(t('sheetSubTg'), { u: detected }) + '. ' +
          fmt(t('sheetSubOld'), { o: display }) + '. ' + t('sheetSubNew');
        el.keep.textContent = t('keepOld');
      } else if (detected) {
        el.sub.textContent = fmt(t('sheetSubTg'), { u: detected }) + '. ' + t('sheetSubNew');
        el.keep.textContent = t('keep');
      } else {
        el.sub.textContent = t('sheetSubNew');
        el.keep.textContent = t('keep');
      }
    }
    if (el.big) el.big.textContent = display;
    /* til tugmalari */
    if (el.langSeg) {
      var bs = el.langSeg.querySelectorAll('button');
      for (var j = 0; j < bs.length; j++) bs[j].classList.toggle('on', bs[j].getAttribute('data-lang') === lang);
    }
  }

  /* ------------------------------ ism oynasi ------------------------------ */
  var lastFocus = null;

  function openSheet(mode) {
    if (!el.sheet) return;
    lastFocus = document.activeElement;
    el.sheet.hidden = false;
    /* reflow → klass darhol qo'shiladi (rAF kutmaymiz: fonda ishlamasligi mumkin) */
    void el.sheet.offsetWidth;
    el.sheet.classList.add('on');
    el.form.hidden = true;
    el.ask.hidden = false;
    paint();
    if (mode === 'edit') showForm();
  }

  function closeSheet() {
    if (!el.sheet) return;
    el.sheet.classList.remove('on');
    setTimeout(function () { el.sheet.hidden = true; }, 200);
    if (lastFocus && lastFocus.focus) { try { lastFocus.focus(); } catch (e) {} }
  }

  function showForm() {
    el.ask.hidden = true;
    el.form.hidden = false;
    el.input.value = storedName() || detected || '';
    setTimeout(function () { try { el.input.focus(); el.input.select(); } catch (e) {} }, 60);
  }

  function commit(name) {
    display = name;
    saveName(name);
    paint();
    toast(fmt(t('saved'), {}));
    closeSheet();
  }

  if (el.keep) el.keep.addEventListener('click', function () { closeSheet(); });
  if (el.change) el.change.addEventListener('click', showForm);
  if (el.cancel) el.cancel.addEventListener('click', function () {
    el.form.hidden = true; el.ask.hidden = false;
  });
  if (el.save) el.save.addEventListener('click', function () {
    var v = (el.input.value || '').trim().replace(/\s+/g, ' ');
    if (v.length < 2) {
      el.input.focus();
      el.sub.textContent = t('empty');
      return;
    }
    if (v.length > 24) v = v.slice(0, 24);
    commit(v);
  });
  if (el.input) el.input.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') { e.preventDefault(); el.save.click(); }
  });
  if (el.veil) el.veil.addEventListener('click', closeSheet);
  if (el.nameCard) el.nameCard.addEventListener('click', function () {
    haptic('light');
    openSheet('edit');
  });
  /* salomlash kartasidagi ismga bosilsa — ismni o'zgartirish oynasi */
  var helloCard = document.getElementById('helloCard');
  if (helloCard) {
    helloCard.addEventListener('click', function () {
      haptic('light');
      openSheet('edit');
    });
    helloCard.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openSheet('edit'); }
    });
  }

  /* ------------------------------ toast ------------------------------ */
  var toastTimer = null;
  function toast(text) {
    var box = document.getElementById('oneToast');
    if (!box) {
      box = document.createElement('div');
      box.id = 'oneToast';
      box.className = 'one-toast';
      document.body.appendChild(box);
    }
    box.textContent = text;
    box.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { box.classList.remove('on'); }, 2000);
  }

  function haptic(kind) {
    try {
      var t2 = window.Telegram && window.Telegram.WebApp;
      if (!t2 || !t2.HapticFeedback) return;
      if (kind === 'light') t2.HapticFeedback.impactOccurred('light');
      else t2.HapticFeedback.impactOccurred('medium');
    } catch (e) {}
  }

  /* ------------------------------ til ------------------------------ */
  if (el.langSeg) {
    el.langSeg.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-lang]');
      if (!b) return;
      var v = b.getAttribute('data-lang');
      if (!T[v] || v === lang) return;
      lang = v;
      try { localStorage.setItem(K_LANG, v); } catch (e2) {}
      paint();
      haptic('light');
      document.dispatchEvent(new CustomEvent('one:lang', { detail: { lang: lang } }));
    });
  }

  /* ------------------------------ ruletka ------------------------------ */
  if (el.roul) {
    el.roul.addEventListener('click', function () {
      if (el.roul.classList.contains('spin')) return;
      var pool = [];
      try {
        (window.SECTIONS || []).forEach(function (s) {
          (s.items || []).forEach(function (it) { if (!it.soon && it.href) pool.push(it); });
        });
      } catch (e) {}
      if (!pool.length) return;
      var pick = pool[Math.floor(Math.random() * pool.length)];
      el.roul.classList.add('spin');
      haptic('medium');
      setTimeout(function () {
        el.roul.classList.remove('spin');
        toast(fmt(t('spin'), { n: pick.name }));
        setTimeout(function () { location.href = pick.href; }, 900);
      }, 860);
    });
  }

  /* ------------------------------ birinchi kirish ------------------------------ */
  try {
    var asked = sessionStorage.getItem(K_ASKED);
    if (!asked && detected) {
      sessionStorage.setItem(K_ASKED, '1');
      setTimeout(function () { openSheet('ask'); }, 620);
    }
  } catch (e) {}

  paint();
  window.ONE_HOME = {
    get name() { return display; },
    get lang() { return lang; },
    openName: function () { openSheet('edit'); }
  };
})();
