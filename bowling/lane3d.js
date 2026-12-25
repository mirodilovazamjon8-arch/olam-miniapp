// One BOWLING — 3D engine (Three.js r170). Themes, lane, real ball & pin physics,
// camera choreography, effects, synth sound. No network: everything is simulated here.
// World: x = across lane (right +), y = up, z = toward the player (lane goes to -z).
// Foul line z = 0, head pin z = -18.288.

import * as THREE from '/pet/three.module.min.js';

export const GEO = { LANE_W: 1.0541, GUT_W: 0.235, LANE_LEN: 19.2, BALL_R: 0.1085, PIN_H: 0.381 };
const { LANE_W, GUT_W, LANE_LEN, BALL_R, PIN_H } = GEO;
const HEAD_Z = -18.288;          // centre of head pin
const ROW_DZ = 0.2642;           // 10.4" row pitch
const SPREAD = 0.1524;           // 6" half-pitch
const DECK_Z = HEAD_Z - ROW_DZ * 3 - 0.45;
const PIT_Z = -LANE_LEN - 1.1;

// ---------------------------------------------------------------- balls
export const BALLS = {
  star:    { name: 'Star Stripe', rarity: 'common', c1: '#16307a', c2: '#e8323c', pat: 'star', speed: 1.02, spin: 1.03, control: 1.03, price: 0 },
  black:   { name: 'Classic Black', rarity: 'common', c1: '#0b0b10', c2: '#3a3350', pat: 'solid',  speed: 1.00, spin: 1.00, control: 1.00, price: 0 },
  purple:  { name: 'Neon Purple',   rarity: 'common', c1: '#3b1069', c2: '#c084fc', pat: 'swirl',  speed: 1.02, spin: 1.04, control: 0.99, price: 0 },
  blue:    { name: 'Ocean Blue',    rarity: 'common', c1: '#102a6b', c2: '#5eead4', pat: 'swirl',  speed: 1.01, spin: 1.02, control: 1.02, price: 300 },
  red:     { name: 'Ruby Red',      rarity: 'common', c1: '#5f0f14', c2: '#fb7185', pat: 'solid',  speed: 1.03, spin: 0.98, control: 0.98, price: 300 },
  green:   { name: 'Emerald',       rarity: 'common', c1: '#043b2b', c2: '#4ade80', pat: 'swirl',  speed: 1.00, spin: 1.01, control: 1.03, price: 300 },
  gold:    { name: 'Golden Ball',   rarity: 'rare',   c1: '#6b4a05', c2: '#ffe08a', pat: 'metal',  speed: 1.04, spin: 0.99, control: 1.01, price: 1200 },
  fire:    { name: 'Fireball',      rarity: 'rare',   c1: '#5b1503', c2: '#fb923c', pat: 'flame',  speed: 1.07, spin: 1.02, control: 0.96, price: 1200 },
  ice:     { name: 'Frost',         rarity: 'rare',   c1: '#08364f', c2: '#e0f2fe', pat: 'ice',    speed: 1.01, spin: 1.05, control: 1.02, price: 1200 },
  galaxy:  { name: 'Galaxy',        rarity: 'epic',   c1: '#08061f', c2: '#a78bfa', pat: 'galaxy', speed: 1.03, spin: 1.08, control: 0.99, price: 2500 },
  diamond: { name: 'Diamond',       rarity: 'epic',   c1: '#7c8ea3', c2: '#ffffff', pat: 'crystal',speed: 1.02, spin: 1.03, control: 1.06, price: 2500 },
  pharaoh: { name: 'Pharaoh Gold',  rarity: 'legendary', c1: '#3d2a02', c2: '#ffd24a', pat: 'egypt', speed: 1.05, spin: 1.06, control: 1.05, price: 3500 },
  anubis:  { name: 'Anubis',        rarity: 'legendary', c1: '#0a0a12', c2: '#c9a227', pat: 'egypt', speed: 1.04, spin: 1.10, control: 1.04, price: 3500 },
  eclipse: { name: 'Eclipse',       rarity: 'mythic', c1: '#05040a', c2: '#ff8a3d', pat: 'flame',  speed: 1.08, spin: 1.12, control: 1.00, price: 5000 },
  nebula:  { name: 'Nebula',        rarity: 'mythic', c1: '#12002e', c2: '#22d3ee', pat: 'galaxy', speed: 1.06, spin: 1.14, control: 1.03, price: 5000 }
};
export const RARITY = {
  common:    { label: 'Common',    color: '#9aa7b4', glow: 0.0 },
  rare:      { label: 'Rare',      color: '#4aa8ff', glow: 0.35 },
  epic:      { label: 'Epic',      color: '#b06bff', glow: 0.5 },
  legendary: { label: 'Legendary', color: '#ffb545', glow: 0.7 },
  mythic:    { label: 'Mythic',    color: '#ff4d6d', glow: 0.9 }
};

// ---------------------------------------------------------------- themes
export const THEMES = {
  egypt: {
    label: 'Egypt Temple', sub: 'Misr ibodatxonasi',
    sky: ['#2f8fd0', '#a9dcf2', '#ffe9c0'], fog: ['#cfe6f2', 0.007],
    stone: '#e2bd88', stone2: '#c49a61', gold: '#f2c94c', accent: '#38d46e', accent2: '#2f7fd0', floor: '#d3ad7c',
    light: 0xfff4dd, lane: 'sand', wallTex: 'hieroglyph', ceiling: 'none', backdrop: 'temple', torches: false, columns: false,
    hemi: 1.05, key: 2.5, rim: 0.5, deck: 11, spot: 30
  },
  neon: {
    label: 'Neon Cyber', sub: 'Neon kibersiti', sky: ['#06010f', '#12002b'], fog: ['#0a0118', 0.03],
    stone: '#1b1030', stone2: '#0d0720', gold: '#23e6ff', accent: '#ff2bd6', floor: '#07030f',
    light: 0x8b5cf6, lane: 'neon', wallTex: 'circuit', ceiling: 'neon', backdrop: 'skyline', torches: false, columns: false
  },
  luxury: {
    label: 'Luxury Club', sub: 'Hashamatli klub', sky: ['#1a1008', '#0b0705'], fog: ['#140d08', 0.018],
    stone: '#2a1a10', stone2: '#160d08', gold: '#d9b46a', accent: '#f3e0b5', floor: '#221510',
    light: 0xffd9a0, lane: 'wood', wallTex: 'wood', ceiling: 'chandelier', backdrop: 'curtain', torches: false, columns: true
  },
  space: {
    label: 'Space Bowling', sub: 'Koinot yo‘lagi', sky: ['#02030c', '#080a24'], fog: ['#03040f', 0.012],
    stone: '#12142c', stone2: '#070818', gold: '#7dd3fc', accent: '#a78bfa', floor: '#05060f',
    light: 0x9fb6ff, lane: 'ice', wallTex: 'starwall', ceiling: 'none', backdrop: 'space', torches: false, columns: false
  },
  classic: {
    label: 'Classic Alley', sub: 'Klassik bouling', sky: ['#1b2a33', '#0e1a21'], fog: ['#16232b', 0.016],
    stone: '#33454f', stone2: '#1e2c34', gold: '#e8d7a2', accent: '#9fd7e8', floor: '#243239',
    light: 0xfff2d8, lane: 'wood', wallTex: 'wood', ceiling: 'fluorescent', backdrop: 'pins', torches: false, columns: false
  }
};

// ---------------------------------------------------------------- helpers
const M = (r, g, b) => new THREE.Color(r, g, b);
function rng(seed) { let s = seed >>> 0 || 7; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
function tex(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  return t;
}
const disposeTree = o => { o.traverse(n => { if (n.geometry) n.geometry.dispose(); if (n.material) { (Array.isArray(n.material) ? n.material : [n.material]).forEach(m => { if (m.map) m.map.dispose(); m.dispose(); }); } }); };

// ---------------------------------------------------------------- textures
function laneTexture(kind) {
  const pal = {
    wood: { board: 'rgb(196,138,84)', grain: 'rgba(70,38,12,.35)', mark: 'rgba(30,20,60,.85)', deck: '#c9a06a' },
    sand: { board: 'rgb(228,196,146)', grain: 'rgba(150,110,60,.30)', mark: 'rgba(28,70,140,.9)', deck: 'rgb(238,208,160)' },
    neon: { board: 'rgb(24,14,52)', grain: 'rgba(140,80,255,.35)', mark: 'rgba(35,230,255,.9)', deck: 'rgb(32,18,66)' },
    ice: { board: 'rgb(176,200,222)', grain: 'rgba(90,130,160,.3)', mark: 'rgba(30,70,120,.8)', deck: 'rgb(208,226,240)' }
  }[kind] || {};
  return tex(256, 2048, (g, W, H) => {
    const r = rng(11), boards = 39, bw = W / boards;
    for (let i = 0; i < boards; i++) {
      const t = 1 - (i % 2) * 0.06 - r() * 0.05;
      g.fillStyle = pal.board.replace(/rgb\(([^)]+)\)/, (m, v) => { const [a, b, c] = v.split(',').map(Number); return `rgb(${a * t | 0},${b * t | 0},${c * t | 0})`; });
      g.fillRect(i * bw, 0, bw + 0.6, H);
      g.fillStyle = pal.grain;
      for (let k = 0; k < 44; k++) { g.globalAlpha = 0.10 + r() * 0.14; g.fillRect(i * bw + r() * bw, r() * H, 0.7, 18 + r() * 90); }
      g.globalAlpha = 1;
    }
    // pin deck is lighter, canvas top = far end
    const deckY = (LANE_LEN - (HEAD_Z + LANE_LEN) * -1) * 0;
    const pz = d => (LANE_LEN - d) / LANE_LEN * H;               // d = distance from foul line
    g.fillStyle = 'rgba(255,255,255,.13)'; g.fillRect(0, pz(-HEAD_Z - 0.35), W, H * 0.08);
    // targeting arrows (15 ft) + dots
    g.fillStyle = pal.mark;
    const arrowY = pz(4.6);
    for (let i = 0; i < 7; i++) {
      const x = W * (0.5 + (i - 3) * 0.115);
      g.beginPath(); g.moveTo(x, arrowY - 26); g.lineTo(x - 9, arrowY); g.lineTo(x + 9, arrowY); g.closePath(); g.fill();
    }
    for (let i = 0; i < 7; i++) { const x = W * (0.5 + (i - 3) * 0.115); g.beginPath(); g.arc(x, pz(2.1), 4, 0, 7); g.fill(); }
    if (kind === 'sand') {
      // stone tiles + blue/gold inlay bands (Egypt temple look)
      const rows = 46, rh = H / rows;
      for (let r2 = 0; r2 < rows; r2++) {
        g.strokeStyle = 'rgba(140,100,55,.5)'; g.lineWidth = 1.4;
        g.beginPath(); g.moveTo(0, r2 * rh); g.lineTo(W, r2 * rh); g.stroke();
        for (let c2 = 0; c2 <= 5; c2++) {
          const x = c2 * (W / 5) + (r2 % 2 ? W / 10 : 0);
          g.beginPath(); g.moveTo(x, r2 * rh); g.lineTo(x, (r2 + 1) * rh); g.stroke();
        }
      }
      [0.055, 0.945].forEach(u => {
        g.fillStyle = '#2f7fd0'; g.fillRect(W * u - 9, 0, 18, H);
        g.fillStyle = '#f2c94c'; g.fillRect(W * u - 3, 0, 6, H);
        for (let y = 0; y < H; y += 34) { g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(W * u - 2, y + 8, 4, 8); }
      });
    }
    // foul line
    g.fillStyle = pal.mark; g.fillRect(0, H - 10, W, 7);
    // edge boards darker
    g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, 0, 6, H); g.fillRect(W - 6, 0, 6, H);
  });
}

