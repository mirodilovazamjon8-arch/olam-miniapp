// Olam HOME — mebel va dekor katalogi. O'lchamlar cm. wall: devorga osiladigan, elev: poldan balandlik.
export const CATS = [
  { id: 'living', name: 'Mehmonxona', icon: '🛋️' }, { id: 'bedroom', name: 'Yotoqxona', icon: '🛏️' },
  { id: 'kitchen', name: 'Oshxona', icon: '🍳' }, { id: 'bath', name: 'Hammom', icon: '🛁' },
  { id: 'office', name: 'Ish xonasi', icon: '💼' }, { id: 'light', name: 'Chiroqlar', icon: '💡' },
  { id: 'decor', name: 'Dekor', icon: '🪴' }, { id: 'struct', name: 'Konstruksiya', icon: '🪜' },
  { id: 'outdoor', name: 'Hovli va bog‘', icon: '🌳' }
];
const I = (kind, cat, name, w, d, h, color, extra = {}) => ({ kind, cat, name, w, d, h, color, ...extra });
export const ITEMS = [
  I('sofa', 'living', 'Divan', 220, 92, 85, '#6d5a9c', { k: 'sofa divan' }),
  I('sofa_l', 'living', 'Burchakli divan', 260, 180, 85, '#8a8f99', { k: 'sofa divan burchak' }),
  I('armchair', 'living', 'Kreslo', 85, 85, 90, '#b58e5b', { k: 'kreslo armchair' }),
  I('coffee', 'living', 'Jurnal stoli', 110, 60, 42, '#8b5e3c', { k: 'stol jurnal coffee' }),
  I('tv', 'living', 'Televizor', 140, 8, 80, '#1e1e24', { wall: true, elev: 95, k: 'tv televizor' }),
  I('tvstand', 'living', 'TV tumba', 180, 42, 50, '#f2efe9', { k: 'tumba tv' }),
  I('rug', 'living', 'Gilam', 240, 170, 1, '#c9b8e8', { flat: true, k: 'gilam rug' }),
  I('curtain', 'living', 'Parda', 200, 12, 250, '#e8dcc8', { wall: true, elev: 5, k: 'parda curtain' }),
  I('bookcase', 'living', 'Javon', 120, 35, 200, '#d9c3a3', { k: 'javon shelf kitob' }),
  I('bed2', 'bedroom', 'Ikki kishilik karavot', 180, 210, 100, '#ece4f7', { k: 'karavot bed' }),
  I('bed1', 'bedroom', 'Bir kishilik karavot', 100, 205, 95, '#dfe9f7', { k: 'karavot bed' }),
  I('nightstand', 'bedroom', 'Tumbochka', 50, 40, 55, '#c7a27a', { k: 'tumbochka' }),
  I('wardrobe', 'bedroom', 'Shkaf', 180, 60, 220, '#efe9df', { k: 'shkaf wardrobe' }),
  I('dresser', 'bedroom', 'Komod', 120, 48, 85, '#b88b60', { k: 'komod' }),
  I('kitchen_base', 'kitchen', 'Oshxona moduli', 240, 60, 90, '#f4f2ee', { k: 'oshxona modul shkaf' }),
  I('kitchen_wall', 'kitchen', 'Yuqori shkaf', 240, 35, 70, '#f4f2ee', { wall: true, elev: 145, k: 'oshxona yuqori shkaf' }),
  I('stove', 'kitchen', 'Plita', 60, 60, 90, '#cfd2d6', { k: 'plita gaz stove' }),
  I('fridge', 'kitchen', 'Muzlatgich', 70, 70, 190, '#e3e6ea', { k: 'muzlatgich fridge' }),
  I('ksink', 'kitchen', 'Oshxona rakovinasi', 80, 60, 90, '#f4f2ee', { k: 'rakovina sink' }),
  I('dining', 'kitchen', 'Ovqat stoli', 160, 90, 75, '#9a6b43', { k: 'stol ovqat dining' }),
  I('chair', 'kitchen', 'Stul', 45, 50, 90, '#7b5a3c', { k: 'stul chair' }),
  I('bathtub', 'bath', 'Vanna', 170, 75, 58, '#ffffff', { k: 'vanna bath' }),
  I('shower', 'bath', 'Dush kabina', 90, 90, 210, '#dfeff5', { k: 'dush shower' }),
  I('toilet', 'bath', 'Unitaz', 40, 65, 78, '#ffffff', { k: 'unitaz hojatxona toilet' }),
  I('sink', 'bath', 'Rakovina', 60, 45, 85, '#ffffff', { k: 'rakovina sink' }),
  I('washer', 'bath', 'Kir yuvish mashinasi', 60, 60, 85, '#eef0f2', { k: 'kir mashina washer' }),
  I('desk', 'office', 'Ish stoli', 140, 70, 75, '#c9a77c', { k: 'stol desk ish' }),
  I('ochair', 'office', 'Ofis kreslosi', 60, 60, 110, '#2f2f38', { k: 'kreslo ofis stul' }),
  I('shelf', 'office', 'Devor javoni', 100, 25, 4, '#c9a77c', { wall: true, elev: 160, k: 'javon devor shelf' }),
  I('ceiling_lamp', 'light', 'Shift chirog‘i', 50, 50, 30, '#f5e6b8', { ceil: true, k: 'chiroq lamp shift' }),
  I('floor_lamp', 'light', 'Torsher', 40, 40, 165, '#f5e6b8', { k: 'chiroq torsher lamp' }),
  I('table_lamp', 'light', 'Stol lampasi', 25, 25, 45, '#f5e6b8', { elev: 55, k: 'chiroq lampa' }),
  I('plant', 'decor', 'Gul tuvak', 45, 45, 120, '#3f8f4f', { k: 'gul tuvak plant' }),
  I('picture', 'decor', 'Rasm', 90, 4, 60, '#7c3aed', { wall: true, elev: 140, k: 'rasm surat picture' }),
  I('mirror', 'decor', 'Ko‘zgu', 60, 4, 100, '#cfe3ee', { wall: true, elev: 100, k: 'kozgu oyna mirror' }),
  I('vase', 'decor', 'Vaza', 25, 25, 40, '#d4a373', { k: 'vaza' }),
  I('stairs', 'struct', 'Zinapoya', 100, 300, 280, '#c8b9a6', { stairs: true, k: 'zina zinapoya stairs' }),
  I('column', 'struct', 'Ustun', 30, 30, 280, '#e7e3dc', { k: 'ustun column' }),
  I('tree', 'outdoor', 'Daraxt', 300, 300, 500, '#3c8d40', { outdoor: true, k: 'daraxt tree' }),
  I('bush', 'outdoor', 'Buta', 120, 120, 100, '#4c9a46', { outdoor: true, k: 'buta bush' }),
  I('flowers', 'outdoor', 'Gulzor', 150, 80, 40, '#e05f9a', { outdoor: true, k: 'gul gulzor flowers' }),
  I('fence', 'outdoor', 'Panjara', 300, 8, 150, '#6d5a4a', { outdoor: true, k: 'panjara devor fence' }),
  I('gate', 'outdoor', 'Darvoza', 400, 12, 200, '#3d3a45', { outdoor: true, k: 'darvoza gate' }),
  I('pool', 'outdoor', 'Basseyn', 800, 400, 140, '#47b3e0', { outdoor: true, flat: true, k: 'basseyn pool' }),
  I('path', 'outdoor', 'Yo‘lak', 120, 600, 2, '#c9c3b8', { outdoor: true, flat: true, k: 'yolak path' }),
  I('olamp', 'outdoor', 'Tashqi chiroq', 30, 30, 250, '#2d2d33', { outdoor: true, k: 'chiroq tashqi lamp' }),
  I('bench', 'outdoor', 'Skameyka', 160, 55, 80, '#8b5e3c', { outdoor: true, k: 'skameyka bench' }),
  I('car', 'outdoor', 'Mashina', 190, 450, 145, '#7c3aed', { outdoor: true, k: 'mashina car garaj' }),
  I('pine', 'outdoor', 'Archa', 220, 220, 600, '#2f6b3a', { outdoor: true, k: 'archa qarag‘ay pine daraxt' }),
  I('hedge', 'outdoor', 'Jonli to‘siq', 300, 60, 120, '#3f7f3c', { outdoor: true, k: 'tosiq buta hedge' }),
  I('sori', 'outdoor', 'So‘ri (tapchan)', 250, 200, 55, '#9a6b43', { outdoor: true, k: 'sori tapchan supa' }),
  I('mangal', 'outdoor', 'Mangal', 100, 45, 85, '#3d3a45', { outdoor: true, k: 'mangal grill kabob' }),
  I('umbrella', 'outdoor', 'Soyabon', 260, 260, 250, '#f2efe9', { outdoor: true, k: 'soyabon umbrella' }),
  I('garden_bed', 'outdoor', 'Ekin joyi', 300, 120, 30, '#6b4a2f', { outdoor: true, k: 'poliz ekin gryadka bog' }),
  I('swing', 'outdoor', 'Arg‘imchoq', 200, 120, 210, '#7c3aed', { outdoor: true, k: 'argimchoq swing bolalar' }),
  I('glight', 'outdoor', 'Yo‘lak chirog‘i', 20, 20, 60, '#2d2d33', { outdoor: true, k: 'chiroq yolak' }),
  I('wall_lamp', 'light', 'Devor chirog‘i', 30, 15, 25, '#f5e6b8', { wall: true, elev: 180, k: 'chiroq devor bra' }),
  I('fireplace', 'living', 'Kamin', 140, 45, 110, '#e8e2d6', { k: 'kamin fireplace' }),
  I('ac', 'living', 'Konditsioner', 90, 22, 30, '#f7f7f5', { wall: true, elev: 215, k: 'konditsioner ac sovutgich' })
];
export const byKind = Object.fromEntries(ITEMS.map(i => [i.kind, i]));
export function search(q, cat) {
  q = (q || '').trim().toLowerCase();
  return ITEMS.filter(i => (!cat || i.cat === cat) && (!q || (i.name + ' ' + (i.k || '')).toLowerCase().includes(q)));
}

