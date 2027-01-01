/* =====================================================================
   ONE FUTBOL — katta boshli 3D futbol (Three.js)
   1-qadam: bot rejimi, sayqallangan grafika.
   ===================================================================== */
import * as THREE from '../assets/three.module.min.js';

const QS0 = new URLSearchParams(location.search);
const DBG = QS0.get('debug') === '1';
const mark = (m) => { if (DBG) console.log('[boot] ' + m + ' @' + Math.round(performance.now())); };

/* ---------------------------------------------------------------- utils */
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[(Math.random() * arr.length) | 0];
const TAU = Math.PI * 2;

/* ---------------------------------------------------------------- hooks */
const tgApp = () => (window.Telegram && window.Telegram.WebApp) || null;
function haptic(kind) {
  try {
    const h = tgApp() && tgApp().HapticFeedback;
    if (!h) return;
    if (kind === 'goal') h.notificationOccurred('success');
    else if (kind === 'tap') h.selectionChanged();
    else h.impactOccurred(kind); // light | medium | heavy | rigid | soft
  } catch (e) {}
}
function vibrate(ms) { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} }

/* ---------------------------------------------------------------- sound */
class Sfx {
  constructor() { this.ctx = null; this.master = null; this.crowdGain = null; this.enabled = true; }
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.55;
    this.master.connect(this.ctx.destination);
    // stadion shovqini (loop)
    const len = this.ctx.sampleRate * 2;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      last = (last + 0.02 * w) / 1.02;
      d[i] = last * 3.2;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf; src.loop = true;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass'; bp.frequency.value = 700; bp.Q.value = 0.7;
    this.crowdGain = this.ctx.createGain();
    this.crowdGain.gain.value = 0.06;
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
    const buf = this.ctx.createBuffer(1, n, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const src = this.ctx.createBufferSource(); src.buffer = buf;
    const bp = this.ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = freq; bp.Q.value = q;
    const g = this.ctx.createGain(); g.gain.value = gain;
    src.connect(bp).connect(g).connect(this.master);
    src.start(t0);
  }
  kick(power = 1) {
    this.noise(0.11, 0.34 * power, 900, 1.2);
    this.tone(150, 0.13, 'triangle', 0.3 * power, -70);
  }
  head() { this.noise(0.08, 0.22, 1600, 1.6); this.tone(430, 0.07, 'sine', 0.14, -160); }
  whistle() { this.tone(2100, 0.10, 'square', 0.09, 60); this.tone(2400, 0.13, 'square', 0.07, -80, 0.11); }
  goal() {
    [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.3, 'triangle', 0.22, 0, i * 0.085));
    if (this.crowdGain) {
      const g = this.crowdGain.gain, t = this.ctx.currentTime;
      g.cancelScheduledValues(t); g.setValueAtTime(0.34, t); g.linearRampToValueAtTime(0.07, t + 2.6);
    }
  }
  superShot() {
    this.tone(320, 0.42, 'sawtooth', 0.16, 900);
    this.noise(0.3, 0.2, 2400, 0.8);
  }
  jump() { this.tone(560, 0.12, 'sine', 0.16, 240); }
  ui() { this.tone(660, 0.06, 'sine', 0.13); }
}
const sfx = new Sfx();

/* ---------------------------------------------------------------- matnlar */
const CHARS = [
  { id: 'bek', name: 'Bekzod', sub: 'Temir bosh', skin: '#f2c39c', hair: '#3a2213', style: 'spiky', jersey: '#22406e', accent: '#8fc6ff', boot: '#f0f3f7', bootAcc: '#d7dee8' },
  { id: 'sar', name: 'Sardor', sub: 'Qoya', skin: '#cf9a6e', hair: '#171310', style: 'beard', jersey: '#1d6b48', accent: '#66e0a3', boot: '#f4f6f8', bootAcc: '#2fbf74' },
  { id: 'jas', name: 'Jasur', sub: 'Chaqmoq', skin: '#f6ceaa', hair: '#f2c531', style: 'mohawk', jersey: '#8f2233', accent: '#ffd76a', boot: '#ffe9a8', bootAcc: '#e8483c' },
  { id: 'dil', name: 'Dilshod', sub: 'Ko\u2019zoynak', skin: '#e8b98f', hair: '#241a14', style: 'shades', jersey: '#4a2c86', accent: '#b48cff', boot: '#f2f4f8', bootAcc: '#8b6bff' },
  { id: 'tem', name: 'Temur', sub: 'Sardor', skin: '#dba87e', hair: '#1d1512', style: 'band', jersey: '#a35a1c', accent: '#ffb066', boot: '#faf1e2', bootAcc: '#e07a2c' },
  { id: 'azi', name: 'Aziz', sub: 'Snayper', skin: '#f4c7a0', hair: '#2c1b10', style: 'cap', jersey: '#1f6f86', accent: '#63d6d0', boot: '#eef6f7', bootAcc: '#22b9b3' }
];

/* ---------------------------------------------------------------- teksturalar */
function cv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

function grassTexture() {
  const c = cv(512, 512), x = c.getContext('2d');
  x.fillStyle = '#2f7d3a'; x.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 8; i++) {
    x.fillStyle = i % 2 ? '#2b7636' : '#348a41';
    x.fillRect(0, i * 64, 512, 64);
  }
  for (let i = 0; i < 5200; i++) {
    x.fillStyle = 'rgba(255,255,255,' + (Math.random() * 0.045) + ')';
    x.fillRect(Math.random() * 512, Math.random() * 512, 2, 3);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(6, 4);
  t.anisotropy = 4;
  return t;
}

function netTexture() {
  const c = cv(128, 128), x = c.getContext('2d');
  x.clearRect(0, 0, 128, 128);
  x.strokeStyle = 'rgba(255,255,255,.85)'; x.lineWidth = 2;
  for (let i = 0; i <= 128; i += 16) {
    x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 128); x.stroke();
    x.beginPath(); x.moveTo(0, i); x.lineTo(128, i); x.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

function ballTexture() {
  const c = cv(512, 256), x = c.getContext('2d');
  x.fillStyle = '#f7f7f2'; x.fillRect(0, 0, 512, 256);
  // soyali qirralar
  const g = x.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, 'rgba(0,0,0,.16)'); g.addColorStop(.45, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.22)');
  x.fillStyle = g; x.fillRect(0, 0, 512, 256);
  // qora beshburchaklar (oddiy naqsh)
  const pent = (cx0, cy0, r, rot) => {
    x.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = rot + i * TAU / 5;
      const px = cx0 + Math.cos(a) * r, py = cy0 + Math.sin(a) * r;
      i ? x.lineTo(px, py) : x.moveTo(px, py);
    }
    x.closePath(); x.fillStyle = '#15161a'; x.fill();
  };
  for (let i = 0; i < 5; i++) pent(52 + i * 102, 78 + (i % 2) * 100, 30, i * 0.9);
  for (let i = 0; i < 5; i++) pent(103 + i * 102, 178 - (i % 2) * 100, 30, i * 1.3 + .5);
  const t = new THREE.CanvasTexture(c);
  return t;
}

function adTexture(text) {
  const c = cv(512, 128), x = c.getContext('2d');
  x.fillStyle = '#160d08'; x.fillRect(0, 0, 512, 128);
  x.strokeStyle = '#a0673a'; x.lineWidth = 6; x.strokeRect(3, 3, 506, 122);
  x.fillStyle = '#e9c08a';
  x.font = '900 58px -apple-system,Segoe UI,Roboto,sans-serif';
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(text, 256, 68);
  return new THREE.CanvasTexture(c);
}

