/* =====================================================================
   ONE FUTBOL v2 — katta boshli 3D futbol (Three.js)
   Vizual qayta qurildi: rigli qahramonlar, yaqin yon kamera, hajmli stadion.
   Fizika, hisob va boshqaruv saqlangan.
   ===================================================================== */
import * as THREE from '../assets/three.module.min.js';
import { createMatch, stepMatch, applySnapshot, C as SC, EMPTY_INPUT,
         colliderCircles, resolveBallVsPlayers, ballSubsteps, playerShapes } from './shared/sim.js';
import { Net, defaultUrl } from './net.js';

/* ---------------------------------------------------------------- utils */
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[(Math.random() * arr.length) | 0];
const TAU = Math.PI * 2;
const DEG = Math.PI / 180;

const QS0 = new URLSearchParams(location.search);
const DBG = QS0.get('debug') === '1';
const mark = (m) => { if (DBG) console.log('[boot] ' + m + ' @' + Math.round(performance.now())); };

/* ---------------------------------------------------------------- hooks */
const tgApp = () => (window.Telegram && window.Telegram.WebApp) || null;
function haptic(kind) {
  try {
    const h = tgApp() && tgApp().HapticFeedback;
    if (!h) return;
    if (kind === 'goal') h.notificationOccurred('success');
    else if (kind === 'tap') h.selectionChanged();
    else h.impactOccurred(kind);
  } catch (e) {}
}

/* ---------------------------------------------------------------- sound */
class Sfx {
  constructor() { this.ctx = null; this.master = null; this.crowdGain = null; this.enabled = true; }
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
    const len = this.ctx.sampleRate * 2;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.2; }
    const src = this.ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    const bp = this.ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 700; bp.Q.value = 0.7;
    this.crowdGain = this.ctx.createGain(); this.crowdGain.gain.value = 0.05;
    src.connect(bp).connect(this.crowdGain).connect(this.master);
    src.start();
  }
  tone(freq, dur, type = 'sine', gain = 0.25, slide = 0, delay = 0) {
    if (!this.ctx || !this.enabled) return;
    const t0 = this.ctx.currentTime + delay;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t0);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(this.master);
    o.start(t0); o.stop(t0 + dur + 0.02);
  }
  noise(dur = 0.12, gain = 0.3, freq = 1200, q = 1) {
    if (!this.ctx || !this.enabled) return;
    const t0 = this.ctx.currentTime;
    const n = Math.floor(this.ctx.sampleRate * dur);
    const b = this.ctx.createBuffer(1, n, this.ctx.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = this.ctx.createBufferSource(); s.buffer = b;
    const f = this.ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
    const g = this.ctx.createGain(); g.gain.value = gain;
    s.connect(f).connect(g).connect(this.master);
    s.start(t0);
  }
  kick(p = 1) { this.noise(0.1, 0.32 * p, 950, 1.2); this.tone(150, 0.12, 'triangle', 0.3 * p, -70); }
  head() { this.noise(0.07, 0.2, 1700, 1.6); this.tone(430, 0.07, 'sine', 0.13, -160); }
  whistle() { this.tone(2100, 0.1, 'square', 0.08, 60); this.tone(2400, 0.13, 'square', 0.06, -80, 0.11); }
  goal() {
    [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.3, 'triangle', 0.2, 0, i * 0.08));
    if (this.crowdGain) {
      const g = this.crowdGain.gain, t = this.ctx.currentTime;
      g.cancelScheduledValues(t); g.setValueAtTime(0.3, t); g.linearRampToValueAtTime(0.06, t + 2.6);
    }
  }
  superShot() { this.tone(320, 0.4, 'sawtooth', 0.15, 900); this.noise(0.3, 0.18, 2400, 0.8); }
  jump() { this.tone(560, 0.11, 'sine', 0.14, 240); }
  ui() { this.tone(660, 0.06, 'sine', 0.12); }
}
const sfx = new Sfx();

/* ---------------------------------------------------------------- qahramonlar */
const CHARS = [
  { id: 'bek', name: 'Bekzod', sub: 'Temir bosh', skin: '#f2c39c', hair: '#3a2213', hairType: 'spiky', kit: '#2a5aa8', kit2: '#f0f4ff', boot: '#f7fafc', bootAcc: '#2a5aa8' },
  { id: 'sar', name: 'Sardor', sub: 'Qoya', skin: '#c98f61', hair: '#161210', hairType: 'afro', kit: '#1f7d54', kit2: '#eafff2', boot: '#f7fafc', bootAcc: '#1f7d54' },
  { id: 'jas', name: 'Jasur', sub: 'Chaqmoq', skin: '#f6ceaa', hair: '#f2c531', hairType: 'mohawk', kit: '#a92537', kit2: '#fff3d0', boot: '#ffe9a8', bootAcc: '#e8483c' },
  { id: 'dil', name: 'Dilshod', sub: 'Snayper', skin: '#e0ac82', hair: '#241a14', hairType: 'short', kit: '#5a3a9e', kit2: '#e9ddff', boot: '#f2f4f8', bootAcc: '#8b6bff' },
  { id: 'tem', name: 'Temur', sub: 'Sardor', skin: '#dba87e', hair: '#1d1512', hairType: 'bun', kit: '#b8641f', kit2: '#ffe6cc', boot: '#faf1e2', bootAcc: '#e07a2c' },
  { id: 'azi', name: 'Aziz', sub: 'Kapitan', skin: '#f4c7a0', hair: '#2c1b10', hairType: 'curly', kit: '#1b7d94', kit2: '#dffbff', boot: '#eef6f7', bootAcc: '#22b9b3' }
];

/* ---------------------------------------------------------------- teksturalar */
function cv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

function grassTexture() {
  const c = cv(256, 256), x = c.getContext('2d');
  x.fillStyle = '#2f7d3a'; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 8; i++) {                    // o'rish chiziqlari
    x.fillStyle = i % 2 ? '#276b32' : '#3a9146';
    x.fillRect(0, i * 32, 256, 32);
  }
  for (let i = 0; i < 2400; i++) {
    x.fillStyle = 'rgba(255,255,255,' + (Math.random() * 0.05) + ')';
    x.fillRect(Math.random() * 256, Math.random() * 256, 1, 2);
  }
  for (let i = 0; i < 1400; i++) {
    x.fillStyle = 'rgba(0,40,0,' + (Math.random() * 0.08) + ')';
    x.fillRect(Math.random() * 256, Math.random() * 256, 1, 2);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(5, 5);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function netTexture() {
  const c = cv(128, 128), x = c.getContext('2d');
  x.clearRect(0, 0, 128, 128);
  x.strokeStyle = 'rgba(255,255,255,.95)'; x.lineWidth = 3;
  for (let i = 0; i <= 128; i += 21) {
    x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 128); x.stroke();
    x.beginPath(); x.moveTo(0, i); x.lineTo(128, i); x.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

function ballTexture() {
  const c = cv(256, 128), x = c.getContext('2d');
  x.fillStyle = '#ffffff'; x.fillRect(0, 0, 256, 128);
  const pent = (cx0, cy0, r, rot) => {
    x.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = rot + i * TAU / 5;
      const px = cx0 + Math.cos(a) * r, py = cy0 + Math.sin(a) * r;
      i ? x.lineTo(px, py) : x.moveTo(px, py);
    }
    x.closePath(); x.fillStyle = '#15161a'; x.fill();
  };
  for (let i = 0; i < 4; i++) pent(32 + i * 64, 34, 20, i * 0.9);
  for (let i = 0; i < 4; i++) pent(64 + i * 64, 96, 20, i * 1.3 + .5);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function adTexture() {
  const c = cv(512, 96), x = c.getContext('2d');
  x.fillStyle = '#120a06'; x.fillRect(0, 0, 512, 96);
  x.fillStyle = '#e9c08a';
  x.font = '900 46px -apple-system,Segoe UI,Roboto,sans-serif';
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText('ONE FUTBOL', 256, 50);
  x.fillStyle = '#c2874a';
  x.fillRect(0, 0, 512, 5); x.fillRect(0, 91, 512, 5);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/* ---------------------------------------------------------------- scena */
const LITE = QS0.get('lite') === '1';
const STILL = parseInt(QS0.get('still') || '0', 10) || 0;
const NOFX = QS0.get('nofx') === '1';
const NOLOOP = QS0.get('loop') === '0';
const canvasEl = document.getElementById('view');

const renderer = NOFX ? {
  render() {}, setSize() {}, setPixelRatio() {}, shadowMap: { enabled: false, type: 0 }, domElement: canvasEl
} : new THREE.WebGLRenderer({ canvas: canvasEl, antialias: !LITE, powerPreference: 'high-performance' });
if (!NOFX) {
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, LITE ? 1.25 : 2));
  renderer.shadowMap.enabled = !LITE;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
}
mark('renderer');

const scene = new THREE.Scene();

/* osmon gradienti */
(function sky() {
  const c = cv(8, 128), x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 128);
  g.addColorStop(0, '#1c2f5e');
  g.addColorStop(.5, '#3d5a92');
  g.addColorStop(.82, '#8f7fa8');
  g.addColorStop(1, '#d9a86e');
  x.fillStyle = g; x.fillRect(0, 0, 8, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.mapping = THREE.EquirectangularReflectionMapping;
  scene.background = t;
  scene.fog = new THREE.Fog(0x2c3f66, 40, 95);
})();

/* o'lchovlar */
const FIELD_HALF = 11;      // darvoza chizig'i (x)
const GOAL_H = 3.4;
const GOAL_D = 1.4;
const BALL_R = 0.5;
const PLAY_TOP = 7.5;

const CAM = { dist: 15.6, height: 6.7, look: 2.45, fitHalf: 13.9, yaw: 0 };
const camera = new THREE.PerspectiveCamera(46, 16 / 9, 0.1, 160);
camera.position.set(CAM.yaw, CAM.height, CAM.dist);
const camTarget = new THREE.Vector3(0, CAM.look, 0);

/* yorug'lik */
scene.add(new THREE.HemisphereLight(0xcfe0ff, 0x3a2a18, 0.55));
const key = new THREE.DirectionalLight(0xffe0b0, 2.1);
key.position.set(7, 16, 11);
key.castShadow = !LITE;
key.shadow.mapSize.set(1024, 1024);
key.shadow.camera.left = -16; key.shadow.camera.right = 16;
key.shadow.camera.top = 14; key.shadow.camera.bottom = -6;
key.shadow.camera.near = 2; key.shadow.camera.far = 50;
key.shadow.bias = -0.0012;
key.shadow.radius = 3;
scene.add(key);
const rim = new THREE.DirectionalLight(0x9dc4ff, 1.15);   // orqa tomondan kontur yorug'ligi
rim.position.set(-9, 7, -13);
scene.add(rim);
const fill = new THREE.DirectionalLight(0xffb070, 0.5);
fill.position.set(12, 5, 8);
scene.add(fill);
mark('yoruglik');

const world = new THREE.Group();
scene.add(world);

/* ---------------- maydon ---------------- */
const pitch = new THREE.Mesh(
  new THREE.PlaneGeometry(52, 34),
  new THREE.MeshStandardMaterial({ map: grassTexture(), roughness: 0.96, metalness: 0 })
);
pitch.rotation.x = -Math.PI / 2;
pitch.receiveShadow = true;
world.add(pitch);

const lineMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 });
function strip(w, h, x, z, rotZ = 0) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), lineMat);
  m.rotation.x = -Math.PI / 2; m.rotation.z = rotZ;
  m.position.set(x, 0.015, z);
  world.add(m);
}
strip(0.16, 11.8, 0, 0);                     // o'rta chiziq
strip(0.14, 11.8, -FIELD_HALF, 0);           // darvoza chiziqlari
strip(0.14, 11.8, FIELD_HALF, 0);
strip(23, 0.14, 0, -5.9);                    // uzoq yon chiziq
strip(23, 0.14, 0, 5.9);
const circle = new THREE.Mesh(new THREE.RingGeometry(2.9, 3.08, 44), lineMat);
circle.rotation.x = -Math.PI / 2; circle.position.y = 0.015;
world.add(circle);
[-1, 1].forEach(s => {
  strip(0.12, 5.4, s * (FIELD_HALF - 3.2), 0);       // jarima maydoni oldi
  strip(3.2, 0.12, s * (FIELD_HALF - 1.6), -2.7);
  strip(3.2, 0.12, s * (FIELD_HALF - 1.6), 2.7);
  strip(0.12, 1.9, s * (FIELD_HALF - 0.9), 0);       // darvoza oldi maydoni
});
mark('maydon');

