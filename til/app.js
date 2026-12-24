// Olam TA’LIM — interaktiv til o‘rganish (ingliz, rus, turk). XP, streak, jon va reyting yo‘q — faqat o‘rganish.
const tg = window.Telegram?.WebApp;
try { tg?.ready(); tg?.expand(); tg?.setHeaderColor?.('#ffffff'); tg?.setBackgroundColor?.('#ffffff'); } catch { }
import { shuffle, pick, norm, hash, makeLessons, buildLesson } from './engine.js?v=t2';
const V = 't2';
const app = document.getElementById('app');

// ---------------------------------------------------------------- kurslar
const COURSES = [
  { id: 'en', name: 'Ingliz tili', flag: '🇬🇧', native: 'English', voice: 'en-US', adj: 'Inglizcha', to: 'inglizchaga', ready: ['a1', 'a2', 'b1', 'b2'] },
  { id: 'ru', name: 'Rus tili', flag: '🇷🇺', native: 'Русский', voice: 'ru-RU', adj: 'Ruscha', to: 'ruschaga', ready: ['a1', 'a2', 'b1', 'b2'] },
  { id: 'tr', name: 'Turk tili', flag: '🇹🇷', native: 'Türkçe', voice: 'tr-TR', adj: 'Turkcha', to: 'turkchaga', ready: ['a1', 'a2', 'b1', 'b2'] }
];
const LEVELS = ['a1', 'a2', 'b1', 'b2'];
const LVN = { a1: 'Boshlang‘ich', a2: 'Elementar', b1: 'O‘rta', b2: 'Yuqori o‘rta' };
const course = id => COURSES.find(c => c.id === id);

// ---------------------------------------------------------------- yordamchilar
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const S = p => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
const IC = {
  back: S('<path d="M15 18l-6-6 6-6"/>'), close: S('<path d="M6 6l12 12M18 6L6 18"/>'), next: S('<path d="M9 6l6 6-6 6"/>'),
  sound: S('<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/>'),
  slow: S('<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.5 9.5a3.5 3.5 0 0 1 0 5"/>'),
  check: S('<path d="M5 12.5l4.5 4.5L19 7.5"/>'), x: S('<path d="M6 6l12 12M18 6L6 18"/>'),
  lock: S('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'),
  play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l11-6.5z"/></svg>',
  book: S('<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5"/>'), flag: S('<path d="M5 21V4h11l-1.5 4L16 12H5"/>')
};
function toast(t) { document.querySelector('.toast')?.remove(); const d = document.createElement('div'); d.className = 'toast'; d.textContent = t; document.body.appendChild(d); setTimeout(() => d.remove(), 2600); }
function confirmBox(text) { return new Promise(r => { try { if (tg?.showConfirm && tg.initData) return tg.showConfirm(text, ok => r(!!ok)); } catch { } r(window.confirm(text)); }); }

