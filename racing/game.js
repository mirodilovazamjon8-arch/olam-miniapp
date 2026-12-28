// STREET RACING UZBEKISTAN — Three.js 3D poyga (Telegram Mini App)
//
// Model: racing/models/cobalt.glb  (yoki public/models/cobalt.glb)
// Model topilmasa — vaqtinchalik (temporary) kuzov ko'rsatiladi, o'yin ishlayveradi.
//
// Asosiy tamoyillar:
//   • GLB geometriyasi/materiallari AYNAN saqlanadi (faqat masshtab + markaz tuzatiladi)
//   • g'ildiraklar nomi bo'yicha aniqlanadi va alohida aylantiriladi
//   • mobil: piksel nisbati, soya xaritasi va obyekt soni cheklangan

import * as THREE from 'three';
import { GLTFLoader } from './vendor/GLTFLoader.js';
import { DRACOLoader } from './vendor/DRACOLoader.js';
import { createCity } from './city.js';

const $ = (id) => document.getElementById(id);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;

const IS_MOBILE = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
const DPR_CAP = IS_MOBILE ? 1.5 : 2;

// ---------------------------------------------------------------------------
// 1. Renderer / sahna / kamera
// ---------------------------------------------------------------------------
const app = $('app');
const renderer = new THREE.WebGLRenderer({
  antialias: !IS_MOBILE, powerPreference: 'high-performance', alpha: false,
});
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, DPR_CAP));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.outputColorSpace = THREE.SRGBColorSpace;
app.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xcadcec, 80, 460);

const camera = new THREE.PerspectiveCamera(58, innerWidth / innerHeight, 0.3, 1200);
camera.position.set(0, 3.4, 8);

// ---------------------------------------------------------------------------
// 2. Osmon + muhit (refleksiya uchun PMREM)
// ---------------------------------------------------------------------------
const skyGeo = new THREE.SphereGeometry(700, 24, 16);
const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false,
  uniforms: {
    top: { value: new THREE.Color(0x2f6fb0) },
    mid: { value: new THREE.Color(0x9cc4e0) },
    bot: { value: new THREE.Color(0xe6d5b8) },
  },
  vertexShader: `varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0);} `,
  fragmentShader: `
    varying vec3 vP; uniform vec3 top; uniform vec3 mid; uniform vec3 bot;
    void main(){
      float h = normalize(vP).y;
      vec3 c = mix(bot, mid, smoothstep(-0.08, 0.22, h));
      c = mix(c, top, smoothstep(0.18, 0.72, h));
      gl_FragColor = vec4(c, 1.0);
    }`,
});
scene.add(new THREE.Mesh(skyGeo, skyMat));

const pmrem = new THREE.PMREMGenerator(renderer);
const envScene = new THREE.Scene();
envScene.add(new THREE.Mesh(skyGeo.clone(), skyMat.clone()));
const envMap = pmrem.fromScene(envScene, 0.04).texture;
scene.environment = envMap;

// ---------------------------------------------------------------------------
// 3. Yoritish (quyosh + soyalar)
// ---------------------------------------------------------------------------
const hemi = new THREE.HemisphereLight(0xcfe6ff, 0x6b5a44, 1.05);
scene.add(hemi);

const sun = new THREE.DirectionalLight(0xfff2d8, 2.5);
sun.position.set(38, 52, 26);
sun.castShadow = true;
sun.shadow.mapSize.set(IS_MOBILE ? 1024 : 2048, IS_MOBILE ? 1024 : 2048);
sun.shadow.camera.near = 1;
sun.shadow.camera.far = 190;
const S = 34;
sun.shadow.camera.left = -S; sun.shadow.camera.right = S;
sun.shadow.camera.top = S; sun.shadow.camera.bottom = -S;
sun.shadow.bias = -0.0008;
sun.shadow.normalBias = 0.03;
scene.add(sun);
scene.add(sun.target);

// ---------------------------------------------------------------------------
// 4. Yo'l va atrof-muhit (protsedural asfalt)
// ---------------------------------------------------------------------------
function asphaltTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#767d85';
  g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 26000; i++) {
    const v = 90 + Math.random() * 70;
    g.fillStyle = `rgba(${v},${v},${v + 3},${0.06 + Math.random() * 0.35})`;
    g.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const ROAD_W = 11;          // asfalt kengligi (m)
const SEG_LEN = 60;         // bitta bo'lak uzunligi
const SEG_COUNT = 9;        // oldinda saqlanadigan bo'laklar

const roadTex = asphaltTexture();
roadTex.repeat.set(2.2, 5.5);

const roadMat = new THREE.MeshStandardMaterial({
  map: roadTex, color: 0xffffff, roughness: 0.44, metalness: 0.16,
  envMapIntensity: 0.85,
});
const lineMat = new THREE.MeshStandardMaterial({ color: 0xf2f4f5, roughness: 0.55, metalness: 0.05 });
const curbMat = new THREE.MeshStandardMaterial({ color: 0xd8dde1, roughness: 0.8 });

const roadGroup = new THREE.Group();
scene.add(roadGroup);

const segGeo = new THREE.PlaneGeometry(ROAD_W, SEG_LEN, 1, 1);
const curbGeo = new THREE.BoxGeometry(0.42, 0.28, SEG_LEN);
const dashGeo = new THREE.BoxGeometry(0.22, 0.02, 3.2);

function buildSegment(z) {
  const g = new THREE.Group();
  const road = new THREE.Mesh(segGeo, roadMat);
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, 0, z);
  road.receiveShadow = true;
  g.add(road);

  for (const side of [-1, 1]) {
    const curb = new THREE.Mesh(curbGeo, curbMat);
    curb.position.set(side * (ROAD_W / 2 + 0.2), 0.14, z);
    curb.receiveShadow = true;
    g.add(curb);
  }
  // markaziy chiziqlar
  for (let i = -2; i <= 2; i++) {
    const d = new THREE.Mesh(dashGeo, lineMat);
    d.position.set(0, 0.012, z + i * 12);
    g.add(d);
  }
  // chekka shtrixlar
  for (const side of [-1, 1]) {
    const edge = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.02, SEG_LEN), lineMat);
    edge.position.set(side * (ROAD_W / 2 - 0.35), 0.012, z);
    g.add(edge);
  }
  return g;
}

const segments = [];
for (let i = 0; i < SEG_COUNT; i++) {
  const s = buildSegment(-i * SEG_LEN + SEG_LEN);
  segments.push(s);
  roadGroup.add(s);
}

// tuproq / cho'l
function sandTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#c9ae80';
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 9000; i++) {
    const v = 150 + Math.random() * 70;
    g.fillStyle = `rgba(${v},${v * 0.88 | 0},${v * 0.66 | 0},${0.05 + Math.random() * 0.3})`;
    g.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(60, 60);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(900, 900),
  new THREE.MeshStandardMaterial({ color: 0xd8c39a, roughness: 0.95, metalness: 0, map: sandTexture() })
);
ground.rotation.x = -Math.PI / 2;
ground.position.y = -0.06;
ground.receiveShadow = true;
scene.add(ground);