/* ---------------- tribunalar (qiyalik) + muxlislar ---------------- */
const fans = [];
let fansMesh = null;
const TIERS = 7, TIER_H = 1.25, TIER_D = 1.35, STAND_FRONT = -6.4, STAND_W = 58;
function buildStands() {
  const standMat = new THREE.MeshStandardMaterial({ color: 0x1d2534, roughness: 0.94 });
  const rowGeo = new THREE.BoxGeometry(STAND_W, TIER_H, TIER_D + 0.1);
  for (let i = 0; i < TIERS; i++) {
    const row = new THREE.Mesh(rowGeo, standMat);
    row.position.set(0, TIER_H / 2 + i * TIER_H, STAND_FRONT - i * TIER_D);
    row.receiveShadow = true;
    world.add(row);
  }
  const topY = TIERS * TIER_H, backZ = STAND_FRONT - TIERS * TIER_D;
  // tom (kanop) — tribunalar ustida, osmon yorig'i qoladi
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x151b28, roughness: 0.82, metalness: 0.25 });
  const roof = new THREE.Mesh(new THREE.BoxGeometry(STAND_W, 0.45, 7.5), roofMat);
  roof.position.set(0, topY + 0.75, backZ + 2.9);
  roof.rotation.x = -0.1;
  world.add(roof);
  const roofFront = new THREE.Mesh(new THREE.BoxGeometry(STAND_W, 0.9, 0.45), roofMat);
  roofFront.position.set(0, topY + 0.5, backZ + 6.5);
  world.add(roofFront);
  // tom tayanchlari
  for (let i = -2; i <= 2; i++) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, topY + 0.9, 6),
      new THREE.MeshStandardMaterial({ color: 0x2a3446, roughness: .7, metalness: .35 }));
    col.position.set(i * 13, (topY + 0.9) / 2, backZ + 6.4);
    world.add(col);
  }

  // muxlislar — bitta instanced mesh
  const fanGeo = new THREE.BoxGeometry(0.5, 0.78, 0.42);
  const fanMat = new THREE.MeshStandardMaterial({ roughness: 0.85 });
  const N = 760;
  fansMesh = new THREE.InstancedMesh(fanGeo, fanMat, N);
  fansMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const palette = [0xe2b25a, 0xd8663f, 0x4a7fd6, 0x59c08a, 0xe8e2d4, 0x9a6bd6, 0xf0d8a8, 0xef7a7a, 0x5f7fa8];
  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  for (let i = 0; i < N; i++) {
    const tier = (Math.random() * TIERS) | 0;
    const px = rnd(-24, 24);
    const py = TIER_H + tier * TIER_H + 0.36;
    const pz = STAND_FRONT - tier * TIER_D + rnd(-0.35, 0.35);
    fans.push({ x: px, y: py, z: pz, ph: Math.random() * TAU, tier });
    fansMesh.setColorAt(i, col.setHex(pick(palette)));
    dummy.position.set(px, py, pz);
    dummy.rotation.y = rnd(-0.35, 0.35);
    dummy.scale.setScalar(rnd(0.92, 1.1));
    dummy.updateMatrix();
    fansMesh.setMatrixAt(i, dummy.matrix);
  }
  fansMesh.instanceColor.needsUpdate = true;
  world.add(fansMesh);
}
buildStands();

const _fd = new THREE.Object3D();
let crowdBoost = 0;
function animateCrowd(t) {
  if (!fansMesh) return;
  const hot = crowdBoost > 0;
  for (let i = 0; i < fans.length; i++) {
    const f = fans[i];
    const bob = Math.sin(t * 3 + f.ph) * 0.06;
    const jump = hot ? Math.abs(Math.sin(t * 11 + f.ph)) * 0.62 * crowdBoost : 0;
    _fd.position.set(f.x, f.y + bob + jump, f.z);
    _fd.rotation.set(0, Math.sin(t * 1.5 + f.ph) * 0.22, 0);
    _fd.scale.setScalar(1);
    _fd.updateMatrix();
    fansMesh.setMatrixAt(i, _fd.matrix);
  }
  fansMesh.instanceMatrix.needsUpdate = true;
  if (crowdBoost > 0) crowdBoost = Math.max(0, crowdBoost - 0.006);
}
mark('tribuna');

/* ---------------- reklama taxtalari (maydon orqasida) ---------------- */
(function boards() {
  const tex = adTexture();
  tex.wrapS = THREE.RepeatWrapping; tex.repeat.set(8, 1);
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: .62, emissive: 0x2a1a0c, emissiveIntensity: .9 });
  const far = new THREE.Mesh(new THREE.BoxGeometry(44, 1.15, 0.22), mat);
  far.position.set(0, 0.58, -6.15);
  world.add(far);
  const lip = new THREE.Mesh(new THREE.BoxGeometry(44, 0.1, 0.3),
    new THREE.MeshStandardMaterial({ color: 0xe9c08a, emissive: 0x6b451c, emissiveIntensity: 1, roughness: .5 }));
  lip.position.set(0, 1.18, -6.15);
  world.add(lip);
})();

/* ---------------- darvozalar ---------------- */
const goals = [];
function buildGoal(sign) {
  const g = new THREE.Group();
  const white = new THREE.MeshStandardMaterial({ color: 0xf6f9fc, roughness: .35, metalness: .05 });
  const R = 0.16, W = 3.2;                                 // ustun qalinligi / og'iz kengligi
  const post1 = new THREE.Mesh(new THREE.CylinderGeometry(R, R, GOAL_H, 14), white);
  post1.position.set(0, GOAL_H / 2, -W / 2); post1.castShadow = true;
  const post2 = post1.clone(); post2.position.z = W / 2;
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(R, R, W + R * 2, 14), white);
  bar.rotation.x = Math.PI / 2; bar.position.set(0, GOAL_H, 0); bar.castShadow = true;
  g.add(post1, post2, bar);

  // to'r — hajmli (orqa + yon + tepa) va tebrandiriladigan
  const nt = netTexture();
  const netMat = new THREE.MeshBasicMaterial({
    map: nt, transparent: true, opacity: .85, side: THREE.DoubleSide, depthWrite: false, color: 0xdfeaf5
  });
  const backGeo = new THREE.PlaneGeometry(W, GOAL_H, 10, 8);
  const back = new THREE.Mesh(backGeo, netMat);
  back.position.set(sign * GOAL_D, GOAL_H / 2, 0);
  back.rotation.y = Math.PI / 2 * -sign;
  back.userData.base = backGeo.attributes.position.array.slice();
  g.add(back);
  const sideGeo = new THREE.PlaneGeometry(GOAL_D, GOAL_H, 4, 8);
  [-1, 1].forEach(s => {
    const side = new THREE.Mesh(sideGeo, netMat);
    side.position.set(sign * GOAL_D / 2, GOAL_H / 2, s * W / 2);
    g.add(side);
  });
  const top = new THREE.Mesh(new THREE.PlaneGeometry(GOAL_D, W, 4, 6), netMat);
  top.rotation.x = -Math.PI / 2; top.position.set(sign * GOAL_D / 2, GOAL_H, 0);
  top.rotation.z = Math.PI / 2;
  g.add(top);

  g.position.x = sign * FIELD_HALF;
  world.add(g);
  goals.push({ g, back, sign, wob: 0 });
}
buildGoal(-1); buildGoal(1);
mark('darvoza');

/* ---------------- projektorlar ---------------- */
function floodlight(x, z, ry) {
  const g = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x2b3448, roughness: .75, metalness: .4 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.24, 8.6, 8), poleMat);
  pole.position.y = 4.3;
  const head = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.1, 0.45), poleMat);
  head.position.set(0, 8.7, 0);
  g.add(pole, head);
  const lamp = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 0.9),
    new THREE.MeshBasicMaterial({ color: 0xfff4d6 }));
  lamp.position.set(0, 8.7, 0.25);
  g.add(lamp);
  const c = cv(64, 64), cx0 = c.getContext('2d');
  const rg = cx0.createRadialGradient(32, 32, 0, 32, 32, 32);
  rg.addColorStop(0, 'rgba(255,246,214,.9)'); rg.addColorStop(.4, 'rgba(255,230,170,.28)'); rg.addColorStop(1, 'rgba(255,230,170,0)');
  cx0.fillStyle = rg; cx0.fillRect(0, 0, 64, 64);
  const spr = new THREE.Sprite(new THREE.SpriteMaterial({
    map: new THREE.CanvasTexture(c), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true
  }));
  spr.scale.set(7, 7, 1);
  spr.position.set(0, 8.7, 0.45);
  g.add(spr);
  g.position.set(x, 0, z);
  g.rotation.y = ry;
  world.add(g);
}
floodlight(-14.2, -5.4, 0.5);
floodlight(14.2, -5.4, -0.5);
mark('projektor');

/* ---------------- to'p ---------------- */
const ballMesh = new THREE.Mesh(
  new THREE.SphereGeometry(BALL_R, 24, 18),
  new THREE.MeshStandardMaterial({ map: ballTexture(), roughness: .38, metalness: .02 })
);
ballMesh.castShadow = true;
world.add(ballMesh);

/* iz (qisqa trail) */
const TRAIL_N = 14;
const trailGeo = new THREE.BufferGeometry();
const trailPos = new Float32Array(TRAIL_N * 3);
const trailCol = new Float32Array(TRAIL_N * 3);
trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPos, 3));
trailGeo.setAttribute('color', new THREE.BufferAttribute(trailCol, 3));
const trail = new THREE.Points(trailGeo, new THREE.PointsMaterial({
  size: 0.42, vertexColors: true, transparent: true, depthWrite: false,
  blending: THREE.AdditiveBlending, sizeAttenuation: true
}));
world.add(trail);
const trailHistory = [];

/* zarralar: uchqun + chang */
function makeParticles(count, size, color, additive) {
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = additive
    ? new THREE.PointsMaterial({ size, color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })
    : new THREE.PointsMaterial({ size, color, transparent: true, opacity: .7, depthWrite: false });
  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false;
  world.add(pts);
  const data = [];
  for (let i = 0; i < count; i++) data.push({ p: new THREE.Vector3(), v: new THREE.Vector3(), life: 0 });
  return { pts, pos, geo, data, count };
}
const sparks = makeParticles(40, 0.24, 0xffd06a, true);
const dust = makeParticles(30, 0.5, 0xd9cbb5, false);
const confettiN = 120;
const confGeo = new THREE.PlaneGeometry(0.22, 0.3);
const confetti = new THREE.InstancedMesh(confGeo, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, transparent: true }), confettiN);
confetti.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
confetti.frustumCulled = false;
world.add(confetti);
const confData = [];
const confColors = [0xffd76a, 0xff7a5a, 0x63d6d0, 0xff9de0, 0x8fc6ff, 0xb6f06a];
for (let i = 0; i < confettiN; i++) {
  confetti.setColorAt(i, new THREE.Color(confColors[i % confColors.length]));
  confData.push({ p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Vector3(), s: 0 });
}
confetti.instanceColor.needsUpdate = true;
let confLife = 0;

