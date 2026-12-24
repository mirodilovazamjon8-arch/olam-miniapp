// Olam TERRITORY — Hududlar jangi (mijoz).
// Barcha qoidalar, janglar, mukofotlar serverda (CF Durable Object "OneTerritory"). Bu fayl faqat ko‘rsatadi va buyruq yuboradi.
import { CFG, armyPos } from './engine.js?v=t2';
import MAP from './map-usa.js?v=t2';

const tg = window.Telegram?.WebApp;
try { tg?.ready(); tg?.expand(); tg?.disableVerticalSwipes?.(); } catch {}
const qs = new URLSearchParams(location.search);
const WS_URL = (() => { const o = qs.get('ws') || ''; return /^wss?:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//.test(o) ? o : 'wss://playrell-mars.timaau90.workers.dev/tws'; })();
const GKEY = 'one-terr-guest' + (WS_URL.startsWith('wss://olam') ? '' : qs.get('b') || ''), PKEY = 'one-terr-pct';   // b= faqat lokal sinovda (bir brauzerda 2 mehmon)
const R = MAP.regions, NR = R.length;
const EMOJI = ['👍', '😂', '😡', '🔥', '😎', '👋', '😱', '🤝', '💪', '🏆'];
const LVL = { 1: 'Oson', 2: 'O‘rta', 3: 'Qiyin' };
const NEUTRAL = '#3a3446', NEUTRAL_LB = '#4b4459';
const TEAM_NAME = ['Ko‘k jamoa', 'Qizil jamoa'], TEAM_COL = ['#3b82f6', '#ef4444'];

const $ = (s, el = document) => el.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const haptic = (t = 'light') => { try { const h = tg?.HapticFeedback; if (!h) return; if (t === 'ok' || t === 'err' || t === 'warn') h.notificationOccurred(t === 'ok' ? 'success' : t === 'err' ? 'error' : 'warning'); else if (t === 'selection') h.selectionChanged(); else h.impactOccurred(t); } catch {} };
// Tasdiqlash: Telegram ichida chiroyli oyna, brauzerda oddiy confirm
const ask = text => new Promise(res => { try { if (tg?.initData && tg.isVersionAtLeast?.('6.2')) return tg.showConfirm(text, ok => res(!!ok)); } catch {} res(window.confirm(text)); });
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const myName = () => (localStorage.getItem('olam-display-name') || '').trim() || tg?.initDataUnsafe?.user?.first_name || '';
const fmtT = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

// ------------------------------------------------------------------ ikonlar
const P = {
  back: '<path d="M15 18l-6-6 6-6"/>', bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>', users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.6-3.6 3.2-5.5 6.5-5.5s5.9 1.9 6.5 5.5"/><path d="M16 4.6a3.5 3.5 0 010 6.8M18.5 14.8c1.7.8 2.7 2.5 3 5.2"/>',
  shield: '<path d="M12 3l8 3v6c0 4.5-3.3 8-8 9-4.7-1-8-4.5-8-9V6z"/>', bot: '<rect x="4" y="8" width="16" height="12" rx="3"/><path d="M12 4v4M8.5 13.5h.01M15.5 13.5h.01M9 17h6"/>',
  trophy: '<path d="M8 4h8v5a4 4 0 01-8 0zM8 6H5a3 3 0 003 4M16 6h3a3 3 0 01-3 4M12 13v4M8 21h8M9.5 17h5"/>', chev: '<path d="M9 6l6 6-6 6"/>',
  sword: '<path d="M14.5 4H20v5.5L10 19.5 4.5 14z"/><path d="M7 17l-3 3M5 13l6 6"/>', plus: '<path d="M12 5v14M5 12h14"/>', info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  chat: '<path d="M4 5h16v11H9l-5 4z"/>', menu: '<path d="M4 7h16M4 12h16M4 17h16"/>', flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>', zin: '<path d="M12 6v12M6 12h12"/>', zout: '<path d="M6 12h12"/>',
  fit: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>', share: '<path d="M12 3v12M7 8l5-5 5 5"/><path d="M5 13v6h14v-6"/>', copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 00-1-1H5a1 1 0 00-1 1v10a1 1 0 001 1h3"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>', check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', book: '<path d="M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2zM4 19V5"/>', exit: '<path d="M10 4H5v16h5M14 8l4 4-4 4M18 12H9"/>', down: '<path d="M12 4v12M7 11l5 5 5-5M5 20h14"/>', send: '<path d="M4 12l16-8-6 16-3-7z"/>',
};
const ic = (n, cls = 'ico') => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${P[n]}</svg>`;
const STAR = 'M0,-6 L1.8,-1.9 6,-1.9 2.6,0.9 3.8,5 0,2.6 -3.8,5 -2.6,0.9 -6,-1.9 -1.8,-1.9Z';
const SHIELD = 'M0,-5.5 L5,-3.5 L5,0.5 C5,3.5 2.8,5.5 0,6.5 C-2.8,5.5 -5,3.5 -5,0.5 L-5,-3.5Z';

// ------------------------------------------------------------------ holat
const S = {
  conn: 'connecting', me: null, profile: null, view: 'boot', room: null, game: null, st: null, stAt: 0, queue: null, qmode: 'ffa', end: null, endOpen: false,
  sel: -1, focus: -1, deployMode: false, pct: [0.25, 0.5, 0.75, 1].includes(+localStorage.getItem(PKEY)) ? +localStorage.getItem(PKEY) : 0.5,
  chat: [], unread: 0, sheet: null, solo: { lvl: 2, mode: 'ffa', bots: 3 }, pendingJoin: null, wantTeam: false, replaced: false, awaitRoom: false, deadSeen: false, booted: false, lat: 0,
};
{ // taklif havolasi: ?room=1234 yoki Telegram start_param "terr1234"
  const sp = String(tg?.initDataUnsafe?.start_param || '');
  const c = qs.get('room') || (/^terr_?\d{4}$/.test(sp) ? sp.replace(/\D/g, '') : '');
  if (/^\d{4}$/.test(c)) S.pendingJoin = c;
}

// ------------------------------------------------------------------ aloqa
let ws = null, retry = 0, pingT = 0, retryT = 0;
function connect() {
  clearTimeout(retryT);
  if (ws && (ws.readyState === 0 || ws.readyState === 1)) return;
  S.conn = 'connecting'; banner();
  try { ws = new WebSocket(WS_URL); } catch { return later(); }
  const me = ws;
  ws.onopen = () => { retry = 0; me.send(JSON.stringify({ k: 'hello', init: tg?.initData || '', guest: localStorage.getItem(GKEY) || '', name: myName() })); };
  ws.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch { return; } try { onMsg(m); } catch (err) { console.error(err); } };
  ws.onclose = () => { if (ws !== me) return; clearInterval(pingT); ws = null; if (S.replaced) return; S.conn = 'off'; banner(); later(); };
  ws.onerror = () => {};
}
function later() { clearTimeout(retryT); retryT = setTimeout(connect, Math.min(8000, 500 * 2 ** retry++)); }
function send(o) { if (ws && ws.readyState === 1) { ws.send(JSON.stringify(o)); return true; } toast('Aloqa yo‘q — qayta ulanmoqda…', 'bad'); connect(); return false; }
document.addEventListener('visibilitychange', () => { if (!document.hidden && !S.replaced && (!ws || ws.readyState > 1)) { retry = 0; connect(); } });
window.addEventListener('online', () => { retry = 0; connect(); });

function banner() {
  let b = $('#conn');
  const show = S.conn !== 'on' && S.booted;
  if (!show) { b?.remove(); return; }
  if (!b) { b = document.createElement('div'); b.id = 'conn'; b.className = 'conn'; document.body.appendChild(b); }
  b.innerHTML = `<span class="spin"></span>${S.conn === 'off' ? 'Aloqa uzildi — qayta ulanmoqda' : 'Ulanmoqda…'}`;
}

function onMsg(m) {
  switch (m.k) {
    case 'welcome': {
      S.me = m.you; S.profile = m.profile; S.conn = 'on';
      if (m.guest) localStorage.setItem(GKEY, m.guest);
      clearInterval(pingT); pingT = setInterval(() => send({ k: 'ping', c: Date.now() }), 20000);
      banner();
      const first = !S.booted; S.booted = true;
      if (S.pendingJoin) { send({ k: 'join', code: S.pendingJoin }); S.pendingJoin = null; }
      else if (S.view === 'queue' && S.qmode) send({ k: 'quick', mode: S.qmode });     // navbat uzilishda yo‘qoladi — qayta navbatga
      if (first) { S.view = 'home'; render(); }
      if (['room', 'game'].includes(S.view)) {          // qayta ulanish: server xona/o‘yinni qayta yuboradi; yo‘q bo‘lsa — menyuga
        S.awaitRoom = true;
        setTimeout(() => { if (S.awaitRoom && !S.endOpen) { S.awaitRoom = false; S.room = null; S.game = null; go('home'); toast('Xona yopilgan'); } }, 1800);
      }
      return;
    }
    case 'room': {
      S.awaitRoom = false;
      const prev = S.room; S.room = m.room;
      if (S.wantTeam && m.room.kind === 'friends' && m.room.host === S.me?.uid && m.room.mode !== 'team') { S.wantTeam = false; send({ k: 'set', mode: 'team', size: 2 }); }
      if (m.room.phase === 'lobby' && (m.room.kind === 'friends' || m.room.kind === 'tourney')) {
        if (S.view === 'game' && S.endOpen) { if (S.sheet === 'end') drawSheet(); return; }
        if (S.view !== 'room') { go('room'); return; }
        if (!prev || prev.code !== m.room.code) S.chat = [];
        if (S.view === 'room') render();
      } else if (S.view === 'game') { drawTop(); }
      return;
    }
    case 'game': {
      S.awaitRoom = false;
      const same = S.game && S.game.gid === m.gid && S.view === 'game';
      S.game = m; S.st = m.s; S.stAt = performance.now(); S.queue = null;
      if (same) { refreshAll(); return; }
      S.end = null; S.endOpen = false; S.sel = -1; S.focus = -1; S.deployMode = false; S.deadSeen = false; S.sheet = null;
      go('game');
      return;
    }
    case 'tk': if (S.game && S.view === 'game') { S.st = m.s; S.stAt = performance.now(); onTick(); } return;
    case 'ev': if (S.game && S.view === 'game') fx(m.e); return;
    case 'end': {
      S.end = m; if (m.profile) S.profile = m.profile;
      if (S.view !== 'game') return;
      S.endOpen = true; S.sel = -1; S.deployMode = false;
      const win = m.winners.includes(S.game?.you);
      haptic(win ? 'ok' : 'warn');
      setTimeout(() => openSheet('end'), 700);
      return;
    }
    case 'queue': {
      S.queue = m.mode ? m : null;
      if (m.mode) { S.qmode = m.mode; if (S.view !== 'queue') go('queue'); else render(); }
      else if (S.view === 'queue') go('home');
      return;
    }
    case 'chat': {
      S.chat.push({ uid: m.uid, name: m.name, text: m.text }); if (S.chat.length > 60) S.chat.shift();
      if (S.sheet === 'chat') drawSheet(); else { S.unread++; badge(); }
      if (S.view === 'game') chatFx(m.name, m.text);
      return;
    }
    case 'emo': emoFx(m.uid, m.e); return;
    case 'err': toast(m.m, 'bad'); haptic('err'); return;
    case 'note': toast(m.m); return;
    case 'replaced': S.replaced = true; showFull('Boshqa oynada ochildi', 'Bu hisob boshqa qurilma yoki oynada o‘yinga kirdi. Shu yerda davom etish uchun qayta ulaning.', 'Shu yerda davom etish', () => { S.replaced = false; $('.full')?.remove(); retry = 0; connect(); }); return;
    case 'kicked': S.room = null; go('home'); toast('Xona egasi sizni chiqardi', 'bad'); return;
    case 'left': S.room = null; S.game = null; S.end = null; S.endOpen = false; S.chat = []; S.unread = 0; closeSheet(); go(S.after || 'home'); S.after = null; return;
    case 'pong': S.lat = Date.now() - m.c; return;
    case 'profile': S.profile = m.profile; if (S.view === 'home') render(); return;
  }
}

// ------------------------------------------------------------------ navigatsiya
function go(v) {
  if (S.view === 'game' && v !== 'game') stopGame();
  S.view = v; render();
  try { tg?.BackButton?.show(); } catch {}
}
function back() {
  if (S.sheet) return closeSheet();
  switch (S.view) {
    case 'game': if (S.endOpen) return openSheet('end'); return openSheet('menu');
    case 'room': ask('Xonadan chiqasizmi?').then(ok => ok && send({ k: 'leave' })); return;
    case 'queue': send({ k: 'cancel' }); return;
    case 'home': location.href = '../#games'; return;
    default: go('home');
  }
}
try { tg?.BackButton?.onClick(back); } catch {}

function render() {
  const app = $('#app');
  document.body.classList.toggle('in-game', S.view === 'game');
  try { const dark = S.view === 'game'; tg?.setHeaderColor?.(dark ? '#17131f' : '#ffffff'); tg?.setBackgroundColor?.(dark ? '#0f0c16' : '#ffffff'); } catch {}
  if (S.view === 'boot') { app.innerHTML = '<div class="boot"><span class="spin"></span></div>'; return; }
  if (S.view === 'game') { buildGame(); return; }
  app.innerHTML = ({ home: vHome, quick: vQuick, queue: vQueue, friends: vFriends, team: vTeam, bots: vBots, tourney: vTourney, room: vRoom }[S.view] || vHome)();
  window.scrollTo(0, 0);
}

const head = (title, backBtn = true) => `<header class="top"><div class="wrap">
  ${backBtn ? `<button class="ib" data-a="back" aria-label="Orqaga">${ic('back')}</button>` : ''}
  <div class="brand"><img src="../assets/one-icon.png" alt="">Olam</div><h1>${esc(title)}</h1>
  ${S.me?.tg ? `<span class="coin" title="Olam Coin"><i></i>${S.profile?.coins ?? 0}</span>` : ''}</div></header>`;

function miniMap() {
  const cols = ['#7c3aed', '#ef4444', '#10b981', '#f59e0b', '#3b82f6', '#ec4899'];
  const fill = i => { const h = (i * 7 + 3) % 11; return h < 6 ? cols[(i * 5) % 6] : NEUTRAL; };
  return `<svg class="mini" viewBox="0 0 ${MAP.w} ${MAP.h}" aria-hidden="true">${R.map((r, i) => `<path d="${r.d}" fill="${fill(i)}"/>`).join('')}</svg>`;
}

function vHome() {
  const p = S.profile;
  return `${head('Hududlar jangi')}
  <main class="wrap page">
    <section class="hero">${miniMap()}<div class="kicker">Olam TERRITORY</div><h2>Hududlar jangi</h2>
      <p>Qo‘shin yuboring, qo‘shni hududlarni egallang va xaritani o‘z rangingizga bo‘yang. Real vaqtda, 5–10 o‘yinchi.</p></section>
    <div class="modes">
      <button class="mode main" data-a="v" data-v="quick"><span class="mi">${ic('bolt')}</span><span class="mt"><b>Tezkor o‘yin</b><small>Onlayn raqiblar · 3–6 daqiqa</small></span>${ic('chev')}</button>
      <button class="mode" data-a="v" data-v="friends"><span class="mi">${ic('users')}</span><span class="mt"><b>Do‘stlar bilan</b><small>4 xonali kod bilan xona</small></span>${ic('chev')}</button>
      <button class="mode" data-a="v" data-v="team"><span class="mi">${ic('shield')}</span><span class="mt"><b>Jamoaviy jang</b><small>2×2 yoki 3×3</small></span>${ic('chev')}</button>
      <button class="mode" data-a="v" data-v="bots"><span class="mi">${ic('bot')}</span><span class="mt"><b>Botlarga qarshi</b><small>Yakka mashq · 3 daraja</small></span>${ic('chev')}</button>
      <button class="mode" data-a="v" data-v="tourney"><span class="mi">${ic('trophy')}</span><span class="mt"><b>Turnir</b><small>3 raund · ochkolar · chempion</small></span>${ic('chev')}</button>
    </div>
    ${S.me?.tg && p ? `<div class="stats"><div class="stat"><b>${p.games}</b><small>O‘yin</small></div><div class="stat"><b>${p.wins}</b><small>G‘alaba</small></div><div class="stat"><b>${p.caps}</b><small>Egallangan</small></div><div class="stat"><b>${p.coins}</b><small>Olam Coin</small></div></div>`
      : `<div class="note">Siz mehmon sifatida o‘ynayapsiz. Olam Coin va statistika faqat Telegram (@onesuperapp) orqali kirganda yoziladi.</div>`}
    <button class="link" data-a="rules">${ic('book')}Qanday o‘ynaladi?</button>
  </main>`;
}

function vQuick() {
  return `${head('Tezkor o‘yin')}<main class="wrap page">
    <p class="lead">Raqiblar topilishi bilan o‘yin boshlanadi. Odam yetmasa, bo‘sh joylarga botlar qo‘shiladi.</p>
    <div class="modes">
      <button class="mode main" data-a="quick" data-m="ffa"><span class="mi">${ic('bolt')}</span><span class="mt"><b>Hammaga qarshi</b><small>5–10 o‘yinchi · har kim o‘zi uchun</small></span>${ic('chev')}</button>
      <button class="mode" data-a="quick" data-m="team2"><span class="mi">${ic('users')}</span><span class="mt"><b>Jamoaviy 2×2</b><small>Ittifoqchi bilan birga</small></span>${ic('chev')}</button>
      <button class="mode" data-a="quick" data-m="team3"><span class="mi">${ic('shield')}</span><span class="mt"><b>Jamoaviy 3×3</b><small>Katta jamoa jangi</small></span>${ic('chev')}</button>
    </div></main>`;
}

function vQueue() {
  const q = S.queue || { n: 1, wait: 0, fill: 15, mode: S.qmode };
  const name = { ffa: 'Hammaga qarshi', team2: 'Jamoaviy 2×2', team3: 'Jamoaviy 3×3' }[q.mode] || '';
  return `${head('Raqib qidirilmoqda')}<main class="wrap page"><div class="queue">
    <div class="radar"></div><h2>${esc(name)}</h2><p>Navbatda: <b>${q.n}</b> o‘yinchi · ${q.wait} s</p>
    <p style="margin-top:6px">${q.fill > 0 ? `Botlar qo‘shilishiga ~${q.fill} s` : 'O‘yin boshlanmoqda…'}</p>
    </div></main><div class="foot"><div class="wrap"><button class="btn ghost wide" data-a="cancel">Bekor qilish</button></div></div>`;
}

function codeJoin(label) {
  return `<div class="card"><b>${label}</b><p class="lead" style="margin-top:4px">Do‘stingiz bergan 4 xonali kodni kiriting.</p>
    <div class="codein"><input id="code" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="····" aria-label="Xona kodi"><button class="btn dark" data-a="join">Kirish</button></div></div>`;
}
function vFriends() {
  return `${head('Do‘stlar bilan')}<main class="wrap page">
    <p class="lead">Xona yarating va kodni do‘stlaringizga yuboring. Hamma tayyor bo‘lgach, xona egasi o‘yinni boshlaydi. 2–10 ishtirokchi, bo‘sh joyga bot qo‘shish mumkin.</p>
    <button class="btn pri wide" data-a="create" data-kind="friends" style="margin-top:8px">${ic('plus')}Xona yaratish</button>
    ${codeJoin('Xonaga kirish')}</main>`;
}
function vTeam() {
  return `${head('Jamoaviy jang')}<main class="wrap page">
    <p class="lead">Ikki jamoa: Ko‘k va Qizil. Ittifoqchilar bir-biriga qo‘shin yubora oladi. Raqib jamoani yo‘q qilgan yoki vaqt tugaganda ko‘proq hududga ega jamoa g‘olib.</p>
    <h3 class="sec">Onlayn</h3>
    <div class="row2"><button class="btn pri" data-a="quick" data-m="team2">2×2 qidirish</button><button class="btn pri" data-a="quick" data-m="team3">3×3 qidirish</button></div>
    <h3 class="sec">Do‘stlar bilan</h3>
    <button class="btn dark wide" data-a="create" data-kind="team">${ic('plus')}Jamoaviy xona yaratish</button>
    ${codeJoin('Jamoaviy xonaga kirish')}</main>`;
}
function vBots() {
  const s = S.solo;
  return `${head('Botlarga qarshi')}<main class="wrap page">
    <p class="lead">Yakka mashq. Botlar haqiqiy strategiya bilan o‘ynaydi: zaif qo‘shnilarga hujum qiladi, chegarani himoya qiladi, zaxirani joylaydi.</p>
    <div class="field"><label>Daraja</label><div class="seg">${[1, 2, 3].map(l => `<button class="${s.lvl === l ? 'on' : ''}" data-a="slvl" data-v="${l}">${LVL[l]}</button>`).join('')}</div></div>
    <div class="field"><label>Rejim</label><div class="seg">${[['ffa', 'Hammaga qarshi'], ['t2', '2×2'], ['t3', '3×3']].map(([k, n]) => `<button class="${s.mode === k ? 'on' : ''}" data-a="smode" data-v="${k}">${n}</button>`).join('')}</div></div>
    ${s.mode === 'ffa' ? `<div class="field"><label>Botlar soni</label><div class="step"><button data-a="sbots" data-v="-1" aria-label="Kamaytirish">−</button><b>${s.bots}</b><button data-a="sbots" data-v="1" aria-label="Ko‘paytirish">+</button></div></div>` : `<div class="note">Siz va ${s.mode === 't2' ? '1 ta' : '2 ta'} bot — bir jamoada, qarshida ${s.mode === 't2' ? '2' : '3'} ta bot.</div>`}
    </main><div class="foot"><div class="wrap"><button class="btn pri wide" data-a="solo">${ic('sword')}Boshlash</button><small>G‘alaba: ${s.lvl * 5} Olam Coin (Telegram orqali kirganda)</small></div></div>`;
}
function vTourney() {
  return `${head('Turnir')}<main class="wrap page">
    <p class="lead">3 raund ketma-ket. Har raundda o‘rin uchun ochko: 1-o‘rin 10, 2-o‘rin 6, 3-o‘rin 4, keyin 3, 2, 1. Eng ko‘p ochko to‘plagan — chempion (+25 Olam Coin).</p>
    <button class="btn pri wide" data-a="create" data-kind="tourney" style="margin-top:8px">${ic('trophy')}Turnir xonasi yaratish</button>
    ${codeJoin('Turnirga kirish')}</main>`;
}

function avatar(m, i) {
  const col = m.bot ? '#6b6478' : ['#7c3aed', '#ef4444', '#10b981', '#f59e0b', '#3b82f6', '#ec4899', '#14b8a6', '#f97316', '#84cc16', '#06b6d4'][i % 10];
  const ch = m.bot ? ic('bot') : esc((m.name || '?').replace(/^[^\p{L}\p{N}]+/u, '').charAt(0).toUpperCase() || '?');
  return `<span class="av ${m.bot ? '' : m.online ? 'on' : 'off'}" style="background:${col}">${m.bot ? '<span style="width:20px;height:20px;display:grid">' + ch + '</span>' : ch}</span>`;
}
function memRow(r, m, i, small) {
  const me = m.uid === S.me?.uid, isHost = r.host === S.me?.uid;
  const st = m.bot ? `<span class="pill">${LVL[m.lvl] || ''}</span>` : m.uid === r.host ? '<span class="pill pri">Egasi</span>' : !m.online ? '<span class="pill">Oflayn</span>' : m.ready ? '<span class="pill ok">Tayyor</span>' : '<span class="pill">Kutilmoqda</span>';
  return `<div class="mem">${avatar(m, i)}<div class="mt"><b>${esc(m.name)}${me ? ' (siz)' : ''}</b>${small ? '' : `<small>${m.bot ? 'Bot' : m.online ? 'Onlayn' : 'Aloqa yo‘q'}</small>`}</div>${st}
    ${isHost && !me ? `<button class="kick" data-a="kickm" data-u="${esc(m.uid)}" aria-label="Chiqarish">${ic('x')}</button>` : ''}</div>`;
}
function vRoom() {
  const r = S.room; if (!r) return vHome();
  const isHost = r.host === S.me?.uid, me = r.members.find(m => m.uid === S.me?.uid);
  const tourney = r.kind === 'tourney', team = r.mode === 'team';
  const lim = team ? r.size * 2 : 10, n = r.members.length;
  const scoreRows = tourney && r.round > 0 ? Object.entries(S.end?.score || {}).sort((a, b) => b[1] - a[1]) : [];
  let list;
  if (team) {
    list = `<div class="teams">${[0, 1].map(t => { const ms = r.members.map((m, i) => [m, i]).filter(([m]) => m.team === t);
      return `<div class="team"><h4><i style="background:${TEAM_COL[t]}"></i>${TEAM_NAME[t]} · ${ms.length}/${r.size}</h4>${ms.map(([m, i]) => memRow(r, m, i, true)).join('') || '<small style="color:var(--dim)">Bo‘sh</small>'}
        ${me && me.team !== t && ms.length < r.size ? `<button class="btn ghost sm wide" data-a="teamto" data-t="${t}">Shu jamoaga o‘tish</button>` : ''}</div>`; }).join('')}</div>`;
  } else list = `<div class="card" style="padding:4px 14px">${r.members.map((m, i) => memRow(r, m, i)).join('')}</div>`;
  const waiting = r.members.filter(m => !m.bot && m.uid !== r.host && (!m.ready || !m.online)).length;
  return `${head(tourney ? 'Turnir xonasi' : team ? 'Jamoaviy xona' : 'Do‘stlar xonasi')}<main class="wrap page">
    <div class="codecard"><small>XONA KODI</small><div class="code">${esc(r.code)}</div>
      <div class="row2"><button class="btn" data-a="share">${ic('share')}Ulashish</button><button class="btn" data-a="copy">${ic('copy')}Nusxa</button></div></div>
    ${tourney ? `<div class="card"><b>Turnir: ${r.round >= r.rounds ? 'yakunlandi' : `${r.round + 1}-raund / ${r.rounds}`}</b>${r.champion ? `<p class="lead" style="margin:4px 0 0">🏆 Chempion: <b>${esc(r.members.find(m => m.uid === r.champion)?.name || '—')}</b>. Yangi turnir boshlash mumkin.</p>` : ''}
      ${scoreRows.length ? `<table class="score">${scoreRows.map(([u, s]) => `<tr><td>${esc(r.members.find(m => m.uid === u)?.name || 'O‘yinchi')}</td><td>${s}</td></tr>`).join('')}</table>` : ''}</div>` : ''}
    ${isHost && r.kind === 'friends' ? `<div class="field"><label>Rejim</label><div class="seg"><button class="${!team ? 'on' : ''}" data-a="rmode" data-v="ffa">Hammaga qarshi</button><button class="${team ? 'on' : ''}" data-a="rmode" data-v="team">Jamoaviy</button></div></div>
      ${team ? `<div class="field"><div class="seg"><button class="${r.size === 2 ? 'on' : ''}" data-a="rsize" data-v="2">2×2</button><button class="${r.size === 3 ? 'on' : ''}" data-a="rsize" data-v="3">3×3</button></div></div>` : ''}` : ''}
    <h3 class="sec">Ishtirokchilar · ${n}/${lim}</h3>${list}
    ${isHost && n < lim ? `<h3 class="sec">Bot qo‘shish</h3><div class="botrow">${[1, 2, 3].map(l => `<button class="btn ghost sm" data-a="addbot" data-v="${l}">${ic('bot')}${LVL[l]}</button>`).join('')}</div>
      ${team ? '<button class="btn ghost sm wide" data-a="fill" style="margin-top:8px">Bo‘sh joylarni botlar bilan to‘ldirish</button>' : ''}` : ''}
    <button class="link" data-a="chat">${ic('chat')}Xona chati${S.unread ? ` (${S.unread})` : ''}</button>
    <button class="link" data-a="rules" style="margin-top:0">${ic('book')}Qoidalar</button>
  </main>
  <div class="foot"><div class="wrap">${isHost
    ? `<button class="btn pri wide" data-a="start">${ic('sword')}O‘yinni boshlash</button><small>${n < 2 ? 'Kamida 2 ishtirokchi kerak' : team && n !== lim ? `Jamoaviy jang uchun ${lim} ishtirokchi kerak` : waiting ? `${waiting} kishi hali tayyor emas` : 'Hamma tayyor!'}</small>`
    : `<button class="btn ${me?.ready ? 'ok' : 'pri'} wide" data-a="ready">${me?.ready ? ic('check') + 'Tayyorman' : 'Tayyorman deb belgilash'}</button><small>${me?.ready ? 'Xona egasi boshlashini kuting' : 'Tayyor bo‘lsangiz bosing'}</small>`}</div></div>`;
}

// ------------------------------------------------------------------ lobbi tugmalari
document.addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b || S.view === 'game' && !b.closest('.sheet')) return;
  const a = b.dataset.a;
  haptic('light');
  switch (a) {
    case 'back': return back();
    case 'v': return go(b.dataset.v);
    case 'rules': return openSheet('rules');
    case 'quick': S.qmode = b.dataset.m; S.queue = null; if (send({ k: 'quick', mode: b.dataset.m })) go('queue'); return;
    case 'cancel': send({ k: 'cancel' }); return go('home');
    case 'create': S.wantTeam = b.dataset.kind === 'team'; send({ k: 'create', kind: b.dataset.kind === 'tourney' ? 'tourney' : 'friends' }); return;
    case 'join': { const c = ($('#code')?.value || '').replace(/\D/g, ''); if (c.length !== 4) return toast('Kod 4 ta raqamdan iborat', 'bad'); send({ k: 'join', code: c }); return; }
    case 'slvl': S.solo.lvl = +b.dataset.v; return render();
    case 'smode': S.solo.mode = b.dataset.v; return render();
    case 'sbots': S.solo.bots = clamp(S.solo.bots + +b.dataset.v, 1, 7); return render();
    case 'solo': { const s = S.solo; send({ k: 'solo', lvl: s.lvl, mode: s.mode === 'ffa' ? 'ffa' : 'team', size: s.mode === 't3' ? 3 : 2, bots: s.bots }); return; }
    case 'ready': { const me = S.room?.members.find(m => m.uid === S.me?.uid); send({ k: 'ready', v: !me?.ready }); return; }
    case 'start': return void send({ k: 'start' });
    case 'rmode': return void send({ k: 'set', mode: b.dataset.v, size: S.room?.size || 2 });
    case 'rsize': return void send({ k: 'set', mode: 'team', size: +b.dataset.v });
    case 'addbot': return void send({ k: 'bot', lvl: +b.dataset.v });
    case 'fill': return void send({ k: 'fill' });
    case 'kickm': return void send({ k: 'kick', uid: b.dataset.u });
    case 'teamto': return void send({ k: 'team', t: +b.dataset.t });
    case 'share': return share();
    case 'copy': return copy(S.room?.code || '');
    case 'chat': return openSheet('chat');
  }
});
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'code') $('[data-a="join"]')?.click(); if (e.key === 'Enter' && e.target.id === 'chatin') sendChat(); });
document.addEventListener('input', e => { if (e.target.id === 'code') e.target.value = e.target.value.replace(/\D/g, '').slice(0, 4); });

function inviteLink(code) { return `https://t.me/onesuperapp?startapp=terr${code}`; }
function share() {
  const code = S.room?.code; if (!code) return;
  const link = inviteLink(code), text = `Olam TERRITORY — Hududlar jangi! Xona kodi: ${code}. Kirib, xaritani birga bo‘lishamiz 🗺️`;
  try { if (tg?.openTelegramLink && tg.initData) { tg.openTelegramLink(`https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent(text)}`); return; } } catch {}
  if (navigator.share) { navigator.share({ title: 'Olam TERRITORY', text, url: link }).catch(() => {}); return; }
  copy(text + ' ' + link);
}
async function copy(t) {
  try { await navigator.clipboard.writeText(t); toast('Nusxa olindi', 'ok'); }
  catch { const i = document.createElement('textarea'); i.value = t; document.body.appendChild(i); i.select(); try { document.execCommand('copy'); toast('Nusxa olindi', 'ok'); } catch { toast(t); } i.remove(); }
}

// ------------------------------------------------------------------ bildirishnoma / oynalar
function toast(t, kind = '') {
  const box = $('#toasts'); const d = document.createElement('div'); d.className = 'toast ' + kind; d.textContent = t; box.appendChild(d);
  while (box.children.length > 3) box.firstChild.remove();
  setTimeout(() => d.remove(), kind === 'bad' ? 2600 : 2200);
}
function showFull(title, text, btn, fn) {
  $('.full')?.remove();
  const d = document.createElement('div'); d.className = 'full';
  d.innerHTML = `<div><img src="../assets/one-icon.png" alt="" style="width:64px;height:64px;border-radius:18px"><h2>${esc(title)}</h2><p>${esc(text)}</p><button class="btn pri">${esc(btn)}</button></div>`;
  d.querySelector('button').onclick = fn; document.body.appendChild(d);
}
function openSheet(name) { S.sheet = name; if (name === 'chat') { S.unread = 0; badge(); } drawSheet(); }
function closeSheet() { S.sheet = null; $('.sheet-bg')?.remove(); }
function drawSheet() {
  let bg = $('.sheet-bg');
  if (!S.sheet) return bg?.remove();
  if (!bg) { bg = document.createElement('div'); bg.className = 'sheet-bg'; bg.addEventListener('click', e => { if (e.target === bg && S.sheet !== 'end') closeSheet(); }); document.body.appendChild(bg); }
  const keepInput = S.sheet === 'chat' ? ($('#chatin')?.value || '') : '';
  const body = { rules: shRules, menu: shMenu, info: shInfo, chat: shChat, end: shEnd, dead: shDead }[S.sheet]?.() || '';
  bg.innerHTML = `<div class="sheet" role="dialog"><div class="grab"></div>${body}</div>`;
  if (S.sheet === 'chat') { const l = $('.chatlist'); if (l) l.scrollTop = l.scrollHeight; const i = $('#chatin'); if (i) { i.value = keepInput; } }
}
document.addEventListener('click', e => {
  const b = e.target.closest('.sheet [data-s]'); if (!b) return;
  const a = b.dataset.s; haptic('light');
  switch (a) {
    case 'close': return closeSheet();
    case 'surrender': ask('Rostdan taslim bo‘lasizmi? Hududlaringiz bo‘sh qoladi va mukofot berilmaydi.').then(ok => { if (ok) { send({ k: 'surrender' }); closeSheet(); } }); return;
    case 'leave': {
      const free = S.endOpen || !alive() || !S.st || S.st.over;
      (free ? Promise.resolve(true) : ask('O‘yindan chiqasizmi? Bu taslim bo‘lish hisoblanadi.')).then(ok => { if (ok) { S.after = 'home'; send({ k: 'leave' }); } });
      return;
    }
    case 'rules': return openSheet('rules');
    case 'emo': send({ k: 'emo', e: b.dataset.e }); return closeSheet();
    case 'chatsend': return sendChat();
    case 'again': closeSheet(); S.endOpen = false; send({ k: 'again' }); return;
    case 'toroom': closeSheet(); S.endOpen = false; if (S.room && S.room.phase === 'lobby') go('room'); else send({ k: 'again' }); return;
    case 'watch': return closeSheet();
    case 'focus': { const r = +b.dataset.r; closeSheet(); setFocus(r); centerOn(r); return; }
  }
});
function sendChat() { const i = $('#chatin'); const t = (i?.value || '').trim(); if (!t) return; if (send({ k: 'chat', text: t })) i.value = ''; }
function badge() {
  document.querySelectorAll('[data-badge="chat"]').forEach(el => { el.querySelector('.badge')?.remove(); if (S.unread) el.insertAdjacentHTML('beforeend', `<span class="badge">${S.unread > 9 ? '9+' : S.unread}</span>`); });
  if (S.view === 'room') { const l = $('[data-a="chat"]'); if (l) l.innerHTML = `${ic('chat')}Xona chati${S.unread ? ` (${S.unread})` : ''}`; }
}

function shRules() {
  return `<h2>Qanday o‘ynaladi?</h2><ol class="rules">
    <li>Har bir o‘yinchi bitta hududdan boshlaydi. Hududlardagi qo‘shin o‘z-o‘zidan ko‘payadi.</li>
    <li>O‘z hududingizni bosing, keyin <b>qo‘shni</b> hududni bosing yoki barmoq bilan surib torting — tanlangan ulush (25–100%) yo‘lga chiqadi. Hududda doim kamida 1 askar qoladi.</li>
    <li>Jang: yetib kelgan qo‘shin (±12% omad bilan) himoyachilardan ko‘p bo‘lsa, hudud sizning rangingizga o‘tadi. Kam bo‘lsa, ikkala tomon ham askar yo‘qotadi.</li>
    <li><b>★ Shahar</b> — qo‘shin 2 baravar tez o‘sadi. <b>Qal’a</b> (qalqon) — himoya 1.5 baravar kuchli. Kulrang hududlar — betaraf, ular ham himoyalangan.</li>
    <li>Har 6 soniyada <b>zaxira</b> keladi (+1 va har 3 hudud uchun yana +1). Zaxira tugmasi bilan istalgan hududingizga tashlang.</li>
    <li>O‘z (va jamoadoshlar) hududlari orasida qo‘shin ko‘chirish mumkin. Qarama-qarshi yo‘nalishdagi qo‘shinlar yo‘lda to‘qnashadi.</li>
    <li>G‘alaba: barcha raqiblarni yo‘q qilish yoki vaqt (6 daqiqa) tugaganda eng ko‘p hududga ega bo‘lish.</li>
    <li>Olam Coin natijaga qarab server tomonidan beriladi (Telegram orqali kirganlarga, kuniga 300 gacha). Pul tikish yo‘q.</li>
  </ol><div class="acts"><button class="btn dark wide" data-s="close">Tushunarli</button></div>`;
}
function shMenu() {
  const alive_ = alive();
  return `<h2>O‘yin menyusi</h2><div class="acts">
    <button class="btn ghost wide" data-s="rules">${ic('book')}Qoidalar</button>
    ${alive_ ? `<button class="btn ghost wide" data-s="surrender">${ic('flag')}Taslim bo‘lish</button>` : ''}
    <button class="btn ghost wide" data-s="leave" style="color:var(--bad)">${ic('exit')}O‘yindan chiqish</button>
    <button class="btn dark wide" data-s="close">Davom etish</button></div>`;
}
function shDead() {
  return `<div class="endbox"><div class="big">YENGILDINGIZ</div><h2>Hududlaringiz tugadi</h2><p>O‘yin oxirigacha kuzatishingiz mumkin — natija va mukofot o‘yin tugaganda hisoblanadi.</p></div>
    <div class="acts"><button class="btn pri wide" data-s="watch">Kuzatish</button><button class="btn ghost wide" data-s="leave">Chiqish</button></div>`;
}
function shChat() {
  const list = S.chat.length ? S.chat.map(c => `<div class="${c.uid === S.me?.uid ? 'me' : ''}"><b>${esc(c.name)}</b>${esc(c.text)}</div>`).join('') : '<div class="empty">Hali xabar yo‘q</div>';
  return `<h2>Chat</h2><div class="chatlist">${list}</div>
    <div class="emos">${EMOJI.map(e => `<button data-s="emo" data-e="${e}" aria-label="${e}">${e}</button>`).join('')}</div>
    <div class="chatin"><input id="chatin" maxlength="80" placeholder="Xabar yozing…" autocomplete="off" enterkeyhint="send"><button class="btn pri" data-s="chatsend" aria-label="Yuborish">${ic('send')}</button></div>`;
}
function regionType(t) { return t === 'city' ? '★ Shahar' : t === 'fort' ? 'Qal’a' : 'Oddiy hudud'; }
function shInfo() {
  const r = S.focus; if (r < 0 || !S.st) return `<h2>Hudud</h2><p class="lead">Xaritadagi istalgan hududni bosing.</p><div class="acts"><button class="btn dark wide" data-s="close">Yopish</button></div>`;
  const reg = R[r], o = S.st.o[r], pl = o >= 0 ? S.game.players[o] : null, t = reg.t;
  return `<h2><span class="dot" style="background:${pl ? pl.color : NEUTRAL};width:14px;height:14px;margin-right:8px"></span>${esc(reg.name)}</h2>
    <div class="kv"><span>Egasi</span><b>${pl ? esc(pl.name) + (o === S.game.you ? ' (siz)' : '') : 'Betaraf'}</b>
      <span>Qo‘shin</span><b>${S.st.tr[r]}</b><span>Turi</span><b>${regionType(t)}</b>
      <span>O‘sish</span><b>${o >= 0 ? `+${CFG.grow[t]}/s (maks. ${CFG.cap[t]})` : 'O‘smaydi'}</b><span>Himoya</span><b>×${CFG.def[t]}</b></div>
    <h3 class="sec" style="margin-top:16px">Qo‘shnilar · ${reg.n.length}</h3>
    <div class="nb">${reg.n.map(j => { const oj = S.st.o[j]; return `<span data-s="focus" data-r="${j}" style="cursor:pointer"><i style="background:${oj >= 0 ? S.game.players[oj].color : NEUTRAL}"></i>${esc(R[j].name)} · ${S.st.tr[j]}</span>`; }).join('')}</div>
    <div class="acts"><button class="btn dark wide" data-s="close">Yopish</button></div>`;
}
function shEnd() {
  const e = S.end, g = S.game; if (!e || !g) return '';
  const you = g.you, win = e.winners.includes(you), team = e.winTeam !== null && e.winTeam !== undefined;
  const title = team ? `${TEAM_NAME[e.winTeam]} g‘olib!` : `${esc(e.stats[e.winners[0]]?.name || '')} g‘olib!`;
  const why = e.why === 'time' ? 'Vaqt tugadi — eng ko‘p hudud egasi g‘olib' : 'Barcha raqiblar yo‘q qilindi';
  const rows = e.stats.map((s, i) => ({ ...s, i })).sort((a, b) => a.place - b.place);
  const c = e.coins;
  const reward = c ? (c.amount > 0 ? `<div class="reward"><i></i>+${c.amount} Olam Coin</div>${c.capped ? '<p style="font-size:13px">Kunlik chegara (300) ga yetdingiz</p>' : ''}` : '<p style="margin-top:12px;font-size:13.5px">Bu o‘yin uchun coin berilmadi</p>')
    : (S.me?.tg ? '' : '<p style="margin-top:12px;font-size:13.5px">Mehmonlarga coin yozilmaydi — @onesuperapp orqali kiring</p>');
  const tour = e.kind === 'tourney' && e.score ? `<h3 class="sec">Turnir · ${e.round}/${e.rounds}-raund</h3><table class="score">${Object.entries(e.score).sort((a, b) => b[1] - a[1]).map(([u, s]) => `<tr><td>${u === e.champion ? '🏆 ' : ''}${esc(e.stats.find(x => x.pid === u)?.name || 'O‘yinchi')}</td><td>${s}</td></tr>`).join('')}</table>${e.champion ? `<p class="lead" style="margin-top:8px">Chempion: <b>${esc(e.stats.find(x => x.pid === e.champion)?.name || '')}</b></p>` : ''}` : '';
  const roomKind = e.kind === 'friends' || e.kind === 'tourney';
  return `<div class="endbox"><div class="big">${win ? 'G‘ALABA' : you >= 0 ? `${e.stats[you]?.place || '—'}-O‘RIN` : 'O‘YIN TUGADI'}</div><h2>${title}</h2><p>${why} · ${fmtT(e.t)}</p>${reward}</div>
    <table class="res"><tr><th></th><th>O‘yinchi</th><th class="n" title="Egallagan hududlar">Egall.</th><th class="n" title="Yo‘qotgan hududlar">Yo‘q.</th><th class="n" title="Eng ko‘p hudud">Maks.</th></tr>
    ${rows.map(s => `<tr class="${s.i === you ? 'me' : ''}"><td class="pl">${s.place}</td><td><div class="nm"><i class="dot" style="background:${s.color}"></i><span>${esc(s.name)}</span></div></td><td class="n">${s.cap}</td><td class="n">${s.lost}</td><td class="n">${s.peak}</td></tr>`).join('')}</table>
    ${tour}
    <div class="acts">${roomKind ? `<button class="btn pri wide" data-s="toroom">${e.kind === 'tourney' && e.round < e.rounds ? 'Keyingi raundga — xonaga' : 'Xonaga qaytish'}</button>` : `<button class="btn pri wide" data-s="again">Yana o‘ynash</button>`}
    <button class="btn ghost wide" data-s="leave">Bosh menyu</button></div>`;
}
const alive = () => !!(S.st && S.game && S.game.you >= 0 && S.st.p[S.game.you]?.[0]);

// ================================================================== O‘YIN EKRANI
const NS = 'http://www.w3.org/2000/svg';
const V = { k: 1, tx: 0, ty: 0, minK: .3, maxK: 4, w: 0, h: 0 };
let G = null;           // DOM havolalari
let raf = 0;
const svgEl = (tag, attrs = {}, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; };

function buildGame() {
  const app = $('#app');
  app.innerHTML = `<div class="gm">
    <div class="gtop"><button class="gib" id="gmenu" aria-label="Menyu">${ic('menu')}</button><div class="plist" id="plist"></div><div class="timer" id="timer">0:00</div></div>
    <div class="tbar" id="tbar" hidden></div>
    <div class="mapbox" id="mapbox"><svg id="map"></svg>
      <div class="chatfx" id="chatfx"></div>
      <div class="zoomb"><button data-z="in" aria-label="Kattalashtirish">${ic('zin')}</button><button data-z="out" aria-label="Kichiklashtirish">${ic('zout')}</button><button data-z="fit" aria-label="Butun xarita">${ic('fit')}</button></div>
      <div class="hint" id="hint" hidden></div></div>
    <div class="gbot"><div class="ginfo" id="ginfo"></div>
      <div class="pcts" id="pcts"><span>Yuborish</span>${[0.25, 0.5, 0.75, 1].map(p => `<button data-p="${p}" class="${S.pct === p ? 'on' : ''}">${p * 100}%</button>`).join('')}</div>
      <div class="gacts"><button class="atk" data-g="atk">${ic('sword')}Hujum</button><button class="dep" data-g="dep" id="depb">${ic('down')}<span>Zaxira</span></button><button data-g="info">${ic('info')}Hudud</button><button data-g="chat" data-badge="chat">${ic('chat')}Chat</button></div></div>
  </div>`;
  const svg = $('#map');
  const world = svgEl('g', { id: 'world' }, svg);
  const rg = svgEl('g', { class: 'rg' }, world);
  const links = svgEl('g', { class: 'links' }, world);
  const fxw = svgEl('g', {}, world);
  const arms = svgEl('g', { class: 'arms' }, svg);
  const lbs = svgEl('g', { class: 'lbs' }, svg);
  const arrow = svgEl('g', { class: 'arrow' }, svg);
  const paths = R.map((r, i) => svgEl('path', { d: r.d, 'data-r': i, fill: NEUTRAL }, rg));
  const labels = R.map((r, i) => {
    const g = svgEl('g', { class: 'lb', 'data-r': i }, lbs);
    const rect = svgEl('rect', { x: -12, y: -10, width: 24, height: 20, rx: 10, fill: NEUTRAL_LB }, g);
    const text = svgEl('text', { y: 4.3 }, g);
    if (r.t === 'city') svgEl('path', { d: STAR, transform: 'translate(12,-9) scale(.85)', fill: '#fcd34d', stroke: '#0f0c16', 'stroke-width': 1, class: 'bdg' }, g);
    if (r.t === 'fort') svgEl('path', { d: SHIELD, transform: 'translate(12,-9) scale(.85)', fill: '#e5e7eb', stroke: '#0f0c16', 'stroke-width': 1, class: 'bdg' }, g);
    return { g, rect, text, n: -1, o: -2, w: 24 };
  });
  G = { svg, world, rg, links, fxw, arms, lbs, arrow, paths, labels, armies: new Map(), owner: new Array(NR).fill(-2), lastTop: 0, lastInfo: '', emo: new Map() };
  layout(true);
  bindGame();
  refreshAll();
  badge();
  cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
  if (S.endOpen && S.end) openSheet('end');
  else if (!sessionStorage.getItem('one-terr-hint')) { sessionStorage.setItem('one-terr-hint', '1'); hint('Hududingizni bosing, so‘ng qo‘shni hududni bosing', 4000); }
}
function stopGame() { cancelAnimationFrame(raf); raf = 0; G = null; closeSheet(); }
addEventListener('resize', () => { if (G) layout(false); });

function layout(initial) {
  const box = $('#mapbox').getBoundingClientRect();
  const oldW = V.w, oldH = V.h;
  V.w = box.width; V.h = box.height;
  const kFit = Math.min(V.w / MAP.w, V.h / MAP.h);
  V.minK = kFit * 0.9; V.maxK = Math.max(kFit * 6, 2.5);
  if (initial) {
    const portrait = V.h > V.w;
    V.k = portrait ? clamp(Math.min(V.h / MAP.h, (V.w / MAP.w) * 2.3), kFit, V.maxK) : kFit;
    const home = S.st ? S.st.o.indexOf(S.game.you) : -1;
    const cx = home >= 0 ? R[home].x : MAP.w / 2, cy = home >= 0 ? R[home].y : MAP.h / 2;
    V.tx = V.w / 2 - cx * V.k; V.ty = V.h / 2 - cy * V.k;
  } else { V.tx += (V.w - oldW) / 2; V.ty += (V.h - oldH) / 2; }
  applyView();
}
function clampView() {
  const mw = MAP.w * V.k, mh = MAP.h * V.k, pad = 40;
  V.tx = mw <= V.w ? (V.w - mw) / 2 : clamp(V.tx, V.w - mw - pad, pad);
  V.ty = mh <= V.h ? (V.h - mh) / 2 : clamp(V.ty, V.h - mh - pad, pad);
}
function applyView() {
  if (!G) return;
  clampView();
  G.world.setAttribute('transform', `translate(${V.tx.toFixed(1)},${V.ty.toFixed(1)}) scale(${V.k.toFixed(4)})`);
  const s = clamp(0.75 + V.k * 0.35, 0.8, 1.15);
  G.labels.forEach((l, i) => l.g.setAttribute('transform', `translate(${(R[i].x * V.k + V.tx).toFixed(1)},${(R[i].y * V.k + V.ty).toFixed(1)}) scale(${s.toFixed(3)})`));
  drawArmies();
}
function zoomAt(k, sx, sy) { const nk = clamp(k, V.minK, V.maxK); const wx = (sx - V.tx) / V.k, wy = (sy - V.ty) / V.k; V.k = nk; V.tx = sx - wx * nk; V.ty = sy - wy * nk; applyView(); }
function centerOn(r) { if (r < 0) return; V.tx = V.w / 2 - R[r].x * V.k; V.ty = V.h / 2 - R[r].y * V.k; applyView(); }
const toScreen = (x, y) => [x * V.k + V.tx, y * V.k + V.ty];

// --- holatni chizish
const gameNow = () => S.st ? Math.min(S.st.t + (S.st.over ? 0 : performance.now() - S.stAt), S.st.t + 1500) : 0;
const colorOf = o => (o >= 0 && S.game?.players[o] ? S.game.players[o].color : NEUTRAL);
const isMine = r => S.st && S.st.o[r] === S.game?.you && S.game.you >= 0;
const friendlyO = (a, b) => a >= 0 && b >= 0 && (a === b || (S.st.teams && S.game.players[a].team === S.game.players[b].team));

function refreshAll() { if (!G) return; G.owner.fill(-2); G.labels.forEach(l => { l.n = -1; l.o = -2; }); onTick(); drawSel(); }
function onTick() {
  if (!G || !S.st) return;
  const st = S.st, me = S.game.you;
  for (let i = 0; i < NR; i++) {
    const o = st.o[i], L = G.labels[i];
    if (G.owner[i] !== o) { G.owner[i] = o; G.paths[i].setAttribute('fill', colorOf(o)); }
    if (L.o !== o) { L.o = o; L.rect.setAttribute('fill', o >= 0 ? shade(colorOf(o)) : NEUTRAL_LB); L.g.classList.toggle('mine', o === me && me >= 0); }
    const n = st.tr[i];
    if (L.n !== n) { L.n = n; L.text.textContent = n; const w = n >= 100 ? 32 : n >= 10 ? 26 : 22; if (w !== L.w) { L.w = w; L.rect.setAttribute('width', w); L.rect.setAttribute('x', -w / 2); } }
  }
  // tanlangan hudud qo‘ldan ketgan bo‘lsa
  if (S.sel >= 0 && !isMine(S.sel)) { S.sel = -1; drawSel(); }
  if (S.deployMode && !(st.p[me]?.[1] > 0)) S.deployMode = false;
  drawTop(); drawInfo(); drawDeploy();
  if (me >= 0 && !st.p[me]?.[0] && !S.deadSeen && !st.over) { S.deadSeen = true; S.sel = -1; drawSel(); haptic('err'); openSheet('dead'); }
  if (S.sheet === 'info') drawSheet();
}
function shade(hex) { const n = parseInt(hex.slice(1), 16); const f = .72; return `rgb(${Math.round((n >> 16) * f)},${Math.round(((n >> 8) & 255) * f)},${Math.round((n & 255) * f)})`; }

function drawTop() {
  if (!G || !S.st || !S.game) return;
  const st = S.st, ps = S.game.players, me = S.game.you;
  const cnt = ps.map(() => 0), arm = ps.map(() => 0);
  st.o.forEach((o, i) => { if (o >= 0) { cnt[o]++; arm[o] += st.tr[i]; } });
  st.ar.forEach(a => { if (a[1] >= 0) arm[a[1]] += a[4]; });
  const order = ps.map((p, i) => i).sort((a, b) => ((b === me) - (a === me)) || (st.p[b][0] - st.p[a][0]) || (cnt[b] - cnt[a]) || (arm[b] - arm[a]));   // siz doim birinchi
  const now = Date.now();
  $('#plist').innerHTML = order.map(i => { const p = ps[i], dead = !st.p[i][0], em = G.emo.get(p.pid);
    return `<div class="pc${i === me ? ' me' : ''}${dead ? ' dead' : ''}" data-pi="${i}"><i style="background:${p.color}"></i><div><div class="pn">${i === me ? 'Siz' : esc(p.name)}</div><div class="pv">${dead ? 'yengildi' : `<b>${cnt[i]}</b> hudud · ${arm[i]}`}</div></div>${em && em.until > now ? `<span class="emo">${em.e}</span>` : ''}</div>`; }).join('');
  const tb = $('#tbar');
  if (st.teams) {
    const tc = [0, 0]; ps.forEach((p, i) => { tc[p.team] += cnt[i]; });
    const tot = tc[0] + tc[1] || 1; tb.hidden = false;
    tb.innerHTML = `<i style="width:${(tc[0] / tot) * 100}%;background:${TEAM_COL[0]}"></i><i style="width:${(tc[1] / tot) * 100}%;background:${TEAM_COL[1]}"></i>`;
  } else tb.hidden = true;
}
function drawInfo() {
  if (!G) return;
  const el = $('#ginfo'), st = S.st, r = S.focus;
  let html;
  if (S.deployMode) html = `<div class="gx"><div class="gn">Zaxira: +${st.p[S.game.you][1]}</div><div class="gh">Joylash uchun o‘z hududingizni bosing</div></div>`;
  else if (r < 0) html = `<div class="gx"><div class="gh">${alive() ? (S.sel < 0 ? 'Hududingizni tanlang — keyin qo‘shniga yuboring' : '') : 'Kuzatish rejimi'}</div></div>`;
  else {
    const o = st.o[r], pl = o >= 0 ? S.game.players[o] : null, t = R[r].t;
    const tag = t === 'city' ? '<span class="tagb">★ Shahar ×2</span>' : t === 'fort' ? '<span class="tagb">Qal’a ×1.5</span>' : '';
    const sub = S.sel === r ? 'Qo‘shni hududni bosing yoki surib torting' : pl ? (o === S.game.you ? 'Sizning hududingiz' : friendlyO(o, S.game.you) ? 'Jamoadosh: ' + esc(pl.name) : esc(pl.name)) : 'Betaraf hudud';
    html = `<i style="background:${pl ? pl.color : NEUTRAL}"></i><div class="gx"><div class="gn">${esc(R[r].name)}</div><div class="go">${sub}</div></div>${tag}<div class="gt">${st.tr[r]}<small> askar</small></div>`;
  }
  if (html !== G.lastInfo) { G.lastInfo = html; el.innerHTML = html; }
}
function drawDeploy() {
  const b = $('#depb'); if (!b || !S.st) return;
  const n = S.game.you >= 0 ? S.st.p[S.game.you]?.[1] || 0 : 0;
  b.classList.toggle('has', n > 0); b.classList.toggle('on', S.deployMode);
  const sp = b.querySelector('span'), txt = n > 0 ? `Zaxira +${n}` : 'Zaxira';
  if (sp.textContent !== txt) sp.textContent = txt;
}
function drawSel() {
  if (!G) return;
  G.paths.forEach(p => p.classList.remove('sel', 'tgt'));
  G.links.innerHTML = '';
  const s = S.sel;
  if (s >= 0) {
    G.paths[s].classList.add('sel');
    G.rg.appendChild(G.paths[s]);           // chegarasi ustida ko‘rinsin
    for (const j of R[s].n) {
      G.paths[j].classList.add('tgt');
      svgEl('line', { x1: R[s].x, y1: R[s].y, x2: R[j].x, y2: R[j].y }, G.links);
    }
  } else if (S.focus >= 0) {
    // tanlanmagan hudud: qo‘shnilik aloqalari xira ko‘rinadi
    for (const j of R[S.focus].n) svgEl('line', { x1: R[S.focus].x, y1: R[S.focus].y, x2: R[j].x, y2: R[j].y, style: 'opacity:.45' }, G.links);
  }
  drawInfo();
}
function setFocus(r) { S.focus = r; drawSel(); if (S.sheet === 'info') drawSheet(); }

function drawArmies() {
  if (!G || !S.st) return;
  const t = gameNow(), seen = new Set();
  for (const a of S.st.ar) {
    const [id, o, ra, rb, n, t0, dur] = a; seen.add(id);
    let el = G.armies.get(id);
    if (!el) {
      const g = svgEl('g', { class: 'ar' }, G.arms);
      const line = svgEl('line', { stroke: colorOf(o) }, g);
      const c = svgEl('circle', { r: 9, fill: colorOf(o) }, g);
      const tx = svgEl('text', { y: 3.5 }, g);
      el = { g, line, c, tx, n: -1 }; G.armies.set(id, el);
    }
    if (el.n !== n) { el.n = n; el.tx.textContent = n; el.c.setAttribute('r', n >= 100 ? 12 : n >= 10 ? 10 : 8.5); }
    const p = armyPos(MAP, { a: ra, b: rb, t0, dur }, t);
    const [sx, sy] = toScreen(p.x, p.y), [bx, by] = toScreen(R[rb].x, R[rb].y);
    el.c.setAttribute('cx', sx.toFixed(1)); el.c.setAttribute('cy', sy.toFixed(1));
    el.tx.setAttribute('x', sx.toFixed(1)); el.tx.setAttribute('y', (sy + 3.5).toFixed(1));
    el.line.setAttribute('x1', sx.toFixed(1)); el.line.setAttribute('y1', sy.toFixed(1)); el.line.setAttribute('x2', bx.toFixed(1)); el.line.setAttribute('y2', by.toFixed(1));
  }
  for (const [id, el] of G.armies) if (!seen.has(id)) { el.g.remove(); G.armies.delete(id); }
}
let lastSec = -1;
function frame() {
  if (!G) return;
  drawArmies();
  if (S.st) {
    const left = S.st.dur - gameNow(), sec = Math.ceil(left / 1000);
    if (sec !== lastSec) { lastSec = sec; const t = $('#timer'); t.textContent = fmtT(left); t.classList.toggle('low', left < 30000); }
  }
  raf = requestAnimationFrame(frame);
}

// --- effektlar
function fx(evs) {
  if (!G) return;
  const me = S.game.you;
  for (const e of evs) {
    if (e.k === 'own') {
      const p = G.paths[e.r]; p.classList.remove('cap'); void p.getBBox(); p.classList.add('cap');
      burst(R[e.r].x, R[e.r].y, colorOf(e.o));
      if (e.o === me) haptic('medium');
      else if (e.from === me && me >= 0) { haptic('warn'); toast(`${R[e.r].name} qo‘ldan ketdi`, 'bad'); }
    } else if (e.k === 'hold') {
      const L = G.labels[e.r]; L.g.classList.remove('hit'); void L.g.getBBox(); L.g.classList.add('hit');
      if (e.by === me) haptic('light');
    } else if (e.k === 'clash') {
      burst((R[e.a].x + R[e.b].x) / 2, (R[e.a].y + R[e.b].y) / 2, '#fff');
    } else if (e.k === 'deploy') {
      const L = G.labels[e.r]; L.g.classList.remove('dep'); void L.g.getBBox(); L.g.classList.add('dep');
    } else if (e.k === 'elim') {
      const p = S.game.players[e.o]; if (!p) continue;
      if (e.o !== me) toast(`${p.name} ${e.gaveUp ? 'taslim bo‘ldi' : 'yengildi'}`);
    }
  }
}
function burst(x, y, col) {
  const c = svgEl('circle', { cx: x, cy: y, r: 16 / V.k, class: 'burst', stroke: col, 'stroke-width': 3 / V.k }, G.fxw);
  setTimeout(() => c.remove(), 550);
}
function chatFx(name, text) {
  const box = $('#chatfx'); if (!box) return;
  const d = document.createElement('div'); d.innerHTML = `<b>${esc(name)}</b>${esc(text)}`; box.appendChild(d);
  while (box.children.length > 3) box.firstChild.remove();
  setTimeout(() => d.remove(), 4000);
}
function emoFx(uid, e) {
  if (S.view === 'game' && G) { G.emo.set(uid, { e, until: Date.now() + 2600 }); drawTop(); setTimeout(() => G && drawTop(), 2700); }
  const name = S.room?.members.find(m => m.uid === uid)?.name || S.game?.players.find(p => p.pid === uid)?.name || '';
  if (S.view !== 'game') toast(`${name} ${e}`);
}
let hintT = 0;
function hint(t, ms = 2200) { const h = $('#hint'); if (!h) return; h.textContent = t; h.hidden = false; clearTimeout(hintT); hintT = setTimeout(() => { h.hidden = true; }, ms); }

// --- buyruqlar
let lastCmd = { s: '', t: 0 };
function cmd(o) {
  const s = JSON.stringify(o), now = performance.now();
  if (s === lastCmd.s && now - lastCmd.t < 180) return;          // tasodifiy ikki marta bosishdan himoya (server ham tekshiradi)
  lastCmd = { s, t: now };
  send(o);
}
function sendArmy(a, b) {
  if (!alive() || S.st.over) return;
  if (!isMine(a)) return hint('Bu hudud sizniki emas');
  if (!R[a].n.includes(b)) return hint('Faqat qo‘shni hududga yuborish mumkin');
  if (S.st.tr[a] < 2) { haptic('err'); return hint('Qo‘shin yetarli emas — hududda 1 askar qolishi shart'); }
  cmd({ k: 'send', a, b, p: S.pct });
  haptic('light');
}
function deployTo(r) {
  if (!alive()) return;
  if (!isMine(r)) return hint('Zaxirani faqat o‘z hududingizga joylaysiz');
  if (!(S.st.p[S.game.you][1] > 0)) return hint('Zaxira hali bo‘sh — har 6 soniyada keladi');
  cmd({ k: 'deploy', r }); S.deployMode = false; drawDeploy(); drawInfo(); haptic('medium');
}
function tap(r) {
  if (!S.st || S.st.over || S.endOpen) { if (r >= 0) setFocus(r); return; }
  if (r < 0) { S.sel = -1; S.deployMode = false; setFocus(-1); drawDeploy(); return; }
  if (S.deployMode) return deployTo(r);
  if (S.sel >= 0 && r !== S.sel && R[S.sel].n.includes(r)) { sendArmy(S.sel, r); S.focus = S.sel; drawInfo(); return; }
  if (isMine(r) && alive()) { S.sel = S.sel === r ? -1 : r; S.focus = r; drawSel(); haptic('selection'); return; }
  S.sel = -1; setFocus(r);
}
function attackBtn() {
  if (!alive()) return hint('Siz o‘yinda emassiz');
  const s = S.sel;
  if (s < 0) return hint('Avval o‘z hududingizni tanlang');
  const me = S.game.you;
  let best = -1, bv = Infinity;
  for (const j of R[s].n) { const o = S.st.o[j]; if (friendlyO(o, me)) continue; const v = S.st.tr[j] * CFG.def[R[j].t]; if (v < bv) { bv = v; best = j; } }
  if (best < 0) return hint('Atrofda dushman yo‘q — qo‘shinni ichkariga ko‘chiring');
  sendArmy(s, best); hint(`Hujum: ${R[best].name}`);
}

// --- sensor: bosish, surib yuborish, siljitish, ikki barmoq bilan zoom
function regionAt(el) { const t = el && el.closest ? el.closest('[data-r]') : null; return t ? +t.dataset.r : -1; }
function bindGame() {
  const svg = G.svg, box = $('#mapbox');
  const pts = new Map(); let gest = null;
  const local = e => { const b = box.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  svg.addEventListener('pointerdown', e => {
    try { svg.setPointerCapture(e.pointerId); } catch {}
    pts.set(e.pointerId, local(e));
    if (pts.size === 2) {
      const [a, b] = [...pts.values()];
      gest = { type: 'pinch', d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, k: V.k, mid: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], tx: V.tx, ty: V.ty };
      clearArrow(); return;
    }
    if (pts.size > 2) return;
    const [x, y] = local(e);
    gest = { type: 'maybe', r: regionAt(e.target), x0: x, y0: y, tx: V.tx, ty: V.ty, tgt: -1 };
  });
  svg.addEventListener('pointermove', e => {
    if (!pts.has(e.pointerId) || !gest) return;
    const [x, y] = local(e); pts.set(e.pointerId, [x, y]);
    if (gest.type === 'pinch') {
      if (pts.size < 2) return;
      const [a, b] = [...pts.values()];
      const d = Math.hypot(a[0] - b[0], a[1] - b[1]), mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      const nk = clamp(gest.k * d / gest.d, V.minK, V.maxK);
      const wx = (gest.mid[0] - gest.tx) / gest.k, wy = (gest.mid[1] - gest.ty) / gest.k;
      V.k = nk; V.tx = mid[0] - wx * nk; V.ty = mid[1] - wy * nk; applyView(); return;
    }
    const moved = Math.hypot(x - gest.x0, y - gest.y0);
    if (gest.type === 'maybe' && moved > 9) gest.type = gest.r >= 0 && isMine(gest.r) && alive() && !S.deployMode && !S.st.over ? 'drag' : 'pan';
    if (gest.type === 'pan') { V.tx = gest.tx + (x - gest.x0); V.ty = gest.ty + (y - gest.y0); applyView(); }
    else if (gest.type === 'drag') {
      const t = regionAt(document.elementFromPoint(e.clientX, e.clientY));
      const ok = t >= 0 && t !== gest.r && R[gest.r].n.includes(t);
      if (gest.tgt !== (ok ? t : -1)) { if (gest.tgt >= 0) G.paths[gest.tgt].classList.remove('hov'); gest.tgt = ok ? t : -1; if (ok) G.paths[t].classList.add('hov'); }
      if (S.sel !== gest.r) { S.sel = gest.r; S.focus = gest.r; drawSel(); }
      drawArrow(gest.r, ok ? toScreen(R[t].x, R[t].y) : [x, y], ok);
    }
  });
  const end = e => {
    if (!pts.has(e.pointerId)) return;
    pts.delete(e.pointerId);
    if (!gest) return;
    if (gest.type === 'pinch') { if (!pts.size) gest = null; else gest = { type: 'none' }; return; }
    if (e.type === 'pointerup') {
      if (gest.type === 'maybe') tap(gest.r);
      else if (gest.type === 'drag' && gest.tgt >= 0) sendArmy(gest.r, gest.tgt);
    }
    if (gest.tgt >= 0) G?.paths[gest.tgt].classList.remove('hov');
    clearArrow(); gest = null;
  };
  svg.addEventListener('pointerup', end); svg.addEventListener('pointercancel', end);
  svg.addEventListener('wheel', e => { e.preventDefault(); const [x, y] = local(e); zoomAt(V.k * Math.pow(1.0015, -e.deltaY), x, y); }, { passive: false });
  box.querySelector('.zoomb').addEventListener('click', e => {
    const z = e.target.closest('[data-z]')?.dataset.z; if (!z) return;
    if (z === 'in') zoomAt(V.k * 1.35, V.w / 2, V.h / 2);
    if (z === 'out') zoomAt(V.k / 1.35, V.w / 2, V.h / 2);
    if (z === 'fit') { V.k = Math.min(V.w / MAP.w, V.h / MAP.h); applyView(); }
  });
  $('#pcts').addEventListener('click', e => {
    const b = e.target.closest('[data-p]'); if (!b) return;
    S.pct = +b.dataset.p; localStorage.setItem(PKEY, String(S.pct));
    $('#pcts').querySelectorAll('button').forEach(x => x.classList.toggle('on', +x.dataset.p === S.pct)); haptic('selection');
  });
  $('.gacts').addEventListener('click', e => {
    const b = e.target.closest('[data-g]'); if (!b) return;
    const g = b.dataset.g;
    if (g === 'atk') attackBtn();
    if (g === 'dep') {
      if (!alive()) return hint('Siz o‘yinda emassiz');
      if (!(S.st.p[S.game.you][1] > 0)) return hint('Zaxira hali bo‘sh — har 6 soniyada keladi');
      if (S.sel >= 0 && isMine(S.sel)) return deployTo(S.sel);
      S.deployMode = !S.deployMode; drawDeploy(); drawInfo();
      if (S.deployMode) hint('Zaxirani qaysi hududga? O‘z hududingizni bosing');
    }
    if (g === 'info') { if (S.focus < 0 && S.sel >= 0) S.focus = S.sel; openSheet('info'); }
    if (g === 'chat') openSheet('chat');
  });
  $('#gmenu').addEventListener('click', () => openSheet(S.endOpen ? 'end' : 'menu'));
  $('#plist').addEventListener('click', e => {
    const c = e.target.closest('[data-pi]'); if (!c) return;
    const pi = +c.dataset.pi, regs = S.st.o.map((o, i) => (o === pi ? i : -1)).filter(i => i >= 0);
    if (!regs.length) return;
    const best = regs.sort((a, b) => S.st.tr[b] - S.st.tr[a])[0]; setFocus(best); centerOn(best);
  });
}
function drawArrow(from, to, ok) {
  const [x1, y1] = toScreen(R[from].x, R[from].y);
  G.arrow.innerHTML = ''; G.arrow.classList.toggle('bad', !ok);
  svgEl('line', { x1, y1, x2: to[0], y2: to[1] }, G.arrow);
  if (ok) svgEl('circle', { cx: to[0], cy: to[1], r: 7, fill: '#fff' }, G.arrow);
}
function clearArrow() { if (G) G.arrow.innerHTML = ''; }

// ------------------------------------------------------------------ obuna tekshiruvi (Telegram ichida, @onesuperapp)
async function subCheck() {
  if (!tg?.initData) return;
  if (sessionStorage.getItem('one-sub-ok') === '1' || localStorage.getItem('one-sub-ok') === '1') return;
  try {
    const r = await fetch('/api/bot?sub=1', { headers: { 'x-init-data': tg.initData }, cache: 'no-store' });
    const j = await r.json().catch(() => ({}));
    if (r.ok && j.ok && j.member === false) {
      showFull('Kanalga obuna bo‘ling', 'Olam o‘yinlaridan foydalanish uchun @onesuperapp kanaliga obuna bo‘ling, so‘ng qaytib keling.', 'Obuna bo‘lish', () => {
        try { tg.openTelegramLink('https://t.me/onesuperapp'); } catch { open('https://t.me/onesuperapp'); }
        const f = $('.full button'); f.textContent = 'Obuna bo‘ldim — tekshirish'; f.onclick = () => { $('.full')?.remove(); subCheck(); };
      });
    } else if (r.ok && j.ok && j.member) sessionStorage.setItem('one-sub-ok', '1');
  } catch {}
}

connect();
subCheck();
setTimeout(() => { if (!S.booted) { S.booted = true; banner(); } }, 2500);
