/* =====================================================================
   ONE BEKAT — kechki bozor bekati. Three.js, portret, 60 FPS.
   O'yin mantiqi: engine.js (sof). Bu fayl: 3D ko'rinish, ovoz, UI.
   ===================================================================== */
import * as THREE from '../assets/three.module.min.js';
import * as E from './engine.js';

window.addEventListener('error', (e) => { window.__err = String(e.message) + ' @' + (e.filename || '') + ':' + e.lineno; });
window.addEventListener('unhandledrejection', (e) => { window.__err = 'rej: ' + String(e.reason && e.reason.stack || e.reason); });

/* ------------------------------------------------------------ utils */
const $ = (id) => document.getElementById(id);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const easeIn = (t) => t * t;
const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const QS = new URLSearchParams(location.search);
const FORCE_LEVEL = Number(QS.get('lvl') || 0);

const tg = () => (window.Telegram && window.Telegram.WebApp) || null;
function haptic(kind) {
  try {
    const h = tg() && tg().HapticFeedback;
    if (!h) return;
    if (kind === 'ok') h.notificationOccurred('success');
    else if (kind === 'err') h.notificationOccurred('error');
    else h.impactOccurred(kind);
  } catch (e) {}
}

/* ------------------------------------------------------------ ovoz */
class Sfx {
  constructor() { this.ctx = null; this.on = true; this.master = null; }
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.4;
    this.master.connect(this.ctx.destination);
  }
  tone(freq, dur, type = 'sine', gain = 0.2, slide = 0, delay = 0) {
    if (!this.ctx || !this.on) return;
    const t0 = this.ctx.currentTime + delay;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t0);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
    o.connect(g).connect(this.master);
    o.start(t0); o.stop(t0 + dur + 0.03);
  }
  engine() {
    if (!this.ctx || !this.on) return;
    const t0 = this.ctx.currentTime;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain(), f = this.ctx.createBiquadFilter();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(70, t0);
    o.frequency.linearRampToValueAtTime(150, t0 + 0.22);
    o.frequency.linearRampToValueAtTime(110, t0 + 0.5);
    f.type = 'lowpass'; f.frequency.value = 900;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(0.16, t0 + 0.05);
    g.gain.exponentialRampToValueAtTime(0.0008, t0 + 0.55);
    o.connect(f).connect(g).connect(this.master);
    o.start(t0); o.stop(t0 + 0.6);
  }
  horn(color) {
    const base = [392, 440, 494, 523, 587, 659, 698, 784][color % 8] || 440;
    this.tone(base, 0.16, 'square', 0.1);
    this.tone(base * 1.26, 0.18, 'square', 0.08, 0, 0.09);
  }
  hop(color) {
    const base = [523, 587, 659, 698, 784, 880, 988, 1046][color % 8] || 660;
    this.tone(base, 0.09, 'sine', 0.09);
  }
  depart() { this.tone(180, 0.35, 'triangle', 0.14, 260); }
  err() { this.tone(120, 0.16, 'square', 0.1, -40); }
  coin() { this.tone(1046, 0.08, 'sine', 0.1); this.tone(1318, 0.1, 'sine', 0.08, 0, 0.06); }
  win() { [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.28, 'triangle', 0.12, 0, i * 0.11)); }
  lose() { [392, 330, 262].forEach((f, i) => this.tone(f, 0.3, 'sawtooth', 0.08, 0, i * 0.13)); }
}
const sfx = new Sfx();

/* ------------------------------------------------------------ progress */
const K_LOCAL = 'one_bekat_progress_v1';
const K_TUT = 'one_bekat_tut_v1';
let progress = { level: 1, coins: 60, cleared: {} };
let saveTimer = null;

function loadLocal() {
  try {
    const j = JSON.parse(localStorage.getItem(K_LOCAL) || 'null');
    if (j && typeof j === 'object') progress = Object.assign(progress, j);
  } catch (e) {}
}
function persist() {
  try { localStorage.setItem(K_LOCAL, JSON.stringify(progress)); } catch (e) {}
  clearTimeout(saveTimer);
  saveTimer = setTimeout(pushProgress, 900);
}
async function pushProgress() {
  const wa = tg();
  const initData = (wa && wa.initData) || '';
  if (!initData) return;
  try {
    await fetch('/api/bekat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        initData, action: 'save',
        level: progress.level, coins: progress.coins,
        cleared: Object.keys(progress.cleared).map(Number)
      })
    });
  } catch (e) {}
}
async function pullProgress() {
  const wa = tg();
  const initData = (wa && wa.initData) || '';
  if (!initData) return;
  try {
    const r = await fetch('/api/bekat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ initData, action: 'load' })
    });
    const j = await r.json();
    if (j && j.ok && j.progress) {
      const srv = j.progress;
      progress.level = Math.max(1, Math.min(200, srv.level || 1));
      progress.coins = Math.max(0, srv.coins || 0);
      const cl = {};
      (srv.cleared || []).forEach((n) => { cl[n] = 1; });
      progress.cleared = cl;
      try { localStorage.setItem(K_LOCAL, JSON.stringify(progress)); } catch (e) {}
    }
  } catch (e) {}
}

/* ------------------------------------------------------------ 3D setup */
const canvas = $('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x1b100a);
scene.fog = new THREE.Fog(0x1b100a, 40, 78);

const camera = new THREE.OrthographicCamera(-8, 8, 12, -12, 0.1, 160);
const CAM_POS = new THREE.Vector3(0, 27, 17.5);
const CAM_LOOK = new THREE.Vector3(0, 0.2, -0.6);
let FIT_Z0 = -10.05;
camera.position.copy(CAM_POS);
camera.lookAt(CAM_LOOK);
scene.add(camera);

/* yorug'lik */
const hemi = new THREE.HemisphereLight(0xffd9a8, 0x3a2418, 0.95);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffe3bb, 1.25);
sun.position.set(-9, 18, 9);
scene.add(sun);
const rim = new THREE.DirectionalLight(0xff9a4a, 0.5);
rim.position.set(10, 8, -14);
scene.add(rim);

/* ------------------------------------------------------------ texturelar */
function canvasTex(w, h, draw, repeat) {
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const g = cv.getContext('2d');
  draw(g, w, h);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (repeat) t.repeat.set(repeat[0], repeat[1]);
  t.anisotropy = 4;
  return t;
}

const texStone = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#6b4a30'; g.fillRect(0, 0, w, h);
  const n = 4, s = w / n;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const v = 0.82 + Math.random() * 0.3;
    const c = [Math.round(122 * v), Math.round(85 * v), Math.round(56 * v)];
    g.fillStyle = `rgb(${c[0]},${c[1]},${c[2]})`;
    g.fillRect(x * s + 2, y * s + 2, s - 4, s - 4);
    g.fillStyle = 'rgba(255,220,170,.06)';
    g.fillRect(x * s + 2, y * s + 2, s - 4, 4);
  }
}, [7, 11]);

const texAsphalt = canvasTex(128, 128, (g, w, h) => {
  g.fillStyle = '#4a3a30'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 900; i++) {
    const a = Math.random() * 0.10;
    g.fillStyle = `rgba(${Math.random() < 0.5 ? '255,235,200' : '20,12,8'},${a})`;
    g.fillRect(Math.random() * w, Math.random() * h, 2, 2);
  }
}, [10, 3]);

const texWalk = canvasTex(128, 128, (g, w, h) => {
  g.fillStyle = '#8a6a4a'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
    const v = 0.9 + Math.random() * 0.18;
    g.fillStyle = `rgb(${Math.round(150 * v)},${Math.round(118 * v)},${Math.round(84 * v)})`;
    g.fillRect(x * 32 + 1, y * 32 + 1, 30, 30);
  }
}, [8, 2]);

const texTarp = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#8f7a62'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 3000; i++) {
    g.fillStyle = 'rgba(0,0,0,' + (Math.random() * 0.05) + ')';
    g.fillRect(Math.random() * w, Math.random() * h, 3, 3);
  }
  g.strokeStyle = 'rgba(255,240,214,.18)';
  g.lineWidth = 2;
  for (let i = 0; i <= 6; i++) {
    g.beginPath(); g.moveTo(0, i * 40); g.lineTo(w, i * 40); g.stroke();
  }
  g.strokeStyle = 'rgba(58,36,24,.45)';
  g.lineWidth = 5;
  for (let i = 1; i < 3; i++) {
    g.beginPath(); g.moveTo(i * 85, 0); g.lineTo(i * 85, h); g.stroke();
  }
});

