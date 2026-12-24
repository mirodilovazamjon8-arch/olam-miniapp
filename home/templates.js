// Olam HOME — tayyor shablonlar. Har biri haqiqiy, tahrirlanadigan loyiha modelini yaratadi.
// Shablon ochilganda asl nusxa o'zgarmaydi: har safar yangi nusxa (yangi id) quriladi.
import { newProject, emptyFloor, addRoom, rectPoly, addOpening, uid, resolveItem, snapItemToWall, ROOM_TYPES } from './model.js?v=h3';
import { byKind } from './catalog.js?v=h3';

function B(p, fi = 0) {
  const f = () => p.floors[fi];
  const api = {
    room(x, y, w, h, type, name) { const r = addRoom(f(), rectPoly(x, y, w, h), type, p.wallT); if (name) r.name = name; return api; },
    door(x, y, w = 90, style) { addOpening(f(), 'door', { x, y }, { w, style }); return api; },
    win(x, y, w = 140, h, sill) { addOpening(f(), 'window', { x, y }, { w, h, sill }); return api; },
    item(kind, x, y, rot = 0, over = {}) {
      const c = byKind[kind]; const it = { id: uid(), kind, x, y, rot, w: c.w, d: c.d, h: c.h, color: c.color, elev: c.elev || 0, ...over };
      if (kind === 'stairs') it.h = f().height;
      f().items.push(it); if (over.wallSnap) { delete it.wallSnap; snapItemToWall(f(), it); } if (!c.outdoor && kind !== 'rug' && kind !== 'ceiling_lamp') resolveItem(f(), it);
      return api;
    },
    floor(i) { while (p.floors.length <= i) p.floors.push(emptyFloor(p.floors.length, p.wallH)); return B(p, i); }
  };
  return api;
}
const site = (p, x, y, w, h) => { p.site = { poly: rectPoly(x, y, w, h), grass: '#8cc56b' }; };

// 1 qavatli zamonaviy uy: 12 x 10 m
function houseShell(p, b, ox = 0, oy = 0, furnish = true) {
  b.room(ox, oy, 600, 500, 'living').room(ox + 600, oy, 600, 500, 'kitchen')
    .room(ox, oy + 500, 400, 500, 'bedroom').room(ox + 400, oy + 500, 200, 500, 'hall')
    .room(ox + 600, oy + 500, 350, 500, 'bedroom', 'Bolalar xonasi').room(ox + 950, oy + 500, 250, 300, 'bath').room(ox + 950, oy + 800, 250, 200, 'wc');
  b.door(ox + 500, oy + 1000, 100).door(ox + 600, oy + 250).door(ox + 400, oy + 750).door(ox + 600, oy + 750).door(ox + 950, oy + 650, 80).door(ox + 950, oy + 900, 70).door(ox + 500, oy + 500);
  b.win(ox + 300, oy, 220).win(ox, oy + 250, 160).win(ox + 900, oy, 180).win(ox, oy + 750).win(ox + 775, oy + 1000).win(ox + 200, oy + 1000).win(ox + 1200, oy + 650, 80, 60, 150);
  p.floors[0].rooms.find(r => r.name === 'Bolalar xonasi').type = 'kids';
  if (!furnish) return;
  b.item('sofa', ox + 300, oy + 400, 180).item('coffee', ox + 300, oy + 290).item('rug', ox + 300, oy + 300).item('tvstand', ox + 300, oy + 40).item('tv', ox + 300, oy + 15, 0, { wallSnap: true })
    .item('armchair', ox + 90, oy + 300, 90).item('plant', ox + 560, oy + 50).item('ceiling_lamp', ox + 300, oy + 250)
    .item('kitchen_base', ox + 900, oy + 40).item('kitchen_wall', ox + 900, oy + 20, 0, { wallSnap: true }).item('fridge', ox + 1150, oy + 45).item('dining', ox + 880, oy + 330).item('chair', ox + 840, oy + 400, 180).item('chair', ox + 920, oy + 400, 180).item('chair', ox + 840, oy + 260).item('chair', ox + 920, oy + 260)
    .item('bed2', ox + 200, oy + 615).item('nightstand', ox + 70, oy + 535).item('nightstand', ox + 330, oy + 535).item('wardrobe', ox + 200, oy + 960, 180)
    .item('bed1', ox + 700, oy + 620).item('desk', ox + 840, oy + 960, 180).item('ochair', ox + 840, oy + 900).item('rug', ox + 760, oy + 760, 0, { w: 160, d: 120, color: '#f6c6d8' })
    .item('bathtub', ox + 1100, oy + 545).item('sink', ox + 1170, oy + 720, 270).item('toilet', ox + 1100, oy + 950, 180).item('sink', ox + 1170, oy + 850, 270);
}

