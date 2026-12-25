// One MARS — asosiy o'yin: tarmoq, boshqaruv, kamera, menyular, uy ichi
import * as THREE from 'three';
import { avatar, animateAvatar, vehicle, preloadAvatar, preloadPeople, preloadCar, isRealCarKind, makeLabel, label, disposeLabel, furniture, exterior, product, mat, mesh, G, piece, chest, pet, animatePet, drone, busModel, foodMesh } from './models.js?v=26';
import { buildDistricts, drawDistricts, districtAt, DIST, DANCE, TRACK, CAFE_SEATS } from './districts.js?v=22';
import { buildWorld, heightAt, Plots, Nodes, shops as buildShops, CELL, PLOT, LIMIT, atmos, stormLevel, CROP_UI } from './world.js?v=22';
import { tex, texReady } from './assets.js?v=2';

const $ = s => document.querySelector(s);
const DEBUG = new URLSearchParams(location.search).has('ws');
addEventListener('error', e => { console.error(e.error || e.message); if (DEBUG) { const d = document.createElement('div'); d.className = 'toast bad'; d.textContent = 'XATO: ' + (e.message || '') + ' ' + (e.error?.stack || '').split('\n')[1]; document.querySelector('#toasts')?.append(d); } });
const tg = window.Telegram?.WebApp;
try { tg?.ready(); tg?.expand(); tg?.disableVerticalSwipes?.(); tg?.setHeaderColor?.('#1b0e0a'); tg?.setBackgroundColor?.('#1b0e0a'); } catch {}
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = n => Math.floor(n).toLocaleString('ru-RU').replace(/,/g, ' ');
const coinTxt = () => S.me?.owner ? '∞' : fmt(S.me?.coins || 0);
const haptic = (k = 'light') => { try { tg?.HapticFeedback?.impactOccurred(k); } catch {} };
const ICON = { shop: '🏪', duplex: '🏘️', mansion: '🏯', custom: '🧱', wall: '🧱', floor: '⬜', ceiling: '🔲', door: '🚪', window: '🪟', roof: '🔺', stairs: '🪜', column: '🏛️', balcony: '🌇', garage: '🚘', yardwall: '🧱', bed: '🛏️', sofa: '🛋️', table: '🪵', chair: '🪑', lamp: '💡', plant: '🪴', tv: '📺', rug: '🟥', shelf: '📚', aquarium: '🐠', painting: '🖼️', fridge: '🧊', telescope: '🔭', garden: '🌱', solar: '🔆', streetlamp: '🏮', flag: '🚩', antenna: '📡', fence: '🚧', greenhouse: '🌿', statue: '🗿', rover: '🚙', moto: '🏍️', hover: '🛸', dome: '⛺', module: '🏢', tower: '🗼', villa: '🏡', palace: '🏰' };
Object.assign(ICON, { dog: '🐕', robocat: '🐈', drone: '🛸' });
Object.assign(ICON, { cup_gold: '🏆', cup_silver: '🥈', cup_bronze: '🥉', cup_champ: '🏆', kit: '🧰' });
Object.assign(ICON, { sedan: '🚗', ev: '⚡', suv: '🚙', sport: '🏎️', quad: '🛞', jetbike: '🚀', wardrobe: '🗄️', dresser: '🗃️', stove: '🔥', kcabinet: '🍽️', dining: '🍽️', bath: '🛁', shower: '🚿', sink: '🚰', mirror: '🪞', vase: '🏺', clock: '🕰️', rocket: '🚀', globe: '🪐', meteor: '☄️', arcade: '🕹️', lawn: '🟩', tree: '🌳', flowers: '🌷', pool: '🏊', fountain: '⛲', bench: '🪑', playground: '🛝', bbq: '🍖', o_tee: '👕', o_sport: '🎽', o_work: '🦺', o_jacket: '🧥', o_gala: '🤵', s_boot: '🥾', s_sneak: '👟', s_jet: '🚀', s_gold: '👠', a_cat: '🐱', a_hat: '🎩', a_halo: '😇', a_crown: '👑', a_pack: '🎒', a_cape: '🦸', a_wings: '🪽', a_jet: '🚀', lettuce: '🥬', potato: '🥔', cucumber: '🥒', tomato: '🍅', strawberry: '🍓', melon: '🍈' });
const SUITS = ['#f2efe9', '#e8a060', '#5d7dbb', '#c0443a', '#3f8f6b', '#2b2b33', '#f0c46b', '#9a6bd1'];
const VISORS = ['#4a3226', '#3a2a24', '#8a5a2a', '#c9a45a', '#c0443a', '#e8e2d8'];
const HOUSE_COLORS = ['#e8a060', '#efe6da', '#c0443a', '#5d7dbb', '#3f8f6b', '#f0c46b', '#9a6bd1', '#2b2b33'];

// ---------------------------------------------------------------- render
const canvas = $('#scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(55, 1, 0.3, 2000);
function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();

const setLoad = (p, t) => { $('#loader-fill').style.width = p + '%'; if (t) $('#loader-text').textContent = t; };
setLoad(20, 'Sayyora yaratilmoqda…');
const W = buildWorld(scene, renderer);
// --- yuklanish progressi: haqiqiy assetlar bo'yicha (45% → 92%)
{
  const jobs = [];
  for (const n of ['regolith', 'dune', 'dust']) for (const k of ['color', 'normal', 'rough']) jobs.push(texReady(tex(n, k)));
  const total = jobs.length + 1; let done = 0;
  const step = txt => {
    done++; setLoad(Math.min(92, 45 + Math.round((done / total) * 47)), txt);
    if (done >= total) { setLoad(96, 'Mars shahriga ulanmoqda…'); $('#loader').hidden = true; }  // dunyo darhol ko'rinadi
  };
  jobs.forEach(j => j.then(() => step('Mars yuzasi yuklanmoqda…')));
  preloadAvatar(() => step('Odamlar tayyorlanmoqda…'));
  setTimeout(() => { try { preloadPeople(); } catch (e) { console.warn(e); } }, 2500);   // qolgan kiyimlar fonda
}
const DW = buildDistricts(scene);
setLoad(45, 'Mars shahriga ulanmoqda…');

// ---------------------------------------------------------------- holat
const S = {
  ws: null, me: null, catalog: null, shops: [], players: new Map(), plots: null, nodes: null, skew: 0,
  pos: new THREE.Vector3(0, 0, 12), ry: Math.PI, veh: null, moving: false,
  camYaw: 0, camPitch: 0.5, camDist: 15, room: null, editing: false, editSel: null, chatUnread: 0,
  lastSend: 0, sentX: 0, sentZ: 0, chatLog: [], guest: false, act: null, mining: null, fatal: false, welcomed: false,
};
if (new URLSearchParams(location.search).has('debug')) { window.__S = S; window.__W = W; window.__cam = camera; window.__scene = scene; window.__renderer = renderer; window.__meBody = () => meBody; window.__npcList = () => NPC.list; }
S.plots = new Plots(scene, null);
S.nodes = new Nodes(scene);

// ---------------------------------------------------------------- tana (avatar + transport)
class Body {
  constructor(av, name, isMe) {
    this.root = new THREE.Group(); this.av = null; this.vehMesh = null; this.kind = null; this.isMe = isMe;
    this.pid = null; this.setAvatar(av); this.setName(name);
    scene.add(this.root);
  }
  setAvatar(av) {
    const key = JSON.stringify(av || {}); if (key === this.avKey) return; this.avKey = key;
    if (this.av) this.av.parent?.remove(this.av);
    this.av = avatar({ ...(av || {}), pid: this.pid || undefined }); this.av.traverse(o => { if (o.isMesh) o.castShadow = true; });
    (this.vehMesh || this.root).add(this.av);
    if (this.vehMesh) this.seatAv();
  }
  setName(name) {
    if (name === this.name) return; this.name = name;
    disposeLabel(this.lbl);
    this.lbl = label(name || 'Marslik', { size: 34, scale: 0.0078, bg: this.isMe ? 'rgba(232,160,96,.85)' : 'rgba(27,14,10,.7)', color: this.isMe ? '#2a140b' : '#fff6e8' });
    this.lbl.position.y = 2.35; this.root.add(this.lbl);
  }
  seatAv() { const u = this.vehMesh.userData; this.av.position.set(u.drv[0], u.seat - 0.55, u.drv[1]); }
  setVehicle(kind, color, decal) {
    kind = kind || null; const vk = kind ? kind + (color || '') + (decal || '') : null; if (vk === this.vk) return; this.vk = vk; this.kind = kind;
    if (this.vehMesh) { this.vehMesh.remove(this.av); this.root.remove(this.vehMesh); this.vehMesh = null; }
    if (kind) {
      this.vehMesh = vehicle(kind, color, decal); this.vehMesh.traverse(o => { if (o.isMesh) o.castShadow = true; });
      this.root.add(this.vehMesh);
      const u = this.vehMesh.userData;
      if (u.hideAvatar) { this.av.visible = false; this.av.position.set(0, 0, 0); }
      else { this.vehMesh.add(this.av); this.seatAv(); }
      this.lbl.position.y = u.real ? 2.15 : 3.4;
      if (!u.real && isRealCarKind(kind)) preloadCar();
      if (!u.real && isRealCarKind(kind) && this.isMe) {
        // haqiqiy GLB yuklangach avtomobilni qayta qurish
        const k2 = kind, c2 = color, d2 = decal;
        import('./models.js?v=26').then(M => M.wantRealCar(() => { this.vk = null; this.setVehicle(k2, c2, d2); })).catch(() => {});
      }
    } else { this.av.visible = true; this.root.add(this.av); this.av.position.set(0, 0, 0); this.lbl.position.y = 2.75; }
  }
  bubble(text) {
    disposeLabel(this.bub);
    const full = String(text ?? '').trim();
    const lines = full.split('\n');
    // uzun matn kesilmaydi — 48 belgidan bo'lib yoziladi
    if (lines.length === 1 && full.length > 48) {
      const out = [];
      for (let i = 0; i < full.length; i += 48) out.push(full.slice(i, i + 48));
      lines.length = 0; lines.push(...out);
    }
    this.bub = label(lines.join('\n'), { size: 32, scale: 0.008 });
    this.bub.position.y = (this.kind ? 3.4 : 2.75) + 0.75; this.root.add(this.bub);
    clearTimeout(this.bubT); this.bubT = setTimeout(() => { disposeLabel(this.bub); this.bub = null; }, 6000);
  }
  // ovqatlanish animatsiyasi: kafeda stulga o'tiradi, qo'lida ovqat, og'ziga olib boradi
  eat(k, seat) {
    this.eatEnd(true); const u = this.av.userData; if (!u.armR) return;
    this.eatT = performance.now() / 1000; this.eatLen = seat ? 5 : 3.4; this.eatSeat = !!seat; this.bites = 0;
    this.food = foodMesh(k); this.food.position.set(0, -0.72, 0.1); u.armR.add(this.food);
    if (seat) { this.plate = new THREE.Group(); mesh(G.cyl(0.2, 0.16, 0.03, 14), mat('#fbf8f2'), 0, 0, 0, this.plate); this.plate.position.set(0, 0.84, 0.75); this.root.add(this.plate); }
  }
  eatEnd(silent) {
    if (!this.eatT) return; this.eatT = 0; this.food?.parent?.remove(this.food); this.food = null; if (this.plate) { this.root.remove(this.plate); this.plate = null; }
    const u = this.av.userData; if (u.head) u.head.rotation.x = 0; if (u.armR) u.armR.rotation.z = 0; this.av.position.y = 0;
    if (!silent) this.bubble('😋 Mazali!');
  }
  eatFrame(moving) {
    const e = performance.now() / 1000 - this.eatT, u = this.av.userData;
    if (e > this.eatLen || (moving && e > 0.5) || this.kind || this.riding) return this.eatEnd(e < this.eatLen);
    const bite = Math.max(0, Math.sin(e * 3.1 - 0.6));
    u.armR.rotation.x = -0.45 - bite * 1.8; u.armR.rotation.z = -0.3 * bite;
    u.armL.rotation.x = this.eatSeat ? -0.7 : -0.25; u.head.rotation.x = 0.14 * bite + Math.sin(e * 14) * 0.03 * (1 - bite);
    if (this.eatSeat) { u.legL.rotation.x = u.legR.rotation.x = -1.45; this.av.position.y = -0.32; u.body.position.y = 0; }
    if (bite > 0.97 && !this.bitNow) { this.bitNow = 1; this.bites++; if (this.food && this.bites < 4) this.food.scale.multiplyScalar(0.82); } else if (bite < 0.4) this.bitNow = 0;
  }
  update(dt, t, moving) {
    animateAvatar(this.av, moving, dt, !!this.kind || !!this.riding);
    if (this.eatT) this.eatFrame(moving);
    const rp = this.root.position;
    if (!moving && !this.kind && !this.riding && Math.abs(rp.x - DANCE.x) < DANCE.h && Math.abs(rp.z - DANCE.z) < DANCE.h) { this.dancing = true; this.av.position.y = Math.abs(Math.sin(t * 6 + this.root.id)) * 0.32; this.av.rotation.y = Math.sin(t * 2.6 + this.root.id) * 0.8; }
    else if (this.dancing) { this.dancing = false; this.av.position.y = 0; this.av.rotation.y = 0; }
    if (this.vehMesh?.userData.hover) this.vehMesh.position.y = 0.35 + Math.sin(t * 3) * 0.12;
    const wh = this.vehMesh?.userData.wheels;
    if (wh?.length && moving) { const sp = dt * 9; for (const w of wh) w.rotation.x -= sp; }
  }
  dispose() { disposeLabel(this.lbl); disposeLabel(this.bub); scene.remove(this.root); }
}
let meBody = null;
const UP = new THREE.Vector3(0, 1, 0), tmpV = new THREE.Vector3();
function seatWorld(db, n, out) {
  const vm = db?.vehMesh; if (!vm) return false;
  const u = vm.userData, s = u.seats[(n || 1) - 1] || u.seats[0] || u.drv;
  out.set(s[0], u.seat - 0.55 + vm.position.y, s[1]).applyAxisAngle(UP, db.root.rotation.y).add(db.root.position); return true;
}

// ---------------------------------------------------------------- tarmoq
let WS_URL = new URLSearchParams(location.search).get('ws') || window.OLAM_MARS_WS || '';
async function resolveServer() {
  if (WS_URL) return true;
  try {
    const r = await fetch('/api/mars-config', { cache: 'no-store' });
    const j = await r.json();
    if (j && typeof j.ws === 'string' && /^wss:\/\//.test(j.ws)) { WS_URL = j.ws; return true; }
  } catch {}
  return false;
}
// Mehmon kaliti: Telegram CloudStorage (Telegram ichida chiqib-kirganda ham saqlanadi) + localStorage
const GKEY = 'olam-mars-guest', isTok = t => /^[0-9a-f]{32}$/.test(t || '');
let guestTok = null;
function lsGet() { try { return localStorage.getItem(GKEY); } catch { return null; } }
function lsSet(t) { try { localStorage.setItem(GKEY, t); } catch {} }
const cloud = () => (tg?.CloudStorage && tg.isVersionAtLeast?.('6.9') ? tg.CloudStorage : null);
function cloudGet() { return new Promise(res => { const c = cloud(); if (!c) return res(null); const t = setTimeout(() => res(null), 2500); try { c.getItem(GKEY, (err, v) => { clearTimeout(t); res(err ? null : v); }); } catch { clearTimeout(t); res(null); } }); }
function cloudSet(v) { const c = cloud(); if (c) try { c.setItem(GKEY, v); } catch {} }
async function guestToken() {
  if (guestTok) return guestTok;
  const fromCloud = await cloudGet(), fromLs = lsGet();
  let t = isTok(fromCloud) ? fromCloud : isTok(fromLs) ? fromLs : null;
  if (!t) { const a = new Uint8Array(16); crypto.getRandomValues(a); t = [...a].map(b => b.toString(16).padStart(2, '0')).join(''); }
  if (t !== fromLs) lsSet(t);
  if (t !== fromCloud) cloudSet(t);
  return (guestTok = t);
}
// Telegram hisobi: Vercel /api/mars-auth tasdiqlab, imzolangan chipta beradi
async function tgTicket() {
  if (!tg?.initData) return '';
  try {
    const r = await fetch('/api/mars-auth', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ initData: tg.initData }), cache: 'no-store' });
    if (!r.ok) return '';
    const j = await r.json(); return typeof j.ticket === 'string' ? j.ticket : '';
  } catch { return ''; }
}
let retry = 0;
async function connect() {
  if (S.fatal) return;
  if (!(await resolveServer())) { setLoad(100, 'Mars serveri hozir ishga tushirilmoqda. Birozdan so‘ng qayta kiring.'); $('#loader-retry').hidden = false; return; }
  const [guest, ticket] = await Promise.all([guestToken(), tgTicket()]);
  let ws;
  try { ws = new WebSocket(WS_URL); } catch { return failed(); }
  S.ws = ws;
  const timer = setTimeout(() => { if (ws.readyState !== 1) { try { ws.close(); } catch {} } }, 9000);
  ws.onopen = () => { clearTimeout(timer); ws.send(JSON.stringify({ t: 'hello', ticket, init_data: tg?.initData || '', guest })); };
  ws.onmessage = e => { try { onMsg(JSON.parse(e.data)); } catch (err) { console.error(err); if (DEBUG) toast('XATO: ' + err.message + ' ' + (err.stack || '').split('\n')[1], false); } };
  ws.onclose = () => {
    clearTimeout(timer);
    if (S.ws !== ws || S.fatal) return;
    S.ws = null;
    if (!S.welcomed) return failed();
    toast('Aloqa uzildi. Qayta ulanmoqda…', false);
    setTimeout(connect, Math.min(8000, 1500 * ++retry));
  };
}
function failed() {
  if (S.welcomed) return setTimeout(connect, 3000);
  $('#loader').hidden = false;
  setLoad(100, 'Mars serveriga ulanib bo‘lmadi. Internetni tekshirib, qayta urinib ko‘ring.');
  $('#loader-retry').hidden = false;
}
$('#loader-retry').onclick = () => { $('#loader-retry').hidden = true; setLoad(45, 'Mars shahriga ulanmoqda…'); connect(); };
const send = o => { if (S.ws?.readyState === 1) S.ws.send(JSON.stringify(o)); };

function onMsg(m) {
  switch (m.t) {
    case 'welcome': {
      retry = 0;
      S.catalog = m.catalog; S.guest = m.guest; S.skew = m.now - Date.now() / 1000;
      if (!S.welcomed) {
        S.shops = buildShops(scene, m.shops);
        S.nodes.set(m.nodes);
        S.pos.set(m.spawn[0], 0, m.spawn[1]);
      } else m.nodes.forEach(n => S.nodes.setReady(n.id, n.ready));
      for (const p of S.players.values()) p.body.dispose();
      S.players.clear();
      m.players.forEach(addPlayer);
      m.plots.forEach(p => { try { S.plots.update(p); } catch (e) { console.error(e); } });
      S.chatLog = m.chat || [];
      if (m.tr) setChests(m.tr);
      if (!S.welcomed) { S.welcomed = true; $('#loader').hidden = true; ['#hud', '#minimap', '#joy', '#actions', '#where'].forEach(s => $(s).hidden = false); }
      break;
    }
    case 'me': {
      const first = !S.me;
      S.me = m;
      if (first || S.plots.meId !== m.id) S.plots.setMe(m.id);
      if (!meBody) { meBody = new Body(m.av, m.name, true); meBody.pid = m.id; meBody.avKey = ''; meBody.setAvatar(m.av); }
      meBody.setAvatar(m.av); meBody.setName((m.owner ? '👑 ' : '') + m.name);
      if (S.veh && !m.veh.includes(S.veh)) setVeh(null); else if (S.veh) meBody.setVehicle(S.veh, m.vcol?.[S.veh], m.vdec?.[S.veh]);
      if (!m.ride && S.ride) { S.ride = null; meBody.riding = false; }
      $('#coins').textContent = '🪙 ' + coinTxt();
      lvPill(); updVit(m.hun, m.en); npcSync(m); tutSync();
      if (first) { const hk = new URLSearchParams(location.hash.slice(1)).get('egasi'); if (hk) { send({ t: 'claim', key: hk }); history.replaceState(null, '', location.pathname + location.search); } }
      $('#veh').hidden = !m.veh.length || !!S.room || !!S.ride || !!S.drone;
      $('#drone-btn').hidden = !m.drone || !!S.ride;
      renderJob();
      if (first && !m.av) openPanel('me', { firstTime: true });
      else if (openName && !['me', 'player', 'chat', 'invite'].includes(openName) && !$('#sheet').hidden && !typing()) openPanel(openName, openArg, true);
      if (S.room && S.editing) renderEditbar();
      if (S.builder?.mode === 'yard') renderBuilder();
      break;
    }
    case 's': {
      const seen = new Set();
      for (const [id, x, z, ry, v, a, ride, seat] of m.p) {
        if (id === S.me?.id) continue;
        let p = S.players.get(id); if (!p) continue;
        seen.add(id);
        p.tx = x; p.tz = z; p.try = ry; p.a = a; p.hidden = false; p.ride = ride || ''; p.seat = seat || 0;
        if (p.first) { p.body.root.position.set(x, heightAt(x, z), z); p.first = false; }
        p.body.setVehicle(v, p.info.vc, p.info.vd);
      }
      for (const [id, p] of S.players) { p.hidden = !seen.has(id); p.body.root.visible = !p.hidden && !S.room; }
      S.online = m.on || (S.players.size + 1); setOnline();
      break;
    }
    case 'pjoin': addPlayer(m); break;
    case 'pupd': { const p = S.players.get(m.id); if (p) { p.info = m; p.body.setAvatar(m.av); p.body.setName(m.name); p.body.setVehicle(m.v, m.vc, m.vd); } break; }
    case 'pleave': { const p = S.players.get(m.id); if (p) { p.body.dispose(); S.players.delete(m.id); } break; }
    case 'pos': if (!Number.isFinite(m.x) || !Number.isFinite(m.z)) break; if (m.guard) guardShout(); S.pos.x = m.x; S.pos.z = m.z; S.sentX = m.x; S.sentZ = m.z; if (m.tp && !S.room) { const ax = Math.abs(m.x) > Math.abs(m.z); S.camYaw = Math.hypot(m.x, m.z) > 100 ? Math.atan2(ax ? -Math.sign(m.x) : 0, ax ? 0 : -Math.sign(m.z)) : 0; } break;
    case 'plot': try { S.plots.update(m.plot); } catch (e) { console.error(e); } if (S.builder && m.plot.id === S.builder.plot) { renderBuilder(); if (S.builder?.sel >= 0) { const pp = S.plots.map.get(S.builder.plot); const c = S.builder.mode === 'yard' ? pp?.yard?.[S.builder.sel] : pp?.house?.children[S.builder.sel]; if (c) c.visible = false; } } if (openName === 'map' || openName === 'home' || openName === 'plot') refreshPanel(); break;
    case 'node': S.nodes.setReady(m.id, m.ready); break;
    case 'chat': {
      S.chatLog = [...S.chatLog, m].slice(-60);
      const who = m.id === S.me?.id ? meBody : S.players.get(m.id)?.body;
      who?.bubble(m.text);
      const d = document.createElement('div'); d.innerHTML = `${CHTAG[m.ch] || ''}<b>${esc(m.name)}:</b> ${esc(m.text)}`; $('#chatfeed').append(d);
      while ($('#chatfeed').children.length > 4) $('#chatfeed').firstChild.remove();
      setTimeout(() => d.remove(), 9000);
      if (openName === 'chat') renderChatLog(); else if (m.id !== S.me?.id) $('#chat-dot').hidden = false;
      break;
    }
    case 'toast': toast(m.text, m.ok); if (m.ok) haptic('medium'); break;
    case 'eatfx': { const b = m.id === S.me?.id ? meBody : S.players.get(m.id)?.body; if (!b) break; const rp = b.root.position; b.eat(m.k, !!m.cafe && CAFE_SEATS.some(q => Math.hypot(q.x - rp.x, q.z - rp.z) < 0.7)); break; }
    case 'shops': S.shopsList = m; if (openName === 'shops' && !$('#sheet').hidden) openPanel('shops', null, true); break;
    case 'vit': if (S.me) { S.me.hun = m.h; S.me.en = m.e; } updVit(m.h, m.e); if (openName === 'cafe' && !$('#sheet').hidden) openPanel('cafe', null, true); break;
    case 'taxi_go': taxiStart(m); break;
    case 'guard_hit': break;
    case 'interior': enterRoom(m); break;
    case 'items': if (S.room && S.room.plot === m.plot) { S.room.items = m.items; renderFurniture(); renderEditbar(); } break;
    case 'hs': roomOthers(m.p); break;
    case 'hinv': haptic('heavy'); modal(`<h3>🏠 Mehmonga taklif</h3><p><b>${esc(m.from)}</b> sizni <b>“${esc(m.name)}”</b> uyiga taklif qilmoqda. Xonalarni ko‘rasiz, hovlida yurasiz va egasi bilan suhbatlashasiz.</p><div class="btns"><button class="btn ghost" id="hi-no">Keyinroq</button><button class="btn" id="hi-ok">🚪 Borish</button></div>`, c => { c.querySelector('#hi-no').onclick = closeModal; c.querySelector('#hi-ok').onclick = () => { closeModal(); if (S.room) leaveRoom(true); setVeh(null); send({ t: 'house_join', plot: m.plot }); }; }); break;
    case 'ride_in': haptic('heavy'); modal(`<h3>🚗 Birga haydash</h3><p><b>${esc(m.name)}</b> sizni <b>${esc(m.veh)}</b>ga taklif qilmoqda.</p><div class="btns"><button class="btn ghost" id="ri-no">Yo‘q</button><button class="btn" id="ri-ok">O‘tirish</button></div>`, c => { c.querySelector('#ri-no').onclick = closeModal; c.querySelector('#ri-ok').onclick = () => { closeModal(); send({ t: 'ride_join', from: m.from }); }; }); break;
    case 'ride': if (m.s === 'on') { if (S.room) leaveRoom(true); setVeh(null); S.ride = { drv: m.drv, seat: m.seat }; haptic('medium'); } else { S.ride = null; if (meBody) meBody.riding = false; } $('#veh').hidden = !S.me?.veh.length || !!S.ride; S.act = null; break;
    case 'quiz': if (m.ok) closeModal(); else { haptic('heavy'); const q = $('#dz-err'); if (q) q.hidden = false; } break;
    case 'jobfx': haptic(m.done ? 'heavy' : 'medium'); if (m.done) fxBurst(); break;
    case 'ev': haptic('medium'); evbar(true); break;
    case 'trade_in': tradeIncoming(m); break;
    case 'board': S.board = m; if (openName === 'board') refreshPanel(); break;
    case 'race_top': S.raceTop = m; if (openName === 'race') refreshPanel(); break;
    case 'race': raceMsg(m); break;
    case 'lvup': haptic('heavy'); fxBurst(); modal(`<h3>⭐ ${m.l}-daraja!</h3><p style="font-size:16px"><b style="color:var(--gold)">${esc(m.title)}</b></p>${m.un?.length ? `<div class="sec">Yangi ochildi</div><div class="swatches">${m.un.map(u => `<span class="chip ok">🔓 ${esc(u)}</span>`).join('')}</div>` : '<p>Davom eting — keyingi darajalar yangi buyumlar, uylar va hududlarni ochadi.</p>'}<div class="btns"><button class="btn" id="lv-ok">Zo‘r!</button></div>`, c => c.querySelector('#lv-ok').onclick = closeModal); break;
    case 'disc': haptic('medium'); toast(`🧭 Yangi joy kashf qilindi: ${m.name} (${m.n}/${m.of}) · +10 tanga · +25 XP`); break;
    case 'lst': S.lst = m; if (openName === 'bozor') refreshPanel(); break;
    case 'ledger': S.ledger = m.l; if (openName === 'bank') refreshPanel(); break;
    case 'rs': S.rs = m.s; if (m.res) { S.rsRes = m.res; raceResult(m.res); } rsBar(); if (openName === 'race') refreshPanel(); break;
    case 'race_inv': haptic('heavy'); modal(`<h3>🏁 Do‘stlar poygasi</h3><p><b>${esc(m.from)}</b> sizni poygaga chaqirmoqda!</p><div class="btns"><button class="btn ghost" id="ri-no">Keyin</button><button class="btn" id="ri-ok">Qo‘shilish</button></div>`, c => { c.querySelector('#ri-no').onclick = closeModal; c.querySelector('#ri-ok').onclick = () => { closeModal(); if (!S.veh) { const v = S.me.veh[0]; if (!v) return toast('Avval transport oling', false); setVeh(v); } send({ t: 'mv', x: S.pos.x, z: S.pos.z, ry: S.ry, v: S.veh, a: 0 }); send({ t: 'race_join', mode: 'friends', id: m.id }); }; }); break;
    case 'tr': setChests(m.l || []); if (m.by && m.by !== S.me?.name) toast(`💎 ${m.by} xazina topdi! Qoldi: ${(m.l || []).length}`); break;
    case 'house_out': if (S.room) leaveRoom(true); break;
    case 'fatal': S.fatal = true; setLoad(100, m.text); $('#loader').hidden = false; $('#loader-retry').hidden = true; break;
  }
}
function addPlayer(info) {
  if (S.players.has(info.id) || info.id === S.me?.id) return;
  const body = new Body(info.av, info.name, false); body.pid = pid; body.avKey = ''; body.setAvatar(info.av);
  body.setVehicle(info.v);
  body.root.visible = false;
  body.root.userData.pid = info.id;
  S.players.set(info.id, { info, body, tx: 0, tz: 0, try: 0, a: 0, first: true, hidden: true });
}

// ---------------------------------------------------------------- boshqaruv
const keys = new Set();
const typing = () => /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '');
addEventListener('keydown', e => {
  if (typing()) { if (e.key === 'Enter' && document.activeElement.id === 'chat-in') sendChat(); return; }
  keys.add(e.code);
  if (e.code === 'KeyE' || e.code === 'Space') { e.preventDefault(); $('#act').hidden || $('#act').click(); }
  if (e.code === 'KeyV') $('#veh').click();
  if (e.code === 'Enter') openPanel('chat');
  if (e.code === 'KeyM') openPanel('map');
  if (e.code === 'Escape') closePanel();
});
addEventListener('keyup', e => keys.delete(e.code));
addEventListener('blur', () => keys.clear());

const joy = { id: null, x: 0, y: 0, cx: 0, cy: 0 };
const joyEl = $('#joy'), knob = $('#joy-knob');
joyEl.addEventListener('pointerdown', e => { e.preventDefault(); joyEl.setPointerCapture(e.pointerId); joy.id = e.pointerId; const r = joyEl.getBoundingClientRect(); joy.cx = r.left + r.width / 2; joy.cy = r.top + r.height / 2; moveJoy(e); });
joyEl.addEventListener('pointermove', e => { if (e.pointerId === joy.id) moveJoy(e); });
const endJoy = e => { if (e.pointerId !== joy.id) return; joy.id = null; joy.x = joy.y = 0; knob.style.transform = ''; };
joyEl.addEventListener('pointerup', endJoy); joyEl.addEventListener('pointercancel', endJoy);
function moveJoy(e) {
  let dx = e.clientX - joy.cx, dy = e.clientY - joy.cy; const R = 46, d = Math.hypot(dx, dy);
  if (d > R) { dx *= R / d; dy *= R / d; }
  joy.x = dx / R; joy.y = dy / R; knob.style.transform = `translate(${dx}px,${dy}px)`;
}
// kamera: sudrash va chimchilash
const ptrs = new Map(); let pinch0 = 0, dist0 = 0, tapStart = null;
canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (ptrs.size === 1) tapStart = { x: e.clientX, y: e.clientY, t: performance.now() }; if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch0 = Math.hypot(a.x - b.x, a.y - b.y); dist0 = S.camDist; tapStart = null; } });
canvas.addEventListener('pointermove', e => {
  const p = ptrs.get(e.pointerId); if (!p) return;
  if (ptrs.size === 1) { S.camYaw -= (e.clientX - p.x) * 0.006; S.camPitch = Math.min(1.2, Math.max(0.12, S.camPitch + (e.clientY - p.y) * 0.004)); }
  p.x = e.clientX; p.y = e.clientY;
  if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch0) S.camDist = Math.min(32, Math.max(5, dist0 * pinch0 / d)); }
  if (tapStart && Math.hypot(e.clientX - tapStart.x, e.clientY - tapStart.y) > 10) tapStart = null;
});
const endPtr = e => { ptrs.delete(e.pointerId); if (tapStart && performance.now() - tapStart.t < 350) onTap(e.clientX, e.clientY); tapStart = null; if (ptrs.size < 2) pinch0 = 0; };
canvas.addEventListener('pointerup', endPtr); canvas.addEventListener('pointercancel', e => { ptrs.delete(e.pointerId); tapStart = null; });
canvas.addEventListener('wheel', e => { e.preventDefault(); S.camDist = Math.min(32, Math.max(5, S.camDist * (1 + Math.sign(e.deltaY) * 0.1))); }, { passive: false });

