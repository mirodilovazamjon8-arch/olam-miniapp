// One MARS — protsedural 3D modellar (avatar, uylar, bezaklar, mebel, transport)
import * as THREE from 'three';
import { glb, tex } from './assets.js?v=3';
import { clone as skClone } from 'three/addons/utils/SkeletonUtils.js';

const geoCache = new Map();
const matCache = new Map();
export function mat(color, o = {}) {
  const key = color + JSON.stringify(o);
  if (!matCache.has(key)) {
    const m = new THREE.MeshStandardMaterial({ color, roughness: o.r ?? 0.75, metalness: o.m ?? 0.05, emissive: o.e || 0x000000, emissiveIntensity: o.ei ?? 1, transparent: !!o.op, opacity: o.op ?? 1, flatShading: !!o.flat, side: o.side || THREE.FrontSide });
    // yuzaki mikrodetal: barcha qattiq yuzalar (shisha va yonib turgan materiallardan tashqari)
    if (!o.e && !o.op && !o.flat) {
      try {
        m.normalMap = tex('plaster', 'normal', { repeat: 2 });
        m.normalScale.set(0.22, 0.22);
        m.roughnessMap = tex('plaster', 'rough', { repeat: 2 });
      } catch {}
    }
    matCache.set(key, m);
  }
  return matCache.get(key);
}
// devor materiali: haqiqiy gips/ beton albedo + relef (uylar, do'konlar)
const wallCache = new Map();
export function wallMat(color, { r = 0.78, m = 0.04, repeat = 3, map = 'plaster' } = {}) {
  const key = `${color}|${r}|${m}|${repeat}|${map}`;
  if (wallCache.has(key)) return wallCache.get(key);
  const mtl = new THREE.MeshStandardMaterial({
    map: tex(map, 'color', { repeat }),
    normalMap: tex(map, 'normal', { repeat }),
    roughnessMap: tex(map, 'rough', { repeat }),
    color: new THREE.Color(color), roughness: r, metalness: m,
  });
  mtl.normalScale.set(0.5, 0.5);
  wallCache.set(key, mtl);
  return mtl;
}
function g(key, make) { if (!geoCache.has(key)) geoCache.set(key, make()); return geoCache.get(key); }
const box = (w, h, d) => g(`b${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d));
const cyl = (rt, rb, h, s = 16) => g(`c${rt},${rb},${h},${s}`, () => new THREE.CylinderGeometry(rt, rb, h, s));
const sph = (r, ws = 18, hs = 12, ps = 0, pl = Math.PI * 2, ts = 0, tl = Math.PI) => g(`s${r},${ws},${hs},${ps},${pl},${ts},${tl}`, () => new THREE.SphereGeometry(r, ws, hs, ps, pl, ts, tl));
const cap = (r, l) => g(`k${r},${l}`, () => new THREE.CapsuleGeometry(r, l, 4, 10));
const cone = (r, h, s = 16) => g(`n${r},${h},${s}`, () => new THREE.ConeGeometry(r, h, s));
const tor = (r, t) => g(`t${r},${t}`, () => new THREE.TorusGeometry(r, t, 8, 24));
export function mesh(geo, material, x = 0, y = 0, z = 0, parent) {
  const m = new THREE.Mesh(geo, material); m.position.set(x, y, z); if (parent) parent.add(m); return m;
}
const ico = r => g(`i${r}`, () => new THREE.IcosahedronGeometry(r, 0));
export const G = { box, cyl, sph, cap, tor, cone: (r, h, s) => cone(r, h, s), ico };

// ---------------------------------------------------------------- matn yorlig'i
// ---------------------------------------------------------------- yorliqlar (YAGONA: makeLabel)
// Tartib muhim: 1) matn o'lchanadi -> 2) canvas.width/height -> 3) ctx holati QAYTA o'rnatiladi
// -> 4) matn canvas o'rtasiga ink-box bo'yicha aniq qo'yiladi. Matn kesilmaydi, emoji siljimaydi.
const FONT_FAM = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
export function makeLabel(text, icon = '', opt = {}) {
  if (icon && typeof icon === 'object') { opt = icon; icon = opt.icon || ''; }
  opt = opt || {};
  const fs = Math.max(12, Math.round(opt.size || 44));
  const weight = opt.weight || 600;
  const font = `${weight} ${fs}px ${FONT_FAM}`;
  const lines = String(text ?? '').split('\n').map((l, i) => (i === 0 && icon ? `${icon}  ${l}` : l));

  // 1) o'lchash (canvas hali o'z o'lchamida)
  const c = document.createElement('canvas');
  const m0 = c.getContext('2d');
  m0.font = font;
  const lineW = lines.map(l => {
    const m = m0.measureText(l);
    // emoji ba'zan advance'dan kengroq chiziladi — ink (ko'rinadigan) kenglikni ham hisobga olamiz
    const ink = Math.abs(m.actualBoundingBoxLeft || 0) + Math.abs(m.actualBoundingBoxRight || 0);
    return Math.max(m.width, ink);
  });
  const padX = Math.round(fs * 1.25);                 // dumaloq uchlar matnni kesmaydi
  const padY = Math.round(fs * 0.34);
  const lineH = Math.ceil(fs * 1.24);
  const w = Math.max(Math.ceil(fs * 2.1), Math.ceil(Math.max(1, ...lineW) + padX * 2));
  const h = Math.max(Math.ceil(fs * 1.9), lineH * lines.length + padY * 2);

  // 2) o'lcham berish (bu ctx holatini nolga tushiradi)
  c.width = w; c.height = h;

  // 3) holatni QAYTA o'rnatish
  const x = c.getContext('2d');
  x.font = font;
  x.textAlign = 'left';              // aniq markazlash uchun ink (ko'rinadigan) qutidan foydalanamiz
  x.textBaseline = 'alphabetic';
  x.clearRect(0, 0, w, h);

  // fon — to'liq pill (matn ustidan hech narsa o'tmaydi)
  const r = Math.min((h - 6) / 2, fs * 1.1);
  x.beginPath();
  if (x.roundRect) x.roundRect(3, 3, w - 6, h - 6, r); else x.rect(3, 3, w - 6, h - 6);
  x.fillStyle = opt.bg || 'rgba(20,10,8,0.72)';
  x.fill();
  x.lineWidth = 3; x.strokeStyle = opt.border || '#ffb070'; x.stroke();

  // 4) matn: har bir qator ink-box bo'yicha markazga
  lines.forEach((line, i) => {
    const first = i === 0;
    x.font = first ? font : `${Math.max(400, weight - 100)} ${Math.round(fs * 0.8)}px ${FONT_FAM}`;
    x.fillStyle = first ? (opt.color || '#fff4ea') : (opt.sub || 'rgba(255,244,234,.84)');
    const m = x.measureText(line);
    const ok = v => Number.isFinite(v);
    const asc = ok(m.actualBoundingBoxAscent) ? m.actualBoundingBoxAscent : fs * 0.72;
    const desc = ok(m.actualBoundingBoxDescent) ? m.actualBoundingBoxDescent : fs * 0.22;
    const inkL = ok(m.actualBoundingBoxLeft) ? m.actualBoundingBoxLeft : m.width / 2;
    const inkR = ok(m.actualBoundingBoxRight) ? m.actualBoundingBoxRight : m.width / 2;
    const cy = h / 2 + (i - (lines.length - 1) / 2) * lineH;
    // ko'rinadigan matnning o'rtasi canvas o'rtasiga tushadi (emoji ham)
    x.fillText(line, w / 2 - (inkR - inkL) / 2, cy + (asc - desc) / 2);
  });

  // sprite: masshtab canvas nisbati bilan bir xil (cho'zilmaydi)
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  map.needsUpdate = true;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, fog: false }));
  const sc = opt.scale || 0.00625;                    // 96px = 0.6 dunyo birligi
  sp.scale.set(w * sc, h * sc, 1);
  sp.renderOrder = 10;
  sp.userData.label = { w, h, scale: sc };
  return sp;
}
export function disposeLabel(sp) { if (!sp) return; sp.material.map?.dispose(); sp.material.dispose(); sp.parent?.remove(sp); }

// ---------------------------------------------------------------- avatar (haqiqiy odam, dubulg'asiz) + kiyimlar
export const WEAR_LOOK = {
  o_tee: { c: '#efe6da', t: '#e8a060', st: 'tee' }, o_sport: { c: '#2b5fb8', t: '#f2efe9', st: 'stripes' }, o_work: { c: '#e87a2a', t: '#f0c46b', st: 'vest' },
  o_jacket: { c: '#c0443a', t: '#2b2b33', st: 'jacket' }, o_gala: { c: '#1b1b22', t: '#f0c46b', st: 'gala' },
  s_boot: { c: '#6b3a22', t: '#3a2a24' }, s_sneak: { c: '#f2efe9', t: '#c0443a' }, s_jet: { c: '#2b2b33', t: '#5fe3ff', glow: 1 }, s_gold: { c: '#f0c46b', t: '#c98a2e' },
};
// ---------------------------------------------------------------- haqiqiy 3D odamlar (skafandr yo'q)
// Manba: vinish.dev "Casual People" — futbolka/hudi/shim/krossovka, Idle+Walk+Run ichida.
// Litsenziya: CC BY 4.0 (CREDITS.md). Har biri < 20k uchburchak, bo'yi 1.75 ga keltiriladi.
export const PEOPLE = [
  { id: 'hoodie', url: 'glb/people/man-in-hoodie.glb' },          // 16 328 tri · kulrang hudi
  { id: 'flannel', url: 'glb/people/man-in-flannel-shirt.glb' },  // 13 928 tri · qizil ko'ylak
  { id: 'denim', url: 'glb/people/woman-in-denim-jacket.glb' },   // 14 256 tri · jinsi kurtka
  { id: 'tracksuit', url: 'glb/people/woman-in-tracksuit.glb' },  // 14 412 tri · binafsha kostyum
];
export const AVATAR_HEIGHT = 1.75;
const PROTO = new Array(PEOPLE.length).fill(null);   // yuklangan prototiplar
const LOADING = new Set(), WAIT = [];                 // WAIT: {idx, fn}
const PENDING = PEOPLE.map(() => []);                 // model kelgach qayta kiyintiriladigan rootlar

function loadPerson(i) {
  if (PROTO[i] || LOADING.has(i)) return;
  LOADING.add(i);
  glb(PEOPLE[i].url).then(g => {
    PROTO[i] = g; LOADING.delete(i);
    for (const r of PENDING[i].splice(0)) { try { mountAvatar(r.root, PROTO[i], r.av); } catch (e) { console.warn(e); } }
    for (let k = WAIT.length - 1; k >= 0; k--) if (WAIT[k].idx === i) { const w = WAIT.splice(k, 1)[0]; try { w.fn(g); } catch (e) { console.warn(e); } }
  }).catch(e => { LOADING.delete(i); console.warn(PEOPLE[i].id + '.glb yuklanmadi:', e?.message || e); });
}
/** Birinchi ekran: erkak + ayol darhol; qolgan ikkitasi `preloadPeople()` bilan fonda. */
export function preloadAvatar(cb) {
  const i = 0;
  if (cb) { if (PROTO[i]) cb(PROTO[i]); else WAIT.push({ idx: i, fn: cb }); }
  loadPerson(0); loadPerson(2);
}
export function preloadPeople() { loadPerson(1); loadPerson(3); }

const SKIN_TINT = ['#ffffff', '#f6e6d8', '#eed6c2', '#e2c2a6', '#d6b092', '#caa07e'];
const CLOTH_TINT = ['#ffffff', '#eaf1ff', '#ffe8d6', '#e8ffe8', '#f3e8ff', '#fff6d0', '#ffe0e8', '#dff4ff', '#ffe8f6', '#e6fff6'];
const CLOTH_RE = /(hoodie|jogger|tee|jersey|jacket|denim|flannel|track|polo|shirt|sweater|jumper|jeans|chino|cardigan|dress|short|cargo|leather|strap)/i;
const SKIP_RE = /(skin|face|hair|eye|teeth|brow|sole|steel)/i;

function hash32(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return Math.abs(h);
}
function pickPerson(av) {
  const key = String(av.pid ?? av.id ?? av.name ?? av.suit ?? Math.random());
  return hash32(key) % PEOPLE.length;
}
function tintAvatar(inst, seed) {
  const ci = hash32(seed + 'c') % CLOTH_TINT.length, si = hash32(seed + 's') % SKIN_TINT.length;
  inst.traverse(o => {
    if (!o.isMesh) return;
    o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false;
    const m = o.material; if (!m) return;
    const nm = String(m.name || '');
    o.material = m.clone();
    if (SKIP_RE.test(nm)) { if (/^skin/i.test(nm)) o.material.color.multiply(new THREE.Color(SKIN_TINT[si])); }
    else if (CLOTH_RE.test(nm)) o.material.color.multiply(new THREE.Color(CLOTH_TINT[ci]));
  });
}
function mountAvatar(root, proto, av) {
  // eski model bo'lsa — olib tashlaymiz
  const old = root.userData.glb;
  if (old) { old.parent?.remove(old); try { root.userData.mixer?.stopAllAction(); } catch {} root.userData.glb = null; root.userData.mixer = null; }
  let inst;
  try { inst = skClone(proto.scene); } catch (e) { console.warn('skelet nusxasi xato', e); return; }
  const box = new THREE.Box3().setFromObject(inst);
  const h = Math.max(0.1, box.max.y - box.min.y), k = AVATAR_HEIGHT / h;
  inst.scale.setScalar(k);
  inst.position.y = -box.min.y * k;                 // oyoq yerga tegadi
  inst.rotation.y = 0;                              // model +Z ga qaraydi = o'yin yo'nalishi
  inst.userData.y0 = inst.position.y;               // oyoq balandligi (animateAvatar uchun)
  tintAvatar(inst, String(av.pid ?? av.id ?? av.name ?? av.suit ?? 'x'));
  const mixer = new THREE.AnimationMixer(inst), acts = {};
  for (const c of (proto.animations || [])) acts[String(c.name).toLowerCase()] = mixer.clipAction(c);
  // hamma klip birdan o'ynaydi — vaznlarni animateAvatar qo'lda silliq o'zgartiradi
  for (const n of ['idle', 'walk', 'run']) {
    const a = acts[n]; if (!a) continue;
    a.play(); a.weight = n === 'idle' ? 1 : 0; a.enabled = n === 'idle';
    if (n !== 'idle') a.time = 0;
  }
  root.add(inst);
  root.userData.body.visible = false;               // protsedural tana yashiriladi
  Object.assign(root.userData, { glb: inst, mixer, acts, cur: 'idle', spd: 0, lastPos: null });
}
function wantRealAvatar(root, av) {
  const idx = pickPerson(av);
  // prototip hali yo'q: vaqtincha mavjudini qo'yamiz, model kelgach almashtiriladi
  if (!PROTO[idx]) {
    PENDING[idx].push({ root, av });
    loadPerson(idx);
    const fallback = PROTO.find(Boolean);
    if (fallback) mountAvatar(root, fallback, av);
    return;
  }
  mountAvatar(root, PROTO[idx], av);
}

export function avatar(av = {}) {
  const suit = av.suit || '#f2efe9';
  const fem = av.body === 'f', O = WEAR_LOOK[av.outfit], SH = WEAR_LOOK[av.shoes];
  const skin = mat('#eec4a0', { r: 0.72 }), dark = mat('#26232a', { r: 0.75 });
  const hairM = mat(av.visor || '#4a3226', { r: 0.78 });
  const root = new THREE.Group();
  const body = new THREE.Group(); root.add(body);
  const torsoM = O ? mat(O.c, { r: 0.65 }) : mat(suit, { r: 0.65 }), limbM = O && O.st !== 'tee' ? mat(O.c, { r: 0.65 }) : mat(suit, { r: 0.65 });
  const trim = O ? mat(O.t, { r: 0.5, m: 0.15 }) : mat('#e8a060', { r: 0.5, m: 0.2 });
  const pantsM = mat('#3a4048', { r: 0.78 });
  const bootM = SH ? mat(SH.c, { r: 0.5, m: SH.c === '#f0c46b' ? 0.7 : 0.1 }) : dark;
  const legL = new THREE.Group(), legR = new THREE.Group();
  legL.position.set(-0.17, 0.82, 0); legR.position.set(0.17, 0.82, 0);
  for (const [lg, sx] of [[legL, -1], [legR, 1]]) {
    mesh(cap(0.13, 0.5), pantsM, 0, -0.38, 0, lg);
    mesh(box(0.26, 0.14, 0.36), bootM, 0, -0.76, 0.05, lg);
    if (SH) mesh(box(0.28, 0.05, 0.38), SH.glow ? mat(SH.t, { e: SH.t, ei: 1.4 }) : mat(SH.t), 0, -0.84, 0.05, lg);
    if (O?.st === 'stripes') mesh(box(0.03, 0.62, 0.05), trim, sx * 0.13, -0.38, 0, lg);
    if (O?.st === 'vest') mesh(cyl(0.142, 0.142, 0.06, 12), trim, 0, -0.5, 0, lg);
  }
  body.add(legL, legR);
  if (fem) { const skirt = mesh(cone(0.44, 0.55, 12), pantsM, 0, 0.62, 0, body); skirt.scale.z = 0.72; }
  const torso = mesh(cap(fem ? 0.27 : 0.3, 0.42), torsoM, 0, 1.18, 0, body);
  torso.scale.set(1, 1, 0.8);
  if (O?.st === 'tee') { mesh(cyl(0.1, 0.1, 0.03, 16), trim, 0, 1.26, 0.245, body).rotation.x = Math.PI / 2; mesh(box(0.2, 0.04, 0.03), trim, 0, 1.08, 0.245, body); }
  else if (O?.st === 'stripes') { mesh(box(0.04, 0.5, 0.04), trim, -0.12, 1.2, 0.24, body); mesh(box(0.04, 0.5, 0.04), trim, 0.12, 1.2, 0.24, body); }
  else if (O?.st === 'vest') { mesh(cyl(fem ? 0.285 : 0.315, fem ? 0.285 : 0.315, 0.07, 16), trim, 0, 1.05, 0, body).scale.z = 0.8; mesh(cyl(fem ? 0.285 : 0.315, fem ? 0.285 : 0.315, 0.07, 16), trim, 0, 1.3, 0, body).scale.z = 0.8; }
  else if (O?.st === 'jacket') { const j = mesh(cap(fem ? 0.29 : 0.32, 0.36), torsoM, 0, 1.2, 0, body); j.scale.set(1, 1, 0.8); mesh(box(0.025, 0.55, 0.03), trim, 0, 1.2, 0.26, body); mesh(tor(0.2, 0.05), trim, 0, 1.47, 0, body).rotation.x = Math.PI / 2; }
  else if (O?.st === 'gala') { mesh(box(0.16, 0.07, 0.04), trim, 0, 1.43, 0.24, body); for (let i = 0; i < 3; i++) mesh(sph(0.025, 6, 4), trim, 0, 1.3 - i * 0.12, 0.25, body); mesh(box(0.06, 0.42, 0.03), mat('#efe6da'), 0, 1.23, 0.235, body); }
  const armL = new THREE.Group(), armR = new THREE.Group();
  armL.position.set(fem ? -0.36 : -0.4, 1.44, 0); armR.position.set(fem ? 0.36 : 0.4, 1.44, 0);
  for (const [ar, sx] of [[armL, -1], [armR, 1]]) {
    mesh(cap(0.1, 0.34), limbM, 0, -0.2, 0, ar);
    mesh(cap(0.085, 0.2), skin, 0, -0.5, 0, ar);
    mesh(sph(0.09, 8, 6), skin, 0, -0.63, 0, ar);
    if (O?.st === 'stripes') mesh(box(0.03, 0.5, 0.04), trim, sx * 0.1, -0.28, 0, ar);
  }
  body.add(armL, armR);
  const head = new THREE.Group(); head.position.set(0, 1.86, 0); body.add(head);
  mesh(cyl(0.1, 0.11, 0.16, 10), skin, 0, -0.14, 0, head);
  const face = mesh(sph(0.26, 18, 14), skin, 0, 0.06, 0, head); face.scale.set(0.94, 1.04, 0.92);
  const hairCap = mesh(sph(0.27, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.52), hairM, 0, 0.075, -0.03, head);
  hairCap.rotation.x = -0.32;
  if (fem) { for (const sx of [-1, 1]) mesh(box(0.13, 0.42, 0.2), hairM, sx * 0.23, -0.08, -0.06, head); mesh(box(0.4, 0.5, 0.14), hairM, 0, -0.14, -0.2, head); }
  for (const sx of [-1, 1]) mesh(sph(0.034, 8, 6), dark, sx * 0.09, 0.09, 0.21, head);
  const top = 0.32;
  if (av.head === 'a_cat') for (const sx of [-1, 1]) { const e = mesh(cone(0.09, 0.2, 4), mat('#2b2b33'), sx * 0.17, top, 0, head); e.rotation.z = -sx * 0.35; mesh(cone(0.05, 0.12, 4), mat('#ff9ab0'), sx * 0.17, top - 0.01, 0.03, head).rotation.z = -sx * 0.35; }
  if (av.head === 'a_hat') { mesh(cyl(0.44, 0.44, 0.04, 20), mat('#7a4a2e'), 0, top - 0.04, 0, head); mesh(cyl(0.24, 0.27, 0.24, 16), mat('#7a4a2e'), 0, top + 0.08, 0, head); mesh(cyl(0.275, 0.275, 0.05, 16), mat('#c0443a'), 0, top + 0.0, 0, head); }
  if (av.head === 'a_halo') mesh(tor(0.24, 0.035), mat('#fff0c8', { e: '#ffd27a', ei: 1.6 }), 0, top + 0.22, 0, head).rotation.x = Math.PI / 2;
  if (av.head === 'a_crown') { const gm = mat('#f0c46b', { m: 0.8, r: 0.25, e: '#7a5a10', ei: 0.3 }); mesh(cyl(0.2, 0.2, 0.1, 16, true), gm, 0, top + 0.02, 0, head); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; mesh(cone(0.045, 0.12, 4), gm, Math.cos(a) * 0.19, top + 0.12, Math.sin(a) * 0.19, head); } mesh(sph(0.04, 8, 6), mat('#c0443a', { e: '#801010', ei: 0.4 }), 0, top + 0.03, 0.2, head); }
  if (av.back === 'a_pack') { mesh(box(0.46, 0.52, 0.26), mat('#3f8f6b', { r: 0.7 }), 0, 1.2, -0.31, body); mesh(box(0.36, 0.18, 0.08), mat('#2f6b50'), 0, 1.05, -0.46, body); }
  if (av.back === 'a_cape') { const cp = mesh(box(0.62, 1.05, 0.03), mat('#c0443a', { side: THREE.DoubleSide }), 0, 0.98, -0.46, body); cp.rotation.x = 0.12; root.userData.cape = cp; }
  if (av.back === 'a_wings') for (const sx of [-1, 1]) { const w = mesh(box(0.7, 0.45, 0.04), mat('#fbf8f2', { r: 0.4 }), sx * 0.45, 1.35, -0.45, body); w.rotation.z = sx * 0.4; w.rotation.y = -sx * 0.5; }
  if (av.back === 'a_jet') for (const sx of [-1, 1]) { mesh(cyl(0.1, 0.12, 0.5, 12), mat('#c9c2b8', { m: 0.7, r: 0.3 }), sx * 0.14, 1.2, -0.45, body); mesh(cone(0.08, 0.28, 10), mat('#ffb347', { e: '#ff7a1a', ei: 1.6 }), sx * 0.14, 0.82, -0.45, body).rotation.x = Math.PI; }
  root.userData = { ...root.userData, legL, legR, armL, armR, body, head, phase: Math.random() * 6, seed: av.pid ?? av.id ?? av.name ?? av.suit };
  try { wantRealAvatar(root, av); } catch (e) { console.warn(e); }
  return root;
}
const AV_TMP = new THREE.Vector3();
const SIT_Y = -0.62;   // mashina o'rindig'iga o'tirish siljishi
export function animateAvatar(a, moving, dt, driving) {
  const u = a.userData;
  if (u.mixer) {
    // tezlikni dunyo pozitsiyasidan o'lchaymiz — Idle/Walk/Run shu asosda almashadi
    a.getWorldPosition(AV_TMP);
    if (u.lastPos) {
      const d = AV_TMP.distanceTo(u.lastPos);
      const raw = d > 3 ? 0 : Math.min(16, d / Math.max(1e-4, dt));   // teleport/sakrashda run yoqilmaydi
      u.spd = u.spd == null ? raw : u.spd + (raw - u.spd) * Math.min(1, dt * 9);
      if (d > 3) u.spd = 0;
    } else { u.lastPos = AV_TMP.clone(); u.spd = 0; }
    u.lastPos.copy(AV_TMP);
    const spd = driving ? 0 : (u.spd || 0);
    const want = spd > 3.4 ? 'run' : spd > 0.35 ? 'walk' : 'idle';
    u.cur = want;
    const k = Math.min(1, dt / 0.2);                       // 0.2 s silliq o'tish
    for (const n of ['idle', 'walk', 'run']) {
      const a = u.acts[n]; if (!a) continue;
      const t = n === want ? 1 : 0;
      a.weight += (t - a.weight) * k;
      if (a.weight < 0.002) a.weight = 0;
      a.enabled = a.weight > 0;
    }
    if (u.acts.walk) u.acts.walk.timeScale = THREE.MathUtils.clamp(spd / 1.45, 0.75, 1.6);
    if (u.acts.run) u.acts.run.timeScale = THREE.MathUtils.clamp(spd / 5.0, 0.8, 1.6);
    u.mixer.update(dt);
    if (u.glb) u.glb.position.y = (driving ? SIT_Y : 0) + (u.glb.userData.y0 ?? 0);
    return;
  }
  if (!u.legL) return;
  if (driving) { u.legL.rotation.x = -1.3; u.legR.rotation.x = -1.3; u.armL.rotation.x = -0.9; u.armR.rotation.x = -0.9; u.body.position.y = 0; return; }
  u.phase += dt * (moving ? 9 : 1.6);
  const s = moving ? Math.sin(u.phase) * 0.7 : 0;
  u.legL.rotation.x = s; u.legR.rotation.x = -s; u.armL.rotation.x = -s * 0.8; u.armR.rotation.x = s * 0.8;
  u.body.position.y = moving ? Math.abs(Math.cos(u.phase)) * 0.06 : Math.sin(u.phase) * 0.015;
  u.head.rotation.y = moving ? 0 : Math.sin(u.phase * 0.3) * 0.15;
  if (u.cape) u.cape.rotation.x = moving ? 0.45 + Math.sin(u.phase * 2) * 0.08 : 0.12;
}

// ---------------------------------------------------------------- transport
const VDEF = { sedan: '#5d7dbb', rover: '#e8a060', ev: '#efe6da', suv: '#3f8f6b', hover: '#5d7dbb', sport: '#c0443a', quad: '#f0c46b', moto: '#c0443a', jetbike: '#2b2b33' };
function wheels(v, list, r, w, black, metal) { for (const [x, z] of list) { const wh = mesh(cyl(r, r, w, 14), black, x, r, z, v); wh.rotation.z = Math.PI / 2; mesh(cyl(r * 0.45, r * 0.45, w + 0.02, 8), metal, x, r, z, v).rotation.z = Math.PI / 2; } }
function lights(v, xs, y, z) { for (const x of xs) mesh(box(0.36, 0.14, 0.05), mat('#fff3c4', { e: '#ffd27a' }), x, y, z, v); for (const x of xs) mesh(box(0.36, 0.12, 0.05), mat('#ff5a4a', { e: '#c01010', ei: 0.8 }), x, y, -z, v); }
// ---------------------------------------------------------------- haqiqiy avtomobil (ferrari.glb, Draco siqilgan)
let CAR_PROTO = null, CAR_LOADING = false;
const CAR_WAIT = [], CAR_KINDS = new Set(['sedan', 'sport', 'ev', 'suv']);
export function preloadCar() {
  if (CAR_PROTO || CAR_LOADING) return;
  CAR_LOADING = true;
  glb('glb/ferrari.glb').then(g => {
    CAR_PROTO = g; CAR_LOADING = false;
    while (CAR_WAIT.length) CAR_WAIT.shift()(g);
  }).catch(e => { CAR_LOADING = false; console.warn('ferrari.glb yuklanmadi:', e?.message || e); });
}
function makeRealCar(kind, color) {
  const v = new THREE.Group();
  const base = color || VDEF[kind] || '#c0443a';
  let inst;
  try { inst = CAR_PROTO.scene.clone(true); } catch { inst = CAR_PROTO.scene; }
  const wheels = [];
  const seen = new Map();
  inst.traverse(o => {
    if (!o.isMesh) return;
    o.castShadow = true; o.receiveShadow = true;
    let m = o.material;
    if (m) {
      const key = m.uuid;
      if (!seen.has(key)) { const c = m.clone(); seen.set(key, c); }
      m = seen.get(key); o.material = m;
      if (/Body_Color/i.test(m.name || '')) { m.color.set(base); m.roughness = 0.22; m.metalness = 0.55; }
      if (/Glass/i.test(m.name || '')) { m.transparent = true; m.opacity = 0.72; m.roughness = 0.06; m.metalness = 0.9; }
      if (/Tires/i.test(m.name || '')) { m.roughness = 0.95; }
    }
    if (/^wheel_(fl|fr|rl|rr)|^wheel$|^wheel_[0-9]$/i.test(o.name) && !wheels.includes(o.parent)) wheels.push(o.parent || o);
  });
  inst.rotation.y = Math.PI;   // model old tomoni -Z; o'yinda old tomon +Z
  v.add(inst);
  v.userData = { seat: 0.95, drv: [-0.36, -0.15], seats: [[0.36, -0.15], [-0.36, -0.95], [0.36, -0.95]], hideAvatar: true, wheels, kind, real: true };
  return v;
}
export function vehicleReal(kind) { return CAR_KINDS.has(kind) && !!CAR_PROTO; }
export function isRealCarKind(kind) { return CAR_KINDS.has(kind); }
export function wantRealCar(cb) { if (CAR_PROTO) cb(CAR_PROTO); else { CAR_WAIT.push(cb); preloadCar(); } }

export function vehicle(kind, color, decal) {
  if (CAR_PROTO && CAR_KINDS.has(kind)) return makeRealCar(kind, color);
  if (kind === 'bus') { const v = new THREE.Group(); v.userData = { seat: 1.25, drv: [0.7, 0.5], seats: [] }; return v; } // avtobus yo'lovchisi (avtobusning o'zi alohida chiziladi)
  if (kind === 'taxi') {
    // shahar taksisi: sariq sedan, tomida TAXI belgisi; yo'lovchi orqada
    const v = vehicle('sedan', '#f0c46b'), u = v.userData, yel = mat('#ffc83a', { r: 0.45, m: 0.1 }), gl = mat('#9ad7e8', { r: 0.1, m: 0.3, op: 0.35 });
    v.traverse(o => { if (o.isMesh && o.material?.color?.getHexString() === 'f0c46b') o.material = yel; else if (o.isMesh && o.material?.color?.getHexString() === '1d2f55') o.material = gl; });
    mesh(box(0.7, 0.24, 0.34), mat('#fff3c4', { e: '#ffd27a', ei: 1.3 }), 0, u.seat + (u.real ? 0.42 : 0.98), -0.3, v);
    for (let i = 0; i < 6; i++) for (const sx of [-1, 1]) mesh(box(0.02, 0.14, 0.3), mat(i % 2 ? '#1b1b22' : '#f6efe4'), sx * 1.01, u.seat - 0.05, -1.2 + i * 0.3, v);
    u.drv = [0.45, -1.2]; u.seats = [[-0.45, -1.2]]; return v;
  }
  const v = new THREE.Group(), col = color || VDEF[kind] || '#e8a060';
  const black = mat('#241815', { r: 0.9 }), metal = mat('#c9c2b8', { r: 0.4, m: 0.6 }), paint = mat(col, { r: 0.3, m: 0.5 }), glass = mat('#1d2f55', { r: 0.1, m: 0.6, op: 0.85 });
  let seat = 0.9, drv = [0, -0.1], seats = [[0.5, -0.4], [-0.5, -1.4], [0.5, -1.4], [0, -1.4]];
  if (kind === 'rover') {
    // zamonaviy SUV: ko'k-yashil korpus, to'q sariq eshiklar va old bamper
    const accent = mat('#e8964a', { r: 0.4, m: 0.2 });
    mesh(box(2.2, 0.85, 4.2), paint, 0, 1.0, 0, v);
    mesh(box(1.9, 0.72, 2.1), paint, 0, 1.82, -0.25, v);
    mesh(box(2.0, 0.65, 1.7), glass, 0, 1.85, -0.15, v);
    mesh(box(2.24, 0.16, 4.3), black, 0, 1.45, 0, v);
    for (const sx of [-1, 1]) mesh(box(0.06, 0.5, 1.1), accent, sx * 1.12, 1.05, 0.9, v);
    mesh(box(2.24, 0.3, 0.5), accent, 0, 0.62, 2.05, v);
    mesh(box(1.2, 0.1, 1.2), metal, 0, 2.24, -0.6, v);
    wheels(v, [[-1.15, 1.35], [1.15, 1.35], [-1.15, -1.35], [1.15, -1.35]], 0.5, 0.4, black, metal);
    lights(v, [-0.7, 0.7], 1.25, 2.11);
    seat = 0.85; drv = [-0.45, -0.35]; seats = [[0.45, -0.35], [-0.45, -1.25], [0.45, -1.25]];
  } else if (kind === 'moto' || kind === 'quad') {
    if (kind === 'moto') {
      mesh(box(0.55, 0.45, 2.3), paint, 0, 0.85, 0, v);
      mesh(box(0.45, 0.2, 0.9), black, 0, 1.14, -0.2, v);
      for (const z of [1.0, -1.0]) { const w = mesh(tor(0.42, 0.13), black, 0, 0.52, z, v); w.rotation.y = Math.PI / 2; }
      seat = 0.55; seats = [[0, -0.75]];
    } else {
      mesh(box(1.1, 0.45, 1.9), paint, 0, 0.85, 0, v); mesh(box(0.5, 0.18, 0.8), black, 0, 1.15, -0.25, v);
      mesh(box(1.3, 0.1, 0.5), paint, 0, 1.05, 0.95, v); mesh(box(1.3, 0.1, 0.5), paint, 0, 1.05, -0.95, v);
      wheels(v, [[-0.75, 0.7], [0.75, 0.7], [-0.75, -0.7], [0.75, -0.7]], 0.42, 0.36, black, metal);
      seat = 0.6; seats = [[0, -0.8]];
    }
    mesh(cyl(0.03, 0.03, 0.9, 6), metal, 0, 1.35, 0.85, v).rotation.z = Math.PI / 2;
    mesh(sph(0.12, 10, 8), mat('#fff3c4', { e: '#ffd27a' }), 0, 1.05, kind === 'moto' ? 1.18 : 1.0, v);
  } else if (kind === 'police') {
    // Police SUV: oq-qora, tomida qizil-ko'k chiroqlar
    const [w, h, l, r, ch, lift] = [2.2, 0.9, 4.3, 0.5, 0.75, 0.45], y0 = r + lift;
    mesh(box(w, h, l), paint, 0, y0 + h / 2 - 0.1, 0, v);
    mesh(box(w * 0.85, ch, l * 0.62), glass, 0, y0 + h + ch / 2 - 0.12, -0.3, v);
    mesh(box(w + 0.04, 0.5, l * 0.42), black, 0, y0 + h / 2, l * 0.28, v); // qora kapot
    mesh(box(w + 0.04, 0.45, l * 0.5), black, 0, y0 + h / 2, -l * 0.24, v); // qora orqa
    mesh(box(1.3, 0.14, l * 0.62), white, 0, y0 + h + 0.02, -0.3, v);
    for (const sx of [-0.55, 0.55]) mesh(box(0.8, 0.3, 0.5), mat(sx < 0 ? '#ff4a4a' : '#4a7aff', { e: sx < 0 ? '#ff2a2a' : '#2a5aff', ei: 1.6 }), sx, y0 + h + 0.35, -0.3, v);
    wheels(v, [[-w / 2, l * 0.32], [w / 2, l * 0.32], [-w / 2, -l * 0.32], [w / 2, -l * 0.32]], r, 0.4, black, metal);
    lights(v, [-w * 0.33, w * 0.33], y0 + h * 0.45, l / 2 + 0.01);
    seat = y0 + 0.2; drv = [-0.45, -0.2]; seats = [[0.45, -0.2], [-0.45, -1.2]];
  } else if (kind === 'ambulance') {
    // Tez yordam: oq futurga qizil chiziq va chiroqlar
    const [w, h, l, r] = [2.3, 1.7, 4.6, 0.5], y0 = r + 0.35;
    const red2 = mat('#e0442a', { r: 0.45 });
    mesh(box(w, h, l), paint, 0, y0 + h / 2, -0.3, v);
    mesh(box(w * 0.9, 0.75, 1.3), glass, 0, y0 + h - 0.15, l / 2 - 0.85, v); // kabina oynasi
    mesh(box(w + 0.06, 0.28, l * 0.7), red2, 0, y0 + 0.85, -0.3, v); // qizil chiziq
    mesh(sph(0.28, 12, 8), mat('#e0442a', { e: '#ff2a2a', ei: 1.5 }), 0, y0 + h + 0.18, -0.2, v);
    for (const sx of [-0.6, 0.6]) mesh(box(0.5, 0.22, 0.4), mat(sx < 0 ? '#ff4a4a' : '#4a7aff', { e: sx < 0 ? '#ff2a2a' : '#2a5aff', ei: 1.4 }), sx, y0 + h + 0.14, 0.6, v);
    mesh(box(1.1, 0.9, 0.08), white, 0, y0 + h * 0.62, -l / 2 - 0.33, v);
    wheels(v, [[-w / 2, l * 0.3], [w / 2, l * 0.3], [-w / 2, -l * 0.32], [w / 2, -l * 0.32]], r, 0.42, black, metal);
    lights(v, [-w * 0.3, w * 0.3], y0 + 0.5, l / 2 - 0.1);
    seat = y0 + 0.2; drv = [-0.45, l / 2 - 1.1]; seats = [[0.45, l / 2 - 1.1]];
  } else if (kind === 'jetbike') {
    const b = mesh(cap(0.38, 1.9), paint, 0, 1.0, 0, v); b.rotation.x = Math.PI / 2; b.scale.set(1, 1, 0.75);
    mesh(box(0.4, 0.16, 0.9), black, 0, 1.3, -0.25, v);
    mesh(box(0.7, 0.35, 0.06), mat('#9ad7e8', { op: 0.5, r: 0.05, m: 0.6 }), 0, 1.45, 0.9, v).rotation.x = -0.5;
    for (const sx of [-1, 1]) { mesh(cyl(0.16, 0.2, 0.7, 12), metal, sx * 0.42, 0.85, -0.85, v).rotation.x = Math.PI / 2; mesh(cyl(0.15, 0.15, 0.05, 12), mat('#5fe3ff', { e: '#22c5e5', ei: 1.6 }), sx * 0.42, 0.85, -1.22, v).rotation.x = Math.PI / 2; }
    mesh(cyl(0.5, 0.6, 0.06, 18), mat('#5fe3ff', { e: '#22c5e5', ei: 1.2 }), 0, 0.35, 0, v).scale.set(1, 1, 2.2);
    seat = 0.72; seats = [[0, -0.75]]; v.userData.hover = true;
  } else if (kind === 'hover') {
    const body = mesh(cap(0.8, 2.0), paint, 0, 1.1, 0, v); body.rotation.x = Math.PI / 2; body.scale.set(1.25, 1, 0.55);
    mesh(sph(0.75, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat('#9ad7e8', { op: 0.5, r: 0.05, m: 0.6 }), 0, 1.35, 0.1, v).scale.set(1, 0.6, 1.3);
    mesh(cyl(1.0, 1.2, 0.12, 20), mat('#4fd1c5', { e: '#22c5c5', ei: 1.2 }), 0, 0.5, 0, v).scale.set(1, 1, 1.6);
    seat = 0.5; drv = [-0.35, 0]; seats = [[0.35, 0], [0, -0.9]];
    v.userData.hover = true;
  } else {
    // avtomobillar: sedan / ev / suv / sport
    const S = { sedan: [2.0, 0.6, 4.0, 0.38, 0.55, 0.35], ev: [2.0, 0.55, 4.0, 0.36, 0.6, 0.33], suv: [2.2, 0.9, 4.3, 0.5, 0.75, 0.45], sport: [2.1, 0.5, 4.4, 0.38, 0.45, 0.25] }[kind] || [2, 0.6, 4, 0.38, 0.55, 0.35];
    const [w, h, l, r, ch, lift] = S, y0 = r + lift;
    mesh(box(w, h, l), paint, 0, y0 + h / 2 - 0.1, 0, v);
    if (kind === 'ev') { const roof = mesh(sph(1, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), glass, 0, y0 + h - 0.12, -0.2, v); roof.scale.set(w * 0.46, ch * 1.3, l * 0.36); mesh(box(w * 0.9, 0.06, 0.06), mat('#5fe3ff', { e: '#22c5e5', ei: 1.4 }), 0, y0 + h * 0.5, l / 2 + 0.02, v); }
    else { mesh(box(w * 0.85, ch, l * (kind === 'sport' ? 0.42 : kind === 'suv' ? 0.62 : 0.5)), glass, 0, y0 + h + ch / 2 - 0.12, kind === 'suv' ? -0.3 : -0.25, v); }
    if (kind === 'sport') { mesh(box(w * 0.95, 0.07, 0.4), paint, 0, y0 + h + 0.35, -l / 2 + 0.2, v); for (const sx of [-0.7, 0.7]) mesh(box(0.08, 0.35, 0.08), black, sx, y0 + h + 0.15, -l / 2 + 0.25, v); }
    if (kind === 'suv') { mesh(box(w * 0.8, 0.06, l * 0.5), metal, 0, y0 + h + ch, -0.3, v); for (const sx of [-1, 1]) mesh(box(0.06, 0.08, l * 0.5), metal, sx * w * 0.38, y0 + h + ch + 0.05, -0.3, v); mesh(cyl(0.42, 0.42, 0.25, 14), black, 0, y0 + 0.4, -l / 2 - 0.12, v).rotation.x = Math.PI / 2; }
    wheels(v, [[-w / 2, l * 0.32], [w / 2, l * 0.32], [-w / 2, -l * 0.32], [w / 2, -l * 0.32]], r, kind === 'suv' ? 0.4 : 0.3, black, metal);
    lights(v, [-w * 0.33, w * 0.33], y0 + h * 0.45, l / 2 + 0.01);
    seat = y0 + 0.2; drv = [-0.45, -0.2]; seats = kind === 'sport' ? [[0.45, -0.2]] : [[0.45, -0.2], [-0.45, -1.2], [0.45, -1.2], [0, -1.2]];
  }
  v.userData.seat = seat; v.userData.drv = drv; v.userData.seats = seats;
  if (decal) addDecal(v, decal);
  return v;
}

// mashina dizayni (naqsh): o'lchamga qarab ustiga chiziq/olov/oltin bezak
function addDecal(v, k) {
  v.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(v), sz = new THREE.Vector3(); bb.getSize(sz);
  const top = bb.max.y + 0.012, L = sz.z * 0.92, W = sz.x;
  const white = mat('#fff6e8', { r: 0.4 }), gold = mat('#f0c46b', { r: 0.25, m: 0.8 }), fire = mat('#ff6b2a', { e: '#ff3a0a', ei: 0.5 }), fire2 = mat('#ffc23a', { e: '#ff9a1a', ei: 0.5 });
  if (k === 'stripe') mesh(box(W * 0.16, 0.03, L), white, 0, top, 0, v);
  else if (k === 'twin') for (const sx of [-1, 1]) mesh(box(W * 0.08, 0.03, L), white, sx * W * 0.12, top, 0, v);
  else if (k === 'flame') for (let i = 0; i < 5; i++) { const f = mesh(cone(W * 0.08, L * 0.32, 6), i % 2 ? fire2 : fire, (i - 2) * W * 0.1, top, L * 0.22, v); f.rotation.x = Math.PI / 2; f.scale.y = 0.9 + (i % 3) * 0.15; f.scale.z = 0.12; }
  else if (k === 'gold') { for (const sx of [-1, 1]) mesh(box(0.05, 0.06, L * 0.95), gold, sx * W * 0.49, bb.min.y + sz.y * 0.45, 0, v); mesh(box(W * 0.3, 0.03, L * 0.5), gold, 0, top, 0, v); }
}
// xazina sandig'i (tadbir)
export function chest() {
  const g = new THREE.Group(), wood = mat('#8a5a3c', { r: 0.7 }), gold = mat('#f0c46b', { r: 0.25, m: 0.8, e: '#c98a2e', ei: 0.25 });
  mesh(box(1.2, 0.7, 0.8), wood, 0, 0.35, 0, g); mesh(cyl(0.4, 0.4, 1.2, 12, 1), wood, 0, 0.7, 0, g).rotation.z = Math.PI / 2;
  for (const x of [-0.45, 0.45]) mesh(box(0.08, 0.75, 0.84), gold, x, 0.4, 0, g);
  mesh(box(0.2, 0.25, 0.06), gold, 0, 0.6, 0.42, g);
  const gem = mesh(G.ico(0.22), mat('#5fe3ff', { e: '#22c5e5', ei: 1.5 }), 0, 1.6, 0, g); g.userData.gem = gem;
  const beam = mesh(cyl(0.08, 0.25, 24, 8), mat('#ffd27a', { op: 0.28, e: '#ffb347', ei: 1.2 }), 0, 12, 0, g); beam.material.depthWrite = false;
  return g;
}
// One Bank — Burj Xalifaga o'xshash pog'onali osmono'par
export function bankTower() {
  const g = new THREE.Group(), glass = mat('#9ad7e8', { op: 0.85, r: 0.08, m: 0.75 }), steel = mat('#d8d2c8', { r: 0.35, m: 0.6 }), gold = mat('#f0c46b', { r: 0.25, m: 0.8 });
  let y = 0; const tiers = [[9, 18], [7.6, 16], [6.4, 16], [5.3, 14], [4.3, 14], [3.4, 12], [2.6, 10], [1.9, 9], [1.3, 8]];
  for (const [r, h] of tiers) {
    for (let k = 0; k < 3; k++) { const a = k / 3 * Math.PI * 2; mesh(cyl(r * 0.62, r * 0.66, h, 6), glass, Math.cos(a) * r * 0.42, y + h / 2, Math.sin(a) * r * 0.42, g); }
    mesh(cyl(r * 0.7, r * 0.7, h, 12), steel, 0, y + h / 2, 0, g);
    mesh(cyl(r * 1.02, r * 1.02, 0.5, 12), gold, 0, y + h, 0, g);
    y += h;
  }
  mesh(cyl(0.18, 0.6, 22, 8), steel, 0, y + 11, 0, g);
  const tip = mesh(sph(0.7, 10, 8), mat('#ff6b4a', { e: '#ff3a1a', ei: 2 }), 0, y + 22.5, 0, g); g.userData.tip = tip;
  // kirish
  mesh(box(7, 5, 2), mat('#2b2b33', { r: 0.3, m: 0.5 }), 0, 2.5, 9.6, g); mesh(box(3, 3.6, 0.1), mat('#fff0c8', { e: '#ffc777', ei: 0.8 }), 0, 1.8, 10.65, g);
  mesh(box(7.4, 0.5, 2.4), gold, 0, 5.2, 9.6, g);
  g.userData.h = y + 23; return g;
}

// ---------------------------------------------------------------- uylar
export const HOUSE_R = { dome: 6.5, module: 7.2, tower: 5.2, villa: 8.4, palace: 7.4, duplex: 6.6, mansion: 9.2, custom: 0 };
export function house(h) {
  const grp = new THREE.Group();
  // yangi minimal uslub: har bir o'lcham uchun konsept rangi (foydalanuvchi bo'yoqi — h.color ustunlik qiladi)
  const DEF = { dome: '#f2efe8', module: '#33383f', tower: '#33383f', palace: '#f2efe8', duplex: '#e8b4b8', mansion: '#3a3f46' };
  const col = wallMat(h.color || DEF[h.style] || '#f2efe8', { r: 0.72, m: 0.06, repeat: 3 });
  const wood = mat('#2e4a3a', { r: 0.65 }), white = wallMat('#f6f3ea', { r: 0.7, repeat: 2 }), glass = mat('#7fc8dc', { r: 0.08, m: 0.6, op: 0.75 }), dark = mat('#26292f'), glow = mat('#fff0c8', { e: '#ffc777', ei: 0.9 });
  const lvl = h.level || 1;
  const door = (x, z, rot = 0, c = wood) => { const d = new THREE.Group(); mesh(box(1.6, 2.4, 0.3), c, 0, 1.2, 0, d); mesh(box(1.9, 0.2, 0.5), white, 0, 2.5, 0.05, d); mesh(box(0.9, 0.9, 0.06), glow, 0, 1.6, 0.17, d); d.position.set(x, 0, z); d.rotation.y = rot; grp.add(d); };
  const flowers = (x, y, z, w) => { mesh(box(w, 0.18, 0.3), wood, x, y, z, grp); for (let i = 0; i < Math.floor(w / 0.45); i++) mesh(sph(0.12, 8, 6), mat(['#e0442a', '#f0c46b', '#d070c0'][i % 3], { r: 0.6 }), x - w / 2 + 0.3 + i * 0.45, y + 0.22, z, grp); };
  if (h.style === 'dome') {
    // 1-uy: oq minimal, to'q-yashil yog'och aksentlar, tekis tom
    mesh(box(9, 3.4, 7), col, 0, 1.7, 0, grp);
    mesh(box(9.6, 0.32, 7.6), wood, 0, 3.56, 0, grp);
    mesh(box(9.2, 0.12, 7.2), white, 0, 3.78, 0, grp);
    for (const x of [-3.1, 0, 3.1]) { mesh(box(2.1, 1.5, 0.12), glass, x, 1.95, 3.56, grp); mesh(box(2.3, 0.14, 0.3), wood, x, 2.82, 3.58, grp); }
    for (const sx of [-1, 1]) for (let i = 0; i < 4; i++) mesh(box(0.22, 3.4, 0.22), wood, sx * 4.15, 1.7, -2.4 + i * 1.6, grp);
    mesh(box(2.8, 0.16, 1.4), white, 0, 0.08, 4.1, grp);
    door(0, 3.62);
  } else if (h.style === 'module') {
    // 2-uy: zamonaviy to'q villa, tekis tom, oq ramkali oynalar, soyabonli kirish
    mesh(box(8.5, 3.6, 6.5), col, 0, 1.8, 0, grp);
    mesh(box(9.1, 0.2, 7.1), white, 0, 3.7, 0, grp);
    mesh(box(8.7, 0.12, 6.7), dark, 0, 3.86, 0, grp);
    mesh(box(5.2, 2, 0.12), glass, -0.6, 1.85, 3.29, grp);
    for (const [fx, fy, fw, fh] of [[-0.6, 2.95, 5.6, 0.14], [-0.6, 0.78, 5.6, 0.14], [-3.3, 1.85, 0.14, 2.4], [2.1, 1.85, 0.14, 2.4]]) mesh(box(fw, fh, 0.18), white, fx, fy, 3.3, grp);
    mesh(box(1.5, 1.4, 0.12), glass, 3.1, 1.9, 3.29, grp);
    mesh(box(3.2, 0.14, 1.6), white, 2.6, 3.15, 4.1, grp);
    for (const px of [1.5, 3.7]) mesh(cyl(0.09, 0.09, 2.5, 8), white, px, 1.9, 4.7, grp);
    door(0.9, 3.6);
  } else if (h.style === 'tower') {
    // 3-uy: zamonaviy minora-kub, qavat oynalari, oq tom plitasi
    const H = 9 + (lvl - 1) * 3.5;
    mesh(box(5, 0.4, 5), white, 0, 0.2, 0, grp);
    mesh(box(4.4, H, 4.4), col, 0, H / 2 + 0.4, 0, grp);
    for (let y = 2.6; y < H - 0.5; y += 3) { mesh(box(3.4, 1.5, 0.12), glass, 0, y + 0.4, 2.26, grp); mesh(box(3.6, 0.14, 0.2), white, 0, y + 1.22, 2.3, grp); for (const sx of [-1, 1]) mesh(box(0.12, 1.5, 3.4), glass, sx * 2.26, y + 0.4, 0, grp); }
    mesh(box(5, 0.3, 5), white, 0, H + 0.55, 0, grp);
    mesh(box(2.6, 1.6, 2.6), glass, 0, H + 1.5, 0, grp);
    mesh(cyl(0.07, 0.07, 2.6, 6), white, 0, H + 3.6, 0, grp); mesh(sph(0.2, 8, 6), mat('#ff6b4a', { e: '#ff3a1a' }), 0, H + 5, 0, grp);
    door(0, 2.55);
  } else if (h.style === 'palace') {
    // QASR — markaziy qo'rg'on, 4 burchak minorasi, tishli devor, oltin darvoza va bayroqlar
    const marble = mat('#f7f4ec', { r: 0.34 });
    const stone = wallMat('#efe8da', { r: 0.58, repeat: 3 });   // qasr — oq marmar (rang tanlanmaydi)
    const gold = mat('#e8c07a', { m: 0.72, r: 0.26 });
    const roofM = mat('#7a3a3a', { r: 0.55, m: 0.15 });
    const flagM = mat('#c0443a', { side: THREE.DoubleSide });
    const merlon = (x0, z0, w, d, y) => {           // tishli devor (krenel)
      const nx = Math.max(2, Math.round(w / 1.15)), nz = Math.max(2, Math.round(d / 1.15));
      for (let i = 0; i < nx; i++) {
        const t = nx === 1 ? 0.5 : i / (nx - 1);
        mesh(box(0.62, 0.85, 0.42), marble, x0 + (t - 0.5) * w, y, z0 + d / 2, grp);
        mesh(box(0.62, 0.85, 0.42), marble, x0 + (t - 0.5) * w, y, z0 - d / 2, grp);
      }
      for (let i = 0; i < nz; i++) {
        const t = nz === 1 ? 0.5 : i / (nz - 1);
        mesh(box(0.42, 0.85, 0.62), marble, x0 - w / 2, y, z0 + (t - 0.5) * d, grp);
        mesh(box(0.42, 0.85, 0.62), marble, x0 + w / 2, y, z0 + (t - 0.5) * d, grp);
      }
    };
    // poydevor (zinapoya bilan)
    mesh(box(19, 0.7, 15), marble, 0, 0.35, -1, grp);
    mesh(box(21, 0.3, 17), mat('#ded5c2', { r: 0.7 }), 0, 0.15, -1, grp);
    for (let i = 0; i < 3; i++) mesh(box(7 - i * 1.2, 0.28, 0.9), marble, 0, 0.75 + i * 0.26, 6.4 - i * 0.85, grp);
    // markaziy qo'rg'on
    mesh(box(9.6, 8.6, 8.2), stone, 0, 5, -2.4, grp);
    mesh(box(10.4, 0.4, 9), marble, 0, 9.5, -2.4, grp);
    merlon(0, -2.4, 10.4, 9, 10.1);
    mesh(box(11.2, 0.5, 10.2), gold, 0, 9.28, -2.4, grp);
    // yuqori qavat (shisha galereya)
    mesh(box(6.4, 2.6, 5.4), glass, 0, 11, -2.6, grp);
    mesh(box(7.2, 0.35, 6.2), marble, 0, 12.4, -2.6, grp);
    mesh(cyl(0.12, 0.12, 2.2, 8), gold, 0, 13.6, -2.6, grp);
    mesh(cone(0.5, 0.9, 8), gold, 0, 14.9, -2.6, grp);
    // 4 burchak minorasi
    for (const [tx, tz] of [[-7.6, 4.4], [7.6, 4.4], [-7.6, -8.6], [7.6, -8.6]]) {
      mesh(cyl(2.05, 2.3, 12.4, 14), stone, tx, 6.2, tz, grp);
      mesh(cyl(2.42, 2.42, 0.5, 14), marble, tx, 12.6, tz, grp);
      for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; mesh(box(0.5, 0.8, 0.5), marble, tx + Math.cos(a) * 2.1, 13.2, tz + Math.sin(a) * 2.1, grp); }
      mesh(cone(2.6, 3.1, 14), roofM, tx, 15.1, tz, grp);
      mesh(sph(0.34, 10, 8), gold, tx, 16.9, tz, grp);
      mesh(cyl(0.08, 0.08, 2.4, 6), gold, tx, 18.1, tz, grp);
      mesh(box(1.5, 0.7, 0.06), flagM, tx + 0.78, 18.7, tz, grp);
      for (const wy of [4.2, 8.2]) mesh(box(0.34, 1.5, 1.1), glow, tx + (tx > 0 ? -2.1 : 2.1), wy, tz, grp);
    }
    // darvoza (ark) va derazalar
    const gate = new THREE.Group(); gate.position.set(0, 0.7, 2.4); grp.add(gate);
    for (const gx of [-1.9, 1.9]) mesh(box(0.8, 4.6, 0.9), marble, gx, 2.3, 0, gate);
    mesh(box(4.8, 0.9, 1), gold, 0, 4.85, 0, gate);
    mesh(box(3.4, 3.6, 0.35), wood, 0, 1.8, 0.1, gate);
    mesh(box(3.8, 0.35, 0.6), white, 0, 0.15, 0.2, gate);
    for (const wx of [-3.1, 3.1]) { mesh(box(1.5, 2.2, 0.12), glass, wx, 4.2, 1.75, grp); mesh(box(1.8, 0.22, 0.3), gold, wx, 5.4, 1.78, grp); }
    // old tomonidagi oltin sher haykalchalari
    for (const sx of [-1, 1]) {
      mesh(box(1.4, 0.5, 1.2), marble, sx * 4.6, 1.0, 6.6, grp);
      mesh(sph(0.42, 10, 8), gold, sx * 4.6, 1.62, 6.6, grp);
      mesh(box(0.5, 0.7, 0.5), gold, sx * 4.6, 2.05, 6.5, grp);
    }
    flowers(-4.4, 0.85, 5.4, 3.2); flowers(4.4, 0.85, 5.4, 3.2);

  } else if (h.style === 'duplex') {
    // 4-uy: pushti qulay uy — kulrang napelli tom, oq piket to'siq, garaj, gul oynalari
    mesh(box(8.4, 3.2, 6.8), col, -0.8, 1.6, 0, grp);
    for (const sx of [-1, 1]) { const r = mesh(box(5.4, 0.22, 7.4), mat('#e0789f', { r: 0.55 }), sx * 2.05, 4.35, -0.4, grp); r.rotation.z = -sx * 0.5; }
    mesh(box(0.3, 0.16, 7.4), white, -0.8, 5.55, -0.4, grp);
    mesh(box(0.7, 1.5, 0.7), white, -3.6, 4.6, -2, grp);
    for (const x of [-2.6, 0.4]) mesh(box(1.8, 1.3, 0.12), glass, x, 1.9, 3.02, grp);
    for (const x of [-2.6, 0.4]) flowers(x, 1.05, 3.14, 2);
    mesh(box(1.6, 2.2, 0.12), glass, 2.4, 4.6, 2.52, grp);
    door(2.2, 3.45, 0, white);
    mesh(box(2.2, 0.14, 1.2), mat('#e0442a', { r: 0.5 }), 2.2, 3.0, 3.9, grp);
    for (const px of [1.5, 2.9]) mesh(cyl(0.07, 0.07, 1.4, 8), white, px, 2.2, 4.2, grp);
    mesh(box(4.2, 2.9, 5), white, 5.9, 1.45, -0.8, grp);
    mesh(box(4.6, 0.2, 5.4), mat('#e0789f', { r: 0.55 }), 5.9, 3, -0.8, grp);
    mesh(box(2.8, 2.3, 0.14), dark, 5.9, 1.2, 1.75, grp);
    for (let i = 0; i < 15; i++) mesh(box(0.14, 1.05, 0.05), white, -6.2 + i * 0.85, 0.55, 6.3, grp);
    mesh(box(12.6, 0.08, 0.06), white, -0.1, 0.42, 6.32, grp); mesh(box(12.6, 0.08, 0.06), white, -0.1, 0.92, 6.32, grp);
  } else if (h.style === 'mansion') {
    // 5-uy: katta zamonaviy to'q villa — ustma-ust hajmlar, oq ramkali balkon
    mesh(box(14, 3.3, 8), col, 0, 1.65, -1, grp);
    mesh(box(14.6, 0.24, 8.6), white, 0, 3.42, -1, grp);
    mesh(box(9, 3.1, 7), col, -1.5, 6.5, -1.5, grp);
    mesh(box(9.6, 0.22, 7.6), white, -1.5, 8.16, -1.5, grp);
    mesh(box(6, 1.6, 0.12), glass, 2, 1.7, 3.06, grp);
    mesh(box(6.4, 0.12, 0.18), white, 2, 2.58, 3.08, grp);
    mesh(box(5.4, 1.5, 0.12), glass, -1.5, 6.5, 2.06, grp);
    mesh(box(7, 0.16, 1.7), white, -1.5, 3.62, 2.9, grp);
    for (const bx of [-4.6, 1.6]) mesh(box(0.12, 0.9, 0.12), white, bx, 4.15, 3.6, grp);
    mesh(box(7, 0.5, 0.08), glass, -1.5, 4.45, 3.72, grp);
    door(4.2, 3.05);
    mesh(box(2.6, 0.14, 1.4), white, 4.2, 3.1, 3.7, grp);
    for (const px of [3.2, 5.2]) mesh(cyl(0.09, 0.09, 1.6, 8), white, px, 2.3, 4.2, grp);
    mesh(box(10, 0.5, 1.8), mat('#4fb8d8', { r: 0.1, m: 0.3, e: '#1a6d8a', ei: 0.4 }), -2, 0.26, 5.6, grp);
    mesh(box(10.4, 0.3, 2.2), white, -2, 0.06, 5.6, grp);
  } else if (h.style === 'custom') {
    const s = 1; grp.scale.setScalar(s);
    for (const b of h._build || []) { const pc = piece(b[0], h.color); pc.position.set(b[1], b[2], b[3]); pc.rotation.y = b[4]; pc.scale.set(b[5], b[6], b[7]); grp.add(pc); }
    return grp;
  } else {
    // zaxira: oq minimal + hovuz
    mesh(box(10, 3.4, 7), col, 0, 1.7, -0.5, grp);
    mesh(box(10.6, 0.32, 7.6), wood, 0, 3.56, -0.5, grp);
    mesh(box(10.2, 0.12, 7.2), white, 0, 3.78, -0.5, grp);
    mesh(box(6, 1.6, 0.12), glass, -1, 1.8, 3.06, grp);
    mesh(box(2.2, 0.08, 1.4), mat('#2b3f6b', { m: 0.6, r: 0.3 }), -4 + 2.4, 3.7, -3.5, grp).rotation.x = -0.3;
    mesh(box(5, 0.15, 3), mat('#4fb8d8', { r: 0.1, m: 0.3, e: '#1a6d8a', ei: 0.4 }), -3, 0.08, 5.6, grp);
    mesh(box(5.4, 0.3, 3.4), white, -3, 0.0, 5.6, grp);
    door(3.5, 3.05);
  }
  if (lvl >= 2 && h.style !== 'tower') { addFloors(grp, lvl - 1, col, white, glass, dark, glow, h.style); grp.scale.setScalar([1, 1.04, 1.08][lvl - 1] || 1); return grp; }
  const s = [1, 1.12, 1.24][lvl - 1] || 1;
  grp.scale.setScalar(s);
  return grp;
}
// qavatlar: uy 1–2 qavat balandroq ko'tariladi (pastiga yangi qavatlar quriladi)
export const FLOOR_H = 3;
function addFloors(grp, n, col, white, glass, dark, glow, style) {
  const up = new THREE.Group(), bb = new THREE.Box3(), tb = new THREE.Box3();
  for (const k of [...grp.children]) {
    tb.setFromObject(k); const cz = (tb.min.z + tb.max.z) / 2;
    if (tb.max.y < 0.8 || cz > 6.5) continue; // hovuz, zinalar, favvora — yerda qoladi
    bb.union(tb); up.add(k);
  }
  if (bb.isEmpty()) return;
  up.position.y = n * FLOOR_H; grp.add(up);
  const w = bb.max.x - bb.min.x, d = bb.max.z - bb.min.z, cx = (bb.max.x + bb.min.x) / 2, cz = (bb.max.z + bb.min.z) / 2, H = FLOOR_H;
  const nw = Math.max(2, Math.floor(w / 2.4)), ns = Math.max(1, Math.floor(d / 2.6));
  for (let f = 0; f < n; f++) {
    const y = f * H;
    mesh(box(w, H - 0.3, d), col, cx, y + (H - 0.3) / 2, cz, grp);
    mesh(box(w + 0.5, 0.3, d + 0.5), white, cx, y + H - 0.15, cz, grp);
    for (let i = 0; i < nw; i++) {
      const x = cx - w / 2 + (i + 0.5) * w / nw;
      if (!(f === 0 && Math.abs(x - cx) < w / nw * 0.6)) mesh(box(1.2, 1.25, 0.1), glass, x, y + 1.45, cz + d / 2 + 0.03, grp);
      mesh(box(1.2, 1.25, 0.1), glass, x, y + 1.45, cz - d / 2 - 0.03, grp);
    }
    for (let i = 0; i < ns; i++) { const z = cz - d / 2 + (i + 0.5) * d / ns; for (const sx of [-1, 1]) mesh(box(0.1, 1.25, 1.2), glass, cx + sx * (w / 2 + 0.03), y + 1.45, z, grp); }
    // tungi chiroqlar chizig'i
    mesh(box(w + 0.52, 0.06, 0.06), glow, cx, y + H - 0.32, cz + d / 2 + 0.26, grp);
  }
  // pastki qavat eshigi va soyabon
  if (style !== 'dome') {
    const dz = cz + d / 2;
    mesh(box(1.7, 2.4, 0.3), dark, cx, 1.2, dz + 0.1, grp); mesh(box(0.9, 0.9, 0.06), glow, cx, 1.6, dz + 0.28, grp);
    mesh(box(3, 0.18, 1.4), white, cx, 2.7, dz + 0.7, grp);
  }
  // tepadagi balkon panjarasi
  const ty = n * H + 0.02;
  for (const [x, z, ww, dd] of [[cx, cz + d / 2 + 0.2, w + 0.5, 0.08], [cx, cz - d / 2 - 0.2, w + 0.5, 0.08], [cx - w / 2 - 0.2, cz, 0.08, d + 0.5], [cx + w / 2 + 0.2, cz, 0.08, d + 0.5]]) mesh(box(ww, 0.08, dd), white, x, ty + 0.9, z, grp);
}

// shahar avtobusi
export function busModel() {
  const v = new THREE.Group(), paint = mat('#e8a060', { r: 0.35, m: 0.4 }), white = mat('#efe6da', { r: 0.4 }), glass = mat('#1d2f55', { r: 0.1, m: 0.6, op: 0.85 }), black = mat('#241815', { r: 0.9 }), metal = mat('#c9c2b8', { r: 0.4, m: 0.6 });
  mesh(box(2.7, 2.5, 9), paint, 0, 1.75, 0, v);
  mesh(box(2.75, 0.5, 9.05), white, 0, 0.75, 0, v);
  mesh(box(2.6, 0.12, 8.6), white, 0, 3.05, 0, v);
  for (const sx of [-1, 1]) for (let i = 0; i < 5; i++) mesh(box(0.05, 0.9, 1.4), glass, sx * 1.38, 2.2, -3.4 + i * 1.6, v);
  mesh(box(2.4, 1.1, 0.05), glass, 0, 2.2, 4.52, v); mesh(box(2.2, 0.8, 0.05), glass, 0, 2.3, -4.52, v);
  mesh(box(1.6, 0.35, 0.06), mat('#fff3c4', { e: '#ffd27a', ei: 1.1 }), 0, 2.95, 4.55, v);
  mesh(box(0.05, 1.9, 1.2), mat('#3a2a24'), 1.39, 1.55, 3.2, v);
  for (const [x, z] of [[-1.3, 3], [1.3, 3], [-1.3, -3], [1.3, -3]]) { const w = mesh(cyl(0.55, 0.55, 0.4, 14), black, x, 0.55, z, v); w.rotation.z = Math.PI / 2; mesh(cyl(0.25, 0.25, 0.42, 10), metal, x, 0.55, z, v).rotation.z = Math.PI / 2; }
  for (const x of [-0.9, 0.9]) mesh(box(0.4, 0.18, 0.05), mat('#fff3c4', { e: '#ffd27a' }), x, 1.0, 4.53, v);
  const sp = makeLabel('🚌 Mars avtobusi', { size: 38, scale: 0.015, border: '#e8a060' }); sp.position.set(0, 4.1, 0); v.add(sp);
  v.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return v;
}

// ---------------------------------------------------------------- uy hayvonlari va dron
export function pet(kind) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const legs = [];
  if (kind === 'robocat') {
    const fur = mat('#8a8f99', { r: 0.85 }), cream = mat('#e8e2d8', { r: 0.85 }), darkM = mat('#3a2a24'), tag = mat('#f0c46b', { e: '#c98a2e', ei: 0.6, m: 0.6 });
    mesh(cap(0.18, 0.4), fur, 0, 0.42, 0, body).rotation.x = Math.PI / 2;
    const head = new THREE.Group(); head.position.set(0, 0.6, 0.34); body.add(head);
    mesh(sph(0.17, 14, 10), fur, 0, 0, 0, head);
    mesh(box(0.12, 0.1, 0.14), cream, 0, -0.04, 0.15, head);
    mesh(sph(0.03, 8, 6), darkM, 0, -0.01, 0.24, head);
    for (const sx of [-1, 1]) { mesh(sph(0.028, 8, 6), darkM, sx * 0.07, 0.05, 0.14, head); const ear = mesh(cone(0.06, 0.16, 4), fur, sx * 0.11, 0.16, -0.02, head); ear.rotation.y = Math.PI / 4; }
    mesh(sph(0.035, 8, 6), tag, 0, -0.16, 0.17, head);
    for (const [x, z] of [[-0.1, 0.2], [0.1, 0.2], [-0.1, -0.2], [0.1, -0.2]]) { const l = new THREE.Group(); l.position.set(x, 0.3, z); mesh(cyl(0.04, 0.038, 0.28, 8), fur, 0, -0.14, 0, l); mesh(sph(0.05, 8, 6), cream, 0, -0.28, 0.02, l); body.add(l); legs.push(l); }
    const tail = new THREE.Group(); tail.position.set(0, 0.48, -0.34); body.add(tail);
    mesh(cyl(0.03, 0.02, 0.42, 6), fur, 0, 0.16, -0.05, tail).rotation.x = -0.9;
    g.userData = { legs, tail, head, body, kind };
  } else {
    const fur = mat('#d9773f', { r: 0.85 }), cream = mat('#f3dcc0', { r: 0.85 }), darkM = mat('#3a2a24'), tag = mat('#f0c46b', { e: '#c98a2e', ei: 0.6, m: 0.6 });
    mesh(cap(0.2, 0.4), fur, 0, 0.45, 0, body).rotation.x = Math.PI / 2;
    mesh(cap(0.15, 0.3), cream, 0, 0.38, 0.02, body).rotation.x = Math.PI / 2;
    const head = new THREE.Group(); head.position.set(0, 0.68, 0.34); body.add(head);
    mesh(sph(0.18, 14, 10), fur, 0, 0, 0, head);
    mesh(box(0.14, 0.11, 0.16), cream, 0, -0.05, 0.16, head);
    mesh(sph(0.035, 8, 6), darkM, 0, -0.01, 0.25, head);
    for (const sx of [-1, 1]) { mesh(sph(0.03, 8, 6), darkM, sx * 0.08, 0.05, 0.15, head); const ear = mesh(box(0.08, 0.16, 0.04), mat('#a8552a', { r: 0.85 }), sx * 0.13, 0.1, -0.02, head); ear.rotation.z = sx * 0.5; }
    mesh(tor(0.14, 0.025), mat('#c0443a'), 0, -0.14, 0.05, head).rotation.x = Math.PI / 2;
    mesh(sph(0.035, 8, 6), tag, 0, -0.18, 0.18, head);
    for (const [x, z] of [[-0.11, 0.2], [0.11, 0.2], [-0.11, -0.2], [0.11, -0.2]]) { const l = new THREE.Group(); l.position.set(x, 0.32, z); mesh(cyl(0.05, 0.045, 0.3, 8), fur, 0, -0.15, 0, l); mesh(sph(0.055, 8, 6), cream, 0, -0.3, 0.02, l); body.add(l); legs.push(l); }
    const tail = new THREE.Group(); tail.position.set(0, 0.55, -0.36); body.add(tail);
    mesh(cyl(0.04, 0.02, 0.3, 6), fur, 0, 0.12, -0.06, tail).rotation.x = -0.6;
    g.userData = { legs, tail, head, body, kind };
  }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  const w = new THREE.Group(); w.add(g); w.userData = g.userData; g.scale.setScalar(1.45); return w;
}
export function animatePet(g, speed, t) {
  const u = g.userData; if (!u?.legs) return;
  const m = Math.min(1, speed / 3), ph = t * (8 + speed * 2);
  u.legs.forEach((l, i) => { l.rotation.x = Math.sin(ph + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.7 * m; });
  u.body.position.y = Math.abs(Math.sin(ph)) * 0.04 * m;
  u.tail.rotation.y = Math.sin(t * (u.kind === 'robocat' ? 3 : 12)) * (u.kind === 'robocat' ? 0.4 : 0.6);
  u.head.rotation.y = m < 0.1 ? Math.sin(t * 0.7) * 0.4 : 0;
}
export function drone() {
  const g = new THREE.Group(), white = mat('#efe6da', { r: 0.4, m: 0.3 }), darkM = mat('#2b2b33', { r: 0.4, m: 0.5 }), copper = mat('#e8a060', { r: 0.4, m: 0.4 });
  mesh(box(0.5, 0.16, 0.5), white, 0, 0, 0, g); mesh(box(0.34, 0.08, 0.34), copper, 0, 0.11, 0, g);
  mesh(sph(0.09, 10, 8), darkM, 0, -0.12, 0.16, g); mesh(sph(0.04, 8, 6), mat('#5fe3ff', { e: '#1fb5e0', ei: 1.4 }), 0, -0.13, 0.24, g);
  const rotors = [];
  for (const [x, z] of [[0.42, 0.42], [-0.42, 0.42], [0.42, -0.42], [-0.42, -0.42]]) {
    const a = mesh(box(0.06, 0.05, 0.62), darkM, x / 2, 0, z / 2, g); a.rotation.y = Math.atan2(x, z);
    mesh(cyl(0.06, 0.06, 0.1, 8), darkM, x, 0.04, z, g);
    const r = new THREE.Group(); r.position.set(x, 0.11, z); mesh(box(0.5, 0.012, 0.06), mat('#d8d8de', { op: 0.75 }), 0, 0, 0, r); mesh(box(0.06, 0.012, 0.5), mat('#d8d8de', { op: 0.75 }), 0, 0, 0, r); g.add(r); rotors.push(r);
    mesh(sph(0.03, 6, 4), mat(z > 0 ? '#7dff9a' : '#ff5a4a', { e: z > 0 ? '#3adf6a' : '#ff2a1a', ei: 1.5 }), x, -0.03, z, g);
  }
  g.userData.rotors = rotors; return g;
}
// ---------------------------------------------------------------- Mars saroyi (faqat o'yin egasi uchun)
// ---------------------------------------------------------------- erkin qurilish qismlari (asos y=0, markazda)
export const PIECE_H = { wall: 3, floor: 0.2, ceiling: 0.15, door: 3, window: 3, roof: 1.8, stairs: 3, column: 3, balcony: 1.1, garage: 3.4, yardwall: 1.3 };
export function piece(kind, color = '#e8a060') {
  const p = new THREE.Group(); p.userData.piece = kind;
  const col = mat(color, { r: 0.55, m: 0.12 }), white = mat('#efe6da', { r: 0.6 }), glass = mat('#7fc8dc', { r: 0.08, m: 0.6, op: 0.7 }), dark = mat('#3a2a24'), roofM = mat('#6e3a26', { r: 0.7 });
  switch (kind) {
    case 'wall': mesh(box(4, 3, 0.25), col, 0, 1.5, 0, p); mesh(box(4.05, 0.12, 0.3), white, 0, 3, 0, p); break;
    case 'floor': mesh(box(4, 0.2, 4), white, 0, 0.1, 0, p); break;
    case 'ceiling': mesh(box(4, 0.15, 4), white, 0, 0.075, 0, p); break;
    case 'door': mesh(box(1.1, 3, 0.25), col, -1.45, 1.5, 0, p); mesh(box(1.1, 3, 0.25), col, 1.45, 1.5, 0, p); mesh(box(1.8, 0.6, 0.25), col, 0, 2.7, 0, p); mesh(box(1.7, 2.35, 0.12), dark, 0, 1.2, 0, p); mesh(sph(0.07, 6, 4), mat('#f0c46b', { m: 0.8 }), 0.6, 1.2, 0.1, p); break;
    case 'window': mesh(box(4, 1, 0.25), col, 0, 0.5, 0, p); mesh(box(4, 0.7, 0.25), col, 0, 2.65, 0, p); mesh(box(0.6, 1.3, 0.25), col, -1.7, 1.65, 0, p); mesh(box(0.6, 1.3, 0.25), col, 1.7, 1.65, 0, p); mesh(box(2.8, 1.3, 0.08), glass, 0, 1.65, 0, p); mesh(box(0.08, 1.3, 0.12), white, 0, 1.65, 0, p); break;
    case 'roof': for (const sx of [-1, 1]) { const r = mesh(box(2.5, 0.2, 4.2), roofM, sx * 1.05, 0.9, 0, p); r.rotation.z = -sx * 0.62; } mesh(box(0.25, 0.25, 4.3), roofM, 0, 1.75, 0, p); break;
    case 'stairs': for (let i = 0; i < 6; i++) mesh(box(1.6, 0.5 * (i + 1), 0.66), white, 0, 0.25 * (i + 1), 1.67 - i * 0.66, p); break;
    case 'column': mesh(cyl(0.28, 0.32, 3, 12), white, 0, 1.5, 0, p); mesh(box(0.8, 0.2, 0.8), col, 0, 2.95, 0, p); mesh(box(0.8, 0.2, 0.8), col, 0, 0.1, 0, p); break;
    case 'balcony': mesh(box(4, 0.2, 2), white, 0, 0.1, 0, p); for (let i = 0; i < 9; i++) mesh(box(0.07, 0.9, 0.07), white, -1.9 + i * 0.475, 0.65, 0.95, p); mesh(box(4, 0.1, 0.12), col, 0, 1.1, 0.95, p); for (const sx of [-1, 1]) mesh(box(0.1, 0.1, 2), col, sx * 1.95, 1.1, 0, p); break;
    case 'garage': mesh(box(6, 3.2, 6), col, 0, 1.6, 0, p); mesh(box(6.3, 0.25, 6.3), white, 0, 3.3, 0, p); mesh(box(4, 2.4, 0.1), white, 0, 1.25, 3.02, p); for (let i = 0; i < 5; i++) mesh(box(4, 0.05, 0.12), mat('#c9c2b8'), 0, 0.3 + i * 0.48, 3.06, p); break;
    case 'yardwall': mesh(box(4, 1.2, 0.3), mat('#d8b99a', { r: 0.9 }), 0, 0.6, 0, p); mesh(box(4.1, 0.12, 0.4), white, 0, 1.24, 0, p); break;
    default: mesh(box(1, 1, 1), col, 0, 0.5, 0, p);
  }
  p.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return p;
}
export function sportsCar(color = '#c0443a') {
  const v = new THREE.Group(), black = mat('#241815', { r: 0.9 }), metal = mat('#c9c2b8', { r: 0.4, m: 0.6 });
  mesh(box(2.1, 0.55, 4.4), mat(color, { r: 0.25, m: 0.6 }), 0, 0.6, 0, v);
  mesh(box(1.7, 0.5, 2), mat('#1d2f55', { r: 0.1, m: 0.6, op: 0.85 }), 0, 1.1, -0.3, v);
  mesh(box(2.0, 0.08, 0.5), black, 0, 1.0, -2.1, v);
  for (const [x, z] of [[-1.05, 1.4], [1.05, 1.4], [-1.05, -1.4], [1.05, -1.4]]) { const w = mesh(cyl(0.38, 0.38, 0.3, 14), black, x, 0.38, z, v); w.rotation.z = Math.PI / 2; mesh(cyl(0.18, 0.18, 0.32, 8), metal, x, 0.38, z, v).rotation.z = Math.PI / 2; }
  for (const x of [-0.7, 0.7]) mesh(box(0.4, 0.15, 0.05), mat('#fff3c4', { e: '#ffd27a' }), x, 0.7, 2.21, v);
  return v;
}
export function tree(scale = 1, kind = 0) {
  const t = new THREE.Group();
  mesh(cyl(0.16, 0.24, 2.4, 7), mat('#7a5230'), 0, 1.2, 0, t);
  const leaf = mat(['#6fc24a', '#8fe050', '#57b04a'][kind % 3]);
  mesh(sph(1.9, 10, 8), leaf, 0, 3.2, 0, t);
  mesh(sph(1.15, 9, 7), leaf, 0.75, 4.35, 0.2, t);
  mesh(sph(0.5, 8, 6), leaf, -0.35, 0.95, 0.35, t);
  t.scale.setScalar(scale);
  return t;
}
export const EXT_POS = [[-9.5, 7], [9.5, 7], [-9.5, -7], [9.5, -7], [-5, 10.5], [5, 10.5]];
export function exterior(kind) {
  const e = new THREE.Group();
  const white = mat('#efe6da'), green = mat('#5c9a5a', { r: 0.8, flat: true }), dark = mat('#3a2a24'), glow = mat('#fff0c8', { e: '#ffc777', ei: 1.2 });
  switch (kind) {
    case 'lawn': mesh(box(4, 0.08, 4), mat('#6fae5f', { r: 1 }), 0, 0.04, 0, e); for (let i = 0; i < 14; i++) mesh(cone(0.06, 0.3, 4), green, -1.7 + (i * 1.37) % 3.4, 0.2, -1.6 + (i * 0.91) % 3.2, e); break;
    case 'tree': { const t = tree(0.9, 1); e.add(t); } break;
    case 'flowers': mesh(box(2.4, 0.3, 1), mat('#8a5a3c'), 0, 0.15, 0, e); for (let i = 0; i < 8; i++) { mesh(cyl(0.025, 0.025, 0.5, 4), green, -1 + i * 0.28, 0.5, (i % 2 ? 0.2 : -0.2), e); mesh(sph(0.13, 7, 5), mat(['#ff7a9a', '#f0c46b', '#ffffff', '#c06bd1'][i % 4], { e: '#401020', ei: 0.1 }), -1 + i * 0.28, 0.78, (i % 2 ? 0.2 : -0.2), e); } break;
    case 'pool': mesh(box(5.4, 0.4, 3.6), white, 0, 0.2, 0, e); mesh(box(4.8, 0.06, 3), mat('#4fb8d8', { e: '#1a6d8a', ei: 0.45, r: 0.05, m: 0.3 }), 0, 0.38, 0, e); mesh(box(0.1, 1.2, 0.1), mat('#c9c2b8', { m: 0.7 }), 2.3, 0.8, 1.2, e); mesh(box(0.1, 1.2, 0.1), mat('#c9c2b8', { m: 0.7 }), 2.3, 0.8, 0.7, e); break;
    case 'fountain': mesh(cyl(1.8, 2, 0.6, 18), white, 0, 0.3, 0, e); mesh(cyl(1.55, 1.55, 0.08, 18), mat('#4fb8d8', { e: '#1a6d8a', ei: 0.5 }), 0, 0.6, 0, e); mesh(cyl(0.25, 0.35, 1.6, 10), white, 0, 1.2, 0, e); mesh(cyl(0.8, 0.5, 0.25, 14), white, 0, 2.0, 0, e); mesh(sph(0.35, 10, 8), mat('#bfe8f8', { op: 0.6, e: '#5fb8d8', ei: 0.6 }), 0, 2.4, 0, e); break;
    case 'garage': mesh(box(4.4, 3, 5.2), white, 0, 1.5, 0, e); mesh(box(4.7, 0.25, 5.5), mat('#3a2a24'), 0, 3.1, 0, e); mesh(box(3.4, 2.3, 0.08), mat('#8a8f99', { m: 0.5, r: 0.4 }), 0, 1.2, 2.62, e); for (let i = 0; i < 5; i++) mesh(box(3.4, 0.04, 0.1), dark, 0, 0.3 + i * 0.45, 2.67, e); break;
    case 'bench': mesh(box(1.8, 0.1, 0.5), mat('#8a5a3c'), 0, 0.5, 0, e); mesh(box(1.8, 0.45, 0.08), mat('#8a5a3c'), 0, 0.8, -0.22, e); for (const x of [-0.75, 0.75]) mesh(box(0.08, 0.5, 0.45), dark, x, 0.25, 0, e); break;
    case 'playground': mesh(box(4, 0.06, 4), mat('#d8b07a', { r: 1 }), 0, 0.03, 0, e); for (const x of [-1.2, 1.2]) for (const z of [-0.5, 0.5]) mesh(cyl(0.06, 0.06, 2.2, 6), mat('#c0443a'), x, 1.1, z, e); mesh(cyl(0.06, 0.06, 2.6, 6), mat('#c0443a'), 0, 2.2, 0, e).rotation.z = Math.PI / 2; for (const x of [-0.5, 0.5]) { mesh(box(0.5, 0.06, 0.3), mat('#f0c46b'), x, 0.6, 0, e); mesh(cyl(0.01, 0.01, 1.55, 3), dark, x - 0.2, 1.4, 0, e); mesh(cyl(0.01, 0.01, 1.55, 3), dark, x + 0.2, 1.4, 0, e); } { const sl = mesh(box(0.7, 0.06, 2.4), mat('#5d7dbb'), 1.3, 0.75, 1.3, e); sl.rotation.x = 0.6; } mesh(box(0.8, 1.5, 0.8), mat('#f0c46b'), 1.3, 0.75, 0.2, e); break;
    case 'bbq': mesh(box(2.2, 0.9, 0.8), mat('#8a5a3c'), 0, 0.45, 0, e); mesh(box(0.9, 0.3, 0.6), dark, -0.4, 1.05, 0, e); for (let i = 0; i < 4; i++) mesh(box(0.8, 0.03, 0.03), mat('#c9c2b8', { m: 0.8 }), -0.4, 1.22, -0.22 + i * 0.15, e); mesh(sph(0.12, 6, 4), mat('#ff7a2a', { e: '#ff4a0a', ei: 1.4 }), -0.4, 1.15, 0, e); mesh(cyl(0.9, 0.9, 0.06, 16), white, 1.6, 0.8, 1.2, e); mesh(cyl(0.06, 0.06, 0.8, 6), dark, 1.6, 0.4, 1.2, e); mesh(cyl(0.04, 0.04, 2.4, 6), white, 1.6, 1.2, 1.2, e); mesh(cone(1.3, 0.6, 10), mat('#c0443a'), 1.6, 2.5, 1.2, e); break;
    case 'garden': mesh(box(3, 0.6, 2), mat('#8a5a3c'), 0, 0.3, 0, e); for (let i = 0; i < 5; i++) mesh(sph(0.45, 7, 5), green, -1.1 + i * 0.55, 0.85 + (i % 2) * 0.15, (i % 2 ? 0.35 : -0.35), e); break;
    case 'solar': mesh(cyl(0.1, 0.1, 1.4, 6), white, 0, 0.7, 0, e); { const p = mesh(box(2.6, 0.08, 1.6), mat('#2b3f6b', { m: 0.6, r: 0.25 }), 0, 1.45, 0, e); p.rotation.x = -0.6; } break;
    case 'streetlamp': mesh(cyl(0.08, 0.12, 3.6, 8), dark, 0, 1.8, 0, e); mesh(sph(0.35, 12, 8), glow, 0, 3.75, 0, e); break;
    case 'flag': mesh(cyl(0.05, 0.05, 4, 6), white, 0, 2, 0, e); mesh(box(1.6, 0.9, 0.04), mat('#e8a060', { side: THREE.DoubleSide }), 0.82, 3.5, 0, e); mesh(sph(0.15, 8, 6), white, 0.8, 3.5, 0.04, e); break;
    case 'antenna': mesh(cyl(0.1, 0.1, 1.6, 6), white, 0, 0.8, 0, e); { const d = mesh(sph(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2.6), white, 0, 1.8, 0.2, e); d.rotation.x = 2.2; } mesh(sph(0.1, 6, 4), mat('#ff6b4a', { e: '#ff3a1a' }), 0, 2.1, 0.9, e); break;
    case 'fence': for (let i = -2; i <= 2; i++) mesh(box(0.15, 1, 0.15), white, i * 0.8, 0.5, 0, e); mesh(box(3.4, 0.12, 0.1), white, 0, 0.8, 0, e); mesh(box(3.4, 0.12, 0.1), white, 0, 0.4, 0, e); break;
    case 'greenhouse': mesh(sph(1.8, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat('#bfe8d8', { op: 0.45, r: 0.1 }), 0, 0, 0, e); for (let i = 0; i < 6; i++) mesh(sph(0.35, 6, 5), green, Math.cos(i) * 0.9, 0.35, Math.sin(i) * 0.9, e); mesh(cyl(0.2, 0.25, 1.4, 6), mat('#8a5a3c'), 0, 0.7, 0, e); mesh(sph(0.6, 8, 6), green, 0, 1.4, 0, e); break;
    case 'shop': { // o'yinchi do'koni: kiosk, soyabon, peshtaxta, vitrina javoni
      const wood = mat('#8a5a3c', { r: 0.8 }), red = mat('#c0443a', { r: 0.6 }), cream = mat('#efe6da', { r: 0.7 });
      mesh(box(4.2, 0.2, 3.2), mat('#6b4a32'), 0, 0.1, 0, e);
      mesh(box(4, 2.6, 0.2), wood, 0, 1.5, -1.4, e); for (const sx of [-1, 1]) mesh(box(0.2, 2.6, 2.8), wood, sx * 1.9, 1.5, 0, e);
      mesh(box(4, 1, 0.9), cream, 0, 0.7, 0.9, e); mesh(box(4.2, 0.12, 1.1), wood, 0, 1.26, 0.9, e);
      mesh(box(3.6, 0.08, 0.7), wood, 0, 1.9, -1.0, e); mesh(box(3.6, 0.08, 0.7), wood, 0, 2.5, -1.0, e);
      for (let i = 0; i < 6; i++) { const aw = mesh(box(0.72, 0.08, 1.9), i % 2 ? cream : red, -1.8 + i * 0.72, 3.0, 0.75, e); aw.rotation.x = 0.28; }
      mesh(box(4.4, 0.25, 0.2), red, 0, 2.75, 1.65, e);
      mesh(box(2.6, 0.7, 0.1), mat('#f0c46b', { e: '#c98a2e', ei: 0.35 }), 0, 3.55, -1.3, e);
      mesh(sph(0.16, 8, 6), glow, -1.5, 2.6, 1.5, e); mesh(sph(0.16, 8, 6), glow, 1.5, 2.6, 1.5, e);
    } break;
    case 'statue': mesh(box(1.4, 1, 1.4), white, 0, 0.5, 0, e); { const a = avatar({ suit: '#d9b26a', visor: '#c98a2e' }); a.scale.setScalar(0.9); a.position.y = 1; a.traverse(o => { if (o.isMesh) o.material = mat('#d9b26a', { m: 0.7, r: 0.3 }); }); e.add(a); } break;
  }
  return e;
}

// ---------------------------------------------------------------- mebel (ichki xona)
export function furniture(kind) {
  const f = new THREE.Group();
  const wood = mat('#8a5a3c', { r: 0.7 }), cream = mat('#efe6da'), copper = mat('#e8a060', { r: 0.5, m: 0.3 }), dark = mat('#3a2a24'), glow = mat('#fff0c8', { e: '#ffc777', ei: 1 }), green = mat('#5c9a5a', { flat: true });
  switch (kind) {
    case 'wardrobe': mesh(box(1.6, 2.2, 0.7), wood, 0, 1.1, -0.4, f); mesh(box(0.02, 2.0, 0.02), dark, 0, 1.1, -0.04, f); for (const x of [-0.12, 0.12]) mesh(box(0.04, 0.3, 0.05), copper, x, 1.2, -0.02, f); break;
    case 'dresser': mesh(box(1.4, 0.95, 0.6), wood, 0, 0.48, -0.5, f); for (let i = 0; i < 3; i++) { mesh(box(1.3, 0.02, 0.02), dark, 0, 0.3 + i * 0.28, -0.19, f); mesh(box(0.2, 0.04, 0.05), copper, 0, 0.2 + i * 0.28, -0.18, f); } mesh(cyl(0.12, 0.16, 0.3, 10), cream, 0.45, 1.1, -0.5, f); break;
    case 'stove': mesh(box(1, 0.95, 0.8), cream, 0, 0.48, -0.4, f); mesh(box(1, 0.04, 0.8), dark, 0, 0.97, -0.4, f); for (const [x, z] of [[-0.25, -0.2], [0.25, -0.2], [-0.25, -0.6], [0.25, -0.6]]) mesh(cyl(0.13, 0.13, 0.03, 12), mat('#3a6ad8', { e: '#2050ff', ei: 0.8 }), x, 1.0, z, f); mesh(box(0.8, 0.5, 0.02), mat('#2b2b33', { r: 0.2, m: 0.5 }), 0, 0.45, 0.01, f); break;
    case 'kcabinet': mesh(box(1.9, 0.9, 0.7), cream, 0, 0.45, -0.45, f); mesh(box(1.95, 0.06, 0.75), mat('#3a2a24', { r: 0.4 }), 0, 0.93, -0.45, f); mesh(box(1.9, 0.8, 0.4), cream, 0, 2.0, -0.65, f); for (let i = 0; i < 3; i++) { mesh(box(0.02, 0.8, 0.02), dark, -0.63 + i * 0.63, 0.45, -0.09, f); } mesh(cyl(0.2, 0.2, 0.05, 12), mat('#c9c2b8', { m: 0.8 }), 0.4, 0.97, -0.45, f); break;
    case 'dining': mesh(box(1.6, 0.07, 1), wood, 0, 0.78, 0, f); for (const [x, z] of [[-0.7, -0.4], [0.7, -0.4], [-0.7, 0.4], [0.7, 0.4]]) mesh(box(0.06, 0.75, 0.06), dark, x, 0.38, z, f); for (const [x, z, r] of [[-0.45, -0.75, 0], [0.45, -0.75, 0], [-0.45, 0.75, Math.PI], [0.45, 0.75, Math.PI]]) { const c = new THREE.Group(); c.position.set(x, 0, z); c.rotation.y = r; mesh(box(0.42, 0.06, 0.42), copper, 0, 0.46, 0, c); mesh(box(0.42, 0.45, 0.05), copper, 0, 0.7, -0.19, c); f.add(c); } mesh(cyl(0.12, 0.09, 0.2, 10), cream, 0, 0.92, 0, f); break;
    case 'bath': mesh(box(1.8, 0.6, 0.9), cream, 0, 0.3, 0, f); mesh(box(1.6, 0.06, 0.7), mat('#9ad7e8', { op: 0.8, e: '#4fb8d8', ei: 0.3 }), 0, 0.55, 0, f); mesh(cyl(0.03, 0.03, 0.35, 6), mat('#c9c2b8', { m: 0.8 }), -0.8, 0.75, 0, f); break;
    case 'shower': mesh(box(1.1, 0.12, 1.1), cream, 0, 0.06, 0, f); mesh(box(1.1, 2.2, 0.04), mat('#bfe8f8', { op: 0.35, r: 0.05 }), 0, 1.15, 0.53, f); mesh(box(0.04, 2.2, 1.1), mat('#bfe8f8', { op: 0.35, r: 0.05 }), 0.53, 1.15, 0, f); mesh(cyl(0.03, 0.03, 2.2, 6), mat('#c9c2b8', { m: 0.8 }), -0.45, 1.1, -0.45, f); mesh(cyl(0.15, 0.15, 0.04, 12), mat('#c9c2b8', { m: 0.8 }), -0.3, 2.15, -0.3, f); break;
    case 'sink': mesh(box(0.9, 0.85, 0.55), wood, 0, 0.43, -0.5, f); mesh(box(0.8, 0.12, 0.5), cream, 0, 0.9, -0.5, f); mesh(cyl(0.025, 0.025, 0.3, 6), mat('#c9c2b8', { m: 0.8 }), 0, 1.05, -0.68, f); break;
    case 'mirror': mesh(box(0.9, 1.4, 0.06), copper, 0, 1.4, -0.6, f); mesh(box(0.78, 1.28, 0.02), mat('#cfe8f0', { r: 0.02, m: 0.95 }), 0, 1.4, -0.56, f); mesh(box(0.06, 0.7, 0.06), dark, 0, 0.35, -0.6, f); break;
    case 'vase': mesh(cyl(0.2, 0.14, 0.6, 12), mat('#5d7dbb', { r: 0.3 }), 0, 0.3, 0, f); for (let i = 0; i < 4; i++) mesh(sph(0.1, 7, 5), mat(['#ff7a9a', '#f0c46b'][i % 2]), Math.cos(i * 1.6) * 0.12, 0.75 + i * 0.03, Math.sin(i * 1.6) * 0.12, f); break;
    case 'clock': mesh(box(0.08, 1.9, 0.08), wood, 0, 0.95, -0.6, f); mesh(cyl(0.4, 0.4, 0.08, 20), wood, 0, 1.6, -0.55, f).rotation.x = Math.PI / 2; mesh(cyl(0.33, 0.33, 0.02, 20), cream, 0, 1.6, -0.5, f).rotation.x = Math.PI / 2; mesh(box(0.03, 0.25, 0.02), dark, 0, 1.68, -0.48, f); mesh(box(0.18, 0.03, 0.02), dark, 0.07, 1.6, -0.48, f); break;
    case 'rocket': mesh(cyl(0.3, 0.3, 1.4, 14), cream, 0, 1.0, 0, f); mesh(cone(0.3, 0.6, 14), mat('#c0443a'), 0, 2.0, 0, f); for (let i = 0; i < 3; i++) { const fin = mesh(box(0.05, 0.5, 0.4), mat('#c0443a'), Math.cos(i * 2.1) * 0.3, 0.45, Math.sin(i * 2.1) * 0.3, f); fin.rotation.y = -i * 2.1; } mesh(cyl(0.1, 0.1, 0.06, 10), mat('#4fb8d8', { e: '#2a7fa8', ei: 0.6 }), 0, 1.3, 0.29, f).rotation.x = Math.PI / 2; mesh(cyl(0.45, 0.5, 0.15, 14), dark, 0, 0.08, 0, f); break;
    case 'globe': mesh(cyl(0.3, 0.4, 0.12, 14), wood, 0, 0.06, 0, f); mesh(cyl(0.04, 0.04, 0.6, 6), copper, 0, 0.4, 0, f); { const g2 = mesh(sph(0.45, 18, 12), mat('#c1532f', { r: 0.8 }), 0, 1.05, 0, f); g2.userData = {}; } mesh(tor(0.5, 0.025), copper, 0, 1.05, 0, f).rotation.y = Math.PI / 2; f.userData.spin = true; break;
    case 'meteor': mesh(cyl(0.45, 0.55, 0.5, 8), dark, 0, 0.25, 0, f); mesh(G.ico(0.5), mat('#5a4a44', { flat: true, r: 0.9 }), 0, 0.95, 0, f); mesh(G.ico(0.2), mat('#5fe3ff', { e: '#22c5e5', ei: 1.4, flat: true }), 0.25, 1.15, 0.25, f); break;
    case 'arcade': mesh(box(0.9, 1.8, 0.8), mat('#2b3f6b'), 0, 0.9, -0.3, f); mesh(box(0.7, 0.55, 0.04), mat('#5fe3ff', { e: '#22c5e5', ei: 1 }), 0, 1.35, 0.11, f).rotation.x = -0.15; mesh(box(0.9, 0.12, 0.5), mat('#c0443a'), 0, 0.95, 0.15, f); mesh(sph(0.06, 8, 6), mat('#f0c46b', { e: '#c08000', ei: 0.6 }), -0.2, 1.03, 0.2, f); mesh(sph(0.06, 8, 6), mat('#6cc58a'), 0.15, 1.03, 0.2, f); mesh(box(0.9, 0.2, 0.8), mat('#f0c46b', { e: '#c08000', ei: 0.3 }), 0, 1.9, -0.3, f); break;
    case 'bed': mesh(box(1.6, 0.4, 1.9), wood, 0, 0.25, 0, f); mesh(box(1.5, 0.22, 1.8), cream, 0, 0.55, 0, f); mesh(box(1.5, 0.12, 1.1), copper, 0, 0.7, 0.35, f); mesh(box(0.6, 0.18, 0.4), cream, -0.35, 0.73, -0.65, f); mesh(box(0.6, 0.18, 0.4), cream, 0.35, 0.73, -0.65, f); mesh(box(1.6, 0.9, 0.12), wood, 0, 0.7, -0.95, f); break;
    case 'sofa': mesh(box(1.8, 0.45, 0.85), copper, 0, 0.3, 0, f); mesh(box(1.8, 0.6, 0.22), copper, 0, 0.75, -0.35, f); mesh(box(0.22, 0.45, 0.85), copper, -0.9, 0.55, 0, f); mesh(box(0.22, 0.45, 0.85), copper, 0.9, 0.55, 0, f); break;
    case 'table': mesh(cyl(0.75, 0.75, 0.08, 20), wood, 0, 0.78, 0, f); mesh(cyl(0.08, 0.12, 0.75, 8), dark, 0, 0.38, 0, f); mesh(cyl(0.4, 0.4, 0.05, 14), dark, 0, 0.03, 0, f); break;
    case 'chair': mesh(box(0.6, 0.08, 0.6), wood, 0, 0.5, 0, f); mesh(box(0.6, 0.6, 0.08), wood, 0, 0.82, -0.26, f); for (const [x, z] of [[-.25, -.25], [.25, -.25], [-.25, .25], [.25, .25]]) mesh(box(0.06, 0.5, 0.06), dark, x, 0.25, z, f); break;
    case 'lamp': mesh(cyl(0.25, 0.3, 0.06, 12), dark, 0, 0.03, 0, f); mesh(cyl(0.03, 0.03, 1.5, 6), dark, 0, 0.78, 0, f); mesh(cyl(0.2, 0.32, 0.4, 14), glow, 0, 1.6, 0, f); break;
    case 'plant': mesh(cyl(0.3, 0.22, 0.45, 10), copper, 0, 0.22, 0, f); for (let i = 0; i < 5; i++) mesh(sph(0.28, 6, 5), green, Math.cos(i * 1.3) * 0.18, 0.65 + i * 0.12, Math.sin(i * 1.3) * 0.18, f); break;
    case 'tv': mesh(box(1.6, 0.5, 0.5), wood, 0, 0.25, 0, f); mesh(box(1.5, 0.9, 0.06), dark, 0, 1.05, -0.05, f); mesh(box(1.38, 0.78, 0.02), mat('#4fb8d8', { e: '#2a7fa8', ei: 0.7 }), 0, 1.05, -0.01, f); break;
    case 'rug': mesh(cyl(0.95, 0.95, 0.03, 24), mat('#c0443a', { r: 0.95 }), 0, 0.015, 0, f); mesh(tor(0.7, 0.04), mat('#f0c46b'), 0, 0.035, 0, f).rotation.x = Math.PI / 2; break;
    case 'shelf': mesh(box(1.4, 1.8, 0.4), wood, 0, 0.9, -0.5, f); for (let y = 0.4; y < 1.8; y += 0.45) { mesh(box(1.3, 0.04, 0.38), cream, 0, y, -0.48, f); for (let i = 0; i < 4; i++) mesh(box(0.12, 0.32, 0.26), mat(['#c0443a', '#5d7dbb', '#f0c46b', '#3f8f6b'][i]), -0.45 + i * 0.25, y + 0.18, -0.48, f); } break;
    case 'aquarium': mesh(box(1.4, 0.6, 0.6), wood, 0, 0.3, 0, f); mesh(box(1.3, 0.8, 0.55), mat('#4fb8d8', { op: 0.5, r: 0.05, e: '#1a6d8a', ei: 0.3 }), 0, 1.0, 0, f); for (let i = 0; i < 3; i++) mesh(sph(0.07, 6, 4), mat('#ff8a3a', { e: '#ff5a1a', ei: 0.4 }), -0.35 + i * 0.35, 0.9 + (i % 2) * 0.2, 0, f); break;
    case 'painting': mesh(box(0.06, 1.6, 0.06), wood, -0.4, 0.8, 0, f); mesh(box(0.06, 1.6, 0.06), wood, 0.4, 0.8, 0, f); mesh(box(1.1, 0.8, 0.06), wood, 0, 1.3, 0.05, f); mesh(box(0.95, 0.65, 0.02), mat('#e07a4a'), 0, 1.3, 0.09, f); mesh(sph(0.14, 10, 8), mat('#fff0c8', { e: '#ffcf80', ei: 0.4 }), 0.2, 1.42, 0.1, f); break;
    case 'fridge': mesh(box(0.9, 1.9, 0.8), cream, 0, 0.95, 0, f); mesh(box(0.04, 0.5, 0.04), dark, 0.32, 1.3, 0.42, f); mesh(box(0.88, 0.02, 0.02), dark, 0, 1.0, 0.41, f); break;
    case 'telescope': for (let i = 0; i < 3; i++) { const l = mesh(cyl(0.03, 0.03, 1.2, 5), dark, Math.cos(i * 2.1) * 0.25, 0.55, Math.sin(i * 2.1) * 0.25, f); l.rotation.z = Math.cos(i * 2.1) * 0.35; l.rotation.x = -Math.sin(i * 2.1) * 0.35; } { const t = mesh(cyl(0.12, 0.18, 1.3, 12), copper, 0, 1.3, 0, f); t.rotation.x = -0.9; } break;
    case 'cup_gold': case 'cup_silver': case 'cup_bronze': case 'cup_champ': {
      const cc = { cup_gold: '#f0c46b', cup_silver: '#d8dde4', cup_bronze: '#c98a5a', cup_champ: '#f0c46b' }[kind], m2 = mat(cc, { r: 0.2, m: 0.9 });
      mesh(box(0.7, 0.5, 0.7), mat('#2b2b33', { r: 0.4 }), 0, 0.25, 0, f); mesh(cyl(0.12, 0.2, 0.4, 10), m2, 0, 0.7, 0, f); mesh(cyl(0.42, 0.14, 0.6, 16), m2, 0, 1.2, 0, f);
      for (const sx of [-1, 1]) mesh(tor(0.16, 0.035), m2, sx * 0.44, 1.25, 0, f);
      if (kind === 'cup_champ') { mesh(G.ico(0.16), mat('#5fe3ff', { e: '#22c5e5', ei: 1.2 }), 0, 1.65, 0, f); mesh(box(0.72, 0.1, 0.02), mat('#c0443a'), 0, 0.25, 0.36, f); }
      break;
    }
    case 'robot': mesh(cyl(0.35, 0.4, 0.7, 14), cream, 0, 0.45, 0, f); mesh(sph(0.33, 14, 10), cream, 0, 1.0, 0, f); mesh(box(0.45, 0.14, 0.1), mat('#4fd1c5', { e: '#22c5c5', ei: 1 }), 0, 1.02, 0.28, f); mesh(cyl(0.02, 0.02, 0.3, 5), dark, 0, 1.4, 0, f); mesh(sph(0.06, 6, 4), mat('#ff6b4a', { e: '#ff3a1a' }), 0, 1.56, 0, f); f.userData.spin = true; break;
  }
  return f;
}

// ---------------------------------------------------------------- do'kon binolari
export function shopBuilding(kind, labelText) {
  const b = new THREE.Group();
  const white = wallMat('#f6f3ea', { r: 0.7, repeat: 3 }), glass = mat('#7fc8dc', { r: 0.08, m: 0.6, op: 0.8 }), dark = mat('#26292f');
  const accent = { land: '#f0c46b', garage: '#c0443a', furniture: '#3f8f6b', jobs: '#5d7dbb' }[kind] || '#e8a060';
  const am = mat(accent, { r: 0.5 });
  // zamonaviy pavilyon: to'g'ri burchakli korpus, katta shisha old, aksent karniz (gumbazsiz)
  mesh(box(9, 4.2, 7), white, 0, 2.1, 0, b);
  mesh(box(9.6, 0.35, 7.6), am, 0, 4.45, 0, b);
  mesh(box(9.2, 0.14, 7.2), mat('#efe6da', { r: 0.6 }), 0, 4.7, 0, b);
  mesh(box(6.2, 2.4, 0.14), glass, -0.9, 1.9, 3.56, b);
  for (const fx of [-4.05, -0.9, 2.25]) mesh(box(0.18, 2.4, 0.2), white, fx, 1.9, 3.56, b);
  mesh(box(2.2, 2.7, 0.16), dark, 3.2, 1.35, 3.56, b);
  mesh(box(7.4, 0.22, 1.9), am, -0.9, 3.35, 4.35, b);
  for (const px of [-3.9, 2.1]) mesh(cyl(0.09, 0.09, 3.3, 8), white, px, 1.7, 5, b);
  mesh(box(3.4, 0.8, 0.14), am, 3.2, 3.6, 3.6, b);
  const icon = { land: '🗺️', garage: '🚗', furniture: '🛒', jobs: '💼' }[kind] || '★';
  const sp = makeLabel(icon + ' ' + labelText, { size: 44, scale: 0.02, border: accent });
  sp.position.set(0, 7.4, 0); b.add(sp);
  return b;
}

// ---------------------------------------------------------------- do'kon ko'rinishi (3D oldindan ko'rish)
export function product(kind, key, opt = {}) {
  if (kind === 'furniture') return furniture(key);
  if (kind === 'exterior') return exterior(key);
  if (kind === 'vehicle') return vehicle(key, opt.color);
  if (kind === 'house') return house({ style: key, color: opt.color || '#e8a060', level: 1, name: '' });
  if (kind === 'piece') return piece(key, '#e8a060');
  if (kind === 'pet') { const p = pet(key); p.scale.setScalar(1.6); return p; }
  if (kind === 'drone') { const d = drone(); d.scale.setScalar(2.4); d.position.y = 0.8; return d; }
  if (kind === 'wear') { const W = WEAR_LOOK[key], slot = opt.slot; return avatar({ ...(opt.av || {}), [slot]: key }); }
  if (kind === 'seed') { const g = new THREE.Group(); mesh(cyl(0.5, 0.38, 0.6, 14), mat('#c06b3a'), 0, 0.3, 0, g); mesh(cyl(0.48, 0.48, 0.06, 14), mat('#5a3420'), 0, 0.58, 0, g); const c = { lettuce: '#8fd16a', potato: '#c9a46a', cucumber: '#3f8f3b', tomato: '#e0442a', strawberry: '#ff4a5a', melon: '#e8c860' }[key] || '#6fae5f'; for (let i = 0; i < 5; i++) mesh(sph(0.16, 8, 6), mat('#5c9a5a', { flat: true }), Math.cos(i * 1.25) * 0.2, 0.8 + (i % 2) * 0.1, Math.sin(i * 1.25) * 0.2, g); mesh(sph(key === 'melon' ? 0.3 : 0.17, 12, 8), mat(c, { r: 0.4 }), 0, 1.05, 0, g); return g; }
  return new THREE.Group();
}

// ---------------------------------------------------------------- do'kon vitrinasi va ovqatlar
export const CROP_COL = { lettuce: '#8fd16a', potato: '#c9a46a', cucumber: '#3f8f3b', tomato: '#e0442a', strawberry: '#ff4a5a', melon: '#e8d36a' };
export function crate(k, n) { // savat + ichida mahsulot (soni ko'p bo'lsa to'laroq)
  const g = new THREE.Group(), c = CROP_COL[k] || '#e8a060';
  mesh(box(0.8, 0.32, 0.55), mat('#a8743f', { r: 0.9 }), 0, 0.16, 0, g);
  const m = Math.min(6, 1 + Math.floor((n || 1) / 5));
  for (let i = 0; i < m; i++) mesh(k === 'melon' ? sph(0.17, 8, 6) : k === 'cucumber' || k === 'potato' ? cap(0.07, 0.16) : sph(0.11, 8, 6), mat(c, { r: 0.55 }), -0.25 + (i % 3) * 0.25, 0.36 + Math.floor(i / 3) * 0.1, (i % 2 ? 0.1 : -0.1), g).rotation.z = k === 'cucumber' ? 1.4 : 0;
  return g;
}
export function foodMesh(k) { // qo'lda ushlab yeyiladigan ovqat
  const g = new THREE.Group();
  if (k === 'choy' || k === 'kofe') { mesh(cyl(0.08, 0.065, 0.16, 12), mat('#fbf8f2'), 0, 0, 0, g); mesh(cyl(0.07, 0.07, 0.01, 12), mat(k === 'kofe' ? '#4a2a18' : '#c9852e'), 0, 0.075, 0, g); mesh(tor(0.04, 0.012), mat('#fbf8f2'), 0.09, 0, 0, g); }
  else if (k === 'energ') { mesh(cyl(0.055, 0.055, 0.2, 12), mat('#2b5fb8', { m: 0.6, r: 0.3 }), 0, 0, 0, g); mesh(cyl(0.056, 0.056, 0.05, 12), mat('#f0c46b', { m: 0.6 }), 0, 0.04, 0, g); }
  else if (k === 'sendvich') { mesh(box(0.22, 0.05, 0.16), mat('#e8c27a'), 0, -0.04, 0, g); mesh(box(0.23, 0.03, 0.17), mat('#6fae5f'), 0, 0, 0, g); mesh(box(0.22, 0.05, 0.16), mat('#e8c27a'), 0, 0.04, 0, g); }
  else if (k === 'pizza') { const p = mesh(cone(0.18, 0.03, 3), mat('#f0c46b'), 0, 0, 0, g); p.rotation.x = Math.PI / 2; mesh(sph(0.03, 6, 4), mat('#c0443a'), 0, 0.03, 0.02, g); mesh(sph(0.025, 6, 4), mat('#c0443a'), 0.05, 0.03, -0.04, g); }
  else if (k === 'osh') { mesh(sph(0.13, 12, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), mat('#5d7dbb'), 0, 0.06, 0, g); mesh(sph(0.11, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), mat('#f0d9a0'), 0, 0.04, 0, g); mesh(cyl(0.008, 0.008, 0.26, 4), mat('#c9c2b8', { m: 0.8 }), 0.06, 0.12, 0, g).rotation.z = -0.5; }
  else { const c = CROP_COL[String(k).replace('crop:', '')] || '#e8a060'; mesh(sph(0.1, 10, 8), mat(c, { r: 0.5 }), 0, 0, 0, g); mesh(cone(0.03, 0.07, 5), mat('#5c9a5a'), 0, 0.11, 0, g); }
  return g;
}

// ---------------------------------------------------------------- markaz: osmono'par Politsiya va Shifoxona (One MARS 2.1)
export function policeStation() {
  const b = new THREE.Group();
  const white = mat('#f6f3ea', { r: 0.6 }), blue = mat('#2e5a9e', { r: 0.5 }), glass = mat('#7fc8dc', { r: 0.08, m: 0.6, op: 0.8 }), dark = mat('#26292f');
  // podium
  mesh(box(9, 4, 8), white, 0, 2, 0, b);
  mesh(box(9.6, 0.3, 8.6), blue, 0, 4.15, 0, b);
  for (const x of [-2.8, 0, 2.8]) mesh(box(1.9, 1.6, 0.12), glass, x, 2.1, 4.06, b);
  mesh(box(3, 2.6, 0.14), dark, 0, 1.3, 4.06, b);
  // minora shafti: oq panellar + ko'k karnizlar + shisha qavatlar
  mesh(box(6.4, 17, 6.4), white, 0, 12.8, 0, b);
  for (let y = 6.5; y < 20; y += 2.2) {
    mesh(box(6.6, 0.35, 6.6), blue, 0, y, 0, b);
    for (const sx of [-1, 1]) { mesh(box(0.12, 1.85, 4.8), glass, sx * 3.25, y + 1.1, 0, b); mesh(box(4.8, 1.85, 0.12), glass, 0, y + 1.1, sx * 3.25, b); }
  }
  // toj va alangali chiroq
  mesh(box(7, 0.5, 7), blue, 0, 21.5, 0, b);
  mesh(box(2.2, 1.2, 2.2), dark, 0, 22.4, 0, b);
  mesh(sph(0.5, 12, 8), mat('#4a7aff', { e: '#2a5aff', ei: 2 }), 0, 23.4, 0, b);
  const sp = makeLabel('🚓 Politsiya', { size: 44, scale: 0.02, border: '#2e5a9e' });
  sp.position.set(0, 25.5, 0); b.add(sp);
  b.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return b;
}
export function hospitalBuilding() {
  const b = new THREE.Group();
  const white = mat('#f6f3ea', { r: 0.6 }), red = mat('#e0442a', { r: 0.5 }), glass = mat('#7fc8dc', { r: 0.08, m: 0.6, op: 0.8 }), dark = mat('#26292f');
  // podium
  mesh(box(9, 4, 8), white, 0, 2, 0, b);
  mesh(box(9.6, 0.3, 8.6), red, 0, 4.15, 0, b);
  for (const x of [-2.8, 0, 2.8]) mesh(box(1.9, 1.6, 0.12), glass, x, 2.1, 4.06, b);
  mesh(box(3, 2.6, 0.14), dark, 0, 1.3, 4.06, b);
  // minora shafti: oq panellar + qizil karnizlar + shisha qavatlar
  mesh(box(6.4, 17, 6.4), white, 0, 12.8, 0, b);
  for (let y = 6.5; y < 20; y += 2.2) {
    mesh(box(6.6, 0.35, 6.6), red, 0, y, 0, b);
    for (const sx of [-1, 1]) { mesh(box(0.12, 1.85, 4.8), glass, sx * 3.25, y + 1.1, 0, b); mesh(box(4.8, 1.85, 0.12), glass, 0, y + 1.1, sx * 3.25, b); }
  }
  // old yuzidagi katta qizil xoch
  mesh(box(0.9, 2.8, 0.25), red, 0, 19.3, 3.32, b);
  mesh(box(2.2, 0.9, 0.25), red, 0, 19.7, 3.32, b);
  // toj va signal chirog'i
  mesh(box(7, 0.5, 7), red, 0, 21.5, 0, b);
  mesh(sph(0.4, 12, 8), mat('#ff5a4a', { e: '#ff2a2a', ei: 2 }), 0, 22.4, 0, b);
  const sp = makeLabel('🏥 Shifoxona', { size: 44, scale: 0.02, border: '#e0442a' });
  sp.position.set(0, 24.6, 0); b.add(sp);
  b.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return b;
}