// yo'l bo'yidagi ustunlar + binolar (instanced, tez)
const poleGeo = new THREE.CylinderGeometry(0.12, 0.14, 8, 6);
const poleMat = new THREE.MeshStandardMaterial({ color: 0x8b939b, roughness: 0.6, metalness: 0.4 });
const lampGeo = new THREE.BoxGeometry(1.5, 0.14, 0.36);
const lampMat = new THREE.MeshStandardMaterial({ color: 0xfff3c4, emissive: 0xffe08a, emissiveIntensity: 1.4 });

function buildingTexture() {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#c8cdd3'; g.fillRect(0, 0, 128, 256);
  for (let y = 12; y < 250; y += 26) {
    for (let x = 10; x < 118; x += 24) {
      const lit = Math.random() < 0.16;
      g.fillStyle = lit ? '#ffe6a8' : '#4c5b68';
      g.fillRect(x, y, 16, 17);
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const bldTex = buildingTexture();

const buildingGeo = new THREE.BoxGeometry(1, 1, 1);
const buildingMats = [0xb9c2cc, 0xc7cfd6, 0xa9b0b8, 0xd3c9b8].map((c) =>
  new THREE.MeshStandardMaterial({ color: c, map: bldTex, roughness: 0.62, metalness: 0.15, envMapIntensity: 0.6 }));

const PROPS_PER_SIDE = 16;
const poleMeshes = [], lampMeshes = [], buildingMeshes = [];
for (let i = 0; i < PROPS_PER_SIDE * 2; i++) {
  const side = i % 2 === 0 ? -1 : 1;
  const pole = new THREE.Mesh(poleGeo, poleMat);
  pole.castShadow = true;
  const lamp = new THREE.Mesh(lampGeo, lampMat);
  pole.add(lamp);
  lamp.position.set(side * -0.85, 4.0, 0);
  lamp.rotation.z = side * 0.06;
  pole.userData.side = side;
  poleMeshes.push(pole);
  scene.add(pole);
}
for (let i = 0; i < 20; i++) {
  const b = new THREE.Mesh(buildingGeo, buildingMats[i % buildingMats.length]);
  b.castShadow = true; b.receiveShadow = true;
  buildingMeshes.push(b);
  scene.add(b);
}

// uzoqdagi tog'lar (Uzbekistan manzarasi)
const mountains = new THREE.Group();
const mtnMat = new THREE.MeshStandardMaterial({ color: 0x6e7a86, roughness: 1, metalness: 0.03, flatShading: true });
for (let i = 0; i < 26; i++) {
  const h = 16 + Math.random() * 30;
  const m = new THREE.Mesh(new THREE.ConeGeometry(h * 0.9, h, 5 + (i % 3)), mtnMat);
  const ang = (i / 26) * Math.PI * 2;
  m.position.set(Math.cos(ang) * 285, h / 2 - 5, Math.sin(ang) * 285);
  m.rotation.y = Math.random() * Math.PI;
  mountains.add(m);
}
scene.add(mountains);

// ---------------------------------------------------------------------------
// 5. Mashina: GLB yuklash
// ---------------------------------------------------------------------------
const carRoot = new THREE.Group();          // biz boshqaradigan obyekt
scene.add(carRoot);

const carBody = new THREE.Group();          // model shu yerga tushadi (masshtab/markaz)
carRoot.add(carBody);

const wheels = { fl: null, fr: null, rl: null, rr: null };
const wheelMeta = { fl: null, fr: null, rl: null, rr: null };
let modelInfo = { loaded: false, parts: 0, wheels: 0 };

const WHEEL_RE = /(wheel|tyre|tire|rim|disk|disc|gildirak|koleso|shina)/i;
// chalg'ituvchi nomlar — g'ildirak emas
const NOT_WHEEL_RE = /(steering|rul\b|volan|trim|window|oyna|door|eshik|mirror|spiegel|badge|logo|brake_light)/i;

function _meshesOf(root) {
  const out = [];
  root.traverse((o) => { if (o.isMesh) out.push(o); });
  return out;
}

function _hasMesh(root) {
  let found = false;
  root.traverse((o) => { if (o.isMesh) found = true; });
  return found;
}

function _wheelCandidatesByName(model) {
  // 1) nomi g'ildirakka o'xshash NODELAR (ichida mesh bo'lsa) — butun guruh olinadi
  const nodes = [];
  model.traverse((o) => {
    if (o === model) return;
    const n = `${o.name} ${o.parent?.name || ''}`;
    if (WHEEL_RE.test(n) && !NOT_WHEEL_RE.test(n) && _hasMesh(o)) nodes.push(o);
  });
  // eng yuqori darajadagi g'ildirak nodelari (ichma-ich takrorlanishni olib tashlash)
  const roots = nodes.filter((n) => !nodes.some((p) => p !== n && _isAncestor(p, n)));
  if (roots.length >= 4) return roots;

  // 2) zaxira: mesh darajasida
  const out = [];
  model.traverse((o) => {
    if (!o.isMesh) return;
    const n = `${o.name} ${o.parent?.name || ''}`;
    if (WHEEL_RE.test(n) && !NOT_WHEEL_RE.test(n)) out.push(o);
  });
  return out;
}

function _isAncestor(a, b) {
  let p = b.parent;
  while (p) { if (p === a) return true; p = p.parent; }
  return false;
}

function _wheelCandidatesByGeometry(model) {
  // g'ildirak: YZ tekisligida dumaloq (y ≈ z), X bo'yicha ingichka, pastda joylashgan
  const carBox = new THREE.Box3().setFromObject(model);
  const carSize = carBox.getSize(new THREE.Vector3());
  const out = [];
  for (const m of _meshesOf(model)) {
    const b = new THREE.Box3().setFromObject(m);
    const sz = b.getSize(new THREE.Vector3());
    if (sz.y < 0.12 || sz.y > 1.15) continue;
    const round = Math.max(sz.y, sz.z) / Math.max(Math.min(sz.y, sz.z), 1e-6);
    if (round > 1.45) continue;
    if (sz.x > Math.max(sz.y, sz.z) * 1.35) continue;
    const c = b.getCenter(new THREE.Vector3());
    if (c.y > carSize.y * 0.5) continue;              // faqat pastki qism
    out.push(m);
  }
  return out;
}

function _clusterByCenter(items, eps = 0.35) {
  const groups = [];
  for (const m of items) {
    const c = new THREE.Box3().setFromObject(m).getCenter(new THREE.Vector3());
    let g = groups.find((gr) => gr.center.distanceTo(c) < eps);
    if (!g) { g = { center: c.clone(), items: [] }; groups.push(g); }
    g.items.push(m);
    g.center.lerp(c, 0.5);
  }
  return groups;
}

function _pickFour(groups) {
  // markazlar bo'yicha kvadrantlarga ajratib, har kvadrantdan eng kattasini olish
  if (groups.length < 4) return null;
  const cs = groups.map((g) => g.center);
  const xs = cs.map((c) => c.x).sort((a, b) => a - b);
  const zs = cs.map((c) => c.z).sort((a, b) => a - b);
  const midX = (xs[1] + xs[2]) / 2, midZ = (zs[1] + zs[2]) / 2;
  const quads = { fl: null, fr: null, rl: null, rr: null };
  for (const g of groups) {
    const key = (g.center.z < midZ ? 'f' : 'r') + (g.center.x < midX ? 'l' : 'r');
    const vol = g.items.reduce((sum, m) => {
      const s = new THREE.Box3().setFromObject(m).getSize(new THREE.Vector3());
      return sum + s.x * s.y * s.z;
    }, 0);
    if (!quads[key] || vol > quads[key].vol) quads[key] = { group: g, vol };
  }
  if (!quads.fl || !quads.fr || !quads.rl || !quads.rr) return null;
  return quads;
}

function _groupBox(g) {
  const b = new THREE.Box3();
  for (const m of g.items) b.union(new THREE.Box3().setFromObject(m));
  return b;
}

// 4 ta guruh HAQIQATAN g'ildirakmi? (aks holda kuzov bo'lagi aylanib, "arvoh" kuzov paydo bo'ladi)
function _validWheels(quads, carBox, carSize, carCenter) {
  const maxLen = Math.max(carSize.z, carSize.x, 1);
  const wheelMax = Math.min(Math.max(maxLen * 0.32, 0.8), 1.7);   // g'ildirak diametri chegarasi
  const c = {};
  for (const key of ['fl', 'fr', 'rl', 'rr']) {
    const b = _groupBox(quads[key].group);
    const sz = b.getSize(new THREE.Vector3());
    if (Math.max(sz.x, sz.y, sz.z) > wheelMax) return false;      // juda katta — kuzov qismi
    if (sz.y < 0.12) return false;                                // juda yassi
    const p = b.getCenter(new THREE.Vector3());
    p.x -= carCenter.x; p.z -= carCenter.z;
    if (p.y > carBox.min.y + carSize.y * 0.62) return false;      // tomga yaqin
    c[key] = p;
  }
  // diametrlar: yetarlicha katta va bir xil
  const ds = ['fl', 'fr', 'rl', 'rr'].map((k) => {
    const b = _groupBox(quads[k].group);
    const sz = b.getSize(new THREE.Vector3());
    return Math.max(sz.y, sz.z);
  });
  const dMax = Math.max(...ds), dMin = Math.min(...ds);
  if (dMax < carSize.y * 0.3) return false;            // juda kichik — g'ildirak emas
  if (dMax / Math.max(dMin, 1e-6) > 1.35) return false; // o'lchamlari har xil — g'ildirak emas
  const ys = ['fl', 'fr', 'rl', 'rr'].map((k) => c[k].y);
  if (Math.max(...ys) - Math.min(...ys) > carSize.y * 0.14) return false;  // balandliklari har xil

  const L = c.fl, R = c.fr, L2 = c.rl, R2 = c.rr;
  if (L.z >= L2.z) return false;                                  // old g'ildirak oldinda bo'lsin
  if (Math.abs(L.z - R.z) > maxLen * 0.3) return false;
  if (Math.abs(L2.z - R2.z) > maxLen * 0.3) return false;
  if (L.x * R.x >= 0) return false;                               // ikki xil tomon
  if (L2.x * R2.x >= 0) return false;
  if (Math.abs(L.x) < carSize.x * 0.08) return false;             // markazda — g'ildirak emas
  if (Math.abs(R.x) < carSize.x * 0.08) return false;
  if (Math.abs(Math.abs(L.x) - Math.abs(L2.x)) > carSize.x * 0.4) return false;
  return true;
}

// eng yaxshi 4 ta guruh: old/orqa juftlik, chap/o'ng juftlik, kichik va past
function _bestFour(groups, carBox, carSize, carCenter) {
  if (groups.length < 4) return null;
  const infos = groups.slice(0, 12).map((g) => {
    const b = _groupBox(g);
    const sz = b.getSize(new THREE.Vector3());
    const p = b.getCenter(new THREE.Vector3());
    p.x -= carCenter.x; p.z -= carCenter.z;
    return { g, sz, c: p };
  });
  const maxLen = Math.max(carSize.z, carSize.x, 1);
  let best = null;
  const n = infos.length;
  for (let a = 0; a < n; a++) {
    for (let b = a + 1; b < n; b++) {
      for (let c = b + 1; c < n; c++) {
        for (let d = c + 1; d < n; d++) {
          const pick = [infos[a], infos[b], infos[c], infos[d]];
          const byZ = pick.slice().sort((p, q) => p.c.z - q.c.z);
          const front = byZ.slice(0, 2);
          const rear = byZ.slice(2);
          if (Math.abs(front[0].c.z - front[1].c.z) > maxLen * 0.25) continue;
          if (Math.abs(rear[0].c.z - rear[1].c.z) > maxLen * 0.25) continue;
          if (rear[0].c.z - front[0].c.z < maxLen * 0.3) continue;
          const [fl, fr] = front[0].c.x < front[1].c.x ? front : [front[1], front[0]];
          const [rl, rr] = rear[0].c.x < rear[1].c.x ? rear : [rear[1], rear[0]];
          if (!(fl.c.x < 0 && fr.c.x > 0 && rl.c.x < 0 && rr.c.x > 0)) continue;
          const sizePenalty = pick.reduce((s, p) => s + Math.max(p.sz.x, p.sz.y, p.sz.z), 0) / maxLen;
          const ds = pick.map((p) => Math.max(p.sz.y, p.sz.z));
          const dRatio = Math.max(...ds) / Math.max(Math.min(...ds), 1e-6);
          if (dRatio > 1.55) continue;                       // har xil o'lcham — g'ildirak emas
          const score = sizePenalty * 2
            + Math.abs(fl.c.x + fr.c.x) / carSize.x
            + Math.abs(rl.c.x + rr.c.x) / carSize.x
            + Math.abs(Math.abs(fl.c.x) - Math.abs(rl.c.x)) / carSize.x
            + Math.abs(front[0].c.z - front[1].c.z) / maxLen
            + Math.abs(rear[0].c.z - rear[1].c.z) / maxLen
            + (fl.c.y + fr.c.y + rl.c.y + rr.c.y) / carSize.y
            + (dRatio - 1) * 2;
          if (!best || score < best.score) {
            best = {
              score,
              quads: {
                fl: { group: fl.g }, fr: { group: fr.g },
                rl: { group: rl.g }, rr: { group: rr.g },
              },
            };
          }
        }
      }
    }
  }
  return best ? best.quads : null;
}

// guruh ichida kuzov bo'lagi (g'ildirak usti ravoq va h.k.) bo'lsa — olib tashlaymiz
function _refineWheelGroups(quads) {
  const keys = ['fl', 'fr', 'rl', 'rr'];
  const diam = keys.map((k) => {
    const sz = _groupBox(quads[k].group).getSize(new THREE.Vector3());
    return Math.max(sz.y, sz.z);
  });
  const median = diam.slice().sort((a, b) => a - b)[1];

  for (const k of keys) {
    const g = quads[k].group;
    const items = g.items.map((m) => {
      const sz = new THREE.Box3().setFromObject(m).getSize(new THREE.Vector3());
      return { m, d: Math.max(sz.y, sz.z) };
    });
    let keep = items.filter((o) => Math.abs(o.d - median) <= median * 0.35);
    if (!keep.length) {
      keep = [items.slice().sort((a, b) => Math.abs(a.d - median) - Math.abs(b.d - median))[0]];
    }
    g.items = keep.map((o) => o.m);
    const b = new THREE.Box3();
    for (const m of g.items) b.union(new THREE.Box3().setFromObject(m));
    g.center = b.getCenter(new THREE.Vector3());
  }
}

// Har qanday sabab bilan g'ildirak "guruhi" katta bo'lib qolsa — aylanishni o'chiramiz.
let wheelsDisabled = false;
function disableWheels(reason) {
  wheelsDisabled = true;
  for (const k of ['fl', 'fr', 'rl', 'rr']) {
    if (wheels[k]) wheels[k].rotation.set(0, 0, 0);
  }
  partsWarn.style.display = 'block';
  partsWarn.innerHTML = '⚠️ Bu modelda g‘ildirak animatsiyasi o‘chirildi '
    + '(model tuzilishi mos kelmadi) — mashina to‘liq boshqariladi.';
  console.warn('wheels disabled:', reason);
}

function safetyCheckWheels() {
  if (wheelsDisabled) return;
  const carLen = Number(currentCar?.len) || 4.5;
  for (const k of ['fl', 'fr', 'rl', 'rr']) {
    const w = wheels[k];
    if (!w) continue;
    const b = new THREE.Box3().setFromObject(w);
    const sz = b.getSize(new THREE.Vector3());
    if (Math.max(sz.x, sz.y, sz.z) > carLen * 0.45) { disableWheels(`${k} juda katta`); return; }
  }
}

function _installWheels(quads) {
  carBody.updateMatrixWorld(true);
  const toBody = new THREE.Matrix4().copy(carBody.matrixWorld).invert();
  const order = ['fl', 'fr', 'rl', 'rr'];

  for (const key of order) {
    const g = quads[key].group;
    const localCenter = g.center.clone().applyMatrix4(toBody);
    const pivot = new THREE.Group();
    pivot.rotation.order = 'YXZ';
    pivot.position.copy(localCenter);

    for (const m of g.items) {
      const meshToBody = new THREE.Matrix4().copy(toBody).multiply(m.matrixWorld);
      const local = new THREE.Matrix4()
        .makeTranslation(-localCenter.x, -localCenter.y, -localCenter.z)
        .multiply(meshToBody);
      const pos = new THREE.Vector3(), quat = new THREE.Quaternion(), scl = new THREE.Vector3();
      local.decompose(pos, quat, scl);
      m.removeFromParent();
      m.position.copy(pos);
      m.quaternion.copy(quat);
      m.scale.copy(scl);
      pivot.add(m);
    }
    carBody.add(pivot);
    wheels[key] = pivot;

    const box = new THREE.Box3().setFromObject(pivot);
    const sz = box.getSize(new THREE.Vector3());
    wheelMeta[key] = { radius: Math.max(sz.y, sz.z) / 2 };
  }
  return 4;
}

function setupWheels(model) {
  const carBox = new THREE.Box3().setFromObject(model);
  const carSize = carBox.getSize(new THREE.Vector3());
  const carCenter = carBox.getCenter(new THREE.Vector3());

  const tries = [
    _wheelCandidatesByName(model),
    _wheelCandidatesByGeometry(model),
  ];
  for (const cand of tries) {
    const groups = _clusterByCenter(cand, 0.3);
    if (groups.length < 4) continue;
    const quads = _bestFour(groups, carBox, carSize, carCenter) || _pickFour(groups);
    if (!quads) continue;
    _refineWheelGroups(quads);
    if (!_validWheels(quads, carBox, carSize, carCenter)) continue;   // kuzovni buzmaymiz
    return _installWheels(quads);
  }
  return 0;                                       // g'ildirak animatsiyasi yo'q — lekin model butun
}

function parseRot(v) {
  if (Array.isArray(v)) return v;
  if (typeof v === 'string') return v.split(/[,;\s]+/).map(Number);
  return [0, 0, 0];
}

function applyCarTransform(holder, entry) {
  const X = new THREE.Vector3(1, 0, 0);
  const Y = new THREE.Vector3(0, 1, 0);
  const Z = new THREE.Vector3(0, 0, 1);

  const measure = () => {
    holder.updateMatrixWorld(true);
    const b = new THREE.Box3().setFromObject(holder);
    return { box: b, size: b.getSize(new THREE.Vector3()) };
  };

  // 1) modelning tabiiy o'qlari
  let { size } = measure();
  const dims = [
    { axis: 'x', v: size.x }, { axis: 'y', v: size.y }, { axis: 'z', v: size.z },
  ].sort((a, b) => b.v - a.v);
  const upAxis = entry?.up || dims[2].axis;      // eng kichik o'lcham — balandlik

  // 2) "yuqori" o'qni +Y ga keltirish (jahon o'qi atrofida — eyler chalkashmaydi)
  if (upAxis === 'z') holder.rotateOnWorldAxis(X, -Math.PI / 2);
  else if (upAxis === 'x') holder.rotateOnWorldAxis(Z, Math.PI / 2);

  // 3) uzunlikni Z bo'ylab qo'yish
  size = measure().size;
  if (size.x > size.z) holder.rotateOnWorldAxis(Y, Math.PI / 2);

  // 4) katalogdagi qo'lda tuzatish (gradus)
  const [rx, ry, rz] = parseRot(entry?.rot);
  if (rx) holder.rotateOnWorldAxis(X, THREE.MathUtils.degToRad(rx));
  if (ry) holder.rotateOnWorldAxis(Y, THREE.MathUtils.degToRad(ry));
  if (rz) holder.rotateOnWorldAxis(Z, THREE.MathUtils.degToRad(rz));

  // 5) masshtab: uzunlik = haqiqiy uzunlik (katalogdagi len)
  size = measure().size;
  const targetLen = Number(entry?.len) || 4.48;
  const k = size.z > 0 ? targetLen / size.z : 1;
  holder.scale.multiplyScalar(k);

  // 6) markaz va pastki nuqta
  const { box } = measure();
  const c = box.getCenter(new THREE.Vector3());
  holder.position.x -= c.x;
  holder.position.z -= c.z;
  holder.position.y -= box.min.y;

  return measure().size;
}

function normalizeCar(holder, model, entry) {
  const size = applyCarTransform(holder, entry);

  // soya + material (materiallar SAQLANADI)
  let meshes = 0;
  model.traverse((o) => {
    if (!o.isMesh) return;
    meshes++;
    o.castShadow = true;
    o.receiveShadow = true;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    for (const m of mats) {
      if (m && m.isMeshStandardMaterial) {
        m.envMapIntensity = Math.max(m.envMapIntensity ?? 1, 0.85);
      }
    }
  });
  return { meshes, size };
}

function tempCar() {
  // Model yuklanmaguncha ko'rinadigan VAQTINCHALIK kuzov (o'yin mantig'i uchun)
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xd9dde2, metalness: 0.85, roughness: 0.28, envMapIntensity: 1 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x1b2b36, metalness: 0.9, roughness: 0.08, transparent: true, opacity: 0.85 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x14171a, roughness: 0.95, metalness: 0.05 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.62, 4.3), bodyMat);
  body.position.y = 0.72; body.castShadow = true; g.add(body);
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.56, 2.1), glassMat);
  cabin.position.set(0, 1.28, -0.15); cabin.castShadow = true; g.add(cabin);

  const wheelGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.22, 16);
  wheelGeo.rotateZ(Math.PI / 2);
  for (const [x, z] of [[-0.82, 1.35], [0.82, 1.35], [-0.82, -1.4], [0.82, -1.4]]) {
    const w = new THREE.Mesh(wheelGeo, tireMat);
    w.position.set(x, 0.33, z); w.castShadow = true;
    g.add(w);
  }
  return g;
}

