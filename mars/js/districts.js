// Olam MARS — tumanlar: markaz (HQ, kafe, favvora, bog', e'lonlar taxtasi, bekatlar),
// Hashamat, Yashil vodiy, Biznes, Poyga, Ijtimoiy markaz
import * as THREE from 'three';
import { mat, mesh, G, label, house, sportsCar, bankTower, policeStation, hospitalBuilding } from './models.js?v=21';

export const DIST = {
  hub: { name: 'Markaz', icon: '🏛️', color: '#e6b18a' },
  lux: { name: 'Hashamat tumani', icon: '💎', color: '#f0c46b' },
  green: { name: 'Yashil vodiy', icon: '🌿', color: '#6cc58a' },
  biz: { name: 'Biznes tumani', icon: '💼', color: '#5d9bd8' },
  social: { name: 'Ijtimoiy markaz', icon: '🎉', color: '#d070c0' },
  race: { name: 'Poyga tumani', icon: '🏁', color: '#c0443a' },
};
// shahar tashqarisidagi tuman hududlari (xarita uchun)
export const ZONES = [
  { k: 'race', x0: -150, z0: -296, x1: 150, z1: -178 },
  { k: 'lux', x0: 178, z0: -172, x1: 290, z1: -6 },
  { k: 'biz', x0: 178, z0: 6, x1: 290, z1: 172 },
  { k: 'green', x0: -290, z0: -172, x1: -178, z1: -6 },
  { k: 'social', x0: -290, z0: 6, x1: -178, z1: 172 },
];
export const TRACK = { cx: 0, cz: -235, L: 90, R: 42, w: 12 };
export const LAKE = { x: -240, z: -110, rx: 26, rz: 16 };
export const DANCE = { x: -225, z: 95, h: 9 };
export const STAGE = { x: -262, z: 95 };
export const STOPS = [[7, -27], [27, 7], [-7, 27], [-27, -7], [176, -18], [176, 18], [-176, -18], [-176, 18], [6, -168]];
export const PHOTOS = [[-205, 140], [-238, 152], [-205, 38], [-15, 11]];
export const BOARD = { x: 0, z: -16 };
// yagona kafe (markazda): stullar — o'tirib ovqatlanish joylari
export const CAFE = { x: 12, z: -12 };
export const CAFE_SEATS = [];
{ const ry = Math.atan2(-CAFE.x, -CAFE.z), cs = Math.cos(ry), sn = Math.sin(ry), W = (lx, lz) => [CAFE.x + lx * cs + lz * sn, CAFE.z - lx * sn + lz * cs];
  for (const tx of [-3, 3]) for (const sx of [-1, 1]) { const [x, z] = W(tx + sx * 1.05, 2.6), [ax, az] = W(tx, 2.6); CAFE_SEATS.push({ x, z, ry: Math.atan2(ax - x, az - z), tx: ax, tz: az }); } }
export const RACEBOARD = { x: 30, z: -235 };
export function districtAt(x, z) {
  for (const zn of ZONES) if (x >= zn.x0 && x <= zn.x1 && z >= zn.z0 && z <= zn.z1) return zn.k;
  if (Math.abs(x) < 170 && Math.abs(z) < 170) {
    const i = Math.floor(x / 34), j = Math.floor(z / 34);
    if (i >= -2 && i <= 1 && j >= -2 && j <= 1) return 'hub';
    return i >= 0 ? (j < 0 ? 'lux' : 'biz') : (j < 0 ? 'green' : 'social');
  }
  return null;
}

const white = () => mat('#efe6da', { r: 0.6 });
const glassM = () => mat('#7fc8dc', { r: 0.08, m: 0.6, op: 0.78 });
const waterM = () => mat('#4fb8d8', { r: 0.1, m: 0.3, e: '#1a6d8a', ei: 0.45 });
const sign = (scene, text, x, z, h = 7, border = '#e8a060', scale = 0.02) => {
  mesh(G.cyl(0.18, 0.22, h, 8), mat('#3a2a24'), x, h / 2, z, scene);
  const sp = label(text, { size: 46, scale, border }); sp.position.set(x, h + 1.4, z); scene.add(sp); return sp;
};

