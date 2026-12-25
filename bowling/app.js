// One BOWLING — app: lobby, HUD, scoring, modes, bots, shop, profile, ratings, sound.
// Everything runs on-device: real 3D physics decides every pin.
import { createClub, BALLS, RARITY, THEMES, PIN_SPOTS } from './lane3d.js?v=ob-21';

const tw = window.Telegram?.WebApp;
try { tw?.ready(); tw?.expand(); tw?.disableVerticalSwipes?.(); tw?.setHeaderColor?.('#0b0f11'); tw?.setBackgroundColor?.('#0b0f11'); } catch { }
const AVATARS = ['bowler-erkak-1', 'bowler-erkak-2', 'bowler-erkak-3', 'bowler-ayol-1', 'bowler-ayol-2', 'bowler-ayol-3'];
const COLORS = ['#f0c04a', '#4aa8ff', '#ff6b8a', '#5eead4', '#b06bff', '#ffb545'];

const ls = {
  get(k, d) { try { const v = localStorage.getItem('ob2-' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('ob2-' + k, JSON.stringify(v)); } catch { } }
};
const tgUser = tw?.initDataUnsafe?.user;
const S = {
  name: ls.get('name', '') || (tgUser ? [tgUser.first_name, tgUser.last_name].filter(Boolean).join(' ') : '') || 'O‘yinchi',
  avatar: ls.get('avatar', AVATARS[0]),
  ball: ls.get('ball', 'star'),
  theme: ls.get('theme', 'egypt'),
  coins: ls.get('coins', 1500),
  owned: ls.get('owned', ['star', 'black', 'purple']),
  settings: Object.assign({ muted: false, vol: 0.7, quality: 'high', assist: true }, ls.get('settings', {})),
  stats: Object.assign({ games: 0, wins: 0, losses: 0, strikes: 0, spares: 0, best: 0, pins: 0, xp: 0 }, ls.get('stats', {})),
  lb: ls.get('lb', []),
  theme_stage: ls.get('stage', {}),
  page: 'lobby', game: null, busy: false
};
if (!ls.get('name', '')) ls.set('name', S.name);

const club = createClub(document.getElementById('club'), { quality: S.settings.quality });
club.setTheme(S.theme); club.setBall(S.ball); club.setSound(S.settings);
club.start(); club.hero();

const ui = document.getElementById('ui');
const toastEl = document.getElementById('toast');
let toastT = 0;
function toast(t) { toastEl.textContent = t; toastEl.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('on'), 2400); }
function haptic(k = 'light') { try { tw?.HapticFeedback?.impactOccurred(k); } catch { } }
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const av = a => `./img/${AVATARS.includes(a) ? a : AVATARS[0]}.webp`;
const save = () => { ls.set('name', S.name); ls.set('avatar', S.avatar); ls.set('ball', S.ball); ls.set('theme', S.theme); ls.set('coins', S.coins); ls.set('owned', S.owned); ls.set('settings', S.settings); ls.set('stats', S.stats); ls.set('lb', S.lb); };
const level = () => 1 + Math.floor(S.stats.xp / 600);
const xpInLevel = () => S.stats.xp % 600;

// ---------------------------------------------------------------- scoring
export function computeScores(rolls, frames = 10) {
  const flat = rolls.map(r => r.pins);
  const out = []; let i = 0, total = 0;
  for (let f = 0; f < frames; f++) {
    const a = flat[i];
    if (a == null) { out.push(null); continue; }
    if (a === 10) {
      const b = flat[i + 1], c = flat[i + 2];
      if (b != null && c != null) { total += 10 + b + c; out.push(total); } else out.push(null);
      i += 1;
    } else {
      const b = flat[i + 1];
      if (b == null) { out.push(null); i += 1; continue; }
      if (a + b === 10) { const c = flat[i + 2]; if (c != null) { total += 10 + c; out.push(total); } else out.push(null); }
      else { total += a + b; out.push(total); }
      i += 2;
    }
  }
  return out;
}
function mark(rolls, frame, ball) {
  const r = rolls.find(x => x.frame === frame && x.ball === ball);
  if (!r) return '';
  if (ball === 1 && r.pins === 10) return 'X';
  const prev = rolls.find(x => x.frame === frame && x.ball === ball - 1);
  if (ball > 1 && r.pins + (prev?.pins || 0) === 10 && r.pins > 0) return '/';
  return r.pins === 0 ? '–' : String(r.pins);
}

// ---------------------------------------------------------------- game model
const ALL_PINS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const MODES = {
  practice: { label: 'Mashq', frames: 99, players: 1, desc: 'Cheksiz zarbalar, xotirjam mashq' },
  duel: { label: '1 vs 1', frames: 10, players: 2, desc: 'Botga qarshi 10 freym' },
  hotseat: { label: '2 kishi', frames: 10, players: 2, desc: 'Bir qurilmada navbatma-navbat' },
  team: { label: '2 vs 2', frames: 6, players: 4, desc: 'Jamoa: siz + bot vs 2 bot' },
  ffa4: { label: '4 o‘yinchi', frames: 4, players: 4, desc: 'Har kim o‘zi uchun' },
  ffa6: { label: '6 o‘yinchi', frames: 3, players: 6, desc: 'Katta bellashuv' },
  tournament: { label: 'Turnir', frames: 3, players: 2, desc: '3 bosqichli pleyoff' }
};
const BOT_NAMES = ['Alisher', 'Dilnoza', 'Sardor', 'Malika', 'Javohir', 'Nargiza', 'Bekzod', 'Shahnoza', 'Rustam', 'Kamola'];

function makePlayer(i, opts = {}) {
  const bot = !!opts.bot;
  return {
    i, name: opts.name || (bot ? BOT_NAMES[(i * 3 + ((Math.random() * 4) | 0)) % BOT_NAMES.length] : S.name),
    avatar: opts.avatar || (bot ? AVATARS[(i * 2 + 1) % AVATARS.length] : S.avatar),
    color: opts.color || COLORS[i % COLORS.length],
    bot, skill: opts.skill ?? (bot ? 0.45 + Math.random() * 0.35 : 0),
    team: opts.team ?? i % 2,
    rolls: [], ball: 1, frame: 1, pinsLeft: [...ALL_PINS], finished: false, score: 0, frames: []
  };
}

