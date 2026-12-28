// ---------------------------------------------------------------------------
// metro.js — realistik shahar generatori (PBR materiallar, soyalar, chegara
// trotuarlar, yo'l belgilari, chiroqlar, svetoforlar, to'xtash joylari, parklar)
// ---------------------------------------------------------------------------
import * as THREE from 'three';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';
import { materials } from './textures.js';

export const CELL = 120;        // ko'cha o'qlari orasidagi masofa (m)
export const ROAD_W = 18;       // asfalt kengligi (4 polosa)
export const WALK_W = 5;        // trotuar kengligi
export const FREE = ROAD_W / 2 + WALK_W;   // 14 m — yurish mumkin bo'lgan yo'lak yarim kengligi
const HALF = ROAD_W / 2;
const GROUND = 'concrete';

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = (r, a, b) => a + r() * (b - a);
const pick = (r, arr) => arr[Math.floor(r() * arr.length) % arr.length];
const clampInt = (v, a, b) => Math.max(a, Math.min(b, v));

function uvScale(geo, su, sv) {
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv);
  uv.needsUpdate = true;
  return geo;
}

// quti: har bir yoq uchun UV masshtabi (tekstura haqiqiy metrga mos tushadi)
function boxUV(w, h, d, tile) {
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.attributes.uv;
  const su = [d / tile, d / tile, w / tile, w / tile, w / tile, w / tile];
  const sv = [h / tile, h / tile, d / tile, d / tile, h / tile, h / tile];
  for (let f = 0; f < 6; f++) {
    for (let i = f * 4; i < f * 4 + 4; i++) uv.setXY(i, uv.getX(i) * su[f], uv.getY(i) * sv[f]);
  }
  uv.needsUpdate = true;
  return g;
}

// yerga yaqin qismini qoraytiramiz — soya/AO ta'siri (vertex color)
function bakeAO(geo, tint = 1, aoH = 10, aoMin = 0.5) {
  const p = geo.attributes.position;
  const col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    const k = (aoMin + (1 - aoMin) * Math.min(1, Math.max(0, y / aoH))) * tint;
    col[i * 3] = k; col[i * 3 + 1] = k; col[i * 3 + 2] = k;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return geo;
}

export function outsideCorridor(v) {
  const m = ((v % CELL) + CELL) % CELL;
  return Math.min(m, CELL - m);
}

export class MetroCity {
  constructor(opts = {}) {
    this.rings = opts.rings ?? 4;                // -N..N ko'cha o'qlari
    this.group = new THREE.Group();
    this.chunks = [];                            // {group, cx, cz, r}
    this.blocks = [];
    this.staticBoxes = [];        // fizika uchun qattiq to'siqlar (binolar)
    this.walkSlabs = [];          // trotuar plitalari (bordyur balandligi 0.16)
    this.radius = this.rings * CELL + CELL * 0.5;
    this.trafficLights = [];
    // START nuqtasi: yo'lning o'ng polosasida (x = +HALF/2), shimolga qarab.
    // MUHIM: ilgari nuqta kvartal ICHIDA edi — mashina binoga tiqilib qolardi.
    this.spawn = new THREE.Vector3(HALF / 2, 0, CELL / 2);
    this.spawnDir = 0;                           // h=0 -> forward (0,0,-1) = shimol
    this._build();
  }

  // ---- kolliziya: yo'lak ichida bo'lsa bo'sh, kvartal ichi to'siq ----
  blocked(x, z) {
    if (Math.abs(x) > this.radius || Math.abs(z) > this.radius) return true;
    const cx = outsideCorridor(x);
    const cz = outsideCorridor(z);
    return cx > FREE && cz > FREE;
  }
  // qaysi kvartal ichida (park/parking/buildings)
  blockAt(x, z) {
    const cx = Math.floor(x / CELL) * CELL + CELL / 2;
    const cz = Math.floor(z / CELL) * CELL + CELL / 2;
    for (const b of this.blocks) {
      if (Math.abs(b.cx - cx) < 1 && Math.abs(b.cz - cz) < 1) return b;
    }
    return null;
  }

  // yo'l qoplamasi turi (fizika: ishqalanish/tormoz) — sof funksiya
  surfaceAt(x, z) {
    if (Math.abs(x) > this.radius + 40 || Math.abs(z) > this.radius + 40) return 'dirt';
    const cx = outsideCorridor(x);
    const cz = outsideCorridor(z);
    if (cx <= HALF || cz <= HALF) return this.wet ? 'wet' : 'asphalt';
    if (cx <= FREE && cz <= FREE) return (cx <= HALF + WALK_W || cz <= HALF + WALK_W) ? 'sidewalk' : 'concrete';
    const b = this.blockAt(x, z);
    if (b?.kind === 'park') return 'grass';
    if (b?.kind === 'parking') return this.wet ? 'wet' : 'concrete';
    return 'dirt';
  }

