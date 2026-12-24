// Neon materiallar va protsedural teksturalar (tashqi rasm fayllarisiz).
import * as THREE from 'three';

// MeshStandardMaterial + Fresnel "rim" yorug‘lik + rangga bog‘liq ichki nur.
// useVColor=true — InstancedMesh instanceColor rangidan foydalanadi.
export function neonMaterial({ color = '#ffffff', rim = 1.2, glow = 0.4, rimColor = '#9b5cff', useVColor = true, roughness = 0.35, metalness = 0.15 } = {}) {
  const mat = new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const u = { uRim: { value: rim }, uGlow: { value: glow }, uRimColor: { value: new THREE.Color(rimColor) } };
  mat.userData.u = u;
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, u);
    sh.fragmentShader = 'uniform float uRim;\nuniform float uGlow;\nuniform vec3 uRimColor;\n' + sh.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>
      vec3 neonC = ${useVColor ? 'vColor.rgb' : 'uRimColor'};
      float neonF = pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 2.2);
      totalEmissiveRadiance += neonC * (uGlow + neonF * uRim);`
    );
  };
  mat.customProgramCacheKey = () => 'neon-' + (useVColor ? 'v' : 'u');
  return mat;
}

export function canvasTex(w, h, draw, { repeat, srgb = true } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat); }
  t.anisotropy = 4;
  return t;
}

// Yumaloq yorug‘lik dog‘i (glow, zarrachalar uchun)
export const glowTexture = () => canvasTex(128, 128, (g, w) => {
  const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,.55)');
  gr.addColorStop(0.6, 'rgba(255,255,255,.12)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, w, w);
});

// Arena poli uchun neon to‘r
export const gridTexture = (repeat) => canvasTex(256, 256, (g, w) => {
  g.fillStyle = '#000'; g.fillRect(0, 0, w, w);
  g.strokeStyle = 'rgba(155,92,255,.85)'; g.lineWidth = 3;
  g.strokeRect(0, 0, w, w);
  g.strokeStyle = 'rgba(155,92,255,.22)'; g.lineWidth = 1.5;
  g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, w); g.moveTo(0, w / 2); g.lineTo(w, w / 2); g.stroke();
  g.fillStyle = 'rgba(210,170,255,.9)';
  for (const [x, y] of [[0, 0], [w, 0], [0, w], [w, w]]) { g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); }
}, { repeat });

// Devor uchun pastdan yuqoriga so‘nuvchi gradient
export const wallTexture = () => canvasTex(4, 128, (g, w, h) => {
  const gr = g.createLinearGradient(0, h, 0, 0);
  gr.addColorStop(0, 'rgba(190,120,255,.95)'); gr.addColorStop(0.15, 'rgba(155,92,255,.45)'); gr.addColorStop(1, 'rgba(155,92,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
});

export function labelTexture(text, color = '#ffffff') {
  const fs = 44, pad = 18;
  const m = document.createElement('canvas').getContext('2d');
  m.font = `800 ${fs}px system-ui, -apple-system, Segoe UI, sans-serif`;
  const w = Math.ceil(m.measureText(text).width) + pad * 2, h = fs + pad;
  const tex = canvasTex(w, h, g => {
    g.font = `800 ${fs}px system-ui, -apple-system, Segoe UI, sans-serif`;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.shadowColor = 'rgba(155,92,255,.95)'; g.shadowBlur = 14;
    g.fillStyle = color; g.fillText(text, w / 2, h / 2 + 2);
  });
  return { tex, aspect: w / h };
}