const loadScreen = $('loadScreen'), loadBar = $('loadBar'), loadText = $('loadText');
const startScreen = $('startScreen'), partsWarn = $('partsWarn'), modelWarn = $('modelWarn');

function setProgress(pct, text) {
  loadBar.style.width = `${pct}%`;
  if (text) loadText.textContent = text;
}

// ---- Garaj: bir nechta mashina ----
const DEFAULT_CARS = [{ id: 'cobalt', name: 'Chevrolet Cobalt', file: 'models/cobalt.glb', len: 4.48 }];
let cars = DEFAULT_CARS.slice();
let currentCar = null;

async function loadCatalog() {
  try {
    const r = await fetch('./models/cars.json', { cache: 'no-store' });
    if (r.ok) {
      const j = await r.json();
      if (Array.isArray(j && j.cars) && j.cars.length) cars = j.cars;
    }
  } catch { /* katalog yo'q — bitta standart mashina */ }
}

function disposeTree(root) {
  root.traverse((o) => {
    if (!o.isMesh) return;
    try { o.geometry.dispose(); } catch {}
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    for (const m of mats) {
      if (!m) continue;
      for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'aoMap']) {
        try { m[k]?.dispose?.(); } catch {}
      }
      try { m.dispose(); } catch {}
    }
  });
}