const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
function onTap(x, y) {
  ndc.set(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  if (S.room) return roomTap();
  if (S.builder) return builderTap();
  const bodies = [...S.players.values()].filter(p => p.body.root.visible).map(p => p.body.root);
  const hit = ray.intersectObjects(bodies, true)[0];
  if (hit) { let o = hit.object; while (o && !o.userData.pid) o = o.parent; if (o) return openPanel('player', o.userData.pid); }
  const g = ray.intersectObject(W.ground, false)[0];
  if (g) { const p = S.plots.at(g.point.x, g.point.z); if (p && Math.hypot(g.point.x - S.pos.x, g.point.z - S.pos.z) < 60) openPanel('plot', p.id); }
}

function setVeh(kind) {
  S.veh = kind || null; meBody?.setVehicle(S.veh, S.me?.vcol?.[S.veh], S.me?.vdec?.[S.veh]); S.spd = 0;
  $('#veh').classList.toggle('on', !!S.veh); $('#veh').textContent = S.veh ? ICON[S.veh] : '🚗';
  S.lastSend = 0;
}
$('#jobs-btn').onclick = () => { haptic(); openPanel('jobs'); };
$('#lvl').onclick = () => { haptic(); openPanel('prog'); };
$('#drone-btn').onclick = () => { haptic(); if (S.npcRide) return; if (S.drone) stopDrone(); else startDrone(); };
$('#veh').onclick = () => {
  if (S.drone || S.npcRide) return;
  const own = S.me?.veh || []; if (!own.length || S.ride) return;
  if (!S.veh) setVeh(own[0]); else { const i = own.indexOf(S.veh); setVeh(i + 1 < own.length ? own[i + 1] : null); }
  haptic();
};

// ---------------------------------------------------------------- harakat
const colliders = () => [...S.plots.colliders(), ...S.shops, { x: 0, z: 0, r: 9.8 }, ...DW.colliders];
let colCache = [], colT = 0;
function stepMe(dt) {
  let ix = joy.x, iy = -joy.y;
  if (keys.has('KeyW') || keys.has('ArrowUp')) iy = 1; if (keys.has('KeyS') || keys.has('ArrowDown')) iy = -1;
  if (keys.has('KeyA') || keys.has('ArrowLeft')) ix = -1; if (keys.has('KeyD') || keys.has('ArrowRight')) ix = 1;
  const mag = Math.min(1, Math.hypot(ix, iy));
  S.moving = mag > 0.12;
  if (S.drone) { S.moving = false; return stepDrone(dt, ix, iy, mag); }
  if (S.room) return stepRoom(dt, ix, iy, mag);
  if (S.builder || S.ride) { S.moving = false; return; }
  if (S.npcRide) return stepNpcRide(dt);
  const V = S.veh && S.catalog.vehicles[S.veh];
  if (V) {
    // transport: tezlanish va boshqaruv (tuning ta'sir qiladi)
    const tl = S.me.vtune?.[S.veh] || 0, T = S.catalog.tune || { speed: 0, acc: 0 };
    const worn = (S.me.vhp?.[S.veh] ?? 100) < 30 ? 0.7 : 1, maxSp = V.speed * (1 + T.speed * tl) * worn, acc = (V.acc || 10) * (1 + T.acc * tl) * 0.9;
    if (S.moving) {
      const fx = -Math.sin(S.camYaw), fz = -Math.cos(S.camYaw), rx = Math.cos(S.camYaw), rz = -Math.sin(S.camYaw);
      const mx = fx * iy + rx * ix, mz = fz * iy + rz * ix;
      let d = Math.atan2(mx, mz) - S.ry; d = Math.atan2(Math.sin(d), Math.cos(d));
      const turn = (V.handle || 7) * 0.42 * dt; S.ry += Math.max(-turn, Math.min(turn, d));
      const want = maxSp * mag * (Math.abs(d) > 2.2 ? 0.35 : 1);
      S.spd = Math.min(want, (S.spd || 0) + acc * dt) * (S.spd > want ? 0.97 : 1);
    } else S.spd = Math.max(0, (S.spd || 0) - 16 * dt);
    if (S.spd < 0.05) { S.moving = false; return; }
    S.moving = true;
    S.pos.x += Math.sin(S.ry) * S.spd * dt; S.pos.z += Math.cos(S.ry) * S.spd * dt;
  } else {
  if (!S.moving) return;
  const speed = S.catalog.walk_speed * mag;
  const fx = -Math.sin(S.camYaw), fz = -Math.cos(S.camYaw), rx = Math.cos(S.camYaw), rz = -Math.sin(S.camYaw);
  let mx = fx * iy + rx * ix, mz = fz * iy + rz * ix; const l = Math.hypot(mx, mz) || 1; mx /= l; mz /= l;
  const target = Math.atan2(mx, mz);
  let d = target - S.ry; d = Math.atan2(Math.sin(d), Math.cos(d)); S.ry += d * Math.min(1, dt * 12);
  S.pos.x += mx * speed * dt; S.pos.z += mz * speed * dt;
  }
  if (performance.now() - colT > 500) { colCache = colliders(); colT = performance.now(); }
  const colPad = S.veh ? 1.3 : 0.45;
  for (const c of colCache) {
    if (c.box) {                                   // uy devori: to'rtburchakdan tashqariga surish
      const x0 = c.x0 - colPad, x1 = c.x1 + colPad, z0 = c.z0 - colPad, z1 = c.z1 + colPad;
      if (S.pos.x > x0 && S.pos.x < x1 && S.pos.z > z0 && S.pos.z < z1) {
        const dl = S.pos.x - x0, dr = x1 - S.pos.x, dn = S.pos.z - z0, df = z1 - S.pos.z, mn = Math.min(dl, dr, dn, df);
        if (mn === dl) S.pos.x = x0; else if (mn === dr) S.pos.x = x1; else if (mn === dn) S.pos.z = z0; else S.pos.z = z1;
      }
      continue;
    }
    const dx = S.pos.x - c.x, dz = S.pos.z - c.z, dd = Math.hypot(dx, dz), r = c.r + colPad; if (dd < r && dd > 0.001) { S.pos.x = c.x + dx / dd * r; S.pos.z = c.z + dz / dd * r; }
  }
  S.pos.x = Math.max(-LIMIT + 5, Math.min(LIMIT - 5, S.pos.x)); S.pos.z = Math.max(-LIMIT + 5, Math.min(LIMIT - 5, S.pos.z));
  guardPush();
}
function netTick(now) {
  if (!S.me || S.room || S.ride) return;
  const moved = Math.hypot(S.pos.x - S.sentX, S.pos.z - S.sentZ) > 0.05;
  if ((moved && now - S.lastSend > 200) || now - S.lastSend > 3000) {
    send({ t: 'mv', x: +S.pos.x.toFixed(2), z: +S.pos.z.toFixed(2), ry: +S.ry.toFixed(2), v: S.veh, a: S.moving ? 1 : 0 });
    S.lastSend = now; S.sentX = S.pos.x; S.sentZ = S.pos.z;
  }
}

// ---------------------------------------------------------------- kontekst tugmasi
const actEl = $('#act');
function setAct(key, text, fn) {
  if (S.act?.key === key && S.act.text === text) { S.act.fn = fn; return; }
  S.act = key ? { key, text, fn } : null;
  if (!key) { actEl.hidden = true; return; }
  actEl.hidden = false; actEl.innerHTML = esc(text); actEl.onclick = () => { haptic(); S.act?.fn(); };
}
function checkContext() {
  if (!S.me || S.room || S.mining || S.holding) return;
  if (S.drone) { setAct(null); if (hcardKey) { $('#hcard').hidden = true; hcardKey = ''; } return; }
  houseCard(); evbar();
  if (S.builder) return setAct(null);
  if (S.ride) return setAct('ride-off', '🚪 Tushish', () => send({ t: 'ride_off' }));
  if (S.npcRide) return setAct(null);
  const x = S.pos.x, z = S.pos.z, now = Date.now() / 1000 + S.skew;
  { const b = busNear(x, z); if (b) return setAct('bus' + b.i, `🚌 Avtobusga chiqish · ${C().bus_fare || 10} 🪙`, () => busBoard(b.i)); }
  for (const n of NPC.list) if (n.act && n.g.visible && Math.hypot(n.x - x, n.z - z) < 3.6) return setAct('npc' + n.i, n.act, () => npcTalk(n));
  { const sp = S.veh ? null : S.plots.shopNear(x, z, 6.5); if (sp) return setAct('ushop' + sp.id, (sp.owner === S.me.id ? '⚙️ ' : (sp.shop.cr ? '👑 ' : '🏪 ')) + sp.shop.n, () => openPanel('ushop', sp.id)); }
  for (const [cx, cz] of C().cafes || []) if (Math.hypot(cx - x, cz - z) < 13) return setAct('cafe', '☕ Kafe · o‘tirib ovqatlanish', () => openPanel('cafe'));
  const job = S.me.job;
  if (job && Math.hypot(job.x - x, job.z - z) < job.r) {
    if (job.veh && !S.veh) return setAct('jobveh', '🚗 Transportga o‘tiring', () => $('#veh').click());
    return setAct('job' + job.k + job.i, job.act, () => job.quiz ? openDesigner() : startHold(job.act, job.hold, () => S.me.job && Math.hypot(job.x - S.pos.x, job.z - S.pos.z) < job.r + 1.5, () => send({ t: 'job_step' })));
  }
  for (const ch of S.chests.values()) if (Math.hypot(ch.x - x, ch.z - z) < 5) return setAct('tr' + ch.id, '💎 Xazinani olish', () => send({ t: 'treasure', id: ch.id }));
  const node = S.nodes.nearest(x, z, now, 4.5);
  if (node) return setAct('mine' + node.id, '⛏️ Qazish', () => startMine(node));
  for (const [k, P] of Object.entries(C().places || {})) if (k !== 'jobs' && Math.hypot(P.x - x, P.z - z) < 11) return setAct('pl' + k, { service: '🔧 Avto servis', company: '🏗️ Qurilish kompaniyasi', studio: '🎨 Dizayn studiyasi', bazaar: '🧺 Ferma bozori', bank: '🏦 One Bank' }[k], () => openPanel(k === 'service' ? 'garage' : k === 'bazaar' ? 'farm' : k === 'bank' ? 'bank' : 'jobs'));
  for (const [gx, gz] of C().greenhouses || []) if (Math.hypot(gx - x, gz - z) < 12) return setAct('gh', '🌱 Issiqxona', () => openPanel('farm'));
  if (nearOwnGh(x, z)) return setAct('ghm', '🌱 Issiqxonam', () => openPanel('farm'));
  for (const sp of DW.spots) if (Math.hypot(sp.x - x, sp.z - z) < sp.r) {
    if (sp.type === 'stop') return setAct('stop', '🚏 Bekat', () => openPanel('transport'));
    if (sp.type === 'board') return setAct('board', '📋 E’lonlar', () => openPanel('board'));
    if (sp.type === 'race') return setAct('race', '🏁 Poyga musobaqalari', () => openPanel('race'));
    if (sp.type === 'bank') return setAct('bank', '🏦 One Bank', () => openPanel('bank'));
    if (sp.type === 'photo') return setAct('photo' + sp.x, '📸 Suratga tushish', () => takePhoto());
  }
  for (const s of S.shops) if (Math.hypot(s.x - x, s.z - z) < 11.5) return setAct('shop' + s.key, { land: '🗺️ ', garage: '🚗 ', furniture: '🛒 ', jobs: '💼 ' }[s.key] + s.name, () => openPanel(s.key === 'furniture' ? 'market' : s.key === 'garage' ? 'garage' : s.key === 'jobs' ? 'jobs' : 'shop', s.key));
  { const ow = S.me.owe || {}; for (const [id, pl] of S.players) if (ow[id] && !pl.hidden && Math.hypot(pl.tx - x, pl.tz - z) < 9) return setAct('debt' + id, `💸 Qarzni to‘lash · ${pl.info.name}`, () => debtModal(id)); }
  const p = S.plots.at(x, z);
  if (p) {
    if (p.house && Math.hypot(p.x - x, (p.z + 6) - z) < 7.5) return setAct('door' + p.id, p.owner === S.me.id ? '🚪 Uyga kirish' : '🚪 Mehmonga kirish', () => { setVeh(null); send({ t: 'mv', x: S.pos.x, z: S.pos.z, ry: S.ry, v: null, a: 0 }); send({ t: 'visit', plot: p.id }); });
    if (p.owner === S.me.id && p.house?.style === 'custom') return setAct('bld' + p.id, '🧱 Quruvchi', () => startBuilder(p.id));
    if (p.owner === S.me.id && !p.house && !p.mt) return setAct('build' + p.id, '🏗️ Uy qurish', () => openPanel('home', p.id));
    if (!p.owner) return setAct('plot' + p.id, `🏷️ №${p.no} · ${fmt(p.price)}`, () => openPanel('plot', p.id));
    if (p.sale && p.owner !== S.me.id) return setAct('sale' + p.id, `💰 Sotuvda · ${fmt(p.sale)}`, () => openPanel('plot', p.id));
    if (p.owner === S.me.id) return setAct('mine-plot' + p.id, '🏠 Mulkim', () => openPanel('home', p.id));
  }
  setAct(null);
}
function startMine(node) {
  if (S.mining) return;
  S.mining = { node, t: performance.now() };
  actEl.innerHTML = '⛏️ Qazilmoqda<span class="prog"><i></i></span>';
  const bar = actEl.querySelector('i');
  const tick = () => {
    if (!S.mining) return;
    const k = (performance.now() - S.mining.t) / 1300;
    if (Math.hypot(node.x - S.pos.x, node.z - S.pos.z) > 5) { S.mining = null; S.act = null; return; }
    bar.style.width = Math.min(100, k * 100) + '%';
    if (k >= 1) { send({ t: 'mv', x: S.pos.x, z: S.pos.z, ry: S.ry, v: S.veh, a: 0 }); send({ t: 'mine', node: node.id }); S.mining = null; S.act = null; haptic('heavy'); return; }
    requestAnimationFrame(tick);
  };
  tick();
}

function startHold(text, ms, ok, done) {
  if (S.holding) return;
  S.holding = { t: performance.now() };
  actEl.innerHTML = esc(text) + '<span class="prog"><i></i></span>';
  const bar = actEl.querySelector('i');
  const tick = () => {
    if (!S.holding) return;
    const k = (performance.now() - S.holding.t) / Math.max(300, ms);
    if (!ok()) { S.holding = null; S.act = null; return; }
    bar.style.width = Math.min(100, k * 100) + '%';
    if (k >= 1) { send({ t: 'mv', x: +S.pos.x.toFixed(2), z: +S.pos.z.toFixed(2), ry: S.ry, v: S.veh, a: 0 }); done(); S.holding = null; S.act = null; haptic('medium'); return; }
    requestAnimationFrame(tick);
  };
  tick();
}
function nearOwnGh(x, z) {
  for (const id of S.me.plots) { const p = S.plots.map.get(id)?.data; if (!p) continue; for (const y of p.yard || []) if (y[0] === 'greenhouse' && Math.hypot(p.x + y[1] - x, p.z + y[2] - z) < 6.5) return true; }
  return false;
}
// ---------------------------------------------------------------- vazifa ko'rsatkichi
const beacon = new THREE.Group();
mesh(new THREE.CylinderGeometry(1.2, 1.2, 60, 16, 1, true), new THREE.MeshBasicMaterial({ color: '#ffd27a', transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide }), 0, 30, 0, beacon);
mesh(new THREE.TorusGeometry(3, 0.25, 8, 28), mat('#ffd27a', { e: '#ffb347', ei: 1 }), 0, 0.3, 0, beacon).rotation.x = Math.PI / 2;
beacon.visible = false; scene.add(beacon);
const carry = mesh(G.box(0.6, 0.5, 0.6), mat('#c98a2e'), 0, 3.3, 0); carry.visible = false;
function renderJob() {
  const j = S.me?.job; const bar = $('#jobbar');
  beacon.visible = !!j && !S.room;
  if (meBody && carry.parent !== meBody.root) meBody.root.add(carry);
  carry.visible = !!j && j.k === 'courier' && j.i === 1;
  if (!j) { bar.hidden = true; return; }
  beacon.position.set(j.x, heightAt(j.x, j.z), j.z);
  bar.hidden = false;
}
function updateJobBar() {
  const j = S.me?.job; if (!j) return;
  const d = Math.hypot(j.x - S.pos.x, j.z - S.pos.z);
  $('#jobbar').innerHTML = `${C().jobs[j.k]?.icon || '📦'} ${esc(j.label)}${j.n > 1 ? ` · ${j.i + 1}/${j.n}` : ''} · <b>${Math.round(d)} m</b> · +${j.reward} <button id="job-x" aria-label="Bekor qilish">✕</button>`;
  $('#job-x').onclick = () => send({ t: 'job_cancel' });
}

// ---------------------------------------------------------------- uy ichi (4 xona)
const roomScene = new THREE.Scene();
roomScene.background = new THREE.Color('#1b0e0a');
roomScene.add(new THREE.HemisphereLight('#ffe8d0', '#4a2a1c', 1.3));
const rl = new THREE.DirectionalLight('#fff0dc', 1.6); rl.position.set(5, 12, 8); rl.castShadow = true; rl.shadow.mapSize.set(1024, 1024);
Object.assign(rl.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10 }); roomScene.add(rl);
const roomGrp = new THREE.Group(); roomScene.add(roomGrp);
const furnGrp = new THREE.Group(); roomScene.add(furnGrp);
const guestGrp = new THREE.Group(); roomScene.add(guestGrp);
const ROOM = 14, RC = 7;
const floorM = new THREE.MeshStandardMaterial({ color: '#b07a52', roughness: 0.8 });
const floor = mesh(G.box(ROOM, 0.2, ROOM), floorM, 0, -0.1, 0, roomGrp); floor.receiveShadow = true;
const gridLines = new THREE.GridHelper(ROOM, RC, '#e8a060', '#e8a060'); gridLines.position.y = 0.02; gridLines.material.transparent = true; gridLines.material.opacity = 0.35; roomScene.add(gridLines);
const cellHi = mesh(G.box(2, 0.05, 2), new THREE.MeshBasicMaterial({ color: '#f0c46b', transparent: true, opacity: 0.45 }), 0, 0.05, 0, roomScene); cellHi.visible = false;
const ROOM_LOOK = [{ floor: '#b07a52', wall: 0.55 }, { floor: '#8f6a8a', wall: 0.7 }, { floor: '#d8cfc0', wall: 0.8 }, { floor: '#a9cfd8', wall: 0.85 }, { floor: '#7a5038', wall: 0.6 }, { floor: '#e6c7a0', wall: 0.75 }, { floor: '#5a6270', wall: 0.65 }, { floor: '#caa27a', wall: 0.9 }];
let roomWallM = null;
function buildRoom(h, ri = 0) {
  const old = []; roomGrp.traverse(o => { if (o.isSprite) old.push(o); }); old.forEach(disposeLabel);
  roomGrp.children.slice(1).forEach(o => roomGrp.remove(o));
  const L = ROOM_LOOK[ri] || ROOM_LOOK[0], R0 = C().rooms?.[ri] || { name: 'Xona', icon: '🏠' };
  floorM.color.set(L.floor);
  roomWallM = new THREE.MeshStandardMaterial({ color: new THREE.Color(h.color || '#e8a060').lerp(new THREE.Color(ri === 3 ? '#e8f4f6' : '#efe6da'), L.wall), roughness: 0.85 });
  const back = mesh(G.box(ROOM, 5, 0.3), roomWallM, 0, 2.5, -ROOM / 2, roomGrp);
  mesh(G.box(0.3, 5, ROOM), roomWallM, -ROOM / 2, 2.5, 0, roomGrp); mesh(G.box(0.3, 5, ROOM), roomWallM, ROOM / 2, 2.5, 0, roomGrp);
  if (ri === 3) for (let i = 0; i < 7; i++) mesh(G.box(ROOM - 0.4, 0.04, 0.02), mat('#ffffff'), 0, 0.5 + i * 0.32, -ROOM / 2 + 0.17, roomGrp);
  if (ri === 2) mesh(G.box(ROOM - 0.4, 1.2, 0.02), mat('#efe6da', { r: 0.3 }), 0, 1.6, -ROOM / 2 + 0.17, roomGrp);
  mesh(G.box(5, 2.2, 0.1), new THREE.MeshBasicMaterial({ color: '#e3a27a' }), 0, 2.8, -ROOM / 2 + 0.18, roomGrp);
  mesh(G.box(5.4, 0.2, 0.3), mat('#efe6da'), 0, 1.65, -ROOM / 2 + 0.2, roomGrp); mesh(G.box(5.4, 0.2, 0.3), mat('#efe6da'), 0, 3.95, -ROOM / 2 + 0.2, roomGrp);
  mesh(new THREE.SphereGeometry(0.35, 12, 8), new THREE.MeshBasicMaterial({ color: '#fff4dc' }), -1.4, 3.3, -ROOM / 2 + 0.25, roomGrp);
  for (let i = 0; i < 4; i++) mesh(new THREE.ConeGeometry(0.9 + i * 0.2, 0.7 + (i % 2) * 0.4, 5), mat('#a24f30', { flat: true }), -1.8 + i * 1.2, 1.95, -ROOM / 2 + 0.24, roomGrp).scale.z = 0.1;
  mesh(G.box(2.2, 0.04, 1.2), mat('#3a2a24'), 0, 0.02, ROOM / 2 - 0.6, roomGrp); mesh(G.box(2.4, 0.06, 0.15), mat('#e8a060'), 0, 0.04, ROOM / 2 - 0.05, roomGrp);
  back.receiveShadow = true;
  const sign = label(R0.icon + ' ' + R0.name + '\n' + h.name, { size: 40, scale: 0.016, border: '#e8a060' }); sign.position.set(0, 4.6, -ROOM / 2 + 0.4); roomGrp.add(sign);
}
const cellPos = c => -ROOM / 2 + c * 2 + 1;
const roomItems = () => S.room.items.filter(i => (i[4] || 0) === S.room.cur);
function renderFurniture() {
  furnGrp.clear();
  for (const [k, cx, cz, r] of roomItems()) {
    const f = furniture(k); f.position.set(cellPos(cx), 0, cellPos(cz)); f.rotation.y = r * Math.PI / 2;
    f.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    furnGrp.add(f);
  }
}
let roomBody = null;
function enterRoom(m) {
  const same = S.room && S.room.plot === m.plot;
  if (S.drone && !(same && S.drone.room)) stopDrone();
  S.room = { plot: m.plot, items: m.items, mine: m.mine, owner: m.owner, house: m.house, oname: m.oname, access: m.access, rooms: m.rooms || 4, pets: m.pets || [], cur: same && S.room.cur < (m.rooms || 4) ? S.room.cur : 0, pos: same ? S.room.pos : new THREE.Vector3(0, 0, 5.2), ry: Math.PI, others: same ? S.room.others : new Map(), sentT: 0 };
  if (S.builder) stopBuilder();
  buildRoom(m.house, S.room.cur); renderFurniture(); renderRoomTabs(); roomPetsSync();
  if (roomBody) roomScene.remove(roomBody);
  roomBody = avatar(S.me.av || {}); roomBody.traverse(o => { if (o.isMesh) o.castShadow = true; }); roomScene.add(roomBody);
  setAct(null); S.editing = false; S.editSel = null;
  $('#roombar').hidden = false; $('#room-edit').hidden = !m.mine; $('#room-inv').hidden = !m.mine; $('#rb-life').hidden = !m.mine; $('#taxi-btn').hidden = true; $('#vit').hidden = true; document.body.classList.add('inroom'); $('#veh').hidden = true; $('#minimap').hidden = true; $('#where').hidden = true; $('#hcard').hidden = true; hcardKey = '';
  beacon.visible = false; $('#evbar').hidden = true; evKey = ''; if (!same) closePanel();
  if (!same) toast(m.mine ? `Uyingizga xush kelibsiz! Xonani tanlang va “Bezash” orqali mebel qo‘ying.` : `${m.oname} uyidasiz — “${m.house.name}”. Xonalarni aylanib chiqing!`);
}
function renderRoomTabs() {
  const el = $('#roomtabs'); if (!el || !S.room) return;
  el.innerHTML = (C().rooms || []).slice(0, S.room.rooms || 4).map((r, i) => `<button class="chip ${i === S.room.cur ? 'sel' : ''}" data-room="${i}">${r.icon} ${esc(r.name)}</button>`).join('');
  el.querySelectorAll('[data-room]').forEach(b => b.onclick = () => setRoom(+b.dataset.room));
}
function setRoom(i) {
  if (!S.room || i === S.room.cur) return;
  S.room.cur = i; S.room.pos.set(0, 0, 5.2); S.room.ry = Math.PI; S.editSel = null; cellHi.visible = false;
  buildRoom(S.room.house, i); renderFurniture(); renderRoomTabs(); renderEditbar(); S.room.sentT = 0; haptic();
}
function roomOthers(list) {
  if (!S.room) return;
  const O = S.room.others, seen = new Set();
  for (const [pid, x, z, ry, room, a] of list) {
    if (pid === S.me.id) continue; seen.add(pid);
    let o = O.get(pid);
    if (!o) {
      const info = S.players.get(pid)?.info || { name: 'Mehmon', av: {} };
      const grp = new THREE.Group(); const av = avatar(info.av || {}); av.traverse(q => { if (q.isMesh) q.castShadow = true; }); grp.add(av);
      const lb = label(info.name || 'Mehmon', { size: 32, scale: 0.0078, bg: 'rgba(27,14,10,.7)' }); lb.position.y = 2.35; grp.add(lb);
      if (info.pet) { const pg = pet(info.pet); pg.position.set(0.8, 0, -0.7); grp.add(pg); }
      grp.position.set(x, 0, z); guestGrp.add(grp); o = { grp, av, tx: x, tz: z, ry, room, a }; O.set(pid, o);
    }
    Object.assign(o, { tx: x, tz: z, ry, room, a });
  }
  for (const [pid, o] of O) if (!seen.has(pid)) { o.grp.traverse(q => { if (q.isSprite) disposeLabel(q); }); guestGrp.remove(o.grp); O.delete(pid); }
}
function leaveRoom(silent) {
  if (!S.room) return;
  for (const o of S.room.others.values()) { o.grp.traverse(q => { if (q.isSprite) disposeLabel(q); }); guestGrp.remove(o.grp); }
  if (S.drone) stopDrone(); roomPetGrp.clear(); roomPets.length = 0;
  S.room = null; S.editing = false; document.body.classList.remove('inroom'); $('#roombar').hidden = true; $('#editbar').hidden = true; cellHi.visible = false;
  $('#minimap').hidden = false; $('#where').hidden = false; $('#veh').hidden = !S.me?.veh.length; $('#joy').hidden = false;
  renderJob(); if (!silent) send({ t: 'leave_house' }); S.camYaw = 0;
  if (openName === 'chat' && S.chatTab === 'house') { S.chatTab = 'all'; refreshPanel(); }
}
$('#room-exit').onclick = () => leaveRoom();
$('#room-edit').onclick = () => { S.editing = !S.editing; renderEditbar(); };
$('#room-inv').onclick = () => openPanel('invite');
function stepRoom(dt, ix, iy, mag) {
  if (!S.moving || S.editing) return;
  const R = S.room, sp = 4 * mag;
  const mx = ix, mz = -iy; const l = Math.hypot(mx, mz) || 1;
  R.pos.x = Math.max(-6.3, Math.min(6.3, R.pos.x + mx / l * sp * dt));
  R.pos.z = Math.max(-6.2, Math.min(6.3, R.pos.z + mz / l * sp * dt));
  R.ry = Math.atan2(mx, mz);
  if (R.pos.z > 6.2 && Math.abs(R.pos.x) < 1.1) { if (R.cur) setRoom(0); else leaveRoom(); }
}
function roomNet(now) {
  const R = S.room; if (!R) return;
  const moved = Math.hypot(R.pos.x - (R.sx ?? 99), R.pos.z - (R.sz ?? 99)) > 0.05;
  if ((moved && now - R.sentT > 200) || now - R.sentT > 2500) { send({ t: 'rmv', x: +R.pos.x.toFixed(2), z: +R.pos.z.toFixed(2), ry: +R.ry.toFixed(2), room: R.cur, a: S.moving && !S.editing ? 1 : 0 }); R.sentT = now; R.sx = R.pos.x; R.sz = R.pos.z; }
}
function renderEditbar() {
  const eb = $('#editbar');
  if (!S.room || !S.editing) { eb.hidden = true; cellHi.visible = false; $('#roombar').hidden = !S.room; $('#joy').hidden = false; return; }
  $('#roombar').hidden = true; $('#joy').hidden = true; eb.hidden = false;
  const free = S.me.free || {}, rk = C().rooms?.[S.room.cur]?.k;
  const sel = S.editSel;
  const furn = Object.entries(S.catalog.furniture).filter(([k]) => free[k] > 0).sort((a, b) => (b[1].room === rk) - (a[1].room === rk));
  const occupied = sel?.cell && roomItems().find(i => i[1] === sel.cell[0] && i[2] === sel.cell[1]);
  const roomN = C().rooms?.[S.room.cur];
  eb.innerHTML = `<div class="eb-head"><span>${roomN ? roomN.icon + ' <b>' + esc(roomN.name) + '</b> · ' : ''}${sel?.move ? 'Yangi bo‘sh katakni bosing' : occupied ? `<b>${esc(S.catalog.furniture[occupied[0]].name)}</b> tanlandi` : sel?.item ? 'Polda bo‘sh katakni bosing' : 'Mebelni tanlang yoki qo‘yilganini bosing'}</span><button class="btn small" id="eb-done">✓ Tayyor</button></div>
   ${sel?.move ? `<div class="eb-items"><button class="chip" id="eb-mvx">✕ Bekor</button></div>` : occupied ? `<div class="eb-items"><button class="chip" id="eb-rot">↻ Burish</button><button class="chip" id="eb-mv">✥ Ko‘chirish</button><button class="chip" id="eb-del">✕ Olib qo‘yish</button></div>` : `<div class="eb-items">${furn.length ? furn.map(([k, v]) => `<button class="chip ${sel?.item === k ? 'sel' : ''}" data-item="${k}">${ICON[k] || ''} ${esc(v.name)} <small>×${free[k]}${v.room === rk ? ' ✓' : ''}</small></button>`).join('') : ''}<button class="chip" id="eb-shop">🛒 Mars Market</button></div>`}`;
  $('#eb-done').onclick = () => { S.editing = false; S.editSel = null; renderEditbar(); };
  $('#eb-shop')?.addEventListener('click', () => openPanel('market', 'mebel'));
  eb.querySelectorAll('[data-item]').forEach(b => b.onclick = () => { S.editSel = { item: b.dataset.item }; renderEditbar(); });
  $('#eb-mvx')?.addEventListener('click', () => { S.editSel = null; cellHi.visible = false; renderEditbar(); });
  if (occupied) {
    const base = { cx: sel.cell[0], cz: sel.cell[1], room: S.room.cur };
    $('#eb-rot').onclick = () => send({ t: 'rotate', ...base });
    $('#eb-mv').onclick = () => { S.editSel = { move: sel.cell }; renderEditbar(); };
    $('#eb-del').onclick = () => { send({ t: 'unplace', ...base }); S.editSel = null; cellHi.visible = false; };
  }
}
function roomTap() {
  if (!S.editing) return;
  const hit = ray.intersectObject(floor, false)[0]; if (!hit) return;
  const cx = Math.floor((hit.point.x + ROOM / 2) / 2), cz = Math.floor((hit.point.z + ROOM / 2) / 2);
  if (cx < 0 || cz < 0 || cx >= RC || cz >= RC) return;
  const occ = roomItems().find(i => i[1] === cx && i[2] === cz);
  cellHi.position.set(cellPos(cx), 0.05, cellPos(cz)); cellHi.visible = true;
  const mv = S.editSel?.move;
  if (mv) { if (occ) return toast('Bu joy band', false); send({ t: 'fmove', cx: mv[0], cz: mv[1], room: S.room.cur, tx: cx, tz: cz }); S.editSel = { cell: [cx, cz] }; haptic('medium'); renderEditbar(); return; }
  if (occ) { S.editSel = { cell: [cx, cz] }; renderEditbar(); return; }
  if (S.editSel?.item) { send({ t: 'place', item: S.editSel.item, cx, cz, r: 0, room: S.room.cur }); haptic('medium'); if ((S.me.free[S.editSel.item] || 0) <= 1) S.editSel = null; }
  else { S.editSel = null; renderEditbar(); }
}

// ---------------------------------------------------------------- toast, modal
function toast(text, ok = true) {
  const d = document.createElement('div'); d.className = 'toast' + (ok ? '' : ' bad'); d.textContent = text;
  $('#toasts').append(d); setTimeout(() => d.remove(), 3200);
  while ($('#toasts').children.length > 3) $('#toasts').firstChild.remove();
}
function modal(html, bind) { $('#modal-card').innerHTML = html; $('#modal').hidden = false; bind?.($('#modal-card')); }
const closeModal = () => { $('#modal').hidden = true; };
function tradeIncoming(m) {
  modal(`<h3>🤝 Savdo taklifi</h3><p><b>${esc(m.from)}</b> sizga <b>${esc(m.label)}</b> ni <b style="color:var(--gold)">${fmt(m.price)} tanga</b>ga sotmoqchi.</p><div class="btns"><button class="btn ghost" id="tr-no">Rad etish</button><button class="btn" id="tr-ok">Sotib olish</button></div>`, c => {
    c.querySelector('#tr-no').onclick = () => { send({ t: 'trade_reply', id: m.id, ok: false }); closeModal(); };
    c.querySelector('#tr-ok').onclick = () => { send({ t: 'trade_reply', id: m.id, ok: true }); closeModal(); };
  });
  haptic('heavy');
}

// ---------------------------------------------------------------- panellar
let openName = null, openArg = null;
$('#sheet-close').onclick = () => closePanel();
$('#sheet').addEventListener('pointerdown', e => { if (e.target.id === 'sheet') closePanel(); });
document.querySelectorAll('[data-open]').forEach(b => b.onclick = () => { haptic(); openPanel(b.dataset.open); });
function closePanel() {
  if (openName === 'me' && !S.me?.av) return;
  $('#sheet').hidden = true; openName = null; openArg = null; try { tg?.BackButton?.hide(); } catch {}
}
try { tg?.BackButton?.onClick(() => closePanel()); } catch {}
function refreshPanel() { if (openName && !typing()) openPanel(openName, openArg, true); }
function openPanel(name, arg, keepScroll) {
  if (!S.me || !S.catalog) return;
  const body = $('#sheet-body'); const top = keepScroll ? body.scrollTop : 0;
  openName = name; openArg = arg;
  const P = PANELS[name]; if (!P) return;
  $('#sheet-title').textContent = P.title(arg);
  body.innerHTML = P.html(arg);
  $('#sheet').hidden = false; body.scrollTop = top;
  P.bind?.(body, arg);
  try { tg?.BackButton?.show(); } catch {}
  if (name === 'chat') $('#chat-dot').hidden = true;
}
const C = () => S.catalog;
const myPlots = () => S.me.plots.map(id => S.plots.map.get(id)?.data).filter(Boolean);
const coinsOk = n => S.me.owner || S.me.coins >= n;
function priceBtn(label, price, attrs) { return `<button class="btn small" ${attrs} ${coinsOk(price) ? '' : 'disabled'}>${label}${price > 0 ? ` · 🪙${fmt(price)}` : ''}</button>`; }
function goTo(to) { send({ t: 'tp', to }); closePanel(); }

