// One — O‘yinlar: barcha o‘yinlar shu bo‘limda (Mafia, Snake, Pet, Bowling + 2048, X-O, Xotira).
const GAMES = [
  { id: 'mafia', icon: '🌙', name: 'Mafia', text: 'Do‘stlar bilan onlayn o‘ynang', bg: 'linear-gradient(135deg,#3b1a5c,#120818)', img: './assets/desert/mafia-banner-sharp.webp', href: '/mafia-lobby/?v=om-1' },
  { id: 'snake', icon: '🐍', name: 'One SNAKE', text: 'Neon ilon arenasi', bg: 'linear-gradient(135deg,#4b2a8f,#120a24)', img: './assets/desert/snake.webp', href: './snake/' },
  { id: 'pet', icon: '🐾', name: 'Pet World', text: '3D uy hayvoningizni boqing', bg: 'linear-gradient(135deg,#2f6b4f,#0e2219)', img: './assets/desert/pet-world.webp', href: './pet/' },
  { id: 'bowling', icon: '🎳', name: 'One BOWLING', text: 'Do‘stlar bilan onlayn bouling', bg: 'linear-gradient(135deg,#6b3fa0,#1a0e2a)', img: './assets/desert/bowling.webp', href: './bowling/' },
  { id: 'racing', icon: '🏎️', name: 'STREET RACING', text: '3D Cobalt bilan Toshkent ko‘chalarida poyga', bg: 'linear-gradient(135deg,#7c3aed,#0b1020)', tag: 'YANGI', href: './racing/' },
  { id: 'territory', icon: '🗺️', name: 'One TERRITORY', text: 'Hududlar jangi — real vaqtda xarita strategiyasi', bg: 'linear-gradient(135deg,#5b2ea6,#120a24)', img: './assets/games/territory.webp', href: './territory/' },
  { id: '2048', icon: '🔢', name: '2048', text: 'Raqamlarni qo‘shib 2048 ga yeting', bg: 'linear-gradient(135deg,#b7773d,#4a2810)', img: './assets/games/2048.webp' },
  { id: 'xo', icon: '❌', name: 'X-O', text: 'Kompyuter yoki do‘st bilan', bg: 'linear-gradient(135deg,#6c3d8f,#22122f)', img: './assets/games/xo.webp' },
  { id: 'memory', icon: '🃏', name: 'Xotira', text: 'Bir xil kartalarni toping', bg: 'linear-gradient(135deg,#2b5f86,#0f2232)', img: './assets/games/memory.webp' }
];
const BEST = id => Number(localStorage.getItem('one-best-' + id)) || 0;
const setBest = (id, v) => { if (v > BEST(id)) localStorage.setItem('one-best-' + id, String(v)); };
const tg = () => window.Telegram?.WebApp;
const haptic = t => { try { tg()?.HapticFeedback?.impactOccurred(t || 'light'); } catch {} };

let cleanup = [];
export function stopGames() {
  cleanup.forEach(f => { try { f(); } catch {} }); cleanup = [];
  try { tg()?.enableVerticalSwipes?.(); } catch {}
}
function onKey(fn) { const h = e => fn(e); addEventListener('keydown', h); cleanup.push(() => removeEventListener('keydown', h)); }
function swipe(el, fn) {
  let x0 = 0, y0 = 0, on = false;
  const s = e => { const t = e.touches ? e.touches[0] : e; x0 = t.clientX; y0 = t.clientY; on = true; };
  const m = e => { if (on && e.cancelable) e.preventDefault(); };
  const end = e => {
    if (!on) return; on = false;
    const t = e.changedTouches ? e.changedTouches[0] : e;
    const dx = t.clientX - x0, dy = t.clientY - y0;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
    fn(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'R' : 'L') : (dy > 0 ? 'D' : 'U'));
  };
  el.addEventListener('touchstart', s, { passive: true });
  el.addEventListener('touchmove', m, { passive: false });
  el.addEventListener('touchend', end);
}
const KEYS = { ArrowUp: 'U', ArrowDown: 'D', ArrowLeft: 'L', ArrowRight: 'R', w: 'U', s: 'D', a: 'L', d: 'R' };