  onSidewalk(x, z) {
    const cx = outsideCorridor(x);
    const cz = outsideCorridor(z);
    return (cx > HALF && cz > HALF);
  }

  _build() {
    const M = materials();
    const N = this.rings;
    const segs = [];       // asfalt
    const walks = [];      // trotuar
    const curbs = [];      // bordyur
    this.dashes = [];      // instanced pozitsiyalar
    this.crosswalks = [];
    const blockGroups = [];

    const lineAt = (k) => k * CELL;

    // ---------- yo'llar ----------
    for (let k = -N; k <= N; k++) {
      const c = lineAt(k);
      for (let s = -N; s < N; s++) {
        const mid = lineAt(s) + CELL / 2;
        // shimol-janub
        let g = new THREE.PlaneGeometry(ROAD_W, CELL - ROAD_W);
        g.rotateX(-Math.PI / 2);
        uvScale(g, ROAD_W / 6.5, (CELL - ROAD_W) / 6.5);
        g.translate(c, 0, mid);
        segs.push(g);
        // sharq-g'arb
        g = new THREE.PlaneGeometry(CELL - ROAD_W, ROAD_W);
        g.rotateX(-Math.PI / 2);
        uvScale(g, (CELL - ROAD_W) / 6.5, ROAD_W / 6.5);
        g.translate(mid, 0, c);
        segs.push(g);
      }
    }
    // chorrahalar
    for (let i = -N; i <= N; i++) for (let j = -N; j <= N; j++) {
      const g = new THREE.PlaneGeometry(ROAD_W, ROAD_W);
      g.rotateX(-Math.PI / 2);
      uvScale(g, ROAD_W / 6.5, ROAD_W / 6.5);
      g.translate(lineAt(i), 0, lineAt(j));
      segs.push(g);
    }

    // ---------- trotuar + bordyur ----------
    const hWalk = 0.16;
    for (let k = -N; k <= N; k++) {
      const c = lineAt(k);
      for (const side of [-1, 1]) {
        const off = side * (HALF + WALK_W / 2);
        for (let s = -N; s < N; s++) {
          const mid = lineAt(s) + CELL / 2;
          // shimol-janub yo'l bo'yi
          let g = boxUV(WALK_W, hWalk, CELL, 3.2);
          g.translate(c + off, hWalk / 2, mid);
          walks.push(g);
          g = boxUV(WALK_W, hWalk, CELL, 3.2);
          g.translate(mid, hWalk / 2, c + off);
          walks.push(g);
          // bordyur
          g = boxUV(0.3, 0.2, CELL, 1.5);
          g.translate(c + side * (HALF + 0.15), 0.1, mid);
          curbs.push(g);
          g = boxUV(CELL, 0.2, 0.3, 1.5);
          g.translate(mid, 0.1, c + side * (HALF + 0.15));
          curbs.push(g);
        }
      }
      // chorraha burchaklari (trotuar uzluksiz bo'lsin)
      for (let s = -N; s < N; s++) {
        const mid = lineAt(s) + CELL / 2;
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
          const g = boxUV(WALK_W, hWalk, WALK_W, 3.2);
          g.translate(lineAt(k) + sx * (HALF + WALK_W / 2), hWalk / 2, mid + sz * (CELL / 2 - WALK_W / 2));
          walks.push(g);
        }
      }
    }

    // ---------- yo'l belgilari ----------
    const dashGeo = new THREE.BoxGeometry(0.16, 0.012, 2.6);
    const dashMats = [];
    for (let k = -N; k <= N; k++) {
      const c = lineAt(k);
      for (let s = -N; s < N; s++) {
        const z0 = lineAt(s) + ROAD_W;
        const z1 = lineAt(s) + CELL - ROAD_W;
        for (let z = z0; z < z1; z += 6) {
          // shimol-janub: markaziy shtrix (sariq ikki chiziq) + polosa chiziqlari
          dashMats.push({ x: c - 0.16, y: 0.008, z, rot: 0, color: 1 });
          dashMats.push({ x: c + 0.16, y: 0.008, z, rot: 0, color: 1 });
          dashMats.push({ x: c - HALF / 2, y: 0.008, z, rot: 0, color: 0 });
          dashMats.push({ x: c + HALF / 2, y: 0.008, z, rot: 0, color: 0 });
          // sharq-g'arb
          dashMats.push({ x: z, y: 0.008, z: c - 0.16, rot: Math.PI / 2, color: 1 });
          dashMats.push({ x: z, y: 0.008, z: c + 0.16, rot: Math.PI / 2, color: 1 });
          dashMats.push({ x: z, y: 0.008, z: c - HALF / 2, rot: Math.PI / 2, color: 0 });
          dashMats.push({ x: z, y: 0.008, z: c + HALF / 2, rot: Math.PI / 2, color: 0 });
        }
      }
    }
    // zebra (piyodalar o'tish joyi)
    const zebra = [];
    for (let i = -N; i <= N; i++) for (let j = -N; j <= N; j++) {
      const cx = lineAt(i), cz = lineAt(j);
      for (const dir of [0, Math.PI / 2]) {
        for (const sgn of [-1, 1]) {
          for (let n = -3; n <= 3; n++) {
            const off = HALF + 2.2;
            const t = n * 1.05;
            if (dir === 0) zebra.push({ x: cx + t, z: cz + sgn * off, rot: 0 });
            else zebra.push({ x: cx + sgn * off, z: cz + t, rot: Math.PI / 2 });
          }
        }
      }
    }

