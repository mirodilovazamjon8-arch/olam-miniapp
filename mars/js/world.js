// Olam MARS — sayyora: relyef, osmon, shahar, uchastkalar, kristallar
import * as THREE from 'three';
import { mat, mesh, G, label, disposeLabel, house, exterior, shopBuilding, EXT_POS, HOUSE_R, PIECE_H, pet, animatePet, crate } from './models.js?v=21';
export const CROP_UI = { lettuce: ['🥬', 'Salat'], potato: ['🥔', 'Kartoshka'], cucumber: ['🥒', 'Bodring'], tomato: ['🍅', 'Pomidor'], strawberry: ['🍓', 'Qulupnay'], melon: ['🍈', 'Qovun'] };

export const CELL = 34, PLOT = 26, LIMIT = 330;
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// tekis hudud — "kvadratsimon doira" (shahar + atrofdagi tumanlar), tashqarisi tog'lar
export const sq = (x, z) => Math.pow(x ** 4 + z ** 4, 0.25);
// shimoldagi tepalik (relyef)
export const HILL = { x: -100, z0: 192, z1: 272, z2: 292, w: 26, fw: 16, h: 24 };
const ss = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
export function hillAt(x, z) {
  const H = HILL; if (z < H.z0 || Math.abs(x - H.x) > H.w + H.fw) return 0;
  const p = z < H.z1 ? ss((z - H.z0) / (H.z1 - H.z0)) : z < H.z2 ? 1 : 1 - ss((z - H.z2) / 10);
  return H.h * p * (1 - ss((Math.abs(x - H.x) - H.w) / H.fw));
}
export function heightAt(x, z) {
  const r = Math.hypot(x, z);
  const s = smooth(300, 328, sq(x, z));
  if (s <= 0) return hillAt(x, z);
  const n = Math.sin(x * 0.031) * Math.cos(z * 0.027) * 6 + Math.sin(x * 0.011 + z * 0.017) * 9 + Math.sin(z * 0.052 - x * 0.021) * 2.5 + 7;
  return Math.max(s * n + smooth(335, 420, r) * 60, hillAt(x, z));
}