/* yuz teksturasi: sfera uchun (u bo'ylab o'raladi) */
function drawFace(def) {
  const c = cv(512, 512), x = c.getContext('2d');
  const cx = 256;
  // teri
  x.fillStyle = def.skin; x.fillRect(0, 0, 512, 512);
  // yonidagi soya (sfera bo'ylab)
  const sh = x.createLinearGradient(0, 0, 512, 0);
  sh.addColorStop(0, 'rgba(0,0,0,.18)'); sh.addColorStop(.5, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,.18)');
  x.fillStyle = sh; x.fillRect(0, 0, 512, 512);

  // quloqlar
  x.fillStyle = def.skin;
  x.beginPath(); x.ellipse(cx - 132, 300, 26, 38, 0, 0, TAU); x.fill();
  x.beginPath(); x.ellipse(cx + 132, 300, 26, 38, 0, 0, TAU); x.fill();
  x.strokeStyle = 'rgba(0,0,0,.16)'; x.lineWidth = 4;
  x.beginPath(); x.ellipse(cx - 132, 300, 12, 18, 0, 0, TAU); x.stroke();
  x.beginPath(); x.ellipse(cx + 132, 300, 12, 18, 0, 0, TAU); x.stroke();

  // soch (butun yuqori qism)
  x.fillStyle = def.hair;
  x.beginPath();
  x.moveTo(0, 0); x.lineTo(512, 0); x.lineTo(512, 168);
  x.quadraticCurveTo(430, 130, 380, 160);
  x.quadraticCurveTo(320, 190, cx, 186);
  x.quadraticCurveTo(200, 190, 132, 160);
  x.quadraticCurveTo(82, 132, 0, 168);
  x.closePath(); x.fill();

  if (def.style === 'spiky') {
    x.fillStyle = def.hair;
    for (let i = 0; i < 11; i++) {
      const px = i * 48 + 8;
      x.beginPath();
      x.moveTo(px, 150); x.lineTo(px + 26, 54 + (i % 3) * 22); x.lineTo(px + 50, 150);
      x.closePath(); x.fill();
    }
  } else if (def.style === 'mohawk') {
    x.fillStyle = def.hair;
    x.beginPath(); x.moveTo(cx - 34, 176); x.lineTo(cx - 22, 34); x.lineTo(cx + 22, 30); x.lineTo(cx + 34, 176);
    x.closePath(); x.fill();
  } else if (def.style === 'cap') {
    x.fillStyle = def.accent;
    x.beginPath(); x.moveTo(0, 0); x.lineTo(512, 0); x.lineTo(512, 150);
    x.quadraticCurveTo(380, 120, 256, 128); x.quadraticCurveTo(132, 120, 0, 150);
    x.closePath(); x.fill();
    x.fillStyle = '#0f3a44';
    x.beginPath(); x.ellipse(cx, 150, 148, 30, 0, 0, TAU); x.fill();
    x.fillStyle = def.accent;
    x.beginPath(); x.ellipse(cx, 142, 62, 24, 0, 0, TAU); x.fill();
  } else if (def.style === 'band') {
    x.fillStyle = def.accent;
    x.fillRect(0, 208, 512, 40);
    x.fillStyle = 'rgba(255,255,255,.35)';
    x.fillRect(0, 214, 512, 6);
  }

  // qosh
  x.strokeStyle = def.style === 'mohawk' ? '#7a5a10' : '#241610';
  x.lineWidth = 13; x.lineCap = 'round';
  x.beginPath(); x.moveTo(cx - 96, 258); x.quadraticCurveTo(cx - 58, 240, cx - 22, 254); x.stroke();
  x.beginPath(); x.moveTo(cx + 96, 258); x.quadraticCurveTo(cx + 58, 240, cx + 22, 254); x.stroke();

  // ko'zlar
  const eye = (ex) => {
    x.fillStyle = '#ffffff';
    x.beginPath(); x.ellipse(ex, 300, 34, 40, 0, 0, TAU); x.fill();
    x.fillStyle = '#2a1a10';
    x.beginPath(); x.ellipse(ex + 4, 306, 17, 21, 0, 0, TAU); x.fill();
    x.fillStyle = '#fff';
    x.beginPath(); x.ellipse(ex + 11, 296, 6, 7, 0, 0, TAU); x.fill();
  };
  if (def.style === 'shades') {
    x.fillStyle = '#141018';
    x.fillRect(cx - 138, 268, 276, 66);
    x.fillStyle = 'rgba(255,255,255,.55)';
    x.fillRect(cx - 116, 280, 34, 10);
    x.fillRect(cx + 40, 292, 26, 8);
  } else { eye(cx - 60); eye(cx + 60); }

  // burun
  x.fillStyle = 'rgba(0,0,0,.22)';
  x.beginPath(); x.ellipse(cx, 348, 15, 11, 0, 0, TAU); x.fill();

  // yonoq
  x.fillStyle = 'rgba(226,92,72,.24)';
  x.beginPath(); x.ellipse(cx - 104, 352, 30, 20, 0, 0, TAU); x.fill();
  x.beginPath(); x.ellipse(cx + 104, 352, 30, 20, 0, 0, TAU); x.fill();

  // og'iz
  x.fillStyle = '#7d2b28';
  x.beginPath(); x.moveTo(cx - 52, 384); x.quadraticCurveTo(cx, 442, cx + 52, 384);
  x.quadraticCurveTo(cx, 404, cx - 52, 384); x.closePath(); x.fill();
  x.fillStyle = '#fff';
  x.beginPath(); x.moveTo(cx - 46, 386); x.quadraticCurveTo(cx, 398, cx + 46, 386);
  x.quadraticCurveTo(cx, 392, cx - 46, 386); x.closePath(); x.fill();

  if (def.style === 'beard') {
    x.fillStyle = def.hair;
    x.beginPath();
    x.moveTo(cx - 132, 340); x.quadraticCurveTo(cx - 120, 460, cx, 470);
    x.quadraticCurveTo(cx + 120, 460, cx + 132, 340);
    x.quadraticCurveTo(cx + 100, 420, cx, 422);
    x.quadraticCurveTo(cx - 100, 420, cx - 132, 340);
    x.closePath(); x.fill();
  }
  return c;
}

function thumbFromFace(canvas) {
  const t = cv(256, 256), x = t.getContext('2d');
  // yuz markazidan kvadrat kesim (toDataURL'siz — tezroq)
  x.drawImage(canvas, 101, 140, 310, 310, 0, 0, 256, 256);
  t.className = 'chimg';
  return t;
}

/* ---------------------------------------------------------------- scena */
const QS = QS0;
const LITE = QS.get('lite') === '1';   // sekin qurilmalar / test uchun yengil rejim
const STILL = parseInt(QS.get('still') || '0', 10) || 0; // test: N kadr chizib to'xtaydi
const NOFX = QS.get('nofx') === '1';   // test: WebGL'siz (faqat mantiq) 
const canvasEl = document.getElementById('view');
const renderer = NOFX ? {
  render() {}, setSize() {}, setPixelRatio() {}, setAnimationLoop() {},
  shadowMap: { enabled: false, type: 0 }, domElement: canvasEl
} : new THREE.WebGLRenderer({ canvas: canvasEl, antialias: !LITE, powerPreference: 'high-performance', preserveDrawingBuffer: LITE });
if (!NOFX) {
  renderer.setPixelRatio(LITE ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = !LITE;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
}
mark('renderer tayyor');

const scene = new THREE.Scene();

/* osmon */
(function sky() {
  const c = cv(64, 256), x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, '#0b1430');
  g.addColorStop(.45, '#1b2b52');
  g.addColorStop(.75, '#2c3a63');
  g.addColorStop(1, '#15203c');
  x.fillStyle = g; x.fillRect(0, 0, 64, 256);
  for (let i = 0; i < 90; i++) {
    x.fillStyle = 'rgba(255,255,255,' + (0.15 + Math.random() * 0.5) + ')';
    x.fillRect(Math.random() * 64, Math.random() * 120, 1, 1);
  }
  const t = new THREE.CanvasTexture(c);
  t.mapping = THREE.EquirectangularReflectionMapping;
  scene.background = t;
})();