    // ---------- kvartallar ----------
    const bRng = rng(7331);
    for (let i = -N; i < N; i++) {
      for (let j = -N; j < N; j++) {
        const cx = lineAt(i) + CELL / 2;
        const cz = lineAt(j) + CELL / 2;
        const r = rng((i + 97) * 7919 + (j + 97) * 104729);
        const roll = r();
        const blockG = new THREE.Group();
        blockG.position.set(cx, 0, cz);
        let kind = 'buildings';
        if (roll < 0.13) kind = 'park';
        else if (roll < 0.22) kind = 'parking';
        this.blocks.push({ cx, cz, kind, inner: CELL / 2 - FREE });
        this._curBlock = { cx, cz };
        this._buildBlock(blockG, kind, r, bRng);
        this.group.add(blockG);
        this.chunks.push({ group: blockG, cx, cz, r: CELL * 0.8 });
      }
    }

    // ---------- yig'ish (merge) ----------
    const roadMesh = new THREE.Mesh(mergeGeometries(segs, false), M.road);
    roadMesh.receiveShadow = true;
    roadMesh.name = 'roads';
    this.group.add(roadMesh);

    const walkMesh = new THREE.Mesh(mergeGeometries(walks, false), M.walk);
    walkMesh.receiveShadow = true; walkMesh.castShadow = false;
    this.group.add(walkMesh);

    const curbMesh = new THREE.Mesh(mergeGeometries(curbs, false), M.curb);
    curbMesh.receiveShadow = true; curbMesh.castShadow = true;
    this.group.add(curbMesh);

    // shtrixlar — InstancedMesh (2 ta draw call)
    const white = dashMats.filter((d) => d.color === 0);
    const yellow = dashMats.filter((d) => d.color === 1);
    const mkInst = (arr, mat) => {
      const inst = new THREE.InstancedMesh(dashGeo, mat, arr.length);
      const m = new THREE.Matrix4(); const q = new THREE.Quaternion();
      const up = new THREE.Vector3(0, 1, 0);
      arr.forEach((d, i) => {
        q.setFromAxisAngle(up, d.rot);
        m.compose(new THREE.Vector3(d.x, d.y, d.z), q, new THREE.Vector3(1, 1, 1));
        inst.setMatrixAt(i, m);
      });
      inst.instanceMatrix.needsUpdate = true;
      inst.receiveShadow = true; inst.frustumCulled = true;
      return inst;
    };
    this.group.add(mkInst(white, M.paintWhite));
    this.group.add(mkInst(yellow, M.paintYellow));

    const zGeo = new THREE.BoxGeometry(0.62, 0.012, 3.4);
    const zInst = new THREE.InstancedMesh(zGeo, M.paintWhite, zebra.length);
    {
      const m = new THREE.Matrix4(); const q = new THREE.Quaternion(); const up = new THREE.Vector3(0, 1, 0);
      zebra.forEach((d, i) => {
        q.setFromAxisAngle(up, d.rot);
        m.compose(new THREE.Vector3(d.x, 0.009, d.z), q, new THREE.Vector3(1, 1, 1));
        zInst.setMatrixAt(i, m);
      });
      zInst.instanceMatrix.needsUpdate = true; zInst.receiveShadow = true;
      this.group.add(zInst);
    }

