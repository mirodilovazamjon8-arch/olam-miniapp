// ---------------------------------------------------------------------------
// car.js — GLB mashina: yuklash, masshtab/markaz, g'ildirak pivotlari
// (g'ildirak quvuri 2d6d315 dagi tekshirilgan mantiqning aynan o'zi)
// ---------------------------------------------------------------------------
import * as THREE from 'three';
import { GLTFLoader } from '../vendor/GLTFLoader.js';
import { DRACOLoader } from '../vendor/DRACOLoader.js';

export const carRoot = new THREE.Group();
export const carBody = new THREE.Group();
carRoot.add(carBody);

export const wheels = { fl: null, fr: null, rl: null, rr: null };
export const wheelMeta = { fl: null, fr: null, rl: null, rr: null };
export let modelInfo = { loaded: false, parts: 0, wheels: 0 };
export let wheelsDisabled = false;
let onWarn = () => {};
export function setWarnHandler(fn) { onWarn = fn; }
export function isWheelsDisabled() { return wheelsDisabled; }

const WHEEL_RE = /(wheel|tyre|tire|rim|disk|disc|gildirak|koleso|shina)/i;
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

// Har qanday sabab bilan g'ildirak "guruhi" katta bo'lib qolsa — aylanishni o'chiramiz.
export function disableWheels(reason) {
  if (wheelsDisabled) return;
  wheelsDisabled = true;
  for (const k of ['fl', 'fr', 'rl', 'rr']) if (wheels[k]) wheels[k].rotation.set(0, 0, 0);
  onWarn('wheels-off');
  console.warn('wheels disabled:', reason);
}

export function safetyCheckWheels(carLen) {
  if (wheelsDisabled) return;
  for (const k of ['fl', 'fr', 'rl', 'rr']) {
    const w = wheels[k];
    if (!w) continue;
    const sz = new THREE.Box3().setFromObject(w).getSize(new THREE.Vector3());
    if (Math.max(sz.x, sz.y, sz.z) > (carLen || 4.5) * 0.45) { disableWheels(`${k} juda katta`); return; }
  }
}