// ---------------------------------------------------------------- 8–15: market, garaj, kasblar, ferma, taklif
const WEAR_SLOTS = [['outfit', '👕 Kiyim'], ['shoes', '👟 Oyoq kiyim'], ['head', '🎩 Bosh'], ['back', '🎒 Orqa']];
function wearPicker(av) {
  const own = S.me.wear || [], W = C().wear;
  let h = `<div class="sec">👕 Kiyimlarim</div>`;
  if (!own.length) return h + `<div class="note">Hali kiyim yo‘q. <button class="btn small" id="w-shop">🛒 Kiyim do‘koni</button></div>`;
  for (const [sl, name] of WEAR_SLOTS) {
    const items = own.filter(k => W[k]?.slot === sl); if (!items.length) continue;
    h += `<div style="font-size:12px;color:var(--muted);margin:6px 0 4px">${name}</div><div class="seg wseg" id="w-${sl}"><button data-v="" class="${!av[sl] ? 'sel' : ''}">Yo‘q</button>${items.map(k => `<button data-v="${k}" class="${av[sl] === k ? 'sel' : ''}">${ICON[k] || ''} ${esc(W[k].name)}</button>`).join('')}</div>`;
  }
  return h + `<p></p><button class="btn small ghost" id="w-shop">🛒 Ko‘proq kiyim</button>`;
}
const jobLevel = xp => { const L = C().job_lv || [0]; let l = 1; for (let i = 1; i < L.length; i++) if (xp >= L[i]) l = i + 1; return l; };
function evNow() {
  const c = C(), t = Date.now() / 1000 + S.skew, slot = Math.floor(t / c.ev_slot), into = t - slot * c.ev_slot, E = c.events || [];
  const ny = sl => { const m = new Date((t + 5 * 3600) * 1000); return c.ev_ny && (m.getUTCMonth() === 11 || (m.getUTCMonth() === 0 && m.getUTCDate() <= 10)) && sl % 3 === 0; };
  const pick = sl => ny(sl) ? c.ev_ny : E[sl % E.length];
  return { e: pick(slot), active: into < c.ev_len, left: c.ev_len - into, next: pick(slot + 1), wait: c.ev_slot - into };
}
let evKey = '';
function evbar(force) {
  const el = $('#evbar'); if (!el || !C()?.events) return;
  const E = evNow(), show = E.active && !S.room && !S.builder;
  if (!show) { if (!el.hidden) el.hidden = true; evKey = ''; return; }
  const k = E.e.k + Math.floor(E.left / 60);
  if (k === evKey && !force) return; evKey = k;
  const roam = !E.e.r;
  el.innerHTML = `🎉 <b>${esc(E.e.name)}</b> · ${Math.ceil(E.left / 60)} daq ${roam ? `<button class="btn small" id="ev-go">ℹ️</button>` : `<button class="btn small" id="ev-go">Borish</button>`}`;
  el.hidden = false; el.querySelector('#ev-go').onclick = () => { haptic(); if (roam) toast(E.e.about || E.e.where); else goTo('ev'); };
}
function fxBurst() {
  const g = new THREE.Group(); const c = ['#f0c46b', '#e8a060', '#6cc58a', '#5fe3ff'];
  for (let i = 0; i < 18; i++) { const m = mesh(G.box(0.18, 0.18, 0.18), mat(c[i % 4], { e: c[i % 4], ei: 0.6 }), 0, 0, 0, g); m.userData.v = new THREE.Vector3((Math.random() - 0.5) * 6, 5 + Math.random() * 4, (Math.random() - 0.5) * 6); }
  g.position.set(S.pos.x, heightAt(S.pos.x, S.pos.z) + 1.5, S.pos.z); scene.add(g);
  const t0 = performance.now();
  const step = () => { const t = (performance.now() - t0) / 1000; g.children.forEach(m => { m.position.copy(m.userData.v).multiplyScalar(t); m.position.y -= 6 * t * t; m.rotation.x = t * 6; }); if (t < 1.4) requestAnimationFrame(step); else scene.remove(g); };
  step();
}
// --- 3D oldindan ko'rish (Mars Market)
let pv = null;
function pvInit() {
  if (pv) return pv;
  const cv = document.createElement('canvas'); cv.className = 'pvcv'; cv.width = 640; cv.height = 440;
  const r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); r.setPixelRatio(1); r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping;
  const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight('#ffe8d0', '#5a2a1c', 1.6)); const dl = new THREE.DirectionalLight('#fff0dc', 1.8); dl.position.set(4, 8, 6); sc.add(dl);
  const disc = mesh(G.cyl(1, 1, 0.1, 40), mat('#3a2219', { r: 0.9 }), 0, -0.05, 0, sc);
  const cam = new THREE.PerspectiveCamera(36, 640 / 440, 0.1, 400);
  const grp = new THREE.Group(); sc.add(grp);
  pv = { cv, r, sc, cam, grp, disc, rot: 0.6, drag: null, on: false };
  cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); pv.drag = e.clientX; pv.spin = false; });
  cv.addEventListener('pointermove', e => { if (pv.drag !== null) { pv.rot += (e.clientX - pv.drag) * 0.012; pv.drag = e.clientX; } });
  cv.addEventListener('pointerup', () => { pv.drag = null; });
  return pv;
}
function pvShow(obj) {
  const P = pvInit(); P.grp.clear(); P.grp.add(obj); P.spin = true;
  const box = new THREE.Box3().setFromObject(obj), size = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
  obj.position.x -= c.x; obj.position.z -= c.z; obj.position.y -= box.min.y;
  const R0 = Math.max(size.x, size.z, size.y * 0.9, 0.8);
  P.disc.scale.set(R0 * 0.75, 1, R0 * 0.75);
  P.cam.position.set(0, size.y * 0.55 + R0 * 0.55, R0 * 1.9 + 0.5); P.cam.lookAt(0, size.y * 0.45, 0);
  P.on = true;
}
function pvFrame(dt) { if (!pv?.on) return; if ($('#modal').hidden) { pv.on = false; return; } if (pv.spin) pv.rot += dt * 0.6; pv.grp.rotation.y = pv.rot; pv.r.render(pv.sc, pv.cam); }
const SECTIONS = [['uylar', '🏠', 'Uylar'], ['material', '🧱', 'Qurilish materiallari'], ['mebel', '🛋️', 'Mebel'], ['dekor', '🖼️', 'Uy bezaklari'], ['avto', '🚗', 'Avtomobillar'], ['moto', '🏍️', 'Mototsikllar'], ['kiyim', '👕', 'Kiyimlar'], ['oyoq', '👟', 'Oyoq kiyimlar'], ['aks', '🎩', 'Aksessuarlar'], ['bog', '🌳', 'Bog‘ jihozlari'], ['maxsus', '✨', 'Maxsus buyumlar'], ['hayvon', '🐾', 'Hayvonlar va dron']];
function marketItems(sec) {
  const c = C(), out = [];
  if (sec === 'uylar') for (const [k, v] of Object.entries(c.houses)) { if (v.owner_only && !S.me.owner) continue; out.push({ kind: 'house', k, name: v.name, price: v.price, note: v.free ? 'Qismlar alohida' : '' }); }
  if (sec === 'material') for (const [k, v] of Object.entries(c.pieces)) out.push({ kind: 'piece', k, name: v.name, price: v.price, note: 'Erkin qurilishda' });
  if (['mebel', 'dekor', 'maxsus'].includes(sec)) for (const [k, v] of Object.entries(c.furniture)) if (v.sec === sec && !v.noshop) out.push({ kind: 'furniture', k, name: v.name, price: v.price, note: `Sizda: ${S.me.inv[k] || 0}` });
  if (sec === 'avto' || sec === 'moto') for (const [k, v] of Object.entries(c.vehicles)) if (v.sec === sec) out.push({ kind: 'vehicle', k, name: v.name, price: v.price, own: S.me.veh.includes(k), note: v.type });
  if (['kiyim', 'oyoq', 'aks'].includes(sec)) for (const [k, v] of Object.entries(c.wear)) if (v.sec === sec) out.push({ kind: 'wear', k, name: v.name, price: v.price, own: (S.me.wear || []).includes(k) });
  if (sec === 'hayvon') { for (const [k, v] of Object.entries(c.pets || {})) out.push({ kind: 'pet', k, name: v.name, price: v.price, own: (S.me.pets || []).includes(k), note: 'Orqangizdan yuradi' }); if (c.drone) out.push({ kind: 'drone', k: 'drone', name: c.drone.name, price: c.drone.price, own: !!S.me.drone, note: 'Havodan surat' }); }
  if (sec === 'bog') { for (const [k, v] of Object.entries(c.exterior)) out.push({ kind: 'exterior', k, name: v.name, price: v.price, note: `Sizda: ${S.me.inv[k] || 0}` }); for (const [k, v] of Object.entries(c.seeds)) out.push({ kind: 'seed', k, name: v.name + ' urug‘i', price: v.price, note: `${v.min} daq · 🧺 ${v.sell}` }); }
  return out;
}
const bar = (label, v, max) => `<div class="stat"><span>${label}</span><i><b style="width:${Math.round(Math.min(1, v / max) * 100)}%"></b></i><em>${v}</em></div>`;
function productModal(it) {
  const c = C(); let col = it.kind === 'vehicle' ? (S.me.vcol?.[it.k] || c.vcolors[0]) : null, n = 1;
  const draw = () => pvShow(product(it.kind, it.k, { color: col, slot: c.wear[it.k]?.slot, av: S.me.av || {} }));
  let info = '';
  if (it.kind === 'vehicle') { const V = c.vehicles[it.k]; info = `${bar('Tezlik', V.speed, 32)}${bar('Tezlanish', V.acc, 17)}${bar('Boshqaruv', V.handle, 10)}<p style="margin:6px 0">👥 O‘rindiq: <b>${V.seats + 1}</b> · Turi: <b>${esc(V.type)}</b></p><div class="swatches" id="pm-col">${c.vcolors.map(x => `<button class="sw ${x === col ? 'sel' : ''}" data-c="${x}" style="background:${x}"></button>`).join('')}</div>`; }
  else if (it.kind === 'furniture') { const F = c.furniture[it.k], rm = c.rooms.find(r => r.k === F.room); info = `<p>${rm ? `Tavsiya: ${rm.icon} ${esc(rm.name)}` : 'Istalgan xonaga'} · Uyga kirib “🛋️ Bezash” orqali qo‘yasiz.</p>`; }
  else if (it.kind === 'exterior') info = `<p>Hovlingizning istalgan joyiga qo‘yasiz va surasiz (🏠 Mulkim → 🌳 Hovlini bezash).${it.k === 'greenhouse' ? ' <b>Issiqxona +4 ta ekin joyi beradi.</b>' : ''}${it.k === 'shop' ? ' <b>O‘z do‘koningiz:</b> farm hosilini o‘zingiz qo‘ygan narxda sotasiz, vitrinada mahsulotlar ko‘rinadi. Har o‘yinchida bitta do‘kon.' : ''}</p>`;
  else if (it.kind === 'seed') { const sd = c.seeds[it.k]; info = `<p>⏱ ${sd.min} daqiqada pishadi · 🧺 bitta hosil ${sd.sell} tanga · bir ekishda 2–3 ta.</p><div class="seg" id="pm-n"><button data-n="1" class="sel">×1</button><button data-n="5">×5</button><button data-n="10">×10</button></div>`; }
  else if (it.kind === 'wear') info = `<p>${it.own ? '✓ Sizda bor — 👨‍🚀 Profil bo‘limida kiyasiz.' : 'Sotib olsangiz darhol kiyiladi.'}</p>`;
  else if (it.kind === 'pet') info = `<p>${esc(c.pets[it.k].about)}</p><p style="font-size:13px;color:var(--muted)">🏠 Mulkim bo‘limida “orqamdan yursin” yoki “uyda qolsin” deb tanlaysiz. Uyda qolsa, hovlingiz va uyingiz ichida yashaydi.</p>`;
  else if (it.kind === 'drone') info = `<p>${esc(c.drone.about)}</p><p style="font-size:13px;color:var(--muted)">Pastdagi 🛸 tugmasi bilan uchirasiz: joystik — yo‘nalish, ⬆️⬇️ — balandlik, 📸 — surat. Uchish radiusi ${c.drone.range} m.</p>`;
  else if (it.kind === 'house') info = `<p>Uy qurish uchun avval yer kerak. 🏠 Mulkim bo‘limida o‘z yeringizga quring.</p>`;
  else if (it.kind === 'piece') info = `<p>Erkin qurilish (🧱 Quruvchi rejimi) da har bir qism qo‘yilganda to‘lanadi.</p>`;
  const act = it.kind === 'house' || it.kind === 'piece' ? `<button class="btn" id="pm-go">🏠 Mulkimga</button>` : it.own ? `<button class="btn" disabled>✓ Sizda bor</button>` : `<button class="btn" id="pm-buy" ${coinsOk(it.price) && !lockLv(it) ? '' : 'disabled'}>${lockLv(it) ? `🔒 ${lockLv(it)}-darajadan · ` : ''}Sotib olish · 🪙${fmt(it.price)}</button>`;
  modal(`<h3>${ICON[it.k] || '📦'} ${esc(it.name)}</h3><div id="pm-cv"></div><p style="margin:4px 0;font-size:12px;color:var(--muted)">↔ Barmoq bilan aylantiring</p><div class="price" style="color:var(--gold);font-weight:900;font-size:18px">🪙 ${it.price ? fmt(it.price) : 'Bepul'}</div>${info}<div class="btns" style="margin-top:10px"><button class="btn ghost" id="pm-x">Yopish</button>${act}</div>`, m => {
    m.querySelector('#pm-cv').append(pvInit().cv); draw();
    m.querySelector('#pm-x').onclick = closeModal;
    m.querySelectorAll('#pm-col [data-c]').forEach(x => x.onclick = () => { col = x.dataset.c; m.querySelectorAll('#pm-col .sw').forEach(y => y.classList.toggle('sel', y === x)); draw(); });
    m.querySelectorAll('#pm-n [data-n]').forEach(x => x.onclick = () => { n = +x.dataset.n; m.querySelectorAll('#pm-n button').forEach(y => y.classList.toggle('sel', y === x)); m.querySelector('#pm-buy').innerHTML = `Sotib olish · 🪙${fmt(it.price * n)}`; });
    m.querySelector('#pm-go')?.addEventListener('click', () => { closeModal(); openPanel('home'); });
    m.querySelector('#pm-buy')?.addEventListener('click', () => {
      if (it.kind === 'vehicle') send({ t: 'buy_vehicle', item: it.k, color: col });
      else send({ t: 'buy', kind: it.kind, item: it.k, n });
      haptic('medium'); closeModal();
    });
  });
}
const EXTRA_PANELS = {
  market: {
    title: () => '🛒 Mars Market',
    html: sec => {
      sec = sec || S.mktSec || 'mebel'; S.mktSec = sec;
      const list = marketItems(sec);
      return `<div style="display:flex;gap:8px;margin-bottom:8px"><button class="btn small" id="m-bozor" style="flex:1">🤝 O‘yinchilar bozori</button><button class="btn small" id="m-shops">🏪 Do‘konlar</button><button class="btn small ghost" id="m-bank">🏦 Bank</button></div><div class="mtabs" id="m-tabs">${SECTIONS.map(([k, ic, nm], i) => `<button class="chip ${k === sec ? 'sel' : ''}" data-sec="${k}">${i + 1}. ${ic} ${esc(nm)}</button>`).join('')}</div>
      <div class="grid">${list.map((it, i) => `<button class="card pcard ${it.own ? 'owned' : ''}" data-pi="${i}"><div class="ic">${ICON[it.k] || '📦'}</div><h3>${esc(it.name)}</h3><p>${it.own ? '✓ Sizda bor' : esc(it.note || '')}</p><div class="price">${lockLv(it) ? `<span class="chip">🔒 ${lockLv(it)}-daraja</span>` : `🪙 ${it.price ? fmt(it.price) : 'Bepul'}`}</div></button>`).join('')}</div>
      <p></p><div class="note">Mahsulotni bosing — 3D ko‘rinishda aylantirib ko‘rasiz va sotib olasiz.${sec === 'bog' ? ' Hosilni Ferma bozori yoki shu yerda sotasiz.' : ''}</div>${sec === 'bog' ? '<p></p><button class="btn small" id="m-farm">🌾 Fermam</button> <button class="btn small ghost" id="m-sell">🧺 Hosilni sotish</button>' : ''}`;
    },
    bind: (b, sec) => {
      const list = marketItems(S.mktSec);
      b.querySelectorAll('[data-sec]').forEach(x => x.onclick = () => openPanel('market', x.dataset.sec));
      b.querySelector('#m-shops')?.addEventListener('click', () => openPanel('shops'));
      b.querySelectorAll('[data-pi]').forEach(x => x.onclick = () => productModal(list[+x.dataset.pi]));
      b.querySelector('#m-farm')?.addEventListener('click', () => openPanel('farm'));
      b.querySelector('#m-bozor').onclick = () => openPanel('bozor');
      b.querySelector('#m-bank').onclick = () => openPanel('bank');
      b.querySelector('#m-sell')?.addEventListener('click', () => send({ t: 'farm_sell' }));
      const sel = b.querySelector('#m-tabs .sel'); if (sel) b.querySelector('#m-tabs').scrollLeft = sel.offsetLeft - 20;
    },
  },
  garage: {
    title: () => '🚗 Garajim',
    html: () => {
      const c = C(), P = c.places.service, near = Math.hypot(S.pos.x - P.x, S.pos.z - P.z) < 22, mlv = jobLevel(S.me.jobs?.mechanic || 0);
      let h = `<div class="note">${near ? '🔧 Siz <b>Avto servis</b>dasiz — tuning qilish mumkin.' : '🔧 Tuning Biznes tumanidagi <b>Avto servis</b>da qilinadi.'} Bo‘yash: 🪙${c.repaint} (istalgan joyda).</div>`;
      if (!S.me.veh.length) h += `<p></p><div class="note">Garajingiz bo‘sh.</div>`;
      for (const k of S.me.veh) {
        const V = c.vehicles[k], tl = S.me.vtune?.[k] || 0, col = S.me.vcol?.[k] || c.vcolors[0];
        const cost = Math.round(V.price * c.tune.k * (tl + 1) * (1 - 0.03 * (mlv - 1)));
        h += `<div class="card" style="margin-top:10px"><h3>${ICON[k]} ${esc(V.name)} ${S.veh === k ? '<span class="chip ok">Minilgan</span>' : ''}</h3>
          ${bar('Tezlik', +(V.speed * (1 + c.tune.speed * tl)).toFixed(1), 36)}${bar('Tezlanish', +(V.acc * (1 + c.tune.acc * tl)).toFixed(1), 23)}${bar('Boshqaruv', V.handle, 10)}
          <p>⚙️ Tuning: <b>${tl}/${c.tune.max}</b> · 👥 ${V.seats + 1} o‘rin</p>
          <div class="swatches">${c.vcolors.map(x => `<button class="sw ${x === col ? 'sel' : ''}" data-vc="${k}" data-c="${x}" style="background:${x}"></button>`).join('')}</div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:6px"><button class="btn small" data-ride="${k}">${S.veh === k ? '🚶 Tushish' : '🚗 Minish'}</button>${tl < c.tune.max ? (near ? priceBtn(`⚙️ Tuning ${tl + 1}`, cost, `data-tune="${k}"`) : '') : '<span class="chip">⚙️ Maksimal</span>'}</div></div>`;
      }
      h += `<p></p><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn small" id="g-buy">🛒 Avtomobillar</button><button class="btn small ghost" id="g-moto">🏍️ Mototsikllar</button>${near ? '' : '<button class="btn small ghost" id="g-svc">🔧 Avto servisga borish</button>'}</div>`;
      return h;
    },
    bind: b => {
      b.querySelectorAll('[data-vc]').forEach(x => x.onclick = () => { if ((S.me.vcol?.[x.dataset.vc]) === x.dataset.c) return; modal(`<h3>🎨 Bo‘yash</h3><p>Mashinani shu rangga bo‘yash — 🪙${C().repaint}.</p><div class="btns"><button class="btn ghost" id="vc-no">Yo‘q</button><button class="btn" id="vc-ok" style="background:${x.dataset.c}">Bo‘yash</button></div>`, c => { c.querySelector('#vc-no').onclick = closeModal; c.querySelector('#vc-ok').onclick = () => { send({ t: 'veh_color', item: x.dataset.vc, color: x.dataset.c }); closeModal(); }; }); });
      b.querySelectorAll('[data-ride]').forEach(x => x.onclick = () => { if (S.room) return toast('Avval uydan chiqing', false); setVeh(S.veh === x.dataset.ride ? null : x.dataset.ride); closePanel(); });
      b.querySelectorAll('[data-tune]').forEach(x => x.onclick = () => send({ t: 'veh_tune', item: x.dataset.tune }));
      b.querySelector('#g-buy').onclick = () => openPanel('market', 'avto');
      b.querySelector('#g-moto').onclick = () => openPanel('market', 'moto');
      b.querySelector('#g-svc')?.addEventListener('click', () => goTo('place:service'));
    },
  },
  jobs: {
    title: () => '💼 Kasblar va ishlar',
    html: () => {
      const c = C(), j = S.me.job, L = c.job_lv;
      let h = j ? `<div class="card sel"><h3>${c.jobs[j.k].icon} Joriy ish: ${esc(c.jobs[j.k].name)}</h3><p>${esc(j.act)} — ${esc(j.label)}${j.n > 1 ? ` · ${j.i + 1}/${j.n}-qadam` : ''} · mukofot <b style="color:var(--gold)">+${j.reward}</b></p><div style="display:flex;gap:8px"><button class="btn small" id="j-go">📍 Manzil</button><button class="btn small ghost" id="j-x">Bekor qilish</button></div></div>` : `<div class="note">Kasb tanlang: har bir ish tanga va tajriba beradi. Daraja oshgani sari mukofot <b>+10%</b> ga ko‘payadi.</div>`;
      h += `<div class="grid" style="margin-top:10px">`;
      for (const [k, J] of Object.entries(c.jobs)) {
        const xp = S.me.jobs?.[k] || 0, lv = jobLevel(xp), cur = L[lv - 1] || 0, nx = L[lv];
        const pct = nx ? Math.round((xp - cur) / (nx - cur) * 100) : 100;
        h += `<div class="card"><div class="ic">${J.icon}</div><h3>${esc(J.name)}</h3><p>${esc(J.about)}</p><p>⭐ ${lv}-daraja ${nx ? `· ${xp}/${nx}` : '· maksimal'}</p><div class="xpbar"><b style="width:${pct}%"></b></div>${k === 'farmer' ? '<button class="btn small" id="j-farm">🌾 Fermaga</button>' : j ? '' : `<button class="btn small" data-job="${k}">Ishni olish</button>`}</div>`;
      }
      h += `<div class="card"><div class="ic">💎</div><h3>Kristall qazish</h3><p>Kon hududida kristallar bor. Har biri +${c.mine_reward}.</p><button class="btn small" id="go-mine">Konga borish</button></div>
        <div class="card"><div class="ic">🎁</div><h3>Kunlik bonus</h3><p>Har kuni +${c.daily}. Uylaringiz darajasi bonusni oshiradi.</p><button class="btn small gold" id="daily" ${S.me.daily ? '' : 'disabled'}>${S.me.daily ? 'Olish' : 'Ertaga'}</button></div></div>`;
      return h;
    },
    bind: b => {
      b.querySelectorAll('[data-job]').forEach(x => x.onclick = () => { send({ t: 'job_take', k: x.dataset.job }); closePanel(); });
      b.querySelector('#j-x')?.addEventListener('click', () => send({ t: 'job_cancel' }));
      b.querySelector('#j-go')?.addEventListener('click', () => { const j = S.me.job; if (!j) return; const P = Object.entries(C().places).find(([, v]) => Math.hypot(v.x - j.x, v.z - j.z) < 3); if (P) goTo('place:' + P[0]); else closePanel(); });
      b.querySelector('#j-farm')?.addEventListener('click', () => openPanel('farm'));
      b.querySelector('#go-mine')?.addEventListener('click', () => { let best = null, bd = 1e9; for (const n of S.nodes.list) { if (!n) continue; const d = Math.hypot(n.x, n.z); if (d < bd && n.ready <= Date.now() / 1000 + S.skew) { bd = d; best = n; } } goTo('node:' + (best ? best.id : 0)); });
      b.querySelector('#daily')?.addEventListener('click', () => send({ t: 'daily' }));
    },
  },
  farm: {
    title: () => '🌾 Mars fermasi',
    html: () => {
      const c = C(), f = S.me.farm || { beds: [], n: 2, seeds: {}, crops: {}, tech: 0 }, now = Date.now() + S.skew * 1000;
      const near = (c.greenhouses || []).some(([x, z]) => Math.hypot(x - S.pos.x, z - S.pos.z) < 13) || nearOwnGh(S.pos.x, S.pos.z);
      const B = c.places.bazaar, mk = S.shops.find(s => s.key === 'furniture');
      const atMarket = Math.hypot(B.x - S.pos.x, B.z - S.pos.z) < 16 || (mk && Math.hypot(mk.x - S.pos.x, mk.z - S.pos.z) < 14);
      const T = c.farm.tech, cut = T[f.tech || 0].cut, seeds = Object.entries(f.seeds || {}).filter(([, n]) => n > 0);
      let h = `<div class="note">🌱 Urug‘ oling → eking → 💧 sug‘oring → kuting → 🧺 yig‘ing → bozorda soting. Har kuni qaytib keling — hosil sizni kutadi!</div>`;
      if (!near) h += `<p></p><div class="note">📍 Ekish va sug‘orish uchun <b>issiqxona</b> yonida bo‘ling: Yashil vodiydagi umumiy issiqxonalar yoki hovlingizdagi 🌿 issiqxona. <button class="btn small" id="f-go">🌱 Issiqxonaga borish</button></div>`;
      h += `<div class="sec">Ekin joylari (${f.n}) · ${esc(T[f.tech || 0].name)}</div><div class="grid">`;
      for (let i = 0; i < Math.max(f.n, (f.beds || []).length); i++) {
        const b = f.beds?.[i], sd = b && c.seeds[b.s];
        let body;
        if (i >= f.n && !b) continue;
        if (!b) body = seeds.length ? `<p>Bo‘sh</p><div class="swatches">${seeds.map(([k, n]) => `<button class="chip" data-plant="${i}" data-seed="${k}" ${near ? '' : 'disabled'}>${ICON[k]} ×${n}</button>`).join('')}</div>` : '<p>Bo‘sh · urug‘ oling ⬇️</p>';
        else if (!b.w) body = `<p>${ICON[b.s]} ${esc(sd.name)} ekilgan</p><button class="btn small" data-water="${i}" ${near ? '' : 'disabled'}>💧 Sug‘orish</button>`;
        else { const ms = sd.min * 60000 * (1 - cut), left = b.w + ms - now; body = left > 0 ? `<p>${ICON[b.s]} ${esc(sd.name)} o‘smoqda</p><div class="xpbar"><b style="width:${Math.round((1 - left / ms) * 100)}%"></b></div><p>⏱ ${left > 60000 ? Math.ceil(left / 60000) + ' daq' : Math.ceil(left / 1000) + ' s'}</p>` : `<p>${ICON[b.s]} ${esc(sd.name)} pishdi!</p><button class="btn small gold" data-harv="${i}" ${near ? '' : 'disabled'}>🧺 Yig‘ish</button>`; }
        h += `<div class="card bed ${b && b.w && b.w + sd.min * 60000 * (1 - cut) <= now ? 'owned' : ''}"><h3>🪴 ${i + 1}-joy</h3>${body}</div>`;
      }
      h += `</div>`;
      if (f.n < c.farm.base + c.farm.per_gh * c.farm.max_gh) h += `<p></p><div class="note">➕ Hovlingizga <b>🌿 Issiqxona</b> qo‘ysangiz, yana ${c.farm.per_gh} ta ekin joyi ochiladi (ko‘pi bilan ${c.farm.max_gh} ta).</div>`;
      const crops = Object.entries(f.crops || {}).filter(([, n]) => n > 0), mult = 1 + 0.05 * (jobLevel(S.me.jobs?.farmer || 0) - 1);
      h += `<div class="sec">🧺 Hosil</div>${crops.length ? `<div class="swatches">${crops.map(([k, n]) => `<span class="chip">${ICON[k]} ${esc(c.seeds[k].name)} ×${n}</span>`).join('')}</div><p></p>${atMarket ? `<button class="btn" id="f-sell">🧺 Hammasini sotish · 🪙${fmt(crops.reduce((s2, [k, n]) => s2 + Math.round(c.seeds[k].sell * n * mult), 0))}</button>` : '<button class="btn small ghost" id="f-baz">🧺 Ferma bozoriga borish</button>'}` : '<div class="note">Hali hosil yo‘q.</div>'}`;
      h += `<div class="sec">🌱 Urug‘lar</div><div class="grid">${Object.entries(c.seeds).map(([k, v]) => `<div class="card"><div class="ic">${ICON[k]}</div><h3>${esc(v.name)}</h3><p>⏱ ${Math.max(1, Math.round(v.min * (1 - cut)))} daq · 🧺 ${v.sell} · sizda ${f.seeds?.[k] || 0}</p><div style="display:flex;gap:6px">${priceBtn('×1', v.price, `data-seedb="${k}" data-n="1"`)}${priceBtn('×5', v.price * 5, `data-seedb="${k}" data-n="5"`)}</div></div>`).join('')}</div>`;
      const nx = T[(f.tech || 0) + 1];
      h += `<div class="sec">🔬 Mars issiqxona texnologiyasi</div><div class="note">Hozir: <b>${esc(T[f.tech || 0].name)}</b>${cut ? ` (−${Math.round(cut * 100)}% vaqt)` : ''}${(f.tech || 0) >= 2 ? ' · +1 hosil' : ''}</div>${nx ? `<p></p>${priceBtn(`⬆️ ${nx.name} (−${Math.round(nx.cut * 100)}% vaqt${(f.tech || 0) + 1 >= 2 ? ', +1 hosil' : ''})`, nx.price, 'id="f-tech"')}` : ''}`;
      return h;
    },
    bind: b => {
      b.querySelector('#f-go')?.addEventListener('click', () => { const own = S.me.plots.map(id => S.plots.map.get(id)?.data).find(p => p && (p.yard || []).some(y => y[0] === 'greenhouse')); goTo(own ? 'plot:' + own.id : 'gh:0'); });
      b.querySelectorAll('[data-plant]').forEach(x => x.onclick = () => send({ t: 'farm_plant', bed: +x.dataset.plant, seed: x.dataset.seed }));
      b.querySelectorAll('[data-water]').forEach(x => x.onclick = () => { send({ t: 'farm_water', bed: +x.dataset.water }); haptic(); });
      b.querySelectorAll('[data-harv]').forEach(x => x.onclick = () => { send({ t: 'farm_harvest', bed: +x.dataset.harv }); haptic('medium'); });
      b.querySelectorAll('[data-seedb]').forEach(x => x.onclick = () => send({ t: 'buy', kind: 'seed', item: x.dataset.seedb, n: +x.dataset.n }));
      b.querySelector('#f-sell')?.addEventListener('click', () => send({ t: 'farm_sell' }));
      b.querySelector('#f-baz')?.addEventListener('click', () => goTo('place:bazaar'));
      b.querySelector('#f-tech')?.addEventListener('click', () => send({ t: 'farm_tech' }));
    },
  },
  invite: {
    title: () => '📨 Uyga taklif',
    html: () => {
      const R0 = S.room; if (!R0?.mine) return '<div class="note">Taklif qilish uchun o‘z uyingizda bo‘ling.</div>';
      const inHouse = new Set(R0.others.keys()), list = [...S.players.values()].filter(p => !inHouse.has(p.info.id));
      const fr = new Set(S.me.friends.map(f => f.id));
      list.sort((a, b) => fr.has(b.info.id) - fr.has(a.info.id));
      return `<div class="note">Mehmon uyingizni ko‘radi, xonalarni aylanadi, hovlida yuradi va siz bilan 🏠 Uy chatida gaplashadi.</div>
      <div class="sec">Kim kira oladi</div>${accSeg('id="inv-acc"', R0.access)}
      <div class="sec">Onlayn o‘yinchilar</div>${list.length ? list.map(p => `<div class="row"><span class="dot on"></span><div class="grow"><b>${esc(p.info.name)}</b><small>${fr.has(p.info.id) ? '👥 Do‘stingiz' : 'Marslik'}</small></div><button class="btn small" data-inv="${p.info.id}">Taklif</button></div>`).join('') : '<div class="note">Hozir boshqa o‘yinchi yo‘q.</div>'}
      ${R0.others.size ? `<div class="sec">Uyingizda (${R0.others.size})</div>${[...R0.others.keys()].map(id => `<div class="row"><span class="dot on"></span><div class="grow"><b>${esc(S.players.get(id)?.info.name || 'Mehmon')}</b></div></div>`).join('')}` : ''}
      <p></p><button class="btn ghost" id="inv-share" style="width:100%">📤 Telegram orqali do‘stni chaqirish</button>`;
    },
    bind: b => {
      b.querySelectorAll('#inv-acc [data-acc]').forEach(x => x.onclick = () => { send({ t: 'house_access', plot: S.room.plot, access: x.dataset.acc }); S.room.access = x.dataset.acc; openPanel('invite', null, true); });
      b.querySelectorAll('[data-inv]').forEach(x => x.onclick = () => { send({ t: 'house_invite', plot: S.room.plot, to: x.dataset.inv }); x.disabled = true; x.textContent = '✓ Yuborildi'; });
      b.querySelector('#inv-share')?.addEventListener('click', shareInvite);
    },
  },
};
// --- interyer dizayner buyurtmasi
const MOODS = [['calm', ['#7f9fc0', '#cfd8e0', '#5d6b7a'], 'Ko‘k-kulrang'], ['warm', ['#e8a060', '#8a5a3c', '#f0d8b0'], 'Olovrang-jigarrang'], ['fresh', ['#6fae5f', '#f2efe9', '#a6d88a'], 'Yashil-oq'], ['lux', ['#f0c46b', '#1b1b22', '#c9a46a'], 'Oltin-qora']];
function openDesigner() {
  const q = S.me.job?.quiz; if (!q) return;
  const c = C(), rm = c.rooms.find(r => r.k === q.room), pick = new Set(); let mood = null;
  const render = m => {
    m.querySelector('#dz-items').innerHTML = q.items.map(k => `<button class="chip ${pick.has(k) ? 'sel' : ''}" data-dz="${k}">${ICON[k] || ''} ${esc(c.furniture[k].name)}</button>`).join('');
    m.querySelector('#dz-moods').innerHTML = MOODS.map(([k, cols, nm]) => `<button class="mood ${mood === k ? 'sel' : ''}" data-mood="${k}">${cols.map(x => `<i style="background:${x}"></i>`).join('')}<span>${nm}</span></button>`).join('');
    m.querySelector('#dz-n').textContent = `${pick.size}/${q.n}`;
    m.querySelectorAll('[data-dz]').forEach(x => x.onclick = () => { const k = x.dataset.dz; if (pick.has(k)) pick.delete(k); else if (pick.size < q.n) pick.add(k); render(m); });
    m.querySelectorAll('[data-mood]').forEach(x => x.onclick = () => { mood = x.dataset.mood; render(m); });
  };
  modal(`<h3>🎨 Dizayn buyurtmasi</h3><p>Mijoz: “<b>${rm.icon} ${esc(rm.name)}</b> uchun <b>${q.n} ta</b> mos buyum tanlang. Kayfiyat — <b>${esc(q.moodName)}</b>.”</p>
    <div class="sec">Buyumlar <span id="dz-n"></span></div><div class="swatches" id="dz-items"></div>
    <div class="sec">Rang palitrasi</div><div id="dz-moods" class="moods"></div>
    <p id="dz-err" hidden style="color:var(--bad);margin:8px 0 0">Mijoz rozi bo‘lmadi — xona turiga mos buyumlar va kayfiyatga mos ranglarni tanlang.</p>
    <div class="btns" style="margin-top:12px"><button class="btn ghost" id="dz-x">Yopish</button><button class="btn" id="dz-ok">✓ Topshirish</button></div>`, m => {
    render(m);
    m.querySelector('#dz-x').onclick = closeModal;
    m.querySelector('#dz-ok').onclick = () => { if (pick.size !== q.n || !mood) return toast(`${q.n} ta buyum va bitta palitra tanlang`, false); m.querySelector('#dz-err').hidden = true; send({ t: 'mv', x: +S.pos.x.toFixed(2), z: +S.pos.z.toFixed(2), ry: S.ry, v: S.veh, a: 0 }); send({ t: 'job_step', ans: { items: [...pick], mood } }); };
  });
}
// --- hovli muharriri (quruvchi rejimining 'yard' turi)
function startYard(id) {
  const p = S.plots.map.get(id)?.data; if (!p || p.owner !== S.me.id) return;
  if (S.room) return toast('Avval uydan chiqing', false);
  closePanel(); setVeh(null);
  S.builder = { mode: 'yard', plot: id, px: p.x, pz: p.z, ghost: null, sel: -1 };
  S.camPitch = 0.95; S.camYaw = 0;
  ['#joy', '#actions', '#minimap', '#where', '#hcard', '#evbar'].forEach(q => $(q).hidden = true);
  renderBuilder();
}
function renderYardBar() {
  const B = S.builder, eb = $('#editbar');
  const p = S.plots.map.get(B.plot)?.data; if (!p || p.owner !== S.me.id) { stopBuilder(); return; }
  eb.hidden = false;
  const X = C().exterior, free = S.me.free || {}, g = B.ghost, n = (p.yard || []).length;
  const owned = Object.entries(X).filter(([k]) => (free[k] || 0) > 0);
  eb.innerHTML = `<div class="eb-head"><span>🌳 <b>Hovli</b> · ${n}/${yardCap(p)} · ${g ? (B.sel >= 0 ? 'joyini o‘zgartiring' : 'joyini tanlang, so‘ng qo‘ying') : 'buyum tanlang yoki qo‘yilganini bosing'}</span><button class="btn small" id="b-exit">✓ Tayyor</button></div>
    <div class="eb-items">${owned.map(([k, v]) => `<button class="chip ${g && B.sel < 0 && g.k === k ? 'sel' : ''}" data-yk="${k}">${ICON[k] || ''} ${esc(v.name)} <small>×${free[k]}</small></button>`).join('')}<button class="chip" id="y-shop">🛒 Ko‘proq</button></div>
    ${g ? `<div class="eb-items bctl"><button class="chip" data-mv="-1,0">◀</button><button class="chip" data-mv="0,1">▲</button><button class="chip" data-mv="0,-1">▼</button><button class="chip" data-mv="1,0">▶</button><button class="chip" data-yr="1">↻ 45°</button></div>
    <div class="eb-items" style="margin-top:6px"><button class="btn small" id="b-ok">${B.sel >= 0 ? '✓ Saqlash' : '✓ Qo‘yish'}</button>${B.sel >= 0 ? '<button class="btn small ghost" id="b-del">🗑 Olib qo‘yish</button>' : ''}<button class="btn small ghost" id="b-cancel">✕ Bekor</button><span class="note" style="padding:6px 8px">${esc(X[g.k]?.name || '')} · x ${g.x} · z ${g.z} · ${g.r * 45}°</span></div>` : `<div class="note" style="margin-top:6px">${owned.length ? 'Hovlini bosing — buyum o‘sha joyga ko‘chadi. Qo‘yilgan buyumni bosib surish, burish yoki olib qo‘yish mumkin.' : 'Hovli buyumlari yo‘q. 🛒 Mars Market → Bog‘ jihozlari bo‘limidan oling.'}</div>`}`;
  eb.querySelector('#b-exit').onclick = stopBuilder;
  eb.querySelector('#y-shop').onclick = () => openPanel('market', 'bog');
  eb.querySelectorAll('[data-yk]').forEach(x => x.onclick = () => { unhidePieces(); const prev = B.ghost; B.sel = -1; B.ghost = { k: x.dataset.yk, x: prev ? prev.x : 0, z: prev ? prev.z : 8, r: prev ? prev.r : 0 }; drawGhost(); renderBuilder(); });
  if (!g) return;
  eb.querySelectorAll('[data-mv]').forEach(x => x.onclick = () => { const [a, b2] = x.dataset.mv.split(',').map(Number); nudge(a, b2); });
  eb.querySelector('[data-yr]').onclick = () => { g.r = (g.r + 1) % 8; drawGhost(); renderBuilder(); };
  eb.querySelector('#b-cancel').onclick = () => { clearGhost(); renderBuilder(); };
  eb.querySelector('#b-del')?.addEventListener('click', () => { send({ t: 'yard_del', plot: B.plot, i: B.sel, k: g.k }); clearGhost(); });
  eb.querySelector('#b-ok').onclick = () => {
    const msg = { plot: B.plot, k: g.k, x: g.x, z: g.z, r: g.r };
    if (B.sel >= 0) { send({ t: 'yard_set', i: B.sel, ...msg }); clearGhost(); }
    else { send({ t: 'yard_add', ...msg }); haptic('medium'); if ((free[g.k] || 0) <= 1) clearGhost(); else { const YB = yardB(p); g.x = Math.max(YB[0], Math.min(YB[1], g.x + 3)); drawGhost(); } renderBuilder(); }
  };
}