function clearCar() {
  for (const k of Object.keys(wheels)) { wheels[k] = null; wheelMeta[k] = null; }
  while (carBody.children.length) disposeTree(carBody.children.pop());
  physics.speed = 0; physics.wheelSpin = 0; physics.posX = 0;
  physics.heading = 0; physics.drift = 0;
  carRoot.position.set(0, 0, 0);
  carRoot.rotation.y = 0;
}

function newLoader() {
  const loader = new GLTFLoader();
  const draco = new DRACOLoader();
  draco.setDecoderPath('./vendor/draco/');
  loader.setDRACOLoader(draco);
  return loader;
}

const BUILD = '2026-12-24.5';        // build.txt bilan bir xil bo'lishi kerak

// Telefonda eski keshlangan kod qolib ketmasligi uchun: yangi build chiqsa — sahifa yangilanadi.
async function checkBuild() {
  try {
    const r = await fetch(`./build.txt?t=${Date.now()}`, { cache: 'no-store' });
    if (!r.ok) return;
    const v = (await r.text()).trim();
    if (!v || v === BUILD) return;
    let last = 0;
    try { last = Number(sessionStorage.getItem('sru-reload') || 0); } catch {}
    if (Date.now() - last > 20000) {
      try { sessionStorage.setItem('sru-reload', String(Date.now())); } catch {}
      const u = new URL(location.href);
      u.searchParams.set('u', String(Date.now()));
      location.replace(u.toString());
      return;
    }
    // takroriy yangilanish bo'lmasin — tugma ko'rsatamiz
    if (!document.getElementById('updBtn')) {
      const b = document.createElement('button');
      b.id = 'updBtn';
      b.textContent = '🔄 Yangilash';
      b.style.cssText = 'position:fixed;right:12px;top:calc(56px + env(safe-area-inset-top));z-index:40;'
        + 'padding:10px 14px;border-radius:12px;border:1px solid #22c55e88;background:#0d1a14ee;'
        + 'color:#eafff2;font:800 12px/1 inherit;pointer-events:auto';
      b.onclick = () => {
        const u = new URL(location.href); u.searchParams.set('u', String(Date.now()));
        location.replace(u.toString());
      };
      document.body.appendChild(b);
    }
  } catch {}
}