function burst(sys, x, y, n, spread, up) {
  let used = 0;
  for (let i = 0; i < sys.count && used < n; i++) {
    const d = sys.data[i];
    if (d.life > 0) continue;
    d.p.set(x, y, rnd(-0.3, 0.3));
    d.v.set(rnd(-spread, spread), rnd(0.2, up), rnd(-spread * 0.4, spread * 0.4));
    d.life = rnd(0.3, 0.65);
    used++;
  }
}
function updateParticles(sys, dt) {
  const arr = sys.pos;
  for (let i = 0; i < sys.count; i++) {
    const d = sys.data[i];
    if (d.life > 0) {
      d.life -= dt;
      d.v.y -= 9 * dt;
      d.p.addScaledVector(d.v, dt);
      if (d.p.y < 0.02) { d.p.y = 0.02; d.v.y *= -0.35; d.v.x *= 0.7; }
    }
    arr[i * 3] = d.life > 0 ? d.p.x : 0;
    arr[i * 3 + 1] = d.life > 0 ? d.p.y : -50;
    arr[i * 3 + 2] = d.life > 0 ? d.p.z : 0;
  }
  sys.geo.attributes.position.needsUpdate = true;
}
mark('to\u2019p');

/* ---------------------------------------------------------------- qahramon rigi */
const HEAD_R = 0.66;          // bosh radiusi (katta bosh)
const HIP_Y = 1.02;

function skinMat(hex) { return new THREE.MeshStandardMaterial({ color: hex, roughness: .72 }); }

function buildCharacter(def) {
  const kit = new THREE.MeshStandardMaterial({ color: def.kit, roughness: .68 });
  const kit2 = new THREE.MeshStandardMaterial({ color: def.kit2, roughness: .6 });
  const skin = skinMat(def.skin);
  const hairM = new THREE.MeshStandardMaterial({ color: def.hair, roughness: .8 });
  const bootM = new THREE.MeshStandardMaterial({ color: def.boot, roughness: .45 });
  const boot2 = new THREE.MeshStandardMaterial({ color: def.bootAcc, roughness: .45 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x14161c, roughness: .5 });
  const white = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .35 });

  const root = new THREE.Group();
  const hips = new THREE.Group();
  hips.position.y = HIP_Y;
  root.add(hips);

  // tana (ko'ylak)
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.42, 0.86, 12), kit);
  torso.position.y = 0.36; torso.castShadow = true;
  hips.add(torso);
  const shorts = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.38, 0.34, 12), kit2);
  shorts.position.y = -0.16; shorts.castShadow = true;
  hips.add(shorts);
  // yelka
  const chest = new THREE.Group();
  chest.position.y = 0.78;
  hips.add(chest);
  const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.4, 12, 10), kit);
  shoulder.scale.set(1, .55, .9); shoulder.position.y = 0.02; shoulder.castShadow = true;
  chest.add(shoulder);

  // qo'llar (yelkadan)
  function makeArm(sx) {
    const g = new THREE.Group();
    g.position.set(sx * 0.42, 0.0, 0);
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.34, 4, 8), skin);
    upper.position.y = -0.22; upper.castShadow = true;
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.13, 0.18, 10), kit);
    sleeve.position.y = -0.05;
    g.add(sleeve, upper);
    chest.add(g);
    return g;
  }
  const armL = makeArm(-1), armR = makeArm(1);

  // oyoqlar (chanoqdan)
  function makeLeg(sx) {
    const g = new THREE.Group();
    g.position.set(sx * 0.19, -0.34, 0);
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.34, 4, 8), skin);
    thigh.position.y = -0.24; thigh.castShadow = true;
    const sock = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.13, 0.26, 10), kit);
    sock.position.y = -0.52; sock.castShadow = true;
    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.2, 4, 8), skin);
    shin.position.y = -0.62;
    // butsa
    const boot = new THREE.Group();
    boot.position.y = -0.78;
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.16, 0.4), bootM);
    shoe.position.set(0, 0, 0.08); shoe.castShadow = true;
    const toe = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), boot2);
    toe.position.set(0, 0.015, 0.26); toe.scale.set(1, .8, 1.1); toe.castShadow = true;
    boot.add(shoe, toe);
    g.add(thigh, sock, shin, boot);
    hips.add(g);
    return { g, boot };
  }
  const legL = makeLeg(-1), legR = makeLeg(1);

  // KATTA BOSH
  const headPivot = new THREE.Group();
  headPivot.position.y = 0.52;
  chest.add(headPivot);
  const head = new THREE.Group();
  head.position.y = HEAD_R * 0.92;
  headPivot.add(head);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(HEAD_R, 26, 20), skin);
  skull.scale.set(1, 1.04, 0.94);
  skull.castShadow = true;
  head.add(skull);
  // iyak / yonoq
  const jaw = new THREE.Mesh(new THREE.SphereGeometry(HEAD_R * 0.78, 18, 14), skin);
  jaw.position.set(0, -HEAD_R * 0.34, HEAD_R * 0.14);
  jaw.scale.set(0.92, 0.72, 0.92);
  head.add(jaw);
  // quloqlar
  [-1, 1].forEach(s => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), skin);
    ear.position.set(s * HEAD_R * 0.94, -0.03, 0);
    ear.scale.set(0.7, 1, 0.9);
    head.add(ear);
  });
  // ko'zlar
  const eyeY = 0.1, eyeZ = HEAD_R * 0.82;
  const eyes = [];
  [-1, 1].forEach(s => {
    const white_ = new THREE.Mesh(new THREE.SphereGeometry(0.155, 14, 12), white);
    white_.position.set(s * 0.235, eyeY, eyeZ);
    white_.scale.set(1, 1.12, 0.72);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 10), dark);
    pupil.position.set(s * 0.235, eyeY, eyeZ + 0.1);
    pupil.scale.set(1, 1.15, 0.7);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 6), white);
    glint.position.set(s * 0.235 + 0.03, eyeY + 0.045, eyeZ + 0.16);
    head.add(white_, pupil, glint);
    eyes.push(pupil);
  });
  // qosh
  [-1, 1].forEach(s => {
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.045, 0.05), hairM);
    brow.position.set(s * 0.235, eyeY + 0.19, eyeZ + 0.02);
    brow.rotation.z = s * 0.18;
    head.add(brow);
  });
  // burun
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), skin);
  nose.position.set(0, -0.02, HEAD_R * 0.98);
  nose.scale.set(1, 0.85, 0.9);
  head.add(nose);
  // og'iz (tabassum)
  const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.028, 8, 14, Math.PI), dark);
  mouth.position.set(0, -0.3, HEAD_R * 0.86);
  mouth.rotation.set(Math.PI, 0, Math.PI);
  head.add(mouth);

  // soch
  const hairGroup = new THREE.Group();
  head.add(hairGroup);
  if (def.hairType === 'spiky') {
    const cap = new THREE.Mesh(new THREE.SphereGeometry(HEAD_R * 1.01, 18, 12, 0, TAU, 0, Math.PI * 0.55), hairM);
    cap.position.y = 0.06; hairGroup.add(cap);
    for (let i = 0; i < 8; i++) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.34, 6), hairM);
      const a = (i / 8) * TAU;
      spike.position.set(Math.cos(a) * 0.36, 0.52 + (i % 2) * 0.08, Math.sin(a) * 0.3);
      spike.rotation.z = Math.cos(a) * 0.5; spike.rotation.x = Math.sin(a) * 0.5;
      hairGroup.add(spike);
    }
  } else if (def.hairType === 'mohawk') {
    for (let i = 0; i < 5; i++) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.3, 6), hairM);
      spike.position.set(0, 0.56 + Math.sin(i) * 0.04, -0.24 + i * 0.12);
      spike.rotation.z = 0;
      hairGroup.add(spike);
    }
  } else if (def.hairType === 'afro') {
    const afro = new THREE.Mesh(new THREE.SphereGeometry(HEAD_R * 1.14, 16, 12), hairM);
    afro.position.y = 0.16; afro.scale.set(1.05, 0.9, 1.05);
    hairGroup.add(afro);
  } else if (def.hairType === 'bun') {
    const cap = new THREE.Mesh(new THREE.SphereGeometry(HEAD_R * 1.02, 18, 12, 0, TAU, 0, Math.PI * 0.5), hairM);
    cap.position.y = 0.05; hairGroup.add(cap);
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.19, 10, 8), hairM);
    bun.position.set(0, 0.5, -0.42); hairGroup.add(bun);
  } else if (def.hairType === 'curly') {
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * TAU;
      const curl = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), hairM);
      curl.position.set(Math.cos(a) * 0.42, 0.34 + Math.sin(i) * 0.12, Math.sin(a) * 0.4);
      hairGroup.add(curl);
    }
  } else {
    const cap = new THREE.Mesh(new THREE.SphereGeometry(HEAD_R * 1.02, 18, 12, 0, TAU, 0, Math.PI * 0.52), hairM);
    cap.position.y = 0.04; hairGroup.add(cap);
  }
  // bosh bog'ich (Temur)
  if (def.id === 'tem') {
    const band = new THREE.Mesh(new THREE.TorusGeometry(HEAD_R * 0.99, 0.07, 8, 24), new THREE.MeshStandardMaterial({ color: 0xe8483c, roughness: .6 }));
    band.rotation.x = Math.PI / 2; band.position.y = 0.2;
    head.add(band);
  }
  // ko'zoynak (Dilshod)
  if (def.id === 'dil') {
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x141018, roughness: .25, metalness: .5 });
    [-1, 1].forEach(s => {
      const lens = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.17, 0.05), glassMat);
      lens.position.set(s * 0.235, eyeY + 0.01, eyeZ + 0.1);
      head.add(lens);
    });
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.04, 0.04), glassMat);
    bridge.position.set(0, eyeY + 0.02, eyeZ + 0.11);
    head.add(bridge);
  }

  root.traverse(o => { if (o.isMesh) o.castShadow = !LITE; });

  return { root, hips, chest, headPivot, head, hairGroup, armL, armR, legL, legR, eyes, mouth, def };
}

/* o'yinchilar */
const players = [];
function makePlayer(def, side) {
  const rig = buildCharacter(def);
  world.add(rig.root);
  const p = {
    rig, def, side,
    x: side * 4.2, y: 0, vy: 0, vx: 0,
    facing: -side,                 // chap o'yinchi +1 (o'ngga), o'ng o'yinchi -1
    onGround: true, kickCd: 0, speed: 6.4,
    anim: { t: 0, kick: 0, high: 0, jump: 0, celeb: 0, sad: 0, run: 0 },
    isBot: false
  };
  players.push(p);
  return p;
}

/* qarash burchagi: 3/4 profil (yuzi raqibga, lekin kameraga ham qaragan) */
const FACE_3Q = 0.95;   // rad (~54°)
function applyFacing(p) {
  const a = p.facing > 0 ? FACE_3Q : -FACE_3Q;
  p.rig.root.rotation.y = a;
}

function posePlayer(p, dt) {
  const r = p.rig, a = p.anim;
  a.t += dt;
  a.kick = Math.max(0, a.kick - dt * 3.4);
  a.high = Math.max(0, a.high - dt * 2.6);
  a.jump = lerp(a.jump, p.onGround ? 0 : 1, Math.min(1, dt * 12));
  a.celeb = Math.max(0, a.celeb - dt * 0.7);
  a.sad = Math.max(0, a.sad - dt * 0.7);
  const runSpeed = Math.min(1, Math.abs(p.vx) / 6);
  a.run = lerp(a.run, runSpeed, Math.min(1, dt * 9));

  /* yugurish fazasi: onlaynda server bilan bir xil (kollayderlar mos bo'lishi uchun) */
  if (typeof p.phase !== 'number') p.phase = a.t * (7 + a.run * 6);
  const ph = p.phase;
  const swing = Math.sin(ph) * 0.85 * a.run;

  // oyoqlar
  const kickA = Math.sin(a.kick * Math.PI) * 1.5;
  const highA = Math.sin(a.high * Math.PI) * 2.3;
  r.legR.g.rotation.x = -swing * 0.8 - kickA - highA * 0.9;
  r.legL.g.rotation.x = swing * 0.9;
  r.legR.boot.rotation.x = kickA * 0.5 + highA * 0.6;
  r.legL.boot.rotation.x = -swing * 0.25;

  // qo'llar
  r.armR.rotation.x = swing * 0.7 - kickA * 0.4;
  r.armL.rotation.x = -swing * 0.9;
  const celebUp = a.celeb > 0 ? 2.4 : 0;
  if (celebUp) {
    r.armR.rotation.z = -celebUp;
    r.armL.rotation.z = celebUp;
  } else {
    r.armR.rotation.z = -0.12 - a.sad * 0.5;
    r.armL.rotation.z = 0.12 + a.sad * 0.5;
  }

  // tana
  const lean = -a.run * 0.16 + (a.kick + a.high) * 0.22;
  r.hips.rotation.x = lean;
  r.hips.position.y = HIP_Y + Math.abs(Math.sin(ph)) * 0.05 * a.run + (a.celeb > 0 ? Math.abs(Math.sin(a.t * 9)) * 0.12 : 0) - a.sad * 0.06;
  r.hips.rotation.z = Math.sin(ph * 0.5) * 0.03 * a.run;

  // bosh
  r.headPivot.rotation.x = -0.06 + a.sad * 0.4 - a.celeb * 0.25 + (a.high * 0.3);
  r.headPivot.rotation.y = Math.sin(a.t * 1.6) * 0.06;
  // ko'z qisish (gol urilganda)
  const blink = (Math.sin(a.t * 1.7) > 0.985) ? 0.15 : 1;
  r.eyes.forEach(e => { e.scale.y = 1.15 * blink * (a.celeb > 0 ? 1.1 : 1); });
}

