// Three.js sahnasi: neon arena, ilonlar (InstancedMesh), maskot boshlar, ovqat, zarrachalar, kamera.
// Faqat "view"ni o‘qiydi (LocalRoom.world yoki WsRoom.view) — simulyatsiyaga ta’sir qilmaydi.
import * as THREE from 'three';
import { radiusOf } from '../sim/world.js';
import { SKINS, FOOD_COLORS } from '../config.js';
import { neonMaterial, glowTexture, gridTexture, wallTexture, labelTexture } from './materials.js';
import { makeMascot } from './mascot.js';

const MAX_SEG = 7000, MAX_FOOD = 1000, MAX_GLOW = 4000, MAX_PART = 700;
const QUALITY = {
  high: { pr: 2, glow: true, parts: 1 },
  medium: { pr: 1.5, glow: true, parts: 0.6 },
  low: { pr: 1, glow: false, parts: 0.35 }
};

export class Renderer {
  constructor(canvas, { quality = 'high', R = 72 } = {}) {
    this.canvas = canvas; this.R = R;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: quality !== 'low', powerPreference: 'high-performance' });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.0;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#06030c');
    this.scene.fog = new THREE.FogExp2('#06030c', 0.0105);
    this.camera = new THREE.PerspectiveCamera(52, 1, 0.5, 600);
    this.camera.position.set(0, 60, 60);
    this.camPos = new THREE.Vector3(0, 60, 60); this.camLook = new THREE.Vector3();
    this.time = 0; this.camZoom = 1;
    this.glowTex = glowTexture();
    this._m = new THREE.Matrix4(); this._c = new THREE.Color(); this._v = new THREE.Vector3(); this._q = new THREE.Quaternion();
    this.skinColors = SKINS.map(s => s.colors.map(c => new THREE.Color(c)));
    this.foodColors = FOOD_COLORS.map(c => new THREE.Color(c));

    this.buildLights(); this.buildArena(); this.buildSnakes(); this.buildFood(); this.buildParticles();
    this.heads = new Map();
    this.setQuality(quality);
    this.resize();
    addEventListener('resize', () => this.resize());
  }

  setQuality(q) {
    this.q = QUALITY[q] || QUALITY.high;
    this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, this.q.pr));
    this.glow.visible = this.q.glow; this.foodGlow.visible = this.q.glow;
    this.resize();
  }
  resize() {
    const w = innerWidth, h = innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.fov = w / h < 0.7 ? 60 : 52;      // tor telefon ekranida kengroq ko‘rish
    this.camera.updateProjectionMatrix();
  }

  buildLights() {
    this.scene.add(new THREE.HemisphereLight('#8f6bff', '#07030f', 0.75));
    const d = new THREE.DirectionalLight('#ffffff', 1.1); d.position.set(30, 60, 20); this.scene.add(d);
    this.playerLight = new THREE.PointLight('#a970ff', 40, 26, 1.6); this.playerLight.position.set(0, 6, 0);
    this.scene.add(this.playerLight);
  }

  buildArena() {
    const R = this.R;
    const floor = new THREE.Mesh(new THREE.CircleGeometry(R, 128), new THREE.MeshStandardMaterial({
      color: '#0d0818', roughness: 0.9, metalness: 0.1, emissive: '#8a4dff', emissiveIntensity: 0.55, emissiveMap: gridTexture(R / 3)
    }));
    floor.rotation.x = -Math.PI / 2; this.scene.add(floor);
    // markaziy Olam belgisi (yengil nur)
    const center = new THREE.Mesh(new THREE.CircleGeometry(9, 64), new THREE.MeshBasicMaterial({ map: this.glowTex, color: '#7a3cff', transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false }));
    center.rotation.x = -Math.PI / 2; center.position.y = 0.02; this.scene.add(center);
    // tashqi qorong‘i maydon
    const out = new THREE.Mesh(new THREE.RingGeometry(R, R * 4, 96, 1), new THREE.MeshStandardMaterial({ color: '#040208', roughness: 1, emissive: '#2a1060', emissiveIntensity: 0.25, emissiveMap: gridTexture(R / 2) }));
    out.rotation.x = -Math.PI / 2; out.position.y = -0.01; this.scene.add(out);
    // neon chegara halqasi + devor
    const ring = new THREE.Mesh(new THREE.TorusGeometry(R, 0.28, 12, 192), new THREE.MeshBasicMaterial({ color: '#c08bff', toneMapped: false }));
    ring.rotation.x = Math.PI / 2; ring.position.y = 0.15; this.scene.add(ring);
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 5, 160, 1, true), new THREE.MeshBasicMaterial({ map: wallTexture(), transparent: true, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
    wall.position.y = 2.5; this.scene.add(wall);
    // yulduzlar
    const n = 900, pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const u = Math.random() * Math.PI * 2, v = Math.random() * 0.45 + 0.05, r = 280;
      pos.set([Math.cos(u) * Math.cos(v) * r, Math.sin(v) * r, Math.sin(u) * Math.cos(v) * r], i * 3);
      const c = Math.random() < 0.3 ? [0.75, 0.55, 1] : [1, 1, 1]; col.set(c, i * 3);
    }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); sg.setAttribute('color', new THREE.BufferAttribute(col, 3));
    this.scene.add(new THREE.Points(sg, new THREE.PointsMaterial({ size: 1.6, vertexColors: true, map: this.glowTex, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending })));
  }

  buildSnakes() {
    this.seg = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 16, 12), neonMaterial({ rim: 0.85, glow: 0.16, roughness: 0.3, metalness: 0.25 }), MAX_SEG);
    this.seg.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.seg.setColorAt(0, new THREE.Color()); this.seg.frustumCulled = false;
    this.scene.add(this.seg);
    const gm = new THREE.MeshBasicMaterial({ map: this.glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.55 });
    const plane = new THREE.PlaneGeometry(1, 1); plane.rotateX(-Math.PI / 2);
    this.glow = new THREE.InstancedMesh(plane, gm, MAX_GLOW);
    this.glow.setColorAt(0, new THREE.Color()); this.glow.frustumCulled = false; this.glow.renderOrder = 1;
    this.scene.add(this.glow);
    // o‘yinchi ostidagi halqa
    this.meRing = new THREE.Mesh(new THREE.RingGeometry(1.25, 1.5, 48), new THREE.MeshBasicMaterial({ color: '#d7b8ff', transparent: true, opacity: 0.7, toneMapped: false, depthWrite: false }));
    this.meRing.rotation.x = -Math.PI / 2; this.meRing.visible = false; this.scene.add(this.meRing);
  }

  buildFood() {
    this.foodMesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), neonMaterial({ rim: 1.0, glow: 0.9, roughness: 0.2 }), MAX_FOOD);
    this.foodMesh.setColorAt(0, new THREE.Color()); this.foodMesh.frustumCulled = false;
    this.scene.add(this.foodMesh);
    const plane = new THREE.PlaneGeometry(1, 1); plane.rotateX(-Math.PI / 2);
    this.foodGlow = new THREE.InstancedMesh(plane, new THREE.MeshBasicMaterial({ map: this.glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.7 }), MAX_FOOD);
    this.foodGlow.setColorAt(0, new THREE.Color()); this.foodGlow.frustumCulled = false;
    this.scene.add(this.foodGlow);
  }

  buildParticles() {
    this.parts = [];
    const g = new THREE.BufferGeometry();
    this.pPos = new Float32Array(MAX_PART * 3); this.pCol = new Float32Array(MAX_PART * 3);
    g.setAttribute('position', new THREE.BufferAttribute(this.pPos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(this.pCol, 3));
    this.pGeo = g;
    const pts = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.7, map: this.glowTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    pts.frustumCulled = false; this.scene.add(pts);
  }
  burst(x, z, color, count = 14, speed = 6, y = 0.6) {
    const c = new THREE.Color(color);
    count = Math.ceil(count * this.q.parts);
    for (let i = 0; i < count; i++) {
      if (this.parts.length >= MAX_PART) this.parts.shift();
      const a = Math.random() * Math.PI * 2, s = speed * (0.4 + Math.random() * 0.8);
      this.parts.push({ x, y, z, vx: Math.cos(a) * s, vy: 2 + Math.random() * 5, vz: Math.sin(a) * s, life: 0.6 + Math.random() * 0.5, max: 1, c });
    }
  }
  updateParticles(dt) {
    let n = 0;
    for (let i = this.parts.length - 1; i >= 0; i--) {
      const p = this.parts[i];
      p.life -= dt; if (p.life <= 0) { this.parts.splice(i, 1); continue; }
      p.vy -= 12 * dt; p.x += p.vx * dt; p.y = Math.max(0.1, p.y + p.vy * dt); p.z += p.vz * dt;
      p.vx *= 0.96; p.vz *= 0.96;
    }
    for (const p of this.parts) {
      const k = Math.min(1, p.life * 2);
      this.pPos[n * 3] = p.x; this.pPos[n * 3 + 1] = p.y; this.pPos[n * 3 + 2] = p.z;
      this.pCol[n * 3] = p.c.r * k; this.pCol[n * 3 + 1] = p.c.g * k; this.pCol[n * 3 + 2] = p.c.b * k;
      n++;
    }
    this.pGeo.setDrawRange(0, n);
    this.pGeo.attributes.position.needsUpdate = true; this.pGeo.attributes.color.needsUpdate = true;
  }

  skinColor(skin, i) { const cs = this.skinColors[skin] || this.skinColors[0]; return cs[(i >> 1) % cs.length]; }

  head(s) {
    let h = this.heads.get(s.id);
    if (!h) {
      const m = makeMascot(SKINS[s.skin]?.colors[0] || '#9b5cff', s.acc);
      const label = labelTexture((s.bot ? '🤖 ' : '') + s.name);
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: label.tex, transparent: true, depthWrite: false, fog: false }));
      sp.scale.set(label.aspect * 0.9, 0.9, 1); sp.renderOrder = 5;
      this.scene.add(m.group); this.scene.add(sp);
      h = { m, sp, skin: s.skin };
      this.heads.set(s.id, h);
    }
    return h;
  }
  dropHead(id) {
    const h = this.heads.get(id); if (!h) return;
    this.scene.remove(h.m.group); this.scene.remove(h.sp);
    h.m.dispose(); h.sp.material.map.dispose(); h.sp.material.dispose();
    this.heads.delete(id);
  }

  // Asosiy chizish: view → InstancedMesh'lar
  sync(view, meId, dt) {
    this.time += dt;
    const m = this._m, c = this._c, t = this.time;
    let si = 0, gi = 0;
    const live = new Set();
    for (const s of view.snakes.values()) {
      if (!s.alive || !s.segs || !s.segs.length) continue;
      live.add(s.id);
      const r = radiusOf(s.len), n = s.segs.length;
      const blink = s.shield > 0 && Math.floor(t * 10) % 2 === 0;
      const bright = s.boosting ? 1.6 : 1;
      for (let i = n - 1; i >= 1 && si < MAX_SEG; i--) {
        const p = s.segs[i];
        const tail = i / n > 0.75 ? 1 - (i / n - 0.75) * 1.6 : 1;     // dum ingichkalashadi
        const rr = r * tail * (blink ? 0.82 : 1);
        m.makeScale(rr, rr, rr); m.setPosition(p[0], rr, p[1]);
        this.seg.setMatrixAt(si, m);
        c.copy(this.skinColor(s.skin, i)).multiplyScalar(bright * (1 - (i % 2) * 0.08));
        this.seg.setColorAt(si, c);
        si++;
        if (this.q.glow && i % 2 === 0 && gi < MAX_GLOW) {
          const gs = rr * 3.4;
          m.makeScale(gs, 1, gs); m.setPosition(p[0], 0.03, p[1]);
          this.glow.setMatrixAt(gi, m);
          c.copy(this.skinColor(s.skin, i)).multiplyScalar(0.55 * bright);
          this.glow.setColorAt(gi, c); gi++;
        }
      }
      // bosh
      const h = this.head(s);
      if (h.skin !== s.skin) { h.m.setRim(SKINS[s.skin]?.colors[0] || '#9b5cff'); h.skin = s.skin; }
      const hs = r * 1.75;
      h.m.group.position.set(s.x, hs * 0.92, s.z);
      h.m.group.scale.setScalar(hs);
      h.m.group.rotation.y = Math.atan2(Math.cos(s.a), Math.sin(s.a));
      h.m.group.visible = !blink;
      h.m.tick(dt);
      h.sp.position.set(s.x, hs * 2.1 + 1.1, s.z);
      const lsc = 0.9 + Math.min(0.8, r * 0.5);
      h.sp.scale.set(h.sp.scale.x / h.sp.scale.y * lsc, lsc, 1);
    }
    for (const id of [...this.heads.keys()]) if (!live.has(id)) this.dropHead(id);
    this.seg.count = si; this.seg.instanceMatrix.needsUpdate = true; if (this.seg.instanceColor) this.seg.instanceColor.needsUpdate = true;
    this.glow.count = gi; this.glow.instanceMatrix.needsUpdate = true; if (this.glow.instanceColor) this.glow.instanceColor.needsUpdate = true;

    // ovqat
    let fi = 0;
    const sv = this._v;
    for (const f of view.food) {
      if (fi >= MAX_FOOD) break;
      const s = 0.26 * Math.sqrt(f.v) + 0.06, y = 0.45 + Math.sin(t * 2.4 + f.ph) * 0.14;
      m.makeRotationY(t * 1.5 + f.ph); sv.set(s, s, s); m.scale(sv); m.setPosition(f.x, y, f.z);
      this.foodMesh.setMatrixAt(fi, m);
      c.copy(this.foodColors[f.c % 6]); this.foodMesh.setColorAt(fi, c);
      if (this.q.glow) {
        const g = s * 6; m.makeScale(g, 1, g); m.setPosition(f.x, 0.04, f.z);
        this.foodGlow.setMatrixAt(fi, m); c.multiplyScalar(0.6); this.foodGlow.setColorAt(fi, c);
      }
      fi++;
    }
    this.foodMesh.count = fi; this.foodMesh.instanceMatrix.needsUpdate = true; if (this.foodMesh.instanceColor) this.foodMesh.instanceColor.needsUpdate = true;
    this.foodGlow.count = this.q.glow ? fi : 0; this.foodGlow.instanceMatrix.needsUpdate = true; if (this.foodGlow.instanceColor) this.foodGlow.instanceColor.needsUpdate = true;

    // o‘yinchi halqasi va yorug‘i
    const me = meId != null ? view.snakes.get(meId) : null;
    if (me && me.alive) {
      const r = radiusOf(me.len);
      this.meRing.visible = true; this.meRing.position.set(me.x, 0.05, me.z);
      this.meRing.scale.setScalar(r * 1.6 * (1 + Math.sin(t * 4) * 0.06));
      this.playerLight.position.set(me.x, 5 + r * 2, me.z);
    } else this.meRing.visible = false;
    this.updateParticles(dt);
  }

  // Kamera: o‘yinchini kuzatadi (yaqin/uzoq) yoki menyuda arena atrofida aylanadi
  follow(view, meId, dt, mode = 'near') {
    const me = meId != null ? view.snakes.get(meId) : null;
    const k = 1 - Math.exp(-dt * 4);
    if (me && me.alive) {
      const r = radiusOf(me.len);
      const base = mode === 'far' ? 30 : 21;
      const hgt = (base + r * 9) * this.camZoom * (this.camera.aspect < 0.7 ? 1.12 : 1);
      this._v.set(me.x, hgt, me.z + hgt * 0.62);
      this.camPos.lerp(this._v, k);
      this.camLook.lerp(this._v.set(me.x + Math.cos(me.a) * 2, 0, me.z + Math.sin(me.a) * 2), k);
    } else if (meId == null) {
      const a = this.time * 0.06, rr = this.R * 0.95;
      this._v.set(Math.cos(a) * rr, 46, Math.sin(a) * rr);
      this.camPos.lerp(this._v, 1 - Math.exp(-dt * 1.5));
      this.camLook.lerp(this._v.set(0, 0, 0), 1 - Math.exp(-dt * 1.5));
    }
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);
  }

  render() { this.renderer.render(this.scene, this.camera); }

  clearHeads() { for (const id of [...this.heads.keys()]) this.dropHead(id); this.parts.length = 0; }
}