// ---------------------------------------------------------------- 16–29: daraja, topshiriq, bozor, bank, qarz, garaj, poyga, tadbirlar
const KIND_CAT = { house: 'houses', vehicle: 'vehicles', furniture: 'furniture', exterior: 'exterior', wear: 'wear' };
function lockLv(it) { const lv = (C()[KIND_CAT[it.kind]] || {})[it.k]?.lv; return lv && !S.me.owner && (S.me.lv?.l || 1) < lv ? lv : 0; }
function lvPill() {
  const el = $('#lvl'); if (!el || !S.me?.lv) return; const L = S.me.lv;
  const ready = (S.me.q?.l || []).some(e => e[1] >= (C().quests[e[0]]?.goal || 1) && !e[2]) || ((S.me.q?.l || []).every(e => e[2]) && !S.me.q?.all);
  el.innerHTML = `⭐ ${L.l}<i style="width:${L.need ? Math.round(L.in / L.need * 100) : 100}%"></i>${ready ? '<em></em>' : ''}`;
}
const titleOf = l => { let t = ''; for (const [a, n] of C().levels) if (l >= a) t = n; return t; };
function accSeg(attr, cur) {
  cur = cur || 'all';
  return `<div class="seg acc4" ${attr}>${[['all', '🔓 Hamma'], ['friends', '👥 Do‘stlar'], ['invite', '📨 Taklif bilan'], ['none', '🔒 Hech kim']].map(([k, l]) => `<button data-acc="${k}" class="${cur === k ? 'sel' : ''}">${l}</button>`).join('')}</div>`;
}
function giftModal(id) {
  const f = S.me.friends.find(x => x.id === id), E = C().econ; if (!f) return toast('Coin faqat do‘stga beriladi', false);
  if (S.me.loan && !S.me.owner) return toast('Bank krediti yopilmaguncha coin berib bo‘lmaydi', false);
  let mode = 'debt';
  modal(`<h3>🪙 ${esc(f.name)}ga coin o‘tkazish</h3><div class="seg" id="gf-m"><button data-m="debt" class="sel">💸 Qarz</button><button data-m="gift">🎁 Sovg‘a</button></div><p id="gf-t" style="font-size:13px">Qarz sifatida yoziladi — do‘stingiz keyin qaytarishi mumkin.</p>
    <div class="seg" id="gf-n">${[50, 100, 300, 500, 1000].map(n => `<button data-n="${n}">${n}</button>`).join('')}</div><p></p>
    <input class="field" id="gf-v" type="number" min="${E.giftMin}" max="${E.giftMax}" placeholder="${E.giftMin}–${E.giftMax} tanga">
    <p style="font-size:12px;color:var(--muted);margin:6px 0 0">Kuniga ko‘pi bilan ${fmt(E.giftDay)} tanga berasiz.</p>
    <div class="btns"><button class="btn ghost" id="gf-x">Bekor</button><button class="btn gold" id="gf-ok">💸 Qarzga berish</button></div>`, c => {
    c.querySelectorAll('#gf-n [data-n]').forEach(x => x.onclick = () => { c.querySelector('#gf-v').value = x.dataset.n; c.querySelectorAll('#gf-n button').forEach(y => y.classList.toggle('sel', y === x)); });
    c.querySelectorAll('#gf-m [data-m]').forEach(x => x.onclick = () => { mode = x.dataset.m; c.querySelectorAll('#gf-m button').forEach(y => y.classList.toggle('sel', y === x)); c.querySelector('#gf-t').textContent = mode === 'gift' ? 'Sovg‘a — qaytarilmaydi, qarz yozilmaydi.' : 'Qarz sifatida yoziladi — do‘stingiz keyin qaytarishi mumkin.'; c.querySelector('#gf-ok').textContent = mode === 'gift' ? '🎁 Sovg‘a qilish' : '💸 Qarzga berish'; });
    c.querySelector('#gf-x').onclick = closeModal;
    c.querySelector('#gf-ok').onclick = () => { const n = Math.floor(+c.querySelector('#gf-v').value); if (!(n >= E.giftMin && n <= E.giftMax)) return toast(`${E.giftMin}–${E.giftMax} oralig‘ida yozing`, false); send({ t: 'gift', to: id, n, mode }); haptic('medium'); closeModal(); };
  });
}
function debtModal(id) {
  const o = S.me.owe?.[id]; if (!o) return; const [n, name] = o;
  modal(`<h3>💸 Qarzni to‘lash</h3><p><b>${esc(name)}</b>dan qarzingiz: <b style="color:var(--gold)">${fmt(n)} tanga</b>. Qaytarish ixtiyoriy — xohlagancha to‘lang.</p>
    <div class="seg" id="db-n">${[...new Set([Math.min(n, 50), Math.min(n, Math.ceil(n / 2)), n])].filter(v => v > 0).map(v => `<button data-n="${v}">${v === n ? 'Hammasi · ' + fmt(v) : fmt(v)}</button>`).join('')}</div><p></p>
    <input class="field" id="db-v" type="number" min="1" max="${n}" value="${n}">
    <div class="btns"><button class="btn ghost" id="db-x">Keyin</button><button class="btn gold" id="db-ok">💸 To‘lash</button></div>`, c => {
    c.querySelectorAll('#db-n [data-n]').forEach(x => x.onclick = () => { c.querySelector('#db-v').value = x.dataset.n; });
    c.querySelector('#db-x').onclick = closeModal;
    c.querySelector('#db-ok').onclick = () => { const v = Math.floor(+c.querySelector('#db-v').value); if (!(v >= 1)) return toast('Miqdor yozing', false); if (!coinsOk(v)) return toast('Tanga yetmaydi', false); send({ t: 'debt_pay', to: id, n: v }); haptic('medium'); closeModal(); };
  });
}
// --- xazina sandiqlari
S.chests = new Map();
function setChests(list) {
  const keep = new Set(list.map(q => q[0]));
  for (const [id, ch] of S.chests) if (!keep.has(id)) { scene.remove(ch.g); S.chests.delete(id); }
  for (const [id, x, z] of list) if (!S.chests.has(id)) { const g = chest(); g.position.set(x, heightAt(x, z), z); scene.add(g); S.chests.set(id, { id, x, z, g }); }
}
// --- bayram bezaklari, kun/tun, bo'ron
const LEDGER_WHY = { daily: '🎁 Kunlik bonus', mine: '💎 Kristall', job: '💼 Ish', farm: '🌾 Hosil', race: '🏁 Poyga', lap: '🏁 Davra', explore: '🧭 Kashfiyot', loan_take: '🏦 Kredit olindi', loan_pay: '🏦 Kredit to‘landi', loan_cut: '🏦 Kreditga ushlab qolindi', gift: '🎁 Do‘stga berildi', gift_in: '🎁 Do‘stdan', debt_pay: '💸 Qarz qaytarildi', debt_in: '💸 Qarz qaytdi', sale: '🤝 Sotuv', lst_buy: '🤝 Bozordan xarid', buy: '🛒 Xarid', buy_plot: '🏷️ Yer', build: '🏗️ Qurilish', upgrade: '⬆️ Uy darajasi', quest: '📋 Topshiriq', event: '🎉 Tadbir', prize: '🏆 Mukofot', treasure: '💎 Xazina', garage_expand: '🅿️ Garaj', veh_repair: '🔧 Ta’mir', veh_decal: '🎨 Dizayn', buy_vehicle: '🚗 Transport', work: '💼 Daromad' };
function festive(t, dt) {
  const st = Date.now() / 1000 + S.skew, storm = stormLevel(st);
  atmos(W, scene, renderer, st, storm);
  if (storm > 0.05 && !S.stormSaid) { S.stormSaid = true; toast('🌪️ Chang bo‘roni boshlandi! Ko‘rish masofasi qisqardi.'); }
  if (storm === 0) S.stormSaid = false;
  W.dust.rotation.y = t * (0.02 + storm * 0.5);
  for (const ch of S.chests.values()) { const gm = ch.g.userData.gem; gm.rotation.y = t * 2; gm.position.y = 1.6 + Math.sin(t * 3 + ch.id) * 0.2; }
}
// --- guruh poygasi holati
function rsBar() {
  const el = $('#rsbar'), R = S.rs; if (!R) { el.hidden = true; return; }
  const now = Date.now() + S.skew * 1000, me = R.ps.find(q => q[0] === S.me.id);
  let h = `🏁 <b>${R.mode === 'friends' ? 'Do‘stlar poygasi' : 'Guruh poygasi'}</b>${R.champ ? ' · 🏆 chempionat' : ''}${R.x2 ? ' · ×2' : ''} · ${R.ps.length}/${C().race2.max} `;
  if (R.st === 'lobby') h += R.goAt ? `· start <b>${Math.max(0, Math.ceil((R.goAt - now) / 1000))}</b> s` : R.mode === 'friends' ? (R.host === S.me.id ? `<button class="btn small gold" id="rs-go">▶️ Boshlash</button>` : '· boshlovchini kuting') : '· yana 1 kishi kerak';
  else if (R.st === 'count') h += `· <b style="font-size:18px">${Math.max(1, Math.ceil((R.t - now) / 1000))}</b>`;
  else if (R.st === 'run') h += `· davra ${Math.min(R.laps, (me?.[2] || 0) + 1)}/${R.laps} · marra: ${R.fin.length}`;
  if (R.st !== 'run') h += ` <button class="btn small ghost" id="rs-x">✕</button>`;
  el.innerHTML = h; el.hidden = false;
  el.querySelector('#rs-go')?.addEventListener('click', () => send({ t: 'race_go' }));
  el.querySelector('#rs-x')?.addEventListener('click', () => send({ t: 'race_leave' }));
}
setInterval(() => { if (S.rs && S.rs.st !== 'run') rsBar(); }, 500);
function raceResult(r) {
  haptic('heavy'); const i = r.fin.findIndex(f => f.id === S.me.id); if (i === 0) fxBurst();
  modal(`<h3>🏁 Poyga natijasi</h3>${i >= 0 ? `<p style="font-size:16px">Siz <b style="color:var(--gold)">${i + 1}-o‘rin</b>dasiz!</p>` : '<p>Marraga yetib bormadingiz — keyingi safar omad!</p>'}
    ${r.fin.map((f, j) => `<div class="row"><b style="width:26px">${['🥇', '🥈', '🥉'][j] || j + 1 + '.'}</b><div class="grow"><b>${esc(f.name)}</b><small>${(f.ms / 1000).toFixed(2)} s${f.pts ? ` · +${f.pts} ochko` : ''}</small></div><b style="color:var(--gold)">+${f.coins}</b></div>`).join('') || '<div class="note">Hech kim marraga yetmadi.</div>'}
    ${r.champ ? '<p style="font-size:12px;color:var(--muted)">🏆 Dam olish kunlari maxsus chempionati ochkolari hisoblandi.</p>' : ''}<div class="btns"><button class="btn ghost" id="rr-top">Reyting</button><button class="btn" id="rr-ok">Yaxshi</button></div>`, c => { c.querySelector('#rr-ok').onclick = closeModal; c.querySelector('#rr-top').onclick = () => { closeModal(); S.raceTab = 'week'; openPanel('race'); }; });
}
const hpBar = hp => `<div class="xpbar hp ${hp < 30 ? 'low' : ''}"><b style="width:${hp}%"></b></div>`;
const PANELS16 = {
  prog: {
    title: () => '📋 Daraja va topshiriqlar',
    html: () => {
      const c = C(), L = S.me.lv, q = S.me.q || { l: [] }, nextT = c.levels.find(([a]) => a > L.l);
      let h = `<div class="card sel"><h3>⭐ ${L.l}-daraja · ${esc(titleOf(L.l))}</h3><div class="xpbar"><b style="width:${L.need ? Math.round(L.in / L.need * 100) : 100}%"></b></div><p>${L.need ? `${L.in}/${L.need} XP` : 'Maksimal daraja!'}${nextT ? ` · ${nextT[0]}-darajada: <b>${esc(nextT[1])}</b>` : ''}</p>
        <p style="font-size:12px;color:var(--muted)">XP: uy qurish, topshiriqlar, poyga, yangi joylarni kashf qilish, ishlar va tadbirlar.</p></div>`;
      h += `<div class="sec">📋 Bugungi topshiriqlar</div>`;
      for (const [k, pr, cl] of q.l) { const Q = c.quests[k]; if (!Q) continue; const done = pr >= Q.goal;
        h += `<div class="row"><div class="grow"><b style="font-weight:700">${esc(Q.name)}</b><small>${Math.min(pr, Q.goal)}/${Q.goal} · 🪙${Q.coins} · ${Q.xp} XP</small><div class="xpbar"><b style="width:${Math.round(Math.min(1, pr / Q.goal) * 100)}%"></b></div></div>${cl ? '<span class="chip ok">✓ Olindi</span>' : done ? `<button class="btn small gold" data-qc="${k}">Olish</button>` : ''}</div>`; }
      const allDone = q.l.length && q.l.every(e => e[2]);
      h += `<p></p><button class="btn ${allDone && !q.all ? 'gold' : 'ghost'}" id="q-all" style="width:100%" ${allDone && !q.all ? '' : 'disabled'}>${q.all ? '✓ Bugungi katta mukofot olindi' : `🎉 Hammasini bajaring: +${c.q_all.coins} 🪙 · ${c.q_all.xp} XP`}</button><p style="font-size:12px;color:var(--muted)">Yangi topshiriqlar har kuni (Toshkent vaqti) beriladi.</p>`;
      const seen = new Set(S.me.seen || []);
      h += `<div class="sec">🧭 Kashfiyot · ${seen.size}/${c.pois.length}</div><div class="swatches">${c.pois.map(([k, n]) => `<span class="chip ${seen.has(k) ? 'ok' : ''}">${seen.has(k) ? '✓' : '?'} ${esc(seen.has(k) ? n : n)}</span>`).join('')}</div><p style="font-size:12px;color:var(--muted)">Har bir yangi joy: +10 tanga · +25 XP.</p>`;
      const un = []; for (const g of ['houses', 'vehicles', 'furniture', 'exterior', 'wear']) for (const [k, it] of Object.entries(c[g])) if (it.lv > L.l) un.push([it.lv, (ICON[k] || '') + ' ' + it.name]);
      if ((c.districts?.lux?.lv || 0) > L.l) un.push([c.districts.lux.lv, '💎 Hashamat tumani (maxsus hudud)']);
      un.sort((a, b) => a[0] - b[0]);
      if (un.length) h += `<div class="sec">🔓 Keyingi darajalarda ochiladi</div>${un.slice(0, 10).map(([l, n]) => `<div class="row"><b style="width:44px;color:var(--gold)">${l}</b><div class="grow">${esc(n)}</div></div>`).join('')}`;
      h += `<div class="sec">🏅 Unvonlar</div><div class="swatches">${c.levels.map(([a, n]) => `<span class="chip ${L.l >= a ? 'ok' : ''}">${a} · ${esc(n)}</span>`).join('')}</div>`;
      const E = c.econ; h += `<p></p><div class="note">💼 Bugungi ish daromadi: <b>${fmt(S.me.earned || 0)}</b> / ${fmt(E.cap)} (kunlik limit — iqtisod muvozanati uchun).${S.me.hold ? ` <br>⏸️ Shubhali tez daromad sababli yana <b>${S.me.hold} daqiqa</b> daromad to‘xtatilgan.` : ''}</div>`;
      return h;
    },
    bind: b => {
      b.querySelectorAll('[data-qc]').forEach(x => x.onclick = () => { send({ t: 'q_claim', k: x.dataset.qc }); haptic('medium'); });
      b.querySelector('#q-all')?.addEventListener('click', () => { send({ t: 'q_all' }); fxBurst(); });
    },
  },
  bank: {
    title: () => '🏦 One Bank',
    html: () => {
      const c = C(), E = c.econ, B = c.places.bank, near = Math.hypot(S.pos.x - B.x, S.pos.z - B.z) < 30, Ln = S.me.loan;
      let h = `<div class="note">🏙️ One Bank — Biznes tumanidagi eng baland osmono‘par. Hozir sizga kredit: <b>${E.loanMin}${S.me.loanMax > E.loanMin ? '–' + fmt(S.me.loanMax) : ''}</b> tanga (har darajada limit oshadi, eng ko‘pi ${fmt(E.loanMax)}). Kredit yopilguncha <b>har bir yangi daromadingizning ${Math.round(E.loanCut * 100)}%</b> avtomatik bankka o‘tadi.</div>`;
      if (S.me.owner) h += `<p></p><div class="note">👑 Sizda tangalar cheksiz — kredit kerak emas.</div>`;
      else if (!Ln && (S.me.loanN || 0) >= (S.me.loanLim || 2)) h += `<p></p><div class="note">🏦 Bank har bir o‘yinchiga <b>${S.me.loanLim || 2} marta</b> kredit beradi. Siz ikkalasidan ham foydalanib bo‘lgansiz.</div>`;
      else if (Ln) h += `<div class="card sel" style="margin-top:10px"><h3>💳 Joriy kredit · ${S.me.loanN || 1}/${S.me.loanLim || 2}</h3><p>Olingan: <b>${fmt(Ln.amt)}</b> · Qoldi: <b style="color:var(--gold)">${fmt(Ln.left)}</b></p><div class="xpbar"><b style="width:${Math.round((1 - Ln.left / Ln.amt) * 100)}%"></b></div>
        <p style="font-size:12px;color:var(--muted)">Ishlab topganingizning yarmi o‘zi to‘lanadi. Xohlasangiz hozir ham to‘lashingiz mumkin:</p>
        <div style="display:flex;gap:8px;flex-wrap:wrap">${[100, 500].filter(n => n < Ln.left).map(n => priceBtn(`To‘lash ${n}`, n, `data-lp="${n}"`)).join('')}${priceBtn('To‘liq yopish', Ln.left, `data-lp="${Ln.left}"`)}</div></div>`;
      else if (!near) h += `<p></p><button class="btn" id="bk-go" style="width:100%">🏦 Bankka borish</button><p style="font-size:12px;color:var(--muted)">Kredit faqat bank binosi ichida beriladi.</p>`;
      else { const opts = []; for (let n = E.loanMin; n <= S.me.loanMax; n += 250) opts.push(n); if (opts[opts.length - 1] !== S.me.loanMax) opts.push(S.me.loanMax);
        S.loanN = opts.includes(S.loanN) ? S.loanN : opts[0];
        h += `<div class="sec">💰 Kredit olish · ${(S.me.loanN || 0) + 1}/${S.me.loanLim || 2}-marta</div><p style="font-size:12px;color:var(--muted);margin:0 0 6px">Har bir o‘yinchiga 2 marta: birinchisini to‘liq yopsangiz, yana bir marta olasiz.</p><div class="seg wrap" id="bk-n">${opts.map(n => `<button data-n="${n}" class="${S.loanN === n ? 'sel' : ''}">${fmt(n)}</button>`).join('')}</div><p></p><button class="btn gold" id="bk-take" style="width:100%">🏦 ${fmt(S.loanN)} tanga kredit olish</button>`; }
      const ow = Object.entries(S.me.owe || {}), le = Object.entries(S.me.lent || {});
      h += `<div class="sec">💸 Do‘stlardan qarzlarim</div>${ow.length ? ow.map(([id, [n, name]]) => `<div class="row"><div class="grow"><b>${esc(name)}</b><small>${fmt(n)} tanga</small></div><button class="btn small gold" data-debt="${id}">To‘lash</button></div>`).join('') : '<div class="note">Qarzingiz yo‘q.</div>'}`;
      if (le.length) h += `<div class="sec">🤝 Menga qarzdorlar</div>${le.map(([id, [n, name]]) => `<div class="row"><div class="grow"><b>${esc(name)}</b></div><b style="color:var(--gold)">${fmt(n)}</b></div>`).join('')}`;
      h += `<div class="sec">📜 Tanga harakati tarixi</div>`;
      if (!S.ledger) h += `<button class="btn small ghost" id="bk-led">Ko‘rsatish</button>`;
      else h += S.ledger.length ? S.ledger.slice(0, 40).map(([ts, n, why]) => `<div class="row"><div class="grow"><b style="font-weight:600">${esc(LEDGER_WHY[why] || why)}</b><small>${ago(ts)}</small></div><b style="color:${n > 0 ? 'var(--ok)' : '#ff8a7a'}">${n > 0 ? '+' : ''}${fmt(n)}</b></div>`).join('') : '<div class="note">Hali harakat yo‘q.</div>';
      h += `<p style="font-size:12px;color:var(--muted)">Mars tangalari faqat o‘yin ichida ishlatiladi — haqiqiy pulga almashtirilmaydi.</p>`;
      return h;
    },
    bind: b => {
      b.querySelector('#bk-go')?.addEventListener('click', () => goTo('bank'));
      b.querySelectorAll('#bk-n [data-n]').forEach(x => x.onclick = () => { S.loanN = +x.dataset.n; openPanel('bank', null, true); });
      b.querySelector('#bk-take')?.addEventListener('click', () => modal(`<h3>🏦 Kredit</h3><p><b>${fmt(S.loanN)} tanga</b> olasiz. Kredit yopilguncha topgan har bir daromadingizning yarmi avtomatik bankka o‘tadi. Kredit paytida do‘stlarga coin bera olmaysiz.</p><div class="btns"><button class="btn ghost" id="lk-x">Bekor</button><button class="btn gold" id="lk-ok">Roziman</button></div>`, c => { c.querySelector('#lk-x').onclick = closeModal; c.querySelector('#lk-ok').onclick = () => { send({ t: 'loan_take', n: S.loanN }); haptic('heavy'); closeModal(); S.ledger = null; }; }));
      b.querySelectorAll('[data-lp]').forEach(x => x.onclick = () => { send({ t: 'loan_pay', n: +x.dataset.lp }); S.ledger = null; });
      b.querySelectorAll('[data-debt]').forEach(x => x.onclick = () => debtModal(x.dataset.debt));
      b.querySelector('#bk-led')?.addEventListener('click', () => send({ t: 'ledger' }));
    },
  },
  bozor: {
    title: () => '🤝 O‘yinchilar bozori',
    html: () => {
      const L = S.lst; if (!L) { send({ t: 'lst_list' }); return '<div class="note">Yuklanmoqda…</div>'; }
      const tab = S.bzTab || 'buy', c = C();
      let h = `<div class="seg" id="bz-tabs" style="margin-bottom:8px">${[['buy', '🛍️ Sotuvda'], ['sell', '💰 Sotish'], ['hist', '📜 Tarix']].map(([k, l]) => `<button data-v="${k}" class="${tab === k ? 'sel' : ''}">${l}</button>`).join('')}</div>`;
      if (tab === 'buy') {
        h += `<div class="note">Hamma savdo serverda tekshiriladi: egasi, balans va narx. Bir buyumni ikki kishi sotib ololmaydi. Sotuvchidan ${Math.round(L.fee * 100)}% bozor yig‘imi olinadi.</div>`;
        h += `<div class="sec">🏷️ Yer va uylar (${L.plots.length})</div>${L.plots.length ? L.plots.map(p => `<div class="row"><div class="grow"><b>${p.house ? '🏠 ' + esc(p.house) : '🏷️ Yer'} · №${p.no}</b><small>${esc(DIST[p.d]?.name || '')} · ${p.s === S.me.id ? 'Sizniki' : esc(p.sn)}</small></div><b style="color:var(--gold)">${fmt(p.price)}</b><button class="btn small ghost" data-pv="${p.id}">Ko‘rish</button></div>`).join('') : '<div class="note">Hozir sotuvda yer yo‘q.</div>'}`;
        h += `<div class="sec">📦 Buyumlar, transport, kiyim (${L.l.length})</div>${L.l.length ? L.l.map(x => `<div class="row"><div style="font-size:22px;width:30px">${ICON[x.w] || '📦'}</div><div class="grow"><b>${esc(x.label)}</b><small>${x.s === S.me.id ? 'Sizning e’loningiz' : esc(x.sn)}${x.k === 'veh' ? ` · ⚙️${x.tune || 0} · ❤️${x.hp ?? 100}%${x.dec ? ' · 🎨' : ''}` : ''}</small></div><b style="color:var(--gold)">${fmt(x.p)}</b>${x.s === S.me.id ? `<button class="btn small ghost" data-ld="${x.id}">Olib tashlash</button>` : `<button class="btn small" data-lb="${x.id}" ${coinsOk(x.p) ? '' : 'disabled'}>Olish</button>`}</div>`).join('') : '<div class="note">Hozircha e’lon yo‘q. Birinchi bo‘lib siz soting!</div>'}`;
      } else if (tab === 'sell') {
        const opts = [];
        for (const [k, n] of Object.entries(S.me.free || {})) { const it = c.furniture[k] || c.exterior[k]; if (it && !it.noshop) opts.push([`item:${k}`, `${ICON[k] || '📦'} ${it.name} (×${n})`, it.price]); }
        for (const k of S.me.veh) opts.push([`veh:${k}`, `${ICON[k]} ${c.vehicles[k].name}`, c.vehicles[k].price]);
        for (const k of S.me.wear || []) opts.push([`wear:${k}`, `👕 ${c.wear[k].name}`, c.wear[k].price]);
        for (const p of myPlots()) if (p.house?.style !== 'palace' && !p.sale) opts.push([`plot:${p.id}`, `${p.house ? '🏠 ' + p.house.name : '🏷️ Yer'} №${p.no}`, 0]);
        h += `<div class="note">E’lon joylaganingizda buyum savdo omboriga o‘tadi (ishlatilmaydi). Sotilsa, tanga avtomatik tushadi; xohlasangiz e’lonni olib tashlab, buyumni qaytarasiz. Ko‘pi bilan 6 ta e’lon.</div>`;
        if (!opts.length) h += `<p></p><div class="note">Sotiladigan narsa yo‘q. Uydan olingan (bo‘sh) buyumlar, transport, kiyim yoki yer sotiladi.</div>`;
        else h += `<div class="sec">Nima sotasiz?</div><select class="field" id="bz-what">${opts.map(([v, l, pr]) => `<option value="${v}" data-pr="${pr}">${esc(l)}</option>`).join('')}</select><p></p><div class="chatform"><input class="field" id="bz-p" type="number" min="1" placeholder="Narx (tanga)"><button class="btn" id="bz-add">Sotuvga qo‘yish</button></div><p id="bz-hint" style="font-size:12px;color:var(--muted);margin:6px 0 0"></p>`;
        const mine = L.l.filter(x => x.s === S.me.id), mp = L.plots.filter(p => p.s === S.me.id);
        if (mine.length || mp.length) h += `<div class="sec">Mening e’lonlarim</div>${mine.map(x => `<div class="row"><div class="grow"><b>${esc(x.label)}</b></div><b style="color:var(--gold)">${fmt(x.p)}</b><button class="btn small ghost" data-ld="${x.id}">Olib tashlash</button></div>`).join('')}${mp.map(p => `<div class="row"><div class="grow"><b>${p.house ? '🏠 ' + esc(p.house) : '🏷️ Yer'} №${p.no}</b></div><b style="color:var(--gold)">${fmt(p.price)}</b><button class="btn small ghost" data-unsell="${p.id}">Olib tashlash</button></div>`).join('')}`;
      } else {
        const row = r => `<div class="row"><div class="grow"><b style="font-weight:600">${esc(r[5])}</b><small>${esc(r[4])} → ${esc(r[2])} · ${ago(r[0])}</small></div><b style="color:var(--gold)">${fmt(r[6])}</b></div>`;
        h += `<div class="sec">Mening savdolarim</div>${L.hist.length ? L.hist.map(row).join('') : '<div class="note">Hali savdo qilmagansiz.</div>'}<div class="sec">Shahardagi so‘nggi savdolar</div>${L.all.length ? L.all.map(row).join('') : '<div class="note">Hali savdo bo‘lmagan.</div>'}`;
      }
      return h;
    },
    bind: b => {
      b.querySelectorAll('#bz-tabs [data-v]').forEach(x => x.onclick = () => { S.bzTab = x.dataset.v; openPanel('bozor'); });
      b.querySelectorAll('[data-pv]').forEach(x => x.onclick = () => openPanel('plot', x.dataset.pv));
      b.querySelectorAll('[data-ld]').forEach(x => x.onclick = () => send({ t: 'lst_del', id: x.dataset.ld }));
      b.querySelectorAll('[data-unsell]').forEach(x => x.onclick = () => { send({ t: 'plot_unsell', plot: x.dataset.unsell }); setTimeout(() => send({ t: 'lst_list' }), 300); });
      b.querySelectorAll('[data-lb]').forEach(x => x.onclick = () => { const it = S.lst.l.find(y => y.id === x.dataset.lb); if (!it) return; modal(`<h3>🤝 Xarid</h3><p><b>${esc(it.label)}</b> — ${esc(it.sn)}dan <b style="color:var(--gold)">${fmt(it.p)} tanga</b>ga sotib olasizmi?</p><div class="btns"><button class="btn ghost" id="lb-x">Yo‘q</button><button class="btn" id="lb-ok">Sotib olish</button></div>`, c => { c.querySelector('#lb-x').onclick = closeModal; c.querySelector('#lb-ok').onclick = () => { send({ t: 'lst_buy', id: it.id, p: it.p }); haptic('medium'); closeModal(); }; }); });
      const sel = b.querySelector('#bz-what'), hint = b.querySelector('#bz-hint');
      const upd = () => { if (!sel) return; const pr = +sel.selectedOptions[0].dataset.pr; hint.textContent = pr ? `Do‘kon narxi: ${fmt(pr)} · eng kam narx: ${fmt(Math.ceil(pr * 0.25))} (firibgarlikdan himoya) · yig‘im ${Math.round(S.lst.fee * 100)}%` : `Yer narxi kamida yer + uy qiymatining 30% bo‘lsin · yig‘im ${Math.round(S.lst.fee * 100)}%`; };
      sel?.addEventListener('change', upd); upd();
      b.querySelector('#bz-add')?.addEventListener('click', () => { const [k, w] = sel.value.split(':'); const p = Math.floor(+b.querySelector('#bz-p').value); if (!(p >= 1)) return toast('Narx yozing', false); send({ t: 'lst_add', k, w, p }); haptic('medium'); });
    },
  },
  garage: {
    title: () => '🚗 Garajim',
    html: () => {
      const c = C(), G2 = c.garage, P = c.places.service, near = Math.hypot(S.pos.x - P.x, S.pos.z - P.z) < 22, mlv = jobLevel(S.me.jobs?.mechanic || 0);
      const nx = G2.exp[S.me.gx || 0];
      let h = `<div class="card"><h3>🅿️ Garaj: ${S.me.vcount}/${S.me.gslots} joy</h3><p>Hovlingizga 🚘 garaj qo‘ysangiz +1 joy (ko‘pi bilan +2).</p><div style="display:flex;gap:8px;flex-wrap:wrap">${nx !== undefined ? priceBtn('➕ Garajni kengaytirish', nx, 'id="g-exp"') : '<span class="chip ok">Eng katta garaj</span>'}</div>
        <p style="margin-top:8px">🧰 Ta’mir to‘plami: <b>${S.me.kits || 0}</b> ta (har biri +${G2.kitHp}% holat)</p>${priceBtn('🧰 To‘plam olish', G2.kit, 'id="g-kit"')}</div>
        <div class="note" style="margin-top:8px">${near ? '🔧 Siz <b>Avto servis</b>dasiz — tuning va to‘liq ta’mir mumkin.' : '🔧 Tuning va to‘liq ta’mir Biznes tumanidagi <b>Avto servis</b>da.'} Har ${G2.wearM} m yurganda holat 1% kamayadi; 30% dan pastda mashina sekinlashadi.</div>`;
      if (!S.me.veh.length) h += `<p></p><div class="note">Garajingiz bo‘sh.</div>`;
      for (const k of S.me.veh) {
        const V = c.vehicles[k], tl = S.me.vtune?.[k] || 0, col = S.me.vcol?.[k] || c.vcolors[0], hp = S.me.vhp?.[k] ?? 100, dec = S.me.vdec?.[k] || 'none';
        const cost = Math.round(V.price * c.tune.k * (tl + 1) * (1 - 0.03 * (mlv - 1)));
        const rep = Math.max(5, Math.round(V.price * 0.04 * (100 - hp) / 100 * (1 - 0.03 * (mlv - 1))));
        h += `<div class="card" style="margin-top:10px"><h3>${ICON[k]} ${esc(V.name)} ${S.veh === k ? '<span class="chip ok">Minilgan</span>' : ''}</h3>
          ${bar('Tezlik', +(V.speed * (1 + c.tune.speed * tl)).toFixed(1), 36)}${bar('Tezlanish', +(V.acc * (1 + c.tune.acc * tl)).toFixed(1), 23)}${bar('Boshqaruv', V.handle, 10)}
          <p>❤️ Holati: <b style="color:${hp < 30 ? '#ff8a7a' : 'inherit'}">${hp}%</b></p>${hpBar(hp)}
          <p>⚙️ Tuning: <b>${tl}/${c.tune.max}</b> · 👥 ${V.seats + 1} o‘rin</p>
          <div class="swatches">${c.vcolors.map(x => `<button class="sw ${x === col ? 'sel' : ''}" data-vc="${k}" data-c="${x}" style="background:${x}"></button>`).join('')}</div>
          <div style="font-size:12px;color:var(--muted);margin:6px 0 4px">🎨 Dizayn (naqsh)</div><div class="swatches">${Object.entries(G2.decals).map(([dk, D]) => `<button class="chip ${dec === dk || (!S.me.vdec?.[k] && dk === 'none') ? 'ok' : ''}" data-dec="${k}" data-k="${dk}" ${coinsOk(D.price) ? '' : 'disabled'}>${esc(D.name)}${D.price ? ' · ' + D.price : ''}</button>`).join('')}</div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px"><button class="btn small" data-ride="${k}">${S.veh === k ? '🚶 Tushish' : '🚗 Minish'}</button>${tl < c.tune.max ? (near ? priceBtn(`⚙️ Tuning ${tl + 1}`, cost, `data-tune="${k}"`) : '') : '<span class="chip ok">⚙️ Maks tuning</span>'}${hp < 100 ? `${S.me.kits ? `<button class="btn small ghost" data-kit="${k}">🧰 To‘plam bilan</button>` : ''}${near ? priceBtn('🔧 To‘liq ta’mir', rep, `data-rep="${k}"`) : ''}` : ''}</div></div>`;
      }
      h += `<p></p><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn small" id="g-buy">🛒 Avtomobillar</button><button class="btn small ghost" id="g-moto">🏍️ Mototsikllar</button>${near ? '' : '<button class="btn small ghost" id="g-svc">🔧 Avto servisga</button>'}<button class="btn small ghost" id="g-bz">🤝 Bozorda sotish</button></div>`;
      return h;
    },
    bind: b => {
      b.querySelectorAll('[data-vc]').forEach(x => x.onclick = () => { if ((S.me.vcol?.[x.dataset.vc]) === x.dataset.c) return; modal(`<h3>🎨 Bo‘yash</h3><p>Mashinani shu rangga bo‘yash — 🪙${C().repaint}.</p><div class="btns"><button class="btn ghost" id="rp-x">Bekor</button><button class="btn" id="rp-ok">Bo‘yash</button></div>`, c => { c.querySelector('#rp-x').onclick = closeModal; c.querySelector('#rp-ok').onclick = () => { send({ t: 'veh_color', item: x.dataset.vc, color: x.dataset.c }); closeModal(); }; }); });
      b.querySelectorAll('[data-ride]').forEach(x => x.onclick = () => { if (S.room) return toast('Avval uydan chiqing', false); setVeh(S.veh === x.dataset.ride ? null : x.dataset.ride); closePanel(); });
      b.querySelectorAll('[data-tune]').forEach(x => x.onclick = () => send({ t: 'veh_tune', item: x.dataset.tune }));
      b.querySelectorAll('[data-dec]').forEach(x => x.onclick = () => send({ t: 'veh_decal', item: x.dataset.dec, k: x.dataset.k }));
      b.querySelectorAll('[data-kit]').forEach(x => x.onclick = () => send({ t: 'veh_repair', item: x.dataset.kit, mode: 'kit' }));
      b.querySelectorAll('[data-rep]').forEach(x => x.onclick = () => send({ t: 'veh_repair', item: x.dataset.rep, mode: 'service' }));
      b.querySelector('#g-exp')?.addEventListener('click', () => send({ t: 'garage_expand' }));
      b.querySelector('#g-kit')?.addEventListener('click', () => send({ t: 'buy', kind: 'kit', n: 1 }));
      b.querySelector('#g-buy').onclick = () => openPanel('market', 'avto');
      b.querySelector('#g-moto').onclick = () => openPanel('market', 'moto');
      b.querySelector('#g-bz').onclick = () => { S.bzTab = 'sell'; openPanel('bozor'); };
      b.querySelector('#g-svc')?.addEventListener('click', () => goTo('place:service'));
    },
  },
  race: {
    title: () => '🏁 Poyga musobaqalari',
    html: () => {
      const R = S.raceTop; if (!R) { send({ t: 'race_top' }); return '<div class="note">Yuklanmoqda…</div>'; }
      const rc = C().race, r2 = C().race2, tab = S.raceTab || 'go';
      let h = `<div class="seg wrap" id="rc-tabs" style="margin-bottom:8px">${[['go', '🏁 Musobaqa'], ['time', '⏱️ Vaqt'], ['week', '📅 Hafta'], ['champ', '🏆 Chempionat'], ['wins', '🥇 G‘oliblar']].map(([k, l]) => `<button data-v="${k}" class="${tab === k ? 'sel' : ''}">${l}</button>`).join('')}</div>`;
      if (tab === 'go') {
        h += `<div class="note">Guruh poygasi: ${r2.laps} davra, ko‘pi bilan ${r2.max} kishi. Mukofot: 🥇${r2.pay[0]} · 🥈${r2.pay[1]} · 🥉${r2.pay[2]} tanga + XP${R.champOn ? ' · <b>🏆 Bugun chempionat ochkolari ham beriladi!</b>' : ''}. “Katta poyga” tadbirida — ×2!</div>`;
        if (S.rs) h += `<p></p><div class="card sel"><h3>Siz poygadasiz</h3><p>${S.rs.ps.map(p => esc(p[1])).join(', ')}</p><button class="btn small ghost" id="rc-leave">Chiqish</button></div>`;
        else h += `<p></p><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn gold" id="rc-norm" style="flex:1">🏁 Guruh poygasiga yozilish</button><button class="btn" id="rc-fr" style="flex:1">👥 Do‘stlar bilan poyga</button></div>`;
        if (R.lobbies?.length && !S.rs) h += `<div class="sec">Ochiq poygalar</div>${R.lobbies.map(L => `<div class="row"><div class="grow"><b>${L.mode === 'friends' ? '👥 ' + esc(L.hname) + ' (do‘stlar)' : '🏁 Guruh poygasi'}</b><small>${L.ps.length}/${r2.max} kishi</small></div><button class="btn small" data-rj="${L.id}" data-m="${L.mode}">Qo‘shilish</button></div>`).join('')}`;
        if (S.rsRes) h += `<div class="sec">Oxirgi natija</div>${S.rsRes.fin.map((f, j) => `<div class="row"><b style="width:26px">${['🥇', '🥈', '🥉'][j] || j + 1 + '.'}</b><div class="grow"><b>${esc(f.name)}</b></div><b>${(f.ms / 1000).toFixed(2)} s</b></div>`).join('')}`;
        h += S.me.veh.length ? '' : '<p></p><div class="note">Sizda transport yo‘q — Markazdagi <b>Garaj</b>dan oling.</div>';
      } else if (tab === 'time') {
        h += `<div class="note">⏱️ Vaqtga poyga: istalgan vaqtda mashina yoki mototsiklda START chizig‘idan o‘ting va trassani aylaning. Vaqt serverda hisoblanadi.</div>
        <div class="facts"><span>Rekordingiz: <b>${R.best ? (R.best / 1000).toFixed(2) + ' s' : '—'}</b></span><span>Bugun: <b>${R.laps}/${rc.maxLaps}</b> mukofotli davra</span></div>
        <div class="note">Har davra: <b>+${rc.lapCoins}</b> 🪙 · shaxsiy rekord: <b>+${rc.pb}</b> · trassa rekordi: <b>+${rc.record}</b></div><div class="sec">Barcha vaqtlar TOP-10</div>${raceRows(R.top)}`;
      } else if (tab === 'week') {
        const left = Math.max(0, R.wkEnd - (Date.now() + S.skew * 1000)), d = Math.floor(left / 864e5), hh = Math.floor(left % 864e5 / 36e5);
        h += `<div class="note">📅 Haftalik turnir: hafta davomidagi eng tez davra. Dushanba 00:00 (Toshkent) da g‘oliblar: 🥇${r2.week[0]} · 🥈${r2.week[1]} · 🥉${r2.week[2]} tanga + kubok. Tugashiga: <b>${d} kun ${hh} soat</b>.</div><div class="sec">Bu hafta</div>${raceRows(R.week)}`;
      } else if (tab === 'champ') {
        h += `<div class="note">🏆 Maxsus chempionat — har shanba va yakshanba. Guruh poygalarida ochko: ${r2.pts.join('/')} (qolganlar ${r2.ptsRest}). Yakunda: 🥇${fmt(r2.champ[0])} · 🥈${r2.champ[1]} · 🥉${r2.champ[2]} tanga + 🏆 Chempion kubogi. ${R.champOn ? '<b>Hozir ochiq!</b>' : 'Hozir yopiq.'}</div>
        <div class="sec">Ochkolar</div>${R.champ.length ? R.champ.map((r, i) => `<div class="row"><b style="width:26px">${['🥇', '🥈', '🥉'][i] || i + 1 + '.'}</b><div class="grow"><b>${esc(r.name)}</b></div><b style="color:var(--gold)">${r.p} ochko</b></div>`).join('') : '<div class="note">Hali ochko yo‘q.</div>'}`;
      } else {
        h += `<div class="sec">Eng ko‘p g‘alaba</div>${R.wins.length ? R.wins.map((r, i) => `<div class="row"><b style="width:26px">${['🥇', '🥈', '🥉'][i] || i + 1 + '.'}</b><div class="grow"><b>${esc(r.name)}</b></div><b style="color:var(--gold)">${r.w} 🏁</b></div>`).join('') : '<div class="note">Hali g‘olib yo‘q.</div>'}<p></p><div class="note">Sizning g‘alabalaringiz: <b>${S.me.wins || 0}</b></div>`;
      }
      return h;
    },
    bind: b => {
      b.querySelectorAll('#rc-tabs [data-v]').forEach(x => x.onclick = () => { S.raceTab = x.dataset.v; openPanel('race', null, true); });
      const join = (mode, id) => { if (!S.veh) { const v = S.me.veh[0]; if (!v) return toast('Avval transport oling', false); setVeh(v); } send({ t: 'mv', x: S.pos.x, z: S.pos.z, ry: S.ry, v: S.veh, a: 0 }); send({ t: 'race_join', mode, id }); };
      b.querySelector('#rc-norm')?.addEventListener('click', () => join('normal'));
      b.querySelector('#rc-fr')?.addEventListener('click', () => join('friends'));
      b.querySelector('#rc-leave')?.addEventListener('click', () => send({ t: 'race_leave' }));
      b.querySelectorAll('[data-rj]').forEach(x => x.onclick = () => join(x.dataset.m, x.dataset.rj));
      if (S.raceTop && !S.raceAsked) { S.raceAsked = true; send({ t: 'race_top' }); setTimeout(() => { S.raceAsked = false; }, 4000); }
    },
  },
};
const PANELS = {
  me: {
    title: a => a?.firstTime ? 'Avataringizni yarating' : 'Profil',
    html: a => {
      const av = S.me.av || { body: 'm', suit: SUITS[0], visor: VISORS[0] };
      draft = { ...av, name: S.me.name };
      return `${a?.firstTime ? '<div class="note">Marsga xush kelibsiz! Bu yerda hamma o‘yinchilar <b>bitta umumiy shahar</b>da yashaydi. Avval personajingizni yarating.</div>' : ''}
      <div class="sec">Ism</div><input class="field" id="av-name" maxlength="20" value="${esc(S.me.name)}">
      <div class="sec">Jins</div><div class="seg" id="av-body"><button data-v="m" class="${av.body !== 'f' ? 'sel' : ''}">Erkak</button><button data-v="f" class="${av.body === 'f' ? 'sel' : ''}">Ayol</button></div>
      <div class="sec">Kiyim rangi</div><div class="swatches" id="av-suit">${SUITS.map(c => `<button class="sw ${c === av.suit ? 'sel' : ''}" data-v="${c}" style="background:${c}"></button>`).join('')}</div>
      <div class="sec">Soch rangi</div><div class="swatches" id="av-visor">${VISORS.map(c => `<button class="sw ${c === av.visor ? 'sel' : ''}" data-v="${c}" style="background:${c}"></button>`).join('')}</div>
      ${a?.firstTime ? '' : wearPicker(av)}
      <p></p><button class="btn" id="av-save" style="width:100%">${a?.firstTime ? '🚀 Marsga tushish' : 'Saqlash'}</button>
      ${a?.firstTime ? '' : `<div class="sec">Do‘st kodingiz</div><div class="note"><span class="code">${S.me.code}</span><br>Do‘stingiz shu kodni 👥 bo‘limiga yozsa, do‘st bo‘lasiz.</div>`}
      ${S.guest ? '<p></p><div class="note">Siz <b>mehmon</b> sifatida o‘ynayapsiz: mulkingiz shu qurilmada saqlanadi. Telegram’dagi <b>@onesuperapp</b> orqali kirsangiz, hisobingiz Telegram’ga bog‘lanadi.</div>' : ''}`;
    },
    bind: (b, a) => {
      const preview = () => meBody?.setAvatar(draft);
      const seg = (id, key) => b.querySelectorAll(`#${id} button`).forEach(x => x.onclick = () => { b.querySelectorAll(`#${id} button`).forEach(y => y.classList.remove('sel')); x.classList.add('sel'); draft[key] = x.dataset.v; preview(); });
      seg('av-body', 'body'); seg('av-suit', 'suit'); seg('av-visor', 'visor');
      for (const sl of WEAR_SLOTS) b.querySelectorAll(`#w-${sl[0]} button`).forEach(x => x.onclick = () => { b.querySelectorAll(`#w-${sl[0]} button`).forEach(y => y.classList.remove('sel')); x.classList.add('sel'); draft[sl[0]] = x.dataset.v || undefined; preview(); });
      b.querySelector('#w-shop')?.addEventListener('click', () => openPanel('market', 'kiyim'));
      b.querySelector('#av-save').onclick = () => {
        const name = b.querySelector('#av-name').value.trim();
        if (!name) return toast('Ism yozing', false);
        S.me.av = { body: draft.body, suit: draft.suit, visor: draft.visor };
        for (const [sl] of WEAR_SLOTS) if (draft[sl]) S.me.av[sl] = draft[sl];
        send({ t: 'avatar', name, av: S.me.av });
        $('#sheet').hidden = true; openName = null;
        if (a?.firstTime) setTimeout(() => toast('Joystik bilan yuring. Xaritadan 🗺️ yer tanlang!'), 400);
      };
    },
  },
  shop: {
    title: k => ({ land: '🗺️ Yer idorasi', garage: '🚗 Garaj', furniture: '🛒 Mars Market', jobs: '💼 Ish markazi' }[k]),
    html: k => {
      if (k === 'land') return `<div class="note">Marsdagi har bir uchastka faqat bitta egaga tegishli. Markazga yaqin yerlar qimmatroq. Bir kishi ko‘pi bilan <b>3 ta</b> yer olishi mumkin.</div><p></p><button class="btn" id="open-map" style="width:100%">🗺️ Xaritadan yer tanlash</button>`;
      if (k === 'garage') return `<div class="grid">${Object.entries(C().vehicles).map(([id, v]) => { const own = S.me.veh.includes(id); return `<div class="card ${own ? 'owned' : ''}"><div class="ic">${ICON[id]}</div><h3>${esc(v.name)}</h3><p>Tezlik: ${v.speed} (piyoda ${C().walk_speed})</p>${own ? '<p style="color:var(--ok);font-weight:800">✓ Sizda bor</p>' : priceBtn('Sotib olish', v.price, `data-veh="${id}"`)}</div>`; }).join('')}</div>`;
      if (k === 'furniture') {
        const tab = shopTab;
        const list = C()[tab];
        return `<div class="seg tabs" id="ftabs"><button data-v="furniture" class="${tab === 'furniture' ? 'sel' : ''}">Uy ichi</button><button data-v="exterior" class="${tab === 'exterior' ? 'sel' : ''}">Hovli</button></div>
        <div class="grid">${Object.entries(list).map(([id, v]) => `<div class="card"><div class="ic">${ICON[id] || '📦'}</div><h3>${esc(v.name)}</h3><p>Sizda: ${S.me.inv[id] || 0} · bo‘sh: ${S.me.free[id] || 0}</p>${priceBtn('Olish', v.price, `data-buy="${id}"`)}</div>`).join('')}</div>
        <p></p><div class="note">${tab === 'furniture' ? 'Uy ichiga kirib <b>🛋️ Bezash</b> tugmasi orqali joylashtiring.' : '🏠 Mulkim bo‘limida hovlingizdagi 6 ta joyga qo‘ying.'}</div>`;
      }
      const j = S.me.job;
      return `<div class="grid">
        <div class="card"><div class="ic">📦</div><h3>Yuk yetkazish</h3><p>Yukni boshqa o‘yinchining uyiga olib boring. Uzoqroq bo‘lsa, ko‘proq pul.</p>${j ? '<p style="color:var(--gold)">Sizda yuk bor</p>' : '<button class="btn small" id="job-take">Yuk olish</button>'}</div>
        <div class="card"><div class="ic">💎</div><h3>Kristall qazish</h3><p>Shahar tashqarisidagi kon hududida kristallar bor. Har biri +${C().mine_reward}.</p><button class="btn small" id="go-mine">Konga borish</button></div>
        <div class="card"><div class="ic">🎁</div><h3>Kunlik bonus</h3><p>Har kuni +${C().daily}. Uylaringiz darajasi bonusni oshiradi.</p><button class="btn small gold" id="daily" ${S.me.daily ? '' : 'disabled'}>${S.me.daily ? 'Olish' : 'Ertaga'}</button></div>
      </div>`;
    },
    bind: (b, k) => {
      b.querySelector('#open-map')?.addEventListener('click', () => openPanel('map'));
      b.querySelectorAll('[data-veh]').forEach(x => x.onclick = () => send({ t: 'buy_vehicle', item: x.dataset.veh }));
      b.querySelectorAll('[data-buy]').forEach(x => x.onclick = () => send({ t: 'buy', kind: shopTab, item: x.dataset.buy, n: 1 }));
      b.querySelectorAll('#ftabs button').forEach(x => x.onclick = () => { shopTab = x.dataset.v; openPanel('shop', 'furniture'); });
      b.querySelector('#job-take')?.addEventListener('click', () => { send({ t: 'job_take' }); closePanel(); });
      b.querySelector('#go-mine')?.addEventListener('click', () => { let best = null, bd = 1e9; for (const n of S.nodes.list) { if (!n) continue; const d = Math.hypot(n.x, n.z); if (d < bd && n.ready <= Date.now() / 1000 + S.skew) { bd = d; best = n; } } goTo('node:' + (best ? best.id : 0)); });
      b.querySelector('#daily')?.addEventListener('click', () => send({ t: 'daily' }));
    },
  },
  map: {
    title: () => '🗺️ Mars xaritasi',
    html: () => `<div class="seg" id="map-mode" style="margin-bottom:8px"><button data-v="city" class="${mapMode === 'city' ? 'sel' : ''}">🏙️ Shahar yerlari</button><button data-v="all" class="${mapMode === 'all' ? 'sel' : ''}">🧭 Tumanlar</button></div>
      <canvas id="mapcv" width="900" height="900"></canvas>
      <div class="legend"><span><i style="background:#d39a70"></i>Sotuvda</span><span><i style="background:#4fd1c5"></i>Egasi sotmoqda</span><span><i style="background:#e9c27e"></i>Sizniki</span><span><i style="background:#8a6a9a"></i>Band</span><span><i style="background:#5fe3ff"></i>Siz</span></div>
      <div id="mapinfo" class="note">Uchastka yoki binoni bosing.</div>
      <div class="sec">Tumanlarga borish</div><div style="display:flex;gap:6px;flex-wrap:wrap">${Object.entries(DIST).map(([k, d]) => `<button class="btn small ghost" data-tp="d:${k}">${d.icon} ${esc(d.name)}</button>`).join('')}<button class="btn small ghost" id="map-mine">⛏️ Kon hududi</button></div>`,
    bind: b => {
      MAP_R = mapMode === 'all' ? 300 : 192;
      b.querySelectorAll('#map-mode button').forEach(x => x.onclick = () => { mapMode = x.dataset.v; mapSel = null; openPanel('map', null, true); });
      const cv = b.querySelector('#mapcv'); drawMap(cv);
      cv.onclick = e => {
        const r = cv.getBoundingClientRect(); const wx = ((e.clientX - r.left) / r.width - 0.5) * MAP_R * 2, wz = ((e.clientY - r.top) / r.height - 0.5) * MAP_R * 2;
        const s = S.shops.find(s => Math.hypot(s.x - wx, s.z - wz) < 9);
        if (s) { mapSel = { shop: s.key }; } else { const p = S.plots.at(wx, wz); const dk = !p && districtAt(wx, wz); mapSel = p ? { plot: p.id } : dk ? { dist: dk } : null; }
        drawMap(cv); mapInfo(b);
      };
      b.querySelectorAll('[data-tp]').forEach(x => x.onclick = () => goTo(x.dataset.tp));
      b.querySelector('#map-mine').onclick = () => goTo('node:' + Math.floor(Math.random() * S.nodes.list.length));
      mapInfo(b);
    },
  },
  plot: {
    title: () => '🏷️ Uchastka',
    html: id => plotCard(id),
    bind: (b, id) => bindPlotCard(b, id),
  },
  home: {
    title: () => '🏠 Mulkim',
    html: focus => {
      const plots = myPlots();
      let h = `<div class="note">🪙 <b>${coinTxt()}</b> tanga ${S.me.daily ? '· <button class="btn small gold" id="h-daily">🎁 Kunlik bonus</button>' : '· bonus ertaga'}</div>`;
      if (!plots.length) h += `<p></p><div class="note">Sizda hali yer yo‘q. <b>Xaritadan</b> sotuvdagi uchastkani tanlang yoki shahar markazidagi <b>Yer idorasi</b>ga boring.</div><p></p><button class="btn" id="h-map" style="width:100%">🗺️ Yer tanlash</button>`;
      h += `<p></p><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn small ghost" id="h-q">📋 Topshiriqlar</button><button class="btn small ghost" id="h-bank">🏦 Bank</button><button class="btn small ghost" id="h-boz">🤝 Bozor</button></div>`;
      if (plots.length) h += `<p style="margin:8px 0 0;font-size:12px;color:var(--muted)">🏷️ Yerlaringiz: <b>${plots.length}/3</b> · bir o‘yinchi ko‘pi bilan 3 ta yerga ega bo‘ladi. Yonma-yon 2 ta yeringizni bitta katta yerga birlashtirsa bo‘ladi.</p>`;
      for (const p of plots) h += plotOwnedCard(p, focus);
      { const P = C().pets || {}, mine = S.me.pets || [];
        h += `<div class="sec">🐾 Hayvonlarim va dron</div>`;
        h += mine.length ? mine.map(k => `<div class="row"><div class="grow"><b>${P[k]?.icon || '🐾'} ${esc(P[k]?.name || k)}</b><small>${S.me.pet === k ? 'Orqangizdan yuryapti' : (plots.some(q => q.house) ? 'Uyingizda yashayapti' : 'Dam olyapti — uy qursangiz, uyda yashaydi')}</small></div><button class="btn small ${S.me.pet === k ? 'ghost' : ''}" data-petf="${k}" data-on="${S.me.pet === k ? 0 : 1}">${S.me.pet === k ? '🏠 Uyda qolsin' : '🐾 Orqamdan yursin'}</button></div>`).join('') : '<div class="note">Hali uy hayvoni yo‘q. Mars itini yoki mushukni Mars Marketdan oling.</div>';
        h += `<p></p><div style="display:flex;gap:8px;flex-wrap:wrap">${S.me.drone ? '<button class="btn small" id="h-drone">🛸 Dronni uchirish</button>' : ''}<button class="btn small ghost" id="h-pets">🛒 Hayvonlar va dron</button></div>`; }
      const free = Object.entries(S.me.free || {});
      h += `<div class="sec">Buyumlar (joylashtirilmagan)</div>${free.length ? `<div class="swatches">${free.map(([k, n]) => `<span class="chip">${ICON[k] || '📦'} ${esc((C().furniture[k] || C().exterior[k] || {}).name)} ×${n}</span>`).join('')}</div>` : '<div class="note">Bo‘sh buyum yo‘q.</div>'}`;
      h += `<div class="sec">Transport</div>${S.me.veh.length ? `<div class="swatches">${S.me.veh.map(k => `<span class="chip">${ICON[k]} ${esc(C().vehicles[k].name)}</span>`).join('')}</div><p></p><button class="btn small ghost" id="h-gar">🚗 Garajim</button>` : '<div class="note">Transport yo‘q. <b>Mars Market</b> yoki <b>Garaj</b>dan sotib oling.</div>'} <button class="btn small ghost" id="h-mkt">🛒 Mars Market</button>`;
      return h;
    },
    bind: b => bindHome(b),
  },
  people: {
    title: () => '👥 Do‘stlar',
    html: () => {
      const online = [...S.players.values()];
      return `<div class="note">Sizning kodingiz: <span class="code">${S.me.code}</span></div><p></p><button class="btn" id="fr-share" style="width:100%">📨 Do‘stni Marsga taklif qilish</button>
      <div class="sec">Do‘st qo‘shish</div><div class="chatform"><input class="field" id="fr-code" maxlength="6" placeholder="Do‘st kodi" style="text-transform:uppercase"><button class="btn" id="fr-add">Qo‘shish</button></div>
      <div class="sec">Do‘stlarim (${S.me.friends.length})</div>
      ${S.me.friends.length ? S.me.friends.map(f => `<div class="row"><span class="dot ${f.online ? 'on' : ''}"></span><div class="grow"><b>${esc(f.name)}</b><small>${f.online ? 'Onlayn' : 'Oflayn'}${S.me.owe?.[f.id] ? ` · <b style="color:var(--gold)">qarzingiz ${fmt(S.me.owe[f.id][0])}</b>` : ''}${S.me.lent?.[f.id] ? ` · sizdan qarz ${fmt(S.me.lent[f.id][0])}` : ''}</small></div>${S.me.owe?.[f.id] ? `<button class="btn small gold" data-debt="${f.id}">💸 Qarzni to‘lash</button>` : ''}<button class="btn small ghost" data-gift="${f.id}" title="Coin o‘tkazish (qarz yoki sovg‘a)">🪙</button><button class="btn small ghost" data-gifti="${f.id}" title="Buyum yoki kiyim sovg‘a qilish">🎀</button>${f.online ? `<button class="btn small" data-fgo="${f.id}">Yoniga borish</button>` : ''}<button class="btn small ghost" data-frm="${f.id}">✕</button></div>`).join('') : '<div class="note">Hali do‘st yo‘q. Kod almashing yoki pastdagi o‘yinchilardan qo‘shing.</div>'}
      <div class="sec">Marsda hozir (${S.online || online.length + 1})</div>
      ${online.length ? online.map(p => `<div class="row"><span class="dot on"></span><div class="grow"><b>${esc(p.info.name)}</b><small>${p.hidden ? 'Uy ichida' : 'Ko‘chada'}</small></div><button class="btn small ghost" data-pl="${p.info.id}">Profil</button></div>`).join('') : '<div class="note">Hozir boshqa o‘yinchi yo‘q. Do‘stlaringizni chaqiring!</div>'}`;
    },
    bind: b => {
      b.querySelector('#fr-share').onclick = () => shareInvite();
      b.querySelector('#fr-add').onclick = () => { const v = b.querySelector('#fr-code').value.trim().toUpperCase(); if (v.length === 6) send({ t: 'friend_add', code: v }); else toast('Kod 6 ta belgidan iborat', false); };
      b.querySelectorAll('[data-fgo]').forEach(x => x.onclick = () => goTo('friend:' + x.dataset.fgo));
      b.querySelectorAll('[data-frm]').forEach(x => x.onclick = () => send({ t: 'friend_remove', id: x.dataset.frm }));
      b.querySelectorAll('[data-gift]').forEach(x => x.onclick = () => giftModal(x.dataset.gift));
      b.querySelectorAll('[data-gifti]').forEach(x => x.onclick = () => giftItemModal(x.dataset.gifti));
      b.querySelectorAll('[data-debt]').forEach(x => x.onclick = () => debtModal(x.dataset.debt));
      b.querySelectorAll('[data-pl]').forEach(x => x.onclick = () => openPanel('player', x.dataset.pl));
    },
  },
  player: {
    title: () => '👨‍🚀 O‘yinchi',
    html: id => {
      const p = S.players.get(id); if (!p) return '<div class="note">O‘yinchi chiqib ketdi.</div>';
      const isFriend = S.me.friends.some(f => f.id === id);
      const owned = [...S.plots.map.values()].filter(x => x.data.owner === id).map(x => x.data);
      const opts = [...Object.entries(S.me.free || {}).map(([k]) => [`item:${k}`, `${ICON[k] || ''} ${(C().furniture[k] || C().exterior[k]).name}`]), ...S.me.veh.map(k => [`vehicle:${k}`, `${ICON[k]} ${C().vehicles[k].name}`]), ...myPlots().map(pl => [`plot:${pl.id}`, pl.house ? `🏠 ${pl.house.name}` : `🏷️ Uchastka`])];
      return `<div class="row"><span class="dot on"></span><div class="grow"><b>${esc(p.info.name)}</b><small>${owned.length ? owned.map(o => o.house ? '🏠 ' + esc(o.house.name) : '🏷️ yer').join(' · ') : 'Hali mulki yo‘q'}</small></div></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin:8px 0">${isFriend ? `<span class="chip">✓ Do‘stingiz</span><button class="btn small ghost" id="pl-gift">🪙 Coin o‘tkazish</button><button class="btn small ghost" id="pl-gifti">🎀 Buyum sovg‘a</button>` : `<button class="btn small" id="pl-fr">➕ Do‘st qo‘shish</button>`}${S.me.owe?.[id] ? `<button class="btn small gold" id="pl-debt">💸 Qarzni to‘lash · ${fmt(S.me.owe[id][0])}</button>` : ''}<span class="chip">⭐ ${p.info.lv || 1}-daraja</span>${owned.find(o => o.house) ? `<button class="btn small ghost" id="pl-home">🏠 Uyiga borish</button>` : ''}${myPlots().some(x => x.house) ? '<button class="btn small ghost" id="pl-inv">📨 Uyimga taklif</button>' : ''}${S.veh ? `<button class="btn small ghost" id="pl-ride">🚗 Mashinamga taklif</button>` : ''}<button class="btn small ghost" id="pl-rep">🚩 Shikoyat</button></div>
      <div class="sec">🤝 Savdo taklifi</div>
      ${opts.length ? `<select class="field" id="tr-what">${opts.map(([v, l]) => `<option value="${v}">${esc(l)}</option>`).join('')}</select><p></p><div class="chatform"><input class="field" id="tr-price" type="number" min="0" max="1000000" placeholder="Narx (tanga)"><button class="btn" id="tr-send">Taklif</button></div><p></p><div class="note">O‘yinchi rozi bo‘lsa, buyum unga o‘tadi va tanga sizga tushadi. Uy sotilsa, ichidagi mebel ham birga o‘tadi.</div>` : '<div class="note">Sotish uchun buyum, transport yoki yer yo‘q.</div>'}`;
    },
    bind: (b, id) => {
      b.querySelector('#pl-fr')?.addEventListener('click', () => { const p = S.players.get(id); if (p) send({ t: 'friend_add_id', id }); });
      b.querySelector('#pl-gift')?.addEventListener('click', () => giftModal(id));
      b.querySelector('#pl-gifti')?.addEventListener('click', () => { if (!S.me.friends.some(f => f.id === id)) return toast('Sovg‘a faqat do‘stga yuboriladi', false); giftItemModal(id); });
      b.querySelector('#pl-debt')?.addEventListener('click', () => debtModal(id));
      b.querySelector('#pl-inv')?.addEventListener('click', () => { const h = (S.room?.mine && S.room.plot) || myPlots().find(x => x.house)?.id; send({ t: 'house_invite', plot: h, to: id }); });
      b.querySelector('#pl-ride')?.addEventListener('click', () => send({ t: 'ride_invite', to: id }));
      b.querySelector('#pl-rep')?.addEventListener('click', () => modal(`<h3>🚩 Shikoyat</h3><p>${esc(S.players.get(id)?.info.name || '')} haqoratli, spam yoki taqiqlangan xabar yozdimi? Bir nechta o‘yinchi shikoyat qilsa, u vaqtincha yoza olmaydi.</p><div class="btns"><button class="btn ghost" id="rp-no">Bekor</button><button class="btn" id="rp-ok">Yuborish</button></div>`, c => { c.querySelector('#rp-no').onclick = closeModal; c.querySelector('#rp-ok').onclick = () => { send({ t: 'report', id }); closeModal(); }; }));
      b.querySelector('#pl-home')?.addEventListener('click', () => { const o = [...S.plots.map.values()].find(x => x.data.owner === id && x.data.house); if (o) goTo('plot:' + o.data.id); });
      b.querySelector('#tr-send')?.addEventListener('click', () => {
        const [kind, what] = b.querySelector('#tr-what').value.split(':'); const price = Math.floor(+b.querySelector('#tr-price').value);
        if (!(price >= 0) || b.querySelector('#tr-price').value === '') return toast('Narx yozing', false);
        send({ t: 'trade_offer', to: id, kind, what, price }); closePanel();
      });
    },
  },
  transport: {
    title: () => '🚏 Bekat — qayerga boramiz?',
    html: () => { const here = districtAt(S.pos.x, S.pos.z); return `${busInfoHtml()}<div class="sec">⚡ Tez yo‘l (teleport)</div><div class="note">Bir zumda tumanga o‘tish.</div>${Object.entries(DIST).map(([k, d]) => `<div class="row"><span style="font-size:22px">${d.icon}</span><div class="grow"><b>${esc(d.name)}</b><small>${esc(DIST_INFO[k])}</small></div>${k === here ? '<span class="chip">Shu yerdasiz</span>' : `<button class="btn small" data-tp="d:${k}">Borish</button>`}</div>`).join('')}`; },
    bind: b => { b.querySelectorAll('[data-tp]').forEach(x => x.onclick = () => goTo(x.dataset.tp)); b.querySelector('#bt-taxi')?.addEventListener('click', () => openPanel('taxi')); },
  },
  board: {
    title: () => '📋 E’lonlar taxtasi',
    html: () => { const B = S.board; if (!B) { send({ t: 'board' }); return '<div class="note">Yuklanmoqda…</div>'; }
      const E = evNow();
      return `<div class="facts"><span>● Onlayn: <b>${B.online}</b></span><span>🏷️ Sotuvdagi yerlar: <b>${B.sale}</b></span></div>
      <div class="note">${E.active ? `🎉 Hozir: <b>${esc(E.e.name)}</b> — ${esc(E.e.where)}. Qatnashganlarga har daqiqada +${C().ev_pay} tanga. <button class="btn small" id="bd-ev">Borish</button>` : `⏳ Keyingi tadbir: <b>${esc(E.next.name)}</b> — ${Math.ceil(E.wait / 60)} daqiqadan so‘ng (${esc(E.next.where)})`}</div>
      <div class="sec">So‘nggi yangiliklar</div>${B.events.length ? B.events.map(e => `<div class="row"><div class="grow"><b style="font-weight:600">${esc(e.text)}</b><small>${ago(e.at)}</small></div></div>`).join('') : '<div class="note">Hali yangilik yo‘q — birinchi bo‘lib yer oling!</div>'}
      <div class="sec">🏁 Poyga yetakchilari</div>${raceRows(B.top)}
      <p></p><button class="btn small ghost" id="bd-map">🗺️ Sotuvdagi yerlarni ko‘rish</button>`; },
    bind: b => { b.querySelector('#bd-ev')?.addEventListener('click', () => goTo('ev')); b.querySelector('#bd-map')?.addEventListener('click', () => { mapMode = 'city'; openPanel('map'); }); if (S.board && !S.boardAsked) { S.boardAsked = true; send({ t: 'board' }); setTimeout(() => { S.boardAsked = false; }, 4000); } },
  },
  race: {
    title: () => '🏆 Poyga reytingi',
    html: () => { const R = S.raceTop; if (!R) { send({ t: 'race_top' }); return '<div class="note">Yuklanmoqda…</div>'; }
      const rc = C().race;
      return `<div class="note">Mashina yoki mototsiklda <b>START</b> chizig‘idan o‘ting, trassani to‘liq aylanib qayting. Vaqt serverda hisoblanadi.</div>
      <div class="facts"><span>Sizning rekordingiz: <b>${R.best ? (R.best / 1000).toFixed(2) + ' s' : '—'}</b></span><span>Bugun: <b>${R.laps}/${rc.maxLaps}</b> mukofotli davra</span></div>
      <div class="sec">Mukofotlar</div><div class="note">Har davra: <b>+${rc.lapCoins}</b> 🪙 (kuniga ${rc.maxLaps} ta) · shaxsiy rekord: <b>+${rc.pb}</b> · trassa rekordi: <b>+${rc.record}</b></div>
      <div class="sec">TOP-10</div>${raceRows(R.top)}
      ${S.me.veh.length ? '' : '<p></p><div class="note">Sizda transport yo‘q — Markazdagi <b>Garaj</b>dan oling.</div>'}`; },
    bind: () => { if (S.raceTop && !S.raceAsked) { S.raceAsked = true; send({ t: 'race_top' }); setTimeout(() => { S.raceAsked = false; }, 4000); } },
  },
  chat: {
    title: () => '💬 Chat',
    html: () => {
      const tabs = [['all', '🌍 Umumiy'], ['near', '📍 Yaqin'], ['friends', '👥 Do‘stlar'], ...(S.room ? [['house', '🏠 Uy']] : [])];
      if (!tabs.some(t => t[0] === S.chatTab)) S.chatTab = 'all';
      const mute = S.me.mute > 0;
      return `<div class="seg" id="ch-tabs" style="margin-bottom:8px">${tabs.map(([k, l]) => `<button data-v="${k}" class="${S.chatTab === k ? 'sel' : ''}">${l}</button>`).join('')}</div>
      <div class="chatlog" id="chatlog"></div>
      ${mute ? `<div class="note">🔇 Qoidabuzarlik uchun yana <b>${Math.ceil(S.me.mute / 60)} daqiqa</b> yoza olmaysiz.</div>` : `<div class="chatform"><input class="field" id="chat-in" maxlength="140" placeholder="${{ all: 'Hammaga yozing…', near: 'Yoningizdagilarga (40 m)…', friends: 'Do‘stlaringizga…', house: 'Uydagilarga…' }[S.chatTab]}" enterkeyhint="send"><button class="btn" id="chat-send">➤</button></div>`}
      <p style="margin:8px 0 0;font-size:11.5px;color:var(--muted)">Haqorat, reklama, havola, telefon raqam va taqiqlangan mavzular bloklanadi. Ismni bossangiz — profil va shikoyat.</p>`;
    },
    bind: b => { renderChatLog(); b.querySelector('#chat-send')?.addEventListener('click', sendChat); b.querySelectorAll('#ch-tabs button').forEach(x => x.onclick = () => { S.chatTab = x.dataset.v; openPanel('chat'); }); },
  },
  ...EXTRA_PANELS,
  ...PANELS16,
};
let draft = {}, shopTab = 'furniture', mapSel = null;
const CHTAG = { near: '<i class="cht">📍</i>', friends: '<i class="cht">👥</i>', house: '<i class="cht">🏠</i>' };
function renderChatLog() {
  const el = $('#chatlog'); if (!el) return; const tab = S.chatTab || 'all';
  const list = S.chatLog.filter(m => tab === 'all' || (m.ch || 'all') === tab);
  el.innerHTML = list.length ? list.map(m => `<div>${CHTAG[m.ch] || ''}<b ${m.id && m.id !== S.me.id ? `data-cp="${esc(m.id)}"` : ''}>${esc(m.name)}</b>${esc(m.text)}</div>`).join('') : '<div style="color:var(--muted)">Hali xabar yo‘q. Birinchi bo‘ling!</div>';
  el.querySelectorAll('[data-cp]').forEach(x => x.onclick = () => { if (S.players.has(x.dataset.cp)) openPanel('player', x.dataset.cp); else toast('O‘yinchi hozir onlayn emas', false); });
  el.scrollTop = el.scrollHeight;
}
function sendChat() { const i = $('#chat-in'); if (!i) return; const v = i.value.trim(); if (!v) return; send({ t: 'chat', text: v, ch: S.chatTab || 'all' }); i.value = ''; }
function shareInvite() {
  const txt = `One MARS’da men bilan birga o‘yna! 🚀 Bitta umumiy Mars shahri: uy qur, mashina hayda, do‘stlar bilan yur. Do‘st kodim: ${S.me.code}`;
  const url = `https://t.me/share/url?url=${encodeURIComponent('https://t.me/onesuperapp')}&text=${encodeURIComponent(txt)}`;
  try { if (tg?.openTelegramLink) return tg.openTelegramLink(url); } catch {}
  window.open(url, '_blank');
}