export function buildDistricts(scene) {
  const col = [], spots = [], anim = [];
  const trees = [];
  const add = (x, z, r) => col.push({ x, z, r });

  // ======================================================= MARKAZ
  // Olam MARS HQ — gumbaz ustidan ko'tarilgan shisha minora
  const hq = new THREE.Group(); scene.add(hq);
  mesh(G.cyl(2.3, 2.6, 24, 20), mat('#9ad7e8', { op: 0.55, r: 0.05, m: 0.6 }), 0, 18, 0, hq);
  for (let y = 11; y < 30; y += 3) mesh(G.tor(2.45, 0.12), mat('#f0c46b', { m: 0.7, r: 0.3 }), 0, y, 0, hq).rotation.x = Math.PI / 2;
  mesh(G.cyl(3.4, 3.4, 0.6, 20), white(), 0, 30.3, 0, hq);
  const hqTop = mesh(G.sph(1.3, 16, 10), mat('#fff0c8', { e: '#ffc777', ei: 1.4 }), 0, 31.8, 0, hq);
  const hqRing = mesh(G.tor(4.2, 0.12), mat('#7fe6ff', { e: '#2ab8e8', ei: 1.2 }), 0, 30.6, 0, hq); hqRing.rotation.x = Math.PI / 2;
  anim.push(t => { hqRing.rotation.z = t * 0.6; hqTop.scale.setScalar(1 + Math.sin(t * 2) * 0.08); });
  // favvoralar
  for (const sx of [-1, 1]) {
    const x = sx * 16, f = new THREE.Group(); f.position.set(x, 0, 0); scene.add(f);
    mesh(G.cyl(2.6, 2.8, 0.6, 24), white(), 0, 0.3, 0, f);
    mesh(G.cyl(2.3, 2.3, 0.1, 24), waterM(), 0, 0.58, 0, f);
    mesh(G.cyl(0.25, 0.35, 1.8, 10), white(), 0, 1.2, 0, f);
    mesh(G.cyl(1, 0.6, 0.25, 16), white(), 0, 2.1, 0, f);
    const jet = mesh(G.sph(0.5, 12, 8), mat('#bfefff', { op: 0.7, e: '#4fc8e8', ei: 0.5 }), 0, 2.7, 0, f);
    anim.push(t => { jet.scale.set(1, 1 + Math.sin(t * 4 + sx) * 0.35, 1); });
    add(x, 0, 3);
  }
  // e'lonlar taxtasi
  { const b = new THREE.Group(); b.position.set(BOARD.x, 0, BOARD.z); scene.add(b);
    for (const sx of [-1, 1]) mesh(G.box(0.2, 3.4, 0.2), mat('#3a2a24'), sx * 1.9, 1.7, 0, b);
    mesh(G.box(4.2, 2.4, 0.15), mat('#8a5a3c'), 0, 2.2, 0, b);
    mesh(G.box(3.8, 2.0, 0.05), mat('#efe6da'), 0, 2.2, 0.1, b);
    for (let i = 0; i < 5; i++) mesh(G.box(0.9, 0.7, 0.02), mat(['#f0c46b', '#9ad7e8', '#e8a060', '#6cc58a', '#d070c0'][i]), -1.3 + (i % 3) * 1.3, 2.6 - Math.floor(i / 3) * 0.8, 0.14, b);
    const sp = label('📋 E’lonlar taxtasi', { size: 40, scale: 0.016, border: '#f0c46b' }); sp.position.set(0, 4.3, 0); b.add(sp);
    add(BOARD.x, BOARD.z, 1.4); spots.push({ type: 'board', x: BOARD.x, z: BOARD.z + 1.5, r: 4.5 }); }
  // kafelar
  for (const [x, z] of [[CAFE.x, CAFE.z]]) {
    const c = new THREE.Group(); c.position.set(x, 0, z); c.rotation.y = Math.atan2(-x, -z); scene.add(c);
    for (const tx of [-3, 3]) for (const sx of [-1, 1]) { const ch = new THREE.Group(); ch.position.set(tx + sx * 1.05, 0, 2.6); ch.rotation.y = sx > 0 ? -Math.PI / 2 : Math.PI / 2; c.add(ch);
      mesh(G.box(0.5, 0.07, 0.5), mat('#8a5a3c'), 0, 0.5, 0, ch); mesh(G.box(0.5, 0.55, 0.06), mat('#8a5a3c'), 0, 0.8, -0.24, ch);
      for (const [lx, lz] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) mesh(G.cyl(0.025, 0.025, 0.5, 5), mat('#3a2a24'), lx, 0.25, lz, ch); }
    mesh(G.box(3.2, 2.6, 2.4), mat('#f6f3ea', { r: 0.6 }), 0, 1.3, 0, c);
    mesh(G.box(3.6, 0.2, 3), white(), 0, 2.7, 0.2, c);
    for (let i = 0; i < 6; i++) mesh(G.box(0.56, 0.45, 0.7), mat(i % 2 ? '#f6f3ea' : '#c0443a', { r: 0.55 }), -1.4 + i * 0.56, 2.42, 1.5, c); // qizil-oq soyabonchalar
    mesh(G.box(2.6, 0.9, 0.1), mat('#fff0c8', { e: '#ffc777', ei: 0.6 }), 0, 1.6, 1.22, c);
    for (const sx of [-1, 1]) { const tx = sx * 3, tz = 2.6; mesh(G.cyl(0.6, 0.6, 0.06, 14), white(), tx, 0.8, tz, c); mesh(G.cyl(0.05, 0.05, 0.8, 6), mat('#3a2a24'), tx, 0.4, tz, c); mesh(G.cyl(0.05, 0.05, 2.4, 6), white(), tx, 1.2, tz, c); mesh(G.cone(1.4, 0.6, 12), mat(sx > 0 ? '#f0c46b' : '#e8a060'), tx, 2.5, tz, c); }
    const sp = label('🍔 Burger Kafe\nO‘tirib ovqatlaning', { size: 40, scale: 0.015, border: '#c0443a' }); sp.position.set(0, 3.9, 0); c.add(sp);
    add(x, z, 2.2);
  }
  // politsiya va shifoxona (markazning shimoldagi tomonlari)
  { const pol = policeStation(); pol.position.set(-17, 0, 17); pol.rotation.y = Math.atan2(17, -17); scene.add(pol); add(-17, 17, 7.5); }
  { const hos = hospitalBuilding(); hos.position.set(17, 0, 17); hos.rotation.y = Math.atan2(-17, -17); scene.add(hos); add(17, 17, 7.5); }
  // bog': daraxt va o'rindiqlar
  for (const a of [30, 60, 120, 150, 210, 240, 300, 330]) { const r = a * Math.PI / 180; trees.push([Math.cos(r) * 26.5, Math.sin(r) * 26.5, 1.1, a]); add(Math.cos(r) * 26.5, Math.sin(r) * 26.5, 0.6); }
  for (const a of [45, 135, 225, 315]) { const r = a * Math.PI / 180, x = Math.cos(r) * 15, z = Math.sin(r) * 15; if (z < -8) continue; const b = bench(); b.position.set(x, 0, z); b.rotation.y = Math.atan2(-x, -z) + Math.PI; scene.add(b); }

  // bekatlar
  for (const [x, z] of STOPS) {
    const s = new THREE.Group(); s.position.set(x, 0, z); scene.add(s);
    mesh(G.box(3.4, 0.12, 1.6), mat('#9ad7e8', { op: 0.6 }), 0, 2.6, 0, s);
    for (const sx of [-1, 1]) mesh(G.box(0.12, 2.6, 0.12), white(), sx * 1.6, 1.3, -0.6, s);
    mesh(G.box(3.2, 1.8, 0.06), mat('#9ad7e8', { op: 0.35 }), 0, 1.5, -0.7, s);
    mesh(G.box(2.6, 0.12, 0.5), mat('#8a5a3c'), 0, 0.5, -0.4, s);
    mesh(G.cyl(0.06, 0.06, 3.4, 6), mat('#3a2a24'), 2.1, 1.7, 0.4, s);
    const sp = label('🚏 Bekat', { size: 36, scale: 0.014, border: '#5fe3ff' }); sp.position.set(2.1, 3.9, 0.4); s.add(sp);
    spots.push({ type: 'stop', x, z, r: 4.5 });
  }

  // ======================================================= POYGA TUMANI
  { const T = TRACK, g = new THREE.Group(); g.position.set(T.cx, 0, T.cz); scene.add(g);
    const asph = mat('#3d2a24', { r: 0.95 });
    for (const sz of [-1, 1]) mesh(G.box(T.L * 2, 0.08, T.w), asph, 0, 0.05, sz * T.R, g);
    for (const sx of [-1, 1]) { const ring = mesh(new THREE.RingGeometry(T.R - T.w / 2, T.R + T.w / 2, 40, 1, sx > 0 ? -Math.PI / 2 : Math.PI / 2, Math.PI), asph, sx * T.L, 0.05, 0, g); ring.rotation.x = -Math.PI / 2; }
    // bordyurlar (qizil/oq)
    const kerbs = []; const kc = [new THREE.Color('#c0443a'), new THREE.Color('#efe6da')];
    for (const sz of [-1, 1]) for (const e of [-1, 1]) for (let x = -T.L; x < T.L; x += 3) kerbs.push([x + 1.5, sz * T.R + e * (T.w / 2 + 0.4), 0]);
    for (const sx of [-1, 1]) for (const e of [-1, 1]) for (let k = 0; k <= 30; k++) { const a = (sx > 0 ? -Math.PI / 2 : Math.PI / 2) + k / 30 * Math.PI, rr = T.R + e * (T.w / 2 + 0.4); kerbs.push([sx * T.L + Math.cos(a) * rr, -Math.sin(a) * rr, a + Math.PI / 2]); }
    const km = new THREE.InstancedMesh(G.box(3, 0.25, 0.8), mat('#ffffff', { r: 0.7 }), kerbs.length), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
    kerbs.forEach(([x, z, a], i) => { q.setFromAxisAngle(up, a); km.setMatrixAt(i, m4.compose(new THREE.Vector3(x, 0.12, z), q, new THREE.Vector3(1, 1, 1))); km.setColorAt(i, kc[i % 2]); });
    g.add(km);
    // start/finish
    mesh(G.box(1.6, 0.1, T.w), mat('#ffffff'), 0, 0.1, T.R, g);
    for (let i = 0; i < 6; i++) mesh(G.box(0.8, 0.11, 1), mat('#1b0e0a'), (i % 2) * 0.8 - 0.4, 0.1, T.R - T.w / 2 + 1 + i * 2, g);
    for (const e of [-1, 1]) mesh(G.box(0.6, 7, 0.6), mat('#c0443a'), 0, 3.5, T.R + e * (T.w / 2 + 0.8), g);
    mesh(G.box(0.8, 1.4, T.w + 2.2), mat('#1b0e0a'), 0, 7.2, T.R, g);
    const st = label('🏁 START · FINISH', { size: 44, scale: 0.02, border: '#c0443a' }); st.position.set(0, 9.2, T.R); g.add(st);
    // tribunalar
    for (const sx of [-1, 1]) { const tb = new THREE.Group(); tb.position.set(sx * 47, 0, T.R + T.w / 2 + 6); g.add(tb); for (let r = 0; r < 4; r++) mesh(G.box(50, 0.8, 1.4), mat(r % 2 ? '#efe6da' : '#d8b99a'), 0, 0.4 + r * 0.8, 1.6 - r * 1.2 + 0.0, tb).position.y = 0.4 + r * 0.8; mesh(G.box(50, 0.15, 6), mat('#c0443a'), 0, 4.6, 0, tb); }
    // sinov maydoni (konuslar)
    for (let i = 0; i < 8; i++) mesh(G.cone(0.35, 0.9, 10), mat('#ff8a3a', { e: '#c05010', ei: 0.3 }), -70 + i * 7, 0.45, (i % 2 ? 4 : -4), g);
    const tz = label('🚗 Sinov maydoni', { size: 34, scale: 0.016 }); tz.position.set(-45, 3, 0); g.add(tz);
    // reyting taxtasi va podium
    { const b = new THREE.Group(); b.position.set(RACEBOARD.x, 0, RACEBOARD.z - T.cz); g.add(b);
      for (const sx of [-1, 1]) mesh(G.box(0.3, 5, 0.3), mat('#3a2a24'), sx * 3, 2.5, 0, b);
      mesh(G.box(6.6, 3.6, 0.2), mat('#1b0e0a'), 0, 3.4, 0, b);
      mesh(G.box(6.2, 3.2, 0.05), mat('#2b3f6b', { e: '#1a2a5a', ei: 0.6 }), 0, 3.4, 0.12, b);
      const sp = label('🏆 Poyga reytingi', { size: 40, scale: 0.017, border: '#f0c46b' }); sp.position.set(0, 6.2, 0); b.add(sp);
      for (const [x, h, c] of [[10, 2.2, '#f0c46b'], [13, 1.5, '#c9c2b8'], [7, 1, '#c98a4a']]) mesh(G.box(3, h, 3), mat(c, { m: 0.5, r: 0.3 }), x, h / 2, 0, b);
      const cup = new THREE.Group(); cup.position.set(10, 2.2, 0); b.add(cup);
      mesh(G.cyl(0.5, 0.25, 1, 14), mat('#f0c46b', { m: 0.9, r: 0.2 }), 0, 1.3, 0, cup); mesh(G.cyl(0.12, 0.12, 0.5, 8), mat('#f0c46b', { m: 0.9, r: 0.2 }), 0, 0.55, 0, cup); mesh(G.box(0.8, 0.2, 0.8), mat('#3a2a24'), 0, 0.1, 0, cup);
      anim.push(t => { cup.rotation.y = t; });
      add(RACEBOARD.x, RACEBOARD.z, 1.5); add(RACEBOARD.x + 10, RACEBOARD.z, 2.2);
      spots.push({ type: 'race', x: RACEBOARD.x, z: RACEBOARD.z + 2, r: 5 }); }
    sign(scene, '🏁 Poyga tumani\nTrassa · sinov · reyting', -14, -181, 6, '#c0443a');
  }

  // ======================================================= HASHAMAT TUMANI
  sign(scene, '💎 Hashamat tumani\nVillalar · basseynlar · garajlar', 190, -64, 7, '#f0c46b');
  for (const [z, c] of [[-140, '#efe6da'], [-62, '#f0c46b']]) {
    const v = house({ style: 'villa', level: 3, color: c }); v.position.set(226, 0, z); v.rotation.y = -Math.PI / 2;
    v.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); scene.add(v); add(226, z, 10);
    mesh(G.box(18, 0.06, 30), mat('#d8b99a', { r: 0.9 }), 222, 0.03, z, scene);
  }
  { // katta basseyn
    mesh(G.box(16, 0.4, 9), white(), 214, 0.2, -101, scene); mesh(G.box(15, 0.1, 8), waterM(), 214, 0.42, -101, scene);
    for (const dz of [-6, 6]) { mesh(G.box(1.2, 0.3, 2.2), mat('#f0c46b'), 206, 0.35, -101 + dz, scene); mesh(G.box(1.2, 0.3, 2.2), mat('#f0c46b'), 222, 0.35, -101 + dz, scene); }
  }
  { // qimmat mashinalar to'xtash joyi
    mesh(G.box(30, 0.06, 46), mat('#3d2a24', { r: 0.95 }), 264, 0.04, -140, scene);
    for (let i = 0; i < 7; i++) mesh(G.box(0.2, 0.02, 46), mat('#efe6da'), 252 + i * 4.2, 0.08, -140, scene);
    const cols = ['#c0443a', '#f0c46b', '#1b0e0a', '#5d7dbb', '#efe6da', '#9a6bd1'];
    cols.forEach((c, i) => { const car = sportsCar(c); car.position.set(254.1 + i * 4.2, 0.05, -150 + (i % 2) * 18); car.rotation.y = i % 2 ? Math.PI : 0; car.traverse(o => { if (o.isMesh) o.castShadow = true; }); scene.add(car); add(car.position.x, car.position.z, 2.2); });
    const sp = label('🅿️ Qimmat mashinalar parkovkasi', { size: 36, scale: 0.016 }); sp.position.set(264, 4, -114); scene.add(sp);
  }
  { // katta garaj
    const gg = new THREE.Group(); gg.position.set(266, 0, -44); gg.rotation.y = -Math.PI / 2; scene.add(gg);
    mesh(G.box(22, 6, 12), mat('#2b2b33', { r: 0.4, m: 0.4 }), 0, 3, 0, gg);
    mesh(G.box(22.6, 0.4, 12.6), mat('#f0c46b', { m: 0.7, r: 0.3 }), 0, 6.2, 0, gg);
    for (let i = -1; i <= 1; i++) { mesh(G.box(5.4, 4, 0.1), white(), i * 7, 2.1, 6.02, gg); for (let k = 0; k < 6; k++) mesh(G.box(5.4, 0.05, 0.12), mat('#c9c2b8'), i * 7, 0.4 + k * 0.65, 6.07, gg); }
    const sp = label('🚗 Katta garaj', { size: 40, scale: 0.018, border: '#f0c46b' }); sp.position.set(0, 8.4, 0); gg.add(sp);
    add(266, -50, 7); add(266, -38, 7);
  }

  // ======================================================= BIZNES TUMANI
  sign(scene, '💼 Biznes tumani\nAvto servis · Qurilish · Dizayn studiyasi', 190, 64, 7, '#5d9bd8');
  for (const [x, z, w, h, d, c, t] of [
    [222, 96, 14, 6, 12, '#5d7dbb', '🔧 Avto servis'], [258, 96, 12, 9, 12, '#e8a060', '🏗️ Qurilish kompaniyasi'],
    [222, 148, 14, 6, 12, '#3f8f6b', '🎨 Dizayn studiyasi']]) {
    const b = new THREE.Group(); b.position.set(x, 0, z); b.rotation.y = -Math.PI / 2; scene.add(b);
    mesh(G.box(w, h, d), mat(c, { r: 0.55, m: 0.15 }), 0, h / 2, 0, b);
    mesh(G.box(w + 0.4, 0.4, d + 0.4), white(), 0, h + 0.2, 0, b);
    for (let y = 1.2; y < h - 1; y += 3) mesh(G.box(w - 2, 1.4, 0.1), glassM(), 0, y + 0.6, d / 2 + 0.02, b);
    mesh(G.box(2.2, 2.6, 0.12), mat('#fff0c8', { e: '#ffc777', ei: 0.7 }), 0, 1.3, d / 2 + 0.05, b);
    const open = /servis|Qurilish|Dizayn/.test(t); const sp = label(t + (open ? '\nOchiq · ishchi kerak' : '\nTez orada'), { size: 38, scale: 0.017, border: '#5d9bd8' }); sp.position.set(0, h + 2.4, 0); b.add(sp);
    add(x, z - w / 4, Math.min(w, d) / 2 + 0.6); add(x, z + w / 4, Math.min(w, d) / 2 + 0.6);
  }

  // Olam Bank — Burj Xalifaga o'xshash osmono'par (kredit beriladi)
  { const bk = bankTower(); bk.position.set(263, 0, 148); bk.rotation.y = -Math.PI / 2; bk.traverse(o => { if (o.isMesh) o.castShadow = true; }); scene.add(bk);
    const sp = label('🏦 Olam Bank\nKredit: 500–3000 tanga', { size: 44, scale: 0.02, border: '#f0c46b' }); sp.position.set(253, 9, 148); scene.add(sp);
    const tip = bk.userData.tip; anim.push(t => { tip.material.emissiveIntensity = 1.2 + Math.sin(t * 3) * 0.8; });
    add(263, 148, 10.5); add(253, 148, 3.6); spots.push({ type: 'bank', x: 248, z: 148, r: 8 }); }

  // ======================================================= YASHIL VODIY
  sign(scene, '🌿 Yashil vodiy\nBog‘lar · ko‘l · dam olish', -190, -64, 7, '#6cc58a');
  { const L = LAKE;
    const rim = mesh(G.cyl(1, 1, 0.12, 40), mat('#d8b99a', { r: 0.9 }), L.x, 0.06, L.z, scene); rim.scale.set(L.rx + 2, 1, L.rz + 2);
    const w = mesh(G.cyl(1, 1, 0.1, 40), waterM(), L.x, 0.14, L.z, scene); w.scale.set(L.rx, 1, L.rz);
    anim.push(t => { w.material.emissiveIntensity = 0.4 + Math.sin(t * 0.8) * 0.1; });
    for (const dx of [-14, -4, 6, 14]) add(L.x + dx, L.z, dx === -14 || dx === 14 ? 10 : 14.5);
    // gazebo
    const gz = new THREE.Group(); gz.position.set(-205, 0, -112); scene.add(gz);
    mesh(G.cyl(4, 4, 0.3, 8), white(), 0, 0.15, 0, gz);
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; mesh(G.cyl(0.15, 0.15, 3, 6), white(), Math.cos(a) * 3.4, 1.6, Math.sin(a) * 3.4, gz); }
    mesh(G.cone(4.6, 2, 8), mat('#3f8f6b'), 0, 4.1, 0, gz);
    const sp = label('🌳 Dam olish maskani', { size: 34, scale: 0.015 }); sp.position.set(0, 6.4, 0); gz.add(sp);
    for (let i = 0; i < 3; i++) { const b = bench(); const a = i * 2.1; b.position.set(-205 + Math.cos(a) * 7, 0, -112 + Math.sin(a) * 7); b.rotation.y = -a + Math.PI / 2; scene.add(b); }
  }
  for (const [x, z] of [[-206, -152], [-262, -152], [-232, -160]]) {
    const gh = new THREE.Group(); gh.position.set(x, 0, z); scene.add(gh);
    mesh(G.sph(6, 22, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat('#bfe8d8', { op: 0.4, r: 0.1 }), 0, 0, 0, gh);
    mesh(G.tor(6, 0.18), white(), 0, 0.1, 0, gh).rotation.x = Math.PI / 2;
    for (let i = 0; i < 4; i++) { const a = mesh(G.tor(6, 0.08), white(), 0, 0, 0, gh); a.rotation.y = i / 4 * Math.PI; }
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; trees.push([x + Math.cos(a) * 3.2, z + Math.sin(a) * 3.2, 0.55, i]); }
    add(x, z, 6.2);
  }
  { const sp = label('🌱 Issiqxonalar', { size: 34, scale: 0.016 }); sp.position.set(-232, 9, -152); scene.add(sp); }
  // dalalar
  for (let f = 0; f < 4; f++) {
    const fx = -266 + f * 14, fz = -46;
    mesh(G.box(12, 0.1, 26), mat('#8a4a2e', { r: 1 }), fx, 0.05, fz, scene);
    for (let r = 0; r < 5; r++) mesh(G.box(1.2, 0.5, 24), mat(['#6fae5f', '#a6c85a', '#5c9a5a', '#d8c060'][f], { flat: true }), fx - 4.8 + r * 2.4, 0.3, fz, scene);
  }
  { const sp = label('🧺 Ferma bozori', { size: 34, scale: 0.016, border: '#6cc58a' }); sp.position.set(-199, 7.4, -40); scene.add(sp); }
  { const sp = label('🌾 Ferma dalalari', { size: 34, scale: 0.016 }); sp.position.set(-245, 3.4, -46); scene.add(sp);
    const barn = new THREE.Group(); barn.position.set(-204, 0, -40); barn.rotation.y = Math.PI / 2; scene.add(barn);
    mesh(G.box(8, 4.4, 6), mat('#c0443a'), 0, 2.2, 0, barn);
    for (const sx of [-1, 1]) { const r = mesh(G.box(4.6, 0.25, 6.4), mat('#3a2a24'), sx * 2, 5.2, 0, barn); r.rotation.z = -sx * 0.5; }
    mesh(G.box(2.6, 3, 0.1), white(), 0, 1.5, 3.02, barn); add(-204, -40, 4.6); }
  // daraxtlar (vodiy bo'ylab)
  { let s = 99; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    let n = 0; for (let k = 0; k < 400 && n < 46; k++) {
      const x = -284 + rnd() * 100, z = -168 + rnd() * 160;
      if (((x - LAKE.x) / (LAKE.rx + 5)) ** 2 + ((z - LAKE.z) / (LAKE.rz + 5)) ** 2 < 1) continue;
      if (x < -208 && z > -62 && z < -30) continue;
      if (Math.hypot(x + 205, z + 112) < 10 || Math.hypot(x + 204, z + 40) < 7 || x > -196) continue;
      if ([[-206, -152], [-262, -152], [-232, -160]].some(([a, b]) => Math.hypot(x - a, z - b) < 8)) continue;
      if (Math.hypot(x + 190, z + 64) < 6 || Math.hypot(x + 176, z + 18) < 6) continue;
      trees.push([x, z, 1.0 + rnd() * 0.8, k]); add(x, z, 0.6); n++;
    } }

  // ======================================================= IJTIMOIY MARKAZ
  sign(scene, '🎉 Ijtimoiy markaz\nKonsert · raqs · foto', -190, 64, 7, '#d070c0');
  let lights = [], screen = null, tiles = null;
  { const S = STAGE, st = new THREE.Group(); st.position.set(S.x, 0, S.z); st.rotation.y = Math.PI / 2; scene.add(st);
    mesh(G.box(26, 1.4, 12), mat('#2b2b33', { r: 0.6 }), 0, 0.7, 0, st);
    mesh(G.box(26.4, 0.1, 12.4), mat('#d070c0', { e: '#a03090', ei: 0.5 }), 0, 1.42, 0, st);
    screen = mesh(G.box(18, 8, 0.3), mat('#5d2a6b', { e: '#d070c0', ei: 0.8 }), 0, 6.4, -5.6, st);
    screen.material = screen.material.clone();
    for (const sx of [-1, 1]) { mesh(G.box(0.5, 11, 0.5), mat('#c9c2b8', { m: 0.6, r: 0.4 }), sx * 12.5, 5.5, 5.5, st); mesh(G.box(0.5, 11, 0.5), mat('#c9c2b8', { m: 0.6, r: 0.4 }), sx * 12.5, 5.5, -5.5, st); mesh(G.box(2.2, 4, 2), mat('#1b0e0a'), sx * 10.5, 3.4, 4, st); }
    mesh(G.box(25.6, 0.5, 0.5), mat('#c9c2b8', { m: 0.6, r: 0.4 }), 0, 11, 5.5, st);
    for (let i = 0; i < 8; i++) { const l = mesh(G.sph(0.45, 10, 8), new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#ffffff', emissiveIntensity: 1.4 }), -10.5 + i * 3, 10.4, 5.5, st); lights.push(l); }
    const sp = label('🎤 Konsert sahnasi\nTadbirlar shu yerda o‘tadi', { size: 42, scale: 0.02, border: '#d070c0' }); sp.position.set(0, 13.4, 0); st.add(sp);
    for (const dz of [-9, -3, 3, 9]) add(S.x, S.z + dz, 4.6);
  }
  { const D = DANCE, n = 6, sz = D.h * 2 / n;
    mesh(G.box(D.h * 2 + 1, 0.2, D.h * 2 + 1), mat('#1b0e0a'), D.x, 0.1, D.z, scene);
    tiles = new THREE.InstancedMesh(G.box(sz - 0.15, 0.1, sz - 0.15), new THREE.MeshBasicMaterial({ color: '#ffffff' }), n * n);
    const m4 = new THREE.Matrix4(); let i = 0;
    for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) { m4.makeTranslation(D.x - D.h + sz / 2 + a * sz, 0.24, D.z - D.h + sz / 2 + b * sz); tiles.setMatrixAt(i, m4); tiles.setColorAt(i++, new THREE.Color('#d070c0')); }
    scene.add(tiles);
    const sp = label('💃 Raqs maydonchasi\nTo‘xtab turing — raqsga tushasiz', { size: 36, scale: 0.016 }); sp.position.set(D.x, 4.4, D.z + D.h + 1); scene.add(sp);
  }
  for (const [x, z] of PHOTOS) {
    const p = new THREE.Group(); p.position.set(x, 0, z); p.rotation.y = Math.PI / 2; scene.add(p);
    mesh(G.box(5, 4, 0.2), mat('#1d2f55', { e: '#2a3f7a', ei: 0.4 }), 0, 2.6, -0.6, p);
    for (let k = 0; k < 12; k++) mesh(G.sph(0.12, 6, 4), mat('#fff0c8', { e: '#ffd98a', ei: 1.2 }), -2.2 + (k * 37 % 44) / 10, 1 + (k * 53 % 31) / 10, -0.45, p);
    mesh(G.tor(1.6, 0.14), mat('#f0c46b', { m: 0.8, r: 0.3 }), 0, 2.4, -0.4, p);
    const sp = label('📸 Foto nuqta', { size: 34, scale: 0.015, border: '#f0c46b' }); sp.position.set(0, 5.2, -0.6); p.add(sp);
    add(x, z, 1.2); spots.push({ type: 'photo', x, z, r: 4.5 });
  }

  // ======================================================= KOSMOPORT (janub)
  { const k = new THREE.Group(); k.position.set(0, 0, 240); scene.add(k);
    mesh(G.cyl(14, 14, 0.2, 32), mat('#d8b99a', { r: 0.9 }), 0, 0.1, 0, k);
    mesh(G.tor(11, 0.25), mat('#f0c46b', { e: '#c98a2e', ei: 0.5 }), 0, 0.25, 0, k).rotation.x = Math.PI / 2;
    mesh(G.cyl(1.8, 2.2, 14, 18), white(), 0, 8, 0, k);
    mesh(G.cone(1.8, 4, 18), mat('#c0443a'), 0, 17, 0, k);
    for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2; const f = mesh(G.box(0.3, 4, 2.4), mat('#c0443a'), Math.cos(a) * 2.2, 2.6, Math.sin(a) * 2.2, k); f.rotation.y = -a; }
    mesh(G.cyl(0.8, 0.8, 0.3, 14), mat('#7fc8dc', { m: 0.6, r: 0.1 }), 0, 11, 1.85, k).rotation.x = Math.PI / 2;
    const sp = label('🚀 Kosmoport\nMarsga xush kelibsiz', { size: 40, scale: 0.018, border: '#e8a060' }); sp.position.set(0, 22, 0); k.add(sp);
    add(0, 240, 3.5);
  }

  // ======================================================= daraxtlar (instanced, kam chizish chaqiruvi)
  { const trunk = new THREE.InstancedMesh(G.cyl(0.18, 0.28, 2.2, 7), mat('#7a4a2e'), trees.length);
    const leaf = new THREE.InstancedMesh(G.sph(1.9, 10, 8), mat('#ffffff'), trees.length * 3);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3();
    const greens = ['#6fc24a', '#8fe050', '#57b04a', '#7ed957'].map(c => new THREE.Color(c));
    trees.forEach(([x, z, s, k], i) => {
      trunk.setMatrixAt(i, m4.compose(v.set(x, 1.1 * s, z), q.identity(), sc.set(s, s, s)));
      [[0, 3.0, 0, 1], [0.9, 3.8, 0.25, 0.58], [-0.5, 1.1, 0.4, 0.3]].forEach(([dx, dy, dz, ls], j) => {
        leaf.setMatrixAt(i * 3 + j, m4.compose(v.set(x + dx * s, dy * s, z + dz * s), q.identity(), sc.set(s * ls, s * ls, s * ls)));
        leaf.setColorAt(i * 3 + j, greens[(k + j) % 4]);
      });
    });
    trunk.castShadow = leaf.castShadow = true; scene.add(trunk, leaf);
  }

  const cA = new THREE.Color(), DC = ['#d070c0', '#5fe3ff', '#f0c46b', '#6cc58a', '#ff6b4a', '#9a6bd1'];
  function update(t) {
    for (const f of anim) f(t);
    if (tiles) { const k = Math.floor(t * 2.5); for (let i = 0; i < 36; i++) { cA.set(DC[(i + k + ((i / 6) | 0)) % DC.length]); tiles.setColorAt(i, cA); } tiles.instanceColor.needsUpdate = true; }
    lights.forEach((l, i) => { l.material.emissive.setHSL(((t * 0.15) + i / 8) % 1, 0.9, 0.55); });
    if (screen) screen.material.emissive.setHSL((t * 0.05) % 1, 0.6, 0.35 + Math.sin(t * 3) * 0.08);
  }
  return { colliders: col, spots, update };
}