function approachTexture(kind) {
  const pal = { wood: 'rgb(196,138,84)', sand: 'rgb(214,176,116)', neon: 'rgb(24,14,52)', ice: 'rgb(176,200,222)' }[kind] || 'rgb(196,138,84)';
  return tex(128, 256, (g, W, H) => {
    const r = rng(17), boards = 39, bw = W / boards;
    for (let i = 0; i < boards; i++) {
      const t = 1 - (i % 2) * 0.06 - r() * 0.05;
      g.fillStyle = pal.replace(/rgb\(([^)]+)\)/, (m, v) => { const [a, b, c] = v.split(',').map(Number); return `rgb(${a * t | 0},${b * t | 0},${c * t | 0})`; });
      g.fillRect(i * bw, 0, bw + 0.6, H);
      g.fillStyle = 'rgba(60,34,12,.18)';
      for (let k = 0; k < 30; k++) g.fillRect(i * bw + r() * bw, r() * H, 0.6, 8 + r() * 40);
    }
  });
}

function wallTexture(kind) {
  if (kind === 'hieroglyph') {
    return tex(512, 512, (g, W, H) => {
      const r = rng(3);
      g.fillStyle = '#8a6a3a'; g.fillRect(0, 0, W, H);
      for (let i = 0; i < 900; i++) { g.globalAlpha = 0.05 + r() * 0.07; g.fillStyle = r() > .5 ? '#6a4f28' : '#a88450'; g.fillRect(r() * W, r() * H, 12 + r() * 40, 8 + r() * 22); }
      g.globalAlpha = 1;
      // carved block rows
      g.strokeStyle = 'rgba(40,26,10,.55)'; g.lineWidth = 3;
      for (let y = 0; y < H; y += 96) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
      for (let y = 0; y < H; y += 96) for (let x = (y / 96) % 2 ? 64 : 0; x < W; x += 128) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 96); g.stroke(); }
      // glyphs
      g.strokeStyle = 'rgba(38,24,8,.75)'; g.fillStyle = 'rgba(38,24,8,.6)';
      const glyph = (x, y) => {
        const k = (r() * 6) | 0; g.lineWidth = 3;
        if (k === 0) { g.beginPath(); g.arc(x, y, 9, 0, 7); g.stroke(); g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); }
        else if (k === 1) { g.beginPath(); g.moveTo(x - 10, y + 10); g.lineTo(x, y - 12); g.lineTo(x + 10, y + 10); g.stroke(); }
        else if (k === 2) { g.beginPath(); g.moveTo(x - 9, y - 8); g.lineTo(x + 9, y - 8); g.moveTo(x, y - 8); g.lineTo(x, y + 12); g.stroke(); }
        else if (k === 3) { g.strokeRect(x - 7, y - 9, 14, 18); }
        else if (k === 4) { g.beginPath(); g.ellipse(x, y, 11, 5, 0, 0, 7); g.stroke(); }
        else { g.beginPath(); g.moveTo(x - 10, y); g.lineTo(x + 10, y); g.moveTo(x, y - 10); g.lineTo(x, y + 10); g.stroke(); }
      };
      for (let y = 48; y < H; y += 96) for (let x = 28; x < W; x += 44) glyph(x + r() * 6, y + r() * 6);
    }, [3, 1.2]);
  }
  if (kind === 'wood') {
    return tex(512, 512, (g, W, H) => {
      const r = rng(9); g.fillStyle = '#2a1a10'; g.fillRect(0, 0, W, H);
      for (let x = 0; x < W; x += 32) { const t = 0.8 + r() * 0.4; g.fillStyle = `rgba(${90 * t | 0},${52 * t | 0},${28 * t | 0},1)`; g.fillRect(x, 0, 30, H); }
      g.fillStyle = 'rgba(0,0,0,.25)'; for (let x = 0; x < W; x += 32) g.fillRect(x + 30, 0, 2, H);
    }, [4, 1.5]);
  }
  if (kind === 'circuit') {
    return tex(512, 512, (g, W, H) => {
      g.fillStyle = '#0b0620'; g.fillRect(0, 0, W, H);
      const r = rng(5); g.strokeStyle = 'rgba(120,80,255,.55)'; g.lineWidth = 2;
      for (let i = 0; i < 60; i++) { let x = r() * W, y = r() * H; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += (r() - .5) * 90; y += (r() - .5) * 90; g.lineTo(x, y); } g.stroke(); }
      g.fillStyle = 'rgba(35,230,255,.5)'; for (let i = 0; i < 120; i++) g.fillRect(r() * W, r() * H, 3, 3);
    }, [3, 1.2]);
  }
  if (kind === 'starwall') {
    return tex(512, 512, (g, W, H) => {
      g.fillStyle = '#05060f'; g.fillRect(0, 0, W, H);
      const r = rng(21);
      for (let i = 0; i < 900; i++) { const a = r(); g.fillStyle = `rgba(${200 + a * 55 | 0},${210 + a * 45 | 0},255,${0.25 + r() * 0.7})`; const s = r() * 2 + 0.5; g.fillRect(r() * W, r() * H, s, s); }
    }, [3, 1.2]);
  }
  return null;
}

function skyTexture(c1, c2, c3) {
  return tex(64, 512, (g, W, H) => {
    const gr = g.createLinearGradient(0, 0, 0, H);
    if (c3) { gr.addColorStop(0, c1); gr.addColorStop(0.62, c2); gr.addColorStop(0.80, c3); gr.addColorStop(1, c2); }
    else { gr.addColorStop(0, c1); gr.addColorStop(0.55, c2); gr.addColorStop(1, c1); }
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    // stars in the upper band
    const r = rng(41);
    for (let i = 0; i < 120; i++) {
      const y = r() * H * 0.5, a = 1 - y / (H * 0.5);
      g.fillStyle = `rgba(255,255,255,${a * 0.55})`;
      g.fillRect(r() * W, y, 1.4, 1.4);
    }
  });
}

function shadeTexture() {
  return tex(64, 64, (g, W, H) => {
    const gr = g.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, W / 2);
    gr.addColorStop(0, 'rgba(0,0,0,.85)');
    gr.addColorStop(0.55, 'rgba(0,0,0,.35)');
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
  });
}

function deckTexture(th) {
  const lane = (th && th.lane) || 'wood';
  return tex(256, 256, (g, W, H) => {
    const base = lane === 'ice' ? '#dfe9f3' : lane === 'neon' ? '#2a1a4c' : '#e8cba4';
    g.fillStyle = base; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 9; i++) {
      g.fillStyle = i % 2 ? 'rgba(0,0,0,.045)' : 'rgba(255,255,255,.14)';
      g.fillRect(0, i * H / 9, W, H / 9 - 1);
    }
    g.strokeStyle = 'rgba(90,60,30,.28)'; g.lineWidth = 1.5;
    for (let i = 1; i < 9; i++) { g.beginPath(); g.moveTo(0, i * H / 9); g.lineTo(W, i * H / 9); g.stroke(); }
    g.fillStyle = 'rgba(0,0,0,.16)'; g.fillRect(0, H * 0.30, W, 3); g.fillRect(0, H * 0.70, W, 3);
  });
}

function blockTexture() {
  return tex(256, 256, (g, W, H) => {
    g.fillStyle = '#4a3418'; g.fillRect(0, 0, W, H);
    const rows = 6, rh = H / rows;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * 40;
      for (let x = -40; x < W; x += 80) {
        const l = 0.85 + Math.random() * 0.3;
        g.fillStyle = `rgba(${Math.round(74 * l)},${Math.round(52 * l)},${Math.round(24 * l)},1)`;
        g.fillRect(x + off + 2, r * rh + 2, 76, rh - 4);
      }
    }
    g.fillStyle = 'rgba(214,170,90,.16)'; g.fillRect(0, 0, W, 8);
  });
}

function dotTexture() {
  return tex(64, 64, (g, W, H) => {
    const gr = g.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, W / 2);
    gr.addColorStop(0, 'rgba(255,255,255,1)');
    gr.addColorStop(0.45, 'rgba(255,255,255,.55)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
  });
}

function pinTexture() {
  return tex(128, 512, (g, W, H) => {
    const gr = g.createLinearGradient(0, 0, W, 0);
    gr.addColorStop(0, '#d8d8dc'); gr.addColorStop(0.35, '#ffffff'); gr.addColorStop(0.7, '#f2f2f4'); gr.addColorStop(1, '#cfcfd6');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    // two red bands (v ~0.66 and 0.74 from bottom)
    g.fillStyle = '#d3252b'; g.fillRect(0, H * 0.235, W, H * 0.055);
    g.fillStyle = '#1f5fae'; g.fillRect(0, H * 0.30, W, H * 0.045);
    g.fillStyle = '#d3252b'; g.fillRect(0, H * 0.355, W, H * 0.028);
    g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(W * 0.72, 0, W * 0.28, H);
  });
}

