// Olam HOME — Yurish rejimi: 1-shaxs, 3-shaxs va erkin kamera. Mobil joystik, yugurish,
// eshiklarni ochish/yopish, zinadan chiqish/tushish, hovliga chiqish. Devorlar va mebel bilan to'qnashuv.
import { THREE } from './view3d.js?v=h3';
import { wallLen, pointInPoly, centroid, area, itemCorners } from './model.js?v=h3';
import { byKind } from './catalog.js?v=h3';

const EYE = 1.62, RAD = .26, HEAD = 1.45;
const NO_COLLIDE = new Set(['rug', 'path', 'pool', 'stairs', 'gate', 'flowers', 'garden_bed', 'glight', 'curtain']);
const TRUNK = new Set(['tree', 'pine', 'umbrella', 'olamp', 'floor_lamp']);
const MODES = { first: '1-shaxs', third: '3-shaxs', free: 'Erkin kamera' };

function segHit(px, pz, qx, qz, ax, az, bx, bz) {
  const rx = qx - px, rz = qz - pz, sx = bx - ax, sz = bz - az, den = rx * sz - rz * sx; if (Math.abs(den) < 1e-9) return null;
  const t = ((ax - px) * sz - (az - pz) * sx) / den, u = ((ax - px) * rz - (az - pz) * rx) / den;
  return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? t : null;
}