// ---------------------------------------------------------------- ma’lumotlar
const levelCache = {};
async function loadLevel(c, l) {
  const key = c + '-' + l; if (levelCache[key]) return levelCache[key];
  if (!course(c)?.ready.includes(l)) return null;
  const m = await import(`./data/${key}.js?v=${V}`);
  const topics = m.default.map((t, ti) => {
    const items = t.items.trim().split('\n').map(s => s.trim()).filter(Boolean).map((line, i) => {
      const [en, uz, ex, exu, pic, note, say] = line.split('|').map(x => (x || '').trim());
      return { en, uz, ex, exu, pic, note, say: say || en, i, t: ti };
    });
    return { title: t.t, desc: t.d, items, lessons: makeLessons(items) };
  });
  return (levelCache[key] = { c, l, topics, pool: topics.flatMap(t => t.items) });
}
// ---------------------------------------------------------------- progress (qurilma + Telegram bulut)
const KEY = 'onetil:v1', CKEY = 'til_v1';
let P = (() => { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch { return {}; } })();
const cloudOK = () => { try { return !!(tg?.initData && tg.CloudStorage && tg.isVersionAtLeast?.('6.9')); } catch { return false; } };
function saveP() {
  P.ts = Date.now();
  try { localStorage.setItem(KEY, JSON.stringify(P)); } catch { }
  if (cloudOK()) try { tg.CloudStorage.setItem(CKEY, JSON.stringify(P), () => { }); } catch { }
}
function cloudLoad() {
  return new Promise(res => {
    if (!cloudOK()) return res(false);
    const tm = setTimeout(() => res(false), 2500);
    try {
      tg.CloudStorage.getItem(CKEY, (err, v) => {
        clearTimeout(tm); if (err || !v) return res(false);
        try {
          const R = JSON.parse(v); let ch = false;
          for (const c of Object.keys(R)) {
            if (c === 'ts' || c === 'last' || typeof R[c] !== 'object') continue;
            P[c] = P[c] || {};
            for (const l of Object.keys(R[c])) { const a = P[c][l] || [], b = R[c][l] || []; const m = Array.from({ length: Math.max(a.length, b.length) }, (_, i) => Math.max(a[i] || 0, b[i] || 0)); if (JSON.stringify(m) !== JSON.stringify(a)) ch = true; P[c][l] = m; }
          }
          if (R.last && (!P.last || (R.last.ts || 0) > (P.last.ts || 0))) { P.last = R.last; ch = true; }
          if (ch) { try { localStorage.setItem(KEY, JSON.stringify(P)); } catch { } }
          res(ch);
        } catch { res(false); }
      });
    } catch { clearTimeout(tm); res(false); }
  });
}
const doneArr = (c, l) => ((P[c] = P[c] || {})[l] = P[c][l] || []);
function markDone(c, l, t, i, score) {
  const d = doneArr(c, l); if ((d[t] || 0) < i + 1) d[t] = i + 1;
  P.last = { c, l, t, i, score, ts: Date.now() }; saveP();
}
// qulflar: mavzu oldingisi tugaguncha yopiq; dars oldingisi tugaguncha yopiq
async function levelOpen(c, l) {
  const li = LEVELS.indexOf(l); if (li <= 0) return true;
  const prev = await loadLevel(c, LEVELS[li - 1]); if (!prev) return false;
  return levelComplete(prev) && await levelOpen(c, LEVELS[li - 1]);
}
const levelComplete = L => L.topics.every((t, ti) => (doneArr(L.c, L.l)[ti] || 0) >= t.lessons.length);
const topicOpen = (L, t, lvOpen) => lvOpen && (t === 0 || (doneArr(L.c, L.l)[t - 1] || 0) >= L.topics[t - 1].lessons.length);
function nextLesson(L) {
  const d = doneArr(L.c, L.l);
  for (let t = 0; t < L.topics.length; t++) { const n = d[t] || 0; if (n < L.topics[t].lessons.length) return { t, i: n }; }
  return null;
}
async function currentLevel(c) {
  const C = course(c);
  for (const l of LEVELS) { const L = await loadLevel(c, l); if (!L) return l; if (!levelComplete(L)) return l; }
  return C.ready.at(-1) || 'a1';
}

// ---------------------------------------------------------------- audio: tayyor fayllar, bo‘lmasa qurilma ovozi
const canOpus = (() => { try { return !!new Audio().canPlayType('audio/ogg; codecs=opus'); } catch { return false; } })();
let curAudio = null, curBtn = null, voiceLang = 'en-US';
function stopAudio() { try { curAudio?.pause(); } catch { } curAudio = null; curBtn?.classList.remove('playing'); curBtn = null; try { speechSynthesis?.cancel(); } catch { } }
function ttsSpeak(text, slow) {
  if (!('speechSynthesis' in window)) { toast('Bu qurilmada ovoz ijro etib bo‘lmadi'); return; }
  const u = new SpeechSynthesisUtterance(text); u.lang = voiceLang; u.rate = slow ? .7 : .95;
  const v = speechSynthesis.getVoices().find(v => v.lang?.replace('_', '-').startsWith(voiceLang.slice(0, 2))); if (v) u.voice = v;
  speechSynthesis.cancel(); speechSynthesis.speak(u);
}
function speak(text, btn, slow = false, c = route.c) {
  stopAudio(); if (!text) return;
  if (btn) { curBtn = btn; btn.classList.add('playing'); }
  const done = () => { if (curBtn === btn) { btn?.classList.remove('playing'); curBtn = null; } };
  if (!canOpus) { ttsSpeak(text, slow); setTimeout(done, 900); return; }
  const a = new Audio(`audio/${c}/${hash(text)}.ogg`); curAudio = a;
  a.playbackRate = slow ? .72 : 1; a.onended = done;
  a.onerror = () => { if (curAudio === a) { ttsSpeak(text, slow); setTimeout(done, 900); } };
  a.play().catch(() => { if (curAudio === a) done(); });
}
const auBtn = (text, cls = '', slow = false) => `<button class="au ${cls}" data-say="${esc(text)}" ${slow ? 'data-slow="1"' : ''} aria-label="${slow ? 'Sekin tinglash' : 'Tinglash'}">${slow ? IC.slow : IC.sound}</button>`;
document.addEventListener('click', e => { const b = e.target.closest('[data-say]'); if (b) { e.stopPropagation(); speak(b.dataset.say, b, !!b.dataset.slow); } }, true);