function css() {
  if (document.querySelector('link[data-one-games]')) return;
  const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = './one-games.css?v=6'; l.dataset.oneGames = '1';
  document.head.append(l);
}

export function htmlGames(route) {
  css();
  const id = (route || '').split('/')[1] || '';
  const g = GAMES.find(x => x.id === id);
  if (g && g.href) { location.replace(g.href); return '<div class="recipes-page"></div>'; }
  if (!g) {
    return `<div class="recipes-page games-page"><a href="#home" class="back">← Bosh sahifaga</a>
    <header class="recipes-hero games-hero"><div><span>One · O‘YINLAR</span><h1>Barcha<br>o‘yinlar</h1><p>Tanlang va darhol o‘ynang — yuklab olish shart emas.</p></div></header>
    <section><div class="recipes-title"><div><span>${GAMES.length} TA O‘YIN</span><h2>Nimani o‘ynaymiz?</h2></div></div>
    <div class="gm-grid">${GAMES.map((x, i) => `<a class="gm-card${x.img ? ' has-img' : ''}" href="${x.href || '#games/' + x.id}" style="--gm-bg:${x.bg}${x.img ? `;--gm-img:url(${x.img})` : ''}">${x.img ? '' : `<span class="gm-icon">${x.icon}</span>`}<b class="gm-num">${i + 1}</b>${x.tag ? `<em class="gm-new">${x.tag}</em>` : ''}<strong>${x.name}</strong><small>${x.text}</small>${BEST(x.id) && !x.href ? `<em>🏆 ${BEST(x.id)}</em>` : ''}</a>`).join('')}</div></section></div>`;
  }
  return `<div class="recipes-page games-page gm-play"><a href="#games" class="back">← O‘yinlar</a>
  <div class="gm-head"><span class="gm-icon sm">${g.icon}</span><h1>${g.name}</h1><div class="gm-stats" id="gm-stats"></div></div>
  <div id="gm-area" class="gm-area gm-${g.id}"></div>
  <div class="gm-bar" id="gm-bar"></div></div>`;
}

export function setupGames(route) {
  const id = (route || '').split('/')[1] || '';
  const area = document.getElementById('gm-area');
  if (!area) return;
  try { tg()?.disableVerticalSwipes?.(); } catch {}
  ({ '2048': g2048, xo, memory })[id]?.(area, document.getElementById('gm-stats'), document.getElementById('gm-bar'));
}