let loadToken = 0;

async function loadCarModel(entry) {
  const myToken = ++loadToken;
  clearCar();
  currentCar = entry;
  partsWarn.style.display = 'none';
  modelWarn.style.display = 'none';

  const loader = newLoader();
  const urls = [
    `./${entry.file || `models/${entry.id}.glb`}`,
    `./models/${entry.id}.glb`,
    `../public/${entry.file || `models/${entry.id}.glb`}`,
  ];
  for (const url of urls) {
    try {
      setProgress(45, `Model yuklanmoqda: ${entry.name}`);
      const gltf = await loader.loadAsync(url);
      if (myToken !== loadToken) {                 // e'tiborsiz qoldirilgan eski yuklash
        disposeTree(gltf.scene);
        return { ok: false, superseded: true };
      }
      const holder = new THREE.Group();
      holder.add(gltf.scene);
      carBody.add(holder);
      const info = normalizeCar(holder, gltf.scene, entry);
      const nWheels = setupWheels(gltf.scene);
      modelInfo = { loaded: true, parts: info.meshes, wheels: nWheels, url };
      setProgress(100, 'Tayyor');
      if (nWheels < 4) {
        partsWarn.style.display = 'block';
        partsWarn.innerHTML = `⚠️ Bu modelda g‘ildiraklar alohida ajratilmagan `
          + `(topildi: <b>${nWheels}/4</b>) — kuzov bilan birlashtirilgan. `
          + `Mashina to‘liq boshqariladi (gaz, tormoz, rul), lekin g‘ildirak aylanish animatsiyasi yo‘q.<br>`
          + `Yechim: Blender’da 4 g‘ildirakni alohida obyekt qilib ajratib, nomiga `
          + `<code>wheel_FL</code>, <code>wheel_FR</code>, <code>wheel_RL</code>, <code>wheel_RR</code> qo‘yib qayta eksport qiling.`;
      }
      return { ok: true, wheels: nWheels, parts: info.meshes };
    } catch (e) {
      console.warn('GLB topilmadi:', url, e?.message || e);
    }
  }

  carBody.add(tempCar());
  modelInfo = { loaded: false, parts: 0, wheels: 0, url: null };
  modelWarn.style.display = 'block';
  modelWarn.innerHTML = `⚠️ <b>${entry.name} fayli topilmadi.</b> Vaqtinchalik kuzov ko‘rsatilmoqda. `
    + `Faylni <code>racing/models/${entry.id}.glb</code> manziliga qo‘ying `
    + `(yoki botga yuboring — avtomatik saqlanadi).`;
  setProgress(100, 'Model topilmadi');
  return { ok: false, wheels: 0, parts: 0 };
}

