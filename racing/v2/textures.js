// ---------------------------------------------------------------------------
// textures.js — CC0 PBR teksturalar (ambientCG) va ulardan tayyor materiallar
// Litsenziya: CC0 1.0 — CREDITS.md da ko'rsatilgan
// ---------------------------------------------------------------------------
import * as THREE from 'three';

const BASE = './v2/tex/';
const loader = new THREE.TextureLoader();

function tex(name, { srgb = false, repeat = null, aniso = 8 } = {}) {
  const t = loader.load(BASE + name);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = aniso;
  if (repeat) t.repeat.set(repeat[0], repeat[1]);
  return t;
}

function loadOne(name, srgb, aniso) {
  return new Promise((res) => {
    loader.load(BASE + name, (t) => {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      if (srgb) t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = aniso;
      t.needsUpdate = true;
      res(t);
    }, undefined, () => res(null));
  });
}

export const T = {};

export async function loadTextures(aniso = 8) {
  const jobs = {
    asphaltC: 'asphalt_c.jpg', asphaltN: 'asphalt_n.jpg', asphaltR: 'asphalt_r.jpg',
    paverC: 'paver_c.jpg', paverN: 'paver_n.jpg',
    concreteC: 'concrete_c.jpg', concreteN: 'concrete_n.jpg',
    glassC: 'glass_c.jpg', glassN: 'glass_n.jpg', glassM: 'glass_m.jpg', glassR: 'glass_r.jpg',
    officeC: 'office_c.jpg', officeN: 'office_n.jpg',
    nightC: 'night_c.jpg',
    grassC: 'grass_c.jpg', grassN: 'grass_n.jpg',
  };
  const srgb = new Set(['asphaltC', 'paverC', 'concreteC', 'glassC', 'officeC', 'nightC', 'grassC']);
  await Promise.all(Object.entries(jobs).map(async ([k, f]) => {
    T[k] = await loadOne(f, srgb.has(k), aniso);
  }));
  return T;
}

