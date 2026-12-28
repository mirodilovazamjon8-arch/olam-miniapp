// ---------------------------------------------------------------------------
// props.js — litsenziyalangan (CC0, Poly Haven) ko'cha obyektlari:
// daraxtlar, ko'cha chiroqlari, bog' skameykalari, savat/ustunlar.
// Har bir model InstancedMesh sifatida joylashtiriladi (kam draw call).
// ---------------------------------------------------------------------------
import * as THREE from 'three';
import { GLTFLoader } from '../vendor/GLTFLoader.js';
import { DRACOLoader } from '../vendor/DRACOLoader.js';
import { CELL, ROAD_W } from './metro.js';

const HALF = ROAD_W / 2;
const FREE = ROAD_W / 2 + 5;

function loader() {
  const l = new GLTFLoader();
  const d = new DRACOLoader();
  d.setDecoderPath('./vendor/draco/');
  l.setDRACOLoader(d);
  return l;
}

export class Props {
  constructor(city, opts = {}) {
    this.city = city;
    this.group = new THREE.Group();
    this.meshes = [];
    this.colliders = [];      // fizika uchun (physics.js: addPropColliders)
    this.quality = opts.quality || 'high';
    this.limits = this.quality === 'low'
      ? { trees: 10, lamps: 14, benches: 4 }
      : { trees: 20, lamps: 28, benches: 6 };
  }

  async load(onStep) {
    const l = loader();
    const defs = [
      { key: 'tree', url: './models/props/tree.glb' },
      { key: 'lamp', url: './models/props/street_lamp.glb' },
      { key: 'seating', url: './models/props/seating.glb' },
    ];
    this.models = {};
    for (const d of defs) {
      try {
        const g = await l.loadAsync(d.url);
        this.models[d.key] = g.scene;
        onStep?.(d.key);
      } catch (e) {
        console.warn('prop yuklanmadi:', d.url, e?.message || e);
      }
    }
    this._place();
    return this;
  }

  // model ichidagi har bir mesh uchun instanced nusxa yasaydi
  _instance(model, places, opts = {}) {
    const { scaleJitter = 0.15, twoSided = false, shadows = true } = opts;
    model.updateMatrixWorld(true);
    const meshes = [];
    model.traverse((o) => { if (o.isMesh) meshes.push(o); });
    if (!meshes.length) return;
    const rand = mulberry(places.length * 977 + 13);
    for (const mesh of meshes) {
      const mat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
      if (mat) {
        if (mat.map) mat.map.colorSpace = THREE.SRGBColorSpace;
        // barglar: blend o'rniga alpha-test — tezroq va soya to'g'ri tushadi
        if (mat.transparent && mat.map) { mat.transparent = false; mat.alphaTest = 0.45; }
        if (twoSided) mat.side = THREE.DoubleSide;
        mat.envMapIntensity = Math.max(mat.envMapIntensity ?? 1, 0.9);
      }
      const inst = new THREE.InstancedMesh(mesh.geometry, mat, places.length);
      const m = new THREE.Matrix4();
      const q = new THREE.Quaternion();
      const s = new THREE.Vector3();
      const p = new THREE.Vector3();
      const up = new THREE.Vector3(0, 1, 0);
      places.forEach((pl, i) => {
        const k = 1 + (rand() - 0.5) * 2 * scaleJitter;
        q.setFromAxisAngle(up, pl.rot ?? 0);
        s.setScalar(k * (pl.scale ?? 1));
        p.set(pl.x, pl.y ?? 0, pl.z);
        m.compose(p, q, s);
        m.multiply(mesh.matrixWorld);
        inst.setMatrixAt(i, m);
      });
      inst.instanceMatrix.needsUpdate = true;
      inst.castShadow = shadows;
      inst.receiveShadow = false;
      inst.frustumCulled = true;
      this.group.add(inst);
      this.meshes.push(inst);
    }
  }