export function buildWorld(scene, renderer) {
  scene.background = new THREE.Color('#e6e9c2');
  scene.fog = new THREE.Fog('#dde1b8', 90, 420);
  // osmon
  const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color('#b8694a') }, mid: { value: new THREE.Color('#eab08a') }, low: { value: new THREE.Color('#f3c9a2') } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 top; uniform vec3 mid; uniform vec3 low; varying vec3 vP; void main(){ float h = vP.y; vec3 c = h > 0.08 ? mix(mid, top, smoothstep(0.08, 0.7, h)) : mix(low, mid, smoothstep(-0.1, 0.08, h)); gl_FragColor = vec4(c, 1.0); }'
  }));
  scene.add(sky);
  const sunDir = new THREE.Vector3(-0.5, 0.75, 0.35).normalize();
  const sun = mesh(new THREE.SphereGeometry(18, 20, 12), new THREE.MeshBasicMaterial({ color: '#fff4dc', fog: false }), sunDir.x * 820, sunDir.y * 820, sunDir.z * 820, scene);
  const moonA = mesh(new THREE.SphereGeometry(10, 14, 10), new THREE.MeshBasicMaterial({ color: '#9b8478', fog: false }), 500, 380, -560, scene);
  const moonB = mesh(new THREE.SphereGeometry(5, 12, 8), new THREE.MeshBasicMaterial({ color: '#b39a8a', fog: false }), -620, 300, -420, scene);
  sky.userData = { sun, moonA, moonB };

  const hemi = new THREE.HemisphereLight('#ffe2c4', '#7a3b22', 1.15); scene.add(hemi);
  const dir = new THREE.DirectionalLight('#fff0dc', 2.1);
  dir.position.copy(sunDir).multiplyScalar(120);
  dir.castShadow = true;
  dir.shadow.mapSize.set(1024, 1024);
  const sc = dir.shadow.camera; sc.left = -45; sc.right = 45; sc.top = 45; sc.bottom = -45; sc.near = 10; sc.far = 300;
  dir.shadow.bias = -0.0008;
  scene.add(dir, dir.target);

  // relyef
  const SIZE = 780, SEG = 156;
  const geo = new THREE.PlaneGeometry(SIZE, SIZE, SEG, SEG); geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position, colors = [];
  const cA = new THREE.Color('#7cc24f'), cB = new THREE.Color('#5ea93f'), cC = new THREE.Color('#a6d95c'), cCity = new THREE.Color('#8fd45a'), tmp = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const h = heightAt(x, z); pos.setY(i, h);
    const r = Math.hypot(x, z);
    const n = (Math.sin(x * 0.19) * Math.cos(z * 0.23) + Math.sin(x * 0.05 + z * 0.08)) * 0.25 + 0.5;
    tmp.copy(cA).lerp(cB, n * 0.8).lerp(cC, Math.max(0, h / 40));
    { const q = sq(x, z); if (q < 300) tmp.lerp(cCity, 0.45 * (1 - smooth(250, 300, q))); }
    colors.push(tmp.r, tmp.g, tmp.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const ground = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 }));
  ground.receiveShadow = true;
  scene.add(ground);

  // yo'llar
  const roadM = mat('#7e7e84', { r: 0.9 }), lineM = mat('#ffffff', { r: 0.55 }), walkM = mat('#e2ddd2', { r: 0.9 });
  const span = CELL * 10;
  for (let k = -5; k <= 5; k++) {
    const p = k * CELL;
    const a = mesh(G.box(span + 8, 0.05, 8), roadM, 0, 0.03, p, scene); a.receiveShadow = true;
    const b = mesh(G.box(8, 0.05, span + 8), roadM, p, 0.031, 0, scene); b.receiveShadow = true;
    mesh(G.box(span + 8, 0.035, 11.4), walkM, 0, 0.018, p, scene).receiveShadow = true;
    mesh(G.box(11.4, 0.035, span + 8), walkM, p, 0.019, 0, scene).receiveShadow = true;
    for (let s = -span / 2; s < span / 2; s += 6) { mesh(G.box(4.2, 0.02, 0.22), lineM, s + 3, 0.065, p, scene); mesh(G.box(0.22, 0.02, 4.2), lineM, p, 0.066, s + 3, scene); }
  }
  // yo'l chiroqlari (asosiy yo'llar bo'ylab)
  for (let k = -4; k <= 4; k++) {
    if (Math.abs(k) < 2) continue;
    const p = k * CELL;
    for (const [x, z] of [[p, 5.6], [5.6, p], [p, -5.6], [-5.6, p]]) { const l = exterior('streetlamp'); l.position.set(x, 0, z); scene.add(l); }
  }
  // markaziy maydon (hub)
  const plaza = mesh(new THREE.CylinderGeometry(30, 30, 0.12, 48), mat('#82cb58', { r: 0.85 }), 0, 0.06, 0, scene); plaza.receiveShadow = true;
  mesh(new THREE.TorusGeometry(30, 0.4, 6, 48), mat('#efe6da'), 0, 0.1, 0, scene).rotation.x = Math.PI / 2;
  const domeGrp = new THREE.Group(); scene.add(domeGrp);
  mesh(new THREE.CylinderGeometry(9, 9.5, 1, 32), mat('#efe6da'), 0, 0.5, 0, domeGrp);
  mesh(new THREE.SphereGeometry(9, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), mat('#9ad7e8', { op: 0.35, r: 0.05, m: 0.5 }), 0, 1, 0, domeGrp);
  mesh(new THREE.CylinderGeometry(1.2, 1.8, 9, 16), mat('#e8a060', { m: 0.3, r: 0.4 }), 0, 5, 0, domeGrp);
  mesh(new THREE.SphereGeometry(1.6, 18, 12), mat('#fff0c8', { e: '#ffc777', ei: 1.2 }), 0, 10.3, 0, domeGrp);
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; mesh(new THREE.SphereGeometry(0.9, 8, 6), mat('#5fbf4a', { flat: true }), Math.cos(a) * 6, 1.6, Math.sin(a) * 6, domeGrp); }
  const welcome = label('🏢 Olam MARS HQ\nMarkaziy shtab · umumiy Mars shahri', { size: 56, scale: 0.024, border: '#e8a060' }); welcome.position.set(0, 35.5, 0); scene.add(welcome);
  // qo'nish maydoni
  mesh(new THREE.CylinderGeometry(4, 4, 0.08, 24), mat('#efe6da'), 0, 0.14, 12, scene);
  mesh(new THREE.TorusGeometry(3.2, 0.12, 6, 24), mat('#e8a060', { e: '#e8a060', ei: 0.4 }), 0, 0.2, 12, scene).rotation.x = Math.PI / 2;

  // toshlar va kraterlar
  const rockGeo = new THREE.DodecahedronGeometry(1, 0);
  const rocks = new THREE.InstancedMesh(rockGeo, mat('#8e8b7d', { flat: true, r: 0.95 }), 520);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3();
  let rs = 7; const rnd = () => ((rs = (rs * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 520; i++) {
    const a = rnd() * Math.PI * 2, cx = Math.cos(a), cz = Math.sin(a), d = (312 + rnd() * 90) / Math.pow(cx ** 4 + cz ** 4, 0.25);
    const x = cx * d, z = cz * d;
    const sz = 0.4 + rnd() * rnd() * 4;
    e.set(rnd() * 3, rnd() * 3, rnd() * 3); q.setFromEuler(e);
    v.set(x, heightAt(x, z) + sz * 0.3, z); s.set(sz, sz * (0.5 + rnd() * 0.6), sz);
    rocks.setMatrixAt(i, m4.compose(v, q, s));
  }
  rocks.castShadow = false; scene.add(rocks);
  for (let i = 0; i < 14; i++) {
    const a = rnd() * Math.PI * 2, cx = Math.cos(a), cz = Math.sin(a), d = (318 + rnd() * 40) / Math.pow(cx ** 4 + cz ** 4, 0.25), r = 4 + rnd() * 6;
    const x = cx * d, z = cz * d;
    const c = mesh(new THREE.TorusGeometry(r, r * 0.22, 6, 20), mat('#8b9377', { flat: true }), x, heightAt(x, z) + 0.2, z, scene);
    c.rotation.x = Math.PI / 2; c.scale.z = 0.35;
  }
  // chang zarralari
  const dustGeo = new THREE.BufferGeometry(); const dp = [];
  for (let i = 0; i < 500; i++) dp.push((Math.random() - 0.5) * 120, Math.random() * 20, (Math.random() - 0.5) * 120);
  dustGeo.setAttribute('position', new THREE.Float32BufferAttribute(dp, 3));
  const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: '#fff3d0', size: 0.18, transparent: true, opacity: 0.55, depthWrite: false }));
  dust.visible = false; // chang zarralari yo'q — toza quyoshli osmon
  scene.add(dust);

  ground.userData.base = Float32Array.from(colors);
  return { sky, dir, dust, ground, hemi, sun, moonA, moonB };
}