mark('osmon tayyor');
/* kamera: yon tomondan, sal perspektiva bilan (kichik yaw) */
const CAM = {
  dist: 20.5,      // kameradan maydon markazigacha
  height: 7.0,     // balandlik
  look: 3.5,       // qarash nuqtasi balandligi
  fitHalf: 18.2,   // gorizontal sig'adigan yarim kenglik (maydon 14 + darvoza + zaxira)
  yaw: 2.2         // yon tomonga siljish -> hajmli ko'rinish
};
const camera = new THREE.PerspectiveCamera(45, 16 / 9, 0.1, 300);
camera.position.set(CAM.yaw, CAM.height, CAM.dist);
const camTarget = new THREE.Vector3(0, CAM.look, 0);

/* yorug'lik */
const hemi = new THREE.HemisphereLight(0xbcd2ff, 0x2a1a10, 0.85);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff2d8, 1.55);
sun.position.set(9, 24, 13);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.camera.left = -22; sun.shadow.camera.right = 22;
sun.shadow.camera.top = 18; sun.shadow.camera.bottom = -8;
sun.shadow.camera.near = 1; sun.shadow.camera.far = 60;
sun.shadow.bias = -0.0009;
sun.shadow.radius = 2.6;
scene.add(sun);
const fill1 = new THREE.DirectionalLight(0x9fc0ff, 0.5); fill1.position.set(-16, 10, 12); scene.add(fill1);
const fill2 = new THREE.DirectionalLight(0xffb066, 0.42); fill2.position.set(16, 8, -10); scene.add(fill2);

/* ---------------------------------------------------------------- maydon */
const FIELD_HALF = 14;     // darvoza chizig'i
const GOAL_H = 4.3;
const BALL_R = 0.52;
const PLAY_TOP = 11;

const world = new THREE.Group();
scene.add(world);

// o't
const pitchMat = new THREE.MeshStandardMaterial({ map: grassTexture(), roughness: 0.95, metalness: 0 });
const pitch = new THREE.Mesh(new THREE.PlaneGeometry(74, 46), pitchMat);
pitch.rotation.x = -Math.PI / 2;
pitch.receiveShadow = true;
world.add(pitch);

// oq chiziqlar
const lineMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8 });
function addStrip(w, h, x, y, z, rotY = 0) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), lineMat);
  m.rotation.x = -Math.PI / 2; m.rotation.z = rotY;
  m.position.set(x, 0.02, z || 0.001);
  world.add(m);
}
addStrip(0.22, 32, 0, 0, 0, 0);                       // o'rta chiziq
addStrip(0.18, 30, -FIELD_HALF, 0, 0, 0);             // chap chiziq
addStrip(0.18, 30, FIELD_HALF, 0, 0, 0);              // o'ng chiziq
// o'rta doira
const circle = new THREE.Mesh(new THREE.RingGeometry(4.4, 4.62, 48), lineMat);
circle.rotation.x = -Math.PI / 2; circle.position.set(0, 0.02, 0);
world.add(circle);
const centerDot = new THREE.Mesh(new THREE.CircleGeometry(0.22, 16), lineMat);
centerDot.rotation.x = -Math.PI / 2; centerDot.position.set(0, 0.02, 0);
world.add(centerDot);

// darvoza maydonchalari
function goalArea(sign) {
  const w = 0.18;
  addStrip(w, 9, sign * (FIELD_HALF - 4.4), 0, 4.6, Math.PI / 2);
  addStrip(w, 9, sign * (FIELD_HALF - 4.4), 0, -4.6, Math.PI / 2);
  addStrip(4.4, w, sign * (FIELD_HALF - 2.2), 0, 0, Math.PI / 2);
}
goalArea(-1); goalArea(1);

/* reklama taxtalari */
(function boards() {
  const tex = adTexture('ONE FUTBOL');
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: .7, emissive: 0x3a2410, emissiveIntensity: .55 });
  for (let i = -3; i <= 3; i++) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(5.4, 1.5, 0.24), mat);
    b.position.set(i * 5.6, 0.75, -7.2);
    world.add(b);
  }
})();

/* tribunalar + olomon */
const crowdUniforms = [];
function buildStands() {
  const seatMat = new THREE.MeshStandardMaterial({ color: 0x1a2438, roughness: 0.9 });
  const tiers = LITE ? [
    { y: 1.1, z: -9.2, h: 1.5, d: 2.6, n: 34, count: 70 },
    { y: 2.9, z: -12.0, h: 1.6, d: 2.6, n: 40, count: 80 },
    { y: 4.8, z: -14.8, h: 1.7, d: 2.6, n: 44, count: 90 }
  ] : [
    { y: 1.1, z: -9.2, h: 1.5, d: 2.6, n: 34, count: 300 },
    { y: 2.9, z: -12.0, h: 1.6, d: 2.6, n: 40, count: 360 },
    { y: 4.8, z: -14.8, h: 1.7, d: 2.6, n: 44, count: 400 }
  ];
  const palette = [0xe2b25a, 0xd8663f, 0x4a7fd6, 0x59c08a, 0xe8e2d4, 0x9a6bd6, 0xf0d8a8];
  tiers.forEach((t, ti) => {
    const base = new THREE.Mesh(new THREE.BoxGeometry(58, t.h, t.d), seatMat);
    base.position.set(0, t.y + t.h / 2 - t.h, t.z);
    base.receiveShadow = true;
    world.add(base);

    const geo = new THREE.BoxGeometry(0.36, 0.56, 0.32);
    const mat = new THREE.MeshStandardMaterial({ roughness: .85 });
    const inst = new THREE.InstancedMesh(geo, mat, t.count);
    inst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();
    const data = [];
    for (let i = 0; i < t.count; i++) {
      const px = rnd(-27, 27);
      const py = t.y + 0.28;
      const pz = t.z + rnd(-1.0, 1.0);
      inst.setColorAt(i, col.setHex(pick(palette)));
      data.push({ x: px, y: py, z: pz, ph: Math.random() * TAU, amp: rnd(0.03, 0.12) });
      dummy.position.set(px, py, pz);
      dummy.rotation.y = rnd(-0.3, 0.3);
      dummy.scale.setScalar(rnd(0.85, 1.15));
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    }
    inst.instanceColor.needsUpdate = true;
    world.add(inst);
    crowdUniforms.push({ inst, data, dummy, group: 0 });
  });
}
mark('maydon tayyor');
buildStands();
mark('tribuna tayyor');

// olomon tebranishi (kadr bo'yicha bo'lib yangilanadi)
let crowdTick = 0;
function animateCrowd(t) {
  crowdTick++;
  crowdUniforms.forEach((c, ci) => {
    if ((crowdTick + ci) % 2) return;
    const d = c.dummy;
    for (let i = 0; i < c.data.length; i += 2) {
      const p = c.data[i];
      d.position.set(p.x, p.y + Math.sin(t * 3.1 + p.ph) * p.amp, p.z);
      d.rotation.set(0, Math.sin(t * 1.7 + p.ph) * 0.25, 0);
      d.scale.setScalar(1);
      d.updateMatrix();
      c.inst.setMatrixAt(i, d.matrix);
    }
    for (let i = 1; i < c.data.length; i += 2) {
      const p = c.data[i];
      d.position.set(p.x, p.y + Math.sin(t * 3.1 + p.ph + 1.2) * p.amp, p.z);
      d.rotation.set(0, Math.sin(t * 1.7 + p.ph) * 0.25, 0);
      d.scale.setScalar(1);
      d.updateMatrix();
      c.inst.setMatrixAt(i, d.matrix);
    }
    c.inst.instanceMatrix.needsUpdate = true;
  });
}