const distName = k => (DIST[k] ? DIST[k].icon + ' ' + DIST[k].name : '');
const allowNames = k => (C().districts?.[k]?.allow || []).map(s => (ICON[s] || '') + ' ' + C().houses[s].name).join(', ');
function plotFacts(p) {
  return `<div class="facts"><span>№<b>${p.no}</b></span><span>${distName(p.d)}</span><span>📐 ${C().plot_area || PLOT * PLOT} m²</span><span>📍 markazdan ${Math.round(Math.hypot(p.x, p.z))} m</span></div>`;
}
function plotCard(id) {
  const p = S.plots.map.get(id)?.data; if (!p) return '';
  const near = Math.hypot(p.x - S.pos.x, p.z - S.pos.z) < 40;
  const allow = `<p style="margin-top:6px"><small style="color:var(--muted)">Qurish mumkin: ${esc(allowNames(p.d))}</small></p>`;
  if (!p.owner) return `<div class="card"><h3>🏷️ Sotuvdagi yer · №${p.no}</h3>${plotFacts(p)}<div class="price">🪙 ${fmt(p.price)} <span class="chip ok">Sotuvda</span></div>${allow}
     <div style="display:flex;gap:8px;flex-wrap:wrap">${priceBtn('Sotib olish', p.price, 'id="pc-buy"')}${near ? '' : '<button class="btn small ghost" id="pc-go">Borish</button>'}</div></div>`;
  const mine = p.owner === S.me.id;
  const status = p.sale ? `<div class="price">🪙 ${fmt(p.sale)} <span class="chip ok">💰 Egasi sotmoqda</span></div>` : `<div><span class="chip">🔒 Sotilgan</span></div>`;
  return `<div class="card ${mine ? 'owned' : ''}"><h3>${p.house ? '🏠 ' + esc(p.house.name) : mine ? '🏷️ Sizning yeringiz' : '🏷️ Band yer'} · №${p.no}</h3>${plotFacts(p)}<p>Egasi: <b>${mine ? 'Siz' : esc(p.oname)}</b>${p.house ? ` · ${esc(C().houses[p.house.style]?.name || '')} · ${'⭐'.repeat(p.house.level || 1)} ${p.house.level || 1}-daraja` : ' · hali uy qurilmagan'}</p>${status}${allow}
    <div style="display:flex;gap:8px;flex-wrap:wrap">${!mine && p.sale ? priceBtn('💰 Sotib olish', p.sale, 'id="pc-buy2"') : ''}${mine ? '<button class="btn small" id="pc-home">🏠 Boshqarish</button>' : ''}${near ? '' : '<button class="btn small ghost" id="pc-go">Borish</button>'}${!mine && S.players.has(p.owner) ? '<button class="btn small ghost" id="pc-owner">Egasi profili</button>' : ''}</div></div>`;
}
function bindPlotCard(b, id) {
  b.querySelector('#pc-buy')?.addEventListener('click', () => send({ t: 'buy_plot', plot: id }));
  b.querySelector('#pc-buy2')?.addEventListener('click', () => { const p = S.plots.map.get(id).data; modal(`<h3>💰 Yer sotib olish</h3><p>№${p.no} ${p.house ? '“' + esc(p.house.name) + '” uyi bilan ' : ''}— <b style="color:var(--gold)">${fmt(p.sale)} tanga</b>. Egasi: <b>${esc(p.oname)}</b>.</p><div class="btns"><button class="btn ghost" id="b-no">Yo‘q</button><button class="btn" id="b-ok">Sotib olish</button></div>`, c => { c.querySelector('#b-no').onclick = closeModal; c.querySelector('#b-ok').onclick = () => { send({ t: 'buy_plot', plot: id, price: p.sale }); closeModal(); }; }); });
  b.querySelector('#pc-go')?.addEventListener('click', () => goTo('plot:' + id));
  b.querySelector('#pc-home')?.addEventListener('click', () => openPanel('home', id));
  b.querySelector('#pc-owner')?.addEventListener('click', () => openPanel('player', S.plots.map.get(id).data.owner));
}
let MAP_R = 190, mapMode = 'city';
function drawMap(cv) {
  const ctx = cv.getContext('2d'), W2 = cv.width, k = W2 / (MAP_R * 2), X = x => (x + MAP_R) * k;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#7a3b22'; ctx.fillRect(0, 0, W2, W2);
  ctx.setTransform(k, 0, 0, k, W2 / 2, W2 / 2);
  ctx.fillStyle = '#9a5234'; ctx.fillRect(-300, -300, 600, 600);
  ctx.fillStyle = '#a65434'; ctx.fillRect(-175, -175, 350, 350);
  drawDistricts(ctx, { alpha: 0.28 });
  ctx.fillStyle = '#6e3a26'; for (let i = -5; i <= 5; i++) { ctx.fillRect(-174, i * CELL - 3, 348, 6); ctx.fillRect(i * CELL - 3, -174, 6, 348); }
  for (const { data: p } of S.plots.map.values()) {
    ctx.fillStyle = !p.owner ? '#d39a70' : p.owner === S.me.id ? '#e9c27e' : p.sale ? '#4fd1c5' : '#8a6a9a';
    ctx.fillRect(p.x - PLOT / 2, p.z - PLOT / 2, PLOT, PLOT);
    if (DIST[p.d]) { ctx.strokeStyle = DIST[p.d].color; ctx.lineWidth = 2; ctx.strokeRect(p.x - PLOT / 2 + 1, p.z - PLOT / 2 + 1, PLOT - 2, PLOT - 2); }
    if (p.house) { ctx.fillStyle = '#2a1712'; ctx.beginPath(); ctx.arc(p.x, p.z - 3, 4, 0, 7); ctx.fill(); }
    if (mapSel?.plot === p.id) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; ctx.strokeRect(p.x - PLOT / 2, p.z - PLOT / 2, PLOT, PLOT); }
  }
  ctx.fillStyle = '#e6b18a'; ctx.beginPath(); ctx.arc(0, 0, 30, 0, 7); ctx.fill();
  for (const s of S.shops) { ctx.fillStyle = mapSel?.shop === s.key ? '#fff' : '#efe6da'; ctx.beginPath(); ctx.arc(s.x, s.z, 7, 0, 7); ctx.fill(); }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (mapMode === 'all') { ctx.setTransform(k, 0, 0, k, W2 / 2, W2 / 2); drawDistricts(ctx, { alpha: 0, labels: true, font: 13 / k }); ctx.setTransform(1, 0, 0, 1, 0, 0); }
  ctx.font = `700 ${Math.round(9 * k)}px system-ui`;
  for (const s of S.shops) ctx.fillText({ land: '🗺️', garage: '🚗', furniture: '🛒', jobs: '💼' }[s.key], X(s.x), X(s.z) + 1);
  for (const [k, P] of Object.entries(C().places || {})) if (k !== 'jobs') ctx.fillText({ service: '🔧', company: '🏗️', studio: '🎨', bazaar: '🧺', bank: '🏦' }[k], X(P.x), X(P.z) + 1);
  for (const [gx, gz] of C().greenhouses || []) ctx.fillText('🌱', X(gx), X(gz) + 1);
  for (const ch of S.chests.values()) ctx.fillText('💎', X(ch.x), X(ch.z) + 1);
  { const E = evNow(); if (E.active) ctx.fillText('🎉', X(E.e.x), X(E.e.z)); }
  // raqam va egasi ismi
  const fs = Math.max(9, Math.round(5.2 * k));
  for (const { data: p } of S.plots.map.values()) {
    const cx = X(p.x), cy = X(p.z);
    if (mapMode === 'city') {
      ctx.font = `700 ${fs}px system-ui`; ctx.fillStyle = p.owner ? '#fff6e8' : '#3a2219';
      ctx.fillText(p.sale ? '💰' + p.no : '№' + p.no, cx, cy - fs * 0.75);
      if (p.owner) { ctx.font = `600 ${fs}px system-ui`; const n = (p.owner === S.me.id ? 'Siz' : (p.oname || '')).slice(0, 8); ctx.fillText(n, cx, cy + fs * 0.6); }
      else { ctx.font = `600 ${fs * 0.9}px system-ui`; ctx.fillText(fmt(p.price), cx, cy + fs * 0.6); }
    }
  }
  if (mapMode === 'city') { ctx.font = `800 ${Math.round(8 * k)}px system-ui`; ctx.fillStyle = 'rgba(255,246,232,.85)'; for (const [kk, x, z] of [['lux', 85, -183], ['green', -85, -183], ['biz', 85, 183], ['social', -85, 183], ['hub', 0, -14]]) ctx.fillText(DIST[kk].icon + ' ' + DIST[kk].name, X(x), X(z)); }
  for (const f of S.me.friends) { const p = S.players.get(f.id); if (p && !p.hidden) { ctx.fillStyle = '#6cc58a'; ctx.beginPath(); ctx.arc(X(p.tx), X(p.tz), 9, 0, 7); ctx.fill(); } }
  if (S.me.job) { ctx.fillStyle = '#ffd27a'; ctx.beginPath(); ctx.arc(X(S.me.job.x), X(S.me.job.z), 11, 0, 7); ctx.fill(); }
  ctx.fillStyle = '#5fe3ff'; ctx.strokeStyle = '#1b0e0a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(X(Math.max(-MAP_R, Math.min(MAP_R, S.pos.x))), X(Math.max(-MAP_R, Math.min(MAP_R, S.pos.z))), 11, 0, 7); ctx.fill(); ctx.stroke();
}
function mapInfo(b) {
  const el = b.querySelector('#mapinfo'); if (!el) return;
  if (!mapSel) { el.className = 'note'; el.innerHTML = 'Uchastka yoki binoni bosing. Sotuvdagi yerni darhol sotib olishingiz mumkin.'; return; }
  if (mapSel.dist) { const d = DIST[mapSel.dist]; el.className = ''; el.innerHTML = `<div class="card"><h3>${d.icon} ${esc(d.name)}</h3><p>${esc(DIST_INFO[mapSel.dist])}</p><button class="btn small" id="mi-go">🚏 Borish</button></div>`; el.querySelector('#mi-go').onclick = () => goTo('d:' + mapSel.dist); return; }
  if (mapSel.shop) { const s = S.shops.find(x => x.key === mapSel.shop); el.className = ''; el.innerHTML = `<div class="card"><h3>${esc(s.name)}</h3><button class="btn small" id="mi-go">Borish</button></div>`; el.querySelector('#mi-go').onclick = () => goTo('shop:' + s.key); return; }
  el.className = ''; el.innerHTML = plotCard(mapSel.plot); bindPlotCard(el, mapSel.plot);
}
const yardCap = p => ((C().yard_up || [{ cap: 40 }])[p.yx || 0]?.cap || 40) + (p.mg?.length ? 40 : 0);
function yardB(p) { const b = [-12, 12, -12, 12]; for (const g of p.mg || []) { const o = S.plots.map.get(g)?.data; if (!o) continue; const dx = o.x - p.x, dz = o.z - p.z; b[0] = Math.min(b[0], dx - 12); b[1] = Math.max(b[1], dx + 12); b[2] = Math.min(b[2], dz - 12); b[3] = Math.max(b[3], dz + 12); } return b; }
const plotIJ = id => { const m = /^p(-?\d+)_(-?\d+)$/.exec(id); return m ? [+m[1], +m[2]] : null; };
function mergeHtml(p) {
  if (p.mg?.length) return `<div class="sec">🧩 Katta yer</div><div class="note">№${p.no} + ${p.mg.map(g => '№' + (S.plots.map.get(g)?.data.no || '?')).join(', ')} — bitta katta yer. Hovli ikki baravar keng, yana 40 ta buyum sig‘adi. Sotilsa, ikkalasi birga sotiladi.</div><p></p><button class="btn small ghost" data-unmg="${p.id}">✂️ Yana ikkiga ajratish</button>`;
  const a = plotIJ(p.id); if (!a) return '';
  const nb = myPlots().filter(q => q.id !== p.id && !q.mg && !q.mt && !(q.house && p.house) && (() => { const b = plotIJ(q.id); return b && Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) === 1; })());
  if (!nb.length) return '';
  return `<div class="sec">🧩 Yerlarni birlashtirish</div><p style="margin:0 0 6px;font-size:12px;color:var(--muted)">Yonma-yon yeringiz bor — ikkalasini bitta katta yerga aylantiring (oradagi yo‘l ham hovliga qo‘shiladi).</p><div style="display:flex;gap:8px;flex-wrap:wrap">${nb.map(q => priceBtn(`🧩 №${q.no} bilan birlashtirish`, C().merge_fee || 500, `data-mg="${p.id},${q.id}"`)).join('')}</div>`;
}
function plotOwnedCard(p, focus) {
  if (p.mt) { const A = S.plots.map.get(p.mt)?.data; return `<div class="card ${focus === p.id ? 'sel' : ''}" style="margin-top:10px"><h3>🧩 Katta yerning qismi · №${p.no}</h3>${plotFacts(p)}<p>Bu yer №${A?.no || '?'} bilan birlashtirilgan. Boshqaruv o‘sha asosiy yer kartasida.</p><button class="btn small ghost" data-go="${p.id}">📍 Borish</button></div>`; }
  const allow = C().districts?.[p.d]?.allow || Object.keys(C().houses);
  const H = Object.fromEntries(Object.entries(C().houses).filter(([k, v]) => (v.owner_only ? S.me.owner : (allow.includes(k) || S.me.owner)) || p.house?.style === k));
  if (!H[buildDraft.style]) buildDraft.style = Object.keys(H)[0];
  let h = `<div class="card ${focus === p.id ? 'sel' : ''}" style="margin-top:10px"><h3>${p.house ? '🏠 ' + esc(p.house.name) : '🏷️ Bo‘sh yer'} · №${p.no}</h3>${plotFacts(p)}<p>${p.house ? `${esc(H[p.house.style].name)} · 🏢 ${p.house.level || 1} qavatli` : 'Tayyor loyiha tanlang yoki noldan o‘zingiz quring (🧱 Erkin qurilish)'}</p>`;
  if (p.house?.style === 'custom') h += `<p></p><button class="btn gold" data-bld="${p.id}" style="width:100%">🧱 Quruvchi rejimi · ${(p.build || []).length}/${C().max_pieces} qism</button><p></p>`;
  if (!p.house) {
    h += `<div class="grid" style="grid-template-columns:repeat(2,1fr)">${Object.entries(H).map(([k, v]) => `<button class="card ${buildDraft.style === k ? 'sel' : ''}" data-style="${k}" data-plot="${p.id}" style="text-align:left;border:0"><div class="ic">${ICON[k]}</div><h3>${esc(v.name)}</h3><div class="price">${v.owner_only ? '👑 Faqat siz uchun' : v.free ? 'Bepul · qismlar alohida' : '🪙 ' + fmt(v.price)}</div></button>`).join('')}</div>
      <div class="sec">Rang</div><div class="swatches">${HOUSE_COLORS.map(c => `<button class="sw ${buildDraft.color === c ? 'sel' : ''}" data-bcolor="${c}" style="background:${c}"></button>`).join('')}</div>
      <div class="sec">Uy nomi</div><input class="field" data-bname="${p.id}" maxlength="24" placeholder="${esc(S.me.name)} uyi" value="${esc(buildDraft.name || '')}">
      <p></p>${priceBtn('🏗️ Qurish', H[buildDraft.style].price, `data-build="${p.id}"`)}${mergeHtml(p)}`;
  } else {
    const lvl = p.house.level || 1; const up = lvl < 3 ? Math.floor((p.house.style === 'custom' ? 600 : H[p.house.style].price) * C().upgrade[String(lvl + 1)]) : 0;
    h += `<div class="sec">Nomi va rangi</div><div class="chatform"><input class="field" data-hname="${p.id}" maxlength="24" value="${esc(p.house.name)}"><button class="btn small" data-hsave="${p.id}">Saqlash</button></div><p></p>
      <div class="swatches">${HOUSE_COLORS.map(c => `<button class="sw ${p.house.color === c ? 'sel' : ''}" data-hcolor="${c}" data-plot="${p.id}" style="background:${c}"></button>`).join('')}</div>
      <div class="sec">Hovli</div><button class="btn gold" data-yard="${p.id}" style="width:100%">🌳 Hovlini bezash · ${(p.yard || []).length}/${yardCap(p)}</button>${(() => { const U = (C().yard_up || [])[(p.yx || 0) + 1]; return U ? `<p></p>${priceBtn(`🌳 Hovlini kengaytirish → ${U.cap + (p.mg?.length ? 40 : 0)} ta buyum`, U.price, `data-yup="${p.id}"`)}` : '<p style="margin:6px 0 0;font-size:12px;color:var(--muted)">🌳 Hovli eng katta darajada.</p>'; })()}${mergeHtml(p)}
      ${guardHtml(p)}
      <div class="sec">Kim kira oladi</div>${accSeg(`data-accs="${p.id}"`, p.access)}
      <p style="margin:6px 0 0;font-size:12px;color:var(--muted)">Taklif qilingan mehmonlar har doim kira oladi. Mehmonlar buyumlarni o‘zgartira yoki olib keta olmaydi — faqat ko‘radi va suhbatlashadi.</p>
      <p></p><div style="display:flex;gap:8px;flex-wrap:wrap">${lvl < 3 ? priceBtn(`🏗️ ${lvl + 1}-qavatni qurish`, up, `data-up="${p.id}"`) : '<span class="chip">🏢 Eng baland — 3 qavat</span>'}<button class="btn small ghost" data-go="${p.id}">📍 Borish</button></div>
      ${p.house.style === 'palace' ? '' : `<div class="sec">💰 Yerni sotish</div>${p.sale ? `<div class="note">Sotuvda: <b style="color:var(--gold)">${fmt(p.sale)} tanga</b>. Kim birinchi sotib olsa, tanga sizga tushadi.</div><p></p><button class="btn small ghost" data-unsell="${p.id}">Sotuvdan olish</button>` : `<div class="chatform"><input class="field" type="number" min="1" max="10000000" data-sellp="${p.id}" placeholder="Narx (tanga)"><button class="btn small" data-sell="${p.id}">Sotuvga qo‘yish</button></div><p></p><div class="note">Uy, mebel va bezaklar ham yer bilan birga o‘tadi.</div>`}`}
      <details style="margin-top:10px"><summary style="color:var(--muted);font-size:13px">Uslubni o‘zgartirish</summary><div class="grid" style="grid-template-columns:repeat(2,1fr);margin-top:8px">${Object.entries(H).filter(([k]) => k !== p.house.style).map(([k, v]) => { const cost = Math.max(0, v.price - Math.floor(H[p.house.style].price / 2)); return `<div class="card"><h3>${ICON[k]} ${esc(v.name)}</h3>${priceBtn('Qayta qurish', cost, `data-rebuild="${k}" data-plot="${p.id}"`)}</div>`; }).join('')}</div></details>`;
  }
  return h + '</div>';
}
const buildDraft = { style: 'dome', color: '#e8a060', name: '' };
function bindHome(b) {
  b.querySelector('#h-daily')?.addEventListener('click', () => send({ t: 'daily' }));
  b.querySelector('#h-map')?.addEventListener('click', () => openPanel('map'));
  b.querySelector('#h-q')?.addEventListener('click', () => openPanel('prog'));
  b.querySelector('#h-bank')?.addEventListener('click', () => openPanel('bank'));
  b.querySelector('#h-boz')?.addEventListener('click', () => openPanel('bozor'));
  b.querySelector('#h-gar')?.addEventListener('click', () => openPanel('garage'));
  b.querySelector('#h-mkt')?.addEventListener('click', () => openPanel('market'));
  b.querySelector('#h-pets')?.addEventListener('click', () => openPanel('market', 'hayvon'));
  b.querySelector('#h-drone')?.addEventListener('click', () => { closePanel(); startDrone(); });
  b.querySelectorAll('[data-petf]').forEach(x => x.onclick = () => { haptic(); send({ t: 'pet_mode', k: x.dataset.petf, follow: x.dataset.on === '1' }); });
  b.querySelectorAll('[data-ghire]').forEach(x => x.onclick = () => { haptic('medium'); send({ t: 'guard_buy', plot: x.dataset.ghire }); });
  b.querySelectorAll('[data-gfire]').forEach(x => x.onclick = () => send({ t: 'guard_fire', plot: x.dataset.gfire }));
  b.querySelectorAll('[data-yup]').forEach(x => x.onclick = () => send({ t: 'yard_up', plot: x.dataset.yup }));
  b.querySelectorAll('[data-mg]').forEach(x => x.onclick = () => { const [a, b2] = x.dataset.mg.split(','); send({ t: 'merge', a, b: b2 }); });
  b.querySelectorAll('[data-unmg]').forEach(x => x.onclick = () => send({ t: 'unmerge', plot: x.dataset.unmg }));
  b.querySelectorAll('[data-style]').forEach(x => x.onclick = () => { buildDraft.style = x.dataset.style; openPanel('home', x.dataset.plot, true); });
  b.querySelectorAll('[data-bcolor]').forEach(x => x.onclick = () => { buildDraft.color = x.dataset.bcolor; b.querySelectorAll('[data-bcolor]').forEach(y => y.classList.toggle('sel', y === x)); });
  b.querySelectorAll('[data-bname]').forEach(x => x.oninput = () => { buildDraft.name = x.value; });
  b.querySelectorAll('[data-build]').forEach(x => x.onclick = () => { send({ t: 'build', plot: x.dataset.build, style: buildDraft.style, color: buildDraft.color, name: buildDraft.name.trim() }); buildDraft.name = ''; });
  b.querySelectorAll('[data-hsave]').forEach(x => x.onclick = () => { const v = b.querySelector(`[data-hname="${x.dataset.hsave}"]`).value.trim(); if (v) send({ t: 'house_edit', plot: x.dataset.hsave, name: v }); });
  b.querySelectorAll('[data-hcolor]').forEach(x => x.onclick = () => send({ t: 'house_edit', plot: x.dataset.plot, color: x.dataset.hcolor }));
  b.querySelectorAll('[data-yard]').forEach(x => x.onclick = () => startYard(x.dataset.yard));
  b.querySelectorAll('[data-accs]').forEach(g => g.querySelectorAll('[data-acc]').forEach(x => x.onclick = () => send({ t: 'house_access', plot: g.dataset.accs, access: x.dataset.acc })));
  b.querySelectorAll('[data-up]').forEach(x => x.onclick = () => send({ t: 'upgrade', plot: x.dataset.up }));
  b.querySelectorAll('[data-go]').forEach(x => x.onclick = () => goTo('plot:' + x.dataset.go));
  b.querySelectorAll('[data-rebuild]').forEach(x => x.onclick = () => send({ t: 'build', plot: x.dataset.plot, style: x.dataset.rebuild }));
  b.querySelectorAll('[data-bld]').forEach(x => x.onclick = () => startBuilder(x.dataset.bld));
  b.querySelectorAll('[data-unsell]').forEach(x => x.onclick = () => send({ t: 'plot_unsell', plot: x.dataset.unsell }));
  b.querySelectorAll('[data-sell]').forEach(x => x.onclick = () => { const v = Math.floor(+b.querySelector(`[data-sellp="${x.dataset.sell}"]`).value); if (!(v >= 1)) return toast('Narx yozing', false); send({ t: 'plot_sell', plot: x.dataset.sell, price: v }); });
}