// ---------------------------------------------------------------- uchastkalar
const hash = s => { let h = 2166136261; for (const ch of s) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
export class Plots {
  constructor(scene, meId) {
    this.scene = scene; this.meId = meId; this.map = new Map();
    this.stakeM = mat('#efe6da'); this.signM = mat('#f0c46b', { e: '#c98a2e', ei: 0.25 });
  }
  setMe(id) { this.meId = id; for (const p of this.map.values()) this.render(p.data); }
  update(data) { this.render(data); if (data.mt) { const pp = this.map.get(data.mt); if (pp?.data) { pp.key = ''; this.render(pp.data); } } }
  render(d) {
    let p = this.map.get(d.id);
    if (!p) { p = { grp: new THREE.Group() }; p.grp.position.set(d.x, 0, d.z); this.scene.add(p.grp); this.map.set(d.id, p); }
    const key = JSON.stringify([d.owner, d.oname, d.house, d.yard, d.owner === this.meId, d.sale, d.build, d.price, d.pets, d.mg, d.mt, d.shop]);
    p.data = d;
    if (p.key === key) return;
    p.key = key;
    const old = []; p.grp.traverse(o => { if (o.isSprite) old.push(o); }); old.forEach(disposeLabel);
    p.grp.clear(); p.house = null; p.yard = []; p.pets = []; p.shopFx = null;
    const mine = d.owner && d.owner === this.meId;
    if (!d.owner) {
      mesh(G.box(PLOT, 0.05, PLOT), mat('#e8d7a8', { r: 0.95 }), 0, 0.02, 0, p.grp).receiveShadow = true;
      mesh(G.box(PLOT - 2.6, 0.075, PLOT - 2.6), mat('#8fd663', { r: 0.9 }), 0, 0.045, 0, p.grp).receiveShadow = true;
      mesh(G.box(0.18, 1.6, 0.18), this.stakeM, PLOT / 2 - 2, 0.8, PLOT / 2 - 2, p.grp);
      mesh(G.box(1.6, 0.9, 0.08), this.signM, PLOT / 2 - 2, 1.55, PLOT / 2 - 1.95, p.grp);
      for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) mesh(G.box(0.3, 0.5, 0.3), this.stakeM, x * (PLOT / 2 - 0.3), 0.25, z * (PLOT / 2 - 0.3), p.grp);
      const lb = label(`№${d.no || ''} · Sotuvda\n🪙 ${d.price}`, { size: 30, scale: 0.012 }); lb.position.set(PLOT / 2 - 2, 2.9, PLOT / 2 - 2); p.grp.add(lb);
      p.r = 0;
      return;
    }
    const hue = (hash(d.owner) % 360) / 360;
    const tc = mine ? new THREE.Color('#f2daa6') : new THREE.Color().setHSL(hue, 0.42, 0.64);
    const tileM = new THREE.MeshStandardMaterial({ color: tc, roughness: 0.9 });
    mesh(G.box(PLOT, 0.05, PLOT), mat('#e8d7a8', { r: 0.95 }), 0, 0.02, 0, p.grp).receiveShadow = true;
    mesh(G.box(PLOT - 2.6, 0.075, PLOT - 2.6), mat('#8fd663', { r: 0.9 }), 0, 0.045, 0, p.grp).receiveShadow = true;
    const eP = PLOT / 2 - 1.2;
    mesh(G.box(PLOT - 2.4, 0.085, 0.5), tileM, 0, 0.05, eP, p.grp);
    mesh(G.box(PLOT - 2.4, 0.085, 0.5), tileM, 0, 0.05, -eP, p.grp);
    mesh(G.box(0.5, 0.085, PLOT - 2.4), tileM, eP, 0.05, 0, p.grp);
    mesh(G.box(0.5, 0.085, PLOT - 2.4), tileM, -eP, 0.05, 0, p.grp);
    if (d.mt) { // katta yerning ikkinchi qismi
      const lb = label('🧩 Katta yerning qismi\n' + (mine ? 'Sizning yeringiz' : (d.oname || 'Marslik')), { size: 30, scale: 0.012 }); lb.position.set(0, 2.2, 0); p.grp.add(lb);
      p.r = 0; return;
    }
    for (const g of d.mg || []) { // ikki yer orasidagi yo'lni ham qoplaymiz
      const o = this.map.get(g)?.data; if (!o) continue; const dx = o.x - d.x, dz = o.z - d.z, gap = CELL - PLOT + 0.4;
      const horiz = Math.abs(dx) > Math.abs(dz);
      mesh(G.box(horiz ? gap : PLOT, 0.05, horiz ? PLOT : gap), mat('#e8d7a8', { r: 0.95 }), dx / 2, 0.02, dz / 2, p.grp).receiveShadow = true;
      mesh(G.box(horiz ? gap : PLOT - 2.6, 0.075, horiz ? PLOT - 2.6 : gap), mat('#8fd663', { r: 0.9 }), dx / 2, 0.045, dz / 2, p.grp).receiveShadow = true;
    }
    mesh(G.box(4, 0.06, PLOT / 2 - 1), mat('#efe6da', { r: 0.8 }), 0, 0.05, PLOT / 4 + 0.5, p.grp);
    if (d.sale) {
      mesh(G.box(0.18, 1.8, 0.18), this.stakeM, PLOT / 2 - 2, 0.9, PLOT / 2 - 2, p.grp);
      const sl = label(`💰 Sotuvda · №${d.no || ''}\n🪙 ${d.sale}`, { size: 32, scale: 0.013, border: '#f0c46b' }); sl.position.set(PLOT / 2 - 2, 2.9, PLOT / 2 - 2); p.grp.add(sl);
    }
    if (d.house) {
      const h = house(d.house.style === 'custom' ? { ...d.house, _build: d.build || [] } : d.house); h.position.set(0, 0, d.house.style === 'custom' ? 0 : -3);
      h.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
      p.grp.add(h); p.house = h;
      p.r = (HOUSE_R[d.house.style] ?? 7) * ([1, 1.12, 1.24][(d.house.level || 1) - 1] || 1);
      // uy tepasidagi taxta: ustunlar + egasi nomi (@username) — boshqa suzuvchi yorliqlar yo'q (toza ko'rinish)
      // balandlik uyning HAQIQIY o'lchovidan hisoblanadi (qavatli uylarda ham to'g'ri turadi)
      const st = d.house.style;
      const top = new THREE.Box3().setFromObject(h).max.y;
      const hz = st === 'custom' ? 0 : -3;
      for (const sx of [-2.2, 2.2]) mesh(G.box(0.2, 2.4, 0.2), this.stakeM, sx, top + 1.05, hz, p.grp);
      const sign = label('@' + (d.oname || 'marslik'), { size: 58, scale: 0.022, bg: 'rgba(246,243,234,.96)', color: '#c0353a', border: '#e0442a' });
      sign.position.set(0, top + 2.55, hz); p.grp.add(sign);
      // eshik oldidagi nom taxtachasi
      const plate = label('🏠 ' + d.house.name, { size: 30, scale: 0.011, bg: 'rgba(240,196,107,.92)', color: '#1b0e0a', sub: '#3a2a24' }); plate.position.set(2.6, 1.6, PLOT / 2 - 1); p.grp.add(plate);
      mesh(G.box(0.12, 1.1, 0.12), this.stakeM, 2.6, 0.55, PLOT / 2 - 1, p.grp);
    } else {
      const lb = label((mine ? 'Sizning yeringiz' : (d.oname || 'Marslik') + ' yeri') + '\nHali uy qurilmagan', { size: 34, scale: 0.016 });
      lb.position.set(0, 3.5, 0); p.grp.add(lb);
      mesh(G.box(3, 1, 3), mat('#8a5a3c'), -4, 0.5, -3, p.grp); mesh(G.box(2, 0.7, 2), mat('#efe6da'), -4, 1.35, -3, p.grp);
      p.r = 0;
    }
    (d.pets || []).forEach((k, i) => { const g = pet(k); const ax = (i ? -1 : 1) * 4.5, az = PLOT / 2 - 5; g.position.set(ax, 0, az); p.grp.add(g); p.pets.push({ g, ax, az, ph: i * 2.1 + (hash(d.id) % 10) }); });
    (d.yard || []).forEach(([k, x, z, r], i) => { const e = exterior(k); e.position.set(x, 0, z); e.rotation.y = (r || 0) * Math.PI / 4; e.userData.yi = i; e.traverse(o => { if (o.isMesh) o.castShadow = true; }); p.grp.add(e); p.yard.push(e); });
    // o'yinchi do'koni: vitrina (savatlar), nom va narxlar taxtasi
    const ki = (d.yard || []).findIndex(y => y[0] === 'shop');
    if (d.shop && ki >= 0) {
      const e = p.yard[ki], S = d.shop, items = Object.entries(S.it || {}).filter(([, v]) => v[0] > 0);
      items.slice(0, 9).forEach(([k, v], i) => { const c = crate(k, v[0]); if (i < 3) c.position.set(-1.2 + i * 1.2, 1.32, 0.9); else c.position.set(-1.2 + ((i - 3) % 3) * 1.2, (i < 6 ? 1.94 : 2.54), -1.0); e.add(c); });
      const nm = label((S.cr ? '👑 ' : '🏪 ') + S.n + '\n' + (mine ? 'Sizning do‘koningiz' : (d.oname || 'Marslik')) + (S.rb ? ' · 24/7 ochiq' : ''), { size: 36, scale: 0.014, border: S.cr ? '#f0c46b' : '#e8a060' });
      nm.position.set(0, 4.6, 0); e.add(nm);
      const lines = items.length ? items.slice(0, 8).map(([k, v]) => `${(CROP_UI[k] || ['📦'])[0]} ${(CROP_UI[k] || ['', k])[1]} — ${v[1]} 🪙  (${v[0]} ta)`) : ['Hozircha bo‘sh'];
      const bd = label('🛒 Narxlar\n' + lines.join('\n'), { size: 30, scale: 0.011, bg: 'rgba(255,246,232,.95)', color: '#2a140b', sub: '#3a2a24' });
      bd.position.set(0, 3.2, 2.4); bd.visible = false; e.add(bd);
      p.shopFx = { e, bd, wx: d.x + d.yard[ki][1], wz: d.z + d.yard[ki][2] };
    }
  }
  // uyda yashaydigan hayvonlar hovlida aylanib yuradi
  tick(t, cx, cz) {
    for (const p of this.map.values()) {
      const F = p.shopFx; if (F) { const dd = Math.hypot(F.wx - cx, F.wz - cz); F.bd.visible = dd < 8; }
      if (!p.pets?.length || Math.abs(p.data.x - cx) > 90 || Math.abs(p.data.z - cz) > 90) continue;
      for (const q of p.pets) {
        const a = t * 0.35 + q.ph, nx = q.ax + Math.sin(a) * 2.6, nz = q.az + Math.sin(a * 2) * 1.3;
        const dx = nx - q.g.position.x, dz = nz - q.g.position.z, sp = Math.hypot(dx, dz) * 60;
        if (Math.abs(dx) + Math.abs(dz) > 1e-4) q.g.rotation.y = Math.atan2(dx, dz);
        q.g.position.set(nx, 0, nz); animatePet(q.g, Math.min(4, sp), t);
      }
    }
  }
  colliders() {
    const out = [];
    for (const p of this.map.values()) if (p.r) out.push({ x: p.data.x, z: p.data.z - 3 * ((p.data.house?.level || 1) > 1 ? 1.1 : 1), r: p.r });
    return out;
  }
  shopNear(x, z, r) { let best = null, bd = r; for (const p of this.map.values()) { const F = p.shopFx; if (!F) continue; const dd = Math.hypot(F.wx - x, F.wz - z); if (dd < bd) { bd = dd; best = p.data; } } return best; }
  shopPos(id) { const F = this.map.get(id)?.shopFx; return F ? { x: F.wx, z: F.wz } : null; }
  at(x, z) {
    for (const p of this.map.values()) if (Math.abs(x - p.data.x) < PLOT / 2 && Math.abs(z - p.data.z) < PLOT / 2) return p.data;
    return null;
  }
}