/* projektorlar */
function floodlight(x, z, ry) {
  const g = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x2a3346, roughness: .8, metalness: .35 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 17, 8), poleMat);
  pole.position.y = 8.5;
  g.add(pole);
  const head = new THREE.Mesh(new THREE.BoxGeometry(5.2, 1.7, 0.7), poleMat);
  head.position.set(0, 17.1, 0);
  g.add(head);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) {
    const lamp = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.7),
      new THREE.MeshBasicMaterial({ color: 0xfff6d8 }));
    lamp.position.set(-1.7 + i * 1.7, 16.8 + j * 0.8, 0.37);
    g.add(lamp);
  }
  // glow
  const gc = cv(128, 128), gx = gc.getContext('2d');
  const rg = gx.createRadialGradient(64, 64, 0, 64, 64, 64);
  rg.addColorStop(0, 'rgba(255,246,214,.95)'); rg.addColorStop(.35, 'rgba(255,230,170,.35)');
  rg.addColorStop(1, 'rgba(255,230,170,0)');
  gx.fillStyle = rg; gx.fillRect(0, 0, 128, 128);
  const spr = new THREE.Sprite(new THREE.SpriteMaterial({
    map: new THREE.CanvasTexture(gc), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true
  }));
  spr.scale.set(13, 13, 1);
  spr.position.set(0, 17, 0.6);
  if (!LITE) g.add(spr);
  g.position.set(x, 0, z);
  g.rotation.y = ry;
  world.add(g);
}
floodlight(-24, -16, 0.5);
floodlight(24, -16, -0.5);
floodlight(-24, 12, 2.6);
floodlight(24, 12, -2.6);

/* darvozalar */
const nets = [];
function buildGoal(sign) {
  const g = new THREE.Group();
  const white = new THREE.MeshStandardMaterial({ color: 0xf2f5f8, roughness: .5, metalness: .1 });
  const postR = 0.14, gw = 3.0; // z bo'ylab kenglik
  const p1 = new THREE.Mesh(new THREE.CylinderGeometry(postR, postR, GOAL_H, 12), white);
  p1.position.set(0, GOAL_H / 2, -gw / 2); p1.castShadow = true; g.add(p1);
  const p2 = p1.clone(); p2.position.z = gw / 2; g.add(p2);
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(postR, postR, gw + postR * 2, 12), white);
  bar.rotation.x = Math.PI / 2; bar.position.set(0, GOAL_H, 0); bar.castShadow = true; g.add(bar);

  const nt = netTexture(); nt.repeat.set(6, 3);
  const netMat = new THREE.MeshBasicMaterial({ map: nt, transparent: true, opacity: .55, side: THREE.DoubleSide, depthWrite: false });
  const back = new THREE.Mesh(new THREE.PlaneGeometry(gw, GOAL_H), netMat);
  back.position.set(sign * 1.7, GOAL_H / 2, 0);
  back.rotation.y = Math.PI / 2 * -sign;
  g.add(back);
  const top = new THREE.Mesh(new THREE.PlaneGeometry(gw, 1.7), netMat);
  top.rotation.x = -Math.PI / 2; top.rotation.z = Math.PI / 2;
  top.position.set(sign * 0.85, GOAL_H, 0);
  g.add(top);
  const st = netTexture(); st.repeat.set(3, 3);
  const sideMat = new THREE.MeshBasicMaterial({ map: st, transparent: true, opacity: .5, side: THREE.DoubleSide, depthWrite: false });
  [-1, 1].forEach(s => {
    const side = new THREE.Mesh(new THREE.PlaneGeometry(1.7, GOAL_H), sideMat);
    side.position.set(sign * 0.85, GOAL_H / 2, s * gw / 2);
    g.add(side);
  });
  g.position.x = sign * FIELD_HALF;
  world.add(g);
  nets.push({ g, back, sign, wob: 0 });
}
buildGoal(-1); buildGoal(1);
mark('darvoza tayyor');

/* to'p */
const ballMesh = new THREE.Mesh(
  new THREE.SphereGeometry(BALL_R, 28, 20),
  new THREE.MeshStandardMaterial({ map: ballTexture(), roughness: .42, metalness: .02 })
);
ballMesh.castShadow = true;
world.add(ballMesh);

/* to'p izi */
const TRAIL_N = 26;
const trailGeo = new THREE.BufferGeometry();
const trailPos = new Float32Array(TRAIL_N * 3);
const trailCol = new Float32Array(TRAIL_N * 3);
trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPos, 3));
trailGeo.setAttribute('color', new THREE.BufferAttribute(trailCol, 3));
const trail = new THREE.Points(trailGeo, new THREE.PointsMaterial({
  size: 0.55, vertexColors: true, transparent: true, depthWrite: false,
  blending: THREE.AdditiveBlending, sizeAttenuation: true
}));
world.add(trail);
mark('to\u2019p tayyor');
const trailHistory = [];

/* konfetti */
const CONF_N = 150;
const confGeo = new THREE.PlaneGeometry(0.26, 0.36);
const confMat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, transparent: true });
const confetti = new THREE.InstancedMesh(confGeo, confMat, CONF_N);
confetti.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
confetti.count = CONF_N;
world.add(confetti);
const confData = [];
const confColors = [0xffd76a, 0xff7a5a, 0x63d6d0, 0xff9de0, 0x8fc6ff, 0xb6f06a];
for (let i = 0; i < CONF_N; i++) {
  confetti.setColorAt(i, new THREE.Color(confColors[i % confColors.length]));
  confData.push({ p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Vector3(), s: 0 });
}
confetti.instanceColor.needsUpdate = true;
let confLife = 0;

mark('konfetti tayyor');
/* ---------------------------------------------------------------- o'yinchi */
const HEAD_R = 1.02;
const HEAD_Y = 2.25;

