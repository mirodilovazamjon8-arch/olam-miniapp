// Olam SNAKE — kirish nuqtasi: o‘yin oqimi + sikl. Sahifalar: ui/pages-*.js, marshrut: ui/router.js
// Qatlamlar: sim/ (mantiq) · net/ (xona: local yoki ws) · render/ (Three.js) · input/ · ui/ · meta/ · storage
import { SKINS, MODES, TOURNAMENTS, BOOSTERS, coinsFor, xpFor, levelTitle } from './config.js';
import { scoreOf } from './sim/world.js';
import { LocalRoom } from './net/local-room.js';
import { Store } from './storage.js';
import { Controls } from './input/controls.js';
import { Sfx } from './audio.js';
import { $, tg, fmt, esc, toast, playerName, copy } from './ui/common.js';
import { R, register, go, back, kindOf, initRouter } from './ui/router.js';
import { refreshCoins } from './ui/page.js';
import { setupMain } from './ui/pages-main.js';
import { setupShop } from './ui/pages-shop.js';
import { setupCompete, shareChallenge, challengeLink } from './ui/pages-compete.js';
import { level, applyMatch, startTourAttempt, recordTour, attemptsLeft, settleTours, encodeChallenge, decodeChallenge, saveChallenge, newSeed } from './meta/progress.js';

const state = {
  room: null, attract: null, renderer: null, controls: null,
  playing: false, paused: false, dead: false,
  ctx: { type: 'quick' }, mode: 'arena', match: null, lastRank: { rank: 0, total: 0 },
  hudT: 0, boostWas: false, fpsAcc: 0, fpsN: 0, autoQ: 'high', lastGame: null
};
const app = {
  showcase: null, incoming: null,
  startGame: o => startGame(o),
  startTournament: t => startTournament(t),
  acceptChallenge: c => acceptChallenge(c),
  applySettings: () => applySettings()
};

// ---------- Telegram ----------
function setupTelegram() {
  if (!tg) return;
  try {
    tg.ready(); tg.expand();
    tg.setHeaderColor?.('#06030c'); tg.setBackgroundColor?.('#06030c'); tg.setBottomBarColor?.('#06030c');
    tg.disableVerticalSwipes?.();
  } catch {}
}

// ---------- Sozlamalar ----------
function applySettings() {
  const st = Store.get().settings;
  Sfx.configure(st);
  document.body.classList.toggle('left-hand', st.hand === 'left');
  if (state.renderer) state.renderer.setQuality(st.quality === 'auto' ? state.autoQ : st.quality);
  $('hint').textContent = st.control === 'joystick' ? 'Barmog‘ingizni bosib suring — joystik paydo bo‘ladi' : 'Barmoq qo‘ygan tomonga ilon buriladi';
}