// ---------------------------------------------------------------- yo‘nalish
let route = {};
function parse() {
  const p = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  if (p[0] === 'c' && course(p[1])) return { v: 'course', c: p[1], l: LEVELS.includes(p[2]) ? p[2] : null };
  if (p[0] === 'l' && course(p[1]) && LEVELS.includes(p[2])) return { v: 'lesson', c: p[1], l: p[2], t: +p[3] || 0, i: +p[4] || 0 };
  if (p[0] === 'v' && course(p[1]) && LEVELS.includes(p[2])) return { v: 'vocab', c: p[1], l: p[2], t: +p[3] || 0 };
  return { v: 'home' };
}
const go = h => { if (location.hash === h) render(); else location.hash = h; };
let lessonActive = null;
async function render() {
  stopAudio(); document.onkeydown = null;
  route = parse(); if (route.c) voiceLang = course(route.c).voice;
  try {
    if (route.v === 'home') return viewHome();
    if (route.v === 'course') return await viewCourse();
    if (route.v === 'vocab') return await viewVocab();
    if (route.v === 'lesson') return await viewLesson();
  } catch (e) { console.error(e); app.innerHTML = `<div class="wrap empty"><b>Xatolik yuz berdi</b>${esc(e.message)}<br><br><button class="btn" onclick="location.hash='#/'">Bosh sahifa</button></div>`; }
}
function backBtn(show, fn) {
  try { if (!tg?.BackButton) return; tg.BackButton.offClick(backBtn.fn || (() => { })); if (show) { backBtn.fn = fn; tg.BackButton.onClick(fn); tg.BackButton.show(); } else tg.BackButton.hide(); } catch { }
}

// ---------------------------------------------------------------- bosh sahifa
async function viewHome() {
  backBtn(true, () => { location.href = '../'; });
  const rows = [];
  try { await Promise.all(COURSES.flatMap(C => C.ready.map(l => loadLevel(C.id, l)))); } catch { }
  for (const C of COURSES) {
    let pr = '', pct = 0;
    if (C.ready.length) {
      let tot = 0, dn = 0;
      for (const l of C.ready) { const L = await loadLevel(C.id, l); L.topics.forEach((t, ti) => { tot += t.lessons.length; dn += Math.min(doneArr(C.id, l)[ti] || 0, t.lessons.length); }); }
      pct = tot ? Math.round(dn / tot * 100) : 0;
      pr = `<small>${C.ready.map(l => l.toUpperCase()).join(', ')} · ${dn}/${tot} dars</small><div class="bar"><i style="width:${pct}%"></i></div>`;
    }
    rows.push(`<button class="lc" ${C.ready.length ? `data-go="#/c/${C.id}"` : 'disabled'}><span class="fl">${C.flag}</span><span class="tx"><b>${C.name}</b>${C.ready.length ? pr : `<small>${C.native} · A1–B2</small>`}</span>${C.ready.length ? `<span class="go">${IC.next}</span>` : '<span class="soon">Tez orada</span>'}</button>`);
  }
  app.innerHTML = `<header class="top"><div class="wrap"><a class="brand" href="../"><img class="m" src="../assets/one-icon.png" alt=""><img class="w" src="../assets/one-text.png" alt="Olam"></a><h1></h1><span class="tag">TA’LIM</span></div></header>
  <main class="wrap"><section class="hero"><h2>Tillarni mashq qilib o‘rganing</h2><p>Qisqa darslar, darhol tekshiruv va o‘zbekcha izohlar. Har bir so‘z talaffuzi bilan.</p></section>
  <section class="langs">${rows.join('')}</section>
  <section class="how"><div><i>1</i><span><b>Yangi so‘zlar</b><small>So‘z, tarjima, talaffuz va misol gap bilan tanishasiz.</small></span></div>
  <div><i>2</i><span><b>7 xil mashq</b><small>Tarjima, rasm, juftlik, gap tuzish, tinglash, bo‘sh joy va talaffuz.</small></span></div>
  <div><i>3</i><span><b>Bosqichma-bosqich</b><small>Keyingi dars va mavzu oldingisini tugatgandan so‘ng ochiladi. Progress saqlanadi.</small></span></div></section></main>`;
  app.querySelectorAll('[data-go]').forEach(b => b.onclick = () => go(b.dataset.go));
}