export class Walk {
  constructor(v3, p, fi, { onExit, toast, icons = {} } = {}) {
    this.v3 = v3; this.p = p; this.fi = fi; this.onExit = onExit; this.toast = toast || (() => { }); this.IC = icons;
    this.mode = 'first'; this.run = false; this.keys = new Set(); this.joy = { x: 0, y: 0 }; this.yaw = 0; this.pitch = -.05; this.bob = 0;
    this.y = v3.levelY(fi); this.onStairs = null; this.lastProg = 0; this.free = null;
    this.cam = v3.camera; this.saved = { fov: this.cam.fov, near: this.cam.near };
    this.cam.fov = 70; this.cam.near = .05; this.cam.up.set(0, 1, 0); this.cam.rotation.order = 'YXZ'; this.cam.updateProjectionMatrix();
    this._spawn(); this._avatar(); this._ui(); this._keys();
  }
  // ---------------------------------------------------------------- boshlang'ich joy
  _spawn() {
    const f = this.p.floors[this.fi], pri = ['hall', 'living', 'kitchen', 'room', 'bedroom', 'office', 'shop'];
    const rooms = f.rooms.filter(r => !['balcony', 'terrace', 'wc', 'storage'].includes(r.type)).sort((a, b) => { const ra = pri.includes(a.type) ? pri.indexOf(a.type) : 99, rb = pri.includes(b.type) ? pri.indexOf(b.type) : 99; return ra - rb || area(b.poly) - area(a.poly); });
    let pt = null;
    for (const r of rooms) { const c = centroid(r.poly); if (pointInPoly(c, r.poly)) { pt = c; break; } }
    if (!pt) { const bb = this.v3._bbox(); pt = { x: (bb.x0 + bb.x1) / 2, y: bb.y1 + 300 }; }
    this.x = pt.x / 100; this.z = pt.y / 100;
    for (let i = 0; i < 4; i++) [this.x, this.z] = this._collide(this.x, this.z);
    const bb = this.v3._bbox(), cx = (bb.x0 + bb.x1) / 200, cz = (bb.y0 + bb.y1) / 200;
    if (Math.hypot(cx - this.x, cz - this.z) > .5) this.yaw = Math.atan2(-(cx - this.x), -(cz - this.z));
    this.y = this.v3.levelY(this.fi);
  }
  // ---------------------------------------------------------------- 3-shaxs avatar (Olam mushugi uslubida)
  _avatar() {
    const g = new THREE.Group(), pur = new THREE.MeshStandardMaterial({ color: '#7c3aed', roughness: .6 }), wh = new THREE.MeshStandardMaterial({ color: '#f6f2ff', roughness: .7 }), bk = new THREE.MeshStandardMaterial({ color: '#17131f', roughness: .4 });
    const add = (geo, mat, x, y, z, sx = 1, sy = 1, sz = 1) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.castShadow = true; g.add(m); return m; };
    add(new THREE.CapsuleGeometry(.24, .62, 6, 14), pur, 0, .62, 0);
    add(new THREE.SphereGeometry(.17, 16, 12), wh, 0, .7, -.12, 1, 1.4, .6);
    const head = add(new THREE.SphereGeometry(.24, 20, 16), pur, 0, 1.36, 0);
    for (const s of [-1, 1]) { const e = add(new THREE.ConeGeometry(.08, .18, 12), pur, s * .13, 1.6, 0); e.rotation.z = -s * .35; add(new THREE.SphereGeometry(.035, 10, 8), bk, s * .085, 1.4, -.21); }
    add(new THREE.SphereGeometry(.03, 8, 6), new THREE.MeshStandardMaterial({ color: '#ff8fb1' }), 0, 1.33, -.235);
    const tail = add(new THREE.CapsuleGeometry(.045, .45, 4, 8), pur, 0, .55, .3); tail.rotation.x = .9;
    for (const s of [-1, 1]) add(new THREE.CapsuleGeometry(.08, .16, 4, 8), pur, s * .12, .12, 0);
    g.visible = false; this.avatar = g; this.head = head; this.v3.scene.add(g);
  }
  // ---------------------------------------------------------------- UI
  _ui() {
    const I = this.IC, el = document.createElement('div'); el.className = 'walk';
    el.innerHTML = `<div class="wk-top"><span class="wk-badge"><b>Yurish</b> · <span data-fl></span> · <span data-md></span></span><button class="wk-x" data-w="exit">${I.close || '✕'}<span>Chiqish</span></button></div>
      <div class="wk-help">W A S D / ↑ ↓ — yurish · ← → — burilish · sichqoncha bilan suring — qarash · Shift — yugurish · E — eshik · C — kamera · Esc — chiqish</div>
      <div class="wk-joy"><div class="wk-knob"></div></div>
      <div class="wk-btns"><button data-w="run">${I.run || '»'}<span>Yugurish</span></button><button data-w="door">${I.door || '🚪'}<span>Eshik</span></button><button data-w="cam">${I.cam || '◎'}<span>Kamera</span></button></div>
      <div class="wk-fly"><button data-w="up">▲</button><button data-w="down">▼</button></div>`;
    this.v3.host.parentElement.appendChild(el); this.el = el;
    const joy = el.querySelector('.wk-joy'), knob = el.querySelector('.wk-knob'), ptrs = new Map();
    this.fly = 0;
    const setKnob = (dx, dy) => { knob.style.transform = `translate(${dx}px, ${dy}px)`; };
    el.addEventListener('pointerdown', e => {
      const b = e.target.closest('[data-w]');
      if (b) { const a = b.dataset.w; if (a === 'up' || a === 'down') { this.fly = a === 'up' ? 1 : -1; b.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, { kind: 'fly' }); } return; }
      el.setPointerCapture(e.pointerId);
      const jr = joy.getBoundingClientRect(), jc = { x: jr.left + jr.width / 2, y: jr.top + jr.height / 2 };
      const inJoy = Math.hypot(e.clientX - jc.x, e.clientY - jc.y) < jr.width * .8 && getComputedStyle(joy).display !== 'none';
      if (inJoy) { ptrs.set(e.pointerId, { kind: 'joy', c: jc, R: jr.width / 2 }); joy.classList.add('on'); }
      else ptrs.set(e.pointerId, { kind: 'look', x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now() });
    });
    el.addEventListener('pointermove', e => {
      const P = ptrs.get(e.pointerId); if (!P) return;
      if (P.kind === 'joy') { let dx = e.clientX - P.c.x, dy = e.clientY - P.c.y; const d = Math.hypot(dx, dy), m = P.R * .75; if (d > m) { dx *= m / d; dy *= m / d; } setKnob(dx, dy); this.joy = { x: dx / m, y: -dy / m }; }
      else if (P.kind === 'look') { const k = e.pointerType === 'mouse' ? .0042 : .0055; this.yaw -= (e.clientX - P.x) * k; this.pitch = Math.max(-1.35, Math.min(1.35, this.pitch - (e.clientY - P.y) * k * .85)); P.x = e.clientX; P.y = e.clientY; }
    });
    const up = e => {
      const P = ptrs.get(e.pointerId); if (!P) return; ptrs.delete(e.pointerId);
      if (P.kind === 'joy') { this.joy = { x: 0, y: 0 }; setKnob(0, 0); joy.classList.remove('on'); }
      else if (P.kind === 'fly') this.fly = 0;
      else if (P.kind === 'look' && Math.hypot(e.clientX - P.sx, e.clientY - P.sy) < 7 && performance.now() - P.t < 400) this._tap(e.clientX, e.clientY);
    };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    el.addEventListener('click', e => { const a = e.target.closest('[data-w]')?.dataset.w; if (a === 'exit') this.exit(); else if (a === 'run') { this.run = !this.run; this._sync(); } else if (a === 'door') this.toggleNearestDoor(); else if (a === 'cam') this.cycleMode(); });
    el.addEventListener('wheel', e => { e.preventDefault(); if (this.mode === 'third') this.dist = Math.max(1.4, Math.min(6, (this.dist || 2.8) * Math.exp(e.deltaY * .001))); }, { passive: false });
    el.addEventListener('contextmenu', e => e.preventDefault());
    this._sync();
  }
  _sync() {
    this.el.querySelector('[data-fl]').textContent = this.mode === 'free' ? 'Erkin' : (this.p.floors[this.fi]?.name || '');
    this.el.querySelector('[data-md]').textContent = MODES[this.mode];
    this.el.querySelector('[data-w=run]').classList.toggle('on', this.run);
    this.el.classList.toggle('free', this.mode === 'free');
  }
  _keys() {
    this.kd = e => {
      const t = (e.target.tagName || '').toLowerCase(); if (t === 'input' || t === 'textarea' || t === 'select') return;
      const k = e.key.toLowerCase();
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ', 'q', 'x', 'shift'].includes(k)) { e.preventDefault(); this.keys.add(k); }
      if (k === 'e' && !e.repeat) this.toggleNearestDoor();
      if (k === 'c' && !e.repeat) this.cycleMode();
      if (k === 'escape') this.exit();
      e.stopPropagation();
    };
    this.ku = e => this.keys.delete(e.key.toLowerCase());
    this.blur = () => this.keys.clear();
    window.addEventListener('keydown', this.kd, true); window.addEventListener('keyup', this.ku, true); window.addEventListener('blur', this.blur);
  }
  // ---------------------------------------------------------------- amallar
  cycleMode() {
    const order = ['first', 'third', 'free'], next = order[(order.indexOf(this.mode) + 1) % 3];
    if (next === 'free') this.free = { x: this.x, y: this.y + EYE, z: this.z };
    if (this.mode === 'free' && next === 'first') { /* erkin kameradan qaytganda tana joyida qoladi */ }
    this.mode = next; this.avatar.visible = next === 'third'; this._sync(); this.toast(MODES[next]);
  }
  _doorsNear(maxD) {
    const out = []; for (const d of this.v3.doors.values()) { if (d.fi !== this.fi && !(this.onStairs && d.fi === this.fi + 1)) continue; const dist = Math.hypot(d.x - this.px, d.z - this.pz); if (dist < maxD) out.push({ d, dist }); }
    return out.sort((a, b) => a.dist - b.dist);
  }
  get px() { return this.mode === 'free' ? this.free.x : this.x; } get pz() { return this.mode === 'free' ? this.free.z : this.z; }
  toggleNearestDoor() {
    const n = this._doorsNear(2.4)[0]; if (!n) { this.toast('Yaqin atrofda eshik yo‘q'); return; }
    const open = !this.v3.isDoorOpen(n.d.id); this.v3.setDoorOpen(n.d.id, open); this.toast(open ? 'Eshik ochildi' : 'Eshik yopildi');
    try { window.Telegram?.WebApp?.HapticFeedback?.impactOccurred('light'); } catch { }
  }
  _tap(cx, cy) {
    const hit = this.v3._pick(cx, cy); if (!hit) return;
    if (hit.sel.type === 'opening' && this.v3.doors.has(hit.sel.id)) {
      if (hit.dist > 7) { this.toast('Eshikka yaqinroq boring'); return; }
      const open = !this.v3.isDoorOpen(hit.sel.id); this.v3.setDoorOpen(hit.sel.id, open); this.toast(open ? 'Eshik ochildi' : 'Eshik yopildi');
    }
  }
  // ---------------------------------------------------------------- to'qnashuv
  _segs(fi) {
    const f = this.p.floors[fi], out = []; if (!f) return out;
    for (const w of f.walls) {
      const L = wallLen(w); if (L < 2) continue; const ux = (w.b.x - w.a.x) / L, uy = (w.b.y - w.a.y) / L, ht = (w.t || 15) / 200;
      const gaps = f.openings.filter(o => o.wall === w.id && o.kind === 'door' && this.v3.doorProgress(o.id) > .55).map(o => [o.off - o.w / 2 + 5, o.off + o.w / 2 - 5]).sort((a, b) => a[0] - b[0]);
      const push = (s, e) => { if (e - s > .5) out.push({ ax: (w.a.x + ux * s) / 100, az: (w.a.y + uy * s) / 100, bx: (w.a.x + ux * e) / 100, bz: (w.a.y + uy * e) / 100, ht }); };
      let cur = 0; for (const [s, e] of gaps) { if (s > cur) push(cur, s); cur = Math.max(cur, e); } if (cur < L) push(cur, L);
    }
    for (const it of f.items) {
      const c = byKind[it.kind]; if (!c || c.flat || c.ceil || c.wall || NO_COLLIDE.has(it.kind) || (it.h || 0) < 40) continue;
      const cs = TRUNK.has(it.kind) ? itemCorners({ ...it, w: 30, d: 30 }) : itemCorners(it);
      for (let i = 0; i < 4; i++) { const a = cs[i], b = cs[(i + 1) % 4]; out.push({ ax: a.x / 100, az: a.y / 100, bx: b.x / 100, bz: b.y / 100, ht: 0 }); }
    }
    return out;
  }
  _collide(x, z, segs = this._segs(this.fi)) {
    for (let it = 0; it < 4; it++) {
      let moved = false;
      for (const s of segs) {
        const dx = s.bx - s.ax, dz = s.bz - s.az, L2 = dx * dx + dz * dz || 1e-9, t = Math.max(0, Math.min(1, ((x - s.ax) * dx + (z - s.az) * dz) / L2));
        const cx = s.ax + dx * t, cz = s.az + dz * t; let ox = x - cx, oz = z - cz; const d = Math.hypot(ox, oz), min = RAD + s.ht;
        if (d < min) { if (d < 1e-6) { ox = -dz; oz = dx; const l = Math.hypot(ox, oz) || 1; ox /= l; oz /= l; } else { ox /= d; oz /= d; } const k = min - d + .001; x += ox * k; z += oz * k; moved = true; }
      }
      if (!moved) break;
    }
    return [x, z];
  }
  _stairAt(fi, x, z) {
    for (const it of this.v3.stairsOf(fi)) {
      const r = (it.rot || 0) * Math.PI / 180, dx = x - it.x / 100, dz = z - it.y / 100, c = Math.cos(r), s = Math.sin(r);
      const lx = dx * c + dz * s, lz = -dx * s + dz * c, W = it.w / 100, D = it.d / 100;
      if (Math.abs(lx) <= W / 2 + .05 && Math.abs(lz) <= D / 2) return { prog: Math.max(0, Math.min(1, (D / 2 - lz) / D)), H: (it.h || this.p.floors[fi].height || 280) / 100 };
    }
    return null;
  }
  // ---------------------------------------------------------------- har kadr
  update(dt) {
    const K = this.keys, has = k => K.has(k);
    let fwd = (has('w') || has('arrowup') ? 1 : 0) - (has('s') || has('arrowdown') ? 1 : 0) + this.joy.y;
    let str = (has('d') ? 1 : 0) - (has('a') ? 1 : 0) + this.joy.x;
    const turn = (has('arrowleft') ? 1 : 0) - (has('arrowright') ? 1 : 0); this.yaw += turn * dt * 1.9;
    const len = Math.hypot(fwd, str); if (len > 1) { fwd /= len; str /= len; }
    const running = this.run || has('shift'), sy = Math.sin(this.yaw), cy = Math.cos(this.yaw);
    const cam = this.cam;
    if (this.mode === 'free') {
      const sp = (running ? 9 : 4) * dt, cp = Math.cos(this.pitch), spch = Math.sin(this.pitch), F = this.free;
      F.x += (-sy * cp * fwd + cy * str) * sp; F.z += (-cy * cp * fwd - sy * str) * sp; F.y += (spch * fwd + ((has(' ') ? 1 : 0) - (has('q') || has('x') ? 1 : 0) + this.fly)) * sp;
      F.y = Math.max(.3, Math.min(120, F.y));
      cam.position.set(F.x, F.y, F.z); cam.rotation.set(this.pitch, this.yaw, 0, 'YXZ'); return;
    }
    const sp = (running ? 3.4 : 1.5) * dt, mx = (-sy * fwd + cy * str) * sp, mz = (-cy * fwd - sy * str) * sp;
    const moving = Math.hypot(mx, mz) > 1e-5;
    if (moving) {
      const segs = this._segs(this.fi), steps = Math.ceil(Math.hypot(mx, mz) / .12);
      for (let i = 0; i < steps; i++) [this.x, this.z] = this._collide(this.x + mx / steps, this.z + mz / steps, segs);
      this.avatar.rotation.y = Math.atan2(-mx, -mz); this.bob += dt * (running ? 13 : 8);
    }
    // zina va qavatlar
    let ty = this.v3.levelY(this.fi), st = this._stairAt(this.fi, this.x, this.z);
    if (st) { ty += st.prog * st.H; this.onStairs = st; this.lastProg = st.prog; }
    else if (this.fi > 0 && (st = this._stairAt(this.fi - 1, this.x, this.z))) { this.fi--; ty = this.v3.levelY(this.fi) + st.prog * st.H; this.onStairs = st; this.lastProg = st.prog; this._sync(); }
    else { if (this.onStairs && this.lastProg > .6 && this.fi < this.p.floors.length - 1) { this.fi++; ty = this.v3.levelY(this.fi); this._sync(); this.toast(this.p.floors[this.fi].name); } this.onStairs = null; }
    this.y += (ty - this.y) * Math.min(1, dt * 12);
    const bobY = moving && this.mode === 'first' ? Math.sin(this.bob) * .025 : 0;
    if (this.mode === 'first') { cam.position.set(this.x, this.y + EYE + bobY, this.z); cam.rotation.set(this.pitch, this.yaw, 0, 'YXZ'); }
    else {
      const A = this.avatar; A.visible = true; A.position.set(this.x, this.y + (moving ? Math.abs(Math.sin(this.bob)) * .04 : 0), this.z);
      const tx = this.x, tyy = this.y + HEAD, tz = this.z, pc = Math.max(-1.1, Math.min(.9, this.pitch));
      const dx = -sy * Math.cos(pc), dyy = Math.sin(pc), dz = -cy * Math.cos(pc);
      let dist = this.dist || 2.8; const qx = tx - dx * dist, qz = tz - dz * dist;
      let tmin = 1; for (const s of this._segs(this.fi)) { if (s.ht === 0) continue; const t = segHit(tx, tz, qx, qz, s.ax, s.az, s.bx, s.bz); if (t != null && t < tmin) tmin = t; }
      dist = Math.max(.35, dist * tmin - .25);
      cam.position.set(tx - dx * dist, Math.max(this.y + .3, tyy - dyy * dist + .25), tz - dz * dist); cam.lookAt(tx, tyy, tz);
    }
  }
  exit() {
    if (this.dead) return; this.dead = true;
    window.removeEventListener('keydown', this.kd, true); window.removeEventListener('keyup', this.ku, true); window.removeEventListener('blur', this.blur);
    this.el.remove(); this.v3.scene.remove(this.avatar);
    this.avatar.traverse(o => { o.geometry?.dispose(); });
    this.cam.fov = this.saved.fov; this.cam.near = this.saved.near; this.cam.updateProjectionMatrix();
    this.v3.walk = null; this.onExit?.();
  }
}