// ---------------------------------------------------------------- kristallar
export class Nodes {
  constructor(scene) {
    this.scene = scene; this.list = [];
    this.geo = new THREE.OctahedronGeometry(0.9, 0);
    this.mat = mat('#5fe3ff', { e: '#1fb5e0', ei: 0.9, r: 0.2, m: 0.3 });
    this.baseM = mat('#7a3b22', { flat: true });
  }
  set(nodes, clockSkew) {
    this.skew = clockSkew;
    for (const n of nodes) {
      const g = new THREE.Group();
      const y = heightAt(n.x, n.z);
      g.position.set(n.x, y, n.z);
      mesh(new THREE.DodecahedronGeometry(1.4, 0), this.baseM, 0, 0.3, 0, g).scale.y = 0.5;
      const cr = new THREE.Group(); g.add(cr);
      [[0, 1.6, 0, 1], [0.7, 1.1, 0.3, 0.6], [-0.6, 1.0, -0.3, 0.55]].forEach(([x, yy, z, s]) => { const m = mesh(this.geo, this.mat, x, yy, z, cr); m.scale.set(s * 0.6, s * 1.3, s * 0.6); });
      this.scene.add(g);
      this.list[n.id] = { ...n, g, cr };
    }
  }
  setReady(id, ready) { const n = this.list[id]; if (n) n.ready = ready; }
  isReady(n, now) { return n.ready <= now; }
  update(t, now) {
    for (const n of this.list) { if (!n) continue; const r = n.ready <= now; n.cr.visible = r; if (r) { n.cr.rotation.y = t * 0.8 + n.id; n.cr.position.y = Math.sin(t * 2 + n.id) * 0.15; } }
  }
  nearest(x, z, now, maxD = 5) {
    let best = null, bd = maxD;
    for (const n of this.list) { if (!n || n.ready > now) continue; const d = Math.hypot(n.x - x, n.z - z); if (d < bd) { bd = d; best = n; } }
    return best;
  }
}