// ---------------------------------------------------------------- minikarta
const mm = $('#minimap'), mctx = mm.getContext('2d');
function drawMini() {
  const R = 70, k = mm.width / (R * 2), cx = mm.width / 2;
  mctx.save(); mctx.clearRect(0, 0, mm.width, mm.width);
  mctx.beginPath(); mctx.arc(cx, cx, cx, 0, 7); mctx.clip();
  mctx.fillStyle = '#9a4d2f'; mctx.fillRect(0, 0, mm.width, mm.width);
  mctx.translate(cx, cx); mctx.rotate(S.camYaw); mctx.scale(k, k); mctx.translate(-S.pos.x, -S.pos.z);
  drawDistricts(mctx, { alpha: 0.3 });
  mctx.fillStyle = '#6e3a26';
  for (let i = -5; i <= 5; i++) { mctx.fillRect(-175, i * CELL - 4, 350, 8); mctx.fillRect(i * CELL - 4, -175, 8, 350); }
  for (const { data: p } of S.plots.map.values()) {
    if (Math.abs(p.x - S.pos.x) > R + 20 || Math.abs(p.z - S.pos.z) > R + 20) continue;
    mctx.fillStyle = !p.owner ? '#cf8d63' : p.owner === S.me?.id ? '#e9c27e' : p.sale ? '#4fd1c5' : '#8a6a9a';
    mctx.fillRect(p.x - PLOT / 2, p.z - PLOT / 2, PLOT, PLOT);
  }
  mctx.fillStyle = '#e6b18a'; mctx.beginPath(); mctx.arc(0, 0, 30, 0, 7); mctx.fill();
  mctx.fillStyle = '#efe6da'; for (const s of S.shops) { mctx.beginPath(); mctx.arc(s.x, s.z, 6, 0, 7); mctx.fill(); }
  const now = Date.now() / 1000 + S.skew;
  mctx.fillStyle = '#5fe3ff'; for (const n of S.nodes.list) if (n && n.ready <= now && Math.abs(n.x - S.pos.x) < R && Math.abs(n.z - S.pos.z) < R) { mctx.beginPath(); mctx.arc(n.x, n.z, 2.5, 0, 7); mctx.fill(); }
  const fr = new Set((S.me?.friends || []).map(f => f.id));
  for (const [id, p] of S.players) if (!p.hidden) { mctx.fillStyle = fr.has(id) ? '#6cc58a' : '#fff6e8'; mctx.beginPath(); mctx.arc(p.tx, p.tz, 3, 0, 7); mctx.fill(); }
  if (S.me?.job) { mctx.fillStyle = '#ffd27a'; mctx.beginPath(); mctx.arc(S.me.job.x, S.me.job.z, 5, 0, 7); mctx.fill(); }
  mctx.fillStyle = '#5fe3ff'; for (const ch of S.chests.values()) { mctx.beginPath(); mctx.arc(ch.x, ch.z, 4.5, 0, 7); mctx.fill(); }
  mctx.restore();
  mctx.save(); mctx.translate(cx, cx); mctx.rotate(-S.ry + S.camYaw + Math.PI);
  mctx.fillStyle = '#5fe3ff'; mctx.strokeStyle = '#1b0e0a'; mctx.lineWidth = 2; mctx.beginPath(); mctx.moveTo(0, -9); mctx.lineTo(6, 7); mctx.lineTo(0, 3); mctx.lineTo(-6, 7); mctx.closePath(); mctx.fill(); mctx.stroke();
  mctx.restore();
  const p = S.plots.at(S.pos.x, S.pos.z);
  const r = Math.hypot(S.pos.x, S.pos.z);
  const dk = districtAt(S.pos.x, S.pos.z);
  $('#where').textContent = (p ? (p.house ? '🏠 ' + p.house.name : p.owner ? (p.owner === S.me?.id ? 'Sizning yeringiz' : p.oname + ' yeri') : `№${p.no} · sotuvda`) + '\n' : '') + (dk ? DIST[dk].icon + ' ' + DIST[dk].name : r > 300 || Math.pow(S.pos.x ** 4 + S.pos.z ** 4, 0.25) > 300 ? '💎 Kon hududi' : 'Mars shahri');
}

// ---------------------------------------------------------------- tumanlar, poyga, foto, uy kartasi
const DIST_INFO = {
  hub: 'Shahar markazi: do‘konlar, kafe, favvoralar, bog‘, e’lonlar taxtasi va One MARS HQ.',
  lux: 'Katta villalar, basseynli uylar, katta garajlar va qimmat mashinalar parkovkasi.',
  green: 'Bog‘lar, issiqxonalar, daraxtlar, ferma dalalari, ko‘l va dam olish maskani.',
  biz: 'Kelajakda foydalanuvchi bizneslari: avto servis, studiya, qurilish, do‘kon.',
  social: 'Do‘stlar bilan uchrashuv, konsert sahnasi, raqs maydonchasi va foto nuqtalar.',
  race: 'Mashina va mototsikl trassasi, sinov maydoni, reyting va mukofotlar.',
};
const ago = at => { const d = Math.max(0, Date.now() / 1000 + S.skew - at); return d < 60 ? 'hozirgina' : d < 3600 ? Math.floor(d / 60) + ' daqiqa oldin' : d < 86400 ? Math.floor(d / 3600) + ' soat oldin' : Math.floor(d / 86400) + ' kun oldin'; };
const raceRows = top => top?.length ? top.map((r, i) => `<div class="row"><b style="width:26px">${['🥇', '🥈', '🥉'][i] || i + 1 + '.'}</b><div class="grow"><b>${esc(r.name)}</b></div><b style="color:var(--gold)">${(r.ms / 1000).toFixed(2)} s</b></div>`).join('') : '<div class="note">Hali hech kim davra yurmagan. Birinchi bo‘ling!</div>';
function raceMsg(m) {
  const el = $('#racehud');
  if (m.s === 'start') { S.race = { t0: performance.now(), n: 0 }; el.hidden = false; haptic('medium'); }
  else if (m.s === 'cp' && S.race) { S.race.n = m.n; haptic(); }
  else if (m.s === 'lap') { S.race = { t0: performance.now(), n: 0 }; el.hidden = false; S.raceTop = null; haptic('heavy'); }
  else if (m.s === 'stop') { S.race = null; el.hidden = true; }
}
let hcardKey = '';
function houseCard() {
  const el = $('#hcard');
  let best = null, bd = 19;
  if (!S.builder) for (const { data: p } of S.plots.map.values()) { if (!p.house) continue; const d = Math.hypot(p.x - S.pos.x, p.z - S.pos.z); if (d < bd) { bd = d; best = p; } }
  if (!best) { if (hcardKey) { el.hidden = true; hcardKey = ''; } return; }
  const mine = best.owner === S.me.id, E0 = evNow(), voting = E0.active && E0.e.vote && !mine && bd < 28, key = JSON.stringify([best.id, best.house, best.oname, mine, voting, S.voted]);
  if (key === hcardKey) return; hcardKey = key;
  const lv = best.house.level || 1;
  el.innerHTML = `<div class="hc-t">🏠 ${esc(best.house.name)}</div><div class="hc-s">${mine ? 'Sizning uyingiz' : 'Egasi: <b>' + esc(best.oname || 'Marslik') + '</b>'} · 🏢 ${lv} qavatli</div><button class="btn small" id="hc-go">${mine ? '🚪 Kirish' : '👋 Tashrif'}</button>${voting ? (S.voted === E0.slot ? ' <span class="chip ok">🗳️ Ovoz berdingiz</span>' : ' <button class="btn small gold" id="hc-vote">🗳️ Ovoz</button>') : ''}`;
  el.hidden = false;
  el.querySelector('#hc-vote')?.addEventListener('click', () => { haptic('medium'); send({ t: 'vote', plot: best.id }); S.voted = evNow().slot; hcardKey = ''; });
  el.querySelector('#hc-go').onclick = () => { haptic(); setVeh(null); send({ t: 'mv', x: S.pos.x, z: S.pos.z, ry: S.ry, v: null, a: 0 }); send({ t: 'visit', plot: best.id }); };
}
function takePhoto() { if (S.photoReq) return; S.photoReq = true; }
function photoShot() {
  S.photoReq = false;
  const fx = Math.sin(S.ry), fz = Math.cos(S.ry), y = heightAt(S.pos.x, S.pos.z);
  camera.position.set(S.pos.x + fx * 5.2, y + 2.1, S.pos.z + fz * 5.2); camera.lookAt(S.pos.x, y + 1.3, S.pos.z);
  if (meBody?.lbl) meBody.lbl.visible = false;
  renderer.render(scene, camera);
  let url = '';
  try { url = canvas.toDataURL('image/jpeg', 0.9); } catch {}
  if (meBody?.lbl) meBody.lbl.visible = true;
  haptic('heavy');
  if (!url) return toast('Surat olinmadi', false);
  modal(`<h3>📸 Mars surati</h3><img src="${url}" alt="" style="width:100%;border-radius:12px;display:block"><p style="font-size:13px;color:var(--muted)">Rasmni bosib turing va saqlang yoki yuklab oling.</p><div class="btns"><a class="btn ghost" download="olam-mars.jpg" href="${url}">⬇️ Yuklab olish</a><button class="btn" id="ph-ok">Yopish</button></div>`, c => { c.querySelector('#ph-ok').onclick = closeModal; });
}

// ---------------------------------------------------------------- erkin qurilish (quruvchi rejimi)
const ghostGrp = new THREE.Group(); scene.add(ghostGrp);
let ghostBox = null;
function startBuilder(id) {
  const p = S.plots.map.get(id)?.data; if (!p || p.owner !== S.me.id || p.house?.style !== 'custom') return;
  closePanel(); setVeh(null);
  S.builder = { plot: id, px: p.x, pz: p.z, ghost: null, sel: -1 };
  S.camPitch = 0.85; S.camYaw = 0;
  ['#joy', '#actions', '#minimap', '#where', '#hcard', '#evbar'].forEach(q => $(q).hidden = true);
  const hp = S.plots.map.get(id); if (hp?.hlbl) hp.hlbl.visible = false;
  renderBuilder();
}
function stopBuilder() {
  const hp = S.builder && S.plots.map.get(S.builder.plot); if (hp?.hlbl) hp.hlbl.visible = true;
  clearGhost(); S.builder = null; unhidePieces();
  ['#joy', '#actions', '#minimap', '#where'].forEach(q => $(q).hidden = false);
  $('#editbar').hidden = true; S.camPitch = 0.5; hcardKey = ''; evKey = '';
}
function clearGhost() { ghostGrp.clear(); ghostBox = null; const B = S.builder; if (B) { B.ghost = null; B.sel = -1; } unhidePieces(); }
function unhidePieces() { for (const p of S.plots.map.values()) p.yard?.forEach(e => { e.visible = true; }); if (!S.builder) { for (const p of S.plots.map.values()) p.house?.children.forEach(c => { c.visible = true; }); return; } const ph = S.plots.map.get(S.builder.plot)?.house; ph?.children.forEach(c => { c.visible = true; }); }
function drawGhost() {
  const B = S.builder, g = B?.ghost; ghostGrp.clear(); if (!g) return;
  const p = S.plots.map.get(B.plot).data;
  let m;
  if (B.mode === 'yard') { m = exterior(g.k); m.position.set(g.x, 0, g.z); m.rotation.y = g.r * Math.PI / 4; }
  else { m = piece(g.k, p.house.color); m.position.set(g.x, g.y, g.z); m.rotation.y = g.r; m.scale.set(...g.s); }
  ghostGrp.position.set(B.px, 0, B.pz); ghostGrp.add(m);
  ghostBox = new THREE.BoxHelper(m, 0xffd27a); ghostGrp.add(ghostBox);
  ghostGrp.updateMatrixWorld(true); ghostBox.update();
}
const snap = (v, st = 0.25) => Math.round(v / st) * st;
function nudge(dx, dz) {
  const g = S.builder?.ghost; if (!g) return;
  // kameraga nisbatan yo'nalish (90° ga yaxlitlangan)
  const yaw = Math.round(S.camYaw / (Math.PI / 2)) * (Math.PI / 2);
  const fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
  const YB = S.builder.mode === 'yard' ? yardB(S.plots.map.get(S.builder.plot)?.data || {}) : [-12.5, 12.5, -12.5, 12.5];
  g.x = Math.max(YB[0], Math.min(YB[1], snap(g.x + (rx * dx + fx * dz) * 0.5)));
  g.z = Math.max(YB[2], Math.min(YB[3], snap(g.z + (rz * dx + fz * dz) * 0.5)));
  drawGhost(); renderBuilder();
}
function renderBuilder() {
  const B = S.builder, eb = $('#editbar'); if (!B) return;
  if (B.mode === 'yard') return renderYardBar();
  const p = S.plots.map.get(B.plot)?.data; if (!p || p.owner !== S.me.id || p.house?.style !== 'custom') { stopBuilder(); return; }
  eb.hidden = false;
  const P = C().pieces, g = B.ghost, n = (p.build || []).length;
  const ctl = g ? `<div class="eb-items bctl">
      <button class="chip" data-mv="-1,0">◀</button><button class="chip" data-mv="0,1">▲</button><button class="chip" data-mv="0,-1">▼</button><button class="chip" data-mv="1,0">▶</button>
      <button class="chip" data-y="0.5">⤒ Yuqori</button><button class="chip" data-y="-0.5">⤓ Past</button>
      <button class="chip" data-rot="-1">⟲ 15°</button><button class="chip" data-rot="1">⟳ 15°</button><button class="chip" data-rot="6">↻ 90°</button>
      <button class="chip" data-sc="-0.1">➖ Kichik</button><button class="chip" data-sc="0.1">➕ Katta</button>
      <button class="chip" data-len="-0.25">↔ Qisqa</button><button class="chip" data-len="0.25">↔ Uzun</button>
    </div>
    <div class="eb-items" style="margin-top:6px"><button class="btn small" id="b-ok">${B.sel >= 0 ? '✓ Saqlash' : `✓ Qo‘yish · 🪙${P[g.k].price}`}</button>${B.sel >= 0 ? '<button class="btn small ghost" id="b-del">🗑 O‘chirish</button>' : ''}<button class="btn small ghost" id="b-cancel">✕ Bekor</button>
      <span class="note" style="padding:6px 8px">${(P[g.k] || {}).name} · x ${g.x} · y ${g.y} · z ${g.z} · ${Math.round(g.r * 180 / Math.PI)}° · ×${g.s[1].toFixed(1)}</span></div>` : '';
  eb.innerHTML = `<div class="eb-head"><span>🧱 <b>Quruvchi</b> · ${n}/${C().max_pieces} qism · ${g ? (B.sel >= 0 ? 'qismni o‘zgartiring' : 'joyini tanlang') : 'qism tanlang yoki qurilgan qismni bosing'}</span><button class="btn small" id="b-exit">✓ Tayyor</button></div>
    <div class="eb-items">${Object.entries(P).map(([k, v]) => `<button class="chip ${g && B.sel < 0 && g.k === k ? 'sel' : ''}" data-pc="${k}">${ICON[k] || ''} ${esc(v.name)} <small>🪙${v.price}</small></button>`).join('')}</div>${ctl}
    ${g ? '' : '<div class="note" style="margin-top:6px">Tartib: devorlar → xonalar → eshik va derazalar → tom. Kamerani barmoq bilan aylantiring. Uchastkani bossangiz qism o‘sha joyga ko‘chadi.</div>'}`;
  eb.querySelector('#b-exit').onclick = stopBuilder;
  eb.querySelectorAll('[data-pc]').forEach(x => x.onclick = () => { unhidePieces(); const prev = B.ghost, wasNew = B.sel < 0; B.sel = -1; B.ghost = { k: x.dataset.pc, x: prev ? prev.x : 0, y: prev && wasNew ? prev.y : 0, z: prev ? prev.z : 0, r: prev ? prev.r : 0, s: [1, 1, 1] }; if (x.dataset.pc === 'ceiling' || x.dataset.pc === 'roof' || x.dataset.pc === 'balcony') B.ghost.y = Math.max(B.ghost.y, 3); drawGhost(); renderBuilder(); });
  if (!g) return;
  eb.querySelectorAll('[data-mv]').forEach(x => x.onclick = () => { const [a, b] = x.dataset.mv.split(',').map(Number); nudge(a, b); });
  eb.querySelectorAll('[data-y]').forEach(x => x.onclick = () => { g.y = Math.max(0, Math.min(15, snap(g.y + +x.dataset.y))); drawGhost(); renderBuilder(); });
  eb.querySelectorAll('[data-rot]').forEach(x => x.onclick = () => { const k = +x.dataset.rot; g.r = Math.round(((g.r + (k === 6 ? Math.PI / 2 : k * Math.PI / 12)) % (Math.PI * 2)) * 100) / 100; drawGhost(); renderBuilder(); });
  eb.querySelectorAll('[data-sc]').forEach(x => x.onclick = () => { const f = +x.dataset.sc; g.s = g.s.map((v, i) => Math.max(0.25, Math.min(4, Math.round((v + f) * 100) / 100))); drawGhost(); renderBuilder(); });
  eb.querySelectorAll('[data-len]').forEach(x => x.onclick = () => { g.s[0] = Math.max(0.25, Math.min(4, Math.round((g.s[0] + +x.dataset.len) * 100) / 100)); drawGhost(); renderBuilder(); });
  eb.querySelector('#b-cancel').onclick = () => { clearGhost(); renderBuilder(); };
  eb.querySelector('#b-del')?.addEventListener('click', () => { send({ t: 'piece_del', plot: B.plot, i: B.sel, k: g.k }); clearGhost(); });
  eb.querySelector('#b-ok').onclick = () => {
    const msg = { plot: B.plot, k: g.k, x: g.x, y: g.y, z: g.z, r: g.r, s: g.s };
    if (B.sel >= 0) { send({ t: 'piece_set', i: B.sel, ...msg }); clearGhost(); }
    else {
      if (!coinsOk(P[g.k].price)) return toast('Tanga yetmaydi', false);
      send({ t: 'piece_add', ...msg }); haptic('medium');
      // keyingi qism davom etsin: devor kabi qismlarni o'z uzunligi bo'yicha suramiz
      const len = (g.k === 'garage' ? 6 : g.k === 'column' ? 2 : 4) * g.s[0];
      g.x = Math.max(-12.5, Math.min(12.5, snap(g.x + Math.cos(g.r) * len))); g.z = Math.max(-12.5, Math.min(12.5, snap(g.z - Math.sin(g.r) * len)));
      drawGhost(); renderBuilder();
    }
  };
}
function builderTap() {
  const B = S.builder; const pl = S.plots.map.get(B.plot); if (!pl) return;
  if (B.mode === 'yard') {
    const hit = ray.intersectObjects(pl.yard || [], true)[0];
    if (hit) { let o = hit.object; while (o && o.userData.yi === undefined) o = o.parent; const y = o && pl.data.yard?.[o.userData.yi]; if (y) { unhidePieces(); B.sel = o.userData.yi; B.ghost = { k: y[0], x: y[1], z: y[2], r: y[3] || 0 }; o.visible = false; drawGhost(); renderBuilder(); haptic(); return; } }
    const gh = ray.intersectObject(W.ground, false)[0];
    if (gh && B.ghost) { const lx = gh.point.x - B.px, lz = gh.point.z - B.pz, YB = yardB(pl.data); if (lx > YB[0] - 0.5 && lx < YB[1] + 0.5 && lz > YB[2] - 0.5 && lz < YB[3] + 0.5) { B.ghost.x = Math.max(YB[0], Math.min(YB[1], snap(lx, 0.5))); B.ghost.z = Math.max(YB[2], Math.min(YB[3], snap(lz, 0.5))); drawGhost(); renderBuilder(); } }
    return;
  }
  if (pl.house) {
    const hit = ray.intersectObjects(pl.house.children, true)[0];
    if (hit) {
      let o = hit.object; while (o && o.parent !== pl.house) o = o.parent;
      const i = pl.house.children.indexOf(o), b = pl.data.build?.[i];
      if (i >= 0 && b) { unhidePieces(); B.sel = i; B.ghost = { k: b[0], x: b[1], y: b[2], z: b[3], r: b[4], s: [b[5], b[6], b[7]] }; o.visible = false; drawGhost(); renderBuilder(); haptic(); return; }
    }
  }
  const gh = ray.intersectObject(W.ground, false)[0];
  if (gh && B.ghost) { const lx = gh.point.x - B.px, lz = gh.point.z - B.pz; if (Math.abs(lx) < 13 && Math.abs(lz) < 13) { B.ghost.x = snap(lx, 0.5); B.ghost.z = snap(lz, 0.5); drawGhost(); renderBuilder(); } }
}

