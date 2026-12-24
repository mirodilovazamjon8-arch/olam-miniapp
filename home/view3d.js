// Olam HOME — 3D ko'rinish. Yagona modeldan avtomatik quriladi (2D bilan bog'liq). Birlik: metr.
// 2-bosqich: materiallar (devor/fasad/hovli teksturalari), kun/tun, chiroqlar, sifat (Low/Medium/High),
// HD render, ochiladigan eshiklar, zina teshiklari, yurish rejimi uchun ilgaklar.
import * as THREE from '../pet/three.module.min.js';
import { FLOOR_MATS, ROOM_TYPES, wallLen, pointInPoly, bbox, itemCorners } from './model.js?v=h3';
import { byKind } from './catalog.js?v=h3';
import { buildItem, M } from './furniture3d.js?v=h3';

const lowEnd = (navigator.hardwareConcurrency || 4) <= 4 || matchMedia('(max-width: 700px)').matches;
const rng = seed => { let i = seed; return () => (i = (i * 16807) % 2147483647) / 2147483647; };
const hashStr = s => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 100000; return h + 13; };
const canvasTex = (draw, size, seed) => {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); draw(g, rng(seed));
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / size, 1 / size); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
};
const shadeHex = (hex, k) => { const c = new THREE.Color(hex); c.multiplyScalar(k); return '#' + c.getHexString(); };

// ---------------------------------------------------------------- pol teksturasi
const texCache = new Map();
function floorTex(mat) {
  if (texCache.has(mat)) return texCache.get(mat);
  const base = (FLOOR_MATS[mat] || FLOOR_MATS.laminate).color;
  let size = 1;
  if (mat === 'parquet' || mat === 'laminate' || mat === 'wood_dark') size = mat === 'parquet' ? 1.2 : 1.6;
  else if (mat === 'tile' || mat === 'stone') size = mat === 'tile' ? 1.2 : 1.6; else if (mat === 'marble') size = 2;
  const t = canvasTex((g, rnd) => {
    g.fillStyle = base; g.fillRect(0, 0, 256, 256);
    if (mat === 'parquet' || mat === 'laminate' || mat === 'wood_dark') {
      for (let r = 0; r < 8; r++) { const off = rnd() * 256; for (let k = -1; k < 2; k++) { g.fillStyle = `rgba(${rnd() > .5 ? '255,255,255' : '0,0,0'},${.04 + rnd() * .07})`; g.fillRect(off + k * 256 * .5, r * 32, 128, 32); } g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(0, r * 32, 256, 1.5); g.fillRect(off % 256, r * 32, 1.5, 32); g.fillRect((off + 128) % 256, r * 32, 1.5, 32); }
      for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(0,0,0,${rnd() * .05})`; g.fillRect(rnd() * 256, rnd() * 256, 20 + rnd() * 40, 1); }
    } else if (mat === 'tile' || mat === 'stone') {
      const n = mat === 'tile' ? 4 : 3;
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = `rgba(${rnd() > .5 ? '255,255,255' : '0,0,0'},${rnd() * .06})`; g.fillRect(i * 256 / n, j * 256 / n, 256 / n, 256 / n); }
      g.strokeStyle = 'rgba(80,70,60,.35)'; g.lineWidth = 2; for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * 256 / n, 0); g.lineTo(i * 256 / n, 256); g.moveTo(0, i * 256 / n); g.lineTo(256, i * 256 / n); g.stroke(); }
    } else if (mat === 'marble') {
      g.strokeStyle = 'rgba(120,115,130,.22)';
      for (let i = 0; i < 9; i++) { g.lineWidth = .5 + rnd() * 1.5; g.beginPath(); let x = rnd() * 256, y = 0; g.moveTo(x, y); while (y < 256) { x += (rnd() - .5) * 30; y += 10 + rnd() * 20; g.lineTo(x, y); } g.stroke(); }
      g.strokeStyle = 'rgba(0,0,0,.12)'; g.strokeRect(0, 0, 256, 256);
    } else { for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(${rnd() > .5 ? '255,255,255' : '0,0,0'},${rnd() * .08})`; g.fillRect(rnd() * 256, rnd() * 256, 2, 2); } }
  }, size, mat.length * 977 + 13);
  const m = new THREE.MeshStandardMaterial({ map: t, roughness: mat === 'marble' ? .22 : mat === 'tile' ? .45 : .8, metalness: 0 });
  texCache.set(mat, m); return m;
}