function newGame(mode, opts = {}) {
  const m = MODES[mode] || MODES.duel;
  const players = [];
  if (mode === 'practice') players.push(makePlayer(0, { name: S.name, avatar: S.avatar, color: COLORS[0] }));
  if (mode === 'hotseat') { players.push(makePlayer(0, { name: opts.p1 || S.name, avatar: S.avatar, color: COLORS[0] })); players.push(makePlayer(1, { name: opts.p2 || 'O‘yinchi 2', avatar: AVATARS[3], color: COLORS[2] })); }
  if (mode === 'duel' || mode === 'tournament') { players.push(makePlayer(0, { color: COLORS[0] })); players.push(makePlayer(1, { bot: true, skill: opts.skill ?? 0.72, color: COLORS[1] })); }
  if (mode === 'team') { players.push(makePlayer(0, { team: 0, color: COLORS[0] })); players.push(makePlayer(1, { bot: true, team: 0, skill: 0.68, color: COLORS[0] })); players.push(makePlayer(2, { bot: true, team: 1, skill: 0.7, color: COLORS[1] })); players.push(makePlayer(3, { bot: true, team: 1, skill: 0.66, color: COLORS[1] })); }
  if (mode === 'ffa4') { players.push(makePlayer(0, { color: COLORS[0] })); for (let i = 1; i < 4; i++) players.push(makePlayer(i, { bot: true, skill: 0.5 + Math.random() * 0.4 })); }
  if (mode === 'ffa6') { players.push(makePlayer(0, { color: COLORS[0] })); for (let i = 1; i < 6; i++) players.push(makePlayer(i, { bot: true, skill: 0.45 + Math.random() * 0.45 })); }
  return { mode, frames: opts.frames || m.frames, players, turn: 0, over: false, round: opts.round || 1, tournament: mode === 'tournament', timer: 0, throws: 0 };
}

// ---------------------------------------------------------------- club helpers
let aim = { x: 0, angle: 0, spin: 0, power: 0.62 };
function pushAim() { club.setAim({ x: aim.x, angle: aim.angle, spin: aim.spin }); club.setPower(aim.power); }

// ---------------------------------------------------------------- render: shell
function page(html) { ui.innerHTML = html; }

function dock(active) {
  const items = [['lobby', '🏛', 'Lobby'], ['rating', '🏆', 'Reyting'], ['shop', '🛍', 'Market'], ['profile', '👤', 'Profil']];
  return `<nav class="dock">${items.map(([p, ic, lb]) => `<button class="dock-b ${active === p ? 'on' : ''}" data-go="${p}"><i>${ic}</i><span>${lb}</span></button>`).join('')}</nav>`;
}

function topBrand() {
  return `<header class="brandbar"><div class="brand"><span class="b-one">ONE</span><span class="b-bowl">BOWLING</span></div>
  <div class="brand-right"><button class="coin" data-go="shop">🪙 <b>${S.coins.toLocaleString('ru-RU')}</b></button>
  <button class="icon-b" data-go="settings">⚙</button></div></header>`;
}

// ---------------------------------------------------------------- LOBBY
function viewLobby() {
  S.page = 'lobby'; club.hero(); club.setLane(7);
  const t = THEMES[S.theme];
  page(`${topBrand()}
  <div class="lobby">
    <div class="lobby-shade"></div>
    <div class="lobby-head">
      <span class="chip gold">${t.label}</span>
      <button class="chip" data-go="themes">🎨 Mavzu</button>
    </div>
    <div class="hero-title"><h1>ONE <b>BOWLING</b></h1><p>${t.sub} · 3D fizika · 10 freym</p></div>
    <div class="lobby-actions">
      <button class="btn-play" data-mode="duel"><span>▶</span><b>O‘YNASH</b><small>1 vs 1 · botga qarshi</small></button>
      <div class="two">
        <button class="btn-glass" data-mode="hotseat"><i>👥</i><b>2 kishi</b><small>bir qurilmada</small></button>
        <button class="btn-glass" data-mode="tournament"><i>🏆</i><b>Turnir</b><small>3 bosqich</small></button>
      </div>
      <div class="three">
        <button class="btn-glass sm" data-mode="team"><i>🤝</i><b>2v2</b></button>
        <button class="btn-glass sm" data-mode="ffa4"><i>4️⃣</i><b>4P</b></button>
        <button class="btn-glass sm" data-mode="ffa6"><i>6️⃣</i><b>6P</b></button>
      </div>
      <button class="btn-glass wide" data-mode="practice"><i>🎯</i><b>Mashq rejimi</b><small>cheksiz zarbalar</small></button>
    </div>
    <div class="lobby-foot">
      <button class="ballchip" data-go="shop"><span class="mini-ball" style="--c1:${BALLS[S.ball].c1};--c2:${BALLS[S.ball].c2}"></span><b>${BALLS[S.ball].name}</b><em>${RARITY[BALLS[S.ball].rarity].label}</em></button>
      <div class="lvl"><span>LV ${level()}</span><div class="xp"><i style="width:${(xpInLevel() / 600 * 100).toFixed(0)}%"></i></div></div>
    </div>
  </div>${dock('lobby')}`);
}

// ---------------------------------------------------------------- GAME
let G = null;       // active game
let refs = {}, paused = false;      // hud refs
let timerHandle = 0, turnTimer = 0, throwResolve = null;

const MODE_NAMES = { practice: 'Mashq', duel: '1v1', hotseat: '2 o‘yinchi', team: '2v2', ffa4: '4 o‘yinchi', ffa6: '6 o‘yinchi', tournament: 'Turnir' };
const modeName = m => MODE_NAMES[m] || m;