// ---- Garaj ko'rinishi ----
const garageEl = $('garage');
const carTitle = $('carTitle');

function renderGarage() {
  if (!garageEl) return;
  garageEl.innerHTML = cars.map((c) => {
    const on = currentCar && c.id === currentCar.id;
    return `<button class="car-pill${on ? ' on' : ''}" data-id="${c.id}">
      <span class="car-emoji">🚗</span><b>${c.name || c.id}</b></button>`;
  }).join('');
  garageEl.querySelectorAll('button').forEach((b) => {
    b.addEventListener('click', () => selectCar(b.dataset.id));
  });
}

const attrEl = $('attr');
const modeEls = () => document.querySelectorAll('.mode-pill');
let switchingWorld = false;

function paintModes(mode) {
  modeEls().forEach((b) => b.classList.toggle('on', b.dataset.mode === mode));
  if (attrEl) attrEl.style.display = mode === 'city' ? 'block' : 'none';
  const place = document.getElementById('hudPlace');
  if (place) place.textContent = mode === 'city' ? 'ANDIJAN' : 'UZBEKISTAN';
  const desc = document.getElementById('startDesc');
  if (desc) {
    desc.textContent = mode === 'city'
      ? 'Andijonning haqiqiy ko‘chalari (OpenStreetMap). Binolar — to‘siq, urilib ketsangiz sekinlashadi.'
      : 'Toshkent ko‘chalarida poyga. Gaz, tormoz va rul — pastdagi tugmalar bilan.';
  }
}

async function pickWorld(mode) {
  if (switchingWorld) return;
  switchingWorld = true;
  try { localStorage.setItem('sru-world', mode); } catch {}
  paintModes(mode);
  loadScreen.classList.remove('hidden');
  setProgress(20, mode === 'city' ? 'Andijan xaritasi yuklanmoqda…' : 'Trassa tayyorlanmoqda…');
  try {
    await setWorld(mode);
  } catch (e) {
    console.error(e);
    modelWarn.style.display = 'block';
    modelWarn.innerHTML = `⚠️ Xarita yuklanmadi: <code>${String(e.message || e).slice(0, 90)}</code>`;
  }
  setProgress(100, 'Tayyor');
  loadScreen.classList.add('hidden');
  switchingWorld = false;
}

modeEls().forEach((b) => b.addEventListener('click', () => pickWorld(b.dataset.mode)));

let switching = false;
async function selectCar(id) {
  if (switching) return;
  const entry = cars.find((c) => c.id === id);
  if (!entry) return;
  switching = true;
  try { localStorage.setItem('sru-car', id); } catch {}
  if (carTitle) carTitle.innerHTML = entry.name.replace(/(\S+)$/, '<em>$1</em>');
  await loadCarModel(entry);
  renderGarage();
  switching = false;
}

// ---------------------------------------------------------------------------
// 5b. Dunyo: trassa yoki shahar xaritasi (Andijan…)
// ---------------------------------------------------------------------------
const world = { mode: 'track', city: null, mapId: 'andijan' };
const cityGroup = new THREE.Group();
scene.add(cityGroup);

const HIGHWAY_PARTS = () => [roadGroup, ...poleMeshes, ...buildingMeshes, ground, mountains];

function setTrackVisible(on) {
  for (const o of HIGHWAY_PARTS()) o.visible = on;
}

async function loadCity(mapId) {
  const url = `./maps/${mapId}.json`;
  setProgress(25, 'Shahar xaritasi yuklanmoqda…');
  const r = await fetch(url, { cache: 'force-cache' });
  if (!r.ok) throw new Error(`xarita topilmadi: ${url}`);
  const data = await r.json();
  setProgress(70, `Bino: ${(data.buildings || []).length}, yo‘l: ${(data.roads || []).length}…`);
  unloadCity();
  const city = createCity(data);
  cityGroup.add(city.group);
  world.city = city;
  world.mode = 'city';
  setTrackVisible(false);
  scene.fog = new THREE.Fog(0xc9d6e2, 120, 620);
  return city;
}

function unloadCity() {
  if (world.city) {
    cityGroup.remove(world.city.group);
    world.city.dispose();
    world.city = null;
  }
}

function useTrack() {
  unloadCity();
  world.mode = 'track';
  setTrackVisible(true);
  scene.fog = new THREE.Fog(0xcadcec, 80, 460);
  physics.posX = 0;
  physics.posZ = 0;
  physics.heading = 0;
  physics.speed = 0;
}

async function setWorld(mode) {
  if (mode === 'city') {
    const city = await loadCity(world.mapId);
    const [sx, sz] = city.spawn || [0, 0];
    // spawn yo'nalishi: forward = (sin h, -cos h)
    const d = city.spawnDir;
    physics.heading = d ? Math.atan2(d[0], -d[1]) : 0;
    physics.speed = 0;
    physics.posX = sx;
    physics.posZ = sz;
    carRoot.position.set(sx, 0, sz);
    carRoot.rotation.y = physics.heading;
    // kamera darhol mashina orqasiga (siljishsiz)
    const back = 7.5 + (CAMS[camIdx].back - 7.5) * 0;
    camPos.set(sx - Math.sin(physics.heading) * back, CAMS[camIdx].height,
               sz + Math.cos(physics.heading) * back);
    camLook.set(sx + Math.sin(physics.heading) * CAMS[camIdx].look, 1.15,
                sz - Math.cos(physics.heading) * CAMS[camIdx].look);
    camera.position.copy(camPos);
    camera.lookAt(camLook);
  } else {
    useTrack();
    carRoot.position.set(0, 0, 0);
  }
}

// ---------------------------------------------------------------------------
// 6. Fizika (arcade)
// ---------------------------------------------------------------------------
const physics = {
  speed: 0,             // m/s
  maxSpeed: 52,         // ~187 km/h
  accel: 9.2,
  brake: 20,
  drag: 0.42,
  rollDrag: 1.5,
  steer: 0,
  maxSteer: 0.62,
  heading: 0,           // radian
  posX: 0,
  posZ: 0,
  wheelSpin: 0,
  drift: 0,
};
const keys = { gas: 0, brake: 0, left: 0, right: 0 };

function bindHold(el, key) {
  const on = (e) => { e.preventDefault(); keys[key] = 1; el.classList.add('on'); };
  const off = (e) => { if (e) e.preventDefault(); keys[key] = 0; el.classList.remove('on'); };
  el.addEventListener('touchstart', on, { passive: false });
  el.addEventListener('touchend', off);
  el.addEventListener('touchcancel', off);
  el.addEventListener('mousedown', on);
  el.addEventListener('mouseup', off);
  el.addEventListener('mouseleave', off);
}
bindHold($('gasBtn'), 'gas');
bindHold($('brakeBtn'), 'brake');
bindHold($('leftBtn'), 'left');
bindHold($('rightBtn'), 'right');