    // ---------- yo'l detallari: lyuk, zovur panjaralari, to'xtash chizig'i ----------
    const rr = rng(4242);
    const manholes = [];
    const drains = [];
    const stops = [];
    for (let k = -N; k <= N; k++) {
      const c = lineAt(k);
      for (let s = -N; s < N; s++) {
        const z0 = lineAt(s) + ROAD_W;
        const z1 = lineAt(s) + CELL - ROAD_W;
        for (let t = z0 + 6; t < z1; t += 18) {
          // shimol-janub yo'l: lyuk polosa o'rtasida
          if (rr() > 0.55) manholes.push({ x: c + (rr() > 0.5 ? 4.5 : -4.5), z: t, r: rr() * Math.PI });
          // zovur panjaralari bordyur yonida
          if (rr() > 0.4) drains.push({ x: c + HALF - 0.55, z: t + 3, rot: 0 });
          if (rr() > 0.4) drains.push({ x: c - HALF + 0.55, z: t + 3, rot: 0 });
          // sharq-g'arb yo'l
          if (rr() > 0.55) manholes.push({ x: t, z: c + (rr() > 0.5 ? 4.5 : -4.5), r: rr() * Math.PI });
          if (rr() > 0.4) drains.push({ x: t + 3, z: c + HALF - 0.55, rot: Math.PI / 2 });
          if (rr() > 0.4) drains.push({ x: t + 3, z: c - HALF + 0.55, rot: Math.PI / 2 });
        }
        // to'xtash chizig'i (chorraha oldidan)
        stops.push({ x: c + 4.5, z: lineAt(s) + ROAD_W + 0.9, rot: 0 });
        stops.push({ x: lineAt(s) + CELL - ROAD_W - 0.9, z: c - 4.5, rot: Math.PI / 2 });
      }
    }
    {
      const mh = new THREE.CylinderGeometry(0.36, 0.36, 0.03, 12);
      const inst = new THREE.InstancedMesh(mh, M.grate, manholes.length);
      const m = new THREE.Matrix4(); const q = new THREE.Quaternion();
      manholes.forEach((p, i) => {
        q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), p.r);
        m.compose(new THREE.Vector3(p.x, 0.012, p.z), q, new THREE.Vector3(1, 1, 1));
        inst.setMatrixAt(i, m);
      });
      inst.instanceMatrix.needsUpdate = true; inst.receiveShadow = true;
      this.group.add(inst);

      const dg = new THREE.BoxGeometry(0.42, 0.03, 0.9);
      const dinst = new THREE.InstancedMesh(dg, M.grate, drains.length);
      drains.forEach((p, i) => {
        q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), p.rot);
        m.compose(new THREE.Vector3(p.x, 0.013, p.z), q, new THREE.Vector3(1, 1, 1));
        dinst.setMatrixAt(i, m);
      });
      dinst.instanceMatrix.needsUpdate = true; dinst.receiveShadow = true;
      this.group.add(dinst);

      const sg = new THREE.BoxGeometry(0.36, 0.012, 4.6);
      const sinst = new THREE.InstancedMesh(sg, M.paintWhite, stops.length);
      stops.forEach((p, i) => {
        q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), p.rot);
        m.compose(new THREE.Vector3(p.x, 0.01, p.z), q, new THREE.Vector3(1, 1, 1));
        sinst.setMatrixAt(i, m);
      });
      sinst.instanceMatrix.needsUpdate = true; sinst.receiveShadow = true;
      this.group.add(sinst);
    }

    this._buildLamps(M, N);
    this._buildTrafficLights(M, N);
    this._buildSkyline(M);
  }

  _buildBlock(blockG, kind, r, bRng) {
    const M = materials();
    // kollayderlar dunyo koordinatasida bo'lishi kerak (geometriya lokada)
    const bcx = this._curBlock ? this._curBlock.cx : 0;
    const bcz = this._curBlock ? this._curBlock.cz : 0;
    const inner = CELL / 2 - FREE;         // 46 m — kvartal ichining yarim o'lchami
    if (kind === 'park') {
      const g = new THREE.PlaneGeometry(inner * 2 - 4, inner * 2 - 4);
      g.rotateX(-Math.PI / 2);
      uvScale(g, (inner * 2) / 4, (inner * 2) / 4);
      g.translate(0, 0.05, 0);
      const mesh = new THREE.Mesh(g, M.grass);
      mesh.receiveShadow = true;
      blockG.add(mesh);
      // park yo'lakchasi
      const wg = new THREE.PlaneGeometry(inner * 2 - 8, 3.2);
      wg.rotateX(-Math.PI / 2);
      uvScale(wg, (inner * 2) / 3.2, 1);
      const wp = new THREE.Mesh(wg, M.walk);
      wp.position.y = 0.07; wp.receiveShadow = true;
      blockG.add(wp);
      return;
    }
    if (kind === 'parking') {
      const g = new THREE.PlaneGeometry(inner * 2 - 2, inner * 2 - 2);
      g.rotateX(-Math.PI / 2);
      uvScale(g, (inner * 2) / 6.5, (inner * 2) / 6.5);
      const mesh = new THREE.Mesh(g, M.road);
      mesh.receiveShadow = true; mesh.position.y = 0.045;
      blockG.add(mesh);
      const stalls = [];
      const sg = new THREE.BoxGeometry(0.12, 0.012, 5);
      const step = 2.8;
      const span = inner * 2 - 10;
      for (let x = -span / 2; x <= span / 2; x += step) {
        stalls.push({ x, z: -inner + 8 });
        stalls.push({ x, z: inner - 8 });
      }
      const inst = new THREE.InstancedMesh(sg, M.paintWhite, stalls.length);
      const m = new THREE.Matrix4();
      stalls.forEach((s, i) => { m.makeTranslation(s.x, 0.055, s.z); inst.setMatrixAt(i, m); });
      inst.instanceMatrix.needsUpdate = true;
      blockG.add(inst);
      return;
    }

    // ---------------- binolar: me'moriy detallar bilan ----------------
    // material bo'yicha alohida bucketlar (har biri BITTA draw call bo'ladi)
    const buckets = {
      glass: [], office: [], concrete: [],
      window: [], shop: [], frame: [], metal: [], awning: [], sign: [],
    };
    const sides = 4;
    for (let s = 0; s < sides; s++) {
      const nB = 2 + Math.floor(r() * 2);
      for (let b = 0; b < nB; b++) {
        const w = rand(r, 14, 26);
        const d = rand(r, 13, 20);
        const t = (b - (nB - 1) / 2) * rand(r, 27, 32);
        const setback = rand(r, 2.5, 5);
        const hRoll = r();
        let h, mat;
        if (hRoll > 0.86) { h = rand(r, 46, 92); mat = 'glass'; }
        else if (hRoll > 0.5) { h = rand(r, 18, 42); mat = 'office'; }
        else { h = rand(r, 9, 26); mat = 'concrete'; }
        let x = 0, z = 0, rot = 0;
        const dist = inner - setback - d / 2;
        if (s === 0) { x = t; z = -dist; rot = 0; }
        else if (s === 1) { x = t; z = dist; rot = 0; }
        else if (s === 2) { z = t; x = -dist; rot = Math.PI / 2; }
        else { z = t; x = dist; rot = Math.PI / 2; }
        const bw = (rot === 0) ? w : d;      // X bo'ylab o'lcham
        const bd = (rot === 0) ? d : w;      // Z bo'ylab o'lcham
        if (Math.abs(x) + bw / 2 > inner - 1 || Math.abs(z) + bd / 2 > inner - 1) continue;
        const tile = mat === 'glass' ? 9 : mat === 'office' ? 11 : 6.5;
        const geo = boxUV(bw, h, bd, tile);
        geo.translate(x, h / 2, z);
        const tint = mat === 'concrete' ? rand(r, 0.72, 1.06) : rand(r, 0.86, 1.04);
        bakeAO(geo, tint, mat === 'glass' ? 26 : 14, 0.55);
        buckets[mat].push(geo);
        this.staticBoxes.push({ x: x + bcx, z: z + bcz, hx: bw / 2, hz: bd / 2, h, kind: 'building' });
        this._facade(buckets, { x, z, bw, bd, h, s, mat, tint, r });
        // yon tomonlar: ko'chadan o'tayotganda bo'sh devor ko'rinmasin
        this._facade(buckets, { x, z, bw, bd, h, s: (s + 1) % 4, mat, tint, r, light: true });
        this._facade(buckets, { x, z, bw, bd, h, s: (s + 3) % 4, mat, tint, r, light: true });
      }
    }
    // markazdagi baland minora
    if (r() > 0.62) {
      const w = rand(r, 18, 26), d = rand(r, 18, 26), h = rand(r, 50, 110);
      const ox = rand(r, -6, 6), oz = rand(r, -6, 6);
      const geo = boxUV(w, h, d, 9);
      geo.translate(ox, h / 2, oz);
      const tint = rand(r, 0.9, 1.05);
      bakeAO(geo, tint, 30, 0.6);
      buckets.glass.push(geo);
      this.staticBoxes.push({ x: ox + bcx, z: oz + bcz, hx: w / 2, hz: d / 2, h, kind: 'tower' });
      // minorada ham deraza to'ri (ikki tomondan)
      for (const side of [0, 1, 2, 3]) {
        this._facade(buckets, { x: ox, z: oz, bw: w, bd: d, h, s: side, mat: 'glass', tint, r, tower: true, light: side > 1 });
      }
    }

    for (const [key, geos] of Object.entries(buckets)) {
      if (!geos.length) continue;
      const merged = mergeGeometries(geos, false);
      if (!merged) continue;
      const matKey = key === 'window' ? 'windowGlass'
        : key === 'shop' ? 'shopGlass'
          : key === 'metal' ? 'metalDetail'
            : key === 'concrete' ? 'concrete' : key;
      const mesh = new THREE.Mesh(merged, M[matKey]);
      mesh.castShadow = (key !== 'window' && key !== 'shop');
      mesh.receiveShadow = true;
      blockG.add(mesh);
    }
  }

  // ---- bino fasadi: chuqurchaga kirgan derazalar, ramka, sill, balkon,
  // ---- tom detallari, do'kon vitrinasi, lavha, eshik va zinapoya ----
  _facade(buckets, cfg) {
    const { x, z, bw, bd, h, s, mat, tint, r } = cfg;
    const floorH = 3.15;
    const floors = clampInt(Math.round(h / floorH), 2, cfg.tower ? 12 : 10);
    const isFront = { 0: -1, 1: 1 }[s] ?? null;         // front = -Z yoki +Z
    const isSideX = (s === 2 || s === 3);
    const faceW = isSideX ? bd : bw;                    // fasad kengligi (tangent)
    const sign = isSideX ? (s === 2 ? -1 : 1) : (s === 0 ? -1 : 1);
    const wallOffZ = sign * (bd / 2);
    const wallOffX = sign * (bw / 2);

    // fasad tekisligidagi nuqta -> dunyo (blok ichidagi lokal) koordinata
    const place = (u, y, out) => (isSideX
      ? [x + wallOffX + sign * out, y, z + u]
      : [x + u, y, z + wallOffZ + sign * out]);

    const glassy = (mat === 'glass');
    // light = yon/yordamchi fasad: faqat deraza chuqurchasi (ramka/sill/balkonsiz),
    // shuning uchun 4 tomonga ham deraza qo'yish byudjetga sig'adi.
    const light = !!cfg.light;
    const colPitch = glassy ? 2.7 : 3.1;
    const cols = light
      ? clampInt(Math.floor((faceW - 2.4) / (colPitch * 1.45)), 1, 4)
      : clampInt(Math.floor((faceW - 2.4) / colPitch), 1, 6);
    const winW = glassy ? 2.1 : 1.45;
    const winH = 1.55;
    const shopH = (!light && h >= 9 && r() > 0.3) ? 3.4 : 0;

    const pushBox = (bucket, w, hh, dd, cx, cy, cz, extraTint = 1) => {
      const g = boxUV(w, hh, dd, 1.6);
      g.translate(cx, cy, cz);
      bakeAO(g, tint * extraTint, 14, 0.7);
      buckets[bucket].push(g);
    };

    // --- do'kon qatori (birinchi qavat) ---
    if (shopH) {
      const sw = faceW * 0.86;
      const [gx, gy, gz] = place(0, shopH * 0.5, 0.09);
      pushBox('shop', isSideX ? 0.1 : sw, shopH * 0.82, isSideX ? sw : 0.1, gx, gy, gz, 0.85);
      // soyabon
      const [ax, ay, az] = place(0, shopH + 0.15, 0.75);
      pushBox('awning', isSideX ? 1.3 : sw * 1.02, 0.12, isSideX ? sw * 1.02 : 1.3, ax, ay, az);
      // lavha
      const [nx, ny, nz] = place(0, shopH + 0.62, 0.16);
      pushBox('sign', isSideX ? 0.14 : sw * 0.6, 0.52, isSideX ? sw * 0.6 : 0.14, nx, ny, nz);
      // eshik
      const [dx2, dy2, dz2] = place(faceW * 0.3, 1.18, 0.13);
      pushBox('metal', isSideX ? 0.12 : 1.2, 2.35, isSideX ? 1.2 : 0.12, dx2, dy2, dz2, 0.55);
      // zinapoya
      const [sx, sy, sz] = place(faceW * 0.3, 0.08, 0.45);
      pushBox('concrete', isSideX ? 0.9 : 2.2, 0.16, isSideX ? 2.2 : 0.9, sx, sy, sz, 0.9);
    }

    // --- derazalar (chuqurcha + ramka + sill) ---
    const rowStart = shopH ? Math.ceil(shopH / floorH) : 0;
    for (let row = rowStart; row < floors; row++) {
      const cy = row * floorH + floorH * 0.55;
      if (cy > h - 1.2) break;
      for (let c = 0; c < cols; c++) {
        const u = (c - (cols - 1) / 2) * ((faceW - 2.2) / Math.max(cols - 1, 1));
        // ramka (devor sirtidan biroz chiqadi)
        if (!light) {
          // ramka (devor sirtidan biroz chiqadi)
          const [fx, fy, fz] = place(u, cy, 0.05);
          pushBox('frame', isSideX ? 0.12 : winW + 0.2, winH + 0.2, isSideX ? winW + 0.2 : 0.12, fx, fy, fz, glassy ? 0.7 : 1.0);
        }
        // oyna (0.16 m ichkariga botgan — haqiqiy chuqurcha)
        const [wx, wy, wz] = place(u, cy, -0.16);
        pushBox('window', isSideX ? 0.06 : winW, winH, isSideX ? winW : 0.06, wx, wy, wz, glassy ? 0.6 : 0.8);
        if (!light) {
          // sill
          const [lx, ly, lz] = place(u, cy - winH / 2 - 0.08, 0.10);
          pushBox('frame', isSideX ? 0.2 : winW + 0.34, 0.09, isSideX ? winW + 0.34 : 0.2, lx, ly, lz, 0.92);
        }
      }
    }

    // --- balkonlar (har 2-qavatda, markaziy o'qda) ---
    if (!light && !cfg.tower && floors >= 4 && r() > 0.55) {
      const balc = 1;
      for (let row = 1; row < floors - 1; row += 2) {
        const cy = row * floorH + floorH * 0.35;
        const u = (r() - 0.5) * (faceW * 0.45);
        const [bx, by, bz] = place(u, cy, 0.62);
        pushBox('frame', isSideX ? 1.25 : 2.5, 0.14, isSideX ? 2.5 : 1.25, bx, by, bz, 0.95);
        const [rx, ry, rz] = place(u, cy + 0.5, 1.2);
        pushBox('metal', isSideX ? 0.06 : 2.5, 0.95, isSideX ? 2.5 : 0.06, rx, ry, rz, 0.9);
      }
    }

    // --- tom detallari: parapet + konditsioner + suv baki + antenna ---
    const py = h + 0.45;
    const pp = 0.28;
    pushBox('frame', bw + 0.2, 0.9, pp, x, py, z - bd / 2, 0.9);
    pushBox('frame', bw + 0.2, 0.9, pp, x, py, z + bd / 2, 0.9);
    pushBox('frame', pp, 0.9, bd + 0.2, x - bw / 2, py, z, 0.9);
    pushBox('frame', pp, 0.9, bd + 0.2, x + bw / 2, py, z, 0.9);
    const nAC = 1 + Math.floor(r() * 3);
    for (let i = 0; i < nAC; i++) {
      pushBox('metal', 1.3, 0.85, 0.95,
        x + (r() - 0.5) * (bw - 3), h + 0.42, z + (r() - 0.5) * (bd - 3), 0.95);
    }
    if (r() > 0.6) {
      const g = new THREE.CylinderGeometry(0.75, 0.75, 1.5, 10);
      g.translate(x + (r() - 0.5) * (bw - 3), h + 0.75, z + (r() - 0.5) * (bd - 3));
      bakeAO(g, tint * 0.9, 14, 0.9);
      buckets.metal.push(g);
    }
    if (h > 30) {
      const g = new THREE.CylinderGeometry(0.05, 0.05, 3.2, 5);
      g.translate(x, h + 1.6, z);
      bakeAO(g, tint, 14, 0.95);
      buckets.metal.push(g);
    }
  }

  _buildLamps(M, N) {
    const poleGeo = new THREE.CylinderGeometry(0.09, 0.13, 8.4, 8);
    const armGeo = new THREE.BoxGeometry(2.1, 0.12, 0.16);
    const headGeo = new THREE.BoxGeometry(0.85, 0.16, 0.34);
    const positions = [];
    for (let k = -N; k <= N; k++) {
      const c = k * CELL;
      for (const side of [-1, 1]) {
        for (let s = -N; s < N; s++) {
          const z0 = s * CELL + ROAD_W;
          const z1 = s * CELL + CELL - ROAD_W;
          for (let z = z0 + 12; z < z1; z += 34) {
            positions.push({ x: c + side * (HALF + 1.1), z, rot: side > 0 ? Math.PI : 0 });
            positions.push({ x: z, z: c + side * (HALF + 1.1), rot: side > 0 ? -Math.PI / 2 : Math.PI / 2 });
          }
        }
      }
    }
    const n = positions.length;
    const poles = new THREE.InstancedMesh(poleGeo, M.metal, n);
    const arms = new THREE.InstancedMesh(armGeo, M.metal, n);
    const heads = new THREE.InstancedMesh(headGeo, M.lampGlass, n);
    const m = new THREE.Matrix4(); const q = new THREE.Quaternion();
    const up = new THREE.Vector3(0, 1, 0); const one = new THREE.Vector3(1, 1, 1);
    positions.forEach((p, i) => {
      q.setFromAxisAngle(up, p.rot);
      m.compose(new THREE.Vector3(p.x, 4.2, p.z), q, one); poles.setMatrixAt(i, m);
      const ox = Math.sin(p.rot + Math.PI / 2) * 1.0, oz = Math.cos(p.rot + Math.PI / 2) * 1.0;
      m.compose(new THREE.Vector3(p.x + ox, 8.35, p.z + oz), q, one); arms.setMatrixAt(i, m);
      m.compose(new THREE.Vector3(p.x + ox * 1.75, 8.28, p.z + oz * 1.75), q, one); heads.setMatrixAt(i, m);
    });
    for (const inst of [poles, arms, heads]) {
      inst.instanceMatrix.needsUpdate = true;
      inst.castShadow = true; inst.frustumCulled = true;
      this.group.add(inst);
    }
    this.lampHeads = heads;
  }

  _buildTrafficLights(M, N) {
    const poleGeo = new THREE.CylinderGeometry(0.11, 0.13, 4.6, 8);
    const boxGeo = new THREE.BoxGeometry(0.4, 1.15, 0.32);
    const lampGeo = new THREE.SphereGeometry(0.13, 10, 8);
    const spots = [];
    for (let i = -N; i <= N; i++) for (let j = -N; j <= N; j++) {
      const cx = i * CELL, cz = j * CELL;
      for (const [dx, dz, rot] of [[1, 1, -3 * Math.PI / 4], [-1, -1, Math.PI / 4], [1, -1, 3 * Math.PI / 4], [-1, 1, -Math.PI / 4]]) {
        spots.push({ x: cx + dx * (HALF + 1.5), z: cz + dz * (HALF + 1.5), rot });
      }
    }
    const n = spots.length;
    const poles = new THREE.InstancedMesh(poleGeo, M.metal, n);
    const boxes = new THREE.InstancedMesh(boxGeo, M.darkMetal, n);
    const lamps = new THREE.InstancedMesh(lampGeo, new THREE.MeshStandardMaterial({
      color: 0x111111, emissive: 0xffffff, emissiveIntensity: 1.2, roughness: 0.4, metalness: 0,
    }), n * 3);
    const m = new THREE.Matrix4(); const q = new THREE.Quaternion(); const one = new THREE.Vector3(1, 1, 1);
    const up = new THREE.Vector3(0, 1, 0);
    const color = new THREE.Color();
    spots.forEach((p, i) => {
      q.setFromAxisAngle(up, p.rot);
      m.compose(new THREE.Vector3(p.x, 2.3, p.z), q, one); poles.setMatrixAt(i, m);
      m.compose(new THREE.Vector3(p.x, 4.05, p.z), q, one); boxes.setMatrixAt(i, m);
      for (let li = 0; li < 3; li++) {
        const y = 4.45 - li * 0.32;
        m.compose(new THREE.Vector3(p.x, y, p.z), q, one);
        lamps.setMatrixAt(i * 3 + li, m);
        lamps.setColorAt(i * 3 + li, color.setHex(0x333333));
      }
    });
    poles.instanceMatrix.needsUpdate = true; boxes.instanceMatrix.needsUpdate = true;
    lamps.instanceMatrix.needsUpdate = true;
    if (lamps.instanceColor) lamps.instanceColor.needsUpdate = true;
    poles.castShadow = true;
    this.group.add(poles); this.group.add(boxes); this.group.add(lamps);
    this.tlLamps = lamps;
    this.tlCount = n;
  }

  // uzoq fon: tuman ichida shahar silueti (qo'shimcha poligon yo'q)
  _buildSkyline(M) {
    const geos = [];
    const r = rng(99173);
    const R = this.radius * 1.35;
    for (let i = 0; i < 150; i++) {
      const a = r() * Math.PI * 2;
      const dist = R + rand(r, -120, 320);
      const w = rand(r, 16, 34), d = rand(r, 16, 34), h = rand(r, 20, 95);
      const g = boxUV(w, h, d, 12);
      g.translate(Math.cos(a) * dist, h / 2, Math.sin(a) * dist);
      bakeAO(g, rand(r, 0.7, 1), 40, 0.8);
      geos.push(g);
    }
    const mesh = new THREE.Mesh(mergeGeometries(geos, false), M.concrete);
    mesh.castShadow = false; mesh.receiveShadow = false;
    this.group.add(mesh);
  }

  // svetofor holati (yashil → sariq → qizil)
  update(dt, time) {
    if (!this.tlLamps) return;
    const cycle = 12;                       // sekund
    const ph = Math.floor(time / cycle) % 3;
    const color = new THREE.Color();
    const ON = [0xd81f1f, 0xe0b41a, 0x22c55e];
    const OFF = [0x2a1111, 0x2a2410, 0x0d2417];
    for (let i = 0; i < this.tlCount; i++) {
      const on = ph;                       // 0 qizil, 1 sariq, 2 yashil
      for (let li = 0; li < 3; li++) {
        const lit = (li === on);
        this.tlLamps.setColorAt(i * 3 + li, color.setHex(lit ? ON[li] : OFF[li]));
      }
    }
    if (this.tlLamps.instanceColor) this.tlLamps.instanceColor.needsUpdate = true;
  }

  // masofa bo'yicha culling (LOD o'rniga — qurilma yuklamasini tejaydi)
  cull(x, z, dist = 420) {
    for (const ch of this.chunks) {
      const dx = ch.cx - x, dz = ch.cz - z;
      ch.group.visible = dx * dx + dz * dz < dist * dist;
    }
  }

  dispose() {
    this.group.traverse((o) => {
      if (o.isMesh || o.isInstancedMesh) {
        o.geometry?.dispose?.();
      }
    });
  }
}