function viewGame() {
  S.page = 'game';
  const g = G;
  const me = g.players[0], opp = g.players[1] || g.players[0];
  page(`<div class="game">
    <div class="hud-top">
      <div class="pcard me" id="p-me">
        <div class="pc-av"><img src="${av(me.avatar)}" alt=""><span class="tm" id="tm-txt">00:20</span></div>
        <b class="pc-name">${esc(me.name)}</b>
        <em class="pc-score" id="me-score">0</em>
        <div class="pins" id="pin-grid"></div>
      </div>
      <div class="score-banner">
        <span class="sb-coin">🪙</span><b id="sp-total">0</b>
        <em id="sp-frame">F1</em>
      </div>
      <div class="pcard op" id="p-op">
        <div class="pc-av"><img src="${av(opp.avatar)}" alt=""><span class="sc" id="op-score">0</span></div>
        <b class="pc-name">${esc(opp.name)}</b>
        <em class="pc-score" id="op-score2">0</em>
      </div>
    </div>
    <div class="strip" id="strip"></div>
    <button class="chev l" data-adj="-1" aria-label="Chapga">‹</button>
    <button class="chev r" data-adj="1" aria-label="O‘ngga">›</button>
    <div class="mid-tap" id="mid"></div>
    <div class="big-fx" id="bigfx"></div>
    <div class="turnbar" id="turnbar"><div class="tb-txt"><b id="turn-name">Sizning navbatingiz</b><span id="turn-hint">Topni surgib qo‘yib yuboring</span></div></div>
    <div class="pause scrim" id="pause" hidden>
      <div class="shop-head"><h2>PAUZA</h2><p id="pz-sub">Davom etish uchun tayyor</p></div>
      <button class="btn-play" data-pz="resume"><b>DAVOM ETISH</b></button>
      <div class="pz-row">
        <button class="btn-glass" data-pz="sound">🔊 Ovoz</button>
        <button class="btn-glass" data-pz="quality">🖼 Sifat</button>
        <button class="btn-glass" data-pz="restart">↺ Qaytadan</button>
      </div>
      <button class="btn-glass danger" data-pz="quit">Chiqish</button>
    </div>
    <div class="ctrlbar">
      <button class="cbtn reset" id="retry" aria-label="Qayta">↺</button>
      <div class="spin" id="spin"><div class="spin-dot" id="spin-dot"></div><span>SPIN</span></div>
      <div class="meter"><div class="meter-bg"><i id="pw-fill"></i></div></div>
      <button class="throw" id="throw-btn"><b>OTISH</b><em id="pw-lab">62%</em></button>
      <button class="cbtn gear" id="gear" aria-label="Pauza">⚙</button>
    </div>
  </div>`);
  refs = {
    meScore: $('#me-score'), opScore: $('#op-score'), opScore2: $('#op-score2'), frame: $('#sp-frame'), total: $('#sp-total'),
    strip: $('#strip'), tmTxt: $('#tm-txt'), turnName: $('#turn-name'), turnHint: $('#turn-hint'),
    pwFill: $('#pw-fill'), pwLab: $('#pw-lab'), spinDot: $('#spin-dot'), mid: $('#mid'), fx: $('#bigfx'),
    throwBtn: $('#throw-btn'), turnbar: $('#turnbar'), pme: $('#p-me'), pop: $('#p-op'), pins: $('#pin-grid')
  };
  bindGameInput();
  aim = { x: 0, angle: 0, spin: 0, power: 0.66 };
  pushAim();
  club.idle();
  drawStrip(); updateHud(); drawPins();
  beginTurn();
}
const $ = s => ui.querySelector(s);

function drawStrip() {
  const g = G; if (!g || !refs.strip) return;
  const pl = g.players;
  const cols = Math.min(g.frames === 99 ? 10 : g.frames, 10);
  let html = '';
  for (const p of pl) {
    const scores = p.frames;
    html += `<div class="strip-row${p === pl[g.turn] ? ' active' : ''}" style="--pc:${p.color}">
      <span class="sr-name">${esc(p.name.slice(0, 9))}</span>
      <div class="sr-frames">`;
    for (let f = 1; f <= cols; f++) {
      const m1 = mark(p.rolls, f, 1), m2 = mark(p.rolls, f, 2), m3 = mark(p.rolls, f, 3);
      html += `<div class="fr${scores[f - 1] != null ? ' done' : ''}"><span class="f-i">${f}</span><div class="f-marks">${m1 || ''}${m2 ? '&nbsp;' + m2 : ''}${m3 ? '&nbsp;' + m3 : ''}</div><div class="f-num">${scores[f - 1] != null ? scores[f - 1] : ''}</div></div>`;
    }
    html += `</div><b class="sr-tot">${p.score || 0}</b></div>`;
  }
  refs.strip.innerHTML = html;
}

function drawPins() {
  const g = G; if (!g || !refs.pins) return;
  const cur = g.players[g.turn % g.players.length];
  const left = new Set(cur.pinsLeft || []);
  // triangle layout 1 / 2 3 / 4 5 6 / 7 8 9 10
  const rows = [[1], [2, 3], [4, 5, 6], [7, 8, 9, 10]];
  refs.pins.innerHTML = rows.map((row, ri) =>
    `<div class="pin-row" style="--ri:${ri}">${row.map(id => `<i class="pin-dot${left.has(id) ? ' on' : ''}"></i>`).join('')}</div>`
  ).join('');
}

function updateHud() {
  const g = G; if (!g) return;
  const pl = g.players;
  const cur = pl[g.turn % pl.length];
  refs.meScore.textContent = pl[0].score || 0;
  if (pl[1]) { refs.opScore.textContent = pl[1].score || 0; refs.opScore2.textContent = pl[1].score || 0; }
  if (refs.total) refs.total.textContent = S.coins > 9999 ? (S.coins / 1000).toFixed(1) + 'K' : S.coins;
  refs.frame.textContent = 'F' + Math.min(cur.frame, g.frames);
  refs.pme.classList.toggle('turn', cur === pl[0]);
  refs.pop.classList.toggle('turn', !!pl[1] && cur === pl[1]);
  refs.turnbar.classList.toggle('bot', cur.bot);
  refs.turnName.textContent = cur.bot ? `${cur.name} o‘ynayapti…` : (g.mode === 'hotseat' ? `${cur.name} — sizning navbat` : 'Sizning navbatingiz');
  refs.turnHint.textContent = (g.mode === 'tournament' ? `${g.round}-bosqich · ` : '') + (cur.bot ? 'Bot tayyorlanmoqda' : (cur.ball === 1 ? 'Topni surgib qo‘yib yuboring' : 'Ikkinchi zarba'));
  refs.throwBtn.disabled = cur.bot;
  refs.throwBtn.classList.toggle('off', cur.bot);
  drawPins();
}

