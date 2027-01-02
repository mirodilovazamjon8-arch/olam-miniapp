/* =====================================================================
   ONE | SUPER APP — "Tillar" (Duolingo uslubidagi o'yinli o'rganish,
   lekin dizayn, personaj va matnlar — o'zimizniki).

   Bo'limlar:
     1. Yordamchi funksiyalar          8. Yutuqlar
     2. Telegram + mavzu               9. Reyting
     3. Holat (progress)              10. Ovoz: TTS + mikrofon
     4. Ma'lumot (JSON)               11. Router va navbat
     5. Sana va seriya                12. Ekranlar
     6. Progress va qulf              13. Dars dvijoki
     7. Takrorlash (SRS)              14. Ishga tushirish
   ===================================================================== */
(function () {
  'use strict';

  /* ===================================================================
     1. YORDAMCHI FUNKSIYALAR
     =================================================================== */
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.prototype.slice.call((r || document).querySelectorAll(s));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));

  /* "**qalin**" va "*kursiv*" belgilarini HTML ga aylantiradi */
  function md(s) {
    return esc(s)
      .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>')
      .replace(/(^|[\s(])\*([^*]+)\*/g, '$1<i>$2</i>')
      .replace(/\n/g, '<br>');
  }

  /* Javoblarni solishtirish uchun matnni normallashtirish */
  function norm(s) {
    var t = String(s == null ? '' : s);
    /* Turkcha/ruscha harflar: birlashtiruvchi belgilarni olib tashlaymiz,
       İ/i/ı va ş/ç/ğ/ö/ü/й/ё kabi harflar bir xil hisoblanadi */
    if (t.normalize) t = t.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    return t
      .replace(/[ıİ]/g, 'i')
      .replace(/[’‘`´]/g, "'")
      .replace(/[.!?,;:"«»()\[\]…]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase();
  }

  function shuffle(a) {
    const r = a.slice();
    for (let i = r.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = r[i]; r[i] = r[j]; r[j] = t;
    }
    return r;
  }
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const pct = (v) => Math.round(v * 100) + '%';

  /* So'zlar to'plami orasidagi o'xshashlik (talaffuzni baholash uchun) */
  function similar(a, b) {
    const A = norm(a).split(' ').filter(Boolean);
    const B = norm(b).split(' ').filter(Boolean);
    if (!A.length || !B.length) return 0;
    const pool = B.slice();
    let hit = 0;
    A.forEach((w) => {
      const i = pool.indexOf(w);
      if (i >= 0) { hit++; pool.splice(i, 1); }
    });
    return (2 * hit) / (A.length + B.length);
  }

  /* ===================================================================
     2. TELEGRAM + MAVZU
     =================================================================== */
  const tg = (window.Telegram && window.Telegram.WebApp) ? window.Telegram.WebApp : null;
  const inTg = !!(tg && tg.platform && tg.platform !== 'unknown');

  function applyTheme() {
    const prefersDark = !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
    const dark = inTg ? tg.colorScheme === 'dark' : prefersDark;
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
    const meta = $('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', dark ? '#171009' : '#FFF6E7');
  }

  function haptic(kind) {
    if (!inTg || !tg.HapticFeedback) return;
    try {
      if (kind === 'ok') tg.HapticFeedback.notificationOccurred('success');
      else if (kind === 'bad') tg.HapticFeedback.notificationOccurred('error');
      else tg.HapticFeedback.impactOccurred('light');
    } catch (e) { /* jim */ }
  }

  /* ===================================================================
     3. HOLAT
     =================================================================== */
  const LS_KEY = 'one_tillar_v1';

  function defaultState() {
    return {
      v: 1,
      name: '',
      created: Date.now(),
      xp: 0,
      days: {},
      streak: { count: 0, last: '' },
      lessons: {},
      mistakes: {},
      stats: { correct: 0, wrong: 0, listenCorrect: 0, speakCorrect: 0, reviewCorrect: 0 },
      ach: {},
      lastCourse: 'en',
      lastLevel: 'a1',
      settings: { sound: true }
    };
  }

  let S = defaultState();

  function loadState() {
    try {
      const raw = localStorage.getItem(LS_KEY);
      if (!raw) return;
      const d = JSON.parse(raw);
      if (!d || typeof d !== 'object') return;
      S = Object.assign(defaultState(), d);
      S.streak = Object.assign({ count: 0, last: '' }, d.streak || {});
      S.stats = Object.assign(defaultState().stats, d.stats || {});
      S.settings = Object.assign({ sound: true }, d.settings || {});
      S.lessons = d.lessons || {};
      S.mistakes = d.mistakes || {};
      S.ach = d.ach || {};
      S.days = d.days || {};
    } catch (e) { S = defaultState(); }
  }

  let saveTimer = 0;
  function save(now) {
    if (now) { try { localStorage.setItem(LS_KEY, JSON.stringify(S)); } catch (e) {} return; }
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      try { localStorage.setItem(LS_KEY, JSON.stringify(S)); } catch (e) {}
    }, 160);
  }

  /* ===================================================================
     4. MA'LUMOT (JSON fayllar)
     =================================================================== */
  let COURSES = null;
  const LESSONS = {};
  const EX_INDEX = {};

  function getJson(url, ms) {
    return new Promise((resolve, reject) => {
      if (!window.fetch) { reject(new Error('fetch yo\'q')); return; }
      const ctrl = window.AbortController ? new AbortController() : null;
      const timer = ctrl ? setTimeout(() => ctrl.abort(), ms || 2500) : null;
      fetch(url, { cache: 'no-store', signal: ctrl ? ctrl.signal : undefined })
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
        .then((j) => { if (timer) clearTimeout(timer); resolve(j); })
        .catch((e) => { if (timer) clearTimeout(timer); reject(e); });
    });
  }

  function collectLessonIds(courses) {
    const ids = [];
    (courses.courses || []).forEach((c) => {
      (c.levels || []).forEach((l) => {
        (l.sections || []).forEach((s) => {
          (s.lessons || []).forEach((id) => ids.push(id));
          if (s.test) ids.push(s.test);
        });
      });
    });
    return ids;
  }

  async function loadData() {
    const B = window.__TILLAR_BUNDLE__ || null;
    let courses = null;
    try { courses = await getJson('data/courses.json'); }
    catch (e) { courses = (B && B.courses) || null; }
    if (!courses) throw new Error('courses.json yuklanmadi');
    COURSES = courses;

    const ids = collectLessonIds(courses);
    const put = (id, d) => {
      if (!d || !d.id) return;
      LESSONS[id] = d;
      (d.exercises || []).forEach((ex) => { EX_INDEX[ex.id] = { lessonId: id, ex: ex }; });
    };

    /* 1) Bundle bor bo'lsa — hamma dars bitta fayldan olinadi (tez ishga tushadi) */
    if (B && B.lessons) ids.forEach((id) => put(id, B.lessons[id]));

    /* 2) Bundle'da yo'q darslar alohida JSON fayllardan olinadi */
    for (const id of ids) {
      if (LESSONS[id]) continue;
      let d = null;
      try { d = await getJson('data/lessons/' + id + '.json'); } catch (e) { d = null; }
      put(id, d);
    }
    if (!Object.keys(LESSONS).length) throw new Error('Darslar topilmadi');
  }

  const courseById = (id) => (COURSES.courses || []).filter((c) => c.id === id)[0] || null;
  function levelById(courseId, levelId) {
    const c = courseById(courseId);
    if (!c) return null;
    return (c.levels || []).filter((l) => l.id === levelId)[0] || null;
  }

  /* ===================================================================
     5. SANA VA SERIYA
     =================================================================== */
  function dayKey(d) {
    const x = d ? new Date(d) : new Date();
    return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0');
  }
  const DAY = 86400000;
  const yesterdayKey = () => dayKey(Date.now() - DAY);

  function liveStreak() {
    if (!S.streak.count) return 0;
    if (S.streak.last === dayKey() || S.streak.last === yesterdayKey()) return S.streak.count;
    return 0;
  }

  function touchStreak() {
    const today = dayKey();
    if (S.streak.last === today) return { changed: false, count: S.streak.count };
    S.streak.count = (S.streak.last === yesterdayKey()) ? S.streak.count + 1 : 1;
    S.streak.last = today;
    return { changed: true, count: S.streak.count };
  }

  function addXp(n) {
    if (!n) return;
    S.xp += n;
    const k = dayKey();
    S.days[k] = (S.days[k] || 0) + n;
    submitRank();
  }

  function weeklyXp() {
    const now = new Date();
    const wd = (now.getDay() + 6) % 7; /* dushanba = 0 */
    let total = 0;
    for (let i = 0; i <= wd; i++) {
      const k = dayKey(Date.now() - i * DAY);
      total += S.days[k] || 0;
    }
    return total;
  }

  /* ===================================================================
     6. PROGRESS VA QULF
     =================================================================== */
  function lessonRec(id) { return S.lessons[id] || null; }

  function isPassed(id) {
    const r = S.lessons[id];
    const d = LESSONS[id];
    if (!r || !r.done || !d) return false;
    return (r.best || 0) >= (d.passRate || 0.7);
  }

  /* Daraja bo'yicha barcha tugunlar ketma-ketligi */
  function nodesOf(courseId, levelId) {
    const lvl = levelById(courseId, levelId);
    if (!lvl) return [];
    const out = [];
    (lvl.sections || []).forEach((sec) => {
      (sec.lessons || []).forEach((id) => {
        out.push({ id: id, kind: 'lesson', section: sec.id, title: (LESSONS[id] && LESSONS[id].title) || id });
      });
      if (sec.test) {
        out.push({ id: sec.test, kind: 'test', section: sec.id, title: (LESSONS[sec.test] && LESSONS[sec.test].title) || sec.test });
      }
    });
    return out;
  }

  function nextNodeAfter(id) {
    const nodes = nodesOf(S.lastCourse, S.lastLevel);
    const i = nodes.map((n) => n.id).indexOf(id);
    if (i < 0 || i + 1 >= nodes.length) return null;
    const un = unlockedMap(S.lastCourse, S.lastLevel);
    return un[nodes[i + 1].id] ? nodes[i + 1].id : null;
  }

  function unlockedMap(courseId, levelId) {
    const nodes = nodesOf(courseId, levelId);
    const map = {};
    nodes.forEach((n, i) => {
      map[n.id] = i === 0 ? true : isPassed(nodes[i - 1].id);
    });
    return map;
  }

  function levelStats(courseId, levelId) {
    const nodes = nodesOf(courseId, levelId);
    const done = nodes.filter((n) => isPassed(n.id)).length;
    return { total: nodes.length, done: done };
  }

  function courseStats(courseId) {
    const c = courseById(courseId);
    if (!c) return { total: 0, done: 0 };
    let total = 0, done = 0;
    (c.levels || []).forEach((l) => {
      const s = levelStats(courseId, l.id);
      total += s.total; done += s.done;
    });
    return { total: total, done: done };
  }

  function passedLessonCount() {
    return Object.keys(S.lessons).filter((id) => isPassed(id)).length;
  }
  function passedTestCount() {
    return Object.keys(S.lessons).filter((id) => isPassed(id) && LESSONS[id] && LESSONS[id].kind === 'test').length;
  }

  /* ===================================================================
     7. TAKRORLASH (interval bilan qaytarish)
     =================================================================== */
  const REVIEW_STEPS = [0, 2 * 60000, DAY, 3 * DAY, 7 * DAY, 16 * DAY];

  /* dars id'sidan kursni ajratamiz: "tr-a1-03" -> "tr" */
  function courseOfLesson(lessonId) {
    if (!lessonId) return '';
    const s = String(lessonId);
    const i = s.indexOf('-');
    return i > 0 ? s.slice(0, i) : s;
  }

  function addMistake(exId, lessonId) {
    if (!exId) return;
    const cur = S.mistakes[exId];
    if (cur) {
      cur.level = 0;
      cur.lapses = (cur.lapses || 0) + 1;
      cur.due = Date.now() + REVIEW_STEPS[1];
      cur.lastAt = Date.now();
    } else {
      S.mistakes[exId] = {
        lessonId: lessonId, level: 0, reps: 0, lapses: 1,
        due: Date.now() + REVIEW_STEPS[1], lastAt: Date.now()
      };
    }
  }

  function reviewCorrect(exId) {
    const cur = S.mistakes[exId];
    if (!cur) return;
    cur.level = clamp((cur.level || 0) + 1, 0, REVIEW_STEPS.length - 1);
    cur.reps = (cur.reps || 0) + 1;
    cur.due = Date.now() + REVIEW_STEPS[cur.level];
    cur.lastAt = Date.now();
  }

  /* muddati kelmagan bo'lsa ham, yaqinda xato qilinganlar */
  function recentMistakes(limit, excludeLesson, courseId) {
    return Object.keys(S.mistakes)
      .filter((id) => EX_INDEX[id])
      .filter((id) => S.mistakes[id].lessonId !== excludeLesson)
      .filter((id) => !courseId || courseOfLesson(EX_INDEX[id].lessonId) === courseId)
      .map((id) => ({ exId: id, lessonId: EX_INDEX[id].lessonId, ex: EX_INDEX[id].ex, lastAt: S.mistakes[id].lastAt || 0 }))
      .sort((a, b) => b.lastAt - a.lastAt)
      .slice(0, limit || 2);
  }

  function dueReviewList(courseId) {
    const now = Date.now();
    return Object.keys(S.mistakes)
      .filter((id) => EX_INDEX[id])
      .filter((id) => (S.mistakes[id].due || 0) <= now)
      .filter((id) => !courseId || courseOfLesson(EX_INDEX[id].lessonId) === courseId)
      .map((id) => ({
        exId: id,
        lessonId: EX_INDEX[id].lessonId,
        ex: EX_INDEX[id].ex,
        lvl: S.mistakes[id].level || 0,
        due: S.mistakes[id].due || 0
      }))
      .sort((a, b) => a.due - b.due);
  }

  const allMistakes = () => Object.keys(S.mistakes).filter((id) => EX_INDEX[id]).length;

  /* ===================================================================
     8. YUTUQLAR
     =================================================================== */
  const ACHIEVEMENTS = [
    { id: 'first', em: '🌱', title: 'Birinchi qadam', desc: 'Birinchi darsni yakunlang', ok: () => passedLessonCount() >= 1 },
    { id: 'five', em: '📚', title: 'Besh dars', desc: '5 ta darsni o\'zlashtiring', ok: () => passedLessonCount() >= 5 },
    { id: 'perfect', em: '💯', title: 'Mukammal', desc: 'Bir darsda 100% natija', ok: () => Object.keys(S.lessons).some((id) => (S.lessons[id].best || 0) >= 1) },
    { id: 'test1', em: '🏅', title: 'Test ustasi', desc: 'Bo\'lim testidan 90%+ oling', ok: () => Object.keys(S.lessons).some((id) => LESSONS[id] && LESSONS[id].kind === 'test' && isPassed(id) && (S.lessons[id].best || 0) >= 0.9) },
    { id: 'xp100', em: '⚡', title: '100 XP', desc: '100 XP to\'plang', ok: () => S.xp >= 100 },
    { id: 'xp500', em: '🚀', title: '500 XP', desc: '500 XP to\'plang', ok: () => S.xp >= 500 },
    { id: 'streak3', em: '🔥', title: '3 kunlik seriya', desc: '3 kun ketma-ket o\'qing', ok: () => S.streak.count >= 3 },
    { id: 'streak7', em: '🏆', title: '7 kunlik seriya', desc: '7 kun ketma-ket o\'qing', ok: () => S.streak.count >= 7 },
    { id: 'review10', em: '🔁', title: 'Takrorlash shogirdi', desc: '10 ta takrorlash savoli to\'g\'ri', ok: () => (S.stats.reviewCorrect || 0) >= 10 },
    { id: 'ear', em: '🎧', title: 'Yaxshi quloq', desc: '5 ta tinglash mashqi to\'g\'ri', ok: () => (S.stats.listenCorrect || 0) >= 5 },
    { id: 'voice', em: '🎤', title: 'Dadil ovoz', desc: '3 ta talaffuz mashqi', ok: () => (S.stats.speakCorrect || 0) >= 3 },
    { id: 'a1', em: '⭐', title: 'A1 tamom', desc: 'A1 darajasidagi barcha testlardan o\'ting', ok: () => {
      const lvl = levelById('en', 'a1');
      if (!lvl) return false;
      const tests = [];
      (lvl.sections || []).forEach((s) => { if (s.test) tests.push(s.test); });
      return tests.length > 0 && tests.every((t) => isPassed(t));
    } }
  ];

  function checkAchievements() {
    const newly = [];
    ACHIEVEMENTS.forEach((a) => {
      if (S.ach[a.id]) return;
      let done = false;
      try { done = !!a.ok(); } catch (e) { done = false; }
      if (done) { S.ach[a.id] = Date.now(); newly.push(a); }
    });
    if (newly.length) save();
    return newly;
  }

  /* ===================================================================
     9. REYTING — REAL (server: /api/rank, demo ishtirokchilar yo'q)
     =================================================================== */
  const RANK_CACHE = { at: 0, data: null };

  function initDataStr() {
    try {
      if (window.ONE_TG && window.ONE_TG.initData) return window.ONE_TG.initData;
      if (inTg && tg && tg.initData) return tg.initData;
    } catch (e) {}
    return '';
  }

  async function rankApi(payload) {
    const r = await fetch('/api/rank', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(Object.assign({ initData: initDataStr() }, payload))
    });
    const j = await r.json().catch(() => null);
    if (!r.ok || !j || !j.ok) throw new Error((j && j.error) || 'Reyting yuklanmadi');
    return j;
  }

  let rankTimer = null;
  function submitRank() {
    if (!initDataStr()) return;
    clearTimeout(rankTimer);
    rankTimer = setTimeout(async () => {
      try {
        const j = await rankApi({ action: 'submit', xp: weeklyXp() });
        RANK_CACHE.at = Date.now();
        RANK_CACHE.data = j;
      } catch (e) { /* jim */ }
    }, 1200);
  }

  /* ===================================================================
     10. OVOZ: TTS VA MIKROFON
     =================================================================== */
  const synth = ('speechSynthesis' in window) ? window.speechSynthesis : null;
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition || null;
  let voices = [];

  function loadVoices() {
    if (!synth) return;
    try { voices = synth.getVoices() || []; } catch (e) { voices = []; }
  }
  if (synth) {
    loadVoices();
    synth.onvoiceschanged = loadVoices;
  }
  const canTts = () => !!synth;

  function courseLang() {
    const c = S.lastCourse || R.course || 'en';
    return c === 'ru' ? 'ru-RU' : c === 'tr' ? 'tr-TR' : 'en-US';
  }

  /* Kurs tilining o'zbekcha nomi (mashq izohlarida ishlatiladi) */
  function courseNameUz() {
    const c = S.lastCourse || R.course || 'en';
    return c === 'ru' ? 'Ruschada' : c === 'tr' ? 'Turkchada' : 'Inglizcha';
  }

  function speak(text, lang) {
    if (!synth || !text) return false;
    try {
      synth.cancel();
      const u = new SpeechSynthesisUtterance(String(text));
      const code = lang || courseLang();
      u.lang = code;
      u.rate = 0.88;
      u.pitch = 1;
      const base = code.slice(0, 2).toLowerCase();
      const v = voices.filter((x) => x.lang && x.lang.toLowerCase().indexOf(base) === 0)[0];
      if (v) u.voice = v;
      synth.speak(u);
      return true;
    } catch (e) { return false; }
  }

  /* kichik ovozli effektlar (assetsiz) */
  let audioCtx = null;
  function beep(ok) {
    if (!S.settings.sound) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      audioCtx = audioCtx || new AC();
      const t = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      if (ok) {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(680, t);
        osc.frequency.exponentialRampToValueAtTime(980, t + 0.12);
      } else {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(210, t);
        osc.frequency.exponentialRampToValueAtTime(130, t + 0.16);
      }
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.10, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
      osc.start(t);
      osc.stop(t + 0.24);
    } catch (e) { /* jim */ }
  }

  /* Ikonkalar (emoji o'rniga — har qurilmada bir xil ko'rinadi) */
  const ICON = {
    speaker: '<svg viewBox="0 0 24 24" width="19" height="19" fill="currentColor" aria-hidden="true">' +
      '<path d="M4 9.2h3.4L12.5 5v14l-5.1-4.2H4z"/>' +
      '<path d="M16.2 8.4a5 5 0 010 7.2M18.6 6a8.4 8.4 0 010 12" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>' +
      '</svg>',
    mic: '<svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" aria-hidden="true">' +
      '<rect x="9" y="2.6" width="6" height="11" rx="3" fill="currentColor" stroke="none"/>' +
      '<path d="M5.4 11.2a6.6 6.6 0 0013.2 0"/><path d="M12 17.8V21"/><path d="M8.6 21h6.8"/></svg>'
  };

  /* ===================================================================
     ZIRA — maskot (inline SVG, kayfiyatga qarab)
     =================================================================== */
  function mascot(mood, size) {
    const s = size || 64;
    const eyes = mood === 'sad'
      ? '<path d="M30 40 q6 -5 12 0" stroke="#2C1A0C" stroke-width="3.4" fill="none" stroke-linecap="round"/>' +
        '<path d="M58 40 q6 -5 12 0" stroke="#2C1A0C" stroke-width="3.4" fill="none" stroke-linecap="round"/>'
      : '<circle cx="36" cy="40" r="6" fill="#2C1A0C"/><circle cx="64" cy="40" r="6" fill="#2C1A0C"/>' +
        '<circle cx="38" cy="37.6" r="2" fill="#fff"/><circle cx="66" cy="37.6" r="2" fill="#fff"/>';
    const mouth = mood === 'sad'
      ? '<path d="M40 58 q10 -7 20 0" stroke="#2C1A0C" stroke-width="3.4" fill="none" stroke-linecap="round"/>'
      : mood === 'cheer'
        ? '<path d="M39 54 q11 12 22 0 q-11 5 -22 0" fill="#2C1A0C"/>'
        : '<path d="M40 55 q10 8 20 0" stroke="#2C1A0C" stroke-width="3.4" fill="none" stroke-linecap="round"/>';
    const arms = mood === 'cheer'
      ? '<path d="M20 62 q-12 -8 -12 -18" stroke="#E06A00" stroke-width="5" fill="none" stroke-linecap="round"/>' +
        '<path d="M80 62 q12 -8 12 -18" stroke="#E06A00" stroke-width="5" fill="none" stroke-linecap="round"/>'
      : '<path d="M21 66 q-10 4 -11 13" stroke="#E06A00" stroke-width="5" fill="none" stroke-linecap="round"/>' +
        '<path d="M79 66 q10 4 11 13" stroke="#E06A00" stroke-width="5" fill="none" stroke-linecap="round"/>';
    return '<svg class="mascot" width="' + s + '" height="' + s + '" viewBox="0 0 100 100" aria-hidden="true">' +
      '<ellipse cx="50" cy="92" rx="26" ry="5" fill="rgba(44,26,12,.10)"/>' +
      '<path d="M50 12 q14 -10 26 -2 q-8 12 -24 8" fill="#2E9E5B"/>' +
      '<path d="M50 18 q-2 -10 4 -16" stroke="#2E9E5B" stroke-width="4" fill="none" stroke-linecap="round"/>' +
      '<circle cx="50" cy="52" r="34" fill="#FF8A00"/>' +
      '<circle cx="50" cy="52" r="34" fill="url(#zg)"/>' +
      '<defs><radialGradient id="zg" cx="35%" cy="28%" r="75%">' +
      '<stop offset="0" stop-color="#FFC46B" stop-opacity=".95"/>' +
      '<stop offset="100%" stop-color="#E06A00" stop-opacity=".18"/></radialGradient></defs>' +
      '<circle cx="34" cy="46" r="5" fill="#FF6B60" opacity=".35"/>' +
      '<circle cx="66" cy="46" r="5" fill="#FF6B60" opacity=".35"/>' +
      arms + eyes + mouth +
      '</svg>';
  }

  /* ===================================================================
     11. ROUTER VA NAVBAT
     =================================================================== */
  const R = { name: 'home', course: 'en', level: 'a1' };

  const el = {
    head: null, scroll: null, foot: null
  };

  function mount() {
    el.head = $('#head');
    el.scroll = $('#scroll');
    el.foot = $('#foot');
  }

  function go(name, params) {
    R.name = name;
    if (params) Object.keys(params).forEach((k) => { R[k] = params[k]; });
    $$('.confetti').forEach((c) => { if (c.parentNode) c.parentNode.removeChild(c); });
    render();
    if (el.scroll) el.scroll.scrollTop = 0;
  }

  function render() {
    el.head.innerHTML = '';
    el.foot.innerHTML = '';
    el.foot.className = '';

    if (R.name === 'home') renderHome();
    else if (R.name === 'map') renderMap();
    else if (R.name === 'lesson') renderLesson();
    else if (R.name === 'result') renderResult();
    else if (R.name === 'rank') renderRank();
    else if (R.name === 'ach') renderAch();
    else if (R.name === 'profile') renderProfile();
  }

  /* Yuqori o'ng burchakdagi menyu: Reyting / Yutuqlar / Profil */
  function menuButton() {
    return '<button class="icon-btn" id="menuBtn" aria-label="Menyu">' +
      '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">' +
      '<path d="M4 7h16M4 12h16M4 17h16"/></svg></button>';
  }

  function openMenu() {
    const unlocked = ACHIEVEMENTS.filter((a) => S.ach[a.id]).length;
    const row = (id, em, title, sub) => (
      '<button class="menu-row" data-go="' + id + '"><span class="em">' + em + '</span>' +
      '<span class="tx"><b>' + esc(title) + '</b><span>' + esc(sub) + '</span></span>' +
      '<span class="chev">›</span></button>'
    );
    const back = document.createElement('div');
    back.className = 'modal-back';
    back.innerHTML = '<div class="modal">' +
      '<h3>Menyu</h3><p>' + esc(S.name || 'O\'quvchi') + ' · ' + S.xp + ' XP · ' + liveStreak() + ' kun seriya</p>' +
      '<div class="menu-list">' +
      row('rank', '📊', 'Reyting', 'Bu hafta: ' + weeklyXp() + ' XP') +
      row('ach', '🏅', 'Yutuqlar', unlocked + ' / ' + ACHIEVEMENTS.length + ' ochilgan') +
      row('profile', '👤', 'Profil', 'Statistika, ism, sozlamalar') +
      '</div>' +
      '<button class="btn ghost" id="menuClose" style="margin-top:10px">Yopish</button></div>';
    document.body.appendChild(back);
    const close = () => { if (back.parentNode) back.parentNode.removeChild(back); };
    $('#menuClose', back).addEventListener('click', close);
    back.addEventListener('click', (e) => { if (e.target === back) close(); });
    $$('[data-go]', back).forEach((b) => {
      b.addEventListener('click', () => {
        close();
        haptic();
        go(b.getAttribute('data-go'));
      });
    });
  }

  function backButton(target) {
    return '<button class="icon-btn" id="backBtn" aria-label="Orqaga">‹</button>';
  }

  /* ONE logotipi — har bir ekran sarlavhasida */
  function brandMark() {
    return '<div class="brand-mark" aria-label="One">' +
      '<img src="assets/one-logo-white.png" alt="One" width="761" height="233"></div>';
  }

  /* ONE bosh sahifasiga qaytish (Tillar ildiz ekranida) */
  const HUB_URL = new URL('../', location.href).href;
  function hubButton() {
    return '<button class="icon-btn" id="hubBtn" aria-label="ONE bosh sahifa">' +
      '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" ' +
      'stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M15 4.5 7.5 12 15 19.5"/></svg></button>';
  }
  function goHub() { haptic(); location.href = HUB_URL; }

  function wireBack(target) {
    const b = $('#backBtn');
    if (b) b.addEventListener('click', () => { haptic(); go(target); });
    const m = $('#menuBtn');
    if (m) m.addEventListener('click', () => { haptic(); openMenu(); });
    const h = $('#hubBtn');
    if (h) h.addEventListener('click', goHub);
    tgBackButton();
  }

  /* Telegram sarlavhasidagi native "orqaga" strelkasi */
  function tgBackButton() {
    const tg = (window.Telegram && window.Telegram.WebApp) ? window.Telegram.WebApp : null;
    if (!tg || !tg.BackButton || tg.platform === 'unknown') return;
    try {
      tg.BackButton.show();
      if (!tgBackButton.wired) {
        tgBackButton.wired = true;
        tg.onEvent('backButtonClicked', () => {
          const b = $('#backBtn') || $('#back');
          if (b) { haptic(); b.click(); return; }
          const h = $('#hubBtn');
          if (h) goHub();
        });
      }
    } catch (e) { /* jim */ }
  }

  function chips() {
    return '<div class="chips">' +
      '<div class="chip streak" title="Kunlik seriya"><span class="em">🔥</span>' + liveStreak() + '</div>' +
      '<div class="chip xp" title="Umumiy XP"><span class="em">⭐</span>' + S.xp + '</div>' +
      '</div>';
  }

  function toast(msg, ms) {
    let t = $('#toast');
    if (!t) {
      t = document.createElement('div');
      t.id = 'toast';
      document.body.appendChild(t);
    }
    t.textContent = msg;
    t.classList.add('on');
    clearTimeout(t._tm);
    t._tm = setTimeout(() => t.classList.remove('on'), ms || 2000);
  }

  function modal(title, text, okLabel, onOk, cancelLabel, onCancel) {
    const back = document.createElement('div');
    back.className = 'modal-back';
    back.innerHTML = '<div class="modal">' +
      '<h3>' + esc(title) + '</h3><p>' + esc(text) + '</p>' +
      '<div class="row"><button class="btn ghost" data-c="1">' + esc(cancelLabel || 'Bekor qilish') + '</button>' +
      '<button class="btn primary" data-ok="1">' + esc(okLabel || 'Ha') + '</button></div></div>';
    document.body.appendChild(back);
    const close = () => { if (back.parentNode) back.parentNode.removeChild(back); };
    $('[data-c]', back).addEventListener('click', () => { close(); if (onCancel) onCancel(); });
    $('[data-ok]', back).addEventListener('click', () => { close(); if (onOk) onOk(); });
    back.addEventListener('click', (e) => { if (e.target === back) close(); });
  }

  function confetti() {
    const box = document.createElement('div');
    box.className = 'confetti';
    const colors = ['#FF8A00', '#F2B01E', '#2E9E5B', '#137C7A', '#FFC46B'];
    let html = '';
    for (let i = 0; i < 26; i++) {
      html += '<i style="left:' + (Math.random() * 100).toFixed(1) + '%;background:' +
        colors[i % colors.length] + ';animation-delay:' + (Math.random() * 0.5).toFixed(2) +
        's;animation-duration:' + (1.1 + Math.random() * 0.9).toFixed(2) + 's"></i>';
    }
    box.innerHTML = html;
    document.body.appendChild(box);
    setTimeout(() => { if (box.parentNode) box.parentNode.removeChild(box); }, 2600);
  }

  /* ===================================================================
     12. EKRANLAR
     =================================================================== */
  function renderHome() {
    /* Bosh sahifa faqat TANLANGAN tilni ko'rsatadi — boshqa tillar ro'yxati yo'q.
       Til tanlovi hub'dagi alohida kartalar orqali (One Ingliz / Rus / Turk tili). */
    const c = courseById(S.lastCourse) || (COURSES.courses || [])[0];
    if (!c) { el.scroll.innerHTML = '<div class="screen"><p class="note">Kurs topilmadi</p></div>'; return; }
    const st = courseStats(c.id);
    const progress = st.total ? st.done / st.total : 0;
    const active = c.status === 'active';

    const streakCard = (function () {
      const labels = ['Du', 'Se', 'Cho', 'Pa', 'Ju', 'Sh', 'Ya'];
      const wd = (new Date().getDay() + 6) % 7;
      const monday = Date.now() - wd * DAY;
      const dots = labels.map((lb, i) => {
        const k = dayKey(monday + i * DAY);
        const on = (S.days[k] || 0) > 0;
        const today = i === wd;
        return '<div class="sc-day ' + (on ? 'on' : '') + (today ? ' today' : '') + '">' +
          '<i>' + (on ? '<b></b>' : '') + '</i><span>' + lb + '</span></div>';
      }).join('');
      return '<div class="streak-card">' +
        '<div class="sc-top"><span class="em">🔥</span><b>Seriya: ' + liveStreak() + ' kun</b>' +
        '<span class="sc-xp"><span class="em">⭐</span>' + S.xp + ' XP</span></div>' +
        '<div class="sc-days">' + dots + '</div></div>';
    })();

    el.scroll.innerHTML = '<div class="screen">' +
      '<div class="topbar">' + hubButton() + brandMark() +
      '<div class="grow"><h1>One Ta\'lim</h1><p>' + esc(c.native || '') + '</p></div>' + menuButton() + '</div>' +
      '<div class="hero">' + mascot('cheer', 62) +
      '<div><h2>' + esc(c.flag) + ' ' + esc(c.name) + '</h2><p>' + esc(c.desc || '') + '</p></div>' +
      '</div>' + streakCard +
      '<button class="course' + (active ? '' : ' locked') + '" data-course="' + esc(c.id) + '" data-color="' + esc(c.color || '') + '">' +
      '<div class="flag">' + esc(c.flag) + '</div>' +
      '<div class="meta"><h3>' + esc(c.name) + (active ? '' : '<span class="tag soon">Tez orada</span>') + '</h3>' +
      '<span>' + (st.total ? (st.done + ' / ' + st.total + ' dars bajarilgan') : 'Kursni boshlang') + '</span>' +
      (active && st.total ? '<div class="bar"><i style="width:' + Math.round(progress * 100) + '%"></i></div>' : '') +
      '</div><div class="go">' + (active ? '›' : '🔒') + '</div></button>' +
      '<p class="note">Har dars ~5 daqiqa · bo\'lim oxirida test · o\'tish uchun 80%</p>' +
      '</div>';

    wireBack('home');
    $$('[data-course]', el.scroll).forEach((b) => {
      b.addEventListener('click', () => {
        const id = b.getAttribute('data-course');
        const cc = courseById(id);
        if (!cc) return;
        if (cc.status !== 'active') { toast('Bu kurs hozircha tayyorlanmoqda'); return; }
        haptic();
        S.lastCourse = id;
        const firstLevel = (cc.levels || []).filter((l) => l.status === 'active')[0];
        S.lastLevel = firstLevel ? firstLevel.id : 'a1';
        save();
        go('map');
      });
    });
  }

  function renderMap() {
    const course = courseById(S.lastCourse);
    if (!course) { go('home'); return; }
    let lvl = levelById(S.lastCourse, S.lastLevel);
    if (!lvl || lvl.status !== 'active') {
      const firstActive = (course.levels || []).filter((l) => l.status === 'active')[0];
      if (firstActive) { lvl = firstActive; S.lastLevel = firstActive.id; }
    }

    const levelsHtml = (course.levels || []).map((l) => (
      '<button class="lvl ' + (l.id === S.lastLevel ? 'on' : '') + (l.status === 'active' ? '' : ' lock') +
      '" data-lvl="' + esc(l.id) + '">' + esc(l.title) + (l.status === 'active' ? '' : ' 🔒') + '</button>'
    )).join('');

    const unlocked = unlockedMap(S.lastCourse, S.lastLevel);
    const nodes = nodesOf(S.lastCourse, S.lastLevel);
    let firstOpen = null;
    nodes.forEach((n) => { if (!firstOpen && unlocked[n.id] && !isPassed(n.id)) firstOpen = n.id; });

    const due = dueReviewList(S.lastCourse);
    const reviewHtml = due.length
      ? '<button class="course" id="reviewBtn" data-color="teal">' +
        '<div class="flag">🔁</div><div class="meta"><h3>Takrorlash</h3>' +
        '<span>' + due.length + ' ta so\'z vaqtincha unutilgan — 2 daqiqada tiklaymiz</span></div>' +
        '<div class="go">›</div></button>'
      : '';

    const sectionsHtml = (lvl && lvl.sections || []).map((sec, si) => {
      const all = nodes.filter((n) => n.section === sec.id);
      const done = all.filter((n) => isPassed(n.id)).length;
      const secUnlocked = all.length ? unlocked[all[0].id] : false;
      const body = all.map((n, i) => {
        const passed = isPassed(n.id);
        const open = unlocked[n.id];
        const cur = n.id === firstOpen;
        const cls = ['node', n.kind === 'test' ? 'test' : '', passed ? 'done' : '', open ? '' : 'locked', cur ? 'current' : ''].join(' ');
        const icon = passed ? (n.kind === 'test' ? '🏆' : '✓') : (open ? (n.kind === 'test' ? '🏆' : '📖') : '🔒');
        const off = Math.round(Math.sin((i + 0.5) * 1.15 + si) * 66);
        const short = n.kind === 'test' ? 'Bo\'lim testi' : (n.title.length > 18 ? n.title.slice(0, 17) + '…' : n.title);
        return '<div class="node-wrap ' + (cur ? 'cur' : '') + '" style="transform:translateX(' + off + 'px)">' +
          (cur ? '<div class="zira">' + mascot('happy', 46) + '</div>' : '') +
          '<button class="' + cls + '" data-node="' + esc(n.id) + '">' + icon + '</button>' +
          '<div class="lbl">' + esc(short) + '</div>' +
          '</div>';
      }).join('');

      return '<div class="section ' + (secUnlocked ? '' : 'locked') + '" data-sec="' + esc(sec.id) + '">' +
        '<div class="section-head"><div class="meta"><h3>' + esc(sec.title) + '</h3><p>' + esc(sec.desc || '') + '</p></div>' +
        '<div class="badge">' + done + '/' + all.length + '</div></div>' +
        '<div class="path"><svg class="wire"><path d=""></path></svg>' + body + '</div>' +
        '</div>';
    }).join('');

    const lockedLevelHtml = (lvl && lvl.status !== 'active')
      ? '<div class="locked-note"><span>🔒</span><div>Bu daraja hozircha tayyor emas. A1 darajasini tugatgach, keyingisi ochiladi.</div></div>'
      : '';

    el.head.innerHTML = '<div class="topbar">' +
      '<button class="icon-btn" id="back">‹</button>' +
      '<div class="grow"><h1>' + esc(course.name) + '</h1><p>' + esc((lvl && lvl.title) + ' · ' + ((lvl && lvl.name) || '')) + '</p></div>' +
      chips() + menuButton() + '</div>';

    el.scroll.innerHTML = '<div class="screen">' +
      '<div class="levels">' + levelsHtml + '</div>' +
      reviewHtml + sectionsHtml + lockedLevelHtml +
      '<p class="note">Darslarni ketma-ket o\'tash kerak: keyingisi oldingisi o\'zlashtirilgach ochiladi.</p>' +
      '</div>';

    const backH = $('#back', el.head);
    if (backH) backH.addEventListener('click', () => { haptic(); go('home'); });
    tgBackButton();
    const mB = $('#menuBtn', el.head);
    if (mB) mB.addEventListener('click', () => { haptic(); openMenu(); });
    $$('[data-lvl]', el.scroll).forEach((b) => {
      b.addEventListener('click', () => {
        const id = b.getAttribute('data-lvl');
        const l = levelById(S.lastCourse, id);
        S.lastLevel = id;
        R.level = id;
        save();
        if (l && l.status !== 'active') {
          render();
          toast('Bu daraja tez orada qo\'shiladi');
        } else {
          render();
        }
      });
    });
    $$('[data-node]', el.scroll).forEach((b) => {
      b.addEventListener('click', () => {
        const id = b.getAttribute('data-node');
        if (!unlocked[id]) { toast('Avval oldingi darsni yakunlang'); haptic('bad'); return; }
        haptic();
        startLesson(id);
      });
    });
    const rb = $('#reviewBtn', el.scroll);
    if (rb) rb.addEventListener('click', () => { haptic(); startReview(S.lastCourse); });

    requestAnimationFrame(drawWires);
  }

  function drawWires() {
    $$('.section', el.scroll).forEach((sec) => {
      const svg = $('svg.wire', sec);
      const path = $('path', svg);
      if (!svg || !path) return;
      const box = $('.path', sec).getBoundingClientRect();
      svg.setAttribute('viewBox', '0 0 ' + Math.max(1, box.width) + ' ' + Math.max(1, box.height));
      const pts = $$('.node', sec).map((n) => {
        const r = n.getBoundingClientRect();
        return { x: r.left - box.left + r.width / 2, y: r.top - box.top + r.height / 2 };
      });
      if (pts.length < 2) { path.setAttribute('d', ''); return; }
      let d = 'M' + pts[0].x.toFixed(1) + ',' + pts[0].y.toFixed(1);
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1], b = pts[i], my = (a.y + b.y) / 2;
        d += ' C' + a.x.toFixed(1) + ',' + my.toFixed(1) + ' ' + b.x.toFixed(1) + ',' + my.toFixed(1) +
          ' ' + b.x.toFixed(1) + ',' + b.y.toFixed(1);
      }
      path.setAttribute('d', d);
    });
  }

  /* ---------------- reyting (real ma'lumot) ---------------- */
  function renderRank() {
    const back = S.lastCourse && courseById(S.lastCourse) ? 'map' : 'home';
    el.head.innerHTML = '<div class="topbar">' + backButton() +
      '<div class="grow"><h1>Reyting</h1><p>Bu hafta · XP bo\'yicha</p></div>' + chips() + '</div>';
    wireBack(back);

    const myXp = weeklyXp();
    el.scroll.innerHTML = '<div class="screen" id="rankBox">' +
      '<div class="rank-row me"><div class="pos">·</div>' +
      '<div class="ava">' + esc((S.name || 'S').slice(0, 1).toUpperCase()) + '</div>' +
      '<div class="nm">' + esc(S.name || 'Siz') + ' <span style="font-weight:700;opacity:.7">(siz)</span></div>' +
      '<div class="xp">' + myXp + ' XP</div></div>' +
      '<p class="note" id="rankNote">Reyting yuklanmoqda…</p></div>';

    (async function () {
      const box = document.getElementById('rankBox');
      const note = document.getElementById('rankNote');
      if (!box) return;
      let j = null;
      try {
        j = (RANK_CACHE.data && Date.now() - RANK_CACHE.at < 60000) ? RANK_CACHE.data : await rankApi({ action: 'top', xp: myXp });
        RANK_CACHE.at = Date.now(); RANK_CACHE.data = j;
      } catch (e) {
        if (note) note.textContent = 'Reyting serverga ulanmadi. Sizning natijangiz: ' + myXp + ' XP.';
        haptic('bad');
        return;
      }
      if (!document.getElementById('rankBox')) return;
      const rows = (j.rows || []).filter((r) => r.xp > 0);
      if (!rows.length) {
        box.innerHTML = '<p class="note" style="margin-top:22px">Bu hafta hali natija yo\'q. Birinchi darsni tugatib, reytingni boshlang!</p>';
        return;
      }
      box.innerHTML = rows.map((r, i) => (
        '<div class="rank-row ' + (r.me ? 'me' : '') + '">' +
        '<div class="pos">' + (i + 1) + '</div>' +
        '<div class="ava">' + esc((r.name || 'S').slice(0, 1).toUpperCase()) + '</div>' +
        '<div class="nm">' + esc(r.name) + (r.me ? ' <span style="font-weight:700;opacity:.7">(siz)</span>' : '') + '</div>' +
        '<div class="xp">' + r.xp + ' XP</div></div>'
      )).join('') +
        '<p class="note">' +
        (j.me && j.me.rank ? 'Siz ' + j.me.rank + '-o\'rindasiz. ' : '') +
        'Bu hafta ' + ((j.me && typeof j.me.xp === 'number' && j.me.xp > 0) ? j.me.xp : myXp) +
        ' XP · jami ' + j.total + ' ishtirokchi. Barcha natijalar haqiqiy.</p>';
    })();
  }

  /* ---------------- yutuqlar ---------------- */
  function renderAch() {
    const unlocked = ACHIEVEMENTS.filter((a) => S.ach[a.id]).length;
    el.head.innerHTML = '<div class="topbar">' + backButton() +
      '<div class="grow"><h1>Yutuqlar</h1><p>' + unlocked + ' / ' + ACHIEVEMENTS.length + ' ochilgan</p></div>' + chips() + '</div>';
    wireBack(S.lastCourse && courseById(S.lastCourse) ? 'map' : 'home');
    el.scroll.innerHTML = '<div class="screen"><div class="ach-grid">' + ACHIEVEMENTS.map((a) => (
      '<div class="ach ' + (S.ach[a.id] ? 'on' : '') + '"><div class="em">' + a.em + '</div>' +
      '<b>' + esc(a.title) + '</b><span>' + esc(a.desc) + '</span></div>'
    )).join('') + '</div></div>';
  }

  /* ---------------- profil ---------------- */
  function renderProfile() {
    const lessons = passedLessonCount();
    const tests = passedTestCount();
    const totalAsked = S.stats.correct + S.stats.wrong;
    const acc = totalAsked ? Math.round((S.stats.correct / totalAsked) * 100) : 0;
    el.head.innerHTML = '<div class="topbar">' + backButton() +
      '<div class="grow"><h1>Profil</h1><p>Statistika va sozlamalar</p></div>' + chips() + '</div>';
    wireBack(S.lastCourse && courseById(S.lastCourse) ? 'map' : 'home');
    el.scroll.innerHTML = '<div class="screen">' +
      '<div class="prof-card"><div class="prof-top"><div class="ava">' + esc((S.name || 'S').slice(0, 1).toUpperCase()) + '</div>' +
      '<div><h3>' + esc(S.name || 'O\'quvchi') + '</h3><p>Zira bilan o\'rganmoqda</p></div></div>' +
      '<input class="inp" id="nameInp" maxlength="24" placeholder="Ismingizni yozing" value="' + esc(S.name) + '">' +
      '<div class="prof-grid">' +
      '<div><b>' + S.xp + '</b><span>Umumiy XP</span></div>' +
      '<div><b>' + liveStreak() + ' kun</b><span>Seriya</span></div>' +
      '<div><b>' + lessons + '</b><span>Darslar</span></div>' +
      '<div><b>' + tests + '</b><span>Testlar</span></div>' +
      '<div><b>' + acc + '%</b><span>Aniqlik</span></div>' +
      '<div><b>' + allMistakes() + '</b><span>Takrorlashda</span></div>' +
      '</div></div>' +
      '<button class="btn ghost" id="soundBtn">Ovoz effektlari: ' + (S.settings.sound ? 'yoqilgan' : 'o\'chirilgan') + '</button>' +
      '<div style="height:8px"></div>' +
      '<button class="btn ghost" id="resetBtn">Progressni tozalash</button>' +
      '<p class="note">Barcha natijalar telefon xotirasida saqlanadi.</p>' +
      '</div>';

    $('#nameInp', el.scroll).addEventListener('input', (e) => {
      S.name = e.target.value.slice(0, 24);
      save();
    });
    $('#soundBtn', el.scroll).addEventListener('click', () => {
      S.settings.sound = !S.settings.sound;
      save(true);
      renderProfile();
      toast(S.settings.sound ? 'Ovoz yoqildi' : 'Ovoz o\'chirildi');
    });
    $('#resetBtn', el.scroll).addEventListener('click', () => {
      modal('Progressni tozalash', 'Barcha darslar, XP va yutuqlar o\'chiriladi. Davom etamizmi?', 'Ha, tozala', () => {
        const course = S.lastCourse;
        S = defaultState();
        S.lastCourse = course;
        save(true);
        go('home');
        toast('Progress tozalandi');
      });
    });
  }

  /* ===================================================================
     13. DARS DVIJOKI
     =================================================================== */
  const L = {
    data: null, steps: [], i: 0, asked: 0, correct: 0, xp: 0,
    wrong: [], answered: false, ans: null, ui: {}, review: false, result: null
  };

  function startLesson(id) {
    const d = LESSONS[id];
    if (!d) { toast('Dars topilmadi'); return; }
    startData(d, false);
  }

  function startReview(courseId) {
    const cid = courseId || S.lastCourse || '';
    const due = dueReviewList(cid).slice(0, 8);
    if (!due.length) { toast('Hozircha takrorlash uchun so\'z yo\'q'); return; }
    const cName = (courseById(cid) && courseById(cid).name) || '';
    const pseudo = {
      id: 'review-' + Date.now(),
      kind: 'review',
      title: 'Takrorlash',
      subtitle: (cName ? cName + ' · ' : '') + due.length + ' ta eski so\'z',
      minutes: 2,
      xp: 0,
      passRate: 0,
      teach: [],
      exercises: due.map((d) => d.ex)
    };
    startData(pseudo, true);
  }

  function startData(d, isReview) {
    L.data = d;
    L.review = !!isReview;
    L.asked = 0; L.correct = 0; L.xp = 0; L.wrong = [];
    L.answered = false; L.ans = null; L.ui = {}; L.result = null;
    L.steps = [];

    (d.teach || []).forEach((t) => L.steps.push({ kind: 'teach', t: t }));

    /* eski xatolar: dars boshida 2 tagacha takrorlash — FAQAT shu kurs ichidan.
       Boshqa til savollari bu yerga tushmaydi (ingliz savoli turk darsida chiqmaydi). */
    if (!isReview) {
      const picked = [];
      const seen = {};
      const cid = courseOfLesson(d.id);
      dueReviewList(cid).filter((r) => r.lessonId !== d.id).slice(0, 2).forEach((r) => {
        seen[r.exId] = 1; picked.push(r.ex);
      });
      if (picked.length < 2) {
        recentMistakes(2 - picked.length, d.id, cid).forEach((r) => {
          if (!seen[r.exId]) { seen[r.exId] = 1; picked.push(r.ex); }
        });
      }
      picked.forEach((ex) => L.steps.push({ kind: 'ex', ex: ex, review: true }));
    }

    (d.exercises || []).forEach((ex) => L.steps.push({ kind: 'ex', ex: ex }));
    L.i = 0;
    go('lesson');
  }

  function stepOf() { return L.steps[L.i] || null; }

  function renderLesson() {
    if (!L.data) { go('map'); return; }
    const total = L.steps.length;
    const shown = clamp(L.i + 1, 1, total);
    el.head.innerHTML = '<div class="lesson-top">' +
      '<button class="x" id="quit">×</button>' +
      '<div class="progress"><i style="width:' + Math.round((L.i / total) * 100) + '%"></i></div>' +
      '<div class="cnt">' + shown + '/' + total + '</div></div>';

    const step = stepOf();
    if (!step) { finishLesson(); return; }

    if (step.kind === 'teach') renderTeach(step.t);
    else renderExerciseStep(step);
  }

  function renderTeach(t) {
    el.scroll.innerHTML = '<div class="screen"><div class="teach pop">' +
      '<div class="mascot-row">' + mascot('happy', 54) +
      '<div><h3>' + esc(t.title) + '</h3></div></div>' +
      '<p>' + md(t.text) + '</p>' +
      '<div class="ex-list">' + (t.examples || []).map((ex) => (
        '<div class="ex-row"><div class="en">' + esc(ex.en) +
        (canTts() ? '<button class="spk" data-say="' + esc(ex.en) + '">' + ICON.speaker + '</button>' : '') +
        '</div><div class="uz">' + esc(ex.uz) + '</div></div>'
      )).join('') + '</div></div></div>';

    $$('[data-say]', el.scroll).forEach((b) => {
      b.addEventListener('click', () => { speak(b.getAttribute('data-say')); haptic(); });
    });

    el.foot.className = 'lesson-foot';
    el.foot.innerHTML = '<button class="btn primary" id="mainBtn">' +
      (L.i + 1 < L.steps.length ? 'Tushunarli, boshlaymiz' : 'Davom etish') + '</button>';
    $('#mainBtn', el.foot).addEventListener('click', () => { haptic(); nextStep(); });
    $('#quit', el.head).addEventListener('click', confirmQuit);
  }

  function renderExerciseStep(step) {
    const ex = step.ex;
    const t = TYPES[ex.type];
    if (!t) { nextStep(); return; }
    L.ans = null;
    L.answered = false;
    L.ui = { ex: ex, step: step };

    el.scroll.innerHTML = '<div class="screen ex" id="exBody">' + t.html(ex, step) + '</div>';
    t.mount(ex, step, $('#exBody', el.scroll));

    el.foot.className = 'lesson-foot';
    el.foot.innerHTML = '<button class="btn primary" id="mainBtn" disabled>Tekshirish</button>';
    $('#mainBtn', el.foot).addEventListener('click', onMainBtn);
    $('#quit', el.head).addEventListener('click', confirmQuit);
    refreshMain();
  }

  function refreshMain() {
    const btn = $('#mainBtn', el.foot);
    if (!btn) return;
    btn.disabled = !isAnswerReady();
  }

  function isAnswerReady() {
    const step = stepOf();
    if (!step || step.kind !== 'ex') return false;
    const ex = step.ex;
    if (ex.type === 'choice') return typeof L.ans === 'string';
    if (ex.type === 'build') return Array.isArray(L.ans) && L.ans.length > 0;
    if (ex.type === 'translate' || ex.type === 'listen') return norm(L.ans || '').length > 0;
    if (ex.type === 'match') return !!(L.ui && L.ui.matchDone);
    if (ex.type === 'speak') return !!(L.ui && (L.ui.heard || L.ui.selfOk));
    return false;
  }

  function onMainBtn() {
    if (L.answered) { nextStep(); return; }
    submitAnswer();
  }

  function submitAnswer() {
    const step = stepOf();
    if (!step || step.kind !== 'ex' || L.answered) return;
    const ex = step.ex;
    const t = TYPES[ex.type];
    const res = t.check(ex);
    L.answered = true;
    L.asked++;

    const stepReview = !!step.review || L.review;
    if (res.ok) {
      L.correct++;
      L.xp += stepReview ? 5 : 10;
      S.stats.correct++;
      if (ex.type === 'listen') S.stats.listenCorrect = (S.stats.listenCorrect || 0) + 1;
      if (ex.type === 'speak') S.stats.speakCorrect = (S.stats.speakCorrect || 0) + 1;
      if (stepReview) S.stats.reviewCorrect = (S.stats.reviewCorrect || 0) + 1;
      if (ex.id) reviewCorrect(ex.id);
      beep(true);
      haptic('ok');
    } else {
      S.stats.wrong++;
      if (ex.id) {
        const owner = (EX_INDEX[ex.id] && EX_INDEX[ex.id].lessonId) || (L.data && L.data.id) || '';
        addMistake(ex.id, owner);
      }
      L.wrong.push(wrongInfo(ex));
      beep(false);
      haptic('bad');
    }
    if (ex.type === 'speak' && L.ui && L.ui.stopRec) L.ui.stopRec();

    save();
    showFeedback(res.ok, res.correctText, ex);
  }

  function shorten(s, n) {
    const t = String(s || '').replace(/\s+/g, ' ').trim();
    return t.length > n ? t.slice(0, n - 1).trim() + '…' : t;
  }

  function wrongInfo(ex) {
    if (ex.type === 'translate') return { en: (ex.answers || [])[0] || '', uz: shorten(ex.q, 64) };
    if (ex.type === 'listen') return { en: ex.audio, uz: 'Tinglash mashqi' };
    if (ex.type === 'choice') return { en: ex.answer, uz: shorten(ex.q, 64) };
    if (ex.type === 'build') return { en: ex.tiles.join(' '), uz: shorten(ex.q, 64) };
    if (ex.type === 'match') return { en: (ex.pairs || []).map((p) => p[0]).join(', '), uz: 'Juftlash mashqi' };
    if (ex.type === 'speak') return { en: ex.text, uz: 'Talaffuz mashqi' };
    return { en: '', uz: '' };
  }

  function showFeedback(ok, correctText, ex) {
    const fb = document.createElement('div');
    fb.className = 'fb' + (ok ? '' : ' bad');
    const title = ok ? 'To\'g\'ri! 🎉' : 'Xato — hechqisi yo\'q';
    const text = ok
      ? (ex.exp ? esc(ex.exp) : 'Zo\'r ketyapsan!')
      : ('To\'g\'ri javob: <em>' + esc(correctText || '') + '</em>' + (ex.exp ? ' · ' + esc(ex.exp) : '')) +
        '<br>Bu savol takrorlashga qo\'shildi.';
    fb.innerHTML = '<div class="ico">' + (ok ? '✓' : '✕') + '</div><div class="txt"><b>' + title + '</b><span>' + text + '</span></div>';
    el.foot.innerHTML = '';
    el.foot.appendChild(fb);
    const btn = document.createElement('button');
    btn.className = 'btn ' + (ok ? 'green' : 'red');
    btn.id = 'mainBtn';
    btn.textContent = (L.i + 1 >= L.steps.length) ? 'Yakunlash' : 'Davom etish';
    btn.addEventListener('click', () => { haptic(); nextStep(); });
    el.foot.appendChild(btn);
  }

  function nextStep() {
    L.i++;
    if (L.i >= L.steps.length) { finishLesson(); return; }
    renderLesson();
    if (el.scroll) el.scroll.scrollTop = 0;
  }

  function confirmQuit() {
    modal('Darsdan chiqasizmi?', 'Bu darsdagi natija saqlanmaydi. Davom etamizmi?', 'Chiqish', () => {
      L.data = null;
      go('map');
    }, 'Davom etish');
  }

  function finishLesson() {
    const d = L.data;
    if (!d) { go('map'); return; }
    const acc = L.asked ? L.correct / L.asked : 0;
    const passRate = d.passRate || 0;
    const passed = L.review ? true : (L.asked > 0 && acc >= passRate);
    const bonus = passed ? (d.xp || 0) : 0;
    const gained = L.xp + bonus;
    addXp(gained);

    if (!L.review) {
      const r = S.lessons[d.id] || { attempts: 0, best: 0, done: false };
      r.attempts = (r.attempts || 0) + 1;
      r.best = Math.max(r.best || 0, acc);
      r.done = !!r.done || passed;
      r.lastAt = Date.now();
      S.lessons[d.id] = r;
    }

    const streak = touchStreak();
    save(true);
    const newAch = checkAchievements();

    L.result = {
      passed: passed, acc: acc, gained: gained, bonus: bonus,
      streak: streak, newAch: newAch, wrong: L.wrong.slice(0, 12),
      title: d.title, kind: d.kind, review: L.review, passRate: passRate
    };
    go('result');
    if (passed && !L.review) confetti();
  }

  function renderResult() {
    const r = L.result;
    if (!r) { go('map'); return; }
    const em = r.review ? '🔁' : (r.passed ? '🎉' : '💪');
    const title = r.review
      ? 'Takrorlash yakunlandi!'
      : (r.passed ? (r.kind === 'test' ? 'Testdan o\'tdingiz!' : 'Dars yakunlandi!') : 'Yana bir urinib ko\'ring');
    const sub = r.review
      ? 'So\'zlar xotirangizda mustahkamlanmoqda.'
      : (r.passed
        ? (r.kind === 'test' ? 'Keyingi bo\'lim ochildi. Zo\'r ish!' : 'Keyingi dars ochildi. Zo\'r ish!')
        : 'O\'tish uchun ' + pct(r.passRate) + ' natija kerak. Xato so\'zlar takrorlashga qo\'shildi.');

    el.scroll.innerHTML = '<div class="screen"><div class="result">' +
      mascot(r.passed ? 'cheer' : 'sad', 96) +
      '<h2>' + esc(title) + '</h2><p>' + esc(sub) + '</p>' +
      '<div class="stats">' +
      '<div class="stat gold"><b>' + r.gained + '</b><span>XP</span></div>' +
      '<div class="stat orange"><b>' + Math.round(r.acc * 100) + '%</b><span>Aniqlik</span></div>' +
      '<div class="stat teal"><b>' + liveStreak() + '</b><span>Seriya</span></div>' +
      '</div>' +
      '<p style="font-size:12.5px;margin-top:6px">' + esc(r.title) + ' · ' + em + '</p>' +
      (r.wrong.length ? '<div class="wrong-list">' +
        '<p style="font-size:12px;font-weight:800;color:var(--muted);text-transform:uppercase;letter-spacing:.5px">Xato qilgan so\'zlar — takrorlashga qo\'shildi</p>' +
        r.wrong.map((w) => '<div class="wrong-item"><span class="loop">🔁</span><div><div class="en">' + esc(w.en) + '</div>' +
          '<div class="uz">' + esc(w.uz) + '</div></div></div>').join('') +
        '</div>' : '') +
      '</div></div>';

    el.foot.className = 'lesson-foot';
    const nxt = (r.passed && !r.review) ? nextNodeAfter(L.data ? L.data.id : '') : null;
    const btnMain = r.passed
      ? (nxt
        ? '<button class="btn primary" id="nextLesson">Keyingi dars</button>'
        : '<button class="btn primary" id="toMap">Xaritaga qaytish</button>')
      : '<button class="btn primary" id="retry">Qayta urinish</button>';
    const btnSub = r.passed
      ? '<button class="btn ghost" id="toMap2" style="margin-top:8px">Xaritaga qaytish</button>'
      : '<button class="btn ghost" id="toMap2" style="margin-top:8px">Xaritaga qaytish</button>';
    el.foot.innerHTML = btnMain + btnSub + (r.wrong.length
      ? '<button class="btn ghost" id="reviewNow" style="margin-top:8px">Xato so\'zlarni hoziroq takrorlash</button>' : '');
    el.foot.className = 'lesson-foot';

    const toMap = () => { L.data = null; go('map'); };
    if ($('#toMap', el.foot)) $('#toMap', el.foot).addEventListener('click', () => { haptic(); toMap(); });
    if ($('#nextLesson', el.foot)) $('#nextLesson', el.foot).addEventListener('click', () => {
      haptic();
      const id = nextNodeAfter(L.data ? L.data.id : '');
      if (id) startLesson(id); else toMap();
    });
    if ($('#retry', el.foot)) $('#retry', el.foot).addEventListener('click', () => {
      const id = L.data ? L.data.id : null;
      if (id && LESSONS[id]) startLesson(id); else toMap();
    });
    if ($('#toMap2', el.foot)) $('#toMap2', el.foot).addEventListener('click', () => { haptic(); toMap(); });
    if ($('#reviewNow', el.foot)) $('#reviewNow', el.foot).addEventListener('click', () => {
      const cid = courseOfLesson(L.data ? L.data.id : (S.lastCourse || ''));
      if (dueReviewList(cid).length) startReview(cid); else toMap();
    });
  }

  /* ===================================================================
     MASHQ TURLARI
     =================================================================== */
  const LETTERS = ['A', 'B', 'C', 'D', 'E'];

  const TYPES = {

    /* ---------------- so'z tanlash ---------------- */
    choice: {
      html(ex) {
        if (!L.ui.order) L.ui.order = shuffle(ex.options);
        return '<p class="q-title">' + esc(ex.q) + '</p>' +
          '<div class="opts">' + L.ui.order.map((o, i) => (
            '<button class="opt" data-o="' + i + '"><span class="k">' + LETTERS[i] + '</span><span>' + esc(o) + '</span></button>'
          )).join('') + '</div>';
      },
      mount(ex, step, root) {
        root.innerHTML = this.html(ex);
        $$('.opt', root).forEach((b) => {
          b.addEventListener('click', () => {
            $$('.opt', root).forEach((x) => x.classList.remove('sel'));
            b.classList.add('sel');
            L.ans = b.querySelector('span:last-child').textContent;
            refreshMain();
            haptic();
          });
        });
      },
      check(ex) {
        const ok = norm(L.ans) === norm(ex.answer);
        const root = $('#exBody', el.scroll);
        if (root) $$('.opt', root).forEach((b) => {
          const txt = b.querySelector('span:last-child').textContent;
          if (norm(txt) === norm(ex.answer)) b.classList.add('ok');
          else if (b.classList.contains('sel')) b.classList.add('bad');
        });
        return { ok: ok, correctText: ex.answer };
      }
    },

    /* ---------------- gap tuzish ---------------- */
    build: {
      html(ex) {
        if (!L.ui.pool) {
          /* to'g'ri so'zlar + chalg'ituvchi so'zlar birga aralashtiriladi */
          const all = (ex.tiles || []).concat(ex.extra || []);
          L.ui.pool = shuffle(all.map((w) => ({ text: w, used: false })));
          L.ans = [];
        }
        return '<p class="q-title">' + esc(ex.q) + '</p>' +
          '<div class="build-area" id="buildArea"></div>' +
          '<div class="tiles">' + L.ui.pool.map((w, i) => (
            '<button class="tile" data-t="' + i + '">' + esc(w.text) + '</button>'
          )).join('') + '</div>';
      },
      mount(ex, step, root) {
        root.innerHTML = this.html(ex);
        const area = $('#buildArea', root);
        const redraw = () => {
          area.innerHTML = L.ans.map((idx, k) => (
            '<button class="tile line" data-line="' + k + '">' + esc(L.ui.pool[idx].text) + '</button>'
          )).join('');
          area.classList.toggle('filled', L.ans.length > 0);
          $$('.tile[data-t]', root).forEach((b) => {
            const i = +b.getAttribute('data-t');
            b.classList.toggle('used', L.ui.pool[i].used);
          });
          $$('[data-line]', area).forEach((b) => {
            b.addEventListener('click', () => {
              const k = +b.getAttribute('data-line');
              const idx = L.ans[k];
              L.ui.pool[idx].used = false;
              L.ans.splice(k, 1);
              redraw();
              refreshMain();
              haptic();
            });
          });
          refreshMain();
        };
        $$('.tile[data-t]', root).forEach((b) => {
          b.addEventListener('click', () => {
            const i = +b.getAttribute('data-t');
            if (L.ui.pool[i].used) return;
            L.ui.pool[i].used = true;
            L.ans.push(i);
            redraw();
            haptic();
          });
        });
        redraw();
      },
      check(ex) {
        const made = L.ans.map((i) => L.ui.pool[i].text).join(' ');
        const ok = norm(made) === norm(ex.tiles.join(' '));
        return { ok: ok, correctText: ex.tiles.join(' ') };
      }
    },

    /* ---------------- yozma tarjima ---------------- */
    translate: {
      html(ex) {
        return '<p class="q-title">' + esc(ex.q) + '</p>' +
          '<p class="q-sub">' + courseNameUz() + ' yozing. Katta-kichik harf va tinish belgilari muhim emas.</p>' +
          '<input class="field" id="ansInput" autocomplete="off" autocapitalize="sentences" spellcheck="false" placeholder="Javobni yozing…">';
      },
      mount(ex, step, root) {
        const inp = $('#ansInput', root);
        inp.addEventListener('input', () => {
          L.ans = inp.value;
          refreshMain();
        });
        inp.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' && isAnswerReady()) { submitAnswer(); }
        });
        setTimeout(() => { try { inp.focus(); } catch (e) {} }, 120);
      },
      check(ex) {
        const given = norm(L.ans);
        const ok = (ex.answers || []).some((a) => norm(a) === given);
        const inp = $('#ansInput', el.scroll);
        if (inp) inp.classList.add(ok ? 'ok' : 'bad');
        return { ok: ok, correctText: (ex.answers || [])[0] || '' };
      }
    },

    /* ---------------- tinglab yozish ---------------- */
    listen: {
      html(ex) {
        return '<p class="q-title">' + esc(ex.q) + '</p>' +
          '<div class="audio-big">' +
          '<button class="speaker" id="spk">' + ICON.speaker.replace('width="19" height="19"', 'width="36" height="36"') + '</button>' +
          '<div class="audio-hint">' + (canTts() ? 'Tinglash uchun bosing' : 'Ovoz mavjud emas') +
          ' · <button class="linkbtn" id="peek" style="background:none;font-weight:800;color:var(--teal);text-decoration:underline">matnni ko\'rsatish</button></div>' +
          '<div id="peekBox" class="speak-target hidden" style="font-size:17px"></div>' +
          '</div>' +
          '<input class="field" id="ansInput" autocomplete="off" autocapitalize="sentences" spellcheck="false" placeholder="Eshitganingizni yozing…">';
      },
      mount(ex, step, root) {
        const inp = $('#ansInput', root);
        const spk = $('#spk', root);
        const play = () => {
          if (canTts()) {
            speak(ex.audio || (ex.answers || [])[0]);
            spk.classList.add('playing');
            setTimeout(() => spk.classList.remove('playing'), 900);
          } else {
            openPeek();
          }
          haptic();
        };
        const openPeek = () => {
          const box = $('#peekBox', root);
          if (!box) return;
          box.textContent = ex.audio || (ex.answers || [])[0] || '';
          box.classList.remove('hidden');
        };
        spk.addEventListener('click', play);
        $('#peek', root).addEventListener('click', openPeek);
        inp.addEventListener('input', () => { L.ans = inp.value; refreshMain(); });
        inp.addEventListener('keydown', (e) => { if (e.key === 'Enter' && isAnswerReady()) submitAnswer(); });
        setTimeout(play, 260);
      },
      check(ex) {
        const given = norm(L.ans);
        const ok = (ex.answers || []).some((a) => norm(a) === given);
        const inp = $('#ansInput', el.scroll);
        if (inp) inp.classList.add(ok ? 'ok' : 'bad');
        return { ok: ok, correctText: (ex.answers || [])[0] || ex.audio || '' };
      }
    },

    /* ---------------- juftlash ---------------- */
    match: {
      html(ex) {
        if (!L.ui.left) {
          L.ui.left = shuffle(ex.pairs);
          L.ui.right = shuffle(ex.pairs);
          L.ui.selL = -1; L.ui.selR = -1;
          L.ui.matchedL = {}; L.ui.matchedR = {};
          L.ui.errors = 0; L.ui.matchDone = false;
        }
        const left = L.ui.left;
        const right = L.ui.right;
        return '<p class="q-title">Juftlarni toping</p>' +
          '<p class="q-sub">Chet tilidagi so\'zni o\'zbekcha tarjimasi bilan bog\'lang.</p>' +
          '<div class="match"><div class="col" id="colL">' + left.map((p, i) => (
            '<button class="mcard" data-side="l" data-i="' + i + '">' + esc(p[0]) + '</button>'
          )).join('') + '</div><div class="col" id="colR">' + right.map((p, i) => (
            '<button class="mcard" data-side="r" data-i="' + i + '">' + esc(p[1]) + '</button>'
          )).join('') + '</div></div>';
      },
      mount(ex, step, root) {
        root.innerHTML = this.html(ex);
        const total = ex.pairs.length;

        const tryMatch = () => {
          if (L.ui.selL < 0 || L.ui.selR < 0) return;
          const l = L.ui.left[L.ui.selL];
          const r = L.ui.right[L.ui.selR];
          const elL = $('[data-side="l"][data-i="' + L.ui.selL + '"]', root);
          const elR = $('[data-side="r"][data-i="' + L.ui.selR + '"]', root);
          const li = L.ui.selL;
          const ri = L.ui.selR;
          if (l[0] === r[0]) {
            L.ui.selL = -1;
            L.ui.selR = -1;
            elL.classList.remove('sel');
            elR.classList.remove('sel');
            elL.classList.add('done');
            elR.classList.add('done');
            L.ui.matchedL[li] = true;
            L.ui.matchedR[ri] = true;
            haptic();
            if (Object.keys(L.ui.matchedL).length === total) {
              L.ui.matchDone = true;
              refreshMain();
              setTimeout(() => { if (!L.answered) submitAnswer(); }, 420);
            }
          } else {
            L.ui.errors++;
            if (elL) { elL.classList.add('shake'); setTimeout(() => elL.classList.remove('shake'), 340); }
            if (elR) { elR.classList.add('shake'); setTimeout(() => elR.classList.remove('shake'), 340); }
            elL.classList.remove('sel');
            elR.classList.remove('sel');
            L.ui.selL = -1;
            L.ui.selR = -1;
            haptic('bad');
          }
        };

        $$('.mcard', root).forEach((b) => {
          b.addEventListener('click', () => {
            const side = b.getAttribute('data-side');
            const i = +b.getAttribute('data-i');
            if (side === 'l') {
              if (L.ui.matchedL[i]) return;
              $$('[data-side="l"]', root).forEach((x) => x.classList.remove('sel'));
              L.ui.selL = i;
              b.classList.add('sel');
            } else {
              if (L.ui.matchedR[i]) return;
              $$('[data-side="r"]', root).forEach((x) => x.classList.remove('sel'));
              L.ui.selR = i;
              b.classList.add('sel');
            }
            haptic();
            tryMatch();
          });
        });
        refreshMain();
      },
      check(ex) {
        const ok = (L.ui.errors || 0) <= 1;
        return { ok: ok, correctText: ex.pairs.map((p) => p[0] + ' — ' + p[1]).join('; ') };
      }
    },

    /* ---------------- talaffuz ---------------- */
    speak: {
      html(ex) {
        return '<p class="q-title">Ovoz chiqarib o\'qing</p>' +
          '<div class="audio-big">' +
          '<div class="speak-target">' + esc(ex.text) + '</div>' +
          '<div class="speak-uz">' + esc(ex.uz || '') + '</div>' +
          (canTts() ? '<button class="spk" id="spkSmall" style="width:42px;height:42px;border-radius:14px">' + ICON.speaker + '</button>' : '') +
          (SR ? '<button class="mic-big" id="mic">' + ICON.mic + '</button>' : '') +
          '<div class="audio-hint" id="speakHint">' +
          (SR ? 'Mikrofonni bosing va gapni ayting' : 'Gapni ovoz chiqarib o\'qing, so\'ng «Aytdim» ni bosing') +
          '</div></div>' +
          '<button class="btn ghost' + (SR ? ' hidden' : '') + '" id="saidOk">Aytdim ✓</button>' +
          (SR ? '<div id="heardBox" class="note hidden"></div>' : '');
      },
      mount(ex, step, root) {
        L.ui.heard = null;
        L.ui.selfOk = false;
        const spk = $('#spkSmall', root);
        if (spk) spk.addEventListener('click', () => { speak(ex.text); haptic(); });

        const said0 = $('#saidOk', root);
        const mic = $('#mic', root);
        if (mic && SR) {
          let rec = null;
          let listening = false;
          mic.addEventListener('click', () => {
            if (listening) { try { rec.stop(); } catch (e) {} return; }
            const fallback = () => {
              listening = false;
              mic.classList.remove('rec');
              $('#speakHint', root).textContent = 'Ovoz aniqlanmadi — «Aytdim» bilan davom eting';
              if (said) said.classList.remove('hidden');
            };
            let watchdog = 0;
            try {
              rec = new SR();
              rec.lang = courseLang();
              rec.interimResults = false;
              rec.maxAlternatives = 1;
              rec.onstart = () => {
                listening = true;
                mic.classList.add('rec');
                $('#speakHint', root).textContent = 'Tinglayapman… gapiring';
              };
              rec.onresult = (ev) => {
                clearTimeout(watchdog);
                const heard = ev.results[0][0].transcript || '';
                L.ui.heard = heard;
                const box = $('#heardBox', root);
                if (box) { box.textContent = 'Eshitildi: ' + heard; box.classList.remove('hidden'); }
                $('#speakHint', root).textContent = 'Tekshirish uchun tugmani bosing';
                refreshMain();
              };
              rec.onerror = () => { clearTimeout(watchdog); fallback(); };
              rec.onend = () => {
                clearTimeout(watchdog);
                listening = false;
                mic.classList.remove('rec');
              };
              rec.start();
              L.ui.stopRec = () => { clearTimeout(watchdog); try { rec.stop(); } catch (e) {} };
              /* javob kelmasa ham dars to'xtab qolmasin */
              watchdog = setTimeout(() => {
                try { rec.stop(); } catch (e) {}
                fallback();
              }, 5000);
              haptic();
            } catch (e) {
              clearTimeout(watchdog);
              fallback();
            }
          });
        }

        const said = said0;
        if (said) said.addEventListener('click', () => {
          L.ui.selfOk = true;
          said.textContent = 'Aytdim ✓ (tanlandi)';
          said.classList.add('green');
          refreshMain();
          haptic();
        });
      },
      check(ex) {
        if (L.ui.heard) {
          const sim = similar(L.ui.heard, ex.text);
          const ok = sim >= 0.6;
          return { ok: ok, correctText: ex.text };
        }
        return { ok: !!L.ui.selfOk, correctText: ex.text };
      }
    }
  };

  /* ===================================================================
     14. ISHGA TUSHIRISH
     =================================================================== */
  /* Tashqi havoladan til tanlash: /tillar/?c=en  yoki  #en  yoki Telegram start_param */
  function wantedCourse() {
    try {
      const qs = new URLSearchParams(location.search).get('c');
      const hs = (location.hash || '').replace(/^#\/?/, '');
      const cand = [qs, hs].filter(Boolean);
      for (let i = 0; i < cand.length; i++) {
        const c = courseById(cand[i]);
        if (c) return c.id;
      }
      if (inTg && tg && tg.initDataUnsafe && tg.initDataUnsafe.start_param) {
        const c2 = courseById(tg.initDataUnsafe.start_param);
        if (c2) return c2.id;
      }
    } catch (e) { /* jim */ }
    return '';
  }

  async function boot() {
    mount();
    applyTheme();
    loadState();
    R.course = S.lastCourse;
    R.level = S.lastLevel;

    el.scroll.innerHTML = '<div class="screen" style="align-items:center;justify-content:center;min-height:70vh;display:flex;flex-direction:column;gap:14px">' +
      mascot('happy', 90) + '<p style="font-weight:800;color:var(--muted)">Darslar yuklanmoqda…</p></div>';

    try {
      await loadData();
    } catch (e) {
      el.scroll.innerHTML = '<div class="screen" style="padding:30px 10px;text-align:center">' +
        mascot('sad', 80) + '<h2 style="margin:12px 0 6px">Darslar yuklanmadi</h2>' +
        '<p style="color:var(--muted);font-weight:600;font-size:13.5px;line-height:1.5">data/ papkasidagi JSON fayllar topilmadi. ' +
        'Ilovani server orqali oching (masalan <b>python3 -m http.server</b>).</p></div>';
      return;
    }

    const want = wantedCourse();
    if (want) {
      const wc = courseById(want);
      const firstActive = (wc.levels || []).filter((l) => l.status === 'active')[0];
      if (wc.status === 'active' && firstActive) {
        S.lastCourse = want;
        S.lastLevel = firstActive.id;
        R.course = want;
        R.level = firstActive.id;
        save();
        go('map');
      } else {
        S.lastCourse = want;
        R.course = want;
        save();
        go('home');
        setTimeout(() => toast('Bu kurs hozircha tayyorlanmoqda'), 400);
      }
    } else {
      const course = courseById(S.lastCourse);
      const lvl = levelById(S.lastCourse, S.lastLevel);
      go(course && lvl && lvl.status === 'active' ? 'map' : 'home');
    }

    if (inTg) {
      try {
        tg.ready();
        tg.expand();
        if (tg.setHeaderColor) tg.setHeaderColor('secondary_bg_color');
        if (tg.BackButton) {
          tg.BackButton.onClick(() => {
            if (R.name === 'lesson') confirmQuit();
            else if (R.name === 'map') go('home');
          });
        }
      } catch (e) { /* jim */ }
    }

    let rt = 0;
    window.addEventListener('resize', () => {
      clearTimeout(rt);
      rt = setTimeout(() => { if (R.name === 'map') drawWires(); }, 120);
    });
    window.addEventListener('orientationchange', () => setTimeout(() => { if (R.name === 'map') drawWires(); }, 260));

    if (window.matchMedia) {
      try {
        window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
          if (!inTg) applyTheme();
        });
      } catch (e) { /* jim */ }
    }

    /* Sinov/avtomatlashtirish uchun kichik ko'prik */
    window.__TILLAR__ = {
      state: () => S,
      lessons: () => LESSONS,
      courses: () => COURSES,
      route: () => R,
      step: () => { const st = stepOf(); return st ? { kind: st.kind, ex: st.ex || null, i: L.i, total: L.steps.length } : null; },
      steps: () => L.steps.map((st) => ({ kind: st.kind, review: !!st.review, id: st.ex ? st.ex.id : null })),
      start: (id) => startLesson(id),
      review: () => startReview(),
      due: (c) => dueReviewList(c),
      go: go
    };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