// ---------------------------------------------------------------- onlayn soni (serverdan, real)
function setOnline() { const n = S.online || 1; $('#online').innerHTML = `<i class="bdot"></i>${n}`; const b = $('#on-badge'); if (b) { b.textContent = n; b.hidden = false; } }

// ---------------------------------------------------------------- uy hayvonlari: orqangizdan yuradi
const petMap = new Map();
function petStep(g, tx, tz, faceRy, dt, t, yAt) {
  const dx = tx - g.position.x, dz = tz - g.position.z, d = Math.hypot(dx, dz); let sp = 0;
  if (d > 30) { g.position.x = tx; g.position.z = tz; }
  else if (d > 0.25) { sp = Math.min(d * 4, 14); const k = Math.min(1, sp * dt / d); g.position.x += dx * k; g.position.z += dz * k; let a = Math.atan2(dx, dz) - g.rotation.y; a = Math.atan2(Math.sin(a), Math.cos(a)); g.rotation.y += a * Math.min(1, dt * 10); }
  else if (faceRy !== null) { let a = faceRy - g.rotation.y; a = Math.atan2(Math.sin(a), Math.cos(a)); g.rotation.y += a * Math.min(1, dt * 3); }
  g.position.y = yAt ? yAt(g.position.x, g.position.z) : 0;
  animatePet(g, sp, t);
}
function petsFrame(dt, t) {
  const want = new Map();
  if (S.me?.pet && meBody && !S.veh && !S.ride) want.set(S.me.id, [S.me.pet, meBody.root]);
  for (const [id, p] of S.players) if (!p.hidden && p.info.pet && !p.info.v && !p.ride) want.set(id, [p.info.pet, p.body.root]);
  for (const [id, o] of petMap) if (want.get(id)?.[0] !== o.kind) { scene.remove(o.g); petMap.delete(id); }
  for (const [id, [kind, root]] of want) {
    let o = petMap.get(id);
    if (!o) { const g = pet(kind); g.position.set(root.position.x - Math.sin(root.rotation.y) * 1.6, 0, root.position.z - Math.cos(root.rotation.y) * 1.6); scene.add(g); o = { g, kind }; petMap.set(id, o); }
    const ry = root.rotation.y;
    petStep(o.g, root.position.x - Math.sin(ry) * 1.5 + Math.cos(ry) * 0.8, root.position.z - Math.cos(ry) * 1.5 - Math.sin(ry) * 0.8, ry, dt, t, heightAt);
  }
}
// uy ichida: uyda yashaydigan hayvonlar aylanib yuradi, sizniki orqangizdan
const roomPetGrp = new THREE.Group(); roomScene.add(roomPetGrp);
const roomPets = []; let roomPetKey = '';
function roomPetsSync() {
  roomPetGrp.clear(); roomPets.length = 0; if (!S.room) { roomPetKey = ''; return; }
  const home = S.plots.map.get(S.room.plot)?.data?.pets || S.room.pets || [];
  roomPetKey = JSON.stringify([S.room.plot, home, S.me?.pet || '']);
  home.forEach((k, i) => { const g = pet(k); g.position.set(-2 + i * 3, 0, -1); roomPetGrp.add(g); roomPets.push({ g, ph: i * 2.3 }); });
  if (S.me?.pet) { const g = pet(S.me.pet); g.position.set(S.room.pos.x + 1, 0, S.room.pos.z + 0.5); roomPetGrp.add(g); roomPets.push({ g, follow: true }); }
}
function roomPetsFrame(dt, t) {
  const R = S.room; if (!R) return;
  const home = S.plots.map.get(R.plot)?.data?.pets || R.pets || [];
  if (JSON.stringify([R.plot, home, S.me?.pet || '']) !== roomPetKey) roomPetsSync();
  for (const q of roomPets) {
    let tx, tz;
    if (q.follow) { tx = R.pos.x - Math.sin(R.ry) * 1.2 + Math.cos(R.ry) * 0.6; tz = R.pos.z - Math.cos(R.ry) * 1.2 - Math.sin(R.ry) * 0.6; }
    else { const a = t * 0.3 + q.ph; tx = Math.sin(a) * 4.2; tz = Math.sin(a * 1.7) * 3.4 - 0.5; }
    petStep(q.g, Math.max(-6.2, Math.min(6.2, tx)), Math.max(-6.2, Math.min(6.2, tz)), q.follow ? R.ry : null, dt, t, null);
  }
}

// ---------------------------------------------------------------- dron: shahar ustidan va uy ichida uchish, havodan surat
let droneG = null, droneInfoT = 0;
function startDrone() {
  if (!S.me?.drone) return toast('Avval Mars Marketdan dron sotib oling', false);
  if (S.ride || S.builder || S.drone) return;
  if (S.veh) setVeh(null);
  if (S.editing) { S.editing = false; renderEditbar(); }
  const inRoom = !!S.room;
  const start = inRoom ? new THREE.Vector3(S.room.pos.x, 2.2, Math.max(-5, S.room.pos.z - 1.2)) : new THREE.Vector3(S.pos.x, heightAt(S.pos.x, S.pos.z) + 4, S.pos.z);
  droneG = drone(); droneG.rotation.order = 'YXZ'; droneG.position.copy(start); (inRoom ? roomScene : scene).add(droneG);
  S.drone = { pos: start.clone(), room: inRoom, vy: 0 };
  if (inRoom) S.camYaw = 0; S.camPitch = 0.35;
  $('#drone-btn').classList.add('on'); $('#veh').hidden = true; if (inRoom) $('#roombar').hidden = true;
  renderDroneBar(); haptic('medium');
  toast(inRoom ? '🛸 Dron uy ichida! Xonani har tomondan ko‘ring.' : '🛸 Dron havoda! Joystik — yo‘nalish, ⬆️⬇️ — balandlik, ekranni suring — kamera.');
}
function stopDrone() {
  if (!S.drone) return;
  droneG?.parent?.remove(droneG); droneG = null;
  const inRoom = S.drone.room; S.drone = null;
  $('#dronebar').hidden = true; $('#drone-btn').classList.remove('on');
  $('#veh').hidden = !S.me?.veh.length || !!S.room || !!S.ride;
  if (inRoom && S.room) $('#roombar').hidden = false;
  S.camPitch = 0.5; if (inRoom) S.camYaw = 0;
}
function renderDroneBar() {
  const el = $('#dronebar'); el.hidden = false;
  el.innerHTML = `<div class="db-info" id="db-info">🛸</div><div class="db-row"><button class="round" id="db-up" aria-label="Yuqoriga">⬆️</button><button class="round" id="db-dn" aria-label="Pastga">⬇️</button><button class="round" id="db-ph" aria-label="Surat">📸</button><button class="round" id="db-x" aria-label="Qo‘ndirish">✕</button></div>`;
  const hold = (id, v) => { const b = el.querySelector(id); const on = e => { e.preventDefault(); if (S.drone) S.drone.vy = v; }, off = () => { if (S.drone) S.drone.vy = 0; }; b.addEventListener('pointerdown', on); ['pointerup', 'pointerleave', 'pointercancel'].forEach(k => b.addEventListener(k, off)); };
  hold('#db-up', 1); hold('#db-dn', -1);
  el.querySelector('#db-ph').onclick = () => { if (S.drone) S.drone.shot = true; };
  el.querySelector('#db-x').onclick = () => { haptic(); stopDrone(); };
}
function stepDrone(dt, ix, iy, mag) {
  const D = S.drone; if (!D || !droneG) return;
  const sp = D.room ? 3.5 : 16;
  if (mag > 0.12) { const fx = -Math.sin(S.camYaw), fz = -Math.cos(S.camYaw), rx = Math.cos(S.camYaw), rz = -Math.sin(S.camYaw); D.pos.x += (fx * iy + rx * ix) * sp * dt; D.pos.z += (fz * iy + rz * ix) * sp * dt; }
  let vy = D.vy; if (keys.has('KeyE') || keys.has('Space')) vy = 1; if (keys.has('KeyQ') || keys.has('ShiftLeft')) vy = -1;
  D.pos.y += vy * (D.room ? 2.5 : 10) * dt;
  if (D.room) { D.pos.x = Math.max(-6.3, Math.min(6.3, D.pos.x)); D.pos.z = Math.max(-6.3, Math.min(6.6, D.pos.z)); D.pos.y = Math.max(0.6, Math.min(4.4, D.pos.y)); }
  else {
    const RG = C().drone?.range || 160, dx = D.pos.x - S.pos.x, dz = D.pos.z - S.pos.z, d = Math.hypot(dx, dz);
    if (d > RG) { D.pos.x = S.pos.x + dx / d * RG; D.pos.z = S.pos.z + dz / d * RG; }
    const gy = heightAt(D.pos.x, D.pos.z); D.pos.y = Math.max(gy + 1.2, Math.min(gy + 90, D.pos.y));
  }
  const t = clock.elapsedTime;
  droneG.position.set(D.pos.x, D.pos.y + Math.sin(t * 2.2) * 0.05, D.pos.z);
  droneG.rotation.y = S.camYaw + Math.PI;
  droneG.rotation.x += ((mag > 0.12 ? iy * 0.28 * mag : 0) - droneG.rotation.x) * Math.min(1, dt * 6);
  droneG.rotation.z += ((mag > 0.12 ? -ix * 0.22 * mag : 0) - droneG.rotation.z) * Math.min(1, dt * 6);
  for (const r of droneG.userData.rotors) r.rotation.y += dt * 45;
  if (performance.now() - droneInfoT > 200) {
    droneInfoT = performance.now(); const el = $('#db-info');
    if (el) el.innerHTML = D.room ? `🛸 Uy ichida · ↑ ${D.pos.y.toFixed(1)} m` : `🛸 ${Math.round(Math.hypot(D.pos.x - S.pos.x, D.pos.z - S.pos.z))}/${C().drone?.range || 160} m · ↑ ${Math.round(D.pos.y - heightAt(D.pos.x, D.pos.z))} m`;
  }
}
function droneCam() {
  const D = S.drone, cd = D.room ? 2.4 : 5.5, p = S.camPitch;
  camTarget.copy(D.pos);
  const want = new THREE.Vector3(D.pos.x + Math.sin(S.camYaw) * Math.cos(p) * cd, D.pos.y + Math.sin(p) * cd, D.pos.z + Math.cos(S.camYaw) * Math.cos(p) * cd);
  if (D.room) { want.x = Math.max(-6.7, Math.min(6.7, want.x)); want.z = Math.max(-6.7, Math.min(9, want.z)); want.y = Math.min(4.8, Math.max(0.4, want.y)); }
  else want.y = Math.max(want.y, heightAt(want.x, want.z) + 0.8);
  return want;
}
function droneShot() {
  const D = S.drone; D.shot = false;
  const fx = -Math.sin(S.camYaw), fz = -Math.cos(S.camYaw), look = D.room ? 3 : 10;
  const down = D.room ? 0.35 : Math.min(1.4, 0.2 + (D.pos.y - heightAt(D.pos.x, D.pos.z)) / 40);
  droneG.visible = false;
  camera.position.set(D.pos.x, D.pos.y - 0.15, D.pos.z);
  camera.lookAt(D.pos.x + fx * look, D.pos.y - look * down, D.pos.z + fz * look);
  renderer.render(D.room ? roomScene : scene, camera);
  let url = ''; try { url = canvas.toDataURL('image/jpeg', 0.9); } catch {}
  droneG.visible = true; haptic('heavy');
  if (!url) return toast('Surat olinmadi', false);
  modal(`<h3>🛸 Havodan surat</h3><img src="${url}" alt="" style="width:100%;border-radius:12px;display:block"><p style="font-size:13px;color:var(--muted)">Rasmni bosib turing va saqlang yoki yuklab oling.</p><div class="btns"><a class="btn ghost" download="one-mars-dron.jpg" href="${url}">⬇️ Yuklab olish</a><button class="btn" id="ph-ok">Yopish</button></div>`, c => { c.querySelector('#ph-ok').onclick = closeModal; });
}

// ---------------------------------------------------------------- asosiy sikl
const clock = new THREE.Clock();
let ctxT = 0, miniT = 0, jobT = 0;
const camTarget = new THREE.Vector3();
function loop() {
  requestAnimationFrame(loop);
  const dt = Math.min(0.05, clock.getDelta()), t = clock.elapsedTime, now = performance.now();
  if (!S.me) { camera.position.set(Math.sin(t * 0.1) * 60, 30, Math.cos(t * 0.1) * 60); camera.lookAt(0, 4, 0); renderer.render(scene, camera); return; }
  if (!$('#sheet').hidden && openName === 'me') { joy.x = joy.y = 0; }
  stepMe(dt);
  if (S.room) {
    const R = S.room;
    if (roomBody) { roomBody.position.copy(R.pos); let d = R.ry - roomBody.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); roomBody.rotation.y += d * Math.min(1, dt * 12); animateAvatar(roomBody, S.moving && !S.editing, dt, false); }
    furnGrp.children.forEach(f => { if (f.userData.spin) f.rotation.y += dt * 0.6; });
    for (const o of R.others.values()) { const g = o.grp, k = Math.min(1, dt * 10); g.visible = o.room === R.cur; g.position.x += (o.tx - g.position.x) * k; g.position.z += (o.tz - g.position.z) * k; let d = o.ry - g.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); g.rotation.y += d * k; animateAvatar(o.av, !!o.a, dt, false); }
    roomNet(now); pvFrame(dt); roomPetsFrame(dt, t);
    if (S.drone?.room) {
      const w = droneCam(); camera.position.lerp(w, Math.min(1, dt * 8)); camera.lookAt(S.drone.pos);
      if (S.drone.shot) { droneShot(); return; }
    } else {
      camera.position.set(R.pos.x * 0.35, S.editing ? 17 : 11, S.editing ? 8 : 13);
      camera.lookAt(R.pos.x * 0.3, 0.5, S.editing ? 0 : R.pos.z * 0.3);
    }
    renderer.render(roomScene, camera);
    return;
  }
  // o'zim
  const rdb = S.ride && S.players.get(S.ride.drv)?.body;
  if (meBody && rdb && seatWorld(rdb, S.ride.seat, tmpV)) {
    S.pos.x = rdb.root.position.x; S.pos.z = rdb.root.position.z;
    meBody.root.position.copy(tmpV); meBody.root.rotation.y = rdb.root.rotation.y; meBody.riding = true; meBody.update(dt, t, false);
  } else if (meBody) {
    meBody.riding = false;
    meBody.root.position.set(S.pos.x, heightAt(S.pos.x, S.pos.z), S.pos.z);
    meBody.root.rotation.y = S.ry; meBody.update(dt, t, S.moving);
  }
  // boshqalar
  for (const p of S.players.values()) {
    if (p.hidden) continue;
    if (p.ride) { const db = p.ride === S.me.id ? meBody : S.players.get(p.ride)?.body; if (db && seatWorld(db, p.seat, tmpV)) { p.body.root.position.copy(tmpV); p.body.root.rotation.y = db.root.rotation.y; p.body.riding = true; p.body.update(dt, t, false); continue; } }
    p.body.riding = false;
    const r = p.body.root, k = Math.min(1, dt * 10);
    r.position.x += (p.tx - r.position.x) * k; r.position.z += (p.tz - r.position.z) * k;
    r.position.y = heightAt(r.position.x, r.position.z);
    let d = p.try - r.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); r.rotation.y += d * k;
    p.body.update(dt, t, !!p.a);
  }
  S.nodes.update(t, Date.now() / 1000 + S.skew);
  DW.update(t);
  if (S.race?.t0) $('#racehud').innerHTML = `🏁 <b>${((performance.now() - S.race.t0) / 1000).toFixed(1)}</b> s · ${S.race.n}/4${S.rs?.st === 'run' ? ` · davra ${Math.min(S.rs.laps, (S.rs.ps.find(q => q[0] === S.me.id)?.[2] || 0) + 1)}/${S.rs.laps}` : ''}`;
  festive(t, dt);
  petsFrame(dt, t); S.plots.tick(t, S.pos.x, S.pos.z); npcFrame(dt, t); guardsFrame(dt, t);
  beacon.rotation.y = t;
  // kamera
  if (!Number.isFinite(S.pos.x) || !Number.isFinite(S.pos.z)) { S.pos.x = S.sentX = 0; S.pos.z = S.sentZ = 12; }
  if (!Number.isFinite(camera.position.x + camera.position.y + camera.position.z)) camera.position.set(S.pos.x, 20, S.pos.z + 14);
  if (S.builder) { const B = S.builder, g = B.ghost, hl = S.plots.map.get(B.plot)?.hlbl; if (hl) hl.visible = false; camTarget.set(B.px + (g ? g.x || 0 : 0), (g ? g.y || 0 : 0) + 1.5, B.pz + (g ? g.z || 0 : 0)); }
  else camTarget.set(S.pos.x, heightAt(S.pos.x, S.pos.z) + (S.veh ? 2.2 : 1.7), S.pos.z);
  const cd = S.builder ? Math.max(18, S.camDist * 1.6) : S.camDist * (S.veh ? 1.25 : 1);
  let want = new THREE.Vector3(camTarget.x + Math.sin(S.camYaw) * Math.cos(S.camPitch) * cd, camTarget.y + Math.sin(S.camPitch) * cd, camTarget.z + Math.cos(S.camYaw) * Math.cos(S.camPitch) * cd);
  want.y = Math.max(want.y, heightAt(want.x, want.z) + 1.2);
  if (S.drone && !S.drone.room) want = droneCam();
  camera.position.lerp(want, Math.min(1, dt * 8)); camera.lookAt(camTarget);
  // soya kamerasi o'yinchini kuzatadi
  W.dir.target.position.copy(camTarget); W.dir.position.copy(camTarget).add(W.sunOff);
  W.dust.position.set(S.pos.x, 0, S.pos.z);
  if (S.photoReq) { photoShot(); return; }
  if (S.drone?.shot && !S.drone.room) { droneShot(); return; }
  pvFrame(dt);
  netTick(now);
  if (now - ctxT > 200) { ctxT = now; checkContext(); }
  if (now - miniT > 250) { miniT = now; drawMini(); }
  if (now - jobT > 500) { jobT = now; updateJobBar(); if (openName === 'map' && !$('#sheet').hidden) drawMap($('#mapcv')); if (openName === 'farm' && !$('#sheet').hidden && now - (S.farmT || 0) > 1000 && !typing()) { S.farmT = now; openPanel('farm', null, true); } }
  renderer.render(scene, camera);
}
// ================================================================ YANGI-12: ochlik/energiya, kafe, taksi, avtobus, NPC shaharliklar, One-gid, buyum sovg'asi
function updVit(h, e) {
  if (h == null || e == null) return;
  const set = (id, v) => { const el = $(id); if (!el) return; el.style.width = Math.max(3, Math.min(100, v)) + '%'; el.style.background = v <= 15 ? '#ff6b4a' : v <= 35 ? '#f0c46b' : '#7dff9a'; };
  set('#vh', h); set('#ve', e); $('#vit').title = `Qorin: ${h}% · Energiya: ${e}%`;
  $('#vit').classList.toggle('low', h <= 15 || e <= 15);
}
$('#vit').onclick = () => { haptic(); openPanel('cafe'); };
$('#room-cook').onclick = () => { haptic(); send({ t: 'cook' }); };
$('#room-rest').onclick = () => { haptic(); send({ t: 'rest' }); };
$('#taxi-btn').onclick = () => { haptic(); if (S.npcRide) return; if (S.room || S.drone || S.race || S.ride) return; openPanel('taxi'); };
function giftItemModal(id) {
  const f = S.me.friends.find(x => x.id === id); if (!f) return toast('Sovg‘a faqat do‘stga yuboriladi', false);
  const cat = C(), free = S.me.free || {}, left = Math.max(0, (cat.gift_day || 5) - (S.me.giftN || 0));
  const items = Object.entries(free).filter(([k, n]) => n > 0 && (cat.furniture[k] || cat.exterior[k]) && !(cat.furniture[k] || cat.exterior[k]).noshop);
  const wear = (S.me.wear || []).filter(w => cat.wear[w]);
  const row = (k, kind, name, sub) => `<div class="row"><span style="font-size:22px">${ICON[k] || (kind === 'wear' ? '👕' : '📦')}</span><div class="grow"><b>${esc(name)}</b><small>${sub}</small></div><button class="btn small gold" data-gi="${k}" data-gk="${kind}">🎁</button></div>`;
  modal(`<h3>🎀 ${esc(f.name)}ga sovg‘a</h3><p style="font-size:13px">Uydagi bo‘sh buyum yoki kiyimingizni do‘stingizga yuboring. Bugun yana <b>${left}</b> ta yubora olasiz.</p>
    <div style="max-height:46vh;overflow:auto">${items.length ? '<div class="sec">🛋️ Buyumlar</div>' + items.map(([k, n]) => row(k, 'item', (cat.furniture[k] || cat.exterior[k]).name, `${n} ta bo‘sh`)).join('') : ''}
    ${wear.length ? '<div class="sec">👕 Kiyimlar</div>' + wear.map(w => row(w, 'wear', cat.wear[w].name, Object.values(S.me.av || {}).includes(w) ? 'Hozir kiyilgan — yechiladi' : 'Sizda bor')).join('') : ''}
    ${!items.length && !wear.length ? '<div class="note">Sovg‘a qilish uchun bo‘sh buyum yoki kiyim yo‘q. Mars Marketdan oling yoki uydagi buyumni oling.</div>' : ''}</div>
    <div class="btns"><button class="btn ghost" id="gi-x">Yopish</button></div>`, c => {
    c.querySelector('#gi-x').onclick = closeModal;
    c.querySelectorAll('[data-gi]').forEach(b => b.onclick = () => { if (left <= 0) return toast('Bugungi sovg‘a limiti tugadi', false); send({ t: 'gift_item', to: id, w: b.dataset.gi, kind: b.dataset.gk }); haptic('medium'); closeModal(); });
  });
}

// ---------------------------------------------------------------- avtobus: hammada bir xil jadval (server vaqti)
const BUS_SPEED = 15, BUS_DWELL = 7, BUS_N = 2;
const BUS_WP = (() => {
  const st = (x, z) => [x, z, 1], r = 24, ring = ([x, z]) => { const l = Math.hypot(x, z); return st(x / l * r, z / l * r); };
  return [ring([27, 7]), [32, 0], [172, 0], st(172, -18), st(172, 18), [172, 0], [32, 0], [17, -17], ring([7, -27]), [3, -36], [3, -168], st(1.8, -168), st(-1.8, -168), [3, -168], [3, -36], [-17, -17],
    ring([-27, -7]), [-32, 0], [-172, 0], st(-172, -18), st(-172, 18), [-172, 0], [-32, 0], [-17, 17], ring([-7, 27]), [17, 17]];
})();
const BUS_TL = (() => { const seg = []; let t = 0; for (let i = 0; i < BUS_WP.length; i++) { const a = BUS_WP[i], b = BUS_WP[(i + 1) % BUS_WP.length]; if (a[2]) { seg.push({ a, b: a, t0: t, d: BUS_DWELL, stop: true }); t += BUS_DWELL; } const L = Math.hypot(b[0] - a[0], b[1] - a[1]); seg.push({ a, b, t0: t, d: L / BUS_SPEED }); t += L / BUS_SPEED; } return { seg, T: t }; })();
function busState(i, ts) {
  const T = BUS_TL.T; let u = ((ts + i * T / BUS_N) % T + T) % T;
  let lo = 0, hi = BUS_TL.seg.length - 1; while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (BUS_TL.seg[mid].t0 <= u) lo = mid; else hi = mid - 1; }
  const sg = BUS_TL.seg[lo], k = sg.d ? (u - sg.t0) / sg.d : 0, x = sg.a[0] + (sg.b[0] - sg.a[0]) * k, z = sg.a[1] + (sg.b[1] - sg.a[1]) * k;
  let n = lo; while (BUS_TL.seg[n].stop || BUS_TL.seg[n].a === BUS_TL.seg[n].b) n = (n + 1) % BUS_TL.seg.length;
  const nx = BUS_TL.seg[n].b[0] - BUS_TL.seg[n].a[0], nz = BUS_TL.seg[n].b[1] - BUS_TL.seg[n].a[1];
  return { x, z, ry: Math.atan2(nx, nz), stop: !!sg.stop, left: sg.stop ? sg.d - (u - sg.t0) : 0 };
}
const busNow = () => Date.now() / 1000 + (S.skew || 0);
const BUSES = []; for (let i = 0; i < BUS_N; i++) { const g = busModel(); g.visible = false; scene.add(g); BUSES.push({ i, g, st: null }); }
function busNear(x, z) {
  if (S.veh || S.race) return null;
  if (!(C().stops || []).some(([sx, sz]) => Math.hypot(sx - x, sz - z) < 13)) return null;
  for (const b of BUSES) if (b.st && b.st.stop && Math.hypot(b.st.x - x, b.st.z - z) < 7.5) return b;
  return null;
}
function busEta(x, z) { // eng yaqin bekatga keyingi avtobus necha soniyada
  const st = (C().stops || []).reduce((a, s) => Math.hypot(s[0] - x, s[1] - z) < Math.hypot(a[0] - x, a[1] - z) ? s : a, [9999, 9999]);
  let best = 1e9; const now = busNow();
  for (let i = 0; i < BUS_N; i++) for (let d = 0; d < BUS_TL.T; d += 2) { const q = busState(i, now + d); if (q.stop && Math.hypot(q.x - st[0], q.z - st[1]) < 12) { best = Math.min(best, d); break; } }
  return Math.round(best);
}
function busInfoHtml() {
  const eta = busEta(S.pos.x, S.pos.z);
  return `<div class="sec">🚌 Mars avtobusi</div><div class="note">Robot-haydovchi shahar bo‘ylab yuradi: markaz, Biznes, Yashil vodiy va Poyga tumani. Yo‘l haqi <b>${C().bus_fare || 10} 🪙</b>. Avtobus bekatda to‘xtaganda “🚌 Avtobusga chiqish”ni bosing.<br>⏱️ Keyingi avtobus: <b>${eta < 1e8 ? (eta <= 1 ? 'hozir' : eta + ' soniyada') : '—'}</b></div>
  <div class="sec">🚕 Taksi</div><div class="note">Taksi sizni xohlagan joyga olib boradi.</div><button class="btn gold" id="bt-taxi" style="width:100%">🚕 Taksi chaqirish</button><p></p>`;
}
function busBoard(i) { S.busWant = { i, t: Date.now() }; haptic(); send({ t: 'npc_ride', k: 'bus' }); }

// ---------------------------------------------------------------- taksi
function taxiDests() {
  const out = [{ n: '🏛️ Markaz (spawn)', x: 0, z: 14 }];
  for (const id of S.me.plots || []) { const p = S.plots.map.get(id)?.data; if (p && !p.mt) out.push({ n: `🏠 Mening yerim №${p.no || ''}`, x: p.x, z: p.z + PLOT / 2 + 3 }); }
  for (const f of S.me.friends || []) { const pl = [...S.plots.map.values()].map(q => q.data).find(q => q && q.owner === f.id && q.house); if (pl) out.push({ n: `👥 ${f.name} uyi`, x: pl.x, z: pl.z + PLOT / 2 + 3 }); }
  for (const s of S.shops) { const l = Math.hypot(s.x, s.z) || 1; out.push({ n: ({ land: '🗺️ ', garage: '🚗 ', furniture: '🛒 ', jobs: '💼 ' }[s.key] || '🏬 ') + s.name, x: s.x - s.x / l * 10, z: s.z - s.z / l * 10 }); }
  const PI = { service: '🔧', company: '🏗️', studio: '🎨', bazaar: '🧺', bank: '🏦', jobs: '💼' };
  for (const [k, P] of Object.entries(C().places || {})) if (k !== 'jobs') { const l = Math.hypot(P.x, P.z) || 1; out.push({ n: (PI[k] || '📍') + ' ' + P.name, x: P.x - P.x / l * 12, z: P.z - P.z / l * 12 }); }
  for (const [gx, gz] of (C().greenhouses || []).slice(0, 1)) out.push({ n: '🌱 Issiqxona', x: gx, z: gz + 14 });
  out.push({ n: '🏁 Poyga tumani', x: 0, z: -172 });
  return out.filter(d => Math.hypot(d.x - S.pos.x, d.z - S.pos.z) > 25);
}
const taxiFare = d => Math.round((C().taxi?.base || 30) + Math.hypot(d.x - S.pos.x, d.z - S.pos.z) * (C().taxi?.perM || 0.25));
function taxiStart(m) {
  setVeh(null); S.busWant = null;
  S.npcRide = { k: 'taxi', tx: m.x, tz: m.z, fare: m.fare, t0: performance.now(), spd: 0, chk: { t: performance.now(), d: Math.hypot(m.x - S.pos.x, m.z - S.pos.z) } };
  const rd = v => Math.max(-170, Math.min(170, Math.round(v / CELL) * CELL));
  const sxr = rd(S.pos.x), szr = rd(S.pos.z), exr = rd(m.x), ezr = rd(m.z);
  S.npcRide.wp = [[sxr, szr], [exr, szr], [exr, ezr]].filter(([x, z], i, a) => !i || Math.hypot(x - a[i - 1][0], z - a[i - 1][1]) > 10);
  meBody?.setVehicle('taxi'); closePanel(); rideUi(); haptic('medium');
}
function npcSync(m) {
  if (m.npc === 'bus' && !S.npcRide && S.busWant && Date.now() - S.busWant.t < 8000) {
    setVeh(null); S.npcRide = { k: 'bus', b: S.busWant.i, t0: performance.now() }; S.busWant = null; meBody?.setVehicle('bus'); rideUi();
  } else if (!m.npc && S.npcRide) npcEnd(true);
  $('#taxi-btn').hidden = !!S.room || !!S.drone || !!S.npcRide || !!S.veh;
}
function npcEnd(silent) {
  const R = S.npcRide; if (!R) return; S.npcRide = null;
  if (R.k === 'bus') { const b = BUSES[R.b]?.st; if (b) { S.pos.x = b.x + Math.cos(b.ry) * 2.4; S.pos.z = b.z - Math.sin(b.ry) * 2.4; } }
  meBody?.setVehicle(null); S.spd = 0; $('#ridebar').hidden = true;
  if (!silent) { send({ t: 'mv', x: +S.pos.x.toFixed(2), z: +S.pos.z.toFixed(2), ry: +S.ry.toFixed(2), v: null, a: 0 }); send({ t: 'npc_off' }); }
  S.lastSend = 0;
}
function rideUi() {
  const R = S.npcRide, el = $('#ridebar'); if (!R) { el.hidden = true; return; }
  el.hidden = false;
  if (R.k === 'taxi') {
    const d = Math.hypot(R.tx - S.pos.x, R.tz - S.pos.z);
    el.innerHTML = `<span>🚕 Taksi · <b>${Math.round(d)} m</b> qoldi</span><button class="btn small ghost" id="rd-off">To‘xtatish</button>`;
  } else {
    const b = BUSES[R.b]?.st, sn = b?.stop ? `Bekatda · ${Math.ceil(b.left)} s` : 'Yo‘lda…';
    el.innerHTML = `<span>🚌 Avtobusda · <b>${sn}</b></span><button class="btn small ${b?.stop ? 'gold' : 'ghost'}" id="rd-off">🚪 Tushish</button>`;
  }
  el.querySelector('#rd-off').onclick = () => {
    if (R.k === 'bus') { const b = BUSES[R.b]?.st; if (b && !b.stop) return toast('Avtobus bekatda to‘xtaganda tushasiz', false); }
    haptic(); npcEnd(false); toast(R.k === 'taxi' ? '🚕 Taksidan tushdingiz' : '🚌 Avtobusdan tushdingiz');
  };
}
function stepNpcRide(dt) {
  const R = S.npcRide;
  if (performance.now() - R.t0 > 5.5 * 60000) { npcEnd(false); return toast('Safar vaqti tugadi', false); }
  if (R.k === 'bus') {
    const b = busState(R.b, busNow()); if (BUSES[R.b]) BUSES[R.b].st = b;
    S.moving = !b.stop; S.pos.x = b.x; S.pos.z = b.z; S.ry = b.ry; return;
  }
  // taksi: yo'l tarmog'i bo'ylab (faqat asfalt), oraliq nuqtalar — kesishmalar
  let dx = R.tx - S.pos.x, dz = R.tz - S.pos.z;
  const fd = Math.hypot(dx, dz);
  if (fd < 6 || (fd < 16 && performance.now() - R.chk.t > 2500 && R.chk.d - fd < 2)) { npcEnd(false); haptic('heavy'); return toast('🚕 Manzilga yetib keldingiz!'); }
  if (R.wp?.length) { const w = R.wp[0]; if (Math.hypot(w[0] - S.pos.x, w[1] - S.pos.z) < 8) R.wp.shift(); else { dx = w[0] - S.pos.x; dz = w[1] - S.pos.z; } }
  const dist = Math.hypot(dx, dz);
  let ax = dx / dist, az = dz / dist;
  if (performance.now() - colT > 500) { colCache = colliders(); colT = performance.now(); }
  for (const c of colCache) { const ox = S.pos.x - c.x, oz = S.pos.z - c.z, od = Math.hypot(ox, oz), rr = c.r + 6; if (od < rr && od > 0.01 && Math.hypot(c.x - R.tx, c.z - R.tz) > c.r + 1) { const w = (rr - od) / rr * 2.2, side = (ox * az - oz * ax) > 0 ? 1 : -1; ax += (ox / od) * w * 0.6 + (-oz / od) * side * w; az += (oz / od) * w * 0.6 + (ox / od) * side * w; } }
  const al = Math.hypot(ax, az) || 1; ax /= al; az /= al;
  let d = Math.atan2(ax, az) - S.ry; d = Math.atan2(Math.sin(d), Math.cos(d)); S.ry += Math.max(-dt * 3, Math.min(dt * 3, d));
  const want = Math.min(C().taxi?.speed || 22, dist * 1.2 + 3) * (Math.abs(d) > 1.2 ? 0.4 : 1);
  R.spd = Math.min(want, R.spd + 9 * dt) * (R.spd > want ? 0.95 : 1);
  S.pos.x += Math.sin(S.ry) * R.spd * dt; S.pos.z += Math.cos(S.ry) * R.spd * dt; S.moving = true;
  for (const c of colCache) { const ox = S.pos.x - c.x, oz = S.pos.z - c.z, od = Math.hypot(ox, oz), r = c.r + 1.4; if (od < r && od > 0.001) { S.pos.x = c.x + ox / od * r; S.pos.z = c.z + oz / od * r; } }
  S.pos.x = Math.max(-LIMIT + 5, Math.min(LIMIT - 5, S.pos.x)); S.pos.z = Math.max(-LIMIT + 5, Math.min(LIMIT - 5, S.pos.z));
  if (performance.now() - R.chk.t > 3000) { // tiqilib qolsa — sakrab o'tadi
    if (R.chk.d - dist < 4) { const j = Math.min(10, dist - 2); S.pos.x += dx / dist * j; S.pos.z += dz / dist * j; }
    R.chk = { t: performance.now(), d: Math.hypot(R.tx - S.pos.x, R.tz - S.pos.z) };
  }
}