// ---------------------------------------------------------------- input
function bindGameInput() {
  const center = refs.mid;
  let drag = null;
  const onDown = e => {
    if (G.over || paused) return;
    const cur = G.players[G.turn % G.players.length];
    if (cur.bot) return;
    drag = { x0: e.clientX, y0: e.clientY, moved: false };
    center.setPointerCapture?.(e.pointerId);
  };
  const onMove = e => {
    if (!drag) return;
    const dx = e.clientX - drag.x0, dy = e.clientY - drag.y0;
    if (Math.abs(dx) + Math.abs(dy) > 8) drag.moved = true;
    aim.x = Math.max(-0.40, Math.min(0.40, aim.x + dx * 0.0022));
    aim.angle = aim.x * 0.035;
    // power lives in a friendly 55..100% band: a small pull is already enough
    aim.power = Math.max(0.55, Math.min(1, 0.72 + (-dy) * 0.0026));
    drag.x0 = e.clientX; drag.y0 = e.clientY;
    syncControls();
  };
  const onUp = e => {
    if (!drag) return;
    drag = null;
    if (!paused) throwFromUi();
  };
  center.addEventListener('pointerdown', onDown);
  center.addEventListener('pointermove', onMove);
  center.addEventListener('pointerup', onUp);
  center.addEventListener('pointercancel', () => { drag = null; });

  refs.throwBtn.addEventListener('click', () => throwFromUi());
  ui.querySelectorAll('[data-adj]').forEach(b => b.addEventListener('click', () => {
    aim.x = Math.max(-0.42, Math.min(0.42, aim.x + Number(b.dataset.adj) * 0.055));
    aim.angle = aim.x * 0.035; syncControls(); haptic();
  }));
  const spin = ui.querySelector('#spin'), dot = ui.querySelector('#spin-dot');
  let spinDrag = false;
  const setSpin = e => {
    const r = spin.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const dx = (e.clientX - cx) / (r.width / 2), dy = (e.clientY - cy) / (r.height / 2);
    const a = Math.atan2(-dy, dx);
    aim.spin = Math.max(-1, Math.min(1, -dx));
    dot.style.transform = `translate(${Math.cos(a) * 26}px, ${Math.sin(a) * -26}px)`;
    syncControls();
  };
  spin.addEventListener('pointerdown', e => { spinDrag = true; setSpin(e); spin.setPointerCapture?.(e.pointerId); });
  spin.addEventListener('pointermove', e => { if (spinDrag) setSpin(e); });
  spin.addEventListener('pointerup', () => { spinDrag = false; });
  const meter = ui.querySelector('.meter-bg');
  let pwDrag = false;
  const setPw = e => {
    const r = meter.getBoundingClientRect();
    aim.power = Math.max(0.55, Math.min(1, 1 - (e.clientY - r.top) / r.height * 0.55));
    syncControls();
  };
  meter.addEventListener('pointerdown', e => { pwDrag = true; setPw(e); meter.setPointerCapture?.(e.pointerId); });
  meter.addEventListener('pointermove', e => { if (pwDrag) setPw(e); });
  meter.addEventListener('pointerup', () => { pwDrag = false; });
  const pauseEl = ui.querySelector('#pause');
  const openPause = () => {
    if (!pauseEl || G?.over) return;
    clearInterval(timerHandle); paused = true;
    ui.querySelector('#pz-sub').textContent = `${modeName(G.mode)} · ${Math.min(G.players[G.turn % G.players.length].frame, G.frames)}/${G.frames}-kadr`;
    pauseEl.hidden = false; club.click();
  };
  const closePause = () => { if (!pauseEl) return; pauseEl.hidden = true; paused = false; };
  ui.querySelector('#gear')?.addEventListener('click', openPause);
  ui.querySelectorAll('[data-pz]').forEach(b => b.addEventListener('click', () => {
    const k = b.dataset.pz; club.click();
    if (k === 'resume') { closePause(); const cur = G.players[G.turn % G.players.length]; if (!cur.bot) startTimer(Math.max(5, turnTimer)); }
    else if (k === 'sound') { S.settings.muted = !S.settings.muted; club.setSound(S.settings); save(); b.textContent = S.settings.muted ? '🔇 Ovoz' : '🔊 Ovoz'; }
    else if (k === 'quality') {
      S.settings.quality = S.settings.quality === 'high' ? 'low' : 'high'; save();
      b.textContent = S.settings.quality === 'high' ? '🖼 Yuqori' : '🖼 Tejamkor';
      toast(S.settings.quality === 'high' ? 'Yuqori sifat (qayta yuklangach)' : 'Tejamkor sifat');
    }
    else if (k === 'restart') { closePause(); startGame(G.mode, { round: G.round }); }
    else if (k === 'quit') { closePause(); endGame(true); }
  }));
  ui.querySelector('[data-quit]')?.addEventListener('click', () => { endGame(true); });
  ui.querySelector('#retry')?.addEventListener('click', () => {
    club.click();
    if (G.mode === 'practice') {
      const p = G.players[0];
      p.rolls = []; p.ball = 1; p.pinsLeft = [...ALL_PINS]; p.frame = 1; p.score = 0; p.frames = []; p.finished = false;
      G.turn = 0; club.newFrame(); beginTurn();
      toast('To‘plar tiklandi');
    } else { startGame(G.mode, { round: G.round }); toast('Qaytadan boshlandi'); }
  });
}