// ---------- O‘yinni boshlash ----------
function newAttract() {
  state.attract = new LocalRoom({ mode: 'attract', name: '', skin: 0 });
  for (let i = 0; i < 90; i++) state.attract.update(1 / 30);
}
function startGame({ mode = 'arena', seed, ctx = { type: mode === 'solo' ? 'solo' : 'quick' } } = {}) {
  Sfx.unlock();
  const d = Store.get();
  state.room?.leave();
  state.renderer.clearHeads();
  const used = Store.consumeActive();
  const opts = {};
  if (used.includes('start')) opts.len = 24;
  if (used.includes('shield')) opts.shield = 8;
  if (used.includes('magnet')) opts.magnet = 1.6;
  seed = seed ?? newSeed();
  state.room = new LocalRoom({ mode, seed, name: playerName(Store), skin: d.skin, acc: d.acc });
  state.room.join(opts);
  state.room.on('eat', onEat).on('death', onDeath);
  state.attract = null;
  state.mode = mode; state.ctx = ctx;
  state.match = { mode, seed, used, coin2: used.includes('coin2'), eaten: 0, boost: 0, bestRank: 0, startAt: state.room.view.time, timeLeft: MODES[mode].time ?? null };
  state.playing = true; state.paused = false; state.dead = false;
  state.lastRank = { rank: 0, total: 0 };
  $('feed').innerHTML = '';
  $('hTimeBox').style.display = state.match.timeLeft ? '' : 'none';
  $('hBoosts').innerHTML = used.map(id => `<span>${BOOSTERS.find(b => b.id === id).icon}</span>`).join('');
  $('hCtx').textContent = ctx.type === 'tour' ? TOURNAMENTS.find(t => t.id === ctx.id).name : ctx.type === 'challenge' ? (ctx.create ? 'Chaqiruv' : `Chaqiruv: ${fmt(ctx.target)}`) : MODES[mode].title;
  R.stack = ['home'];
  go('hud', { replace: true });
  state.controls.enable(true);
  state.controls.angle = null;
  countdown();
  const h = $('hint'); h.classList.remove('off');
  clearTimeout(state.hintT); state.hintT = setTimeout(() => h.classList.add('off'), 3500);
  Sfx.start();
  if (used.length) setTimeout(() => toast(used.map(id => { const b = BOOSTERS.find(x => x.id === id); return `${b.icon} ${b.name}`; }).join(' · ') + ' faol'), 1600);
}
function startTournament(t) {
  if (!startTourAttempt(t)) { Sfx.error(); toast('Urinishlar tugadi — keyingi davrni kuting'); return; }
  startGame({ mode: t.mode, ctx: { type: 'tour', id: t.id } });
}
function acceptChallenge(c) {
  if (app.incoming && app.incoming.code === c.code) app.incoming = null;
  if (!Store.get().challenges.some(x => x.code === c.code && x.from === c.from)) saveChallenge({ code: c.code, from: c.from, target: c.target, my: null, win: null, at: Date.now() });
  startGame({ mode: 'arena', seed: c.seed, ctx: { type: 'challenge', code: c.code, from: c.from, target: c.target } });
}
function countdown() {
  const el = $('countdown');
  const seq = ['3', '2', '1', 'BOSHLADIK!'];
  let i = 0;
  const stepFn = () => {
    if (i >= seq.length || !state.playing) return;
    el.textContent = seq[i]; el.style.fontSize = i === 3 ? '42px' : '';
    el.classList.remove('go'); void el.offsetWidth; el.classList.add('go');
    i++; state.cdT = setTimeout(stepFn, i === 3 ? 500 : 420);
  };
  clearTimeout(state.cdT); stepFn();
}

// ---------- O‘yin hodisalari ----------
function onEat(e) {
  if (e.id !== state.room.meId) return;
  state.match.eaten++;
  Sfx.eat(e.v);
  if (e.v >= 2) state.renderer.burst(e.x, e.z, ['#b46bff', '#ff4fd8', '#38d9ff', '#7dff5a', '#ffc44d', '#ff6a3d'][e.c % 6], 6, 3);
}
function onDeath(e) {
  const room = state.room, view = room.view;
  const s = view.snakes.get(e.id);
  if (s) state.renderer.burst(s.x, s.z, SKINS[s.skin]?.colors[0] || '#9b5cff', e.id === room.meId ? 60 : 26, 9);
  const killer = e.by != null ? view.snakes.get(e.by) : null;
  if (e.by === room.meId && s) { Sfx.kill(); feed(`💥 ${s.name} yengildi!`, true); }
  else if (s && killer && e.id !== room.meId) feed(`${killer.name} → ${s.name}`);
  if (e.id === room.meId && state.playing && !state.dead) {
    state.dead = true; state.controls.enable(false);
    Sfx.death();
    const score = scoreOf({ len: e.len });
    setTimeout(() => gameOver({ score, kills: e.kills, len: e.len, reason: killer ? 'killed' : 'wall', by: killer ? killer.name : null }), 1300);
  }
}
function feed(text, mine = false) {
  const f = $('feed'), d = document.createElement('div');
  d.textContent = text; if (mine) d.className = 'mine';
  f.prepend(d); while (f.children.length > 4) f.lastChild.remove();
  setTimeout(() => d.remove(), 3500);
}

