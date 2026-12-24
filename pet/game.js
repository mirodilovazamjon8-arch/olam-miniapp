// Olam Pet World v2 — 3D virtual pet (Three.js r170)
import * as THREE from './three.module.min.js';
import { RoomEnvironment } from './RoomEnvironment.js';
import { RoundedBoxGeometry } from './RoundedBoxGeometry.js';

/* ============================== DATA ============================== */
const SPECIES = {
  cat:     { name: 'Mushuk',    emoji: '🐱', color: 0xf4a04c, accent: 0xfff7ee, price: 0,   desc: 'Erkatoy va mustaqil. Tozalikni yaxshi ko‘radi.', decay: { clean: 0.7 }, voice: 'meow' },
  dog:     { name: 'Kuchukcha', emoji: '🐶', color: 0xc68a52, accent: 0xf6e2c8, price: 0,   desc: 'Sodiq va o‘yinqaroq. Ko‘proq o‘yin istaydi.', decay: { happy: 1.3 }, voice: 'woof' },
  rabbit:  { name: 'Quyon',     emoji: '🐰', color: 0xf4ede4, accent: 0xffc7d1, price: 0,   desc: 'Yuvosh va chaqqon. Sakrashni yaxshi ko‘radi.', decay: {}, voice: 'squeak' },
  hamster: { name: 'Xomyak',    emoji: '🐹', color: 0xe9b878, accent: 0xfff4e2, price: 80,  desc: 'Shirin va ochofat. Tez-tez och qoladi.', decay: { hunger: 1.3 }, voice: 'squeak2' },
  panda:   { name: 'Panda',     emoji: '🐼', color: 0xf7f5f0, accent: 0x2a2522, price: 120, desc: 'Xotirjam va dangasa. Ko‘p uxlaydi.', decay: { hunger: 1.15, energy: 1.2 }, voice: 'grunt' },
  fox:     { name: 'Tulki',     emoji: '🦊', color: 0xe8772e, accent: 0xfff3e6, price: 150, desc: 'Ayyor va qiziquvchan. Mashqda +20% XP.', decay: {}, voice: 'yip' },
  dragon:  { name: 'Ajdarho',   emoji: '🐲', color: 0x4fb07a, accent: 0xf5d36b, price: 600, minLevel: 5, rare: true, desc: 'Afsonaviy! Mini-o‘yinlarda +50% tanga. Ucha oladi.', decay: {}, voice: 'roar' },
  unicorn: { name: 'Yakkashox', emoji: '🦄', color: 0xfbf3ff, accent: 0xc79bff, price: 800, minLevel: 8, rare: true, desc: 'Sehrli! +25% XP, sog‘lig‘i sekin pasayadi. Ucha oladi.', decay: {}, voice: 'neigh' },
};
const SPECIES_ORDER = ['cat', 'dog', 'rabbit', 'hamster', 'panda', 'fox', 'dragon', 'unicorn'];
const STATS = [
  ['hunger', '🍖', 'To‘qlik'], ['thirst', '💧', 'Suv'], ['happy', '😊', 'Kayfiyat'],
  ['energy', '⚡', 'Kuch'], ['clean', '🫧', 'Tozalik'], ['health', '❤️', 'Sog‘liq'],
];
// O'sish bosqichlari: daraja → nom, umumiy o'lcham, bosh nisbati
const STAGES = [
  { lvl: 1,  name: 'Chaqaloq', icon: '🍼', scale: 0.78, head: 1.22 },
  { lvl: 4,  name: 'Bola',     icon: '🧸', scale: 0.9,  head: 1.1 },
  { lvl: 8,  name: 'O‘smir',   icon: '🎒', scale: 1.0,  head: 1.03 },
  { lvl: 12, name: 'Katta',    icon: '👑', scale: 1.1,  head: 0.97 },
];
const stageOf = lvl => { let s = STAGES[0]; for (const x of STAGES) if (lvl >= x.lvl) s = x; return s; };
const TRICKS = [
  { id: 'sit',   name: 'O‘tir',  icon: '🪑', lvl: 1 },
  { id: 'jump',  name: 'Sakra',  icon: '⤴️', lvl: 2 },
  { id: 'spin',  name: 'Aylan',  icon: '🌀', lvl: 3 },
  { id: 'fly',   name: 'Uch',    icon: '🪽', lvl: 3, rareOnly: true },
  { id: 'roll',  name: 'Dumala', icon: '🔄', lvl: 5 },
  { id: 'dance', name: 'Raqs',   icon: '💃', lvl: 7 },
];
const ACCESSORIES = [
  { id: 'bow',     name: 'Bant',       icon: '🎀', price: 40 },
  { id: 'hat',     name: 'Shlyapa',    icon: '🎩', price: 60 },
  { id: 'scarf',   name: 'Sharf',      icon: '🧣', price: 80 },
  { id: 'glasses', name: 'Ko‘zoynak',  icon: '🕶️', price: 120 },
  { id: 'santa',   name: 'Qishki qalpoq', icon: '🎅', price: 90 },
  { id: 'crown',   name: 'Toj',        icon: '👑', price: 300 },
];
const DECOR = [
  { id: 'flowers',   name: 'Gulzor',        icon: '🌷', price: 50 },
  { id: 'mushrooms', name: 'Qo‘ziqorinlar', icon: '🍄', price: 70 },
  { id: 'lamp',      name: 'Bog‘ chirog‘i', icon: '🏮', price: 90 },
  { id: 'xmas',      name: 'Yangi yil archasi', icon: '🎄', price: 150 },
  { id: 'pond',      name: 'Kichik hovuz',  icon: '🪷', price: 200 },
];
const ROOFS = [
  { id: 0, name: 'Terrakota tom', color: 0xb5532f, price: 0 },
  { id: 1, name: 'Ko‘k tom',      color: 0x3f6fa8, price: 100 },
  { id: 2, name: 'Yashil tom',    color: 0x4f8a4a, price: 100 },
  { id: 3, name: 'Oltin tom',     color: 0xd9a13b, price: 250 },
];
const FOODS = [
  { id: 'treat',   name: 'Shirinlik', icon: '🍪', price: 15, desc: 'To‘qlik +15, kayfiyat +20' },
  { id: 'vitamin', name: 'Vitamin',   icon: '💊', price: 30, desc: 'Sog‘liq +40' },
];
// Uy jihozlari: w×d — katakchalar, seat — hayvon o'tiradigan balandlik, layer:'floor' — gilam (ustiga boshqa jihoz qo'yiladi)
const FURNITURE = [
  { id: 'petbed',    name: 'Yumshoq to‘shak',  icon: '🛏️', price: 60,  w: 1, d: 1, seat: 0.16, bed: true },
  { id: 'rug',       name: 'Dumaloq gilam',     icon: '🟠', price: 50,  w: 2, d: 2, layer: 'floor' },
  { id: 'plant',     name: 'Gul tuvak',         icon: '🪴', price: 40,  w: 1, d: 1 },
  { id: 'armchair',  name: 'Kreslo',            icon: '💺', price: 80,  w: 1, d: 1, seat: 0.5 },
  { id: 'sofa',      name: 'Divan',             icon: '🛋️', price: 130, w: 2, d: 1, seat: 0.5 },
  { id: 'table',     name: 'Kichik stol',       icon: '🪵', price: 70,  w: 1, d: 1 },
  { id: 'lamp',      name: 'Torsher',           icon: '💡', price: 90,  w: 1, d: 1, light: true },
  { id: 'shelf',     name: 'Kitob javoni',      icon: '📚', price: 110, w: 2, d: 1 },
  { id: 'toybox',    name: 'O‘yinchoq quti',    icon: '🧸', price: 70,  w: 1, d: 1, toy: true },
  { id: 'cattree',   name: 'O‘yin minorasi',    icon: '🗼', price: 150, w: 1, d: 1, seat: 1.28 },
  { id: 'aquarium',  name: 'Akvarium',          icon: '🐠', price: 220, w: 2, d: 1 },
  { id: 'tv',        name: 'Televizor',         icon: '📺', price: 180, w: 2, d: 1 },
  { id: 'fireplace', name: 'Kamin',             icon: '🔥', price: 260, w: 2, d: 1, light: true },
  { id: 'xmastree',  name: 'Uy archasi',        icon: '🎄', price: 150, w: 1, d: 1, light: true },
];
const FURN = Object.fromEntries(FURNITURE.map(f => [f.id, f]));
const WALLS = [
  { id: 0, name: 'Qumrang',   color: 0xead3b0, price: 0 },
  { id: 1, name: 'Shokolad',  color: 0x9b6a4a, price: 60 },
  { id: 2, name: 'Yalpiz',    color: 0xbcdcc4, price: 60 },
  { id: 3, name: 'Osmon',     color: 0xbcd5ec, price: 60 },
  { id: 4, name: 'Pushti',    color: 0xf3c9d2, price: 60 },
  { id: 5, name: 'Oltin naqsh', color: 0xf0d48a, price: 120, pattern: true },
];
const FLOORS = [
  { id: 0, name: 'Yog‘och',     color: 0xc08a58, price: 0,  kind: 'plank' },
  { id: 1, name: 'Qora yog‘och', color: 0x6e4a33, price: 60, kind: 'plank' },
  { id: 2, name: 'Plitka',       color: 0xebe3d6, price: 60, kind: 'tile' },
  { id: 3, name: 'Yashil gilam',  color: 0x86ad72, price: 80, kind: 'carpet' },
];
const GIFTS = [
  { id: 'treat',  name: 'Shirinlik', icon: '🍪', price: 15 },
  { id: 'vitamin', name: 'Vitamin',  icon: '💊', price: 30 },
  { id: 'coins',  name: '25 tanga',  icon: '🪙', price: 25 },
];
const MISSIONS = [
  { id: 'feed', name: '3 marta ovqatlantiring', icon: '🍖', need: 3, reward: 25 },
  { id: 'play', name: '3 marta o‘ynang',        icon: '🎾', need: 3, reward: 25 },
  { id: 'game', name: '2 ta mini-o‘yin o‘ynang', icon: '🎮', need: 2, reward: 35 },
  { id: 'clean', name: 'Hayvoningizni cho‘miltiring', icon: '🛁', need: 1, reward: 20 },
];
const ACHIEVEMENTS = [
  { id: 'lvl3',  name: '3-darajaga yeting',     icon: '🌱', reward: 50,  test: s => maxLevel(s) >= 3 },
  { id: 'lvl5',  name: '5-darajaga yeting',     icon: '🌿', reward: 100, test: s => maxLevel(s) >= 5 },
  { id: 'lvl10', name: '10-darajaga yeting',    icon: '🌳', reward: 250, test: s => maxLevel(s) >= 10 },
  { id: 'pets3', name: '3 ta hayvon asrang',    icon: '🐾', reward: 120, test: s => s.pets.length >= 3 },
  { id: 'catch25', name: 'To‘p ushlashda 25 ochko', icon: '🎯', reward: 80, test: s => s.best.catch >= 25 },
  { id: 'run300', name: 'Yugurishda 300 ochko', icon: '🏃', reward: 80, test: s => (s.best.run || 0) >= 300 },
  { id: 'jump15', name: 'Sakrashda 15 to‘siq',  icon: '🦘', reward: 80, test: s => (s.best.jump || 0) >= 15 },
  { id: 'race1', name: 'Poygada 1-o‘rin',       icon: '🏁', reward: 80, test: s => (s.best.raceWins || 0) >= 1 },
  { id: 'home5', name: 'Uyga 5 ta jihoz qo‘ying', icon: '🏠', reward: 60, test: s => s.room.items.length >= 5 },
  { id: 'friend', name: 'Do‘stga sovg‘a yuboring', icon: '🎁', reward: 50, test: s => (s.giftsSent || 0) >= 1 },
  { id: 'rare',  name: 'Noyob hayvon asrang',    icon: '✨', reward: 200, test: s => s.pets.some(p => SPECIES[p.species].rare) },
];

/* ============================== UTIL ============================== */
const $ = s => document.querySelector(s);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const wrapA = a => Math.atan2(Math.sin(a), Math.cos(a));
const todayStr = (d = new Date()) => d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
const weekNo = (t = Date.now()) => Math.floor((t / 86400000 + 3) / 7);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const tg = window.Telegram && window.Telegram.WebApp;
const loaderFill = p => { const el = $('#loader-fill'); if (el) el.style.width = p + '%'; };
loaderFill(30);

/* ============================== SAVE ============================== */
const tgUser = tg && tg.initDataUnsafe && tg.initDataUnsafe.user;
const uid = (tgUser && tgUser.id) || 'guest';
const SAVE_KEY = 'olam-pet-v1:' + uid;
function defaultRoom() {
  return { wall: 0, floor: 0, walls: [0], floors: [0], items: [{ k: 'a1', t: 'petbed', x: 6, z: 1, r: 0 }, { k: 'a2', t: 'plant', x: 7, z: 0, r: 0 }, { k: 'a3', t: 'rug', x: 3, z: 3, r: 0 }] };
}
function newSave() {
  return { v: 2, coins: 100, pets: [], active: 0, acc: [], decor: [], roofs: [0], roof: 0, inv: { treat: 2, vitamin: 0 },
    daily: { last: null, streak: 0 }, missions: { day: null, count: {}, claimed: {} }, ach: {}, best: { catch: 0, memory: 0, run: 0, jump: 0, raceWins: 0 },
    room: defaultRoom(), furn: { petbed: 1, plant: 1, rug: 1 }, friends: [], giftsSent: 0, week: { n: weekNo(), pts: 0 }, prizes: {},
    muted: false, lastTick: Date.now() };
}
function migrate(s) {
  const n = newSave();
  const out = Object.assign(n, s);
  out.best = Object.assign(n.best, s.best || {});
  out.room = s.room && Array.isArray(s.room.items) ? Object.assign(defaultRoom(), s.room) : defaultRoom();
  out.furn = s.furn || { petbed: 1, plant: 1, rug: 1 };
  out.friends = Array.isArray(s.friends) ? s.friends.slice(0, 50) : [];
  out.week = s.week && s.week.n === weekNo() ? s.week : { n: weekNo(), pts: 0 };
  out.prizes = s.prizes || {};
  out.v = 2;
  out.pets.forEach(p => { p.stats = Object.assign({ hunger: 70, thirst: 70, happy: 80, energy: 80, clean: 80, health: 100 }, p.stats || {}); if (!p.born) p.born = Date.now(); });
  return out;
}
function loadSave() {
  try { const s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); if (s && (s.v === 1 || s.v === 2)) return migrate(s); } catch (_) {}
  return newSave();
}
let S = loadSave();
let saveTimer = 0, dirty = true;
function save() { try { S.lastTick = Date.now(); localStorage.setItem(SAVE_KEY, JSON.stringify(S)); dirty = true; } catch (_) {} }
const maxLevel = s => s.pets.reduce((m, p) => Math.max(m, p.level), 0);
const pet = () => S.pets[S.active];
const xpNeed = lvl => 40 + lvl * 30;
const ageDays = p => Math.max(1, Math.floor((Date.now() - (p.born || Date.now())) / 86400000) + 1);
/* ============================== AUDIO ============================== */
let AC = null;
function ac() { if (S.muted) return null; if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (_) { return null; } } if (AC.state === 'suspended') AC.resume(); return AC; }
function tone(freqs, dur = 0.2, type = 'sine', vol = 0.18, delay = 0, filter = 0) {
  const a = ac(); if (!a) return;
  const t0 = a.currentTime + delay, o = a.createOscillator(), g = a.createGain();
  o.type = type; const f = Array.isArray(freqs) ? freqs : [freqs];
  o.frequency.setValueAtTime(f[0], t0); f.slice(1).forEach((v, i) => o.frequency.linearRampToValueAtTime(v, t0 + dur * (i + 1) / (f.length - 1 || 1)));
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  let node = o; if (filter) { const fl = a.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = filter; o.connect(fl); node = fl; }
  node.connect(g); g.connect(a.destination); o.start(t0); o.stop(t0 + dur + 0.05);
}
function noise(dur = 0.2, vol = 0.12, freq = 1200, delay = 0) {
  const a = ac(); if (!a) return;
  const len = Math.floor(a.sampleRate * dur), b = a.createBuffer(1, len, a.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
  s.buffer = b; f.type = 'bandpass'; f.frequency.value = freq; g.gain.value = vol; s.connect(f); f.connect(g); g.connect(a.destination); s.start(a.currentTime + delay);
}
const SFX = {
  click: () => tone(660, 0.06, 'triangle', 0.08),
  coin: () => { tone(988, 0.1, 'sine', 0.12); tone(1319, 0.18, 'sine', 0.12, 0.08); },
  level: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.14, i * 0.1)),
  eat: () => { for (let i = 0; i < 4; i++) noise(0.06, 0.1, 2500, i * 0.18); },
  drink: () => { for (let i = 0; i < 4; i++) tone([500, 900], 0.08, 'sine', 0.08, i * 0.22); },
  splash: () => { noise(0.5, 0.14, 900); noise(0.4, 0.08, 2400, 0.2); },
  throw: () => tone([300, 800], 0.18, 'triangle', 0.08),
  bad: () => tone([300, 180], 0.25, 'square', 0.06, 0, 900),
  pop: () => tone([400, 1200], 0.08, 'sine', 0.1),
};
const VOICES = {
  meow: () => tone([620, 900, 520], 0.5, 'sawtooth', 0.07, 0, 1800),
  woof: () => { tone([210, 140], 0.13, 'square', 0.08, 0, 900); tone([210, 140], 0.13, 'square', 0.08, 0.2, 900); },
  squeak: () => { tone([1100, 1500], 0.1, 'sine', 0.1); tone([1200, 1600], 0.1, 'sine', 0.1, 0.14); },
  squeak2: () => { for (let i = 0; i < 3; i++) tone([1500, 1900], 0.06, 'sine', 0.08, i * 0.09); },
  grunt: () => tone([150, 120, 110], 0.35, 'sawtooth', 0.09, 0, 600),
  yip: () => { for (let i = 0; i < 3; i++) tone([700, 1050], 0.08, 'triangle', 0.1, i * 0.12); },
  roar: () => { tone([110, 70], 0.7, 'sawtooth', 0.12, 0, 700); noise(0.6, 0.06, 500); },
  neigh: () => tone([500, 850, 700, 900, 420], 0.7, 'triangle', 0.1),
};
const voice = () => { const p = pet(); if (p) (VOICES[SPECIES[p.species].voice] || VOICES.squeak)(); };
const haptic = (k = 'light') => { try { tg && tg.HapticFeedback && tg.HapticFeedback.impactOccurred(k); } catch (_) {} };

SFX.jump = () => tone([380, 760], 0.16, 'sine', 0.1);
SFX.hit = () => { tone([220, 90], 0.3, 'square', 0.08, 0, 700); noise(0.18, 0.1, 400); };
SFX.whistle = () => tone([1400, 1800, 1400], 0.4, 'sine', 0.1);
SFX.go = () => tone([880, 1320], 0.35, 'triangle', 0.14);
SFX.purr = () => { for (let i = 0; i < 6; i++) tone([70, 90], 0.12, 'sawtooth', 0.035, i * 0.13, 300); };
SFX.door = () => { tone([300, 240], 0.15, 'triangle', 0.08); tone([240, 320], 0.12, 'triangle', 0.06, 0.18); };
SFX.place = () => { tone([520, 700], 0.08, 'triangle', 0.1); noise(0.05, 0.05, 1800); };

/* ============================== RENDERER ============================== */
const canvas = $('#scene');
const LOW = (navigator.hardwareConcurrency || 4) <= 4 || (navigator.deviceMemory || 4) <= 3;
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: (window.devicePixelRatio || 1) < 2.5, powerPreference: 'high-performance' });
} catch (e) {
  $('#loader-text').textContent = 'Qurilmangiz 3D grafikani (WebGL) qo‘llab-quvvatlamaydi.';
  throw e;
}
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, LOW ? 1.35 : 1.8));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 400);
scene.fog = new THREE.Fog(0xf3d3a6, 38, 120);
{
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.42;
  pm.dispose();
}
loaderFill(42);

const matCache = new Map();
function M(color, extra) {
  const key = 's' + color + (extra ? JSON.stringify(extra) : '');
  if (!matCache.has(key)) matCache.set(key, new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.8, metalness: 0 }, extra || {})));
  return matCache.get(key);
}
// Yumshoq "momiq" teri: sheen bilan baxmal ko'rinish
function FUR(color) {
  const key = 'f' + color;
  if (!matCache.has(key)) {
    const c = new THREE.Color(color);
    matCache.set(key, new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.88, metalness: 0, sheen: 1, sheenRoughness: 0.42, sheenColor: c.clone().lerp(new THREE.Color(0xffffff), 0.55), envMapIntensity: 0.6 }));
  }
  return matCache.get(key);
}
const GLOSS = (color) => { const key = 'g' + color; if (!matCache.has(key)) matCache.set(key, new THREE.MeshPhysicalMaterial({ color, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05 })); return matCache.get(key); };
const BASIC = (color, extra) => { const key = 'b' + color + (extra ? JSON.stringify(extra) : ''); if (!matCache.has(key)) matCache.set(key, new THREE.MeshBasicMaterial(Object.assign({ color }, extra || {}))); return matCache.get(key); };
const G = {
  sph: new THREE.SphereGeometry(1, 36, 26), sphLow: new THREE.SphereGeometry(1, 16, 12), cone: new THREE.ConeGeometry(1, 1, 28),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 28), box: new THREE.BoxGeometry(1, 1, 1), rbox: new RoundedBoxGeometry(1, 1, 1, 3, 0.14),
  rbox2: new RoundedBoxGeometry(1, 1, 1, 2, 0.06), torus: new THREE.TorusGeometry(1, 0.25, 14, 32), ico: new THREE.IcosahedronGeometry(1, 2),
  half: new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), plane: new THREE.PlaneGeometry(1, 1),
};
function mk(geo, mat, x = 0, y = 0, z = 0, parent = null, shadow = true) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = false; if (parent) parent.add(m); return m;
}
function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  return t;
}
const shadowTex = canvasTex(128, 128, (x, w) => { const g = x.createRadialGradient(64, 64, 4, 64, 64, 62); g.addColorStop(0, 'rgba(40,20,10,0.55)'); g.addColorStop(0.55, 'rgba(40,20,10,0.25)'); g.addColorStop(1, 'rgba(40,20,10,0)'); x.fillStyle = g; x.fillRect(0, 0, w, w); });
function blobShadow(size = 1.2) {
  const m = new THREE.Mesh(G.plane, new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, toneMapped: false }));
  m.rotation.x = -Math.PI / 2; m.scale.set(size, size, 1); m.renderOrder = 1; return m;
}

/* ============================== LIGHTS & SKY ============================== */
const hemi = new THREE.HemisphereLight(0xfff3e0, 0x7a5a3a, 1.2); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff0d6, 2.6);
sun.castShadow = true; sun.shadow.mapSize.set(LOW ? 1024 : 2048, LOW ? 1024 : 2048);
Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 80 });
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; sun.shadow.radius = 4; scene.add(sun); scene.add(sun.target);
const skyU = { top: { value: new THREE.Color(0x8fc3ec) }, mid: { value: new THREE.Color(0xf8dfb8) }, bot: { value: new THREE.Color(0xd9b27c) } };
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 16), new THREE.ShaderMaterial({
  uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
  vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }',
  fragmentShader: 'uniform vec3 top; uniform vec3 mid; uniform vec3 bot; varying vec3 vW; void main(){ float h = normalize(vW - cameraPosition).y; vec3 c = h > 0.0 ? mix(mid, top, pow(clamp(h,0.0,1.0), 0.55)) : mix(mid, bot, pow(clamp(-h,0.0,1.0), 0.4)); gl_FragColor = vec4(c, 1.0); #include <tonemapping_fragment>\n#include <colorspace_fragment>\n}',
}));
skyDome.renderOrder = -10; scene.add(skyDome);
const sunDisc = mk(G.sphLow, BASIC(0xfff2c4, { fog: false }), 0, 0, 0, scene, false); sunDisc.scale.setScalar(5);
const moonDisc = mk(G.sphLow, BASIC(0xf2efe6, { fog: false }), 0, 0, 0, scene, false); moonDisc.scale.setScalar(3.4);
const stars = (() => {
  const n = 500, p = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const th = Math.random() * Math.PI * 2, ph = Math.random() * 1.25; p[i * 3] = Math.cos(th) * Math.sin(ph) * 200; p[i * 3 + 1] = Math.cos(ph) * 150 + 10; p[i * 3 + 2] = Math.sin(th) * Math.sin(ph) * 200; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const pts = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xfff6e0, size: 1.4, transparent: true, opacity: 0, fog: false, depthWrite: false })); scene.add(pts); return pts;
})();
const rain = (() => {
  const n = LOW ? 500 : 900, p = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { p[i * 3] = rand(-16, 16); p[i * 3 + 1] = rand(0, 16); p[i * 3 + 2] = rand(-16, 16); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const pts = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xd6e8ff, size: 0.09, transparent: true, opacity: 0.7, depthWrite: false })); pts.visible = false; scene.add(pts); return pts;
})();
const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, transparent: true, opacity: 0.95, fog: false });
const clouds = [];
for (let i = 0; i < 7; i++) {
  const c = new THREE.Group();
  for (let j = 0; j < 5; j++) { const s = mk(G.sph, cloudMat, j * 2.2 - 4.4, rand(-0.4, 0.8) + (j === 2 ? 1 : 0), rand(-1, 1), c, false); s.scale.setScalar(rand(1.8, 2.8)); }
  c.position.set(rand(-90, 90), rand(34, 48), rand(-110, -40)); c.userData.v = rand(0.6, 1.4); scene.add(c); clouds.push(c);
}

/* ============================== GARDEN ============================== */
const garden = new THREE.Group(); scene.add(garden);
const PATH_R = 9.7;
function hillY(x, z) { const r = Math.hypot(x, z); const k = clamp((r - 22) / 40, 0, 1); return k * k * (Math.sin(x * 0.07) * 4 + Math.cos(z * 0.06) * 4 + Math.sin((x + z) * 0.11) * 2 + 5); }
(() => {
  // atrofdagi tepaliklar
  const g = new THREE.PlaneGeometry(260, 260, 90, 90); g.rotateX(-Math.PI / 2);
  const pos = g.attributes.position, col = new Float32Array(pos.count * 3), cA = new THREE.Color(0x9cc067), cB = new THREE.Color(0xd9b27c), cC = new THREE.Color(0x7aa654), tmp = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), y = hillY(x, z); pos.setY(i, y - 0.03);
    const r = Math.hypot(x, z); tmp.copy(cA).lerp(cC, (Math.sin(x * 0.3) * Math.cos(z * 0.27) + 1) * 0.25).lerp(cB, clamp((r - 40) / 70, 0, 0.8));
    col[i * 3] = tmp.r; col[i * 3 + 1] = tmp.g; col[i * 3 + 2] = tmp.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
  const m = mk(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), 0, 0, 0, garden, false); m.receiveShadow = true;
})();
const ground = mk(new THREE.CircleGeometry(17, 72), M(0x95bd5e, { roughness: 0.95 }), 0, 0, 0, garden, false); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true;
const pathTex = canvasTex(256, 32, (x, w, h) => { x.fillStyle = '#e8c895'; x.fillRect(0, 0, w, h); for (let i = 0; i < 60; i++) { x.fillStyle = `rgba(${150 + Math.random() * 60},${110 + Math.random() * 40},70,0.35)`; x.beginPath(); x.arc(Math.random() * w, Math.random() * h, 1 + Math.random() * 3, 0, 7); x.fill(); } }, [24, 1]);
const path = mk(new THREE.RingGeometry(9, 10.4, 96, 1), new THREE.MeshStandardMaterial({ map: pathTex, roughness: 1 }), 0, 0.012, 0, garden, false); path.rotation.x = -Math.PI / 2; path.receiveShadow = true;
// o't va gullar (instanced)
(() => {
  const n = LOW ? 520 : 1100, geo = new THREE.ConeGeometry(0.035, 0.22, 4); geo.translate(0, 0.11, 0);
  const im = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: 0.9 }), n), d = new THREE.Object3D(), c = new THREE.Color();
  let k = 0; while (k < n) { const r = rand(0.8, 16.6), a = rand(0, Math.PI * 2); if (Math.abs(r - PATH_R) < 0.95) continue; d.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); d.rotation.set(rand(-0.25, 0.25), rand(0, 3), rand(-0.25, 0.25)); d.scale.set(1, rand(0.6, 1.5), 1); d.updateMatrix(); im.setMatrixAt(k, d.matrix); im.setColorAt(k, c.setHSL(rand(0.22, 0.29), rand(0.4, 0.6), rand(0.32, 0.46))); k++; }
  im.receiveShadow = true; garden.add(im);
  const fn = LOW ? 40 : 80, fl = new THREE.InstancedMesh(new THREE.SphereGeometry(0.075, 10, 8), new THREE.MeshStandardMaterial({ roughness: 0.6 }), fn), cols = [0xff8fab, 0xffd166, 0xffffff, 0xc7a0ff, 0xff9f6b];
  k = 0; while (k < fn) { const r = rand(2, 16), a = rand(0, Math.PI * 2); if (Math.abs(r - PATH_R) < 1.2) continue; d.position.set(Math.cos(a) * r, rand(0.18, 0.3), Math.sin(a) * r); d.rotation.set(0, 0, 0); d.scale.setScalar(rand(0.7, 1.3)); d.updateMatrix(); fl.setMatrixAt(k, d.matrix); fl.setColorAt(k, c.setHex(pick(cols))); k++; }
  garden.add(fl);
})();
// panjara
(() => {
  const n = 72, post = new THREE.InstancedMesh(new RoundedBoxGeometry(0.2, 0.95, 0.2, 2, 0.06), M(0xc4915e), n), d = new THREE.Object3D();
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; d.position.set(Math.cos(a) * 16, 0.47, Math.sin(a) * 16); d.rotation.set(0, -a, 0); d.updateMatrix(); post.setMatrixAt(i, d.matrix); }
  post.castShadow = true; garden.add(post);
  const rail = mk(new THREE.TorusGeometry(16, 0.055, 8, 160), M(0xd3a06c), 0, 0.7, 0, garden); rail.rotation.x = Math.PI / 2;
  const rail2 = rail.clone(); rail2.position.y = 0.36; garden.add(rail2);
})();
// daraxtlar — yumshoq, dumaloq barglar
function tree(x, z, s = 1, parent = garden) {
  const t = new THREE.Group(); t.position.set(x, 0, z); t.scale.setScalar(s);
  const tr = mk(new THREE.CylinderGeometry(0.16, 0.28, 2, 14), M(0x8a5a35, { roughness: 1 }), 0, 1, 0, t);
  const cols = [0x6fae4f, 0x7cbb59, 0x5e9a46];
  [[0, 2.5, 0, 1.25], [0.75, 2.2, 0.3, 0.9], [-0.7, 2.3, -0.25, 0.95], [0.1, 3.25, -0.1, 0.95], [-0.2, 2.6, 0.7, 0.8]].forEach(([a, b, c, r], i) => { const f = mk(G.sph, M(cols[i % 3], { roughness: 0.9 }), a, b, c, t); f.scale.setScalar(r); });
  parent.add(t); return t;
}
[[12.5, -6], [13, 4], [7, 12], [-4, 13], [-12.5, 7], [-13.5, -2], [3, -13], [10, -10.5], [-10, 11]].forEach(([x, z], i) => tree(x, z, 0.9 + (i % 3) * 0.15));
for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2 + rand(-0.1, 0.1), r = rand(24, 46); const x = Math.cos(a) * r, z = Math.sin(a) * r; const t = tree(x, z, rand(1.1, 1.8)); t.position.y = hillY(x, z) - 0.2; t.traverse(o => { o.castShadow = false; }); }
[[-2, 12.2], [11.8, 0.5], [-12, 3], [5, -12.6], [-8.5, -10]].forEach(([x, z]) => { const b = new THREE.Group(); b.position.set(x, 0, z); [[0, 0.45, 0, 0.6], [0.5, 0.35, 0.1, 0.45], [-0.45, 0.35, -0.1, 0.48]].forEach(([a, y, c, r]) => { const s = mk(G.sph, M(0x6aa64c, { roughness: 0.9 }), a, y, c, b); s.scale.setScalar(r); }); garden.add(b); });
[[8, 6.5], [-7.5, 6], [1, -11.8]].forEach(([x, z]) => { const r = mk(G.ico, M(0xb3a596, { roughness: 0.9 }), x, 0.15, z, garden); r.scale.set(0.6, 0.35, 0.5); });