function syncControls() {
  if (!refs.pwFill) return;
  refs.pwFill.style.height = (aim.power * 100).toFixed(0) + '%';
  refs.pwLab.textContent = Math.round(aim.power * 100) + '%';
  if (refs.aimMark) refs.aimMark.style.left = ((aim.x + 0.42) / 0.84 * 100).toFixed(1) + '%';
  pushAim();
}

// ---------------------------------------------------------------- turn engine
function beginTurn() {
  const g = G; if (!g || g.over) return;
  const cur = g.players[g.turn % g.players.length];
  if (cur.finished) return nextTurn(0);
  updateHud(); drawStrip();
  club.resetPins(cur.pinsLeft);
  club.setLane(7);
  resetTimer();
  if (cur.bot) {
    refs.throwBtn.disabled = true;
    setTimeout(() => { if (G === g && !g.over) botPlay(cur); }, 900 + Math.random() * 700);
  } else {
    // easy assist: on a spare attempt the aim starts on the remaining pins
    if (cur.ball === 2 && cur.pinsLeft.length && cur.pinsLeft.length < 10) {
      const xs = cur.pinsLeft.map(id => (PIN_SPOTS[id - 1] || { x: 0 }).x);
      aim.x = Math.max(-0.34, Math.min(0.34, xs.reduce((a, b) => a + b, 0) / xs.length * 1.15));
    } else aim.x = 0;
    aim.angle = aim.x * 0.035; pushAim();
    club.idle();
    startTimer(20);
  }
}
function resetTimer() { clearInterval(timerHandle); turnTimer = 0; if (refs.tmTxt) refs.tmTxt.textContent = '00:20'; }
function startTimer(sec) {
  resetTimer();
  const total = sec; turnTimer = sec;
  const cur = G?.players[G.turn % G.players.length];
  if (!cur || cur.bot) { if (refs.tmTxt) refs.tmTxt.textContent = '—'; return; }
  timerHandle = setInterval(() => {
    turnTimer -= 1;
    if (refs.tmTxt) refs.tmTxt.textContent = '00:' + String(Math.max(0, turnTimer)).padStart(2, '0');
    if (turnTimer <= 0) {
      clearInterval(timerHandle);
      toast('Vaqt tugadi — kuchsiz zarba');
      throwFromUi(true);
    }
  }, 1000);
}

function botPlay(p) {
  const sk = p.skill;
  const params = {
    x: (Math.random() - 0.5) * (0.34 - sk * 0.26),
    angle: (Math.random() - 0.5) * (0.035 - sk * 0.028),
    spin: (Math.random() - 0.5) * (0.55 + sk * 0.5),
    power: 0.52 + sk * 0.3 + (Math.random() - 0.5) * 0.14
  };
  aim = Object.assign(aim, params); pushAim();
  doThrow(params);
}

function throwFromUi(forced) {
  if (!G || G.over || S.busy) return;
  const cur = G.players[G.turn % G.players.length];
  if (cur.bot) return;
  clearInterval(timerHandle);
  const p = forced ? { x: aim.x, angle: aim.angle, spin: aim.spin, power: 0.6 } : { x: aim.x, angle: aim.angle, spin: aim.spin, power: aim.power };
  doThrow(p);
}

async function doThrow(params) {
  if (S.busy) return;
  S.busy = true;
  const g = G;
  const cur = g.players[g.turn % g.players.length];
  refs.throwBtn.disabled = true;
  club.unlockAudio();
  const res = await club.throw(params);
  await settle(cur, res);
  S.busy = false;
  if (G === g && !g.over) nextTurn(0);
}

async function settle(p, res) {
  const g = G;
  const knocked = res.knocked.length;
  const before = p.pinsLeft.length;
  p.rolls.push({ frame: p.frame, ball: p.ball, pins: knocked });
  p.pinsLeft = p.pinsLeft.filter(id => !res.knocked.includes(id));
  p.frames = computeScores(p.rolls, g.frames);
  const prevTotal = p.score || 0;
  p.score = p.frames.filter(v => v != null).slice(-1)[0] || 0;
  const gained = Math.max(0, p.score - prevTotal);
  S.stats.pins += knocked; S.stats.xp += knocked * 3;
  S.coins += knocked * 10;
  if (!p.bot) { if (gained > 0) toast(`+${gained} ochko · +${knocked * 10} 🪙`); }

  const strike = p.ball === 1 && knocked === 10;
  const spare = !strike && p.pinsLeft.length === 0 && knocked > 0 && p.ball === 2;
  if (strike) { S.stats.strikes++; S.coins += 100; S.stats.xp += 40; }
  if (spare) { S.stats.spares++; S.coins += 50; S.stats.xp += 20; }
  if (!p.bot && strike) bigFx('STRIKE!', 'gold');
  else if (!p.bot && spare) bigFx('SPARE!', 'blue');
  else if (!p.bot && knocked === 0) bigFx(res.gutter ? 'GUTTER' : 'MISS', 'grey');
  if (strike) club.celebrate('strike'); else if (spare) club.celebrate('spare');
  haptic(strike ? 'heavy' : 'light');

  // frame progress
  const lastFrame = g.frames;
  if (g.mode === 'practice') {
    if (p.pinsLeft.length === 0 || p.ball >= 2) { p.ball = 1; p.pinsLeft = [...ALL_PINS]; p.frame = Math.min(p.frame + 1, 99); }
    else p.ball = 2;
  } else if (p.frame < lastFrame) {
    if (strike || p.ball === 2) { p.frame++; p.ball = 1; p.pinsLeft = [...ALL_PINS]; }
    else p.ball = 2;
  } else {
    // 10th frame
    if (p.ball === 1) {
      if (strike) { p.pinsLeft = [...ALL_PINS]; p.ball = 2; } else p.ball = 2;
    } else if (p.ball === 2) {
      const o1 = p.rolls.find(r => r.frame === p.frame && r.ball === 1)?.pins ?? 0;
      const o2 = p.rolls.find(r => r.frame === p.frame && r.ball === 2)?.pins ?? 0;
      if (o1 === 10 || o1 + o2 === 10) { p.pinsLeft = [...ALL_PINS]; p.ball = 3; }
      else p.finished = true;
    } else p.finished = true;
  }
  if (p.frame > lastFrame && g.mode !== 'practice') p.finished = true;
  // reward bank
  S.stats.best = Math.max(S.stats.best, p.score || 0);
  save();
  updateHud(); drawStrip();
  await new Promise(r => setTimeout(r, 1500));
}