// ---------------------------------------------------------------- devor / fasad / hovli teksturalari (UV = metr)
const PAT = {
  plaster: [1.6, (g, rnd, c) => { g.fillStyle = c; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${rnd() > .5 ? '255,255,255' : '0,0,0'},${rnd() * .045})`; const r = 2 + rnd() * 9; g.beginPath(); g.arc(rnd() * 256, rnd() * 256, r, 0, 7); g.fill(); } }],
  wallpaper: [.64, (g, rnd, c) => { g.fillStyle = c; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,.22)' : 'rgba(0,0,0,.05)'; g.fillRect(i * 32, 0, 16, 256); } g.fillStyle = 'rgba(124,58,237,.10)'; for (let y = 16; y < 256; y += 32) for (let x = 24; x < 256; x += 32) { g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); } }],
  brick: [1, (g, rnd, c) => { g.fillStyle = shadeHex(c, .78); g.fillRect(0, 0, 256, 256); for (let r = 0; r < 16; r++) for (let i = -1; i < 5; i++) { const x = i * 64 + (r % 2 ? 32 : 0); g.fillStyle = shadeHex(c, .9 + rnd() * .2); g.fillRect(x + 2, r * 16 + 2, 60, 12); } }],
  wood: [1.2, (g, rnd, c) => { g.fillStyle = c; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 8; i++) { g.fillStyle = `rgba(${rnd() > .5 ? '255,255,255' : '0,0,0'},${.03 + rnd() * .08})`; g.fillRect(i * 32, 0, 32, 256); g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(i * 32, 0, 1.5, 256); } for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(0,0,0,${rnd() * .06})`; g.fillRect(rnd() * 256, rnd() * 256, 1, 18 + rnd() * 40); } }],
  siding: [1.2, (g, rnd, c) => { g.fillStyle = c; g.fillRect(0, 0, 256, 256); for (let r = 0; r < 10; r++) { const y = r * 25.6; g.fillStyle = `rgba(0,0,0,${.05 + rnd() * .05})`; g.fillRect(0, y, 256, 25.6); g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(0, y + 24, 256, 1.6); g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(0, y, 256, 2); } }],
  tile: [.8, (g, rnd, c) => { g.fillStyle = c; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = `rgba(255,255,255,${rnd() * .18})`; g.fillRect(i * 64 + 2, j * 64 + 2, 60, 60); } g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = 2; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, 256); g.moveTo(0, i * 64); g.lineTo(256, i * 64); g.stroke(); } }],
  stone: [1.6, (g, rnd, c) => { g.fillStyle = shadeHex(c, .7); g.fillRect(0, 0, 256, 256); let y = 0; while (y < 256) { const h = 30 + rnd() * 26; let x = -rnd() * 40; while (x < 256) { const w = 40 + rnd() * 60; g.fillStyle = shadeHex(c, .82 + rnd() * .3); g.beginPath(); g.roundRect(x + 3, y + 3, w - 6, h - 6, 6); g.fill(); x += w; } y += h; } }],
  concrete: [2, (g, rnd, c) => { g.fillStyle = c; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(${rnd() > .5 ? '255,255,255' : '0,0,0'},${rnd() * .06})`; g.fillRect(rnd() * 256, rnd() * 256, 2, 2); } g.strokeStyle = 'rgba(0,0,0,.12)'; g.lineWidth = 1.5; g.strokeRect(0, 0, 256, 128); g.strokeRect(0, 128, 256, 128); g.fillStyle = 'rgba(0,0,0,.18)'; for (const [x, y] of [[32, 32], [224, 32], [32, 160], [224, 160], [32, 96], [224, 96], [32, 224], [224, 224]]) { g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); } }],
  panel: [2.4, (g, rnd, c) => { g.fillStyle = c; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { g.fillStyle = `rgba(${rnd() > .5 ? '255,255,255' : '0,0,0'},${rnd() * .06})`; g.fillRect(i * 128 + 3, j * 128 + 3, 122, 122); } g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, 0, 256, 3); g.fillRect(0, 128, 256, 3); g.fillRect(0, 0, 3, 256); g.fillRect(128, 0, 3, 256); }],
  grass: [2, (g, rnd, c) => { g.fillStyle = c; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 2200; i++) { g.strokeStyle = `rgba(${rnd() > .45 ? '255,255,230' : '0,40,0'},${rnd() * .12})`; g.lineWidth = 1; const x = rnd() * 256, y = rnd() * 256; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - .5) * 4, y - 3 - rnd() * 6); g.stroke(); } }],
  gravel: [1.2, (g, rnd, c) => { g.fillStyle = shadeHex(c, .85); g.fillRect(0, 0, 256, 256); for (let i = 0; i < 1600; i++) { g.fillStyle = shadeHex(c, .7 + rnd() * .5); g.beginPath(); g.ellipse(rnd() * 256, rnd() * 256, 1.5 + rnd() * 3, 1 + rnd() * 2.5, rnd() * 3, 0, 7); g.fill(); } }],
  paving: [1.2, (g, rnd, c) => { g.fillStyle = shadeHex(c, .72); g.fillRect(0, 0, 256, 256); for (let r = 0; r < 8; r++) for (let i = -1; i < 5; i++) { const x = i * 64 + (r % 2 ? 32 : 0); g.fillStyle = shadeHex(c, .88 + rnd() * .22); g.fillRect(x + 2, r * 32 + 2, 60, 28); } }],
  soil: [1.6, (g, rnd, c) => { g.fillStyle = c; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(${rnd() > .5 ? '255,240,220' : '20,10,0'},${rnd() * .12})`; g.fillRect(rnd() * 256, rnd() * 256, 2 + rnd() * 2, 2); } }]
};
const surfCache = new Map();
function surfMat(kind, color, rough = .92) {
  const key = kind + color + rough; if (surfCache.has(key)) return surfCache.get(key);
  let m;
  if (!PAT[kind]) m = new THREE.MeshStandardMaterial({ color, roughness: rough });
  else { const [size, fn] = PAT[kind]; m = new THREE.MeshStandardMaterial({ map: canvasTex((g, rnd) => fn(g, rnd, color), size, hashStr(key)), roughness: kind === 'tile' ? .4 : rough }); }
  surfCache.set(key, m); return m;
}
const FACADE_PAT = { plaster: 'plaster', brick: 'brick', stone: 'stone', wood: 'siding', panel: 'panel', concrete: 'concrete' };
const GROUND_COL = { grass: null, gravel: '#bdb6a8', paving: '#c9c3b8', soil: '#7a5a3c' };
// quti (devor bo'lagi) UV larini metrga o'tkazish: teksturalar devor uzunligi bo'yicha to'g'ri takrorlanadi
function worldUV(geo, ox, oy) {
  const pos = geo.attributes.position, nor = geo.attributes.normal, uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) + ox, y = pos.getY(i) + oy, z = pos.getZ(i), nx = Math.abs(nor.getX(i)), ny = Math.abs(nor.getY(i));
    if (ny > .5) uv.setXY(i, x, z); else if (nx > .5) uv.setXY(i, z, y); else uv.setXY(i, x, y);
  }
  uv.needsUpdate = true; return geo;
}