// ---------------------------------------------------------------- kurs xaritasi
async function viewCourse() {
  const C = course(route.c); if (!C.ready.length) return go('#/');
  const l = route.l || await currentLevel(C.id);
  backBtn(true, () => go('#/'));
  const L = await loadLevel(C.id, l), lvOpen = L ? await levelOpen(C.id, l) : false;
  const tabs = [];
  for (const x of LEVELS) { const ok = C.ready.includes(x) && await levelOpen(C.id, x); tabs.push(`<button class="lv ${x === l ? 'on' : ''} ${ok ? '' : 'lock'}" data-lv="${x}"><b>${x.toUpperCase()}</b><small>${LVN[x]}</small></button>`); }
  let body = '';
  if (!L) body = `<div class="empty"><b>${l.toUpperCase()} — tayyorlanmoqda</b>Bu daraja darslari keyingi yangilanishda qo‘shiladi. Hozircha ${C.ready.map(x => x.toUpperCase()).join(', ')} darajasini o‘rganing.</div>`;
  else {
    const nx = lvOpen ? nextLesson(L) : null, d = doneArr(C.id, l);
    if (!lvOpen) body += `<div class="empty"><b>${l.toUpperCase()} hali yopiq</b>Avval ${LEVELS[LEVELS.indexOf(l) - 1].toUpperCase()} darajasidagi barcha mavzularni tugating.</div>`;
    else if (nx) body += `<button class="cont" data-les="${nx.t}/${nx.i}"><span class="tx"><small>${d.some(Boolean) ? 'Davom etish' : 'Boshlash'} · ${nx.t + 1}-mavzu</small><b>${esc(L.topics[nx.t].title)} — ${nx.i + 1}-dars</b></span><span class="pl">${IC.play}</span></button>`;
    else body += `<div class="cont" style="cursor:default"><span class="tx"><small>${l.toUpperCase()} yakunlandi</small><b>Barcha mavzular tugatildi</b></span><span class="pl">${IC.check}</span></div>`;
    L.topics.forEach((tp, t) => {
      const open = topicOpen(L, t, lvOpen), n = Math.min(d[t] || 0, tp.lessons.length), full = n >= tp.lessons.length;
      const nodes = tp.lessons.map((ls, i) => {
        const done = i < n, cur = open && i === n, can = open && i <= n;
        return `<button class="nd ${done ? 'done' : ''} ${cur ? 'cur' : ''} ${ls.type === 'rev' ? 'rev' : ''}" ${can ? `data-les="${t}/${i}"` : 'disabled'} aria-label="${i + 1}-dars${ls.type === 'rev' ? ' (takrorlash)' : ''}">${done ? IC.check : can ? (ls.type === 'rev' ? 'T' : i + 1) : IC.lock}</button>`;
      }).join('');
      body += `<section class="topic ${open ? '' : 'lock'} ${full ? 'full' : ''}" id="tp${t}"><div class="th"><span class="n">${full ? IC.check : t + 1}</span><span class="tx"><b>${esc(tp.title)}</b><small>${esc(tp.desc)} · ${n}/${tp.lessons.length} dars</small></span><button class="vb" data-voc="${t}">Lug‘at</button></div>
        ${open ? '' : `<div class="lockmsg">${IC.lock}<span>${t === 0 ? 'Oldingi darajani tugating' : `«${esc(L.topics[t - 1].title)}» mavzusini tugatgandan so‘ng ochiladi`}</span></div>`}
        <div class="path">${nodes}</div></section>`;
    });
    body += `<p class="legend">Raqamli doira — yangi so‘zlar darsi · T — takrorlash darsi</p>`;
  }
  app.innerHTML = `<header class="top"><div class="wrap"><button class="ib" data-back aria-label="Orqaga">${IC.back}</button><h1>${C.flag} ${C.name}</h1></div></header>
    <main class="wrap"><nav class="levels">${tabs.join('')}</nav>${body}</main>`;
  app.querySelector('[data-back]').onclick = () => go('#/');
  app.querySelectorAll('[data-lv]').forEach(b => b.onclick = () => go(`#/c/${C.id}/${b.dataset.lv}`));
  app.querySelectorAll('[data-les]').forEach(b => b.onclick = () => go(`#/l/${C.id}/${l}/${b.dataset.les}`));
  app.querySelectorAll('[data-voc]').forEach(b => b.onclick = () => go(`#/v/${C.id}/${l}/${b.dataset.voc}`));
  const nx = L && lvOpen ? nextLesson(L) : null;
  if (nx && nx.t > 0) requestAnimationFrame(() => document.getElementById('tp' + nx.t)?.scrollIntoView({ block: 'center' }));
}