export const TEMPLATES = [
  { id: 'house', group: 'house', name: 'Zamonaviy uy', tag: 'Kichik uylar', make() { const p = newProject('house', 'Zamonaviy uy'); houseShell(p, B(p)); site(p, -400, -500, 2000, 2000); return p; } },
  { id: 'apartment', group: 'house', name: '2 xonali kvartira', tag: 'Kvartiralar', make() {
    const p = newProject('apartment', '2 xonali kvartira'); p.roof.type = 'none'; const b = B(p);
    b.room(0, 0, 500, 450, 'living').room(500, 0, 350, 450, 'bedroom').room(0, 450, 300, 300, 'kitchen').room(300, 450, 250, 300, 'hall').room(550, 450, 300, 180, 'bath').room(550, 630, 300, 120, 'wc').room(0, -150, 500, 150, 'balcony');
    b.door(425, 750, 90).door(400, 450).door(500, 300).door(300, 600).door(550, 540, 80).door(550, 690, 70).door(250, 0, 160, 'sliding');
    b.win(675, 0, 160).win(0, 225, 180).win(0, 600, 120).win(250, -150, 300, 130, 90);
    b.item('sofa_l', 200, 330, 180).item('tvstand', 250, 40).item('rug', 250, 230).item('bed2', 675, 300, 180).item('wardrobe', 800, 225, 270).item('kitchen_base', 40, 600, 90, { w: 280 }).item('dining', 180, 600, 90, { w: 120, d: 80 }).item('bathtub', 700, 500).item('toilet', 700, 720, 180).item('washer', 820, 560, 270);
    return p; } },
  { id: 'yard', group: 'house', name: 'Hovlili uy', tag: 'Hovli va bog‘', make() {
    const p = newProject('yard', 'Hovlili uy'); const b = B(p); houseShell(p, b, 0, 0, true); site(p, -800, -1400, 2800, 2800);
    b.item('pool', 600, -800).item('path', 500, 1300, 0, { d: 500 }).item('gate', 500, 1390).item('fence', -350, 1395, 0, { w: 900 }).item('fence', 1350, 1395, 0, { w: 1300 })
      .item('tree', -500, -1000).item('tree', 1700, -1000).item('tree', -550, 600).item('tree', 1700, 700).item('flowers', 200, 1150).item('flowers', 800, 1150).item('bush', -200, 1150).item('bush', 1300, 1150)
      .item('bench', 600, -300).item('olamp', 350, 1250).item('olamp', 650, 1250).item('car', 1600, 1000, 90);
    return p; } },
  { id: 'two', group: 'house', name: 'Ikki qavatli uy', tag: 'Ikki qavatli', make() {
    const p = newProject('two', 'Ikki qavatli uy'); const b = B(p);
    b.room(0, 0, 700, 500, 'living').room(700, 0, 400, 500, 'kitchen').room(0, 500, 400, 400, 'office').room(400, 500, 300, 400, 'hall').room(700, 500, 400, 400, 'garage');
    b.door(550, 900, 100).door(700, 250).door(400, 700).door(700, 700).door(900, 900, 250, 'garage').door(550, 500);
    b.win(350, 0, 240).win(900, 0, 160).win(0, 250).win(0, 700).win(1100, 250);
    b.item('stairs', 470, 650, 0, { w: 100, d: 300 }).item('sofa', 300, 420, 180).item('coffee', 300, 300).item('tvstand', 300, 40).item('kitchen_base', 900, 40).item('dining', 900, 300).item('desk', 200, 860, 180).item('car', 900, 700, 90);
    const b2 = b.floor(1);
    b2.room(0, 0, 550, 500, 'bedroom').room(550, 0, 550, 500, 'bedroom', 'Bolalar xonasi').room(0, 500, 400, 400, 'bath').room(400, 500, 300, 400, 'hall').room(700, 500, 400, 400, 'bedroom', 'Mehmon xonasi').room(0, -200, 550, 200, 'balcony');
    b2.door(300, 500).door(625, 500).door(400, 700).door(700, 700).door(275, 0, 160, 'sliding');
    b2.win(800, 0, 160).win(0, 250).win(0, 700, 80, 60, 150).win(1100, 700).win(1100, 250);
    b2.item('bed2', 280, 380, 180).item('wardrobe', 40, 250, 90).item('bed1', 830, 380, 180).item('bathtub', 200, 545).item('toilet', 60, 820, 90).item('bed2', 900, 760);
    p.floors[1].rooms.find(r => r.name === 'Bolalar xonasi').type = 'kids';
    site(p, -500, -600, 2100, 2100);
    return p; } },
  { id: 'multi', group: 'house', name: '4 qavatli turar-joy', tag: 'Ko‘p qavatli', make() {
    const p = newProject('multi', '4 qavatli turar-joy bino'); p.roof.type = 'flat';
    for (let fl = 0; fl < 4; fl++) {
      const b = B(p).floor(fl);
      b.room(0, 0, 800, 600, 'living', 'Kvartira A').room(800, 0, 300, 600, 'hall', 'Zinapoya').room(1100, 0, 800, 600, 'living', 'Kvartira B');
      b.door(800, 300).door(1100, 300).win(200, 0, 160).win(600, 0, 160).win(1300, 0, 160).win(1700, 0, 160).win(400, 600, 200).win(1500, 600, 200).win(0, 300).win(1900, 300);
      if (fl === 0) b.door(950, 600, 140, 'double');
      if (fl < 3) b.item('stairs', 950, 300, 0, { w: 140, d: 320 });
    }
    site(p, -600, -600, 3100, 1800); return p; } },
  { id: 'commercial', group: 'house', name: 'Do‘kon va ofis', tag: 'Tijorat', make() {
    const p = newProject('commercial', 'Tijorat binosi'); p.roof.type = 'flat'; const b = B(p);
    b.room(0, 0, 1200, 700, 'shop').room(1200, 0, 500, 400, 'office').room(1200, 400, 500, 300, 'storage').room(0, 700, 1700, 200, 'hall', 'Kirish zonasi');
    b.door(600, 900, 200, 'double').door(1200, 200).door(1200, 550).door(600, 700, 200, 'double');
    b.win(250, 900, 350, 220, 30).win(1000, 900, 350, 220, 30).win(300, 0, 300).win(900, 0, 300).win(1450, 0, 200).win(1700, 200);
    b.item('bookcase', 100, 40).item('bookcase', 250, 40).item('bookcase', 400, 40).item('desk', 1000, 600, 0, { w: 200 }).item('desk', 1450, 300, 180).item('ochair', 1450, 230).item('plant', 50, 650).item('plant', 1150, 650);
    site(p, -400, -400, 2500, 1700); return p; } },
  // interyer shablonlari
  { id: 'int_bed', group: 'interior', name: 'Minimalist yotoqxona', tag: 'Minimalist', make() {
    const p = newProject('interior', 'Minimalist yotoqxona'); p.roof.type = 'none'; const b = B(p);
    b.room(0, 0, 450, 400, 'bedroom').door(380, 400).win(225, 0, 200);
    p.floors[0].rooms[0].wall = '#ece6f8'; p.floors[0].rooms[0].floor = 'wood_dark';
    b.item('bed2', 225, 120, 0, { color: '#f1ecf9' }).item('nightstand', 95, 35).item('nightstand', 355, 35).item('table_lamp', 95, 35).item('table_lamp', 355, 35).item('wardrobe', 40, 260, 90).item('rug', 225, 250, 0, { w: 200, d: 140, color: '#d9cdf0' }).item('plant', 410, 330).item('picture', 225, 5, 0, { wallSnap: true });
    return p; } },
  { id: 'int_kitchen', group: 'interior', name: 'Zamonaviy oshxona', tag: 'Oshxona', make() {
    const p = newProject('interior', 'Zamonaviy oshxona'); p.roof.type = 'none'; const b = B(p);
    b.room(0, 0, 500, 400, 'kitchen').door(450, 400).win(250, 0, 160);
    p.floors[0].rooms[0].floor = 'marble';
    b.item('kitchen_base', 120, 40, 0, { w: 220, color: '#2f2a3a' }).item('stove', 270, 40).item('ksink', 360, 40).item('fridge', 450, 45).item('kitchen_wall', 150, 20, 0, { wallSnap: true, w: 220, color: '#2f2a3a' }).item('dining', 230, 260).item('chair', 190, 330, 180).item('chair', 270, 330, 180).item('chair', 190, 190).item('chair', 270, 190).item('ceiling_lamp', 230, 260);
    return p; } },
  { id: 'int_living', group: 'interior', name: 'Klassik mehmonxona', tag: 'Klassik', make() {
    const p = newProject('interior', 'Klassik mehmonxona'); p.roof.type = 'none'; const b = B(p);
    b.room(0, 0, 600, 500, 'living').door(550, 500).win(200, 0, 160).win(450, 0, 160).win(0, 250, 180);
    p.floors[0].rooms[0].wall = '#f6e9dc'; p.floors[0].rooms[0].floor = 'parquet';
    b.item('sofa', 300, 400, 180, { color: '#7a3b3b' }).item('armchair', 110, 270, 90, { color: '#a8673f' }).item('armchair', 490, 270, 270, { color: '#a8673f' }).item('coffee', 300, 270).item('rug', 300, 280, 0, { color: '#b4876b' }).item('bookcase', 300, 20, 0, { w: 200 }).item('floor_lamp', 40, 460).item('curtain', 200, 10, 0, { wallSnap: true, w: 220 }).item('curtain', 450, 10, 0, { wallSnap: true, w: 220 }).item('ceiling_lamp', 300, 250);
    return p; } },
  { id: 'int_bath', group: 'interior', name: 'Hammom', tag: 'Hammom', make() {
    const p = newProject('interior', 'Hammom'); p.roof.type = 'none'; const b = B(p);
    b.room(0, 0, 300, 250, 'bath').door(250, 250, 80).win(150, 0, 80, 60, 150);
    p.floors[0].rooms[0].wall = '#e3ecf7'; p.floors[0].rooms[0].floor = 'marble';
    b.item('bathtub', 100, 45).item('sink', 255, 100, 270).item('mirror', 290, 100, 270, { wallSnap: true }).item('toilet', 40, 200, 90).item('washer', 255, 200, 270).item('plant', 150, 210);
    return p; } },
  // eksteryer shablonlari
  { id: 'ext_garden', group: 'exterior', name: 'Bog‘li hovli', tag: 'Hovli va bog‘', make() {
    const p = newProject('exterior', 'Bog‘li hovli'); const b = B(p);
    b.room(0, 0, 800, 600, 'living', 'Uy').door(400, 600, 120).win(200, 600).win(600, 600).win(0, 300).win(800, 300).room(0, 600, 800, 250, 'terrace');
    p.floors[0].rooms[1].floor = 'wood_dark'; site(p, -700, -500, 2200, 2400);
    b.item('path', 400, 1250, 0, { d: 700 }).item('tree', -400, 1100).item('tree', 1200, 1100).item('tree', -400, 0).item('tree', 1200, 0).item('flowers', 150, 1050).item('flowers', 650, 1050).item('flowers', 150, 1350).item('flowers', 650, 1350)
      .item('bush', -100, 900).item('bush', 900, 900).item('bench', 400, 760, 0).item('olamp', 300, 1500).item('olamp', 500, 1500).item('gate', 400, 1890).item('fence', -350, 1895, 0, { w: 700 }).item('fence', 1150, 1895, 0, { w: 700 })
      .item('sori', -380, 450, 90).item('mangal', 1150, 450, 270).item('garden_bed', 1150, 1450, 90).item('pine', -450, 1650).item('swing', -300, 1400);
    return p; } },
  { id: 'ext_villa', group: 'exterior', name: 'Basseynli villa', tag: 'Luxury villalar', make() {
    const p = newProject('exterior', 'Basseynli villa'); p.roof.type = 'hip'; p.roof.color = '#3d3a45'; p.facade.color = '#fbfaf7'; const b = B(p);
    houseShell(p, b, 0, 0, true); b.room(0, -400, 1200, 400, 'terrace'); p.floors[0].rooms.at(-1).floor = 'stone'; b.door(300, 0, 200, 'sliding').door(900, 0, 200, 'sliding');
    site(p, -800, -1600, 2800, 3000);
    b.item('pool', 600, -1000, 0, { w: 1000, d: 400 }).item('tree', -500, -1300).item('tree', 1700, -1300).item('tree', -500, 900).item('tree', 1700, 900).item('bench', 200, -600).item('bench', 1000, -600).item('olamp', -100, -500).item('olamp', 1300, -500).item('car', 1600, 300, 90, { color: '#1e1e24' });
    return p; } }
];
export const tplById = Object.fromEntries(TEMPLATES.map(t => [t.id, t]));
export function makeFromTemplate(id) {
  const t = tplById[id]; const p = t.make(); const now = Date.now();
  p.id = uid(); p.createdAt = p.updatedAt = p.openedAt = now; p.fromTemplate = id; return p;
}
void ROOM_TYPES;