const texShadow = canvasTex(64, 64, (g, w, h) => {
  const gr = g.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
  gr.addColorStop(0, 'rgba(0,0,0,.55)');
  gr.addColorStop(0.6, 'rgba(0,0,0,.22)');
  gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
});

const texStripe = canvasTex(64, 64, (g, w, h) => {
  g.fillStyle = '#c9924a'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#7b3f24';
  for (let i = 0; i < 4; i++) g.fillRect(i * 16, 0, 8, h);
}, [3, 1]);

const matShadow = new THREE.MeshBasicMaterial({ map: texShadow, transparent: true, depthWrite: false });
function shadowPlane(w, d) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), matShadow);
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.02;
  m.renderOrder = 1;
  return m;
}

/* ------------------------------------------------------------ zamin */
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(60, 60),
  new THREE.MeshStandardMaterial({ map: texStone.clone(), roughness: 0.95, metalness: 0 })
);
ground.material.map.repeat.set(9, 14);
ground.material.map.needsUpdate = true;
ground.rotation.x = -Math.PI / 2;
ground.position.y = -0.02;
scene.add(ground);

/* to'xtash maydoni (lot) — chuqurligi darajaga qarab o'zgaradi */
const Z_FRONT = E.LOT.z1;
const LOTW = E.LOT.x1 - E.LOT.x0;
const lotMesh = new THREE.Mesh(
  new THREE.PlaneGeometry(LOTW + 0.7, 4),
  new THREE.MeshStandardMaterial({ map: texAsphalt, roughness: 0.9, metalness: 0.02, color: 0xb8a894 })
);
lotMesh.rotation.x = -Math.PI / 2;
lotMesh.position.set(0, 0.006, -2);
scene.add(lotMesh);

const kerbMat = new THREE.MeshStandardMaterial({ color: 0x8d6b4a, roughness: 0.85 });
const kerbBack = new THREE.Mesh(new THREE.BoxGeometry(1, 0.26, 0.5), kerbMat);
const kerbL = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.26, 1), kerbMat);
const kerbR = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.26, 1), kerbMat);
[kerbBack, kerbL, kerbR].forEach((k) => scene.add(k));

/* bekat maydoni */
const BAY_Z = 2.75, BAY_DX = 2.05;
const bayArea = new THREE.Mesh(
  new THREE.PlaneGeometry(12.6, 4.4),
  new THREE.MeshStandardMaterial({ map: texAsphalt, roughness: 0.88, color: 0x9c8b7a })
);
bayArea.rotation.x = -Math.PI / 2;
bayArea.position.set(0, 0.004, BAY_Z);
scene.add(bayArea);

/* yo'lovchilar yo'lakchasi */
const walk = new THREE.Mesh(
  new THREE.PlaneGeometry(13, 4.2),
  new THREE.MeshStandardMaterial({ map: texWalk, roughness: 0.95 })
);
walk.rotation.x = -Math.PI / 2;
walk.position.set(0, 0.003, 7.0);
scene.add(walk);

/* ------------------------------------------------------------ dekor */
const props = new THREE.Group();
scene.add(props);
const backdrop = new THREE.Group();
props.add(backdrop);

const glowing = new THREE.MeshStandardMaterial({
  color: 0xffd79a, emissive: 0xffb44a, emissiveIntensity: 1.6, roughness: 0.4
});

function lantern(x, z, sc) {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.07, 0.09, 2.5, 8),
    new THREE.MeshStandardMaterial({ color: 0x3a2418, roughness: 0.7, metalness: 0.3 })
  );
  pole.position.y = 1.25;
  g.add(pole);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), glowing);
  lamp.position.y = 2.62;
  g.add(lamp);
  const halo = new THREE.PointLight(0xffb45a, 2.6, 7, 2);
  halo.position.y = 2.6;
  g.add(halo);
  g.add(shadowPlane(1.1, 1.1));
  g.position.set(x, 0, z);
  g.scale.setScalar(sc || 1);
  return g;
}

function tree(x, z, sc) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.15, 0.9, 7),
    new THREE.MeshStandardMaterial({ color: 0x4a2f1e, roughness: 0.9 })
  );
  trunk.position.y = 0.45;
  g.add(trunk);
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x2f5a33, roughness: 0.85 });
  for (let i = 0; i < 3; i++) {
    const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.52 - i * 0.09, 0), leafMat);
    b.position.set((Math.random() - 0.5) * 0.3, 1.0 + i * 0.34, (Math.random() - 0.5) * 0.3);
    g.add(b);
  }
  g.add(shadowPlane(1.5, 1.5));
  g.position.set(x, 0, z);
  g.scale.setScalar(sc || 1);
  return g;
}

function stall(x, z, rot) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(1.9, 0.9, 0.9),
    new THREE.MeshStandardMaterial({ color: 0x6b4227, roughness: 0.85 })
  );
  body.position.y = 0.45;
  g.add(body);
  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 0.14, 1.2),
    new THREE.MeshStandardMaterial({ map: texStripe, roughness: 0.7 })
  );
  roof.position.y = 1.42;
  roof.rotation.x = 0.1;
  g.add(roof);
  for (const dx of [-0.85, 0.85]) {
    const p2 = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.05, 1.4, 6),
      new THREE.MeshStandardMaterial({ color: 0x4a2f1e })
    );
    p2.position.set(dx, 0.7, 0.42);
    g.add(p2);
  }
  /* peshtaxtadagi mevalar */
  for (let i = 0; i < 5; i++) {
    const f = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6),
      new THREE.MeshStandardMaterial({
        color: [0xe04a3f, 0xeb8a2c, 0xf0c23c][i % 3], roughness: 0.6
      }));
    f.position.set(-0.7 + i * 0.35, 0.98, 0.1);
    g.add(f);
  }
  g.add(shadowPlane(2.6, 1.8));
  g.position.set(x, 0, z);
  g.rotation.y = rot || 0;
  return g;
}

function lightString(z, y, x0, x1, n) {
  const g = new THREE.Group();
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const x = lerp(x0, x1, t);
    const sag = Math.sin(Math.PI * t) * 0.6;
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), glowing);
    b.position.set(x, y - sag, z);
    g.add(b);
  }
  const wire = new THREE.Mesh(
    new THREE.CylinderGeometry(0.012, 0.012, Math.abs(x1 - x0), 4),
    new THREE.MeshStandardMaterial({ color: 0x2a1a12 })
  );
  wire.rotation.z = Math.PI / 2;
  wire.position.set((x0 + x1) / 2, y - 0.14, z);
  g.add(wire);
  return g;
}

/* orqa fon: rastalar, daraxtlar va belgi */
const signSprite = labelSprite('ONE BEKAT', {
  size: 70, w: 512, h: 128, bg: 'rgba(24,14,9,.9)', color: 'rgba(255,215,154,1)', radius: 26, sx: 1.15
});
backdrop.add(signSprite);
for (let i = 0; i < 5; i++) backdrop.add(stall(-5.4 + i * 2.7, -1.6, 0));
backdrop.add(tree(-7.0, -1.5, 1.0));
backdrop.add(tree(7.0, -1.5, 1.0));
backdrop.add(lantern(-5.75, -0.4, 0.95));
backdrop.add(lantern(5.75, -0.4, 0.95));
backdrop.add(lightString(-1.3, 3.5, -7.0, 7.0, 16));
backdrop.add(lightString(-3.4, 3.9, -7.0, 7.0, 16));

/* pastdagi dekor */
props.add(lantern(-5.9, 1.4, 1));
props.add(lantern(5.9, 1.4, 1));
props.add(lantern(-6.1, 8.6, 1));
props.add(lantern(6.1, 8.6, 1));
props.add(tree(-6.5, 5.4, 0.85));
props.add(tree(6.5, 5.4, 0.85));

