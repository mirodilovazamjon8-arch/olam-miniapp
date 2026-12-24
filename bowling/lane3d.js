// Olam BOWLING — 3D club, lane, pins, ball, bowler and throw replay (Three.js r170).
// World: x = across lane, y = up, z = -server_z (foul line z=0, pins toward -z).
import * as THREE from '/pet/three.module.min.js';

const HEAD_Z = 18.288, LANE_W = 1.0541, GUT_W = 0.235, BALL_R = 0.1085, PIN_H = 0.381;
const PITCH = LANE_W + GUT_W * 2 + 0.17;
const LANE_LEN = 19.2;
export const BALLS = {
  black: ['#08080c', '#3b2f52', 'Classic Black'], purple: ['#4c1d95', '#c084fc', 'Neon Purple'],
  blue: ['#1e3a8a', '#60a5fa', 'Ocean Blue'], red: ['#7f1d1d', '#f87171', 'Ruby Red'], green: ['#064e3b', '#34d399', 'Emerald'],
  gold: ['#8a6a12', '#ffe08a', 'Golden Ball'], galaxy: ['#0b1030', '#a78bfa', 'Galaxy Ball'], diamond: ['#9aa7b8', '#ffffff', 'Diamond Ball'],
  fire: ['#7c1d06', '#fb923c', 'Fire Ball'], ice: ['#0e4a6e', '#bae6fd', 'Ice Ball']
};
const SKINS = { 'bowler-erkak-1': [0xd9a77f, 0x111111, 0x2a0f4d, 0], 'bowler-erkak-2': [0xcf9a74, 0x3b2a1e, 0x3b1478, 0],
  'bowler-erkak-3': [0xc68f69, 0x0d0d0d, 0xeeeeee, 0], 'bowler-ayol-1': [0xe0b28e, 0x15100c, 0x14101c, 1],
  'bowler-ayol-2': [0xe6bc9a, 0x4a3324, 0x3b1478, 1], 'bowler-ayol-3': [0xd8a684, 0x5a3a22, 0x16121f, 1] };

const canvasTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