function ballTexture(id) {
  const b = BALLS[id] || BALLS.purple;
  return tex(512, 256, (g, W, H) => {
    const r = rng(31 + id.length);
    const base = g.createLinearGradient(0, 0, W, H);
    base.addColorStop(0, b.c1); base.addColorStop(0.5, b.c2); base.addColorStop(1, b.c1);
    g.fillStyle = base; g.fillRect(0, 0, W, H);
    const blob = (col, a) => { g.globalAlpha = a; g.fillStyle = col; for (let i = 0; i < 26; i++) { g.beginPath(); g.ellipse(r() * W, r() * H, 14 + r() * 60, 8 + r() * 34, r() * 6.28, 0, 7); g.fill(); } g.globalAlpha = 1; };
    if (b.pat === 'star') {
      g.fillStyle = b.c1; g.fillRect(0, 0, W, H);
      // shield drawn as concentric rings around the sphere front (u=.5, v=.5)
      const rings = [[88, '#f5f7fb'], [74, b.c2], [60, '#f5f7fb'], [46, b.c2], [32, b.c1], [20, '#f5f7fb']];
      const shields = [W * 0.25, W * 0.75];
      for (const [r2, col] of rings) {
        for (const sx of shields) {
          for (const d of [-W, 0, W]) { g.fillStyle = col; g.beginPath(); g.arc(sx + d, H * 0.5, r2, 0, 7); g.fill(); }
        }
      }
      g.fillStyle = '#ffffff';
      for (const sx of shields) for (const d of [-W, 0, W]) {
        const cx = sx + d;
        g.save(); g.translate(cx, H * 0.5); g.beginPath();
        for (let i = 0; i < 10; i++) {
          const ang = -Math.PI / 2 + i * Math.PI / 5, rad = i % 2 ? 8 : 17;
          i ? g.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad) : g.moveTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
        }
        g.closePath(); g.fill(); g.restore();
      }
    }
    else if (b.pat === 'swirl') { blob(b.c2, 0.55); blob('#ffffff', 0.18); }
    else if (b.pat === 'galaxy') { blob('#ffffff', 0.5); blob(b.c2, 0.75); for (let i = 0; i < 260; i++) { g.fillStyle = '#fff'; g.globalAlpha = r(); g.fillRect(r() * W, r() * H, 1.6, 1.6); } g.globalAlpha = 1; }
    else if (b.pat === 'flame') { for (let i = 0; i < 40; i++) { g.globalAlpha = 0.35 + r() * 0.4; g.fillStyle = r() > .5 ? b.c2 : '#ffe08a'; g.beginPath(); g.ellipse(r() * W, r() * H, 6 + r() * 40, 3 + r() * 12, r() * 3, 0, 7); g.fill(); } g.globalAlpha = 1; }
    else if (b.pat === 'ice') { g.globalAlpha = 0.5; for (let i = 0; i < 30; i++) { g.strokeStyle = '#ffffff'; g.lineWidth = 1 + r() * 2; g.beginPath(); g.moveTo(r() * W, r() * H); g.lineTo(r() * W, r() * H); g.stroke(); } g.globalAlpha = 1; }
    else if (b.pat === 'metal') { const m = g.createLinearGradient(0, 0, W, 0); m.addColorStop(0, '#7a5a12'); m.addColorStop(0.4, '#ffe9a8'); m.addColorStop(0.6, '#c99a2e'); m.addColorStop(1, '#8a6a12'); g.fillStyle = m; g.fillRect(0, 0, W, H); }
    else if (b.pat === 'crystal') { g.globalAlpha = 0.35; for (let i = 0; i < 20; i++) { g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.moveTo(r() * W, r() * H); g.lineTo(r() * W, r() * H); g.lineTo(r() * W, r() * H); g.closePath(); g.stroke(); } g.globalAlpha = 1; }
    else if (b.pat === 'egypt') {
      g.fillStyle = b.c2; g.globalAlpha = 0.85;
      for (let i = 0; i < 12; i++) { const x = (i / 12) * W; g.fillRect(x, H * 0.12, 6, H * 0.76); }
      g.globalAlpha = 0.5; g.fillStyle = '#1a1206';
      for (let i = 0; i < 9; i++) { g.fillRect((i / 9) * W + 14, H * 0.2, 10, H * 0.6); }
      g.globalAlpha = 1;
    }
    // finger holes near the top of the sphere (equirect top band)
    g.fillStyle = 'rgba(8,8,10,.92)';
    [[0.44, 0.06], [0.5, 0.05], [0.56, 0.07]].forEach(([u, v]) => { g.beginPath(); g.ellipse(u * W, v * H, 9, 12, 0, 0, 7); g.fill(); });
  });
}

function signTexture(theme, lane) {
  const t = THEMES[theme] || THEMES.egypt;
  return tex(1024, 256, (g, W, H) => {
    g.fillStyle = '#0a0a0e'; g.fillRect(0, 0, W, H);
    const gr = g.createLinearGradient(0, 0, W, 0); gr.addColorStop(0, t.stone2); gr.addColorStop(.5, t.stone); gr.addColorStop(1, t.stone2);
    g.fillStyle = gr; g.fillRect(6, 6, W - 12, H - 12);
    g.strokeStyle = t.gold; g.lineWidth = 6; g.strokeRect(14, 14, W - 28, H - 28);
    g.fillStyle = '#2a1c05'; g.font = 'bold 92px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('ONE BOWLING', W / 2, H * 0.42);
    g.fillStyle = 'rgba(42,28,5,.62)'; g.font = 'bold 40px system-ui, sans-serif';
    g.fillText(`${t.label.toUpperCase()}  ·  LANE ${lane}`, W / 2, H * 0.74);
  });
}

// ---------------------------------------------------------------- pin layout
export const PIN_SPOTS = (() => {
  const rows = [[0], [-SPREAD, SPREAD], [-SPREAD * 2, 0, SPREAD * 2], [-SPREAD * 3, -SPREAD, SPREAD, SPREAD * 3]];
  const out = [];
  rows.forEach((row, ri) => row.forEach(x => out.push({ x, z: HEAD_Z - ri * ROW_DZ })));
  return out; // index 0 = pin 1 (head)
})();