// ---------- Natijani hisoblash (mukofotlar, vazifalar, turnir, chaqiruv) ----------
function finishMatch({ score, kills, len }) {
  const m = state.match, ctx = state.ctx;
  const alive = state.room.view.time - m.startAt;
  const rank = state.lastRank.rank || 0;
  let coins = coinsFor(score, kills); if (m.coin2) coins *= 2;
  const xp = xpFor(score, kills, alive);
  const before = level().level;
  const isBest = Store.recordGame({ score, kills, rank, coins, xp, len, eaten: m.eaten });
  const missions = applyMatch({ score, kills, eaten: m.eaten, boost: m.boost, alive, bestRank: m.bestRank, mode: m.mode });
  const after = level();
  const res = { score, kills, rank, alive, coins, xp, isBest, missions, levelUp: after.level > before ? after.level : 0, ctx };
  if (ctx.type === 'tour') { const t = TOURNAMENTS.find(x => x.id === ctx.id); res.tour = { t, ...recordTour(t, score), left: attemptsLeft(t) }; }
  if (ctx.type === 'challenge') {
    if (ctx.create) {
      const code = encodeChallenge(m.seed, score);
      saveChallenge({ code, from: 'Siz', target: score, my: score, win: null, at: Date.now() });
      res.challenge = { create: true, code };
    } else {
      const prev = Store.get().challenges.find(x => x.code === ctx.code && x.from === ctx.from);
      const my = Math.max(prev?.my || 0, score), win = my > ctx.target;
      saveChallenge({ code: ctx.code, from: ctx.from, target: ctx.target, my, win, at: Date.now() });
      res.challenge = { create: false, win: score > ctx.target, target: ctx.target, from: ctx.from, reply: encodeChallenge(m.seed, score) };
    }
  }
  state.lastGame = res;
  return res;
}