function bench(x, z) {
  const g = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: 0x7a4a28, roughness: 0.85 });
  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.12, 0.5), wood);
  seat.position.y = 0.42;
  g.add(seat);
  const back = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.42, 0.1), wood);
  back.position.set(0, 0.66, -0.22);
  g.add(back);
  for (const dx of [-0.6, 0.6]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.42, 0.4), wood);
    leg.position.set(dx, 0.21, 0);
    g.add(leg);
  }
  g.add(shadowPlane(1.8, 0.9));
  g.position.set(x, 0, z);
  return g;
}
props.add(bench(4.6, 8.5));
props.add(bench(-4.6, 8.5));

function crate(x, z, sc) {
  const m = new THREE.Mesh(
    new THREE.BoxGeometry(0.62 * sc, 0.62 * sc, 0.62 * sc),
    new THREE.MeshStandardMaterial({ color: 0x8a5a2e, roughness: 0.9 })
  );
  m.position.set(x, 0.31 * sc, z);
  m.rotation.y = Math.random();
  props.add(m);
}
crate(5.3, 6.5, 1); crate(5.6, 7.2, 0.8); crate(-5.4, 6.7, 0.9); crate(-5.7, 7.3, 0.7);

/* pastdagi to'siq */
const fenceMat = new THREE.MeshStandardMaterial({ color: 0x6b4227, roughness: 0.9 });
for (let i = 0; i < 10; i++) {
  const p3 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.8, 0.12), fenceMat);
  p3.position.set(-6.0 + i * 1.34, 0.4, 9.9);
  props.add(p3);
}
for (const yy of [0.28, 0.66]) {
  const bar = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.08, 0.08), fenceMat);
  bar.position.set(0.03, yy, 9.9);
  props.add(bar);
}
props.add(lightString(9.6, 2.2, -6.0, 6.0, 12));

/* bekat belgisi (pastda) */
const busStop = new THREE.Group();
const stopPole = new THREE.Mesh(
  new THREE.CylinderGeometry(0.06, 0.06, 2.2, 8),
  new THREE.MeshStandardMaterial({ color: 0x4a2f1e, roughness: 0.8 })
);
stopPole.position.y = 1.1;
busStop.add(stopPole);
const stopSign = labelSprite('BEKAT', { size: 54, w: 192, h: 88, bg: '#c9924a', color: '#2a1a12', radius: 20, sx: 0.74 });
stopSign.position.set(0, 2.24, 0);
busStop.add(stopSign);
busStop.position.set(-5.35, 0, 7.6);
props.add(busStop);

/* lot chuqurligini darajaga moslash */
function setLotDepth(zBack) {
  const d = Math.max(3.2, Math.abs(Z_FRONT - zBack));
  lotMesh.geometry.dispose();
  lotMesh.geometry = new THREE.PlaneGeometry(LOTW + 0.7, d);
  lotMesh.position.set(0, 0.006, Z_FRONT - d / 2);
  kerbBack.position.set(0, 0.13, Z_FRONT - d - 0.25);
  kerbBack.geometry.dispose();
  kerbBack.geometry = new THREE.BoxGeometry(LOTW + 1.6, 0.26, 0.5);
  kerbL.position.set(-LOTW / 2 - 0.6, 0.13, Z_FRONT - d / 2);
  kerbR.position.set(LOTW / 2 + 0.6, 0.13, Z_FRONT - d / 2);
  for (const k of [kerbL, kerbR]) {
    k.geometry.dispose();
    k.geometry = new THREE.BoxGeometry(0.5, 0.26, d + 0.5);
  }
  backdrop.position.z = Z_FRONT - d - 0.55;
  signSprite.position.set(0, 2.9, 0.6);
  FIT_Z0 = Z_FRONT - d - 1.6;
  fitCamera();
}
setLotDepth(-9.15);

/* ------------------------------------------------------------ matn sprite */
function labelSprite(text, opts) {
  const o = opts || {};
  const size = o.size || 64;
  const w = o.w || 128, h = o.h || 64;
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const g = cv.getContext('2d');
  if (o.bg) {
    g.fillStyle = o.bg;
    const r = o.radius || 18;
    g.beginPath();
    g.roundRect ? g.roundRect(4, 4, w - 8, h - 8, r) : g.rect(4, 4, w - 8, h - 8);
    g.fill();
  }
  g.fillStyle = o.color || '#fff';
  g.font = `800 ${size}px -apple-system,Segoe UI,Roboto,sans-serif`;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, w / 2, h / 2 + (o.dy || 0));
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false });
  const sp = new THREE.Sprite(mat);
  const sx = (o.sx || 1);
  sp.scale.set((w / h) * sx, sx, 1);
  sp.renderOrder = 5;
  return sp;
}

/* ------------------------------------------------------------ mashina */
const VEH_HL = E.HL, VEH_HW = E.HW;
const bodyGeo = new THREE.BoxGeometry(1.4, 0.56, 2.35);
const roofGeo = new THREE.BoxGeometry(1.24, 0.44, 1.25);
const glassGeo = new THREE.BoxGeometry(1.26, 0.3, 0.1);
const wheelGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.18, 10);
const wheelMat = new THREE.MeshStandardMaterial({ color: 0x18120e, roughness: 0.85 });
const glassMat = new THREE.MeshStandardMaterial({ color: 0x2a3a44, roughness: 0.12, metalness: 0.75 });
const lightMat = new THREE.MeshStandardMaterial({ color: 0xfff2cc, emissive: 0xffd27a, emissiveIntensity: 1.1 });
const tailMat = new THREE.MeshStandardMaterial({ color: 0xff5a3c, emissive: 0xcc2500, emissiveIntensity: 0.8 });

const arrowShape = (() => {
  const s = new THREE.Shape();
  s.moveTo(0, 0.34); s.lineTo(0.3, -0.16); s.lineTo(0.11, -0.06); s.lineTo(0.11, -0.3);
  s.lineTo(-0.11, -0.3); s.lineTo(-0.11, -0.06); s.lineTo(-0.3, -0.16); s.closePath();
  return new THREE.ShapeGeometry(s);
})();

function makeVehicle(v, big) {
  const g = new THREE.Group();
  const col = new THREE.Color(E.COLORS[v.c] ? E.COLORS[v.c].hex : 0xcccccc);
  const mat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.28, metalness: 0.35 });
  const long = 1 + (v.cap >= 10 ? 0.22 : v.cap >= 6 ? 0.1 : 0);
  const body = new THREE.Mesh(bodyGeo, mat);
  body.position.y = 0.55;
  body.scale.z = long;
  g.add(body);

  const roof = new THREE.Mesh(roofGeo, mat);
  roof.position.set(0, 0.98, -0.1 * long);
  roof.scale.z = long;
  g.add(roof);

  const glassF = new THREE.Mesh(glassGeo, glassMat);
  glassF.position.set(0, 0.98, 0.56 * long);
  g.add(glassF);
  const glassB = new THREE.Mesh(glassGeo, glassMat);
  glassB.position.set(0, 0.98, -0.72 * long);
  g.add(glassB);

  for (const [dx, dz] of [[-0.73, 0.78], [0.73, 0.78], [-0.73, -0.78], [0.73, -0.78]]) {
    const w = new THREE.Mesh(wheelGeo, wheelMat);
    w.rotation.z = Math.PI / 2;
    w.position.set(dx, 0.24, dz * long);
    g.add(w);
  }
  for (const dx of [-0.42, 0.42]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.16, 0.08), lightMat);
    hl.position.set(dx, 0.58, 1.18 * long);
    g.add(hl);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.07), tailMat);
    tl.position.set(dx, 0.58, -1.18 * long);
    g.add(tl);
  }
  /* yo'nalish strelkasi (tomda, tekis) */
  const arrow = new THREE.Mesh(arrowShape, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95 }));
  arrow.rotation.x = -Math.PI / 2;
  arrow.position.set(0, 1.22, 0.12);
  arrow.scale.setScalar(0.85);
  g.add(arrow);

  /* sig'im belgisi */
  const bad = labelSprite(String(v.cap), { size: 74, w: 128, h: 128, bg: 'rgba(20,12,8,.82)', color: '#ffe6b8', radius: 40, sx: 0.62 });
  bad.position.set(0, 1.62, 0);
  g.add(bad);

  const sh = shadowPlane(2.0, 3.0);
  g.add(sh);

  /* yopilgan mashina uchun brezent (rang ko'rinmaydi) */
  if (v.covered) {
    const tarpMat = new THREE.MeshStandardMaterial({ map: texTarp, color: 0xbfa98c, roughness: 0.95 });
    const tarp = new THREE.Mesh(new THREE.BoxGeometry(1.42, 1.0, 2.34 * long), tarpMat);
    tarp.position.y = 0.6;
    tarp.name = 'tarp';
    g.add(tarp);
    const lid = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.14, 1.5 * long), tarpMat);
    lid.position.set(0, 1.16, -0.1);
    lid.name = 'tarp';
    g.add(lid);
    for (const dz of [-0.75, 0.75]) {
      const rope = new THREE.Mesh(
        new THREE.CylinderGeometry(0.035, 0.035, 1.7, 5),
        new THREE.MeshStandardMaterial({ color: 0x3a2418, roughness: 0.9 })
      );
      rope.rotation.z = Math.PI / 2;
      rope.position.set(0, 1.02, dz * long);
      rope.name = 'tarp';
      g.add(rope);
    }
    const q = labelSprite('?', { size: 88, w: 128, h: 128, bg: 'rgba(20,12,8,.85)', color: '#ffd79a', radius: 40, sx: 0.7 });
    q.position.set(0, 1.55, 0);
    q.name = 'qmark';
    g.add(q);
    arrow.visible = false;
    bad.visible = false;
  }
  g.userData.v = v;
  return g;
}

