// Olam BOWLING — client. Server decides every result; this file only renders and sends inputs.
import { createClub, BALLS } from './lane3d.js?v=ob-13';

const tw = window.Telegram?.WebApp;
try { tw?.ready(); tw?.expand(); tw?.disableVerticalSwipes?.(); tw?.setHeaderColor?.('#07040d'); tw?.setBackgroundColor?.('#07040d'); } catch {}
const LIVE = 'https://6vnc258d2lfe-production-t30kq1q4.us-central1.suga.run';
const onVercel = location.hostname === 'olam-miniapp.vercel.app';
const WS_URL = onVercel ? LIVE.replace('https', 'wss') + '/bws' : (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/bws';
const API = onVercel ? LIVE : '';
const SITE = 'https://olam-miniapp.vercel.app';
const AVATARS = ['bowler-erkak-1', 'bowler-erkak-2', 'bowler-erkak-3', 'bowler-ayol-1', 'bowler-ayol-2', 'bowler-ayol-3'];
const FREE = ['black', 'purple', 'blue', 'red', 'green'];
const PREMIUM = [['gold', 500], ['galaxy', 800], ['diamond', 1500], ['fire', 900], ['ice', 900]];
const MODES = [['duel', '1 VS 1', '1v1', 'Bitta raqib bilan duel', 2], ['team', '2 VS 2', '2v2', 'Jamoaviy: 2 ga qarshi 2', 4],
  ['ffa4', '4 PLAYER', '4P', '4 o‘yinchi, har kim o‘zi uchun', 4], ['ffa6', '6 PLAYER', '6P', '6 o‘yinchi, katta bellashuv', 6]];
const KIND_TXT = { strike: 'STRIKE!', spare: 'SPARE!', foul: 'FOUL', gutter: 'GUTTER', timeout: 'VAQT TUGADI', miss: '0', open: '' };

const ls = { get(k, d) { try { const v = localStorage.getItem('ob-' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('ob-' + k, JSON.stringify(v)); } catch {} } };
const tgUser = tw?.initDataUnsafe?.user;
const S = {
  ws: null, token: (() => { try { return sessionStorage.getItem('ob-token') || ''; } catch { return ''; } })(), profile: null, modes: {}, room: null, shown: null, page: 'home', stack: [],
  queue: null, match: null, net: 0, rtt: 0, retry: 0, settings: Object.assign({ quality: 'high', vol: 0.7, muted: false, ambient: true, fps: false }, ls.get('settings', {})),
  name: ls.get('name', '') || (tgUser ? [tgUser.first_name, tgUser.last_name].filter(Boolean).join(' ') : ''),
  avatar: ls.get('avatar', AVATARS[(Math.random() * 6) | 0]), ball: ls.get('ball', 'purple'),
  throwQ: [], animating: false, pendingThrow: null, sentKey: null, aim: { x: 0, aim: 0, spin: 0, power: 0.6 }, myTurn: false,
  joinCode: new URLSearchParams(location.search).get('room') || (tw?.initDataUnsafe?.start_param || '').replace(/^bw_?/i, '') || '',
  results: null, lastBig: 0, topPeriod: 'week'
};
if (!S.name) { S.name = 'O‘yinchi ' + ((Math.random() * 900 + 100) | 0); ls.set('name', S.name); }
if (S.settings.quality === 'high' && (navigator.hardwareConcurrency || 8) <= 4 && !ls.get('settings', null)) S.settings.quality = 'low';
const gq = new URLSearchParams(location.search).get('gfx'); if (gq === 'low' || gq === 'high') S.settings.quality = gq;

const club = createClub(document.getElementById('club'), { quality: S.settings.quality });
club.setBall(S.ball); club.setBowler(S.avatar); club.setSound(S.settings);
const ui = document.getElementById('ui');
const $ = s => ui.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const img = av => `./img/${AVATARS.includes(av) ? av : AVATARS[0]}.webp`;
let toastT = 0;
function toast(t) { const el = document.getElementById('toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 2600); }
function haptic(k = 'light') { try { tw?.HapticFeedback?.impactOccurred(k); } catch {} }
document.addEventListener('pointerdown', () => club.unlockAudio(), { once: true });

// ------------------------------------------------------------------ network
let pingT = 0, lastPong = 0;
function connect() {
  S.net = 0; renderNet();
  let ws; try { ws = new WebSocket(WS_URL); } catch { return retryLater(); }
  S.ws = ws;
  ws.onopen = () => { S.retry = 0; send({ action: 'hello', init_data: tw?.initData || '', token: S.token, name: S.name, avatar: S.avatar, ball: S.ball }); };
  ws.onmessage = e => { let d; try { d = JSON.parse(e.data); } catch { return; } onMsg(d); };
  ws.onclose = () => { if (S.ws === ws) { S.ws = null; S.net = 0; renderNet(); retryLater(); } };
  ws.onerror = () => {};
}
function retryLater() { const d = Math.min(8000, 600 * 2 ** S.retry++); setTimeout(connect, d); if (S.retry > 1) toast('Aloqa uzildi. Qayta ulanmoqda…'); }
function send(o) { if (S.ws && S.ws.readyState === 1) { S.ws.send(JSON.stringify(o)); return true; } return false; }
setInterval(() => { if (S.ws?.readyState === 1) { pingT = performance.now(); send({ action: 'ping', t: Date.now() }); }
  if (S.ws?.readyState === 1 && lastPong && performance.now() - lastPong > 12000) { S.net = 1; renderNet(); } }, 4000);
function renderNet() { const el = $('.net'); if (!el) return; el.className = 'net' + (S.net === 2 ? (S.rtt > 350 ? ' mid' : ' ok') : S.net === 1 ? ' mid' : ''); el.title = S.net ? S.rtt + ' ms' : 'Aloqa yo‘q'; }

function onMsg(d) {
  switch (d.type) {
    case 'welcome':
      S.token = d.token; try { sessionStorage.setItem('ob-token', d.token); } catch {} S.profile = d.profile; S.modes = d.modes || {}; S.net = 2; renderNet();
      if (S.pendingThrow) setTimeout(() => send(S.pendingThrow), 300); // resend same id after reconnect; server dedups
      if (S.joinCode && !S.room) { const c = S.joinCode; S.joinCode = ''; send({ action: 'join_room', code: c }); }
      if (!d.room) refreshPage();
      break;
    case 'pong': S.rtt = Math.round(performance.now() - pingT); lastPong = performance.now(); S.net = 2; renderNet(); break;
    case 'profile': S.profile = d.profile; if (['profile', 'home'].includes(S.page)) render(); break;
    case 'modes': S.modes = d.modes; if (S.page === 'modes') render(); break;
    case 'notice': toast(d.text); break;
    case 'error': toast(d.text); if (/zarba|navbat|dumalayapti|faol emas/i.test(d.text)) { S.pendingThrow = null; S.sentKey = null; renderCtrl(); } break;
    case 'queue': S.queue = d; if (S.page !== 'queue') go('queue', true); else renderQueue(); break;
    case 'queue_left': S.queue = null; S.match = null; if (d.text) toast(d.text); if (['queue'].includes(S.page)) back(); closeModal(); break;
    case 'match_found': S.match = { ...d, at: Date.now(), accepted: false, count: 0 }; S.queue = null; haptic('heavy'); club.sfx('tour'); showMatchModal(); break;
    case 'match_progress': if (S.match && S.match.match === d.match) { S.match.count = d.accepted; showMatchModal(); } break;
    case 'room': d._rx = Date.now(); onRoom(d); break;
    case 'throw': onThrow(d); break;
    case 'aim': if (!S.myTurn && !S.animating) club.setAim({ x: d.x, aim: d.aim, spin: 0, power: 0.6, show: true, mine: false }); break;
    case 'left_room': S.room = S.shown = null; S.throwQ = []; club.setMode('hero'); goHome(); break;
    case 'room_closed': S.room = S.shown = null; club.setMode('hero'); toast(d.text || 'Xona yopildi'); goHome(); break;
  }
}

// ------------------------------------------------------------------ room / game flow
const ARENAS = ['desert', 'snow', 'steam', 'neon'];
const ARENA_NAMES = { desert: 'Cho‘l kanyoni', snow: 'Qorli ibodatxona', steam: 'Bug‘ klubi', neon: 'Neon shahar' };
function arenaFor(code) { let h = 0; for (const c of String(code || '')) h = (h * 31 + c.charCodeAt(0)) >>> 0; return ARENAS[h % ARENAS.length]; }
function onRoom(r) {
  if (r.phase === 'countdown' || r.phase === 'play') club.setArena(arenaFor(r.code));
  const prev = S.room; S.room = r; closeModal(); S.match = null; S.queue = null;
  if (r.phase === 'over') S.lastOver = r;
  if (r.phase === 'lobby' && !S.animating && !S.throwQ.length) { applyRoom(); return; }
  if (r.phase === 'countdown') { S.shown = r; S.results = null; if (S.page !== 'game') go('game', true); else render(); club.setMode('aim'); club.setStanding(null); club.drawScore(null); return; }
  if (S.animating || S.throwQ.length) { // keep this snapshot for the moment its throw finishes replaying
    if (S.throwQ.length) S.throwQ[S.throwQ.length - 1].after = r; else S.curAfter = r;
    return;
  }
  applyRoom();
  if (!prev && r.phase === 'play') toast('O‘yinga qayta ulandingiz');
}
function applyRoom() {
  const r = S.room; if (!r) return; S.shown = r;
  if (r.phase === 'lobby') { // friends room reopened: first show the finished game's results, then the lobby
    const lo = S.lastOver;
    if (lo && lo.code === r.code && !lo._seen) { showResults(lo); return; }
    if (S.page === 'results' && S.results) { render(); return; }
    if (S.page !== 'room') go('room', true); else render(); club.setMode('hero'); return;
  }
  const g = r.game;
  if (r.phase === 'over' && g) { showResults(); return; }
  if (S.page !== 'game') go('game', true);
  if (g) { club.drawScore(g); if (!S.animating) club.setStanding(g.standing); }
  const cur = g?.players.find(p => p.id === g.turn);
  S.myTurn = !!(g && g.turn === r.me && g.phase === 'aim');
  if (cur) { club.setBowler(cur.avatar); club.setBall(cur.ball); }
  if (S.myTurn) { club.setBall(S.ball); club.setBowler(S.avatar); club.setAim({ ...S.aim, show: true, mine: true }); haptic('medium'); }
  else club.setAim({ show: false });
  club.setMode('aim');
  renderGame();
}
function onThrow(t) {
  if (S.pendingThrow && S.pendingThrow.id === t.id) S.pendingThrow = null;
  if (S.throwQ.some(x => x.id === t.id) || S.lastThrowId === t.id) return; // duplicate echo
  S.throwQ.push(t); S.myTurn = false; renderGame(); playNext();
}
function playNext() {
  if (S.animating) return; const t = S.throwQ.shift(); if (!t) { applyRoom(); return; }
  S.animating = true; S.lastThrowId = t.id; S.curAfter = t.after || null;
  const pl = S.room?.game?.players.find(p => p.id === t.by);
  if (pl) club.setBall(pl.ball);
  if (S.page !== 'game') go('game', true);
  renderGame();
  const fast = S.throwQ.length > 0; // catching up after reconnect: skip to result quickly
  club.setMode('throw');
  club.playThrow(t, () => {
    S.animating = false; bigMsg(t);
    const snap = S.curAfter; S.curAfter = null;
    if (snap && snap.game && S.throwQ.length) { S.shown = snap; club.drawScore(snap.game); renderGame(); }
    setTimeout(playNext, fast ? 50 : 650);
  }, pl?.avatar, Math.min(4, 1 + S.throwQ.length));
}
function bigMsg(t) {
  const txt = KIND_TXT[t.kind] ?? ''; const el = document.querySelector('.big-msg'); if (!el) return;
  const label = txt || (t.pins + ' ta keggl');
  el.className = 'big-msg ' + t.kind; el.textContent = label; void el.offsetWidth; el.classList.add('on');
  if (t.kind === 'strike') { haptic('heavy'); club.setReaction('strike'); } else if (t.kind === 'spare') club.setReaction('spare'); else if (t.pins === 0) club.setReaction('sad');
  setTimeout(() => { el.classList.remove('on'); club.setReaction(null); }, 1300);
}

// ------------------------------------------------------------------ pages
function go(p, replace) { if (!replace && S.page !== p) S.stack.push(S.page); S.page = p; render(); }
function back() { const p = S.stack.pop() || 'home'; S.page = p; render(); }
function goHome() { S.stack = []; S.page = 'home'; render(); }
function refreshPage() { render(); }
function topbar(title) {
  const p = S.profile; const lvl = p ? p.level : 1;
  return `<div class="top">${title ? `<button class="ibtn" data-act="back">‹</button><b style="font-size:17px">${title}</b>` : `<a class="logo" href="/" target="_top"><img class="i" src="/assets/one-icon.png" alt=""><img class="t" src="/assets/one-text.png" alt="Olam"><b>BOWLING</b></a>`}
  <span class="sp"></span><span class="net"></span>
  ${title ? '' : `<span class="pill coin" title="Olam Coin — bozor 6-bosqichda ulanadi"><i>O</i>—</span>`}
  <button class="pill" data-go="profile"><img src="${img(S.avatar)}" alt=""><span><span class="lv">LV ${lvl}</span></span></button>
  <button class="ibtn" data-go="settings" aria-label="Sozlamalar">⚙</button></div>`;
}
function render() {
  try { if (S.page === 'home' || S.page === 'game') tw?.BackButton?.hide(); else tw?.BackButton?.show(); } catch {}
  if (S.page !== 'game' && !S.room) club.setMode('hero');
  const ing = S.page === 'game'; if (document.body.classList.contains('ingame') !== ing) { document.body.classList.toggle('ingame', ing); club.resize(); }
  const f = PAGES[S.page] || PAGES.home; ui.innerHTML = f(); renderNet(); bindCommon();
  PAGE_INIT[S.page]?.();
}
try { tw?.BackButton?.onClick(() => { if (S.page === 'queue') send({ action: 'cancel_queue' }); if (S.page === 'room' && S.room) return confirmLeave(); back(); }); } catch {}

const PAGES = {
  home: () => `${topbar()}
    <div class="page"><div class="hero">
      <div class="title"><div class="big">BOWLING</div><div class="sub">Olam • ONLINE • 3D</div></div>
      <button class="cta" data-go="modes">O‘YNASH</button>
      <div class="row"><button class="btn" data-go="friends">👥 Do‘st bilan o‘ynash</button><button class="btn gold" data-go="tournament">🏆 Turnirlar</button></div>
      <div class="note" style="text-align:center">Faqat haqiqiy o‘yinchilar bilan • ${S.net === 2 ? 'serverga ulangan' : 'ulanmoqda…'}</div>
    </div></div>
    <div class="nav"><button data-go="rating"><span>📊</span>Reyting</button><button data-go="market"><span>🛍</span>Market</button><button data-go="profile"><span>👤</span>Profil</button></div>`,
  modes: () => `${topbar('Rejim tanlang')}<div class="page glass">
    ${MODES.map(([id, name, ic, desc, n]) => { const w = S.modes[id]?.waiting || 0;
      return `<button class="mode" data-queue="${id}"><span class="ic">${ic}</span><span><b>${name}</b><small>${desc} • ${n} o‘yinchi</small></span>${w ? `<span class="wait">● ${w} kutmoqda</span>` : ''}</button>`; }).join('')}
    <button class="mode" data-go="friends"><span class="ic">👥</span><span><b>Do‘stlar xonasi</b><small>Kod yoki Telegram taklifi orqali</small></span></button>
    <button class="mode" data-go="tournament"><span class="ic">🏆</span><span><b>Turnir</b><small>Guruhlar, yarim final, final</small></span></button>
    <p class="note">Botlar yo‘q: o‘yin faqat kerakli miqdordagi haqiqiy o‘yinchilar topilganda boshlanadi. Raqib bo‘lmasa — kuting, bekor qiling yoki do‘stingizni taklif qiling.</p></div>`,
  queue: () => `${topbar('Raqib qidirilmoqda')}<div class="page glass center">
    <div class="radar"><span class="t" id="qtime">0:00</span></div>
    <div class="h1" id="qmode">${esc(S.queue?.name || '')}<small id="qcount"></small></div>
    <p class="note">Mos o‘yinchilar navbatda to‘planmoqda. Topilganda tasdiqlash so‘raladi.</p>
    <div class="row" style="width:100%"><button class="btn red" data-act="cancelq">Bekor qilish</button><button class="btn" data-go="friends">👥 Do‘stni taklif qilish</button></div></div>`,
  friends: () => `${topbar('Do‘st bilan o‘ynash')}<div class="page glass">
    <div class="card"><div class="lbl">REJIM</div><div class="seg" id="fmode">${[['duel', '1 VS 1'], ['team', '2 VS 2'], ['ffa', 'Erkin']].map(([m, t]) => `<button data-v="${m}" class="${(S.fm || 'duel') === m ? 'on' : ''}">${t}</button>`).join('')}</div>
      <div id="fmaxw" style="${(S.fm || 'duel') === 'ffa' ? '' : 'display:none'}"><div class="lbl" style="margin-top:10px">MAKSIMAL O‘YINCHI</div><div class="seg" id="fmax">${[2, 3, 4, 5, 6].map(n => `<button data-v="${n}" class="${(S.fmax || 4) === n ? 'on' : ''}">${n}</button>`).join('')}</div></div>
      <div class="lbl" style="margin-top:10px">FRAME SONI</div><div class="seg" id="ffr">${[3, 5, 10].map(n => `<button data-v="${n}" class="${(S.ffr || 10) === n ? 'on' : ''}">${n}</button>`).join('')}</div>
      <button class="btn gold" style="width:100%;margin-top:12px" data-act="create">＋ Xona yaratish</button></div>
    <div class="card"><div class="lbl">KOD BILAN KIRISH</div><input class="inp" id="jcode" maxlength="5" placeholder="•••••" autocomplete="off"><button class="btn" style="width:100%;margin-top:10px" data-act="join">Kirish</button></div>
    <p class="note">Xona yopiq: unga faqat kod yoki taklif havolasi orqali kirish mumkin. O‘yinni faqat xona egasi boshlaydi.</p></div>`,
  room: () => { const r = S.shown || S.room; if (!r) return PAGES.home();
    const ownerMe = r.owner; const meReady = r.members.find(m => m.id === r.me)?.ready;
    const needTeam = r.mode === 'team';
    return `${topbar('Do‘stlar xonasi')}<div class="page glass">
    <div class="card center"><div class="lbl">XONA KODI</div><div class="code">${esc(r.code)}</div>
      <div class="row" style="width:100%"><button class="btn gold" data-act="invite">✈ Telegramda taklif</button><button class="btn ghost" data-act="copy">⧉ Nusxa</button></div></div>
    <div class="card"><div class="row" style="align-items:center"><b>${esc(r.mode_name)} • ${r.frames} frame</b><span class="tag gold" style="flex:0">${r.members.length}/${r.max}</span></div>
      ${ownerMe ? `<div class="seg" id="smode" style="margin-top:10px">${[['duel', '1v1'], ['team', '2v2'], ['ffa', 'Erkin']].map(([m, t]) => `<button data-v="${m}" class="${r.mode === m ? 'on' : ''}">${t}</button>`).join('')}</div>
      ${r.mode === 'ffa' ? `<div class="seg" id="smax" style="margin-top:6px">${[2, 3, 4, 5, 6].map(n => `<button data-v="${n}" class="${r.max === n ? 'on' : ''}">${n} kishi</button>`).join('')}</div>` : ''}
      <div class="seg" id="sfr" style="margin-top:6px">${[3, 5, 10].map(n => `<button data-v="${n}" class="${r.frames === n ? 'on' : ''}">${n} frame</button>`).join('')}</div>` : ''}
      <div class="list" style="margin-top:10px">${r.members.map(m => `<div class="pl"><img src="${img(m.avatar)}" alt=""><span class="n"><b>${esc(m.name)}${m.id === r.me ? ' (siz)' : ''}</b><small>LV ${m.level}${m.online ? '' : ' • aloqa yo‘q'}</small></span>
        ${needTeam ? `<span class="tag ${m.team === 'B' ? 'b' : 'a'}">${m.team || '-'}</span>` : ''}${m.owner ? '<span class="tag gold">EGA</span>' : m.ready ? '<span class="tag ok">TAYYOR</span>' : '<span class="tag">kutmoqda</span>'}</div>`).join('')}
      ${Array.from({ length: Math.max(0, r.max - r.members.length) }, () => `<div class="pl" style="opacity:.45"><span style="width:42px;height:42px;border-radius:50%;border:2px dashed #b46cff66;display:grid;place-items:center">＋</span><span class="n"><b>Bo‘sh joy</b><small>Do‘stingizni taklif qiling</small></span></div>`).join('')}</div></div>
    ${ownerMe ? `<button class="cta" data-act="start" ${r.members.length < 2 ? 'disabled style="opacity:.5"' : ''}>BOSHLASH</button>` : `<button class="btn ${meReady ? 'green' : 'gold'}" data-act="ready">${meReady ? '✓ Tayyorman' : 'Tayyor'}</button>`}
    <div class="row">${ownerMe ? `<button class="btn red" data-act="close">Xonani yopish</button>` : ''}<button class="btn ghost" data-act="leave">Chiqish</button></div></div>`; },
  game: () => `<div class="hud ah">
    <div class="atop"><div class="pc L" id="pcL"></div><div class="apill" id="apill"></div><div class="pc R" id="pcR"></div></div>
    <div class="mpins" id="mpins"></div>
    <button class="edge" data-act="sbt" aria-label="Hisob jadvali">‹</button>
    <div class="sbd" id="sbd"><div class="sbd-h"><b>Hisob jadvali</b><button class="ibtn" data-act="sbt">✕</button></div><div class="sb" id="sb"></div><div class="note" id="arname"></div></div>
    <div id="turnw"></div><div class="big-msg"></div><div id="ctrlw"></div>
    <button class="rb ballb" data-act="balls" aria-label="Sharni almashtirish"><svg viewBox="0 0 48 48"><defs><radialGradient id="bg1" cx="38%" cy="32%"><stop offset="0" stop-color="#ff8a8a"/><stop offset=".55" stop-color="#e11d2e"/><stop offset="1" stop-color="#7a0a14"/></radialGradient></defs><circle cx="24" cy="24" r="13" fill="url(#bg1)"/><circle cx="20" cy="19" r="2.2" fill="#2a0508"/><circle cx="26" cy="18" r="2.2" fill="#2a0508"/><circle cx="23" cy="24" r="2.6" fill="#2a0508"/><path d="M9 17a17 17 0 0 1 22-10" fill="none" stroke="#fff" stroke-width="4.5" stroke-linecap="round"/><path d="M28 3l5 4-6 3" fill="#fff"/><path d="M39 31a17 17 0 0 1-22 10" fill="none" stroke="#fff" stroke-width="4.5" stroke-linecap="round"/><path d="M20 45l-5-4 6-3" fill="#fff"/></svg></button>
    <button class="rb gear" data-act="gmenu" aria-label="Sozlamalar"><svg viewBox="0 0 48 48"><path fill="#bfe3ff" stroke="#3b6f99" stroke-width="2" d="M27.6 4l1.3 5.2a15 15 0 0 1 4 2.3l5.1-1.6 3.6 6.2-3.9 3.7a15 15 0 0 1 0 4.6l3.9 3.7-3.6 6.2-5.1-1.6a15 15 0 0 1-4 2.3L27.6 44h-7.2l-1.3-5.2a15 15 0 0 1-4-2.3l-5.1 1.6-3.6-6.2 3.9-3.7a15 15 0 0 1 0-4.6L6.4 19.9 10 13.7l5.1 1.6a15 15 0 0 1 4-2.3L20.4 4z"/><circle cx="24" cy="24" r="6.5" fill="#3b6f99"/></svg></button>
  </div>`,
  results: () => { const res = S.results; if (!res) return PAGES.home(); const r = res.room, g = r.game, o = g.over;
    const sorted = [...g.players].sort((a, b) => (o.scores[b.id] ?? b.total) - (o.scores[a.id] ?? a.total));
    const iWon = o.winners.includes(r.me);
    return `${topbar('Natijalar')}<div class="page glass">
      <div class="center"><div class="h1" style="font-size:34px;color:${iWon ? 'var(--gold)' : 'var(--txt)'}">${iWon ? '🏆 G‘ALABA!' : o.winners.length ? 'O‘yin tugadi' : 'Durang'}<small>${esc(r.mode_name)} • ${g.frames} frame${o.abandoned ? ' • raqib chiqib ketdi' : ''}</small></div></div>
      ${g.teams ? `<div class="card row center"><div><span class="tag a">A jamoa</span><div class="h1">${g.teams.A}</div></div><div><span class="tag b">B jamoa</span><div class="h1">${g.teams.B}</div></div></div>` : ''}
      <div class="list">${sorted.map((p, i) => `<div class="res-rank ${o.winners.includes(p.id) ? 'win' : ''}"><span class="pos">${i + 1}</span><img src="${img(p.avatar)}" alt=""><span class="n" style="flex:1"><b>${esc(p.name)}${p.id === r.me ? ' (siz)' : ''}</b><br><small class="note">${p.frames.map(f => f.m.join('')).join(' ')}</small></span><span class="sc">${o.scores[p.id] ?? p.total}</span></div>`).join('')}</div>
      <p class="note">${o.counted ? 'Natija server tomonidan hisoblandi va statistikangizga qo‘shildi.' : 'O‘yin juda erta tugadi — reyting va statistikaga qo‘shilmadi.'}</p>
      ${rematchBox(r)}
      ${r.kind === 'friends' ? `<button class="btn ghost" data-act="leave">Xonadan chiqish</button>`
        : `<button class="btn" data-queue="${r.mode}">🎯 Yangi raqib topish</button><button class="btn ghost" data-act="home">Bosh sahifa</button>`}</div>`; },
  rating: () => `${topbar('Reyting')}<div class="page glass">
    <div class="seg" id="tper">${[['day', 'Kun'], ['week', 'Hafta'], ['month', 'Oy'], ['all', 'Umumiy']].map(([k, t]) => `<button data-v="${k}" class="${S.topPeriod === k ? 'on' : ''}">${t}</button>`).join('')}</div>
    <div class="card" id="toplist"><p class="note">Yuklanmoqda…</p></div>
    <p class="note">Reyting faqat haqiqiy, oxirigacha (yoki kamida 3 frame) o‘ynalgan onlayn o‘yinlardan tuziladi. Tartib: g‘alabalar, eng yaxshi hisob, umumiy hisob.</p></div>`,
  market: () => `${topbar('Market')}<div class="page glass">
    <div class="h1" style="font-size:18px">Sharlar<small>Kosmetika: o‘yin natijasiga ta’sir qilmaydi</small></div>
    <div class="shop">${FREE.map(id => ballCard(id, true)).join('')}${PREMIUM.map(([id, pr]) => ballCard(id, false, pr)).join('')}</div>
    <div class="card"><b>Tez kunda</b><p class="note">Naqshlar, kiyimlar, poyabzal, aksessuarlar, g‘alaba animatsiyalari va effektlar Olam Coin orqali sotiladi. Xarid server tomonida tekshiriladi, ikki marta yechilmaydi. Hozircha pullik buyumlar <b>yopiq</b> — Olam Coin hisobi bowlingga ulanganda ochiladi.</p></div></div>`,
  profile: () => { const p = S.profile, st = p?.stats || {};
    return `${topbar('Profil')}<div class="page glass">
    <div class="card center"><img src="${img(S.avatar)}" style="width:110px;height:110px;border-radius:50%;object-fit:cover;border:3px solid var(--gold);box-shadow:0 0 30px #f5c54255" alt="">
      <div class="h1" style="font-size:20px">${esc(S.name)}<small>${p ? `LV ${p.level} • ${esc(p.title)} • ${p.xp} XP` : ''}${p && !p.verified ? ' • mehmon (Telegram orqali kiring)' : ''}</small></div></div>
    <div class="stats">${[['O‘yinlar', st.games], ['G‘alaba', st.wins], ['Mag‘lubiyat', st.losses], ['O‘rtacha', st.avg], ['Strike', st.strikes], ['Spare', st.spares]].map(([k, v]) => `<div class="stat"><b>${v ?? 0}</b><small>${k}</small></div>`).join('')}</div>
    <div class="stat"><b>${st.best ?? 0}</b><small>Eng yaxshi o‘yin (10 frame, max 300)</small></div>
    <div class="card"><div class="lbl">ISM</div><input class="inp name" id="pname" maxlength="18" value="${esc(S.name)}"><div class="lbl" style="margin-top:12px">AVATAR</div>
      <div class="av-grid">${AVATARS.map(a => `<button data-av="${a}" class="${S.avatar === a ? 'on' : ''}"><img src="${img(a)}" alt=""></button>`).join('')}</div>
      <button class="btn gold" style="width:100%;margin-top:12px" data-act="saveprof">Saqlash</button></div></div>`; },
  tournament: () => `${topbar('Turnirlar')}<div class="page glass">
    <div class="card center"><div style="font-size:54px">🏆</div><div class="h1" style="font-size:22px">Olam BOWLING CUP<small>Guruh bosqichi → Yarim final → Final</small></div></div>
    <div class="card"><b>Qanday ishlaydi</b><p class="note">• Turnir yaratiladi, o‘yinchilar ro‘yxatdan o‘tadi.<br>• Guruhlarda har kim bir-biri bilan o‘ynaydi, eng yaxshilari yarim finalga chiqadi.<br>• Final g‘olibi va sovrinlari server tomonidan tasdiqlanadi.</p></div>
    <div class="card"><b>Holat</b><p class="note">Turnir tizimi keyingi bosqichda ishga tushadi. Hozir hech qanday soxta turnir ko‘rsatilmaydi — hozircha <b>Do‘stlar xonasi</b> orqali o‘z bellashuvingizni o‘tkazing.</p>
    <button class="btn" style="width:100%" data-go="friends">👥 Do‘stlar xonasi</button></div></div>`,
  settings: () => `${topbar('Sozlamalar')}<div class="page glass"><div class="card">
    <div class="switch">Grafika<div class="seg" id="sq" style="width:55%">${[['low', 'Low'], ['high', 'High']].map(([k, t]) => `<button data-v="${k}" class="${S.settings.quality === k ? 'on' : ''}">${t}</button>`).join('')}</div></div>
    <div class="switch">Ovoz balandligi<input type="range" id="svol" min="0" max="1" step="0.05" value="${S.settings.vol}"></div>
    <div class="switch">Ovozni o‘chirish<button class="chip ${S.settings.muted ? 'on' : ''}" data-tog="muted"></button></div>
    <div class="switch">Klub muhiti ovozi<button class="chip ${S.settings.ambient ? 'on' : ''}" data-tog="ambient"></button></div>
    <div class="switch">FPS ko‘rsatish<button class="chip ${S.settings.fps ? 'on' : ''}" data-tog="fps"></button></div></div>
    <p class="note">Low — batareya va qizishni kamaytiradi (soya va qo‘shimcha chiroqlar o‘chadi, piksel zichligi pasayadi). Server: ${S.net === 2 ? 'ulangan, ' + S.rtt + ' ms' : 'ulanmagan'}</p></div>`
};
function ballCard(id, free, price) {
  const [a, b, n] = BALLS[id]; const on = S.ball === id;
  return `<div class="item ${on ? 'on' : ''}"><div class="ball" style="background:radial-gradient(circle at 32% 30%,${b},${a} 60%,#000)"></div><b>${n}</b>
    ${free ? (on ? '<span class="tag ok">TANLANGAN</span>' : `<button class="btn" style="min-height:34px;width:100%" data-ball="${id}">Tanlash</button>`) : `<small><span style="color:var(--gold)">● ${price}</span> Olam Coin</small><span class="tag">🔒 tez kunda</span>`}</div>`;
}

const PAGE_INIT = {
  queue: () => renderQueue(),
  rating: () => loadTop(),
  game: () => renderGame(),
  room: () => {
    segBind('smode', v => send({ action: 'settings', mode: v, max: v === 'ffa' ? Math.max(3, S.room.members.length) : undefined }));
    segBind('smax', v => send({ action: 'settings', max: +v }));
    segBind('sfr', v => send({ action: 'settings', frames: +v }));
  },
  friends: () => {
    segBind('fmode', v => { S.fm = v; render(); }); segBind('fmax', v => { S.fmax = +v; render(); }); segBind('ffr', v => { S.ffr = +v; render(); });
    const j = $('#jcode'); j?.addEventListener('input', () => { j.value = j.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); });
  },
  settings: () => {
    segBind('sq', v => { S.settings.quality = v; club.setQuality(v); saveSet(); render(); });
    $('#svol')?.addEventListener('input', e => { S.settings.vol = +e.target.value; saveSet(); });
  }
};
function saveSet() { ls.set('settings', S.settings); club.setSound(S.settings); }
function segBind(id, fn) { const el = $('#' + id); if (!el) return; el.addEventListener('click', e => { const b = e.target.closest('button[data-v]'); if (b) { club.sfx('click'); fn(b.dataset.v); } }); }

function bindCommon() {
  ui.onclick = e => {
    const b = e.target.closest('[data-go],[data-act],[data-queue],[data-ball],[data-av],[data-tog]'); if (!b) return;
    club.sfx('click');
    if (b.dataset.go) return go(b.dataset.go);
    if (b.dataset.queue) { if (!send({ action: 'queue', mode: b.dataset.queue })) return toast('Server bilan aloqa yo‘q'); S.queueStart = Date.now(); S.queue = { name: MODES.find(m => m[0] === b.dataset.queue)?.[1], count: 1, need: 0 }; S.results = null; if (S.room && S.room.phase === 'over') { S.room = S.shown = null; } go('queue', S.page === 'results'); return; }
    if (b.dataset.ball) { S.ball = b.dataset.ball; ls.set('ball', S.ball); club.setBall(S.ball); send({ action: 'profile', ball: S.ball }); render(); return; }
    if (b.dataset.av) { S.avatar = b.dataset.av; ui.querySelectorAll('[data-av]').forEach(x => x.classList.toggle('on', x === b)); return; }
    if (b.dataset.tog) { const k = b.dataset.tog; S.settings[k] = !S.settings[k]; saveSet(); render(); return; }
    const a = b.dataset.act;
    if (a === 'back') { if (S.page === 'queue') send({ action: 'cancel_queue' }); if (S.page === 'room' && S.room) return confirmLeave(); if (S.page === 'results') { if (S.room?.kind === 'friends') { if (S.room.phase === 'lobby') { S.results = null; club.setReaction(null); club.setMode('hero'); go('room', true); } return; } S.room = S.shown = null; return goHome(); } return back(); }
    if (a === 'toroom') { S.results = null; club.setReaction(null); club.setMode('hero'); return go('room', true); }
    if (a === 'rematch') { if (!send({ action: 'rematch' })) return toast('Server bilan aloqa yo‘q'); haptic('light'); if (S.room?.phase === 'lobby') { S.results = null; club.setReaction(null); club.setMode('hero'); go('room', true); } return; }
    if (a === 'home') { if (S.room?.phase === 'over') send({ action: 'leave' }); S.room = S.shown = S.results = null; club.setMode('hero'); return goHome(); }
    if (a === 'cancelq') { send({ action: 'cancel_queue' }); S.queue = null; return back(); }
    if (a === 'create') { if (!send({ action: 'create_room', mode: S.fm || 'duel', max: S.fmax || 4, frames: S.ffr || 10, private: true })) toast('Server bilan aloqa yo‘q'); return; }
    if (a === 'join') { const c = ($('#jcode')?.value || '').trim(); if (c.length < 5) return toast('5 belgili kodni kiriting'); send({ action: 'join_room', code: c }); return; }
    if (a === 'invite') return invite();
    if (a === 'copy') { const t = S.room?.code || ''; navigator.clipboard?.writeText(inviteLink()).then(() => toast('Havola nusxalandi: ' + t), () => toast('Kod: ' + t)); return; }
    if (a === 'ready') return send({ action: 'ready' });
    if (a === 'start') return send({ action: 'start' });
    if (a === 'close') return send({ action: 'close' });
    if (a === 'leave') return confirmLeave();
    if (a === 'saveprof') { const n = ($('#pname')?.value || '').trim().slice(0, 18); if (n.length < 2) return toast('Ism juda qisqa'); S.name = n; ls.set('name', n); ls.set('avatar', S.avatar); club.setBowler(S.avatar); send({ action: 'profile', name: n, avatar: S.avatar }); toast('Saqlandi'); return; }
    if (a === 'gmenu') return gameMenu();
    if (a === 'sbt') { $('#sbd')?.classList.toggle('on'); return; }
    if (a === 'balls') return ballPicker();
    if (a === 'posL' || a === 'posR') { S.aim.x = Math.max(-0.42, Math.min(0.42, S.aim.x + (a === 'posL' ? -0.04 : 0.04))); club.setAim({ x: S.aim.x, show: true }); club.sfx('grab'); updateMeters(); aimPreview(); return; }
  };
}
function inviteLink() { return `${SITE}/bowling/?room=${S.room?.code || ''}`; }
function invite() {
  const url = inviteLink(), text = `🎳 Olam BOWLING: men bilan o‘yna! Xona kodi: ${S.room?.code}`;
  const share = `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`;
  if (tw?.initData) { try { tw.openTelegramLink(share); return; } catch {} }
  if (navigator.share) navigator.share({ title: 'Olam BOWLING', text, url }).catch(() => {}); else window.open(share, '_blank');
}
function confirmLeave() {
  const inGame = S.room && S.room.phase === 'play';
  modal(`<div class="card center"><b style="font-size:18px">${inGame ? 'O‘yindan chiqasizmi?' : 'Xonadan chiqasizmi?'}</b><p class="note">${inGame ? 'Navbatlaringiz 0 bilan o‘tkaziladi va g‘alaba hisoblanmaydi.' : ''}</p>
    <div class="row" style="width:100%"><button class="btn red" id="mYes">Chiqish</button><button class="btn ghost" id="mNo">Qolish</button></div></div>`);
  document.getElementById('mYes').onclick = () => { send({ action: 'leave' }); closeModal(); S.room = S.shown = null; club.setMode('hero'); goHome(); };
  document.getElementById('mNo').onclick = closeModal;
}
function ballPicker() {
  const sw = id => { const c = BALLS[id] || BALLS.purple; return `background:radial-gradient(circle at 35% 30%,#fff9 0,${c[1]} 22%,${c[0]} 70%)`; };
  modal(`<div class="card"><b style="font-size:18px">Sharni tanlang</b><div class="balls">${FREE.map(id => `<button class="bsel ${S.ball === id ? 'on' : ''}" data-b="${id}"><i style="${sw(id)}"></i><small>${esc((BALLS[id] || [])[2] || id)}</small></button>`).join('')}
    ${PREMIUM.map(([id]) => `<button class="bsel lock" disabled><i style="${sw(id)}"></i><small>🔒 tez kunda</small></button>`).join('')}</div>
    <p class="note">Shar faqat ko‘rinish — natijaga ta’sir qilmaydi.</p><button class="btn ghost" id="bClose">Yopish</button></div>`);
  document.querySelectorAll('#modal .bsel[data-b]').forEach(b => b.onclick = () => { S.ball = b.dataset.b; ls.set('ball', S.ball); send({ action: 'profile', ball: S.ball }); if (S.myTurn || !S.room?.game) club.setBall(S.ball); club.sfx('click'); closeModal(); });
  document.getElementById('bClose').onclick = closeModal;
}
function gameMenu() {
  modal(`<div class="card"><b style="font-size:18px">Menyu</b><div class="list" style="margin-top:10px">
    <button class="btn" id="gm1">${S.settings.muted ? '🔇 Ovozni yoqish' : '🔊 Ovozni o‘chirish'}</button>
    <button class="btn" id="gm2">Grafika: ${S.settings.quality === 'high' ? 'High → Low' : 'Low → High'}</button>
    <button class="btn red" id="gm3">O‘yindan chiqish</button><button class="btn ghost" id="gm4">Davom etish</button></div></div>`);
  document.getElementById('gm1').onclick = () => { S.settings.muted = !S.settings.muted; saveSet(); closeModal(); };
  document.getElementById('gm2').onclick = () => { S.settings.quality = S.settings.quality === 'high' ? 'low' : 'high'; club.setQuality(S.settings.quality); saveSet(); closeModal(); };
  document.getElementById('gm3').onclick = () => { closeModal(); confirmLeave(); };
  document.getElementById('gm4').onclick = closeModal;
}
function modal(html) { closeModal(); const m = document.createElement('div'); m.className = 'modal'; m.id = 'modal'; m.innerHTML = html; document.body.appendChild(m); }
function closeModal() { document.getElementById('modal')?.remove(); }

function showMatchModal() {
  const m = S.match; if (!m) return;
  const left = Math.max(0, Math.ceil(m.seconds - (Date.now() - m.at) / 1000));
  modal(`<div class="card center"><div class="h1" style="font-size:24px;color:var(--gold)">O‘YIN TOPILDI!<small>${esc(m.name)}</small></div>
    <div class="faces">${m.players.map(p => `<img src="${img(p.avatar)}" title="${esc(p.name)}" alt="">`).join('')}</div>
    <div class="note">${m.players.map(p => esc(p.name)).join(' • ')}</div>
    <div class="bar" style="width:100%"><i id="mbar" style="width:${left / m.seconds * 100}%"></i></div>
    <div class="note">${m.accepted ? `Tasdiqlandi. Boshqalar kutilmoqda (${m.count}/${m.players.length})` : `Tasdiqlash uchun ${left} soniya`}</div>
    ${m.accepted ? '' : `<div class="row" style="width:100%"><button class="btn green" id="mAcc">✓ Qabul qilish</button><button class="btn red" id="mDec">Rad etish</button></div>`}</div>`);
  const acc = document.getElementById('mAcc'), dec = document.getElementById('mDec');
  if (acc) acc.onclick = () => { m.accepted = true; send({ action: 'accept', match: m.match }); showMatchModal(); };
  if (dec) dec.onclick = () => { send({ action: 'decline', match: m.match }); S.match = null; closeModal(); goHome(); };
}
setInterval(() => {
  if (S.match && document.getElementById('mbar')) { const left = Math.max(0, S.match.seconds - (Date.now() - S.match.at) / 1000); document.getElementById('mbar').style.width = left / S.match.seconds * 100 + '%'; }
  if (S.page === 'queue') renderQueue();
  if (S.page === 'game') renderTurn();
  const fv = document.getElementById('fpsv'); if (fv) fv.textContent = club.fps() + ' FPS';
}, 250);
function renderQueue() {
  const q = S.queue; const sec = Math.floor((Date.now() - (q?.since ? q.since * 1000 : S.queueStart || Date.now())) / 1000);
  const t = $('#qtime'); if (t) t.textContent = `${(sec / 60) | 0}:${String(sec % 60).padStart(2, '0')}`;
  const c = $('#qcount'); if (c && q?.need) c.textContent = `Navbatda: ${q.count}/${q.need} o‘yinchi`;
  const n = $('#qmode'); if (n && q?.name && n.firstChild) n.firstChild.textContent = q.name;
}

// ------------------------------------------------------------------ game HUD + controls
function fmtT(sec) { sec = Math.max(0, sec | 0); return `${String((sec / 60) | 0).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`; }
function turnLeft(r, g) { return g && g.deadline_in != null ? Math.max(0, Math.ceil(g.deadline_in - (Date.now() - (r._rx || Date.now())) / 1000)) : null; }
function oppOf(g, me) { const cur = g.players.find(p => p.id === g.turn); if (cur && cur.id !== me) return cur;
  const i = g.players.findIndex(p => p.id === me); for (let k = 1; k <= g.players.length; k++) { const p = g.players[(i + k) % g.players.length]; if (p.id !== me) return p; } return null; }
function pcard(p, active, side, r, g) {
  if (!p) return '';
  const left = active && !S.animating && g.phase === 'aim' ? turnLeft(r, g) : null;
  const tk = r.code + ':' + g.throws; if (S.ttKey !== tk && g.deadline_in != null) { S.ttKey = tk; S.ttMax = Math.max(10, Math.round(g.deadline_in)); } const tot = S.ttMax || 30;
  const pct = left == null ? 100 : Math.max(0, Math.min(100, left / tot * 100));
  return `<div class="pn">${p.team ? `<span class="tag ${p.team === 'B' ? 'b' : 'a'}">${p.team}</span>` : ''}${esc(p.name)}</div>
    <div class="pa ${active ? 'on' : ''} ${side}" style="--pct:${pct}%"><img src="${img(p.avatar)}" alt=""><span class="ps">${p.total}</span>${left != null ? `<span class="pt ${left <= 5 ? 'warn' : ''}">${fmtT(left)}</span>` : ''}${p.left ? '<span class="px">chiqdi</span>' : !p.online ? '<span class="px">⚠</span>' : ''}</div>`;
}
function renderGame() {
  if (S.page !== 'game') return;
  const r = S.shown || S.room; const g = r?.game;
  const sb = $('#sb');
  if (sb) {
    if (!g) sb.innerHTML = '';
    else { const n = g.frames;
      sb.innerHTML = `<table><tr class="fh"><td class="nm"></td>${Array.from({ length: n }, (_, i) => `<td>${i + 1}</td>`).join('')}<td class="tt">Σ</td></tr>${g.players.map(p => `<tr class="${p.id === g.turn ? 'cur' : ''}"><td class="nm">${p.team ? `<span class="tag ${p.team === 'B' ? 'b' : 'a'}" style="padding:1px 4px">${p.team}</span> ` : ''}${esc(p.name)}${p.left ? ' ✖' : !p.online ? ' ⚠' : ''}</td>${Array.from({ length: n }, (_, i) => { const f = p.frames[i]; return `<td><span class="m">${f ? f.m.join(' ') : ''}</span><span class="s">${f && f.s != null ? f.s : ''}</span></td>`; }).join('')}<td class="tt">${p.total}</td></tr>`).join('')}</table>`; }
    const an = $('#arname'); if (an && r) an.textContent = 'Arena: ' + (ARENA_NAMES[arenaFor(r.code)] || '');
  }
  renderTurn(); renderCtrl();
}
function renderCards() {
  const r = S.shown || S.room; const g = r?.game; const L = $('#pcL'), R = $('#pcR'), P = $('#apill'), M = $('#mpins'); if (!L) return;
  if (!g) { L.innerHTML = R.innerHTML = P.innerHTML = M.innerHTML = ''; return; }
  const me = g.players.find(p => p.id === r.me) || g.players[0]; const op = oppOf(g, me.id);
  const html = [pcard(me, g.turn === me.id, 'me', r, g), pcard(op, op && g.turn === op.id, 'op', r, g)];
  if (L._h !== html[0]) { L.innerHTML = html[0]; L._h = html[0]; } if (R._h !== html[1]) { R.innerHTML = html[1]; R._h = html[1]; }
  const others = g.players.length > 2 ? `<span class="more">+${g.players.length - 2}</span>` : '';
  const ph = `<small>FRAME ${Math.min(g.frame + 1, g.frames)}/${g.frames}</small><b>${me.total}<i>:</i>${op ? op.total : 0}</b>${others}<span class="net"></span>`;
  if (P._h !== ph) { P.innerHTML = ph; P._h = ph; renderNet(); }
  const up = new Set((g.standing || []).map(s => s[0]));
  const rows = [[6, 7, 8, 9], [3, 4, 5], [1, 2], [0]];
  const mh = rows.map(rw => `<div>${rw.map(i => `<i class="${up.has(i) ? 'u' : ''}"></i>`).join('')}</div>`).join('');
  if (M._h !== mh) { M.innerHTML = mh; M._h = mh; }
}
function renderTurn() {
  renderCards();
  const w = $('#turnw'); if (!w) return; const r = S.shown || S.room; const g = r?.game;
  if (r?.phase === 'countdown') { const left = Math.max(1, Math.ceil(r.countdown_in - (Date.now() - (r._rx || Date.now())) / 1000)); w.innerHTML = `<div class="center" style="margin-top:22vh"><div class="note" style="font-size:16px;color:#fff;text-shadow:0 2px 6px #000">${esc(r.mode_name)} — ${esc(ARENA_NAMES[arenaFor(r.code)] || '')}</div><div class="cd">${left}</div></div>`; return; }
  if (!g) { w.innerHTML = ''; return; }
  const cur = g.players.find(p => p.id === g.turn);
  if (S.animating || !cur || g.phase !== 'aim') { w.innerHTML = ''; return; }
  const mine = g.turn === r.me;
  const html = mine ? '' : `<div class="turn2">${esc(cur.name)} otmoqda…</div>`;
  if (w._h !== html) { w.innerHTML = html; w._h = html; }
}
function renderCtrl() {
  const w = $('#ctrlw'); if (!w) return; const r = S.shown || S.room;
  const mine = S.myTurn && !S.animating && !S.throwQ.length && r?.phase === 'play' && !S.pendingThrow;
  if (!mine) { removeSwipe(); w.innerHTML = ''; return; }
  if (!w.querySelector('.arrows')) w.innerHTML = `<svg class="arrows" viewBox="0 0 200 70"><path d="M22 18 Q100 72 178 18" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" opacity=".92"/><path d="M8 4 L36 12 L18 32 Z" fill="#fff"/><path d="M192 4 L164 12 L182 32 Z" fill="#fff"/></svg><div class="swipe-hint">☝ Yuqoriga suring</div><div class="posbar"><input class="posr" type="range" min="-0.45" max="0.45" step="0.01" value="${S.aim.x}" aria-label="Shar o‘rni"><div class="posh">Sharni suring, keyin ekranni tez yuqoriga siljiting</div></div>`;
  const pr = w.querySelector('.posr'); if (pr && !pr._b) { pr._b = 1; pr.value = S.aim.x; pr.oninput = () => { S.aim.x = +pr.value; club.setAim({ x: S.aim.x, show: true, mine: true }); aimPreview(); }; }
  addSwipe(); placeArrows();
}
let arrowRaf = 0;
function placeArrows() {
  cancelAnimationFrame(arrowRaf);
  const step = () => { const a = ui.querySelector('#ctrlw .arrows'); if (!a) return; const b = club.ballScreen(); const host = ui.getBoundingClientRect();
    const wpx = Math.max(110, b.r * 5.2); a.style.width = wpx + 'px'; a.style.left = (b.x - host.left - wpx / 2) + 'px'; a.style.top = (b.y - host.top + b.r * 0.55) + 'px'; a.style.opacity = b.on ? 1 : 0;
    const h = ui.querySelector('#ctrlw .swipe-hint'); if (h) { h.style.top = (b.y - host.top - b.r * 4.2) + 'px'; }
    arrowRaf = requestAnimationFrame(step); };
  step();
}
const barC = v => { v = Math.max(-1, Math.min(1, v)); return v >= 0 ? `left:50%;width:${v * 50}%` : `left:${50 + v * 50}%;width:${-v * 50}%`; };
const spinTxt = s => Math.abs(s) < 0.08 ? 'to‘g‘ri' : (s < 0 ? '↶ chap ' : '↷ o‘ng ') + Math.round(Math.abs(s) * 100) + '%';
const posTxt = x => Math.abs(x) < 0.03 ? 'markaz' : (x < 0 ? 'chap ' : 'o‘ng ') + Math.round(Math.abs(x) / 0.42 * 100) + '%';
function updateMeters() {
  const set = (id, v) => { const e = document.getElementById(id); if (e) e.textContent = v; };
  set('mpw', Math.round(S.aim.power * 100) + '%'); set('mai', S.aim.aim.toFixed(1) + '°'); set('msp', spinTxt(S.aim.spin));
  const pb = document.getElementById('mpwb'); if (pb) pb.style.width = S.aim.power * 100 + '%';
  const ab = document.getElementById('maib'); if (ab) ab.setAttribute('style', barC(S.aim.aim / 5));
  const sb = document.getElementById('mspb'); if (sb) sb.setAttribute('style', barC(S.aim.spin));
  const z = ui.querySelector('.pos .zone'); if (z && z.firstChild) z.firstChild.textContent = 'Joy: ' + posTxt(S.aim.x);
}
let lastAimSent = 0;
function aimPreview() { const t = performance.now(); if (t - lastAimSent < 150) return; lastAimSent = t; send({ action: 'aim_preview', x: S.aim.x, aim: S.aim.aim }); }

// swipe: up = throw. Angle -> aim, speed -> power, curve -> spin
const canvas = document.getElementById('club');
let sw = null, swipeOn = false;
function addSwipe() { if (swipeOn) return; swipeOn = true; document.addEventListener('pointerdown', pd); document.addEventListener('pointermove', pm); document.addEventListener('pointerup', pu); document.addEventListener('pointercancel', pc); }
function removeSwipe() { if (!swipeOn) return; swipeOn = false; sw = null; document.removeEventListener('pointerdown', pd); document.removeEventListener('pointermove', pm); document.removeEventListener('pointerup', pu); document.removeEventListener('pointercancel', pc); }
function pd(e) { if (!S.myTurn || S.animating || e.target.closest?.('button,input,.sb,.sbd,.gtop,.modal,.atop')) return;
  const b = club.ballScreen(); const near = Math.hypot(e.clientX - b.x, e.clientY - b.y) < Math.max(70, b.r * 3.2);
  sw = { pts: [[e.clientX, e.clientY, performance.now()]], near, kind: null, x0: S.aim.x }; club.sfx('grab'); haptic('light'); }
function swipeParams(pts) {
  // ignore the finger resting still before lift-off: measure the last 180 ms of real movement
  let e = pts.length - 1; while (e > 1 && Math.abs(pts[e][0] - pts[e - 1][0]) + Math.abs(pts[e][1] - pts[e - 1][1]) < 2) e--;
  const b = pts[e], now = b[2]; const a = pts.slice(0, e + 1).find(q => now - q[2] < 180) || pts[0];
  const dy = a[1] - b[1], dx = b[0] - a[0], dt = Math.max(16, b[2] - a[2]), sp = dy / dt;
  if (!(dy > 40 && sp > 0.4)) return null;                       // too slow / too short: not a throw
  const p = Math.min(1, (sp - 0.4) / 1.8);
  const ang = Math.max(-0.22, Math.min(0.22, Math.atan2(dx, dy) * 0.5));
  const s0 = pts[0], DX = b[0] - s0[0], DY = s0[1] - b[1], L = Math.hypot(DX, DY) || 1; let dev = 0;
  for (const q of pts) { const d = ((q[0] - s0[0]) * DY - (s0[1] - q[1]) * DX) / L; if (Math.abs(d) > Math.abs(dev)) dev = d; }
  const spin = Math.max(-1, Math.min(1, -dev / L * 4.5));
  return { power: Math.max(0.12, Math.min(0.95, 0.12 + p * 0.83)), aim: ang / 0.22 * 5, spin: Math.abs(spin) < 0.08 ? 0 : spin };
}
function pm(e) { if (!sw) return;
  if (!sw.kind) { const dx = e.clientX - sw.pts[0][0], dy = e.clientY - sw.pts[0][1]; if (Math.hypot(dx, dy) < 10) return; sw.kind = sw.near && Math.abs(dx) > Math.abs(dy) * 1.1 ? 'pos' : 'swipe'; }
  if (sw.kind === 'pos') { const W = canvas.getBoundingClientRect().width || 360; S.aim.x = Math.max(-0.42, Math.min(0.42, sw.x0 + (e.clientX - sw.pts[0][0]) / W * 1.0)); club.setAim({ x: S.aim.x, show: true, mine: true }); aimPreview(); return; }
  sw.pts.push([e.clientX, e.clientY, performance.now()]); if (sw.pts.length > 80) sw.pts.splice(1, 1);
  const p = swipeParams(sw.pts); if (p) { S.aim.aim = p.aim; S.aim.spin = p.spin; S.aim.power = p.power; club.setAim({ aim: p.aim, spin: p.spin, power: p.power, show: true }); updateMeters(); aimPreview(); } }
function pc() { sw = null; }
function pu(e) {
  if (!sw) return; if (sw.kind === 'pos') { sw = null; club.sfx('click'); return; }
  sw.pts.push([e.clientX, e.clientY, performance.now()]);
  const p = swipeParams(sw.pts); sw = null;
  if (!p) return; // too short: just a tap
  if (!S.myTurn || S.animating || S.pendingThrow) return;
  const g = S.room?.game; const key = `${S.room.code}:${g.throws}`;
  if (S.sentKey === key) return; // one throw per turn, never twice
  S.sentKey = key;
  Object.assign(S.aim, p);
  const id = 't' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
  S.pendingThrow = { action: 'throw', id, x: +S.aim.x.toFixed(3), aim: +p.aim.toFixed(2), power: +p.power.toFixed(3), spin: +p.spin.toFixed(3) };
  send(S.pendingThrow); S.myTurn = false; haptic('medium'); renderCtrl();
  setTimeout(() => { if (S.pendingThrow?.id === id) send(S.pendingThrow); }, 4000); // network retry with the same id
}

// ------------------------------------------------------------------ results / rating
function rematchBox(r) { // "Qayta o'ynash": same room, same players, new game — no need to exit and re-enter
  const live = S.room && S.room.code === r.code ? S.room : null;
  if (live && live.phase === 'lobby') { const n = live.members.length, rd = live.members.filter(m => m.ready).length;
    return `${n < 2 ? '<p class="note">Raqib xonadan chiqib ketdi.</p>' : rd ? `<p class="note" style="color:var(--gold)">Yana o‘ynashga tayyor: ${rd}/${n}</p>` : ''}<button class="cta" data-act="rematch">🔁 QAYTA O‘YNASH</button>`; }
  if (!live || live.phase !== 'over') return '';
  const n = live.members.length, v = live.rematch || [], mine = v.includes(r.me);
  if (n < 2) return `<p class="note">Raqib xonadan chiqib ketdi.</p>`;
  if (mine) return `<button class="cta" disabled style="opacity:.75">⏳ KUTILMOQDA ${v.length}/${n}</button><p class="note">Raqib ham “Qayta o‘ynash”ni bossa, yangi o‘yin darhol boshlanadi.</p>`;
  return `${v.length ? `<p class="note" style="color:var(--gold)">Raqib yana o‘ynashni xohlaydi! (${v.length}/${n})</p>` : ''}<button class="cta" data-act="rematch">🔁 QAYTA O‘YNASH</button>`;
}
function showResults(src) {
  const r = src || S.room; if (!r?.game?.over) return; r._seen = true;
  if (S.results?.room.code === r.code && S.page === 'results' && S.results.room.game.throws === r.game.throws) { S.results.room = r; render(); return; }
  S.results = { room: r }; S.myTurn = false; removeSwipe();
  const won = r.game.over.winners.includes(r.me);
  club.setMode('results'); club.setBowler(S.avatar); club.setReaction(won ? 'win' : 'lose'); if (won) club.sfx('win');
  go('results', true);
}
async function loadTop() {
  segBind('tper', v => { S.topPeriod = v; render(); });
  const box = $('#toplist');
  try {
    const d = await (await fetch(`${API}/api/bowling/top?period=${S.topPeriod}`, { cache: 'no-store' })).json();
    if (S.page !== 'rating') return;
    box.innerHTML = d.rows?.length ? `<table class="top"><tr><th>#</th><th>O‘yinchi</th><th>O‘yin</th><th>G‘al.</th><th>O‘rt.</th><th>Eng</th></tr>${d.rows.map((x, i) => `<tr><td>${i + 1}</td><td>${esc(x.name)}</td><td>${x.games}</td><td>${x.wins}</td><td>${x.avg}</td><td>${x.best}</td></tr>`).join('')}</table>` : '<p class="note">Bu davrda hali hech kim o‘ynamagan. Birinchi bo‘ling!</p>';
  } catch { box.innerHTML = '<p class="note">Reytingni yuklab bo‘lmadi. Internetni tekshiring.</p>'; }
}

render(); connect();
if (/[?&]debug=1/.test(location.search)) { window.__ob = { S, club }; const dd = document.createElement('pre'); dd.style.cssText = 'position:fixed;left:0;top:300px;z-index:99;color:#0f0;background:#000a;font-size:11px;pointer-events:none;white-space:pre-wrap;max-width:60vw'; document.body.appendChild(dd); setInterval(() => dd.textContent = club.dbg(), 500); }
document.addEventListener('visibilitychange', () => { if (!document.hidden && (!S.ws || S.ws.readyState > 1)) connect(); });