function makePlayer(def, side) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const jerseyMat = new THREE.MeshStandardMaterial({ color: def.jersey, roughness: .72 });
  const accentMat = new THREE.MeshStandardMaterial({ color: def.accent, roughness: .6 });
  const skinMat = new THREE.MeshStandardMaterial({ color: def.skin, roughness: .78 });

  // tana
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.46, 0.5, 6, 14), jerseyMat);
  torso.position.y = 1.12; torso.castShadow = true;
  body.add(torso);
  // yelka
  const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.5, 14, 10), accentMat);
  shoulder.position.y = 1.46; shoulder.scale.set(1.15, .55, 1); shoulder.castShadow = true;
  body.add(shoulder);
  // qo'llar
  const armGeo = new THREE.CapsuleGeometry(0.13, 0.46, 4, 8);
  const armL = new THREE.Mesh(armGeo, accentMat); armL.position.set(-0.56, 1.2, 0.02); armL.castShadow = true;
  const armR = new THREE.Mesh(armGeo, accentMat); armR.position.set(0.56, 1.2, 0.02); armR.castShadow = true;
  body.add(armL, armR);
  // oyoqlar
  const legGeo = new THREE.CapsuleGeometry(0.15, 0.34, 4, 8);
  const legL = new THREE.Mesh(legGeo, skinMat); legL.position.set(-0.22, 0.55, 0.02); legL.castShadow = true;
  const legR = new THREE.Mesh(legGeo, skinMat); legR.position.set(0.22, 0.55, 0.02); legR.castShadow = true;
  body.add(legL, legR);
  // b o o t (bitta katta)
  const bootMat = new THREE.MeshStandardMaterial({ color: def.boot, roughness: .45 });
  const bootAccMat = new THREE.MeshStandardMaterial({ color: def.bootAcc, roughness: .4 });
  const bootR = new THREE.Group();
  const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.24, 0.34), bootMat);
  shoe.position.set(0.06, -0.03, 0);
  const toe = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), bootAccMat);
  toe.position.set(0.3, -0.02, 0); toe.scale.set(1.1, .8, 1);
  bootR.add(shoe, toe);
  bootR.position.set(0.22, 0.22, 0.02);
  bootR.traverse(o => { o.castShadow = true; });
  body.add(bootR);
  // ikkinchi oyoq uchun kichik krossovka
  const bootL = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.17, 0.26), bootAccMat);
  bootL.position.set(-0.22, 0.16, 0.02); bootL.castShadow = true;
  body.add(bootL);

  // katta bosh
  const faceCan = drawFace(def);
  const headGroup = new THREE.Group();
  const head = new THREE.Mesh(
    new THREE.SphereGeometry(HEAD_R, 30, 24),
    new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(faceCan), roughness: .62 })
  );
  head.rotation.y = -Math.PI / 2; // yuz +z tomonga
  head.castShadow = true;
  headGroup.add(head);
  headGroup.position.y = HEAD_Y;
  body.add(headGroup);

  root.position.y = 0;
  world.add(root);

  return {
    def, side, root, body, headGroup, head, armL, armR, legL, legR, bootR, bootL,
    x: side * 4.5, y: 0, vy: 0, vx: 0, facing: -side, // side -1: chapda turadi, o'ngga qaraydi
    onGround: true, kickCd: 0, animT: 0, kickAnim: 0, highAnim: 0, jumpAnim: 0,
    speed: 7.2, isBot: false, bob: Math.random() * TAU
  };
}

function placePlayer(p) {
  p.root.position.set(p.x, p.y, 0);
  p.body.rotation.y = p.facing >= 0 ? 0 : Math.PI;
  p.headGroup.rotation.y = p.facing >= 0 ? -0.32 : 0.32;
  p.headGroup.rotation.z = 0;
  p.armL.rotation.z = 0; p.armR.rotation.z = 0;
  p.bootR.rotation.z = 0;
  p.body.scale.set(1, 1, 1);
}

/* ---------------------------------------------------------------- holat */
const DIFF = {
  easy: { speed: 5.6, react: 0.34, err: 1.5, jump: 0.35, kickCd: 0.55 },
  medium: { speed: 6.9, react: 0.20, err: 0.85, jump: 0.6, kickCd: 0.42 },
  hard: { speed: 8.1, react: 0.11, err: 0.35, jump: 0.85, kickCd: 0.3 }
};

const G = {
  state: 'menu',        // menu | play | goal | over | pause
  diff: 'medium',
  charIndex: 0,
  time: 90,
  golden: false,
  scoreP: 0, scoreB: 0,
  superCharge: 0,
  shake: 0,
  goalTimer: 0
};

const ball = {
  x: 0, y: 6, vx: 0, vy: 0,
  spin: new THREE.Vector3()
};

let player = null, bot = null;
let botThink = 0, botTarget = 0, botKickT = 0;

const held = { left: false, right: false };
const press = { kick: false, high: false, jump: false };

mark('fabrika tayyor');
/* ---------------------------------------------------------------- HUD */
const el = (id) => document.getElementById(id);
const ui = {
  scP: el('scP'), scB: el('scB'), timer: el('timer'),
  superWrap: el('superWrap'), superFill: el('superFill'), superTag: el('superTag'),
  msg: el('msg'), toast: el('toast'), stage: el('stage'),
  home: el('home'), end: el('end'), pause: el('pause'), boot: el('boot'),
  playBtn: el('playBtn'), againBtn: el('againBtn'), menuBtn: el('menuBtn'),
  endTitle: el('endTitle'), endScore: el('endScore'), endSub: el('endSub'),
  charGrid: el('charGrid'), diffs: el('diffs'), pauseBtn: el('pauseBtn'),
  resumeBtn: el('resumeBtn'), restartBtn: el('restartBtn'), quitBtn: el('quitBtn')
};

let toastTimer = 0;
function toast(text, ms = 1800) {
  ui.toast.textContent = text;
  ui.toast.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => ui.toast.classList.remove('on'), ms);
}

function updHUD() {
  ui.scP.textContent = G.scoreP;
  ui.scB.textContent = G.scoreB;
  if (G.golden) {
    ui.timer.textContent = 'OLTIN';
    ui.timer.classList.add('gold');
  } else {
    const t = Math.max(0, Math.ceil(G.time));
    ui.timer.textContent = Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0');
    ui.timer.classList.toggle('gold', t <= 10);
  }
  const pct = clamp(G.superCharge, 0, 100);
  ui.superFill.style.width = pct + '%';
  const ready = pct >= 100;
  ui.superWrap.classList.toggle('ready', ready);
  ui.superTag.classList.toggle('on', ready);
  el('btnK').classList.toggle('super', ready);
}

/* ---------------------------------------------------------------- mansablar */
function showScreen(name) {
  [ui.home, ui.end, ui.pause].forEach(s => s.classList.remove('on'));
  if (name === 'home') ui.home.classList.add('on');
  if (name === 'end') ui.end.classList.add('on');
  if (name === 'pause') ui.pause.classList.add('on');
  document.body.classList.toggle('rotate', name === 'none' && window.innerHeight > window.innerWidth);
}

/* ---------------------------------------------------------------- oqim */
function startMatch() {
  sfx.init();
  G.scoreP = 0; G.scoreB = 0; G.time = 90; G.golden = false;
  G.superCharge = 0; G.shake = 0; G.state = 'play';
  ui.stage.classList.add('on');
  showScreen('none');
  document.body.classList.toggle('rotate', window.innerHeight > window.innerWidth);
  ui.superWrap.classList.add('on');

  if (!player) {
    player = makePlayer(CHARS[G.charIndex], -1);
    bot = makePlayer(CHARS[(G.charIndex + 3) % CHARS.length], 1);
    bot.isBot = true;
  } else {
    // yangi qahramon bilan qayta qurish
    world.remove(player.root); world.remove(bot.root);
    player = makePlayer(CHARS[G.charIndex], -1);
    bot = makePlayer(CHARS[(G.charIndex + 3) % CHARS.length], 1);
    bot.isBot = true;
  }
  const d = DIFF[G.diff];
  bot.speed = d.speed;

  kickOff(0);
  updHUD();
  if (STILL) { stillFrames = 0; requestAnimationFrame(frame); }
  setTimeout(resize, 30);
  sfx.whistle();
  haptic('medium');
}

function kickOff(dir) {
  ball.x = 0; ball.y = 6.5; ball.vx = 0; ball.vy = 0;
  trailHistory.length = 0;
  player.x = -4.6; player.y = 0; player.vy = 0; player.facing = 1; player.kickCd = 0;
  bot.x = 4.6; bot.y = 0; bot.vy = 0; bot.facing = -1; bot.kickCd = 0;
  placePlayer(player); placePlayer(bot);
  G.state = 'play';
}

function scoreGoal(who) {
  if (who === 'p') G.scoreP++; else G.scoreB++;
  updHUD();
  G.state = 'goal';
  G.goalTimer = 1.9;
  G.shake = 1;
  sfx.goal();
  haptic('goal');
  spawnConfetti();
  nets.forEach(n => { n.wob = 1; });
  showMsg(who === 'p' ? 'GOL!' : 'GOL!', who === 'p' ? "SEN YUTDING · TO'P KIRDI" : "RAQIB TO'P KIRITDI");
  if (G.golden) {
    G.state = 'goal';
    G.goalTimer = 1.9;
  }
}