/* ------------------------------------------------------------ yo'lovchi */
const skinMat = new THREE.MeshStandardMaterial({ color: 0xf0c39a, roughness: 0.8 });
const legMat = new THREE.MeshStandardMaterial({ color: 0x2a1a12, roughness: 0.9 });
const headGeo = new THREE.SphereGeometry(0.155, 12, 10);
const torsoGeo = new THREE.CylinderGeometry(0.155, 0.19, 0.36, 10);
const legGeo = new THREE.CylinderGeometry(0.055, 0.05, 0.24, 6);

function makePax(colorIdx) {
  const g = new THREE.Group();
  g.scale.setScalar(1.5);
  const col = new THREE.Color(E.COLORS[colorIdx] ? E.COLORS[colorIdx].hex : 0xcccccc);
  const shirt = new THREE.MeshStandardMaterial({ color: col, roughness: 0.7 });
  const torso = new THREE.Mesh(torsoGeo, shirt);
  torso.position.y = 0.42;
  g.add(torso);
  const head = new THREE.Mesh(headGeo, skinMat);
  head.position.y = 0.74;
  head.scale.setScalar(1.08);
  g.add(head);
  for (const dx of [-0.17, 0.17]) {
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.042, 0.26, 6), shirt);
    arm.position.set(dx, 0.42, 0);
    arm.rotation.z = dx > 0 ? -0.16 : 0.16;
    g.add(arm);
  }
  for (const dx of [-0.06, 0.06]) {
    const l = new THREE.Mesh(legGeo, legMat);
    l.position.set(dx, 0.12, 0);
    g.add(l);
  }
  const sh = shadowPlane(0.5, 0.5);
  g.add(sh);
  g.userData.color = colorIdx;
  return g;
}

/* ------------------------------------------------------------ bekat slotlari */
const bayLayer = new THREE.Group();
scene.add(bayLayer);

function baySlotTexture(locked) {
  return canvasTex(160, 220, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.strokeStyle = locked ? 'rgba(150,120,90,.55)' : 'rgba(255,240,215,.75)';
    g.lineWidth = 10;
    g.setLineDash(locked ? [16, 12] : []);
    const r = 22;
    g.beginPath();
    if (g.roundRect) g.roundRect(12, 12, w - 24, h - 24, r);
    else g.rect(12, 12, w - 24, h - 24);
    g.stroke();
    if (locked) {
      g.fillStyle = 'rgba(20,12,8,.45)';
      g.fillRect(12, 12, w - 24, h - 24);
    }
  });
}
const bayTexOpen = baySlotTexture(false);
const bayTexLocked = baySlotTexture(true);

/* ------------------------------------------------------------ o'yin holati */
let levels = null;
let L = {
  n: 1, lv: null, st: null, bays: [], vehMeshes: [], pax: [],
  busy: false, undo: [], garMeshes: [], levelEarned: 0
};
const tweens = [];
function tween(dur, onUpdate, onDone) {
  return new Promise((res) => {
    tweens.push({ t: 0, dur: Math.max(0.001, dur), onUpdate, onDone: () => { onDone && onDone(); res(); } });
  });
}
function updateTweens(dt) {
  for (let i = tweens.length - 1; i >= 0; i--) {
    const tw = tweens[i];
    tw.t += dt;
    const p = clamp(tw.t / tw.dur, 0, 1);
    tw.onUpdate && tw.onUpdate(p);
    if (p >= 1) { tweens.splice(i, 1); tw.onDone && tw.onDone(); }
  }
}

/* ------------------------------------------------------------ kamera moslash */
function fitCamera() {
  const w = renderer.domElement.clientWidth || window.innerWidth;
  const h = renderer.domElement.clientHeight || window.innerHeight;
  const aspect = w / h;
  camera.updateMatrixWorld();
  const inv = new THREE.Matrix4().copy(camera.matrixWorldInverse);
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  const z0 = FIT_Z0, z1 = 9.9;
  const pts = [
    [-5.9, 0, z0], [5.9, 0, z0], [-5.9, 0, z1], [5.9, 0, z1],
    [-5.9, 2.2, z0], [5.9, 2.2, z0], [-5.9, 2.2, z1], [5.9, 2.2, z1]
  ];
  const v = new THREE.Vector3();
  for (const p of pts) {
    v.set(p[0], p[1], p[2]).applyMatrix4(inv);
    minX = Math.min(minX, v.x); maxX = Math.max(maxX, v.x);
    minY = Math.min(minY, v.y); maxY = Math.max(maxY, v.y);
  }
  const padX = 1.02, padY = 1.0;
  let cw = (maxX - minX) * padX, ch = (maxY - minY) * padY;
  const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2;
  if (cw / ch < aspect) cw = ch * aspect; else ch = cw / aspect;
  camera.left = cx - cw / 2; camera.right = cx + cw / 2;
  camera.top = cy + ch / 2; camera.bottom = cy - ch / 2;
  camera.updateProjectionMatrix();
}

function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.updateProjectionMatrix();
  fitCamera();
}
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', () => setTimeout(resize, 120));

/* ------------------------------------------------------------ bekatlar qurish */
function buildBays() {
  while (bayLayer.children.length) {
    const c = bayLayer.children.pop();
    bayLayer.remove(c);
  }
  const n = E.bayCount(L.st);
  const total = n * BAY_DX;
  const x0 = -total / 2 + BAY_DX / 2;
  for (let i = 0; i < n; i++) {
    const x = x0 + i * BAY_DX;
    const plane = new THREE.Mesh(
      new THREE.PlaneGeometry(1.62, 2.9),
      new THREE.MeshBasicMaterial({
        map: E.bayLocked(L.st, i) ? bayTexLocked : bayTexOpen,
        transparent: true, depthWrite: false
      })
    );
    plane.rotation.x = -Math.PI / 2;
    plane.position.set(x, 0.02, BAY_Z);
    plane.renderOrder = 2;
    bayLayer.add(plane);

    if (E.bayLocked(L.st, i)) {
      const remain = (function () {
        for (const [idx, need] of L.lv.locked) if (idx === i) return need - L.st.departed;
        return 0;
      })();
      const lk = labelSprite(String(Math.max(0, remain)), {
        size: 64, w: 128, h: 128, bg: 'rgba(20,12,8,.9)', color: '#ffd79a', radius: 44, sx: 0.62
      });
      lk.position.set(x, 0.9, BAY_Z);
      bayLayer.add(lk);
      const lock = labelSprite('🔒', { size: 60, w: 128, h: 128, sx: 0.5 });
      lock.position.set(x, 1.5, BAY_Z);
      bayLayer.add(lock);
    } else {
      const num = labelSprite(String(i + 1), {
        size: 66, w: 128, h: 128, color: 'rgba(255,240,215,.42)', sx: 0.42
      });
      num.position.set(x, 0.06, BAY_Z + 1.62);
      num.material.rotation = 0;
      bayLayer.add(num);
    }
  }
}

