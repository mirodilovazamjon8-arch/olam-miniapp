// Olam HOME — mebelning protsedurali 3D modellari (tashqi fayl yo'q). Birlik: metr. Orqa tomoni -Z.
import * as THREE from '../pet/three.module.min.js';

const matCache = new Map();
export function M(color, o = {}) {
  const key = color + JSON.stringify(o);
  if (!matCache.has(key)) matCache.set(key, new THREE.MeshStandardMaterial({ color, roughness: o.r ?? 0.75, metalness: o.m ?? 0, transparent: !!o.op, opacity: o.op ?? 1, emissive: o.e || 0x000000, emissiveIntensity: o.ei ?? 1 }));
  return matCache.get(key);
}
const boxG = new THREE.BoxGeometry(1, 1, 1), cylG = new THREE.CylinderGeometry(.5, .5, 1, 20), sphG = new THREE.SphereGeometry(.5, 18, 12), coneG = new THREE.ConeGeometry(.5, 1, 18);
function part(g, mat, w, h, d, x, y, z) { const m = new THREE.Mesh(g, mat); m.scale.set(w, h, d); m.position.set(x, y + h / 2, z); m.castShadow = true; m.receiveShadow = true; return m; }
const shade = (hex, k) => { const c = new THREE.Color(hex); c.multiplyScalar(k); return c; };