function nextTurn(skip) {
  const g = G; if (!g || g.over) return;
  const n = g.players.length;
  let guard = 0;
  do { g.turn = (g.turn + 1) % n; guard++; } while (g.players[g.turn].finished && guard < n * 2);
  if (g.players.every(p => p.finished)) return endGame(false);
  beginTurn();
}

function bigFx(text, tone) {
  const el = refs.fx; if (!el) return;
  el.className = 'big-fx on ' + (tone || '');
  el.textContent = text;
  setTimeout(() => { el.className = 'big-fx'; }, 1400);
}

// ---------------------------------------------------------------- result
function endGame(quit) {
  const g = G; if (!g) return;
  clearInterval(timerHandle);
  g.over = true;
  const pl = g.players;
  // final scoring
  pl.forEach(p => { p.frames = computeScores(p.rolls, g.frames); p.score = p.frames.filter(v => v != null).slice(-1)[0] || 0; });
  let winner = null;
  if (g.mode === 'team' || g.mode === 'ffa4' || g.mode === 'ffa6') {
    const byTeam = {};
    pl.forEach(p => { const t = g.mode === 'team' ? p.team : p.i; byTeam[t] = (byTeam[t] || 0) + (p.score || 0); });
    const best = Object.entries(byTeam).sort((a, b) => b[1] - a[1])[0];
    winner = g.mode === 'team' ? (best[0] === '0' ? 'siz' : 'ular') : (String(pl[0].i) === best[0] ? 'siz' : 'boshqa');
  } else if (g.mode === 'practice') winner = null;
  else winner = (pl[0].score || 0) >= (pl[1]?.score || 0) ? 'siz' : 'ular';

  const won = winner === 'siz';
  const draw = winner === 'durang';
  if (!quit && g.mode !== 'practice') {
    S.stats.games++;
    if (won) { S.stats.wins++; S.coins += 300; S.stats.xp += 120; }
    else if (draw) { S.coins += 120; S.stats.xp += 70; }
    else { S.stats.losses++; S.stats.xp += 40; }
  }
  const best = Math.max(...pl.map(p => p.score || 0));
  S.stats.best = Math.max(S.stats.best, best);
  if (!pl[0].bot) {
    S.lb.push({ name: pl[0].name, score: pl[0].score || 0, mode: g.mode, date: Date.now(), strikes: pl[0].rolls.filter(r => r.pins === 10 && r.ball === 1).length });
    S.lb = S.lb.sort((a, b) => b.score - a.score).slice(0, 25);
  }
  save();
  if (!quit) club.celebrate(won ? 'win' : draw ? 'spare' : (g.mode === 'practice' ? 'spare' : 'lose'));
  club.hero();
  showResult(g, winner, won, quit, draw);
}

function showResult(g, winner, won, quit, draw) {
  S.page = 'result';
  const pl = g.players;
  const rows = pl.map(p => `<div class="res-row${p.i === 0 ? ' me' : ''}">
    <img src="${av(p.avatar)}" alt=""><b>${esc(p.name)}</b>
    <span class="res-detail">${p.rolls.filter(r => r.pins === 10 && r.ball === 1).length} strike · ${p.rolls.length} zarba</span>
    <em>${p.score || 0}</em></div>`).join('');
  const champ = g.mode === 'tournament' && won && g.round >= 3;
  const title = quit ? 'O‘yin to‘xtatildi' : g.mode === 'practice' ? 'Mashq yakunlandi'
    : draw ? 'DURRANG' : champ ? 'CHEMPION!' : won ? 'G‘ALABA!' : 'MAG‘LUBIYAT';
  const nextRound = g.mode === 'tournament' && won && g.round < 3;
  page(`${topBrand()}
  <div class="result scrim">
    <div class="res-badge ${won || champ ? 'win' : quit || draw ? '' : 'lose'}">${quit ? '⏹' : draw ? '🤝' : champ ? '👑' : won ? '🏆' : '💢'}</div>
    <h2>${title}</h2>
    <p class="res-sub">${MODES[g.mode].label}${g.mode === 'tournament' ? ` · ${g.round}-bosqich / 3` : ''} · ${g.frames === 99 ? 'cheksiz' : g.frames + ' freym'}</p>
    <div class="res-list">${rows}</div>
    <div class="res-reward">
      <div><span>🪙 Tangalar</span><b>${S.coins.toLocaleString('ru-RU')}</b></div>
      <div><span>⭐ XP</span><b>${S.stats.xp}</b></div>
      <div><span>🎳 Eng yaxshi</span><b>${S.stats.best}</b></div>
    </div>
    <div class="res-btns">
      <button class="btn-play small" data-again="1"><b>${nextRound ? 'KEYINGI BOSQICH' : 'YANA O‘YNASH'}</b></button>
      <button class="btn-glass" data-go="lobby"><b>Lobby</b></button>
    </div>
  </div>${dock('lobby')}`);
  ui.querySelector('[data-again]')?.addEventListener('click', () => {
    if (nextRound) startGame('tournament', { round: g.round + 1, skill: Math.min(0.95, 0.72 + g.round * 0.08) });
    else startGame(g.mode, {});
  });
}

// ---------------------------------------------------------------- start game
function startGame(mode, opts = {}) {
  club.unlockAudio(); club.click();
  G = newGame(mode, opts);
  S.busy = false;
  club.newFrame(); club.setLane(3 + ((Math.random() * 9) | 0));
  viewGame();
}