// ---------------------------------------------------------------- engine
export function createClub(canvas, opts = {}) {
  const quality = opts.quality === 'low' ? 'low' : 'high';
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: quality === 'high', alpha: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, quality === 'high' ? 2 : 1.4));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;
  renderer.shadowMap.enabled = quality === 'high';
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  // cheap studio environment for glossy reflections on the ball
  {
    const t = tex(256, 128, (g, W, H) => {
      const gr = g.createLinearGradient(0, 0, 0, H);
      gr.addColorStop(0, '#2a3a44'); gr.addColorStop(0.45, '#7b8288'); gr.addColorStop(0.55, '#c8b483'); gr.addColorStop(1, '#151a1e');
      g.fillStyle = gr; g.fillRect(0, 0, W, H);
      g.fillStyle = 'rgba(255,240,200,.85)';
      for (let i = 0; i < 5; i++) g.fillRect(20 + i * 50, 26, 30, 10);
    });
    t.mapping = THREE.EquirectangularReflectionMapping;
    const pm = new THREE.PMREMGenerator(renderer); pm.compileEquirectangularShader();
    scene.environment = pm.fromEquirectangular(t).texture;
    t.dispose(); pm.dispose();
  }
  const camera = new THREE.PerspectiveCamera(60, 9 / 16, 0.05, 140);
  camera.position.set(0, 1.05, 4.2);

  // lights (persistent, re-tinted per theme)
  const hemi = new THREE.HemisphereLight(0xffffff, 0x333333, 0.75); scene.add(hemi);
  const key = new THREE.DirectionalLight(0xffffff, 1.5); key.position.set(2.4, 7, 3.2);
  key.castShadow = quality === 'high'; key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.near = 0.5; key.shadow.camera.far = 30;
  key.shadow.camera.left = -6; key.shadow.camera.right = 6; key.shadow.camera.top = 8; key.shadow.camera.bottom = -22;
  key.shadow.bias = -0.0012; scene.add(key);
  const rim = new THREE.DirectionalLight(0xffffff, 0.5); rim.position.set(-3, 4, -6); scene.add(rim);
  const deckLight = new THREE.PointLight(0xffffff, 0, 14, 2); deckLight.position.set(0, 2.6, -17.5); scene.add(deckLight);
  const deckSpot = new THREE.SpotLight(0xffffff, 90, 14, 0.85, 0.55, 1.6);
  deckSpot.position.set(0, 4.4, -16.2); deckSpot.target.position.set(0, 0, -18.6); scene.add(deckSpot, deckSpot.target);

  const world = new THREE.Group(); scene.add(world);
  let themeId = 'egypt', theme = THEMES.egypt;
  let envGroup = null, laneGroup = null, torchLights = [], flickerObjs = [];
  let ballMesh = null, ballMat = null, pinMeshes = [], pinShadows = null;
  let trail = null, sparkGroup = null, aimGuide = null, aimArc = null, aimRing = null;
  let signMesh = null, signTex = null;

  // ---------------- environment
  // ---------------- environment
  function applyLighting() {
    scene.fog = new THREE.FogExp2(theme.fog[0], theme.fog[1]);
    hemi.color.set(theme.light); hemi.groundColor.set(theme.floor); hemi.intensity = theme.hemi ?? (theme.torches ? 0.8 : 0.9);
    key.color.set(theme.light); key.intensity = theme.key ?? 1.7;
    rim.color.set(theme.accent); rim.intensity = theme.rim ?? 0.6;
    deckLight.color.set(theme.light); deckLight.intensity = theme.deck ?? 8;
    deckSpot.color.set(theme.light); deckSpot.intensity = theme.spot ?? 40;
  }

  function stoneMaterials() {
    const sand = new THREE.MeshStandardMaterial({ color: theme.stone, roughness: 0.88, metalness: 0.03 });
    const sand2 = new THREE.MeshStandardMaterial({ color: theme.stone2, roughness: 0.92, metalness: 0.02 });
    const gold = new THREE.MeshStandardMaterial({ color: theme.gold, roughness: 0.28, metalness: 0.9, emissive: new THREE.Color(theme.gold).multiplyScalar(0.16) });
    const blue = new THREE.MeshStandardMaterial({ color: theme.accent2 || '#2f7fd0', roughness: 0.35, metalness: 0.55, emissive: new THREE.Color(theme.accent2 || '#2f7fd0').multiplyScalar(0.25) });
    return { sand, sand2, gold, blue };
  }

  function emblemTexture() {
    return tex(512, 256, (g, W, H) => {
      g.clearRect(0, 0, W, H);
      const gold = '#f2c94c', gold2 = '#b98a1e', blue = '#2f7fd0';
      // wings: layered feathers on both sides
      const wing = (dir) => {
        for (let i = 0; i < 6; i++) {
          const y = 92 + i * 22, len = 190 - i * 22;
          g.fillStyle = i % 2 ? gold : gold2;
          g.beginPath();
          g.moveTo(256 + dir * 26, y);
          g.quadraticCurveTo(256 + dir * (26 + len * 0.6), y - 16, 256 + dir * (26 + len), y + 6);
          g.quadraticCurveTo(256 + dir * (26 + len * 0.5), y + 18, 256 + dir * 26, y + 14);
          g.closePath(); g.fill();
          g.strokeStyle = 'rgba(90,60,10,.6)'; g.lineWidth = 2; g.stroke();
        }
      };
      wing(-1); wing(1);
      // scarab body
      g.fillStyle = gold; g.beginPath(); g.ellipse(256, 132, 34, 42, 0, 0, 7); g.fill();
      g.fillStyle = gold2; g.beginPath(); g.ellipse(256, 96, 26, 22, 0, 0, 7); g.fill();
      g.fillStyle = blue;
      [[-14, 70], [0, 62], [14, 70]].forEach(([dx, y]) => { g.beginPath(); g.arc(256 + dx, y, 6, 0, 7); g.fill(); });
      g.fillStyle = 'rgba(30,20,4,.75)';
      g.beginPath(); g.ellipse(256, 132, 4, 26, 0, 0, 7); g.fill();
      // sun disc behind head
      g.strokeStyle = gold2; g.lineWidth = 8; g.beginPath(); g.arc(256, 78, 44, Math.PI * 1.05, Math.PI * 1.95); g.stroke();
    });
  }

  function envEgypt() {
    const { sand, sand2, gold, blue } = stoneMaterials();
    const skyTex = skyTexture(theme.sky[0], theme.sky[1], theme.sky[2]);
    // ground
    const groundTex = tex(512, 512, (g, W, H) => {
      const r = rng(13);
      g.fillStyle = '#d9b483'; g.fillRect(0, 0, W, H);
      for (let y = 0; y < H; y += 64) for (let x = 0; x < W; x += 64) {
        const t = 0.92 + r() * 0.16;
        g.fillStyle = `rgb(${217 * t | 0},${180 * t | 0},${131 * t | 0})`;
        g.fillRect(x + 2, y + 2, 60, 60);
        g.strokeStyle = 'rgba(120,85,40,.35)'; g.lineWidth = 2; g.strokeRect(x + 2, y + 2, 60, 60);
      }
    }, [8, 8]);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), new THREE.MeshStandardMaterial({ map: groundTex, roughness: 0.95 }));
    ground.rotation.x = -Math.PI / 2; ground.position.set(0, -0.06, -18); ground.receiveShadow = quality === 'high';
    envGroup.add(ground);

    // palm helper
    const palm = (x, z, h, sc) => {
      const g2 = new THREE.Group();
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.19, h, 8), new THREE.MeshStandardMaterial({ color: '#8a6a3c', roughness: 0.95 }));
      trunk.position.set(0, h / 2, 0); trunk.rotation.z = 0.06; g2.add(trunk);
      const frondMat = new THREE.MeshStandardMaterial({ color: '#3f9a52', roughness: 0.85, side: THREE.DoubleSide });
      for (let i = 0; i < 8; i++) {
        const fr = new THREE.Mesh(new THREE.ConeGeometry(0.16, 1.9, 4), frondMat);
        const a = (i / 8) * Math.PI * 2;
        fr.position.set(Math.cos(a) * 0.55, h + 0.35 + Math.sin(i) * 0.12, Math.sin(a) * 0.55);
        fr.rotation.set(Math.cos(a) * 1.15, -a, Math.sin(a) * 1.15);
        g2.add(fr);
      }
      const nuts = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), new THREE.MeshStandardMaterial({ color: '#6b4a1e', roughness: 0.9 }));
      nuts.position.y = h + 0.1; g2.add(nuts);
      g2.position.set(x, 0, z); g2.scale.setScalar(sc || 1);
      return g2;
    };

    // columns with papyrus capitals lining the courtyard
    for (let z = 2.5; z > -16; z -= 4.6) {
      [-1, 1].forEach(sgn => {
        const x = sgn * 2.35;
        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.23, 4.3, 16), sand);
        shaft.position.set(x, 2.15, z); shaft.castShadow = quality === 'high'; envGroup.add(shaft);
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.25, 0.44, 12), gold);
        cap.position.set(x, 4.4, z); envGroup.add(cap);
        const base = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.34, 0.3, 12), sand2);
        base.position.set(x, 0.15, z); envGroup.add(base);
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.245, 0.035, 6, 16), blue);
        ring.position.set(x, 1.5, z); ring.rotation.x = Math.PI / 2; envGroup.add(ring);
      });
    }

    // low parapet walls with blue frieze beside the lane
    [-1, 1].forEach(sgn => {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.92, 26), sand);
      wall.position.set(sgn * 1.72, 0.46, -7); wall.castShadow = quality === 'high'; wall.receiveShadow = quality === 'high'; envGroup.add(wall);
      const frieze = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.14, 26), blue);
      frieze.position.set(sgn * 1.72, 0.86, -7); envGroup.add(frieze);
      const cap2 = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.08, 26), gold);
      cap2.position.set(sgn * 1.72, 0.96, -7); envGroup.add(cap2);
    });

    // steps down to the pin deck, both sides (decor)
    for (let s = 0; s < 3; s++) {
      [-1, 1].forEach(sgn => {
        const st = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.12 + s * 0.1, 0.5), s % 2 ? sand2 : sand);
        st.position.set(sgn * 2.0, 0.05 + s * 0.05, -12.4 - s * 0.5); envGroup.add(st);
      });
    }

    // temple facade behind the pins
    const facade = new THREE.Mesh(new THREE.BoxGeometry(9.2, 5.4, 0.5), sand);
    facade.position.set(0, 2.7, -22.6); facade.receiveShadow = quality === 'high'; envGroup.add(facade);
    const cornice = new THREE.Mesh(new THREE.BoxGeometry(9.5, 0.3, 0.8), gold);
    cornice.position.set(0, 5.35, -22.5); envGroup.add(cornice);
    const frieze2 = new THREE.Mesh(new THREE.BoxGeometry(9.3, 0.4, 0.62), blue);
    frieze2.position.set(0, 5.0, -22.5); envGroup.add(frieze2);
    // doorway (dark opening) behind the pin deck
    const door = new THREE.Mesh(new THREE.BoxGeometry(2.9, 2.6, 0.2), new THREE.MeshStandardMaterial({ color: '#3a2a16', roughness: 1, emissive: new THREE.Color('#ffb75e'), emissiveIntensity: 0.35 }));
    door.position.set(0, 1.3, -22.3); envGroup.add(door);
    const deckGlow = new THREE.PointLight(0xffd9a0, 25, 12, 1.7);
    deckGlow.position.set(0, 1.5, -20.4); envGroup.add(deckGlow);
    // dark pit behind the pins so the white pins read clearly
    const pitMat = new THREE.MeshStandardMaterial({ map: blockTexture(), color: '#8a6a3c', roughness: 0.95 });
    const pitWall = new THREE.Mesh(new THREE.BoxGeometry(3.05, 0.78, 0.22), pitMat);
    pitWall.position.set(0, 0.39, -19.75); envGroup.add(pitWall);
    const pitFloor = new THREE.Mesh(new THREE.BoxGeometry(3.05, 0.04, 2.5), new THREE.MeshStandardMaterial({ color: '#5a431f', roughness: 1 }));
    pitFloor.position.set(0, 0.02, -21.0); envGroup.add(pitFloor);
    const pitCap = new THREE.Mesh(new THREE.BoxGeometry(3.12, 0.06, 0.28), gold);
    pitCap.position.set(0, 0.80, -19.75); envGroup.add(pitCap);
    const arch = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.18, 8, 24, Math.PI), gold);
    arch.position.set(0, 2.6, -22.2); envGroup.add(arch);
    [-1, 1].forEach(sgn => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.6, 0.24), gold);
      post.position.set(sgn * 1.45, 1.3, -22.2); envGroup.add(post);
      const torch = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffbb55 }));
      torch.position.set(sgn * 1.9, 1.75, -22.2); envGroup.add(torch);
    });

    // winged scarab emblem above the door
    const emblem = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 2.3), new THREE.MeshBasicMaterial({ map: emblemTexture(), transparent: true, depthWrite: false }));
    emblem.position.set(0, 3.95, -22.28); envGroup.add(emblem);

    // Anubis statue on a plinth (right side of the door)
    const anubis = new THREE.Group();
    const dark = new THREE.MeshStandardMaterial({ color: '#20222c', roughness: 0.55, metalness: 0.35 });
    const gld = new THREE.MeshStandardMaterial({ color: theme.gold, roughness: 0.3, metalness: 0.85 });
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.7, 0.85), sand2); plinth.position.y = 0.35; anubis.add(plinth);
    const collar = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.1, 0.9), gld); collar.position.y = 0.72; anubis.add(collar);
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.24, 0.95, 10), dark); torso.position.y = 1.3; anubis.add(torso);
    const headT = new THREE.Mesh(new THREE.SphereGeometry(0.21, 12, 10), dark); headT.position.set(0, 1.94, 0.04); headT.scale.set(1, 0.95, 1.25); anubis.add(headT);
    const snout = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.42, 8), dark); snout.rotation.x = Math.PI / 2.1; snout.position.set(0, 1.9, 0.28); anubis.add(snout);
    [-1, 1].forEach(sgn => {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.34, 6), dark);
      ear.position.set(sgn * 0.12, 2.2, 0.02); ear.rotation.z = sgn * 0.12; anubis.add(ear);
    });
    const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.5, 6), gld); staff.position.set(0.33, 1.15, 0.1); anubis.add(staff);
    anubis.position.set(2.55, 0, -21.2); anubis.rotation.y = -0.16; anubis.scale.setScalar(1.25);
    envGroup.add(anubis);

    // obelisks + palms framing the vista
    [-1, 1].forEach(sgn => {
      const ob = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.4, 5.4, 4), sand);
      ob.position.set(sgn * 5.2, 2.7, -22); ob.rotation.y = Math.PI / 4; envGroup.add(ob);
      const tipO = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.8, 4), gold);
      tipO.position.set(sgn * 5.2, 5.8, -22); tipO.rotation.y = Math.PI / 4; envGroup.add(tipO);
      envGroup.add(palm(sgn * 6.4, -19.5, 3.4, 1.15));
      envGroup.add(palm(sgn * 7.8, -16.5, 2.9, 1.0));
    });
    envGroup.add(palm(-4.6, -13, 3.1, 0.95));
    envGroup.add(palm(4.6, -13, 3.1, 0.95));

    // sun disc + cartoon clouds
    const sun2 = new THREE.Mesh(new THREE.CircleGeometry(3.2, 32), new THREE.MeshBasicMaterial({ color: '#fff6d0', fog: false }));
    sun2.position.set(-11, 16, -60); envGroup.add(sun2);
    const cloudMat = new THREE.MeshBasicMaterial({ color: '#ffffff', fog: false, transparent: true, opacity: 0.92 });
    for (let i = 0; i < 7; i++) {
      const cg = new THREE.Group();
      for (let k = 0; k < 4; k++) {
        const puff = new THREE.Mesh(new THREE.SphereGeometry(1.4 + Math.random() * 0.9, 10, 8), cloudMat);
        puff.position.set(k * 1.5 - 2.2, Math.random() * 0.5, Math.random() * 0.6);
        puff.scale.y = 0.62; cg.add(puff);
      }
      cg.position.set(-26 + i * 9, 13 + (i % 3) * 2.4, -55 - (i % 3) * 6);
      envGroup.add(cg);
    }

    // masking sign above the pin deck
    signTex = signTexture(themeId, laneNo);
    signMesh = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 0.72), new THREE.MeshBasicMaterial({ map: signTex, transparent: true }));
    signMesh.position.set(0, 2.35, -22.19); envGroup.add(signMesh);

    // pit
    const pit = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.9, 1.2), new THREE.MeshStandardMaterial({ color: '#2b1d10', roughness: 1 }));
    pit.position.set(0, -0.45, PIT_Z + 0.4); envGroup.add(pit);

    void skyTex;
    applyLighting();
  }

  function envGeneric() {
    const { sand, sand2, gold } = stoneMaterials();
    const stoneMat = sand, stone2Mat = sand2, goldMat = gold;
    // floor
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ color: theme.floor, roughness: 0.95, metalness: 0.02 }));
    floor.rotation.x = -Math.PI / 2; floor.position.set(0, -0.02, -8); floor.receiveShadow = quality === 'high';
    envGroup.add(floor);
    // side walls
    const wTex = wallTexture(theme.wallTex);
    const wallMat = wTex ? new THREE.MeshStandardMaterial({ map: wTex, roughness: 0.9, metalness: 0.05 }) : stoneMat;
    [-1, 1].forEach(sgn => {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(0.3, 5.2, 23), wallMat);
      wall.position.set(sgn * 3.5, 2.6, -4); envGroup.add(wall);
      if (theme.wallTex === 'circuit' || theme.wallTex === 'starwall') {
        const strip = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.07, 22), new THREE.MeshStandardMaterial({ color: theme.accent, emissive: theme.accent, emissiveIntensity: 2.2 }));
        strip.position.set(sgn * 3.33, 2.1, -4); envGroup.add(strip);
        const strip2 = strip.clone(); strip2.position.y = 3.4; envGroup.add(strip2);
      }
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.5, 23), goldMat);
      band.position.set(sgn * 3.5, 0.25, -4); envGroup.add(band);
    });
    if (theme.ceiling !== 'none') {
      const ceil = new THREE.Mesh(new THREE.BoxGeometry(7.4, 0.25, 21), stone2Mat);
      ceil.position.set(0, 5.1, -3); envGroup.add(ceil);
      for (let z = 2; z > -13; z -= 4) {
        const beam = new THREE.Mesh(new THREE.BoxGeometry(7.4, 0.22, 0.26), stoneMat);
        beam.position.set(0, 4.95, z); envGroup.add(beam);
      }
    }
    if (theme.columns) {
      for (let z = 1.5; z > -13; z -= 4.4) {
        [-1, 1].forEach(sgn => {
          const col = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 4.7, 14), stoneMat);
          col.position.set(sgn * 2.55, 2.35, z); col.castShadow = quality === 'high'; envGroup.add(col);
          const cap = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.24, 0.62), goldMat);
          cap.position.set(sgn * 2.55, 4.7, z); envGroup.add(cap);
          const base = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.2, 0.6), stone2Mat);
          base.position.set(sgn * 2.55, 0.1, z); envGroup.add(base);
        });
      }
    }
    if (theme.ceiling === 'lantern' || theme.ceiling === 'chandelier') {
      for (let z = 1; z > -16; z -= 5.5) {
        const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.5, 5), goldMat);
        cord.position.set(0, 4.85, z); envGroup.add(cord);
        const bodyMat = new THREE.MeshStandardMaterial({ color: theme.gold, emissive: new THREE.Color(theme.light), emissiveIntensity: 1.2, roughness: 0.3, metalness: 0.7 });
        const body = new THREE.Mesh(theme.ceiling === 'chandelier' ? new THREE.SphereGeometry(0.22, 16, 12) : new THREE.CylinderGeometry(0.1, 0.24, 0.34, 8), bodyMat);
        body.position.set(0, 4.5, z); envGroup.add(body);
        if (z > -14) { const pl = new THREE.PointLight(theme.light, 1.8, 11, 2); pl.position.set(0, 4.35, z); envGroup.add(pl); }
      }
    }
    if (theme.ceiling === 'neon') {
      for (let z = 2; z > -16; z -= 3.4) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.05, 0.06), new THREE.MeshStandardMaterial({ color: theme.accent, emissive: theme.accent, emissiveIntensity: 3 }));
        bar.position.set(0, 4.9, z); envGroup.add(bar);
        if (z > -14) { const pl = new THREE.PointLight(theme.accent, 1.0, 8, 2); pl.position.set(0, 4.6, z); envGroup.add(pl); }
      }
    }
    if (theme.ceiling === 'fluorescent') {
      for (let z = 2; z > -20; z -= 4) {
        const tube = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.08, 0.16), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 1.6 }));
        tube.position.set(0, 4.9, z); envGroup.add(tube);
      }
    }
    const bg = new THREE.Group(); envGroup.add(bg);
    if (theme.backdrop === 'pyramid') {
      const pyrMat = new THREE.MeshStandardMaterial({ color: '#c8a464', roughness: 1, emissive: new THREE.Color('#8a5f22'), emissiveIntensity: 0.3, flatShading: true });
      [[-19, -52, 7], [15.5, -58, 8.5], [-1, -70, 12]].forEach(([x, z, s2]) => {
        const p2 = new THREE.Mesh(new THREE.ConeGeometry(s2, s2 * 1.2, 4), pyrMat);
        p2.position.set(x, s2 * 0.6 - 0.6, z); p2.rotation.y = Math.PI / 4; bg.add(p2);
      });
    } else if (theme.backdrop === 'space') {
      const planet = new THREE.Mesh(new THREE.SphereGeometry(4.4, 32, 24), new THREE.MeshStandardMaterial({ color: '#3b2a6b', emissive: '#7c3aed', emissiveIntensity: 0.5, roughness: 0.8 }));
      planet.position.set(9, 9, -46); bg.add(planet);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(7, 0.12, 8, 64), new THREE.MeshStandardMaterial({ color: '#a78bfa', emissive: '#a78bfa', emissiveIntensity: 1.2 }));
      ring.position.copy(planet.position); ring.rotation.set(1.15, 0.4, 0); bg.add(ring);
      const moon = new THREE.Mesh(new THREE.SphereGeometry(1.1, 20, 14), new THREE.MeshStandardMaterial({ color: '#8ea6c8', emissive: '#2b3a52', emissiveIntensity: 0.4 }));
      moon.position.set(-11, 7, -38); bg.add(moon);
    } else if (theme.backdrop === 'skyline') {
      const r = rng(77);
      for (let i = 0; i < 26; i++) {
        const h = 3 + r() * 12;
        const b2 = new THREE.Mesh(new THREE.BoxGeometry(1.6 + r() * 2, h, 1.2), new THREE.MeshStandardMaterial({ color: '#08031a', emissive: new THREE.Color(i % 3 ? '#ff2bd6' : '#23e6ff'), emissiveIntensity: 0.16 }));
        b2.position.set(-22 + i * 1.9, h / 2 - 1, -26 - r() * 8); bg.add(b2);
      }
    } else if (theme.backdrop === 'curtain') {
      const cur = new THREE.Mesh(new THREE.PlaneGeometry(24, 9), new THREE.MeshStandardMaterial({ color: '#3b0f16', roughness: 0.95 }));
      cur.position.set(0, 3, -27); bg.add(cur);
    } else {
      for (let s2 = -2; s2 <= 2; s2++) {
        const l = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 14), new THREE.MeshStandardMaterial({ color: '#8a5c30', roughness: 0.8 }));
        l.rotation.x = -Math.PI / 2; l.position.set(s2 * 1.6, -0.01, -26); bg.add(l);
      }
    }
    const maskH = themeId === 'space' ? 1.1 : 2.6;
    const mask = new THREE.Mesh(new THREE.BoxGeometry(7.2, maskH, 0.3), stone2Mat);
    mask.position.set(0, maskH / 2, -21.2); envGroup.add(mask);
    const maskTop = new THREE.Mesh(new THREE.BoxGeometry(7.3, 0.12, 0.4), goldMat);
    maskTop.position.set(0, maskH + 0.05, -21.2); envGroup.add(maskTop);
    signTex = signTexture(themeId, laneNo);
    signMesh = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.85), new THREE.MeshBasicMaterial({ map: signTex }));
    signMesh.position.set(0, maskH + 0.62, -21.0); envGroup.add(signMesh);
    const pit = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.9, 1.2), new THREE.MeshStandardMaterial({ color: '#05050a', roughness: 1 }));
    pit.position.set(0, -0.4, PIT_Z + 0.4); envGroup.add(pit);
    applyLighting();
  }

  function buildEnv() {
    renderer.setClearColor(new THREE.Color(theme.sky[1]), 1);
    if (envGroup) { world.remove(envGroup); disposeTree(envGroup); envGroup = null; }
    envGroup = new THREE.Group(); world.add(envGroup);
    torchLights = []; flickerObjs = [];
    const sky = new THREE.Mesh(new THREE.SphereGeometry(90, 24, 16), new THREE.MeshBasicMaterial({ map: skyTexture(theme.sky[0], theme.sky[1], theme.sky[2]), side: THREE.BackSide, depthWrite: false }));
    envGroup.add(sky);
    if (themeId === 'egypt') envEgypt(); else envGeneric();
  }


  function buildLane() {
    if (laneGroup) { world.remove(laneGroup); disposeTree(laneGroup); laneGroup = null; aimGuide = null; aimArc = null; aimRing = null; }
    laneGroup = new THREE.Group(); world.add(laneGroup);

    const laneMat = new THREE.MeshStandardMaterial({ map: laneTexture(theme.lane), roughness: theme.lane === 'ice' ? 0.18 : 0.34, metalness: theme.lane === 'ice' ? 0.55 : 0.06 });
    const lane = new THREE.Mesh(new THREE.BoxGeometry(LANE_W, 0.08, LANE_LEN + 0.35), laneMat);
    lane.position.set(0, -0.04, -LANE_LEN / 2 + 0.15); lane.receiveShadow = quality === 'high';
    laneGroup.add(lane);

    // approach (behind foul line)
    const appTex = approachTexture(theme.lane); appTex.wrapS = appTex.wrapT = THREE.RepeatWrapping; appTex.repeat.set(1, 2.4);
    const appMat = new THREE.MeshStandardMaterial({ map: appTex, roughness: 0.42, metalness: 0.05 });
    const app = new THREE.Mesh(new THREE.BoxGeometry(LANE_W + 0.5, 0.08, 5.2), appMat);
    app.position.set(0, -0.055, 2.55); app.receiveShadow = quality === 'high'; laneGroup.add(app);

    // gutters
    const gutMat = new THREE.MeshStandardMaterial({ color: themeId === 'egypt' ? '#c9a06a' : theme.lane === 'ice' ? '#41556b' : '#2a2a33', roughness: themeId === 'egypt' ? 0.85 : 0.5, metalness: themeId === 'egypt' ? 0.1 : 0.6 });
    [-1, 1].forEach(s => {
      const g = new THREE.Mesh(new THREE.BoxGeometry(GUT_W, 0.1, LANE_LEN), gutMat);
      g.position.set(s * (LANE_W / 2 + GUT_W / 2), -0.06, -LANE_LEN / 2 + 0.2); laneGroup.add(g);
      const railMat = new THREE.MeshStandardMaterial({ color: theme.gold, roughness: 0.4, metalness: 0.8, emissive: new THREE.Color(theme.gold).multiplyScalar(theme.lane === 'neon' ? 0.55 : 0.05) });
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.1, LANE_LEN), railMat);
      rail.position.set(s * (LANE_W / 2 + GUT_W + 0.035), 0.02, -LANE_LEN / 2 + 0.2); laneGroup.add(rail);
      const kick = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, LANE_LEN), new THREE.MeshStandardMaterial({ color: theme.stone2, roughness: 0.85 }));
      kick.position.set(s * (LANE_W / 2 + GUT_W + 0.11), 0.2, -LANE_LEN / 2 + 0.2); laneGroup.add(kick);
    });

    // pin deck surface + spot markers
    const deckMat = new THREE.MeshStandardMaterial({ map: deckTexture(theme), color: theme.lane === 'ice' ? '#dbe7f2' : theme.lane === 'neon' ? '#241442' : '#ffffff', roughness: 0.4 });
    const deck = new THREE.Mesh(new THREE.BoxGeometry(LANE_W, 0.02, 1.7), deckMat);
    deck.position.set(0, 0.012, DECK_Z + 0.3); laneGroup.add(deck);

    // foul line glow
    const foul = new THREE.Mesh(new THREE.BoxGeometry(LANE_W + 0.16, 0.008, 0.028), new THREE.MeshBasicMaterial({ color: theme.accent, toneMapped: false }));
    foul.position.set(0, 0.014, 0.12); laneGroup.add(foul);

    // aim beam (bright green tapered beam to the pins) + power arc + aim ring
    {
      const bg2 = new THREE.BufferGeometry();
      const half = 0.16, zFar = 16.4;
      const verts = new Float32Array([-0.035, 0, 0.05, 0.035, 0, 0.05, -half, 0, -zFar, half, 0, -zFar]);
      bg2.setAttribute('position', new THREE.BufferAttribute(verts, 3));
      bg2.setIndex([0, 1, 2, 1, 3, 2]);
      bg2.computeVertexNormals();
      const bMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(theme.accent), transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false });
      aimGuide = new THREE.Mesh(bg2, bMat);
      aimGuide.position.set(0, 0.025, 0);
      laneGroup.add(aimGuide);

      const ringMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, side: THREE.DoubleSide, toneMapped: false });
      aimRing = new THREE.Mesh(new THREE.RingGeometry(0.155, 0.178, 52), ringMat);
      aimRing.rotation.x = -Math.PI / 2; aimRing.position.set(0, 0.012, 0.35);
      laneGroup.add(aimRing);

      aimArc = new THREE.Mesh(new THREE.RingGeometry(0.20, 0.245, 32, 1, -1.1, 2.2),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(theme.accent), transparent: true, opacity: 0.95, side: THREE.DoubleSide, toneMapped: false }));
      aimArc.rotation.x = -Math.PI / 2; aimArc.position.set(0, 0.032, 0.35);
      laneGroup.add(aimArc);
    }

    // pindecks shadows catcher
    const cat = new THREE.Mesh(new THREE.PlaneGeometry(LANE_W, 1.9), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.22 }));
    cat.rotation.x = -Math.PI / 2; cat.position.set(0, 0.02, DECK_Z + 0.3); laneGroup.add(cat);
  }

  // ---------------- ball
  function buildBall() {
    if (ballMesh) { world.remove(ballMesh); disposeTree(ballMesh); }
    if (ballShadow) { world.remove(ballShadow); disposeTree(ballShadow); }
    ballShadow = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.34),
      new THREE.MeshBasicMaterial({ map: shadeTexture(), transparent: true, opacity: 0.5, depthWrite: false }));
    ballShadow.rotation.x = -Math.PI / 2; ballShadow.position.y = 0.021; ballShadow.renderOrder = 2;
    world.add(ballShadow);
    const t = ballTexture(ballId);
    ballMat = new THREE.MeshPhysicalMaterial({
      map: t, roughness: 0.14, metalness: BALLS[ballId]?.pat === 'metal' ? 0.95 : 0.15,
      clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 1.1,
      color: 0xffffff, emissive: new THREE.Color(BALLS[ballId]?.c2 || '#ffffff').multiplyScalar(RARITY[BALLS[ballId]?.rarity || 'common'].glow * 0.25)
    });
    ballMesh = new THREE.Mesh(new THREE.SphereGeometry(BALL_R, quality === 'high' ? 40 : 24, quality === 'high' ? 28 : 16), ballMat);
    ballMesh.castShadow = quality === 'high';
    world.add(ballMesh);
    ballMesh.position.set(aim.x, BALL_R, 0.35);
    // trail
    if (trail) { world.remove(trail); trail.geometry.dispose(); trail.material.dispose(); trail = null; }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(40 * 3), 3));
    trail = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: new THREE.Color(theme.accent), transparent: true, opacity: 0.55 }));
    trail.frustumCulled = false; trail.visible = false; world.add(trail);
  }

  // ---------------- pins
  function pinGeometry() {
    const pts = [];
    const prof = [[0, 0], [0.030, 0], [0.0385, 0.012], [0.0455, 0.032], [0.0607, 0.077], [0.0585, 0.115], [0.052, 0.165],
      [0.0425, 0.215], [0.0335, 0.255], [0.0285, 0.292], [0.0295, 0.322], [0.0265, 0.352], [0.019, 0.374], [0.008, 0.381], [0, 0.381]];
    prof.forEach(([r, y]) => pts.push(new THREE.Vector2(r, y)));
    return new THREE.LatheGeometry(pts, quality === 'high' ? 24 : 14);
  }
  function buildPins() {
    pinMeshes.forEach(p => { world.remove(p.mesh); p.mesh.geometry.dispose(); p.mesh.material.dispose(); });
    pinMeshes = [];
    const geo = pinGeometry();
    const mat = new THREE.MeshStandardMaterial({ map: pinTexture(), roughness: 0.28, metalness: 0.06 });
    PIN_SPOTS.forEach((s, i) => {
      const mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow = quality === 'high'; mesh.receiveShadow = false;
      mesh.scale.setScalar(1.22);
      mesh.position.set(s.x, 0, s.z);
      world.add(mesh);
      pinShadowTex ||= shadeTexture();
      const psh = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.2),
        new THREE.MeshBasicMaterial({ map: pinShadowTex, transparent: true, opacity: 0.42, depthWrite: false }));
      psh.rotation.x = -Math.PI / 2; psh.position.set(s.x, 0.019, s.z); psh.renderOrder = 2;
      world.add(psh);
      pinMeshes.push({
        id: i + 1, mesh, shadow: psh, home: new THREE.Vector3(s.x, 0, s.z),
        pos: new THREE.Vector3(s.x, 0, s.z), vel: new THREE.Vector3(),
        tilt: 0, tiltVel: 0, tiltAxis: new THREE.Vector3(1, 0, 0), fallen: false, down: false, spinY: 0
      });
    });
  }
  function resetPins(standingIdx) {
    // standingIdx: array of pin ids (1..10) that should stand; others are removed from the deck
    pinMeshes.forEach(p => {
      const keep = !standingIdx || standingIdx.includes(p.id);
      p.mesh.visible = keep;
      p.pos.copy(p.home); p.vel.set(0, 0, 0); p.tilt = 0; p.tiltVel = 0; p.fallen = false; p.down = false; p.spinY = 0;
      p.mesh.position.copy(p.home); p.mesh.rotation.set(0, 0, 0); p.mesh.quaternion.identity();
      if (p.shadow) { p.shadow.visible = keep; p.shadow.position.set(p.home.x, 0.019, p.home.z); p.shadow.scale.setScalar(1); p.shadow.material.opacity = 0.42; }
    });
  }
  function standingIds() { return pinMeshes.filter(p => !p.down && p.mesh.visible).map(p => p.id); }

  // ---------------- state
  let ballId = 'purple', bowlerId = 'bowler-erkak-1', laneNo = 7;
  const aim = { x: 0, angle: 0, spin: 0, power: 0.62 };
  let camState = 'aim', camT = 0, camShake = 0, slowMo = 0, ballShadow = null, pinShadowTex = null;
  const camPos = new THREE.Vector3(0, 1.0, 4.4), camLook = new THREE.Vector3(0, 0.4, -18);
  const tgtPos = new THREE.Vector3(0, 1.0, 4.4), tgtLook = new THREE.Vector3(0, 0.4, -18);
  let anim = null, lastT = performance.now(), raf = 0, idle = true;
  let perfN = 0, perfAcc = 0, adaptive = quality === 'high';
  let sound = { muted: false, vol: 0.7 };

  // ---------------- audio
  let actx = null, master = null, rollSrc = null, rollGain = null, rollFilter = null;
  function audio() {
    if (actx) return actx;
    try {
      actx = new (window.AudioContext || window.webkitAudioContext)();
      master = actx.createGain(); master.gain.value = sound.muted ? 0 : sound.vol; master.connect(actx.destination);
    } catch { }
    return actx;
  }
  function noise(sec) {
    const c = audio(); if (!c) return null;
    const b = c.createBuffer(1, Math.max(1, c.sampleRate * sec), c.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
    return b;
  }
  function sfx(kind) {
    const c = audio(); if (!c || sound.muted) return;
    const t = c.currentTime;
    if (kind === 'release') {
      const s = c.createBufferSource(); s.buffer = noise(0.18);
      const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 700;
      const g = c.createGain(); g.gain.setValueAtTime(0.35, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
      s.connect(f); f.connect(g); g.connect(master); s.start(t);
      const o = c.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(60, t + 0.18);
      const og = c.createGain(); og.gain.setValueAtTime(0.25, t); og.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      o.connect(og); og.connect(master); o.start(t); o.stop(t + 0.24);
    } else if (kind === 'hit') {
      const s = c.createBufferSource(); s.buffer = noise(0.3);
      const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2400; f.Q.value = 0.7;
      const g = c.createGain(); g.gain.setValueAtTime(0.3, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
      s.connect(f); f.connect(g); g.connect(master); s.start(t);
      for (let i = 0; i < 4; i++) {
        const o = c.createOscillator(); o.type = 'triangle';
        o.frequency.value = 900 + Math.random() * 1400;
        const og = c.createGain(); const st = t + i * 0.035;
        og.gain.setValueAtTime(0.09, st); og.gain.exponentialRampToValueAtTime(0.001, st + 0.12);
        o.connect(og); og.connect(master); o.start(st); o.stop(st + 0.14);
      }
    } else if (kind === 'gutters') {
      const o = c.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(320, t); o.frequency.exponentialRampToValueAtTime(90, t + 0.5);
      const g = c.createGain(); g.gain.setValueAtTime(0.16, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
      o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.6);
    } else if (kind === 'strike' || kind === 'spare') {
      const notes = kind === 'strike' ? [523, 659, 784, 1046] : [523, 784];
      notes.forEach((fq, i) => {
        const o = c.createOscillator(); o.type = 'triangle'; o.frequency.value = fq;
        const g = c.createGain(); const st = t + i * 0.09;
        g.gain.setValueAtTime(0.0001, st); g.gain.linearRampToValueAtTime(0.2, st + 0.02); g.gain.exponentialRampToValueAtTime(0.001, st + 0.5);
        o.connect(g); g.connect(master); o.start(st); o.stop(st + 0.55);
      });
      const s = c.createBufferSource(); s.buffer = noise(0.7);
      const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 1800;
      const g2 = c.createGain(); g2.gain.setValueAtTime(0.1, t); g2.gain.exponentialRampToValueAtTime(0.001, t + 0.8);
      s.connect(f); f.connect(g2); g2.connect(master); s.start(t);
    } else if (kind === 'win' || kind === 'lose') {
      const seq = kind === 'win' ? [523, 659, 784, 1046, 1318] : [440, 392, 330, 262];
      seq.forEach((fq, i) => {
        const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = fq;
        const g = c.createGain(); const st = t + i * 0.14;
        g.gain.setValueAtTime(0.0001, st); g.gain.linearRampToValueAtTime(0.18, st + 0.03); g.gain.exponentialRampToValueAtTime(0.001, st + 0.6);
        o.connect(g); g.connect(master); o.start(st); o.stop(st + 0.65);
      });
    } else if (kind === 'click') {
      const o = c.createOscillator(); o.type = 'square'; o.frequency.value = 620;
      const g = c.createGain(); g.gain.setValueAtTime(0.06, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
      o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.09);
    }
  }
  function rollSound(on, speed = 1) {
    const c = audio(); if (!c) return;
    if (on) {
      if (rollSrc) return;
      rollSrc = c.createBufferSource(); rollSrc.buffer = noise(3); rollSrc.loop = true;
      rollFilter = c.createBiquadFilter(); rollFilter.type = 'lowpass'; rollFilter.frequency.value = 420;
      rollGain = c.createGain(); rollGain.gain.value = 0;
      rollSrc.connect(rollFilter); rollFilter.connect(rollGain); rollGain.connect(master); rollSrc.start();
    } else if (rollSrc) {
      try { rollSrc.stop(); } catch { }
      rollSrc = null; rollGain = null; rollFilter = null;
    }
  }

  // ---------------- effects
  let _sparkTex = null;
function sparkTex() { return _sparkTex || (_sparkTex = dotTexture()); }

function sparks(pos, n, color, power = 1) {
    if (!sparkGroup) { sparkGroup = new THREE.Group(); world.add(sparkGroup); }
    const geo = new THREE.BufferGeometry();
    const arr = new Float32Array(n * 3);
    const vel = [];
    for (let i = 0; i < n; i++) {
      arr[i * 3] = pos.x; arr[i * 3 + 1] = pos.y; arr[i * 3 + 2] = pos.z;
      vel.push(new THREE.Vector3((Math.random() - 0.5) * 2.0 * power, Math.random() * 1.7 + 0.35, (Math.random() - 0.5) * 2.0 * power));
    }
    geo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
    const mat = new THREE.PointsMaterial({ color, size: 0.052, map: sparkTex(), transparent: true, opacity: 1, depthWrite: false, blending: THREE.AdditiveBlending });
    const pts = new THREE.Points(geo, mat); sparkGroup.add(pts);
    const t0 = performance.now();
    const tick = () => {
      const dt = 1 / 60, a = geo.attributes.position.array;
      for (let i = 0; i < n; i++) {
        vel[i].y -= 9.8 * dt * 0.45;
        a[i * 3] += vel[i].x * dt; a[i * 3 + 1] += vel[i].y * dt; a[i * 3 + 2] += vel[i].z * dt;
        if (a[i * 3 + 1] < 0.02) { a[i * 3 + 1] = 0.02; vel[i].set(0, 0, 0); }
      }
      geo.attributes.position.needsUpdate = true;
      const age = (performance.now() - t0) / 1000;
      mat.opacity = Math.max(0, 1 - age / 0.95);
      if (age < 1.4) requestAnimationFrame(tick);
      else { sparkGroup.remove(pts); geo.dispose(); mat.dispose(); }
    };
    requestAnimationFrame(tick);
  }

  // ---------------- physics
  const _v = new THREE.Vector3();
  function simulateThrow(params) {
    const ball = BALLS[ballId] || BALLS.purple;
    const speed = (7.2 + params.power * 4.6) * ball.speed;
    const ang = params.angle + (params.noWobble ? 0 : (Math.random() - 0.5) * 0.006); // radians, + = right
    const spin = params.spin * ball.spin;          // -1..1
    const b = {
      pos: new THREE.Vector3(params.x + (params.noWobble ? 0 : (Math.random() - 0.5) * 0.03), BALL_R, 0.2),
      vel: new THREE.Vector3(Math.sin(ang) * speed, 0, -Math.cos(ang) * speed),
      rot: new THREE.Quaternion(), spin: spin, live: true, gutter: false, hitPins: []
    };
    return b;
  }
  function stepBall(b, dt, onHit) {
    if (!b.live) return;
    // hook (curve): lateral acceleration from spin, strongest mid-lane, fades at the deck
    const zProg = THREE.MathUtils.clamp((-b.pos.z - 3) / 13, 0, 1);
    const hookK = 1.55 * b.spin * (1 - Math.abs(b.spin) * 0.12);
    b.vel.x += hookK * zProg * (1 - zProg * 0.35) * dt;
    b.vel.x = THREE.MathUtils.clamp(b.vel.x, -1.15, 1.15);
    // lane friction / rolling resistance
    const fr = b.gutter ? 1.9 : 0.16;
    b.vel.x *= 1 - fr * dt * 0.35;
    b.vel.z *= 1 - fr * dt * 0.18;
    b.pos.addScaledVector(b.vel, dt);
    // gutter capture
    if (!b.gutter && Math.abs(b.pos.x) > LANE_W / 2 + GUT_W * 0.55) { b.gutter = true; sfx('gutters'); }
    if (b.gutter) b.pos.y = Math.max(-0.02, b.pos.y - dt * 1.4);
    // keep inside rails while on the lane
    if (!b.gutter) { const lim = LANE_W / 2 - BALL_R * 0.25; if (Math.abs(b.pos.x) > lim) { b.pos.x = Math.sign(b.pos.x) * lim; b.vel.x *= -0.25; } }
    // roll rotation
    const axis = new THREE.Vector3(-b.vel.z, 0, b.vel.x).normalize();
    const rollRate = b.vel.length() / BALL_R * dt;
    b.rot.premultiply(new THREE.Quaternion().setFromAxisAngle(axis, rollRate * 0.85));
    b.rot.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), b.spin * dt * 2.2));
    // collisions with standing pins
    if (!b.gutter) {
      for (const p of pinMeshes) {
        if (p.down || !p.mesh.visible) continue;
        const dx = p.pos.x - b.pos.x, dz = p.pos.z - b.pos.z;
        const d2 = dx * dx + dz * dz;
        const rr = BALL_R + 0.095;
        if (d2 < rr * rr && b.pos.z < 0.5) {
          const d = Math.sqrt(d2) || 0.001;
          const nx = dx / d, nz = dz / d;
          const closing = b.vel.x * nx + b.vel.z * nz;
          if (closing > 0.4) {
            const power = Math.min(1.7, closing / 8);
            const kick = Math.min(2.3, closing * 0.27);
            p.vel.x += nx * kick;
            p.vel.z += nz * kick;
            p.vel.y += 0.03 + Math.random() * 0.07;      // real pins barely leave the deck
            p.vel.x += (Math.random() - 0.5) * kick * 0.35;
            p.vel.z += (Math.random() - 0.5) * kick * 0.2;
            // topple in the direction of the push (axis is perpendicular to it)
            p.tiltAxis.set(nz, 0, -nx).normalize();
            p.tiltVel += Math.min(6.5, 2.2 + closing * 0.75);
            p.spinY += (Math.random() - 0.5) * 4;
            b.vel.x -= nx * closing * 0.10; b.vel.z -= nz * closing * 0.06; b.vel.multiplyScalar(0.94);
            if (!b.hitPins.includes(p.id)) { b.hitPins.push(p.id); onHit?.(p, power); }
          }
        }
      }
    }
    if (b.pos.z < PIT_Z + 1.2) { b.live = false; }
    if (b.vel.lengthSq() < 0.25 && b.pos.z < 0.4) b.live = false;
  }
  function stepPins(dt) {
    const TIP = 1.5;                                   // ~86°: lying on the deck
    for (const p of pinMeshes) {
      if (!p.mesh.visible) continue;
      // --- translation
      if (p.vel.lengthSq() > 1e-5 || p.pos.y > 0.0005) {
        p.pos.addScaledVector(p.vel, dt);
        p.vel.y -= 7.6 * dt;
        if (p.pos.y <= 0) {
          p.pos.y = 0;
          if (p.vel.y < 0) p.vel.y = Math.abs(p.vel.y) > 0.35 ? -p.vel.y * 0.16 : 0;
        }
        const g = p.pos.y <= 0.001 ? 3.6 : 0.5;
        p.vel.x *= 1 - g * dt; p.vel.z *= 1 - g * dt;
        if (p.vel.lengthSq() < 0.0012) { p.vel.set(0, 0, 0); p.pos.y = 0; }
        p.pos.x = THREE.MathUtils.clamp(p.pos.x, -1.7, 1.7);
        p.pos.z = THREE.MathUtils.clamp(p.pos.z, -21.6, -17.4);
      }
      // --- toppling
      if (!p.down) {
        const sp = Math.hypot(p.vel.x, p.vel.z);
        if (sp > 0.12) p.tiltVel += (sp * 3.6 + 2.2) * dt;
        if (p.tilt > 0.34) p.tiltVel += 6.4 * dt;      // past the tipping point gravity wins
        if (p.tilt > 0.0001 || p.tiltVel > 0.0001) {
          p.tilt += p.tiltVel * dt;
          p.tiltVel *= 1 - 0.45 * dt;
          if (p.tilt >= TIP) { p.tilt = TIP; p.tiltVel = 0; p.down = true; p.fallen = true; }
        }
        // momentum transfer to neighbours
        if (sp > 0.42) {
          for (const q of pinMeshes) {
            if (q === p || q.down || !q.mesh.visible) continue;
            const dx = q.pos.x - p.pos.x, dz = q.pos.z - p.pos.z;
            const d = Math.hypot(dx, dz);
            if (d < 0.30) {
              const nx = dx / (d || 1), nz = dz / (d || 1);
              q.vel.x += nx * sp * 0.55; q.vel.z += nz * sp * 0.55;
              q.vel.y += 0.02;
              q.tiltAxis.set(nz, 0, -nx).normalize();
              q.tiltVel += Math.min(5.0, sp * 0.85);
              q.spinY += (Math.random() - 0.5) * 4;
              p.vel.multiplyScalar(0.9);
            }
          }
        }
      }
      p.mesh.position.set(p.pos.x, p.pos.y + Math.sin(Math.min(p.tilt, TIP)) * 0.045, p.pos.z);
      p.mesh.quaternion.setFromAxisAngle(p.tiltAxis, Math.min(p.tilt, TIP));
      if (Math.abs(p.spinY) > 0.001) { p.mesh.rotateY(p.spinY * dt); p.spinY *= 1 - 2.2 * dt; }
      if (p.shadow) {
        p.shadow.visible = p.mesh.visible;
        const f = Math.min(1, p.tilt / 1.5);
        p.shadow.position.set(p.pos.x + Math.sin(p.tilt) * 0.14 * (p.tiltAxis.z || 0), 0.019, p.pos.z - Math.sin(p.tilt) * 0.14 * (p.tiltAxis.x || 0));
        p.shadow.scale.setScalar(1 + f * 0.9);
        p.shadow.material.opacity = 0.42 * (1 - f * 0.35);
      }
    }
  }

  // ---------------- camera
  function updateCamera(dt) {
    camT += dt;
    if (camState === 'aim') {
      const sway = idle ? Math.sin(camT * 0.45) * 0.04 : 0;
      tgtPos.set(aim.x * 0.30 + sway, 0.34, 1.34);
      tgtLook.set(aim.x * 0.55 - aim.angle * 4.0, 0.26, -9.5);
    } else if (camState === 'roll' && ballMesh) {
      const bp = ballMesh.position;
      tgtPos.set(bp.x * 0.40, 0.78 + Math.max(0, 0.9 - Math.abs(bp.z) * 0.036), bp.z + 2.95);
      tgtLook.set(bp.x * 0.9, 0.20, bp.z - 8.5);
    } else if (camState === 'impact') {
      tgtPos.set(0.58, 1.18, DECK_Z + 3.95);
      tgtLook.set(0, 0.20, DECK_Z + 0.85);
    } else if (camState === 'hero') {
      const a = camT * 0.16;
      tgtPos.set(Math.sin(a) * 3.0, 2.05 + Math.sin(camT * 0.3) * 0.06, 5.4 + Math.cos(a) * 0.8);
      tgtLook.set(0, 0.5, -17);
    } else if (camState === 'deck') {
      tgtPos.set(0.42, 1.14, DECK_Z + 4.10);
      tgtLook.set(0, 0.20, DECK_Z + 0.85);
    }
    const snap = camState === 'aim' ? 0.00005 : 0.0025;
    const k = 1 - Math.pow(snap, dt);
    camPos.lerp(tgtPos, k); camLook.lerp(tgtLook, k);
    camera.position.copy(camPos);
    if (camShake > 0) {
      camera.position.x += (Math.random() - 0.5) * camShake;
      camera.position.y += (Math.random() - 0.5) * camShake;
      camShake *= 1 - dt * 5;
    }
    camera.lookAt(camLook);
  }

  // ---------------- frame loop
  function frame(now) {
    const raw = Math.min(0.25, (now - lastT) / 1000); lastT = now;
    const dt = Math.min(0.05, raw || 0.016);
    if (anim) {
      if (slowMo > 0) slowMo = Math.max(0, slowMo - raw);
      const sim = raw * (slowMo > 0 ? 0.36 : 1);
      anim.t += sim;
      const steps = Math.max(2, Math.min(24, Math.round(sim / (1 / 120))));
      const h = sim / steps;
      for (let i = 0; i < steps; i++) {
        stepBall(anim.ball, h, anim.onHit);
        stepPins(h);
      }
      if (ballMesh) {
        ballMesh.position.copy(anim.ball.pos);
        ballMesh.quaternion.copy(anim.ball.rot);
        // trail
        const arr = trail.geometry.attributes.position.array;
        for (let i = arr.length - 3; i >= 3; i -= 3) { arr[i] = arr[i - 3]; arr[i + 1] = arr[i - 2]; arr[i + 2] = arr[i - 1]; }
        arr[0] = anim.ball.pos.x; arr[1] = Math.max(0.05, anim.ball.pos.y); arr[2] = anim.ball.pos.z;
        trail.geometry.attributes.position.needsUpdate = true;
      }
      if (rollGain && anim) {
        const sp = anim.ball.vel.length();
        rollGain.gain.value = sound.muted ? 0 : Math.min(0.22, sp * 0.022);
        if (rollFilter) rollFilter.frequency.value = 300 + sp * 90;
      }
      if (anim.ball.pos.z < -14 && camState === 'roll') { camState = 'impact'; anim.impactAt ??= anim.t; slowMo = 0.6; camShake = Math.max(camShake, 0.02); }
      if (anim.t > 5.2 || (!anim.ball.live && anim.t > 2.0)) finishAnim();
    }
    // torches flicker
    for (const f of flickerObjs) {
      const n = 0.82 + Math.sin(performance.now() * 0.006 + f.seed) * 0.1 + Math.random() * 0.09;
      f.light.intensity = f.base * n; f.mesh.scale.setScalar(0.9 + n * 0.15);
    }
    if (ballShadow && ballMesh) {
      const vis = ballMesh.visible && ballMesh.position.z > -18;
      ballShadow.visible = vis;
      if (vis) {
        const h = Math.max(0, ballMesh.position.y - BALL_R);
        ballShadow.position.set(ballMesh.position.x, 0.021, ballMesh.position.z);
        ballShadow.scale.setScalar(1 + h * 2.2);
        ballShadow.material.opacity = Math.max(0.12, 0.52 - h * 1.1);
      }
    }
    updateCamera(dt);
    renderer.render(scene, camera);
    // adaptive quality: drop shadows + resolution if the device struggles
    if (adaptive) {
      perfAcc += raw; perfN++;
      if (perfN > 45) {
        const avg = perfAcc / perfN;
        perfAcc = 0; perfN = 0;
        if (avg > 0.042) {
          renderer.setPixelRatio(Math.min(1, renderer.getPixelRatio() * 0.72));
          renderer.shadowMap.enabled = false; key.castShadow = false;
          api.resize();
          if (avg > 0.075) { adaptive = false; }
        } else if (avg < 0.022) adaptive = false;
      }
    }
    raf = requestAnimationFrame(frame);
  }

  function finishAnim() {
    const a = anim; if (!a) return;
    anim = null;
    camState = 'deck';
    if (trail) trail.visible = false;
    if (aimGuide) aimGuide.visible = false;
    rollSound(false);
    a.resolve({ knocked: knockedIds(a.startStanding), gutter: a.ball.gutter });
  }
  function knockedIds(startStanding) {
    const out = [];
    pinMeshes.forEach(p => {
      if (!p.mesh.visible) return;
      const moved = p.pos.distanceTo(p.home) > 0.06;
      if ((p.down || moved) && (!startStanding || startStanding.includes(p.id))) out.push(p.id);
    });
    return out;
  }

  // ---------------- public API
  const api = {
    renderer, scene, camera,
    setTheme(id) {
      if (!THEMES[id] || id === themeId && envGroup) { themeId = THEMES[id] ? id : themeId; if (!envGroup) { theme = THEMES[themeId]; buildEnv(); buildLane(); buildPins(); buildBall(); } return; }
      themeId = id; theme = THEMES[id];
      buildEnv(); buildLane(); buildPins(); buildBall();
      renderer.setClearColor(new THREE.Color(theme.sky[1]), 1);
    },
    get theme() { return themeId },
    setLane(n) { laneNo = n; if (signMesh) { signMesh.material.map.dispose(); signMesh.material.map = signTexture(themeId, laneNo); signMesh.material.needsUpdate = true; } },
    setBall(id) { ballId = BALLS[id] ? id : 'purple'; buildBall(); },
    setAim(a) {
      Object.assign(aim, a);
      if (!anim && ballMesh) {
        ballMesh.position.set(aim.x, BALL_R, 0.35);
        ballMesh.visible = true;
      }
      if (aimGuide) {
        aimGuide.position.set(aim.x, 0.025, 0.32);
        aimGuide.rotation.y = -aim.angle * 2.4;
        aimGuide.material.opacity = 0.35 + aim.power * 0.4;
      }
      if (aimArc) {
        aimArc.position.set(aim.x, 0.032, 0.35);
        aimArc.rotation.z = -aim.angle * 2.4;
        const span = 0.5 + aim.power * 1.9;
        aimArc.geometry.dispose();
        aimArc.geometry = new THREE.RingGeometry(0.20, 0.245, 32, 1, -span / 2 - Math.PI / 2, span);
        aimArc.material.color.set(aim.power > 0.82 ? 0xffa62b : theme.accent);
      }
      if (aimRing) { aimRing.position.set(aim.x, 0.03, 0.35); aimRing.rotation.z = -aim.angle * 2.4; }
    },
    setPower(p) { aim.power = THREE.MathUtils.clamp(p, 0, 1); },
    resetPins(standing) { resetPins(standing); },
    standing() { return standingIds(); },
    get knocked() { return knockedIds(); },
    camera(state) { camState = state; },
    hero() { camState = 'hero'; idle = true; ballMesh.visible = false; },
    idle() {
      camState = 'aim'; idle = true; slowMo = 0;
      if (aimGuide) aimGuide.visible = true;
      if (aimArc) aimArc.visible = true;
      if (aimRing) aimRing.visible = true;
      if (ballMesh) { ballMesh.visible = true; ballMesh.position.set(aim.x, BALL_R, 0.35); ballMesh.rotation.set(0, 0, 0); }
    },
    newFrame() {
      resetPins(null);
      if (aimGuide) aimGuide.visible = true;
      if (aimArc) aimArc.visible = true;
      if (aimRing) aimRing.visible = true;
      ballMesh.visible = true;
      ballMesh.position.set(aim.x, BALL_R, 0.35);
      ballMesh.rotation.set(0, 0, 0);
      trail.geometry.attributes.position.array.fill(0);
      trail.visible = false;
      camState = 'aim';
    },
    throw(params) {
      return new Promise(resolve => {
        const startStanding = standingIds();
        const ball = simulateThrow(params);
        // face the bowler: ball hidden until release sound
        ballMesh.visible = true;
        ballMesh.position.copy(ball.pos);
        camState = 'roll'; idle = false;
        trail.geometry.attributes.position.array.fill(0);
        trail.visible = true;
        if (aimGuide) aimGuide.visible = false;
        if (aimArc) aimArc.visible = false;
        if (aimRing) aimRing.visible = false;
        sfx('release');
        rollSound(true);
        const onHit = (p, power) => {
          sfx('hit');
          camShake = 0.035 * power;
          sparks(new THREE.Vector3(p.pos.x, 0.22, p.pos.z), 10 + (power * 10 | 0), new THREE.Color(theme.gold), power);
        };
        anim = { ball, t: 0, onHit, startStanding, resolve, impactAt: 0 };
      });
    },
    celebrate(kind) {
      if (kind === 'strike') {
        sfx('strike');
        sparks(new THREE.Vector3(0, 0.35, DECK_Z + 0.3), 90, new THREE.Color('#ffd24a'), 1.6);
        camShake = 0.06;
      } else if (kind === 'spare') {
        sfx('spare');
        sparks(new THREE.Vector3(0, 0.3, DECK_Z + 0.3), 45, new THREE.Color('#7dd3fc'), 1.1);
      } else sfx(kind);
    },
    setSound(s) { sound = Object.assign(sound, s); if (master) master.gain.value = sound.muted ? 0 : sound.vol; if (sound.muted) rollSound(false); },
    unlockAudio() { audio(); if (actx && actx.state === 'suspended') actx.resume(); },
    click() { sfx('click'); },
    setBowler(id) { bowlerId = id; },
    setQuality() { },
    _dbg() { return { scene, world, laneGroup, aimGuide, aimArc, aimRing, ballMesh, THREE, cam: () => ({ state: camState, pos: camera.position.toArray().map(v => +v.toFixed(2)), look: camLook.toArray().map(v => +v.toFixed(2)), slow: slowMo }) }; },
    resize(w, h) {
      const W = w || canvas.clientWidth || 390, H = h || canvas.clientHeight || 844;
      renderer.setSize(W, H, false);
      camera.aspect = W / H; camera.updateProjectionMatrix();
    },
    start() { if (!envGroup) { buildEnv(); buildLane(); buildPins(); buildBall(); } api.resize(); lastT = performance.now(); if (!raf) raf = requestAnimationFrame(frame); },
    stop() { if (raf) cancelAnimationFrame(raf); raf = 0; rollSound(false); },
    dispose() { api.stop(); disposeTree(world); renderer.dispose(); }
  };
  return api;
}