export function buildItem(it) {
  const g = new THREE.Group();
  const W = it.w / 100, D = it.d / 100, H = it.h / 100, col = it.color || '#cccccc';
  const mc = M(col), dark = M(shade(col, .7).getStyle()), wood = M('#8b5e3c'), metal = M('#9aa0a8', { m: .6, r: .35 }), white = M('#f7f7f5', { r: .4 }), black = M('#1d1d22', { r: .4 });
  const add = (...a) => { const m = part(...a); g.add(m); return m; };
  const B = (mat, w, h, d, x = 0, y = 0, z = 0) => add(boxG, mat, w, h, d, x, y, z);
  const Cy = (mat, r, h, x = 0, y = 0, z = 0) => add(cylG, mat, r * 2, h, r * 2, x, y, z);
  const legs = (mat, w, d, h, r = .025, inset = .05) => { for (const sx of [-1, 1]) for (const sz of [-1, 1]) Cy(mat, r, h, sx * (w / 2 - inset), 0, sz * (d / 2 - inset)); };
  switch (it.kind) {
    case 'sofa': case 'sofa_l': {
      const seat = H * .45, arm = Math.min(.2, W * .1);
      B(dark, W, .12, D, 0, .04, 0); B(mc, W - arm * 2, seat - .16, D * .78, 0, .16, D * .1);
      B(mc, W, H - .04, D * .25, 0, .04, -D / 2 + D * .125);
      B(mc, arm, H * .7, D, -W / 2 + arm / 2, .04, 0); B(mc, arm, H * .7, D, W / 2 - arm / 2, .04, 0);
      if (it.kind === 'sofa_l') { const lw = W * .38; B(mc, lw, seat - .04, D * .75, W / 2 - lw / 2, .04, D * .12); }
      for (let i = 0; i < 2; i++) B(M(shade(col, 1.15).getStyle()), .4, .35, .12, (i ? 1 : -1) * W * .25, seat, -D / 2 + D * .3);
      break;
    }
    case 'armchair': { const seat = H * .45; B(dark, W, .1, D, 0, .04, 0); B(mc, W * .7, seat - .14, D * .75, 0, .14, D * .1); B(mc, W, H - .04, D * .22, 0, .04, -D / 2 + D * .11); B(mc, W * .15, H * .65, D, -W * .425, .04, 0); B(mc, W * .15, H * .65, D, W * .425, .04, 0); break; }
    case 'coffee': case 'dining': case 'desk': {
      const top = .04; B(mc, W, top, D, 0, H - top, 0);
      legs(it.kind === 'coffee' ? metal : dark, W, D, H - top, it.kind === 'coffee' ? .02 : .03, .06);
      if (it.kind === 'desk') B(dark, W * .3, H * .45, D * .9, W * .32, H * .47, 0);
      break;
    }
    case 'chair': { B(mc, W, .05, D * .9, 0, .45, D * .05); legs(dark, W, D * .9, .45, .018, .04); B(mc, W, H - .5, .04, 0, .5, -D / 2 + .04); break; }
    case 'ochair': { Cy(black, .05, .42, 0, 0, 0); B(black, W * .7, .04, .06, 0, .02, 0); B(black, .06, .04, D * .7, 0, .02, 0); B(mc, W * .8, .1, D * .8, 0, .44, 0); B(mc, W * .75, H - .6, .08, 0, .56, -D * .36); break; }
    case 'bed1': case 'bed2': {
      B(dark, W, .3, D, 0, .05, 0); B(white, W - .06, .2, D - .1, 0, .35, .03);
      B(M(shade(col, 1).getStyle()), W - .04, .06, D * .62, 0, .52, D * .18);
      B(dark, W, H, .08, 0, 0, -D / 2 + .04);
      const n = it.kind === 'bed2' ? 2 : 1; for (let i = 0; i < n; i++) B(white, (W - .2) / n - .06, .12, .4, n === 2 ? (i ? 1 : -1) * W / 4.2 : 0, .55, -D / 2 + .32);
      break;
    }
    case 'nightstand': case 'dresser': case 'tvstand': case 'kitchen_base': case 'ksink': case 'stove': {
      B(mc, W, H - .08, D, 0, .08, 0); B(dark, W - .04, .08, D - .06, 0, 0, 0);
      const top = it.kind.startsWith('k') || it.kind === 'stove' ? M('#3b3640', { r: .3 }) : mc; B(top, W + .01, .03, D + .01, 0, H - .03, 0);
      const n = Math.max(1, Math.round(W / .6)); for (let i = 0; i < n; i++) B(M(shade(col, .9).getStyle()), W / n - .02, H - .16, .01, -W / 2 + W / n * (i + .5), .1, D / 2);
      if (it.kind === 'stove') for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) Cy(black, .08, .01, a * W * .22, H, b * D * .22);
      if (it.kind === 'ksink') { B(metal, W * .6, .02, D * .5, 0, H - .015, .02); Cy(metal, .015, .25, 0, H, -D / 2 + .08); }
      break;
    }
    case 'kitchen_wall': { B(mc, W, H, D, 0, 0, 0); const n = Math.max(1, Math.round(W / .6)); for (let i = 0; i < n; i++) B(M(shade(col, .92).getStyle()), W / n - .02, H - .04, .01, -W / 2 + W / n * (i + .5), .02, D / 2); break; }
    case 'wardrobe': case 'bookcase': {
      B(mc, W, H, D, 0, 0, 0);
      if (it.kind === 'bookcase') { const n = 5; for (let i = 1; i < n; i++) B(dark, W - .04, .02, D - .02, 0, H * i / n, .01); for (let i = 0; i < n; i++) for (let j = 0; j < 5; j++) B(M(['#7c3aed', '#c0392b', '#2e86c1', '#e5c07b', '#3f8f4f'][(i + j) % 5]), .04, H / n * .65, D * .7, -W / 2 + .12 + j * .09, H * i / n + .02, 0); }
      else { B(dark, .01, H - .04, .01, 0, .02, D / 2); B(metal, .02, .3, .02, -.05, H * .45, D / 2 + .01); B(metal, .02, .3, .02, .05, H * .45, D / 2 + .01); }
      break;
    }
    case 'tv': { B(black, W, H, .04, 0, 0, 0); B(M('#22263a', { r: .15, m: .2, e: 0x111827 }), W - .03, H - .03, .005, 0, .015, .02); break; }
    case 'rug': { B(mc, W, .012, D, 0, 0, 0); break; }
    case 'curtain': { const n = Math.max(3, Math.round(W / .14)); for (let i = 0; i < n; i++) Cy(mc, D / 2, H - .05, -W / 2 + W / n * (i + .5), 0, 0); B(metal, W + .1, .025, .025, 0, H - .04, 0); break; }
    case 'fridge': { B(mc, W, H, D, 0, 0, 0); B(dark, W - .02, .01, .01, 0, H * .62, D / 2); B(metal, .025, .35, .03, W * .35, H * .7, D / 2 + .02); B(metal, .025, .35, .03, W * .35, H * .3, D / 2 + .02); break; }
    case 'washer': { B(mc, W, H, D, 0, 0, 0); const m = new THREE.Mesh(cylG, M('#8fb7d9', { op: .7, r: .1 })); m.scale.set(W * .55, .02, W * .55); m.rotation.x = Math.PI / 2; m.position.set(0, H * .45, D / 2); g.add(m); break; }
    case 'bathtub': { B(white, W, H, D, 0, 0, 0); B(M('#bfe4f2', { r: .1, op: .9 }), W - .14, .02, D - .14, 0, H - .06, 0); Cy(metal, .015, .2, -W / 2 + .08, H, 0); break; }
    case 'shower': { B(white, W, .08, D, 0, 0, 0); for (const [x, z, w, d] of [[0, D / 2, W, .01], [W / 2, 0, .01, D]]) B(M('#cfe8f3', { op: .35, r: .05 }), w, H - .1, d, x, .08, z); Cy(metal, .012, H - .2, -W / 2 + .06, .08, -D / 2 + .06); break; }
    case 'toilet': { B(white, W * .9, .4, D * .55, 0, 0, D * .12); B(white, W, .4, D * .28, 0, .4, -D / 2 + D * .14); B(white, W, .04, D * .6, 0, .4, D * .1); break; }
    case 'sink': { Cy(white, .08, H - .15, 0, 0, -D * .1); B(white, W, .15, D, 0, H - .15, 0); B(metal, .03, .18, .03, 0, H, -D / 2 + .06); break; }
    case 'shelf': { B(mc, W, .03, D, 0, 0, 0); for (let i = 0; i < 4; i++) B(M(['#7c3aed', '#2e86c1', '#e5c07b', '#3f8f4f'][i]), .04, .22, D * .7, -W / 2 + .15 + i * .07, .03, 0); break; }
    case 'ceiling_lamp': { Cy(metal, .008, .25, 0, H - .25, 0); const m = add(sphG, M(col, { e: 0xffe9b0, ei: .9 }), W, H * .6, D, 0, 0, 0); m.castShadow = false; break; }
    case 'floor_lamp': { Cy(metal, .14, .02, 0, 0, 0); Cy(metal, .012, H - .3, 0, .02, 0); add(coneG, M(col, { e: 0xffe9b0, ei: .5 }), W * .9, .3, D * .9, 0, H - .3, 0).castShadow = false; break; }
    case 'table_lamp': { Cy(metal, .06, .02, 0, 0, 0); Cy(metal, .008, H * .5, 0, .02, 0); add(coneG, M(col, { e: 0xffe9b0, ei: .5 }), W, H * .5, D, 0, H * .5, 0); break; }
    case 'olamp': { Cy(black, .04, H - .2, 0, 0, 0); add(sphG, M('#fff4cf', { e: 0xffe9b0, ei: 1 }), .22, .22, .22, 0, H - .22, 0).castShadow = false; break; }
    case 'plant': { Cy(M('#d9cbb8'), W * .3, H * .3, 0, 0, 0); add(sphG, mc, W, H * .75, D, 0, H * .28, 0); break; }
    case 'vase': { Cy(mc, W / 2, H * .8, 0, 0, 0); Cy(M('#3f8f4f'), .01, H * .5, 0, H * .7, 0); add(sphG, M('#e05f9a'), .08, .08, .08, 0, H * 1.15, 0); break; }
    case 'picture': { B(dark, W, H, .03, 0, 0, 0); B(mc, W - .06, H - .06, .005, 0, .03, .016); break; }
    case 'mirror': { B(M('#c8b9a6'), W, H, .03, 0, 0, 0); B(M('#e8f3fa', { r: .02, m: .9 }), W - .05, H - .05, .005, 0, .025, .016); break; }
    case 'column': { Cy(mc, W / 2, H, 0, 0, 0); break; }
    case 'stairs': {
      const n = Math.max(3, Math.round(it.h / 18)), rise = H / n, run = D / n;
      for (let i = 0; i < n; i++) B(mc, W, rise * (i + 1), run, 0, 0, D / 2 - run * (i + .5));
      for (const sx of [-1, 1]) { const rail = new THREE.Mesh(boxG, metal); const L = Math.hypot(D, H); rail.scale.set(.03, .03, L); rail.position.set(sx * (W / 2 - .02), H / 2 + .9, 0); rail.rotation.x = Math.atan2(H, D); g.add(rail); }
      break;
    }
    case 'tree': { Cy(M('#6b4a2f'), W * .05, H * .45, 0, 0, 0); add(sphG, mc, W, H * .6, D, 0, H * .38, 0); add(sphG, M(shade(col, 1.15).getStyle()), W * .7, H * .4, D * .7, W * .12, H * .6, -D * .1); break; }
    case 'bush': { add(sphG, mc, W, H * 1.2, D, 0, -H * .2, 0); break; }
    case 'flowers': { B(M('#6b4a2f'), W, .12, D, 0, 0, 0); const cs = ['#e05f9a', '#f4d35e', '#ffffff', '#c084fc']; for (let i = 0; i < 14; i++) add(sphG, M(i % 3 ? cs[i % 4] : '#3f8f4f'), .14, .14, .14, (((i * 37) % 100) / 100 - .5) * W * .85, .12 + (i % 3) * .05, (((i * 61) % 100) / 100 - .5) * D * .8); break; }
    case 'fence': case 'gate': { const n = Math.max(2, Math.round(W / .15)); for (let i = 0; i <= n; i++) B(mc, .04, H, D, -W / 2 + W * i / n, 0, 0); B(mc, W, .05, D * 1.3, 0, H * .2, 0); B(mc, W, .05, D * 1.3, 0, H * .8, 0); break; }
    case 'pool': { B(M('#e9e5df', { r: .6 }), W, .05, D, 0, 0, 0); B(M('#47b3e0', { r: .05, op: .85 }), W - .24, .02, D - .24, 0, .04, 0); break; }
    case 'path': { B(mc, W, .02, D, 0, 0, 0); break; }
    case 'bench': { B(mc, W, .05, D * .7, 0, .42, .05); B(mc, W, .3, .04, 0, .5, -D / 2 + .04); legs(black, W, D * .7, .42, .02, .1); break; }
    case 'car': { B(mc, W, H * .45, D, 0, .2, 0); B(mc, W * .9, H * .4, D * .5, 0, H * .62, -D * .05); B(M('#1f2937', { r: .1, op: .8 }), W * .92, H * .3, D * .45, 0, H * .66, -D * .05); for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const w = new THREE.Mesh(cylG, black); w.scale.set(.6, .2, .6); w.rotation.z = Math.PI / 2; w.position.set(sx * W / 2, .3, sz * D * .32); g.add(w); } break; }
    case 'pine': { Cy(M('#5a3d26'), W * .05, H * .3, 0, 0, 0); for (let i = 0; i < 4; i++) { const k = 1 - i * .22; add(coneG, M(shade(col, 1 + i * .06).getStyle()), W * k, H * .32, D * k, 0, H * (.18 + i * .18), 0); } break; }
    case 'hedge': { B(mc, W, H, D, 0, 0, 0); for (let i = 0; i < Math.max(2, Math.round(W / .5)); i++) add(sphG, M(shade(col, 1.12).getStyle()), .5, .35, D * 1.05, -W / 2 + .25 + i * (W - .5) / Math.max(1, Math.round(W / .5) - 1), H - .18, 0); break; }
    case 'sori': { B(mc, W, .08, D, 0, H - .08, 0); legs(dark, W, D, H - .08, .05, .08); B(M('#c0392b', { r: .9 }), W * .86, .06, D * .86, 0, H, 0); B(M('#f4d35e', { r: .9 }), W * .86, .14, .18, 0, H + .06, -D * .38); B(dark, .5, .2, .5, 0, H + .06, 0); B(M('#8b5e3c'), .75, .03, .75, 0, H + .26, 0); break; }
    case 'mangal': { B(mc, W, .22, D, 0, H - .22, 0); for (const sx of [-1, 1]) B(mc, .04, H - .22, .04, sx * (W / 2 - .04), 0, 0); B(M('#e4572e', { e: 0x8a2a0a, ei: .8 }), W * .9, .02, D * .7, 0, H - .03, 0); break; }
    case 'umbrella': { Cy(metal, .02, H, 0, 0, 0); Cy(black, .25, .05, 0, 0, 0); add(coneG, M(col, { r: .9 }), W, .45, D, 0, H - .45, 0).castShadow = true; break; }
    case 'garden_bed': { B(M('#8b5e3c'), W, H, D, 0, 0, 0); B(M('#5a3d26', { r: 1 }), W - .08, .02, D - .08, 0, H - .01, 0); for (let r = 0; r < 3; r++) for (let i = 0; i < Math.max(2, Math.round(W / .35)); i++) add(sphG, M(i % 4 ? '#3f8f4f' : '#e05f9a'), .2, .18, .2, -W / 2 + .2 + i * .35, H - .02, (r - 1) * D * .3); break; }
    case 'swing': { for (const sx of [-1, 1]) { B(metal, .06, H, .06, sx * (W / 2 - .05), 0, -D * .35); B(metal, .06, H, .06, sx * (W / 2 - .05), 0, D * .35); } B(metal, W, .06, .06, 0, H - .06, 0); for (const sx of [-1, 1]) Cy(metal, .006, H - .55, sx * .22, .5, 0); B(mc, .55, .04, .25, 0, .48, 0); break; }
    case 'glight': { Cy(black, .05, H - .12, 0, 0, 0); add(cylG, M('#fff4cf', { e: 0xffe9b0, ei: 1 }), .1, .12, .1, 0, H - .12, 0).castShadow = false; break; }
    case 'wall_lamp': { B(metal, .1, .1, .03, 0, 0, -D / 2 + .015); add(coneG, M(col, { e: 0xffe9b0, ei: .7 }), W, H * .8, D * .9, 0, .02, 0).castShadow = false; break; }
    case 'fireplace': { B(mc, W, H, D, 0, 0, 0); B(black, W * .6, H * .5, .04, 0, .1, D / 2 - .01); B(M('#ff8a3d', { e: 0xff5a0a, ei: 1.2 }), W * .4, .14, .03, 0, .12, D / 2 - .03).castShadow = false; B(M(shade(col, .85).getStyle()), W + .1, .06, D + .06, 0, H, 0); break; }
    case 'ac': { B(mc, W, H, D, 0, 0, 0); B(M('#d9dce0'), W * .9, .02, .01, 0, .05, D / 2); break; }
    default: B(mc, W, H, D, 0, 0, 0);
  }
  return g;
}
