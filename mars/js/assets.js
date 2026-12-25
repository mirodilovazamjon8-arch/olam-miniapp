// One MARS — asset infratuzilmasi: tekstura (PBR) va GLB modellarni yuklash, keshlash, sifat nazorati.
// Three r170 addonlari `three/addons/` orqali (importmap: mars/index.html).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';

const BASE = new URL('../assets/', import.meta.url);
export const url = p => new URL(p, BASE).href;

// ---------------------------------------------------------------- sifat rejimi
export const QUALITY = {
  level: 'medium',            // 'low' | 'medium' | 'high'
  aniso: 4,
  shadowSize: 2048,
  preset(lv) {
    this.level = lv === 'low' || lv === 'high' ? lv : 'medium';
    this.aniso = lv === 'low' ? 1 : lv === 'high' ? 8 : 4;
    this.shadowSize = lv === 'low' ? 1024 : lv === 'high' ? 3072 : 2048;
    return this.level;
  },
};

// ---------------------------------------------------------------- loaderlar (bir marta)
let gltfLoader = null, draco = null, ktx2 = null, inited = false;
export function initAssets(renderer) {
  if (inited) return { gltfLoader, draco, ktx2 };
  inited = true;
  try {
    ktx2 = new KTX2Loader().setTranscoderPath(url('decoders/basis/')).detectSupport(renderer);
  } catch (e) { console.warn('KTX2 yoqilmadi:', e.message); ktx2 = null; }
  draco = new DRACOLoader().setDecoderPath(url('decoders/draco/'));
  gltfLoader = new GLTFLoader();
  if (draco) gltfLoader.setDRACOLoader(draco);
  // KTX2 keyin qo'shiladi (optimizatsiya bosqichi). Hozircha faqat Draco.
  return { gltfLoader, draco, ktx2 };
}

// ---------------------------------------------------------------- teksturalar
const texCache = new Map();       // key -> Texture
const texPromises = new WeakMap(); // Texture -> Promise<boolean>
/**
 * PBR tekstura: mars/assets/tex/<name>_<suffix>.jpg
 * Texture darhol qaytadi (null image bilan), yuklanishini `texReady(t)` bilan kutasiz.
 * @param {string} name regolith|dune|dust|cliff|rock
 * @param {string} suffix color|normal|rough
 */
export function tex(name, suffix = 'color', { repeat = 1, srgb = null, clamp = false } = {}) {
  const key = `${name}_${suffix}`;
  const isColor = srgb === null ? suffix === 'color' : srgb;
  let t = texCache.get(key);
  if (!t) {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    t = new THREE.Texture(img);
    t.wrapS = t.wrapT = clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
    t.anisotropy = QUALITY.aniso;
    t.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    const p = new Promise(res => {
      img.onload = () => { t.needsUpdate = true; res(true); };
      img.onerror = () => { console.warn('tekstura yuklanmadi:', key); res(false); };
    });
    img.src = url(`tex/${key}.jpg`);
    texPromises.set(t, p);
    texCache.set(key, t);
  }
  if (repeat !== 1) {
    const base = t; t = base.clone(); t.repeat.set(repeat, repeat); t.needsUpdate = true;
    if (texPromises.has(base)) texPromises.set(t, texPromises.get(base));
  }
  return t;
}

/** tekstura yuklanishini kutish (image tayyor bo'lguncha) */
export function texReady(t) {
  const p = t && texPromises.get(t);
  if (p) return p;
  const img = t?.image;
  if (!img) return Promise.resolve(false);
  if (img.complete) return Promise.resolve(!!img.naturalWidth);
  return new Promise(res => { img.addEventListener('load', () => res(true), { once: true }); img.addEventListener('error', () => res(false), { once: true }); });
}

/** 3 ta xaritani bitta standart materialga bog'lash */
export function pbr(name, { repeat = 1, color = 0xffffff, roughness = 1, metalness = 0, normalScale = 1 } = {}) {
  const m = new THREE.MeshStandardMaterial({
    map: tex(name, 'color', { repeat }),
    normalMap: tex(name, 'normal', { repeat }),
    roughnessMap: tex(name, 'rough', { repeat }),
    color, roughness, metalness,
  });
  if (normalScale !== 1) m.normalScale.set(normalScale, normalScale);
  return m;
}

// ---------------------------------------------------------------- GLB modellar
const glbCache = new Map();   // path -> gltf
const glbPending = new Map(); // path -> Promise<gltf>  (takroriy yuklashni to'xtatadi)
/** GLB yuklash (kesh bilan). Qaytadi: { scene, animations, ... } */
export function glb(path) {
  if (!inited) throw new Error('initAssets(renderer) chaqirilmagan');
  if (glbCache.has(path)) return Promise.resolve(glbCache.get(path));
  if (glbPending.has(path)) return glbPending.get(path);
  const p = new Promise((res, rej) => {
    gltfLoader.load(url(path), g => { glbCache.set(path, g); glbPending.delete(path); res(g); },
      undefined, e => { glbPending.delete(path); rej(e); });
  });
  glbPending.set(path, p);
  return p;
}

/** Sahnadan GLB nusxasi (skelet bo'lsa SkeletonUtils ishlatilishi kerak — lazy import) */
export async function glbInstance(path) {
  const g = await glb(path);
  let out;
  if (g.animations?.length) {
    const { clone } = await import('three/addons/utils/SkeletonUtils.js');
    out = clone(g.scene);
  } else out = g.scene.clone(true);
  return { obj: out, animations: g.animations || [] };
}

// ---------------------------------------------------------------- yuklash holati
let pending = 0;
export const loaderState = { get busy() { return pending > 0; }, text: '' };
export async function withLoading(text, fn) {
  pending++; loaderState.text = text;
  try { return await fn(); } finally { pending--; }
}

export function disposeAssets() {
  texCache.forEach(t => t.dispose()); texCache.clear();
  glbCache.clear(); glbPending.clear();
  draco?.dispose(); ktx2?.dispose();
}