// ---------------------------------------------------------------- SHOP
function viewShop() {
  S.page = 'shop'; club.hero();
  const groups = ['common', 'rare', 'epic', 'legendary', 'mythic'];
  page(`${topBrand()}
  <div class="shop scrim">
    <div class="shop-head"><h2>Shar do‘koni</h2><p>Har shar tezlik, spin va nazoratga ta’sir qiladi</p></div>
    <div class="bview" id="bview">
      <div class="bview-ball" id="bview-ball" style="--c1:${BALLS[S.ball].c1};--c2:${BALLS[S.ball].c2};--rot:0deg"><i></i></div>
      <div class="bview-info"><b>${BALLS[S.ball].name}</b><span style="--rc:${RARITY[BALLS[S.ball].rarity].color}">${RARITY[BALLS[S.ball].rarity].label}</span>
        <div class="bview-stats"><i>⚡ Tezlik ${Math.round(BALLS[S.ball].speed * 100)}</i><i>🌀 Spin ${Math.round(BALLS[S.ball].spin * 100)}</i><i>🎯 Nazorat ${Math.round(BALLS[S.ball].control * 100)}</i></div>
        <small>Aylantirish uchun sharni suring</small></div>
    </div>
    ${groups.map(r => {
    const list = Object.entries(BALLS).filter(([, b]) => b.rarity === r);
    if (!list.length) return '';
    return `<div class="rar-group"><div class="rar-h" style="--rc:${RARITY[r].color}">${RARITY[r].label}</div>
      <div class="ball-grid">${list.map(([id, b]) => {
      const owned = S.owned.includes(id), eq = S.ball === id;
      return `<button class="ball-card${eq ? ' eq' : ''}${owned ? '' : ' locked'}" data-ball="${id}" style="--c1:${b.c1};--c2:${b.c2};--rc:${RARITY[r].color}">
        <span class="b-sphere"></span>
        <b>${b.name}</b>
        <div class="b-stats"><i>⚡${(b.speed * 100 - 96).toFixed(0)}</i><i>🌀${(b.spin * 100 - 96).toFixed(0)}</i><i>🎯${(b.control * 100 - 96).toFixed(0)}</i></div>
        <em>${eq ? 'TANLANGAN' : owned ? 'TANLASH' : '🪙 ' + b.price.toLocaleString('ru-RU')}</em>
      </button>`;
    }).join('')}</div></div>`;
  }).join('')}
  </div>${dock('shop')}`);
  const bv = ui.querySelector('#bview'), bvb = ui.querySelector('#bview-ball');
  if (bv && bvb) {
    let rot = 0, drag = null;
    bv.addEventListener('pointerdown', e => { drag = e.clientX; bv.setPointerCapture?.(e.pointerId); });
    bv.addEventListener('pointermove', e => {
      if (drag == null) return;
      rot += (e.clientX - drag) * 1.6; drag = e.clientX;
      bvb.style.setProperty('--rot', rot.toFixed(1) + 'deg');
    });
    bv.addEventListener('pointerup', () => { drag = null; });
  }
  ui.querySelectorAll('[data-ball]').forEach(b => b.addEventListener('click', () => {
    const id = b.dataset.ball; const def = BALLS[id];
    if (S.owned.includes(id)) { S.ball = id; club.setBall(id); save(); toast(def.name + ' tanlandi'); viewShop(); club.click(); return; }
    if (S.coins >= def.price) {
      S.coins -= def.price; S.owned.push(id); S.ball = id; club.setBall(id); save(); toast(def.name + ' sotib olindi!'); viewShop(); club.celebrate('spare');
    } else toast(`Yetarli tanga emas (${(def.price - S.coins).toLocaleString('ru-RU')} 🪙 kerak)`);
  }));
}

// ---------------------------------------------------------------- PROFILE
function viewProfile() {
  S.page = 'profile'; club.hero();
  const st = S.stats, rate = st.games ? Math.round(st.wins / st.games * 100) : 0;
  const rows = [['O‘yinlar', st.games], ['G‘alabalar', st.wins], ['Mag‘lubiyatlar', st.losses], ['Strike', st.strikes], ['Spare', st.spares],
  ['Eng yaxshi natija', st.best], ['Urilgan kegl', st.pins], ['Win rate', rate + '%']];
  page(`${topBrand()}
  <div class="profile scrim">
    <div class="prof-card">
      <div class="prof-av" data-avcyc="1"><img src="${av(S.avatar)}" alt=""><span class="lvlbadge">LV ${level()}</span></div>
      <div class="prof-info"><b>${esc(S.name)}</b><span>${THEMES[S.theme].label} · ${BALLS[S.ball].name}</span>
        <div class="xp2"><i style="width:${(xpInLevel() / 600 * 100).toFixed(0)}%"></i></div>
        <small>${xpInLevel()} / 600 XP</small></div>
    </div>
    <div class="stat-grid">${rows.map(([k, v]) => `<div class="stat"><span>${k}</span><b>${v}</b></div>`).join('')}</div>
    <div class="prof-btns">
      <button class="btn-glass" data-go="settings">⚙ Sozlamalar</button>
      <button class="btn-glass" data-go="rating">🏆 Reyting</button>
    </div>
  </div>${dock('profile')}`);
  ui.querySelector('[data-avcyc]')?.addEventListener('click', () => {
    S.avatar = AVATARS[(AVATARS.indexOf(S.avatar) + 1) % AVATARS.length]; save(); viewProfile();
  });
}

// ---------------------------------------------------------------- RATING
function viewRating() {
  S.page = 'rating'; club.hero();
  const list = [...S.lb].sort((a, b) => b.score - a.score).slice(0, 15);
  const rowHtml = list.length ? list.map((r, i) => `<div class="lb-row${r.name === S.name ? ' me' : ''}">
      <b class="lb-pos">${i + 1}</b><span class="lb-name">${esc(r.name)}</span>
      <span class="lb-mode">${MODES[r.mode]?.label || r.mode}</span>
      <em>${r.score}</em></div>`).join('')
    : `<div class="empty"><b>Hali natija yo‘q</b><p>Birinchi o‘yiningizni o‘ynang — natija shu yerda paydo bo‘ladi.</p></div>`;
  page(`${topBrand()}
  <div class="rating scrim">
    <div class="shop-head"><h2>Reyting</h2><p>Eng yaxshi natijalar (shu qurilma)</p></div>
    <div class="lb">${rowHtml}</div>
    <div class="lb-note">Global onlayn reyting server ulanganda qo‘shiladi.</div>
  </div>${dock('rating')}`);
}