// ---------------------------------------------------------------- NPC shaharliklar: sotuvchi, gid, qorovul, fuqarolar
const NPC = { list: [], walk: [], built: false };
const POLICE_TIPS = ['🚓 Qonun-qoidaga rioya qiling!', '🚓 Shahar tinch — hammasi nazoratda', '🚓 Yordam kerak bo‘lsa murojaat qiling', '🚓 Xavfsizlik — birinchi!'];
const TIPS = ['Salom, marslik! 👋', 'Kafeda osh juda mazali 🍲', 'Uyda ovqat pishirish bepul 🍳', 'Bekatda avtobus kuting 🚌', 'Taksi 🚕 tugmasi o‘ngda', 'Ish markazida kasb tanlang 💼', 'Yer qimmat — tejab yig‘ing 🪙', 'Do‘stingizga sovg‘a yuboring 🎀', 'Bugun bo‘ron bo‘lishi mumkin 🌪️', 'Poyga tumaniga boring 🏁', 'Markazda politsiya va shifoxona bor 🚓', 'Qorovul uyingizni qo‘riqlaydi 🛡️'];
const NPC_LOOK = { seller: { suit: '#f2efe9', visor: '#8a5a2a' }, guard: { suit: '#2e5a9e', visor: '#3a2a24' }, guide: { suit: '#2e4a3a', visor: '#4a3226' }, police: { suit: '#2a3a55', visor: '#23262e', outfit: 'o_jacket', shoes: 's_boot' } };
const HAIRS = ['#3a2a1a', '#1f1a17', '#8a5a2a', '#5a4632', '#c9a45a'];
function npcModel(role, tint) {
  if (role === 'citizen') return avatar({ pid: 'npc' + Math.random().toString(36).slice(2, 9), suit: tint || '#c9ccd4', visor: HAIRS[Math.floor(Math.random() * HAIRS.length)] });
  const g = avatar({ ...(NPC_LOOK[role] || NPC_LOOK.seller), pid: 'npc-' + role });
  if (role === 'police') {
    const navy = mat('#1b2434', { r: 0.6 });
    mesh(G.box(0.54, 0.52, 0.36), mat('#1b1f27', { r: 0.6 }), 0, 1.18, 0.02, g);
    mesh(G.cyl(0.3, 0.3, 0.045, 16), navy, 0, 2.16, 0, g);
    mesh(G.sph(0.25, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), navy, 0, 2.17, 0, g);
    mesh(G.box(0.3, 0.05, 0.16), mat('#141a26', { r: 0.6 }), 0, 2.15, 0.27, g);
  }
  return g;
}
function npcAdd(role, x, z, ry, name, act, fn) {
  const g = npcModel(role); g.position.set(x, heightAt(x, z), z); g.rotation.y = ry; scene.add(g);
  const lb = label(name, { size: 30, scale: 0.011, bg: 'rgba(27,14,10,.72)', color: '#cfe6ff' }); lb.position.y = 2.45; g.add(lb);
  const n = { i: NPC.list.length, g, x, z, ry, role, name, act, fn, bub: null, bubT: 0 }; NPC.list.push(n); return n;
}
const face = (x, z, tx, tz) => Math.atan2(tx - x, tz - z);
function npcBuild() {
  if (NPC.built || !S.catalog || !S.shops.length) return; NPC.built = true;
  // One-gid spawn yonida
  npcAdd('guide', -4, 17, face(-4, 17, 0, 24), '🧭 One-gid', '💬 One-gid bilan gaplashish', () => tutOpen(true));
  // do'kon sotuvchilari
  for (const s of S.shops) { const l = Math.hypot(s.x, s.z) || 1, x = s.x - s.x / l * 9.2, z = s.z - s.z / l * 9.2; npcAdd('seller', x + (-s.z / l) * 3.2, z + (s.x / l) * 3.2, face(x, z, 0, 0), '🛒 Sotuvchi', '🛒 Sotuvchi: ' + s.name, () => openPanel(s.key === 'furniture' ? 'market' : s.key === 'garage' ? 'garage' : s.key === 'land' ? 'map' : 'jobs')); }
  const P = C().places || {};
  const near = (Pl, dd, side) => { const l = Math.hypot(Pl.x, Pl.z) || 1, ux = -Pl.x / l, uz = -Pl.z / l; return [Pl.x + ux * dd - uz * side, Pl.z + uz * dd + ux * side]; };
  if (P.bazaar) { const [x, z] = near(P.bazaar, 9, 3); npcAdd('seller', x, z, face(x, z, 0, 0), '🧺 Bozorchi', '🧺 Bozorchi bilan gaplashish', () => openPanel('farm')); }
  if (P.bank) for (const sd of [-3, 3]) { const [x, z] = near(P.bank, 10, sd); npcAdd('guard', x, z, face(x, z, 0, 0), '🛡️ Qorovul', '🛡️ Qorovul bilan gaplashish', n => npcSay(n, 'Bank xavfsiz! Kredit — maksimal 2 marta 🛡️')); }
  if (P.service) { const [x, z] = near(P.service, 9, 2.5); npcAdd('seller', x, z, face(x, z, 0, 0), '🔧 Mexanik', '🔧 Mexanik bilan gaplashish', () => openPanel('garage')); }
  { const x = 6, z = 14; npcAdd('guard', x, z, face(x, z, 0, 24), '🛡️ Qorovul', '🛡️ Qorovul bilan gaplashish', n => npcSay(n, 'Markaz tinch. Yaxshi o‘yin! 🛡️')); }
  // ko'chada yuruvchi robotlar (yo'llar bo'ylab)
  for (let i = 0; i < 12; i++) {
    let gx, gz; do { gx = Math.floor(Math.random() * 7) - 3; gz = Math.floor(Math.random() * 7) - 3; } while (gx === 0 && gz === 0);
    const tint = ['#c9ccd4', '#e8a060', '#5d7dbb', '#3f8f6b', '#9a6bd1', '#c0443a'][i % 6], g = npcModel('citizen', tint);
    g.position.set(gx * CELL, 0, gz * CELL); scene.add(g);
    NPC.walk.push({ g, gx, gz, tx: gx, tz: gz, off: (i % 2 ? 1 : -1) * 3, pause: Math.random() * 3, bub: null, bubT: performance.now() + 8000 + Math.random() * 20000 });
  }
  // politsiya patruli: yo'l bo'ylab aylanadi (faqat asfaltda)
  for (let i = 0; i < 4; i++) {
    let gx, gz; do { gx = Math.floor(Math.random() * 5) - 2; gz = Math.floor(Math.random() * 5) - 2; } while (gx === 0 && gz === 0);
    const g = npcModel('police'); g.position.set(gx * CELL, 0, gz * CELL); scene.add(g);
    const lb = label('🚓 Politsiya', { size: 28, scale: 0.01, bg: 'rgba(27,14,10,.72)', color: '#cfe6ff' }); lb.position.y = 2.5; g.add(lb);
    NPC.walk.push({ g, gx, gz, tx: gx, tz: gz, off: (i % 2 ? 1 : -1) * 3, pause: Math.random() * 3, bub: null, bubT: performance.now() + 12000 + Math.random() * 20000, police: 1 });
  }
}
function npcSay(n, text, ms = 4500) {
  disposeLabel(n.bub); n.bub = label(text, { size: 30, scale: 0.011, bg: 'rgba(255,246,232,.95)', color: '#2a140b' }); n.bub.position.y = 3.0; n.g.add(n.bub);
  clearTimeout(n.bubTo); n.bubTo = setTimeout(() => { disposeLabel(n.bub); n.bub = null; }, ms);
}
function npcTalk(n) { haptic(); if (n.fn.length) n.fn(n); else { npcSay(n, n.role === 'seller' ? 'Xush kelibsiz! Marhamat 🛒' : 'Salom! 👋', 2500); n.fn(); } }
function npcFrame(dt, t) {
  npcBuild(); if (!NPC.built) return;
  const px = S.pos.x, pz = S.pos.z, now = performance.now();
  for (const n of NPC.list) { const vis = Math.hypot(n.x - px, n.z - pz) < 130; n.g.visible = vis; if (!vis) continue; const close = Math.hypot(n.x - px, n.z - pz) < 7; let d = (close ? face(n.x, n.z, px, pz) : n.ry) - n.g.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); n.g.rotation.y += d * Math.min(1, dt * 4); animateAvatar(n.g, false, dt); }
  for (const w of NPC.walk) {
    const g = w.g, vis = Math.hypot(g.position.x - px, g.position.z - pz) < 140; g.visible = vis;
    if (w.pause > 0) { w.pause -= dt; if (vis) animateAvatar(g, false, dt); continue; }
    const hx = w.tx - w.gx, hz = w.tz - w.gz, ox = hz ? w.off : 0, oz = hx ? -w.off : 0;
    const X = w.tx * CELL + ox, Z = w.tz * CELL + oz, dx = X - g.position.x, dz = Z - g.position.z, dd = Math.hypot(dx, dz);
    if (dd < 0.3) {
      w.gx = w.tx; w.gz = w.tz; const opts = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => [w.gx + a, w.gz + b]).filter(([a, b]) => Math.abs(a) <= 3 && Math.abs(b) <= 3 && !(a === 0 && b === 0));
      const [nx, nz] = opts[Math.floor(Math.random() * opts.length)]; w.tx = nx; w.tz = nz; if (Math.random() < 0.3) w.pause = 1 + Math.random() * 4; continue;
    }
    const sp = 2.1 * dt, k = Math.min(1, sp / dd); g.position.x += dx * k; g.position.z += dz * k;
    if (vis) { g.position.y = heightAt(g.position.x, g.position.z); g.rotation.y = Math.atan2(dx, dz); animateAvatar(g, true, dt); }
    if (vis && now > w.bubT) { w.bubT = now + 25000 + Math.random() * 30000; if (Math.hypot(g.position.x - px, g.position.z - pz) < 35) npcSay(w, w.police ? POLICE_TIPS[Math.floor(Math.random() * POLICE_TIPS.length)] : TIPS[Math.floor(Math.random() * TIPS.length)]); }
  }
  // avtobuslar
  const ts = busNow();
  for (const b of BUSES) { b.st = busState(b.i, ts); const vis = Math.hypot(b.st.x - px, b.st.z - pz) < 220; b.g.visible = vis && !S.room; if (!vis) continue; b.g.position.set(b.st.x, heightAt(b.st.x, b.st.z), b.st.z); let d = b.st.ry - b.g.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); b.g.rotation.y += d * Math.min(1, dt * 5); }
  if (S.npcRide && (now - (S.rideUiT || 0) > 400)) { S.rideUiT = now; rideUi(); }
  // One-gid hamroh (yangi o'yinchi uchun)
  tutFrame(dt, t);
  if (now - (S.vitT || 0) > 600) { S.vitT = now; $('#vit').hidden = !!S.room || !!S.drone; $('#taxi-btn').hidden = !!S.room || !!S.drone || !!S.npcRide || !!S.veh || !!S.ride || !!S.race; }
}

// ---------------------------------------------------------------- One-gid: yangi o'yinchilar uchun qo'llanma
const TUT = [
  { t: 'Salom! Men One-gid 🧭 Mars shahriga xush kelibsiz! Chapdagi joystik bilan yuring, ekranni surib atrofga qarang.' },
  { t: 'Tanga topish uchun 💼 tugmasini bosing, kasb tanlang va ishni bajaring. Har ish uchun tanga va tajriba olasiz.', done: () => !!S.me.job || Object.keys(S.me.jobs || {}).length > 0 },
  { t: 'O‘ng tomonda 🍽️ qorin va ⚡ energiya bor. Kamaysa markazdagi ☕ Kafega boring. Uyda ovqat pishirish va dam olish — bepul! To‘q bo‘lsangiz ishdan +10% olasiz.' },
  { t: 'Uzoqqa borish uchun 🚕 taksi chaqiring yoki 🚏 bekatda avtobusni kuting — haydovchi haydaydi, siz yo‘lovchisiz.' },
  { t: 'Tanga yig‘ib 🗺️ yer oling va uy quring. Marsda hamma narsa qimmat — sekin-asta boyiysiz. Do‘stlaringizga 🎀 sovg‘a ham yuborsa bo‘ladi. Omad!' },
];
const TUT_END = TUT.length;
let tutStep = -1, tutBot = null, tutLocal = false;
function tutSync() {
  if (!S.me || S.me.owner && !tutLocal) { if (tutStep >= 0 && !tutLocal) tutClose(false); return; }
  if (tutStep < 0 && (S.me.tut || 0) < TUT_END) { tutStep = S.me.tut || 0; tutLocal = false; tutShow(); }
}
function tutOpen(local) { tutLocal = local; tutStep = 0; tutShow(); }
function tutShow() {
  const el = $('#tut'), st = TUT[tutStep]; if (!st) return tutClose(true);
  el.hidden = false;
  el.innerHTML = `<div class="tut-h">🧭 One-gid <small>${tutStep + 1}/${TUT_END}</small><button id="tut-x" aria-label="Yopish">✕</button></div><p>${esc(st.t)}</p><div class="tut-b">${tutStep > 0 ? '<button class="btn small ghost" id="tut-p">‹ Orqaga</button>' : ''}<button class="btn small gold" id="tut-n">${tutStep === TUT_END - 1 ? '✅ Tushundim' : 'Keyingi ›'}</button></div>`;
  el.querySelector('#tut-x').onclick = () => { haptic(); tutClose(true); };
  el.querySelector('#tut-p')?.addEventListener('click', () => { tutStep--; tutShow(); });
  el.querySelector('#tut-n').onclick = () => { haptic(); tutStep++; if (!tutLocal) send({ t: 'tut', n: tutStep }); if (tutStep >= TUT_END) tutClose(true); else tutShow(); };
  if (!tutBot) { tutBot = npcModel('guide'); tutBot.position.set(S.pos.x + 2, 0, S.pos.z + 2); scene.add(tutBot); }
}
function tutClose(save) {
  $('#tut').hidden = true; if (save && !tutLocal) send({ t: 'tut', n: TUT_END });
  if (S.me && !tutLocal) S.me.tut = TUT_END; tutStep = TUT_END; tutLocal = false;
  if (tutBot) { scene.remove(tutBot); tutBot = null; }
}
function tutFrame(dt, t) {
  if (!tutBot) return;
  const st = TUT[tutStep]; if (st?.done && st.done() && !tutLocal && !S.tutAuto) { S.tutAuto = true; setTimeout(() => { S.tutAuto = false; if (TUT[tutStep] === st) { tutStep++; send({ t: 'tut', n: tutStep }); if (tutStep >= TUT_END) tutClose(true); else tutShow(); } }, 1500); }
  tutBot.visible = !S.room && !S.drone && !S.npcRide;
  const bx = S.pos.x - Math.sin(S.ry) * 2.2 + Math.cos(S.ry) * 1.6, bz = S.pos.z - Math.cos(S.ry) * 2.2 - Math.sin(S.ry) * 1.6;
  const dx = bx - tutBot.position.x, dz = bz - tutBot.position.z, dd = Math.hypot(dx, dz);
  if (dd > 40) { tutBot.position.x = bx; tutBot.position.z = bz; }
  const k = Math.min(1, dt * 3); tutBot.position.x += dx * k; tutBot.position.z += dz * k;
  tutBot.position.y = heightAt(tutBot.position.x, tutBot.position.z);
  tutBot.rotation.y = dd > 0.6 ? Math.atan2(dx, dz) : face(tutBot.position.x, tutBot.position.z, S.pos.x, S.pos.z);
  animateAvatar(tutBot, false, dt);
}

// ---------------------------------------------------------------- panellar: kafe, taksi
Object.assign(PANELS, {
  cafe: {
    title: () => '🍔 Burger Kafe',
    html: () => {
      const F = C().food || {}, h = S.me.hun ?? 100, e = S.me.en ?? 100, nearCafe = (C().cafes || []).some(([x, z]) => Math.hypot(x - S.pos.x, z - S.pos.z) < 15);
      return `<div class="facts"><span>🍽️ Qorin: <b>${h}%</b></span><span>⚡ Energiya: <b>${e}%</b></span></div>
      <div class="note">${nearCafe ? 'Nima buyurtma qilasiz? 😊' : '🍔 Burger Kafe markazda. Borib buyurtma qiling — stulga o‘tirib ovqatlanasiz.'} Uyda (plita yoki muzlatkich bilan) ovqat pishirish va karavotda dam olish — <b>bepul</b>. Qorin va energiya 50% dan yuqori bo‘lsa, ishdan <b>+10%</b> olasiz.</div>
      ${Object.entries(F).map(([k, f]) => `<div class="row"><span style="font-size:24px">${f.icon}</span><div class="grow"><b>${esc(f.name)}</b><small>${f.hun ? '🍽️ +' + f.hun + ' ' : ''}${f.en ? '⚡ +' + f.en : ''}</small></div><button class="btn small gold" data-eat="${k}" ${nearCafe ? '' : 'disabled'}>${fmt(f.price)} 🪙</button></div>`).join('')}
      ${nearCafe ? '' : '<p></p><button class="btn small ghost" id="cf-go">🚕 Kafega taksida borish</button>'}${cropEatHtml()}`;
    },
    bind: b => { b.querySelectorAll('[data-eat]').forEach(x => x.onclick = () => { haptic('medium'); cafeSit(); send({ t: 'eat', k: x.dataset.eat }); closePanel(); }); b.querySelectorAll('[data-ec]').forEach(x => x.onclick = () => { haptic(); send({ t: 'eat_crop', k: x.dataset.ec }); }); b.querySelector('#cf-go')?.addEventListener('click', () => { const c = (C().cafes || []).reduce((a, q) => Math.hypot(q[0] - S.pos.x, q[1] - S.pos.z) < Math.hypot(a[0] - S.pos.x, a[1] - S.pos.z) ? q : a); const l = Math.hypot(c[0], c[1]) || 1; taxiAsk({ n: '🍔 Burger Kafe', x: c[0] - c[0] / l * 6, z: c[1] - c[1] / l * 6 }); }); },
  },
  taxi: {
    title: () => '🚕 Taksi — qayerga?',
    html: () => { const D = taxiDests(); S.taxiD = D; return `<div class="note">Haydovchi sizni manzilga olib boradi. Narx: ${C().taxi?.base || 30} 🪙 + har metr uchun ${C().taxi?.perM || 0.25} 🪙.</div>${D.map((d, i) => `<div class="row"><div class="grow"><b>${esc(d.n)}</b><small>${Math.round(Math.hypot(d.x - S.pos.x, d.z - S.pos.z))} m</small></div><button class="btn small gold" data-tx="${i}">${fmt(taxiFare(d))} 🪙</button></div>`).join('')}`; },
    bind: b => b.querySelectorAll('[data-tx]').forEach(x => x.onclick = () => { const d = S.taxiD?.[+x.dataset.tx]; if (d) taxiAsk(d); }),
  },
});
function taxiAsk(d) {
  if (S.room || S.ride || S.race || S.npcRide) return;
  if (!S.me.owner && (S.me.coins || 0) < taxiFare(d)) return toast(`Taksi uchun ${taxiFare(d)} tanga kerak`, false);
  setVeh(null); send({ t: 'mv', x: +S.pos.x.toFixed(2), z: +S.pos.z.toFixed(2), ry: +S.ry.toFixed(2), v: null, a: 0 });
  send({ t: 'npc_ride', k: 'taxi', x: +d.x.toFixed(1), z: +d.z.toFixed(1) }); haptic('medium');
}

// ================================================================ uy qorovullari

// ---- uy qorovullari
const GUARDS = new Map(); // plot id -> [{ g, hx, hz, bub }]
const guardSlots = p => { const fz = p.z + PLOT / 2 - 0.8; return [[p.x - 4, fz], [p.x + 4, fz], [p.x - 9, fz], [p.x + 9, fz]]; };
function guardHtml(p) {
  const G = C().guard || { price: 6000, max: 4 }, n = p.guards || 0;
  return `<div class="sec">🛡️ Qorovullar · ${n}/${G.max}</div><div class="note" style="font-size:12.5px">Qorovullar uy oldida turadi va begonalarni hovlingizga kiritmaydi — to‘xtatib, haydab yuboradi. Siz va do‘stlaringiz bemalol kirasiz.</div>
    <div style="display:flex;gap:8px;flex-wrap:wrap">${n < G.max ? (p.house ? priceBtn('🛡️ Qorovul yollash', G.price, `data-ghire="${p.id}"`) : '<span class="chip">Avval uy quring</span>') : '<span class="chip">🛡️ Hamma qorovullar joyida</span>'}${n ? `<button class="btn small ghost" data-gfire="${p.id}">Bittasini bo‘shatish</button>` : ''}</div>`;
}
const mainPlot = p => (p?.mt ? S.plots.map.get(p.mt)?.data : p) || p;
function guardAllowed(p) { const o = p.owner; return !o || o === S.me.id || S.me.owner || (S.me.friends || []).some(f => f.id === o) || !!S.npcRide; }
function guardPush() {
  if (!S.me || S.room) return;
  const p0 = S.plots.at(S.pos.x, S.pos.z); if (!p0) return; const p = mainPlot(p0); if (!p?.guards || guardAllowed(p)) return;
  const j = S.me.job; if (j && Math.abs(j.x - p0.x) < 15 && Math.abs(j.z - p0.z) < 15) return;
  const dx = S.pos.x - p0.x, dz = S.pos.z - p0.z, o = PLOT / 2 + 1.4;
  if (Math.abs(dx) > Math.abs(dz)) S.pos.x = p0.x + Math.sign(dx || 1) * o; else S.pos.z = p0.z + Math.sign(dz || 1) * o;
  S.spd = 0; guardShout(p);
}
function guardShout(p) {
  const now = performance.now(); if (now - (S.gShoutT || 0) < 3500) return; S.gShoutT = now; haptic('heavy');
  let best = null, bd = 1e9; for (const L of GUARDS.values()) for (const q of L) { const d = Math.hypot(q.g.position.x - S.pos.x, q.g.position.z - S.pos.z); if (d < bd) { bd = d; best = q; } }
  if (best && bd < 40) { npcSay(best, '✋ To‘xtang! Bu xususiy hudud!', 3000); best.chase = now + 3500; }
  if (now - (S.gToastT || 0) > 6000) { S.gToastT = now; toast('🛡️ Qorovul sizni to‘xtatdi: faqat egasi va do‘stlari kira oladi', false); }
}
function guardsFrame(dt, t) {
  if (!S.me) return;
  const now = performance.now();
  if (now - (S.gSyncT || 0) > 1000) {
    S.gSyncT = now; const seen = new Set();
    for (const { data: p } of S.plots.map.values()) {
      const n = p.house && !p.mt ? Math.min(4, p.guards || 0) : 0; if (!n) continue; seen.add(p.id);
      let L = GUARDS.get(p.id); if (!L) { L = []; GUARDS.set(p.id, L); }
      const slots = guardSlots(p);
      while (L.length < n) { const [hx, hz] = slots[L.length], g = npcModel('guard'); g.position.set(hx, 0, hz); scene.add(g); const lb = label('🛡️ Qorovul', { size: 28, scale: 0.01, bg: 'rgba(27,14,10,.72)', color: '#cfe6ff' }); lb.position.y = 2.4; g.add(lb); L.push({ g, hx, hz, bub: null, chase: 0 }); }
      while (L.length > n) { const q = L.pop(); disposeLabel(q.bub); scene.remove(q.g); }
    }
    for (const [id, L] of GUARDS) if (!seen.has(id)) { for (const q of L) scene.remove(q.g); GUARDS.delete(id); }
  }
  const px = S.pos.x, pz = S.pos.z;
  for (const [id, L] of GUARDS) {
    const p = S.plots.map.get(id)?.data; if (!p) continue;
    const far = Math.hypot(p.x - px, p.z - pz) > 120; const mine = p.owner === S.me.id;
    const intr = !S.room && !guardAllowed(p) && Math.abs(px - p.x) < PLOT / 2 + 6 && Math.abs(pz - p.z) < PLOT / 2 + 6;
    L.forEach((q, i) => {
      q.g.visible = !far && !S.room; if (far) return;
      let tx = q.hx, tz = q.hz;
      if (intr && (i === 0 || q.chase > now)) { tx = Math.max(p.x - PLOT / 2 + 0.5, Math.min(p.x + PLOT / 2 - 0.5, px)); tz = Math.max(p.z - PLOT / 2 + 0.5, Math.min(p.z + PLOT / 2 - 0.5, pz)); if (!q.warnT || now - q.warnT > 9000) { q.warnT = now; npcSay(q, '✋ To‘xtang! Kirish mumkin emas', 2500); } }
      const dx = tx - q.g.position.x, dz = tz - q.g.position.z, dd = Math.hypot(dx, dz), mv = dd > 0.25;
      if (mv) { const k = Math.min(1, (intr ? 4.2 : 2.2) * dt / dd); q.g.position.x += dx * k; q.g.position.z += dz * k; q.g.rotation.y = Math.atan2(dx, dz); }
      else { const fy = intr || (mine && Math.hypot(px - q.g.position.x, pz - q.g.position.z) < 8) ? Math.atan2(px - q.g.position.x, pz - q.g.position.z) : 0; let d = fy - q.g.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); q.g.rotation.y += d * Math.min(1, dt * 5); }
      q.g.position.y = heightAt(q.g.position.x, q.g.position.z);
      animateAvatar(q.g, mv, dt);
    });
  }
}

loop();
setLoad(60, 'Mars shahriga ulanmoqda…');
connect();

// ================================================================ YANGI-15: o'yinchilar do'konlari, kafe animatsiyasi
function cafeSit() { // eng yaqin bo'sh stulga o'tiramiz
  if (S.veh || S.room) return;
  const busy = q => [...S.players.values()].some(p => !p.hidden && Math.hypot(p.tx - q.x, p.tz - q.z) < 0.6);
  const st = CAFE_SEATS.filter(q => !busy(q)).sort((a, b) => Math.hypot(a.x - S.pos.x, a.z - S.pos.z) - Math.hypot(b.x - S.pos.x, b.z - S.pos.z))[0];
  if (!st || Math.hypot(st.x - S.pos.x, st.z - S.pos.z) > 16) return;
  S.pos.x = st.x; S.pos.z = st.z; S.ry = st.ry; send({ t: 'mv', x: +st.x.toFixed(2), z: +st.z.toFixed(2), ry: +st.ry.toFixed(2), v: null, a: 0 });
}
function cropEatHtml() {
  const cr = Object.entries(S.me.farm?.crops || {}).filter(([k, n]) => n > 0 && CROP_UI[k]); if (!cr.length) return '';
  const H = C().crop_hun || {};
  return `<p></p><h3 style="margin:6px 0">🧺 Omboringizdagi mahsulotlar</h3><div class="note">Farmdan yoki do‘konlardan olingan mahsulotni istalgan joyda yeyish mumkin.</div>${cr.map(([k, n]) => `<div class="row"><span style="font-size:24px">${CROP_UI[k][0]}</span><div class="grow"><b>${CROP_UI[k][1]} ×${n}</b><small>🍽️ +${H[k] || 8}</small></div><button class="btn small" data-ec="${k}">😋 Yeyish</button></div>`).join('')}`;
}
const shopOpenC = d => !!(d?.shop && (d.shop.rb || d.owner === S.me.id || S.players.has(d.owner)));
Object.assign(PANELS, {
  ushop: {
    title: id => { const d = S.plots.map.get(id)?.data; return d?.shop ? (d.shop.cr ? '👑 ' : '🏪 ') + d.shop.n : '🏪 Do‘kon'; },
    html: id => {
      const d = S.plots.map.get(id)?.data, X = C().shopx || {}; if (!d?.shop) return '<div class="note">Do‘kon yopilgan.</div>';
      const Sh = d.shop, it = Sh.it || {}, mine = d.owner === S.me.id, seeds = C().seeds || {};
      if (mine) {
        const crops = S.me.farm?.crops || {};
        return `<div class="note">🏪 Bu sizning do‘koningiz. Farm hosilini qo‘ying va narx belgilang (bozor narxidan ${X.mult || 4} baravargacha). Har savdodan ${Math.round((X.tax || 0.05) * 100)}% soliq shahar xazinasiga ketadi. Qorovullaringiz bo‘lsa, kioskni hovli chetiga qo‘ying — xaridorlar faqat kiosk yonigacha kiradi.${Sh.cr ? ' <b>👑 Bu hafta eng yaxshi do‘kon!</b>' : ''}</div>
        <div class="row"><input id="us-name" maxlength="24" value="${esc(Sh.n)}" placeholder="Do‘kon nomi" style="flex:1"><button class="btn small" id="us-save">🏷️ Saqlash</button></div>
        <div class="row"><span style="font-size:24px">🛰️</span><div class="grow"><b>Masofadan sotuv</b><small>${Sh.rb ? 'Yoqilgan — siz o‘yinda bo‘lmasangiz ham do‘kon sotadi' : 'Yoqilmagan — do‘kon faqat siz o‘yinda bo‘lganingizda ochiq'}</small></div>${Sh.rb ? '<span class="chip">✓ Bor</span>' : priceBtn('Yoqish', X.robot || 3000, 'id="us-rb"')}</div>
        <h3 style="margin:10px 0 4px">📦 Mahsulotlar</h3>
        ${Object.entries(seeds).map(([k, v]) => { const c = it[k] || [0, v.sell * 2], w = crops[k] || 0, mx = v.sell * (X.mult || 4); return `<div class="row" style="flex-wrap:wrap"><span style="font-size:24px">${CROP_UI[k]?.[0] || '📦'}</span><div class="grow"><b>${esc(v.name)}</b><small>Vitrinada: ${c[0]} · Omborda: ${w} · bozor 🪙${v.sell}</small></div>
          <input type="number" data-pr="${k}" value="${c[1]}" min="${v.sell}" max="${mx}" style="width:64px"><button class="btn small ghost" data-ps="${k}">💾</button>
          <button class="btn small" data-add="${k}" data-n="${Math.min(w, 10)}" ${w ? '' : 'disabled'}>+${Math.min(w, 10) || ''}</button><button class="btn small" data-add="${k}" data-n="${w}" ${w > 10 ? '' : 'disabled'}>Hammasi</button>${c[0] ? `<button class="btn small ghost" data-back="${k}" data-n="${c[0]}">↩️</button>` : ''}</div>`; }).join('')}
        <div class="note">💾 — narxni saqlash · ↩️ — vitrinadagini omborga qaytarish. Haftaning eng ko‘p sotgan do‘koni 👑 toj va +${fmt(X.prize || 1000)} tanga oladi.</div>
        <p></p><button class="btn small ghost" id="us-list">🏪 Barcha do‘konlar</button>`;
      }
      const open = shopOpenC(d), list = Object.entries(it).filter(([, v]) => v[0] > 0);
      return `<div class="facts"><span>👤 ${esc(d.oname || 'Marslik')}</span><span>${open ? '🟢 Ochiq' : '🔴 Yopiq'}</span>${Sh.rb ? '<span>🛰️ 24/7 sotuv</span>' : ''}${Sh.cr ? '<span>👑 Haftaning eng yaxshisi</span>' : ''}</div>
      ${open ? '' : '<div class="note">Egasi hozir o‘yinda emas va masofadan sotuv yoqilmagan. Keyinroq keling.</div>'}
      ${list.length ? list.map(([k, v]) => `<div class="row"><span style="font-size:24px">${CROP_UI[k]?.[0] || '📦'}</span><div class="grow"><b>${esc(seeds[k]?.name || k)}</b><small>Qoldi: ${v[0]} ta · 🍽️ +${(C().crop_hun || {})[k] || 8}</small></div><button class="btn small gold" data-buy="${k}" data-n="1" ${open && coinsOk(v[1]) ? '' : 'disabled'}>${fmt(v[1])} 🪙</button>${v[0] >= 5 ? `<button class="btn small" data-buy="${k}" data-n="5" ${open && coinsOk(v[1] * 5) ? '' : 'disabled'}>×5</button>` : ''}</div>`).join('') : '<div class="note">Vitrina hozircha bo‘sh.</div>'}
      <div class="note">Olingan mahsulot omboringizga tushadi: ☕ panelida yeysiz yoki Ferma bozorida sotasiz.</div>
      <p></p><button class="btn small ghost" id="us-list">🏪 Boshqa do‘konlar</button>`;
    },
    bind: (b, id) => {
      b.querySelector('#us-list')?.addEventListener('click', () => openPanel('shops'));
      b.querySelector('#us-save')?.addEventListener('click', () => { haptic(); send({ t: 'shop_cfg', plot: id, name: b.querySelector('#us-name').value }); });
      b.querySelector('#us-rb')?.addEventListener('click', () => { haptic('medium'); send({ t: 'shop_cfg', plot: id, robot: 1 }); });
      b.querySelectorAll('[data-ps]').forEach(x => x.onclick = () => { haptic(); send({ t: 'shop_stock', plot: id, k: x.dataset.ps, n: 0, price: +b.querySelector(`[data-pr="${x.dataset.ps}"]`).value }); });
      b.querySelectorAll('[data-add]').forEach(x => x.onclick = () => { haptic(); send({ t: 'shop_stock', plot: id, k: x.dataset.add, n: +x.dataset.n, price: +b.querySelector(`[data-pr="${x.dataset.add}"]`).value }); });
      b.querySelectorAll('[data-back]').forEach(x => x.onclick = () => { haptic(); send({ t: 'shop_stock', plot: id, k: x.dataset.back, n: -x.dataset.n }); });
      b.querySelectorAll('[data-buy]').forEach(x => x.onclick = () => { haptic('medium'); send({ t: 'shop_buy', plot: id, k: x.dataset.buy, n: +x.dataset.n }); });
    },
  },
  shops: {
    title: () => '🏪 O‘yinchilar do‘konlari',
    html: () => {
      const L = S.shopsList, X = C().shopx || {};
      const head = `<div class="note">Marsliklar o‘z hovlisida do‘kon ochib, farm hosilini sotadi. Haftaning eng ko‘p sotgan do‘koni <b>👑 toj</b> va <b>+${fmt(X.prize || 1000)} tanga</b> oladi.${L ? ` Hafta tugashiga: <b>${Math.max(0, Math.ceil((L.wkEnd - Date.now()) / 86400000))} kun</b>.` : ''}</div>`;
      if (!L) return head + '<div class="note">⏳ Yuklanmoqda…</div>';
      const mine = L.l.find(q => q.own);
      return head + (mine ? '' : `<div class="row"><span style="font-size:24px">🏪</span><div class="grow"><b>O‘z do‘koningizni oching</b><small>Mars Market → Bog‘ → Do‘kon (kiosk), so‘ng hovlingizga qo‘ying</small></div><button class="btn small" id="sh-mk">🛒 Market</button></div>`)
        + (L.l.length ? L.l.map((q, i) => `<div class="card" style="margin-top:8px"><h3>${q.cr ? '👑 ' : (i < 3 && q.s ? ['🥇 ', '🥈 ', '🥉 '][i] : '🏪 ')}${esc(q.n)}</h3><p>👤 ${esc(q.oname)} · ${q.open ? '🟢 Ochiq' : '🔴 Yopiq'}${q.rb ? ' · 🛰️' : ''} · bu hafta 🪙${fmt(q.s)}</p>
          <p>${Object.entries(q.it).filter(([, v]) => v[0] > 0).map(([k, v]) => `${CROP_UI[k]?.[0] || '📦'} ${v[1]}🪙`).join(' · ') || 'Vitrina bo‘sh'}</p>
          <div style="display:flex;gap:8px;flex-wrap:wrap">${q.own ? `<button class="btn small" data-mg="${q.id}">⚙️ Boshqarish</button>` : ''}<button class="btn small ghost" data-tx="${i}">🚕 Taksida borish</button></div></div>`).join('') : '<div class="note">Hali hech kim do‘kon ochmagan — birinchi bo‘ling!</div>');
    },
    bind: b => {
      const now = Date.now(); if (!S.shopsReq || now - S.shopsReq > 3000) { S.shopsReq = now; send({ t: 'shops' }); }
      b.querySelector('#sh-mk')?.addEventListener('click', () => openPanel('market', 'bog'));
      b.querySelectorAll('[data-mg]').forEach(x => x.onclick = () => openPanel('ushop', x.dataset.mg));
      b.querySelectorAll('[data-tx]').forEach(x => x.onclick = () => { const q = S.shopsList?.l[+x.dataset.tx]; if (q) taxiAsk({ n: '🏪 ' + q.n, x: q.x, z: q.z + 4 }); });
    },
  },
});
