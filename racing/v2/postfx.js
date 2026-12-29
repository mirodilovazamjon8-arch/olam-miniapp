// ---------------------------------------------------------------------------
// postfx.js — STREET RACING v2 · professional post-processing (three r160)
//
// Zanjir:  RenderPass → SSAO (ixtiyoriy) → UnrealBloom → OutputPass (ACES + sRGB)
//          → GradePass (exposure/contrast/saturation/vignette/sharpen) → SMAA
//
// Uchta rejim: LOW / MEDIUM / HIGH — har biri haqiqiy render sozlamalarini
// o'zgartiradi (piksel nisbati, AO, bloom, AA, soya o'lchami).
// Barcha pass'lar vendor/postfx/ dan (three@0.160.0 bilan bir xil versiya).
// ---------------------------------------------------------------------------
import * as THREE from 'three';
import { EffectComposer } from '../vendor/postfx/postprocessing/EffectComposer.js';
import { RenderPass } from '../vendor/postfx/postprocessing/RenderPass.js';
import { ShaderPass } from '../vendor/postfx/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from '../vendor/postfx/postprocessing/UnrealBloomPass.js';
import { SSAOPass } from '../vendor/postfx/postprocessing/SSAOPass.js';
import { SMAAPass } from '../vendor/postfx/postprocessing/SMAAPass.js';
import { OutputPass } from '../vendor/postfx/postprocessing/OutputPass.js';

// ---------------------------------------------------------------------------
// Grafik rejimlar — haqiqiy qiymatlar (faqat tugma emas!)
// ---------------------------------------------------------------------------
export const QUALITY = {
  low: {
    label: 'LOW',
    dpr: 1.0,
    ao: false,
    bloom: false,
    aa: 'none',           // MSAA 2x (composer RT)
    msaa: 2,
    shadowSize: 1024,
    shadowType: 'basic',  // PCFShadowMap
    shadowRadius: 3,
    sunShadow: true,
    bloomStrength: 0,
    gradeSharp: 0.0,
    envIntensity: 0.95,
  },
  medium: {
    label: 'MEDIUM',
    dpr: 1.35,
    ao: true,
    aoKernel: 16,
    aoRadius: 7,
    bloom: true,
    bloomStrength: 0.26,
    bloomRadius: 0.5,
    bloomThreshold: 1.3,   // faqat yorqin HDR (chiroq, quyosh aksi) gullasin
    aa: 'smaa',
    msaa: 0,
    shadowSize: 2048,
    shadowType: 'pcf',
    shadowRadius: 2.5,
    sunShadow: true,
    gradeSharp: 0.18,
    envIntensity: 1.0,
  },
  high: {
    label: 'HIGH',
    dpr: 2.0,
    ao: true,
    aoKernel: 32,
    aoRadius: 9,
    bloom: true,
    bloomStrength: 0.34,
    bloomRadius: 0.5,
    bloomThreshold: 1.18,
    aa: 'smaa',
    msaa: 0,
    shadowSize: 3072,
    shadowType: 'soft',
    shadowRadius: 2.0,
    sunShadow: true,
    gradeSharp: 0.24,
    envIntensity: 1.05,
  },
};