/* ---------------- Ilon ---------------- */
function g2048(area, stats, bar) {
  let g, score, won;
  bar.innerHTML = `<button class="gm-btn ghost" data-new>↻ Yangi o‘yin</button>`;
  bar.querySelector('[data-new]').onclick = start;
  const empty = () => { const e = []; g.forEach((r, i) => r.forEach((v, j) => { if (!v) e.push([i, j]); })); return e; };
  const add = () => { const e = empty(); if (!e.length) return; const [i, j] = e[Math.random() * e.length | 0]; g[i][j] = Math.random() < .9 ? 2 : 4; return [i, j]; };
  function draw(fresh, merged = []) {
    stats.innerHTML = `<span>Ochko <b>${score}</b></span><span>🏆 <b>${Math.max(BEST('2048'), score)}</b></span>`;
    area.innerHTML = `<div class="t48">${g.map((r, i) => r.map((v, j) => `<div class="t48c${v ? ' v' + Math.min(v, 4096) : ''}${fresh && fresh[0] === i && fresh[1] === j ? ' new' : ''}${merged.some(m => m[0] === i && m[1] === j) ? ' pop' : ''}">${v || ''}</div>`).join('')).join('')}</div><div class="gm-over" hidden></div>`;
  }
  function slide(row) {
    const a = row.filter(Boolean), out = [], m = [];
    for (let i = 0; i < a.length; i++) { if (a[i] === a[i + 1]) { out.push(a[i] * 2); score += a[i] * 2; m.push(out.length - 1); i++; } else out.push(a[i]); }
    while (out.length < 4) out.push(0);
    return [out, m];
  }
  function move(d) {
    const before = JSON.stringify(g), merged = [];
    for (let k = 0; k < 4; k++) {
      let line = [0, 1, 2, 3].map(t => d === 'L' || d === 'R' ? g[k][t] : g[t][k]);
      if (d === 'R' || d === 'D') line.reverse();
      let [res, m] = slide(line);
      if (d === 'R' || d === 'D') { res.reverse(); m = m.map(x => 3 - x); }
      res.forEach((v, t) => { if (d === 'L' || d === 'R') g[k][t] = v; else g[t][k] = v; });
      m.forEach(t => merged.push(d === 'L' || d === 'R' ? [k, t] : [t, k]));
    }
    if (JSON.stringify(g) === before) return;
    haptic(); const f = add(); draw(f, merged); setBest('2048', score);
    if (!won && g.some(r => r.includes(2048))) { won = true; msg('🎉 2048! Zo‘r!', 'Davom etish', () => area.querySelector('.gm-over').hidden = true); }
    else if (!canMove()) msg('O‘yin tugadi', '↻ Qayta o‘ynash', start);
  }
  function canMove() { if (empty().length) return true; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if (g[i][j] === g[i][j + 1] || (g[i + 1] && g[i][j] === g[i + 1][j])) return true; return false; }
  function msg(t, b, fn) { const o = area.querySelector('.gm-over'); o.hidden = false; o.innerHTML = `<b>${t}</b><span>Ochko: ${score}</span><button class="gm-btn">${b}</button>`; o.querySelector('button').onclick = fn; }
  function start() { g = [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]; score = 0; won = false; add(); add(); draw(); }
  onKey(e => { const d = KEYS[e.key]; if (d) { e.preventDefault(); move(d); } });
  swipe(area, move);
  start();
}

/* ---------------- X-O ---------------- */
function xo(area, stats, bar) {
  let b, turn, mode = 'ai', done, sc = { X: 0, O: 0, D: 0 };
  const L = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
  const win = s => { for (const l of L) if (s[l[0]] && s[l[0]] === s[l[1]] && s[l[1]] === s[l[2]]) return l; return null; };
  bar.innerHTML = `<div class="gm-seg"><button data-m="ai" class="on">🤖 Kompyuter bilan</button><button data-m="pvp">👥 2 kishi</button></div><button class="gm-btn ghost" data-new>↻ Yangi o‘yin</button>`;
  bar.querySelectorAll('[data-m]').forEach(x => x.onclick = () => { mode = x.dataset.m; bar.querySelectorAll('[data-m]').forEach(y => y.classList.toggle('on', y === x)); sc = { X: 0, O: 0, D: 0 }; start(); });
  bar.querySelector('[data-new]').onclick = start;
  function mm(s, p) {
    const w = win(s); if (w) return { v: s[w[0]] === 'O' ? 10 : -10 };
    if (s.every(Boolean)) return { v: 0 };
    let best = { v: p === 'O' ? -99 : 99 };
    s.forEach((x, i) => { if (x) return; s[i] = p; const r = mm(s, p === 'O' ? 'X' : 'O'); s[i] = ''; r.v -= Math.sign(r.v) * 0.1; if (p === 'O' ? r.v > best.v : r.v < best.v) best = { v: r.v, i }; });
    return best;
  }
  function draw(line) {
    const who = mode === 'ai' ? { X: 'Siz', O: 'Kompyuter' } : { X: 'X', O: 'O' };
    stats.innerHTML = `<span>${who.X} <b>${sc.X}</b></span><span>Durang <b>${sc.D}</b></span><span>${who.O} <b>${sc.O}</b></span>`;
    area.innerHTML = `<p class="xo-msg">${done || (mode === 'ai' ? (turn === 'X' ? 'Sizning navbatingiz (X)' : 'Kompyuter o‘ylayapti…') : `Navbat: ${turn}`)}</p><div class="xo">${b.map((v, i) => `<button data-i="${i}" class="${v ? 'x-' + v : ''}${line && line.includes(i) ? ' win' : ''}" ${v || done ? 'disabled' : ''}>${v === 'X' ? '✕' : v === 'O' ? '◯' : ''}</button>`).join('')}</div>`;
    area.querySelectorAll('[data-i]').forEach(x => x.onclick = () => play(+x.dataset.i));
  }
  function check() {
    const w = win(b);
    if (w) { const p = b[w[0]]; sc[p]++; done = mode === 'ai' ? (p === 'X' ? '🎉 Siz yutdingiz!' : '🤖 Kompyuter yutdi') : `🎉 ${p} yutdi!`; haptic('heavy'); draw(w); return true; }
    if (b.every(Boolean)) { sc.D++; done = '🤝 Durang'; draw(); return true; }
    return false;
  }
  function play(i) {
    if (done || b[i] || (mode === 'ai' && turn !== 'X')) return;
    b[i] = turn; haptic(); if (check()) return;
    turn = turn === 'X' ? 'O' : 'X'; draw();
    if (mode === 'ai' && turn === 'O') {
      const t = setTimeout(() => {
        const free = b.map((v, k) => v ? -1 : k).filter(k => k >= 0);
        const k = Math.random() < 0.15 ? free[Math.random() * free.length | 0] : mm(b.slice(), 'O').i;   // ba’zan xato qiladi — yutish mumkin
        b[k] = 'O'; if (!check()) { turn = 'X'; draw(); }
      }, 380);
      cleanup.push(() => clearTimeout(t));
    }
  }
  function start() { b = Array(9).fill(''); turn = 'X'; done = ''; draw(); }
  start();
}