function bayPos(i) {
  const n = E.bayCount(L.st);
  const total = n * BAY_DX;
  const x0 = -total / 2 + BAY_DX / 2;
  return new THREE.Vector3(x0 + i * BAY_DX, 0, BAY_Z);
}

/* ------------------------------------------------------------ mashina obyektlari */
function clearVehicles() {
  for (const g of L.vehMeshes) if (g) scene.remove(g);
  L.vehMeshes = [];
  for (const g of L.garMeshes) if (g) scene.remove(g);
  L.garMeshes = [];
}
function buildVehicles() {
  clearVehicles();
  L.lv.veh.forEach((v) => {
    const g = makeVehicle(v);
    g.position.set(v.x, 0, v.z);
    g.rotation.y = v.a;
    g.userData.baseA = v.a;
    g.userData.pickable = true;
    scene.add(g);
    L.vehMeshes.push(g);
  });
  /* garajlar */
  L.lv.gar.forEach((g, gi) => {
    const grp = new THREE.Group();
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(2.9, 1.5, 2.5),
      new THREE.MeshStandardMaterial({ color: 0x5a3a24, roughness: 0.9 })
    );
    box.position.y = 0.75;
    grp.add(box);
    const mouth = new THREE.Mesh(
      new THREE.PlaneGeometry(2.3, 1.25),
      new THREE.MeshBasicMaterial({ color: 0x150d07 })
    );
    mouth.position.set(0, 0.68, 1.26);
    grp.add(mouth);
    const awning = new THREE.Mesh(
      new THREE.BoxGeometry(3.05, 0.16, 1.0),
      new THREE.MeshStandardMaterial({ map: texStripe, roughness: 0.7 })
    );
    awning.position.set(0, 1.62, 1.1);
    awning.rotation.x = 0.16;
    grp.add(awning);
    const sign = labelSprite('GARAJ', { size: 44, w: 160, h: 56, bg: 'rgba(20,12,8,.85)', color: '#ffd79a', radius: 16, sx: 0.36 });
    sign.position.set(0, 2.05, 1.1);
    grp.add(sign);
    grp.position.set(g.x, 0, g.z);
    grp.userData.garage = gi;
    scene.add(grp);
    L.garMeshes.push(grp);
  });
}

/* garaj ichidagi mashinalar soni belgisi */
function refreshGarageBadges() {
  L.lv.gar.forEach((g, gi) => {
    const grp = L.garMeshes[gi];
    if (!grp) return;
    let old = grp.getObjectByName('cnt');
    if (old) grp.remove(old);
    const left = L.lv.veh.filter((v) => v.g === gi && L.st.lot[v.id]).length;
    const sp = labelSprite(String(left), {
      size: 60, w: 128, h: 128, bg: 'rgba(20,12,8,.9)', color: '#ffe6b8', radius: 44, sx: 0.5
    });
    sp.name = 'cnt';
    sp.position.set(0, 1.0, 1.36);
    grp.add(sp);
  });
}

/* ------------------------------------------------------------ navbat (yo'lovchilar) */
const PAX_VISIBLE = 8;
const PAX_X0 = -2.9, PAX_DX = 0.83, PAX_Z = 7.1;
const paxLayer = new THREE.Group();
scene.add(paxLayer);

function paxTargetX(i) { return PAX_X0 + i * PAX_DX; }

function clearPax() {
  while (paxLayer.children.length) {
    const c = paxLayer.children.pop();
    paxLayer.remove(c);
  }
  L.pax = [];
}
function buildPax(instant) {
  clearPax();
  const q = L.st.queue;
  const left = q.length - L.st.qpos;
  const n = Math.min(PAX_VISIBLE, left);
  for (let i = 0; i < n; i++) {
    const m = makePax(q[L.st.qpos + i]);
    m.position.set(paxTargetX(i), 0, PAX_Z);
    m.userData.home = i;
    paxLayer.add(m);
    L.pax.push(m);
  }
  let badge = paxLayer.getObjectByName('more');
  if (badge) paxLayer.remove(badge);
  if (left > PAX_VISIBLE) {
    badge = labelSprite('+' + (left - PAX_VISIBLE), {
      size: 54, w: 128, h: 74, bg: 'rgba(20,12,8,.85)', color: '#ffe6b8', radius: 24, sx: 0.6
    });
    badge.name = 'more';
    badge.position.set(paxTargetX(PAX_VISIBLE) + 0.1, 0.75, PAX_Z);
    paxLayer.add(badge);
  }
}
function refreshPaxBadge() {
  const left = L.st.queue.length - L.st.qpos;
  const badge = paxLayer.getObjectByName('more');
  if (left > PAX_VISIBLE) {
    if (badge) paxLayer.remove(badge);
    const b = labelSprite('+' + (left - PAX_VISIBLE), {
      size: 54, w: 128, h: 74, bg: 'rgba(20,12,8,.85)', color: '#ffe6b8', radius: 24, sx: 0.6
    });
    b.name = 'more';
    b.position.set(paxTargetX(PAX_VISIBLE) + 0.1, 0.75, PAX_Z);
    paxLayer.add(b);
  } else if (badge) paxLayer.remove(badge);
}
function relayoutPax(dur) {
  L.pax.forEach((m, i) => {
    const tx = paxTargetX(i);
    const sx = m.position.x;
    if (Math.abs(sx - tx) > 0.001) {
      tween(dur || 0.2, (p) => { m.position.x = lerp(sx, tx, easeOut(p)); });
    }
  });
}

/* ------------------------------------------------------------ animatsiyalar */
function pathLen(pts) {
  let d = 0;
  for (let i = 1; i < pts.length; i++) d += pts[i].distanceTo(pts[i - 1]);
  return d;
}

function driveAlong(mesh, pts, speed) {
  const ptsV = pts.map((p) => p.clone());
  const curve = new THREE.CatmullRomCurve3(ptsV, false, 'catmullrom', 0.4);
  const len = Math.max(0.6, curve.getLength());
  const dur = clamp(len / (speed || 9), 0.18, 1.4);
  const par = { p: 0 };
  return tween(dur, (p) => {
    const t = easeInOut(p);
    const pos = curve.getPoint(t);
    const tan = curve.getTangent(Math.min(0.999, t + 0.001));
    mesh.position.copy(pos);
    mesh.rotation.y = Math.atan2(tan.x, tan.z);
  });
}

function exitPointFor(v) {
  const d = E.dirOf(v.a);
  const t = E.rayExit(v.x, v.z, v.a) + 1.6;
  return new THREE.Vector3(v.x + d.x * t, 0, v.z + d.z * t);
}

async function animTake(vi, bayIdx, v) {
  const mesh = L.vehMeshes[vi];
  if (!mesh) return;
  sfx.engine();
  haptic('light');
  const d = E.dirOf(v.a);
  const exitP = exitPointFor(v);
  const bp = bayPos(bayIdx);
  const mid1 = new THREE.Vector3(exitP.x + d.x * 1.1, 0, exitP.z + d.z * 1.1);
  const mid2 = new THREE.Vector3(bp.x + (Math.abs(exitP.x - bp.x) > 2 ? 0 : 0), 0, bp.z - 2.4);
  const pts = [new THREE.Vector3(v.x, 0, v.z), exitP, mid1, mid2, bp];
  /* ortiqcha burilishlarni yumshatamiz */
  await driveAlong(mesh, pts, 11);
  mesh.position.copy(bp);
  mesh.rotation.y = 0;
  sfx.horn(v.c);
  /* yopilgan mashina ochiladi */
  if (v.covered) {
    const tarp = mesh.getObjectByName('tarp');
    const qm = mesh.getObjectByName('qmark');
    if (tarp) {
      await tween(0.28, (p) => {
        tarp.scale.set(1, 1 - p, 1);
        tarp.position.y = 0.7 - p * 0.5;
        if (qm) qm.material.opacity = 1 - p;
      });
      tarp.visible = false;
      if (qm) qm.visible = false;
    }
    mesh.children.forEach((c) => {
      if (c.isMesh && c.material && c.material.map === texStripe) c.visible = false;
    });
    /* strelka va sig'imni qaytaramiz */
    mesh.children.forEach((c) => {
      if (c.isMesh && c.material && c.material.color && c.geometry === arrowShape) c.visible = true;
    });
    const arrow = mesh.children.find((c) => c.isMesh && c.geometry === arrowShape);
    if (arrow) arrow.visible = true;
    const badge = mesh.children.find((c) => c.isSprite && c.position.y > 1.5);
    if (badge) badge.visible = true;
  }
}