function gameOver({ score, kills, len, reason, by }) {
  if (!state.playing) return;
  const r = finishMatch({ score, kills, len });
  state.playing = false;
  $('overTitle').textContent = reason === 'time' ? 'Vaqt tugadi!' : by ? 'Yutqazdingiz' : 'O‘yin tugadi';
  $('overBy').textContent = reason === 'time' ? `${MODES[state.mode].title}: 90 soniya yakunlandi` : by ? `${by} sizni to‘sib qo‘ydi` : 'Chegaraga tegdingiz';
  $('oScore').textContent = fmt(r.score); $('oKills').textContent = r.kills;
  $('oRank').textContent = r.rank ? `#${r.rank}` : '–';
  $('oTime').textContent = `${Math.floor(r.alive / 60)}:${String(Math.floor(r.alive % 60)).padStart(2, '0')}`;
  $('oCoins').textContent = fmt(r.coins) + (state.match.coin2 ? ' (×2)' : '');
  $('oXp').textContent = fmt(r.xp);
  const L = level();
  $('oLvl').textContent = `${L.level}-daraja · ${levelTitle(L.level)}`;
  $('oXpBar').style.width = (L.pct * 100).toFixed(1) + '%';
  $('newBest').classList.toggle('show', r.isBest && r.score > 0);
  $('lvlUp').classList.toggle('show', !!r.levelUp);
  $('lvlUp').textContent = r.levelUp ? `⬆ ${r.levelUp}-daraja!` : '';
  $('oMissions').innerHTML = r.missions.map(t => `<div>✅ ${esc(t)}</div>`).join('') + (r.missions.length ? '<small>Mukofotni «Kunlik vazifalar»da oling</small>' : '');
  // kontekst paneli
  let ctx = '', again = 'Yana o‘ynash', shareTxt = '';
  if (r.tour) {
    ctx = `<b>${r.tour.t.icon} ${r.tour.t.name}</b><span>Eng yaxshi: ${fmt(r.tour.best)} · o‘rin #${r.tour.rank || '–'}${r.tour.improved ? ' · yangi natija!' : ''}</span><span>Qolgan urinish: ${r.tour.left === Infinity ? '∞' : r.tour.left}</span>`;
    again = r.tour.left > 0 ? 'Yana urinish' : 'Turnirlarga';
  } else if (r.challenge?.create) {
    ctx = `<b>⚔️ Chaqiruv tayyor</b><span>Kod: <code>${r.challenge.code}</code></span><span>Do‘stingizga yuboring — u ${fmt(r.score)} dan ko‘p olishi kerak.</span>`;
    shareTxt = 'Do‘stga yuborish';
  } else if (r.challenge) {
    ctx = r.challenge.win ? `<b class="ok">🏅 G‘alaba! ${fmt(r.score)} > ${fmt(r.challenge.target)}</b><span>${esc(r.challenge.from)} chaqiruvini yengdingiz.</span>`
      : `<b class="bad">Afsus: ${fmt(r.score)} < ${fmt(r.challenge.target)}</b><span>Yana urinib ko‘ring — arena o‘sha-o‘sha.</span>`;
    shareTxt = 'Javob yuborish'; again = 'Qayta urinish';
  }
  $('oCtx').innerHTML = ctx; $('oCtx').style.display = ctx ? '' : 'none';
  $('againBtn').textContent = again;
  $('shareBtn').style.display = shareTxt ? '' : 'none'; $('shareBtn').textContent = shareTxt;
  go('over', { replace: true });
}
function again() {
  const ctx = state.ctx;
  if (ctx.type === 'tour') {
    const t = TOURNAMENTS.find(x => x.id === ctx.id);
    if (attemptsLeft(t) > 0) startTournament(t); else { toMenu(); go('tournaments'); }
  } else if (ctx.type === 'challenge') {
    if (ctx.create) startGame({ mode: 'arena', seed: state.match.seed, ctx: { type: 'challenge', code: state.lastGame.challenge.code, from: 'Siz', target: state.lastGame.score } });
    else acceptChallenge({ seed: state.match.seed, code: ctx.code, from: ctx.from, target: ctx.target });
  } else startGame({ mode: state.mode, ctx });
}
function pauseGame() {
  if (!state.playing || state.dead) return;
  state.paused = true; state.controls.enable(false);
  const me = state.room.me();
  $('pScore').textContent = fmt(me ? scoreOf(me) : 0); $('pKills').textContent = me ? me.kills : 0;
  R.stack = ['home'];
  go('pause', { replace: true });
}
function resumeGame() {
  if (!state.playing) return;
  state.paused = false; R.stack = ['home'];
  go('hud', { replace: true });
  state.controls.enable(true);
}
// O‘yinni to‘xtatib natijani saqlash (pauzadan chiqish / qayta boshlash)
function endSilently() {
  if (state.playing && !state.dead) {
    const me = state.room.me();
    if (me) { const r = finishMatch({ score: scoreOf(me), kills: me.kills, len: me.len }); if (r.coins) toast(`+${r.coins} Olam Coin · +${r.xp} XP`); }
  }
  state.playing = false;
}
function toMenu() {
  state.playing = false; state.paused = false; state.dead = false;
  state.controls.enable(false);
  clearTimeout(state.cdT);
  state.room?.leave(); state.room = null;
  state.renderer.clearHeads();
  newAttract();
  R.stack = [];
  go('home', { replace: true, back: true });
}