// uy
const HOUSE = new THREE.Vector3(-6, 0, -6.5);
const DOOR = HOUSE.clone().add(new THREE.Vector3(0, 0, 2.6));
const roofMat = new THREE.MeshStandardMaterial({ color: ROOFS[0].color, roughness: 0.7 });
const windowMat = new THREE.MeshStandardMaterial({ color: 0x6b5a4a, roughness: 0.3, emissive: 0x000000 });
const houseGroup = new THREE.Group();
const doorMesh = (() => {
  const h = houseGroup; h.position.copy(HOUSE);
  const plank = canvasTex(256, 256, (x, w, hh) => { x.fillStyle = '#c98a52'; x.fillRect(0, 0, w, hh); for (let i = 0; i < 8; i++) { const y = i * hh / 8; x.fillStyle = i % 2 ? '#c2804a' : '#cf9358'; x.fillRect(0, y, w, hh / 8); x.fillStyle = 'rgba(80,40,18,.55)'; x.fillRect(0, y, w, 3); for (let j = 0; j < 6; j++) { x.fillStyle = 'rgba(110,60,30,.18)'; x.fillRect(Math.random() * w, y + 6 + Math.random() * 18, 30 + Math.random() * 60, 2); } } }, [2, 1.4]);
  const base = mk(new RoundedBoxGeometry(4.4, 2.8, 3.6, 3, 0.18), new THREE.MeshStandardMaterial({ map: plank, roughness: 0.85 }), 0, 1.4, 0, h); base.receiveShadow = true;
  const sh = new THREE.Shape(); sh.moveTo(-2.75, 0); sh.lineTo(0, 2.05); sh.lineTo(2.75, 0); sh.lineTo(-2.75, 0);
  const rg = new THREE.ExtrudeGeometry(sh, { depth: 4.1, bevelEnabled: true, bevelSize: 0.14, bevelThickness: 0.14, bevelSegments: 4, curveSegments: 4 }); rg.translate(0, 0, -2.05);
  const roof = mk(rg, roofMat, 0, 2.72, 0, h); roof.receiveShadow = true;
  const ds = new THREE.Shape(); ds.moveTo(-0.55, 0); ds.lineTo(-0.55, 1.25); ds.absarc(0, 1.25, 0.55, Math.PI, 0, true); ds.lineTo(0.55, 0); ds.lineTo(-0.55, 0);
  const door = mk(new THREE.ExtrudeGeometry(ds, { depth: 0.08, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 2 }), M(0x8a5a35, { roughness: 0.6 }), 0, 0, 1.8, h);
  const knob = mk(G.sphLow, GLOSS(0xf0c46b), 0.36, 0.9, 1.95, h); knob.scale.setScalar(0.07);
  [-1.45, 1.45].forEach(x => { const w = mk(new RoundedBoxGeometry(0.85, 0.85, 0.08, 2, 0.04), windowMat, x, 1.7, 1.81, h); const fr = mk(new RoundedBoxGeometry(1.02, 1.02, 0.06, 2, 0.05), M(0xffffff), x, 1.7, 1.79, h); const bar = mk(G.box, M(0xffffff), x, 1.7, 1.86, h, false); bar.scale.set(0.05, 0.85, 0.02); const bar2 = bar.clone(); bar2.scale.set(0.85, 0.05, 0.02); h.add(bar2); const box = mk(new RoundedBoxGeometry(1, 0.22, 0.3, 2, 0.06), M(0x9b6a4a), x, 1.18, 1.95, h); for (let i = 0; i < 4; i++) { const f = mk(G.sphLow, M(pick([0xff8fab, 0xffd166, 0xc7a0ff])), x - 0.35 + i * 0.23, 1.36, 1.95, h); f.scale.setScalar(0.09); } });
  const chim = mk(new RoundedBoxGeometry(0.55, 1.3, 0.55, 2, 0.08), M(0xa3593a), 1.25, 4.1, -0.6, h);
  const step = mk(new RoundedBoxGeometry(1.7, 0.18, 0.8, 2, 0.06), M(0xd9b27c), 0, 0.09, 2.2, h);
  garden.add(h); return door;
})();
const smoke = []; for (let i = 0; i < 5; i++) { const s = mk(G.sphLow, new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, roughness: 1 }), 0, 0, 0, garden, false); s.userData.t = i / 5; smoke.push(s); }
// panja belgisi (to'shak, idish, uy uchun)
function pawMark(mat, sc = 1) {
  const g = new THREE.Group();
  const pad = mk(G.sph, mat, 0, -0.05, 0, g, false); pad.scale.set(0.16, 0.13, 0.04);
  [[-0.15, 0.1, 0.06], [-0.055, 0.17, 0.065], [0.055, 0.17, 0.065], [0.15, 0.1, 0.06]].forEach(([x, y, r]) => { const t = mk(G.sph, mat, x, y, 0, g, false); t.scale.set(r, r * 1.15, 0.035); });
  g.scale.setScalar(sc); return g;
}
const GOLD_PAW = new THREE.MeshPhysicalMaterial({ color: 0xf2c25a, roughness: 0.25, metalness: 0.6, clearcoat: 1, emissive: 0x5a3a08, emissiveIntensity: 0.4 });
// to'shak (bog'da) — katta, yumshoq, oldida oltin panja
const BED = new THREE.Vector3(0, 0, 1.2);
const GBED = { p: BED, y: 0.08, bed: true };
const bedMesh = (() => {
  const b = new THREE.Group(); b.position.copy(BED);
  const base = mk(G.cyl, FUR(0x6e3b22), 0, 0.07, 0, b); base.scale.set(1.18, 0.1, 1.18); base.receiveShadow = true;
  const ring = mk(new THREE.TorusGeometry(0.92, 0.27, 20, 48), FUR(0x8e5434), 0, 0.24, 0, b); ring.rotation.x = Math.PI / 2; ring.scale.set(1, 1, 0.72);
  const cush = mk(G.sph, FUR(0xb0714a), 0, 0.13, 0, b); cush.scale.set(0.9, 0.1, 0.9); cush.receiveShadow = true;
  const pw = pawMark(GOLD_PAW, 1.05); pw.position.set(0, 0.25, 1.15); b.add(pw);
  garden.add(b); return b;
})();
// idishlar
const FOOD = new THREE.Vector3(1.6, 0, 2.4), WATER = new THREE.Vector3(2.7, 0, 1.3);
const bowlGeo = new THREE.LatheGeometry([[0, 0], [0.3, 0], [0.38, 0.04], [0.46, 0.24], [0.42, 0.27], [0.34, 0.08], [0, 0.08]].map(([x, y]) => new THREE.Vector2(x, y)), 32);
function bowl(pos, color, parent, steel) { const b = new THREE.Group(); b.position.copy(pos); mk(bowlGeo, steel ? new THREE.MeshPhysicalMaterial({ color: 0xc9c0ba, metalness: 0.45, roughness: 0.3, clearcoat: 0.6 }) : GLOSS(color), 0, 0, 0, b); if (steel) { b.scale.setScalar(1.25); const pw = pawMark(GOLD_PAW, 0.42); pw.position.set(0, 0.15, 0.42); pw.rotation.x = -0.35; b.add(pw); } parent.add(b); return b; }
const foodBowl = bowl(FOOD, 0xd9963c, garden, true), waterBowl = bowl(WATER, 0x3f86c6, garden);
function fillFood(b) { const f = new THREE.Group(); for (let i = 0; i < 14; i++) { const s = mk(G.sphLow, M(0x9a5a2e), rand(-0.22, 0.22), 0.14 + rand(0, 0.07), rand(-0.22, 0.22), f, false); s.scale.setScalar(0.07); } f.visible = false; b.add(f); return f; }
function fillWater(b) { const w = mk(G.cyl, new THREE.MeshPhysicalMaterial({ color: 0x7fc8f0, roughness: 0.05, transparent: true, opacity: 0.8, clearcoat: 1 }), 0, 0.17, 0, b, false); w.scale.set(0.38, 0.02, 0.38); w.visible = false; return w; }
const foodFill = fillFood(foodBowl), waterFill = fillWater(waterBowl);
// vanna
const TUB = new THREE.Vector3(6, 0, 1.2);
const tubWater = (() => {
  const t = new THREE.Group(); t.position.copy(TUB);
  const tg2 = new THREE.LatheGeometry([[0, 0.12], [0.85, 0.12], [1.05, 0.3], [1.15, 0.85], [1.22, 0.92], [1.12, 0.94], [1.02, 0.4], [0.82, 0.22], [0, 0.22]].map(([x, y]) => new THREE.Vector2(x, y)), 40);
  const body = mk(tg2, GLOSS(0xfaf6ef), 0, 0, 0, t); body.scale.z = 0.7;
  [[-0.7, -0.4], [0.7, -0.4], [-0.7, 0.4], [0.7, 0.4]].forEach(([x, z]) => { const f = mk(G.sphLow, GLOSS(0xf0c46b), x, 0.08, z, t); f.scale.setScalar(0.13); });
  const w = mk(G.cyl, new THREE.MeshPhysicalMaterial({ color: 0x9fd8f5, roughness: 0.05, transparent: true, opacity: 0.75, clearcoat: 1 }), 0, 0.72, 0, t, false); w.scale.set(1.08, 0.02, 0.74); w.visible = false;
  garden.add(t); return w;
})();
// to'p
const ballTex = canvasTex(256, 128, (x, w, h) => { const cols = ['#3d46d6', '#ffffff', '#7b3fd6', '#ffffff']; for (let k = 0; k < 8; k++) { x.fillStyle = cols[k % 4]; x.beginPath(); x.moveTo(k * w / 8, 0); x.lineTo((k + 1) * w / 8, 0); x.lineTo((k + 1) * w / 8 + 24, h); x.lineTo(k * w / 8 + 24, h); x.fill(); } x.fillStyle = '#3d46d6'; x.fillRect(0, 0, w, 8); x.fillRect(0, h - 8, w, 8); });
const ball = mk(G.sph, new THREE.MeshPhysicalMaterial({ map: ballTex, roughness: 0.35, clearcoat: 0.6 }), -1.75, 0.2, 1.7, garden); ball.scale.setScalar(0.2);
// bezaklar
const decorObjs = {};
decorObjs.flowers = (() => { const g = new THREE.Group(); const cols = [0xff6f91, 0xffd166, 0xc77dff, 0xff9f43]; for (let i = 0; i < 16; i++) { const x = -8.3 + (i % 8) * 0.65, z = -3.6 + Math.floor(i / 8) * 0.5; const st = mk(G.cyl, M(0x5e9a46), x, 0.2, z, g, false); st.scale.set(0.025, 0.4, 0.025); for (let j = 0; j < 5; j++) { const a = j / 5 * Math.PI * 2; const pt = mk(G.sphLow, M(cols[i % 4], { roughness: 0.6 }), x + Math.cos(a) * 0.07, 0.44, z + Math.sin(a) * 0.07, g, false); pt.scale.set(0.07, 0.035, 0.07); } const c = mk(G.sphLow, M(0xfff1a8), x, 0.46, z, g, false); c.scale.setScalar(0.045); } garden.add(g); return g; })();
decorObjs.mushrooms = (() => { const g = new THREE.Group(); [[-8.5, 4], [-8, 4.6], [-9.2, 4.5], [-8.7, 5.2]].forEach(([x, z], i) => { const s = 0.8 + i * 0.15; const st = mk(G.cyl, M(0xfff1dc), x, 0.18 * s, z, g); st.scale.set(0.08 * s, 0.36 * s, 0.08 * s); const cap = mk(G.half, M(0xd9433b, { roughness: 0.5 }), x, 0.34 * s, z, g); cap.scale.set(0.26 * s, 0.18 * s, 0.26 * s); for (let k = 0; k < 4; k++) { const d = mk(G.sphLow, M(0xffffff), x + Math.cos(k * 1.7) * 0.13 * s, 0.34 * s + 0.11 * s, z + Math.sin(k * 1.7) * 0.13 * s, g, false); d.scale.setScalar(0.03 * s); } }); garden.add(g); return g; })();
const lampLight = new THREE.PointLight(0xffc27a, 0, 10, 1.6);
decorObjs.lamp = (() => { const g = new THREE.Group(); g.position.set(-0.6, 0, -6.2); const p = mk(G.cyl, M(0x3a2a20, { metalness: 0.4, roughness: 0.5 }), 0, 1.1, 0, g); p.scale.set(0.06, 2.2, 0.06); const l = mk(G.sph, BASIC(0xffd9a0), 0, 2.3, 0, g, false); l.scale.setScalar(0.24); const cap = mk(G.cone, M(0x3a2a20), 0, 2.56, 0, g); cap.scale.set(0.3, 0.2, 0.3); g.userData.bulb = l; lampLight.position.set(0, 2.3, 0); g.add(lampLight); garden.add(g); return g; })();
decorObjs.xmas = (() => { const g = new THREE.Group(); g.position.set(8.6, 0, -4); const tr = mk(G.cyl, M(0x8a5a35), 0, 0.3, 0, g); tr.scale.set(0.15, 0.6, 0.15); [[1.1, 1.2, 0.9], [0.85, 1.0, 1.6], [0.6, 0.8, 2.2]].forEach(([r, h, y]) => { const c = mk(G.cone, M(0x2f7a3e, { roughness: 0.85 }), 0, y, 0, g); c.scale.set(r, h, r); }); const st = mk(G.sphLow, BASIC(0xffd34d), 0, 2.75, 0, g, false); st.scale.setScalar(0.16); const bc = [0xff4d4d, 0xffd34d, 0x4da6ff]; for (let i = 0; i < 12; i++) { const a = i * 2.3, y = 0.8 + (i % 6) * 0.27, r = 0.98 - (y - 0.8) * 0.4; const b = mk(G.sphLow, GLOSS(bc[i % 3]), Math.cos(a) * r, y, Math.sin(a) * r, g, false); b.scale.setScalar(0.08); } garden.add(g); return g; })();
decorObjs.pond = (() => { const g = new THREE.Group(); g.position.set(-5, 0, 6.5); const w = mk(new THREE.CircleGeometry(1.6, 40), new THREE.MeshPhysicalMaterial({ color: 0x5fb2d9, roughness: 0.05, clearcoat: 1 }), 0, 0.02, 0, g, false); w.rotation.x = -Math.PI / 2; w.scale.set(1.3, 1, 1); for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; const r = mk(G.ico, M(0xb3a596), Math.cos(a) * 2.08, 0.08, Math.sin(a) * 1.62, g); r.scale.set(0.3, 0.17, 0.25); } [[0.4, 0.3], [-0.6, -0.4]].forEach(([x, z]) => { const l = mk(G.cyl, M(0x5e9a46), x, 0.04, z, g, false); l.scale.set(0.3, 0.02, 0.3); const f = mk(G.sphLow, M(0xff9fc0), x, 0.12, z, g); f.scale.setScalar(0.1); }); garden.add(g); return g; })();
// === Dizayn bezaklari: uy fonari, panja belgisi, ko'cha chirog'i, gul tuvaklari, tegirmon, yaltiroq qo'ng'izlar ===
const glowTex = canvasTex(128, 128, (x) => { const g = x.createRadialGradient(64, 64, 2, 64, 64, 62); g.addColorStop(0, 'rgba(255,220,150,1)'); g.addColorStop(0.25, 'rgba(255,190,90,.55)'); g.addColorStop(1, 'rgba(255,160,60,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); });
const glows = [];
function glowSprite(parent, x, y, z, s) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, fog: false })); sp.position.set(x, y, z); sp.scale.setScalar(s); sp.userData.s = s; parent.add(sp); glows.push(sp); return sp; }
const glassMat = new THREE.MeshStandardMaterial({ color: 0xffe2a8, emissive: 0xffb44a, emissiveIntensity: 0.3, roughness: 0.3 });
function lantern(parent, x, y, z, s = 1) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s);
  const frame = M(0x2e1d14, { metalness: 0.5, roughness: 0.45 });
  const cap = mk(G.cone, frame, 0, 0.32, 0, g); cap.scale.set(0.24, 0.16, 0.24);
  const top = mk(G.cyl, frame, 0, 0.23, 0, g); top.scale.set(0.2, 0.04, 0.2);
  mk(G.box, glassMat, 0, 0, 0, g, false).scale.set(0.26, 0.4, 0.26);
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => { mk(G.box, frame, a * 0.135, 0, b * 0.135, g, false).scale.set(0.03, 0.42, 0.03); });
  const bot = mk(G.cyl, frame, 0, -0.22, 0, g); bot.scale.set(0.17, 0.04, 0.17);
  glowSprite(g, 0, 0, 0, 1.6); parent.add(g); return g;
}
const houseLight = new THREE.PointLight(0xffb45a, 0, 7, 1.7); houseLight.position.set(HOUSE.x - 0.95, 2.0, HOUSE.z + 2.3); garden.add(houseLight);
(() => {
  const h = houseGroup;
  const sign = pawMark(new THREE.MeshStandardMaterial({ color: 0xffd27a, emissive: 0xffa53a, emissiveIntensity: 0.6, roughness: 0.4 }), 1.5); sign.position.set(0, 2.35, 1.86); h.add(sign);
  glowSprite(h, 0, 2.35, 1.95, 1.4);
  const arm = mk(G.box, M(0x2e1d14), -0.95, 2.2, 1.98, h); arm.scale.set(0.05, 0.05, 0.3);
  lantern(h, -0.95, 1.92, 2.12, 0.9);
  // gul tuvaklari
  const flowerCols = [0xff9fc0, 0xffd6e4, 0xffffff, 0xffb3a0];
  [[-1.95, 2.25], [1.95, 2.25]].forEach(([x, z]) => { const pot = mk(new THREE.CylinderGeometry(0.3, 0.22, 0.42, 22), M(0xe8d8c8, { roughness: 0.6 }), x, 0.21, z, h); const bush = mk(G.sph, M(0x4f8a3c), x, 0.55, z, h); bush.scale.set(0.38, 0.26, 0.38); for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; const f = mk(G.sphLow, M(flowerCols[i % 4], { roughness: 0.6 }), x + Math.cos(a) * 0.28, 0.62 + (i % 3) * 0.05, z + Math.sin(a) * 0.28, h, false); f.scale.setScalar(0.07); } });
})();
// ko'cha chirog'i (bepul, doim bor)
const streetLamp = (() => { const g = new THREE.Group(); g.position.set(4.4, 0, -1.6); const post = mk(G.cyl, M(0x2e1d14, { metalness: 0.4, roughness: 0.5 }), 0, 1.15, 0, g); post.scale.set(0.07, 2.3, 0.07); const foot = mk(G.cyl, M(0x2e1d14), 0, 0.08, 0, g); foot.scale.set(0.18, 0.16, 0.18); lantern(g, 0, 2.55, 0, 1.15); garden.add(g); return g; })();
// tegirmon (uzoqda)
const windmill = (() => { const g = new THREE.Group(); g.position.set(14, hillY(14, -26), -26); const tw = mk(new THREE.CylinderGeometry(0.7, 1.2, 5, 10), M(0x6a4a3a), 0, 2.5, 0, g, false); const hub = new THREE.Group(); hub.position.set(0, 4.8, 0.9); g.add(hub); for (let i = 0; i < 4; i++) { const bl = mk(G.box, M(0x8a6a50), 0, 1.4, 0, null, false); bl.scale.set(0.35, 2.8, 0.05); const arm = new THREE.Group(); arm.rotation.z = i * Math.PI / 2; arm.add(bl); hub.add(arm); } g.userData.hub = hub; garden.add(g); return g; })();
// yaltiroq qo'ng'izlar
const fireflies = (() => { const n = LOW ? 24 : 40, p = new Float32Array(n * 3), base = []; for (let i = 0; i < n; i++) { const a = rand(0, Math.PI * 2), r = rand(2.5, 10); base.push([Math.cos(a) * r, rand(0.5, 2.6), Math.sin(a) * r, rand(0, 6)]); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); const pts = new THREE.Points(g, new THREE.PointsMaterial({ map: glowTex, color: 0xffe08a, size: 0.32, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 })); pts.userData.base = base; garden.add(pts); return pts; })();
const moonGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xd8d0ff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, opacity: 0.8 })); moonGlow.scale.setScalar(22); scene.add(moonGlow);
function updateGlows(t, nightK) {
  glows.forEach(g => { g.material.opacity = 0.15 + nightK * 0.85; });
  glassMat.emissiveIntensity = 0.3 + nightK * 2.2;
  houseLight.intensity = nightK * 5;
  fireflies.material.opacity = nightK * 0.95; fireflies.visible = nightK > 0.05 && ctl.where === 'garden';
  if (fireflies.visible) { const pa = fireflies.geometry.attributes.position; fireflies.userData.base.forEach((b, i) => { pa.setXYZ(i, b[0] + Math.sin(t * 0.4 + b[3]) * 0.8, b[1] + Math.sin(t * 0.9 + b[3] * 2) * 0.3, b[2] + Math.cos(t * 0.35 + b[3]) * 0.8); }); pa.needsUpdate = true; }
  windmill.userData.hub.rotation.z = t * 0.5;
  moonGlow.position.copy(moonDisc.position); moonGlow.visible = moonDisc.visible; moonGlow.material.opacity = 0.35 + nightK * 0.5;
}
function applyDecor(decor = S.decor, roof = S.roof) {
  Object.entries(decorObjs).forEach(([k, o]) => { o.visible = decor.includes(k); });
  roofMat.color.setHex((ROOFS.find(r => r.id === roof) || ROOFS[0]).color);
}
loaderFill(55);

/* ============================== PARTICLES & EMOTES ============================== */
const EMOJI_FONT = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
const emojiTex = new Map();
function texFor(e) {
  if (!emojiTex.has(e)) { const t = canvasTex(96, 96, x => { x.font = '76px ' + EMOJI_FONT; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(e, 48, 54); }); emojiTex.set(e, t); }
  return emojiTex.get(e);
}
const bubbleTex = new Map();
function bubbleFor(e) {
  if (!bubbleTex.has(e)) {
    const t = canvasTex(128, 140, x => {
      x.fillStyle = 'rgba(0,0,0,0.18)'; x.beginPath(); x.ellipse(66, 62, 56, 54, 0, 0, 7); x.fill();
      x.fillStyle = '#fff8ee'; x.beginPath(); x.ellipse(64, 58, 56, 54, 0, 0, 7); x.fill();
      x.beginPath(); x.moveTo(48, 100); x.lineTo(60, 132); x.lineTo(76, 102); x.fill();
      x.strokeStyle = '#e0b07a'; x.lineWidth = 3; x.beginPath(); x.ellipse(64, 58, 55, 53, 0, 0, 7); x.stroke();
      x.font = '62px ' + EMOJI_FONT; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(e, 64, 64);
    });
    bubbleTex.set(e, t);
  }
  return bubbleTex.get(e);
}
const particles = [];
function emit(e, pos, n = 1, o = {}) {
  for (let i = 0; i < n; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: texFor(e), transparent: true, depthWrite: false, toneMapped: false }));
    const s = (o.size || 0.45) * rand(0.8, 1.2); sp.scale.set(s, s, s);
    sp.position.set(pos.x + rand(-1, 1) * (o.spread || 0.3), pos.y + rand(0, 0.2), pos.z + rand(-1, 1) * (o.spread || 0.3));
    sp.userData = { v: new THREE.Vector3(rand(-1, 1) * (o.vx || 0.3), o.rise !== undefined ? o.rise : rand(0.6, 1.2), rand(-1, 1) * (o.vx || 0.3)), life: o.life || 1.4, age: 0, g: o.gravity || 0 };
    scene.add(sp); particles.push(sp);
  }
}
function updateParticles(dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i], u = p.userData; u.age += dt; u.v.y -= u.g * dt; p.position.addScaledVector(u.v, dt);
    p.material.opacity = clamp(1 - u.age / u.life, 0, 1) * clamp(u.age * 6, 0, 1);
    if (u.age >= u.life) { scene.remove(p); p.material.dispose(); particles.splice(i, 1); }
  }
}
// Hayvon boshida "fikr pufagi"
function emote(P, e, life = 2.2) {
  if (!P) return;
  if (!P.bubble) { P.bubble = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false, depthTest: false, toneMapped: false })); P.bubble.renderOrder = 20; scene.add(P.bubble); }
  P.bubble.material.map = bubbleFor(e); P.bubble.material.needsUpdate = true; P.bubbleT = life; P.bubbleLife = life; P.bubble.visible = true;
}
const _v = new THREE.Vector3();
function updateBubble(P, dt) {
  if (!P || !P.bubble || !P.bubble.visible) return;
  P.bubbleT -= dt; if (P.bubbleT <= 0) { P.bubble.visible = false; return; }
  P.head.getWorldPosition(_v); const s = P.g.scale.x;
  P.bubble.position.set(_v.x + 0.35 * s, _v.y + 0.75 * s, _v.z);
  const age = P.bubbleLife - P.bubbleT, k = Math.min(age * 6, 1) * Math.min(P.bubbleT * 4, 1);
  const sc = 0.62 * (0.6 + 0.4 * k) * Math.max(0.8, s); P.bubble.scale.set(sc, sc * 1.09, 1); P.bubble.material.opacity = k;
}