function showMsg(big, small) {
  ui.msg.innerHTML = '<div><b style="display:block;text-align:center">' + big + '</b>' +
    (small ? '<small>' + small + '</small>' : '') + '</div>';
  ui.msg.classList.add('on');
  // qayta animatsiya
  const b = ui.msg.querySelector('b');
  if (b) { b.style.animation = 'none'; void b.offsetWidth; b.style.animation = ''; }
}

function hideMsg() { ui.msg.classList.remove('on'); ui.msg.innerHTML = ''; }

function spawnConfetti() {
  confLife = 2.6;
  confData.forEach((c, i) => {
    c.p.set(ball.x + rnd(-3, 3), rnd(5, 12), rnd(-2, 2));
    c.v.set(rnd(-5, 5), rnd(-1, 3), rnd(-3, 3));
    c.r.set(rnd(0, TAU), rnd(0, TAU), rnd(0, TAU));
    c.s = rnd(3, 9);
    confetti.setColorAt(i, new THREE.Color(pick(confColors)));
  });
  confetti.instanceColor.needsUpdate = true;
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
  ui.endSub.textContent = d > 0 ? "Zo'r o'yin! Botni yutding." : d === 0 ? "Oltin gol ham hal qilmadi." : "Yana urinib ko'r — botni yutasan.";
  ui.end.classList.add('on');
  sfx.whistle();
}

mark('holat tayyor');
/* ---------------------------------------------------------------- fizika */
function updatePlayer(p, dt, dir) {
  const accel = 46, fr = 12;
  if (dir !== 0) {
    p.vx += (dir * p.speed - p.vx) * Math.min(1, accel * dt / p.speed);
  } else {
    p.vx = lerp(p.vx, 0, Math.min(1, fr * dt));
  }
  p.x += p.vx * dt;
  p.x = clamp(p.x, -FIELD_HALF + 1.1, FIELD_HALF - 1.1);

  // sakrash
  if (!p.onGround) {
    p.vy -= 26 * dt;
    p.y += p.vy * dt;
    if (p.y <= 0) { p.y = 0; p.vy = 0; p.onGround = true; }
  }
  p.kickCd = Math.max(0, p.kickCd - dt);
  p.animT += dt;
  p.kickAnim = Math.max(0, p.kickAnim - dt * 3.2);
  p.highAnim = Math.max(0, p.highAnim - dt * 2.4);
  p.jumpAnim = lerp(p.jumpAnim, p.onGround ? 0 : 1, Math.min(1, dt * 10));

  // animatsiya
  const run = Math.abs(p.vx) / 8;
  p.bob += dt * (6 + run * 9);
  const bobY = Math.sin(p.bob) * 0.045 * (0.4 + run);
  p.body.position.y = bobY;
  p.body.rotation.z = clamp(-p.vx * 0.012, -0.12, 0.12);
  p.armL.rotation.z = Math.sin(p.bob) * 0.5 * (0.3 + run);
  p.armR.rotation.z = -Math.sin(p.bob) * 0.5 * (0.3 + run);
  p.legL.rotation.z = Math.sin(p.bob + 1) * 0.35 * (0.3 + run);
  // tepish animatsiyasi
  const ka = p.kickAnim;
  const ha = p.highAnim;
  p.bootR.rotation.z = -Math.sin(ka * Math.PI) * 1.5 - Math.sin(ha * Math.PI) * 2.4;
  p.legR.rotation.z = p.bootR.rotation.z * 0.4;
  p.headGroup.rotation.z = Math.sin(p.bob * 0.5) * 0.03 - ha * 0.25;

  placePlayerBase(p);
}

function placePlayerBase(p) {
  p.root.position.set(p.x, p.y, 0);
  if (p.facing >= 0) {
    p.body.rotation.y = 0;
  } else {
    p.body.rotation.y = Math.PI;
  }
  p.headGroup.rotation.y = (p.facing >= 0 ? -0.3 : 0.3);
}

function headCenter(p, out) {
  out.set(p.x + p.facing * 0.12, p.y + HEAD_Y, 0);
  return out;
}

const _v = new THREE.Vector3();
function updateBall(dt) {
  ball.vy -= 22 * dt;
  ball.vx *= (1 - 0.35 * dt);
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;

  // yer
  if (ball.y < BALL_R) {
    ball.y = BALL_R;
    if (ball.vy < 0) {
      if (Math.abs(ball.vy) > 1.2) { sfx.tone(120, 0.05, 'sine', 0.06); }
      ball.vy = -ball.vy * 0.62;
      ball.vx *= 0.9;
      if (Math.abs(ball.vy) < 1.0) ball.vy = 0;
    }
  }
  // shift
  if (ball.y > PLAY_TOP) { ball.y = PLAY_TOP; ball.vy = -Math.abs(ball.vy) * 0.5; }

  // darvoza / devor
  const inGoalMouth = ball.y < GOAL_H - BALL_R * 0.4;
  if (ball.x > FIELD_HALF) {
    if (inGoalMouth) {
      if (G.state === 'play') scoreGoal('p');
      // to'r ichida to'xtaydi
      if (ball.x > FIELD_HALF + 1.5) { ball.x = FIELD_HALF + 1.5; ball.vx = -Math.abs(ball.vx) * 0.15; }
    } else { ball.x = FIELD_HALF; ball.vx = -Math.abs(ball.vx) * 0.72; sfx.noise(0.05, 0.12, 800, 1); }
  }
  if (ball.x < -FIELD_HALF) {
    if (inGoalMouth) {
      if (G.state === 'play') scoreGoal('b');
      if (ball.x < -FIELD_HALF - 1.5) { ball.x = -FIELD_HALF - 1.5; ball.vx = Math.abs(ball.vx) * 0.15; }
    } else { ball.x = -FIELD_HALF; ball.vx = Math.abs(ball.vx) * 0.72; sfx.noise(0.05, 0.12, 800, 1); }
  }
  // to'sin
  [[FIELD_HALF], [-FIELD_HALF]].forEach(([gx]) => {
    if (Math.abs(ball.x - gx) < BALL_R + 0.16 && Math.abs(ball.y - GOAL_H) < BALL_R + 0.16) {
      ball.vy = -Math.abs(ball.vy) * 0.6 - 1;
      ball.vx *= 0.8;
      sfx.tone(700, 0.09, 'square', 0.12, -300);
      haptic('light');
    }
  });

  // o'yinchilar bilan to'qnashuv (bosh)
  [player, bot].forEach(p => {
    if (!p) return;
    headCenter(p, _v);
    const dx = ball.x - _v.x, dy = ball.y - _v.y;
    const d = Math.hypot(dx, dy);
    const minD = HEAD_R + BALL_R * 0.9;
    if (d < minD && d > 0.001) {
      const nx = dx / d, ny = dy / d;
      const push = (minD - d) + 0.02;
      ball.x += nx * push; ball.y += ny * push;
      const rel = ball.vx * nx + ball.vy * ny;
      if (rel < 0) {
        ball.vx -= 1.7 * rel * nx;
        ball.vy -= 1.7 * rel * ny;
      }
      ball.vx += nx * (3.4 + Math.abs(p.vx) * 0.5) + p.vx * 0.5;
      ball.vy += Math.max(0.6, ny * 3.2);
      ball.vx = clamp(ball.vx, -26, 26);
      ball.vy = clamp(ball.vy, -18, 20);
      sfx.head();
      haptic('light');
    }
  });

  // to'p aylanishi
  ballMesh.rotation.z -= ball.vx * dt * 1.1;
  ballMesh.rotation.x += ball.vy * dt * 0.5;
}