async function animBoard(vi, bayIdx, color, n, dur) {
  const mesh = L.vehMeshes[vi];
  const bp = bayPos(bayIdx);
  const moves = [];
  for (let k = 0; k < n; k++) {
    const m = L.pax.shift();
    if (!m) break;
    moves.push((async (mm, delay, off) => {
      await sleep(delay);
      sfx.hop(color);
      const from = mm.position.clone();
      const to = new THREE.Vector3(bp.x + off * 0.34, 0.62, bp.z - 0.55 + off * 0.12);
      const mid = new THREE.Vector3((from.x + to.x) / 2, 1.15, (from.z + to.z) / 2);
      await tween(dur, (p) => {
        const t = easeOut(p);
        const x = lerp(from.x, to.x, t), z = lerp(from.z, to.z, t);
        const y = lerp(from.y, to.y, t) + Math.sin(Math.PI * t) * 0.55;
        mm.position.set(x, y, z);
        mm.scale.setScalar(1 - t * 0.55);
      });
      paxLayer.remove(mm);
    })(m, (k % 3) * 0.06, (k % 4) - 1.5));
  }
  await Promise.all(moves);
  relayoutPax(0.18);
  buildPaxFill();
  refreshPaxBadge();
  updateHud();
}

function buildPaxFill() {
  /* navbatda ko'rinadigan slotlarni to'ldiramiz */
  const need = Math.min(PAX_VISIBLE, L.st.queue.length - L.st.qpos);
  while (L.pax.length < need) {
    const i = L.pax.length;
    const color = L.st.queue[L.st.qpos + i];
    const m = makePax(color);
    m.position.set(paxTargetX(i) + 0.5, 0, PAX_Z);
    m.scale.setScalar(0.01);
    paxLayer.add(m);
    L.pax.push(m);
    const target = paxTargetX(i);
    tween(0.2, (p) => {
      m.scale.setScalar(clamp(p * 1.4, 0.01, 1));
      m.position.x = lerp(target + 0.5, target, p);
    });
  }
}

async function animDepart(vi, bayIdx) {
  const mesh = L.vehMeshes[vi];
  if (!mesh) return;
  sfx.depart();
  L.levelEarned += 2;
  const bp = bayPos(bayIdx);
  await driveAlong(mesh, [new THREE.Vector3(bp.x, 0, bp.z), new THREE.Vector3(bp.x, 0, 13.5)], 16);
  mesh.visible = false;
}

/* ------------------------------------------------------------ event o'ynatish */
async function playEvents(evs) {
  if (!evs || !evs.length) return;
  L.busy = true;
  let i = 0;
  while (i < evs.length) {
    const e = evs[i];
    const v = L.lv.veh[e.v];
    if (e.t === 'take') {
      await animTake(e.v, e.bay, v);
      i++;
    } else if (e.t === 'board') {
      /* ketma-ket board'larni guruhlaymiz */
      let n = 0, j = i, color = e.color, bay = e.bay, vi = e.v;
      while (j < evs.length && evs[j].t === 'board' && evs[j].bay === bay && evs[j].v === vi) { n++; j++; }
      await animBoard(vi, bay, color, n, 0.3);
      i = j;
    } else if (e.t === 'depart') {
      await animDepart(e.v, e.bay);
      i++;
    } else if (e.t === 'win') {
      i++;
    } else if (e.t === 'stuck') {
      i++;
    } else i++;
  }
  refreshGarageBadges();
  updateHud();
  L.busy = false;
  if (L.st.status === 'win') onWin();
  else if (L.st.status === 'stuck') onStuck();
}

/* ------------------------------------------------------------ HUD */
function updateHud() {
  const left = L.st ? L.st.queue.length - L.st.qpos : 0;
  $('paxLeft').textContent = left;
  $('coins').textContent = progress.coins;
  $('coins2').textContent = progress.coins;
  const tag = $('levelTag');
  if (tag.firstChild) tag.firstChild.nodeValue = 'Daraja ' + L.n + ' ';
  tag.querySelector('small').textContent = "Navbat: " + left;
  const stx = L.st;
  $('tUndo').classList.toggle('disabled', progress.coins < 15 || L.undo.length === 0);
  $('tShuffle').classList.toggle('disabled', progress.coins < 20);
  $('tBay').classList.toggle('disabled', !stx || progress.coins < 30 || stx.extra >= 2);
}

let toastTimer = null;
function toast(msg) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('on'), 1600);
}

/* ------------------------------------------------------------ ta'sir */
function highlightBlockers(vi) {
  const v = L.lv.veh[vi];
  const cor = E.corridor(v);
  const blockers = [];
  for (const j of E.lotList(L.st)) {
    if (j === vi) continue;
    const o = L.lv.veh[j];
    if (E.obbHit(cor, { x: o.x, z: o.z, a: o.a, hl: E.HL, hw: E.HW })) blockers.push(j);
  }
  blockers.forEach((j) => {
    const m = L.vehMeshes[j];
    if (!m) return;
    const roots = [];
    m.traverse((c) => { if (c.isMesh && c.material && c.material.emissive) roots.push(c.material); });
    const mats = roots;
    tween(0.62, (p) => {
      const k = Math.sin(p * Math.PI * 3) * (1 - p);
      mats.forEach((mat) => { mat.emissive.setHex(0xff2200); mat.emissiveIntensity = Math.max(0, k) * 1.4; });
    }, () => mats.forEach((mat) => { mat.emissiveIntensity = 0; }));
  });
}

/* ------------------------------------------------------------ harakatlar */
function snapshot() {
  L.undo.push(E.deepClone(L.st));
  if (L.undo.length > 24) L.undo.shift();
}

function tryTake(vi) {
  if (L.busy || !L.st || L.st.status !== 'play') return;
  const v = L.lv.veh[vi];
  if (!E.inLot(L.st, vi)) {
    toast('Bu mashina garajda');
    return;
  }
  if (E.freeBay(L.st) < 0) {
    sfx.err(); haptic('err');
    toast("Bekatlar to'ldi");
    if (L.st.bays.every((b) => b) && E.legalMoves(L.st).length === 0) onStuck();
    return;
  }
  if (!E.pathClear(L.st, vi)) {
    sfx.err(); haptic('err');
    toast("Yo'li to'silgan — to'siqni olib tashlang");
    const m = L.vehMeshes[vi];
    if (m) tween(0.3, (p) => { m.position.x = v.x + Math.sin(p * Math.PI * 6) * 0.06 * (1 - p); },
      () => { m.position.x = v.x; });
    highlightBlockers(vi);
    return;
  }
  snapshot();
  const r = E.take(L.st, vi);
  if (!r.ok) { L.undo.pop(); return; }
  L.st = r.st;
  playEvents(r.ev);
}

function doUndo() {
  if (L.busy) return;
  if (!L.undo.length) { toast('Orqaga qaytarish yo\'q'); return; }
  if (progress.coins < 15) { toast('Tangalar yetmaydi'); sfx.err(); return; }
  progress.coins -= 15;
  sfx.coin();
  L.st = L.undo.pop();
  syncAll();
  persist();
  updateHud();
  toast('Orqaga qaytarildi');
}

function doShuffle() {
  if (L.busy) return;
  if (progress.coins < 20) { toast('Tangalar yetmaydi'); sfx.err(); return; }
  progress.coins -= 20;
  snapshot();
  const r = E.shuffleColors(L.st, E.makeRng(Date.now() & 0xffff));
  L.st = r.st;
  syncAll();
  persist();
  updateHud();
  sfx.coin();
  toast('Ranglar aralashtirildi');
  if (L.st.status === 'win') onWin();
  else if (L.st.status === 'stuck') onStuck();
}