// ---------------------------------------------------------------- lug‘at
async function viewVocab() {
  const C = course(route.c), L = await loadLevel(C.id, route.l); if (!L) return go(`#/c/${C.id}`);
  const tp = L.topics[route.t]; if (!tp) return go(`#/c/${C.id}/${route.l}`);
  backBtn(true, () => go(`#/c/${C.id}/${route.l}`));
  const n = doneArr(C.id, route.l)[route.t] || 0;
  const learned = new Set(tp.lessons.slice(0, n).flatMap(x => x.items || []).map(x => x.i));
  app.innerHTML = `<header class="top"><div class="wrap"><button class="ib" data-back aria-label="Orqaga">${IC.back}</button><h1>Lug‘at · ${esc(tp.title)}</h1><span class="tag">${learned.size}/${tp.items.length}</span></div></header>
    <main class="wrap"><div class="voc">${tp.items.map(it => `<div class="vi ${learned.has(it.i) ? '' : 'lock'}"><span class="pc">${it.pic || ''}</span><div><b>${esc(it.en)}</b><small>${esc(it.uz)}</small><em>${esc(it.ex)}</em></div>${auBtn(it.say)}</div>`).join('')}</div>
    <p class="legend">Xira so‘zlar hali o‘tilmagan darslarda</p></main>`;
  app.querySelector('[data-back]').onclick = () => go(`#/c/${C.id}/${route.l}`);
}