function placePlayer(p) {
  p.rig.root.position.set(p.x, p.y, 0);
  applyFacing(p);
}

/* ---------------------------------------------------------------- holat */
const DIFF = {
  easy: { speed: 4.6, react: 0.42, err: 2.2, jump: 0.28, kickCd: 0.85, lazy: 0.35 },
  medium: { speed: 5.9, react: 0.24, err: 1.0, jump: 0.55, kickCd: 0.5, lazy: 0.15 },
  hard: { speed: 7.1, react: 0.13, err: 0.45, jump: 0.8, kickCd: 0.34, lazy: 0.04 }
};

const G = {
  state: 'menu', diff: 'medium', charIndex: 0, mode: 'bot', side: 0, lastMode: 'bot',
  time: 90, golden: false,
  scoreP: 0, scoreB: 0,
  superCharge: 0, shake: 0, goalTimer: 0, slowmo: 0
};

const ball = { x: 0, y: 5.5, vx: 0, vy: 0 };
let player = null, bot = null;
let botThink = 0, botTarget = 0;

const held = { left: false, right: false };

/* ---------------------------------------------------------------- UI */
const el = (id) => document.getElementById(id);
const ui = {
  scP: el('scP'), scB: el('scB'), nameP: el('nameP'), nameB: el('nameB'),
  timer: el('timer'),
  superWrap: el('superWrap'), superFill: el('superFill'), superTag: el('superTag'),
  msg: el('msg'), toast: el('toast'), stage: el('stage'),
  home: el('home'), end: el('end'), pause: el('pause'), boot: el('boot'),
  playBtn: el('playBtn'), againBtn: el('againBtn'), menuBtn: el('menuBtn'),
  endTitle: el('endTitle'), endScore: el('endScore'), endSub: el('endSub'),
  charGrid: el('charGrid'), diffs: el('diffs'), pauseBtn: el('pauseBtn'),
  resumeBtn: el('resumeBtn'), restartBtn: el('restartBtn'), quitBtn: el('quitBtn')
};

let toastTimer = 0;
function toast(text, ms = 1900) {
  ui.toast.textContent = text;
  ui.toast.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => ui.toast.classList.remove('on'), ms);
}

let hudCache = '';
function updHUD() {
  const t = Math.max(0, Math.ceil(G.time));
  const key = G.scoreP + ':' + G.scoreB + ':' + t + ':' + G.golden + ':' + Math.round(G.superCharge);
  if (key === hudCache) return;
  hudCache = key;
  ui.scP.textContent = G.scoreP;
  ui.scB.textContent = G.scoreB;
  if (G.golden) {
    ui.timer.textContent = 'OLTIN';
    ui.timer.classList.add('gold');
  } else {
    ui.timer.textContent = Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0');
    ui.timer.classList.toggle('gold', t <= 10);
  }
  const pct = clamp(G.superCharge, 0, 100);
  ui.superFill.style.width = pct + '%';
  const ready = pct >= 100;
  ui.superWrap.classList.toggle('ready', ready);
  ui.superTag.textContent = ready ? 'SUPER TAYYOR!' : 'SUPER ZARBA';
  el('btnK').classList.toggle('super', ready);
}

function showScreen(name) {
  [ui.home, ui.end, ui.pause, el('online')].forEach(s => { if (s) s.classList.remove('on'); });
  /* pastki tugma faqat bosh menyuda ko'rinadi (u skroll konteyneridan tashqarida) */
  const pb = el('playBar');
  if (pb) pb.classList.toggle('on', name === 'home');
  if (name === 'home') ui.home.classList.add('on');
  if (name === 'end') ui.end.classList.add('on');
  if (name === 'pause') ui.pause.classList.add('on');
  if (name === 'online') el('online').classList.add('on');
}

/* ---------------------------------------------------------------- oqim */
function startMatch() {
  sfx.init();
  G.mode = 'bot';
  G.lastMode = 'bot';
  netLeaveQuiet();
  G.scoreP = 0; G.scoreB = 0; G.time = 90; G.golden = false;
  G.superCharge = 0; G.shake = 0; G.state = 'play'; G.slowmo = 0;
  ui.stage.classList.add('on');
  showScreen('none');
  document.body.classList.toggle('rotate', window.innerHeight > window.innerWidth);
  ui.superWrap.classList.add('on');

  if (player) { world.remove(player.rig.root); world.remove(bot.rig.root); players.length = 0; }
  player = makePlayer(CHARS[G.charIndex], -1);
  const botDef = CHARS[(G.charIndex + 3) % CHARS.length];
  bot = makePlayer(botDef, 1);
  bot.isBot = true;
  bot.speed = DIFF[G.diff].speed;
  ui.nameP.textContent = player.def.name.toUpperCase();
  ui.nameB.textContent = bot.def.name.toUpperCase();
  hudCache = '';

  kickOff();
  updHUD();
  setTimeout(resize, 30);
  sfx.whistle();
  haptic('medium');
}

function kickOff() {
  ball.x = 0; ball.y = 5.2; ball.vx = 0; ball.vy = 0;
  trailHistory.length = 0;
  player.x = -3.6; player.y = 0; player.vy = 0; player.facing = 1; player.kickCd = 0;
  bot.x = 3.6; bot.y = 0; bot.vy = 0; bot.facing = -1; bot.kickCd = 0;
  player.anim.celeb = 0; bot.anim.celeb = 0; player.anim.sad = 0; bot.anim.sad = 0;
  placePlayer(player); placePlayer(bot);
  G.state = 'play';
}

function scoreGoal(who) {
  if (who === 'p') { G.scoreP++; player.anim.celeb = 2.4; bot.anim.sad = 2.4; }
  else { G.scoreB++; bot.anim.celeb = 2.4; player.anim.sad = 2.4; }
  updHUD();
  G.state = 'goal';
  G.goalTimer = 2.1;
  G.slowmo = 0.42;
  G.shake = 1;
  crowdBoost = 1;
  sfx.goal();
  haptic('goal');
  spawnConfetti();
  goals.forEach(g => { g.wob = 1; });
  showMsg('GOL!', who === 'p' ? player.def.name.toUpperCase() + ' URDI' : bot.def.name.toUpperCase() + ' URDI');
}

function showMsg(big, small) {
  ui.msg.innerHTML = '<div><b>' + big + '</b>' + (small ? '<small>' + small + '</small>' : '') + '</div>';
  ui.msg.classList.add('on');
  const b = ui.msg.querySelector('b');
  if (b) { b.style.animation = 'none'; void b.offsetWidth; b.style.animation = ''; }
}
function hideMsg() { ui.msg.classList.remove('on'); ui.msg.innerHTML = ''; }

function spawnConfetti() {
  confLife = 2.4;
  confData.forEach((c) => {
    c.p.set(rnd(-4, 4), rnd(4, 9), rnd(-1.5, 1.5));
    c.v.set(rnd(-4, 4), rnd(0, 3), rnd(-2, 2));
    c.r.set(rnd(0, TAU), rnd(0, TAU), rnd(0, TAU));
    c.s = rnd(3, 9);
  });
}

function endMatch() {
  G.state = 'over';
  ui.stage.classList.remove('on');
  ui.superWrap.classList.remove('on');
  document.body.classList.remove('rotate');
  const d = G.scoreP - G.scoreB;
  ui.endTitle.textContent = d > 0 ? "G'alaba! 🏆" : d === 0 ? 'Durang' : "Mag'lubiyat";
  ui.endTitle.style.color = d > 0 ? '#7cf5c0' : d === 0 ? '#f0d3ac' : '#ff8f8f';
  ui.endScore.textContent = G.scoreP + ' : ' + G.scoreB;
  ui.endSub.textContent = d > 0 ? "Zo'r o'yin!" : d === 0 ? "Oltin gol ham hal qilmadi." : "Yana urinib ko'r!";
  ui.end.classList.add('on');
  sfx.whistle();
}


/* =====================================================================
   ONLAYN 1v1 — xona kodi, avtoritar server (shared/sim.js), prognoz
   ===================================================================== */
let net = null;
let M = null;                 // onlayn match holati (shared sim)
let oppDir = 0;
let mySide = 0;
let oppNick = 'Raqib';
let snapPending = null;
let lastSnapTick = -1;   // eski snapshotlarni tashlab yuborish uchun
let pendingKick = null;  // aloqa uzilganda bosilgan tepish — qayta ulanganda yuboriladi
let netAcc = 0;
let sendAt = 0;
let lastDirSent = 9;
let onlineActive = false;
let netReady = false;

const NETK = { TOKEN: 'one_futbol_token_v1', CODE: 'one_futbol_code_v1', NAME: 'one_name_v1' };

function tgInitData() {
  try {
    if (window.ONE_TG && window.ONE_TG.initData) return window.ONE_TG.initData;
  } catch (e) {}
  try {
    const t = tgApp();
    if (t && t.initData) return t.initData;
  } catch (e) {}
  return '';
}

function profileName() {
  try {
    const saved = localStorage.getItem(NETK.NAME);
    if (saved && saved.trim()) return saved.trim().slice(0, 16);
  } catch (e) {}
  const u = (() => { try { return window.ONE_TG ? window.ONE_TG.user() : null; } catch (e) { return null; } })();
  if (u) return String(u.first_name || u.username || 'O\u2018yinchi').slice(0, 16);
  return 'Mehmon';
}

function onlineStatus(text, kind) {
  const elx = el('onStatus');
  if (!elx) return;
  elx.textContent = text || '';
  elx.classList.toggle('bad', kind === 'bad');
  elx.classList.toggle('ok', kind === 'ok');
}

function showOnlinePanel(which) {
  const map = { choose: 'onChoose', wait: 'onWait', resume: 'onResume' };
  Object.keys(map).forEach((k) => { const n = el(map[k]); if (n) n.hidden = (k !== which); });
}

function openOnline() {
  ui.stage.classList.remove('on');
  document.body.classList.remove('rotate');
  showScreen('online');
  G.state = 'menu';
  onlineStatus('Serverga ulanmoqda\u2026');
  showOnlinePanel('choose');
  const savedCode = (() => { try { return localStorage.getItem(NETK.CODE) || ''; } catch (e) { return ''; } })();
  const savedTok = (() => { try { return localStorage.getItem(NETK.TOKEN) || ''; } catch (e) { return ''; } })();
  if (savedCode && savedTok) {
    el('onResume').hidden = false;
    showOnlinePanel('resume');
  }
  netConnect();
}