function tryKick(p, high) {
  if (p.kickCd > 0) return false;
  const d = DIFF[G.diff];
  const isP = p === player;
  const range = high ? 3.3 : 2.6;
  const ky = p.y + (high ? 2.1 : 0.75);
  const dx = ball.x - p.x, dy = ball.y - ky;
  const dist = Math.hypot(dx, dy);
  p.kickCd = high ? 0.62 : 0.42;
  if (high) p.highAnim = 1; else p.kickAnim = 1;

  if (dist > range) return false;

  const superReady = isP && G.superCharge >= 100;
  const mult = superReady ? 1.62 : 1;
  let dir = p.facing;
  let power = (high ? 15.2 : 12.4) * mult;
  let lift = (high ? 10.4 : 5.4) * (superReady ? 0.95 : 1);

  if (!isP) {
    // bot xatosi
    power *= 1 + rnd(-d.err, d.err) * 0.09;
    lift *= 1 + rnd(-d.err, d.err) * 0.12;
  }

  ball.vx = dir * power;
  ball.vy = lift;
  ball.y = Math.max(ball.y, BALL_R + 0.1);

  if (superReady) {
    G.superCharge = 0;
    G.shake = Math.max(G.shake, 0.55);
    sfx.superShot();
    haptic('heavy');
    showMsg('SUPER!', '');
    setTimeout(hideMsg, 700);
  } else {
    sfx.kick(high ? 1.2 : 1);
    haptic(high ? 'medium' : 'light');
  }
  updHUD();
  return true;
}

function doJump(p) {
  if (!p.onGround) return;
  p.vy = 11.2; p.onGround = false;
  p.jumpAnim = 1;
  if (p === player) { sfx.jump(); haptic('light'); }
}

/* ---------------------------------------------------------------- bot */
function updateBot(dt) {
  const d = DIFF[G.diff];
  botThink -= dt;
  if (botThink <= 0) {
    botThink = d.react;
    // to'pni qayerda kutib olish kerak
    const pred = ball.x + ball.vx * 0.22;
    botTarget = clamp(pred + 1.6, -FIELD_HALF + 1.2, FIELD_HALF - 1.2);
    bot.facing = -1;

    // zarba qarori
    const dx = ball.x - bot.x;
    const ky = bot.y + (ball.y > 2.6 ? 2.1 : 0.75);
    const dist = Math.hypot(ball.x - bot.x, ball.y - ky);
    if (dist < (ball.y > 2.6 ? 3.2 : 2.5) && ball.x < bot.x + 1.4 && bot.kickCd <= 0) {
      const high = ball.y > 2.2;
      if (Math.random() < d.jump) tryKick(bot, high);
    }
    // sakrash
    if (ball.y > 3.2 && ball.y < 6.2 && Math.abs(dx) < 2.6 && bot.onGround && Math.random() < d.jump) {
      doJump(bot);
    }
    // sekin to'pni ta'qib qilish
    if (ball.x > bot.x + 2.4 && G.state === 'play') botTarget = clamp(ball.x - 2.4, -FIELD_HALF + 1.2, FIELD_HALF - 1.2);
  }
  const diff = botTarget - bot.x;
  const dir = Math.abs(diff) > 0.22 ? Math.sign(diff) : 0;
  updatePlayer(bot, dt, dir);

  // bot doim chapga (raqib darvozasi tomon) qaraydi
  bot.facing = -1;
}

/* ---------------------------------------------------------------- kadr */
let lastT = performance.now(), acc = 0, camX = 0, camY = 3.5, hudTick = 0;
const FIXED = 1 / 120;

let stillFrames = 0;
function frame(now) {
  if (STILL && stillFrames >= STILL) { renderer.render(scene, camera); if (LITE) { try { window.__SHOT = canvasEl.toDataURL('image/png'); } catch (e) {} } return; }
  requestAnimationFrame(frame);
  stillFrames++;
  let dt = STILL ? 1 / 60 : (now - lastT) / 1000;
  lastT = now;
  if (dt > 0.25) dt = 0.25;

  const t = now / 1000;

  if (G.state === 'play' || G.state === 'goal') {
    // timer
    if (G.state === 'play') {
      if (!G.golden) {
        G.time -= dt;
        G.superCharge = Math.min(100, G.superCharge + dt * 9.5);
        if (G.time <= 0) {
          G.time = 0;
          if (G.scoreP === G.scoreB) {
            G.golden = true;
            showMsg('OLTIN GOL', 'KIM BIRINCHI URSA — O\u2019SHA YUTADI');
            setTimeout(hideMsg, 1800);
            sfx.whistle();
          } else { endMatch(); }
        }
      }
      hudTick += dt; if (hudTick > 0.1) { hudTick = 0; updHUD(); }
    }

    // fixed step
    acc += dt;
    let steps = 0;
    while (acc >= FIXED && steps < 6) {
      simStep(FIXED);
      acc -= FIXED; steps++;
    }
  } else {
    acc = 0;
  }

  // animatsiyalar (doim)
  animateCrowd(t);
  updateVisuals(dt, t);

  // kamera silkinishi
  if (G.shake > 0.001) {
    G.shake *= Math.pow(0.02, dt);
    camera.position.set(
      CAM.yaw + camX + Math.sin(t * 61) * G.shake * 0.55,
      CAM.height + Math.cos(t * 77) * G.shake * 0.4,
      CAM.dist + Math.sin(t * 53) * G.shake * 0.3
    );
  } else {
    camera.position.y = lerp(camera.position.y, CAM.height, Math.min(1, dt * 6));
    camera.position.z = lerp(camera.position.z, CAM.dist, Math.min(1, dt * 6));
  }
  camX = lerp(camX, ball.x * 0.055, Math.min(1, dt * 2.6));
  camY = lerp(camY, clamp(CAM.look + (ball.y - 1) * 0.14, CAM.look, 5.4), Math.min(1, dt * 2.2));
  if (G.shake <= 0.001) camera.position.x = CAM.yaw + camX;
  camera.lookAt(camTarget.x + ball.x * 0.07, camY, camTarget.z);

  // gol pauzasi
  if (G.state === 'goal') {
    G.goalTimer -= dt;
    if (G.goalTimer <= 0.9 && ui.msg.classList.contains('on')) hideMsg();
    if (G.goalTimer <= 0) {
      if (G.golden) { endMatch(); }
      else { kickOff(Math.random() < 0.5 ? -1 : 1); }
    }
  }

  renderer.render(scene, camera);
  if (fpsEl) {
    fpsAcc += dt; fpsCnt++;
    if (fpsAcc > 0.5) { fpsEl.textContent = 'fps ' + Math.round(fpsCnt / fpsAcc); fpsAcc = 0; fpsCnt = 0; }
  }
}

function simStep(dt) {
  if (!player || !bot) return;
  // o'yinchi harakati
  const dir = (held.right ? 1 : 0) + (held.left ? -1 : 0);
  updatePlayer(player, dt, dir);
  updateBot(dt);
  updateBall(dt);
}