function bench() {
  const b = new THREE.Group();
  mesh(G.box(2.2, 0.12, 0.6), mat('#8a5a3c'), 0, 0.55, 0, b);
  mesh(G.box(2.2, 0.5, 0.1), mat('#8a5a3c'), 0, 0.85, -0.28, b);
  for (const sx of [-1, 1]) mesh(G.box(0.1, 0.55, 0.5), mat('#3a2a24'), sx * 0.95, 0.27, 0, b);
  return b;
}

// Xarita/minikarta uchun tuman shakllari (dunyo koordinatalarida chiziladi)
export function drawDistricts(ctx, opts = {}) {
  const alpha = opts.alpha ?? 0.22;
  ctx.save();
  // shahar ichidagi choraklar
  const Q = [['hub', -68, -68, 136, 136], ['lux', 0, -170, 170, 170], ['green', -170, -170, 170, 170], ['biz', 0, 0, 170, 170], ['social', -170, 0, 170, 170]];
  ctx.globalAlpha = alpha;
  for (const [k, x, z, w, h] of Q.slice(1)) { ctx.fillStyle = DIST[k].color; ctx.fillRect(x, z, w, h); }
  ctx.fillStyle = DIST.hub.color; ctx.fillRect(-68, -68, 136, 136);
  for (const zn of ZONES) { ctx.fillStyle = DIST[zn.k].color; ctx.fillRect(zn.x0, zn.z0, zn.x1 - zn.x0, zn.z1 - zn.z0); }
  ctx.globalAlpha = 1;
  // poyga trassasi
  const T = TRACK; ctx.strokeStyle = '#3d2a24'; ctx.lineWidth = T.w;
  ctx.beginPath(); ctx.moveTo(-T.L, T.cz - T.R); ctx.lineTo(T.L, T.cz - T.R); ctx.arc(T.L, T.cz, T.R, -Math.PI / 2, Math.PI / 2); ctx.lineTo(-T.L, T.cz + T.R); ctx.arc(-T.L, T.cz, T.R, Math.PI / 2, Math.PI * 1.5); ctx.stroke();
  ctx.strokeStyle = '#efe6da'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(0, T.cz + T.R - T.w / 2); ctx.lineTo(0, T.cz + T.R + T.w / 2); ctx.stroke();
  // ko'l, dalalar, sahna, raqs
  ctx.fillStyle = '#4fb8d8'; ctx.beginPath(); ctx.ellipse(LAKE.x, LAKE.z, LAKE.rx, LAKE.rz, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#6fae5f'; for (let f = 0; f < 4; f++) ctx.fillRect(-272 + f * 14, -59, 12, 26);
  ctx.fillStyle = '#5c9a5a'; for (const [x, z] of [[-206, -152], [-262, -152], [-232, -160]]) { ctx.beginPath(); ctx.arc(x, z, 6, 0, 7); ctx.fill(); }
  ctx.fillStyle = '#2b2b33'; ctx.fillRect(STAGE.x - 6, STAGE.z - 13, 12, 26);
  ctx.fillStyle = '#d070c0'; ctx.fillRect(DANCE.x - DANCE.h, DANCE.z - DANCE.h, DANCE.h * 2, DANCE.h * 2);
  ctx.fillStyle = '#efe6da'; for (const [x, z] of [[226, -140], [226, -62]]) ctx.fillRect(x - 7, z - 8, 14, 16);
  ctx.fillStyle = '#3d2a24'; ctx.fillRect(249, -163, 30, 46);
  ctx.fillStyle = '#5d7dbb'; for (const [x, z] of [[222, 96], [258, 96], [222, 148]]) ctx.fillRect(x - 5, z - 7, 10, 14); ctx.fillStyle = '#f0c46b'; ctx.beginPath(); ctx.arc(263, 148, 9, 0, 7); ctx.fill();
  ctx.fillStyle = '#d8b99a'; ctx.beginPath(); ctx.arc(0, 240, 14, 0, 7); ctx.fill();
  if (opts.labels) {
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `700 ${opts.font || 11}px system-ui`;
    const L = [['race', 0, -235], ['lux', 234, -100], ['biz', 234, 70], ['green', -234, -80], ['social', -234, 125]];
    for (const [k, x, z] of L) { ctx.fillStyle = '#1b0e0a'; ctx.globalAlpha = 0.55; const w = ctx.measureText(DIST[k].icon + ' ' + DIST[k].name).width + 8; ctx.fillRect(x - w / 2, z - (opts.font || 11) * 0.75, w, (opts.font || 11) * 1.5); ctx.globalAlpha = 1; ctx.fillStyle = '#fff6e8'; ctx.fillText(DIST[k].icon + ' ' + DIST[k].name, x, z); }
    ctx.fillText('🚀', 0, 240);
  }
  ctx.restore();
}
