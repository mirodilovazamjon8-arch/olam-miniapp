// Shahar xaritasi (OpenStreetMap → 3D) — Andijan va boshqa shaharlar.
//
// Ma'lumot: © OpenStreetMap contributors, ODbL 1.0
// Format: racing/maps/<shahar>.json (tools/osm2map.py bilan yasaladi)
//
// Yo'llar — lenta (ribbon), binolar — ekstruziya, suv/park — yassi poligon.
// Hammasi bitta-ikkita meshga birlashtiriladi (mobil uchun muhim).

import * as THREE from 'three';

const ROAD_COLORS = {
  major: 0x4c545c,   // asfalt — yorqin, ko'rinadigan
  mid: 0x565e66,
  minor: 0x626a72,
  walk: 0x8a8272,
};
const BUILDING_COLORS = [
  [0xd8d3c8, 0xc8c2b6, 0xbfb7a8, 0xd2cabb, 0xc4bfb2, 0xb7ad9c, 0xe0dbd0],
];

// ---------------------------------------------------------------------------
// Yo'l lentasi (polyline → quad strip)
// ---------------------------------------------------------------------------
function ribbon(pts, width, y = 0.02) {
  const pos = [];
  const hw = width / 2;
  for (let i = 0; i < pts.length - 1; i++) {
    const [x1, z1] = pts[i];
    const [x2, z2] = pts[i + 1];
    const dx = x2 - x1, dz = z2 - z1;
    const len = Math.hypot(dx, dz) || 1;
    const nx = (-dz / len) * hw, nz = (dx / len) * hw;

    const ax = x1 + nx, az = z1 + nz;
    const bx = x1 - nx, bz = z1 - nz;
    const cx = x2 + nx, cz = z2 + nz;
    const dx2 = x2 - nx, dz2 = z2 - nz;

    // 2 uchburchak (CCW — tepadan qaraganda)
    pos.push(ax, y, az, bx, y, bz, cx, y, cz);
    pos.push(bx, y, bz, dx2, y, dz2, cx, y, cz);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

// ---------------------------------------------------------------------------
// Fasad teksturasi (derazalar) — canvas, tashqi fayl kerak emas
// ---------------------------------------------------------------------------
let _facade = null;
function facadeTexture() {
  if (_facade) return _facade;
  const S = 256;
  const cv = document.createElement('canvas');
  cv.width = cv.height = S;
  const g = cv.getContext('2d');
  g.fillStyle = '#f2efe8';                       // devor: vertex color bilan ko'paytiriladi
  g.fillRect(0, 0, S, S);
  // 2 qatlam × 2 deraza (bitta kafel = 2 qavat balandligi)
  for (let ry = 0; ry < 2; ry++) {
    for (let rx = 0; rx < 2; rx++) {
      const x = rx * 128 + 26, y = ry * 128 + 34;
      g.fillStyle = '#66727c';
      g.fillRect(x, y, 76, 52);
      g.fillStyle = 'rgba(210,228,240,.75)';     // oyna yorug'ligi
      g.fillRect(x + 4, y + 4, 68, 20);
      g.fillStyle = 'rgba(255,255,255,.35)';     // rom
      g.fillRect(x, y + 26, 76, 3);
      g.fillStyle = 'rgba(0,0,0,.14)';           // pol soyasi
      g.fillRect(x - 4, y + 52, 84, 5);
    }
  }
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  t.colorSpace = THREE.SRGBColorSpace;
  _facade = t;
  return t;
}

// ---------------------------------------------------------------------------
// Bino: devorlar + tom
// ---------------------------------------------------------------------------
const TILE_W = 5.2;      // bitta deraza kafeli kengligi (m)
const TILE_H = 6.4;      // ... balandligi (2 qavat)

function extrude(pts, h, color) {
  const c = new THREE.Color(color);
  const wallPos = [], wallUv = [];
  const roofPos = [];
  let run = 0;                                   // perimetr bo'ylab yig'ilgan masofa
  for (let i = 0; i < pts.length; i++) {
    const [x1, z1] = pts[i];
    const [x2, z2] = pts[(i + 1) % pts.length];
    const seg = Math.hypot(x2 - x1, z2 - z1) || 0.0001;
    const u1 = run / TILE_W, u2 = (run + seg) / TILE_W;
    const vT = h / TILE_H;
    // ikki uchburchak (soat miliga qarshi → tashqariga qaraydi)
    wallPos.push(x1, 0, z1, x2, 0, z2, x2, h, z2);
    wallUv.push(u1, 0, u2, 0, u2, vT);
    wallPos.push(x1, 0, z1, x2, h, z2, x1, h, z1);
    wallUv.push(u1, 0, u2, vT, u1, vT);
    run += seg;
  }

  // tom (polygon triangulyatsiya)
  let faces = [];
  try {
    faces = THREE.ShapeUtils.triangulateShape(pts.map(([x, z]) => new THREE.Vector2(x, z)), []);
  } catch { faces = []; }
  for (const [a, b, cc] of faces) {
    roofPos.push(pts[a][0], h, pts[a][1], pts[b][0], h, pts[b][1], pts[cc][0], h, pts[cc][1]);
  }

  const mk = (pos, uv) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    if (uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    const n = pos.length / 3;
    const colors = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      colors[i * 3] = c.r; colors[i * 3 + 1] = c.g; colors[i * 3 + 2] = c.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    g.computeVertexNormals();
    return g;
  };
  return { wall: mk(wallPos, wallUv), roof: roofPos.length ? mk(roofPos, null) : null };
}

// ---------------------------------------------------------------------------
// Tekis poligon (suv, park, yer)
// ---------------------------------------------------------------------------
function flat(pts, y, color) {
  const contour = pts.map(([x, z]) => new THREE.Vector2(x, z));
  let faces = [];
  try {
    faces = THREE.ShapeUtils.triangulateShape(contour, []);
  } catch {
    return null;
  }
  const pos = [];
  for (const [a, b, c] of faces) {
    pos.push(pts[a][0], y, pts[a][1], pts[b][0], y, pts[b][1], pts[c][0], y, pts[c][1]);
  }
  if (!pos.length) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

function mergeInto(list, material) {
  if (!list.length) return null;
  // qo'lda birlashtirish (BufferGeometryUtils'siz)
  let total = 0;
  for (const g of list) total += g.attributes.position.count;
  const pos = new Float32Array(total * 3);
  let hasColor = list[0].attributes.color !== undefined;
  let hasUv = list[0].attributes.uv !== undefined;
  const col = hasColor ? new Float32Array(total * 3) : null;
  const uv = hasUv ? new Float32Array(total * 2) : null;
  let off = 0;
  for (const g of list) {
    const arr = g.attributes.position.array;
    pos.set(arr, off * 3);
    if (hasColor && g.attributes.color) col.set(g.attributes.color.array, off * 3);
    if (hasUv && g.attributes.uv) uv.set(g.attributes.uv.array, off * 2);
    off += g.attributes.position.count;
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  if (hasColor) out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  if (hasUv) out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  out.computeVertexNormals();
  out.computeBoundingSphere();
  return new THREE.Mesh(out, material);
}

// ---------------------------------------------------------------------------
// Asosiy: xaritani sahnaga qurish
// ---------------------------------------------------------------------------
export function createCity(data) {
  const group = new THREE.Group();
  const obstacles = [];          // {x0,z0,x1,z1} — to'qnashuv uchun
  const rnd = (i) => BUILDING_COLORS[0][i % BUILDING_COLORS[0].length];

  // ---- yo'llar ----
  const roadGeos = [[], [], []];   // major / mid / minor
  let maxR = 0;
  for (const r of data.roads || []) {
    const cls = r.c || 'residential';
    const w = r.w || 7;
    const idx = (cls === 'primary' || cls === 'trunk' || cls === 'motorway') ? 0
      : (cls === 'secondary' || cls === 'tertiary') ? 1 : 2;
    roadGeos[idx].push(ribbon(r.p, w));
    for (const [x, z] of r.p) maxR = Math.max(maxR, Math.hypot(x, z));
  }
  const keys = ['major', 'mid', 'minor'];
  roadGeos.forEach((list, i) => {
    const m = mergeInto(list, new THREE.MeshLambertMaterial({
      color: ROAD_COLORS[keys[i]],
      side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2,
    }));
    if (m) { m.receiveShadow = false; group.add(m); }
  });

  // ---- binolar (bo'laklarga bo'lingan: ko'rinmas qismi GPU'ga yuborilmaydi) ----
  const CHUNK = 400;                       // metr
  const chunks = new Map();                // "i,j" → {walls:[], roofs:[]}
  const wallMat = new THREE.MeshLambertMaterial({
    vertexColors: true, map: facadeTexture(),
  });
  const roofMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const buildings = data.buildings || [];
  for (let i = 0; i < buildings.length; i++) {
    const b = buildings[i];
    const h = b.h || 9;
    // to'qnashuv AABB
    let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
    for (const [x, z] of b.p) {
      if (x < x0) x0 = x; if (x > x1) x1 = x;
      if (z < z0) z0 = z; if (z > z1) z1 = z;
    }
    obstacles.push([x0, z0, x1, z1]);
    const key = `${Math.floor((x0 + x1) / 2 / CHUNK)},${Math.floor((z0 + z1) / 2 / CHUNK)}`;
    let bucket = chunks.get(key);
    if (!bucket) { bucket = { walls: [], roofs: [] }; chunks.set(key, bucket); }
    const g = extrude(b.p, h, rnd(i));
    bucket.walls.push(g.wall);
    if (g.roof) bucket.roofs.push(g.roof);
  }
  for (const bucket of chunks.values()) {
    const w = mergeInto(bucket.walls, wallMat);
    if (w) { w.castShadow = false; w.receiveShadow = false; group.add(w); }
    const r = mergeInto(bucket.roofs, roofMat);
    if (r) { r.castShadow = false; r.receiveShadow = false; group.add(r); }
  }

  // ---- parklar / suv ----
  const parks = (data.parks || []).map((p) => flat(p.p, 0.015, 0x5f7d4a)).filter(Boolean);
  const parkMesh = mergeInto(parks, new THREE.MeshLambertMaterial({
    color: 0x5c7a49, side: THREE.DoubleSide,
  }));
  if (parkMesh) group.add(parkMesh);

  const water = (data.water || []).map((w) => flat(w.p, 0.03, 0x2f5f86)).filter(Boolean);
  const waterMesh = mergeInto(water, new THREE.MeshLambertMaterial({
    color: 0x2f6f96, side: THREE.DoubleSide,
  }));
  if (waterMesh) group.add(waterMesh);

  // ---- yer (butun shahar) ----
  const R = Math.max(maxR + 260, 800);
  const groundGeo = new THREE.PlaneGeometry(R * 2.4, R * 2.4);
  const ground = new THREE.Mesh(groundGeo, new THREE.MeshLambertMaterial({ color: 0x8d8f7e }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.02;
  group.add(ground);

  // ---- to'qnashuv uchun fazoviy to'r ----
  const CELL = 40;
  const grid = new Map();
  for (const [x0, z0, x1, z1] of obstacles) {
    const cx0 = Math.floor(x0 / CELL), cx1 = Math.floor(x1 / CELL);
    const cz0 = Math.floor(z0 / CELL), cz1 = Math.floor(z1 / CELL);
    for (let cx = cx0; cx <= cx1; cx++) {
      for (let cz = cz0; cz <= cz1; cz++) {
        const k = `${cx},${cz}`;
        if (!grid.has(k)) grid.set(k, []);
        grid.get(k).push([x0, z0, x1, z1]);
      }
    }
  }

  function blocked(x, z, pad = 1.1) {
    const k = `${Math.floor(x / CELL)},${Math.floor(z / CELL)}`;
    const list = grid.get(k);
    if (!list) return false;
    for (const [x0, z0, x1, z1] of list) {
      if (x > x0 - pad && x < x1 + pad && z > z0 - pad && z < z1 + pad) return true;
    }
    return false;
  }

  return {
    group,
    spawn: data.spawn || [0, 0],
    spawnDir: data.spawnDir || null,
    radius: R,
    blocked,
    stats: {
      roads: (data.roads || []).length,
      buildings: (data.buildings || []).length,
      parks: (data.parks || []).length,
      water: (data.water || []).length,
    },
    dispose() {
      group.traverse((o) => {
        if (o.isMesh) {
          o.geometry.dispose();
          if (Array.isArray(o.material)) o.material.forEach((m) => m.dispose());
          else o.material.dispose();
        }
      });
      group.clear();
    },
  };
}