export function shops(scene, list) {
  const out = [];
  for (const [k, s] of Object.entries(list)) {
    const b = shopBuilding(k, s.name); b.position.set(s.x, 0, s.z);
    b.rotation.y = Math.atan2(-s.x, -s.z);
    b.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    scene.add(b);
    out.push({ key: k, name: s.name, x: s.x, z: s.z, r: 6.3 });
  }
  return out;
}

// ---- 24: kun/tun sikli va chang bo'roni (hamma o'yinchida bir xil — server vaqti bo'yicha)
const DAY = { bg: new THREE.Color('#e6e9c2'), fog: new THREE.Color('#dde1b8'), top: new THREE.Color('#a8d8e8'), mid: new THREE.Color('#e6ecc6'), low: new THREE.Color('#f5f3d8'), hs: new THREE.Color('#fff6dc'), dir: new THREE.Color('#fffbe9') };
const NIGHT = { bg: new THREE.Color('#4a3048'), fog: new THREE.Color('#5a3c4a'), top: new THREE.Color('#1c1436'), mid: new THREE.Color('#4e3256'), low: new THREE.Color('#8a5458'), hs: new THREE.Color('#c8d2ff'), dir: new THREE.Color('#d0dcff') };
const DUSK = { bg: new THREE.Color('#d9805a'), mid: new THREE.Color('#f09a6a'), low: new THREE.Color('#ffb784') };
const STORM = new THREE.Color('#c48656'), _c = new THREE.Color();
export const DAY_LEN = 1800; // 30 daqiqada bir sutka
export function dayPhase(t) { return ((t % DAY_LEN) + DAY_LEN) % DAY_LEN / DAY_LEN; }
export function stormLevel(t) {
  return 0; // Marsda doim quyosh — bo'ron yo'q
}
export function atmos(W, scene, renderer, t, storm) {
  const a = 0.85, day = 1, dusk = 0; // doimiy quyoshli kun
  const L = (k) => _c.copy(NIGHT[k]).lerp(DAY[k], day);
  const U = W.sky.material.uniforms;
  U.top.value.copy(L('top')); U.mid.value.copy(L('mid')).lerp(DUSK.mid, dusk * 0.6); U.low.value.copy(L('low')).lerp(DUSK.low, dusk * 0.6);
  scene.background.copy(L('bg')).lerp(DUSK.bg, dusk * 0.5);
  scene.fog.color.copy(L('fog')).lerp(DUSK.bg, dusk * 0.4);
  W.hemi.color.copy(L('hs')); W.hemi.intensity = 0.85 + 0.3 * day; W.dir.color.copy(L('dir')); W.dir.intensity = 0.7 + 1.4 * day;
  renderer.toneMappingExposure = 0.95 + 0.1 * day;
  // quyosh osmonda aylanadi
  const sx = Math.sin(a) * 0.8, sy = Math.cos(a) * 0.75 + 0.15;
  W.sun.position.set(-sx * 820, sy * 820, 0.35 * 820); W.sun.visible = sy > -0.1;
  W.moonA.material.color.set(day < 0.4 ? '#e8d8cc' : '#9b8478');
  // chang bo'roni
  if (storm > 0) {
    scene.fog.color.lerp(STORM, storm * 0.85); scene.background.lerp(STORM, storm * 0.8);
    U.mid.value.lerp(STORM, storm * 0.8); U.low.value.lerp(STORM, storm * 0.9); U.top.value.lerp(STORM, storm * 0.6);
  }
  scene.fog.near = 90 - 72 * storm; scene.fog.far = 420 - 310 * storm;
  W.dust.material.size = 0.18 + storm * 0.5; W.dust.material.opacity = 0.55 + storm * 0.35;
  return { day, storm };
}

