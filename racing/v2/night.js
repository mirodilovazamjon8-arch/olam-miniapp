// ---------------------------------------------------------------------------
// night.js — tungi yorug'lik tizimi: ko'cha chiroqlari, mashina faralari,
// stop chirog'i, yulduzlar. Yorug'liklar "pooling" bilan boshqariladi —
// yuzlab dinamik chiroq yaratmaymiz, faqat o'yinchiga eng yaqin bir nechtasi
// haqiqiy Light, qolganlari instanced "yorug'lik dog'i" (additive quad).
// ---------------------------------------------------------------------------
import * as THREE from 'three';

const POOL_N = 14;        // instanced yorug'lik dog'lari
const REAL_LAMPS = 3;     // haqiqiy PointLight soni
const HEAD_I = 210;       // fara yorug'lik kuchi (kandela, r160 fizikaviy birlik)
const LAMP_I = 90;        // ko'cha chirog'i (kandela)

function radialTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(64, 64, 2, 64, 64, 64);
  grd.addColorStop(0, 'rgba(255,236,200,0.85)');
  grd.addColorStop(0.35, 'rgba(255,226,170,0.42)');
  grd.addColorStop(0.7, 'rgba(255,210,150,0.12)');
  grd.addColorStop(1, 'rgba(255,200,140,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export class NightLights {
  constructor(scene, carRoot, opts = {}) {
    this.scene = scene;
    this.carRoot = carRoot;
    this.mode = opts.mode || 'day';
    this.lamps = [];          // {x,z}
    this.enabled = false;

    // ---- yorug'lik dog'lari (instanced, additive) ----
    const tex = radialTexture();
    const geo = new THREE.PlaneGeometry(1, 1);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({
      map: tex, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending,
      depthWrite: false, toneMapped: false, side: THREE.DoubleSide,
    });
    this.pools = new THREE.InstancedMesh(geo, mat, POOL_N);
    this.pools.frustumCulled = false;
    this.pools.visible = false;
    this.pools.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    const m0 = new THREE.Matrix4().makeScale(0, 0, 0);
    for (let i = 0; i < POOL_N; i++) this.pools.setMatrixAt(i, m0);
    this.pools.instanceMatrix.needsUpdate = true;
    scene.add(this.pools);

    // ---- haqiqiy nuqtali chiroqlar (eng yaqin chiroqlar uchun) ----
    this.pointLights = [];
    for (let i = 0; i < REAL_LAMPS; i++) {
      const l = new THREE.PointLight(0xffd9a8, 0, 52, 2);
      l.visible = false;
      l.castShadow = false;
      scene.add(l);
      this.pointLights.push(l);
    }

    // ---- mashina faralari (haqiqiy SpotLight) ----
    this.heads = [];
    for (const side of [-1, 1]) {
      const spot = new THREE.SpotLight(0xfff4dd, 0, 120, 0.5, 0.45, 1.7);
      spot.position.set(side * 0.64, 0.66, -2.02);
      spot.visible = false;
      spot.castShadow = false;
      const target = new THREE.Object3D();
      target.position.set(side * 0.9, 0.1, -26);
      carRoot.add(target);
      spot.target = target;
      carRoot.add(spot);
      this.heads.push(spot);
    }
    // ---- stop chirog'i (orqada qizil) ----
    this.tail = new THREE.PointLight(0xff2a18, 0, 12, 2);
    this.tail.position.set(0, 0.62, 2.15);
    this.tail.visible = false;
    carRoot.add(this.tail);

    // ---- yulduzlar (faqat tunda) ----
    this.stars = null;
  }

  /** tayyor {x,z} nuqtalar (shahar chiroqlari) */
  setLampPoints(points = []) {
    this.lamps = points.filter((p) => p && Number.isFinite(p.x) && Number.isFinite(p.z))
      .map((p) => ({ x: p.x, z: p.z }));
    return this.lamps.length;
  }

  /** props.js kollayderlaridan chiroq pozitsiyalarini olish */
  setLamps(colliders = []) {
    this.lamps = colliders
      .filter((c) => c.kind === 'lamp')
      .map((c) => ({ x: c.x, z: c.z }));
    return this.lamps.length;
  }

  setMode(mode) {
    this.mode = mode;
    const night = mode === 'night';
    this.enabled = night;
    this.pools.visible = night;
    for (const l of this.pointLights) l.visible = night;
    for (const h of this.heads) h.visible = night;
    if (this.tail.visible && !night) this.tail.visible = false;
    this._stars(night);
    if (!night) {
      for (const l of this.pointLights) l.intensity = 0;
      for (const h of this.heads) h.intensity = 0;
      this.tail.intensity = 0;
    } else {
      // tunda faralar darhol yonadi (updateCar() ni kutmasdan)
      for (const h of this.heads) h.intensity = HEAD_I;
      this.tail.visible = true;
      this.tail.intensity = 1.6;
    }
    return night;
  }

  _stars(on) {
    if (on && !this.stars) {
      const N = 900;
      const pos = new Float32Array(N * 3);
      for (let i = 0; i < N; i++) {
        const th = Math.random() * Math.PI * 2;
        const ph = Math.acos(Math.random() * 0.85);
        const r = 900;
        pos[i * 3] = Math.sin(ph) * Math.cos(th) * r;
        pos[i * 3 + 1] = Math.cos(ph) * r + 40;
        pos[i * 3 + 2] = Math.sin(ph) * Math.sin(th) * r;
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      const m = new THREE.PointsMaterial({
        color: 0xdfe9ff, size: 2.2, sizeAttenuation: false, transparent: true,
        opacity: 0.85, depthWrite: false, toneMapped: false,
      });
      this.stars = new THREE.Points(g, m);
      this.stars.frustumCulled = false;
      this.scene.add(this.stars);
    }
    if (this.stars) {
      this.stars.visible = on;
      if (on) this.stars.position.set(0, 0, 0);
    }
  }

  /** faralar holati: tormoz / oldinga yorug'lik */
  updateCar(brake, speedKmh) {
    if (this.mode !== 'night') {
      if (this.tail.intensity !== 0) this.tail.intensity = 0;
      return;
    }
    for (const h of this.heads) h.intensity = HEAD_I;
    this.tail.visible = true;
    this.tail.intensity = brake ? 44 : 9;
  }

  /** har kadr: o'yinchiga eng yaqin chiroqlar uchun dog'lar va PointLight */
  update(px, pz) {
    if (!this.enabled || !this.lamps.length) return;
    const L = this.lamps;
    // eng yaqin POOL_N chiroqni tanlaymiz
    const near = [];
    for (let i = 0; i < L.length; i++) {
      const dx = L[i].x - px, dz = L[i].z - pz;
      const d2 = dx * dx + dz * dz;
      if (d2 > 160 * 160) continue;
      near.push({ i, d2 });
    }
    near.sort((a, b) => a.d2 - b.d2);
    const use = near.slice(0, POOL_N);

    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const sc = new THREE.Vector3();
    const p = new THREE.Vector3();
    for (let k = 0; k < POOL_N; k++) {
      if (k < use.length) {
        const lamp = L[use[k].i];
        const d = Math.sqrt(use[k].d2);
        const fade = Math.max(0, 1 - d / 160);
        const s = 11 * (0.55 + 0.45 * fade);
        p.set(lamp.x, 0.03, lamp.z);
        sc.set(s, 1, s);
        m.compose(p, q, sc);
      } else {
        m.makeScale(0, 0, 0);
      }
      this.pools.setMatrixAt(k, m);
    }
    this.pools.instanceMatrix.needsUpdate = true;

    // haqiqiy PointLight — eng yaqin 3 tasi
    for (let k = 0; k < this.pointLights.length; k++) {
      const l = this.pointLights[k];
      if (k < use.length) {
        const lamp = L[use[k].i];
        l.position.set(lamp.x, 7.4, lamp.z);
        l.intensity = LAMP_I;
      } else {
        l.intensity = 0;
      }
    }
  }

  toggleLights() {
    if (this.mode !== 'night') return false;
    const on = !this.heads[0].visible;
    for (const h of this.heads) h.visible = on;
    this.tail.visible = on;
    return on;
  }

  dispose() {
    this.scene.remove(this.pools);
    for (const l of this.pointLights) this.scene.remove(l);
    for (const h of this.heads) this.carRoot.remove(h);
    this.carRoot.remove(this.tail);
    if (this.stars) this.scene.remove(this.stars);
  }
}