// ---------------------------------------------------------------------------
// Grade shader — exposure, kontrast, to'yinganlik, vinyetka, yengil sharpen
// (LDR fazada ishlaydi: OutputPass dan keyin)
// ---------------------------------------------------------------------------
const GradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    uExposure: { value: 1.0 },
    uContrast: { value: 1.045 },
    uSaturation: { value: 1.06 },
    uVignette: { value: 0.26 },
    uSharpen: { value: 0.2 },
    uGrain: { value: 0.012 },
    uTime: { value: 0 },
    uTexel: { value: new THREE.Vector2(1 / 1280, 1 / 720) },
    uTint: { value: new THREE.Vector3(1.0, 1.0, 1.0) },
  },
  vertexShader: /* glsl */`
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */`
    precision highp float;
    uniform sampler2D tDiffuse;
    uniform float uExposure, uContrast, uSaturation, uVignette, uSharpen, uGrain, uTime;
    uniform vec2 uTexel;
    uniform vec3 uTint;
    varying vec2 vUv;

    float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

    void main() {
      vec3 c = texture2D(tDiffuse, vUv).rgb;

      // yengil unsharp mask (faqat yuqori chastotali detallar)
      if (uSharpen > 0.001) {
        vec3 blur = (
          texture2D(tDiffuse, vUv + vec2( uTexel.x, 0.0)).rgb +
          texture2D(tDiffuse, vUv + vec2(-uTexel.x, 0.0)).rgb +
          texture2D(tDiffuse, vUv + vec2(0.0,  uTexel.y)).rgb +
          texture2D(tDiffuse, vUv + vec2(0.0, -uTexel.y)).rgb) * 0.25;
        c += (c - blur) * uSharpen;
      }

      c *= uExposure;
      c *= uTint;

      // kontrast (o'rta nuqta atrofida)
      c = (c - 0.5) * uContrast + 0.5;

      // to'yinganlik
      float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c = mix(vec3(l), c, uSaturation);

      // juda nozik vinyetka
      vec2 q = vUv - 0.5;
      float vig = 1.0 - dot(q, q) * uVignette * 1.6;
      c *= clamp(vig, 0.0, 1.0);

      // yengil plyonka donasi (banding oldini oladi)
      if (uGrain > 0.0001) {
        float g = hash(vUv * 1024.0 + uTime) - 0.5;
        c += g * uGrain;
      }

      gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
    }
  `,
};

// ---------------------------------------------------------------------------
export class PostFX {
  /**
   * @param {THREE.WebGLRenderer} renderer
   * @param {THREE.Scene} scene
   * @param {THREE.PerspectiveCamera} camera
   * @param {object} opts { mode:'low'|'medium'|'high', post:boolean, shadows:boolean }
   */
  constructor(renderer, scene, camera, opts = {}) {
    this.renderer = renderer;
    this.scene = scene;
    this.camera = camera;
    this.mode = opts.mode || 'medium';
    this.enabled = opts.post !== false;
    this.shadows = opts.shadows !== false;
    this.available = true;
    this.error = null;
    this.msaa = 0;

    try {
      this._build();
    } catch (e) {
      this.available = false;
      this.error = e;
      console.warn('[postfx] ulanmadi, oddiy render:', e?.message);
    }
    this.applyMode(this.mode);
  }

  _makeTarget(samples) {
    const size = this.renderer.getDrawingBufferSize(new THREE.Vector2());
    const rt = new THREE.WebGLRenderTarget(size.x, size.y, {
      type: THREE.HalfFloatType,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      depthBuffer: true,
      stencilBuffer: false,
      samples,
    });
    return rt;
  }

  _build() {
    const r = this.renderer;
    const rt = this._makeTarget(0);
    this.composer = new EffectComposer(r, rt);
    this.composer.setPixelRatio(Math.min(devicePixelRatio || 1, QUALITY[this.mode].dpr));

    this.renderPass = new RenderPass(this.scene, this.camera);
    this.composer.addPass(this.renderPass);

    // ---- SSAO (kontakt soyalar) ----
    const size = r.getSize(new THREE.Vector2());
    this.ssao = new SSAOPass(this.scene, this.camera, size.x, size.y, 16);
    this.ssao.kernelRadius = 7;
    this.ssao.minDistance = 0.004;
    this.ssao.maxDistance = 0.12;
    this.ssao.output = SSAOPass.OUTPUT.Default;
    this.composer.addPass(this.ssao);

    // ---- Bloom (faralar, chiroqlar, yorqin osmon) ----
    this.bloom = new UnrealBloomPass(new THREE.Vector2(size.x, size.y), 0.3, 0.5, 1.25);
    this.composer.addPass(this.bloom);

    // ---- Tone mapping (ACES) + sRGB ----
    this.output = new OutputPass();
    this.composer.addPass(this.output);

    // ---- Color grading + vinyetka + sharpen ----
    this.grade = new ShaderPass(GradeShader);
    this.composer.addPass(this.grade);

    // ---- SMAA (oxirgi pass, ekranga) ----
    this.smaa = new SMAAPass(size.x, size.y);
    this.composer.addPass(this.smaa);
  }

  // ---------------------------------------------------------------------
  applyMode(mode) {
    if (!QUALITY[mode]) mode = 'medium';
    this.mode = mode;
    const q = QUALITY[mode];

    // piksel nisbati (render resolution — ekranga mos)
    const dpr = Math.min(devicePixelRatio || 1, q.dpr);
    this.renderer.setPixelRatio(dpr);
    this.composer?.setPixelRatio(dpr);

    // SSAO
    if (this.ssao) {
      this.ssao.enabled = !!q.ao && this.enabled;
      if (q.ao) {
        this.ssao.kernelRadius = q.aoRadius ?? 7;
        this.ssao.kernelSize = q.aoKernel ?? 16;
      }
    }
    // Bloom
    if (this.bloom) {
      this.bloom.enabled = !!q.bloom && this.enabled;
      this.bloom.strength = q.bloomStrength ?? 0.34;
      this.bloom.radius = q.bloomRadius ?? 0.5;
      this.bloom.threshold = q.bloomThreshold ?? 0.85;
    }
    // SMAA / MSAA
    if (this.smaa) this.smaa.enabled = q.aa === 'smaa' && this.enabled;
    this.msaa = q.msaa || 0;
    this._applyMsaa();

    // grading
    if (this.grade) {
      this.grade.enabled = this.enabled;
      this.grade.uniforms.uSharpen.value = q.gradeSharp ?? 0.18;
    }

    // soyalar
    this.applyShadows(this.shadows);
    this.resize();
    return q;
  }

  _applyMsaa() {
    // MSAA faqat LOW da (SMAA o'rniga) — telefonda arzon
    if (!this.composer) return;
    for (const rt of [this.composer.renderTarget1, this.composer.renderTarget2]) {
      if (!rt) continue;
      if (rt.samples !== this.msaa) {
        rt.samples = this.msaa;
        rt.dispose();
      }
    }
  }

  setEnabled(on) {
    this.enabled = !!on;
    this.renderPass.enabled = true;
    if (this.grade) this.grade.enabled = this.enabled;
    if (this.bloom) this.bloom.enabled = this.enabled && QUALITY[this.mode].bloom;
    if (this.ssao) this.ssao.enabled = this.enabled && !!QUALITY[this.mode].ao;
    if (this.smaa) this.smaa.enabled = this.enabled && QUALITY[this.mode].aa === 'smaa';
    return this.enabled;
  }

  applyShadows(on) {
    this.shadows = !!on;
    const r = this.renderer;
    r.shadowMap.enabled = this.shadows;
    if (this.shadows) {
      const q = QUALITY[this.mode];
      r.shadowMap.type = q.shadowType === 'soft' ? THREE.PCFSoftShadowMap
        : q.shadowType === 'basic' ? THREE.BasicShadowMap : THREE.PCFShadowMap;
      r.shadowMap.needsUpdate = true;
    }
    return this.shadows;
  }

  setExposure(exposure) {
    this.renderer.toneMappingExposure = exposure;
  }

  /** kunning vaqtiga qarab grading (tint/contrast) */
  setMood(mood) {
    if (!this.grade) return;
    const u = this.grade.uniforms;
    if (mood === 'night') {
      u.uContrast.value = 1.075;
      u.uSaturation.value = 0.96;
      u.uVignette.value = 0.42;
      u.uTint.value.set(0.94, 0.98, 1.10);
      u.uGrain.value = 0.028;
    } else if (mood === 'sunset') {
      u.uContrast.value = 1.055;
      u.uSaturation.value = 1.12;
      u.uVignette.value = 0.30;
      u.uTint.value.set(1.06, 1.0, 0.95);
      u.uGrain.value = 0.016;
    } else {
      u.uContrast.value = 1.045;
      u.uSaturation.value = 1.06;
      u.uVignette.value = 0.26;
      u.uTint.value.set(1.0, 1.0, 1.0);
      u.uGrain.value = 0.012;
    }
  }

  resize() {
    if (!this.composer) return;
    const css = this.renderer.getSize(new THREE.Vector2());
    const w = css.x || innerWidth, h = css.y || innerHeight;
    // piksel nisbati o'zgargan bo'lsa ham buffer to'g'ri o'lchamda bo'lsin
    this.renderer.setSize(w, h, false);
    this.composer.setSize(w, h);
    const size = this.renderer.getDrawingBufferSize(new THREE.Vector2());
    this.ssao?.setSize(size.x, size.y);
    this.bloom?.setSize(size.x, size.y);
    this.smaa?.setSize(size.x, size.y);
    if (this.grade) {
      // sharpen uchun haqiqiy piksel o'lchami
      this.grade.uniforms.uTexel.value.set(1 / Math.max(1, size.x), 1 / Math.max(1, size.y));
    }
  }

  /** har kadr: composer yoki oddiy render */
  render(dt = 0) {
    if (this.grade) this.grade.uniforms.uTime.value = (this.grade.uniforms.uTime.value + dt) % 100;
    if (!this.available || !this.enabled) {
      this.renderer.render(this.scene, this.camera);
      return false;
    }
    this.composer.render(dt);
    return true;
  }

  info() {
    return {
      mode: this.mode,
      post: this.enabled,
      shadows: this.shadows,
      ao: !!this.ssao?.enabled,
      bloom: !!this.bloom?.enabled,
      aa: this.smaa?.enabled ? 'smaa' : (this.msaa ? `msaa${this.msaa}` : 'off'),
      dpr: this.renderer.getPixelRatio(),
      passes: this.composer?.passes?.filter((p) => p.enabled !== false).length ?? 0,
    };
  }

  dispose() {
    try {
      this.composer?.passes?.forEach((p) => p.dispose?.());
      this.composer?.dispose?.();
    } catch (e) { /* ignore */ }
    this.available = false;
  }
}