addEventListener('keydown', (e) => {
  if (e.key === 'w' || e.key === 'W' || e.key === 'ArrowUp') keys.gas = 1;
  if (e.key === 's' || e.key === 'S' || e.key === 'ArrowDown') keys.brake = 1;
  if (e.key === 'a' || e.key === 'A' || e.key === 'ArrowLeft') keys.left = 1;
  if (e.key === 'd' || e.key === 'D' || e.key === 'ArrowRight') keys.right = 1;
  if (e.key === 'c' || e.key === 'C') cycleCamera();
});
addEventListener('keyup', (e) => {
  if (['w', 'W', 'ArrowUp'].includes(e.key)) keys.gas = 0;
  if (['s', 'S', 'ArrowDown'].includes(e.key)) keys.brake = 0;
  if (['a', 'A', 'ArrowLeft'].includes(e.key)) keys.left = 0;
  if (['d', 'D', 'ArrowRight'].includes(e.key)) keys.right = 0;
});

function stepPhysics(dt) {
  const p = physics;
  // gaz / tormoz
  if (keys.gas) p.speed += p.accel * dt * (1 - clamp(p.speed / p.maxSpeed, 0, 0.92));
  if (keys.brake) {
    if (p.speed > 0.4) p.speed -= p.brake * dt;
    else p.speed -= 5.5 * dt;                    // orqaga
  }
  if (!keys.gas && !keys.brake) {
    p.speed -= Math.sign(p.speed) * Math.min(Math.abs(p.speed), p.rollDrag * dt);
  }
  p.speed -= p.speed * p.drag * dt * 0.06;
  p.speed = clamp(p.speed, -9, p.maxSpeed);

  // rul
  const targetSteer = (keys.left ? 1 : 0) - (keys.right ? 1 : 0);
  const steerLimit = p.maxSteer * (1 - clamp(Math.abs(p.speed) / p.maxSpeed, 0, 0.72));
  p.steer = lerp(p.steer, targetSteer * steerLimit, clamp(dt * 9, 0, 1));

  // yo'nalish (tezlikka bog'liq)
  const speedFactor = clamp(Math.abs(p.speed) / 6, 0, 1);
  p.heading += p.steer * speedFactor * dt * 2.1 * Math.sign(p.speed || 1);

  // yon siljish (drift hissi)
  const drift = Math.abs(p.steer) * clamp(Math.abs(p.speed) / p.maxSpeed, 0, 1);
  p.drift = lerp(p.drift, drift, dt * 3);
  const stepX = Math.sin(p.heading) * p.speed * dt
    - Math.cos(p.heading) * p.drift * 2.2 * dt * Math.sign(p.speed || 1);
  const stepZ = -Math.cos(p.heading) * p.speed * dt;

  if (world.mode === 'city' && world.city) {
    // --- shahar: binolarga urilmaslik ---
    const nx = p.posX + stepX, nz = p.posZ + stepZ;
    if (!world.city.blocked(nx, nz)) {
      p.posX = nx; p.posZ = nz;
    } else if (!world.city.blocked(nx, p.posZ)) {
      p.posX = nx; p.speed *= 0.86;                 // devor bo'ylab sirpanish
    } else if (!world.city.blocked(p.posX, nz)) {
      p.posZ = nz; p.speed *= 0.86;
    } else {
      p.speed *= 0.35;                              // to'g'ridan-to'g'ri urilish
    }
    // xarita chegarasi
    const lim = (world.city.radius || 2000) * 0.96;
    if (Math.abs(p.posX) > lim) { p.posX = Math.sign(p.posX) * lim; p.speed *= 0.5; }
    if (Math.abs(p.posZ) > lim) { p.posZ = Math.sign(p.posZ) * lim; p.speed *= 0.5; }
  } else {
    p.posX += stepX;
    p.posZ += stepZ;
    // yo'ldan chiqsa — sekinlashadi
    if (Math.abs(p.posX) > ROAD_W / 2 - 0.4) {
      p.speed *= 1 - clamp(1.6 * dt, 0, 0.5);
      p.posX = clamp(p.posX, -ROAD_W / 2 - 6, ROAD_W / 2 + 6);
    }
  }

  // g'ildirak aylanishi (radius bo'yicha)
  const r = wheelMeta.fl?.radius || wheelMeta.rl?.radius || 0.32;
  p.wheelSpin += (p.speed / Math.max(r, 0.15)) * dt;
}

// ---------------------------------------------------------------------------
// 7. Kamera (orqadan, silliq)
// ---------------------------------------------------------------------------
const CAMS = [
  { name: 'orqa', back: 10.5, height: 4.4, look: 7.0, fov: 60 },
  { name: 'yaqin', back: 7.4, height: 3.0, look: 6.0, fov: 66 },
  { name: 'kokpit', back: -0.2, height: 1.6, look: 8.0, fov: 72 },
  { name: 'kino', back: 15, height: 1.6, look: 5, fov: 46 },
];
let camIdx = 0;
const camBtn = $('camBtn');
function cycleCamera() {
  camIdx = (camIdx + 1) % CAMS.length;
  camBtn.textContent = `🎥 Kamera: ${CAMS[camIdx].name}`;
}
camBtn.addEventListener('click', cycleCamera);

const camPos = new THREE.Vector3(0, 3.4, 8);
const camLook = new THREE.Vector3(0, 1, 0);

function updateCamera(dt) {
  if (window.SRU && window.SRU.freeCam) return;      // debug: qo'lda boshqariladigan kamera
  const c = CAMS[camIdx];
  const speedT = clamp(Math.abs(physics.speed) / physics.maxSpeed, 0, 1);
  const back = c.back + speedT * 1.6;
  const height = c.height + speedT * 0.25;

  // kamera mashinaning ORQASIDA: orqa yo'nalish = (-sin, 0, +cos)
  const targetX = physics.posX - Math.sin(physics.heading) * back;
  const targetZ = carRoot.position.z + Math.cos(physics.heading) * back;

  const follow = clamp(dt * 4.6, 0, 1);
  camPos.x = lerp(camPos.x, targetX, follow);
  camPos.y = lerp(camPos.y, height, follow * 0.9);
  camPos.z = lerp(camPos.z, targetZ, follow);

  // eng pastki chegara (yerga kirmasin)
  camPos.y = Math.max(camPos.y, 0.65);
  camera.position.copy(camPos);

  const lookX = physics.posX + Math.sin(physics.heading) * (c.look + speedT * 8);
  const lookZ = carRoot.position.z - Math.cos(physics.heading) * (c.look + speedT * 8);
  camLook.x = lerp(camLook.x, lookX, follow);
  camLook.z = lerp(camLook.z, lookZ, follow);
  camLook.y = lerp(camLook.y, 1.15, follow);
  camera.lookAt(camLook);

  const fov = lerp(camera.fov, c.fov + speedT * 8, clamp(dt * 2.5, 0, 1));
  if (Math.abs(fov - camera.fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); }
}

