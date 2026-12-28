// ---------------------------------------------------------------------------
// traffic.js — harakatlanayotgan va to'xtab turgan mashinalar (GLB klonlar)
// ---------------------------------------------------------------------------
import * as THREE from 'three';
import { GLTFLoader } from '../vendor/GLTFLoader.js';
import { DRACOLoader } from '../vendor/DRACOLoader.js';
import { CELL, ROAD_W } from './metro.js';

const HALF = ROAD_W / 2;

function loader() {
  const l = new GLTFLoader();
  const d = new DRACOLoader();
  d.setDecoderPath('./vendor/draco/');
  l.setDRACOLoader(d);
  return l;
}

// GLB ni olib, kerakli o'lchamga keltiradi (katalogdagi len bo'yicha)
function fitModel(root, len) {
  const b = new THREE.Box3().setFromObject(root);
  const size = b.getSize(new THREE.Vector3());
  const k = size.z > 0.001 ? len / size.z : 1;
  root.scale.multiplyScalar(k);
  root.updateMatrixWorld(true);
  const b2 = new THREE.Box3().setFromObject(root);
  const c = b2.getCenter(new THREE.Vector3());
  root.position.x -= c.x; root.position.z -= c.z; root.position.y -= b2.min.y;
  root.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = true; o.receiveShadow = true;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    for (const m of mats) if (m?.isMeshStandardMaterial) m.envMapIntensity = Math.max(m.envMapIntensity ?? 1, 0.9);
  });
  return root;
}

export class Traffic {
  constructor(city) {
    this.city = city;
    this.group = new THREE.Group();
    this.cars = [];
    this.time = 0;
  }

  async load(specs) {
    const l = loader();
    this.protos = [];
    for (const s of specs) {
      try {
        const g = await l.loadAsync(s.url);
        const holder = new THREE.Group();
        holder.add(fitModel(g.scene, s.len || 4.4));
        this.protos.push({ holder, name: s.name || s.url });
      } catch (e) { console.warn('traffic model:', s.url, e?.message); }
    }
    if (!this.protos.length) return;
    this.spawn();
  }

  _lanePlan() {
    const N = this.city.rings;
    const plan = [];
    const lane = HALF / 2 - 0.4;      // polosa markazi
    for (let k = -N; k <= N; k++) {
      const c = k * CELL;
      // shimol-janub yo'l: +Z ga (janubga) harakat -> x = c - lane ; -Z ga -> x = c + lane
      plan.push({ axis: 'z', fixed: c - lane, dir: 1, from: -N * CELL, to: N * CELL, axisKey: 'ns' });
      plan.push({ axis: 'z', fixed: c + lane, dir: -1, from: N * CELL, to: -N * CELL, axisKey: 'ns' });
      plan.push({ axis: 'x', fixed: c - lane, dir: 1, from: -N * CELL, to: N * CELL, axisKey: 'ew' });
      plan.push({ axis: 'x', fixed: c + lane, dir: -1, from: N * CELL, to: -N * CELL, axisKey: 'ew' });
    }
    return plan;
  }

  spawn(count = 8) {
    if (!this.protos?.length) return;
    const plan = this._lanePlan();
    const N = this.city.rings;
    for (let i = 0; i < count; i++) {
      const proto = this.protos[i % this.protos.length];
      const lane = plan[Math.floor(Math.random() * plan.length)];
      const mesh = proto.holder.clone(true);
      const span = Math.abs(lane.to - lane.from);
      const t = Math.random();
      const along = lane.from + (lane.to - lane.from) * t;
      const obj = new THREE.Group();
      obj.add(mesh);
      const heading = lane.axis === 'z'
        ? (lane.dir > 0 ? Math.PI : 0)          // +Z -> janubga
        : (lane.dir > 0 ? Math.PI / 2 : -Math.PI / 2);
      obj.position.set(lane.axis === 'z' ? lane.fixed : along, 0, lane.axis === 'z' ? along : lane.fixed);
      obj.rotation.y = heading;
      this.group.add(obj);
      this.cars.push({
        obj, lane, heading, axisKey: lane.axisKey,
        speed: 7 + Math.random() * 6, cur: 0,
        len: span,
      });
    }
  }

  // svetofor fazasi: ns yashil = 2, ew yashil = 0
  _green(axisKey) {
    const ph = Math.floor(this.time / 4) % 3;
    return axisKey === 'ns' ? ph === 2 : ph === 0;
  }

  update(dt, player) {
    this.time += dt;
    for (const c of this.cars) {
      const p = c.obj.position;
      // chorrahaga yaqin va qizil chiroq bo'lsa — to'xtaydi
      const along = c.lane.axis === 'z' ? p.z : p.x;
      const dir = c.lane.dir;
      const nextInt = dir > 0
        ? Math.ceil((along + 0.001) / CELL) * CELL
        : Math.floor((along - 0.001) / CELL) * CELL;
      const distToInt = Math.abs(nextInt - along);
      let target = c.speed;
      if (distToInt < 26 && distToInt > 1 && !this._green(c.axisKey)) target = 0;

      c.cur += (target - c.cur) * Math.min(1, dt * 2.2);
      const step = c.cur * dt * dir;
      if (c.lane.axis === 'z') {
        p.z += step;
        if (dir > 0 && p.z > c.lane.to) p.z = c.lane.from;
        if (dir < 0 && p.z < c.lane.to) p.z = c.lane.from;
      } else {
        p.x += step;
        if (dir > 0 && p.x > c.lane.to) p.x = c.lane.from;
        if (dir < 0 && p.x < c.lane.to) p.x = c.lane.from;
      }
      // uzoqdagi mashinalarni ko'rsatmaymiz (tejamkorlik)
      const dx = p.x - player.x, dz = p.z - player.z;
      c.obj.visible = dx * dx + dz * dz < 380 * 380;
    }
  }

  // to'xtash joyidagi mashinalar
  placeParked(spots) {
    if (!this.protos?.length) return;
    spots.forEach((s, i) => {
      const proto = this.protos[i % this.protos.length];
      const obj = proto.holder.clone(true);
      obj.position.set(s.x, 0, s.z);
      obj.rotation.y = s.rot ?? 0;
      this.group.add(obj);
    });
  }

  dispose() {
    this.group.traverse((o) => { if (o.isMesh) o.geometry?.dispose?.(); });
  }
}