// ---------- HUD ----------
function updateHud() {
  const room = state.room, me = room.me();
  if (me && me.alive) {
    $('hScore').textContent = fmt(scoreOf(me));
    $('hKills').textContent = me.kills;
    state.lastRank = room.rank();
    if (state.mode !== 'solo' && state.lastRank.rank && (!state.match.bestRank || state.lastRank.rank < state.match.bestRank)) state.match.bestRank = state.lastRank.rank;
    $('hRank').textContent = `${state.lastRank.rank}/${state.lastRank.total}`;
  }
  if (state.match.timeLeft != null) {
    const t = Math.max(0, Math.ceil(state.match.timeLeft));
    $('hTime').textContent = `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
    $('hTimeBox').classList.toggle('warn', t <= 10);
  }
  const b = $('board'); let html = '';
  room.leaderboard(5).forEach((s, i) => {
    html += `<li class="${s.id === room.meId ? 'me' : ''}"><span>${i + 1}. ${esc(s.name)}</span><span>${fmt(scoreOf(s))}</span></li>`;
  });
  if (me && me.alive && state.lastRank.rank > 5) html += `<li class="me"><span>${state.lastRank.rank}. ${esc(me.name)}</span><span>${fmt(scoreOf(me))}</span></li>`;
  b.innerHTML = html;
  drawMinimap();
}
const mm = $('minimap'), mctx = mm.getContext('2d');
function drawMinimap() {
  const room = state.room, view = room.view, R0 = view.cfg.R, W = mm.width, c = W / 2, k = (c - 6) / R0;
  mctx.clearRect(0, 0, W, W);
  mctx.strokeStyle = 'rgba(192,139,255,.7)'; mctx.lineWidth = 2;
  mctx.beginPath(); mctx.arc(c, c, c - 4, 0, 7); mctx.stroke();
  for (const s of view.snakes.values()) {
    if (!s.alive) continue;
    const me = s.id === room.meId;
    mctx.fillStyle = me ? '#ffffff' : (SKINS[s.skin]?.colors[0] || '#9b5cff');
    const r = me ? 4 : 2 + Math.min(3, s.len / 80);
    mctx.beginPath(); mctx.arc(c + s.x * k, c + s.z * k, r, 0, 7); mctx.fill();
  }
}
function autoQuality(dt) {
  if (Store.get().settings.quality !== 'auto' || !state.playing) return;
  state.fpsAcc += dt; state.fpsN++;
  if (state.fpsAcc > 3) {
    const avg = state.fpsAcc / state.fpsN;
    state.fpsAcc = 0; state.fpsN = 0;
    const next = avg > 0.026 ? (state.autoQ === 'high' ? 'medium' : 'low') : state.autoQ;
    if (next !== state.autoQ) { state.autoQ = next; state.renderer.setQuality(next); }
  }
}

// ---------- Sikl ----------
let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  const r = state.renderer, cur = R.current;
  const onPage = kindOf(cur) === 'page';
  if (state.room) {
    const room = state.room, m = state.match;
    if (!state.paused && cur !== 'over' && !onPage) {
      const c = state.controls, me = room.me();
      if (me && me.alive && c.enabled) {
        room.setInput(c.angle ?? me.a, c.boost);
        if (me.boosting && !state.boostWas) Sfx.boost();
        state.boostWas = me.boosting;
        if (me.boosting) m.boost += dt;
      }
      room.update(dt);
      if (m.timeLeft != null && state.playing && !state.dead) {
        m.timeLeft -= dt;
        if (m.timeLeft <= 0 && me && me.alive) {
          state.dead = true; state.controls.enable(false); Sfx.start();
          gameOver({ score: scoreOf(me), kills: me.kills, len: me.len, reason: 'time' });
        }
      }
    }
    if (cur === 'over') room.update(dt * 0.6);
    if (!onPage) {
      r.sync(room.view, room.meId, state.paused ? 0 : dt);
      r.follow(room.view, room.meId, dt, Store.get().settings.camera);
      r.render();
    }
    state.hudT -= dt;
    if (state.hudT <= 0 && state.playing) { state.hudT = 0.12; updateHud(); }
    autoQuality(dt);
  } else if (state.attract && !onPage) {
    state.attract.update(dt);
    r.sync(state.attract.view, null, dt);
    r.follow(state.attract.view, null, dt);
    r.render();
  }
  if (app.showcase && (cur === 'home' || cur === 'mysnake')) app.showcase.render(dt);
}

// ---------- Bog‘lash ----------
function bindUi() {
  initRouter();
  register('hud', { kind: 'hud' });
  register('pause', { kind: 'modal' });
  register('over', { kind: 'modal' });
  R.keepHud = target => state.playing && ['pause', 'settings', 'help', 'profile'].includes(target);
  R.onBack = cur => {
    if (cur === 'hud') { pauseGame(); return true; }
    if (cur === 'pause') { resumeGame(); return true; }
    if (cur === 'over') { toMenu(); return true; }
    return false;
  };
  document.addEventListener('click', e => { if (e.target.closest('[data-sfx]')) { Sfx.unlock(); Sfx.click(); } });
  $('quickBtn').onclick = () => startGame({ mode: 'arena' });
  $('soloBtn').onclick = () => startGame({ mode: 'solo' });
  $('pauseBtn').onclick = pauseGame;
  $('resumeBtn').onclick = resumeGame;
  $('restartBtn').onclick = () => { endSilently(); again(); };
  $('quitBtn').onclick = () => { endSilently(); toMenu(); };
  $('againBtn').onclick = again;
  $('overMenuBtn').onclick = toMenu;
  $('shareBtn').onclick = () => {
    const c = state.lastGame?.challenge; if (!c) return;
    shareChallenge(c.create ? c.code : c.reply, state.lastGame.score);
  };
  addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT') return;
    if (e.key === 'Escape' || e.key === 'p' || e.key === 'з') {
      if (R.current === 'hud') pauseGame(); else if (R.current === 'pause') resumeGame(); else if (kindOf(R.current) === 'page') back();
    }
    if (e.key === 'Enter' && R.current === 'home') startGame({ mode: 'arena' });
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden && R.current === 'hud') pauseGame(); });
  state.controls = new Controls({
    zone: $('touch'), stick: $('stick'), knob: $('knob'), boostBtn: $('boostBtn'),
    getMode: () => Store.get().settings.control,
    onFirst: () => { Sfx.unlock(); $('hint').classList.add('off'); }
  });
}

// Havola orqali kelgan chaqiruv: ?c=KOD&n=Ism yoki Telegram start_param "c_KOD"
function readInvite() {
  const q = new URLSearchParams(location.search);
  let code = q.get('c'), from = q.get('n');
  const sp = tg?.initDataUnsafe?.start_param;
  if (!code && sp && sp.startsWith('c_')) code = sp.slice(2);
  const c = decodeChallenge(code);
  if (!c) return null;
  try { history.replaceState(null, '', location.pathname); } catch {}
  return { ...c, from: (from || 'Do‘st').replace(/[<>&"]/g, '').slice(0, 16) };
}

// ---------- Ishga tushirish ----------
async function boot() {
  setupTelegram();
  const bar = $('loadBar'), txt = $('loadText');
  const prog = (p, t) => { bar.style.width = p + '%'; if (t) txt.textContent = t; };
  prog(10, 'Profil yuklanmoqda…');
  try {
    await Store.init();
    prog(25, '3D dvigatel yuklanmoqda…');
    const [{ Renderer }, { Showcase }] = await Promise.all([import('./render/renderer.js'), import('./render/showcase.js')]);
    prog(55, 'Arena qurilmoqda…');
    const st = Store.get().settings;
    const lowEnd = (navigator.hardwareConcurrency || 4) <= 4 && (devicePixelRatio || 1) >= 2.5;
    state.autoQ = lowEnd ? 'medium' : 'high';
    state.renderer = new Renderer($('scene'), { quality: st.quality === 'auto' ? state.autoQ : st.quality, R: 72 });
    try { app.showcase = new Showcase(); } catch (e) { console.warn('showcase', e); }
    prog(75, 'Sahifalar tayyorlanmoqda…');
    bindUi();
    setupMain(app); setupShop(app); setupCompete(app);
    applySettings();
    newAttract();
    state.renderer.sync(state.attract.view, null, 0.016);
    state.renderer.follow(state.attract.view, null, 1);
    state.renderer.render();
    app.incoming = readInvite();
    prog(100, 'Tayyor!');
    requestAnimationFrame(frame);
    setTimeout(() => {
      go('home', { replace: true });
      $('loader').classList.add('hide');
      setTimeout(() => $('loader').classList.remove('show', 'hide'), 500);
      for (const s of settleTours()) toast(`🏁 ${s.t.name}: ${s.rank}-o‘rin${s.prize ? ` · +${s.prize} Olam Coin` : ''}`, 3500);
      if (app.incoming) go('friends');
    }, 250);
  } catch (err) {
    console.error(err);
    prog(100, 'Xatolik: qurilmangiz WebGL’ni qo‘llamasligi mumkin. Sahifani yangilab ko‘ring.');
  }
}
boot();