function netConnect() {
  const url = defaultUrl();
  if (!url) {
    onlineStatus('Onlayn server manzili sozlanmagan', 'bad');
    if (!el('online').classList.contains('on')) toast('Onlayn server sozlanmagan', 2600);
    return;
  }
  if (net && (net.connected || net.state === 'connecting')) {
    if (net.connected) { netReady = true; onlineStatus('Serverga ulandi', 'ok'); }
    return;
  }
  netReady = false;
  net = new Net(url, {
    open: () => { onlineStatus('Serverga ulandi', 'ok'); netReady = true; },
    welcome: () => { onlineStatus('Serverga ulandi', 'ok'); netReady = true; },
    close: () => {
      netReady = false;
      if (onlineActive) {
        onlineStatus('Ulanish uzildi \u2014 qayta ulanmoqda\u2026', 'bad');
        net = null;
        setTimeout(() => { if (onlineActive && !(net && net.connected)) netConnect(); }, 1500);
      } else if (!el('online').classList.contains('on')) {
        /* jim */
      } else {
        onlineStatus('Server bilan aloqa yo\u2019q', 'bad');
      }
    },
    error: (e) => onNetError(e),
    room: (m) => onRoom(m),
    start: (m) => onStart(m),
    snap: (sp) => { snapPending = sp; },
    oppOff: () => { if (onlineActive) { showMsg('RAQIB UZILDI', '30 SONIYA KUTAMIZ'); } },
    oppBack: () => { if (onlineActive) { hideMsg(); toast('Raqib qaytdi'); } },
    oppLeft: () => { if (onlineActive) finishOnline('opp'); },
    stop: () => {},
    closed: () => {
      onlineActive = false;
      hideMsg();
      ui.stage.classList.remove('on');
      ui.superWrap.classList.remove('on');
      showScreen('home');
      document.body.classList.remove('rotate');
      toast('O\u2019yin yopildi');
    },
    oppRematch: () => { toast('Raqib yana o\u2019ynashni xohlaydi'); }
  });
  net.connect(tgInitData(), profileName());
}

function onNetError(e) {
  const map = {
    notfound: 'Bunday kod topilmadi',
    full: 'Xona to\u2019la (2 o\u2019yinchi)',
    running: 'Bu xonada o\u2019yin ketmoqda',
    limit: 'Juda ko\u2019p urinish \u2014 1 daqiqadan so\u2019ng',
    badcode: 'Kod 4 xonali bo\u2019lishi kerak',
    auth: 'Telegram orqali kiring',
    noconn: 'Serverga ulanib bo\u2019lmadi',
    neterr: 'Server bilan aloqa yo\u2019q',
    notoken: 'Sessiya eskirgan',
    noroom: 'Xona yopilgan',
    inroom: 'Siz allaqachon xonadasiz',
    nocode: 'Kod yaratilmadi, qayta urinib ko\u2019ring'
  };
  let text = map[e.code] || 'Xatolik: ' + (e.code || '?');
  if (e.code === 'limit' && e.wait) text = 'Juda ko\u2019p urinish \u2014 ' + e.wait + ' soniyadan so\u2019ng';
  if (e.code === 'notfound' && e.left != null) text += ' \u00b7 ' + e.left + ' urinish qoldi';
  onlineStatus(text, 'bad');
  if (!el('online').classList.contains('on')) toast(text, 2600);
}

function onRoom(m) {
  onlineStatus(m.resumed ? 'O\u2019yin tiklandi' : 'Serverga ulandi', 'ok');
  if (m.waiting) {
    showOnlinePanel('wait');
    el('roomCode').textContent = m.code;
  }
}

function onStart(payload) {
  startOnline(payload);
}

function startOnline(payload) {
  sfx.init();
  mySide = payload.side | 0;
  oppNick = payload.oppName || 'Raqib';
  M = createMatch({});
  snapPending = null;
  lastSnapTick = -1;
  netAcc = 0; sendAt = 0; lastDirSent = 9;
  oppDir = 0;
  onlineActive = true;
  G.mode = 'online';
  G.lastMode = 'online';
  G.state = 'play';
  G.slowmo = 0; G.shake = 0;
  G.scoreP = 0; G.scoreB = 0; G.time = SC.MATCH_TIME; G.golden = false; G.superCharge = 0;

  if (player) { world.remove(player.rig.root); world.remove(bot.rig.root); players.length = 0; }
  player = makePlayer(CHARS[G.charIndex], -1);
  bot = makePlayer(CHARS[(G.charIndex + 3) % CHARS.length], 1);
  bot.isBot = false;

  const mine = profileName();
  ui.nameP.textContent = (mySide === 0 ? mine : oppNick).toUpperCase().slice(0, 12);
  ui.nameB.textContent = (mySide === 1 ? mine : oppNick).toUpperCase().slice(0, 12);

  showScreen('none');
  ui.stage.classList.add('on');
  ui.superWrap.classList.add('on');
  document.body.classList.toggle('rotate', window.innerHeight > window.innerWidth);
  hudCache = '';
  updHUD();
  setTimeout(resize, 30);
  sfx.whistle();
  toast('Raqib: ' + oppNick);
  haptic('medium');
}

function handleNetEvent(e) {
  switch (e.e) {
    case 'kick': {
      const who = e.s === 0 ? player : bot;
      if (e.high) who.anim.high = 1; else who.anim.kick = 1;
      /* server tasdiqlagan to'p holatini darhol qo'llaymiz — prognoz uni bosib ketmaydi */
      if (M && G.mode === 'online' && typeof e.vx === 'number') {
        M.ball.x = typeof e.x === 'number' ? e.x : M.ball.x;
        M.ball.y = typeof e.y === 'number' ? e.y : M.ball.y;
        M.ball.vx = e.vx;
        M.ball.vy = e.vy;
        ball.vx = e.vx; ball.vy = e.vy;
        if (M.players) { /* tepgan o'yinchining kickCd sini ham qabul qilamiz */ }
      }
      burst(sparks, e.x || ball.x, e.y || ball.y, e.sup ? 16 : 10, 2.6, 2.6);
      if (e.sup) { sfx.superShot(); G.shake = Math.max(G.shake, 0.5); }
      else sfx.kick(e.high ? 1.2 : 1);
      if (e.s === mySide) haptic(e.high ? 'medium' : 'light');
      break;
    }
    case 'head':
      sfx.head();
      burst(sparks, e.x || ball.x, e.y || ball.y, 6, 2.2, 2.0);
      break;
    case 'jump':
      if (e.s === mySide) sfx.jump();
      break;
    case 'land':
      burst(dust, e.x || 0, 0.15, 6, 1.6, 1.4);
      break;
    case 'bounce':
      burst(dust, e.x || 0, 0.12, 4, 1.2, 1.0);
      break;
    case 'post':
      sfx.noise(0.05, 0.1, 800, 1);
      break;
    case 'bar':
      sfx.tone(700, 0.09, 'square', 0.11, -300);
      break;
    case 'goal': {
      const mineGoal = e.s === mySide;
      G.scoreP = e.score[0]; G.scoreB = e.score[1];
      (e.s === 0 ? player : bot).anim.celeb = 2.4;
      (e.s === 0 ? bot : player).anim.sad = 2.4;
      G.shake = 1; G.slowmo = 0.42; crowdBoost = 1;
      goals.forEach((g) => { g.wob = 1; });
      spawnConfetti();
      sfx.goal();
      haptic(mineGoal ? 'goal' : 'medium');
      showMsg('GOL!', (e.s === 0 ? ui.nameP.textContent : ui.nameB.textContent) + ' URDI');
      break;
    }
    case 'golden':
      showMsg('OLTIN GOL', 'KIM BIRINCHI URSA \u2014 O\u2019SHA YUTADI');
      setTimeout(hideMsg, 1900);
      sfx.whistle();
      break;
    case 'kickoff':
      hideMsg();
      break;
    case 'end':
      G.scoreP = e.score[0]; G.scoreB = e.score[1];
      finishOnline('end');
      break;
    default: break;
  }
}

function finishOnline(reason) {
  onlineActive = false;
  hideMsg();
  ui.stage.classList.remove('on');
  ui.superWrap.classList.remove('on');
  document.body.classList.remove('rotate');
  G.state = 'over';
  G.mode = 'bot';
  const d = G.scoreP - G.scoreB;
  ui.endTitle.textContent = reason === 'opp' ? 'Raqib chiqdi' : (d > 0 ? "G'alaba! 🏆" : d === 0 ? 'Durang' : "Mag'lubiyat");
  ui.endTitle.style.color = reason === 'opp' ? '#f0d3ac' : (d > 0 ? '#7cf5c0' : d === 0 ? '#f0d3ac' : '#ff8f8f');
  ui.endScore.textContent = G.scoreP + ' : ' + G.scoreB;
  ui.endSub.textContent = reason === 'opp' ? 'Raqib o\u2019yinni tark etdi.' : (d > 0 ? "Zo'r o'yin!" : d === 0 ? "Oltin gol ham hal qilmadi." : "Yana urinib ko'r!");
  ui.againBtn.textContent = reason === 'opp' ? 'Yangi xona' : 'Yana o\u2019ynash';
  ui.end.classList.add('on');
  sfx.whistle();
}

function netLeaveQuiet() {
  if (net && net.connected) { try { net.leave(); } catch (e) {} }
  onlineActive = false;
}

/* onlayn kadr: lokal prognoz + server tuzatishi */
function onlineFrame(dt) {
  if (!M) return;
  const dir = (held.right ? 1 : 0) + (held.left ? -1 : 0);

  if (snapPending) {
    const sp = snapPending; snapPending = null;
    /* eski (kechikkan) snapshot yangi holatni qaytarib yubormasligi kerak */
    if (!sp.resync && typeof sp.t === 'number' && sp.t <= lastSnapTick) {
      /* o'tkazib yuboramiz */
    } else {
    if (sp.resync) lastSnapTick = -1;
    if (typeof sp.t === 'number') lastSnapTick = sp.t;
    G.scoreP = sp.sc[0]; G.scoreB = sp.sc[1];
    G.time = sp.x; G.golden = !!sp.g;
    G.superCharge = sp.su[mySide] || 0;
    G.state = sp.s === 'goal' ? 'goal' : sp.s === 'end' ? 'over' : 'play';
    oppDir = sp.in && sp.in[1 - mySide] ? sp.in[1 - mySide].dir : 0;
    applySnapshot(M, sp);
    (sp.ev || []).forEach(handleNetEvent);
    }
  }

  /* lokal prognoz — faqat o'yin ketayotganda */
  if (M.state === 'play' || M.state === 'goal') {
    const myIn = { dir: dir, k: 0, h: 0, j: 0 };
    const opIn = { dir: oppDir, k: 0, h: 0, j: 0 };
    const inputs = mySide === 0 ? [myIn, opIn] : [opIn, myIn];
    netAcc += dt;
    let steps = 0;
    while (netAcc >= SC.FIXED && steps < 8) { stepMatch(M, inputs); netAcc -= SC.FIXED; steps++; }
    if (steps >= 8) netAcc = 0;
  } else netAcc = 0;

  /* input yuborish (30 Hz yoki yo'nalish o'zgarganda) */
  sendAt += dt;
  if (net && net.connected && pendingKick) {
    /* aloqa tiklandi — kechikkan tepishni yuboramiz */
    const pk = pendingKick; pendingKick = null;
    if (performance.now() - pk.at < 900) net.input(dir, pk.high ? 0 : 1, pk.high ? 1 : 0, 0, net.rtt / 2);
  }
  if (net && net.connected && (sendAt >= 0.033 || dir !== lastDirSent)) {
    net.input(dir, 0, 0, 0);
    lastDirSent = dir;
    sendAt = 0;
  }

  /* ko'rinishga ko'chirish */
  const v0 = M.players[0], v1 = M.players[1];
  player.x = v0.x; player.y = v0.y; player.vx = v0.vx; player.onGround = v0.onGround;
  bot.x = v1.x; bot.y = v1.y; bot.vx = v1.vx; bot.onGround = v1.onGround;
  player.phase = v0.phase;
  bot.phase = v1.phase;
  ball.x = M.ball.x; ball.y = M.ball.y; ball.vx = M.ball.vx; ball.vy = M.ball.vy;
  player.facing = 1; bot.facing = -1;
  posePlayer(player, dt); placePlayer(player);
  posePlayer(bot, dt); placePlayer(bot);
}

function onlineKick(high) {
  if (!net) return;
  if (!net.connected) {
    pendingKick = { high: !!high, at: performance.now() };
    if (player) { if (high) player.anim.high = 1; else player.anim.kick = 1; }
    return;
  }
  net.input((held.right ? 1 : 0) + (held.left ? -1 : 0), high ? 0 : 1, high ? 1 : 0, 0, net.rtt / 2);
  if (player) { if (high) (mySide === 0 ? player : bot).anim.high = 1; else (mySide === 0 ? player : bot).anim.kick = 1; }
}