// ---------------------------------------------------------------- THEMES
function viewThemes() {
  S.page = 'themes';
  page(`${topBrand()}
  <div class="themes scrim">
    <div class="shop-head"><h2>Mavzular</h2><p>Bouling muhitini tanlang</p></div>
    <div class="theme-grid">${Object.entries(THEMES).map(([id, t]) => `
      <button class="theme-card${S.theme === id ? ' on' : ''}" data-theme="${id}" style="--sky1:${t.sky[0]};--sky2:${t.sky[1]};--gold:${t.gold}">
        <span class="tc-sky"></span><b>${t.label}</b><small>${t.sub}</small>${S.theme === id ? '<em>✓</em>' : ''}
      </button>`).join('')}</div>
    <button class="btn-play small" data-go="lobby"><b>TAYYOR</b></button>
  </div>${dock('lobby')}`);
  ui.querySelectorAll('[data-theme]').forEach(b => b.addEventListener('click', () => {
    S.theme = b.dataset.theme; club.setTheme(S.theme); club.hero(); save(); club.click(); viewThemes();
  }));
}

// ---------------------------------------------------------------- SETTINGS
function viewSettings() {
  S.page = 'settings';
  page(`${topBrand()}
  <div class="settings scrim">
    <div class="shop-head"><h2>Sozlamalar</h2><p>Ovoz, sifat va profil</p></div>
    <div class="set-row"><span>🔊 Ovoz</span><button class="sw${S.settings.muted ? '' : ' on'}" data-set="muted"></button></div>
    <div class="set-row"><span>🎚 Balandlik</span><input type="range" min="0" max="1" step="0.05" value="${S.settings.vol}" data-set="vol"></div>
    <div class="set-row"><span>🖼 Sifat</span>
      <div class="seg"><button data-q="low" class="${S.settings.quality === 'low' ? 'on' : ''}">Tejamkor</button><button data-q="high" class="${S.settings.quality === 'high' ? 'on' : ''}">Yuqori</button></div>
    </div>
    <div class="set-row"><span>✏️ Ism</span><input class="txt" maxlength="16" value="${esc(S.name)}" data-set="name"></div>
    <div class="set-row"><span>👤 Avatar</span><button class="btn-glass sm" data-avcyc2="1"><img class="av-s" src="${av(S.avatar)}" alt=""> Almashtirish</button></div>
    <div class="set-row"><span>♻️ Natijalarni tozalash</span><button class="btn-glass sm" data-reset="1">Tozalash</button></div>
    <p class="set-note">One BOWLING · 3D fizika · barcha rejimlar qurilmada ishlaydi</p>
  </div>${dock('profile')}`);
  ui.querySelectorAll('[data-set]').forEach(el => {
    const key = el.dataset.set;
    if (key === 'name') {
      el.addEventListener('change', () => { S.name = el.value.trim() || 'O‘yinchi'; save(); });
      return;
    }
    if (key === 'vol') {
      el.addEventListener('input', () => { S.settings.vol = Number(el.value); club.setSound(S.settings); save(); });
      return;
    }
    el.addEventListener('click', () => {
      S.settings.muted = !S.settings.muted; club.setSound(S.settings); save();
      el.classList.toggle('on', !S.settings.muted); club.click();
    });
  });
  ui.querySelectorAll('[data-q]').forEach(b => b.addEventListener('click', () => {
    S.settings.quality = b.dataset.q; save(); toast('Sifat o‘zgardi — sahifa yangilanadi');
    setTimeout(() => location.reload(), 500);
  }));
  ui.querySelector('[data-avcyc2]')?.addEventListener('click', () => {
    S.avatar = AVATARS[(AVATARS.indexOf(S.avatar) + 1) % AVATARS.length]; save(); viewSettings();
  });
  ui.querySelector('[data-reset]')?.addEventListener('click', () => {
    S.stats = { games: 0, wins: 0, losses: 0, strikes: 0, spares: 0, best: 0, pins: 0, xp: 0 };
    S.lb = []; save(); toast('Natijalar tozalandi'); viewSettings();
  });
}

// ---------------------------------------------------------------- router
const VIEWS = { lobby: viewLobby, game: viewGame, shop: viewShop, profile: viewProfile, rating: viewRating, themes: viewThemes, settings: viewSettings };
function go(p) {
  if (p === 'game' && !G) return;
  if (S.page === 'game' && p !== 'game' && G && !G.over) { clearInterval(timerHandle); G.over = true; }
  (VIEWS[p] || viewLobby)();
  if (p !== 'game') club.hero();
}

document.addEventListener('click', e => {
  const t = e.target.closest('[data-go],[data-mode]');
  if (!t) return;
  if (t.dataset.go) { club.click(); go(t.dataset.go); }
  if (t.dataset.mode) { startGame(t.dataset.mode); }
});
document.addEventListener('pointerdown', () => club.unlockAudio(), { once: true });

club.resize();
addEventListener('resize', () => club.resize());

// debug/test hook (harmless in production, used by the automated tests)
window.__ob = () => ({
  page: S.page, busy: S.busy, frames: G?.frames, turn: G?.turn, over: G?.over, aim: { x: aim.x, angle: aim.angle, spin: aim.spin, power: aim.power },
  players: (G?.players || []).map(p => ({ name: p.name, bot: p.bot, score: p.score, frame: p.frame, ball: p.ball, pinsLeft: p.pinsLeft.length, finished: p.finished, rolls: p.rolls }))
});
window.__obThrow = (p) => { throwFromUi(); };
window.__club = club;

// boot: honour ?mode= deep link used by the games grid
const params = new URLSearchParams(location.search);
if (params.get('mode') && MODES[params.get('mode')]) startGame(params.get('mode'));
else viewLobby();
save();