  _place() {
    const city = this.city;
    const N = city.rings;
    const rand = mulberry(2024);

    // ---------- daraxtlar ----------
    const trees = [];
    // park kvartallari
    const parks = city.blocks.filter((b) => b.kind === 'park');
    for (const b of parks) {
      const inner = b.inner - 5;
      for (let i = 0; i < 7; i++) {
        trees.push({
          x: b.cx + (rand() - 0.5) * inner * 1.7,
          z: b.cz + (rand() - 0.5) * inner * 1.7,
          rot: rand() * Math.PI * 2,
          scale: 0.85 + rand() * 0.4,
        });
      }
    }
    // trotuar bo'ylab
    for (let k = -N; k <= N; k++) {
      const c = k * CELL;
      for (let s = -N; s < N; s++) {
        const z0 = s * CELL + ROAD_W, z1 = s * CELL + CELL - ROAD_W;
        for (let z = z0 + 14; z < z1; z += 30) {
          if (rand() > 0.5) trees.push({ x: c + HALF + 3.1, z, rot: rand() * 6.28, scale: 0.85 + rand() * 0.35 });
          if (rand() > 0.5) trees.push({ x: z, z: c - HALF - 3.1, rot: rand() * 6.28, scale: 0.85 + rand() * 0.35 });
        }
      }
    }
    shuffle(trees, rand);
    const treesFinal = trees.slice(0, this.limits.trees);
    if (this.models.tree) this._instance(this.models.tree, treesFinal, { scaleJitter: 0.1, twoSided: true });

    // ---------- ko'cha chiroqlari (CC0 model) — markaziy hudud ----------
    const lamps = [];
    const lim = CELL * 2.2;
    for (let k = -N; k <= N; k++) {
      const c = k * CELL;
      if (Math.abs(c) > lim) continue;
      for (let s = -N; s < N; s++) {
        const z0 = s * CELL + ROAD_W, z1 = s * CELL + CELL - ROAD_W;
        if (Math.abs(z0) > lim) continue;
        for (let z = z0 + 10; z < z1; z += 42) {
          lamps.push({ x: c + HALF + 1.2, z, rot: Math.PI });
          lamps.push({ x: c - HALF - 1.2, z: z + 20, rot: 0 });
        }
      }
    }
    const lampsFinal = lamps.slice(0, this.limits.lamps);
    if (this.models.lamp) this._instance(this.models.lamp, lampsFinal, { scaleJitter: 0.02 });

    // ---------- bog' skameykalari ----------
    const benchSpots = [];
    for (const b of parks) {
      for (let i = 0; i < 2; i++) {
        benchSpots.push({
          x: b.cx + (rand() - 0.5) * (b.inner - 6),
          z: b.cz + (rand() - 0.5) * 3.4,
          rot: rand() > 0.5 ? 0 : Math.PI,
        });
      }
    }
    if (this.models.seating) this._instance(this.models.seating, benchSpots.slice(0, this.limits.benches), { scaleJitter: 0.05 });

    // ---------- savat va ustunlar (protsedural, real o'lchamda) ----------
    this._streetFurniture(rand, treesFinal);

    // ---------- fizikaviy kollayderlar (daraxt tanasi, chiroq, skameyka) ----------
    this.colliders = [];
    for (const t of treesFinal) {
      this.colliders.push({ shape: 'cyl', x: t.x, z: t.z, r: 0.34, h: 5.2, kind: 'tree' });
    }
    for (const l of lampsFinal) {
      this.colliders.push({ shape: 'cyl', x: l.x, z: l.z, r: 0.16, h: 8.0, kind: 'lamp' });
    }
    for (const b of benchSpots.slice(0, this.limits.benches)) {
      this.colliders.push({ shape: 'box', x: b.x, z: b.z, hx: 0.9, hz: 0.35, h: 0.55, kind: 'bench' });
    }
    for (const c of (this._furnColliders || [])) this.colliders.push(c);

    this.counts = {
      trees: treesFinal.length,
      lamps: lampsFinal.length,
      benches: benchSpots.slice(0, this.limits.benches).length,
      drawCalls: this.meshes.length,
      colliders: this.colliders.length,
    };
  }

  _streetFurniture(rand, trees) {
    const M = {
      bin: new THREE.MeshStandardMaterial({ color: 0x2f3a33, metalness: 0.5, roughness: 0.6 }),
      bollard: new THREE.MeshStandardMaterial({ color: 0x3a3f44, metalness: 0.7, roughness: 0.45 }),
    };
    const binGeo = new THREE.CylinderGeometry(0.28, 0.24, 0.95, 12);
    const binLid = new THREE.CylinderGeometry(0.3, 0.3, 0.06, 12);
    const bolGeo = new THREE.CylinderGeometry(0.07, 0.09, 0.85, 8);

    const binSpots = [];
    const bolSpots = [];
    trees.forEach((t, i) => {
      if (i % 3 === 0) binSpots.push({ x: t.x + 1.1, z: t.z + 0.4, rot: rand() * 6.28 });
      if (i % 4 === 0) {
        for (let k = 0; k < 4; k++) {
          bolSpots.push({ x: t.x + 2.5 + k * 1.6, z: t.z + 2.2, rot: 0 });
        }
      }
    });
    if (binSpots.length) {
      const inst = new THREE.InstancedMesh(binGeo, M.bin, binSpots.length);
      const lid = new THREE.InstancedMesh(binLid, M.bollard, binSpots.length);
      const m = new THREE.Matrix4();
      binSpots.forEach((s, i) => {
        m.makeTranslation(s.x, 0.48, s.z); inst.setMatrixAt(i, m);
        m.makeTranslation(s.x, 0.98, s.z); lid.setMatrixAt(i, m);
      });
      inst.instanceMatrix.needsUpdate = true; lid.instanceMatrix.needsUpdate = true;
      inst.castShadow = true; lid.castShadow = true;
      this.group.add(inst); this.group.add(lid);
      this.meshes.push(inst, lid);
      this._furnColliders = this._furnColliders || [];
      for (const sp of binSpots) this._furnColliders.push({ shape: 'cyl', x: sp.x, z: sp.z, r: 0.3, h: 1.0, kind: 'bin' });
    }
    if (bolSpots.length) {
      const inst = new THREE.InstancedMesh(bolGeo, M.bollard, bolSpots.length);
      const m = new THREE.Matrix4();
      bolSpots.forEach((s, i) => { m.makeTranslation(s.x, 0.42, s.z); inst.setMatrixAt(i, m); });
      inst.instanceMatrix.needsUpdate = true; inst.castShadow = true;
      this.group.add(inst); this.meshes.push(inst);
      this._furnColliders = this._furnColliders || [];
      for (const sp of bolSpots) this._furnColliders.push({ shape: 'cyl', x: sp.x, z: sp.z, r: 0.09, h: 0.85, kind: 'bollard' });
    }
  }

  dispose() {
    this.group.traverse((o) => { if (o.isMesh) o.geometry?.dispose?.(); });
  }
}

function mulberry(a) {
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function shuffle(arr, rand) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