// ---------------------------------------------------------------------------
// 8. Yurish sikli
// ---------------------------------------------------------------------------
let wheelsChecked = false;
let running = false, lastT = 0, distM = 0, driftScore = 0, frames = 0, fpsT = 0;

const speedNum = $('speedNum'), gear = $('gear'), statDist = $('statDist'),
      statDrift = $('statDrift'), chipDist = $('chipDist'), fpsEl = $('fps');

function tick(t) {
  requestAnimationFrame(tick);
  const now = t || performance.now();
  const dt = clamp((now - lastT) / 1000, 0, 0.05);
  lastT = now;

  if (running && !wheelsChecked) { wheelsChecked = true; safetyCheckWheels(); }

  if (running) {
    stepPhysics(dt);

    distM += Math.abs(physics.speed) * dt;
    if (physics.drift > 0.18 && Math.abs(physics.speed) > 8) driftScore += physics.drift * Math.abs(physics.speed) * dt * 1.6;

    // mashina pozitsiyasi
    carRoot.position.x = physics.posX;
    carRoot.position.z = physics.posZ;
    carRoot.rotation.y = physics.heading;
    carRoot.position.y = 0;

    // g'ildiraklar
    if (wheels.fl && !wheelsDisabled) {
      for (const k of ['fl', 'fr', 'rl', 'rr']) {
        const w = wheels[k];
        if (!w) continue;
        w.rotation.x = physics.wheelSpin;
        if (k[0] === 'f') w.rotation.y = physics.steer;
      }
    }

    // yo'l bo'laklarini ko'chirish (faqat trassa rejimida)
    if (world.mode === 'track') for (const s of segments) {
      if (s.position.z > carRoot.position.z + 2 * SEG_LEN) s.position.z -= SEG_COUNT * SEG_LEN;
      if (s.position.z < carRoot.position.z - (SEG_COUNT - 1) * SEG_LEN) s.position.z += SEG_COUNT * SEG_LEN;
    }
    // ustunlar
    if (world.mode === 'track') for (let i = 0; i < poleMeshes.length; i++) {
      const p = poleMeshes[i];
      const base = Math.floor((carRoot.position.z - 20) / 30);
      let z = p.userData.z0;
      if (z === undefined) {
        z = (base - (i % 8)) * 30;
        p.userData.z0 = z;
      }
      if (z < carRoot.position.z - 90) { z += 30 * 8; p.userData.z0 = z; }
      p.position.set(p.userData.side * (ROAD_W / 2 + 1.9), 4, z);
    }
    if (world.mode === 'track') for (let i = 0; i < buildingMeshes.length; i++) {
      const b = buildingMeshes[i];
      if (b.userData.z0 === undefined) {
        const side = i % 2 === 0 ? -1 : 1;
        b.userData.side = side;
        b.userData.h = 6 + (i % 5) * 4;
        b.userData.z0 = -Math.floor(i / 2) * 40 - 14;
      }
      let z = b.userData.z0;
      if (z < carRoot.position.z - 150) { z += 36 * 20; b.userData.z0 = z; }
      const w = 8 + (i % 3) * 3, d = 8 + (i % 4) * 3;
      b.scale.set(w, b.userData.h, d);
      b.material.map.repeat.set(1, b.userData.h / 8);
      b.position.set(b.userData.side * (ROAD_W / 2 + 16 + (i % 3) * 7), b.userData.h / 2, z);
    }

    // quyosh/soya mashinani kuzatadi
    sun.position.set(carRoot.position.x + 38, 52, carRoot.position.z + 26);
    sun.target.position.set(carRoot.position.x, 0, carRoot.position.z - 6);
    sun.target.updateMatrixWorld();

    // HUD
    const kmh = Math.round(Math.abs(physics.speed) * 3.6);
    speedNum.textContent = kmh;
    gear.textContent = physics.speed < -0.5 ? 'R' : kmh < 2 ? 'N' : `D${clamp(Math.ceil(kmh / 42), 1, 5)}`;
    statDist.textContent = `${Math.round(distM)} m`;
    chipDist.textContent = `${Math.round(distM)} m`;
    statDrift.textContent = Math.round(driftScore);
  }

  updateCamera(dt);
  renderer.render(scene, camera);

  // FPS
  frames++; fpsT += Math.max((now - (tick._p || now)) / 1000, 0.0001); tick._p = now;
  if (fpsT >= 1) {
    fpsEl.textContent = `${Math.round(frames / fpsT)} FPS · v${BUILD}`;
    frames = 0; fpsT = 0;
  }
}

// ---------------------------------------------------------------------------
// 9. Ishga tushirish
// ---------------------------------------------------------------------------
function resize() {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, DPR_CAP));
}
addEventListener('resize', resize);
addEventListener('orientationchange', () => setTimeout(resize, 250));

const tgApp = window.Telegram?.WebApp;
try {
  tgApp?.ready?.();
  tgApp?.expand?.();
  tgApp?.disableVerticalSwipes?.();
  tgApp?.setHeaderColor?.('#0b0f14');
} catch {}

$('startBtn').addEventListener('click', () => {
  startScreen.classList.add('hidden');
  running = true;
  lastT = performance.now();
  try { tgApp?.HapticFeedback?.impactOccurred('medium'); } catch {}
});

$('exitBtn').addEventListener('click', () => {
  if (tgApp?.close) tgApp.close();
  else location.href = '../#home';
});

(async function boot() {
  setProgress(12, 'Sahna qurilmoqda…');
  await new Promise((r) => setTimeout(r, 60));
  await loadCatalog();
  let saved = null;
  try { saved = new URLSearchParams(location.search).get('car') || localStorage.getItem('sru-car'); } catch {}
  const first = cars.find((c) => c.id === saved) || cars[0];
  if (carTitle && first) carTitle.innerHTML = first.name.replace(/(\S+)$/, '<em>$1</em>');
  renderGarage();
  await loadCarModel(first);
  let savedWorld = new URLSearchParams(location.search).get('map') ? 'city' : null;
  try { savedWorld = savedWorld || localStorage.getItem('sru-world'); } catch {}
  if (savedWorld === 'city') {
    paintModes('city');
    try { await setWorld('city'); } catch (e) { console.warn('xarita:', e); }
  } else paintModes('track');
  checkBuild();
  setProgress(100, 'Tayyor');
  setTimeout(() => {
    loadScreen.classList.add('hidden');
    startScreen.classList.remove('hidden');
    startScreen.dataset.info = JSON.stringify(modelInfo);
  }, 260);
  requestAnimationFrame(tick);
})();

// Studio/debug uchun
window.SRU = {
  scene, camera, renderer, carRoot, carBody, wheels, physics, world, keys, stepPhysics,
  getWorld: () => world,
  get modelInfo() { return modelInfo; },
};