function onlineJump() {
  if (!net || !net.connected) return;
  net.input((held.right ? 1 : 0) + (held.left ? -1 : 0), 0, 0, 1);
  sfx.jump();
}

/* ---------------------------------------------------------------- fizika */
function updatePlayer(p, dt, dir) {
  if (dir !== 0) p.vx += (dir * p.speed - p.vx) * Math.min(1, 9 * dt);
  else p.vx = lerp(p.vx, 0, Math.min(1, 13 * dt));
  p.x = clamp(p.x + p.vx * dt, -FIELD_HALF + 0.9, FIELD_HALF - 0.9);

  if (!p.onGround) {
    p.vy -= 26 * dt;
    p.y += p.vy * dt;
    if (p.y <= 0) {
      p.y = 0; p.vy = 0; p.onGround = true;
      burst(dust, p.x, 0.15, 8, 1.6, 1.4);
    }
  }
  p.kickCd = Math.max(0, p.kickCd - dt);
  p.phase = (typeof p.phase === 'number' ? p.phase : 0) + (7 + 6 * Math.min(1, Math.abs(p.vx) / 6)) * dt;
  posePlayer(p, dt);
  placePlayer(p);
}

function headCenter(p, out) {
  out.set(p.x + p.facing * 0.1, p.y + HIP_Y + 0.52 + HEAD_R * 0.92, 0);
  return out;
}

const _v = new THREE.Vector3();
/* to'p fizikasi (oflayn): kichik qadamlar + tana kollayderlari bilan to'qnashuv */
function updateBall(dt) {
  const n = ballSubsteps(ball, dt);
  const h = dt / n;
  const bodies = [player, bot].filter(Boolean);
  for (let i = 0; i < n; i++) {
    ball.vy -= 21 * h;
    ball.vx *= (1 - 1.0 * h);
    ball.x += ball.vx * h;
    ball.y += ball.vy * h;
    ballBoundsLocal(h);
    const hits = resolveBallVsPlayers(ball, bodies, null, 'local');
    if (hits) {
      if (hits.head >= 0) {
        sfx.head();
        haptic('light');
        burst(sparks, ball.x, ball.y, 6, 2.2, 2.0);
      }
      if (hits.popped) haptic('light');
    }
  }
  ballMesh.rotation.z -= ball.vx * dt * 1.3;
  ballMesh.rotation.x += ball.vy * dt * 0.6;
}

/* maydon chegaralari (oflayn) */
function ballBoundsLocal() {
  if (ball.y < BALL_R) {
    ball.y = BALL_R;
    if (ball.vy < 0) {
      if (Math.abs(ball.vy) > 1.4) burst(dust, ball.x, 0.12, 5, 1.2, 1.0);
      ball.vy = -ball.vy * 0.6;
      ball.vx *= 0.92;
      if (Math.abs(ball.vy) < 1.0) ball.vy = 0;
    }
  }
  if (ball.y > PLAY_TOP) { ball.y = PLAY_TOP; ball.vy = -Math.abs(ball.vy) * 0.45; }

  const inMouth = ball.y < GOAL_H - BALL_R * 0.3;
  if (ball.x > FIELD_HALF) {
    if (inMouth) {
      if (G.state === 'play') scoreGoal('p');
      if (ball.x > FIELD_HALF + GOAL_D * 0.8) { ball.x = FIELD_HALF + GOAL_D * 0.8; ball.vx = -Math.abs(ball.vx) * 0.12; }
    } else { ball.x = FIELD_HALF; ball.vx = -Math.abs(ball.vx) * 0.7; sfx.noise(0.05, 0.1, 800, 1); }
  }
  if (ball.x < -FIELD_HALF) {
    if (inMouth) {
      if (G.state === 'play') scoreGoal('b');
      if (ball.x < -FIELD_HALF - GOAL_D * 0.8) { ball.x = -FIELD_HALF - GOAL_D * 0.8; ball.vx = Math.abs(ball.vx) * 0.12; }
    } else { ball.x = -FIELD_HALF; ball.vx = Math.abs(ball.vx) * 0.7; sfx.noise(0.05, 0.1, 800, 1); }
  }
  [FIELD_HALF, -FIELD_HALF].forEach((gx) => {
    if (Math.abs(ball.x - gx) < BALL_R + 0.16 && Math.abs(ball.y - GOAL_H) < BALL_R + 0.16) {
      ball.vy = -Math.abs(ball.vy) * 0.55 - 1;
      ball.vx *= 0.8;
      sfx.tone(700, 0.09, 'square', 0.11, -300);
    }
  });
}

const KICK = { range: 2.3, highRange: 2.8, power: 6.6, highPower: 8.2, lift: 4.2, highLift: 8.2 };

function tryKick(p, high) {
  if (p.kickCd > 0) return false;
  p.kickCd = p.isBot ? DIFF[G.diff].kickCd * (high ? 1.4 : 1) : (high ? 0.85 : 0.55);
  if (high) p.anim.high = 1; else p.anim.kick = 1;

  const d = DIFF[G.diff];
  const isP = p === player;
  const ky = p.y + (high ? 1.9 : 0.7);
  const dist = Math.hypot(ball.x - p.x, ball.y - ky);
  if (dist > (high ? KICK.highRange : KICK.range)) return false;

  const superReady = isP && G.superCharge >= 100;
  const mult = superReady ? 1.6 : 1;
  let power = (high ? KICK.highPower : KICK.power) * mult;
  let lift = (high ? KICK.highLift : KICK.lift) * (superReady ? 0.95 : 1);

  if (!isP) {
    power *= 1 + rnd(-d.err, d.err) * 0.1;
    lift *= 1 + rnd(-d.err, d.err) * 0.13;
  }

  ball.vx = p.facing * power;
  ball.vy = lift;
  ball.y = Math.max(ball.y, BALL_R + 0.05);

  burst(sparks, ball.x, ball.y, 12, 2.6, 2.6);
  if (superReady) {
    G.superCharge = 0;
    G.shake = Math.max(G.shake, 0.5);
    sfx.superShot();
    haptic('heavy');
    showMsg('SUPER!', '');
    setTimeout(hideMsg, 650);
  } else {
    sfx.kick(high ? 1.2 : 1);
    haptic(high ? 'medium' : 'light');
  }
  updHUD();
  return true;
}

function doJump(p) {
  if (!p.onGround) return;
  p.vy = 10.4; p.onGround = false;
  if (p === player) { sfx.jump(); haptic('light'); }
}

/* ---------------------------------------------------------------- bot */
function updateBot(dt) {
  const d = DIFF[G.diff];
  botThink -= dt;
  if (botThink <= 0) {
    botThink = d.react * rnd(0.8, 1.3);
    if (Math.random() < d.lazy) { botTarget = bot.x; }
    else {
      const pred = ball.x + ball.vx * 0.2;
      botTarget = clamp(pred + 1.5, -FIELD_HALF + 1.0, FIELD_HALF - 1.0);
      const ky = bot.y + (ball.y > 2.2 ? 1.9 : 0.7);
      const dist = Math.hypot(ball.x - bot.x, ball.y - ky);
      if (dist < (ball.y > 2.2 ? KICK.highRange : KICK.range) && ball.x < bot.x + 1.2 && bot.kickCd <= 0) {
        if (Math.random() < 0.55 + d.jump * 0.35) tryKick(bot, ball.y > 1.9);
      }
      if (ball.y > 2.6 && ball.y < 5.4 && Math.abs(ball.x - bot.x) < 2.2 && bot.onGround && Math.random() < d.jump * 0.5) doJump(bot);
    }
  }
  const diff = botTarget - bot.x;
  updatePlayer(bot, dt, Math.abs(diff) > 0.2 ? Math.sign(diff) : 0);
  bot.facing = -1;
}

/* ---------------------------------------------------------------- kadr */
let lastT = performance.now(), acc = 0, camX = 0, camY = CAM.look, hudTick = 0;
const FIXED = 1 / 120;
let stillFrames = 0;

function frame(now) {
  if (STILL && stillFrames >= STILL) { renderer.render(scene, camera); return; }
  requestAnimationFrame(frame);
  stillFrames++;
  let dt = STILL ? 1 / 60 : (now - lastT) / 1000;
  lastT = now;
  if (dt > 0.25) dt = 0.25;

  // slow-motion (gol paytida)
  if (G.slowmo > 0) { G.slowmo -= dt; dt *= 0.35; }

  const t = now / 1000;

  if (G.mode === 'online') {
    onlineFrame(dt);
    hudTick += dt;
    if (hudTick > 0.1) { hudTick = 0; updHUD(); }
  } else if (G.state === 'play' || G.state === 'goal') {
    if (G.state === 'play' && !G.golden) {
      G.time -= dt;
      G.superCharge = Math.min(100, G.superCharge + dt * 9);
      if (G.time <= 0) {
        G.time = 0;
        if (G.scoreP === G.scoreB) {
          G.golden = true;
          showMsg('OLTIN GOL', 'KIM BIRINCHI URSA — O\u2019SHA YUTADI');
          setTimeout(hideMsg, 1900);
          sfx.whistle();
        } else endMatch();
      }
    }
    hudTick += dt;
    if (hudTick > 0.1) { hudTick = 0; updHUD(); }

    acc += dt;
    let steps = 0;
    while (acc >= FIXED && steps < 6) { simStep(FIXED); acc -= FIXED; steps++; }
  } else acc = 0;

  const _p0 = DBG ? performance.now() : 0;
  animateCrowd(t);
  const _p1 = DBG ? performance.now() : 0;
  updateParticles(sparks, dt);
  updateParticles(dust, dt);
  const _p2 = DBG ? performance.now() : 0;
  updateVisuals(dt, t);
  const _p3 = DBG ? performance.now() : 0;
  if (DBG) { const P = window.__T || (window.__T = {n:0,crowd:0,part:0,vis:0,cam:0,snap:0}); P.n++; P.crowd+=_p1-_p0; P.part+=_p2-_p1; P.vis+=_p3-_p2; P.snap += _p0; }

  // kamera
  if (G.shake > 0.001) {
    G.shake *= Math.pow(0.02, dt);
    camera.position.set(camX + Math.sin(t * 61) * G.shake * 0.45, CAM.height + Math.cos(t * 77) * G.shake * 0.32, CAM.dist + Math.sin(t * 53) * G.shake * 0.25);
  } else {
    camera.position.y = lerp(camera.position.y, CAM.height, Math.min(1, dt * 6));
    camera.position.z = lerp(camera.position.z, CAM.dist, Math.min(1, dt * 6));
    camera.position.x = camX;
  }
  camX = lerp(camX, ball.x * 0.05, Math.min(1, dt * 2.4));
  camY = lerp(camY, clamp(CAM.look + (ball.y - 1) * 0.12, CAM.look, 4.1), Math.min(1, dt * 2.2));
  camera.lookAt(ball.x * 0.06, camY, 0);

  if (G.mode !== 'online' && G.state === 'goal') {
    G.goalTimer -= dt;
    if (G.goalTimer <= 1.0 && ui.msg.classList.contains('on')) hideMsg();
    if (G.goalTimer <= 0) {
      if (G.golden) endMatch();
      else kickOff();
    }
  }

  renderer.render(scene, camera);
}

function simStep(dt) {
  if (!player || !bot) return;
  const dir = (held.right ? 1 : 0) + (held.left ? -1 : 0);
  updatePlayer(player, dt, dir);
  updateBot(dt);
  updateBall(dt);
}

/* ------------------------------------------------------- kollayder debug
   ?coll=1 (yoki ?debug=1) — to'qnashuv shakllarini ekranda chizadi. */