/* ============================== PET MODEL ============================== */
// Mushuk uchun yo'l-yo'l (tabby) jun teksturasi
const tabbyMats = {};
function tabbyFur(head) {
  if (tabbyMats[head]) return tabbyMats[head];
  const t = canvasTex(512, 256, (x, w, h) => {
    x.fillStyle = '#f4a04c'; x.fillRect(0, 0, w, h);
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(200,100,30,.25)'); g.addColorStop(0.5, 'rgba(255,190,120,0)'); g.addColorStop(1, 'rgba(255,230,190,.35)'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.strokeStyle = '#c45f1c'; x.lineCap = 'round';
    const n = head ? 18 : 16;
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n * w; if (head && Math.abs(((u / w - 0.25 + 1) % 1) - 0) < 0.05) continue;
      const y0 = head ? h * 0.02 : h * 0.12, y1 = head ? h * (0.3 + (i % 3) * 0.05) : h * (0.62 + (i % 2) * 0.08);
      x.globalAlpha = 0.55 + (i % 3) * 0.12; x.lineWidth = head ? 7 + (i % 2) * 3 : 10 + (i % 3) * 3;
      x.beginPath(); x.moveTo(u, y0); x.bezierCurveTo(u + 10, y0 + (y1 - y0) * 0.35, u - 10, y0 + (y1 - y0) * 0.7, u + 4, y1); x.stroke();
    }
    if (head) { x.globalAlpha = 0.6; x.lineWidth = 6; [0, 0.5].forEach(c => { for (let k = 0; k < 3; k++) { const u = (c + 0.02 * (k - 1)) * w + (c ? 0 : w * 0.0); x.beginPath(); x.moveTo(u - 22, h * (0.45 + k * 0.05)); x.lineTo(u + 22, h * (0.47 + k * 0.05)); x.stroke(); } }); }
    x.globalAlpha = 1;
  });
  tabbyMats[head] = new THREE.MeshPhysicalMaterial({ color: 0xffffff, map: t, roughness: 0.86, sheen: 1, sheenRoughness: 0.4, sheenColor: new THREE.Color(0xffe2c2), envMapIntensity: 0.6 });
  return tabbyMats[head];
}
function buildPet(sp) {
  const D = SPECIES[sp], C = D.color, A = D.accent;
  const g = new THREE.Group(), root = new THREE.Group(); g.add(root);
  const P = { g, root, legs: [], eyes: [], arcs: [], brows: [], ears: [], wings: [], sp, base: {}, expr: 'neutral', exprK: {} };
  const dark = new THREE.Color(C).multiplyScalar(0.62).getHex();
  let bodyY = 0.56, bodyS = [0.42, 0.39, 0.54], headPos = [0, 1.02, 0.36], hs = 0.47, legLen = 0.22, hipY = 0.42, legC = C;
  if (sp === 'hamster') { bodyY = 0.5; bodyS = [0.5, 0.46, 0.5]; headPos = [0, 0.86, 0.34]; hs = 0.43; legLen = 0.12; hipY = 0.27; }
  if (sp === 'unicorn') { bodyY = 0.8; bodyS = [0.38, 0.38, 0.6]; headPos = [0, 1.36, 0.52]; hs = 0.42; legLen = 0.42; hipY = 0.66; }
  if (sp === 'dragon') bodyS = [0.44, 0.42, 0.56];
  if (sp === 'panda') { legC = 0x2a2522; bodyS = [0.47, 0.43, 0.55]; }
  if (sp === 'fox') legC = 0x4a2c1d;
  P.hs = hs;
  const body = mk(G.sph, sp === 'cat' ? tabbyFur(false) : FUR(C), 0, bodyY, 0, root); body.scale.set(...bodyS); P.body = body; P.base.bodySY = bodyS[1];
  if (sp !== 'panda') { const belly = mk(G.sph, FUR(sp === 'dragon' ? 0xf5d36b : A === 0x2a2522 ? 0xffffff : A), 0, bodyY - 0.05, 0.13, root); belly.scale.set(bodyS[0] * 0.76, bodyS[1] * 0.8, bodyS[2] * 0.78); }
  else { const band = mk(G.sph, FUR(0x2a2522), 0, bodyY + 0.12, 0.1, root); band.scale.set(0.48, 0.3, 0.34); }
  const head = new THREE.Group(); head.position.set(...headPos); root.add(head); P.head = head;
  const skull = mk(G.sph, sp === 'cat' ? tabbyFur(true) : FUR(C), 0, 0, 0, head); skull.scale.set(hs, hs * 0.94, hs * 0.96);
  const surf = (x, y, r = hs) => Math.sqrt(Math.max(0.0001, r * r - x * x - y * y));
  // tumshuq
  const muzC = sp === 'panda' ? 0xffffff : sp === 'dragon' ? 0x6cc48f : sp === 'unicorn' ? 0xf3dcff : A;
  const long = sp === 'dog' || sp === 'unicorn' || sp === 'fox';
  const muzY = -hs * 0.24, muzZ = surf(0, muzY) - (long ? 0.02 : 0.07);
  const muz = mk(G.sph, FUR(muzC), 0, muzY, muzZ, head); muz.scale.set(hs * 0.42, hs * 0.28, long ? hs * 0.42 : hs * 0.26);
  if (sp === 'fox') muz.scale.set(hs * 0.32, hs * 0.23, hs * 0.48);
  const front = muzZ + muz.scale.z;
  const nose = mk(G.sph, GLOSS(sp === 'rabbit' || sp === 'hamster' || sp === 'cat' ? 0xff8fa3 : 0x3a2420), 0, muzY + muz.scale.y * 0.55, front - 0.02, head, false); nose.scale.set(hs * 0.12, hs * 0.08, hs * 0.08);
  if (sp === 'cat') { nose.scale.set(hs * 0.1, hs * 0.065, hs * 0.07); const wg = new THREE.CylinderGeometry(0.006, 0.006, 1, 5); const wm = BASIC(0x3a2a24);
    [-1, 1].forEach(s => [-0.06, 0, 0.06].forEach((dy, j) => { const w = mk(wg, wm, s * (hs * 0.42), muzY + muz.scale.y * 0.15 + dy * hs, front - 0.06, head, false); w.scale.y = hs * 0.75; w.rotation.z = Math.PI / 2 + s * (j - 1) * 0.18; w.rotation.y = -s * 0.25; })); }
  // og'iz: tabassum yoyi, "o" og'iz
  const mouthY = muzY - muz.scale.y * 0.35, mouthZ = front - muz.scale.z * 0.25;
  const smile = mk(new THREE.TorusGeometry(hs * 0.1, hs * 0.018, 8, 18, Math.PI), BASIC(0x3a1a12), 0, mouthY, mouthZ, head, false); smile.rotation.z = Math.PI; P.smile = smile;
  const mo = mk(G.sph, BASIC(0x4a1a18), 0, mouthY - hs * 0.02, mouthZ, head, false); mo.scale.set(hs * 0.08, hs * 0.09, hs * 0.04); mo.visible = false; P.mouthO = mo;
  // ko'zlar — katta, yaltiroq
  [-1, 1].forEach(s => {
    const ex = s * hs * 0.37, ey = hs * 0.1, ez = surf(ex, ey) - 0.012;
    const eg = new THREE.Group(); eg.position.set(ex, ey, ez); eg.rotation.set(-Math.asin(ey / hs) * 0.8, Math.asin(ex / hs) * 0.8, 0); head.add(eg);
    if (sp === 'panda') { const patch = mk(G.sph, FUR(0x2a2522), 0, -0.01, -0.03, eg, false); patch.scale.set(hs * 0.27, hs * 0.32, hs * 0.1); patch.rotation.z = s * 0.5; }
    const ball = new THREE.Group(); eg.add(ball);
    const EK = sp === 'cat' ? 1.18 : 1; const e = mk(G.sph, GLOSS(0x1e1210), 0, 0, 0, ball, false); e.scale.set(hs * 0.19 * EK, hs * 0.23 * EK, hs * 0.11);
    const iris = mk(G.sph, GLOSS(sp === 'dragon' ? 0x8a5a10 : sp === 'unicorn' ? 0x6a3aa8 : sp === 'cat' ? 0xb8701c : 0x5a3420), 0, -hs * 0.03, hs * 0.04, ball, false); iris.scale.set(hs * (sp === 'cat' ? 0.175 : 0.13), hs * (sp === 'cat' ? 0.215 : 0.15), hs * 0.08);
    const pu = mk(G.sph, GLOSS(0x0a0605), 0, -hs * 0.03, hs * 0.075, ball, false); pu.scale.set(hs * 0.075, hs * 0.09, hs * 0.05);
    const h1 = mk(G.sphLow, BASIC(0xffffff), hs * 0.06, hs * 0.08, hs * 0.11, ball, false); h1.scale.setScalar(hs * 0.055);
    const h2 = mk(G.sphLow, BASIC(0xffffff), -hs * 0.05, -hs * 0.08, hs * 0.1, ball, false); h2.scale.setScalar(hs * 0.025);
    P.eyes.push(ball);
    const arc = mk(new THREE.TorusGeometry(hs * 0.13, hs * 0.025, 8, 18, Math.PI), BASIC(0x1e1210), 0, -hs * 0.02, hs * 0.06, eg, false); arc.visible = false; P.arcs.push(arc);
    const br = mk(new THREE.CapsuleGeometry(hs * 0.02, hs * 0.14, 4, 8), BASIC(0x3a2016), 0, hs * 0.27, hs * 0.04, eg, false); br.rotation.z = Math.PI / 2; br.visible = false; br.userData.s = s; P.brows.push(br);
    const cx = s * hs * 0.6, cy = -hs * 0.2; const ch = mk(G.sph, new THREE.MeshStandardMaterial({ color: 0xff8f9e, transparent: true, opacity: 0.55, roughness: 1 }), cx, cy, surf(cx, cy) - 0.01, head, false); ch.scale.set(hs * 0.15, hs * 0.09, hs * 0.05); P.blush = (P.blush || []).concat(ch);
  });
  // oyoqlar
  const lx = sp === 'hamster' ? 0.26 : 0.2, lz = sp === 'unicorn' ? 0.34 : 0.25;
  [[-lx, lz], [lx, lz], [-lx, -lz], [lx, -lz]].forEach(([x, z]) => {
    const piv = new THREE.Group(); piv.position.set(x, hipY, z); root.add(piv);
    mk(new THREE.CapsuleGeometry(sp === 'unicorn' ? 0.08 : 0.105, legLen, 6, 14), FUR(legC), 0, -legLen / 2 - 0.08, 0, piv);
    if (sp === 'unicorn') { const hoof = mk(G.cyl, GLOSS(0xd9a13b), 0, -legLen - 0.15, 0, piv); hoof.scale.set(0.09, 0.06, 0.09); }
    else { const paw = mk(G.sph, FUR(sp === 'panda' ? 0x2a2522 : sp === 'fox' ? 0x2a1a12 : A === 0x2a2522 ? C : A), 0, -legLen - 0.12, 0.03, piv); paw.scale.set(0.12, 0.08, 0.14); }
    P.legs.push(piv);
  });
  // bo'yinbog' + oltin panjali medalyon
  { const cg = new THREE.Group(); const cy = headPos[1] - hs * 0.66, cz = headPos[2] * 0.62, R = hs * 0.72; cg.position.set(0, cy, cz); root.add(cg);
    const band = mk(new THREE.TorusGeometry(R, 0.045, 10, 40), new THREE.MeshStandardMaterial({ color: 0x3a2318, roughness: 0.55 }), 0, 0, 0, cg, false); band.rotation.x = Math.PI / 2 + 0.42; band.scale.set(1, 0.92, 1);
    const fz = Math.sin(Math.PI / 2 + 0.42) * R * 0.92, fy = Math.cos(Math.PI / 2 + 0.42) * R * 0.92;
    const ring = mk(G.torus, GOLD_PAW, 0, fy - 0.035, fz + 0.03, cg, false); ring.scale.setScalar(0.025);
    const tag = mk(G.cyl, GOLD_PAW, 0, fy - 0.1, fz + 0.04, cg, false); tag.scale.set(0.075, 0.02, 0.075); tag.rotation.x = Math.PI / 2 - 0.25;
    const pm = pawMark(new THREE.MeshStandardMaterial({ color: 0x6a3f10, roughness: 0.5 }), 0.17); pm.position.set(0, fy - 0.1, fz + 0.062); pm.rotation.x = -0.25; cg.add(pm);
    P.collar = cg; }
  P.base.hipY = hipY;
  // dum
  const tail = new THREE.Group(); tail.position.set(0, bodyY + 0.05, -bodyS[2] * 0.92); root.add(tail); P.tail = tail;
  const ear = (geo, col, x, y, z, sx, sy, sz, rz, rx = 0) => { const e = mk(geo, FUR(col), x, y, z, head); e.scale.set(sx, sy, sz); e.rotation.set(rx, 0, rz); return e; };
  const addEar = (e) => { e.userData.rx = e.rotation.x; e.userData.rz = e.rotation.z; P.ears.push(e); return e; };
  const k = hs / 0.4;
  switch (sp) {
    case 'cat': {
      [-1, 1].forEach(s => { const e = addEar(ear(G.cone, C, s * 0.24 * k, 0.36 * k, -0.02, 0.15 * k, 0.34 * k, 0.09 * k, -s * 0.32)); const inn = mk(G.cone, FUR(0xffb3b8), 0, -0.04, 0.35, e, false); inn.scale.set(0.55, 0.65, 0.4); });
      const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0.12, -0.18), new THREE.Vector3(0, 0.42, -0.28), new THREE.Vector3(0.06, 0.66, -0.18)]);
      mk(new THREE.TubeGeometry(curve, 24, 0.065, 10), FUR(C), 0, 0, 0, tail); const tip = mk(G.sph, FUR(C), 0.06, 0.66, -0.18, tail); tip.scale.setScalar(0.065); break;
    }
    case 'dog': {
      [-1, 1].forEach(s => { addEar(ear(G.sph, dark, s * 0.4 * k, 0.04, -0.04, 0.11 * k, 0.24 * k, 0.07 * k, s * 0.25)); });
      const t = mk(G.cone, FUR(C), 0, 0.15, -0.05, tail); t.scale.set(0.08, 0.36, 0.08); t.rotation.x = -0.6;
      const tongue = mk(G.sph, M(0xff7f96, { roughness: 0.4 }), 0, mouthY - hs * 0.06, mouthZ, head, false); tongue.scale.set(hs * 0.08, hs * 0.04, hs * 0.08); P.tongue = tongue; break;
    }
    case 'rabbit': {
      [-1, 1].forEach(s => { const e = addEar(ear(new THREE.CapsuleGeometry(0.08, 0.44, 6, 12), C, s * 0.15 * k, 0.55 * k, -0.06, 1, 1, 0.6, -s * 0.14)); mk(new THREE.CapsuleGeometry(0.045, 0.36, 4, 10), FUR(0xffc7d1), 0, 0, 0.04, e, false); });
      const puff = mk(G.sph, FUR(0xffffff), 0, 0, -0.05, tail); puff.scale.setScalar(0.16);
      const teeth = mk(new RoundedBoxGeometry(1, 1, 1, 2, 0.2), M(0xffffff, { roughness: 0.3 }), 0, mouthY - hs * 0.05, mouthZ, head, false); teeth.scale.set(hs * 0.13, hs * 0.1, hs * 0.04); break;
    }
    case 'hamster': {
      [-1, 1].forEach(s => { addEar(ear(G.sph, 0xd99a5a, s * 0.27 * k, 0.28 * k, -0.02, 0.11, 0.11, 0.05, 0)); const ch = mk(G.sph, FUR(A), s * 0.27 * k, -0.13, 0.17, head); ch.scale.set(0.16, 0.14, 0.14); });
      break;
    }
    case 'panda': {
      [-1, 1].forEach(s => addEar(ear(G.sph, 0x2a2522, s * 0.31 * k, 0.32 * k, -0.03, 0.14, 0.14, 0.09, 0)));
      const t = mk(G.sph, FUR(0xffffff), 0, 0, 0, tail); t.scale.setScalar(0.11); break;
    }
    case 'fox': {
      [-1, 1].forEach(s => { const e = addEar(ear(G.cone, C, s * 0.25 * k, 0.36 * k, -0.04, 0.16 * k, 0.33 * k, 0.1 * k, -s * 0.3)); const tp = mk(G.cone, FUR(0x2a1a12), 0, 0.38, 0, e, false); tp.scale.set(0.45, 0.3, 0.5); const ch = mk(G.sph, FUR(0xffffff), s * 0.22 * k, -0.14, 0.22, head, false); ch.scale.set(0.15, 0.11, 0.13); });
      const tb = mk(G.sph, FUR(C), 0, 0.2, -0.32, tail); tb.scale.set(0.2, 0.2, 0.5); tb.rotation.x = -0.6;
      const tip = mk(G.sph, FUR(0xffffff), 0, 0.46, -0.7, tail); tip.scale.set(0.14, 0.14, 0.18); tip.rotation.x = -0.6; break;
    }
    case 'dragon': {
      [-1, 1].forEach(s => {
        ear(G.cone, 0xf5d36b, s * 0.19 * k, 0.4 * k, -0.12, 0.06, 0.26, 0.06, -s * 0.2, -0.45);
        const wp = new THREE.Group(); wp.position.set(s * 0.28, bodyY + 0.25, -0.05); root.add(wp);
        const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.quadraticCurveTo(0.5, 0.55, 1.05, 0.5); sh.lineTo(0.85, 0.2); sh.lineTo(0.7, 0.3); sh.lineTo(0.55, 0.05); sh.lineTo(0.38, 0.14); sh.lineTo(0.22, -0.1); sh.lineTo(0, 0);
        const w = mk(new THREE.ExtrudeGeometry(sh, { depth: 0.02, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.01, bevelSegments: 2 }), M(0x2f8a5a, { roughness: 0.6, side: THREE.DoubleSide }), 0, 0, 0, wp); w.scale.set(s * 0.8, 0.8, 0.8); w.rotation.y = s * 0.2;
        P.wings.push(wp);
      });
      for (let i = 0; i < 4; i++) { const s = mk(G.cone, M(0xf08a3c, { roughness: 0.5 }), 0, bodyY + 0.38 - i * 0.04, 0.22 - i * 0.18, root); s.scale.set(0.06, 0.16, 0.06); s.rotation.x = -0.3; }
      const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, -0.1, -0.3), new THREE.Vector3(0.1, 0, -0.65), new THREE.Vector3(0.2, 0.2, -0.85)]);
      mk(new THREE.TubeGeometry(curve, 24, 0.085, 10), FUR(C), 0, 0, 0, tail);
      const spike = mk(G.cone, M(0xf08a3c), 0.2, 0.22, -0.9, tail); spike.scale.set(0.09, 0.2, 0.09); spike.rotation.x = -1; break;
    }
    case 'unicorn': {
      [-1, 1].forEach(s => addEar(ear(G.cone, C, s * 0.19 * k, 0.34 * k, -0.08, 0.08, 0.2, 0.06, -s * 0.2)));
      const horn = mk(new THREE.ConeGeometry(1, 1, 24, 6), GLOSS(0xf0c46b), 0, 0.46 * k, 0.12, head); horn.scale.set(0.07, 0.42, 0.07); horn.rotation.x = 0.35;
      const mane = [0xff9fc0, 0xffd27a, 0xa0e0ff, 0xc79bff, 0xa8f0c0];
      for (let i = 0; i < 6; i++) { const m = mk(G.sph, FUR(mane[i % 5]), 0, 0.28 - i * 0.12, -0.27 - i * 0.04, head); m.scale.setScalar(0.13); }
      for (let i = 0; i < 4; i++) { const t = mk(G.sph, FUR(mane[i % 5]), 0, -i * 0.12, -i * 0.1, tail); t.scale.setScalar(0.15 - i * 0.015); }
      break;
    }
  }
  // aksessuar ilgaklari
  P.hat = new THREE.Group(); P.hat.position.set(0, hs * 0.92, 0); head.add(P.hat);
  P.face = new THREE.Group(); P.face.position.set(0, hs * 0.1, hs * 0.97); head.add(P.face);
  P.neck = new THREE.Group(); P.neck.position.set(0, headPos[1] - 0.34, headPos[2] - 0.12); root.add(P.neck);
  P.mouth = new THREE.Group(); P.mouth.position.set(0, mouthY - 0.04, front + 0.06); head.add(P.mouth);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  P.shadow = blobShadow(1.5); P.shadow.position.y = 0.015; g.add(P.shadow);
  P.R = { walk: false, phase: 0, rootY: 0, rootRX: 0, rootRZ: 0, headRX: 0, headRY: 0, fold: 0, sit: 0, extraY: 0, extraYaw: 0, eye: 1, earDroop: 0, wag: 6, wagAmp: 0.45, flap: 0, chew: 0, pupil: 0 };
  return P;
}
function setStageLook(P, lvl) { const st = stageOf(lvl); P.g.scale.setScalar(st.scale); P.head.scale.setScalar(st.head); }
function setAccessory(P, id) {
  [P.hat, P.face, P.neck].forEach(a => { while (a.children.length) a.remove(a.children[0]); });
  if (P.collar) P.collar.visible = id !== 'scarf' && id !== 'bow';
  if (!id) return;
  const k = P.hs / 0.4;
  if (id === 'hat') { const b = mk(G.cyl, M(0x3a2420), 0, 0.02, 0, P.hat); b.scale.set(0.38 * k, 0.03, 0.38 * k); const t = mk(G.cyl, M(0x3a2420), 0, 0.2, 0, P.hat); t.scale.set(0.23 * k, 0.34, 0.23 * k); const band = mk(G.cyl, M(0xf0c46b), 0, 0.08, 0, P.hat); band.scale.set(0.235 * k, 0.06, 0.235 * k); }
  if (id === 'crown') { const b = mk(new THREE.CylinderGeometry(0.21 * k, 0.21 * k, 0.14, 24, 1, true), GLOSS(0xf0c46b), 0, 0.06, 0, P.hat); b.material = new THREE.MeshPhysicalMaterial({ color: 0xf0c46b, metalness: 0.8, roughness: 0.25, side: THREE.DoubleSide }); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; const s = mk(G.cone, M(0xf0c46b, { metalness: 0.8, roughness: 0.25 }), Math.cos(a) * 0.2 * k, 0.18, Math.sin(a) * 0.2 * k, P.hat); s.scale.set(0.05, 0.12, 0.05); const gem = mk(G.sphLow, GLOSS(i % 2 ? 0xe2553b : 0x3f86c6), Math.cos(a) * 0.21 * k, 0.06, Math.sin(a) * 0.21 * k, P.hat, false); gem.scale.setScalar(0.03); } }
  if (id === 'santa') { const c = mk(G.cone, FUR(0xd9433b), 0, 0.2, -0.04, P.hat); c.scale.set(0.26 * k, 0.44, 0.26 * k); c.rotation.x = -0.35; const r = mk(G.torus, FUR(0xffffff), 0, 0.02, 0, P.hat); r.rotation.x = Math.PI / 2; r.scale.set(0.26 * k, 0.26 * k, 0.32); const pom = mk(G.sph, FUR(0xffffff), 0, 0.38, -0.2, P.hat); pom.scale.setScalar(0.075); }
  if (id === 'bow') { [-1, 1].forEach(s => { const w = mk(G.sph, M(0xff6f91, { roughness: 0.4 }), s * 0.1, 0.02, 0, P.hat); w.scale.set(0.1, 0.07, 0.05); }); const kn = mk(G.sph, M(0xff4d7a, { roughness: 0.4 }), 0, 0.02, 0, P.hat); kn.scale.setScalar(0.045); P.hat.children.forEach(c => c.position.x += 0.2 * k); }
  if (id === 'glasses') { [-1, 1].forEach(s => { const r = mk(G.torus, M(0x1b0e0a, { roughness: 0.3 }), s * 0.15 * k, 0, 0.04, P.face, false); r.scale.setScalar(0.085 * k); const l = mk(G.cyl, new THREE.MeshPhysicalMaterial({ color: 0x2a3a4a, transparent: true, opacity: 0.6, roughness: 0.05 }), s * 0.15 * k, 0, 0.04, P.face, false); l.scale.set(0.08 * k, 0.01, 0.08 * k); l.rotation.x = Math.PI / 2; }); const br = mk(G.box, M(0x1b0e0a), 0, 0.01, 0.05, P.face, false); br.scale.set(0.1 * k, 0.015, 0.015); }
  if (id === 'scarf') { const r = mk(G.torus, FUR(0xd9433b), 0, 0, 0, P.neck); r.rotation.x = Math.PI / 2 - 0.3; r.scale.set(0.31, 0.31, 0.55); const end = mk(new RoundedBoxGeometry(1, 1, 1, 2, 0.2), FUR(0xd9433b), 0.12, -0.15, 0.22, P.neck); end.scale.set(0.1, 0.25, 0.05); end.rotation.z = 0.2; }
}
// Yuz ifodasi: neutral | happy | sad | surprised | sleep | eat
function setExpr(P, e) { if (P) P.expr = e; }
// Barcha hayvonlar uchun umumiy "skelet" qo'llagich
function rigApply(P, dt, t) {
  const R = P.R, e = P.expr;
  P.root.position.y = R.rootY + R.extraY + (R.walk ? Math.abs(Math.sin(R.phase)) * 0.07 : 0);
  P.root.rotation.x = R.rootRX; P.root.rotation.z = R.rootRZ;
  { const c = P.body.position.y, rz = R.rootRZ; P.root.position.x = c * Math.sin(rz); P.root.position.y += c * (1 - Math.cos(rz)); }
  const breath = e === 'sleep' ? Math.sin(t * 1.6) * 0.05 : Math.sin(t * 2.4) * 0.02;
  P.body.scale.y = P.base.bodySY * (1 + breath);
  P.head.rotation.x = R.headRX + (R.walk ? Math.sin(R.phase * 2) * 0.04 : Math.sin(t * 0.7) * 0.04);
  P.head.rotation.y = R.headRY;
  P.head.rotation.z = e === 'sad' ? 0.12 : e === 'surprised' ? 0 : Math.sin(t * 0.9) * 0.05;
  const amp = R.walk ? (R.run ? 1.1 : 0.7) : 0;
  P.legs.forEach((l, i) => { const ph = (i === 0 || i === 3) ? 0 : Math.PI; const fold = R.fold * (i < 2 ? -1.3 : 1.3); l.rotation.x = Math.sin(R.phase + ph) * amp + fold; });
  if (R.sit > 0.5) { P.legs[2].rotation.x = P.legs[3].rotation.x = -1.2; }
  P.tail.rotation.y = Math.sin(t * R.wag) * R.wagAmp;
  P.tail.rotation.x = -R.earDroop * 0.5;
  P.ears.forEach((ea, i) => { const s = i % 2 ? -1 : 1; ea.rotation.x = ea.userData.rx + R.earDroop * (P.sp === 'rabbit' ? 1.1 : 0.5) + (P.sp === 'rabbit' ? Math.sin(t * 3 + i) * 0.06 : 0); ea.rotation.z = ea.userData.rz + s * R.earDroop * 0.4; });
  if (P.wings.length) P.wings.forEach((w, i) => w.rotation.z = (i ? -1 : 1) * (0.3 + Math.sin(t * (R.flap ? 18 : 3)) * (R.flap ? 0.6 : 0.12)));
  // ifoda
  const blink = R.eye;
  const eyesOpen = e === 'neutral' || e === 'sad' || e === 'surprised';
  P.eyes.forEach(b => { b.visible = eyesOpen; const s = e === 'surprised' ? 1.18 : 1; b.scale.set(s, s * blink, s); b.position.x = R.pupil * 0.02; });
  P.arcs.forEach(a => { a.visible = !eyesOpen; a.rotation.z = e === 'sleep' ? Math.PI : 0; });
  P.brows.forEach(b => { b.visible = e === 'sad' || e === 'surprised'; b.rotation.z = Math.PI / 2 + (e === 'sad' ? -b.userData.s * 0.45 : 0); b.position.y = P.hs * (e === 'surprised' ? 0.32 : 0.27); });
  const mouthOpen = e === 'surprised' || (e === 'eat' && Math.sin(t * 14) > 0) || R.yawn > 0;
  P.mouthO.visible = mouthOpen; if (mouthOpen) P.mouthO.scale.y = P.hs * (R.yawn > 0 ? 0.16 : 0.09);
  P.smile.visible = !mouthOpen; P.smile.rotation.z = e === 'sad' ? 0 : Math.PI; P.smile.scale.setScalar(e === 'happy' ? 1.35 : 1);
  if (P.tongue) P.tongue.visible = e === 'happy' || (R.walk && R.run);
  P.blush.forEach(b => b.scale.set(P.hs * (e === 'happy' ? 0.19 : 0.15), P.hs * 0.09, P.hs * 0.05));
  // soya
  const air = Math.max(0, P.root.position.y - 0.05);
  P.shadow.material.opacity = clamp(1 - air * 0.6, 0.25, 1); const ss = 1.5 * clamp(1 - air * 0.25, 0.6, 1); P.shadow.scale.set(ss, ss, 1);
  updateBubble(P, dt);
}