function doExtraBay() {
  if (L.busy) return;
  if (progress.coins < 30) { toast('Tangalar yetmaydi'); sfx.err(); return; }
  const r = E.extraBay(L.st);
  if (!r.ok) { toast("Qo'shimcha bekat qo'shib bo'lmaydi"); return; }
  progress.coins -= 30;
  snapshot();
  L.st = r.st;
  buildBays();
  syncAll();
  persist();
  updateHud();
  sfx.coin();
  toast("Qo'shimcha bekat ochildi");
  if (L.st.status === 'win') onWin();
}

/* holatni vizualga to'liq moslashtirish (undo / daraja yuklash) */
function syncAll() {
  const st = L.st;
  /* mashinalar */
  L.lv.veh.forEach((v, i) => {
    const m = L.vehMeshes[i];
    if (!m) return;
    const inBayIdx = st.bays.findIndex((b) => b && b.v === i);
    if (inBayIdx >= 0) {
      m.visible = true;
      m.position.copy(bayPos(inBayIdx));
      m.rotation.y = 0;
      if (v.covered) {
        const tarp = m.getObjectByName('tarp');
        if (tarp) tarp.visible = false;
        const qm = m.getObjectByName('qmark');
        if (qm) qm.visible = false;
        const arrow = m.children.find((c) => c.isMesh && c.geometry === arrowShape);
        if (arrow) arrow.visible = true;
        const badge = m.children.find((c) => c.isSprite && c.position.y > 1.5);
        if (badge) badge.visible = true;
      }
    } else if (E.inLot(st, i)) {
      m.visible = true;
      m.position.set(v.x, 0, v.z);
      m.rotation.y = v.a;
      if (v.covered && !st.revealed[i]) {
        const tarp = m.getObjectByName('tarp');
        if (tarp) { tarp.visible = true; tarp.scale.set(1, 1, 1); tarp.position.y = 0.7; }
        const qm = m.getObjectByName('qmark');
        if (qm) { qm.visible = true; qm.material.opacity = 1; }
        const arrow = m.children.find((c) => c.isMesh && c.geometry === arrowShape);
        if (arrow) arrow.visible = false;
        const badge = m.children.find((c) => c.isSprite && c.position.y > 1.5);
        if (badge) badge.visible = false;
      }
    } else {
      m.visible = false;
    }
  });
  refreshGarageBadges();
  buildPaxFill();
  refreshPaxBadge();
  updateHud();
}

/* ------------------------------------------------------------ daraja yuklash */
function startLevel(n) {
  n = clamp(n, 1, 200);
  const raw = levels[n - 1];
  const lv = E.makeLevel(raw);
  L.n = n;
  L.lv = lv;
  L.st = E.createState(lv);
  E.settle(L.st, []);
  L.undo = [];
  L.busy = false;
  L.winShown = false;
  L.levelEarned = 0;
  let deepest = -2.2;
  lv.veh.forEach((v) => { if (v.z < deepest) deepest = v.z; });
  lv.gar.forEach((g) => { if (g.z - 1.35 < deepest) deepest = g.z - 1.35; });
  setLotDepth(clamp(deepest - 2.0, -9.15, -3.5));
  buildVehicles();
  buildBays();
  buildPax(true);
  syncAll();
  updateHud();
  showScreen('game');
  const tut = loadTut();
  if (!tut.rules) { markTut('rules'); showTutorial('rules'); }
  else {
    const feats = levelFeatures(lv);
    for (const f of feats) {
      if (!tut[f]) { markTut(f); showTutorial(f); break; }
    }
  }
}

function levelFeatures(lv) {
  const out = [];
  if (lv.veh.some((v) => v.covered)) out.push('covered');
  if (lv.gar.length) out.push('garage');
  if (lv.locked.length) out.push('locked');
  return out;
}

function loadTut() {
  try { return JSON.parse(localStorage.getItem(K_TUT) || '{}'); } catch (e) { return {}; }
}
function markTut(k) {
  const t = loadTut(); t[k] = 1;
  try { localStorage.setItem(K_TUT, JSON.stringify(t)); } catch (e) {}
}

/* ------------------------------------------------------------ ekranlar */
function showScreen(name) {
  $('scMenu').classList.toggle('on', name === 'menu');
  $('scLevels').classList.toggle('on', name === 'levels');
  const inGame = name === 'game';
  $('hud').style.display = inGame ? 'flex' : 'none';
  $('tools').style.display = inGame ? 'flex' : 'none';
  $('levelTag').style.display = inGame ? 'block' : 'none';
  if (name === 'menu') refreshMenu();
  if (name === 'levels') buildLevelGrid();
}

function refreshMenu() {
  $('menuLevel').textContent = progress.level;
  $('menuCoins').textContent = progress.coins;
  $('menuDone').textContent = Object.keys(progress.cleared).length;
  $('btnPlay').textContent = progress.level > 1 ? 'Davom etish — ' + progress.level : 'Boshlash';
  $('coins').textContent = progress.coins;
}

function buildLevelGrid() {
  const g = $('lvGrid');
  g.innerHTML = '';
  for (let n = 1; n <= 200; n++) {
    const d = document.createElement('div');
    const unlocked = n <= progress.level;
    d.className = 'lv' + (progress.cleared[n] ? ' done' : '') + (unlocked ? '' : ' locked') +
      (n === progress.level ? ' next' : '');
    d.textContent = n;
    if (!unlocked) {
      const s = document.createElement('small');
      s.textContent = '🔒';
      d.appendChild(s);
    }
    d.addEventListener('click', () => {
      if (!unlocked) { toast('Avval oldingi darajalarni o\'ting'); return; }
      startLevel(n);
    });
    g.appendChild(d);
  }
  requestAnimationFrame(() => {
    const next = g.querySelector('.lv.next');
    if (next) next.scrollIntoView({ block: 'center' });
  });
}

/* ------------------------------------------------------------ modal */
let modalCb = null;
function showModal(title, text, mainLabel, altLabel, onMain, onAlt, big) {
  $('mTitle').textContent = title;
  $('mText').innerHTML = text;
  const b = $('mBig');
  if (big) { b.style.display = 'block'; b.textContent = big; } else b.style.display = 'none';
  $('modal').classList.add('on');
  if (altLabel) {
    $('mRow1').style.display = 'none';
    $('mRow2').style.display = 'flex';
    $('mMain').textContent = mainLabel;
    $('mAlt').textContent = altLabel;
    $('mMain').onclick = () => { $('modal').classList.remove('on'); onMain && onMain(); };
    $('mAlt').onclick = () => { $('modal').classList.remove('on'); onAlt && onAlt(); };
  } else {
    $('mRow1').style.display = 'flex';
    $('mRow2').style.display = 'none';
    $('mOk').textContent = mainLabel || 'Tushunarli';
    $('mOk').onclick = () => { $('modal').classList.remove('on'); onMain && onMain(); };
  }
}

const TUTS = {
  rules: {
    t: "Qanday o'ynaladi?",
    x: "Mashinaga bosing — <b>yo'li bo'sh bo'lsa</b> u bekatga chiqadi.<br><br>" +
       "Navbatning boshidagi yo'lovchilar <b>o'z rangidagi</b> mashinaga chiqadi.<br><br>" +
       "Mashina to'la bo'lsa — jo'naydi va bekat bo'shaydi.<br><br>" +
       "Navbat bo'shasa — <b>yutasiz</b>. Bekatlar to'lib qolsa va hech kim chiqa olmasa — <b>yutqazasiz</b>."
  },
  covered: {
    t: "Yopilgan mashina",
    x: "Brezent bilan yopilgan mashinaning rangi <b>bekatga kirganda</b> ochiladi. Sig'imi ham keyin ma'lum bo'ladi — tavakkal qiling yoki boshqa mashinadan boshlang."
  },
  garage: {
    t: 'Garaj',
    x: "Garajdagi mashinalar <b>birma-bir</b> chiqadi. Garaj oldidagi mashinaga bosing — u bekatga boradi, keyingisi esa garajdan chiqadi."
  },
  locked: {
    t: 'Qulflangan bekat',
    x: "Qulflangan bekat ustidagi raqam — <b>nechta mashina jo'nashi</b> kerakligi. Shundan keyin bekat ochiladi va joy ko'payadi."
  }
};
function showTutorial(key) {
  const t = TUTS[key];
  if (!t) return;
  sfx.horn(3);
  showModal(t.t, t.x, 'Tushunarli', null, null, null);
}

