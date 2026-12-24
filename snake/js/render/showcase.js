// Vitrina: menyu va "Ilonim" sahifasidagi 3D ilon animatsiyasi (alohida kichik WebGL, shaffof fon).
// Bitta canvas turli konteynerlarga ko‘chiriladi: attach(el).
import * as THREE from 'three';
import { SKINS } from '../config.js';
import { neonMaterial, glowTexture } from './materials.js';
import { makeMascot } from './mascot.js';

const N = 26;

export class Showcase {
  constructor() {
    this.canvas = document.createElement('canvas');
    this.canvas.className = 'showcase-canvas';
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.setClearColor(0x000000, 0);
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
    this.camera.position.set(0, 5.2, 9.6); this.camera.lookAt(0, 0.5, 0);
    this.t = 0; this.spin = 0; this.spinV = 0; this.mode = 'hero';

    this.scene.add(new THREE.HemisphereLight('#a98bff', '#0a0418', 0.9));
    const d = new THREE.DirectionalLight('#ffffff', 1.3); d.position.set(3, 6, 5); this.scene.add(d);
    const p = new THREE.PointLight('#c08bff', 30, 12, 1.5); p.position.set(0, 3, 2); this.scene.add(p);

    this.root = new THREE.Group(); this.scene.add(this.root);
    // neon tagkursi
    const glowTex = glowTexture();
    const disk = new THREE.Mesh(new THREE.CircleGeometry(3.4, 64), new THREE.MeshBasicMaterial({ map: glowTex, color: '#7a3cff', transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }));
    disk.rotation.x = -Math.PI / 2; this.root.add(disk);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.035, 8, 96), new THREE.MeshBasicMaterial({ color: '#c08bff', toneMapped: false }));
    ring.rotation.x = Math.PI / 2; ring.position.y = 0.02; this.root.add(ring);
    this.ring = ring;
    // uchqunlar
    const n = 60, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, r = 1 + Math.random() * 2.6; pos.set([Math.cos(a) * r, Math.random() * 3, Math.sin(a) * r], i * 3); }
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.sparks = new THREE.Points(pg, new THREE.PointsMaterial({ size: 0.12, map: glowTex, color: '#d7b8ff', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    this.root.add(this.sparks);

    this.body = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 20, 14), neonMaterial({ rim: 0.9, glow: 0.18, roughness: 0.3, metalness: 0.25 }), N);
    this.body.setColorAt(0, new THREE.Color()); this.root.add(this.body);
    this.head = null; this.skin = -1; this.acc = null;
    this._m = new THREE.Matrix4(); this._c = new THREE.Color(); this._p = new THREE.Vector3(); this._q = new THREE.Vector3();
    this.set(0, 'none');
    this.bindDrag();
  }
  set(skin, acc) {
    if (skin === this.skin && acc === this.acc) return;
    this.skin = skin; this.acc = acc;
    if (this.head) { this.root.remove(this.head.group); this.head.dispose(); }
    this.head = makeMascot(SKINS[skin]?.colors[0] || '#9b5cff', acc);
    this.root.add(this.head.group);
    this.colors = (SKINS[skin] || SKINS[0]).colors.map(c => new THREE.Color(c));
  }
  attach(el, mode = 'hero') {
    this.mode = mode;
    if (this.canvas.parentNode !== el) el.appendChild(this.canvas);
    this.el = el; this.resize();
  }
  resize() {
    if (!this.el) return;
    const w = this.el.clientWidth || 300, h = this.el.clientHeight || 200;
    if (w === this.w && h === this.h) return;
    this.w = w; this.h = h;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    // tor/keng konteynerga moslash
    const far = this.mode === 'hero' ? 7.4 : 7.8;
    const k = Math.max(1, 1.25 / this.camera.aspect);
    this.camera.position.set(0, 4.2 * k, far * k); this.camera.lookAt(0, 0.3, 0);
    this.camera.updateProjectionMatrix();
  }
  bindDrag() {
    let lx = null;
    this.canvas.style.touchAction = 'pan-y';
    this.canvas.addEventListener('pointerdown', e => { lx = e.clientX; this.canvas.setPointerCapture?.(e.pointerId); });
    this.canvas.addEventListener('pointermove', e => { if (lx === null) return; this.spinV = (e.clientX - lx) * 0.012; this.spin += this.spinV; lx = e.clientX; });
    const up = () => { lx = null; };
    this.canvas.addEventListener('pointerup', up); this.canvas.addEventListener('pointercancel', up);
  }
  // Ilon yo‘li: lemniskata (∞) bo‘ylab sirpanish + to‘lqin
  path(t, out) {
    const s = Math.sin(t), c = Math.cos(t), d = 1 + s * s;
    out.set(2.3 * c / d, 0, 1.7 * s * c / d);
    return out;
  }
  render(dt) {
    if (!this.el || !this.el.isConnected || this.el.offsetParent === null) return;
    this.resize();
    this.t += dt;
    this.spinV *= 0.94; this.spin += this.spinV * 0.2 + dt * 0.12;
    this.root.rotation.y = this.spin;
    const m = this._m, c = this._c, p = this._p, q = this._q, t = this.t * 0.9;
    for (let i = 0; i < N; i++) {
      const tt = t - (i + 1) * 0.16;
      this.path(tt, p);
      const tail = i > N * 0.65 ? 1 - (i - N * 0.65) / (N * 0.35) * 0.6 : 1;
      const r = 0.36 * tail;
      p.y = r + Math.max(0, Math.sin(tt * 2.2)) * 0.05;
      m.makeScale(r, r, r); m.setPosition(p);
      this.body.setMatrixAt(i, m);
      c.copy(this.colors[(i >> 1) % this.colors.length]);
      this.body.setColorAt(i, c);
    }
    this.body.instanceMatrix.needsUpdate = true; this.body.instanceColor.needsUpdate = true;
    this.path(t, p); this.path(t + 0.02, q);
    const hs = 0.56;
    this.head.group.position.set(p.x, hs * 0.95, p.z);
    this.head.group.scale.setScalar(hs);
    this.head.group.rotation.y = Math.atan2(q.x - p.x, q.z - p.z);
    this.head.tick(dt);
    this.sparks.rotation.y = -this.t * 0.2;
    this.sparks.position.y = Math.sin(this.t) * 0.1;
    this.ring.scale.setScalar(1 + Math.sin(this.t * 2) * 0.015);
    this.renderer.render(this.scene, this.camera);
  }
}