// ---------------------------------------------------------------- chiroqlar
const LAMP = { ceiling_lamp: [14, 9, '#ffe2b0', -.12], floor_lamp: [7, 7, '#ffd9a0', -.25], table_lamp: [3.5, 5, '#ffd9a0', -.1], wall_lamp: [5, 6, '#ffdcaa', 0], olamp: [16, 13, '#ffe6b8', -.2], glight: [3, 5, '#ffe6b8', -.05], fireplace: [5, 6, '#ff9a4a', -.6] };
const QUALITY = { low: { pr: 1, shadow: 0, lamps: 2, env: false }, medium: { pr: 1.5, shadow: lowEnd ? 1024 : 2048, lamps: 6, env: false }, high: { pr: 2, shadow: lowEnd ? 2048 : 4096, lamps: 12, env: true } };
const lerpC = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), Math.max(0, Math.min(1, t)));

export class View3D {
  constructor(host, cb = {}, o = {}) {
    this.host = host; this.cb = cb; this.opts = { allFloors: true, hideWalls: false, section: false, walk: false, lights: true };
    this.renderer = new THREE.WebGLRenderer({ antialias: !lowEnd || devicePixelRatio < 2, powerPreference: 'high-performance', preserveDrawingBuffer: !!o.preserve });
    this.renderer.shadowMap.enabled = true; this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping; this.renderer.toneMappingExposure = 1.05;
    host.appendChild(this.renderer.domElement); this.renderer.domElement.className = 'v3d';
    this.scene = new THREE.Scene(); this.scene.background = new THREE.Color('#eef0fb'); this.scene.fog = new THREE.Fog('#eef0fb', 80, 260);
    this.camera = new THREE.PerspectiveCamera(45, 1, .1, 800);
    this.hemi = new THREE.HemisphereLight('#ffffff', '#cbc3dd', 1.25); this.scene.add(this.hemi);
    const sun = this.sun = new THREE.DirectionalLight('#fff6e8', 2.2); sun.castShadow = true; sun.shadow.bias = -0.0004; sun.shadow.normalBias = .02;
    this.scene.add(sun, sun.target);
    this.root = new THREE.Group(); this.scene.add(this.root);
    this.selBox = new THREE.Box3Helper(new THREE.Box3(), new THREE.Color('#7c3aed')); this.selBox.visible = false; this.scene.add(this.selBox);
    this.orb = { target: new THREE.Vector3(), theta: -.7, phi: 1.0, r: 25 }; this.goal = null;
    this.ray = new THREE.Raycaster(); this.dirty = true; this.live = false; this.lastT = performance.now();
    this.doors = new Map(); this.doorOpen = new Map(); this.lampList = []; this.lampPool = []; this.time = 13; this.walk = null;
    this.setQuality(o.quality || 'medium', true);
    this._bind(); this.resize();
    if (!o.static) { this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(host); }
  }
  get O() { return this.opts.walk ? { ...this.opts, allFloors: true, hideWalls: false, section: false } : this.opts; }
  setProject(p, fi) { this.p = p; this.fi = fi; this.rebuild(); }
  setOptions(o) { Object.assign(this.opts, o); this.rebuild(); }
  setSelection(sel) { this.sel = sel; this._updSel(); this.dirty = true; }
  start() { if (this.live) return; this.live = true; this.lastT = performance.now(); const loop = () => { if (!this.live) return; requestAnimationFrame(loop); this._tick(); }; loop(); }
  stop() { this.live = false; }
  resize() { const w = this.host.clientWidth || 1, h = this.host.clientHeight || 1; this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); this.dirty = true; }
  dispose() { this.stop(); this.ro?.disconnect(); this._clear(); this.envTex?.dispose(); this.renderer.dispose(); try { this.renderer.forceContextLoss(); } catch { } this.renderer.domElement.remove(); }

  // ---------------------------------------------------------------- sifat va yorug'lik
  setQuality(q, init) {
    const Q = QUALITY[q] ? q : 'medium', c = QUALITY[Q]; this.quality = Q;
    this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, lowEnd ? Math.min(1.5, c.pr) : c.pr));
    this.renderer.shadowMap.enabled = c.shadow > 0; this.renderer.shadowMap.type = Q === 'high' ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
    this.sun.castShadow = c.shadow > 0;
    if (c.shadow) { this.sun.shadow.mapSize.set(c.shadow, c.shadow); if (this.sun.shadow.map) { this.sun.shadow.map.dispose(); this.sun.shadow.map = null; } }
    // chiroqlar puli (soni o'zgarmas — shader qayta kompilyatsiyasiz kun/tun almashadi)
    this.lampPool.forEach(l => this.scene.remove(l)); this.lampPool = [];
    for (let i = 0; i < c.lamps; i++) { const l = new THREE.PointLight('#ffe2b0', 0, 8, 2); l.castShadow = false; this.scene.add(l); this.lampPool.push(l); }
    if (c.env) this._loadEnv(); else this.scene.environment = null;
    if (!init) { this.scene.traverse(o => { if (o.material) [].concat(o.material).forEach(m => m.needsUpdate = true); }); this.resize(); this._placeLamps(); this._applyLight(); }
    this.dirty = true;
  }
  async _loadEnv() {
    try {
      if (!this.envTex) { const { RoomEnvironment } = await import('../pet/RoomEnvironment.js'); const pm = new THREE.PMREMGenerator(this.renderer); this.envTex = pm.fromScene(new RoomEnvironment(), .04).texture; pm.dispose(); }
      if (this.quality === 'high') { this.scene.environment = this.envTex; this.scene.environmentIntensity = .35; this.dirty = true; }
    } catch (e) { console.warn('env', e); }
  }
  setTime(h) { this.time = ((+h % 24) + 24) % 24; this._applyLight(); this.dirty = true; }
  get nightK() { const t = (this.time - 6) / 12, el = Math.sin(Math.PI * t); return 1 - Math.max(0, Math.min(1, (el + .08) / .35)); }
  _applyLight() {
    const t = (this.time - 6) / 12, el = Math.sin(Math.PI * t), day = Math.max(0, Math.min(1, (el + .08) / .35)), night = 1 - day;
    const c = this._sunC || { cx: 0, cz: 0, R: 15 }, az = Math.PI * (Math.min(1.1, Math.max(-.1, t)) - .5) * 1.1;
    const elev = day > 0 ? Math.max(.12, Math.asin(Math.max(.05, el))) : 1.0, R = c.R;
    if (day > 0.02) {
      this.sun.position.set(c.cx + Math.sin(az) * Math.cos(elev) * R * 2, Math.sin(elev) * R * 2, c.cz + Math.cos(az) * Math.cos(elev) * R * 1.4 + R * .6);
      this.sun.color.copy(lerpC('#ff9a5a', '#fff6e8', el * 2.6)); this.sun.intensity = 2.4 * Math.pow(day, 1.3);
    } else { this.sun.position.set(c.cx - R * .6, R * 2, c.cz + R * .9); this.sun.color.set('#a9bcff'); this.sun.intensity = .75; }
    this.sun.target.position.set(c.cx, 0, c.cz);
    this.hemi.intensity = .42 + .83 * day; this.hemi.color.copy(lerpC('#7383c4', '#ffffff', day)); this.hemi.groundColor.copy(lerpC('#2a2640', '#cbc3dd', day));
    const dusk = Math.max(0, 1 - Math.abs(el) / .3) * (day > 0 ? 1 : .6);
    const bg = lerpC('#18204a', '#eef0fb', day).lerp(new THREE.Color('#f3b98f'), dusk * .55);
    this.scene.background.copy(bg); this.scene.fog.color.copy(bg);
    this.renderer.toneMappingExposure = 1.05 - .1 * night;
    const on = this.opts.lights ? Math.max(.08, night) : 0;
    this.lampPool.forEach(l => { l.intensity = (l.userData.base || 0) * on; });
    this.dirty = true;
  }
  _placeLamps() {
    const fi = this.fi || 0, list = [...this.lampList].sort((a, b) => (a.fi === fi ? 0 : 1) - (b.fi === fi ? 0 : 1) || (a.pri - b.pri));
    this.lampPool.forEach((l, i) => { const L = list[i]; if (!L) { l.userData.base = 0; l.intensity = 0; return; } l.position.set(L.x, L.y, L.z); l.color.set(L.col); l.distance = L.dist; l.userData.base = L.int; });
  }

  levelY(fi) { let y = 0; for (let i = 0; i < fi; i++) y += (this.p.floors[i].height || 280) / 100 + .2; return y; }
  _clear() {
    this.root.traverse(o => { if (o.geometry && !o.geometry.userData.shared) { if (!['BoxGeometry', 'CylinderGeometry', 'SphereGeometry', 'ConeGeometry'].includes(o.geometry.type) || o.userData.own) o.geometry.dispose(); } });
    this.root.clear(); this.itemObj = new Map(); this.doors = new Map(); this.lampList = []; this.wallMeshes = [];
  }
  rebuild() {
    if (!this.p) return; this._clear(); const p = this.p, O = this.O;
    const floors = O.allFloors ? p.floors.map((f, i) => i) : [this.fi];
    const topVisible = Math.max(...floors);
    const bb = this._bbox(); const cx = (bb.x0 + bb.x1) / 200, cz = (bb.y0 + bb.y1) / 200;
    const ground = new THREE.Mesh(new THREE.CircleGeometry(Math.max(60, bb.w / 100 * 3), 48), M(this.opts.walk ? '#cfd8c4' : '#e4e1ee', { r: 1 }));
    ground.rotation.x = -Math.PI / 2; ground.position.set(cx, -.03, cz); ground.receiveShadow = true; this.root.add(ground);
    if (p.site) {
      const kind = p.site.ground || 'grass', col = GROUND_COL[kind] || p.site.grass || '#8cc56b';
      const m = new THREE.Mesh(this._shapeGeo(p.site.poly), surfMat(kind, kind === 'grass' ? (p.site.grass || '#8cc56b') : col, 1)); m.rotation.x = -Math.PI / 2; m.position.y = -.015; m.receiveShadow = true; m.userData.sel = { type: 'site', id: 'site', fi: 0 }; this.root.add(m);
    }
    for (const fi of floors) this._buildFloor(p.floors[fi], fi, fi === topVisible);
    if (O.allFloors && !O.hideWalls && !O.section && p.roof?.type !== 'none' && topVisible === p.floors.length - 1) this._buildRoof(p.floors[topVisible], this.levelY(topVisible) + (p.floors[topVisible].height || 280) / 100);
    const R = Math.max(12, Math.hypot(bb.w, bb.h) / 100 * .75); this._sunC = { cx, cz, R };
    const sc = this.sun.shadow.camera; sc.left = sc.bottom = -R; sc.right = sc.top = R; sc.near = .5; sc.far = R * 6; sc.updateProjectionMatrix();
    for (const d of this.doors.values()) this._poseDoor(d);
    this._placeLamps(); this._applyLight(); this._updSel(); this.dirty = true;
  }
  _bbox() { const pts = []; this.p.floors.forEach(f => { f.walls.forEach(w => pts.push(w.a, w.b)); f.rooms.forEach(r => pts.push(...r.poly)); f.items.forEach(i => pts.push({ x: i.x, y: i.y })); }); if (this.p.site) pts.push(...this.p.site.poly); return pts.length ? bbox(pts) : { x0: -300, y0: -300, x1: 300, y1: 300, w: 600, h: 600 }; }
  _back(c) { this._bm = this._bm || {}; return this._bm[c] || (this._bm[c] = new THREE.MeshStandardMaterial({ color: c, roughness: 1, side: THREE.BackSide })); }
  _shapeGeo(poly, holes = []) {
    const s = new THREE.Shape(poly.map(q => new THREE.Vector2(q.x / 100, -q.y / 100)));
    for (const h of holes) if (h.every(q => pointInPoly(q, poly))) s.holes.push(new THREE.Path(h.map(q => new THREE.Vector2(q.x / 100, -q.y / 100))));
    return new THREE.ShapeGeometry(s);
  }
  stairsOf(fi) { const f = this.p.floors[fi]; return f ? f.items.filter(i => i.kind === 'stairs') : []; }

  _buildFloor(f, fi, isTop) {
    const y0 = this.levelY(fi), grp = new THREE.Group(); grp.position.y = y0; this.root.add(grp);
    const p = this.p, O = this.O, facade = surfMat(FACADE_PAT[p.facade?.mat] || 'plain', p.facade?.color || '#f4f1ea', .9);
    const holesBelow = fi > 0 ? this.stairsOf(fi - 1).map(itemCorners) : [], holesHere = this.stairsOf(fi).map(itemCorners);
    for (const r of f.rooms) {
      const g = this._shapeGeo(r.poly, holesBelow);
      const fl = new THREE.Mesh(g, floorTex(r.floor || (ROOM_TYPES[r.type] || ROOM_TYPES.room).floor)); fl.rotation.x = -Math.PI / 2; fl.position.y = .005; fl.receiveShadow = true; fl.userData.sel = { type: 'room', id: r.id, fi }; grp.add(fl);
      const slab = new THREE.Mesh(g, this._back('#d9d4e6')); slab.rotation.x = -Math.PI / 2; slab.position.y = -.002; grp.add(slab);
      const open = ['balcony', 'terrace'].includes(r.type);
      if (!open && !O.hideWalls && !O.section && (!isTop || O.allFloors)) {
        const ce = new THREE.Mesh(holesHere.length && fi < p.floors.length - 1 ? this._shapeGeo(r.poly, holesHere) : g, this._back(r.ceil || '#fbfaf8')); ce.rotation.x = -Math.PI / 2; ce.position.y = (f.height || 280) / 100; grp.add(ce);
      }
    }
    const cap = O.hideWalls ? 0.08 : O.section ? 1.15 : Infinity;
    for (const w of f.walls) {
      const L = wallLen(w) / 100; if (L < .02) continue;
      const t = (w.t || 15) / 100, ux = (w.b.x - w.a.x) / 100 / L, uy = (w.b.y - w.a.y) / 100 / L;
      const roomAt = sgn => { const mx = (w.a.x + w.b.x) / 2, my = (w.a.y + w.b.y) / 2, q = { x: mx - uy * sgn * ((w.t || 15) / 2 + 8), y: my + ux * sgn * ((w.t || 15) / 2 + 8) }; return f.rooms.find(r => pointInPoly(q, r.poly)); };
      const r1 = roomAt(1), r2 = roomAt(-1), isOpen = r => r && ['balcony', 'terrace'].includes(r.type);
      const railing = (r1 || r2) && (!r1 || isOpen(r1)) && (!r2 || isOpen(r2));
      const extra = fi < p.floors.length - 1 && cap === Infinity ? .2 : 0;
      const H = railing ? Math.min(cap, 1.05) : Math.min(cap, (w.h || f.height || 280) / 100 + extra);
      const side = sgn => { const r = sgn > 0 ? r1 : r2; return r && !isOpen(r) ? surfMat(r.wallTex || 'plain', r.wall || '#f7f5f2', .92) : facade; };
      const mats = [facade, facade, M('#d8d2e6'), M('#d8d2e6'), side(1), side(-1)];
      const ops = f.openings.filter(o => o.wall === w.id).map(o => ({ o, s: (o.off - o.w / 2) / 100, e: (o.off + o.w / 2) / 100 })).sort((a, b) => a.s - b.s);
      const wg = new THREE.Group(); wg.position.set(w.a.x / 100, 0, w.a.y / 100); wg.rotation.y = Math.atan2(-uy, ux); wg.userData.sel = { type: 'wall', id: w.id, fi }; grp.add(wg);
      const piece = (s, e, yb, yt) => { if (e - s < .005 || yt - yb < .005) return; const cx = (s + e) / 2, cy = (yb + yt) / 2; const m = new THREE.Mesh(worldUV(new THREE.BoxGeometry(e - s, yt - yb, t), cx, cy), mats); m.userData.own = true; m.position.set(cx, cy, 0); m.castShadow = m.receiveShadow = true; wg.add(m); this.wallMeshes.push(m); };
      let cur = -t / 2;
      for (const { o, s, e } of ops) {
        piece(cur, s, 0, H);
        const sill = (o.sill || 0) / 100, top = sill + (o.h || 210) / 100;
        if (sill > 0) piece(s, e, 0, Math.min(sill, H));
        if (top < H) piece(s, e, top, H);
        if (H > sill + .1) this._opening(wg, o, s, e, sill, Math.min(top, H), t, fi, { w, ux, uy, y0 });
        cur = e;
      }
      piece(cur, L + t / 2, 0, H);
    }
    for (const it of f.items) {
      const c = byKind[it.kind]; if (!c) continue;
      if ((O.hideWalls && c.wall) || ((O.hideWalls || O.section) && c.ceil)) continue;
      const o = buildItem(it);
      const elev = c.ceil ? (f.height || 280) / 100 - it.h / 100 : (it.elev || 0) / 100;
      o.position.set(it.x / 100, elev, it.y / 100); o.rotation.y = -(it.rot || 0) * Math.PI / 180;
      o.userData.sel = { type: 'item', id: it.id, fi }; grp.add(o); this.itemObj.set(it.id, o);
      const lp = LAMP[it.kind];
      if (lp) { const hy = c.ceil ? (f.height || 280) / 100 + lp[3] : elev + it.h / 100 + lp[3]; this.lampList.push({ x: it.x / 100, y: y0 + Math.max(.3, hy), z: it.y / 100, int: lp[0], dist: lp[1], col: lp[2], fi, pri: c.ceil ? 0 : 1 }); }
    }
  }
  _opening(wg, o, s, e, sill, top, t, fi, info) {
    const g = new THREE.Group(); g.userData.sel = { type: 'opening', id: o.id, fi }; wg.add(g);
    const W = e - s, H = top - sill, fr = .05, cx = (s + e) / 2;
    const frameM = M(o.kind === 'door' ? (o.frame || '#efe9df') : (o.frame || '#ffffff'), { r: .5 });
    const B = (mat, w, h, d, x, y, z, parent = g) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.userData.own = true; m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m; };
    B(frameM, fr, H, t + .02, s + fr / 2, sill + H / 2, 0); B(frameM, fr, H, t + .02, e - fr / 2, sill + H / 2, 0); B(frameM, W, fr, t + .02, cx, top - fr / 2, 0);
    if (o.kind === 'window') {
      B(frameM, W, fr, t + .06, cx, sill + fr / 2, 0);
      B(M('#a9d4f0', { op: .3, r: .04, m: .2 }), W - fr * 2, H - fr * 2, .012, cx, sill + H / 2, 0).castShadow = false;
      if (W > .9) B(frameM, .04, H - fr * 2, .05, cx, sill + H / 2, 0);
      return;
    }
    // eshik: ochiladigan tabaqalar (pivot) — yurish rejimida ochiladi/yopiladi
    const leafM = M(o.color || (o.style === 'garage' ? '#d9d6de' : '#a37a55'), { r: .6 }), handle = M('#c9ccd2', { m: .7, r: .3 }), sgn = o.flip ? -1 : 1;
    const L = wallLen(info.w) || 1, offM = o.off / 100, wx = info.w.a.x / 100 + info.ux * offM, wz = info.w.a.y / 100 + info.uy * offM;
    const door = { id: o.id, o, fi, x: wx, z: wz, y: info.y0, parts: [], t: this.doorOpen.get(o.id) ? 1 : 0 };
    if (o.style === 'garage') {
      const pg = new THREE.Group(); g.add(pg); for (let i = 0; i < 6; i++) B(leafM, W - fr * 2, (H - fr) / 6 - .01, .04, cx, sill + (H - fr) / 6 * (i + .5), 0, pg);
      door.parts.push({ obj: pg, kind: 'lift', d: H - fr - .05 });
    } else if (o.style === 'sliding') {
      const glass = M('#a9d4f0', { op: .35, r: .05 });
      B(glass, W / 2, H - fr, .02, cx + W / 4 - fr / 2, sill + (H - fr) / 2, .02).castShadow = false;
      const pg = new THREE.Group(); g.add(pg); B(glass, W / 2, H - fr, .02, cx - W / 4 + fr / 2, sill + (H - fr) / 2, -.02, pg).castShadow = false; B(frameM, .03, H - fr, .04, cx - fr / 2, sill + (H - fr) / 2, -.02, pg);
      door.parts.push({ obj: pg, kind: 'slide', d: W / 2 - fr * 1.5 });
    } else {
      const n = o.style === 'double' ? 2 : 1, lw = (W - fr * 2) / n;
      for (let i = 0; i < n; i++) {
        const hx = i ? e - fr : s + fr, dir = i ? -1 : 1, pv = new THREE.Group(); pv.position.set(hx, 0, 0); g.add(pv);
        B(leafM, lw - .01, H - fr - .01, .04, dir * lw / 2, sill + (H - fr) / 2, 0, pv);
        B(handle, .03, .12, .07, dir * (lw - .08), sill + 1.0, 0, pv);
        door.parts.push({ obj: pv, kind: 'swing', ang: (i ? 1 : -1) * sgn * Math.PI * .5 });
      }
    }
    this.doors.set(o.id, door);
  }
  _poseDoor(d) {
    const k = d.t * d.t * (3 - 2 * d.t);
    for (const p of d.parts) { if (p.kind === 'swing') p.obj.rotation.y = p.ang * k; else if (p.kind === 'slide') p.obj.position.x = p.d * k; else if (p.kind === 'lift') p.obj.position.y = p.d * k; }
  }
  isDoorOpen(id) { return !!this.doorOpen.get(id); }
  doorProgress(id) { return this.doors.get(id)?.t ?? (this.doorOpen.get(id) ? 1 : 0); }
  setDoorOpen(id, open) { this.doorOpen.set(id, !!open); this.dirty = true; }
  _buildRoof(f, y) {
    const rs = f.rooms.filter(r => !['balcony', 'terrace'].includes(r.type)); const pts = rs.length ? rs.flatMap(r => r.poly) : f.walls.flatMap(w => [w.a, w.b]); if (!pts.length) return;
    const b = bbox(pts), r = this.p.roof, o = (r.overhang ?? 40) / 100, col = M(r.color || '#6b4f9e', { r: .7 }), fac = M(this.p.facade?.color || '#f4f1ea', { r: .9 });
    const x0 = b.x0 / 100 - o, x1 = b.x1 / 100 + o, z0 = b.y0 / 100 - o, z1 = b.y1 / 100 + o, grp = new THREE.Group(); grp.position.y = y; this.root.add(grp); grp.userData.sel = { type: 'roof', id: 'roof', fi: this.p.floors.length - 1 };
    if (r.type === 'flat') {
      const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, .22, z1 - z0), col); m.position.set((x0 + x1) / 2, .11, (z0 + z1) / 2); m.castShadow = m.receiveShadow = true; grp.add(m);
      for (const [w, d, x, z] of [[x1 - x0, .12, (x0 + x1) / 2, z0 + .06], [x1 - x0, .12, (x0 + x1) / 2, z1 - .06], [.12, z1 - z0, x0 + .06, (z0 + z1) / 2], [.12, z1 - z0, x1 - .06, (z0 + z1) / 2]]) { const pm = new THREE.Mesh(new THREE.BoxGeometry(w, .5, d), fac); pm.position.set(x, .45, z); pm.castShadow = true; grp.add(pm); }
      return;
    }
    const alongX = (x1 - x0) >= (z1 - z0), span = alongX ? z1 - z0 : x1 - x0, h = Math.min(4, span / 2 * Math.tan((r.pitch || 28) * Math.PI / 180));
    const V = (a, b, c) => alongX ? [a, b, c] : [c, b, a];
    const [X0, X1, Z0, Z1] = alongX ? [x0, x1, z0, z1] : [z0, z1, x0, x1], Zm = (Z0 + Z1) / 2, hi = r.type === 'hip' ? span / 2 : 0;
    const A = V(X0, 0, Z0), Bp = V(X1, 0, Z0), Cp = V(X1, 0, Z1), D = V(X0, 0, Z1), R1 = V(X0 + hi, h, Zm), R2 = V(X1 - hi, h, Zm);
    const tri = arr => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(arr.flat(), 3)); g.computeVertexNormals(); return g; };
    const slopes = tri([A, Bp, R2, A, R2, R1, Cp, D, R1, Cp, R1, R2]);
    const ms = new THREE.Mesh(slopes, new THREE.MeshStandardMaterial({ color: col.color, roughness: .7, side: THREE.DoubleSide })); ms.castShadow = ms.receiveShadow = true; grp.add(ms);
    const ends = tri([D, A, R1, Bp, Cp, R2]);
    const me = new THREE.Mesh(ends, new THREE.MeshStandardMaterial({ color: r.type === 'hip' ? col.color : fac.color, roughness: .8, side: THREE.DoubleSide })); me.castShadow = true; grp.add(me);
  }
  _updSel() {
    this.selBox.visible = false; if (!this.sel || !this.root || this.walk) return;
    let obj = null; this.root.traverse(o => { if (!obj && o.userData.sel && o.userData.sel.type === this.sel.type && o.userData.sel.id === this.sel.id) obj = o; });
    if (obj) { this.selBox.box.setFromObject(obj); this.selBox.box.expandByScalar(.02); this.selBox.visible = true; }
  }
  // ---------------------------------------------------------------- kamera
  fit(top = false) {
    this.resize();
    const bb = this._bbox(), cx = (bb.x0 + bb.x1) / 200, cz = (bb.y0 + bb.y1) / 200, size = Math.max(6, Math.hypot(bb.w, bb.h) / 100);
    this.goal = { target: new THREE.Vector3(cx, (this.opts.allFloors ? 0 : this.levelY(this.fi)) + (top ? 0 : 1), cz), r: size * (top ? 1.3 : 1.4) / Math.min(1, Math.max(.45, this.camera.aspect)), phi: top ? .0001 : 0.95, theta: top ? 0 : this.orb.theta };
    this.dirty = true;
  }
  jumpToGoal() { if (this.goal) { const g = this.goal; this.orb.target.copy(g.target); this.orb.r = g.r; this.orb.phi = g.phi; this.orb.theta = g.theta; this.goal = null; } this.dirty = true; }
  _orbitCam() {
    const o = this.orb; o.phi = Math.max(.0001, Math.min(1.52, o.phi)); o.r = Math.max(1.5, Math.min(300, o.r));
    const sp = Math.sin(o.phi);
    this.camera.position.set(o.target.x + o.r * sp * Math.sin(o.theta), o.target.y + o.r * Math.cos(o.phi), o.target.z + o.r * sp * Math.cos(o.theta));
    this.camera.up.set(o.phi < .01 ? -Math.sin(o.theta) : 0, o.phi < .01 ? 0 : 1, o.phi < .01 ? -Math.cos(o.theta) : 0);
    this.camera.lookAt(o.target);
  }
  _tick() {
    const now = performance.now(), dt = Math.min(this.walk ? .1 : .05, (now - this.lastT) / 1000); this.lastT = now;
    for (const d of this.doors.values()) { const tgt = this.doorOpen.get(d.id) ? 1 : 0; if (d.t !== tgt) { d.t = tgt > d.t ? Math.min(1, d.t + dt * 2.2) : Math.max(0, d.t - dt * 2.2); this._poseDoor(d); this.dirty = true; } }
    if (this.walk) { try { this.walk.update(dt); } catch (e) { console.error(e); } this.dirty = true; }
    else {
      const o = this.orb;
      if (this.goal) {
        const g = this.goal, k = .2; o.target.lerp(g.target, k); o.r += (g.r - o.r) * k; o.phi += (g.phi - o.phi) * k; o.theta += (g.theta - o.theta) * k;
        if (Math.abs(g.r - o.r) < .01 && Math.abs(g.phi - o.phi) < .001 && o.target.distanceTo(g.target) < .005) this.goal = null; this.dirty = true;
      }
      if (!this.dirty) return;
      this._orbitCam();
    }
    if (!this.dirty) return; this.dirty = false;
    try { this.renderer.render(this.scene, this.camera); } catch (e) { console.error(e); }
  }
  snapshot() { this.dirty = true; if (!this.walk) this._orbitCam(); this.renderer.render(this.scene, this.camera); return this.renderer.domElement.toDataURL('image/jpeg', .85); }
  // HD render: berilgan o'lchamda bir martalik kadr (UI qotmasligi uchun chaqiruvchi spinner ko'rsatadi)
  renderImage(w = 1920, h = 1080, q = 'high', type = 'image/jpeg') {
    const max = Math.min(this.renderer.capabilities.maxTextureSize || 4096, 4096); const k = Math.min(1, max / Math.max(w, h)); w = Math.round(w * k); h = Math.round(h * k);
    const prevQ = this.quality, size = this.renderer.getSize(new THREE.Vector2()), pr = this.renderer.getPixelRatio(), asp = this.camera.aspect;
    if (q && q !== prevQ) this.setQuality(q);
    this.renderer.setPixelRatio(1); this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    if (!this.walk) this._orbitCam(); this.selBox.visible = false;
    let url = '';
    try { this.renderer.render(this.scene, this.camera); url = this.renderer.domElement.toDataURL(type, .92); } finally {
      if (q && q !== prevQ) this.setQuality(prevQ);
      this.renderer.setPixelRatio(pr); this.renderer.setSize(size.x, size.y, false); this.camera.aspect = asp; this.camera.updateProjectionMatrix(); this._updSel(); this.dirty = true;
    }
    return url;
  }
  async renderHD(w, h, q = 'high', type) {
    const prev = this.quality; if (q !== prev) this.setQuality(q);
    if (QUALITY[q]?.env) await this._loadEnv();
    await new Promise(r => setTimeout(r, 30));
    try { return this.renderImage(w, h, null, type); } finally { if (q !== prev) this.setQuality(prev); }
  }
  // loyihaning 3D rasmini muharrirsiz olish (shablon ko'rinishi, PDF, eksport)
  static snapshotProject(p, w = 960, h = 600, { quality = 'medium', time = 13, fi = 0 } = {}) {
    const host = document.createElement('div'); host.style.cssText = `position:fixed;left:-20000px;top:0;width:${w}px;height:${h}px;pointer-events:none`; document.body.appendChild(host);
    let v; try {
      v = new View3D(host, {}, { quality, static: true }); v.time = time; v.setProject(p, fi); v.fit(false); v.jumpToGoal(); v.orb.theta = -.7; v.orb.r *= .74; v.orb.phi = Math.min(v.orb.phi, 1.0);
      return v.renderImage(w, h, quality);
    } finally { v?.dispose(); host.remove(); }
  }
  _pick(cx, cy) {
    const r = this.renderer.domElement.getBoundingClientRect();
    this.ray.setFromCamera(new THREE.Vector2((cx - r.left) / r.width * 2 - 1, -(cy - r.top) / r.height * 2 + 1), this.camera);
    const hits = this.ray.intersectObjects(this.root.children, true);
    for (const h of hits) { let o = h.object; while (o && !o.userData.sel) o = o.parent; if (o) return { sel: o.userData.sel, point: h.point, obj: o, dist: h.distance }; }
    return null;
  }
  _bind() {
    const el = this.renderer.domElement, pts = new Map(); let mode = null, start = null, moved = false, drag = null, pinch = null;
    el.style.touchAction = 'none';
    el.addEventListener('pointerdown', e => {
      if (this.walk) return;
      el.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); this.goal = null; moved = false;
      if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), m: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } }; mode = 'pinch'; drag = null; return; }
      start = { x: e.clientX, y: e.clientY, theta: this.orb.theta, phi: this.orb.phi };
      mode = (e.button === 2 || e.shiftKey) ? 'pan' : 'orbit';
      const hit = this._pick(e.clientX, e.clientY);
      if (hit && hit.sel.type === 'item' && this.sel?.type === 'item' && this.sel.id === hit.sel.id && this.itemObj.has(hit.sel.id)) {
        const obj = this.itemObj.get(hit.sel.id), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -(obj.parent.position.y + obj.position.y));
        const pt = new THREE.Vector3(); this.ray.ray.intersectPlane(plane, pt);
        drag = { id: hit.sel.id, obj, plane, off: new THREE.Vector3().subVectors(obj.position, new THREE.Vector3(pt.x, 0, pt.z)) }; mode = 'item';
      }
    });
    el.addEventListener('pointermove', e => {
      if (this.walk || !pts.has(e.pointerId)) return; const prev = pts.get(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (mode === 'pinch' && pts.size === 2) {
        const [a, b] = [...pts.values()], d = Math.hypot(a.x - b.x, a.y - b.y), m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
        this.orb.r *= pinch.d / Math.max(10, d); this._pan(m.x - pinch.m.x, m.y - pinch.m.y); pinch = { d, m }; moved = true; this.dirty = true; return;
      }
      if (!start) return; if (Math.hypot(e.clientX - start.x, e.clientY - start.y) > 5) moved = true; if (!moved) return;
      if (mode === 'orbit') { this.orb.theta = start.theta - (e.clientX - start.x) * .008; this.orb.phi = start.phi - (e.clientY - start.y) * .006; }
      else if (mode === 'pan') this._pan(e.clientX - prev.x, e.clientY - prev.y);
      else if (mode === 'item' && drag) {
        const r = el.getBoundingClientRect(); this.ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1), this.camera);
        const pt = new THREE.Vector3(); if (this.ray.ray.intersectPlane(drag.plane, pt)) {
          const nx = (pt.x + drag.off.x) * 100, nz = (pt.z + drag.off.z) * 100; const res = this.cb.onItemDrag?.(drag.id, nx, nz);
          if (res) { drag.obj.position.x = res.x / 100; drag.obj.position.z = res.y / 100; drag.obj.rotation.y = -(res.rot || 0) * Math.PI / 180; this._updSel(); }
        }
      }
      this.dirty = true;
    });
    const up = e => {
      if (!pts.has(e.pointerId)) return; pts.delete(e.pointerId);
      if (mode === 'item' && drag && moved) this.cb.onItemDragEnd?.(drag.id);
      if (!moved && mode !== 'pinch' && start) { const hit = this._pick(e.clientX, e.clientY); this.cb.onSelect?.(hit ? hit.sel : null); }
      if (pts.size === 0) { mode = null; start = null; drag = null; pinch = null; }
      else if (mode === 'pinch') { mode = null; start = null; }
    };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    el.addEventListener('wheel', e => { e.preventDefault(); if (this.walk) return; this.goal = null; this.orb.r *= Math.exp(e.deltaY * .0012); this.dirty = true; }, { passive: false });
    el.addEventListener('contextmenu', e => e.preventDefault());
  }
  _pan(dx, dy) {
    const o = this.orb, k = o.r * .0016, right = new THREE.Vector3(Math.cos(o.theta), 0, -Math.sin(o.theta)), fwd = new THREE.Vector3(-Math.sin(o.theta), 0, -Math.cos(o.theta));
    o.target.addScaledVector(right, -dx * k).addScaledVector(fwd, dy * k); this.dirty = true;
  }
}
export { THREE };
