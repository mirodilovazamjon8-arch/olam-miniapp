/* Olam — Telegram Mini App (O'yinlar, Retseptlar, Foydali xizmatlar) */
(() => {
  'use strict';

  /* ---------- Telegram WebApp ---------- */
  const tg = window.Telegram?.WebApp || null;
  if (tg) {
    try { tg.ready(); tg.expand(); } catch (_) {}
  }
  const isTelegram = Boolean(tg && tg.initDataUnsafe?.user);
  syncTheme();
  if (tg) {
    try {
      tg.onEvent('themeChanged', syncTheme);
      tg.BackButton.onClick(() => goBack());
      tg.MainButton.onClick(() => {
        if (state.sub?.kind === 'recipe') toggleFavorite(state.sub.id);
      });
    } catch (_) {}
  }

  function syncTheme() {
    // Yangi dizayn: doimiy quyuq (playrell uslubi) — Telegram mavzusidan mustaqil
    document.documentElement.dataset.theme = 'dark';
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = '#0f0d0a';
  }

  function haptic(type = 'light') {
    try { tg?.HapticFeedback?.impactOccurred(type); } catch (_) {}
  }
  function notify(text) {
    haptic('light');
    const el = document.getElementById('toast');
    el.textContent = text;
    el.classList.add('show');
    clearTimeout(notify._t);
    notify._t = setTimeout(() => el.classList.remove('show'), 2200);
  }

  /* ---------- Storage ---------- */
  function load(key, fallback) {
    try {
      const raw = localStorage.getItem('olam_' + key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (_) { return fallback; }
  }
  function save(key, value) {
    try { localStorage.setItem('olam_' + key, JSON.stringify(value)); } catch (_) {}
  }
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ---------- Data ---------- */
  const LOCAL_RECIPES = [
    {
      id: 'osh', image: 'assets/recipes/osh.jpg', title: 'O‘zbek oshi (plov)', emoji: '🍚', category: 'Asosiy', time: 70, level: 'O‘rtacha',
      color: '#1a1512', desc: 'Guruch, qo‘y go‘shti, sabzi va ziravorlar bilan klassik bayram taomi.',
      ingredients: ['500 g guruch (devzira)', '500 g qo‘y go‘shti', '4 ta katta sabzi', '2 ta piyoz', '100 ml o‘simlik moyi', '1 choy qoshiq zira', '1 choy qoshiq qalampir', 'Tuz, sarimsoq — ta’bga qarab'],
      steps: ['Guruchni 2–3 marta yuvib, 30 daqiqa issiq suvda ivitib qo‘ying.', 'Qozonda moy qizdirib, tugralgan piyozni qizarib chiqing, so‘ng go‘shtni qovuring.', 'Sabzini yirik tug‘rab qo‘shing, 10 daqiqa qovurib, 1,5 l suv quying va 25 daqiqa qaynating.', 'Guruchni tekis yoyib, suvi bug‘lanmaguncha qopqoqsiz pishiring.', 'Zira, sarimsoq va tuz sepib, teshiklar oching, qopqoq bilan 20 daqiqa dimlab qo‘ying.', 'Guruchni aralashtirib, go‘sht ustiga torting va achichuk bilan dasturxonga turing.']
    },
    {
      id: 'shurpa', image: 'assets/recipes/shurpa.jpg', title: 'Shurpa', emoji: '🍲', category: 'Sho‘rva', time: 80, level: 'Oson',
      color: '#1a1512', desc: 'Qo‘y go‘shti, sabzi va kartoshka bilan to‘yimli, xushbo‘y sho‘rva.',
      ingredients: ['600 g qo‘y go‘shti (suyakli)', '3 ta sabzi', '3 ta kartoshka', '1 ta piyoz', '1 ta pomidor', '2 dona quritilgan qalampir', 'Ko‘kat, tuz, qalampir'],
      steps: ['Go‘shtni yuvib, katta bo‘laklarga kesing va 2,5 l sovuq suvda qaynatishga qo‘ying.', 'Paydo bo‘lgan ko‘pikni olib, olovni pasaytirib 45 daqiqa pishiring.', 'Piyoz va sabzini yirik tug‘rab qo‘shing, 15 daqiqa davomida pishiring.', 'Kartoshka, pomidor va quritilgan qalampirni qo‘shib, yana 15 daqiqa qaynating.', 'Tuz va ko‘kat sepib, 10 daqiqa tindirib, non bilan suzing.']
    },
    {
      id: 'lagmon', image: 'assets/recipes/lagmon.jpg', title: 'Lag‘mon', emoji: '🍜', category: 'Sho‘rva', time: 45, level: 'O‘rtacha',
      color: '#1a1512', desc: 'Qo‘lda yoyilgan ugra, go‘sht va sabzavotlar bilan sevimli taom.',
      ingredients: ['300 g lag‘mon ugrasi', '300 g mol yoki qo‘y go‘shti', '2 ta sabzi', '1 ta piyoz', '2 ta pomidor', '1 ta bolgar qalampiri', '2 qoshiq soya sottoyi', 'Zira, tuz, ko‘kat'],
      steps: ['Ugrani tuzli qaynoq suvda 3–4 daqiqa pishirib, süzgichdan o‘tkazing.', 'Kovridorada tugralgan go‘shtni qattiq olovda qovuring.', 'Piyoz, sabzi va bolgar qalampirini qo‘shib 5 daqiqa qovurib, pomidor va sousni qo‘shing.', '2 stakan suv quying, ziravorlar bilan 10 daqiqa qaynating.', 'Ugrani qosa va ustiga issiq sousni quyib, ko‘kat bilan bezang.']
    },
    {
      id: 'samsa', image: 'assets/recipes/samsa.jpg', title: 'Samsa', emoji: '🥟', category: 'Non mahsuloti', time: 60, level: 'O‘rtacha',
      color: '#1a1512', desc: 'Xamir ichida go‘sht, piyoz va ziravorlar — tandirda pishiriladi.',
      ingredients: ['500 g un', '250 ml iliq suv', '1 ta tuxum', '1 choy qoshiq tuz', '400 g qiyma go‘sht', '2 ta piyoz', '1 choy qoshiq zira', 'Qalampir, tuz'],
      steps: ['Un, tuz, tuxum va iliq suvdan yumshoq xamir yoğurib, 30 daqiqa dam oldiring.', 'Qiymaga mayda tugralgan piyoz, zira, tuz va qalampirni aralashtiring.', 'Xamirni 8–10 bo‘lakka bo‘lib, har birini yupqa yoying.', 'O‘rtasiga qiyma solib, uchburchak shaklida mahkam yoping.', 'Sirtini tuxum bilan surtib, 200°C dagi pechda yoki tandirda 25–30 daqiqa qizarib pishiring.']
    },
    {
      id: 'manti', image: 'assets/recipes/manti.jpg', title: 'Manti', emoji: '🥟', category: 'Asosiy', time: 75, level: 'Murakkab',
      color: '#1a1512', desc: 'Bug‘da pishirilgan, nozik xamirli va shirali qiymali milliy taom.',
      ingredients: ['500 g un', '1 ta tuxum', '180 ml suv', '500 g qo‘y qiymasi', '2 ta piyoz', '100 g qo‘y yog‘i (ixtiyoriy)', 'Tuz, qalampir, zira'],
      steps: ['Xamirni un, tuxum va suvdan qattiqroq qilib yoğurib, 20 daqiqa dam oldiring.', 'Qiymaga tugralgan piyoz, ziravorlar va mayda kesilgan yog‘ni qo‘shing.', 'Xamirni yupqa yoyib, 8×8 sm kvadratlarga kesing.', 'Har kvadrat o‘rtasiga 1 qoshiq qiyma solib, quloqchalarini mahkam yoping.', 'Mantini bug‘ qozoniga terib, 35–40 daqiqa bug‘da pishiring.', 'Sirtini smetana yoki sous bilan dasturxonga torting.']
    },
    {
      id: 'achichuk', image: 'assets/recipes/achichuk.jpg', title: 'Achichuk salat', emoji: '🥗', category: 'Salat', time: 15, level: 'Oson',
      color: '#1a1512', desc: 'Pomidor, piyoz va achchiq qalampir bilan osh va shurpaga eng yaxshi qo‘shimcha.',
      ingredients: ['3 ta pomidor', '1 ta piyoz', '1 ta achchiq qalampir', '1 qoshiq sirka (ixtiyoriy)', 'Tuz', 'Ko‘kat (kashnich yoki ukrop)'],
      steps: ['Pomidor va piyozni yupqa halqalarga kesing.', 'Achchiq qalampirni mayda tug‘rang (urug‘ini olib tashlasangiz kamroq achchiq bo‘ladi).', 'Barchasini aralashtirib, tuz va bir necha tomchi sirka qo‘shing.', '5 daqiqa tindirib, ustiga ko‘kat sepib torting.']
    },
    {
      id: 'baursak', image: 'assets/recipes/baursak.jpg', title: 'Baursak', emoji: '🍩', category: 'Non mahsuloti', time: 35, level: 'Oson',
      color: '#1a1512', desc: 'Yumshoq, havo kabi yengil qovurilgan noncha — choy bilan ajoyib.',
      ingredients: ['500 g un', '200 ml iliq sut', '2 ta tuxum', '2 qoshiq qand', '1 qoshiq quruq achitqi', '30 g sariyog‘', 'Tuz, qovurish uchun moy'],
      steps: ['Iliq sutda achitqi va qandni eriting, 5 daqiqa kuting.', 'Un, tuxum, yumshoq sariyog‘ va tuzni qo‘shib yumshoq xamir yoğurib, 40 daqiqa ko‘taring.', 'Xamirni 1 sm qalinlikda yoyib, romb shaklida kesing.', 'Qizdirilgan moyda ikki tomonidan oltin rangga kirguncha qovuring.', 'Ortiqcha moyini qog‘ozga singdirib, issiq holda torting.']
    },
    {
      id: 'halva', image: 'assets/recipes/halva.jpg', title: 'Shakar halva', emoji: '🍮', category: 'Desert', time: 40, level: 'O‘rtacha',
      color: '#1a1512', desc: 'Sariyog‘li, mayizli va xushbo‘y uyda tayyorlanadigan shirinlik.',
      ingredients: ['200 g sariyog‘', '250 g shakar', '3 ta tuxum', '200 g un', '100 g mayiz', '1 choy qoshiq vanil', '1 choy qoshiq kakao (ixtiyoriy)'],
      steps: ['Sariyog‘ni xona haroratida yumshating, shakar bilan qaymoqsimon holatga choping.', 'Tuxumlarni birma-bir qo‘shib aralashtiring.', 'Un, vanil va yuvilgan mayizni qo‘shib bir xil massa hosil qiling.', 'Massani yog‘langan qolipga solib, tekislang.', '180°C pechda 25–30 daqiqa pishiring, sovigach bo‘laklarga kesing.']
    }
  ];

  const GAMES = [
    { id: 'memory', emoji: '🃏', title: 'Xotira kartalari', desc: '12 ta kartadan 6 juftni toping', color: '#1a1512' },
    { id: 'math', emoji: '⚡', title: 'Tez hisob', desc: '60 soniyada ko‘proq masala yeching', color: '#1a1512' },
    { id: 'guess', emoji: '🎯', title: 'Sonni top', desc: '1 dan 100 gacha yashiringan sonni toping', color: '#1a1512' }
  ];

  const TOOLS = [
    { id: 'calc', emoji: '🧮', title: 'Kalkulyator', desc: 'Tez va sodda hisoblash' },
    { id: 'currency', emoji: '💱', title: 'Valyuta konvertori', desc: 'UZS, USD, EUR va boshqalar' },
    { id: 'todo', emoji: '✅', title: 'Vazifalar ro‘yxati', desc: 'Kun tartibini saqlang' },
    { id: 'bmi', emoji: '❤️', title: 'BMI hisoblagich', desc: 'Tana vazni indeksi' }
  ];

  const FALLBACK_USD_RATES = { USD: 1, UZS: 12800, EUR: 1.08, RUB: 80, GBP: 1.28, KZT: 2.45, TRY: 34 };
  const CURRENCY_NAMES = { UZS: 'so‘m', USD: 'dollar', EUR: 'yevro', RUB: 'rubl', GBP: 'funt', KZT: 'tenge', TRY: 'lira' };

  /* ---------- State ---------- */
  const state = {
    tab: 'home',
    sub: null,
    history: [],
    favorites: load('favorites', []),
    scores: load('scores', {}),
    todos: load('todos', []),
    rates: load('rates', null),
    ratesLive: false,
    query: '',
    category: 'Barchasi',
    level: 'Barchasi',
    favOnly: false,
    apiStatus: 'idle',
    apiCache: {},
    apiResults: []
  };

  /* ---------- Navigation ---------- */
  const TITLES = { home: 'Olam', games: 'O‘yinlar', recipes: 'Retseptlar', tools: 'Xizmatlar' };
  function navigate(tab, sub = null) {
    stopTimers();
    state.history.push({ tab: state.tab, sub: state.sub });
    state.tab = tab;
    state.sub = sub;
    if (!sub && tab === 'recipes') loadApiIfNeeded();
    render();
    document.getElementById('view').scrollTop = 0;
  }
  function openGame(id) {
    stopTimers();
    state.history.push({ tab: state.tab, sub: state.sub });
    state.tab = 'games';
    state.sub = { kind: 'game', id };
    if (id === 'memory') startMemory();
    else if (id === 'math') startQuiz();
    else startGuess();
    document.getElementById('view').scrollTop = 0;
  }
  function switchTab(tab) {
    if (state.tab === tab && !state.sub) return;
    stopTimers();
    state.history = [];
    state.tab = tab;
    state.sub = null;
    if (tab === 'recipes') loadApiIfNeeded();
    render();
    document.getElementById('view').scrollTop = 0;
  }
  function goBack() {
    if (!state.history.length) return;
    const prev = state.history.pop();
    state.tab = prev.tab;
    state.sub = prev.sub;
    render();
    document.getElementById('view').scrollTop = 0;
  }
  function stopTimers() {
    if (quiz.interval) { clearInterval(quiz.interval); quiz.interval = null; }
    if (quiz.nextTimer) { clearTimeout(quiz.nextTimer); quiz.nextTimer = null; }
    if (memory.lockTimer) { clearTimeout(memory.lockTimer); memory.lockTimer = null; }
  }

  /* ---------- API ---------- */
  function mapMeal(m) {
    const ingredients = [];
    for (let i = 1; i <= 20; i++) {
      const name = (m['strIngredient' + i] || '').trim();
      if (name) ingredients.push(((m['strMeasure' + i] || '').trim() + ' ' + name).trim());
    }
    const steps = String(m.strInstructions || '')
      .split(/\.(?:\s+|$)/)
      .map(s => s.trim())
      .filter(s => s.length > 8)
      .map(s => s.endsWith('.') ? s : s + '.');
    return {
      id: 'api-' + m.idMeal,
      title: m.strMeal,
      emoji: '🍽️',
      image: m.strMealThumb,
      category: m.strCategory || 'Xalqaro',
      area: m.strArea || '',
      time: '—',
      level: 'API',
      desc: `${m.strCategory || 'Taom'} · ${m.strArea || 'Xalqaro'} oshxonasi`,
      ingredients: ingredients.length ? ingredients : ['Retsept tarkibi API servisida ko‘rsatilmagan'],
      steps: steps.length ? steps : [String(m.strInstructions || 'Tayyorlash usuli mavjud emas.')],
      externalUrl: m.strSource || m.strYoutube || ''
    };
  }

  async function fetchApiRecipes(query) {
    const q = query.trim() || 'chicken';
    if (state.apiCache[q]) { state.apiResults = state.apiCache[q]; return; }
    const ctrl = new AbortController();
    const timeout = setTimeout(() => ctrl.abort(), 6000);
    try {
      const url = `https://www.themealdb.com/api/json/v1/1/search.php?s=${encodeURIComponent(q)}`;
      const r = await fetch(url, { signal: ctrl.signal });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const data = await r.json();
      const meals = (data.meals || []).slice(0, 12).map(mapMeal);
      state.apiCache[q] = meals;
      state.apiResults = meals;
      state.apiStatus = 'online';
    } catch (_) {
      state.apiStatus = 'offline';
      state.apiResults = [];
    } finally {
      clearTimeout(timeout);
    }
    if (state.tab === 'recipes' && !state.sub) renderRecipeResults();
  }

  function loadApiIfNeeded() {
    if (state.category === 'xalqaro' || state.query.trim().length >= 2) {
      state.apiStatus = 'loading';
      renderRecipeResults();
      fetchApiRecipes(state.query.trim());
    }
  }

  async function refreshRates() {
    const cached = state.rates;
    const fresh = cached && (Date.now() - (cached.ts || 0) < 6 * 3600 * 1000);
    if (fresh) { state.ratesLive = Boolean(cached.live); return; }
    try {
      const ctrl = new AbortController();
      const timeout = setTimeout(() => ctrl.abort(), 5000);
      const r = await fetch('https://open.er-api.com/v6/latest/USD', { signal: ctrl.signal });
      clearTimeout(timeout);
      if (!r.ok) throw new Error();
      const data = await r.json();
      if (!data?.rates?.UZS) throw new Error();
      const keep = {};
      Object.keys(CURRENCY_NAMES).forEach(k => { keep[k] = data.rates[k] || FALLBACK_USD_RATES[k]; });
      state.rates = { ts: Date.now(), live: true, rates: keep };
      state.ratesLive = true;
      save('rates', state.rates);
    } catch (_) {
      state.rates = { ts: Date.now(), live: false, rates: FALLBACK_USD_RATES };
      state.ratesLive = false;
      save('rates', state.rates);
    }
    if (state.tab === 'tools' && state.sub?.id === 'currency') renderTool();
  }

  function getRates() {
    return (state.rates && state.rates.rates) || FALLBACK_USD_RATES;
  }
  function convert(amount, from, to) {
    const r = getRates();
    return (amount / (r[from] || 1)) * (r[to] || 1);
  }

  /* ---------- Icons ---------- */
  const ICONS = {
    home: '<svg viewBox="0 0 24 24"><path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg>',
    games: '<svg viewBox="0 0 24 24"><rect x="2" y="6" width="20" height="12" rx="5"/><path d="M7 12h4M9 10v4M15.5 11h.01M18 13h.01"/></svg>',
    recipes: '<svg viewBox="0 0 24 24"><path d="M4 3h13a3 3 0 0 1 3 3v15H7a3 3 0 0 1-3-3z"/><path d="M7 21a3 3 0 0 1 3-3h10M8 8h8M8 12h6"/></svg>',
    tools: '<svg viewBox="0 0 24 24"><path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L4 17v3h3l5.3-5.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.7-.6-.6-2.7z"/></svg>',
    back: '<svg viewBox="0 0 24 24"><path d="m15 18-6-6 6-6"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>'
  };

  /* ---------- Render shell ---------- */
  function render() {
    renderHeader();
    renderTabbar();
    if (state.sub) {
      if (state.sub.kind === 'game') renderGame();
      else if (state.sub.kind === 'recipe') renderRecipeDetail();
      else if (state.sub.kind === 'tool') renderTool();
    } else {
      if (tg) {
        try { tg.MainButton.hide(); } catch (_) {}
      }
      if (state.tab === 'home') renderHome();
      else if (state.tab === 'games') renderGames();
      else if (state.tab === 'recipes') renderRecipes();
      else if (state.tab === 'tools') renderTools();
    }
    if (tg) {
      try {
        if (state.history.length) tg.BackButton.show();
        else tg.BackButton.hide();
      } catch (_) {}
    }
  }

  function renderHeader() {
    const el = document.getElementById('topbar');
    let title = TITLES[state.tab];
    let sub = '';
    let left = '';
    let right = '';

    if (state.sub) {
      left = `<button class="icon-btn" data-action="back" aria-label="Orqaga">${ICONS.back}</button>`;
      if (state.sub.kind === 'game') title = GAMES.find(g => g.id === state.sub.id)?.title || title;
      else if (state.sub.kind === 'recipe') title = 'Retsept';
      else if (state.sub.kind === 'tool') title = TOOLS.find(t => t.id === state.sub.id)?.title || title;
    } else {
      const user = tg?.initDataUnsafe?.user;
      if (state.tab === 'home') {
        title = '💎 Olam';
        sub = 'O‘yinlar, retseptlar va foydali xizmatlar';
      } else if (state.tab === 'recipes') {
        title = 'Retseptlar';
        right = `<button class="icon-btn" data-action="toggle-fav-only" title="Sevimlilar" style="${state.favOnly ? 'color:#ff3b30' : ''}">${state.favOnly ? '❤️' : '🤍'}</button>`;
      } else {
        sub = state.tab === 'games' ? 'Dam oling va ochko to‘plang' : 'Kundalik ishlarni osonlashtiring';
      }
    }
    el.innerHTML = `${left}<div style="flex:1;min-width:0"><h1>${esc(title)}${sub ? `<span class="topbar-sub">${esc(sub)}</span>` : ''}</h1></div>${right}`;
  }

  function renderTabbar() {
    const el = document.getElementById('tabbar');
    el.innerHTML = [
      ['home', 'Asosiy'], ['games', 'O‘yinlar'], ['recipes', 'Retseptlar'], ['tools', 'Xizmatlar']
    ].map(([id, label]) => `
      <button class="tab ${state.tab === id ? 'active' : ''}" data-action="tab" data-tab="${id}">
        ${ICONS[id]}<span>${label}</span>
      </button>`).join('');
  }

  function setView(html) { document.getElementById('view').innerHTML = html; }

  /* ---------- Home ---------- */
  function getUserName() {
    if (state.name) return state.name;
    try {
      const saved = localStorage.getItem('olam_name');
      if (saved) { state.name = saved; return saved; }
    } catch (_) {}
    const u = tg?.initDataUnsafe?.user;
    return u?.first_name || 'Mehmon';
  }

  function editName() {
    const box = document.querySelector('.w-name');
    if (!box) return;
    const input = document.createElement('input');
    input.className = 'w-input';
    input.value = getUserName();
    input.maxLength = 24;
    box.replaceWith(input);
    input.focus();
    input.select();
    const save = () => {
      const v = input.value.trim();
      if (v) {
        state.name = v;
        try { localStorage.setItem('olam_name', v); } catch (_) {}
      }
      render();
    };
    input.addEventListener('blur', save);
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') input.blur(); });
  }

  function renderHome() {
    const bestMath = state.scores.math || 0;
    const bestGuess = state.scores.guess || 0;
    const bestMem = state.scores.memory || 0;
    const done = state.todos.filter(t => t.done).length;
    const nRecipes = LOCAL_RECIPES.length;
    const name = getUserName();

    setView(`
      <div class="welcome">
        <div class="w-emoji">👋</div>
        <div class="w-body">
          <div class="w-label">Olam‘ga xush kelibsiz</div>
          <div class="w-name">Salom, ${esc(name)}!</div>
        </div>
        <button class="w-edit" data-action="edit-name">✏️ O‘zgartirish</button>
      </div>

      <div class="stats">
        <div class="stat"><div class="num">${Math.max(bestMath, bestGuess, bestMem)}</div><div class="lbl">Eng yuqori ochko</div></div>
        <div class="stat"><div class="num">${state.favorites.length}</div><div class="lbl">Sevimli retsept</div></div>
        <div class="stat"><div class="num">${done}/${state.todos.length}</div><div class="lbl">Bajarilgan ish</div></div>
      </div>

      <div class="feature tappable" data-action="tab" data-tab="recipes">
        <img src="assets/feature-recipes.jpg" alt="Retseptlar">
        <div class="f-top"><span class="f-pill"><i></i>Retseptlar</span><span class="f-count">${nRecipes}/${nRecipes}</span></div>
        <div class="f-content">
          <h2>${nRecipes} ta retsept</h2>
          <p>O‘zbek va jahon taomlari — tavsif va bosqichlar bilan</p>
          <span class="btn f-btn">Ochish →</span>
        </div>
      </div>

      <div class="section-head">
        <div class="sh-label">O‘zingizga yoqqanini tanlang</div>
        <div class="sh-title">Bo‘limlar</div>
      </div>
      <div class="grid-2">
        <div class="photo-card tappable" data-action="tab" data-tab="games">
          <img src="assets/card-games.jpg" alt="O‘yinlar" loading="lazy">
          <span class="pc-pill">3 ta</span>
          <div class="pc-title">O‘yinlar</div>
        </div>
        <div class="photo-card tappable" data-action="tab" data-tab="tools">
          <img src="assets/card-tools.jpg" alt="Foydali bo‘limlar" loading="lazy">
          <span class="pc-pill">4 ta</span>
          <div class="pc-title">Foydali bo‘limlar</div>
        </div>
      </div>

      <div class="section-head">
        <div class="sh-label">Nimani o‘ynaymiz?</div>
        <div class="sh-title">O‘yinlar</div>
      </div>
      <div class="grid-2">
        ${GAMES.map((g, i) => `
          <div class="game-card tappable ${i === 0 ? 'wide' : ''}" data-action="open-game" data-id="${g.id}">
            <span class="num-badge">${i + 1}</span>
            <span class="gc-emoji">${g.emoji}</span>
            <div class="gc-text">
              <div class="gc-title">${esc(g.title)}</div>
              <div class="gc-desc">${esc(g.desc)}</div>
            </div>
          </div>`).join('')}
      </div>

      <div class="site-footer">
        <span>© 2026 Olam</span>
        <span class="link" data-action="tab" data-tab="games">O‘yin boshlansin ✨</span>
      </div>
    `);
  }

  /* ---------- Games list ---------- */
  function renderGames() {
    setView(`
      <div class="section-head">
        <div class="sh-label">Ochko to‘plang</div>
        <div class="sh-title">Nimani o‘ynaymiz?</div>
      </div>
      <div class="grid-2">
        ${GAMES.map((g, i) => {
          const best = state.scores[g.id];
          return `
          <div class="game-card tappable ${i === 0 ? 'wide' : ''}" data-action="open-game" data-id="${g.id}">
            <span class="num-badge">${i + 1}</span>
            <span class="gc-emoji">${g.emoji}</span>
            <div class="gc-text">
              <div class="gc-title">${esc(g.title)}</div>
              <div class="gc-desc">${esc(g.desc)}${best ? ` · Rekord ${best}` : ''}</div>
            </div>
          </div>`;
        }).join('')}
      </div>
      <div class="tip-card">💡 Ochkolaringiz ushbu qurilmada avtomatik saqlanadi. Har kuni yangi rekord o‘rnating!</div>
    `);
  }

  /* ---------- Game: Memory ---------- */
  const MEM_EMOJIS = ['🍎', '⚽', '🎵', '🚀', '🌸', '🍕'];
  const memory = { deck: [], flipped: [], matched: [], moves: 0, lock: false, lockTimer: null, won: false };
  function startMemory() {
    stopTimers();
    memory.deck = [...MEM_EMOJIS, ...MEM_EMOJIS].sort(() => Math.random() - 0.5);
    memory.flipped = [];
    memory.matched = [];
    memory.moves = 0;
    memory.lock = false;
    memory.won = false;
    render();
  }
  function renderMemory() {
    return `
      <div class="game-panel">
        <div class="game-hud">
          <span>Yurish: <b>${memory.moves}</b></span>
          <span>Jufter: <b>${memory.matched.length}/6</b></span>
          <span>Rekord: <b>${state.scores.memory || '—'}</b></span>
        </div>
        ${memory.won ? `
          <div class="card" style="margin-bottom:14px">
            <div style="font-size:36px">🎉</div>
            <div style="font-size:19px;font-weight:700;margin:4px 0">Tabriklaymiz!</div>
            <div style="color:var(--hint);font-size:13px">${memory.moves} yurishda barcha juftlarni topdingiz.</div>
            <button class="btn" style="margin-top:12px" data-action="restart-game">Yana o‘ynash</button>
          </div>` : ''}
        <div class="memory-grid">
          ${memory.deck.map((emoji, i) => {
            const open = memory.flipped.includes(i) || memory.matched.includes(i);
            const cls = memory.matched.includes(i) ? 'matched' : (open ? 'flipped' : '');
            return `<button class="m-card ${cls}" data-action="mem-flip" data-i="${i}" ${memory.lock || open ? 'disabled' : ''}>${open ? emoji : '❔'}</button>`;
          }).join('')}
        </div>
      </div>`;
  }
  function flipMemory(i) {
    if (memory.lock || memory.flipped.includes(i) || memory.matched.includes(i)) return;
    haptic();
    memory.flipped.push(i);
    if (memory.flipped.length === 2) {
      memory.moves++;
      const [a, b] = memory.flipped;
      if (memory.deck[a] === memory.deck[b]) {
        memory.matched.push(a, b);
        memory.flipped = [];
        haptic('success');
        if (memory.matched.length === 12) {
          memory.won = true;
          if (!state.scores.memory || memory.moves < state.scores.memory) {
            state.scores.memory = memory.moves;
            save('scores', state.scores);
            notify('🏆 Yangi rekord: ' + memory.moves + ' yurish!');
          } else notify('🎉 Barcha juftlar topildi!');
        }
        renderGame();
      } else {
        memory.lock = true;
        renderGame();
        memory.lockTimer = setTimeout(() => {
          memory.flipped = [];
          memory.lock = false;
          renderGame();
        }, 700);
      }
    } else renderGame();
  }

  /* ---------- Game: Quick math ---------- */
  const quiz = {
    total: 10, index: 0, correct: 0, time: 60, q: null, options: [],
    answered: false, choice: null, interval: null, nextTimer: null, finished: false
  };
  function makeQuestion() {
    const ops = ['+', '−', '×'];
    const op = ops[Math.floor(Math.random() * ops.length)];
    let a, b, ans;
    if (op === '+') { a = 5 + Math.floor(Math.random() * 45); b = 5 + Math.floor(Math.random() * 45); ans = a + b; }
    else if (op === '−') { a = 15 + Math.floor(Math.random() * 60); b = 2 + Math.floor(Math.random() * (a - 3)); ans = a - b; }
    else { a = 2 + Math.floor(Math.random() * 12); b = 2 + Math.floor(Math.random() * 9); ans = a * b; }
    const opts = new Set([ans]);
    while (opts.size < 4) {
      const delta = (Math.floor(Math.random() * 11) - 5) || 1;
      const v = ans + delta;
      if (v >= 0) opts.add(v);
    }
    return { text: `${a} ${op} ${b}`, ans, options: [...opts].sort(() => Math.random() - 0.5) };
  }
  function startQuiz() {
    stopTimers();
    Object.assign(quiz, { index: 0, correct: 0, time: 60, answered: false, choice: null, finished: false });
    quiz.q = makeQuestion();
    quiz.options = quiz.q.options;
    quiz.interval = setInterval(() => {
      quiz.time--;
      const t = document.getElementById('quiz-time');
      if (t) t.textContent = quiz.time + ' s';
      if (quiz.time <= 0) finishQuiz();
    }, 1000);
    render();
  }
  function finishQuiz() {
    stopTimers();
    quiz.finished = true;
    if (quiz.correct > (state.scores.math || 0)) {
      state.scores.math = quiz.correct;
      save('scores', state.scores);
    }
    renderGame();
  }
  function answerQuiz(v) {
    if (quiz.answered || quiz.finished) return;
    quiz.answered = true;
    quiz.choice = v;
    if (v === quiz.q.ans) { quiz.correct++; haptic('success'); }
    else haptic('medium');
    renderGame();
    quiz.nextTimer = setTimeout(() => {
      quiz.index++;
      if (quiz.index >= quiz.total || quiz.time <= 0) finishQuiz();
      else {
        quiz.q = makeQuestion();
        quiz.options = quiz.q.options;
        quiz.answered = false;
        quiz.choice = null;
        renderGame();
      }
    }, 600);
  }
  function renderQuiz() {
    if (quiz.finished) {
      const medal = quiz.correct >= 8 ? '🏆' : quiz.correct >= 5 ? '🌟' : '💪';
      return `<div class="game-panel">
        <div style="font-size:56px">${medal}</div>
        <div style="font-size:24px;font-weight:700">${quiz.correct} / ${quiz.total}</div>
        <div style="color:var(--hint);margin:6px 0 18px">To‘g‘ri javoblar · Rekord: ${state.scores.math || 0}</div>
        <button class="btn" data-action="restart-game">Yana o‘ynash</button>
      </div>`;
    }
    return `
      <div class="game-panel">
        <div class="game-hud"><span>Savol: <b>${quiz.index + 1}/${quiz.total}</b></span><span>To‘g‘ri: <b>${quiz.correct}</b></span><span id="quiz-time">${quiz.time} s</span></div>
        <div class="progress"><div style="width:${(quiz.index / quiz.total) * 100}%"></div></div>
        <div class="quiz-q">${esc(quiz.q.text)} = ?</div>
        <div class="quiz-sub">To‘g‘ri javobni tanlang</div>
        <div class="quiz-opts">
          ${quiz.options.map(v => {
            let cls = '';
            if (quiz.answered) {
              if (v === quiz.q.ans) cls = 'correct';
              else if (v === quiz.choice) cls = 'wrong';
            }
            return `<button class="quiz-opt ${cls}" data-action="quiz-answer" data-v="${v}" ${quiz.answered ? 'disabled' : ''}>${v}</button>`;
          }).join('')}
        </div>
      </div>`;
  }

  /* ---------- Game: Guess number ---------- */
  const guess = { target: 0, tries: 7, hint: '1 dan 100 gacha sonni taxmin qiling', done: false };
  function startGuess() {
    guess.target = 1 + Math.floor(Math.random() * 100);
    guess.tries = 7;
    guess.hint = '1 dan 100 gacha sonni taxmin qiling';
    guess.done = false;
    render();
  }
  function checkGuess() {
    if (guess.done) return;
    const input = document.getElementById('guess-input');
    const n = parseInt(input?.value, 10);
    if (isNaN(n) || n < 1 || n > 100) { notify('1 dan 100 gacha son kiriting'); return; }
    guess.tries--;
    if (n === guess.target) {
      guess.done = true;
      const score = guess.tries * 10 + 20;
      haptic('success');
      if (score > (state.scores.guess || 0)) {
        state.scores.guess = score;
        save('scores', state.scores);
        notify('🏆 Yangi rekord: ' + score + ' ochko!');
      } else notify('🎉 Topdingiz! +' + score + ' ochko');
      guess.hint = `To‘g‘ri! Yashiringan son: ${guess.target}`;
    } else if (guess.tries <= 0) {
      guess.done = true;
      guess.hint = `Afsus, son ${guess.target} edi.`;
      haptic('medium');
    } else {
      guess.hint = n < guess.target ? `${n} dan kattaroq son ↑` : `${n} dan kichikroq son ↓`;
      haptic();
    }
    renderGame();
  }
  function renderGuess() {
    const dots = Array.from({ length: 7 }, (_, i) =>
      `<span style="width:8px;height:8px;border-radius:50%;display:inline-block;background:${i < guess.tries ? 'var(--accent)' : 'var(--border)'}"></span>`).join('');
    return `
      <div class="game-panel">
        <div class="game-hud"><span>Qolgan urinish: <b>${guess.tries}</b></span><span>Rekord: <b>${state.scores.guess || '—'}</b></span></div>
        <div style="display:flex;gap:6px;justify-content:center;margin-bottom:8px">${dots}</div>
        <div class="guess-display">${guess.done ? (guess.hint.includes('To‘g‘ri') ? '🎉' : '😔') : '?'}</div>
        <div class="guess-hint">${esc(guess.hint)}</div>
        ${guess.done ? `<button class="btn" data-action="restart-game">Yana o‘ynash</button>` : `
          <div class="guess-range">
            <input id="guess-input" type="number" min="1" max="100" inputmode="numeric" placeholder="Soningizni kiriting" autocomplete="off">
            <button class="btn small" style="min-width:100px" data-action="guess-check">Tekshirish</button>
          </div>`}
      </div>`;
  }

  function renderGame() {
    const id = state.sub?.id;
    if (id === 'memory') setView(renderMemory());
    else if (id === 'math') setView(renderQuiz());
    else if (id === 'guess') setView(renderGuess());
  }

  /* ---------- Recipes ---------- */
  const LEVELS = ['Barchasi', 'Oson', 'O‘rtacha', 'Murakkab'];
  const CATEGORIES = ['Barchasi', 'O‘zbekcha', 'Sho‘rva', 'Asosiy', 'Salat', 'Non mahsuloti', 'Desert', 'xalqaro'];
  function getLocalRecipes() {
    const q = state.query.trim().toLowerCase();
    return LOCAL_RECIPES.filter(r => {
      if (state.favOnly && !state.favorites.includes(r.id)) return false;
      if (state.category === 'O‘zbekcha') { /* all local */ }
      else if (state.category !== 'Barchasi' && r.category !== state.category) return false;
      if (state.level !== 'Barchasi' && r.level !== state.level) return false;
      if (q && !(r.title.toLowerCase().includes(q) || r.desc.toLowerCase().includes(q) || r.ingredients.join(' ').toLowerCase().includes(q))) return false;
      return true;
    });
  }
  function getApiRecipes() {
    const q = state.query.trim().toLowerCase();
    return state.apiResults.filter(r => !q || r.title.toLowerCase().includes(q) || r.desc.toLowerCase().includes(q));
  }
  function recipeCard(r) {
    const fav = state.favorites.includes(r.id);
    return `
      <div class="rcard tappable" data-action="open-recipe" data-id="${esc(r.id)}">
        <span class="rc-emoji">${esc(r.emoji || '🍽️')}</span>
        ${r.image ? `<img src="${esc(r.image)}" alt="" loading="lazy" onerror="this.remove()">` : ''}
        <div class="rc-shade"></div>
        <span class="rc-pill">${esc(r.category)}${r.id.startsWith('api-') ? ' 🌐' : ''}</span>
        <button class="rc-fav" data-action="fav" data-id="${esc(r.id)}" aria-label="Sevimli">${fav ? '❤️' : '🤍'}</button>
        <div class="rc-title">${esc(r.title)}</div>
      </div>`;
  }
  function renderRecipes() {
    const n = LOCAL_RECIPES.length;
    const dIdx = Math.floor(Date.now() / 86400000) % n;
    const daily = LOCAL_RECIPES[dIdx];
    setView(`
      <div class="feature tappable" data-action="open-recipe" data-id="${daily.id}">
        <img src="${esc(daily.image)}" alt="${esc(daily.title)}">
        <div class="f-top"><span class="f-pill"><i></i>Retsept</span><span class="f-count">${dIdx + 1}/${n}</span></div>
        <div class="f-content">
          <h2>${esc(daily.title)}</h2>
          <p>${esc(daily.desc)}</p>
          <span class="btn f-btn">Retseptni ko‘rish →</span>
          <div class="f-dots">
            ${Array.from({ length: n }, (_, i) => `<span class="dot ${i === dIdx ? 'active' : ''}"></span>`).join('')}
          </div>
        </div>
      </div>

      <div class="section-head">
        <div class="sh-row">
          <div>
            <div class="sh-label">Oshxonangiz uchun ilhom</div>
            <div class="sh-title">Bugun nima pishiramiz?</div>
          </div>
          <div class="sh-count" id="sh-count">${n} ta retsept</div>
        </div>
      </div>

      <div class="search-panel">
        <div class="search-wrap">
          ${ICONS.search}
          <input id="recipe-search" type="search" placeholder="Taom yoki masalliqlar qidiring..." value="${esc(state.query)}" autocomplete="off">
        </div>
        <div class="chips">
          ${CATEGORIES.map(c => `<button class="chip ${state.category === c ? 'active' : ''}" data-action="cat" data-cat="${esc(c)}">${c === 'xalqaro' ? '🌐 Xalqaro' : esc(c)}</button>`).join('')}
        </div>
        <div class="chips">
          ${LEVELS.map(l => `<button class="chip ${state.level === l ? 'active' : ''}" data-action="level" data-level="${esc(l)}">${l}</button>`).join('')}
        </div>
      </div>
      <div class="status-line" id="recipe-status"></div>
      <div class="recipe-grid" id="recipe-results"></div>
    `);
    renderRecipeResults();
  }
  function renderRecipeResults() {
    const results = document.getElementById('recipe-results');
    const status = document.getElementById('recipe-status');
    if (!results) return;
    const local = getLocalRecipes();
    const api = (state.category === 'xalqaro' || state.query.trim().length >= 2) ? getApiRecipes() : [];
    let items = [...local, ...api];
    if (state.level !== 'Barchasi') items = items.filter(r => r.level === state.level);

    const shc = document.getElementById('sh-count');
    if (shc) shc.textContent = items.length + ' ta retsept';

    if (status) {
      if (state.apiStatus === 'loading') status.textContent = '🌐 Xalqaro retseptlar qidirilmoqda...';
      else if (state.apiStatus === 'online') status.textContent = '🌐 TheMealDB ulandi · ' + items.length + ' ta retsept';
      else if (state.apiStatus === 'offline') status.textContent = '📦 Oflayn katalog · internet ulanishida xalqaro retseptlar ham qo‘shiladi';
      else status.textContent = `📦 ${items.length} ta retsept · sevimlilarni ❤️ bilan belgilang`;
    }
    if (!items.length) {
      results.innerHTML = state.apiStatus === 'offline'
        ? `<div class="empty"><span class="em">📡</span><p>Internet ulanmagani uchun xalqaro retseptlar yuklanmadi.<br>
             <button class="btn secondary small" style="margin-top:12px" data-action="cat" data-cat="O‘zbekcha">O‘zbekcha retseptlar →</button></p></div>`
        : `<div class="empty"><span class="em">🍽️</span><p>Hech narsa topilmadi.<br>Boshqa so‘z bilan qidirib ko‘ring.</p></div>`;
      return;
    }
    results.innerHTML = items.map(recipeCard).join('');
  }
  function findRecipe(id) {
    return LOCAL_RECIPES.find(r => r.id === id) || state.apiResults.find(r => r.id === id) ||
      Object.values(state.apiCache).flat().find(r => r.id === id);
  }
  function toggleFavorite(id) {
    haptic('medium');
    if (state.favorites.includes(id)) {
      state.favorites = state.favorites.filter(x => x !== id);
      notify('Sevimlilardan olib tashlandi');
    } else {
      state.favorites.push(id);
      notify('❤️ Sevimlilarga qo‘shildi');
    }
    save('favorites', state.favorites);
    render();
  }
  function renderRecipeDetail() {
    const r = findRecipe(state.sub.id);
    if (!r) { setView(`<div class="empty"><span class="em">😕</span><p>Retsept topilmadi</p></div>`); return; }
    const fav = state.favorites.includes(r.id);
    const hero = r.image
      ? `<img src="${esc(r.image)}" alt="" onerror="this.style.display='none';this.parentNode.textContent='🍽️'">`
      : esc(r.emoji);
    setView(`
      <div class="detail-hero" style="background:${r.color || 'var(--secondary-bg)'}">${hero}</div>
      <div style="display:flex;align-items:flex-start;gap:10px">
        <h2 class="detail-title" style="flex:1">${esc(r.title)}</h2>
        <button class="icon-btn" data-action="fav" data-id="${esc(r.id)}" style="${fav ? 'color:#ff3b30' : ''}">${fav ? '❤️' : '🤍'}</button>
      </div>
      <div class="detail-meta">
        <span>${esc(r.category)}</span>
        ${r.area ? `<span>🌍 ${esc(r.area)}</span>` : ''}
        ${r.time !== '—' ? `<span>⏱ ${r.time} daqiqa</span>` : ''}
        <span>📊 ${esc(r.level)}</span>
      </div>
      <p style="margin:0 0 16px;color:var(--hint);font-size:14px">${esc(r.desc)}</p>
      <div class="section-title">Masalliqlar</div>
      <div class="card">
        <ul class="ing-list">${r.ingredients.map(x => `<li><span>•</span><span>${esc(x)}</span></li>`).join('')}</ul>
      </div>
      <div class="section-title">Tayyorlash bosqichlari</div>
      <div class="card">
        <ol class="step-list">${r.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol>
      </div>
      ${r.externalUrl ? `<div class="btn-row"><a class="btn secondary" style="text-align:center;text-decoration:none;display:block" href="${esc(r.externalUrl)}" target="_blank" rel="noopener">Manbani ochish ↗</a></div>` : ''}
    `);
    if (tg) {
      try {
        tg.MainButton.setText(fav ? '❤️ Sevimlilardan olish' : '🤍 Sevimlilarga qo‘shish');
        tg.MainButton.show();
      } catch (_) {}
    }
  }

  /* ---------- Tools list ---------- */
  function renderTools() {
    setView(`
      <div class="section-head">
        <div class="sh-row">
          <div>
            <div class="sh-label">${TOOLS.length} ta bo‘lim</div>
            <div class="sh-title">Nima qilamiz?</div>
          </div>
        </div>
      </div>
      <div class="grid-2">
        ${TOOLS.map((t, i) => `
          <div class="game-card tappable" data-action="open-tool" data-id="${t.id}">
            <span class="num-badge">${i + 1}</span>
            <span class="gc-emoji">${t.emoji}</span>
            <div class="gc-text">
              <div class="gc-title">${esc(t.title)}</div>
              <div class="gc-desc">${esc(t.desc)}</div>
            </div>
          </div>`).join('')}
      </div>
      <div class="tip-card">🔒 Vazifalar va hisob-kitoblaringiz faqat ushbu qurilmada saqlanadi.</div>
    `);
  }

  /* ---------- Tool: Calculator ---------- */
  const calc = { expr: '', value: '0', fresh: true };
  function calcPress(k) {
    haptic();
    if (k === 'C') { calc.expr = ''; calc.value = '0'; calc.fresh = true; }
    else if (k === '⌫') {
      if (!calc.fresh && calc.value.length > 1) calc.value = calc.value.slice(0, -1);
      else { calc.value = '0'; calc.fresh = true; }
    } else if (k === '=') {
      const expr = (calc.expr || calc.value).replace(/[+\-*/%]+$/, '');
      if (!/^[0-9.+\-*/()%]+$/.test(expr)) { notify('Avval son kiriting'); return; }
      try {
        const res = Function('"use strict";return (' + expr + ')')();
        if (!isFinite(res)) throw new Error();
        calc.value = String(Math.round(res * 1e8) / 1e8);
        calc.expr = expr + ' =';
        calc.fresh = true;
      } catch (_) { notify('Hisoblash xatosi'); calc.value = '0'; calc.expr = ''; calc.fresh = true; }
    } else if (['+', '−', '×', '÷', '%'].includes(k)) {
      const op = { '−': '-', '×': '*', '÷': '/' }[k] || k;
      const cur = calc.expr || calc.value;
      calc.expr = /[+\-*/%]$/.test(cur) ? cur.slice(0, -1) + op : cur + op;
      calc.value = op;
      calc.fresh = false;
    } else if (k === '.') {
      if (calc.fresh || !calc.value.includes('.')) {
        calc.value = calc.fresh ? '0.' : calc.value + '.';
        calc.expr += calc.fresh ? '0.' : '.';
        calc.fresh = false;
      }
    } else {
      if (calc.fresh) { calc.value = k; calc.expr = calc.expr.endsWith(' =') ? '' : calc.expr + k; calc.fresh = false; }
      else { calc.value = calc.value === '0' ? k : calc.value + k; calc.expr += k; }
    }
    renderTool();
  }
  function renderCalc() {
    const keys = [
      ['C', 'secondary'], ['⌫', 'secondary'], ['%', 'op'], ['÷', 'op'],
      ['7', ''], ['8', ''], ['9', ''], ['×', 'op'],
      ['4', ''], ['5', ''], ['6', ''], ['−', 'op'],
      ['1', ''], ['2', ''], ['3', ''], ['+', 'op'],
      ['0', ''], ['.', ''], ['=', 'eq']
    ];
    return `
      <div class="calc-display"><div><span class="expr">${esc(calc.expr)}</span>${esc(calc.value)}</div></div>
      <div class="calc-keys">
        ${keys.map(([k, cls]) => `<button class="calc-key ${cls}" data-action="calc" data-k="${k}">${k}</button>`).join('')}
      </div>`;
  }

  /* ---------- Tool: Currency ---------- */
  const cur = { amount: '1000000', from: 'UZS', to: 'USD' };
  const fmtNum = (n) => n.toLocaleString('uz-UZ', { maximumFractionDigits: n < 1 ? 4 : 2 });
  function currencyResultHtml() {
    const amt = parseFloat(cur.amount) || 0;
    const out = convert(amt, cur.from, cur.to);
    return `<div class="result-box">
        <div class="big">${fmtNum(out)} ${cur.to}</div>
        <div class="small">${fmtNum(amt)} ${cur.from} ≈ ${fmtNum(out)} ${cur.to}</div>
      </div>`;
  }
  function renderCurrency() {
    const codes = Object.keys(CURRENCY_NAMES);
    const opts = (sel) => codes.map(c => `<option value="${c}" ${sel === c ? 'selected' : ''}>${c} — ${CURRENCY_NAMES[c]}</option>`).join('');
    return `
      <div class="field">
        <label>Summa</label>
        <input id="cur-amount" type="number" inputmode="decimal" value="${esc(cur.amount)}" min="0">
      </div>
      <div class="field-row">
        <div class="field"><label>Dan</label><select id="cur-from">${opts(cur.from)}</select></div>
        <div class="field"><label>Ga</label><select id="cur-to">${opts(cur.to)}</select></div>
      </div>
      <button class="btn secondary small" data-action="cur-swap" style="width:100%;margin-bottom:4px">⇅ Valyutalarni almashtirish</button>
      <div id="cur-result">${currencyResultHtml()}</div>
      <div style="font-size:12px;color:var(--hint);text-align:center;margin-top:12px">
        ${state.ratesLive ? '🌐 Joriy kurslar (open.er-api.com)' : '📦 Taxminiy kurslar (oflayn rejim)'}<br>
        Kurslar faqat ma’lumot uchun, bank kursidan farq qilishi mumkin.
      </div>`;
  }

  /* ---------- Tool: Todo ---------- */
  function renderTodo() {
    const done = state.todos.filter(t => t.done).length;
    const pct = state.todos.length ? Math.round(done / state.todos.length * 100) : 0;
    return `
      <div class="todo-input-row">
        <input id="todo-input" type="text" placeholder="Yangi vazifa yozing..." maxlength="120">
        <button class="btn small" style="min-width:64px" data-action="todo-add">Qo‘shish</button>
      </div>
      <div style="font-size:12px;color:var(--hint);display:flex;justify-content:space-between">
        <span>Bajarilgan: ${done}/${state.todos.length}</span><span>${pct}%</span>
      </div>
      <div class="progress"><div style="width:${pct}%"></div></div>
      ${state.todos.length ? `<div class="card" style="margin-top:12px">
        ${state.todos.map(t => `
          <div class="todo-item">
            <button class="todo-check ${t.done ? 'done' : ''}" data-action="todo-toggle" data-id="${esc(t.id)}">${t.done ? '✓' : ''}</button>
            <span class="todo-text ${t.done ? 'done' : ''}">${esc(t.text)}</span>
            <button class="todo-del" data-action="todo-del" data-id="${esc(t.id)}" aria-label="O‘chirish">✕</button>
          </div>`).join('')}
      </div>` : `<div class="empty"><span class="em">📝</span><p>Hozircha vazifalar yo‘q.<br>Birinchi vazifani qo‘shing!</p></div>`}
      ${done ? `<button class="btn secondary" style="margin-top:12px" data-action="todo-clear">Bajarilganlarni tozalash</button>` : ''}`;
  }

  /* ---------- Tool: BMI ---------- */
  const bmi = { height: '170', weight: '70' };
  function bmiResultHtml() {
    const h = parseFloat(bmi.height) / 100;
    const w = parseFloat(bmi.weight);
    if (!(h > 0 && w > 0)) return '';
    const val = w / (h * h);
    let label, color, tip;
    if (val < 18.5) { label = 'Kam vazn'; color = '#2481cc'; tip = 'Muvozanatli ovqatlanish va yetarli kaloriya qabul qilish muhim.'; }
    else if (val < 25) { label = 'Normal vazn'; color = '#34c759'; tip = 'Ajoyib! Sog‘lom turmush tarzini davom ettiring.'; }
    else if (val < 30) { label = 'Ortiqcha vazn'; color = '#ff9500'; tip = 'Faol harakat va muvozanatli ratsion tavsiya etiladi.'; }
    else { label = 'Semizlik'; color = '#ff3b30'; tip = 'Shifokor bilan maslahatlashish foydali bo‘ladi.'; }
    return `<div class="result-box">
        <div class="big" style="color:${color}">${val.toFixed(1)}</div>
        <div style="font-weight:600;margin-top:4px">${label}</div>
        <div class="small" style="margin-top:6px">${tip}</div>
      </div>`;
  }
  function renderBmi() {
    return `
      <div class="field-row">
        <div class="field"><label>Bo‘y (sm)</label><input id="bmi-h" type="number" inputmode="decimal" value="${esc(bmi.height)}" min="50" max="250"></div>
        <div class="field"><label>Vazn (kg)</label><input id="bmi-w" type="number" inputmode="decimal" value="${esc(bmi.weight)}" min="10" max="300"></div>
      </div>
      <div id="bmi-result">${bmiResultHtml()}</div>
      <div style="font-size:12px;color:var(--hint);margin-top:14px;line-height:1.6">
        BMI = vazn (kg) ÷ bo‘y² (m)<br>
        <b>18,5 – 24,9</b> — normal ko‘rsatkich. Bu ko‘rsatkich faqat ma’lumot uchun, tibbiy maslahat emas.
      </div>`;
  }

  function renderTool() {
    const id = state.sub?.id;
    if (id === 'calc') setView(renderCalc());
    else if (id === 'currency') setView(renderCurrency());
    else if (id === 'todo') setView(renderTodo());
    else if (id === 'bmi') setView(renderBmi());
  }

  function updateCurResult() {
    const el = document.getElementById('cur-result');
    if (el) el.innerHTML = currencyResultHtml();
  }
  function updateBmiResult() {
    const el = document.getElementById('bmi-result');
    if (el) el.innerHTML = bmiResultHtml();
  }

  /* ---------- Events ---------- */
  document.getElementById('app').addEventListener('click', (e) => {
    const el = e.target.closest('[data-action]');
    if (!el) return;
    const a = el.dataset.action;
    const id = el.dataset.id;
    if (a === 'fav') { e.stopPropagation(); toggleFavorite(id); return; }
    haptic();
    switch (a) {
      case 'tab': switchTab(el.dataset.tab); break;
      case 'back': goBack(); break;
      case 'open-game': openGame(id); break;
      case 'edit-name': editName(); break;
      case 'open-recipe': navigate('recipes', { kind: 'recipe', id }); break;
      case 'open-tool':
        if (id === 'currency') refreshRates();
        navigate('tools', { kind: 'tool', id });
        break;
      case 'restart-game':
        if (state.sub?.id === 'memory') startMemory();
        else if (state.sub?.id === 'math') startQuiz();
        else startGuess();
        break;
      case 'mem-flip': flipMemory(parseInt(el.dataset.i, 10)); break;
      case 'quiz-answer': answerQuiz(parseInt(el.dataset.v, 10)); break;
      case 'guess-check': checkGuess(); break;
      case 'cat':
        state.category = el.dataset.cat;
        loadApiIfNeeded();
        renderRecipes();
        break;
      case 'level':
        state.level = el.dataset.level;
        renderRecipes();
        break;
      case 'toggle-fav-only': state.favOnly = !state.favOnly; render(); break;
      case 'calc': calcPress(el.dataset.k); break;
      case 'cur-swap':
        [cur.from, cur.to] = [cur.to, cur.from];
        renderTool();
        break;
      case 'todo-add': addTodo(); break;
      case 'todo-toggle': toggleTodo(el.dataset.id); break;
      case 'todo-del':
        state.todos = state.todos.filter(t => t.id !== el.dataset.id);
        save('todos', state.todos);
        renderTool();
        break;
      case 'todo-clear':
        state.todos = state.todos.filter(t => !t.done);
        save('todos', state.todos);
        renderTool();
        break;
    }
  });

  function addTodo() {
    const input = document.getElementById('todo-input');
    const text = (input?.value || '').trim();
    if (!text) { notify('Vazifani yozing'); return; }
    state.todos.unshift({ id: String(Date.now()) + Math.random().toString(16).slice(2, 6), text, done: false });
    save('todos', state.todos);
    haptic('medium');
    renderTool();
  }
  function toggleTodo(id) {
    const t = state.todos.find(x => x.id === id);
    if (t) { t.done = !t.done; save('todos', state.todos); haptic(); renderTool(); }
  }

  let searchDebounce = null;
  document.getElementById('app').addEventListener('input', (e) => {
    const t = e.target;
    if (t.id === 'recipe-search') {
      state.query = t.value;
      clearTimeout(searchDebounce);
      searchDebounce = setTimeout(() => { loadApiIfNeeded(); renderRecipeResults(); }, 300);
      renderRecipeResults();
    } else if (t.id === 'cur-amount') { cur.amount = t.value; updateCurResult(); }
    else if (t.id === 'cur-from') { cur.from = t.value; updateCurResult(); }
    else if (t.id === 'cur-to') { cur.to = t.value; updateCurResult(); }
    else if (t.id === 'bmi-h') { bmi.height = t.value; updateBmiResult(); }
    else if (t.id === 'bmi-w') { bmi.weight = t.value; updateBmiResult(); }
  });

  document.getElementById('app').addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    if (e.target.id === 'todo-input') { e.preventDefault(); addTodo(); }
    if (e.target.id === 'guess-input') { e.preventDefault(); checkGuess(); }
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && state.history.length) goBack();
  });

  render();
})();