/* ------------------------------------------------------------ natijalar */
function onWin() {
  if (L.busy || L.winShown) return;
  L.busy = true;
  L.winShown = true;
  const earned = 2 * L.st.departed + 25;
  progress.coins += earned;
  if (progress.cleared[L.n] !== 1) progress.cleared[L.n] = 1;
  progress.level = Math.max(progress.level, Math.min(200, L.n + 1));
  persist();
  updateHud();
  sfx.win();
  haptic('ok');
  confetti();
  setTimeout(() => {
    L.busy = false;
    showModal('Daraja yakunlandi!',
      "Yo'lovchilar joylashdi. Tangalar: <b>+" + earned + "</b>",
      L.n < 200 ? 'Keyingi daraja' : 'Boshiga qaytish',
      'Darajalar',
      () => { if (L.n < 200) startLevel(L.n + 1); else showScreen('menu'); },
      () => showScreen('levels'),
      '+' + earned);
  }, 780);
}

function onStuck() {
  if (L.busy || L.winShown) return;
  L.busy = true;
  L.winShown = true;
  sfx.lose();
  haptic('err');
  setTimeout(() => {
    L.busy = false;
    showModal("Bekatlar to'ldi",
      "Hamma bekat band va hech kim chiqa olmaydi.<br>Orqaga qaytarish yoki qo'shimcha bekat bilan urinib ko'ring.",
      'Qaytadan', 'Orqaga',
      () => startLevel(L.n),
      () => doUndo());
  }, 520);
}

/* ------------------------------------------------------------ konfetti */
const conf = [];
const confGeo = new THREE.PlaneGeometry(0.14, 0.2);
function confetti() {
  for (let i = 0; i < 90; i++) {
    const c = new THREE.Mesh(confGeo, new THREE.MeshBasicMaterial({
      color: new THREE.Color().setHSL(Math.random(), 0.75, 0.6), side: THREE.DoubleSide, transparent: true
    }));
    c.position.set((Math.random() - 0.5) * 6, 2 + Math.random() * 2, 1 + (Math.random() - 0.5) * 8);
    c.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
    c.userData.v = new THREE.Vector3((Math.random() - 0.5) * 3, 1.5 + Math.random() * 3, (Math.random() - 0.5) * 2);
    c.userData.spin = new THREE.Vector3(Math.random() * 6, Math.random() * 6, Math.random() * 6);
    scene.add(c);
    conf.push(c);
  }
}
function stepConfetti(dt) {
  for (let i = conf.length - 1; i >= 0; i--) {
    const c = conf[i];
    c.userData.v.y -= 6 * dt;
    c.position.addScaledVector(c.userData.v, dt);
    c.rotation.x += c.userData.spin.x * dt;
    c.rotation.y += c.userData.spin.y * dt;
    c.material.opacity = clamp(c.material.opacity - dt * 0.25, 0, 1);
    if (c.position.y < -0.5) {
      scene.remove(c);
      c.material.dispose();
      conf.splice(i, 1);
    }
  }
}

/* ------------------------------------------------------------ render loop */
let lastT = performance.now();
let FRAMES = 0;
function loop(now) {
  FRAMES++;
  const dt = Math.min(0.05, (now - lastT) / 1000);
  lastT = now;
  updateTweens(dt);
  stepConfetti(dt);
  /* yo'lovchilar tebranishi */
  const tsec = now / 1000;
  for (let i = 0; i < L.pax.length; i++) {
    const m = L.pax[i];
    if (m.userData.anim) continue;
    m.position.y = Math.abs(Math.sin(tsec * 2.2 + i * 0.7)) * 0.045;
    m.rotation.z = Math.sin(tsec * 1.6 + i) * 0.03;
  }
  renderer.render(scene, camera);
  requestAnimationFrame(loop);
}

/* ------------------------------------------------------------ input */
const ray = new THREE.Raycaster();
const ndc = new THREE.Vector2();
function pick(ev) {
  const r = renderer.domElement.getBoundingClientRect();
  ndc.x = ((ev.clientX - r.left) / r.width) * 2 - 1;
  ndc.y = -((ev.clientY - r.top) / r.height) * 2 + 1;
  ray.setFromCamera(ndc, camera);
  const objs = L.vehMeshes.filter((m) => m && m.visible);
  const hits = ray.intersectObjects(objs, true);
  for (const h of hits) {
    let o = h.object;
    while (o && o.userData.v === undefined) o = o.parent;
    if (o && o.userData.v) return { kind: 'veh', vi: o.userData.v.id };
  }
  const gh = ray.intersectObjects(L.garMeshes, true);
  for (const h of gh) {
    let o = h.object;
    while (o && o.userData.garage === undefined) o = o.parent;
    if (o && o.userData.garage !== undefined) return { kind: 'garage', gi: o.userData.garage };
  }
  return null;
}

canvas.addEventListener('pointerdown', (ev) => {
  sfx.init();
  if (L.busy || !L.st) return;
  const p = pick(ev);
  if (!p) return;
  if (p.kind === 'veh') tryTake(p.vi);
  else if (p.kind === 'garage') {
    const gi = p.gi;
    const front = L.lv.veh.find((v) => v.g === gi && E.inLot(L.st, v.id));
    if (front) tryTake(front.id);
    else toast('Garaj bo\'sh');
  }
}, { passive: true });

/* ------------------------------------------------------------ UI hodisalari */
$('btnPlay').addEventListener('click', () => { sfx.init(); startLevel(progress.level); });
$('btnLevels').addEventListener('click', () => showScreen('levels'));
$('btnHow').addEventListener('click', () => showModal(TUTS.rules.t, TUTS.rules.x, 'Tushunarli'));
$('btnBackLevels').addEventListener('click', () => showScreen('menu'));
$('btnBack').addEventListener('click', () => { showScreen('menu'); });
$('btnSound').addEventListener('click', () => {
  sfx.on = !sfx.on;
  $('btnSound').textContent = sfx.on ? '🔊' : '🔇';
  if (sfx.on) { sfx.init(); sfx.coin(); }
});
$('tUndo').addEventListener('click', doUndo);
$('tShuffle').addEventListener('click', doShuffle);
$('tBay').addEventListener('click', doExtraBay);

/* ------------------------------------------------------------ start */
async function boot() {
  try {
    const wa = tg();
    if (wa) { wa.ready(); wa.expand(); try { wa.disableVerticalSwipes && wa.disableVerticalSwipes(); } catch (e) {} }
  } catch (e) {}
  loadLocal();
  resize();
  requestAnimationFrame(loop);
  try {
    const r = await fetch('./levels.json', { cache: 'force-cache' });
    levels = await r.json();
  } catch (e) {
    $('boot').innerHTML = '<div>Darajalar yuklanmadi</div>';
    return;
  }
  await pullProgress();
  refreshMenu();
  updateHud();
  $('boot').classList.add('off');
  if (FORCE_LEVEL) startLevel(FORCE_LEVEL);
  else showScreen('menu');
}
boot();

/* test/debug uchun */
async function autoPlay(msBetween) {
  const r = E.solve(L.lv, { budget: 250000 });
  if (!r.ok) return 'no solution';
  for (const vi of r.order) {
    let guard = 0;
    while (L.busy && guard++ < 300) await sleep(80);
    tryTake(vi);
    await sleep(msBetween || 420);
  }
  let g2 = 0;
  while (L.busy && g2++ < 300) await sleep(80);
  return 'done status=' + L.st.status;
}

window.BEKAT = {
  autoPlay,
  dbg: () => ({ frames: FRAMES, err: window.__err || null, busy: L.busy, tweens: tweens.length, pax: L.pax.length, status: L.st && L.st.status, qpos: L.st && L.st.qpos, q: L.st && L.st.queue.length, bays: L.st && L.st.bays.map((b) => (b ? b.v : -1)), undo: L.undo.length }),
  cam: camera, scene, THREE,
  get state() { return L.st; },
  get level() { return L.n; },
  startLevel,
  tryTake,
  stuckTest: () => onStuck(),
  winTest: () => onWin(),
  E
};