function updateVisuals(dt, t) {
  if (player) placePlayerBase(player);
  if (bot) placePlayerBase(bot);

  ballMesh.position.set(ball.x, ball.y, 0);

  // to'p izi
  trailHistory.push(ball.x, ball.y, 0);
  if (trailHistory.length > TRAIL_N * 3) trailHistory.splice(0, 3);
  for (let i = 0; i < TRAIL_N; i++) {
    const idx = Math.max(0, trailHistory.length / 3 - TRAIL_N + i);
    const px = trailHistory[idx * 3] || 0, py = trailHistory[idx * 3 + 1] || 0;
    trailPos[i * 3] = px; trailPos[i * 3 + 1] = py; trailPos[i * 3 + 2] = 0;
    const f = i / TRAIL_N;
    const glow = clamp(1 - f, 0, 1) * (G.superCharge >= 100 ? 1.0 : 0.55);
    trailCol[i * 3] = glow * 1.0; trailCol[i * 3 + 1] = glow * 0.72; trailCol[i * 3 + 2] = glow * 0.32;
  }
  trailGeo.attributes.position.needsUpdate = true;
  trailGeo.attributes.color.needsUpdate = true;

  // darvoza to'ri tebranishi
  nets.forEach(n => {
    if (n.wob > 0) {
      n.wob = Math.max(0, n.wob - dt * 1.6);
      n.back.position.x = n.sign * (1.7 + Math.sin(t * 30) * 0.18 * n.wob);
      n.back.position.y = GOAL_H / 2 + Math.sin(t * 26) * 0.1 * n.wob;
    } else {
      n.back.position.x = n.sign * 1.7;
      n.back.position.y = GOAL_H / 2;
    }
  });

  // konfetti
  if (confLife > 0) {
    confLife -= dt;
    const d = new THREE.Object3D();
    confData.forEach((c, i) => {
      c.v.y -= 12 * dt;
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
  } else {
    confetti.visible = false;
  }

  // o'yinchilar "nafas olishi"
  [player, bot].forEach(p => {
    if (!p) return;
    p.headGroup.scale.setScalar(1 + Math.sin(t * 2 + p.bob) * 0.012);
  });
}

mark('bot tayyor');
/* ---------------------------------------------------------------- boshqaruv */
function bindHold(id, key) {
  const b = el(id);
  const on = (e) => {
    e.preventDefault();
    held[key] = true; b.classList.add('on');
    try { b.setPointerCapture(e.pointerId); } catch (err) {}
  };
  const off = (e) => { held[key] = false; b.classList.remove('on'); };
  b.addEventListener('pointerdown', on);
  b.addEventListener('pointerup', off);
  b.addEventListener('pointercancel', off);
  b.addEventListener('pointerleave', off);
  b.addEventListener('lostpointercapture', off);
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
bindTap('btnK', () => { if (G.state === 'play' && player) tryKick(player, false); });
bindTap('btnH', () => { if (G.state === 'play' && player) tryKick(player, true); });
bindTap('btnJ', () => { if (G.state === 'play' && player) doJump(player); });

window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') held.left = true;
  if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') held.right = true;
  if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') { if (G.state === 'play' && player) doJump(player); }
  if (e.key === 'j' || e.key === 'J' || e.key === 'z' || e.key === 'Z') { if (G.state === 'play' && player) tryKick(player, false); }
  if (e.key === 'k' || e.key === 'K' || e.key === 'x' || e.key === 'X') { if (G.state === 'play' && player) tryKick(player, true); }
});
window.addEventListener('keyup', (e) => {
  if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') held.left = false;
  if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') held.right = false;
});

/* ---------------------------------------------------------------- menyu */
mark('boshqaruv bog\u2019landi');
(function buildChars() {
  CHARS.forEach((c, i) => {
    mark('ch ' + i + ' bosh');
    const d = document.createElement('div');
    d.className = 'ch' + (i === 0 ? ' on' : '');
    d.dataset.i = i;
    mark('ch ' + i + ' rasm');
    d.appendChild(thumbFromFace(drawFace(c)));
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
mark('menyu tayyor');

ui.diffs.addEventListener('click', (e) => {
  const d = e.target.closest('.diff');
  if (!d) return;
  G.diff = d.dataset.d;
  [...ui.diffs.children].forEach(x => x.classList.toggle('on', x === d));
  sfx.init(); sfx.ui(); haptic('tap');
});

el('modeFriend').addEventListener('click', () => {
  sfx.init(); sfx.ui();
  toast('Do\u2019st bilan onlayn rejim 2-qadamda qo\u2019shiladi');
  haptic('tap');
});

ui.playBtn.addEventListener('click', () => { sfx.init(); startMatch(); });
ui.againBtn.addEventListener('click', () => { startMatch(); });
ui.menuBtn.addEventListener('click', () => {
  G.state = 'menu';
  ui.stage.classList.remove('on');
  ui.superWrap.classList.remove('on');
  document.body.classList.remove('rotate');
  showScreen('home');
});
ui.pauseBtn.addEventListener('click', () => {
  if (G.state !== 'play') return;
  G.state = 'pause';
  ui.pause.classList.add('on');
});
ui.resumeBtn.addEventListener('click', () => {
  ui.pause.classList.remove('on');
  G.state = 'play';
});
ui.restartBtn.addEventListener('click', () => { ui.pause.classList.remove('on'); startMatch(); });
ui.quitBtn.addEventListener('click', () => {
  ui.pause.classList.remove('on');
  ui.stage.classList.remove('on');
  ui.superWrap.classList.remove('on');
  G.state = 'menu';
  document.body.classList.remove('rotate');
  showScreen('home');
});

function goHub() {
  haptic('tap');
  try {
    const t = tgApp();
    if (t && t.close) { /* hub ichida bo'lsa orqaga */ }
  } catch (e) {}
  location.href = '../';
}
el('backHome').addEventListener('click', goHub);
el('backEnd').addEventListener('click', goHub);
el('backPause').addEventListener('click', goHub);

/* Telegram back tugmasi */
try {
  const t = tgApp();
  if (t) {
    t.ready && t.ready();
    t.expand && t.expand();
    if (t.BackButton) {
      t.BackButton.show();
      t.BackButton.onClick(goHub);
    }
  }
} catch (e) {}

/* ---------------------------------------------------------------- o'lcham */
function resize() {
  const stage = ui.stage;
  const w = stage.clientWidth || window.innerWidth;
  const h = stage.clientHeight || window.innerHeight;
  if (w < 2 || h < 2) return;
  renderer.setSize(w, h, false);
  const aspect = w / h;
  // maydon kengligi (darvoza bilan) ekranga sig'ishini ta'minlaymiz
  const hFov = 2 * Math.atan(CAM.fitHalf / CAM.dist);
  const vFov = 2 * Math.atan(Math.tan(hFov / 2) / aspect);
  camera.fov = clamp(THREE.MathUtils.radToDeg(vFov), 26, 82);
  camera.aspect = aspect;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', () => setTimeout(resize, 260));
if (window.visualViewport) window.visualViewport.addEventListener('resize', () => setTimeout(resize, 60));

/* ---------------------------------------------------------------- xato / FPS */
window.addEventListener('error', (e) => {
  try {
    const m = (e && e.message) ? e.message : 'xato';
    toast('Xatolik: ' + String(m).slice(0, 60), 4000);
  } catch (err) {}
});
const SHOW_FPS = QS.get('fps') === '1';
let fpsAcc = 0, fpsCnt = 0, fpsEl = null;
if (SHOW_FPS) {
  fpsEl = document.createElement('div');
  fpsEl.style.cssText = 'position:fixed;left:6px;top:6px;z-index:99;font:900 11px monospace;color:#7cf5c0;background:#000a;padding:3px 6px;border-radius:6px';
  fpsEl.textContent = 'fps …';
  document.body.appendChild(fpsEl);
}

/* ---------------------------------------------------------------- start */
resize();
ui.boot.classList.add('off');
mark('birinchi kadr');
requestAnimationFrame(frame);

// tashqi test uchun
mark('start tugadi');
window.ONE_FUTBOL = { G, ball, startMatch, kickOff, CHARS, camera, THREE, project: (x, y, z) => { const v = new THREE.Vector3(x, y, z).project(camera); return [+v.x.toFixed(3), +v.y.toFixed(3)]; }, shot: () => { try { return canvasEl.toDataURL('image/png'); } catch (e) { return ''; } }, get player() { return player; }, get bot() { return bot; } };