// ---------------------------------------------------------------- 2D belgi (yuqoridan ko'rinish), lokal koordinatada (markaz 0,0)
export function drawSymbol(ctx, it, s) {
  const w = it.w * s, d = it.d * s, x = -w / 2, y = -d / 2;
  const line = '#3b3350';
  ctx.lineWidth = Math.max(1, s * 1.6); ctx.strokeStyle = line; ctx.fillStyle = it.color || '#ddd';
  const R = (rx, ry, rw, rh, f = true) => { ctx.beginPath(); ctx.rect(rx, ry, rw, rh); if (f) ctx.fill(); ctx.stroke(); };
  const C = (cx, cy, r, f = true) => { ctx.beginPath(); ctx.arc(cx, cy, Math.max(1, r), 0, 7); if (f) ctx.fill(); ctx.stroke(); };
  const k = it.kind;
  ctx.save();
  if (['tree', 'bush', 'plant'].includes(k)) { ctx.globalAlpha = .85; C(0, 0, Math.min(w, d) / 2); ctx.globalAlpha = 1; C(0, 0, Math.min(w, d) / 7); }
  else if (k === 'flowers') { R(x, y, w, d); ctx.fillStyle = '#fff3'; for (let i = 0; i < 6; i++) C(x + w * (0.15 + i * 0.14), y + d * (i % 2 ? .35 : .65), Math.min(w, d) * .1); }
  else if (k === 'pool') { ctx.fillStyle = '#e9e5df'; R(x, y, w, d); ctx.fillStyle = it.color; R(x + 12 * s, y + 12 * s, w - 24 * s, d - 24 * s); }
  else if (k === 'rug' || k === 'path') { ctx.setLineDash([4, 3]); R(x, y, w, d); ctx.setLineDash([]); }
  else if (k === 'sofa' || k === 'sofa_l') {
    R(x, y, w, d); ctx.fillStyle = '#ffffff40'; R(x, y, w, d * .28);
    R(x, y, w * .1, d); R(x + w * .9, y, w * .1, d);
    if (k === 'sofa_l') R(x + w * .62, y, w * .38, d);
  }
  else if (k === 'armchair' || k === 'ochair') { R(x, y, w, d); ctx.fillStyle = '#ffffff40'; R(x, y, w, d * .25); R(x, y, w * .15, d); R(x + w * .85, y, w * .15, d); }
  else if (k === 'bed1' || k === 'bed2') { R(x, y, w, d); ctx.fillStyle = '#fff'; const n = k === 'bed2' ? 2 : 1; for (let i = 0; i < n; i++) R(x + w * (0.08 + i * 0.47), y + d * .05, w * (n === 2 ? .38 : .84), d * .14); ctx.fillStyle = '#ffffff70'; R(x, y + d * .3, w, d * .7); }
  else if (k === 'toilet') { R(x + w * .1, y, w * .8, d * .3); ctx.beginPath(); ctx.ellipse(0, y + d * .63, w * .42, d * .35, 0, 0, 7); ctx.fill(); ctx.stroke(); }
  else if (k === 'bathtub') { R(x, y, w, d); ctx.beginPath(); ctx.ellipse(0, 0, w * .42, d * .36, 0, 0, 7); ctx.stroke(); }
  else if (k === 'sink' || k === 'ksink') { R(x, y, w, d); ctx.beginPath(); ctx.ellipse(0, d * .05, w * .3, d * .28, 0, 0, 7); ctx.stroke(); }
  else if (k === 'shower') { R(x, y, w, d); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w, y + d); ctx.moveTo(x + w, y); ctx.lineTo(x, y + d); ctx.stroke(); }
  else if (k === 'stove') { R(x, y, w, d); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) C(a * w * .22, b * d * .22, Math.min(w, d) * .14, false); }
  else if (k === 'dining' || k === 'coffee' || k === 'desk') { R(x, y, w, d); }
  else if (k === 'chair') { R(x, y + d * .2, w, d * .8); R(x, y, w, d * .2); }
  else if (k === 'stairs') {
    R(x, y, w, d); const n = Math.max(3, Math.round(it.d / 28));
    for (let i = 1; i < n; i++) { ctx.beginPath(); ctx.moveTo(x, y + d * i / n); ctx.lineTo(x + w, y + d * i / n); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(0, y + d * .9); ctx.lineTo(0, y + d * .1); ctx.lineTo(-w * .15, y + d * .2); ctx.moveTo(0, y + d * .1); ctx.lineTo(w * .15, y + d * .2); ctx.stroke();
  }
  else if (k === 'pine') { ctx.globalAlpha = .9; for (const r of [.5, .34, .18]) C(0, 0, Math.min(w, d) * r); ctx.globalAlpha = 1; }
  else if (k === 'hedge') { ctx.beginPath(); ctx.roundRect(x, y, w, d, d / 2); ctx.fill(); ctx.stroke(); }
  else if (k === 'umbrella' || k === 'swing') { if (k === 'umbrella') { C(0, 0, Math.min(w, d) / 2); for (let i = 0; i < 8; i++) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(i * .785) * w / 2, Math.sin(i * .785) * d / 2); ctx.stroke(); } } else { R(x, y, w, d, false); R(-w * .2, -d * .1, w * .4, d * .2); } }
  else if (k === 'sori') { R(x, y, w, d); ctx.fillStyle = '#c0392b'; R(x + w * .1, y + d * .1, w * .8, d * .8); ctx.fillStyle = '#f4d35e'; R(x + w * .1, y + d * .1, w * .8, d * .12); }
  else if (k === 'garden_bed') { R(x, y, w, d); ctx.strokeStyle = '#3f8f4f'; for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(x + 4 * s, y + d * i / 4); ctx.lineTo(x + w - 4 * s, y + d * i / 4); ctx.stroke(); } }
  else if (k === 'ceiling_lamp' || k === 'floor_lamp' || k === 'table_lamp' || k === 'olamp' || k === 'glight' || k === 'wall_lamp') { C(0, 0, Math.min(w, d) / 2); ctx.beginPath(); ctx.moveTo(-w / 3, 0); ctx.lineTo(w / 3, 0); ctx.moveTo(0, -d / 3); ctx.lineTo(0, d / 3); ctx.stroke(); }
  else if (k === 'column' || k === 'vase') { C(0, 0, Math.min(w, d) / 2); }
  else if (k === 'car') { ctx.beginPath(); ctx.roundRect(x, y, w, d, w * .25); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#cfe6ff'; R(x + w * .15, y + d * .22, w * .7, d * .16); R(x + w * .15, y + d * .62, w * .7, d * .12); }
  else if (k === 'fence' || k === 'gate') { R(x, y, w, d); const n = Math.max(2, Math.round(it.w / 30)); for (let i = 0; i <= n; i++) R(x + w * i / n - 2 * s, y - 2 * s, 4 * s, d + 4 * s); }
  else { R(x, y, w, d); if (it.wall) { ctx.fillStyle = line; R(x, y, w, Math.max(2, d * .35)); } }
  ctx.restore();
}