// materiallarni bir marta yaratamiz
let M = null;
export function materials() {
  if (M) return M;
  // tekstura yuklanmasa ham sahna ishlashi shart — 1x1 zaxira
  const FALLBACK = new THREE.DataTexture(new Uint8Array([180, 180, 180, 255]), 1, 1);
  FALLBACK.needsUpdate = true;
  const rep = (t, x, y) => {
    const src = t || FALLBACK;
    const c = src.clone();
    c.needsUpdate = true;
    c.repeat.set(x, y);
    c.wrapS = c.wrapT = THREE.RepeatWrapping;
    return c;
  };

  M = {
    // asfalt — biroz nam, quyoshda yaltirab turadi
    road: new THREE.MeshStandardMaterial({
      map: rep(T.asphaltC, 1, 1),
      normalMap: rep(T.asphaltN, 1, 1),
      roughnessMap: rep(T.asphaltR, 1, 1),
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughness: 0.78, metalness: 0.0, envMapIntensity: 0.85,
      dithering: true,
    }),
    // yo'l chetlari / trotuar
    walk: new THREE.MeshStandardMaterial({
      map: rep(T.paverC, 1, 1), normalMap: rep(T.paverN, 1, 1),
      normalScale: new THREE.Vector2(0.7, 0.7), roughness: 0.88, metalness: 0.0,
      envMapIntensity: 0.7,
    }),
    curb: new THREE.MeshStandardMaterial({
      map: rep(T.concreteC, 1, 3), normalMap: rep(T.concreteN, 1, 3),
      color: 0xbfbcb5, roughness: 0.9, metalness: 0.0, envMapIntensity: 0.6,
    }),
    concrete: new THREE.MeshStandardMaterial({
      map: rep(T.concreteC, 2, 2), normalMap: rep(T.concreteN, 2, 2),
      roughness: 0.92, metalness: 0.0, envMapIntensity: 0.6,
      vertexColors: true,
    }),
    // shisha parda devor (osmono'par bino)
    glass: new THREE.MeshStandardMaterial({
      map: rep(T.glassC, 1, 1), normalMap: rep(T.glassN, 1, 1),
      roughnessMap: rep(T.glassR, 1, 1), metalnessMap: rep(T.glassM, 1, 1),
      metalness: 0.9, roughness: 0.22, envMapIntensity: 1.25,
      vertexColors: true,
    }),
    // ofis oynalari (o'rta qavatli)
    office: new THREE.MeshStandardMaterial({
      map: rep(T.officeC, 1, 1), normalMap: rep(T.officeN, 1, 1),
      metalness: 0.55, roughness: 0.42, envMapIntensity: 1.05,
      vertexColors: true,
    }),
    grass: new THREE.MeshStandardMaterial({
      map: rep(T.grassC, 1, 1), normalMap: rep(T.grassN, 1, 1),
      roughness: 0.95, metalness: 0.0, envMapIntensity: 0.65,
    }),
    // yo'l belgilari / bo'yoq
    paintWhite: new THREE.MeshStandardMaterial({ color: 0xe9ecec, roughness: 0.62, metalness: 0.0, envMapIntensity: 0.8 }),
    paintYellow: new THREE.MeshStandardMaterial({ color: 0xe8c33a, roughness: 0.62, metalness: 0.0, envMapIntensity: 0.8 }),
    // metall (chiroq ustuni, panjara)
    metal: new THREE.MeshStandardMaterial({ color: 0x6f757a, metalness: 0.85, roughness: 0.42, envMapIntensity: 1.0 }),
    darkMetal: new THREE.MeshStandardMaterial({ color: 0x24282c, metalness: 0.7, roughness: 0.5, envMapIntensity: 0.9 }),
    lampGlass: new THREE.MeshStandardMaterial({ color: 0xfff3d6, emissive: 0xffeec2, emissiveIntensity: 1.6, roughness: 0.35, metalness: 0.1 }),
    // ---- Phase 1: binolarning me'moriy detallari ----
    // deraza oynasi: qorong'i, kuchli aks ettiruvchi
    windowGlass: new THREE.MeshStandardMaterial({
      color: 0x1b2a33, metalness: 0.55, roughness: 0.10, envMapIntensity: 2.0, vertexColors: true,
    }),
    // do'kon vitrinasi
    shopGlass: new THREE.MeshStandardMaterial({
      color: 0x16222a, metalness: 0.35, roughness: 0.08, envMapIntensity: 2.2, vertexColors: true,
    }),
    // deraza ramkasi / sill
    frame: new THREE.MeshStandardMaterial({
      map: rep(T.concreteC, 2, 2), normalMap: rep(T.concreteN, 2, 2),
      color: 0xa9a6a0, roughness: 0.72, metalness: 0.05, envMapIntensity: 0.8, vertexColors: true,
    }),
    // tom detallari / konditsioner / antenna
    metalDetail: new THREE.MeshStandardMaterial({
      color: 0x8d939a, metalness: 0.85, roughness: 0.45, envMapIntensity: 1.1, vertexColors: true,
    }),
    // soyabon (mat fabric)
    awning: new THREE.MeshStandardMaterial({
      color: 0x8b2f2f, roughness: 0.85, metalness: 0.0, envMapIntensity: 0.5, vertexColors: true,
    }),
    // do'kon lavhasi
    sign: new THREE.MeshStandardMaterial({
      color: 0x1a1e22, roughness: 0.5, metalness: 0.3,
      emissive: 0x8fb6d8, emissiveIntensity: 0.35, vertexColors: true,
    }),
    // lyuk / zovur panjarasi
    grate: new THREE.MeshStandardMaterial({ color: 0x33383d, metalness: 0.8, roughness: 0.55, envMapIntensity: 0.9 }),
  };
  return M;
}