const COLL_DBG = QS0.get('coll') === '1' || DBG;
let collDbg = null;
function initCollDebug() {
  if (!COLL_DBG || collDbg) return;
  const mkMat = (c) => new THREE.LineBasicMaterial({ color: c, transparent: true, opacity: 0.95, depthTest: false });
  const matBody = mkMat(0x33ff99);
  const matHead = mkMat(0x66ccff);
  const matFoot = mkMat(0xffcc33);
  const unit = new THREE.BufferGeometry().setFromPoints(
    Array.from({ length: 28 }, (_, i) => new THREE.Vector3(Math.cos((i / 28) * TAU), Math.sin((i / 28) * TAU), 0))
  );
  collDbg = [];
  for (let i = 0; i < 2; i++) {
    const circles = [];
    for (let k = 0; k < 3; k++) {
      const ln = new THREE.LineLoop(unit, k === 0 ? matHead : matFoot);
      ln.renderOrder = 998; ln.frustumCulled = false;
      world.add(ln);
      circles.push(ln);
    }
    const cap = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), matBody);
    cap.renderOrder = 998; cap.frustumCulled = false;
    world.add(cap);
    collDbg.push({ circles, cap });
  }
}
function updateCollDebug() {
  if (!COLL_DBG) return;
  initCollDebug();
  const list = [player, bot];
  for (let i = 0; i < 2; i++) {
    const p = list[i], d = collDbg && collDbg[i];
    if (!p || !d) continue;
    const shapes = playerShapes(p, []);
    let ci = 0;
    for (let k = 0; k < shapes.length; k++) {
      const sh = shapes[k];
      if (sh.kind === 'capsule') {
        const pts = [];
        const N = 14;
        for (let j = 0; j <= N; j++) { const a = Math.PI * (j / N); pts.push(new THREE.Vector3(sh.x + Math.cos(a) * sh.r, sh.y1 + Math.sin(a) * sh.r, 0)); }
        for (let j = 0; j <= N; j++) { const a = Math.PI + Math.PI * (j / N); pts.push(new THREE.Vector3(sh.x + Math.cos(a) * sh.r, sh.y0 + Math.sin(a) * sh.r, 0)); }
        d.cap.geometry.setFromPoints(pts);
      } else if (ci < d.circles.length) {
        const ln = d.circles[ci++];
        ln.position.set(sh.x, sh.y, 0);
        ln.scale.set(sh.r, sh.r, 1);
      }
    }
  }
}

function updateVisuals(dt, t) {
  ballMesh.position.set(ball.x, ball.y, 0);

  // iz
  trailHistory.push(ball.x, ball.y);
  if (trailHistory.length > TRAIL_N * 2) trailHistory.splice(0, 2);
  for (let i = 0; i < TRAIL_N; i++) {
    const idx = Math.max(0, trailHistory.length / 2 - TRAIL_N + i);
    trailPos[i * 3] = trailHistory[idx * 2] || 0;
    trailPos[i * 3 + 1] = trailHistory[idx * 2 + 1] || 0;
    trailPos[i * 3 + 2] = 0;
    const f = clamp(1 - i / TRAIL_N, 0, 1);
    const gl = f * f * 0.55;
    trailCol[i * 3] = gl; trailCol[i * 3 + 1] = gl * 0.85; trailCol[i * 3 + 2] = gl * 0.6;
  }
  trailGeo.attributes.position.needsUpdate = true;
  trailGeo.attributes.color.needsUpdate = true;

  // to'r tebranishi (gol)
  goals.forEach(g => {
    if (g.wob > 0) {
      g.wob = Math.max(0, g.wob - dt * 1.5);
      const pos = g.back.geometry.attributes.position;
      const base = g.back.userData.base;
      for (let i = 0; i < pos.count; i++) {
        const bx = base[i * 3], by = base[i * 3 + 1];
        const w = Math.sin(t * 26 + by * 3 + bx * 2) * 0.16 * g.wob;
        pos.array[i * 3 + 2] = w;
      }
      pos.needsUpdate = true;
    }
  });

  // konfetti
  if (confLife > 0) {
    confLife -= dt;
    const d = new THREE.Object3D();
    confData.forEach((c, i) => {
      c.v.y -= 10 * dt;
      c.p.addScaledVector(c.v, dt);
      c.r.x += c.s * dt; c.r.y += c.s * 0.8 * dt;
      d.position.copy(c.p);
      d.rotation.set(c.r.x, c.r.y, c.r.z);
      d.scale.setScalar(confLife > 0.4 ? 1 : confLife / 0.4);
      d.updateMatrix();
      confetti.setMatrixAt(i, d.matrix);
    });
    confetti.instanceMatrix.needsUpdate = true;
    confetti.visible = true;
  } else confetti.visible = false;
  updateCollDebug();
}

/* ---------------------------------------------------------------- boshqaruv */
function bindHold(id, keyName) {
  const b = el(id);
  const on = (e) => { e.preventDefault(); held[keyName] = true; b.classList.add('on'); try { b.setPointerCapture(e.pointerId); } catch (err) {} };
  const off = () => { held[keyName] = false; b.classList.remove('on'); };
  b.addEventListener('pointerdown', on);
  b.addEventListener('pointerup', off);
  b.addEventListener('pointercancel', off);
  b.addEventListener('pointerleave', off);
}
bindHold('btnL', 'left');
bindHold('btnR', 'right');

function bindTap(id, fn) {
  const b = el(id);
  b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.classList.add('on'); fn(); });
  const up = () => b.classList.remove('on');
  b.addEventListener('pointerup', up);
  b.addEventListener('pointercancel', up);
  b.addEventListener('pointerleave', up);
}
bindTap('btnK', () => {
  if (G.mode === 'online') { if (G.state === 'play') onlineKick(false); return; }
  if (G.state === 'play' && player) tryKick(player, false);
});
bindTap('btnH', () => {
  if (G.mode === 'online') { if (G.state === 'play') onlineKick(true); return; }
  if (G.state === 'play' && player) tryKick(player, true);
});
bindTap('btnJ', () => {
  if (G.mode === 'online') { if (G.state === 'play') onlineJump(); return; }
  if (G.state === 'play' && player) doJump(player);
});

window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') held.left = true;
  if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') held.right = true;
  const on2 = G.mode === 'online';
  if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') { if (G.state === 'play') { if (on2) onlineJump(); else if (player) doJump(player); } }
  if (e.key === 'j' || e.key === 'J' || e.key === 'z' || e.key === 'Z') { if (G.state === 'play') { if (on2) onlineKick(false); else if (player) tryKick(player, false); } }
  if (e.key === 'k' || e.key === 'K' || e.key === 'x' || e.key === 'X') { if (G.state === 'play') { if (on2) onlineKick(true); else if (player) tryKick(player, true); } }
});
window.addEventListener('keyup', (e) => {
  if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') held.left = false;
  if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') held.right = false;
});

/* ---------------------------------------------------------------- menyu */
/* Qahramon avatari — 62×62 karta ichida to'liq ko'rinadigan katta bosh */
function faceCanvas(def) {
  const S = 256, c = cv(S, S), x = c.getContext('2d');
  /* fon */
  const bg = x.createLinearGradient(0, 0, 0, S);
  bg.addColorStop(0, '#3a2413'); bg.addColorStop(1, '#160d07');
  x.fillStyle = bg; x.fillRect(0, 0, S, S);
  const gl = x.createRadialGradient(128, 92, 6, 128, 112, 160);
  gl.addColorStop(0, 'rgba(244,214,170,.30)'); gl.addColorStop(1, 'rgba(244,214,170,0)');
  x.fillStyle = gl; x.fillRect(0, 0, S, S);

  /* yelka (forma) */
  x.fillStyle = def.kit;
  x.beginPath(); x.ellipse(128, 272, 106, 58, 0, Math.PI, 0); x.fill();
  x.fillStyle = def.kit2;
  x.beginPath(); x.ellipse(128, 276, 34, 22, 0, Math.PI, 0); x.fill();

  /* quloqlar */
  x.fillStyle = def.skin;
  [-1, 1].forEach((sd) => {
    x.beginPath(); x.ellipse(128 + sd * 72, 136, 15, 19, 0, 0, TAU); x.fill();
  });

  /* bosh */
  x.fillStyle = def.skin;
  x.beginPath(); x.arc(128, 124, 74, 0, TAU); x.fill();
  x.fillStyle = 'rgba(0,0,0,.07)';
  x.beginPath(); x.ellipse(128, 184, 50, 20, 0, 0, TAU); x.fill();

  /* soch */
  x.fillStyle = def.hair;
  if (def.hairType === 'afro') {
    x.beginPath(); x.arc(128, 108, 88, Math.PI * 1.02, Math.PI * 1.98); x.fill();
    for (let i = 0; i < 7; i++) {
      const a = Math.PI + (i * Math.PI) / 6;
      x.beginPath(); x.arc(128 + Math.cos(a) * 76, 108 + Math.sin(a) * 76, 16, 0, TAU); x.fill();
    }
  } else if (def.hairType === 'curly') {
    x.beginPath(); x.arc(128, 112, 78, Math.PI * 1.03, Math.PI * 1.97); x.fill();
    for (let i = 0; i < 9; i++) {
      const a = Math.PI * 1.03 + (i * (Math.PI * 0.94)) / 8;
      x.beginPath(); x.arc(128 + Math.cos(a) * 74, 112 + Math.sin(a) * 74, 15, 0, TAU); x.fill();
    }
  } else {
    x.beginPath(); x.arc(128, 118, 78, Math.PI * 1.02, Math.PI * 1.98); x.fill();
    /* peshона chizig'i */
    x.beginPath(); x.moveTo(52, 118); x.quadraticCurveTo(128, 62, 204, 118);
    x.quadraticCurveTo(128, 92, 52, 118); x.fill();
    if (def.hairType === 'spiky') {
      for (let i = -2; i <= 2; i++) {
        x.beginPath();
        x.moveTo(128 + i * 30 - 17, 72);
        x.lineTo(128 + i * 30, 30 + Math.abs(i) * 8);
        x.lineTo(128 + i * 30 + 17, 72);
        x.fill();
      }
    }
    if (def.hairType === 'mohawk') {
      x.beginPath(); x.ellipse(128, 56, 24, 44, 0, 0, TAU); x.fill();
    }
    if (def.hairType === 'bun') {
      x.beginPath(); x.arc(128, 34, 28, 0, TAU); x.fill();
    }
  }

  /* qoshlar */
  x.strokeStyle = def.hair; x.lineWidth = 8; x.lineCap = 'round';
  [-1, 1].forEach((sd) => {
    x.beginPath(); x.moveTo(128 + sd * 48, 104); x.lineTo(128 + sd * 16, 98); x.stroke();
  });

  /* ko'zlar */
  [-1, 1].forEach((sd) => {
    x.fillStyle = '#fff';
    x.beginPath(); x.ellipse(128 + sd * 30, 130, 21, 25, 0, 0, TAU); x.fill();
    x.fillStyle = '#241a10';
    x.beginPath(); x.arc(128 + sd * 30 + sd * 2, 133, 11, 0, TAU); x.fill();
    x.fillStyle = '#fff';
    x.beginPath(); x.arc(128 + sd * 30 + sd * 6, 126, 4.5, 0, TAU); x.fill();
  });

  /* yonoq */
  x.fillStyle = 'rgba(214,90,70,.22)';
  [-1, 1].forEach((sd) => {
    x.beginPath(); x.ellipse(128 + sd * 52, 160, 15, 10, 0, 0, TAU); x.fill();
  });

  /* burun va og'iz */
  x.fillStyle = 'rgba(0,0,0,.18)';
  x.beginPath(); x.ellipse(128, 156, 9, 7, 0, 0, TAU); x.fill();
  x.strokeStyle = '#8a3b34'; x.lineWidth = 7;
  x.beginPath(); x.moveTo(108, 176); x.quadraticCurveTo(128, 194, 148, 176); x.stroke();

  return c;
}

(function buildChars() {
  CHARS.forEach((c, i) => {
    const d = document.createElement('div');
    d.className = 'ch' + (i === 0 ? ' on' : '');
    d.dataset.i = i;
    d.appendChild(faceCanvas(c));
    const b = document.createElement('b'); b.textContent = c.name; d.appendChild(b);
    const s = document.createElement('span'); s.textContent = c.sub; d.appendChild(s);
    d.addEventListener('click', () => {
      G.charIndex = i;
      [...ui.charGrid.children].forEach(ch => ch.classList.toggle('on', ch === d));
      sfx.init(); sfx.ui(); haptic('tap');
    });
    ui.charGrid.appendChild(d);
  });
})();