// ---------------------------------------------------------------- dars ekrani
const KIND = { tr_en: 'Tarjimani tanlang', tr_uz: 'Inglizchasini tanlang', pic: 'Rasmga mos so‘z', pairs: 'Juftlik', build: 'Gap tuzing', listen: 'Tinglang va tanlang', listen_s: 'Gapni tinglang', blank: 'Bo‘sh joyni to‘ldiring', pron: 'To‘g‘ri talaffuz', intro: 'Yangi so‘z' };
async function viewLesson() {
  const C = course(route.c), L = await loadLevel(C.id, route.l);
  if (!L || !L.topics[route.t] || !L.topics[route.t].lessons[route.i]) return go(`#/c/${C.id}`);
  const lvOpen = await levelOpen(C.id, route.l), d = doneArr(C.id, route.l);
  if (!topicOpen(L, route.t, lvOpen) || route.i > (d[route.t] || 0)) { toast('Bu dars hali yopiq'); return go(`#/c/${C.id}/${route.l}`); }
  const tp = L.topics[route.t], ls = tp.lessons[route.i], built = buildLesson(L, route.t, route.i);
  const steps = [...built.intro.map(it => ({ type: 'intro', it })), ...built.qs];
  const S0 = { steps, pos: 0, results: [], wrong: new Map(), total: steps.length, firstTotal: built.qs.length, firstOk: 0 };
  const quit = async () => { if (S0.pos === 0 || await confirmBox('Darsdan chiqasizmi? Bu dars natijasi saqlanmaydi.')) go(`#/c/${C.id}/${route.l}`); };
  backBtn(true, quit);
  app.innerHTML = `<div class="les"><div class="lt"><button class="ib" data-q aria-label="Chiqish">${IC.close}</button><div class="pbar"><i></i></div></div><div class="lb"></div><footer class="lf"><div class="in"></div></footer></div>`;
  app.querySelector('[data-q]').onclick = quit;
  const body = app.querySelector('.lb'), foot = app.querySelector('.lf'), fin = foot.querySelector('.in'), bar = app.querySelector('.pbar i');
  const setBar = () => { bar.style.width = Math.round(S0.pos / S0.steps.length * 100) + '%'; };
  let onEnter = null; document.onkeydown = e => { if (e.key === 'Enter' && onEnter) { e.preventDefault(); onEnter(); } else if (/^[1-5]$/.test(e.key)) body.querySelectorAll('.opts .op, .prons .pr')[+e.key - 1]?.click(); };
  const footBtn = (label, fn, disabled = false, cls = '') => { foot.className = 'lf'; fin.innerHTML = `<button class="btn ${cls}" ${disabled ? 'disabled' : ''}>${label}</button>`; const b = fin.querySelector('button'); b.onclick = fn; onEnter = disabled ? null : fn; return b; };
  const feedback = (ok, title, line, note) => {
    foot.className = 'lf ' + (ok ? 'ok' : 'bad');
    fin.innerHTML = `<div class="fb"><span class="ic">${ok ? IC.check : IC.x}</span><div><b>${title}</b>${line ? `<p>${line}</p>` : ''}${note ? `<small>${note}</small>` : ''}</div></div><button class="btn">DAVOM ETISH</button>`;
    const b = fin.querySelector('button'); onEnter = () => { onEnter = null; next(); }; b.onclick = onEnter; b.focus({ preventScroll: true });
  };
  const PRAISE = ['To‘g‘ri!', 'Zo‘r!', 'Barakalla!', 'Aynan shunday!', 'Juda yaxshi!'];
  const explain = it => `«${it.en}» — «${it.uz}».` + (it.note ? ' ' + it.note : '');
  const answer = (q, ok, correctHtml) => {
    const first = !q.retry;
    if (first) { S0.results.push({ q, ok }); if (ok) S0.firstOk++; }
    if (!ok) { S0.wrong.set(q.it || q, q); if ((q.retry || 0) < 2) S0.steps.push({ ...q, retry: (q.retry || 0) + 1, opts: q.opts ? shuffle(q.opts) : q.opts, bank: q.bank ? shuffle(q.bank) : q.bank }); }
    if (ok) feedback(true, pick(PRAISE), q.it && (q.type === 'build' || q.type === 'listen_s') ? `«${esc(q.it.ex)}» — ${esc(q.it.exu)}` : '', '');
    else feedback(false, 'Noto‘g‘ri', `To‘g‘ri javob: <em>${correctHtml}</em>`, q.it ? esc(explain(q.it)) : '');
    if (q.it && (q.type === 'tr_en' || q.type === 'listen' || q.type === 'pic' || q.type === 'blank' || q.type === 'tr_uz')) setTimeout(() => speak(q.it.say), 150);
  };
  function mcq(q, label, optText, correct, opts = q.opts, extraCls = '') {
    body.insertAdjacentHTML('beforeend', `<div class="opts ${extraCls}">${opts.map((o, k) => `<button class="op" data-k="${k}"><span class="k">${k + 1}</span><span>${esc(optText(o))}</span></button>`).join('')}</div>`);
    footBtn('JAVOBNI TANLANG', null, true);
    body.querySelectorAll('.op').forEach(b => b.onclick = () => {
      const o = opts[+b.dataset.k], ok = o === correct;
      body.querySelectorAll('.op').forEach(x => { x.disabled = true; const oo = opts[+x.dataset.k]; if (oo === correct) x.classList.add('ok'); else if (x === b) x.classList.add('bad'); else x.classList.add('dim'); });
      answer(q, ok, esc(optText(correct)));
    });
  }
  function next() {
    stopAudio(); S0.pos++; setBar();
    if (S0.pos >= S0.steps.length) return finish();
    show(S0.steps[S0.pos]);
  }
  function show(q) {
    body.innerHTML = ''; onEnter = null; foot.className = 'lf';
    const it = q.it;
    if (q.type === 'intro') {
      body.innerHTML = `<div class="kind">${KIND.intro}</div><div class="card"><span class="new">YANGI</span>${it.pic ? `<div class="pc">${it.pic}</div>` : ''}
        <div class="en"><b>${esc(it.en)}</b>${auBtn(it.say)}${auBtn(it.say, 'sl', true)}</div><div class="uz">${esc(it.uz)}</div>
        <div class="ex"><div><b>${esc(it.ex)}</b><small>${esc(it.exu)}</small></div>${auBtn(it.ex)}</div>${it.note ? `<div class="nt">💡 ${esc(it.note)}</div>` : ''}</div>`;
      footBtn('DAVOM ETISH', () => next());
      setTimeout(() => speak(it.say, body.querySelector('.au')), 250);
      return;
    }
    body.insertAdjacentHTML('beforeend', `<div class="kind">${q.type === 'tr_uz' ? C.adj + 'sini tanlang' : KIND[q.type]}${q.retry ? ' · takror' : ''}</div>`);
    if (q.type === 'tr_en') {
      body.insertAdjacentHTML('beforeend', `<h2 class="q">Bu nima degani?</h2><div class="prompt">${auBtn(it.say)}<span class="w">${esc(it.en)}</span></div>`);
      mcq(q, '', o => o.uz, it); setTimeout(() => speak(it.say, body.querySelector('.au')), 200);
    } else if (q.type === 'tr_uz') {
      body.insertAdjacentHTML('beforeend', `<h2 class="q">${C.adj} qanday bo‘ladi?</h2><div class="prompt"><span class="w">${esc(it.uz)}</span></div>`);
      mcq(q, '', o => o.en, it);
    } else if (q.type === 'pic') {
      body.insertAdjacentHTML('beforeend', `<h2 class="q">Rasmga mos so‘zni tanlang</h2><div class="pic">${it.pic}</div>`);
      mcq(q, '', o => o.en, it, q.opts, 'g2');
    } else if (q.type === 'listen') {
      body.insertAdjacentHTML('beforeend', `<h2 class="q">Eshitganingizni tanlang</h2><div style="display:flex;gap:12px;justify-content:center">${auBtn(it.say, 'big')}${auBtn(it.say, 'big sl', true)}</div>`);
      mcq(q, '', o => o.en, it); setTimeout(() => speak(it.say, body.querySelector('.au')), 250);
    } else if (q.type === 'listen_s') {
      body.insertAdjacentHTML('beforeend', `<h2 class="q">Qaysi gap aytildi?</h2><div style="display:flex;gap:12px;justify-content:center">${auBtn(it.ex, 'big')}${auBtn(it.ex, 'big sl', true)}</div>`);
      mcq(q, '', o => o.ex, it); setTimeout(() => speak(it.ex, body.querySelector('.au')), 250);
    } else if (q.type === 'blank') {
      const s = esc(it.ex).replace(new RegExp(q.re.source, 'iu'), '<u>&nbsp;</u>');
      body.insertAdjacentHTML('beforeend', `<h2 class="q">Bo‘sh joyga mos so‘zni qo‘ying</h2><div class="sent">${s}<small>${esc(it.exu)}</small></div>`);
      mcq(q, '', o => o.en, it, q.opts, q.opts.every(o => o.en.length < 14) ? 'g2' : '');
    } else if (q.type === 'pron') {
      body.insertAdjacentHTML('beforeend', `<h2 class="q">«${esc(it.en)}» qanday talaffuz qilinadi?</h2><p style="margin:-8px 0 18px;color:var(--sub)">Har birini tinglab, to‘g‘risini tanlang.</p>
        <div class="prons">${q.opts.map((o, k) => `<button class="pr" data-k="${k}">${IC.sound}<span>${'ABC'[k]}</span></button>`).join('')}</div>`);
      let sel = -1; const chk = footBtn('TEKSHIRISH', () => { if (sel < 0) return; const ok = q.opts[sel] === it; body.querySelectorAll('.pr').forEach((x, k) => { x.disabled = true; x.classList.remove('sel'); if (q.opts[k] === it) x.classList.add('ok'); else if (k === sel) x.classList.add('bad'); }); answer(q, ok, `${'ABC'[q.opts.indexOf(it)]} variant`); }, true);
      body.querySelectorAll('.pr').forEach(b => b.onclick = () => { if (b.disabled) return; sel = +b.dataset.k; speak(q.opts[sel].say, b); body.querySelectorAll('.pr').forEach(x => x.classList.toggle('sel', x === b)); chk.disabled = false; onEnter = chk.onclick; });
    } else if (q.type === 'build') {
      body.insertAdjacentHTML('beforeend', `<h2 class="q">Gapni ${C.to} tarjima qiling</h2><div class="prompt">${auBtn(it.ex, 'sl')}<span class="w" style="font-size:18px">${esc(it.exu)}</span></div><div class="ans"></div><div class="bank">${q.bank.map((w, k) => `<button class="tk" data-k="${k}">${esc(w)}</button>`).join('')}</div>`);
      const ans = body.querySelector('.ans'), picked = [];
      const chk = footBtn('TEKSHIRISH', () => {
        const got = picked.map(k => q.bank[k]).join(' '), ok = norm(got) === norm(q.ans.join(' '));
        body.querySelectorAll('.tk').forEach(x => x.disabled = true);
        answer(q, ok, esc(it.ex));
      }, true);
      const redraw = () => { ans.innerHTML = picked.map((k, j) => `<button class="tk" data-j="${j}">${esc(q.bank[k])}</button>`).join(''); body.querySelectorAll('.bank .tk').forEach(b => b.classList.toggle('used', picked.includes(+b.dataset.k))); chk.disabled = !picked.length; onEnter = picked.length ? chk.onclick : null; ans.querySelectorAll('.tk').forEach(b => b.onclick = () => { if (foot.classList.contains('ok') || foot.classList.contains('bad')) return; picked.splice(+b.dataset.j, 1); redraw(); }); };
      body.querySelectorAll('.bank .tk').forEach(b => b.onclick = () => { if (b.disabled || picked.includes(+b.dataset.k)) return; picked.push(+b.dataset.k); redraw(); });
    } else if (q.type === 'pairs') {
      body.insertAdjacentHTML('beforeend', `<h2 class="q">Juftlarini toping</h2><div class="pairs"><div class="col">${q.left.map((x, k) => `<button class="op" data-s="l" data-k="${k}">${esc(x.en)}</button>`).join('')}</div><div class="col">${q.right.map((x, k) => `<button class="op" data-s="r" data-k="${k}">${esc(x.uz)}</button>`).join('')}</div></div>`);
      footBtn('JUFTLARNI TOPING', null, true);
      let selL = null, selR = null, left = q.items.length, mistakes = 0;
      const tryMatch = () => {
        if (!selL || !selR) return;
        const a = q.left[+selL.dataset.k], b = q.right[+selR.dataset.k], L1 = selL, R1 = selR; selL = selR = null;
        if (a === b) { [L1, R1].forEach(x => { x.classList.remove('sel'); x.classList.add('ok'); x.disabled = true; setTimeout(() => { x.classList.remove('ok'); x.classList.add('gone'); }, 350); }); left--; if (left === 0) { const ok = mistakes === 0; if (!q.retry) { S0.results.push({ q, ok }); if (ok) S0.firstOk++; } if (!ok) S0.wrong.set(q, q); feedback(true, ok ? 'Hammasi to‘g‘ri!' : 'Juftlar topildi', '', mistakes ? `Xatolar soni: ${mistakes}` : ''); } }
        else { mistakes++; [L1, R1].forEach(x => { x.classList.remove('sel'); x.classList.add('bad'); setTimeout(() => x.classList.remove('bad'), 450); }); }
      };
      body.querySelectorAll('.pairs .op').forEach(b => b.onclick = () => {
        if (b.disabled) return;
        if (b.dataset.s === 'l') { selL?.classList.remove('sel'); selL = b; speak(q.left[+b.dataset.k].say); } else { selR?.classList.remove('sel'); selR = b; }
        b.classList.add('sel'); tryMatch();
      });
    }
  }
  function finish() {
    document.onkeydown = null; backBtn(true, () => go(`#/c/${C.id}/${route.l}`));
    const pct = S0.firstTotal ? Math.round(S0.firstOk / S0.firstTotal * 100) : 100;
    markDone(C.id, route.l, route.t, route.i, pct);
    const mist = [...S0.wrong.values()];
    const lastInTopic = route.i + 1 >= tp.lessons.length, nxt = nextLesson(L);
    const topicDone = lastInTopic && route.t + 1 < L.topics.length;
    app.innerHTML = `<main class="wrap"><section class="res"><div class="big">${IC.check}</div><h2>${lastInTopic ? 'Mavzu yakunlandi!' : 'Dars tugadi!'}</h2><p>${esc(tp.title)} · ${route.i + 1}-dars${ls.type === 'rev' ? ' (takrorlash)' : ''}</p>
      ${topicDone ? `<p style="margin-top:8px;color:var(--pri);font-weight:700">Keyingi mavzu ochildi: «${esc(L.topics[route.t + 1].title)}»</p>` : ''}</section>
      <div class="stats"><div><b>${pct}%</b><small>Aniqlik</small></div><div><b>${S0.firstOk}/${S0.firstTotal}</b><small>Birinchi urinishda</small></div><div><b>${built.intro.length}</b><small>Yangi so‘z</small></div></div>
      ${mist.length ? `<section class="mist"><h3>Xatolar ustida ishlang (${mist.length})</h3>${mist.map(q => q.type === 'pairs' ? `<div class="mi"><div><b>Juftlik mashqi</b><small>${q.items.map(x => `${esc(x.en)} — ${esc(x.uz)}`).join(' · ')}</small></div></div>` : `<div class="mi"><div><b>${esc(q.type === 'build' || q.type === 'listen_s' ? q.it.ex : q.it.en)}</b><small>${esc(q.type === 'build' || q.type === 'listen_s' ? q.it.exu : q.it.uz)}</small>${q.it.note ? `<small class="x">${esc(q.it.note)}</small>` : ''}</div>${auBtn(q.type === 'build' || q.type === 'listen_s' ? q.it.ex : q.it.say)}</div>`).join('')}</section>` : `<p style="text-align:center;color:var(--ok);font-weight:700">Xatosiz bajarildi 👏</p>`}
      <div class="racts">${nxt ? `<button class="btn" data-n>${nxt.t === route.t ? 'KEYINGI DARS' : 'KEYINGI MAVZUGA O‘TISH'}</button>` : ''}<button class="btn ghost" data-m>Darslar xaritasi</button><button class="btn ghost" data-r>Darsni qayta o‘tish</button></div></main>`;
    app.querySelector('[data-n]')?.addEventListener('click', () => go(`#/l/${C.id}/${route.l}/${nxt.t}/${nxt.i}`));
    app.querySelector('[data-m]').onclick = () => go(`#/c/${C.id}/${route.l}`);
    app.querySelector('[data-r]').onclick = () => render();
    window.scrollTo(0, 0);
  }
  setBar(); show(steps[0]);
}

// ---------------------------------------------------------------- ishga tushirish
addEventListener('hashchange', render);
render();
cloudLoad().then(ch => { if (ch && route.v !== 'lesson') render(); });