const LANE_PAL = { // board colour from tone (≈190..220), grain colour, marking colour
  wood: [t => `rgb(${t},${Math.floor(t * 0.72)},${Math.floor(t * 0.45)})`, '#5a3414', '#3b1f78'],
  dark: [t => `rgb(${Math.floor(t * 0.66)},${Math.floor(t * 0.3)},${Math.floor(t * 0.2)})`, '#1a0804', '#e8b84a'],
  ice: [t => `rgb(${Math.floor(t * 0.86)},${Math.floor(t * 1.06)},${Math.min(255, Math.floor(t * 1.2))})`, '#ffffff', '#2b7fc4'],
  neon: [t => `rgb(${Math.floor(t * 0.16)},${Math.floor(t * 0.08)},${Math.floor(t * 0.3)})`, '#a855f7', '#f5c542']
};
function laneTexture(kind = 'wood') {
  const [board, grain, mark] = LANE_PAL[kind] || LANE_PAL.wood;
  return canvasTex(256, 2048, (g, W, H) => {
    const r = rng(7); const boards = 39, bw = W / boards;
    for (let i = 0; i < boards; i++) {
      const tone = 196 + Math.floor(r() * 22) - (i % 2) * 8;
      g.fillStyle = board(tone); g.fillRect(i * bw, 0, bw + 0.5, H);
      g.globalAlpha = kind === 'ice' ? 0.25 : 0.08; g.fillStyle = grain;
      for (let k = 0; k < 40; k++) g.fillRect(i * bw + r() * bw, r() * H, 0.6, 20 + r() * 80);
      g.globalAlpha = 1;
    }
    const pinDeckY = (LANE_LEN - HEAD_Z + 0.35) / LANE_LEN * H; // canvas top = far end
    g.fillStyle = 'rgba(255,240,220,.18)'; g.fillRect(0, 0, W, pinDeckY);
    const zy = d => (LANE_LEN - d) / LANE_LEN * H;
    g.fillStyle = '#2a1607'; g.fillRect(0, zy(0) - 3, W, 6); // foul line
    if (kind === 'neon') { g.fillStyle = '#c084fc'; g.fillRect(0, 0, 3, H); g.fillRect(W - 3, 0, 3, H); }
    g.fillStyle = mark;
    for (const b of [3, 5, 8, 11, 14]) for (const s of [-1, 1]) { const x = W / 2 + s * b * bw; g.beginPath(); g.arc(x, zy(2.13), 2.6, 0, 7); g.fill(); }
    const arrows = [5, 10, 15, 20, 25, 30, 35];
    arrows.forEach(b => { const x = (b - 0.5) * bw, d = 3.66 + Math.abs(20 - b) * 0.09; const y = zy(d);
      g.beginPath(); g.moveTo(x, y - 18); g.lineTo(x - 4, y + 6); g.lineTo(x + 4, y + 6); g.closePath(); g.fill(); });
    g.fillStyle = mark; g.globalAlpha = 0.5; for (const b of [10, 30]) g.fillRect((b - 0.5) * bw - 1, zy(12.2) - 10, 2, 20); g.globalAlpha = 1;
    // pin spots
    g.fillStyle = 'rgba(60,30,10,.45)';
    const dz = 0.3048 * Math.sqrt(3) / 2;
    for (let row = 0; row < 4; row++) for (let i = 0; i <= row; i++) { const x = W / 2 + (-row / 2 + i) * 0.3048 / LANE_W * W; g.beginPath(); g.arc(x, zy(HEAD_Z + row * dz), 3.2, 0, 7); g.fill(); }
  });
}
function approachTexture() {
  return canvasTex(256, 512, (g, W, H) => { const r = rng(3), bw = W / 39;
    for (let i = 0; i < 39; i++) { const t = 210 + Math.floor(r() * 18); g.fillStyle = `rgb(${t},${Math.floor(t * .78)},${Math.floor(t * .55)})`; g.fillRect(i * bw, 0, bw + .5, H); }
    g.fillStyle = '#3b1f78'; for (const y of [H * 0.12, H * 0.45, H * 0.8]) for (const b of [-15, -10, -5, 0, 5, 10, 15]) { g.beginPath(); g.arc(W / 2 + b * bw, y, 2.4, 0, 7); g.fill(); }
  });
}
function ballTexture(id) {
  const [base, swirl] = BALLS[id] || BALLS.purple;
  return canvasTex(512, 256, (g, W, H) => {
    g.fillStyle = base; g.fillRect(0, 0, W, H); const r = rng(id.length * 97 + 11);
    if (id === 'galaxy') { for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(255,255,255,${r() * 0.9})`; g.fillRect(r() * W, r() * H, 1.4, 1.4); } }
    g.globalAlpha = id === 'black' ? 0.35 : 0.55;
    for (let k = 0; k < 9; k++) { g.strokeStyle = swirl; g.lineWidth = 4 + r() * 14; g.beginPath();
      let y = r() * H; g.moveTo(0, y); for (let x = 0; x <= W; x += 16) { y += Math.sin(x * 0.02 + k) * 6 + (r() - 0.5) * 10; g.lineTo(x, y); } g.stroke(); }
    if (id === 'fire') { const gr = g.createLinearGradient(0, H, 0, 0); gr.addColorStop(0, '#fde047'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
    g.globalAlpha = 1;
    // finger holes + Olam logo
    g.fillStyle = '#050507';
    [[W * 0.25, H * 0.42, 9], [W * 0.235, H * 0.56, 9], [W * 0.29, H * 0.6, 11]].forEach(([x, y, rr]) => { g.beginPath(); g.ellipse(x, y, rr * 0.55, rr, 0, 0, 7); g.fill(); });
    g.fillStyle = '#f5c542'; g.font = 'bold 30px Arial'; g.textAlign = 'center'; g.fillText('Olam', W * 0.75, H * 0.55);
  });
}
function signTexture(lane) {
  return canvasTex(512, 128, (g, W, H) => {
    const gr = g.createLinearGradient(0, 0, W, 0); gr.addColorStop(0, '#12051f'); gr.addColorStop(.5, '#2a0d4f'); gr.addColorStop(1, '#12051f');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.strokeStyle = '#f5c542'; g.lineWidth = 4; g.strokeRect(6, 6, W - 12, H - 12);
    g.shadowColor = '#b46cff'; g.shadowBlur = 18; g.fillStyle = '#efe4ff'; g.font = 'bold 50px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('Olam BOWLING', W / 2 - 30, H / 2); g.shadowBlur = 0; g.fillStyle = '#f5c542'; g.font = 'bold 54px Arial'; g.fillText(String(lane), W - 50, H / 2);
  });
}

function pinGeometry() {
  const prof = [[0, 0], [0.026, 0], [0.032, 0.012], [0.046, 0.045], [0.057, 0.09], [0.0605, 0.12], [0.06, 0.145], [0.056, 0.175], [0.047, 0.21],
    [0.036, 0.24], [0.03, 0.247], [0.0275, 0.256], [0.025, 0.268], [0.0235, 0.278], [0.024, 0.29], [0.026, 0.305], [0.029, 0.322], [0.031, 0.34], [0.03, 0.358], [0.024, 0.373], [0.012, 0.38], [0, 0.381]];
  const geo = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 20);
  const pos = geo.attributes.position, col = [];
  for (let i = 0; i < pos.count; i++) { const y = pos.getY(i); const red = (y > 0.244 && y < 0.258) || (y > 0.266 && y < 0.28); col.push(...(red ? [0.75, 0.05, 0.08] : [0.97, 0.96, 0.94])); }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.computeVertexNormals();
  return geo;
}

function makeBowler() {
  const g = new THREE.Group();
  const skin = new THREE.MeshStandardMaterial({ color: 0xd9a77f, roughness: 0.7 });
  const shirt = new THREE.MeshStandardMaterial({ color: 0x2a0f4d, roughness: 0.6 });
  const trim = new THREE.MeshStandardMaterial({ color: 0xf5c542, roughness: 0.4, metalness: 0.5 });
  const pants = new THREE.MeshStandardMaterial({ color: 0x111018, roughness: 0.8 });
  const hair = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.9 });
  const shoe = new THREE.MeshStandardMaterial({ color: 0xf2f2f2, roughness: 0.5 });
  const hips = new THREE.Group(); hips.position.y = 0.92; g.add(hips);
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.42, 6, 12), shirt); torso.position.y = 0.33; hips.add(torso);
  const stripe = new THREE.Mesh(new THREE.TorusGeometry(0.172, 0.012, 6, 24), trim); stripe.rotation.x = Math.PI / 2; stripe.position.y = 0.42; hips.add(stripe);
  const neck = new THREE.Group(); neck.position.y = 0.7; hips.add(neck);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.115, 20, 16), skin); head.position.y = 0.1; head.scale.set(0.92, 1.05, 0.98); neck.add(head);
  const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.12, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), hair); hairCap.position.y = 0.12; neck.add(hairCap);
  const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.16, 4, 8), hair); tail.position.set(0, 0.06, 0.12); tail.rotation.x = 0.5; neck.add(tail);
  const mkArm = side => { const sh = new THREE.Group(); sh.position.set(side * 0.22, 0.58, 0); hips.add(sh);
    const up = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.26, 4, 8), shirt); up.position.y = -0.17; sh.add(up);
    const el = new THREE.Group(); el.position.y = -0.33; sh.add(el);
    const lo = new THREE.Mesh(new THREE.CapsuleGeometry(0.043, 0.24, 4, 8), skin); lo.position.y = -0.14; el.add(lo);
    const hand = new THREE.Group(); hand.position.y = -0.3; el.add(hand); return { sh, el, hand }; };
  const R = mkArm(1), L = mkArm(-1);
  const mkLeg = side => { const hp = new THREE.Group(); hp.position.set(side * 0.1, 0, 0); hips.add(hp);
    const th = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.36, 4, 8), pants); th.position.y = -0.23; hp.add(th);
    const kn = new THREE.Group(); kn.position.y = -0.46; hp.add(kn);
    const sh = new THREE.Mesh(new THREE.CapsuleGeometry(0.058, 0.34, 4, 8), pants); sh.position.y = -0.2; kn.add(sh);
    const ft = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.07, 0.24), shoe); ft.position.set(0, -0.42, -0.05); kn.add(ft); return { hp, kn }; };
  const LL = mkLeg(-1), RL = mkLeg(1);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return { g, hips, torso, neck, R, L, LL, RL, skin, shirt, hair, tail };
}

export function createClub(canvas, opts = {}) {
  let quality = opts.quality || 'high';
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: quality === 'high', powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x07040c); scene.fog = new THREE.Fog(0x07040c, 22, 46);
  const camera = new THREE.PerspectiveCamera(52, 1, 0.05, 80);
  // environment for glossy reflections
  const pm = new THREE.PMREMGenerator(renderer); const envScene = new THREE.Scene();
  const em = (c, i) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i) });
  envScene.add(new THREE.Mesh(new THREE.BoxGeometry(30, 12, 50), new THREE.MeshBasicMaterial({ color: 0x0a0612, side: THREE.BackSide })));
  [[0, 5.5, -10, 0xffffff, 3, 18, 0.4], [-8, 3, 0, 0xb46cff, 2.5, 0.3, 40], [8, 3, 0, 0xb46cff, 2.5, 0.3, 40], [0, 5.5, 8, 0xffd9a0, 2, 10, 2]].forEach(([x, y, z, c, i, w, d]) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.2, d), em(c, i)); m.position.set(x, y, z); envScene.add(m); });
  scene.environment = pm.fromScene(envScene, 0.02).texture;

  // lights
  scene.add(new THREE.HemisphereLight(0x9a7bd4, 0x1a0e24, 0.9));
  for (const z of [-5, -10]) { const l = new THREE.PointLight(0xffe6c4, 9, 9, 1.4); l.position.set(0, 3.3, z); scene.add(l); }
  const deckLight = new THREE.SpotLight(0xfff3e0, 60, 9, 0.55, 0.5, 1.2); deckLight.position.set(0, 3.2, -HEAD_Z + 1.2); deckLight.target.position.set(0, 0, -HEAD_Z - 0.4);
  scene.add(deckLight, deckLight.target);
  const approachLight = new THREE.PointLight(0xffe2b8, 14, 14, 1.6); approachLight.position.set(0, 3.0, 2.2); scene.add(approachLight);
  const neonA = new THREE.PointLight(0xa855f7, 10, 16, 1.6); neonA.position.set(-2.5, 2.4, -9); scene.add(neonA);
  const neonB = new THREE.PointLight(0xa855f7, 10, 16, 1.6); neonB.position.set(2.5, 2.4, -9); scene.add(neonB);

  // materials
  const laneTex = laneTexture(); laneTex.anisotropy = 4;
  const laneMat = new THREE.MeshStandardMaterial({ map: laneTex, roughness: 0.16, metalness: 0, envMapIntensity: 1.2 });
  const apprMat = new THREE.MeshStandardMaterial({ map: approachTexture(), roughness: 0.3, envMapIntensity: 0.8 });
  const gutterMat = new THREE.MeshStandardMaterial({ color: 0x1a1622, roughness: 0.35, metalness: 0.7, side: THREE.DoubleSide });
  const capMat = new THREE.MeshStandardMaterial({ color: 0x1b0c2e, roughness: 0.4, metalness: 0.3 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf5c542, roughness: 0.3, metalness: 0.9 });
  const neonMat = new THREE.MeshBasicMaterial({ color: 0xc084fc });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x0c0812, roughness: 0.9 });
  const leather = new THREE.MeshStandardMaterial({ color: 0x3b1470, roughness: 0.45, metalness: 0.1 });

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 70), new THREE.MeshStandardMaterial({ color: 0x120a1c, roughness: 0.55, metalness: 0.2 }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, -0.02, -5); floor.receiveShadow = true; scene.add(floor);
  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(60, 70), darkMat); ceiling.rotation.x = Math.PI / 2; ceiling.position.set(0, 4.2, -5); scene.add(ceiling);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(40, 5), darkMat); back.position.set(0, 2, -HEAD_Z - 2.4); scene.add(back);

  const lanes = [-2, -1, 0, 1, 2]; const laneSigns = [];
  const pinGeo = pinGeometry();
  const pinMat = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.15 });
  const decoPins = new THREE.InstancedMesh(pinGeo, pinMat, 40); let di = 0; const tmpM = new THREE.Matrix4();
  for (const L of lanes) {
    const cx = L * PITCH;
    const lane = new THREE.Mesh(new THREE.PlaneGeometry(LANE_W, LANE_LEN), laneMat); lane.rotation.x = -Math.PI / 2; lane.position.set(cx, 0, -LANE_LEN / 2); lane.receiveShadow = true; scene.add(lane);
    const appr = new THREE.Mesh(new THREE.PlaneGeometry(LANE_W + GUT_W * 2, 4.6), apprMat); appr.rotation.x = -Math.PI / 2; appr.position.set(cx, 0.001, 2.3); appr.receiveShadow = true; scene.add(appr);
    for (const s of [-1, 1]) {
      const gut = new THREE.Mesh(new THREE.CylinderGeometry(GUT_W / 2, GUT_W / 2, LANE_LEN, 14, 1, true, -Math.PI / 2, Math.PI), gutterMat);
      gut.rotation.x = Math.PI / 2;
      gut.position.set(cx + s * (LANE_W / 2 + GUT_W / 2), 0, -LANE_LEN / 2); gut.receiveShadow = true; scene.add(gut);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.08, LANE_LEN + 0.2), capMat); cap.position.set(cx + s * PITCH / 2, 0.04, -LANE_LEN / 2); scene.add(cap);
      const edge = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.012, LANE_LEN), goldMat); edge.position.set(cx + s * PITCH / 2, 0.085, -LANE_LEN / 2); scene.add(edge);
      const kick = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.55, 1.6), capMat); kick.position.set(cx + s * 0.82, 0.27, -HEAD_Z - 0.3); scene.add(kick);
    }
    // masking unit + sign + pit
    const mask = new THREE.Mesh(new THREE.BoxGeometry(PITCH, 0.62, 0.3), capMat); mask.position.set(cx, 1.05, -HEAD_Z - 0.6); scene.add(mask);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(PITCH * 0.92, PITCH * 0.92 / 4), new THREE.MeshBasicMaterial({ map: signTexture(7 + L) }));
    sign.position.set(cx, 1.05, -HEAD_Z - 0.44); scene.add(sign); laneSigns.push(sign);
    const strip = new THREE.Mesh(new THREE.BoxGeometry(PITCH, 0.025, 0.03), neonMat); strip.position.set(cx, 0.73, -HEAD_Z - 0.44); scene.add(strip);
    const pit = new THREE.Mesh(new THREE.PlaneGeometry(PITCH, 1.4), darkMat); pit.rotation.x = -Math.PI / 2; pit.position.set(cx, -0.08, -HEAD_Z - 1.6); scene.add(pit);
    if (L !== 0) { const dz = 0.3048 * Math.sqrt(3) / 2;
      for (let row = 0; row < 4; row++) for (let i = 0; i <= row; i++) { tmpM.makeTranslation(cx + (-row / 2 + i) * 0.3048, 0, -(HEAD_Z + row * dz)); decoPins.setMatrixAt(di++, tmpM); } }
    // score screen above approach
    if (L !== 0) { const sc = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.48), new THREE.MeshBasicMaterial({ map: fakeScore(L) })); sc.position.set(cx, 2.75, -2.2); sc.rotation.x = 0.18; scene.add(sc); }
    // ball return between lanes
    if (L < 2) { const br = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.5, 6, 12), capMat); br.rotation.x = Math.PI / 2; br.position.set(cx + PITCH / 2, 0.32, 1.6); scene.add(br);
      const hood = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.025, 6, 20, Math.PI), goldMat); hood.position.set(cx + PITCH / 2, 0.42, 1.25); scene.add(hood); }
  }
  decoPins.count = di; decoPins.castShadow = true; scene.add(decoPins);
  // ceiling neon lines along lanes
  for (const s of [-1, 1]) for (const k of [0.5, 1.5, 2.5]) { const n = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.03, 22), neonMat); n.position.set(s * PITCH * k, 4.15, -9); scene.add(n); }
  // our score screen (live)
  const scoreCanvas = document.createElement('canvas'); scoreCanvas.width = 1024; scoreCanvas.height = 320;
  const scoreTex = new THREE.CanvasTexture(scoreCanvas); scoreTex.colorSpace = THREE.SRGBColorSpace;
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.53), new THREE.MeshBasicMaterial({ map: scoreTex })); screen.position.set(0, 2.75, -2.2); screen.rotation.x = 0.18; scene.add(screen);
  const frameGold = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.59, 0.03), goldMat); frameGold.position.set(0, 2.75, -2.22); frameGold.rotation.x = 0.18; scene.add(frameGold);
  drawScore(null);
  // lounge / spectators / VIP behind the approach
  const lounge = new THREE.Group(); scene.add(lounge);
  for (let i = -3; i <= 3; i++) { const sofa = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.42, 0.6), leather); sofa.position.set(i * 1.65, 0.21, 6.2); lounge.add(sofa);
    const backr = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.5, 0.14), leather); backr.position.set(i * 1.65, 0.6, 6.48); lounge.add(backr);
    const tbl = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.04, 20), goldMat); tbl.position.set(i * 1.65, 0.45, 5.3); lounge.add(tbl);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 0.45, 8), goldMat); leg.position.set(i * 1.65, 0.22, 5.3); lounge.add(leg); }
  const rail = new THREE.Mesh(new THREE.BoxGeometry(12, 0.04, 0.04), goldMat); rail.position.set(0, 0.95, 4.75); lounge.add(rail);
  for (let i = -6; i <= 6; i += 1.5) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.95, 6), goldMat); p.position.set(i, 0.47, 4.75); lounge.add(p); }
  const vip = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.8), new THREE.MeshBasicMaterial({ map: canvasTex(512, 128, (g, W, H) => { g.fillStyle = '#12051f'; g.fillRect(0, 0, W, H); g.strokeStyle = '#f5c542'; g.lineWidth = 6; g.strokeRect(4, 4, W - 8, H - 8); g.fillStyle = '#f5c542'; g.font = 'bold 58px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('VIP LOUNGE', W / 2, H / 2); }) }));
  vip.position.set(0, 2.6, 7.6); vip.rotation.y = Math.PI; lounge.add(vip);
  const tour = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.7), new THREE.MeshBasicMaterial({ map: canvasTex(512, 140, (g, W, H) => { g.fillStyle = '#1d0838'; g.fillRect(0, 0, W, H); g.fillStyle = '#c084fc'; g.font = 'bold 46px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('🏆 TURNIR ARENASI', W / 2, H / 2); }) }));
  tour.position.set(-6.5, 2.4, -1); tour.rotation.y = Math.PI / 2; scene.add(tour);
  const lwall = new THREE.Mesh(new THREE.PlaneGeometry(40, 5), darkMat); lwall.position.set(-PITCH * 2.5 - 1.6, 2, -5); lwall.rotation.y = Math.PI / 2; scene.add(lwall);
  const rwall = lwall.clone(); rwall.position.x *= -1; rwall.rotation.y = -Math.PI / 2; scene.add(rwall);

  const clubObjs = scene.children.slice(); // everything of the club room (hidden while the arena is shown)
  // our pins + ball
  const pins = []; const dz = 0.3048 * Math.sqrt(3) / 2; const SPOTS = [];
  for (let row = 0; row < 4; row++) for (let i = 0; i <= row; i++) SPOTS.push([(-row / 2 + i) * 0.3048, HEAD_Z + row * dz]);
  for (let k = 0; k < 10; k++) { const holder = new THREE.Group(); const m = new THREE.Mesh(pinGeo, pinMat); m.castShadow = true; holder.add(m); scene.add(holder); pins.push({ holder, mesh: m, up: true, tilt: 0, dir: 0, spin: 0 }); }
  let ballId = 'purple';
  const ballMat = new THREE.MeshPhysicalMaterial({ map: ballTexture(ballId), roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.3 });
  const ball = new THREE.Mesh(new THREE.SphereGeometry(BALL_R, 40, 28), ballMat); ball.castShadow = true; scene.add(ball);
  const aimGeo = new THREE.BufferGeometry(); aimGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(64 * 3), 3)); aimGeo.setDrawRange(0, 0);
  const aimLine = new THREE.Line(aimGeo, new THREE.LineDashedMaterial({ color: 0xf5c542, dashSize: 0.25, gapSize: 0.18, transparent: true, opacity: 0.85 }));
  scene.add(aimLine);
  const bowler = makeBowler(); scene.add(bowler.g); bowler.g.position.set(0.1, 0, 1.6);

  // ================= ARENA: themed in-game scene (portrait, telephoto camera behind the ball) =================
  const clubEnv = scene.environment, clubBg = scene.background, clubFog = scene.fog;
  const THEMES = {
    desert: { img: './arena/desert.webp', open: 0.145, floor: 0.927, ground: ['#e3ab70', '#c98a52'], bank: 0xd8955e, trim: 0x8a4b2a, gutter: 0x27b0b5, kick: 0x8a4b2a, lane: 'wood', sun: 0xfff0d0, hemi: [0xe0f0ff, 0xd09a6a], trail: 0x5ee7ff, props: 'desert' },
    snow: { img: './arena/snow.webp', open: 0.196, floor: 0.966, ground: ['#f6faff', '#dbe9f7'], bank: 0xeef6ff, trim: 0xb0263a, gutter: 0x4aa3dc, kick: 0xa3202a, lane: 'ice', sun: 0xf3f8ff, hemi: [0xe8f4ff, 0xbcd6ef], trail: 0xffffff, props: 'snow' },
    steam: { img: './arena/steam.webp', open: 0.182, floor: 0.9375, ground: ['#8f7b6a', '#6c5c50'], bank: 0x1d5b45, trim: 0xd4a640, gutter: 0x34343f, kick: 0x1d5b45, lane: 'dark', sun: 0xffe2b0, hemi: [0xfff0d8, 0x6b4a30], trail: 0xffc861, props: 'steam' },
    neon: { img: './arena/neon.webp', open: 0.135, floor: 0.90, ground: ['#1d1238', '#110a24'], bank: 0x2a1458, trim: 0xc084fc, gutter: 0x4c1d95, kick: 0x2a1458, lane: 'neon', sun: 0xd8c4ff, hemi: [0xb79cff, 0x2a1050], trail: 0xd08cff, props: 'neon' }
  };
  const arena = new THREE.Group(); arena.visible = false; scene.add(arena);
  const arenaDyn = new THREE.Group(); arena.add(arenaDyn);
  let arenaTheme = null, arenaId = '', arenaBg = new THREE.Color(0x8fb8e0), arenaEnv = null, arenaOn = false, arenaFx = null;
  const aLaneMat = new THREE.MeshStandardMaterial({ roughness: 0.14, metalness: 0, envMapIntensity: 1.1 });
  const aApprMat = new THREE.MeshStandardMaterial({ roughness: 0.3 });
  const aGutMat = new THREE.MeshStandardMaterial({ roughness: 0.22, metalness: 0.75, side: THREE.DoubleSide });
  const aBankMat = new THREE.MeshStandardMaterial({ roughness: 0.75 });
  const aTrimMat = new THREE.MeshStandardMaterial({ roughness: 0.35, metalness: 0.6 });
  const aKickMat = new THREE.MeshStandardMaterial({ roughness: 0.5, metalness: 0.2 });
  const aGroundMat = new THREE.MeshStandardMaterial({ roughness: 0.95 });
  {
    const lane = new THREE.Mesh(new THREE.PlaneGeometry(LANE_W, LANE_LEN), aLaneMat); lane.rotation.x = -Math.PI / 2; lane.position.set(0, 0, -LANE_LEN / 2); lane.receiveShadow = true; arena.add(lane);
    const appr = new THREE.Mesh(new THREE.PlaneGeometry(LANE_W, 4), aApprMat); appr.rotation.x = -Math.PI / 2; appr.position.set(0, 0.001, 2); appr.receiveShadow = true; arena.add(appr);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), aGroundMat); ground.rotation.x = -Math.PI / 2; ground.position.set(0, -0.004, -10); ground.receiveShadow = true; arena.add(ground);
    const len = LANE_LEN + 4, zc = (4 - LANE_LEN) / 2;
    for (const s of [-1, 1]) {
      const gut = new THREE.Mesh(new THREE.CylinderGeometry(GUT_W / 2, GUT_W / 2, len, 16, 1, true, -Math.PI / 2, Math.PI), aGutMat);
      gut.rotation.x = Math.PI / 2; gut.position.set(s * (LANE_W / 2 + GUT_W / 2), 0, zc); gut.receiveShadow = true; arena.add(gut);
      const bank = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.17, len), aBankMat); bank.position.set(s * (LANE_W / 2 + GUT_W + 0.25), 0.085, zc); bank.receiveShadow = true; bank.castShadow = true; arena.add(bank);
      const trim = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.03, len), aTrimMat); trim.position.set(s * (LANE_W / 2 + GUT_W + 0.025), 0.18, zc); arena.add(trim);
      const kick = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.62, 1.9), aKickMat); kick.position.set(s * 0.84, 0.31, -HEAD_Z - 0.35); arena.add(kick);
    }
    const pit = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.6), new THREE.MeshBasicMaterial({ color: 0x0b0710 })); pit.rotation.x = -Math.PI / 2; pit.position.set(0, -0.002, -HEAD_Z - 1.75); arena.add(pit);
  }
  const aHemi = new THREE.HemisphereLight(0xffffff, 0x886644, 1.5); arena.add(aHemi);
  const aSun = new THREE.DirectionalLight(0xffffff, 2.2); aSun.position.set(3, 9, 4); aSun.target.position.set(0, 0, -9); arena.add(aSun, aSun.target);
  aSun.shadow.camera.left = -3; aSun.shadow.camera.right = 3; aSun.shadow.camera.top = 12; aSun.shadow.camera.bottom = -12; aSun.shadow.camera.far = 40; aSun.shadow.mapSize.set(1024, 2048);
  const aDeck = new THREE.SpotLight(0xffffff, 40, 8, 0.6, 0.6, 1.2); aDeck.position.set(0, 3, -HEAD_Z + 1.5); aDeck.target.position.set(0, 0, -HEAD_Z - 0.4); arena.add(aDeck, aDeck.target);
  // green aim ribbon
  const RIB_N = 48; const ribGeo = new THREE.BufferGeometry();
  ribGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(RIB_N * 2 * 3), 3));
  { const idx = []; for (let i = 0; i < RIB_N - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } ribGeo.setIndex(idx); }
  const ribbon = new THREE.Mesh(ribGeo, new THREE.MeshBasicMaterial({ color: 0x3dff6e, transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
  ribbon.frustumCulled = false; ribbon.visible = false; ribbon.renderOrder = 2; scene.add(ribbon);
  // glowing trail behind the rolling ball
  const glowTex = canvasTex(64, 64, (g, W) => { const gr = g.createRadialGradient(W / 2, W / 2, 0, W / 2, W / 2, W / 2); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, W); });
  const trail = []; const trailHist = [];
  for (let i = 0; i < 16; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0x5ee7ff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); sp.visible = false; scene.add(sp); trail.push(sp); }
  const tLoader = new THREE.TextureLoader();
  const groundTex = (c1, c2) => { const t = canvasTex(256, 256, (g, W, H) => { const r = rng(5); g.fillStyle = c1; g.fillRect(0, 0, W, H); for (let i = 0; i < 1400; i++) { g.globalAlpha = 0.12 + r() * 0.25; g.fillStyle = r() < 0.5 ? c2 : '#ffffff'; const s = 1 + r() * 4; g.fillRect(r() * W, r() * H, s, s); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(30, 30); return t; };
  function mkProps(th) {
    const G = new THREE.Group(); const R = rng(th.props.length * 13 + 3);
    const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7, ...o });
    const spots = []; for (let i = 0; i < 9; i++) for (const s of [-1, 1]) spots.push([s * (1.5 + R() * 1.6), -2 - i * 1.9 - R()]);
    if (th.props === 'desert') {
      const cm = std(0x3f9a45), rm = std(0xbf5f34);
      spots.forEach(([x, z], i) => { if (i % 3 === 0) { const r = new THREE.Mesh(new THREE.DodecahedronGeometry(0.35 + R() * 0.5, 0), rm); r.scale.y = 0.6; r.position.set(x, 0.15, z); r.castShadow = true; G.add(r); return; }
        const c = new THREE.Group(); const h = 0.9 + R() * 0.9; const tr = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, h, 4, 8), cm); tr.position.y = h / 2 + 0.09; c.add(tr);
        for (const s of [-1, 1]) if (R() < 0.8) { const a = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.32, 4, 8), cm); a.position.set(s * 0.17, h * (0.45 + R() * 0.25) + 0.12, 0); c.add(a); const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.14, 4, 8), cm); b.rotation.z = Math.PI / 2; b.position.set(s * 0.1, a.position.y - 0.16, 0); c.add(b); }
        c.position.set(x, 0, z); c.traverse(o => { if (o.isMesh) o.castShadow = true; }); G.add(c); });
    } else if (th.props === 'snow') {
      const pm2 = std(0x2f6b4a), sm = std(0xffffff, { roughness: 0.9 });
      spots.forEach(([x, z], i) => { if (i % 2) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.6 + R() * 0.5, 14, 10), sm); m.scale.y = 0.35; m.position.set(x, 0, z); G.add(m); return; }
        const t = new THREE.Group(); for (let k = 0; k < 3; k++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.55 - k * 0.14, 0.7, 10), k % 2 ? sm : pm2); c.position.y = 0.45 + k * 0.42; t.add(c); }
        const cap = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.3, 10), sm); cap.position.y = 1.5; t.add(cap); t.position.set(x, 0, z); t.scale.setScalar(0.9 + R() * 0.7); t.traverse(o => { if (o.isMesh) o.castShadow = true; }); G.add(t); });
    } else if (th.props === 'steam') {
      const brass = std(0xd4a640, { metalness: 0.9, roughness: 0.3 }), glow = new THREE.MeshBasicMaterial({ color: 0xffd27a });
      for (let i = 0; i < 7; i++) for (const s of [-1, 1]) { const z = -1.5 - i * 2.6; const p = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.045, 1.5, 8), brass); p.position.set(s * 1.45, 0.75, z); G.add(p);
        const l = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 8), glow); l.position.set(s * 1.45, 1.55, z); G.add(l); }
      for (const s of [-1, 1]) { const rail = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, LANE_LEN + 2), brass); rail.position.set(s * 1.25, 0.62, -LANE_LEN / 2 + 1); G.add(rail);
        for (let i = 0; i < 12; i++) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.45, 6), brass); p.position.set(s * 1.25, 0.4, -i * 1.7); G.add(p); } }
    } else if (th.props === 'neon') {
      const n1 = new THREE.MeshBasicMaterial({ color: 0xc084fc, toneMapped: false }), n2 = new THREE.MeshBasicMaterial({ color: 0xf5c542, toneMapped: false });
      for (const s of [-1, 1]) { const st = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.02, LANE_LEN + 4), n1); st.position.set(s * (LANE_W / 2 + GUT_W + 0.5), 0.175, (4 - LANE_LEN) / 2); G.add(st);
        for (let i = 0; i < 8; i++) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.2, 0.06), i % 2 ? n2 : n1); p.position.set(s * 1.5, 0.6, -1 - i * 2.4); G.add(p); } }
    }
    return G;
  }
  function mkParticles(kind) {
    if (kind !== 'snow' && kind !== 'neon') return null;
    const n = 420, pos = new Float32Array(n * 3); const R = rng(9);
    for (let i = 0; i < n; i++) { pos[i * 3] = (R() - 0.5) * 8; pos[i * 3 + 1] = R() * 7; pos[i * 3 + 2] = 3 - R() * 26; }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ map: glowTex, color: kind === 'snow' ? 0xffffff : 0xd8b4fe, size: kind === 'snow' ? 0.07 : 0.05, transparent: true, depthWrite: false, opacity: 0.9 }));
    pts.frustumCulled = false; pts.userData.dir = kind === 'snow' ? -0.6 : 0.25; return pts;
  }
  function setArena(id) {
    const th = THEMES[id] || THEMES.desert; if (arenaId === id) return; arenaId = id; arenaTheme = th;
    while (arenaDyn.children.length) { const o = arenaDyn.children.pop(); o.traverse(x => { x.geometry?.dispose?.(); }); }
    const lt = laneTexture(th.lane); lt.anisotropy = 4; aLaneMat.map?.dispose(); aLaneMat.map = lt; aLaneMat.needsUpdate = true;
    aApprMat.map?.dispose(); aApprMat.map = laneTexture(th.lane); aApprMat.map.repeat.set(1, 0.2); aApprMat.needsUpdate = true;
    aLaneMat.emissive = new THREE.Color(th.lane === 'neon' ? 0x1a0838 : 0x000000);
    aGutMat.color.setHex(th.gutter); aBankMat.color.setHex(th.bank); aTrimMat.color.setHex(th.trim); aKickMat.color.setHex(th.kick);
    aGroundMat.map?.dispose(); aGroundMat.map = groundTex(th.ground[0], th.ground[1]); aGroundMat.needsUpdate = true;
    aHemi.color.setHex(th.hemi[0]); aHemi.groundColor.setHex(th.hemi[1]); aSun.color.setHex(th.sun);
    aHemi.intensity = th.props === 'neon' ? 0.9 : 1.5; aSun.intensity = th.props === 'neon' ? 0.6 : 2.2;
    trail.forEach(t => t.material.color.setHex(th.trail));
    arenaDyn.add(mkProps(th)); arenaFx = mkParticles(th.props); if (arenaFx) arenaDyn.add(arenaFx);
    // reflections that match the sky of this theme
    const es = new THREE.Scene(); const skyC = new THREE.Color(th.hemi[0]), gC = new THREE.Color(th.ground[1]);
    es.add(new THREE.Mesh(new THREE.BoxGeometry(40, 20, 40), new THREE.MeshBasicMaterial({ color: gC.clone().multiplyScalar(0.6), side: THREE.BackSide })));
    const top = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshBasicMaterial({ color: skyC.clone().multiplyScalar(1.6), side: THREE.DoubleSide })); top.rotation.x = Math.PI / 2; top.position.y = 9; es.add(top);
    arenaEnv?.dispose(); arenaEnv = pm.fromScene(es, 0.02).texture; if (arenaOn) scene.environment = arenaEnv;
    arenaBg = new THREE.Color(th.hemi[0]); if (arenaOn) scene.background = arenaBg;
    tLoader.load(th.img, tex => {
      if (arenaTheme !== th) { tex.dispose(); return; }
      tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = THREE.MirroredRepeatWrapping; tex.anisotropy = 4;
      const iw = tex.image.width, ih = tex.image.height, W = 2.15 / th.open, H = W * ih / iw;
      const geo = new THREE.PlaneGeometry(W * 3, H); const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * 3 - 1);
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, fog: false, toneMapped: false }));
      m.position.set(0, H / 2 - (1 - th.floor) * H, -(HEAD_Z + 2.05)); arenaDyn.add(m);
      try { // sky colour above the picture = average of its top row
        const c = document.createElement('canvas'); c.width = 32; c.height = 4; const g = c.getContext('2d'); g.drawImage(tex.image, 0, 0, 32, 4);
        const d = g.getImageData(8, 0, 16, 1).data; let rr = 0, gg = 0, bb = 0; for (let i = 0; i < d.length; i += 4) { rr += d[i]; gg += d[i + 1]; bb += d[i + 2]; }
        const n = d.length / 4; arenaBg = new THREE.Color().setRGB(rr / n / 255, gg / n / 255, bb / n / 255, THREE.SRGBColorSpace); if (arenaOn) scene.background = arenaBg;
      } catch {}
    });
  }
  function setArenaOn(on) {
    if (arenaOn === on) return; arenaOn = on;
    clubObjs.forEach(o => { o.visible = !on; });
    arena.visible = on; bowler.g.visible = !on;
    scene.background = on ? arenaBg : clubBg; scene.fog = on ? null : clubFog; scene.environment = on ? (arenaEnv || clubEnv) : clubEnv;
    renderer.toneMappingExposure = on ? 1.0 : 1.05;
    if (!on) { ribbon.visible = false; trail.forEach(t => { t.visible = false; }); }
    applyQuality();
  }
  function updateRibbon() {
    if (!arenaOn || mode !== 'aim' || !aim.show) { ribbon.visible = false; return; }
    const sp = 5.8 + (aim.power ?? 0.6) * 3.7; let x = aim.x, z = 0.15, a = aim.aim * Math.PI / 180, vx = Math.sin(a) * sp, vz = Math.cos(a) * sp;
    const pa = ribGeo.attributes.position; const w = 0.022; let n = 0, px = x, pz = z;
    const put = (xx, zz, dx, dz) => { const L = Math.hypot(dx, dz) || 1, nx = -dz / L * w, nz = dx / L * w; pa.setXYZ(n * 2, xx + nx, 0.008, -(zz + nz)); pa.setXYZ(n * 2 + 1, xx - nx, 0.008, -(zz - nz)); n++; };
    for (let i = 0; i < 400 && n < RIB_N; i++) { const hook = z < 10 ? 0 : Math.min(1, (z - 10) / 3); vx += aim.spin * hook * 0.85 * 0.04; x += vx * 0.04; z += vz * 0.04;
      x = Math.max(-0.5, Math.min(0.5, x)); if (z > HEAD_Z - 0.2) break; if (i % 3 === 0 || z > HEAD_Z - 0.35) { put(x, z, x - px, z - pz); px = x; pz = z; } }
    for (let k = n; k < RIB_N; k++) { pa.setXYZ(k * 2, px, 0.008, -pz); pa.setXYZ(k * 2 + 1, px, 0.008, -pz); }
    pa.needsUpdate = true; ribbon.visible = n > 1;
    ribbon.material.opacity = aim.mine ? 0.9 : 0.45;
  }
  function updateTrail(dt) {
    const on = arenaOn && mode === 'throw' && anim && anim.phase === 'roll' && ball.visible;
    if (!on) { if (trailHist.length) trailHist.length = 0; trail.forEach(t => { t.visible = false; }); return; }
    trailHist.unshift(ball.position.clone()); if (trailHist.length > 48) trailHist.pop();
    trail.forEach((t, i) => { const p = trailHist[i * 3]; if (!p) { t.visible = false; return; } t.visible = true; t.position.copy(p); t.position.y = BALL_R * 0.9;
      const k = 1 - i / trail.length; t.scale.setScalar(BALL_R * (3.4 * k + 0.6)); t.material.opacity = 0.55 * k; });
  }
  function updateFx(dt) {
    if (!arenaOn || !arenaFx) return; const p = arenaFx.geometry.attributes.position, d = arenaFx.userData.dir, t = performance.now() / 1000;
    for (let i = 0; i < p.count; i++) { let y = p.getY(i) + d * dt * (0.6 + (i % 7) * 0.1); if (y < 0) y += 7; if (y > 7) y -= 7; p.setY(i, y); p.setX(i, p.getX(i) + Math.sin(t + i) * dt * 0.08); }
    p.needsUpdate = true;
  }
  const projV = new THREE.Vector3();
  function ballScreen() {
    const r = canvas.getBoundingClientRect(); projV.copy(ball.position).project(camera);
    const x = r.left + (projV.x + 1) / 2 * r.width, y = r.top + (1 - projV.y) / 2 * r.height;
    projV.copy(ball.position); projV.y += BALL_R; projV.project(camera); const y2 = r.top + (1 - projV.y) / 2 * r.height;
    return { x, y, r: Math.abs(y - y2), on: arenaOn && ball.visible };
  }

  // state
  let mode = 'hero', aim = { x: 0, aim: 0, spin: 0, mine: false }, anim = null, onDone = null, stopped = false, last = performance.now(), t0 = performance.now();
  let lastErr = '', snapCam = false, fpsAvg = 60, reaction = null, camPos = new THREE.Vector3(6, 3, 7), camLook = new THREE.Vector3(0, 0.6, -8);
  const tmpV = new THREE.Vector3(), tmpL = new THREE.Vector3(), q = new THREE.Quaternion(), axis = new THREE.Vector3();

  function setStanding(list) {
    const up = new Map((list || SPOTS.map((s, i) => [i, s[0], s[1]])).map(p => [p[0], p]));
    pins.forEach((p, i) => { const s = up.get(i); p.holder.visible = !!s; p.up = true; p.tilt = 0; p.mesh.material.opacity = 1;
      if (s) { p.holder.position.set(s[1], 0, -s[2]); p.holder.rotation.set(0, 0, 0); } });
  }
  setStanding(null);
  function placeBallAtRelease() { ball.position.set(aim.x, BALL_R, arenaOn ? -0.05 : 0.15); ball.visible = true; }
  function updateAimLine() {
    if (mode !== 'aim' || !aim.show || arenaOn) { aimLine.visible = false; return; }
    const pts = []; const sp = 5.8 + (aim.power ?? 0.6) * 3.7; let x = aim.x, z = 0, a = aim.aim * Math.PI / 180, vx = Math.sin(a) * sp, vz = Math.cos(a) * sp;
    for (let i = 0; i < 60; i++) { const hook = z < 10 ? 0 : Math.min(1, (z - 10) / 3); vx += aim.spin * hook * 0.85 * 0.04; x += vx * 0.04; z += vz * 0.04; if (z > HEAD_Z) break; if (i % 2 === 0) pts.push(new THREE.Vector3(Math.max(-0.6, Math.min(0.6, x)), 0.012, -z)); }
    const pa = aimGeo.attributes.position; const n = Math.min(64, pts.length);
    for (let i = 0; i < n; i++) pa.setXYZ(i, pts[i].x, pts[i].y, pts[i].z);
    pa.needsUpdate = true; aimGeo.setDrawRange(0, n); aimGeo.computeBoundingSphere(); aimLine.computeLineDistances(); aimLine.visible = n > 1;
  }
  function setBowlerLook(av) { const s = SKINS[av] || SKINS['bowler-erkak-1']; bowler.skin.color.setHex(s[0]); bowler.hair.color.setHex(s[1]); bowler.shirt.color.setHex(s[2]); bowler.tail.visible = !!s[3]; }
  function pose(name, k) {
    const b = bowler; const R = b.R, L = b.L;
    R.sh.rotation.set(0, 0, 0); R.el.rotation.set(0, 0, 0); L.sh.rotation.set(0, 0, 0); L.el.rotation.set(0, 0, 0);
    b.LL.hp.rotation.set(0, 0, 0); b.LL.kn.rotation.set(0, 0, 0); b.RL.hp.rotation.set(0, 0, 0); b.RL.kn.rotation.set(0, 0, 0); b.hips.rotation.set(0, 0, 0); b.hips.position.y = 0.92; b.neck.rotation.set(0, 0, 0);
    const now = performance.now() / 1000;
    if (name === 'idle') { R.sh.rotation.x = 0.35; R.el.rotation.x = 1.35; L.sh.rotation.x = 0.35; L.el.rotation.x = 1.25; L.sh.rotation.z = -0.35; R.sh.rotation.z = 0.12; b.hips.rotation.z = Math.sin(now * 1.3) * 0.015; }
    else if (name === 'approach') { // k: 0..1 swing + steps, release at ~0.8
      const step = Math.sin(k * Math.PI * 3); b.LL.hp.rotation.x = step * 0.45; b.RL.hp.rotation.x = -step * 0.45; b.LL.kn.rotation.x = Math.max(0, -step) * 0.6; b.RL.kn.rotation.x = Math.max(0, step) * 0.6;
      const swing = k < 0.45 ? -0.9 + (k / 0.45) * 2.3 : 1.4 - ((k - 0.45) / 0.55) * 2.6; R.sh.rotation.x = -swing; R.el.rotation.x = -0.15;
      L.sh.rotation.z = 0.9; b.hips.rotation.x = -k * 0.35; b.hips.position.y = 0.92 - k * 0.12; if (k > 0.75) { b.LL.hp.rotation.x = -0.9; b.LL.kn.rotation.x = 0.9; b.RL.hp.rotation.x = 0.7; } }
    else if (name === 'strike' || name === 'win') { R.sh.rotation.z = 2.7; L.sh.rotation.z = -2.7; b.hips.position.y = 0.92 + Math.abs(Math.sin(now * 8)) * 0.12; }
    else if (name === 'spare') { R.sh.rotation.x = 2.4; R.el.rotation.x = 1.2 + Math.sin(now * 10) * 0.3; }
    else if (name === 'sad' || name === 'lose') { b.neck.rotation.x = -0.45; b.neck.rotation.y = Math.sin(now * 5) * 0.35; R.sh.rotation.x = 0.15; L.sh.rotation.x = 0.15; b.hips.rotation.x = -0.1; }
    // hand-held ball
    if (name === 'idle' || (name === 'approach' && k < 0.8)) { R.hand.updateWorldMatrix(true, false); R.hand.getWorldPosition(ball.position); ball.position.y -= 0.06; }
  }

  function resize() {
    const w = canvas.clientWidth || 360, h = canvas.clientHeight || 640;
    const pr = Math.min(window.devicePixelRatio || 1, quality === 'high' ? 1.75 : 1);
    renderer.setPixelRatio(pr); renderer.setSize(w, h, false); camera.aspect = w / h;
    camera.fov = arenaOn ? 2 * Math.atan(Math.tan(7.6 * Math.PI / 180) / Math.min(camera.aspect, 0.75)) * 180 / Math.PI : (w / h < 0.8 ? 62 : 50); camera.updateProjectionMatrix();
  }
  function applyQuality() { renderer.shadowMap.enabled = quality === 'high'; deckLight.castShadow = quality === 'high' && !arenaOn; aSun.castShadow = quality === 'high' && arenaOn; deckLight.shadow.mapSize.set(1024, 1024); neonA.visible = neonB.visible = quality === 'high'; resize(); }
  applyQuality();

  function drawScore(game) {
    const g = scoreCanvas.getContext('2d'), W = 1024, H = 320;
    g.fillStyle = '#0c0418'; g.fillRect(0, 0, W, H); g.strokeStyle = '#7c3aed'; g.lineWidth = 6; g.strokeRect(3, 3, W - 6, H - 6);
    g.font = 'bold 34px Arial'; g.textBaseline = 'middle';
    if (!game) { g.fillStyle = '#f5c542'; g.textAlign = 'center'; g.font = 'bold 64px Arial'; g.fillText('Olam BOWLING', W / 2, H / 2); scoreTex.needsUpdate = true; return; }
    const ps = game.players.slice(0, 6), rowH = (H - 20) / Math.max(2, ps.length);
    ps.forEach((p, i) => { const y = 10 + rowH * i + rowH / 2; const cur = p.id === game.turn;
      if (cur) { g.fillStyle = 'rgba(168,85,247,.35)'; g.fillRect(8, 10 + rowH * i, W - 16, rowH); }
      g.textAlign = 'left'; g.fillStyle = p.team === 'B' ? '#93c5fd' : '#efe4ff'; g.font = `bold ${Math.min(34, rowH * 0.5)}px Arial`; g.fillText(p.name.slice(0, 10), 18, y);
      const fw = (W - 330) / game.frames;
      p.frames.forEach((f, k) => { const x = 230 + k * fw; g.strokeStyle = 'rgba(255,255,255,.15)'; g.lineWidth = 2; g.strokeRect(x, 10 + rowH * i + 4, fw - 4, rowH - 8);
        g.textAlign = 'center'; g.fillStyle = '#ffffff'; g.font = `bold ${Math.min(24, rowH * 0.34)}px Arial`; g.fillText(f.m.join(' '), x + fw / 2 - 2, y - rowH * 0.15);
        if (f.s != null) { g.fillStyle = '#f5c542'; g.fillText(String(f.s), x + fw / 2 - 2, y + rowH * 0.22); } });
      g.textAlign = 'right'; g.fillStyle = '#f5c542'; g.font = `bold ${Math.min(44, rowH * 0.6)}px Arial`; g.fillText(String(p.total), W - 18, y); });
    scoreTex.needsUpdate = true;
  }
  function fakeScore(L) { return canvasTex(512, 160, (g, W, H) => { g.fillStyle = '#0c0418'; g.fillRect(0, 0, W, H); g.strokeStyle = '#5b21b6'; g.lineWidth = 5; g.strokeRect(3, 3, W - 6, H - 6);
    g.fillStyle = '#c4b5fd'; g.font = 'bold 30px Arial'; g.fillText('LANE ' + (7 + L), 18, 42); g.fillStyle = '#f5c542'; g.font = 'bold 54px Arial'; g.textAlign = 'right'; g.fillText(String(90 + Math.abs(L) * 37), W - 20, 110);
    g.textAlign = 'left'; g.fillStyle = '#fff'; g.font = '26px Arial'; g.fillText('X  9/  8-  X  7/', 18, 112); }); }

  // ---------- throw replay
  function playThrow(msg, done, look, speed = 1) {
    const a = msg.anim; setStanding(msg.standing_before); if (look) setBowlerLook(look);
    const startX = a.ball.length ? a.ball[0][0] : 0;
    bowler.g.position.set(startX + 0.12, 0, 1.75);
    anim = { a, msg, t: 0, phase: speed > 1.5 || arenaOn ? 'roll' : 'approach', fallen: new Set(), rollAngle: 0, reacted: false, speed, w0: performance.now(), sim: 0 };
    onDone = done; mode = 'throw'; aimLine.visible = false;
  }
  function pinStateAt(p, f) { // interpolate track
    const tr = p.track; let a = tr[0], b = tr[0];
    for (let k = 0; k < tr.length; k++) { if (tr[k][0] <= f) { a = tr[k]; b = tr[k + 1] || tr[k]; } else break; }
    const span = Math.max(1, b[0] - a[0]); const u = Math.min(1, Math.max(0, (f - a[0]) / span));
    return [a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
  }
  function stepThrow(dt) {
    const A = anim; dt *= A.speed;
    const lag = (performance.now() - A.w0) / 1000 * A.speed - A.sim; // slow device: catch up with wall clock
    if (lag > 0.25) dt += Math.min(0.5, lag - 0.25);
    A.sim += dt; A.t += dt;
    if (A.phase === 'approach') {
      const k = Math.min(1, A.t / 1.0); bowler.g.position.z = 1.75 - k * 1.35; pose('approach', k);
      if (k >= 0.8 && !A.released) { A.released = true; sfx('release'); }
      if (k >= 1) { A.phase = 'roll'; A.t = 0; sfx('roll', A.a); }
      return;
    }
    if (A.phase === 'roll' || A.phase === 'settle') {
      const fps = A.a.fps, f = A.t * fps, n = A.a.frames;
      const i = Math.min(n - 1, Math.floor(f)), j = Math.min(n - 1, i + 1), u = Math.min(1, f - i);
      const b0 = A.a.ball[i], b1 = A.a.ball[j];
      if (b0) {
        const x = b0[0] + (b1[0] - b0[0]) * u, z = b0[1] + (b1[1] - b0[1]) * u;
        const px = ball.position.x, pz = -ball.position.z;
        const y = A.a.gutter && Math.abs(x) > 0.55 ? BALL_R - 0.06 : (z > HEAD_Z + 1.1 ? BALL_R - 0.4 : BALL_R);
        ball.position.set(x, y, -z); ball.visible = z < HEAD_Z + 1.8;
        const dx = x - px, dzz = z - pz, d = Math.hypot(dx, dzz);
        if (d > 1e-5) { axis.set(0, 1, 0).cross(tmpL.set(dx, 0, -dzz)).normalize(); q.setFromAxisAngle(axis, d / BALL_R); ball.quaternion.premultiply(q); }
      }
      bowler.g.position.z = 0.4; pose(A.reacted ? A.react : 'idleNoBall', 0);
      for (const p of A.a.pins) {
        const P = pins[p.i]; if (!P) continue;
        const [x, z] = pinStateAt(p, f); P.holder.position.x = x; P.holder.position.z = -z;
        if (p.fall != null && f >= p.fall) {
          if (!A.fallen.has(p.i)) { A.fallen.add(p.i); P.dir = p.dir; P.spin = ((p.i * 37) % 10 - 5) * 0.3; if (A.fallen.size === 1) sfx('hit', A.a); else sfx('pin'); }
          const tt = (f - p.fall) / fps; P.tilt = Math.min(Math.PI / 2, tt * tt * 14 + tt * 2.5);
          P.holder.rotation.set(0, 0, 0); P.holder.rotateY(-p.dir);
          P.holder.rotateX(-P.tilt); P.holder.position.y = Math.sin(P.tilt) * 0.055 + (p.pit && z > HEAD_Z + 0.85 ? -0.35 : 0);
          if (P.tilt >= Math.PI / 2) P.holder.rotateZ(P.spin * tt);
        }
      }
      if (A.phase === 'roll' && f >= n) { A.phase = 'settle'; A.t = n / fps; A.settleT = 0; }
      if (A.phase === 'settle') {
        A.settleT += dt;
        if (!A.reacted && A.settleT > 0.25) { A.reacted = true; A.react = A.msg.kind === 'strike' ? 'strike' : A.msg.kind === 'spare' ? 'spare' : (A.msg.pins === 0 ? 'sad' : 'idleNoBall');
          if (A.msg.kind === 'strike') sfx('strike'); else if (A.msg.kind === 'spare') sfx('spare'); }
        if (A.settleT > 1.25) { // sweep fallen
          pins.forEach((P, i) => { if (A.fallen.has(i)) P.holder.visible = false; });
          anim = null; mode = 'aim'; snapCam = true; const cb = onDone; onDone = null; cb && cb();
        }
      }
    }
  }

  // ---------- sounds (synthesized, no downloads)
  let actx = null, vol = 0.7, muted = false, ambient = true, ambNode = null;
  function ac() { if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } } if (actx.state === 'suspended') actx.resume(); return actx; }
  function noiseBuf(c, sec) { const b = c.createBuffer(1, c.sampleRate * sec, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; }
  function sfx(kind, a) {
    if (muted || vol <= 0) return; const c = ac(); if (!c) return; const t = c.currentTime; const out = c.createGain(); out.gain.value = vol; out.connect(c.destination);
    const burst = (dur, freq, q2, gain, delay = 0) => { const s = c.createBufferSource(); s.buffer = noiseBuf(c, dur); const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q2;
      const g = c.createGain(); g.gain.setValueAtTime(gain, t + delay); g.gain.exponentialRampToValueAtTime(0.001, t + delay + dur); s.connect(f).connect(g).connect(out); s.start(t + delay); };
    const tone = (fr, dur, delay = 0, type = 'triangle', gain = 0.25) => { const o = c.createOscillator(); o.type = type; o.frequency.value = fr; const g = c.createGain(); g.gain.setValueAtTime(0.0001, t + delay); g.gain.exponentialRampToValueAtTime(gain, t + delay + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + delay + dur); o.connect(g).connect(out); o.start(t + delay); o.stop(t + delay + dur + 0.05); };
    if (kind === 'grab') { burst(0.12, 180, 1, 0.6); }
    else if (kind === 'release') { burst(0.18, 120, 0.8, 0.9); }
    else if (kind === 'roll') { const dur = a ? a.frames / a.fps : 2.4; const s = c.createBufferSource(); s.buffer = noiseBuf(c, dur); const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 260;
      const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5, t + 0.2); g.gain.setValueAtTime(0.45, t + dur * 0.8); g.gain.exponentialRampToValueAtTime(0.001, t + dur); s.connect(f).connect(g).connect(out); s.start(t); }
    else if (kind === 'hit') { for (let k = 0; k < 7; k++) burst(0.16 + Math.random() * 0.1, 1800 + Math.random() * 2400, 3, 0.7, k * 0.035); burst(0.3, 400, 1, 0.8); }
    else if (kind === 'pin') { burst(0.12, 2600 + Math.random() * 1500, 4, 0.35); }
    else if (kind === 'strike') { [523, 659, 784, 1047].forEach((fr, k) => tone(fr, 0.35, 0.15 + k * 0.1, 'square', 0.12)); }
    else if (kind === 'spare') { [659, 880].forEach((fr, k) => tone(fr, 0.3, 0.15 + k * 0.12, 'triangle', 0.18)); }
    else if (kind === 'win') { [523, 659, 784, 659, 784, 1047].forEach((fr, k) => tone(fr, 0.32, k * 0.16, 'square', 0.12)); }
    else if (kind === 'tour') { [392, 523, 659, 784].forEach((fr, k) => tone(fr, 0.4, k * 0.2, 'sawtooth', 0.08)); }
    else if (kind === 'click') { tone(880, 0.06, 0, 'sine', 0.12); }
  }
  function setAmbient(on) {
    ambient = on; const c = actx; if (!c) return;
    if (ambNode) { try { ambNode.s.stop(); } catch {} ambNode = null; }
    if (on && !muted && vol > 0) { const s = c.createBufferSource(); s.buffer = noiseBuf(c, 4); s.loop = true; const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 500; const g = c.createGain(); g.gain.value = 0.035 * vol; s.connect(f).connect(g).connect(c.destination); s.start(); ambNode = { s, g }; }
  }

  // ---------- loop
  function frame(now) {
    if (stopped) return; requestAnimationFrame(frame);
    const rdt = Math.min(0.12, (now - last) / 1000), dt = Math.min(0.05, rdt); last = now; const t = (now - t0) / 1000;
    fpsAvg = fpsAvg * 0.95 + (1 / Math.max(dt, 0.001)) * 0.05;
    try {
    if (anim) stepThrow(rdt);
    const wantArena = !!arenaTheme && (mode === 'aim' || mode === 'throw');
    if (wantArena !== arenaOn) { setArenaOn(wantArena); snapCam = true; }
    if (arenaOn) {
      if (mode === 'aim') { placeBallAtRelease(); ball.rotation.y += dt * 0.4; }
      const bz = -ball.position.z, cz = mode === 'throw' && anim ? Math.min(Math.max(bz, 0), 11.2) : bz, bx = ball.position.x;
      const follow = mode === 'throw' && anim ? Math.min(1, cz / 3) : 0;
      tmpV.set(bx * (0.85 - follow * 0.35), 0.5, -cz + 3.25); tmpL.set(bx * (0.55 - follow * 0.25), 0.5 - 0.066 * 12, -cz + 3.25 - 12);
      if (mode === 'aim' && aim.mine) tmpV.x = aim.x * 0.85;
      updateRibbon(); updateTrail(dt); updateFx(dt);
    } else if (mode === 'hero') {
      const a = Math.sin(t * 0.09); tmpV.set(0.9 + a * 0.9, 1.75 + Math.sin(t * 0.2) * 0.1, 4.6 + Math.cos(t * 0.13) * 0.4); tmpL.set(-0.1 + a * 0.2, 0.75, -7);
      pose('idle', 0); bowler.g.position.set(0.1, 0, 1.6);
    } else if (mode === 'aim' || (mode === 'throw' && anim && anim.phase === 'approach')) {
      if (mode === 'aim') { placeBallAtRelease(); bowler.g.position.set(aim.x + 0.12, 0, 1.75); pose(reaction || 'idle', 0); }
      tmpV.set(aim.x * 0.6 + 0.55, 1.85, 4.3); tmpL.set(aim.x * 0.3 + Math.sin(aim.aim * Math.PI / 180) * 4, 0.2, -12);
    } else if (mode === 'throw' && anim) {
      const bz = -ball.position.z;
      if (bz < 15.3) { tmpV.set(ball.position.x * 0.7, 0.62 + bz * 0.012, ball.position.z + 2.0); tmpL.set(ball.position.x * 0.8, 0.12, ball.position.z - 4); }
      else { tmpV.set(0, 0.95, -15.6); tmpL.set(0, 0.2, -HEAD_Z - 0.3); }
    } else if (mode === 'results') { const a = t * 0.15; tmpV.set(Math.sin(a) * 2.2, 1.5, 3.2 + Math.cos(a) * 0.6); tmpL.set(0, 1.0, 1.4); pose(reaction || 'win', 0); bowler.g.position.set(0, 0, 1.4); }
    bowler.g.rotation.y = mode === 'results' ? Math.PI : 0;
    const k = snapCam ? 1 : 1 - Math.pow(arenaOn ? 0.0004 : 0.0015, dt); snapCam = false; camPos.lerp(tmpV, k); camLook.lerp(tmpL, k);
    camera.position.copy(camPos); camera.lookAt(camLook);
    updateAimLine();
    } catch (e) { lastErr = String(e && e.stack || e).slice(0, 300); }
    renderer.render(scene, camera);
  }
  resize(); requestAnimationFrame(frame);
  const onVis = () => { if (document.hidden) { stopped = true; } else if (stopped) { stopped = false; last = performance.now(); requestAnimationFrame(frame); } };
  document.addEventListener('visibilitychange', onVis); window.addEventListener('resize', resize);

  return {
    setMode(m) { if (anim && m !== 'throw') { anim = null; const cb = onDone; onDone = null; cb && cb(); } mode = m; if (m === 'hero') { setStanding(null); drawScore(null); } reaction = null; },
    setAim(a) { aim = { ...aim, ...a }; },
    setBall(id) { if (!BALLS[id] || id === ballId) return; ballId = id; ballMat.map?.dispose(); ballMat.map = ballTexture(id); ballMat.needsUpdate = true; },
    setBowler(av) { setBowlerLook(av); },
    setStanding, playThrow, drawScore, resize, sfx, setArena, ballScreen, themes: () => Object.keys(THEMES), arenaOn: () => arenaOn,
    setReaction(r) { reaction = r; },
    setQuality(qq) { quality = qq; applyQuality(); },
    setSound(o) { if ('vol' in o) vol = o.vol; if ('muted' in o) muted = o.muted; if ('ambient' in o) ambient = o.ambient; setAmbient(ambient); },
    unlockAudio() { ac(); setAmbient(ambient); },
    dbg: () => lastErr + ' ' + JSON.stringify({ fps: Math.round(fpsAvg), mode, cam: camera.position.toArray().map(v => +v.toFixed(2)), bowler: bowler.g.position.toArray(), ball: ball.position.toArray().map(v => +v.toFixed(2)), hid: document.hidden, stopped }),
    busy: () => !!anim, fps: () => Math.round(fpsAvg),
    pause() { stopped = true; }, resume() { if (stopped) { stopped = false; last = performance.now(); requestAnimationFrame(frame); } }
  };
}