export function disposeTree(root) {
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

export function clearCar() {
  for (const k of Object.keys(wheels)) { wheels[k] = null; wheelMeta[k] = null; }
  carLights.head.length = 0; carLights.tail.length = 0; carLights.indicator.length = 0;
  while (carBody.children.length) disposeTree(carBody.children.pop());
}

function newLoader() {
  const loader = new GLTFLoader();
  const draco = new DRACOLoader();
  draco.setDecoderPath('./vendor/draco/');
  loader.setDRACOLoader(draco);
  return loader;
}

let loadToken = 0;
export async function loadCarModel(entry) {
  const myToken = ++loadToken;
  clearCar();
  wheelsDisabled = false;
  const loader = newLoader();
  // yo'llar SAHIFA manziliga nisbatan (sayt ildizi = racing/)
  // 1) web uchun optimallashtirilgan nusxa (draco + 1K tekstura) — tez va yengil
  // 2) asl to'liq sifatli fayl (agar web nusxa bo'lmasa)
  const urls = [];
  if (entry.web) urls.push(`./${entry.web}`);
  urls.push(`./${entry.file || `models/${entry.id}.glb`}`);
  urls.push(`./models/${entry.id}.glb`);
  for (const url of urls) {
    try {
      console.log('[c1] fetching', url);
      const gltf = await loader.loadAsync(url);
      console.log('[c2] parsed');
      if (myToken !== loadToken) { disposeTree(gltf.scene); return { ok: false, superseded: true }; }
      const holder = new THREE.Group();
      holder.add(gltf.scene);
      carBody.add(holder);
      const info = normalizeCar(holder, gltf.scene, entry);
      console.log('[c3] normalized', JSON.stringify(info.size));
      const nWheels = setupWheels(gltf.scene);
      console.log('[c4] wheels', nWheels);
      await loadCarTextures();
      const enh = enhanceCarMaterials(gltf.scene);     // PBR: clearcoat, shisha, chiroqlar
      console.log('[c5] materiallar', JSON.stringify(enh.stats), 'chiroqlar', JSON.stringify(enh.lights));
      modelInfo = {
        loaded: true, parts: info.meshes, wheels: nWheels, url,
        materials: enh.stats, lights: enh.lights,
      };
      return { ok: true, wheels: nWheels, parts: info.meshes, info: modelInfo };
    } catch (e) {
      console.warn('GLB topilmadi:', url, e?.message || e);
    }
  }
  modelInfo = { loaded: false, parts: 0, wheels: 0, url: null };
  return { ok: false, wheels: 0, parts: 0 };
}

export async function loadCatalog() {
  try {
    const r = await fetch('./models/cars.json', { cache: 'no-store' });
    if (r.ok) {
      const j = await r.json();
      if (Array.isArray(j?.cars) && j.cars.length) return j.cars;
    }
  } catch {}
  return [{ id: 'gentra', name: 'Chevrolet Gentra', file: 'models/gentra.glb', len: 4.5 }];
}

// ---------------------------------------------------------------------------
// PHASE 1 — realistik materiallar: clearcoat bo'yoq, shisha, chiroqlar, shina.
// Model o'z rangini SAQLAYDI (qayta bo'yalmaydi) — faqat fizik xossalari real
// bo'ladi: metallness/roughness/clearcoat + avtorskie PBR xaritalar.
// ---------------------------------------------------------------------------
const CAR_TEX_BASE = './v2/tex/';
const carTex = { loaded: false, paintN: null, paintR: null, tireN: null, glassR: null };

export async function loadCarTextures() {
  if (carTex.loaded) return carTex;
  const tl = new THREE.TextureLoader();
  const one = (f, srgb = false, rep = null) => new Promise((res) => {
    tl.load(CAR_TEX_BASE + f, (t) => {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      if (srgb) t.colorSpace = THREE.SRGBColorSpace;
      if (rep) t.repeat.set(rep[0], rep[1]);
      t.anisotropy = 4;
      res(t);
    }, undefined, () => res(null));
  });
  carTex.paintN = await one('paint_normal.jpg', false, [18, 18]);
  carTex.paintR = await one('paint_rough.jpg', false, [8, 8]);
  carTex.tireN = await one('tire_normal.jpg', false, [3, 1]);
  carTex.glassR = await one('glass_rough.jpg', false, [4, 4]);
  carTex.loaded = true;
  return carTex;
}

export const carLights = { head: [], tail: [], indicator: [] };

// chiroq guruhlarini yoqish/o'chirish (tormoz chirog'i, faralar)
export function setCarLight(mode, on) {
  const list = carLights[mode];
  if (!list) return;
  for (const m of list) m.emissiveIntensity = on ? m.userData.onIntensity : m.userData.offIntensity;
}

const RX_GLASS = /(glass|oyna|st\.|windshield|lobovoe)/i;
// ESLATMA: tartib muhim — "rear_light_right front light" kabi nomlar ikkalasiga ham
// mos keladi, shuning uchun avval ORQA chiroq tekshiriladi.
const RX_TAIL = /(rear|arxa|stop|taillight|tail light|back light)/i;
const RX_HEAD = /(faralar|fara|front light|headlight|isiq|reflector)/i;
const RX_IND = /(povorot|povo|indicator|turn signal|signal)/i;
const RX_INTERIOR = /(salon|interior|seat|dashboard)/i;
const RX_RIM = /(\brim\b|\bdisk\b|\bjant\b|wheel|shina|tyre|tire|koleso)/i;
const RX_DARKMETAL = /(amartizator|suspens|exhaust|podveska|muffler|grill|grille|underbody|austi)/i;

/**
 * Qismni turkumga ajratadi (testlanadigan sof funksiya).
 * @param {string} nodeName mesh nomi
 * @param {string} matName material nomi
 * @param {number} lum baseColor yorqinligi (0..1)
 * @param {boolean} inWheel mesh g'ildirak pivoti ichidami
 */
export function classifyPart(nodeName, matName, lum, inWheel = false, hasTex = false) {
  const tag = `${nodeName} ${matName}`;
  if (RX_GLASS.test(tag)) return 'glass';
  if (RX_TAIL.test(tag)) return 'tail';
  if (RX_HEAD.test(tag)) return 'head';
  if (RX_IND.test(tag)) return 'indicator';
  if (RX_INTERIOR.test(tag)) return 'interior';
  if (inWheel) return lum > 0.30 ? 'rim' : 'tire';
  if (RX_RIM.test(tag)) return lum > 0.30 ? 'rim' : 'tire';
  if (RX_DARKMETAL.test(tag)) return 'darkmetal';
  // teksturasi yo'q, deyarli oq material = xrom/qoplama (GLB'da baseColorFactor
  // bo'lmasa GLTFLoader oq rang beradi). Teksturali kuzovni xrom qilmaymiz.
  if (!hasTex && lum > 0.55) return 'chrome';
  return 'paint';
}

function tintOf(color, k = 1) {
  const c = color ? color.clone() : new THREE.Color(0x9aa0a6);
  return c.multiplyScalar(k);
}

/**
 * Mashina materiallarini real PBR ga o'tkazadi.
 * @returns {{stats: Object, groups: Object}}
 */
export function enhanceCarMaterials(root) {
  const stats = {};
  const bump = (k) => { stats[k] = (stats[k] || 0) + 1; };
  const cache = new Map();
  // g'ildirak pivotlari ichidagi meshlar (shina vs disk)
  const wheelParts = new Set();
  for (const k of ['fl', 'fr', 'rl', 'rr']) {
    const w = wheels[k];
    if (w) w.traverse((o) => { if (o.isMesh) wheelParts.add(o); });
  }

  const makePaint = (base) => new THREE.MeshPhysicalMaterial({
    color: base,
    metalness: 0.62,
    roughness: 0.34,
    clearcoat: 1.0,
    clearcoatRoughness: 0.045,
    normalMap: carTex.paintN || null,
    normalScale: new THREE.Vector2(0.16, 0.16),
    roughnessMap: carTex.paintR || null,
    envMapIntensity: 1.55,
    dithering: true,
  });

  root.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = true;
    o.receiveShadow = true;
    const src = Array.isArray(o.material) ? o.material[0] : o.material;
    if (!src) return;
    const key = `${o.name}|${src.name}|${o.material?.uuid}`;
    if (cache.has(key)) { o.material = cache.get(key); return; }

    const base = tintOf(src.color, 1);
    const lum = base.r * 0.299 + base.g * 0.587 + base.b * 0.114;
    let mat;
    const kind = classifyPart(o.name, src.name || '', lum, wheelParts.has(o), !!src.map);

    if (kind === 'glass') {
      mat = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(0x0c161c),
        metalness: 0.15,
        roughness: 0.06,
        roughnessMap: carTex.glassR || null,
        transparent: true,
        opacity: Math.min(0.55, Math.max(0.28, (src.opacity ?? 1) * 0.5)),
        envMapIntensity: 2.4,
        clearcoat: 1.0,
        clearcoatRoughness: 0.02,
        side: THREE.FrontSide,
        depthWrite: false,
      });
    } else if (kind === 'head') {
      mat = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(0xe8eef2), metalness: 0.1, roughness: 0.12,
        clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 2.0,
        emissive: new THREE.Color(0xfff3d2), emissiveIntensity: 0.35,
      });
      mat.userData.onIntensity = 3.2; mat.userData.offIntensity = 0.35;
      carLights.head.push(mat);
    } else if (kind === 'tail') {
      mat = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(0x6e0a06), metalness: 0.1, roughness: 0.16,
        clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.6,
        emissive: new THREE.Color(0xff1a0a), emissiveIntensity: 0.55,
      });
      mat.userData.onIntensity = 2.6; mat.userData.offIntensity = 0.55;
      carLights.tail.push(mat);
    } else if (kind === 'indicator') {
      mat = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(0xb46a12), metalness: 0.1, roughness: 0.18,
        clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 1.4,
        emissive: new THREE.Color(0xff9a1f), emissiveIntensity: 0.18,
      });
      mat.userData.onIntensity = 2.0; mat.userData.offIntensity = 0.18;
      carLights.indicator.push(mat);
    } else if (kind === 'interior') {
      mat = new THREE.MeshStandardMaterial({
        color: tintOf(base, 0.7), metalness: 0.05, roughness: 0.88, envMapIntensity: 0.5,
      });
    } else if (kind === 'rim' || kind === 'tire') {
      if (kind === 'rim') {
        mat = new THREE.MeshPhysicalMaterial({
          color: tintOf(base, 1.05), metalness: 1.0, roughness: 0.26,
          clearcoat: 0.8, clearcoatRoughness: 0.1, envMapIntensity: 1.8,
        });
      } else {
        mat = new THREE.MeshStandardMaterial({
          color: new THREE.Color(0x0b0c0d), metalness: 0.0, roughness: 0.95,
          normalMap: carTex.tireN || null, normalScale: new THREE.Vector2(0.5, 0.5),
          envMapIntensity: 0.35,
        });
      }
    } else if (kind === 'darkmetal') {
      mat = new THREE.MeshStandardMaterial({
        color: tintOf(base, 0.9), metalness: 0.85, roughness: 0.42, envMapIntensity: 1.1,
      });
    } else if (kind === 'chrome') {
      mat = new THREE.MeshPhysicalMaterial({
        color: tintOf(base, 1.05), metalness: 1.0, roughness: 0.18,
        clearcoat: 0.6, clearcoatRoughness: 0.08, envMapIntensity: 2.0,
      });
    } else {
      mat = makePaint(base);
    }

    mat.name = `sr_${kind}`;
    mat.dithering = true;
    cache.set(key, mat);
    o.material = mat;
    bump(kind);
  });

  return { stats, lights: { head: carLights.head.length, tail: carLights.tail.length, indicator: carLights.indicator.length } };
}