ui.diffs.addEventListener('click', (e) => {
  const d = e.target.closest('.diff');
  if (!d) return;
  G.diff = d.dataset.d;
  [...ui.diffs.children].forEach(x => x.classList.toggle('on', x === d));
  sfx.init(); sfx.ui(); haptic('tap');
});

el('modeFriend').addEventListener('click', () => {
  sfx.init(); sfx.ui(); haptic('tap');
  openOnline();
});

/* ---------- onlayn ekran tugmalari ---------- */
el('onlineBack').addEventListener('click', () => {
  if (net && net.connected) net.leave();
  onlineActive = false;
  showScreen('home');
});

el('btnCreate').addEventListener('click', () => {
  haptic('tap'); sfx.ui();
  if (!netReady) { netConnect(); onlineStatus('Ulanmoqda…, qayta bosing', 'bad'); return; }
  onlineStatus('Xona yaratilmoqda…');
  net.create();
});

el('btnJoin').addEventListener('click', () => {
  haptic('tap'); sfx.ui();
  const code = (el('codeIn').value || '').replace(/\D/g, '');
  if (code.length !== 4) { onlineStatus('Kod 4 xonali bo\u2019lishi kerak', 'bad'); return; }
  if (!netReady) { netConnect(); onlineStatus('Ulanmoqda…, qayta bosing', 'bad'); return; }
  onlineStatus('Xonaga kirilmoqda…');
  net.join(code);
});

el('codeIn').addEventListener('input', (e) => {
  const v = (e.target.value || '').replace(/\D/g, '').slice(0, 4);
  e.target.value = v;
  if (v.length === 4) { try { el('codeIn').blur(); } catch (err) {} }
});

el('btnCopy').addEventListener('click', () => {
  const code = el('roomCode').textContent;
  haptic('tap');
  const done = () => toast('Kod nusxalandi: ' + code);
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(code).then(done, done);
    else done();
  } catch (e) { done(); }
});

el('btnCancel').addEventListener('click', () => {
  if (net && net.connected) net.leave();
  showOnlinePanel('choose');
  onlineStatus('Bekor qilindi');
});

el('btnResume').addEventListener('click', () => {
  const tok = (() => { try { return localStorage.getItem(NETK.TOKEN) || ''; } catch (e) { return ''; } })();
  if (!tok) { showOnlinePanel('choose'); return; }
  netConnect();
  setTimeout(() => { if (net) net.send({ t: 'resume', token: tok }); }, 400);
  onlineStatus('Tiklanmoqda…');
});

ui.playBtn.addEventListener('click', () => { sfx.init(); startMatch(); });
ui.againBtn.addEventListener('click', () => {
  if (G.lastMode === 'online' && net && net.connected) {
    ui.end.classList.remove('on');
    onlineActive = true;
    onlineStatus('Yangi o’yin kutilmoqda…');
    net.rematch();
    toast('Raqib javobi kutilmoqda…');
    return;
  }
  startMatch();
});
ui.menuBtn.addEventListener('click', () => {
  G.state = 'menu';
  ui.stage.classList.remove('on'); ui.superWrap.classList.remove('on');
  document.body.classList.remove('rotate');
  showScreen('home');
});
ui.pauseBtn.addEventListener('click', () => {
  if (G.state !== 'play') return;
  if (G.mode === 'online') { toast('Onlayn o\u2019yinda pauza yo\u2019q'); return; }
  G.state = 'pause'; ui.pause.classList.add('on');
});
ui.resumeBtn.addEventListener('click', () => { ui.pause.classList.remove('on'); G.state = 'play'; });
ui.restartBtn.addEventListener('click', () => { ui.pause.classList.remove('on'); startMatch(); });
ui.quitBtn.addEventListener('click', () => {
  ui.pause.classList.remove('on');
  ui.stage.classList.remove('on'); ui.superWrap.classList.remove('on');
  G.state = 'menu'; document.body.classList.remove('rotate');
  showScreen('home');
});

function goHub() { haptic('tap'); location.href = '../'; }
el('backHome').addEventListener('click', goHub);
el('backEnd').addEventListener('click', goHub);
el('backPause').addEventListener('click', goHub);

try {
  const t = tgApp();
  if (t) {
    t.ready && t.ready();
    t.expand && t.expand();
    if (t.BackButton) { t.BackButton.show(); t.BackButton.onClick(goHub); }
  }
} catch (e) {}

/* --------------------------------------------------- ko'rinish balandligi
   iOS/Telegram'da 100vh ishonchsiz: manzil qatori va Telegram paneli
   yig'ilganda sakraydi. Shuning uchun Telegram viewportStableHeight ni
   CSS o'zgaruvchisiga yozamiz va ekranlar shu balandlikda turadi. */
function syncViewport() {
  const t = tgApp();
  let h = 0;
  try { h = (t && t.viewportStableHeight) || 0; } catch (e) { h = 0; }
  const vh = Math.round(Math.min(h || window.innerHeight, window.innerHeight) || window.innerHeight);
  document.documentElement.style.setProperty('--tg-vh', vh + 'px');
}
syncViewport();
try {
  const t = tgApp();
  if (t && t.onEvent) {
    t.onEvent('viewportChanged', syncViewport);
    t.onEvent('safeAreaChanged', syncViewport);
    t.onEvent('contentSafeAreaChanged', syncViewport);
  }
} catch (e) {}
window.addEventListener('resize', syncViewport);
window.addEventListener('orientationchange', () => setTimeout(syncViewport, 120));

/* ---------------------------------------------------------------- o'lcham */
function resize() {
  const stage = ui.stage;
  const w = stage.clientWidth || window.innerWidth;
  const h = stage.clientHeight || window.innerHeight;
  if (w < 2 || h < 2) return;
  renderer.setSize(w, h, false);
  const aspect = w / h;
  const hFov = 2 * Math.atan(CAM.fitHalf / CAM.dist);
  const vFov = 2 * Math.atan(Math.tan(hFov / 2) / aspect);
  camera.fov = clamp(THREE.MathUtils.radToDeg(vFov), 24, 84);
  camera.aspect = aspect;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', () => setTimeout(resize, 260));

/* ---------------------------------------------------------------- xato / FPS */
window.addEventListener('error', (e) => {
  try { toast('Xatolik: ' + String((e && e.message) || 'xato').slice(0, 60), 4000); } catch (err) {}
});
const SHOW_FPS = QS0.get('fps') === '1';
let fpsAcc = 0, fpsCnt = 0, fpsEl = null;
if (SHOW_FPS) {
  fpsEl = document.createElement('div');
  fpsEl.style.cssText = 'position:fixed;left:6px;top:6px;z-index:99;font:900 11px monospace;color:#7cf5c0;background:#000a;padding:3px 6px;border-radius:6px';
  fpsEl.textContent = 'fps …';
  document.body.appendChild(fpsEl);
}
const _fpsHook = () => {
  if (!fpsEl) return;
  fpsAcc += 1 / 60; fpsCnt++;
  if (fpsAcc > 0.5) { fpsEl.textContent = 'fps ' + Math.round(fpsCnt / fpsAcc); fpsAcc = 0; fpsCnt = 0; }
};
setInterval(_fpsHook, 16);

/* sinov: ?screen=online — onlayn ekranni darhol ochish */
const OPEN_ONLINE = QS0.get('screen') === 'online';

/* ---------------------------------------------------------------- start */
resize();
ui.boot.classList.add('off');
mark('start');
if (!NOLOOP) requestAnimationFrame(frame);
if (OPEN_ONLINE) setTimeout(() => { try { openOnline(); } catch (e) { console.log('online open xato', e); } }, 60);

function syncCam() {
  camera.position.set(camX, CAM.height, CAM.dist);
  camera.lookAt(ball.x * 0.06, clamp(CAM.look + (ball.y - 1) * 0.12, CAM.look, 4.1), 0);
  camera.updateMatrixWorld(true);
  camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
}

window.ONE_FUTBOL = {
  G, ball, startMatch, kickOff, CHARS, camera, THREE, scene, renderer,
  project: (x, y, z) => { syncCam(); const v = new THREE.Vector3(x, y, z).project(camera); return [+v.x.toFixed(3), +v.y.toFixed(3)]; },
  // sinov uchun: kadrga bog'lanmagan deterministik qadam
  sim: (n = 1, dt = 1 / 120) => { for (let i = 0; i < n; i++) simStep(dt); },
  vis: (dt = 1 / 60) => updateVisuals(dt, performance.now() / 1000),
  kick: (high) => (player ? tryKick(player, !!high) : false),
  jump: () => (player ? doJump(player) : false),
  hold: (dir) => { held.left = dir === 'left'; held.right = dir === 'right'; },
  goalsInfo: () => goals.map(g => ({
    sign: g.sign,
    whitePosts: g.g.children.filter(c => c.isMesh && c.geometry.type === 'CylinderGeometry').length,
    nets: g.g.children.filter(c => c.isMesh && c.material.map && c.material.transparent).length,
    wob: +g.wob.toFixed(2)
  })),
  netWobble: () => Math.max(0, ...goals.map(g => g.wob)),
  crowdBoost: () => crowdBoost,
  ballScreen: () => { syncCam(); const a = new THREE.Vector3(ball.x, ball.y - BALL_R, 0).project(camera), b = new THREE.Vector3(ball.x, ball.y + BALL_R, 0).project(camera); return +Math.abs(b.y - a.y).toFixed(4); },
  resize,
  /* onlayn sinov uchun */
  online: {
    open: () => openOnline(),
    connect: () => netConnect(),
    create: () => (net ? net.create() : false),
    join: (c) => (net ? net.join(c) : false),
    resume: () => { try { return net && net.send({ t: 'resume', token: localStorage.getItem(NETK.TOKEN) || '' }); } catch (e) { return false; } },
    leave: () => (net ? net.leave() : false),
    rematch: () => (net ? net.rematch() : false),
    kick: (high) => onlineKick(!!high),
    jump: () => onlineJump(),
    tick: (n = 1, dt = 1 / 60) => { for (let i = 0; i < n; i++) onlineFrame(dt); },
    status: () => (el('onStatus') ? el('onStatus').textContent : ''),
    panel: () => ['onChoose', 'onWait', 'onResume'].filter((id) => el(id) && !el(id).hidden).join(','),
    code: () => (el('roomCode') ? el('roomCode').textContent : ''),
    setCode: (c) => { if (el('codeIn')) el('codeIn').value = c; },
    click: (id) => { const n = el(id); if (n) n.click(); return !!n; },
    info: () => ({
      mode: G.mode, side: mySide, active: onlineActive, ready: netReady,
      rtt: net ? net.rtt : -1, net: net ? net.state : 'none',
      hasM: !!M, score: [G.scoreP, G.scoreB], time: +G.time.toFixed(1),
      mstate: M ? M.state : 'none', golden: !!G.golden,
      ball: M ? [+M.ball.x.toFixed(2), +M.ball.y.toFixed(2)] : null,
      p: M ? M.players.map((x) => [+x.x.toFixed(2), +x.y.toFixed(2)]) : null,
      panel: ['onChoose', 'onWait', 'onResume'].filter((id) => el(id) && !el(id).hidden).join(','),
      stage: ui.stage.classList.contains('on')
    })
  },
  get player() { return player; }, get bot() { return bot; },
  get faces() { return [player, bot].map(p => Math.round(p.rig.root.rotation.y * 1000) / 1000); },
  get stats() {
    let meshes = 0, calls = 0, tris = 0;
    scene.traverse(o => { if (o.isMesh || o.isPoints || o.isSprite) { meshes++; if (o.geometry && o.geometry.index) tris += o.geometry.index.count / 3; } });
    return { meshes, drawCalls: renderer.info ? renderer.info.render.calls : -1, triangles: renderer.info ? renderer.info.render.triangles : -1 };
  }
};