/* ============================== HOUSE INTERIOR ============================== */
const world = new THREE.Group(); scene.add(world); // hayvonlar shu yerda yashaydi
const ROOM_W = 8, ROOM_D = 6;
const interior = new THREE.Group(); interior.visible = false; scene.add(interior);
const roomLights = new THREE.Group(); interior.add(roomLights);
const roomKey = new THREE.DirectionalLight(0xfff0dc, 1.6); roomKey.position.set(3, 7, 5); roomKey.castShadow = true;
roomKey.shadow.mapSize.set(LOW ? 1024 : 2048, LOW ? 1024 : 2048); Object.assign(roomKey.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 20 });
roomKey.shadow.bias = -0.0005; roomKey.shadow.normalBias = 0.03; roomLights.add(roomKey);
const roomFill = new THREE.PointLight(0xffc98a, 6, 14, 1.4); roomFill.position.set(-2, 3.4, 0); roomLights.add(roomFill);
const floorTexCache = {}, wallTexCache = {};
function floorTex(f) {
  if (floorTexCache[f.id]) return floorTexCache[f.id];
  const c = '#' + f.color.toString(16).padStart(6, '0');
  const t = canvasTex(512, 512, (x, w, h) => {
    x.fillStyle = c; x.fillRect(0, 0, w, h);
    if (f.kind === 'plank') { for (let i = 0; i < 8; i++) { x.fillStyle = `rgba(0,0,0,${0.04 + (i % 3) * 0.03})`; x.fillRect(0, i * 64, w, 64); x.fillStyle = 'rgba(0,0,0,0.25)'; x.fillRect(0, i * 64, w, 2); const off = (i % 2) * 180 + 60; x.fillRect(off, i * 64, 2, 64); x.fillRect(off + 256, i * 64, 2, 64); for (let k = 0; k < 6; k++) { x.strokeStyle = 'rgba(60,30,10,0.08)'; x.beginPath(); x.moveTo(0, i * 64 + 10 + k * 8); x.bezierCurveTo(w * 0.3, i * 64 + 6 + k * 9, w * 0.6, i * 64 + 14 + k * 7, w, i * 64 + 9 + k * 8); x.stroke(); } } }
    if (f.kind === 'tile') { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.fillStyle = (i + j) % 2 ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.05)'; x.fillRect(i * 128, j * 128, 128, 128); } x.strokeStyle = 'rgba(120,100,80,0.35)'; x.lineWidth = 4; for (let i = 0; i <= 4; i++) { x.beginPath(); x.moveTo(i * 128, 0); x.lineTo(i * 128, h); x.stroke(); x.beginPath(); x.moveTo(0, i * 128); x.lineTo(w, i * 128); x.stroke(); } }
    if (f.kind === 'carpet') { for (let i = 0; i < 4000; i++) { x.fillStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '0,0,0'},0.05)`; x.fillRect(Math.random() * w, Math.random() * h, 2, 2); } }
  }, [2, 1.5]);
  return (floorTexCache[f.id] = t);
}
function wallTex(wl) {
  if (wallTexCache[wl.id]) return wallTexCache[wl.id];
  const c = '#' + wl.color.toString(16).padStart(6, '0');
  const t = canvasTex(256, 256, (x, w, h) => {
    x.fillStyle = c; x.fillRect(0, 0, w, h);
    if (wl.pattern) { x.fillStyle = 'rgba(160,110,40,0.28)'; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.beginPath(); const cx = i * 64 + (j % 2) * 32 + 16, cy = j * 64 + 32; x.moveTo(cx, cy - 12); x.lineTo(cx + 9, cy); x.lineTo(cx, cy + 12); x.lineTo(cx - 9, cy); x.fill(); } }
    else { for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.03)'; x.fillRect(i * 32, 0, 32, h); } }
  }, [4, 1.5]);
  return (wallTexCache[wl.id] = t);
}
const roomFloorMat = new THREE.MeshStandardMaterial({ roughness: 0.7 });
const roomWallMat = new THREE.MeshStandardMaterial({ roughness: 0.92 });
(() => {
  const fl = mk(new RoundedBoxGeometry(ROOM_W + 0.4, 0.3, ROOM_D + 0.4, 2, 0.08), roomFloorMat, 0, -0.15, 0, interior, false); fl.receiveShadow = true;
  const wb = mk(new THREE.BoxGeometry(ROOM_W + 0.4, 4, 0.3), roomWallMat, 0, 2, -ROOM_D / 2 - 0.35, interior, false); wb.receiveShadow = true;
  const wl = mk(new THREE.BoxGeometry(0.3, 4, ROOM_D + 0.4), roomWallMat, -ROOM_W / 2 - 0.35, 2, 0, interior, false); wl.receiveShadow = true;
  const trimM = M(0xf8efe2);
  mk(new THREE.BoxGeometry(ROOM_W + 0.4, 0.22, 0.06), trimM, 0, 0.11, -ROOM_D / 2 - 0.18, interior, false);
  mk(new THREE.BoxGeometry(0.06, 0.22, ROOM_D + 0.4), trimM, -ROOM_W / 2 - 0.18, 0.11, 0, interior, false);
  // deraza (orqa devor)
  const win = new THREE.Group(); win.position.set(1.6, 2.2, -ROOM_D / 2 - 0.18); interior.add(win);
  const glass = mk(new THREE.PlaneGeometry(1.6, 1.3), new THREE.MeshBasicMaterial({ color: 0xbfe3ff }), 0, 0, 0.01, win, false); glass.userData.sky = true; interior.userData.glass = glass;
  [[0, 0.7, 1.8, 0.1], [0, -0.7, 1.8, 0.1], [-0.85, 0, 0.1, 1.5], [0.85, 0, 0.1, 1.5], [0, 0, 0.06, 1.3], [0, 0, 1.6, 0.06]].forEach(([x, y, w, h]) => { const b = mk(G.box, trimM, x, y, 0.05, win, false); b.scale.set(w, h, 0.08); });
  const sill = mk(new RoundedBoxGeometry(2, 0.1, 0.3, 2, 0.04), trimM, 0, -0.78, 0.12, win, false);
  // eshik (chap devor)
  const dr = new THREE.Group(); dr.position.set(-ROOM_W / 2 - 0.19, 0, 1.6); dr.rotation.y = Math.PI / 2; interior.add(dr);
  const ds = new THREE.Shape(); ds.moveTo(-0.6, 0); ds.lineTo(-0.6, 1.6); ds.absarc(0, 1.6, 0.6, Math.PI, 0, true); ds.lineTo(0.6, 0); ds.lineTo(-0.6, 0);
  mk(new THREE.ExtrudeGeometry(ds, { depth: 0.06, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 }), M(0x8a5a35, { roughness: 0.6 }), 0, 0, 0, dr, false);
  const kn = mk(G.sphLow, GLOSS(0xf0c46b), 0.4, 1.05, 0.12, dr, false); kn.scale.setScalar(0.06);
  interior.userData.door = dr;
  // rasm ramkasi
  const fr = new THREE.Group(); fr.position.set(-ROOM_W / 2 - 0.19, 2.3, -1.2); fr.rotation.y = Math.PI / 2; interior.add(fr);
  mk(new RoundedBoxGeometry(1.1, 0.85, 0.06, 2, 0.03), M(0xc98a2e, { metalness: 0.4, roughness: 0.4 }), 0, 0, 0, fr, false);
  const art = canvasTex(128, 96, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#9fd0f0'); g.addColorStop(1, '#f8dfb8'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = '#7cbb59'; x.beginPath(); x.ellipse(40, 100, 70, 40, 0, 0, 7); x.fill(); x.fillStyle = '#6fae4f'; x.beginPath(); x.ellipse(100, 104, 60, 36, 0, 0, 7); x.fill(); x.fillStyle = '#fff2c4'; x.beginPath(); x.arc(96, 26, 12, 0, 7); x.fill(); });
  mk(new THREE.PlaneGeometry(0.92, 0.68), new THREE.MeshStandardMaterial({ map: art, roughness: 0.8 }), 0, 0, 0.04, fr, false);
  // hayvon idishlari (doimiy, panjaradan tashqarida — oldingi o'ng burchak)
})();
const roomFoodBowl = bowl(new THREE.Vector3(3.5, 0, 2.5), 0xd9963c, interior), roomWaterBowl = bowl(new THREE.Vector3(2.55, 0, 2.5), 0x3f86c6, interior);
const roomFoodFill = fillFood(roomFoodBowl), roomWaterFill = fillWater(roomWaterBowl);
const ROOM_FOOD = roomFoodBowl.position, ROOM_WATER = roomWaterBowl.position;
// to'r (tahrirlash rejimi)
const gridHelper = (() => {
  const g = new THREE.Group(); g.visible = false; interior.add(g);
  const pts = []; for (let i = 0; i <= ROOM_W; i++) pts.push(i - ROOM_W / 2, 0.012, -ROOM_D / 2, i - ROOM_W / 2, 0.012, ROOM_D / 2);
  for (let j = 0; j <= ROOM_D; j++) pts.push(-ROOM_W / 2, 0.012, j - ROOM_D / 2, ROOM_W / 2, 0.012, j - ROOM_D / 2);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  g.add(new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.45 })));
  return g;
})();
const ghostMat = new THREE.MeshBasicMaterial({ color: 0x9fd36b, transparent: true, opacity: 0.35, depthWrite: false });
const ghost = new THREE.Mesh(G.box, ghostMat); ghost.visible = false; interior.add(ghost);
const roomFloorHit = new THREE.Mesh(new THREE.PlaneGeometry(ROOM_W, ROOM_D), new THREE.MeshBasicMaterial({ visible: false })); roomFloorHit.rotation.x = -Math.PI / 2; roomFloorHit.position.y = 0.01; interior.add(roomFloorHit);

// --- Jihoz modellari ---
function furnModel(id) {
  const g = new THREE.Group(), F = FURN[id];
  const wood = M(0xb07a4a, { roughness: 0.6 }), dark = M(0x6e4a33, { roughness: 0.6 });
  switch (id) {
    case 'petbed': { const r = mk(new THREE.TorusGeometry(0.34, 0.13, 14, 32), FUR(0x9b6ad0), 0, 0.13, 0, g); r.rotation.x = Math.PI / 2; const c = mk(G.sph, FUR(0xf3e2ff), 0, 0.07, 0, g); c.scale.set(0.36, 0.08, 0.36); break; }
    case 'rug': { const r = mk(new THREE.CylinderGeometry(0.95, 0.95, 0.03, 48), FUR(0xe08a4a), 0, 0.015, 0, g); r.receiveShadow = true; const r2 = mk(new THREE.CylinderGeometry(0.7, 0.7, 0.035, 48), FUR(0xf4d9b6), 0, 0.017, 0, g); r2.receiveShadow = true; const r3 = mk(new THREE.CylinderGeometry(0.4, 0.4, 0.04, 40), FUR(0xd9a870), 0, 0.02, 0, g); r3.receiveShadow = true; break; }
    case 'plant': { const pot = mk(new THREE.CylinderGeometry(0.22, 0.16, 0.36, 24), M(0xc4704a, { roughness: 0.7 }), 0, 0.18, 0, g); for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; const l = mk(G.sph, M(0x5e9a46, { roughness: 0.7 }), Math.cos(a) * 0.14, 0.55 + (i % 2) * 0.12, Math.sin(a) * 0.14, g); l.scale.set(0.1, 0.24, 0.05); l.rotation.set(Math.sin(a) * 0.5, -a, Math.cos(a) * 0.5); } const top = mk(G.sph, M(0x6aa64c), 0, 0.72, 0, g); top.scale.set(0.12, 0.2, 0.12); break; }
    case 'armchair': { const c = FUR(0xd9a870); mk(new RoundedBoxGeometry(0.85, 0.36, 0.8, 3, 0.1), c, 0, 0.3, 0, g); mk(new RoundedBoxGeometry(0.85, 0.6, 0.2, 3, 0.09), c, 0, 0.72, -0.3, g); [-1, 1].forEach(s => mk(new RoundedBoxGeometry(0.16, 0.36, 0.8, 3, 0.07), c, s * 0.4, 0.58, 0, g)); [[-0.33, -0.3], [0.33, -0.3], [-0.33, 0.3], [0.33, 0.3]].forEach(([x, z]) => { const l = mk(G.cyl, dark, x, 0.06, z, g); l.scale.set(0.04, 0.12, 0.04); }); break; }
    case 'sofa': { const c = FUR(0x8a5a8a); mk(new RoundedBoxGeometry(1.85, 0.36, 0.8, 3, 0.1), c, 0, 0.3, 0, g); mk(new RoundedBoxGeometry(1.85, 0.6, 0.22, 3, 0.1), c, 0, 0.72, -0.3, g); [-1, 1].forEach(s => mk(new RoundedBoxGeometry(0.18, 0.4, 0.8, 3, 0.08), c, s * 0.86, 0.6, 0, g)); [-0.42, 0.42].forEach(x => { const p = mk(new RoundedBoxGeometry(0.7, 0.12, 0.6, 3, 0.05), FUR(0xa874a8), x, 0.52, 0.04, g); }); const pil = mk(G.sph, FUR(0xf0c46b), 0.6, 0.7, -0.12, g); pil.scale.set(0.18, 0.16, 0.07); pil.rotation.z = 0.3; break; }
    case 'table': { mk(new THREE.CylinderGeometry(0.42, 0.42, 0.06, 32), wood, 0, 0.55, 0, g); const l = mk(G.cyl, dark, 0, 0.28, 0, g); l.scale.set(0.06, 0.52, 0.06); const b = mk(G.cyl, dark, 0, 0.02, 0, g); b.scale.set(0.25, 0.04, 0.25); const cup = mk(G.cyl, GLOSS(0xffffff), 0.12, 0.63, 0.05, g); cup.scale.set(0.06, 0.1, 0.06); const v = mk(G.sph, GLOSS(0x3f86c6), -0.14, 0.66, -0.05, g); v.scale.set(0.08, 0.12, 0.08); break; }
    case 'lamp': { const b = mk(G.cyl, dark, 0, 0.03, 0, g); b.scale.set(0.2, 0.05, 0.2); const p = mk(G.cyl, M(0xc9a26a, { metalness: 0.6, roughness: 0.3 }), 0, 0.75, 0, g); p.scale.set(0.025, 1.45, 0.025); const sh = mk(new THREE.CylinderGeometry(0.17, 0.28, 0.32, 24, 1, true), new THREE.MeshStandardMaterial({ color: 0xfff1d6, emissive: 0xffc27a, emissiveIntensity: 0.6, side: THREE.DoubleSide, roughness: 0.9 }), 0, 1.5, 0, g); g.userData.lightY = 1.45; break; }
    case 'shelf': { mk(new RoundedBoxGeometry(1.8, 1.5, 0.4, 2, 0.04), wood, 0, 0.75, -0.25, g); const cols = [0xd9433b, 0x3f86c6, 0xf0c46b, 0x5fbf6a, 0x8a5a8a, 0xe08a4a]; for (let r = 0; r < 3; r++) { const sh = mk(G.box, dark, 0, 0.12 + r * 0.46, -0.08, g); sh.scale.set(1.7, 0.04, 0.32); for (let i = 0; i < 9; i++) { if ((i + r) % 4 === 3) continue; const h = rand(0.24, 0.34); const bk = mk(G.box, M(cols[(i + r) % 6], { roughness: 0.7 }), -0.72 + i * 0.17, 0.14 + r * 0.46 + h / 2, -0.08, g); bk.scale.set(0.12, h, 0.24); } } break; }
    case 'toybox': { mk(new RoundedBoxGeometry(0.7, 0.45, 0.55, 2, 0.05), M(0x3f86c6, { roughness: 0.5 }), 0, 0.225, 0, g); const s = mk(G.sph, GLOSS(0xe2553b), -0.12, 0.5, 0, g); s.scale.setScalar(0.13); const s2 = mk(new RoundedBoxGeometry(0.16, 0.16, 0.16, 2, 0.03), M(0xf0c46b), 0.15, 0.5, 0.05, g); s2.rotation.y = 0.5; const y = mk(G.torus, FUR(0xff8fab), 0.05, 0.46, -0.12, g); y.scale.setScalar(0.08); break; }
    case 'cattree': { const base = mk(new RoundedBoxGeometry(0.8, 0.1, 0.8, 2, 0.04), FUR(0xd9b27c), 0, 0.05, 0, g); const p = mk(G.cyl, M(0xe8d4a8, { roughness: 1 }), 0, 0.6, 0, g); p.scale.set(0.1, 1.1, 0.1); const pl = mk(new THREE.CylinderGeometry(0.42, 0.42, 0.1, 28), FUR(0xd9b27c), 0, 1.2, 0, g); const pl2 = mk(new THREE.CylinderGeometry(0.28, 0.28, 0.08, 24), FUR(0xd9b27c), 0.2, 0.62, 0.15, g); const ball2 = mk(G.sph, FUR(0xff8fab), -0.3, 0.9, 0.2, g); ball2.scale.setScalar(0.07); break; }
    case 'aquarium': { mk(new RoundedBoxGeometry(1.7, 0.5, 0.6, 2, 0.04), dark, 0, 0.25, 0, g); const w = mk(new THREE.BoxGeometry(1.6, 0.72, 0.5), new THREE.MeshPhysicalMaterial({ color: 0x7fd0f0, transparent: true, opacity: 0.45, roughness: 0.05, transmission: 0.3 }), 0, 0.86, 0, g, false); mk(G.box, M(0xe8d4a8), 0, 0.53, 0, g, false).scale.set(1.58, 0.06, 0.48); const fish = []; for (let i = 0; i < 4; i++) { const f = mk(G.sph, M([0xff8f3c, 0xffd166, 0xff6f91, 0x6ad0ff][i]), 0, 0.85, 0, g, false); f.scale.set(0.08, 0.05, 0.03); f.userData.ph = i * 1.6; fish.push(f); } g.userData.fish = fish; for (let i = 0; i < 3; i++) { const s = mk(G.cone, M(0x5e9a46), -0.6 + i * 0.5, 0.7, 0.1, g, false); s.scale.set(0.05, 0.3, 0.05); } break; }
    case 'tv': { mk(new RoundedBoxGeometry(1.7, 0.45, 0.5, 2, 0.04), wood, 0, 0.225, 0, g); mk(new RoundedBoxGeometry(1.5, 0.85, 0.06, 2, 0.03), M(0x1b1410, { roughness: 0.3 }), 0, 1.0, -0.12, g); const scr = mk(new THREE.PlaneGeometry(1.4, 0.75), new THREE.MeshBasicMaterial({ color: 0x3a6a9a }), 0, 1.0, -0.085, g, false); g.userData.screen = scr; break; }
    case 'fireplace': { mk(new RoundedBoxGeometry(1.8, 1.2, 0.5, 2, 0.05), M(0xc0705a, { roughness: 0.9 }), 0, 0.6, -0.2, g); mk(new RoundedBoxGeometry(2, 0.12, 0.6, 2, 0.04), M(0xf4e2c4), 0, 1.24, -0.18, g); mk(G.box, M(0x2a1a14), 0, 0.42, 0.02, g, false).scale.set(1.0, 0.7, 0.1); const fire = new THREE.Group(); fire.position.set(0, 0.2, 0.04); g.add(fire); [0, -0.18, 0.18].forEach((x, i) => { const f = mk(G.cone, BASIC(i ? 0xff9f3c : 0xffd166), x, 0.15, 0, fire, false); f.scale.set(0.12, 0.36 - (i ? 0.1 : 0), 0.08); }); g.userData.fire = fire; g.userData.lightY = 0.5; break; }
    case 'xmastree': { const tr = mk(G.cyl, M(0x8a5a35), 0, 0.15, 0, g); tr.scale.set(0.08, 0.3, 0.08); [[0.48, 0.5, 0.5], [0.36, 0.45, 0.85], [0.24, 0.38, 1.15]].forEach(([r, h, y]) => { const c = mk(G.cone, M(0x2f7a3e, { roughness: 0.85 }), 0, y, 0, g); c.scale.set(r, h, r); }); const st = mk(G.sphLow, BASIC(0xffd34d), 0, 1.38, 0, g, false); st.scale.setScalar(0.08); for (let i = 0; i < 8; i++) { const a = i * 2.3, y = 0.45 + (i % 4) * 0.2, r = 0.42 - (y - 0.45) * 0.4; const b = mk(G.sphLow, GLOSS([0xff4d4d, 0xffd34d, 0x4da6ff][i % 3]), Math.cos(a) * r, y, Math.sin(a) * r, g, false); b.scale.setScalar(0.05); } g.userData.lightY = 0.9; break; }
  }
  g.traverse(o => { if (o.isMesh && F.layer !== 'floor') { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}
// --- Joylashtirish mantiqi ---
const roomObjs = new Map(); // key -> {g, item, light}
const itemSize = it => { const F = FURN[it.t]; return it.r % 2 ? [F.d, F.w] : [F.w, F.d]; };
const cellToWorld = (x, z, w, d) => new THREE.Vector3(x - ROOM_W / 2 + w / 2, 0, z - ROOM_D / 2 + d / 2);
function cellsOf(it) { const [w, d] = itemSize(it), out = []; for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) out.push((it.x + i) + ',' + (it.z + j)); return out; }
function canPlace(t, x, z, r, ignoreKey) {
  const F = FURN[t], it = { t, x, z, r }, [w, d] = itemSize(it);
  if (x < 0 || z < 0 || x + w > ROOM_W || z + d > ROOM_D) return false;
  // oldingi o'ng burchak — idishlar joyi
  if (!F.layer && x + w > 6 && z + d > 5) return false;
  const mine = new Set(cellsOf(it));
  return !S.room.items.some(o => o.k !== ignoreKey && (FURN[o.t].layer === 'floor') === (F.layer === 'floor') && cellsOf(o).some(c => mine.has(c)));
}
function placedCount(t) { return S.room.items.filter(o => o.t === t).length; }
function freeCount(t) { return (S.furn[t] || 0) - placedCount(t); }
const lightPool = [];
function buildRoom() {
  roomObjs.forEach(o => interior.remove(o.g)); roomObjs.clear();
  const wl = WALLS.find(w => w.id === S.room.wall) || WALLS[0], fl = FLOORS.find(f => f.id === S.room.floor) || FLOORS[0];
  roomWallMat.map = wallTex(wl); roomWallMat.needsUpdate = true;
  roomFloorMat.map = floorTex(fl); roomFloorMat.needsUpdate = true;
  let lights = 0;
  S.room.items = S.room.items.filter(it => FURN[it.t]);
  S.room.items.forEach(it => {
    const g = furnModel(it.t), [w, d] = itemSize(it);
    g.position.copy(cellToWorld(it.x, it.z, w, d)); g.rotation.y = -it.r * Math.PI / 2; g.userData.key = it.k;
    interior.add(g);
    const o = { g, item: it };
    if (FURN[it.t].light && lights < 3) { if (!lightPool[lights]) { lightPool[lights] = new THREE.PointLight(0xffb86a, 0, 5, 1.6); interior.add(lightPool[lights]); } const L = lightPool[lights++]; L.position.copy(g.position).setY(g.userData.lightY || 1); L.userData.on = true; o.light = L; }
    roomObjs.set(it.k, o);
  });
  for (let i = lights; i < lightPool.length; i++) lightPool[i].userData.on = false;
}
function seatSpots() { return S.room.items.filter(it => FURN[it.t].seat).map(it => { const [w, d] = itemSize(it); const p = cellToWorld(it.x, it.z, w, d); return { p, y: FURN[it.t].seat, bed: !!FURN[it.t].bed, t: it.t, k: it.k }; }); }
function roomFreeSpot() {
  const occ = new Set(); S.room.items.forEach(it => { if (FURN[it.t].layer !== 'floor') cellsOf(it).forEach(c => occ.add(c)); });
  for (let i = 0; i < 40; i++) { const x = Math.floor(rand(0, ROOM_W)), z = Math.floor(rand(0, ROOM_D)); if (!occ.has(x + ',' + z) && !(x >= 6 && z >= 5)) return cellToWorld(x, z, 1, 1); }
  return new THREE.Vector3(0, 0, 1);
}
function updateRoom(dt, t) {
  roomObjs.forEach(o => {
    const u = o.g.userData;
    if (u.fish) u.fish.forEach(f => { const a = t * 0.6 + f.userData.ph; f.position.set(Math.sin(a) * 0.6, 0.75 + Math.sin(a * 2.3) * 0.12, Math.cos(a * 1.3) * 0.12); f.rotation.y = -Math.cos(a) > 0 ? 0 : Math.PI; });
    if (u.fire) u.fire.children.forEach((f, i) => { f.scale.y = (i ? 0.26 : 0.36) * (1 + Math.sin(t * 13 + i * 2) * 0.15); });
    if (u.screen) u.screen.material.color.setHSL((t * 0.05) % 1, 0.45, 0.45);
    if (o.light) o.light.intensity = (ctl.isNight ? 5 : 2) * (o.item.t === 'fireplace' ? 1 + Math.sin(t * 11) * 0.12 : 1);
  });
  if (interior.userData.glass) interior.userData.glass.material.color.copy(skyU.top.value).lerp(skyU.mid.value, 0.4);
  roomFill.intensity = ctl.isNight ? 3.5 : 6; roomKey.intensity = ctl.isNight ? 0.5 : 1.6;
}
const STAY = /stay/.test(location.search);

/* ============================== PET CONTROLLER ============================== */
const PET_K = 1.32; // hayvon ekranda kattaroq
const ctl = {
  P: null, pos: new THREE.Vector3(0, 0, 1.5), yaw: 0, yawTarget: 0, target: null, speed: 2, onArrive: null,
  state: 'idle', stateT: 0, busy: false, mg: null, where: 'garden', seat: null, liftY: 0,
  wanderT: 3, blinkT: 3, zzzT: 0, patT: 0, needT: 8, lookT: 0, inTub: false, holdingBall: false, edit: null,
  wet: 0, isNight: false, worldIcon: '☀️', growK: 1,
};
const wait = s => new Promise(r => setTimeout(r, s * 1000));
function setState(s) { ctl.state = s; ctl.stateT = 0; }
function moveTo(v, cb, speed = 2.2) { ctl.target = new THREE.Vector3(v.x, 0, v.z); ctl.onArrive = cb || null; ctl.speed = speed; if (ctl.seat) leaveSeat(); if (ctl.state !== 'walk') setState('walk'); }
const goTo = (v, speed) => new Promise(r => moveTo(v, r, speed));
function faceTo(v) { ctl.yawTarget = Math.atan2(v.x - ctl.pos.x, v.z - ctl.pos.z); }
const petTop = () => ctl.P ? ctl.P.g.position.clone().add(new THREE.Vector3(0, 1.5 * ctl.P.g.scale.y, 0)) : new THREE.Vector3();
function inHouse(x, z) { return x > HOUSE.x - 2.8 && x < HOUSE.x + 2.8 && z > HOUSE.z - 2.4 && z < HOUSE.z + 2.9; }
function randomSpot(minR = 0, maxR = 8) {
  if (ctl.where === 'house') return roomFreeSpot();
  for (let i = 0; i < 30; i++) { const r = rand(minR, maxR), a = rand(0, Math.PI * 2), x = Math.cos(a) * r, z = Math.sin(a) * r; if (!inHouse(x, z) && Math.hypot(x - TUB.x, z - TUB.z) > 1.8 && Math.hypot(x - BED.x, z - BED.z) > 1.7 && Math.hypot(x - FOOD.x, z - FOOD.z) > 0.9) return new THREE.Vector3(x, 0, z); }
  return new THREE.Vector3(0, 0, 2);
}
function applyStage(anim) {
  const p = pet(); if (!ctl.P || !p) return; const st = stageOf(p.level);
  ctl.P.head.scale.setScalar(st.head); ctl.stageScale = st.scale * PET_K;
  if (!anim) ctl.P.g.scale.setScalar(ctl.stageScale);
}
function spawnPet() {
  if (ctl.P) { world.remove(ctl.P.g); if (ctl.P.bubble) scene.remove(ctl.P.bubble); }
  const p = pet(); if (!p) return;
  ctl.P = buildPet(p.species); world.add(ctl.P.g); setAccessory(ctl.P, p.acc);
  ctl.target = null; ctl.busy = false; ctl.inTub = false; ctl.holdingBall = false; ctl.seat = null; ctl.liftY = 0;
  ctl.pos.copy(ctl.where === 'house' ? roomFreeSpot() : BED); ctl.yaw = ctl.yawTarget = 0.15;
  if (ctl.where === 'garden') { ctl.seat = GBED; ctl.liftY = GBED.y; }
  setState(p.asleep ? 'sleep' : 'idle');
  if (p.asleep) goToBedInstant();
  applyStage(false);
}
function goToBedInstant() {
  const b = ctl.where === 'house' && seatSpots().find(s => s.bed);
  if (b) { ctl.pos.copy(b.p); ctl.seat = b; ctl.liftY = b.y; } else if (ctl.where === 'garden') { ctl.pos.copy(BED); ctl.seat = GBED; ctl.liftY = 0.12; }
}
function leaveSeat() { ctl.seat = null; ctl.liftY = 0; }
async function sitOn(s) { await goTo(s.p.clone().add(new THREE.Vector3(0, 0, 0.7)), 2); setState('jump'); await wait(0.25); ctl.pos.copy(s.p); ctl.seat = s; ctl.liftY = s.y; await wait(0.35); faceTo(camera.position); setState(s.bed ? 'idle' : 'sit'); }

/* ============================== STATS / DECAY ============================== */
function decay(p, hours) {
  const D = SPECIES[p.species].decay || {}, m = k => D[k] || 1, s = p.stats, slp = p.asleep ? 0.5 : 1;
  s.hunger -= 7 * hours * m('hunger') * slp; s.thirst -= 9 * hours * m('thirst') * slp;
  s.happy -= 4.5 * hours * m('happy'); s.clean -= 3.5 * hours * m('clean');
  s.energy += p.asleep ? 45 * hours : -6 * hours * m('energy');
  const bad = [s.hunger, s.thirst, s.clean].filter(v => v < 15).length;
  const good = s.hunger > 40 && s.thirst > 40 && s.clean > 30;
  s.health += bad ? -3 * bad * hours * (p.species === 'unicorn' ? 0.5 : 1) : good ? 8 * hours : 2 * hours;
  for (const k in s) s[k] = clamp(s[k], k === 'health' ? 25 : 0, 100);
}
// Foydalanuvchi yo'qligida: hayvon yashashda davom etadi, lekin jazolanmaydi
function offlineCatchUp() {
  const hrs = clamp((Date.now() - (S.lastTick || Date.now())) / 3600000, 0, 72);
  if (hrs < 0.02) return { hrs: 0 };
  const notes = new Set();
  S.pets.forEach(p => {
    const s = p.stats, D = SPECIES[p.species].decay || {}, m = k => D[k] || 1, before = { ...s };
    const soft = (k, rate, floor) => { s[k] = Math.max(Math.min(s[k], floor), s[k] - rate * hrs * m(k)); };
    soft('hunger', 3.5, 40); soft('thirst', 4, 40); soft('happy', 2.5, 45); soft('clean', 2, 40);
    // o'zi uxlab dam oladi
    if (hrs > 1.5 || s.energy < 50) { s.energy = Math.max(s.energy, Math.min(100, s.energy + 12 * hrs)); notes.add('uxladi'); }
    // sog'liq yo'qlikda hech qachon pasaymaydi
    s.health = Math.min(100, Math.max(before.health, s.health + 2 * hrs));
    for (const k in s) s[k] = clamp(s[k], 0, 100);
    if (p.asleep && s.energy >= 95) p.asleep = false;
    if (hrs > 0.5) notes.add('o‘ynadi');
  });
  S.lastTick = Date.now();
  return { hrs, notes: [...notes] };
}
function addStats(ch, p = pet()) { for (const k in ch) p.stats[k] = clamp(p.stats[k] + ch[k], 0, 100); }
function addXP(n, train) {
  const p = pet(); if (!p) return;
  if (p.species === 'unicorn') n = Math.round(n * 1.25);
  if (train && p.species === 'fox') n = Math.round(n * 1.2);
  p.xp += n;
  while (p.xp >= xpNeed(p.level)) {
    p.xp -= xpNeed(p.level); p.level++;
    const bonus = 20 * p.level; S.coins += bonus;
    const prevStage = stageOf(p.level - 1), st = stageOf(p.level);
    const newTrick = TRICKS.find(tr => tr.lvl === p.level && (!tr.rareOnly || SPECIES[p.species].rare));
    const lvl = p.level;
    setTimeout(() => whenModalFree(() => {
      SFX.level(); haptic('heavy');
      const grew = prevStage !== st;
      emit('✨', petTop(), 12, { spread: 0.9, rise: 1.5, life: 1.6 }); emit('🎉', petTop(), 4, { spread: 0.6 });
      if (grew) { applyStage(true); ctl.growT = 0; }
      if (ctl.P) emote(ctl.P, grew ? st.icon : '⭐', 2.6);
      showModal(`<div class="big">${grew ? st.icon : '🎉'}</div><h3>${lvl}-daraja!</h3><p>${esc(p.name)} ${grew ? `o‘sdi — endi <b>${st.name}</b>!` : 'kuchliroq bo‘ldi.'}${newTrick ? `<br>Yangi mashq: <b>${newTrick.icon} ${newTrick.name}</b>` : ''}</p><div class="reward"><span>🪙 +${bonus}</span></div><button class="btn gold" data-close>Zo‘r!</button>`);
    }), 400);
  }
  save();
}
function addCoins(n, at) { if (n <= 0) return; S.coins += n; SFX.coin(); if (at) emit('🪙', at, Math.min(n, 5), { spread: 0.4, rise: 1.4, life: 1.1, size: 0.35 }); }
function weekPts(n) { if (!S.week || S.week.n !== weekNo()) S.week = { n: weekNo(), pts: 0 }; S.week.pts += Math.max(0, Math.round(n)); }
function checkDay() { const d = todayStr(); if (S.missions.day !== d) S.missions = { day: d, count: {}, claimed: {} }; }
function mission(id) { checkDay(); S.missions.count[id] = (S.missions.count[id] || 0) + 1; save(); updateTasksDot(); }

/* ============================== HOUSE ENTER / EXIT ============================== */
const fadeEl = (() => { const d = document.createElement('div'); d.id = 'fade'; document.getElementById('app').appendChild(d); return d; })();
const fade = on => new Promise(r => { fadeEl.classList.toggle('on', on); setTimeout(r, 320); });
function setWhere(w) {
  ctl.where = w; const inside = w === 'house';
  garden.visible = !inside; interior.visible = inside; skyDome.visible = stars.visible = !inside;
  sun.visible = !inside; sunDisc.visible = moonDisc.visible = !inside; clouds.forEach(c => c.visible = !inside); rain.visible = false;
  scene.fog.near = inside ? 60 : 38; scene.fog.far = inside ? 200 : 120;
  ctl.cam.theta = inside ? 0.55 : 0.36; ctl.cam.phi = inside ? 1.0 : 1.36; ctl.cam.radius = inside ? 9.2 : 7.6;
  const hb = $('#btn-house'); if (hb) hb.innerHTML = inside ? '<i class="sg-ico">🌳</i><span>Bog‘ga<br>chiqish</span><b>›</b>' : '<img src="./ui/house.webp" alt=""><span>Mening<br>Uyim</span><b>›</b>';
  const eb = $('#btn-edit'); if (eb) eb.hidden = !inside;
}
async function enterHouse() {
  if (ctl.where === 'house' || ctl.mg) return; if (ctl.busy) { toast('Biroz kuting 🙂'); return; }
  const p = pet(); ctl.busy = true;
  if (p.asleep) p.asleep = false;
  await goTo(DOOR.clone().add(new THREE.Vector3(0, 0, 0.5)), 2.6); SFX.door();
  await fade(true); setWhere('house'); buildRoom(); ctl.pos.set(-ROOM_W / 2 + 0.5, 0, 1.6); ctl.yaw = ctl.yawTarget = Math.PI / 2; ctl.cam.target.set(0, 0.6, 0.5);
  await fade(false); await goTo(new THREE.Vector3(-1.5, 0, 1.4), 1.8); faceTo(camera.position); setState('happy'); voice();
  await wait(0.7); setState('idle'); ctl.busy = false; S.visitedHouse = 1; save();
}
async function exitHouse(silent) {
  if (ctl.where !== 'house') return; if (ctl.edit) closeEdit();
  const keep = ctl.busy; ctl.busy = true; leaveSeat();
  await goTo(new THREE.Vector3(-ROOM_W / 2 + 0.4, 0, 1.6), 2.6); SFX.door();
  await fade(true); setWhere('garden'); ctl.pos.copy(DOOR).add(new THREE.Vector3(0, 0, 0.5)); ctl.yaw = ctl.yawTarget = 0; ctl.cam.target.set(ctl.pos.x, 0.9, ctl.pos.z);
  await fade(false); await goTo(DOOR.clone().add(new THREE.Vector3(0.6, 0, 2.2)), 2);
  if (!silent) { setState('idle'); ctl.busy = keep; } else ctl.busy = true;
}
const toggleHouse = () => ctl.where === 'house' ? exitHouse() : enterHouse();

/* ============================== CARE ACTIONS ============================== */
function guard(needAwake = true) {
  if (ctl.mg) return false;
  if (ctl.edit) { toast('Avval tahrirlashni tugating'); return false; }
  if (ctl.busy) { toast('Biroz kuting — band 🙂'); return false; }
  if (needAwake && pet().asleep) { toast('💤 Uxlayapti. Avval uyg‘oting'); return false; }
  return true;
}
const finish = async (ms = 0.9) => { await wait(ms); setState('idle'); ctl.busy = false; refreshHUD(); save(); };
async function doFeed() {
  if (!guard()) return; const p = pet();
  if (p.stats.hunger > 92) { toast('😋 To‘q! Hozir ovqat kerak emas'); emote(ctl.P, '😋'); voice(); return; }
  ctl.busy = true; const inside = ctl.where === 'house';
  const B = inside ? ROOM_FOOD : FOOD, fill = inside ? roomFoodFill : foodFill;
  fill.visible = true; fill.scale.set(1, 1, 1); SFX.pop(); emote(ctl.P, '🍖', 1.2);
  await goTo(B.clone().add(inside ? new THREE.Vector3(-0.1, 0, -0.95) : new THREE.Vector3(0, 0, 0.95)), p.stats.energy < 20 ? 1.5 : 2.6);
  faceTo(B); setState('eat'); SFX.eat();
  for (let i = 0; i < 6; i++) { await wait(0.45); fill.scale.multiplyScalar(0.84); if (i % 2 === 0) emit('✨', B.clone().add(new THREE.Vector3(0, 0.4, 0)), 1, { size: 0.3 }); }
  fill.visible = false; setState('happy'); faceTo(camera.position);
  addStats({ hunger: 35, happy: 5 }); addXP(10); addCoins(2, petTop()); mission('feed'); voice(); emote(ctl.P, '😋');
  await finish();
}
async function doDrink() {
  if (!guard()) return; const p = pet();
  if (p.stats.thirst > 92) { toast('💧 Chanqamagan'); return; }
  ctl.busy = true; const inside = ctl.where === 'house';
  const B = inside ? ROOM_WATER : WATER, fill = inside ? roomWaterFill : waterFill;
  fill.visible = true; SFX.pop();
  await goTo(B.clone().add(inside ? new THREE.Vector3(0.1, 0, -0.95) : new THREE.Vector3(0, 0, 0.95)), 2.6);
  faceTo(B); setState('drink'); SFX.drink();
  for (let i = 0; i < 5; i++) { await wait(0.45); emit('💧', B.clone().add(new THREE.Vector3(0, 0.4, 0)), 1, { size: 0.28 }); }
  fill.visible = false; addStats({ thirst: 40 }); addXP(8); addCoins(1, petTop()); setState('happy'); faceTo(camera.position);
  await finish(0.6);
}
async function doBath() {
  if (!guard()) return; const p = pet();
  if (p.stats.clean > 92) { toast('✨ Allaqachon toza'); return; }
  ctl.busy = true; if (ctl.where === 'house') await exitHouse(true);
  tubWater.visible = true;
  await goTo(TUB.clone().add(new THREE.Vector3(-1.7, 0, 0)), 2.4);
  faceTo(TUB); setState('jump'); SFX.jump(); await wait(0.35); ctl.pos.copy(TUB); ctl.inTub = true; await wait(0.4);
  setState('bath'); SFX.splash(); faceTo(camera.position);
  for (let i = 0; i < 8; i++) { await wait(0.42); emit('🫧', TUB.clone().add(new THREE.Vector3(0, 1.1, 0)), 2, { spread: 0.7, rise: 0.8, size: 0.42 }); if (i === 4) SFX.splash(); }
  setState('jump'); SFX.jump(); await wait(0.35); ctl.inTub = false; ctl.pos.copy(TUB).add(new THREE.Vector3(-1.7, 0, 0.3)); await wait(0.4);
  setState('shake'); emit('💦', petTop().add(new THREE.Vector3(0, -0.6, 0)), 7, { spread: 0.5, vx: 1.6, rise: 1.2, gravity: 3, size: 0.3 }); await wait(1);
  tubWater.visible = false;
  const likes = p.species === 'dog' || p.species === 'dragon' ? 10 : p.species === 'cat' ? -5 : 3;
  addStats({ clean: 100, happy: likes }); addXP(12); addCoins(2, petTop()); mission('clean');
  if (likes < 0) { toast('😾 Mushuklar suvni unchalik yoqtirmaydi'); emote(ctl.P, '😾'); } else emote(ctl.P, '✨');
  voice(); await finish(0.4);
}
async function doPlay() {
  if (!guard()) return; const p = pet();
  if (p.stats.energy < 15) { toast('😴 Juda charchagan — uxlatib oling'); emote(ctl.P, '💤'); return; }
  ctl.busy = true; if (ctl.where === 'house') await exitHouse(true);
  faceTo(camera.position); setState('surprised'); emote(ctl.P, '❗', 0.9); await wait(0.5);
  const start = ctl.P.g.position.clone().add(new THREE.Vector3(0, 1.1, 0)), end = randomSpot(3, 8.5);
  end.y = 0.18; SFX.throw(); haptic();
  const T0 = performance.now(), dur = 900;
  await new Promise(res => { const step = () => { const k = Math.min((performance.now() - T0) / dur, 1); ball.position.lerpVectors(start, end, k); ball.position.y = lerp(start.y, 0.18, k) + Math.sin(k * Math.PI) * 2.6; ball.rotation.x += 0.3; k < 1 ? requestAnimationFrame(step) : res(); }; step(); });
  ctl.run = true; await goTo(end, 4.6); ctl.run = false;
  setState('jump'); SFX.jump(); await wait(0.45);
  ctl.holdingBall = true; SFX.pop();
  const back = new THREE.Vector3(ctl.cam.target.x, 0, ctl.cam.target.z).add(new THREE.Vector3(Math.sin(ctl.cam.theta), 0, Math.cos(ctl.cam.theta)).multiplyScalar(2.6));
  if (inHouse(back.x, back.z) || Math.hypot(back.x, back.z) > 14) back.set(0, 0, 2.5);
  await goTo(back, 3.6);
  faceTo(camera.position); ctl.holdingBall = false; ball.position.y = 0.18; ball.position.add(new THREE.Vector3(Math.sin(ctl.yaw) * 0.6, 0, Math.cos(ctl.yaw) * 0.6));
  setState('happy'); voice(); emit('❤️', petTop(), 3, { spread: 0.4 }); emote(ctl.P, '🥰');
  addStats({ happy: 15, energy: -8, hunger: -4, thirst: -5, clean: -3 }); addXP(8); addCoins(2, petTop()); mission('play');
  await finish(1);
}
async function doSleep() {
  if (ctl.mg) return; const p = pet();
  if (ctl.busy) { toast('Biroz kuting — band 🙂'); return; }
  if (p.asleep) { p.asleep = false; leaveSeat(); setState('happy'); voice(); toast('☀️ Uyg‘ondi!'); emote(ctl.P, '☀️'); await wait(0.8); setState('idle'); refreshHUD(); save(); return; }
  if (p.stats.energy > 90) { toast('⚡ Hali charchamagan'); emote(ctl.P, '⚡'); return; }
  ctl.busy = true;
  const bed = ctl.where === 'house' && seatSpots().find(s => s.bed);
  if (bed) await sitOn(bed);
  else { if (ctl.where === 'house') await exitHouse(true); await goTo(BED.clone().add(new THREE.Vector3(0, 0, 0.8)), 2); setState('jump'); await wait(0.3); ctl.pos.copy(BED); ctl.seat = GBED; ctl.liftY = 0.12; await wait(0.3); }
  faceTo(camera.position); setState('yawn'); await wait(1.1);
  p.asleep = true; setState('sleep'); ctl.busy = false; addXP(4); refreshHUD(); save();
}
function doPat() {
  if (ctl.mg || ctl.busy || ctl.edit) return; const p = pet();
  if (p.asleep) { emit('💤', petTop(), 1); toast('🤫 Shirin uxlayapti'); SFX.purr(); return; }
  const now = performance.now(); if (now - ctl.patT < 1400) { emit('❤️', petTop(), 1); return; }
  ctl.patT = now; haptic(); voice(); emit('❤️', petTop(), 3, { spread: 0.4 }); addStats({ happy: 3 }); addXP(1);
  if (!ctl.seat) ctl.target = null;
  const r = Math.random(); faceTo(camera.position);
  if (r < 0.35 && !ctl.seat) { setState('hop'); SFX.jump(); } else { setState('happy'); if (p.species === 'cat') SFX.purr(); }
  emote(ctl.P, pick(['🥰', '😊', '💕', '😸']));
  setTimeout(() => { if (ctl.state === 'happy' || ctl.state === 'hop') setState(ctl.seat && !ctl.seat.bed ? 'sit' : 'idle'); }, 1100); refreshHUD();
}
async function doTrick(id) {
  closeSheet(); if (!guard()) return; const p = pet();
  if (p.stats.energy < 10) { toast('😴 Mashq uchun kuch yetmaydi'); return; }
  ctl.busy = true; ctl.target = null; leaveSeat(); faceTo(camera.position); await wait(0.3);
  setState(id); const dur = { sit: 1.6, jump: 1, spin: 1.3, roll: 1.4, dance: 2.6, fly: 2.5 }[id] || 1.5;
  if (id === 'fly' || id === 'jump') SFX.jump();
  await wait(dur); setState('happy'); voice(); emit('⭐', petTop(), 3, { spread: 0.5 }); emote(ctl.P, '⭐');
  addStats({ energy: -10, happy: 5, hunger: -3, thirst: -3 }); addXP(15, true); addCoins(3, petTop());
  await finish(0.7);
}
async function doWalk() {
  if (!guard()) return; const p = pet();
  if (p.stats.energy < 15) { toast('😴 Sayrga chiqish uchun charchagan'); return; }
  ctl.busy = true; if (ctl.where === 'house') await exitHouse(true);
  toast('🐾 Sayr boshlandi'); emote(ctl.P, '🐾');
  let a = Math.atan2(ctl.pos.z, ctl.pos.x);
  await goTo(new THREE.Vector3(Math.cos(a) * PATH_R, 0, Math.sin(a) * PATH_R), 2.4);
  for (let i = 0; i < 14; i++) {
    a += Math.PI / 14; await goTo(new THREE.Vector3(Math.cos(a) * PATH_R, 0, Math.sin(a) * PATH_R), 2.7);
    if (i % 4 === 1) { emit(['🌸', '🍃', '🦋'][i % 3], petTop(), 1, { size: 0.4 }); }
    if (i === 6) { setState('hop'); SFX.jump(); await wait(0.6); }
  }
  setState('happy'); voice(); faceTo(camera.position); emote(ctl.P, '😊');
  addStats({ happy: 20, energy: -12, clean: -10, hunger: -6, thirst: -8 }); addXP(15); addCoins(4, petTop()); mission('play');
  await finish(1);
}
async function doToy() {
  if (!guard()) return; const p = pet();
  if (p.stats.energy < 10) { toast('😴 Charchagan'); return; }
  const tb = S.room.items.find(i => i.t === 'toybox'); if (!tb) return;
  ctl.busy = true; const [w, d] = itemSize(tb), at = cellToWorld(tb.x, tb.z, w, d);
  await goTo(at.clone().add(new THREE.Vector3(0, 0, 0.8)), 2.4); faceTo(at);
  setState('dance'); voice(); for (let i = 0; i < 3; i++) { await wait(0.6); emit(pick(['🧸', '🎈', '⭐']), at.clone().setY(0.8), 1); }
  setState('happy'); addStats({ happy: 12, energy: -5 }); addXP(6); addCoins(1, petTop()); mission('play'); emote(ctl.P, '🧸');
  await finish(0.8);
}
function useItem(id) {
  if (!S.inv[id]) return; if (!guard()) return; const p = pet();
  S.inv[id]--; closeSheet();
  if (id === 'treat') { addStats({ hunger: 15, happy: 20 }); addXP(5); emit('🍪', petTop(), 2); }
  if (id === 'vitamin') { addStats({ health: 40 }); addXP(3); emit('💊', petTop(), 1); emit('❤️', petTop(), 3); }
  ctl.target = null; faceTo(camera.position); setState('hop'); SFX.jump(); voice(); emote(ctl.P, '😍'); setTimeout(() => setState('idle'), 1000); refreshHUD(); save();
  toast(`${esc(p.name)} xursand! 😍`);
}

/* ============================== PET UPDATE (ANIMATION) ============================== */
const _cp = new THREE.Vector3();
function updatePet(dt, t) {
  const P = ctl.P; if (!P) return; const p = pet(); const R = P.R; ctl.stateT += dt;
  if (ctl.target) {
    const dx = ctl.target.x - ctl.pos.x, dz = ctl.target.z - ctl.pos.z, d = Math.hypot(dx, dz);
    if (d < 0.08) { ctl.target = null; if (ctl.state === 'walk') setState('idle'); const cb = ctl.onArrive; ctl.onArrive = null; cb && cb(); }
    else { const step = Math.min(d, ctl.speed * dt); ctl.pos.x += dx / d * step; ctl.pos.z += dz / d * step; ctl.yawTarget = Math.atan2(dx, dz); R.phase += dt * ctl.speed * 5.2 / Math.max(0.7, P.g.scale.x); }
  }
  ctl.yaw += wrapA(ctl.yawTarget - ctl.yaw) * Math.min(1, dt * 9);
  // o'z-o'zidan hayot: sayr, sakrash, o'tirish, foydalanuvchiga qarash
  if (!ctl.busy && !ctl.mg && p && !p.asleep && (ctl.state === 'idle' || ctl.state === 'sit') && !ctl.edit && !STAY) {
    ctl.wanderT -= dt;
    if (ctl.wanderT <= 0) {
      ctl.wanderT = rand(4, 9); const r = Math.random(), tired = p.stats.energy < 25;
      if (ctl.where === 'house' && r < 0.25 && seatSpots().filter(s => !s.bed).length) { ctl.busy = true; sitOn(pick(seatSpots().filter(s => !s.bed))).then(() => { ctl.busy = false; ctl.wanderT = rand(6, 11); }); }
      else if (ctl.where === 'garden' && ctl.seat !== GBED && (r < 0.3 || tired)) { ctl.busy = true; sitOn(GBED).then(() => { ctl.busy = false; ctl.wanderT = rand(7, 13); }); }
      else if (r < 0.62) moveTo(randomSpot(ctl.where === 'garden' ? 1.8 : 0, ctl.where === 'garden' ? 6 : 8), null, tired ? 1.1 : 1.8);
      else if (r < 0.74 && !tired) { faceTo(camera.position); setState('hop'); setTimeout(() => ctl.state === 'hop' && setState('idle'), 700); }
      else if (r < 0.84) { faceTo(camera.position); setState(tired ? 'yawn' : 'sit'); setTimeout(() => (ctl.state === 'yawn' || ctl.state === 'sit') && !ctl.seat && setState('idle'), 2200); }
      else { faceTo(camera.position); if (Math.random() < 0.5) emote(P, pick(['💭', '🎵', '😊', '👀'])); }
    }
    // ehtiyoj pufakchasi
    ctl.needT -= dt;
    if (ctl.needT <= 0) {
      ctl.needT = rand(14, 22); const s = p.stats;
      const need = s.hunger < 35 ? '🍖' : s.thirst < 35 ? '💧' : s.clean < 30 ? '🫧' : s.energy < 22 ? '💤' : s.happy < 35 ? '🎾' : s.health < 45 ? '🤒' : null;
      if (need) { emote(P, need, 2.6); faceTo(camera.position); if (Math.random() < 0.5) voice(); }
    }
  }
  // ifoda
  let expr = 'neutral';
  const st = ctl.state;
  if (st === 'sleep') expr = 'sleep'; else if (st === 'eat' || st === 'drink') expr = 'eat';
  else if (st === 'happy' || st === 'hop' || st === 'dance' || st === 'spin' || st === 'jump' || st === 'fly' || st === 'roll') expr = 'happy';
  else if (st === 'surprised' || st === 'shake' || st === 'hit') expr = 'surprised';
  else if (p && (p.stats.happy < 30 || p.stats.health < 40)) expr = 'sad';
  setExpr(P, expr);
  // poza maqsadlari
  const T = { rootY: 0, rootRX: 0, rootRZ: 0, headRX: 0, headRY: 0, fold: 0, sit: 0, eye: 1, earDroop: 0, flap: 0 };
  let extraY = 0, extraYaw = 0; const k01 = d => Math.min(ctl.stateT / d, 1);
  switch (st) {
    case 'eat': T.headRX = 0.55 + Math.sin(t * 12) * 0.15; break;
    case 'drink': T.headRX = 0.6 + Math.sin(t * 9) * 0.08; break;
    case 'sleep': T.rootY = -0.2; T.fold = 1; T.headRX = 0.25; T.earDroop = 0.6; break;
    case 'sit': T.rootRX = -0.38; T.rootY = -0.05; T.headRX = -0.1; T.sit = 1; break;
    case 'yawn': T.rootRX = -0.3; T.sit = 1; T.headRX = -0.35; break;
    case 'bath': T.rootY = 0.18; T.fold = 0.6; T.headRX = -0.2; T.rootRZ = Math.sin(t * 6) * 0.08; break;
    case 'shake': T.rootRZ = Math.sin(t * 40) * 0.3 * Math.max(0, 1 - ctl.stateT); break;
    case 'hit': T.rootRX = 0.3; T.earDroop = 1; break;
    case 'surprised': T.headRX = -0.25; extraY = Math.sin(k01(0.3) * Math.PI) * 0.15; break;
    case 'happy': extraY = Math.abs(Math.sin(ctl.stateT * 9)) * 0.3; T.headRX = -0.2; break;
    case 'hop': extraY = Math.max(0, Math.sin(k01(0.55) * Math.PI)) * 0.55; T.fold = 0.25; T.rootRX = -Math.sin(k01(0.55) * Math.PI * 2) * 0.2; break;
    case 'jump': extraY = Math.max(0, Math.sin(k01(0.8) * Math.PI)) * 1.3; T.fold = 0.35; T.rootRX = -Math.cos(k01(0.8) * Math.PI) * 0.25; break;
    case 'spin': extraYaw = k01(1.2) * Math.PI * 2; extraY = Math.sin(k01(1.2) * Math.PI) * 0.3; break;
    case 'roll': T.rootRZ = k01(1.3) * Math.PI * 2; T.rootY = 0.1; break;
    case 'dance': extraY = Math.abs(Math.sin(ctl.stateT * 7)) * 0.25; T.rootRZ = Math.sin(ctl.stateT * 7) * 0.25; extraYaw = Math.sin(ctl.stateT * 3.5) * 0.6; break;
    case 'fly': extraY = Math.sin(k01(2.4) * Math.PI) * 2.2; extraYaw = ctl.stateT * 2; T.flap = 1; break;
  }
  if (expr === 'sad' && st === 'idle') { T.headRX = 0.28; T.earDroop = 0.7; }
  if (ctl.mg && ctl.mg.pose) Object.assign(T, ctl.mg.pose);
  // foydalanuvchiga (kameraga) qarash
  const walking = !!ctl.target || (ctl.mg && ctl.mg.walking);
  if (!walking && ['idle', 'happy', 'sit', 'bath', 'surprised', 'hop', 'yawn'].includes(st)) {
    const camYaw = Math.atan2(camera.position.x - ctl.pos.x, camera.position.z - ctl.pos.z);
    const rel = wrapA(camYaw - ctl.yaw - extraYaw);
    T.headRY = clamp(rel, -1.05, 1.05) * 0.85;
    _cp.copy(camera.position); const dy = _cp.y - (P.g.position.y + 1.1 * P.g.scale.y), dh = Math.hypot(_cp.x - ctl.pos.x, _cp.z - ctl.pos.z);
    if (st === 'idle' || st === 'sit') T.headRX += clamp(-Math.atan2(dy, dh) * 0.6, -0.45, 0.2);
    ctl.lookT -= dt; if (Math.abs(rel) > 1.3 && ctl.lookT <= 0 && !ctl.busy && !ctl.mg) { ctl.lookT = rand(2.5, 5); ctl.yawTarget = camYaw; }
    R.pupil = clamp((rel - T.headRY) * 0.8, -1, 1);
  } else R.pupil = 0;
  const kk = 1 - Math.exp(-dt * 9);
  for (const key in T) R[key] = lerp(R[key], T[key], kk);
  R.extraY = extraY; R.walk = walking; R.run = ctl.run || (ctl.mg && ctl.mg.run);
  R.yawn = st === 'yawn' && ctl.stateT > 0.2 && ctl.stateT < 1 ? 1 : 0;
  R.wag = p && p.stats.happy > 60 ? 14 : 6; R.wagAmp = st === 'sleep' ? 0.05 : expr === 'sad' ? 0.12 : 0.45;
  // ko'z pirpiratish
  ctl.blinkT -= dt; R.eye = 1; if (ctl.blinkT < 0) { if (ctl.blinkT < -0.12) ctl.blinkT = rand(2.5, 5); else R.eye = 0.1; }
  if (ctl.mg && ctl.mg.phaseSpeed) R.phase += dt * ctl.mg.phaseSpeed;
  // o'sish animatsiyasi
  const target = ctl.stageScale || PET_K;
  if (ctl.growT !== undefined) { ctl.growT += dt; const g = Math.min(ctl.growT / 1.2, 1), wob = Math.sin(g * Math.PI * 4) * (1 - g) * 0.12; P.g.scale.setScalar(target * (1 + wob)); if (g >= 1) { ctl.growT = undefined; P.g.scale.setScalar(target); } }
  else if (Math.abs(P.g.scale.x - target) > 0.001) P.g.scale.setScalar(lerp(P.g.scale.x, target, kk));
  // joylashuv
  const baseY = ctl.inTub ? 0.2 : ctl.liftY;
  P.g.position.set(ctl.pos.x, baseY, ctl.pos.z);
  P.g.rotation.y = ctl.yaw + extraYaw;
  rigApply(P, dt, t);
  if (ctl.holdingBall) P.mouth.getWorldPosition(ball.position);
  if (st === 'sleep') { ctl.zzzT -= dt; if (ctl.zzzT < 0) { ctl.zzzT = 1.3; const hp = new THREE.Vector3(); P.head.getWorldPosition(hp); emit('💤', hp.add(new THREE.Vector3(0.2, 0.4, 0)), 1, { rise: 0.5, life: 2, size: 0.5, vx: 0.1 }); } }
}

/* ============================== CAMERA ============================== */
ctl.cam = { theta: 0.36, phi: 1.36, radius: 7.6, target: new THREE.Vector3(0, 0.9, 0), fixed: null };
const ROOM_C = new THREE.Vector3(0, 0.55, 0.4);
function updateCamera(dt) {
  const c = ctl.cam;
  if (c.fixed) { camera.position.lerp(c.fixed.pos, 1 - Math.exp(-dt * (c.fixed.k || 5))); c.look = c.look || c.fixed.look.clone(); c.look.lerp(c.fixed.look, 1 - Math.exp(-dt * (c.fixed.k || 5))); camera.lookAt(c.look); return; }
  c.look = null;
  const kf = 1 - Math.exp(-dt * 3);
  if (ctl.where === 'house') {
    c.theta = clamp(c.theta, -0.15, 1.45); c.phi = clamp(c.phi, 0.62, 1.28); c.radius = clamp(c.radius, 5.5, 12.5);
    const tp = ctl.P ? ctl.P.g.position : ROOM_C;
    c.target.x = lerp(c.target.x, lerp(ROOM_C.x, tp.x, 0.35), kf); c.target.z = lerp(c.target.z, lerp(ROOM_C.z, tp.z, 0.35), kf); c.target.y = lerp(c.target.y, 0.6, kf);
  } else if (ctl.P) {
    const tp = ctl.P.g.position;
    c.target.x = lerp(c.target.x, tp.x, kf); c.target.z = lerp(c.target.z, tp.z, kf); c.target.y = lerp(c.target.y, 0.75 * ctl.P.g.scale.y + tp.y * 0.6, kf);
  }
  camera.position.set(c.target.x + c.radius * Math.sin(c.phi) * Math.sin(c.theta), c.target.y + c.radius * Math.cos(c.phi), c.target.z + c.radius * Math.sin(c.phi) * Math.cos(c.theta));
  if (ctl.where === 'garden') camera.position.y = Math.max(camera.position.y, hillY(camera.position.x, camera.position.z) + 0.6);
  camera.lookAt(c.target);
}

/* ============================== INPUT ============================== */
const pointers = new Map(); let pinchD = 0, downInfo = null;
canvas.addEventListener('pointerdown', e => {
  ac(); canvas.setPointerCapture(e.pointerId); pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pointers.size === 1) downInfo = { x: e.clientX, y: e.clientY, t: performance.now(), moved: 0 };
  if (pointers.size === 2) { const [a, b] = [...pointers.values()]; pinchD = Math.hypot(a.x - b.x, a.y - b.y); }
  if (ctl.mg && ctl.mg.down) ctl.mg.down(e.clientX, e.clientY);
});
canvas.addEventListener('pointermove', e => {
  const prev = pointers.get(e.pointerId);
  if (!prev) { if (ctl.mg && ctl.mg.move && e.pointerType === 'mouse') ctl.mg.move(e.clientX, e.clientY); if (ctl.edit && e.pointerType === 'mouse') editHover(e.clientX, e.clientY); return; }
  const dx = e.clientX - prev.x, dy = e.clientY - prev.y; prev.x = e.clientX; prev.y = e.clientY;
  if (ctl.mg) { ctl.mg.move && ctl.mg.move(e.clientX, e.clientY); return; }
  if (downInfo) downInfo.moved += Math.abs(dx) + Math.abs(dy);
  if (pointers.size === 1) { ctl.cam.theta -= dx * 0.008; ctl.cam.phi = clamp(ctl.cam.phi - dy * 0.006, 0.5, 1.45); }
  else if (pointers.size === 2) { const [a, b] = [...pointers.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y); if (pinchD) ctl.cam.radius = clamp(ctl.cam.radius * pinchD / d, 4, 15); pinchD = d; }
});
const endPtr = e => {
  pointers.delete(e.pointerId);
  if (ctl.mg && ctl.mg.up) ctl.mg.up(e.clientX, e.clientY);
  if (downInfo && pointers.size === 0) { if (downInfo.moved < 12 && performance.now() - downInfo.t < 450 && !ctl.mg) handleTap(e.clientX, e.clientY); downInfo = null; }
  if (pointers.size < 2) pinchD = 0;
};
canvas.addEventListener('pointerup', endPtr); canvas.addEventListener('pointercancel', endPtr);
canvas.addEventListener('wheel', e => { e.preventDefault(); if (ctl.mg) return; ctl.cam.radius = clamp(ctl.cam.radius * (1 + Math.sign(e.deltaY) * 0.08), 4, 15); }, { passive: false });
window.addEventListener('keydown', e => { if (ctl.mg && ctl.mg.key) ctl.mg.key(e.key); });
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
function castFrom(x, y) { const r = canvas.getBoundingClientRect(); ndc.set((x - r.left) / r.width * 2 - 1, -((y - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, camera); return ray; }
function nearest(list) {
  let best = null;
  list.forEach(([obj, fn]) => { if (!obj || !obj.visible) return; const h = ray.intersectObject(obj, true)[0]; if (h && (!best || h.distance < best.d)) best = { d: h.distance, fn, h }; });
  return best;
}
function handleTap(x, y) {
  if (adopting || !ctl.P || !$('#modal').hidden || !$('#sheet').hidden) return;
  castFrom(x, y);
  if (ctl.edit) { editTap(); return; }
  let list;
  if (ctl.where === 'house') {
    list = [[ctl.P.g, doPat], [roomFoodBowl, doFeed], [roomWaterBowl, doDrink], [interior.userData.door, () => exitHouse()]];
    roomObjs.forEach(o => {
      const F = FURN[o.item.t];
      if (F.bed) list.push([o.g, doSleep]);
      else if (F.toy) list.push([o.g, doToy]);
      else if (F.seat) list.push([o.g, () => { if (!guard()) return; ctl.busy = true; sitOn(seatSpots().find(s => s.k === o.item.k)).then(() => { ctl.busy = false; ctl.wanderT = rand(6, 10); }); }]);
      else list.push([o.g, () => {}]);
    });
    list.push([roomFloorHit, h => callPet(h.point)]);
  } else {
    list = [[ctl.P.g, doPat], [ball, doPlay], [foodBowl, doFeed], [waterBowl, doDrink], [tubWater.parent, doBath], [bedMesh, doSleep], [houseGroup, enterHouse], [ground, h => callPet(h.point)]];
    visitors.forEach(v => list.push([v.P.g, () => patVisitor(v)]));
  }
  const b = nearest(list); if (b) b.fn(b.h);
}
function callPet(pt) {
  if (ctl.busy || ctl.mg) return; const p = pet(); if (p.asleep) { toast('💤 Uxlayapti'); return; }
  const v = new THREE.Vector3(pt.x, 0, pt.z);
  if (ctl.where === 'garden' && (inHouse(v.x, v.z) || Math.hypot(v.x, v.z) > 15)) return;
  if (ctl.where === 'house') { v.x = clamp(v.x, -ROOM_W / 2 + 0.4, ROOM_W / 2 - 0.4); v.z = clamp(v.z, -ROOM_D / 2 + 0.4, ROOM_D / 2 - 0.4); }
  emit('📍', v.clone().setY(0.3), 1, { rise: 0.4, life: 0.8, size: 0.35 });
  moveTo(v, () => { faceTo(camera.position); setState('hop'); setTimeout(() => ctl.state === 'hop' && setState('idle'), 600); }, p.stats.energy < 25 ? 1.4 : 2.6);
  ctl.wanderT = rand(6, 10);
}

/* ============================== HOUSE EDITOR ============================== */
const editBar = (() => { const d = document.createElement('div'); d.id = 'edit-bar'; d.hidden = true; document.getElementById('app').appendChild(d); return d; })();
function openEdit() {
  if (ctl.where !== 'house' || ctl.mg) return; if (ctl.busy) { toast('Biroz kuting 🙂'); return; }
  closeSheet(); ctl.edit = { sel: null, placing: null, rot: 0, moving: false };
  gridHelper.visible = true; $('#hud').classList.add('editing'); editBar.hidden = false;
  ctl.cam.theta = 0.6; ctl.cam.phi = 0.78; ctl.cam.radius = 10.5;
  if (ctl.P && !pet().asleep) { leaveSeat(); moveTo(new THREE.Vector3(-3.3, 0, 2.5), () => faceTo(camera.position), 2); }
  renderEditBar();
}
function closeEdit() {
  ctl.edit = null; gridHelper.visible = false; ghost.visible = false; editBar.hidden = true; $('#hud').classList.remove('editing');
  ctl.cam.phi = 1.0; ctl.cam.radius = 9.2; save(); checkAchToast();
}
function renderEditBar() {
  const E = ctl.edit; if (!E) return;
  let html;
  if (E.placing || E.moving) {
    const t = E.placing || (S.room.items.find(i => i.k === E.sel) || {}).t;
    html = `<div class="eb-hint">${FURN[t].icon} <b>${FURN[t].name}</b> — polga bosing</div><div class="eb-row"><button class="btn ghost small" data-e="rot">↻ Burish</button><button class="btn ghost small" data-e="cancel">Bekor</button></div>`;
  } else if (E.sel) {
    const it = S.room.items.find(i => i.k === E.sel);
    html = `<div class="eb-hint">${FURN[it.t].icon} <b>${FURN[it.t].name}</b></div><div class="eb-row"><button class="btn ghost small" data-e="rotsel">↻ Burish</button><button class="btn ghost small" data-e="move">✋ Ko‘chirish</button><button class="btn ghost small" data-e="store">📦 Olib qo‘yish</button><button class="btn gold small" data-e="desel">✓</button></div>`;
  } else {
    const inv = FURNITURE.filter(f => freeCount(f.id) > 0);
    html = `<div class="eb-hint">Jihozni tanlang yoki xonadagisiga bosing</div><div class="eb-items">${inv.length ? inv.map(f => `<button class="eb-item" data-place="${f.id}"><span>${f.icon}</span>${f.name}<i>${freeCount(f.id)}</i></button>`).join('') : '<small class="eb-empty">Omborda jihoz yo‘q — do‘kondan oling</small>'}</div><div class="eb-row"><button class="btn ghost small" data-e="shop">🛍️ Jihoz do‘koni</button><button class="btn gold small" data-e="done">Tayyor</button></div>`;
  }
  editBar.innerHTML = html;
  editBar.querySelectorAll('[data-place]').forEach(b => b.addEventListener('click', () => { SFX.click(); E.placing = b.dataset.place; E.rot = 0; E.sel = null; renderEditBar(); toast('Polga bosing — jihoz o‘sha joyga qo‘yiladi'); }));
  editBar.querySelectorAll('[data-e]').forEach(b => b.addEventListener('click', () => {
    SFX.click(); const a = b.dataset.e, it = S.room.items.find(i => i.k === E.sel);
    if (a === 'done') closeEdit();
    if (a === 'shop') { shopTab = 'home'; openShop(); }
    if (a === 'rot') { E.rot = (E.rot + 1) % 4; if (E.lastCell) showGhost(E.lastCell.x, E.lastCell.z); }
    if (a === 'cancel') { E.placing = null; E.moving = false; ghost.visible = false; renderEditBar(); }
    if (a === 'desel') { E.sel = null; ghost.visible = false; renderEditBar(); }
    if (a === 'rotsel' && it) { const r = (it.r + 1) % 4; if (canPlace(it.t, it.x, it.z, r, it.k)) { it.r = r; buildRoom(); SFX.place(); selectBox(it); save(); } else toast('Burish uchun joy yetmaydi'); }
    if (a === 'move' && it) { E.moving = true; E.rot = it.r; renderEditBar(); }
    if (a === 'store' && it) { S.room.items = S.room.items.filter(i => i !== it); E.sel = null; ghost.visible = false; buildRoom(); save(); SFX.pop(); renderEditBar(); }
  }));
}
function cellAt() {
  const h = ray.intersectObject(roomFloorHit)[0]; if (!h) return null;
  return { x: Math.floor(h.point.x + ROOM_W / 2), z: Math.floor(h.point.z + ROOM_D / 2) };
}
function showGhost(cx, cz) {
  const E = ctl.edit, t = E.placing || (S.room.items.find(i => i.k === E.sel) || {}).t; if (!t) return;
  const F = FURN[t], it = { t, x: cx, z: cz, r: E.rot }, [w, d] = itemSize(it);
  it.x = clamp(cx - Math.floor((w - 1) / 2), 0, ROOM_W - w); it.z = clamp(cz - Math.floor((d - 1) / 2), 0, ROOM_D - d);
  const ok = canPlace(t, it.x, it.z, E.rot, E.moving ? E.sel : null);
  ghost.visible = true; ghost.position.copy(cellToWorld(it.x, it.z, w, d)).setY(0.05); ghost.scale.set(w - 0.06, 0.1, d - 0.06);
  ghostMat.color.setHex(ok ? 0x9fd36b : 0xff7a5a);
  return { ...it, ok };
}
function selectBox(it) { const [w, d] = itemSize(it); ghost.visible = true; ghost.position.copy(cellToWorld(it.x, it.z, w, d)).setY(0.05); ghost.scale.set(w + 0.06, 0.1, d + 0.06); ghostMat.color.setHex(0xf0c46b); }
function editHover(x, y) { const E = ctl.edit; if (!E || !(E.placing || E.moving)) return; castFrom(x, y); const c = cellAt(); if (c) { E.lastCell = c; showGhost(c.x, c.z); } }
function editTap() {
  const E = ctl.edit;
  if (E.placing || E.moving) {
    const c = cellAt(); if (!c) return; E.lastCell = c; const g = showGhost(c.x, c.z);
    if (!g || !g.ok) { toast('Bu yerga sig‘maydi'); SFX.bad(); return; }
    if (E.placing) { S.room.items.push({ k: Date.now().toString(36) + Math.floor(Math.random() * 99), t: g.t, x: g.x, z: g.z, r: E.rot }); if (freeCount(g.t) <= 0) E.placing = null; }
    else { const it = S.room.items.find(i => i.k === E.sel); Object.assign(it, { x: g.x, z: g.z, r: E.rot }); E.moving = false; E.sel = null; }
    buildRoom(); SFX.place(); haptic(); save(); ghost.visible = false;
    const p = S.room.items[S.room.items.length - 1]; emit('✨', cellToWorld(g.x, g.z, ...itemSize(g)).setY(0.6), 3, { spread: 0.4 });
    renderEditBar(); return;
  }
  let hit = null; roomObjs.forEach(o => { const h = ray.intersectObject(o.g, true)[0]; if (h && (!hit || h.distance < hit.d)) hit = { d: h.distance, o }; });
  if (hit) { E.sel = hit.o.item.k; selectBox(hit.o.item); SFX.click(); } else { E.sel = null; ghost.visible = false; }
  renderEditBar();
}

/* ============================== MINI-GAME ARENA ============================== */
const arena = new THREE.Group(); arena.visible = false; scene.add(arena);
const LANES = [-1.6, 0, 1.6];
const trackTex = canvasTex(256, 256, (x, w, h) => {
  x.fillStyle = '#d9a870'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 200; i++) { x.fillStyle = `rgba(${120 + Math.random() * 60},${80 + Math.random() * 40},50,0.25)`; x.fillRect(Math.random() * w, Math.random() * h, 3, 3); }
  x.fillStyle = 'rgba(255,246,232,0.85)'; [w / 3, w * 2 / 3].forEach(lx => { x.fillRect(lx - 3, 0, 6, h * 0.55); });
  x.fillStyle = '#b5532f'; x.fillRect(0, 0, 8, h); x.fillRect(w - 8, 0, 8, h);
}, [1, 50]);
const trackStrip = mk(new THREE.PlaneGeometry(4.8, 200), new THREE.MeshStandardMaterial({ map: trackTex, roughness: 0.95 }), 0, 0.01, 0, arena, false);
trackStrip.rotation.x = -Math.PI / 2; trackStrip.receiveShadow = true;
const arenaGrass = mk(new THREE.PlaneGeometry(160, 240), M(0x95bd5e, { roughness: 0.95 }), 0, 0, 0, arena, false); arenaGrass.rotation.x = -Math.PI / 2; arenaGrass.receiveShadow = true;
const arenaTrees = []; for (let i = 0; i < 26; i++) { const t = tree((i % 2 ? 1 : -1) * rand(4.5, 9), -i * 6, rand(0.8, 1.2), arena); arenaTrees.push(t); }
const finishLine = (() => {
  const g = new THREE.Group(); arena.add(g); g.visible = false;
  const fl = canvasTex(128, 16, (x, w, h) => { for (let i = 0; i < 16; i++) for (let j = 0; j < 2; j++) { x.fillStyle = (i + j) % 2 ? '#1b0e0a' : '#fff6e8'; x.fillRect(i * 8, j * 8, 8, 8); } });
  const s = mk(new THREE.PlaneGeometry(6.6, 0.8), new THREE.MeshStandardMaterial({ map: fl }), 0, 0.02, 0, g, false); s.rotation.x = -Math.PI / 2;
  [-3.4, 3.4].forEach(x => { const p = mk(G.cyl, M(0xf4e2c4), x, 1.4, 0, g); p.scale.set(0.1, 2.8, 0.1); });
  const ban = mk(new RoundedBoxGeometry(7, 0.6, 0.1, 2, 0.05), M(0xb5532f), 0, 2.8, 0, g);
  return g;
})();
let arenaZ = 0;
function arenaFollow(z) {
  arenaZ = z; trackStrip.position.z = Math.round(z / 4) * 4 - 70; arenaGrass.position.z = z - 70;
  arenaTrees.forEach(t => { if (t.position.z > z + 12) t.position.z -= 26 * 6; });
}
function setArena(on, wide) {
  arena.visible = on; garden.visible = !on && ctl.where === 'garden'; interior.visible = !on && ctl.where === 'house';
  if (on) { skyDome.visible = true; sun.visible = true; clouds.forEach(c => c.visible = true); trackStrip.scale.x = wide ? 1.4 : 1; trackTex.repeat.x = wide ? 4 / 3 : 1; arenaTrees.forEach((t, i) => { t.position.x = (i % 2 ? 1 : -1) * rand(wide ? 5.5 : 4.5, 9); t.position.z = -i * 6 + 20; }); }
  else setWhere(ctl.where);
  [foodBowl, waterBowl].forEach(b => b.visible = true);
}
const mgObjs = [];
function mgClear() { mgObjs.forEach(o => arena.remove(o)); mgObjs.length = 0; }
const hurdleGeo = new RoundedBoxGeometry(1.3, 0.16, 0.22, 2, 0.06);
function makeHurdle(x, z, tall) {
  const g = new THREE.Group(); g.position.set(x, 0, z);
  const h = tall ? 0.85 : 0.6;
  mk(hurdleGeo, M(0xe2553b, { roughness: 0.5 }), 0, h, 0, g); mk(hurdleGeo, M(0xfff6e8), 0, h - 0.24, 0, g).scale.set(1, 0.7, 0.9);
  [-0.6, 0.6].forEach(px => { const p = mk(G.cyl, M(0xf4e2c4), px, h / 2, 0, g); p.scale.set(0.06, h, 0.06); });
  g.userData = { kind: 'hurdle', h: h + 0.05 }; arena.add(g); mgObjs.push(g); return g;
}
function makeLog(x, z) {
  const g = new THREE.Group(); g.position.set(x, 0, z);
  const l = mk(G.cyl, M(0x8a5a35, { roughness: 0.9 }), 0, 0.28, 0, g); l.scale.set(0.28, 1.3, 0.28); l.rotation.z = Math.PI / 2;
  [-0.65, 0.65].forEach(px => { const e = mk(G.cyl, M(0xd9b27c), px, 0.28, 0, g, false); e.scale.set(0.24, 0.02, 0.24); e.rotation.z = Math.PI / 2; });
  g.userData = { kind: 'hurdle', h: 0.62 }; arena.add(g); mgObjs.push(g); return g;
}
const coinGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.06, 24);
function makeCoin(x, z, y = 0.7) { const c = mk(coinGeo, new THREE.MeshPhysicalMaterial({ color: 0xf0c46b, metalness: 0.8, roughness: 0.25, emissive: 0x3a2400 }), x, y, z, arena, false); c.rotation.x = Math.PI / 2; c.userData = { kind: 'coin' }; mgObjs.push(c); return c; }

// --- umumiy boshlash/tugatish ---
function canPlayGame(minE = 15) {
  const p = pet();
  if (ctl.busy || ctl.mg) { toast('Biroz kuting'); return false; }
  if (ctl.edit) closeEdit();
  if (p.asleep) { toast('💤 Avval uyg‘oting'); return false; }
  if (p.stats.energy < minE) { toast(`😴 O‘yin uchun kuch yetmaydi (⚡ ${minE} kerak)`); emote(ctl.P, '💤'); return false; }
  ctl.mgSaved = { pos: ctl.pos.clone(), yaw: ctl.yaw };
  return true;
}
function mgBegin(game, hint, wide) {
  closeSheet(); ctl.busy = true; ctl.target = null; leaveSeat(); ctl.inTub = false;
  ctl.mg = game; setArena(true, wide); setState('idle');
  $('#hud').hidden = true; $('#mg-hud').hidden = false; $('#mg-hint').textContent = hint; $('#mg-hint').hidden = false;
  $('#mg-score').textContent = '0'; $('#mg-time').textContent = game.timeLabel || '';
  ball.visible = false; game.t0 = performance.now(); game.last = game.t0;
}
function mgFinish({ title, icon, rec, coins, xp, stats, again, extra = '', week = 0 }) {
  const p = pet(); mgClear(); finishLine.visible = false;
  (ctl.mg && ctl.mg.cleanup) && ctl.mg.cleanup();
  ctl.mg = null; ctl.cam.fixed = null; ctl.liftY = 0; ctl.run = false; setArena(false);
  if (ctl.mgSaved) { ctl.pos.copy(ctl.mgSaved.pos); ctl.yaw = ctl.yawTarget = ctl.mgSaved.yaw; }
  $('#mg-hud').hidden = true; $('#hud').hidden = false; ball.visible = true; ctl.busy = false;
  if (p.species === 'dragon') coins = Math.round(coins * 1.5);
  addStats(stats || { energy: -12, happy: 15, hunger: -6, thirst: -8, clean: -4 }); S.coins += coins; addXP(xp); weekPts(week); mission('game'); save();
  setState('happy'); setTimeout(() => setState('idle'), 1200); emote(ctl.P, rec ? '🏆' : '😊');
  SFX.level(); refreshHUD(); updateTasksDot(); cloudSoon();
  const c = showModal(`<div class="big">${rec ? '🏆' : icon}</div><h3>${title}${rec ? ' — yangi rekord!' : ''}</h3><p>${esc(p.name)} zo‘r o‘ynadi!${p.species === 'dragon' ? ' (Ajdarho bonusi +50%)' : ''}${extra}</p><div class="reward"><span>🪙 +${coins}</span><span>⭐ +${xp} XP</span>${week ? `<span>🏆 +${week}</span>` : ''}</div><button class="btn gold" id="again">Yana o‘ynash</button><button class="btn ghost" data-close>Yopish</button>`);
  c.querySelector('#again').addEventListener('click', () => { closeModal(); again(); });
}
function updateMG(now) { const g = ctl.mg; if (!g) return; const dt = Math.min((now - g.last) / 1000, 0.1); g.last = now; g.update(dt, now); }
// Real vaqt taymeri (performance.now) — FPS past bo'lsa ham to'g'ri ishlaydi
const remain = (g, sec, now) => Math.max(0, sec - (now - g.t0) / 1000);

/* ---------- 1) TO'P USHLASH ---------- */
const mgGeoStar = new THREE.OctahedronGeometry(0.28);
function startCatch() {
  if (!canPlayGame(15)) return;
  const g = {
    type: 'catch', score: 0, spawnT: 0.6, tx: 0, timeLabel: '30', walking: false, run: true,
    move(x) { const r = canvas.getBoundingClientRect(); g.tx = clamp(((x - r.left) / r.width - 0.5) * 9, -3.8, 3.8); },
    down(x) { g.move(x); },
    key(k) { if (k === 'ArrowLeft') g.tx = clamp(g.tx - 1.2, -3.8, 3.8); if (k === 'ArrowRight') g.tx = clamp(g.tx + 1.2, -3.8, 3.8); },
    update(dt, now) {
      const left = remain(g, 30, now); $('#mg-time').textContent = '⏱ ' + Math.ceil(left);
      const dx = g.tx - ctl.pos.x; ctl.pos.x += clamp(dx, -9 * dt, 9 * dt); ctl.pos.z = 0; ctl.target = null;
      g.walking = Math.abs(dx) > 0.05; g.phaseSpeed = g.walking ? 14 : 0; ctl.yawTarget = g.walking ? (dx > 0 ? 0.7 : -0.7) : 0;
      const prog = 1 - left / 30; g.spawnT -= dt;
      if (g.spawnT <= 0 && left > 0.6) {
        g.spawnT = lerp(0.75, 0.36, prog);
        const r = Math.random(), type = r < 0.14 ? 'star' : r < 0.3 ? 'rock' : 'ball'; let o;
        if (type === 'star') o = mk(mgGeoStar, new THREE.MeshPhysicalMaterial({ color: 0xf6d27e, emissive: 0x5a3a00, metalness: 0.5, roughness: 0.2 }), 0, 0, 0, arena);
        else if (type === 'rock') { o = mk(G.ico, M(0x7a6d62), 0, 0, 0, arena); o.scale.setScalar(0.3); }
        else { o = mk(G.sph, GLOSS(pick([0xe2553b, 0x3f86c6, 0x5fbf6a, 0xf0a030])), 0, 0, 0, arena); o.scale.setScalar(0.26); }
        o.position.set(rand(-3.6, 3.6), 8, 0); o.userData = { type, v: lerp(3.6, 7, prog) * rand(0.9, 1.15) }; mgObjs.push(o);
      }
      const hx = ctl.pos.x, top = 1.5 * ctl.P.g.scale.y;
      for (let i = mgObjs.length - 1; i >= 0; i--) {
        const o = mgObjs[i]; o.position.y -= o.userData.v * dt; o.rotation.x += dt * 3; o.rotation.y += dt * 2;
        if (o.position.y < top && o.position.y > 0.3 && Math.abs(o.position.x - hx) < 0.8) {
          const t = o.userData.type;
          if (t === 'rock') { g.score = Math.max(0, g.score - 2); SFX.bad(); haptic('heavy'); setState('shake'); setTimeout(() => ctl.mg && setState('idle'), 500); emit('💥', o.position, 1, { size: 0.6 }); }
          else { g.score += t === 'star' ? 3 : 1; t === 'star' ? SFX.coin() : SFX.pop(); haptic(); emit(t === 'star' ? '⭐' : '✨', o.position, 1, { size: 0.45 }); if (t === 'star') { setState('hop'); setTimeout(() => ctl.mg && setState('idle'), 500); } }
          $('#mg-score').textContent = g.score; arena.remove(o); mgObjs.splice(i, 1); continue;
        }
        if (o.position.y < -0.5) { arena.remove(o); mgObjs.splice(i, 1); }
      }
      ctl.cam.fixed = { pos: new THREE.Vector3(0, 3.6, 9.5), look: new THREE.Vector3(0, 2.2, 0) };
      if (left <= 0 && !mgObjs.length) {
        const sc = g.score, rec = sc > S.best.catch; if (rec) S.best.catch = sc;
        mgFinish({ title: sc + ' ochko', icon: '🎯', rec, coins: sc, xp: sc * 2, week: sc * 2, again: startCatch });
      }
    },
  };
  ctl.pos.set(0, 0, 0); ctl.yaw = ctl.yawTarget = 0; arenaFollow(0);
  camera.position.set(0, 3.6, 9.5);
  mgBegin(g, 'Barmog‘ingizni suring — to‘plarni ushlang! ⭐ = 3 ochko, 🪨 dan qoching', true);
}

/* ---------- 2) YUGURISH (3 yo'lak, to'siqlar, tangalar) ---------- */
function makeRunner(kind) {
  // kind: 'run' (3 yo'lak) | 'jump' (1 yo'lak, faqat sakrash)
  const isRun = kind === 'run';
  const g = {
    type: kind, lane: 1, x: 0, y: 0, vy: 0, z: 0, speed: isRun ? 8.5 : 8, dist: 0, coins: 0, cleared: 0, lives: isRun ? 3 : 1, inv: 0,
    nextZ: -18, over: false, walking: true, run: true, phaseSpeed: 0, sw: null, timeLabel: isRun ? '❤️❤️❤️' : '',
    jump() { if (g.y <= 0.001 && !g.over) { g.vy = 10.5; SFX.jump(); haptic(); } },
    shift(d) { if (!isRun || g.over) return; const n = clamp(g.lane + d, 0, 2); if (n !== g.lane) { g.lane = n; SFX.click(); } },
    down(x, y) { g.sw = { x, y, t: performance.now() }; },
    up(x, y) {
      if (!g.sw) return; const dx = x - g.sw.x, dy = y - g.sw.y; g.sw = null;
      if (isRun && Math.abs(dx) > 30 && Math.abs(dx) > Math.abs(dy)) g.shift(dx > 0 ? 1 : -1); else g.jump();
    },
    key(k) { if (k === 'ArrowLeft' || k === 'a') g.shift(-1); else if (k === 'ArrowRight' || k === 'd') g.shift(1); else if (k === 'ArrowUp' || k === ' ' || k === 'w') g.jump(); },
    spawn() {
      while (g.nextZ > g.z - 70) {
        const z = g.nextZ;
        if (isRun) {
          const r = Math.random(), lanes = [0, 1, 2].sort(() => Math.random() - 0.5);
          const nBlock = r < 0.55 ? 1 : 2;
          for (let i = 0; i < nBlock; i++) (Math.random() < 0.5 ? makeHurdle : makeLog)(LANES[lanes[i]], z);
          const free = lanes[2]; for (let i = 0; i < 4; i++) makeCoin(LANES[free], z + 2 + i * 1.6);
          if (Math.random() < 0.4) makeCoin(LANES[lanes[0]], z, 1.9);
          g.nextZ -= rand(10, 15) + g.speed * 0.4;
        } else {
          (Math.random() < 0.55 ? makeHurdle : makeLog)(0, z);
          if (Math.random() < 0.35) makeCoin(0, z, 2.0);
          g.nextZ -= rand(7.5, 13) + g.speed * 0.35 - Math.min(g.cleared * 0.08, 3);
        }
      }
    },
    update(dt) {
      if (g.over) return;
      g.speed = Math.min(g.speed + dt * (isRun ? 0.22 : 0.18), isRun ? 19 : 16);
      g.z -= g.speed * dt; g.dist += g.speed * dt;
      g.vy -= 30 * dt; g.y = Math.max(0, g.y + g.vy * dt); if (g.y === 0) g.vy = 0;
      g.x = lerp(g.x, LANES[isRun ? g.lane : 1], 1 - Math.exp(-dt * 14));
      ctl.pos.set(g.x, 0, g.z); ctl.liftY = g.y; ctl.target = null; ctl.yawTarget = Math.PI + (g.x - LANES[isRun ? g.lane : 1]) * 0.4; ctl.yaw = ctl.yawTarget;
      g.phaseSpeed = g.y > 0 ? 0 : g.speed * 1.6; g.pose = g.y > 0 ? { fold: 0.45, rootRX: -0.2 } : null;
      g.inv = Math.max(0, g.inv - dt);
      if (ctl.P) ctl.P.g.visible = g.inv > 0 ? Math.floor(g.inv * 12) % 2 === 0 : true;
      arenaFollow(g.z); g.spawn();
      for (let i = mgObjs.length - 1; i >= 0; i--) {
        const o = mgObjs[i], u = o.userData, dz = o.position.z - g.z;
        if (u.kind === 'coin') o.rotation.z += dt * 4;
        if (dz > 6) { arena.remove(o); mgObjs.splice(i, 1); continue; }
        if (Math.abs(dz) < 0.45 && Math.abs(o.position.x - g.x) < 0.7) {
          if (u.kind === 'coin') { if (Math.abs((o.position.y - 0.7) - g.y) < 0.9) { g.coins++; SFX.coin(); emit('✨', o.position, 1, { size: 0.35 }); arena.remove(o); mgObjs.splice(i, 1); } }
          else if (!u.hit && g.y < u.h && g.inv <= 0) {
            u.hit = true; g.lives--; SFX.hit(); haptic('heavy'); emit('💥', o.position.clone().setY(0.8), 1, { size: 0.7 }); o.rotation.x = -1.2;
            if (isRun) $('#mg-time').textContent = g.lives > 0 ? '❤️'.repeat(g.lives) : '💔';
            if (g.lives <= 0) { g.end(); return; }
            g.inv = 1.4; g.speed = Math.max(8, g.speed * 0.8);
          } else if (!u.passed && !u.hit && u.kind === 'hurdle' && dz > 0.3) { u.passed = true; }
        }
        if (u.kind === 'hurdle' && !u.passed && !u.hit && dz > 0.5 && Math.abs(o.position.x - g.x) < 0.7) { u.passed = true; g.cleared++; if (!isRun) { SFX.pop(); emit('⭐', o.position.clone().setY(1.2), 1, { size: 0.35 }); } }
      }
      const score = isRun ? Math.floor(g.dist) + g.coins * 5 : g.cleared;
      $('#mg-score').textContent = isRun ? score + ' m' : score + ' 🦘';
      if (isRun) ctl.cam.fixed = { pos: new THREE.Vector3(g.x * 0.6, 3.1 + g.y * 0.3, g.z + 5.6), look: new THREE.Vector3(g.x * 0.4, 1.0, g.z - 6), k: 10 };
      else ctl.cam.fixed = { pos: new THREE.Vector3(6.8, 2.2, g.z - 2.2), look: new THREE.Vector3(0, 1.0, g.z - 3.2), k: 12 };
    },
    end() {
      g.over = true; g.walking = false; g.phaseSpeed = 0; setState('hit'); if (ctl.P) ctl.P.g.visible = true;
      setTimeout(() => {
        if (isRun) {
          const sc = Math.floor(g.dist) + g.coins * 5, rec = sc > (S.best.run || 0); if (rec) S.best.run = sc;
          mgFinish({ title: sc + ' ochko', icon: '🏃', rec, coins: Math.round(sc / 12) + g.coins, xp: 10 + Math.round(sc / 10), week: Math.round(sc / 5), again: startRun, extra: `<br>Masofa: ${Math.floor(g.dist)} m · Tanga: ${g.coins}` });
        } else {
          const sc = g.cleared, rec = sc > (S.best.jump || 0); if (rec) S.best.jump = sc;
          mgFinish({ title: sc + ' ta to‘siq', icon: '🦘', rec, coins: sc * 2 + g.coins * 3, xp: 8 + sc * 2, week: sc * 4, again: startJump });
        }
      }, 900);
    },
  };
  return g;
}
function startRun() {
  if (!canPlayGame(15)) return; const g = makeRunner('run');
  ctl.pos.set(0, 0, 0); ctl.yaw = ctl.yawTarget = Math.PI; arenaFollow(0); camera.position.set(0, 3.1, 5.6);
  mgBegin(g, 'Chapga/o‘ngga suring — yo‘lak almashtirish. Bosing yoki tepaga suring — sakrash!');
  setTimeout(() => { if (ctl.mg === g) $('#mg-hint').hidden = true; }, 4000);
}
function startJump() {
  if (!canPlayGame(15)) return; const g = makeRunner('jump');
  ctl.pos.set(0, 0, 0); ctl.yaw = ctl.yawTarget = Math.PI; arenaFollow(0); camera.position.set(6.8, 2.2, -2.2);
  mgBegin(g, 'Ekranga bosing — to‘siqdan sakrab o‘ting! Bitta urilish — o‘yin tugaydi.');
  setTimeout(() => { if (ctl.mg === g) $('#mg-hint').hidden = true; }, 3500);
}

/* ---------- 3) POYGA (3 raqib, tez-tez bosish) ---------- */
const RACE_LEN = 110;
function startRace() {
  if (!canPlayGame(15)) return; const p = pet();
  const lanesX = [-2.4, -0.8, 0.8, 2.4];
  const others = SPECIES_ORDER.filter(s => s !== p.species).sort(() => Math.random() - 0.5).slice(0, 3);
  const rivalNames = { cat: 'Momiq', dog: 'Bobik', rabbit: 'Paxta', hamster: 'Pufak', panda: 'Bambuk', fox: 'Olov', dragon: 'Ajdar', unicorn: 'Kamalak' };
  const rivals = others.map((sp, i) => {
    const P = buildPet(sp); const lvl = clamp(p.level + Math.round(rand(-2, 2)), 1, 15); P.head.scale.setScalar(stageOf(lvl).head); P.g.scale.setScalar(stageOf(lvl).scale * PET_K);
    P.g.position.set(lanesX[i + 1], 0, 0); P.g.rotation.y = Math.PI; arena.add(P.g);
    return { P, sp, name: rivalNames[sp], z: 0, v: 0, top: rand(9.6, 11.4), done: 0 };
  });
  const g = {
    type: 'race', z: 0, v: 0, taps: 0, start: 0, finished: 0, order: [], walking: true, run: true, phaseSpeed: 0, timeLabel: '',
    tap() { if (!g.started || g.done) return; g.v = Math.min(g.v + 1.25, 13.5); g.taps++; if (g.taps % 4 === 0) SFX.pop(); },
    down() { g.tap(); }, key(k) { if (k === ' ' || k === 'ArrowUp' || k === 'Enter') g.tap(); },
    cleanup() { rivals.forEach(r => { arena.remove(r.P.g); if (r.P.bubble) scene.remove(r.P.bubble); }); },
    update(dt, now) {
      const el = (now - g.t0) / 1000;
      if (!g.started) {
        const c = 3 - Math.floor(el); $('#mg-score').textContent = c > 0 ? c : 'START!';
        if (c !== g.lastC) { g.lastC = c; c > 0 ? tone(660, 0.15, 'triangle', 0.12) : SFX.go(); }
        if (el >= 3) { g.started = true; g.tStart = now; $('#mg-hint').textContent = 'Tez-tez bosing! 👆👆👆'; }
      } else if (!g.done) {
        g.v = Math.max(0, g.v - dt * 2.6);
        g.z -= g.v * dt;
        rivals.forEach(r => {
          if (r.done) { r.v = Math.max(0, r.v - dt * 6); r.z -= r.v * dt; return; }
          const lead = (-g.z) - (-r.z); const tgt = r.top + clamp(lead * 0.06, -1.2, 1.4) + Math.sin(now / 700 + r.top) * 0.6;
          r.v = lerp(r.v, tgt, 1 - Math.exp(-dt * 1.4)); r.z -= r.v * dt;
          if (-r.z >= RACE_LEN) { r.done = 1; g.order.push(r.name); }
        });
        if (-g.z >= RACE_LEN) { g.done = true; g.place = g.order.length + 1; g.order.push('SIZ'); setTimeout(() => g.end(), 1600); SFX.whistle(); }
        const ahead = rivals.filter(r => -r.z > -g.z).length + 1;
        $('#mg-score').textContent = `${ahead}-o‘rin`; $('#mg-time').textContent = Math.max(0, Math.ceil(RACE_LEN + g.z)) + ' m';
      } else { g.v = Math.max(0, g.v - dt * 6); g.z -= g.v * dt; rivals.forEach(r => { r.v = Math.max(0, r.v - dt * 4); r.z -= r.v * dt; }); }
      ctl.pos.set(lanesX[0], 0, g.z); ctl.yaw = ctl.yawTarget = Math.PI; ctl.target = null;
      g.phaseSpeed = g.v * 1.7; g.walking = g.v > 0.3;
      rivals.forEach(r => { r.P.g.position.z = r.z; r.P.R.walk = r.v > 0.3; r.P.R.run = true; r.P.R.phase += dt * r.v * 1.7; setExpr(r.P, r.v > 0.3 ? 'happy' : 'neutral'); rigApply(r.P, dt, now / 1000); });
      const mid = Math.min(g.z, ...rivals.map(r => r.z)) * 0.3 + g.z * 0.7;
      arenaFollow(mid);
      ctl.cam.fixed = { pos: new THREE.Vector3(5.5, 3.4, g.z + 6.5), look: new THREE.Vector3(0, 0.9, g.z - 4), k: 8 };
    },
    end() {
      const place = g.place, prizes = [40, 25, 15, 8], rec = place === 1;
      if (rec) S.best.raceWins = (S.best.raceWins || 0) + 1;
      mgFinish({ title: `${place}-o‘rin`, icon: ['🥇', '🥈', '🥉', '🏁'][place - 1], rec: false, coins: prizes[place - 1], xp: [30, 20, 14, 10][place - 1], week: [40, 25, 15, 8][place - 1], again: startRace, extra: `<br>Natija: ${g.order.map((n, i) => `${i + 1}. ${esc(n === 'SIZ' ? p.name : n)}`).join(' · ')}<br>G‘alabalar: ${S.best.raceWins || 0}` });
    },
  };
  finishLine.visible = true; finishLine.position.set(0, 0, -RACE_LEN); trackStrip.scale.x = 1.4;
  ctl.pos.set(lanesX[0], 0, 0); ctl.yaw = ctl.yawTarget = Math.PI; arenaFollow(0); camera.position.set(5.5, 3.4, 6.5);
  mgBegin(g, 'Tayyorlaning…', true);
  finishLine.visible = true;
}

/* ---------- 4) XOTIRA (karta) ---------- */
function startMemory() {
  const p = pet();
  if (p.asleep) { toast('💤 Avval uyg‘oting'); return; }
  if (p.stats.energy < 10) { toast('😴 Kuch yetmaydi'); return; }
  closeSheet();
  const icons = ['🍖', '🦴', '🧶', '🎾', '🥕', '🐟'];
  const deck = [...icons, ...icons].sort(() => Math.random() - 0.5);
  let open = [], moves = 0, done = 0, lock = false;
  const c = showModal(`<h3 style="margin-top:0">🧠 Xotira</h3><div class="mem-info"><span id="mem-moves">Yurish: 0</span><span>Rekord: ${S.best.memory || '—'}</span></div><div class="mem">${deck.map((e, i) => `<button data-i="${i}"><span>${e}</span></button>`).join('')}</div><button class="btn ghost" data-close>Chiqish</button>`);
  c.querySelectorAll('.mem button').forEach(b => { b.querySelector('span').style.visibility = 'hidden'; });
  c.querySelectorAll('.mem button').forEach(b => b.addEventListener('click', () => {
    if (lock || b.classList.contains('open') || b.classList.contains('done')) return;
    b.classList.add('open'); b.querySelector('span').style.visibility = 'visible'; SFX.click(); open.push(b);
    if (open.length === 2) {
      moves++; c.querySelector('#mem-moves').textContent = 'Yurish: ' + moves;
      const [a, d] = open;
      if (deck[a.dataset.i] === deck[d.dataset.i]) {
        a.classList.add('done'); d.classList.add('done'); open = []; done++; SFX.pop(); haptic();
        if (done === icons.length) setTimeout(() => {
          let coins = Math.max(10, 40 - Math.max(0, moves - 6) * 2); const rec = !S.best.memory || moves < S.best.memory; if (rec) S.best.memory = moves;
          if (p.species === 'dragon') coins = Math.round(coins * 1.5);
          S.coins += coins; addStats({ happy: 10, energy: -5 }); addXP(20); weekPts(Math.max(5, 30 - moves)); mission('game'); save(); refreshHUD(); updateTasksDot(); SFX.level(); cloudSoon();
          const m = showModal(`<div class="big">${rec ? '🏆' : '🧠'}</div><h3>${moves} yurishda!</h3><p>${rec ? 'Yangi rekord!' : 'Ajoyib xotira!'}</p><div class="reward"><span>🪙 +${coins}</span><span>⭐ +20 XP</span></div><button class="btn gold" id="mem-again">Yana</button><button class="btn ghost" data-close>Yopish</button>`);
          m.querySelector('#mem-again').addEventListener('click', () => { closeModal(); startMemory(); });
        }, 500);
      } else { lock = true; setTimeout(() => { [a, d].forEach(x => { x.classList.remove('open'); x.querySelector('span').style.visibility = 'hidden'; }); open = []; lock = false; }, 750); }
    }
  }));
}

/* ============================== UI ============================== */
let toastTimer;
function toast(msg) { const el = $('#toast'); el.innerHTML = msg; el.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), 2300); }
const modalQ = [];
function closeModal() { $('#modal').hidden = true; const n = modalQ.shift(); if (n) setTimeout(n, 250); }
function whenModalFree(fn) { if ($('#modal').hidden) fn(); else modalQ.push(fn); }
function showModal(html) {
  const m = $('#modal'), c = $('#modal-card'); c.innerHTML = html; m.hidden = false;
  c.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', () => { SFX.click(); closeModal(); }));
  return c;
}
const ACTIONS = [
  ['feed', 'a-feed', 'Ovqat<br>berish', () => doFeed()], ['drink', 'a-drink', 'Suv<br>berish', () => doDrink()], ['play', 'a-play', 'O‘ynash', () => doPlay()],
  ['bath', 'a-bath', 'Yuvish', () => doBath()], ['sleep', 'a-sleep', 'Uxlash', () => doSleep()],
];
const STATS4 = [['hunger', 'st-hunger', 'To‘qlik', '#62d33f'], ['thirst', 'st-thirst', 'Suv', '#47b2ff'], ['happy', 'st-happy', 'Kayfiyat', '#ffc72e'], ['energy', 'st-energy', 'Kuch', '#b266ff']];
const fmtNum = n => String(Math.floor(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
function setNav(id) { document.querySelectorAll('.tabs [data-tab]').forEach(b => b.classList.toggle('on', b.dataset.tab === id)); }
function openMenu() {
  const body = openSheet('Menyu', `
    <button class="row mrow" data-m="pets"><span class="ico">🐾</span><div class="grow"><strong>Hayvonlarim</strong><small>${S.pets.length} ta · yangi do‘st asrab olish</small></div><b>›</b></button>
    <button class="row mrow" data-m="stats"><span class="ico">📊</span><div class="grow"><strong>Ko‘rsatkichlar</strong><small>To‘qlik, suv, tozalik, sog‘liq…</small></div><b>›</b></button>
    <button class="row mrow" data-m="train"><span class="ico">🏅</span><div class="grow"><strong>Mashq qilish</strong><small>Yangi hunarlar o‘rgating</small></div><b>›</b></button>
    <button class="row mrow" data-m="walk"><span class="ico">🦮</span><div class="grow"><strong>Sayrga chiqish</strong><small>Bog‘ bo‘ylab aylanish</small></div><b>›</b></button>
    <button class="row mrow" data-m="sound"><span class="ico">${S.muted ? '🔇' : '🔊'}</span><div class="grow"><strong>Ovoz</strong><small>${S.muted ? 'O‘chirilgan' : 'Yoqilgan'}</small></div><b>${S.muted ? 'Yoqish' : 'O‘chirish'}</b></button>
    <button class="row mrow" data-m="home"><span class="ico">🏠</span><div class="grow"><strong>Olam bosh sahifa</strong><small>O‘yin saqlanadi</small></div><b>›</b></button>`);
  body.querySelectorAll('[data-m]').forEach(b => b.addEventListener('click', () => { ac(); SFX.click(); const m = b.dataset.m;
    if (m === 'pets') openPets(); else if (m === 'stats') openStats(); else if (m === 'train') openTricks(); else if (m === 'walk') { closeSheet(); doWalk(); }
    else if (m === 'sound') { S.muted = !S.muted; save(); openMenu(); } else if (m === 'home') goHome(); }));
}
function openStats() {
  const p = pet(); const body = openSheet(`${esc(p.name)} · ko‘rsatkichlar`, STATS.map(([k, ic, nm]) => { const v = Math.round(p.stats[k]); return `<div class="row"><span class="ico">${ic}</span><div class="grow"><strong>${nm} · ${v}%</strong><div class="prog"><span style="width:${v}%;background:${v < 25 ? '#ff6a4a' : v < 55 ? '#f0c46b' : '#7ed957'}"></span></div></div></div>`; }).join('') +
    muted('Siz yo‘qligingizda ham hayvon yashaydi, lekin juda och yoki kasal bo‘lib qolmaydi. Oddiy ovqat va suv doim bepul.'));
  return body;
}
function openRename() {
  const p = pet(); const c = showModal(`<div class="big">✏️</div><h3>Yangi ism</h3><label class="field"><span>Ism</span><input id="rn-in" maxlength="16" autocomplete="off" value="${esc(p.name)}"></label><button class="btn gold" id="rn-ok">Saqlash</button><button class="btn ghost" data-close>Bekor qilish</button>`);
  const inp = c.querySelector('#rn-in'); setTimeout(() => inp.focus(), 50);
  const ok = () => { const n = (inp.value || '').replace(/[<>]/g, '').trim().slice(0, 16); if (!n) return; p.name = n; save(); refreshHUD(); closeModal(); toast(`✏️ Endi uning ismi — ${esc(n)}`); cloudSoon(); };
  c.querySelector('#rn-ok').addEventListener('click', ok); inp.addEventListener('keydown', e => { if (e.key === 'Enter') ok(); });
}
function msToMidnight() { const n = new Date(), m = new Date(n); m.setHours(24, 0, 0, 0); return m - n; }
function hms(ms) { const s = Math.max(0, Math.floor(ms / 1000)); return [s / 3600, (s % 3600) / 60, s % 60].map(v => String(Math.floor(v)).padStart(2, '0')).join(':'); }
function bonusClick() {
  if (S.daily.last !== todayStr()) { maybeDailyPopup(); return; }
  toast(`🎁 Keyingi bonus ${hms(msToMidnight())} dan keyin · ketma-ket ${S.daily.streak} kun`);
}
function buildHUD() {
  $('#stats').innerHTML = STATS4.map(([k, img, nm, col]) => `<span class="st4" id="st-${k}" title="${nm}"><img src="./ui/${img}.webp" alt=""><b>0%</b><i><span style="background:${col}"></span></i></span>`).join('');
  $('#actions').innerHTML = ACTIONS.map(([id, img, nm]) => `<button class="act" data-act="${id}"><img src="./ui/${img}.webp" alt=""><span>${nm}</span></button>`).join('');
  $('#actions').querySelectorAll('[data-act]').forEach(b => b.addEventListener('click', () => { ac(); SFX.click(); const a = ACTIONS.find(x => x[0] === b.dataset.act); a && a[3](); }));
  const TABS = { games: openGames, tasks: openTasks, shop: openShop, friends: () => { socialTab = 'friends'; openSocial(); }, board: () => { socialTab = 'board'; openSocial(); }, menu: openMenu, home: () => { closeSheet(); if (ctl.where === 'house' && !ctl.busy && !ctl.edit) toggleHouse(); } };
  document.querySelectorAll('#hud [data-tab]').forEach(b => b.addEventListener('click', () => { ac(); SFX.click(); const id = b.dataset.tab; TABS[id](); if (b.closest('.tabs') && id !== 'home') setNav(id); }));
  $('#btn-back').addEventListener('click', goHome);
  $('#btn-coins').addEventListener('click', () => { ac(); SFX.click(); openTasks(); toast('🪙 Tanga: vazifalar, kunlik bonus va mini-o‘yinlar'); });
  $('#pet-card').addEventListener('click', e => { ac(); SFX.click(); if (e.target.closest('#btn-rename')) openRename(); else openPets(); });
  $('#stats').addEventListener('click', () => { ac(); SFX.click(); openStats(); });
  $('#warn-chip').addEventListener('click', () => { ac(); SFX.click(); openStats(); });
  $('#btn-bonus').addEventListener('click', () => { ac(); SFX.click(); bonusClick(); });
  $('#btn-house').addEventListener('click', () => { ac(); SFX.click(); toggleHouse(); });
  $('#btn-edit').addEventListener('click', () => { ac(); SFX.click(); openEdit(); });
  $('#sheet-close').addEventListener('click', closeSheet);
  $('#sheet').addEventListener('click', e => { if (e.target.id === 'sheet') closeSheet(); });
  $('#mg-quit').addEventListener('click', () => { const g = ctl.mg; if (!g) return; if (g.end && !g.over && g.type !== 'catch' && g.type !== 'race') g.end(); else { mgClear(); g.cleanup && g.cleanup(); ctl.mg = null; ctl.cam.fixed = null; ctl.liftY = 0; setArena(false); if (ctl.mgSaved) ctl.pos.copy(ctl.mgSaved.pos); $('#mg-hud').hidden = true; $('#hud').hidden = false; ctl.busy = false; setState('idle'); if (ctl.P) ctl.P.g.visible = true; } });
}
let portraitKey = '', portraitDue = 0, portraitAt = 0;
const portraitCam = new THREE.PerspectiveCamera(28, 1, 0.05, 60);
function renderPortrait() {
  const cv = $('#pet-portrait'); if (!cv || !ctl.P) return;
  try {
    const P = ctl.P, hp = new THREE.Vector3(); P.head.getWorldPosition(hp);
    const r = P.hs * P.g.scale.x * P.head.scale.x, yaw = P.g.rotation.y;
    const dir = new THREE.Vector3(Math.sin(yaw), 0.16, Math.cos(yaw)).normalize();
    portraitCam.position.copy(hp).addScaledVector(dir, r * 6.4); portraitCam.lookAt(hp.x, hp.y - r * 0.12, hp.z);
    const pr = renderer.getPixelRatio(), css = 96, sz = Math.round(css * pr), bh = renderer.domElement.height;
    const hidden = []; if (P.bubble) { hidden.push(P.bubble); P.bubble.visible = false; }
    renderer.setScissorTest(true); renderer.setViewport(0, 0, css, css); renderer.setScissor(0, 0, css, css);
    renderer.render(scene, portraitCam);
    cv.getContext('2d').drawImage(renderer.domElement, 0, bh - sz, sz, sz, 0, 0, cv.width, cv.height);
    renderer.setScissorTest(false); const v = renderer.getSize(new THREE.Vector2()); renderer.setViewport(0, 0, v.x, v.y);
    hidden.forEach(o => o.visible = true);
    renderer.render(scene, camera);
    cv.classList.add('on'); portraitAt = performance.now();
  } catch (e) { console.warn('portrait', e); }
}
// Gap pufakchasi — hayvon boshida
const HAPPY_LINES = ['Menga mehr bering! ❤️', 'Sizni sog‘indim! 🥰', 'O‘ynaymizmi? 🎾', 'Siz eng yaxshi do‘stsiz! 💛', 'Meni silang! 🤗', 'Bugun ajoyib kun! ☀️'];
function needLine(p) {
  const s = p.stats; if (p.asleep) return 'Zzz… 💤';
  if (s.hunger < 35) return 'Qornim och! 🍖'; if (s.thirst < 35) return 'Suv bering! 💧'; if (s.clean < 30) return 'Meni yuvintiring! 🛁';
  if (s.energy < 22) return 'Uyqum keldi… 😴'; if (s.happy < 35) return 'Men bilan o‘ynang! 🎾'; if (s.health < 45) return 'Mazam yo‘q… 🤒'; return null;
}
const bub = { on: false, t: 2.5, last: 0 }; const _bv = new THREE.Vector3();
function updateSpeech(t) {
  const el = $('#bubble'); if (!el) return; const dt = Math.min(0.5, t - (bub.last || t)); bub.last = t;
  const p = pet(); const can = p && ctl.P && !$('#hud').hidden && !ctl.mg && !ctl.edit && $('#sheet').hidden && $('#modal').hidden && !adopting;
  if (!can) { el.classList.remove('show'); bub.on = false; return; }
  bub.t -= dt;
  if (bub.t <= 0) {
    bub.on = !bub.on; bub.t = bub.on ? 5 : rand(6, 11);
    if (bub.on) el.textContent = needLine(p) || (ctl.isNight && Math.random() < 0.3 ? 'Yulduzlar chiroyli! ✨' : pick(HAPPY_LINES));
  }
  ctl.P.head.getWorldPosition(_bv); _bv.y += ctl.P.hs * ctl.P.g.scale.x * ctl.P.head.scale.x * 1.25; _bv.project(camera);
  const x = (_bv.x + 1) / 2 * innerWidth, y = (1 - _bv.y) / 2 * innerHeight, vis = bub.on && _bv.z < 1 && y > 150 && y < innerHeight - 200;
  el.classList.toggle('show', vis);
  if (vis) el.style.transform = `translate(${Math.round(clamp(x + 24, 90, innerWidth - 90))}px, ${Math.round(y)}px) translate(-50%, -100%)`;
}
function refreshHUD() {
  const p = pet(); if (!p) return; const st = stageOf(p.level);
  $('#pet-emoji').textContent = SPECIES[p.species].emoji;
  $('#stage-ico').textContent = st.icon;
  $('#pet-name').textContent = p.name;
  $('#pet-level').innerHTML = `Lv. ${p.level} <span>· ${st.name}${p.asleep ? ' · 💤' : ''}</span>`;
  const need = xpNeed(p.level); $('#xp-fill').style.width = (p.xp / need * 100) + '%'; $('#xp-text').textContent = `${Math.floor(p.xp)} / ${need}`;
  $('#coins').textContent = fmtNum(S.coins);
  if (!DEBUG_FPS) $('#world-chip').textContent = ctl.where === 'house' ? '🏠 ' + (ctl.worldIcon || '').split(' ')[1] : ctl.worldIcon;
  STATS4.forEach(([k, , , col]) => {
    const v = Math.round(p.stats[k]), el = $('#st-' + k); if (!el) return;
    el.querySelector('b').textContent = v + '%'; const bar = el.querySelector('span'); bar.style.width = v + '%'; bar.style.background = v < 20 ? '#ff5a3c' : col;
    el.classList.toggle('low', v < 20);
  });
  const w = [['clean', '🫧', 'Tozalik', 30], ['health', '❤️', 'Sog‘liq', 45]].find(([k, , , lim]) => p.stats[k] < lim), wc = $('#warn-chip');
  wc.hidden = !w; if (w) wc.textContent = `${w[1]} ${w[2]} ${Math.round(p.stats[w[0]])}%`;
  const sl = document.querySelector('[data-act="sleep"]'); if (sl && sl.dataset.on !== String(p.asleep)) { sl.dataset.on = String(p.asleep); sl.classList.toggle('on', p.asleep); sl.querySelector('span').textContent = p.asleep ? 'Uyg‘otish' : 'Uxlash'; }
  const ready = S.daily.last !== todayStr(), bc = $('#btn-bonus'); bc.classList.toggle('ready', ready);
  $('#bonus-time').textContent = ready ? '🎁 Olish!' : '⏱ ' + hms(msToMidnight());
  updateTasksDot();
  const key = p.id + p.species + st.name + p.acc + ctl.where;
  if (key !== portraitKey) { portraitKey = key; portraitDue = performance.now() + 1200; }
  else if (!portraitDue && performance.now() - portraitAt > 45000) portraitDue = performance.now() + 100;
}
function openSheet(title, html) { $('#sheet-title').textContent = title; $('#sheet-body').innerHTML = html; $('#sheet').hidden = false; $('#sheet-body').scrollTop = 0; return $('#sheet-body'); }
function closeSheet() { $('#sheet').hidden = true; setNav('home'); }
function goHome() { save(); cloudSync(true); setTimeout(() => { location.href = '../#home'; }, 150); }
const muted = s => `<p class="note">${s}</p>`;

function openTricks() {
  const p = pet(); const rare = SPECIES[p.species].rare;
  const list = TRICKS.filter(t => !t.rareOnly || rare);
  const body = openSheet('Mashqlar', muted(`Har mashq: ⚡ −10, XP +15${p.species === 'fox' ? ' (+20% tulki bonusi)' : ''}, 🪙 +3. Yangi mashqlar daraja oshganda ochiladi.`) + `<div class="grid">${list.map(t => {
    const ok = p.level >= t.lvl;
    return `<div class="item"><span class="ico">${t.icon}</span><strong>${t.name}</strong><small>${ok ? 'Ochilgan' : `🔒 ${t.lvl}-darajada`}</small><button class="btn gold small" data-trick="${t.id}" ${ok ? '' : 'disabled'}>Bajarish</button></div>`;
  }).join('')}</div>`);
  body.querySelectorAll('[data-trick]').forEach(b => b.addEventListener('click', () => doTrick(b.dataset.trick)));
}
function openGames() {
  const G2 = [
    ['catch', '🎯', 'To‘p ushlash', `30 soniya. Rekord: ${S.best.catch}`, startCatch],
    ['run', '🏃', 'Yugurish', `To‘siqlardan qoching, tanga yig‘ing. Rekord: ${S.best.run || 0}`, startRun],
    ['jump', '🦘', 'Sakrash', `To‘siqlardan sakrab o‘ting. Rekord: ${S.best.jump || 0}`, startJump],
    ['race', '🏁', 'Poyga', `3 raqibga qarshi. G‘alabalar: ${S.best.raceWins || 0}`, startRace],
    ['memory', '🧠', 'Xotira', `Juft kartalar. Rekord: ${S.best.memory ? S.best.memory + ' yurish' : '—'}`, startMemory],
  ];
  const body = openSheet('Mini-o‘yinlar', G2.map(([id, ic, nm, d]) => `<div class="game-card"><span class="ico">${ic}</span><div class="grow"><strong>${nm}</strong><small>${d}</small></div><button class="btn gold small" data-g="${id}">O‘ynash</button></div>`).join('') +
    muted(`O‘yinlar ⚡ kuch sarflaydi, 🪙 tanga, XP va 🏆 haftalik ochko beradi.${pet().species === 'dragon' ? ' Ajdarho bonusi: +50% tanga 🐲' : ''}`));
  body.querySelectorAll('[data-g]').forEach(b => b.addEventListener('click', () => { const g = G2.find(x => x[0] === b.dataset.g); g[4](); }));
}
let shopTab = 'food';
const swatch = c => `<span class="ico sw" style="background:#${c.toString(16).padStart(6, '0')}"></span>`;
function openShop() {
  const tabs = [['food', '🍪 Ovqat'], ['acc', '🎀 Kiyim'], ['home', '🛋️ Uy'], ['garden', '🌷 Bog‘']];
  const p = pet();
  let html = `<div class="seg">${tabs.map(([k, n]) => `<button data-st="${k}" class="${shopTab === k ? 'on' : ''}">${n}</button>`).join('')}</div>`;
  if (shopTab === 'food') {
    html += muted('Oddiy ovqat va suv doim bepul 🍖💧. Bu yerda — qo‘shimcha shirinliklar.') + `<div class="grid">${FOODS.map(f => `<div class="item"><span class="ico">${f.icon}</span><strong>${f.name}</strong><small>${f.desc}<br>Sizda: ${S.inv[f.id] || 0} ta</small><button class="btn gold small" data-buy-food="${f.id}">🪙 ${f.price}</button>${S.inv[f.id] ? `<button class="btn ghost small" data-use="${f.id}">Berish</button>` : ''}</div>`).join('')}</div>`;
  } else if (shopTab === 'acc') {
    html += `<div class="grid">${ACCESSORIES.map(a => { const own = S.acc.includes(a.id), on = p.acc === a.id; return `<div class="item ${on ? 'active' : ''}"><span class="ico">${a.icon}</span><strong>${a.name}</strong><small>${own ? (on ? 'Kiyilgan' : 'Sizniki') : 'Hamma hayvonlarga'}</small>${own ? `<button class="btn ${on ? 'ghost' : 'gold'} small" data-wear="${a.id}">${on ? 'Yechish' : 'Kiydirish'}</button>` : `<button class="btn gold small" data-buy-acc="${a.id}">🪙 ${a.price}</button>`}</div>`; }).join('')}</div>`;
  } else if (shopTab === 'home') {
    html += `<div class="section-title">JIHOZLAR</div>` + muted('Sotib olingan jihoz omborga tushadi. Uyga kirib «✏️ Bezash» orqali joylang.') +
      `<div class="grid">${FURNITURE.map(f => { const n = S.furn[f.id] || 0; return `<div class="item"><span class="ico">${f.icon}</span><strong>${f.name}</strong><small>${f.w}×${f.d} katak${n ? ` · sizda ${n}` : ''}</small><button class="btn gold small" data-buy-furn="${f.id}">🪙 ${f.price}</button></div>`; }).join('')}</div>` +
      `<div class="section-title">DEVOR</div><div class="grid">${WALLS.map(w => { const own = S.room.walls.includes(w.id), on = S.room.wall === w.id; return `<div class="item ${on ? 'active' : ''}">${swatch(w.color)}<strong>${w.name}</strong><small>${on ? 'Tanlangan' : own ? 'Sizniki' : ''}</small>${on ? '' : own ? `<button class="btn gold small" data-wall="${w.id}">Tanlash</button>` : `<button class="btn gold small" data-buy-wall="${w.id}">🪙 ${w.price}</button>`}</div>`; }).join('')}</div>` +
      `<div class="section-title">POL</div><div class="grid">${FLOORS.map(f => { const own = S.room.floors.includes(f.id), on = S.room.floor === f.id; return `<div class="item ${on ? 'active' : ''}">${swatch(f.color)}<strong>${f.name}</strong><small>${on ? 'Tanlangan' : own ? 'Sizniki' : ''}</small>${on ? '' : own ? `<button class="btn gold small" data-floor="${f.id}">Tanlash</button>` : `<button class="btn gold small" data-buy-floor="${f.id}">🪙 ${f.price}</button>`}</div>`; }).join('')}</div>`;
  } else {
    html += `<div class="section-title">BOG‘ BEZAKLARI</div><div class="grid">${DECOR.map(d => { const own = S.decor.includes(d.id); return `<div class="item ${own ? 'active' : ''}"><span class="ico">${d.icon}</span><strong>${d.name}</strong><small>${own ? 'Bog‘ingizda ✓' : 'Bog‘ga qo‘yiladi'}</small>${own ? '' : `<button class="btn gold small" data-buy-decor="${d.id}">🪙 ${d.price}</button>`}</div>`; }).join('')}</div>
    <div class="section-title">UY TOMI</div><div class="grid">${ROOFS.map(r => { const own = S.roofs.includes(r.id), on = S.roof === r.id; return `<div class="item ${on ? 'active' : ''}">${swatch(r.color)}<strong>${r.name}</strong><small>${on ? 'Tanlangan' : own ? 'Sizniki' : ''}</small>${on ? '' : own ? `<button class="btn gold small" data-roof="${r.id}">Tanlash</button>` : `<button class="btn gold small" data-buy-roof="${r.id}">🪙 ${r.price}</button>`}</div>`; }).join('')}</div>`;
  }
  const body = openSheet('Do‘kon · 🪙 ' + Math.floor(S.coins), html);
  const keep = body.scrollTop;
  const pay = (price, fn) => { if (S.coins < price) { toast('🪙 Tanga yetmaydi'); SFX.bad(); return; } S.coins -= price; fn(); SFX.coin(); haptic('medium'); save(); refreshHUD(); const st = $('#sheet-body').scrollTop; openShop(); $('#sheet-body').scrollTop = st; };
  const on = (sel, fn) => body.querySelectorAll(sel).forEach(b => b.addEventListener('click', () => fn(b)));
  on('[data-st]', b => { shopTab = b.dataset.st; openShop(); });
  on('[data-buy-food]', b => { const f = FOODS.find(x => x.id === b.dataset.buyFood); pay(f.price, () => { S.inv[f.id] = (S.inv[f.id] || 0) + 1; toast(`${f.icon} Sotib olindi`); }); });
  on('[data-use]', b => useItem(b.dataset.use));
  on('[data-buy-acc]', b => { const a = ACCESSORIES.find(x => x.id === b.dataset.buyAcc); pay(a.price, () => { S.acc.push(a.id); pet().acc = a.id; setAccessory(ctl.P, a.id); emote(ctl.P, a.icon); toast(`${a.icon} ${a.name} kiydirildi`); }); });
  on('[data-wear]', b => { const id = b.dataset.wear; pet().acc = pet().acc === id ? null : id; setAccessory(ctl.P, pet().acc); voice(); save(); openShop(); });
  on('[data-buy-furn]', b => { const f = FURN[b.dataset.buyFurn]; pay(f.price, () => { S.furn[f.id] = (S.furn[f.id] || 0) + 1; toast(`${f.icon} Omborga qo‘shildi — uyda joylang`); if (ctl.edit) renderEditBar(); }); });
  on('[data-buy-wall]', b => { const w = WALLS.find(x => x.id === +b.dataset.buyWall); pay(w.price, () => { S.room.walls.push(w.id); S.room.wall = w.id; buildRoom(); }); });
  on('[data-wall]', b => { S.room.wall = +b.dataset.wall; buildRoom(); save(); openShop(); });
  on('[data-buy-floor]', b => { const f = FLOORS.find(x => x.id === +b.dataset.buyFloor); pay(f.price, () => { S.room.floors.push(f.id); S.room.floor = f.id; buildRoom(); }); });
  on('[data-floor]', b => { S.room.floor = +b.dataset.floor; buildRoom(); save(); openShop(); });
  on('[data-buy-decor]', b => { const d = DECOR.find(x => x.id === b.dataset.buyDecor); pay(d.price, () => { S.decor.push(d.id); applyDecor(); toast(`${d.icon} Bog‘ga qo‘yildi`); }); });
  on('[data-buy-roof]', b => { const r = ROOFS.find(x => x.id === +b.dataset.buyRoof); pay(r.price, () => { S.roofs.push(r.id); S.roof = r.id; applyDecor(); }); });
  on('[data-roof]', b => { S.roof = +b.dataset.roof; applyDecor(); save(); openShop(); });
}
function openPets() {
  const body = openSheet('Hayvonlarim', `${S.pets.map((p, i) => { const st = stageOf(p.level), nx = STAGES.find(s => s.lvl > p.level); return `<div class="row"><span class="ico">${SPECIES[p.species].emoji}</span><div class="grow"><strong>${esc(p.name)}${i === S.active ? ' · tanlangan' : ''}</strong><small>${SPECIES[p.species].name} · ${p.level}-daraja · ${st.icon} ${st.name} · ${ageDays(p)} kunlik${nx ? `<br>${nx.icon} ${nx.name} — ${nx.lvl}-darajada` : ''}</small></div>${i === S.active ? '' : `<button class="btn gold small" data-sel="${i}">Tanlash</button>`}</div>`; }).join('')}
    <div class="section-title">O‘SISH BOSQICHLARI</div><div class="stages">${STAGES.map(s => `<span class="${stageOf(pet().level) === s ? 'on' : ''}">${s.icon}<b>${s.name}</b><small>${s.lvl}+</small></span>`).join('')}</div>
    ${S.pets.length < 8 ? '<button class="btn gold" id="adopt-new" style="margin-top:10px">➕ Yangi hayvon asrab olish</button>' : ''}`);
  body.querySelectorAll('[data-sel]').forEach(b => b.addEventListener('click', () => { if (ctl.busy) { toast('Biroz kuting'); return; } S.active = +b.dataset.sel; save(); spawnPet(); refreshHUD(); closeSheet(); voice(); }));
  const an = body.querySelector('#adopt-new'); if (an) an.addEventListener('click', () => { closeSheet(); openAdopt(true); });
}
function tasksPending() {
  checkDay();
  const m = MISSIONS.some(x => (S.missions.count[x.id] || 0) >= x.need && !S.missions.claimed[x.id]);
  const a = ACHIEVEMENTS.some(x => !S.ach[x.id] && x.test(S));
  return m || a || S.daily.last !== todayStr();
}
function tasksCount() {
  checkDay();
  return MISSIONS.filter(x => (S.missions.count[x.id] || 0) >= x.need && !S.missions.claimed[x.id]).length + ACHIEVEMENTS.filter(x => !S.ach[x.id] && x.test(S)).length + (S.daily.last !== todayStr() ? 1 : 0);
}
function updateTasksDot() { const d = $('#tasks-dot'); if (!d) return; const n = tasksCount(); d.hidden = !n; d.textContent = n > 9 ? '9+' : n; const sub = $('#tasks-sub'); if (sub) sub.textContent = n ? 'Mukofotlar tayyor!' : 'Yangi vazifalar!'; }
let achToasted = {};
function checkAchToast() { ACHIEVEMENTS.forEach(a => { if (!S.ach[a.id] && !achToasted[a.id] && a.test(S)) { achToasted[a.id] = 1; toast(`🏆 Yutuq ochildi: ${a.name} — «Vazifalar»da oling`); } }); updateTasksDot(); }
function openTasks() {
  checkDay();
  const dailyReady = S.daily.last !== todayStr();
  let html = `<div class="row"><span class="ico">🎁</span><div class="grow"><strong>Kunlik sovg‘a</strong><small>${dailyReady ? 'Bugungi sovg‘ani oling!' : `Ertaga yana keling · ketma-ket ${S.daily.streak} kun`}</small></div>${dailyReady ? '<button class="btn gold small" id="claim-daily">Olish</button>' : '✅'}</div>`;
  html += '<div class="section-title">KUNLIK VAZIFALAR</div>' + MISSIONS.map(m => { const c = Math.min(S.missions.count[m.id] || 0, m.need), done = c >= m.need, cl = S.missions.claimed[m.id]; return `<div class="row"><span class="ico">${m.icon}</span><div class="grow"><strong>${m.name}</strong><small>${c}/${m.need} · 🪙 ${m.reward}</small><div class="prog"><span style="width:${c / m.need * 100}%"></span></div></div>${cl ? '✅' : `<button class="btn gold small" data-mis="${m.id}" ${done ? '' : 'disabled'}>Olish</button>`}</div>`; }).join('');
  html += '<div class="section-title">YUTUQLAR</div>' + ACHIEVEMENTS.map(a => { const ok = a.test(S), cl = S.ach[a.id]; return `<div class="row"><span class="ico">${a.icon}</span><div class="grow"><strong>${a.name}</strong><small>🪙 ${a.reward}</small></div>${cl ? '🏆' : `<button class="btn gold small" data-ach="${a.id}" ${ok ? '' : 'disabled'}>Olish</button>`}</div>`; }).join('');
  const body = openSheet('Vazifalar', html);
  const cd = body.querySelector('#claim-daily'); if (cd) cd.addEventListener('click', () => { claimDaily(); openTasks(); });
  body.querySelectorAll('[data-mis]').forEach(b => b.addEventListener('click', () => { const m = MISSIONS.find(x => x.id === b.dataset.mis); if (S.missions.claimed[m.id]) return; S.missions.claimed[m.id] = true; addCoins(m.reward, petTop()); save(); refreshHUD(); updateTasksDot(); openTasks(); }));
  body.querySelectorAll('[data-ach]').forEach(b => b.addEventListener('click', () => { const a = ACHIEVEMENTS.find(x => x.id === b.dataset.ach); if (S.ach[a.id] || !a.test(S)) return; S.ach[a.id] = true; addCoins(a.reward, petTop()); save(); refreshHUD(); updateTasksDot(); openTasks(); }));
}
function dailyAmount() { const y = new Date(); y.setDate(y.getDate() - 1); const streak = S.daily.last === todayStr(y) ? S.daily.streak + 1 : 1; return { streak, coins: Math.min(20 + streak * 10, 100) }; }
function claimDaily() {
  if (S.daily.last === todayStr()) return; const { streak, coins } = dailyAmount();
  S.daily = { last: todayStr(), streak }; addCoins(coins, petTop()); save(); refreshHUD(); updateTasksDot(); toast(`🎁 +${coins} tanga · ${streak}-kun`);
}
function maybeDailyPopup() {
  if (S.daily.last === todayStr() || !S.pets.length) return;
  if (!$('#modal').hidden) { modalQ.push(maybeDailyPopup); return; }
  const { streak, coins } = dailyAmount();
  const c = showModal(`<div class="big">🎁</div><h3>Kunlik sovg‘a</h3><p>Ketma-ket ${streak}-kun! Har kuni kirsangiz sovg‘a kattalashadi.</p><div class="reward"><span>🪙 +${coins}</span></div><button class="btn gold" id="dg">Olish</button>`);
  c.querySelector('#dg').addEventListener('click', () => { claimDaily(); closeModal(); });
}

/* ============================== ADOPTION ============================== */
let adoptIdx = 0, adoptPreview = null, adopting = false;
function openAdopt(cancelable) {
  if (ctl.where === 'house') { setWhere('garden'); }
  adopting = true; $('#hud').hidden = true; $('#adopt').hidden = false; $('#adopt-cancel').hidden = !cancelable;
  $('#adopt-title').textContent = S.pets.length ? 'Yangi do‘st' : 'Do‘stingizni tanlang';
  if (ctl.P) ctl.P.g.visible = false;
  showAdopt();
}
function showAdopt() {
  const sp = SPECIES_ORDER[adoptIdx], D = SPECIES[sp];
  if (adoptPreview) world.remove(adoptPreview.g);
  adoptPreview = buildPet(sp); adoptPreview.g.position.set(0, 0, 1.5); adoptPreview.g.scale.setScalar(PET_K); adoptPreview.head.scale.setScalar(STAGES[0].head); world.add(adoptPreview.g);
  $('#adopt-name').textContent = D.emoji + ' ' + D.name;
  const firstFree = !S.pets.length && D.price === 0;
  const lvl = maxLevel(S), lockLvl = D.minLevel && lvl < D.minLevel;
  const price = S.pets.length ? Math.max(D.price, 50) : D.price;
  $('#adopt-badge').textContent = D.rare ? '✨ NOYOB' : firstFree ? 'BEPUL' : `🪙 ${price}`;
  $('#adopt-desc').textContent = D.desc + (lockLvl ? ` 🔒 ${D.minLevel}-darajali hayvon kerak.` : '');
  $('#adopt-input').value = D.name;
  const go = $('#adopt-go');
  const cannot = (!S.pets.length && D.price > 0) ? 'Birinchi do‘st uchun bepul hayvonni tanlang' : lockLvl ? `🔒 ${D.minLevel}-daraja kerak` : (S.pets.length && S.coins < price) ? `🪙 ${price} kerak (sizda ${Math.floor(S.coins)})` : '';
  go.disabled = !!cannot; go.textContent = cannot || (price && S.pets.length ? `Asrab olish · 🪙 ${price}` : 'Asrab olish');
  go.dataset.price = S.pets.length ? price : 0;
  $('#adopt-dots').innerHTML = SPECIES_ORDER.map((s, i) => `<i class="${i === adoptIdx ? 'on' : ''}"></i>`).join('');
}
function closeAdopt() {
  adopting = false; if (adoptPreview) { world.remove(adoptPreview.g); adoptPreview = null; }
  $('#adopt').hidden = true; $('#hud').hidden = false; if (ctl.P) ctl.P.g.visible = true;
}
function bindAdopt() {
  $('#adopt-prev').addEventListener('click', () => { ac(); SFX.click(); adoptIdx = (adoptIdx + SPECIES_ORDER.length - 1) % SPECIES_ORDER.length; showAdopt(); });
  $('#adopt-next').addEventListener('click', () => { ac(); SFX.click(); adoptIdx = (adoptIdx + 1) % SPECIES_ORDER.length; showAdopt(); });
  $('#adopt-cancel').addEventListener('click', () => { closeAdopt(); });
  $('#adopt-go').addEventListener('click', () => {
    ac(); const sp = SPECIES_ORDER[adoptIdx], price = +$('#adopt-go').dataset.price || 0;
    if (price && S.coins < price) return;
    const name = ($('#adopt-input').value || '').replace(/[<>]/g, '').trim().slice(0, 16) || SPECIES[sp].name;
    S.coins -= price;
    S.pets.push({ id: Date.now().toString(36), species: sp, name, xp: 0, level: 1, born: Date.now(), asleep: false, acc: null, stats: { hunger: 75, thirst: 75, happy: 85, energy: 90, clean: 90, health: 100 } });
    S.active = S.pets.length - 1; save(); closeAdopt(); spawnPet(); refreshHUD(); SFX.level(); voice();
    emit('❤️', petTop(), 6, { spread: 0.6 }); emit('✨', petTop(), 6, { spread: 0.8 }); emote(ctl.P, '🥰', 3);
    toast(`🎉 ${esc(name)} sizning do‘stingiz!`); updateTasksDot(); cloudSoon();
    setTimeout(maybeDailyPopup, 1500);
  });
}

/* ============================== SOCIAL (client) ============================== */
const API = '/api/pet-social';
const initData = (tg && tg.initData) || '';
const social = { code: S.myCode || null, board: null, last: null, inbox: [], friends: [], err: '', at: 0, lastPutKey: S.cloudKey || '', lastPutAt: 0, busy: false };
function profile() {
  const p = pet(); if (!p) return null;
  if (!S.week || S.week.n !== weekNo()) S.week = { n: weekNo(), pts: 0 };
  return { pn: p.name, sp: p.species, lv: p.level, acc: p.acc || null, w: S.week.n, wk: S.week.pts };
}
async function api(action, extra = {}) {
  if (!initData) throw new Error('tg');
  const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ initData, action, friends: S.friends.map(f => f.c), ...extra }) });
  let j = null; try { j = await r.json(); } catch (_) {}
  if (!r.ok || !j || !j.ok) throw new Error((j && j.error) || 'Server javob bermadi');
  return j;
}
function absorb(j) {
  if (j.code) { social.code = j.code; if (S.myCode !== j.code) { S.myCode = j.code; save(); } }
  if (j.board) social.board = j.board;
  social.last = j.last || null; social.inbox = j.inbox || []; social.at = Date.now();
  if (Array.isArray(j.friends)) { social.friends = j.friends; j.friends.forEach(f => { const s = S.friends.find(x => x.c === f.c); if (s) s.n = f.pn; }); }
  claimWeeklyPrize();
}
// Bulutga sinxron: faqat profil o'zgarganda va eng ko'pi bilan ~6 daqiqada bir marta (Blob limitini tejash)
async function cloudSync(force, claim) {
  const prof = profile(); if (!initData || !prof || social.busy) return;
  const key = JSON.stringify(prof);
  const due = force || claim || (key !== social.lastPutKey && Date.now() - social.lastPutAt > 6 * 60 * 1000);
  if (!due) return;
  if (force === true && !claim && key === social.lastPutKey) return;
  social.busy = true;
  try {
    const j = await api('sync', { profile: prof, claim: claim || [] });
    social.lastPutKey = key; social.lastPutAt = Date.now(); S.cloudKey = key; absorb(j); social.err = '';
  } catch (e) { social.err = e.message; }
  social.busy = false;
}
let cloudTimer = 0;
function cloudSoon() { clearTimeout(cloudTimer); cloudTimer = setTimeout(() => cloudSync(false), 4000); }
function cloudBeacon() {
  const prof = profile(); if (!initData || !prof) return; const key = JSON.stringify(prof); if (key === social.lastPutKey) return;
  try { navigator.sendBeacon(API, new Blob([JSON.stringify({ initData, action: 'sync', profile: prof, claim: [], friends: [] })], { type: 'application/json' })); social.lastPutKey = key; S.cloudKey = key; save(); } catch (_) {}
}
function claimWeeklyPrize() {
  const L = social.last; if (!L || !social.code || !Array.isArray(L.top)) return;
  const i = L.top.findIndex(t => t.c === social.code); if (i < 0 || S.prizes[L.w]) return;
  const coins = [300, 200, 100][i]; S.prizes[L.w] = 1; S.coins += coins; save(); refreshHUD();
  whenModalFree(() => showModal(`<div class="big">${['🥇', '🥈', '🥉'][i]}</div><h3>Haftalik musobaqa: ${i + 1}-o‘rin!</h3><p>O‘tgan hafta ${L.top[i].pts} ochko to‘pladingiz.</p><div class="reward"><span>🪙 +${coins}</span></div><button class="btn gold" data-close>Ajoyib!</button>`));
}
function receiveGifts() {
  if (!social.inbox.length) return;
  const got = social.inbox.slice(); social.inbox = [];
  got.forEach(g => { if (g.g === 'coins') S.coins += 25; else S.inv[g.g] = (S.inv[g.g] || 0) + 1; });
  save(); refreshHUD(); cloudSync(false, got.map(g => g.id));
  const by = [...new Set(got.map(g => g.from))].slice(0, 3).map(esc).join(', ');
  whenModalFree(() => showModal(`<div class="big">🎁</div><h3>Sizga ${got.length} ta sovg‘a!</h3><p>${by} yubordi.</p><div class="reward">${got.slice(0, 6).map(g => `<span>${(GIFTS.find(x => x.id === g.g) || {}).icon || '🎁'} ${(GIFTS.find(x => x.id === g.g) || {}).name || ''}</span>`).join('')}</div><button class="btn gold" data-close>Rahmat!</button>`));
  if (ctl.P) emote(ctl.P, '🎁', 2.5);
}
async function refreshSocial() {
  try { const j = social.lastPutKey === JSON.stringify(profile()) ? await api('get') : await api('sync', { profile: profile(), claim: [] }); if (j.code) { social.lastPutKey = JSON.stringify(profile()); social.lastPutAt = Date.now(); } absorb(j); social.err = ''; }
  catch (e) { social.err = e.message === 'tg' ? 'tg' : e.message; }
}
let socialTab = 'friends';
async function openSocial(skipFetch) {
  const p = pet();
  if (!initData) { openSheet('Do‘stlar', `<div class="empty"><div class="big">👥</div><p>Do‘stlar, sovg‘alar va reyting Telegram ichida ishlaydi.</p><p class="note">@onesuperapp → Olam → Pet World orqali oching.</p></div>`); return; }
  const tabs = [['friends', '👥 Do‘stlar'], ['board', '🏆 Reyting']];
  const head = `<div class="seg">${tabs.map(([k, n]) => `<button data-sc="${k}" class="${socialTab === k ? 'on' : ''}">${n}</button>`).join('')}</div>`;
  if (!skipFetch) { openSheet('Do‘stlar', head + '<div class="empty"><div class="spin"></div><p>Yuklanmoqda…</p></div>'); bindSocialTabs(); await refreshSocial(); if ($('#sheet').hidden) return; receiveGifts(); }
  let html = head;
  if (social.err) html += `<div class="warn">⚠️ ${esc(social.err)}</div>`;
  if (socialTab === 'friends') {
    html += `<div class="code-card"><small>Sizning do‘st kodingiz</small><b>${social.code || '—'}</b><div class="eb-row"><button class="btn ghost small" id="copy-code" ${social.code ? '' : 'disabled'}>📋 Nusxa</button><button class="btn gold small" id="share-code" ${social.code ? '' : 'disabled'}>📨 Ulashish</button></div></div>`;
    html += `<div class="add-row"><input id="friend-code" maxlength="7" placeholder="Do‘st kodi (7 belgi)" autocomplete="off"><button class="btn gold small" id="add-friend">Qo‘shish</button></div>`;
    if (!S.friends.length) html += muted('Hali do‘st yo‘q. Kodingizni do‘stlaringizga yuboring yoki ularning kodini kiriting.');
    html += S.friends.map(f => {
      const pr = social.friends.find(x => x.c === f.c);
      const D = pr && SPECIES[pr.sp];
      return `<div class="row friend"><span class="ico">${D ? D.emoji : '❔'}</span><div class="grow"><strong>${esc(pr ? pr.pn : f.n || f.c)}</strong><small>${pr ? `${esc(pr.n)} · ${D.name} · ${pr.lv}-daraja · ${stageOf(pr.lv).icon} · 🏆 ${pr.wk}` : 'Ma’lumot yo‘q'}</small></div>
        <div class="fbtns">${pr ? `<button class="btn ghost small" data-visit="${f.c}">👀 Mehmon</button><button class="btn gold small" data-gift="${f.c}">🎁</button>` : ''}<button class="btn ghost small x" data-del="${f.c}" aria-label="O‘chirish">✕</button></div></div>`;
    }).join('');
  } else {
    const B = social.board;
    html += muted(`Haftalik musobaqa: mini-o‘yinlarda ochko to‘plang. Hafta oxirida 🥇300 · 🥈200 · 🥉100 tanga. Sizning ochkongiz: <b>${S.week.pts}</b>${B && B.rank ? ` · o‘rningiz: <b>${B.rank}</b>/${B.total}` : ''}`);
    if (!B || !B.top.length) html += '<div class="empty"><p>Bu hafta hali hech kim ochko to‘plamadi. Birinchi bo‘ling! 🏁</p></div>';
    else html += `<ol class="board">${B.top.map((u, i) => `<li class="${u.c === social.code ? 'me' : ''}"><span class="pl">${['🥇', '🥈', '🥉'][i] || i + 1}</span><span class="ico">${(SPECIES[u.sp] || SPECIES.cat).emoji}</span><div class="grow"><strong>${esc(u.pn)}</strong><small>${esc(u.n)} · ${u.lv}-daraja</small></div><b>${u.wk}</b>${u.c !== social.code && !S.friends.some(f => f.c === u.c) && S.friends.length < 50 ? `<button class="btn ghost small" data-addc="${u.c}" data-n="${esc(u.pn)}">➕</button>` : ''}</li>`).join('')}</ol>`;
    if (social.last && social.last.top && social.last.top.length) html += `<div class="section-title">O‘TGAN HAFTA G‘OLIBLARI</div><div class="stages">${social.last.top.map((u, i) => `<span>${['🥇', '🥈', '🥉'][i]}<b>${esc(u.pn)}</b><small>${u.pts}</small></span>`).join('')}</div>`;
  }
  const body = openSheet('Do‘stlar', html); bindSocialTabs();
  const on = (sel, fn) => body.querySelectorAll(sel).forEach(b => b.addEventListener('click', () => fn(b)));
  const cc = body.querySelector('#copy-code'); if (cc) cc.addEventListener('click', () => { try { navigator.clipboard.writeText(social.code); toast('📋 Nusxalandi'); } catch (_) { toast(social.code); } });
  const sh = body.querySelector('#share-code'); if (sh) sh.addEventListener('click', () => {
    const text = `🐾 Olam Pet World’da do‘st bo‘laylik! Mening kodim: ${social.code}`;
    const url = 'https://t.me/share/url?url=' + encodeURIComponent('https://t.me/onesuperapp') + '&text=' + encodeURIComponent(text);
    try { tg.openTelegramLink(url); } catch (_) { location.href = url; }
  });
  const af = body.querySelector('#add-friend'); if (af) af.addEventListener('click', () => addFriend(body.querySelector('#friend-code').value));
  on('[data-addc]', b => addFriend(b.dataset.addc));
  on('[data-del]', b => { S.friends = S.friends.filter(f => f.c !== b.dataset.del); save(); openSocial(true); });
  on('[data-gift]', b => openGift(b.dataset.gift));
  on('[data-visit]', b => { const pr = social.friends.find(x => x.c === b.dataset.visit); if (pr) { closeSheet(); inviteVisitor(pr); } });
}
function bindSocialTabs() { document.querySelectorAll('[data-sc]').forEach(b => b.addEventListener('click', () => { socialTab = b.dataset.sc; openSocial(true); })); }
async function addFriend(raw) {
  const c = String(raw || '').toUpperCase().replace(/[^0-9A-Z]/g, '');
  if (c.length !== 7) { toast('Kod 7 belgidan iborat'); return; }
  if (S.friends.some(f => f.c === c)) { toast('Bu do‘st allaqachon ro‘yxatda'); return; }
  if (S.friends.length >= 50) { toast('Ko‘pi bilan 50 ta do‘st'); return; }
  try { const j = await api('find', { code: c }); S.friends.push({ c, n: j.friend.pn }); social.friends.push(j.friend); save(); SFX.coin(); toast(`👥 ${esc(j.friend.pn)} do‘stlarga qo‘shildi`); openSocial(true); }
  catch (e) { toast('⚠️ ' + esc(e.message === 'tg' ? 'Telegram orqali oching' : e.message)); }
}
function openGift(code) {
  const pr = social.friends.find(x => x.c === code); if (!pr) return;
  const c = showModal(`<h3 style="margin-top:0">🎁 ${esc(pr.pn)} uchun sovg‘a</h3><div class="grid">${GIFTS.map(g => `<div class="item"><span class="ico">${g.icon}</span><strong>${g.name}</strong><button class="btn gold small" data-send="${g.id}">🪙 ${g.price}</button></div>`).join('')}</div><button class="btn ghost" data-close>Bekor</button>`);
  c.querySelectorAll('[data-send]').forEach(b => b.addEventListener('click', async () => {
    const g = GIFTS.find(x => x.id === b.dataset.send);
    if (S.coins < g.price) { toast('🪙 Tanga yetmaydi'); SFX.bad(); return; }
    c.querySelectorAll('button').forEach(x => x.disabled = true);
    try { await api('gift', { to: code, gift: g.id }); S.coins -= g.price; S.giftsSent = (S.giftsSent || 0) + 1; save(); refreshHUD(); SFX.coin(); closeModal(); toast(`🎁 ${g.name} yuborildi!`); if (ctl.P) emote(ctl.P, '💝'); checkAchToast(); }
    catch (e) { toast('⚠️ ' + esc(e.message)); c.querySelectorAll('button').forEach(x => x.disabled = false); }
  }));
}
// --- Do'stning hayvoni mehmonga keladi ---
const visitors = [];
function inviteVisitor(pr) {
  if (ctl.mg) return;
  visitors.splice(0).forEach(v => { world.remove(v.P.g); if (v.P.bubble) scene.remove(v.P.bubble); if (v.label) scene.remove(v.label); });
  if (ctl.where === 'house') { exitHouse().then(() => inviteVisitor(pr)); return; }
  const P = buildPet(pr.sp); const st = stageOf(pr.lv); P.g.scale.setScalar(st.scale * PET_K); P.head.scale.setScalar(st.head); setAccessory(P, pr.acc);
  const start = DOOR.clone().add(new THREE.Vector3(3, 0, 6)); P.g.position.copy(start); world.add(P.g);
  const lt = canvasTex(256, 64, (x, w, h) => { x.fillStyle = 'rgba(27,14,10,0.78)'; x.beginPath(); if (x.roundRect) x.roundRect(4, 8, w - 8, h - 16, 20); else x.rect(4, 8, w - 8, h - 16); x.fill(); x.fillStyle = '#f4d9b6'; x.font = 'bold 26px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(pr.pn).slice(0, 14), w / 2, h / 2 + 1); });
  const label = new THREE.Sprite(new THREE.SpriteMaterial({ map: lt, transparent: true, depthWrite: false, toneMapped: false })); label.scale.set(1.6, 0.4, 1); label.renderOrder = 19; scene.add(label);
  const v = { P, pr, label, pos: start.clone(), yaw: 0, target: new THREE.Vector3(ctl.pos.x + 1.4, 0, ctl.pos.z + 0.6), t: 0, life: 75, state: 'walk', patT: 0 };
  visitors.push(v); toast(`👀 ${esc(pr.pn)} mehmonga keldi!`); emote(P, '👋', 2.5);
  setTimeout(() => { if (ctl.P && !ctl.busy) { faceTo(v.pos); emote(ctl.P, '😍'); voice(); } }, 1800);
}
function patVisitor(v) { const now = performance.now(); if (now - v.patT < 1200) return; v.patT = now; haptic(); emit('❤️', v.P.g.position.clone().setY(1.6), 2, { spread: 0.3 }); emote(v.P, pick(['🥰', '😊', '💕'])); v.hop = 0.6; addStats({ happy: 2 }); }
function updateVisitors(dt, t) {
  for (let i = visitors.length - 1; i >= 0; i--) {
    const v = visitors[i], P = v.P; v.t += dt; v.life -= dt;
    P.g.visible = ctl.where === 'garden' && !ctl.mg; v.label.visible = P.g.visible;
    if (v.life <= 0 && !v.leaving) { v.leaving = true; v.target = DOOR.clone().add(new THREE.Vector3(4, 0, 9)); emote(P, '👋', 2); }
    if (v.target) {
      const dx = v.target.x - v.pos.x, dz = v.target.z - v.pos.z, d = Math.hypot(dx, dz);
      if (d < 0.1) { v.target = null; if (v.leaving) { world.remove(P.g); scene.remove(v.label); if (P.bubble) scene.remove(P.bubble); visitors.splice(i, 1); continue; } }
      else { const s = Math.min(d, 2 * dt); v.pos.x += dx / d * s; v.pos.z += dz / d * s; v.yaw += wrapA(Math.atan2(dx, dz) - v.yaw) * Math.min(1, dt * 8); P.R.phase += dt * 10; }
    } else if (!v.leaving) {
      // egasining hayvoni yonida o'ynaydi
      v.wt = (v.wt || 0) - dt;
      if (v.wt <= 0) { v.wt = rand(3, 6); const a = rand(0, Math.PI * 2); const tp = ctl.pos.clone().add(new THREE.Vector3(Math.cos(a) * 1.6, 0, Math.sin(a) * 1.6)); if (!inHouse(tp.x, tp.z) && Math.hypot(tp.x, tp.z) < 14) v.target = tp; else v.target = null; if (Math.random() < 0.3) emote(P, pick(['😊', '🎵', '❤️', '🐾'])); }
      v.yaw += wrapA(Math.atan2(ctl.pos.x - v.pos.x, ctl.pos.z - v.pos.z) - v.yaw) * Math.min(1, dt * 3);
    }
    v.hop = Math.max(0, (v.hop || 0) - dt);
    P.R.walk = !!v.target; P.R.extraY = v.hop > 0 ? Math.sin((0.6 - v.hop) / 0.6 * Math.PI) * 0.45 : 0;
    setExpr(P, v.hop > 0 ? 'happy' : 'neutral');
    P.g.position.set(v.pos.x, 0, v.pos.z); P.g.rotation.y = v.yaw;
    rigApply(P, dt, t);
    v.label.position.set(v.pos.x, 2.0 * P.g.scale.y + 0.2, v.pos.z);
  }
}

/* ============================== DAY / WEATHER ============================== */
const DAY_LEN = 600; // 10 daqiqa = 1 kun
let weather = 'clear', weatherT = rand(90, 150);
const C = h => new THREE.Color(h);
const SKY = { dayTop: C(0x7fb6e6), dayMid: C(0xf8e2c0), nightTop: C(0x0d1230), nightMid: C(0x2a2346), duskTop: C(0x6a5a9a), duskMid: C(0xf7a46b), rainTop: C(0x8a9098), rainMid: C(0xc9c3bb), bot: C(0xd9b27c), botN: C(0x2a2018) };
const _c1 = new THREE.Color(), _c2 = new THREE.Color();
function updateWorld(dt, t) {
  const dayT = /night/.test(location.search) ? 0.77 : ((Date.now() / 1000) % DAY_LEN) / DAY_LEN;
  const a = dayT * Math.PI * 2, sunH = Math.sin(a);
  sun.position.set(ctl.cam.target.x + Math.cos(a) * 30, Math.max(sunH, 0.18) * 30, ctl.cam.target.z - 12); sun.target.position.set(ctl.cam.target.x, 0, ctl.cam.target.z);
  sunDisc.position.set(camera.position.x + Math.cos(a) * 150, sunH * 110, camera.position.z - 140); moonDisc.position.set(camera.position.x - Math.cos(a) * 150, -sunH * 110, camera.position.z - 140);
  const outdoor = ctl.where === 'garden' || !!ctl.mg;
  sunDisc.visible = outdoor && sunH > -0.1; moonDisc.visible = outdoor && sunH < 0.1;
  const day = clamp(sunH * 2.2 + 0.3, 0, 1), dusk = clamp(1 - Math.abs(sunH) * 4, 0, 1);
  weatherT -= dt; if (weatherT <= 0) { const r = Math.random(); weather = r < 0.62 ? 'clear' : r < 0.86 ? 'cloudy' : 'rain'; weatherT = rand(80, 160); }
  const wet = weather === 'rain' ? 1 : weather === 'cloudy' ? 0.45 : 0;
  ctl.wet = lerp(ctl.wet, wet, 1 - Math.exp(-dt * 0.6));
  _c1.copy(SKY.nightTop).lerp(SKY.dayTop, day).lerp(SKY.duskTop, dusk * 0.5 * day).lerp(SKY.rainTop, ctl.wet * 0.6 * Math.max(day, 0.3));
  _c2.copy(SKY.nightMid).lerp(SKY.dayMid, day).lerp(SKY.duskMid, dusk * 0.6 * day).lerp(SKY.rainMid, ctl.wet * 0.5 * Math.max(day, 0.3));
  skyU.top.value.copy(_c1); skyU.mid.value.copy(_c2); skyU.bot.value.copy(SKY.botN).lerp(SKY.bot, day);
  scene.background = _c2; scene.fog.color.copy(_c2);
  sun.intensity = (0.6 + day * 2.15) * (1 - ctl.wet * 0.5); hemi.intensity = ctl.where === 'house' && !ctl.mg ? 0.9 : 0.62 + day * 0.63;
  if (day < 0.5) sun.color.setHex(0xb8b4ff).lerp(new THREE.Color(0xffe2b8), day * 2); else sun.color.setHSL(0.09, 0.6, 0.62 + day * 0.3); scene.environmentIntensity = 0.18 + day * 0.3;
  renderer.toneMappingExposure = 0.98 + day * 0.12;
  updateGlows(t, clamp(1 - day * 1.5, 0, 1));
  stars.material.opacity = clamp(1 - day * 1.6, 0, 1) * (1 - ctl.wet);
  const night = day < 0.35;
  windowMat.emissive.setHex(night ? 0xffb85a : 0x000000); windowMat.color.setHex(night ? 0xffcf7a : 0x6b5a4a);
  lampLight.intensity = night && S.decor.includes('lamp') ? 4 : 0;
  if (decorObjs.lamp.userData.bulb) decorObjs.lamp.userData.bulb.material.color.setHex(night ? 0xffd27a : 0xd9c4a0);
  rain.visible = outdoor && ctl.wet > 0.6;
  if (rain.visible) { const pa = rain.geometry.attributes.position; for (let i = 0; i < pa.count; i++) { let y = pa.getY(i) - dt * 14; if (y < 0) y = 16; pa.setY(i, y); } pa.needsUpdate = true; rain.position.set(camera.position.x, 0, camera.position.z - 4); }
  clouds.forEach(c => { c.position.x += c.userData.v * dt * (1 + ctl.wet * 2); if (c.position.x > 90) c.position.x = -90; });
  cloudMat.color.setHex(ctl.wet > 0.5 ? 0xb9b0aa : 0xfffaf2);
  smoke.forEach(s => { s.userData.t = (s.userData.t + dt * 0.25) % 1; const k = s.userData.t; s.position.set(HOUSE.x + 1.25 + Math.sin(k * 6) * 0.2, 4.9 + k * 2.6, HOUSE.z - 0.6); s.scale.setScalar(0.15 + k * 0.4); s.material.opacity = 0.45 * (1 - k); });
  ctl.isNight = night;
  const clock = Math.floor((dayT * 24 + 6) % 24);
  ctl.worldIcon = (weather === 'rain' && ctl.wet > 0.6 ? '🌧️' : weather === 'cloudy' ? (night ? '☁️' : '⛅') : night ? '🌙' : '☀️') + ' ' + String(clock).padStart(2, '0') + ':00';
}

/* ============================== LOOP ============================== */
function resize() {
  const w = window.innerWidth, h = window.innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w < h ? 54 : 44;
  // HUD tepada va pastda joy egallaydi — hayvonni bo'sh joy markaziga suramiz
  const hud = $('#hud'), bt = document.querySelector('#hud .bottom'), r2 = document.querySelector('#hud .row2');
  let off = 0;
  if (hud && !hud.hidden && !ctl.mg && !adopting && bt && r2) { const top = r2.getBoundingClientRect().bottom, bot = h - bt.getBoundingClientRect().top; off = clamp((bot - top) / 2, -h * 0.2, h * 0.2); }
  if (Math.abs(off) > 2) camera.setViewOffset(w, h, 0, off, w, h); else camera.clearViewOffset();
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
// Moslashuvchan sifat: sekin telefonlarda avtomatik yengillashadi
let QL = 0, qlT = 0;
function adaptQuality() {
  qlT++; if (qlT < 3 || QL >= 3 || document.hidden) return;
  if (FPS >= 40) return; qlT = 0; QL++;
  if (QL === 1) { renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25)); resize(); }
  if (QL === 2) { renderer.shadowMap.type = THREE.PCFShadowMap; [sun, roomKey].forEach(l => { l.shadow.map && l.shadow.map.dispose(); l.shadow.map = null; l.shadow.mapSize.set(1024, 1024); }); renderer.setPixelRatio(1); resize(); }
  if (QL === 3 && FPS < 24) { renderer.shadowMap.enabled = false; sun.castShadow = roomKey.castShadow = false; matCache.forEach(m => m.needsUpdate = true); scene.traverse(o => { if (o.material) o.material.needsUpdate = true; }); }
}
const DEBUG_FPS = /fps/.test(location.search); let FPS = 0, fpsN = 0, fpsT = 0;
let lastVK = '';
let last = performance.now(), hudT = 0, statT = 0, running = true, cloudT = 0;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { save(); cloudBeacon(); running = false; }
  else { const r = offlineCatchUp(); if (r.hrs > 0.3) welcomeBack(r); last = performance.now(); if (!running) { running = true; requestAnimationFrame(loop); } }
});
window.addEventListener('pagehide', () => { save(); cloudBeacon(); });
function loop(now) {
  if (!running) return;
  const dt = Math.min((now - last) / 1000, DEBUG_FPS ? 0.5 : 0.05); last = now; const t = now / 1000;
  try {
    updateWorld(dt, t);
    if (ctl.mg) updateMG(now);
    updatePet(dt, t);
    if (ctl.where === 'house') updateRoom(dt, t);
    updateVisitors(dt, t);
    if (adopting && adoptPreview) { const A = adoptPreview; A.g.rotation.y += dt * 0.6; A.R.extraY = Math.abs(Math.sin(t * 2)) * 0.08; A.R.blink = 1; setExpr(A, Math.sin(t * 0.8) > 0.6 ? 'happy' : 'neutral'); rigApply(A, dt, t); }
    updateParticles(dt);
    statT += dt;
    if (statT >= 1 && S.pets.length) {
      const hrs = statT / 3600; S.pets.forEach(p => decay(p, hrs)); statT = 0;
      const p = pet(); if (p.asleep && ctl.state === 'sleep') { p.stats.energy = clamp(p.stats.energy + 0.7, 0, 100); if (p.stats.energy >= 100) { p.asleep = false; leaveSeat(); setState('happy'); setTimeout(() => setState('idle'), 900); toast(`☀️ ${esc(p.name)} to‘yib uxladi!`); emote(ctl.P, '☀️'); voice(); } }
    }
    fpsN++; if (now - fpsT > 1000) { FPS = fpsN; fpsN = 0; fpsT = now; adaptQuality(); if (DEBUG_FPS) $('#world-chip').textContent = FPS + ' fps'; }
    hudT += dt; if (hudT > 0.3 && !adopting) { hudT = 0; refreshHUD(); if (DEBUG_FPS) $('#world-chip').textContent = FPS + ' fps'; }
    saveTimer += dt; if (saveTimer > 10) { saveTimer = 0; save(); }
    cloudT += dt; if (cloudT > 60) { cloudT = 0; cloudSync(false); }
    if (adopting) ctl.cam.fixed = { pos: new THREE.Vector3(0, 1.9, 5.8), look: new THREE.Vector3(0, 0.95, 1.5) };
    else if (!ctl.mg && ctl.cam.fixed) ctl.cam.fixed = null;
    updateCamera(dt);
    renderer.render(scene, camera);
    updateSpeech(t);
    const vk = $('#hud').hidden + '|' + !!ctl.mg + '|' + adopting; if (vk !== lastVK) { lastVK = vk; setTimeout(resize, 30); }
    if (portraitDue && now > portraitDue && ctl.P && !ctl.mg && !adopting && ctl.state !== 'walk') { portraitDue = 0; renderPortrait(); }
  } catch (e) { console.error(e); }
  requestAnimationFrame(loop);
}
function welcomeBack(r) {
  const p = pet(); if (!p || !ctl.P) return;
  const h = r.hrs >= 1 ? Math.floor(r.hrs) + ' soat' : Math.round(r.hrs * 60) + ' daqiqa';
  toast(`👋 ${esc(p.name)} sizni ${h} kutdi! ${r.notes.includes('uxladi') ? 'U uxlab dam oldi 😴' : ''}`);
  setTimeout(() => { faceTo(camera.position); setState('hop'); emote(ctl.P, '🥰', 2.5); voice(); setTimeout(() => ctl.state === 'hop' && setState('idle'), 700); }, 600);
  refreshHUD();
}

/* ============================== BOOT ============================== */
function boot() {
  try { if (tg) { tg.ready(); tg.expand(); tg.disableVerticalSwipes && tg.disableVerticalSwipes(); tg.setHeaderColor && tg.setHeaderColor('#1b0e0a'); tg.BackButton && (tg.BackButton.show(), tg.BackButton.onClick(goHome)); } } catch (_) {}
  loaderFill(80);
  const away = offlineCatchUp();
  applyDecor(); buildHUD(); bindAdopt(); buildRoom(); setWhere('garden'); resize();
  if (S.pets.length) { spawnPet(); refreshHUD(); updateTasksDot(); }
  requestAnimationFrame(t => { last = t; loop(t); });
  loaderFill(100);
  clearTimeout(window.__petBoot);
  setTimeout(() => {
    $('#loader').hidden = true;
    if (!S.pets.length) openAdopt(false);
    else {
      $('#hud').hidden = false;
      if (away.hrs > 0.3) welcomeBack(away);
      setTimeout(maybeDailyPopup, 900);
      if (initData) setTimeout(async () => { await refreshSocial(); receiveGifts(); }, 2500);
    }
  }, 350);
}
boot();
