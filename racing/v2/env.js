// ---------------------------------------------------------------------------
// env.js — HDRI osmon, IBL (PBR aks ettirish), quyosh, tuman (Poly Haven CC0)
// ---------------------------------------------------------------------------
import * as THREE from 'three';
import { RGBELoader } from '../vendor/RGBELoader.js';

const PRESETS = {
  day: {
    file: 'day.hdr', fog: 0xb8c7d6, fogDensity: 0.0032,
    sunColor: 0xfff2dd, sunIntensity: 3.1, hemiSky: 0xdcebff, hemiGround: 0x6b6154, hemiIntensity: 0.32,
    envIntensity: 1.0, exposure: 0.98,
    sunDir: new THREE.Vector3(-0.42, 0.62, 0.66),
  },
  night: {
    file: null, background: 0x070b12, fog: 0x0a1018, fogDensity: 0.0052,
    sunColor: 0x9fb6e0, sunIntensity: 0.17, hemiSky: 0x2d3a55, hemiGround: 0x0d1118, hemiIntensity: 0.26,
    envIntensity: 0.40, exposure: 1.0,
    sunDir: new THREE.Vector3(-0.34, 0.74, 0.58),
  },
  sunset: {
    file: 'sunset.hdr', fog: 0xd8a882, fogDensity: 0.0042,
    sunColor: 0xffb070, sunIntensity: 2.4, hemiSky: 0xffd2a8, hemiGround: 0x4a3b33, hemiIntensity: 0.3,
    envIntensity: 0.95, exposure: 1.05,
    sunDir: new THREE.Vector3(-0.86, 0.16, 0.48),
  },
};

export class Environment {
  constructor(renderer, scene) {
    this.renderer = renderer;
    this.scene = scene;
    this.pmrem = new THREE.PMREMGenerator(renderer);
    this.pmrem.compileEquirectangularShader();
    this.rgbe = new RGBELoader();
    this.preset = 'day';
    this.hdrCache = {};

    this.sun = new THREE.DirectionalLight(0xfff2dd, 3.1);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.bias = -0.00035;
    this.sun.shadow.normalBias = 0.035;
    this.sun.shadow.radius = 2.5;
    const cam = this.sun.shadow.camera;
    cam.near = 1; cam.far = 260; cam.left = -70; cam.right = 70; cam.top = 70; cam.bottom = -70;
    scene.add(this.sun);
    scene.add(this.sun.target);

    this.hemi = new THREE.HemisphereLight(0xdcebff, 0x6b6154, 0.32);
    scene.add(this.hemi);

    scene.fog = new THREE.FogExp2(0xb8c7d6, 0.0032);
  }

  async load(name = 'day') {
    const p = PRESETS[name] || PRESETS.day;
    let env;
    if (!p.file) {
      // TUN: HDRI yo'q — protsedura muhiti (qorong'i osmon, yumshoq IBL)
      if (!this._nightScene) {
        const s2 = new THREE.Scene();
        s2.background = new THREE.Color(0x121a28);
        this._nightScene = s2;
      }
      env = this.pmrem.fromScene(this._nightScene, 0.04).texture;
      if (this.envRT) this.envRT.dispose();
      this.envRT = env;
      this.scene.environment = env;
      this.scene.background = new THREE.Color(p.background || 0x070b12);
    } else {
      let hdr = this.hdrCache[name];
      if (!hdr) {
        hdr = await this.rgbe.loadAsync(`./v2/hdr/${p.file}`);
        hdr.mapping = THREE.EquirectangularReflectionMapping;
        this.hdrCache[name] = hdr;
      }
      env = this.pmrem.fromEquirectangular(hdr).texture;
      if (this.envRT) this.envRT.dispose();
      this.envRT = env;
      this.scene.environment = env;
      this.scene.background = hdr;
    }
    this.scene.backgroundIntensity = 1.0;
    this.scene.environmentIntensity = p.envIntensity;
    this.scene.fog.color.setHex(p.fog);
    this.scene.fog.density = p.fogDensity;

    this.sun.color.setHex(p.sunColor);
    this.sun.intensity = p.sunIntensity;
    this.hemi.color.setHex(p.hemiSky);
    this.hemi.groundColor.setHex(p.hemiGround);
    this.hemi.intensity = p.hemiIntensity;
    this.preset = name;
    return p;
  }

  setQuality(high) { this.setShadowSize(high ? 2048 : 1024, high ? 2.5 : 4); }

  /** soya xaritasi o'lchami (LOW/MEDIUM/HIGH) */
  setShadowSize(size, radius = 2.5) {
    this.sun.shadow.mapSize.set(size, size);
    if (this.sun.shadow.map) { this.sun.shadow.map.dispose(); this.sun.shadow.map = null; }
    this.sun.shadow.radius = radius;
  }

  setShadowEnabled(on) {
    this.sun.castShadow = !!on;
    this.sun.shadow.needsUpdate = true;
  }

  /** exposure (postfx bilan birga ishlaydi) */
  setExposure(v) { this.renderer.toneMappingExposure = v; }

  /** yorug'lik rejimi (day/sunset/night) */
  mood() { return this.preset === 'night' ? 'night' : (this.preset === 'sunset' ? 'sunset' : 'day'); }

  // quyosh/soya kamerasi mashinani kuzatib boradi — soya doim aniq bo'ladi
  follow(x, z, dirHint) {
    const d = (PRESETS[this.preset] || PRESETS.day).sunDir;
    this.sun.position.set(x + d.x * 120, d.y * 120, z + d.z * 120);
    this.sun.target.position.set(x, 0, z);
    this.sun.target.updateMatrixWorld();
    this.sun.shadow.camera.updateProjectionMatrix?.();
  }
}