/* ---------------- Xotira ---------------- */
function memory(area, stats, bar) {
  const EM = ['🐱', '🚀', '🍉', '⚽', '🎸', '🌙', '🦊', '🍩'];
  let cards, open, found, moves, lock, t0, tick;
  bar.innerHTML = `<button class="gm-btn ghost" data-new>↻ Yangi o‘yin</button>`;
  bar.querySelector('[data-new]').onclick = start;
  const time = () => t0 ? Math.floor((Date.now() - t0) / 1000) : 0;
  const show = () => { const b = BEST('memory'); stats.innerHTML = `<span>Yurish <b>${moves}</b></span><span>⏱ <b>${time()}s</b></span>${b ? `<span>🏆 <b>${1000 - b}</b> yurish</span>` : ''}`; };
  function draw() {
    area.innerHTML = `<div class="mem">${cards.map((e, i) => `<button data-i="${i}" class="${open.includes(i) || found.includes(i) ? 'up' : ''}${found.includes(i) ? ' ok' : ''}"><span class="f">${e}</span><span class="b">?</span></button>`).join('')}</div><div class="gm-over" hidden></div>`;
    area.querySelectorAll('[data-i]').forEach(x => x.onclick = () => flip(+x.dataset.i));
  }
  function flip(i) {
    if (lock || open.includes(i) || found.includes(i)) return;
    if (!t0) { t0 = Date.now(); clearInterval(tick); tick = setInterval(show, 1000); }
    open.push(i); haptic(); draw();
    if (open.length < 2) return;
    moves++; show();
    const [a, b2] = open;
    if (cards[a] === cards[b2]) { found.push(a, b2); open = []; draw(); if (found.length === cards.length) finish(); return; }
    lock = true;
    const t = setTimeout(() => { open = []; lock = false; draw(); }, 750);
    cleanup.push(() => clearTimeout(t));
  }
  function finish() {
    clearInterval(tick); setBest('memory', 1000 - moves); haptic('heavy');
    const o = area.querySelector('.gm-over'); o.hidden = false;
    o.innerHTML = `<b>🎉 Barakalla!</b><span>${moves} yurish · ${time()} soniya</span><button class="gm-btn">↻ Qayta o‘ynash</button>`;
    o.querySelector('button').onclick = start;
  }
  function start() { cards = [...EM, ...EM].sort(() => Math.random() - .5); open = []; found = []; moves = 0; lock = false; t0 = 0; clearInterval(tick); show(); draw(); }
  cleanup.push(() => clearInterval(tick));
  start();
}
