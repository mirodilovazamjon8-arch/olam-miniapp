// ---------------------------------------------------------------------------
// main.js — STREET RACING UZBEKISTAN v2 (realistik dvigatel)
// Three.js r160 · PBR + IBL (HDRI) · real avtomobil fizikasi · ochiq shahar
// ---------------------------------------------------------------------------
import * as THREE from 'three';
import { Environment } from './env.js';
import { loadTextures, materials, T } from './textures.js';
import { MetroCity, CELL, ROAD_W } from './metro.js';
import { Traffic } from './traffic.js';
import { Props } from './props.js';
import { Physics } from './physics.js';
import { PostFX, QUALITY } from './postfx.js';
import { NightLights } from './night.js';
import {
  carRoot, carBody, wheels, wheelMeta, loadCatalog, loadCarModel,
  safetyCheckWheels, setWarnHandler, isWheelsDisabled, modelInfo, setCarLight,
} from './car.js';

const $ = (id) => document.getElementById(id);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const damp = (a, b, resp, dt) => lerp(a, b, 1 - Math.exp(-resp * dt));

const BUILD = '2026-12-28.8';
const IS_MOBILE = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
const QS = (() => { try { return new URLSearchParams(location.search); } catch { return new URLSearchParams(); } })();
const QPARAM = QS.get('q') || '';
// faqat avtomatik testlar uchun: engil modellar (?lite=1) va modelni almashtirish (?model=)
const LITE = QS.get('lite') === '1';
const MODEL_OVERRIDE = QS.get('model') || '';
const FAST = QS.get('fast') === '1';   // faqat diagnostika uchun
const HIGH_Q = QPARAM === 'high' ? true
  : QPARAM === 'low' ? false
    : !IS_MOBILE && (navigator.hardwareConcurrency || 4) >= 8;
const DPR_CAP = QPARAM === 'low' ? 1 : (IS_MOBILE ? 1.6 : 2);

// ---------------------------------------------------------------------------
// Grafik sozlamalari (menyu + localStorage) — haqiqiy render tizimiga ta'sir qiladi
// ---------------------------------------------------------------------------
const SETTINGS = (() => {
  const def = {
    gfx: QPARAM === 'low' ? 'low' : (QPARAM === 'high' ? 'high' : (IS_MOBILE ? 'medium' : 'high')),
    shadows: true,
    post: true,
    fps: true,
  };
  try {
    const raw = localStorage.getItem('sru-gfx');
    if (raw) Object.assign(def, JSON.parse(raw));
  } catch (e) { /* ignore */ }
  // URL orqali majburiy sozlama: ?gfx=low&post=0&shadows=0&fps=0
  const q = (k) => { try { return QS.get(k); } catch { return null; } };
  const gfxQ = q('gfx');
  if (gfxQ && ['low', 'medium', 'high'].includes(gfxQ)) def.gfx = gfxQ;
  ['post', 'shadows', 'fps'].forEach((k) => {
    const v = q(k);
    if (v === '0' || v === 'off') def[k] = false;
    else if (v === '1' || v === 'on') def[k] = true;
  });
  return def;
})();
function saveSettings() {
  try { localStorage.setItem('sru-gfx', JSON.stringify(SETTINGS)); } catch (e) { /* ignore */ }
  try { localStorage.setItem('sru-fps', SETTINGS.fps ? '1' : '0'); } catch (e) { /* ignore */ }
}

// ---------------------------------------------------------------------------
// Renderer / sahna
// ---------------------------------------------------------------------------
const app = $('app');
const renderer = new THREE.WebGLRenderer({
  antialias: false,            // AA post-processing bosqichida (SMAA / MSAA)
  powerPreference: 'high-performance', stencil: false,
});
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, DPR_CAP));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = HIGH_Q ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.outputColorSpace = THREE.SRGBColorSpace;
app.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(58, innerWidth / innerHeight, 0.35, 1600);
scene.add(carRoot);

const env = new Environment(renderer, scene);

// post-processing (SSAO + bloom + grading + SMAA) — rejimga qarab
let postfx = null;
let nightLights = null;

// ---------------------------------------------------------------------------
// Holat
// ---------------------------------------------------------------------------
const world = {
  mode: 'metro',
  city: null,
  traffic: null,
  props: null,
  time: 0,
};
const veh = {
  x: 0, z: 0, h: -Math.PI / 2,
  vLong: 0, vLat: 0, steer: 0,
  wheelSpin: 0, drift: 0, damage: 0,
  maxSpeed: 55, accel: 12.5, brakePow: 24, engine: 1,
  pitch: 0, roll: 0, bob: 0, shake: 0,
};
const keys = { gas: 0, brake: 0, left: 0, right: 0, hand: 0 };
let running = false, distM = 0, driftScore = 0;
let physicsInfo = null;

// ---------------------------------------------------------------------------
// Fizika — old/yan siljishli (bicycle) model: tezlanish, tormoz, drift, grip
// ---------------------------------------------------------------------------
// ---------------------------------------------------------------------------
// Fizika → vizual sinxronizatsiya (RAPIER holatidan)
// ---------------------------------------------------------------------------
const _smp = {};
const _baseWheelY = { fl: 0, fr: 0, rl: 0, rr: 0 };
let _baseWheelSet = false;
const WHEEL_ORDER = ['fl', 'fr', 'rl', 'rr'];

function syncFromPhysics(dt) {
  const ph = world.physics;
  if (!ph?.ready) return false;
  const s = ph.state;

  // interpolatsiyalangan transform (render FPS dan mustaqil silliqlik)
  ph.sample(_smp);
  carRoot.position.set(_smp.px, _smp.py - ph.rideY, _smp.pz);
  carRoot.quaternion.set(_smp.qx, _smp.qy, _smp.qz, _smp.qw);

  // veh — HUD/kamera/skid uchun proyeksiya
  veh.x = s.x; veh.z = s.z; veh.y = s.y;
  veh.h = s.h;
  veh.vLong = s.vLong; veh.vLat = s.vLat;
  veh.damage = s.damage; veh.shake = s.shake;
  veh.steer = s.wheels[0].steer;
  veh.wheelSpin = s.wheels[2].rot;
  veh.drift = s.driftAngle;
  veh.pitch = 0; veh.roll = 0; veh.bob = 0;   // kuzov burilishi endi quaternionda

  // g'ildiraklar: osma yo'li + aylanish + rul
  if (!isWheelsDisabled()) {
    if (!_baseWheelSet) {
      for (const k of WHEEL_ORDER) if (wheels[k]) _baseWheelY[k] = wheels[k].position.y;
      _baseWheelSet = true;
    }
    for (let i = 0; i < 4; i++) {
      const k = WHEEL_ORDER[i];
      const w = wheels[k];
      if (!w) continue;
      const st = s.wheels[i];
      w.position.y = _baseWheelY[k] + (ph.settleLen - st.len);   // osma harakati
      // YXZ: avval rul (Y), keyin o'z o'qi atrofida aylanish (X) — to'g'ri tartib
      w.rotation.order = 'YXZ';
      w.rotation.set(st.rot, (i < 2) ? st.steer : 0, 0);
    }
  }

  // tormoz chirog'i
  const brakeOn = keys.brake > 0 || keys.hand > 0;
  if (veh._brakeOn !== brakeOn) { veh._brakeOn = brakeOn; setCarLight('tail', brakeOn); }

  // drift: izlar + tutun
  const onGround = s.contacts > 0;
  if (onGround && (s.skid || (keys.hand && Math.abs(s.vLong) > 5))) {
    driftScore += Math.abs(s.vLat) * dt * 2.2 + (keys.hand ? Math.abs(s.vLong) * dt * 0.35 : 0);
    carRoot.updateMatrixWorld(true);
    for (const sd of [-1, 1]) {
      _after.set(sd * 0.78, 0.02, 1.4).applyMatrix4(carRoot.matrixWorld);
      addSkid(_after.x, _after.z, s.h);
    }
    emitSmoke(s);
  }

  distM += Math.abs(s.vLong) * dt;
  return true;
}

function stepPhysics(dt) {
  const p = veh;
  const speedRatio = clamp(Math.abs(p.vLong) / p.maxSpeed, 0, 1);

  // --- rul: tezlikda burchak kamayadi, o'zi qaytadi ---
  const steerInput = keys.left - keys.right;
  const maxSteer = THREE.MathUtils.degToRad(38) * (1 - 0.55 * speedRatio);
  const target = steerInput * maxSteer;
  const steerResp = steerInput ? 5.5 : 8.5;
  p.steer = damp(p.steer, target, steerResp, dt);

  // --- dvigatel / tormoz ---
  if (keys.gas) {
    const curve = 1 - Math.pow(Math.max(0, p.vLong) / p.maxSpeed, 1.7);
    p.vLong += p.accel * curve * (keys.hand ? 0.55 : 1) * dt;
  }
  if (keys.brake) {
    if (p.vLong > 0.6) p.vLong -= p.brakePow * dt;
    else p.vLong -= 6.5 * dt * (1 - clamp(-p.vLong / 12, 0, 1));   // orqaga
  }
  if (!keys.gas && !keys.brake) {
    const roll = 1.6 * dt;
    p.vLong -= Math.sign(p.vLong) * Math.min(Math.abs(p.vLong), roll);
  }
  // havo qarshiligi + qo'l tormozi
  p.vLong -= p.vLong * 0.00035 * p.vLong * dt * 60;
  if (keys.hand) p.vLong -= Math.sign(p.vLong) * Math.min(Math.abs(p.vLong), 9 * dt);
  p.vLong = clamp(p.vLong, -13, p.maxSpeed);

  // --- burilish (yaw) ---
  const wheelBase = 2.65;
  const gripYaw = keys.hand ? 0.72 : 1.0;
  const yawRate = (p.vLong / wheelBase) * Math.tan(p.steer) * gripYaw * (1 - 0.25 * speedRatio);
  p.h += yawRate * dt;

  // --- yon siljish (drift) ---
  const lat = yawRate * p.vLong * dt * (keys.hand ? 0.75 : 0.42);
  p.vLat += lat;
  const grip = keys.hand ? 1.4 : 6.2;
  p.vLat *= Math.exp(-grip * dt);
  p.drift = damp(p.drift, clamp(Math.abs(p.vLat) / 6, 0, 1), 4, dt);

  // --- dunyo tezligi ---
  const fx = Math.sin(p.h), fz = -Math.cos(p.h);
  const rx = Math.cos(p.h), rz = Math.sin(p.h);
  const vx = fx * p.vLong + rx * p.vLat;
  const vz = fz * p.vLong + rz * p.vLat;

  // --- kolliziya (shahar bloklari) ---
  const city = world.city;
  if (city) {
    const nx = p.x + vx * dt, nz = p.z + vz * dt;
    if (!city.blocked(nx, nz)) { p.x = nx; p.z = nz; }
    else if (!city.blocked(nx, p.z)) {
      p.x = nx; p.vLat *= 0.3; p.vLong *= 0.86;
      p.damage = Math.min(100, p.damage + Math.abs(p.vLong) * 0.28);
      p.shake = Math.min(1, p.shake + 0.25);
    } else if (!city.blocked(p.x, nz)) {
      p.z = nz; p.vLat *= 0.3; p.vLong *= 0.86;
      p.damage = Math.min(100, p.damage + Math.abs(p.vLong) * 0.28);
      p.shake = Math.min(1, p.shake + 0.25);
    } else {
      p.vLong *= 0.32; p.vLat *= 0.1;
      p.damage = Math.min(100, p.damage + Math.abs(p.vLong) * 0.5);
      p.shake = 1;
    }
    if (city.onSidewalk(p.x, p.z)) p.vLong *= 1 - clamp(0.9 * dt, 0, 0.35);
    const lim = city.radius * 0.97;
    if (Math.abs(p.x) > lim) { p.x = Math.sign(p.x) * lim; p.vLong *= 0.5; }
    if (Math.abs(p.z) > lim) { p.z = Math.sign(p.z) * lim; p.vLong *= 0.5; }
  } else {
    p.x += vx * dt; p.z += vz * dt;
  }

  p.shake = Math.max(0, p.shake - dt * 1.6);
  p.wheelSpin += (p.vLong / Math.max(wheelMeta.fl?.radius || 0.33, 0.15)) * dt;

  // osma (suspension) vizual holati
  p.pitch = damp(p.pitch, clamp(-(keys.gas ? 1 : 0) * 0.03 + (keys.brake ? 0.045 : 0) * Math.sign(p.vLong || 1), -0.06, 0.07), 6, dt);
  p.roll = damp(p.roll, clamp(-p.vLat * 0.012, -0.07, 0.07), 7, dt);
  p.bob = damp(p.bob, Math.sin(performance.now() * 0.012) * 0.004 * clamp(Math.abs(p.vLong) / 30, 0, 1), 8, dt);
}

// ---------------------------------------------------------------------------
// Skid izlari (driftda asfaltda qora chiziqlar)
// ---------------------------------------------------------------------------
const MARKS = 700;
const skid = {
  mesh: null, i: 0, last: { x: 0, z: 0 },
};
function initSkid() {
  const geo = new THREE.PlaneGeometry(0.28, 0.85);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshStandardMaterial({
    color: 0x121212, roughness: 0.95, metalness: 0, transparent: true, opacity: 0.62,
    depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  });
  const mesh = new THREE.InstancedMesh(geo, mat, MARKS);
  mesh.frustumCulled = false;
  mesh.count = MARKS;
  const m = new THREE.Matrix4();
  m.makeScale(0, 0, 0);
  for (let i = 0; i < MARKS; i++) mesh.setMatrixAt(i, m);
  mesh.instanceMatrix.needsUpdate = true;
  scene.add(mesh);
  skid.mesh = mesh;
}
const _v3 = new THREE.Vector3();
const _q = new THREE.Quaternion();
const _m4 = new THREE.Matrix4();
const _s3 = new THREE.Vector3(1, 1, 1);
function addSkid(x, z, heading) {
  if (!skid.mesh) return;
  const dx = x - skid.last.x, dz = z - skid.last.z;
  if (dx * dx + dz * dz < 0.16) return;
  skid.last.x = x; skid.last.z = z;
  _v3.set(x, 0.014, z);
  _q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), heading);
  _m4.compose(_v3, _q, _s3);
  skid.mesh.setMatrixAt(skid.i, _m4);
  skid.mesh.instanceMatrix.needsUpdate = true;
  skid.i = (skid.i + 1) % MARKS;
}

// ---------------------------------------------------------------------------
// Shina tutuni (drift) — kichik zarrachalar, CanvasTexture (tashqi fayl yo'q)
// ---------------------------------------------------------------------------
const SMOKE_N = 90;
const smoke = { pts: null, pos: null, data: [], i: 0 };
function initSmoke() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(32, 32, 2, 32, 32, 32);
  grd.addColorStop(0, 'rgba(255,255,255,0.95)');
  grd.addColorStop(0.45, 'rgba(240,240,245,0.45)');
  grd.addColorStop(1, 'rgba(230,230,235,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;

  const geo = new THREE.BufferGeometry();
  const arr = new Float32Array(SMOKE_N * 3);
  for (let i = 0; i < SMOKE_N; i++) arr[i * 3 + 1] = -999;
  geo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
  const mat = new THREE.PointsMaterial({
    map: tex, size: 1.5, transparent: true, opacity: 0.34, depthWrite: false,
    sizeAttenuation: true, blending: THREE.NormalBlending,
  });
  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false;
  scene.add(pts);
  smoke.pts = pts;
  smoke.pos = geo.attributes.position;
  for (let i = 0; i < SMOKE_N; i++) smoke.data.push({ life: 0, x: 0, y: -999, z: 0, vy: 0 });
}
function emitSmoke(st) {
  if (!smoke.pts) return;
  const strength = clamp((Math.abs(st.vLat) + (keys.hand ? 6 : 0)) / 10, 0.2, 1);
  if (Math.random() > strength) return;
  carRoot.updateMatrixWorld(true);
  for (const sd of [-1, 1]) {
    if (Math.random() > 0.75) continue;
    _after.set(sd * 0.8, 0.05, 1.45).applyMatrix4(carRoot.matrixWorld);
    const p = smoke.data[smoke.i];
    p.life = 0.75 + Math.random() * 0.5;
    p.max = p.life;
    p.x = _after.x + (Math.random() - 0.5) * 0.3;
    p.y = 0.12;
    p.z = _after.z + (Math.random() - 0.5) * 0.3;
    p.vy = 0.5 + Math.random() * 0.5;
    smoke.pos.setXYZ(smoke.i, p.x, p.y, p.z);
    smoke.i = (smoke.i + 1) % SMOKE_N;
  }
  smoke.pos.needsUpdate = true;
}
function updateSmoke(dt) {
  if (!smoke.pts) return;
  let touched = false;
  for (let i = 0; i < SMOKE_N; i++) {
    const p = smoke.data[i];
    if (p.life <= 0) continue;
    p.life -= dt;
    p.y += p.vy * dt;
    p.x += (Math.random() - 0.5) * 0.35 * dt;
    p.z += (Math.random() - 0.5) * 0.35 * dt;
    smoke.pos.setXYZ(i, p.x, p.y, p.z);
    if (p.life <= 0) smoke.pos.setXYZ(i, 0, -999, 0);
    touched = true;
  }
  if (touched) smoke.pos.needsUpdate = true;
  if (smoke.pts.material) {
    smoke.pts.material.opacity = 0.28 + 0.08 * Math.sin(performance.now() * 0.004);
  }
}

// ---------------------------------------------------------------------------
// Kamera
// ---------------------------------------------------------------------------
const CAMS = [
  { id: 'orqa', back: 8.6, height: 3.15, look: 9, fov: 60, resp: 5.5 },
  { id: 'yaqin', back: 6.2, height: 2.35, look: 8, fov: 66, resp: 7.5 },
  { id: 'kokpit', hood: true, fov: 74, resp: 9 },
  { id: 'kino', back: 13, height: 1.5, look: 6, fov: 42, resp: 3.2 },
];
let camIdx = 0;
let camYaw = veh.h;
const camPos = new THREE.Vector3(0, 4, 12);
const camLook = new THREE.Vector3(0, 1, 0);

function updateCamera(dt) {
  if (window.SRU?.freeCam) return;
  const c = CAMS[camIdx];
  const speedRatio = clamp(Math.abs(veh.vLong) / veh.maxSpeed, 0, 1);
  camYaw = (() => {
    let d = ((veh.h - camYaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    return camYaw + d * (1 - Math.exp(-c.resp * 0.7 * dt));
  })();

  const fx = Math.sin(veh.h), fz = -Math.cos(veh.h);
  const bx = -Math.sin(camYaw), bz = Math.cos(camYaw);

  if (c.hood) {
    // kokpit: haydovchi o'rni
    const local = new THREE.Vector3(0.36, 1.18, 0.12);
    const wp = local.clone().applyMatrix4(carRoot.matrixWorld);
    camPos.lerp(wp, 1 - Math.exp(-c.resp * dt));
    camLook.lerp(new THREE.Vector3(wp.x + fx * 14, wp.y + 0.1, wp.z + fz * 14), 1 - Math.exp(-c.resp * dt));
    camera.position.copy(camPos);
    camera.lookAt(camLook);
  } else {
    const back = c.back + speedRatio * 1.2;
    const height = c.height + speedRatio * 0.2;
    const target = new THREE.Vector3(veh.x + bx * back, height, veh.z + bz * back);
    camPos.x = damp(camPos.x, target.x, c.resp, dt);
    camPos.y = damp(camPos.y, target.y, c.resp * 0.8, dt);
    camPos.z = damp(camPos.z, target.z, c.resp, dt);
    camPos.y = Math.max(camPos.y, 0.7);
    const shakeAmt = veh.shake * 0.18 + speedRatio * speedRatio * 0.02;
    camera.position.set(
      camPos.x + (Math.random() - 0.5) * shakeAmt,
      camPos.y + (Math.random() - 0.5) * shakeAmt,
      camPos.z + (Math.random() - 0.5) * shakeAmt,
    );
    camLook.x = damp(camLook.x, veh.x + fx * (c.look + speedRatio * 9), c.resp, dt);
    camLook.z = damp(camLook.z, veh.z + fz * (c.look + speedRatio * 9), c.resp, dt);
    camLook.y = damp(camLook.y, 1.05, c.resp, dt);
    camera.lookAt(camLook);
  }

  const fov = lerp(camera.fov, c.fov + speedRatio * 9, 1 - Math.exp(-3 * dt));
  if (Math.abs(fov - camera.fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); }
}

function cycleCamera() {
  camIdx = (camIdx + 1) % CAMS.length;
  $('camBtn').textContent = `🎥 ${CAMS[camIdx].id}`;
}

// ---------------------------------------------------------------------------
// Boshqaruv
// ---------------------------------------------------------------------------
function bindHold(el, key) {
  if (!el) return;
  const on = (e) => { e.preventDefault(); keys[key] = 1; el.classList.add('on'); };
  const off = (e) => { if (e) e.preventDefault(); keys[key] = 0; el.classList.remove('on'); };
  el.addEventListener('touchstart', on, { passive: false });
  el.addEventListener('touchend', off);
  el.addEventListener('touchcancel', off);
  el.addEventListener('mousedown', on);
  el.addEventListener('mouseup', off);
  el.addEventListener('mouseleave', off);
}
bindHold($('gasBtn'), 'gas');
bindHold($('brakeBtn'), 'brake');
bindHold($('leftBtn'), 'left');
bindHold($('rightBtn'), 'right');
bindHold($('handBtn'), 'hand');

addEventListener('keydown', (e) => {
  if (['w', 'W', 'ArrowUp'].includes(e.key)) keys.gas = 1;
  if (['s', 'S', 'ArrowDown'].includes(e.key)) keys.brake = 1;
  if (['a', 'A', 'ArrowLeft'].includes(e.key)) keys.left = 1;
  if (['d', 'D', 'ArrowRight'].includes(e.key)) keys.right = 1;
  if (e.key === ' ') { keys.hand = 1; e.preventDefault(); }
  if (e.key === 'c' || e.key === 'C') cycleCamera();
});
addEventListener('keyup', (e) => {
  if (['w', 'W', 'ArrowUp'].includes(e.key)) keys.gas = 0;
  if (['s', 'S', 'ArrowDown'].includes(e.key)) keys.brake = 0;
  if (['a', 'A', 'ArrowLeft'].includes(e.key)) keys.left = 0;
  if (['d', 'D', 'ArrowRight'].includes(e.key)) keys.right = 0;
  if (e.key === ' ') keys.hand = 0;
});

// ---------------------------------------------------------------------------
// Grafik sozlamalarni qo'llash (menyu → haqiqiy render)
// ---------------------------------------------------------------------------
const gfxWarn = () => $('gfxWarn');
function applyGfxSettings() {
  if (!postfx) return;
  const q = postfx.applyMode(SETTINGS.gfx);
  postfx.setEnabled(SETTINGS.post);
  postfx.applyShadows(SETTINGS.shadows);
  postfx.setMood(env.mood());
  env.setShadowEnabled(SETTINGS.shadows && q.sunShadow !== false);
  env.setShadowSize(q.shadowSize, q.shadowRadius);
  try { scene.environmentIntensity = q.envIntensity; } catch (e) { /* ignore */ }

  if (fpsEl) fpsEl.style.display = SETTINGS.fps ? '' : 'none';
  if (nightLights) nightLights.setMode(env.preset === 'night' ? 'night' : 'day');

  // ogohlantirish: postfx umuman ishlamasa
  const w = gfxWarn();
  if (w) {
    if (!postfx.available) {
      w.style.display = 'block';
      w.textContent = 'Post-processing bu qurilmada ishlamadi (WebGL cheklovi) — oddiy render ishlatiladi.';
    } else w.style.display = 'none';
  }
  saveSettings();
  paintSettings();
  return q;
}

function paintSettings() {
  document.querySelectorAll('.gfx-pill').forEach((el) => {
    el.classList.toggle('on', el.dataset.gfx === SETTINGS.gfx);
  });
  $('shOn')?.classList.toggle('on', !!SETTINGS.shadows);
  $('shOff')?.classList.toggle('on', !SETTINGS.shadows);
  $('postOn')?.classList.toggle('on', !!SETTINGS.post);
  $('postOff')?.classList.toggle('on', !SETTINGS.post);
  $('fpsOn')?.classList.toggle('on', !!SETTINGS.fps);
  $('fpsOff')?.classList.toggle('on', !SETTINGS.fps);
  document.querySelectorAll('.env-pill2').forEach((el) => {
    el.classList.toggle('on', el.dataset.env2 === env.preset);
  });
}

function initSettingsUI() {
  $('setBtn')?.addEventListener('click', () => {
    $('setScreen')?.classList.remove('hidden');
    paintSettings();
  });
  $('setClose')?.addEventListener('click', () => $('setScreen')?.classList.add('hidden'));

  document.querySelectorAll('.gfx-pill').forEach((el) => {
    el.addEventListener('click', () => {
      SETTINGS.gfx = el.dataset.gfx;
      applyGfxSettings();
      console.log('[gfx]', JSON.stringify(postfx?.info() || {}));
    });
  });
  $('shOn')?.addEventListener('click', () => { SETTINGS.shadows = true; applyGfxSettings(); });
  $('shOff')?.addEventListener('click', () => { SETTINGS.shadows = false; applyGfxSettings(); });
  $('postOn')?.addEventListener('click', () => { SETTINGS.post = true; applyGfxSettings(); });
  $('postOff')?.addEventListener('click', () => { SETTINGS.post = false; applyGfxSettings(); });
  $('fpsOn')?.addEventListener('click', () => { SETTINGS.fps = true; applyGfxSettings(); });
  $('fpsOff')?.addEventListener('click', () => { SETTINGS.fps = false; applyGfxSettings(); });

  document.querySelectorAll('.env-pill2').forEach((el) => {
    el.addEventListener('click', async () => {
      await switchEnv(el.dataset.env2);
    });
  });
}

// ---------------------------------------------------------------------------
// HUD
// ---------------------------------------------------------------------------
const speedNum = $('speedNum'), gearEl = $('gear'), statDist = $('statDist'),
  statDrift = $('statDrift'), statDmg = $('statDmg'), chipDist = $('chipDist'), fpsEl = $('fps');

function updateHUD() {
  const ph = world.physics;
  const kmh = Math.round(Math.abs(veh.vLong) * 3.6);
  speedNum.textContent = kmh;
  if (ph?.ready) {
    const s = ph.state;
    gearEl.textContent = s.gear === 'N' ? 'N' : (s.gear === 'R' ? 'R' : `D${s.gearNum}`);
    gearEl.title = `${s.surfaceLabel} · ${s.rpm} rpm`;
    // sirt nomi (kamera chipida ko'rinadi)
    chipDist.textContent = `${Math.round(distM)} m · ${s.surfaceLabel}`;
  } else {
    const gear = veh.vLong < -0.5 ? 'R'
      : kmh < 2 ? 'N'
        : `D${clamp(Math.ceil(kmh / 38), 1, 6)}`;
    gearEl.textContent = gear;
  }
  statDist.textContent = `${Math.round(distM)} m`;
  if (!world.physics?.ready) chipDist.textContent = `${Math.round(distM)} m`;
  statDrift.textContent = Math.round(driftScore);
  statDmg.textContent = `${Math.round(veh.damage)}%`;
  statDmg.style.color = veh.damage > 60 ? '#f87171' : veh.damage > 25 ? '#fbbf24' : '#fff';
}

// ---------------------------------------------------------------------------
// Yuklash (progress)
// ---------------------------------------------------------------------------
const loadScreen = $('loadScreen'), loadBar = $('loadBar'), loadText = $('loadText');
const startScreen = $('startScreen');
function setProgress(pct, text) {
  loadBar.style.width = `${pct}%`;
  if (text) loadText.textContent = text;
}

// ---------------------------------------------------------------------------
// Ishga tushirish
// ---------------------------------------------------------------------------
let cars = [];
let current = null;

// Ko'cha obyektlari (daraxtlar, chiroqlar, skameykalar) — fonda yuklanadi
async function loadProps() {
  if (world.props) return;
  console.log('[props] boshlandi');
  const p = new Props(world.city, { quality: (QPARAM === 'low' || LITE || IS_MOBILE) ? 'low' : 'high' });
  scene.add(p.group);
  // 25 s ichida yuklanmasa — jim to'xtaymiz (props o'yin uchun shart emas)
  const timed = new Promise((_, rej) => setTimeout(() => rej(new Error('timeout 25s')), 25000));
  await Promise.race([p.load(), timed]);
  world.props = p;
  console.log('[props]', JSON.stringify(p.counts));
  // ko'cha obyektlari fizikada ham qattiq bo'lsin (daraxt, chiroq, skameyka…)
  if (nightLights) {
    applyLamps();
    if (env.preset === 'night') nightLights.setMode('night');
  }
  if (world.physics?.ready && p.colliders?.length) {
    try {
      world.physics.addPropColliders(p.colliders);
      console.log('[props] kollayderlar:', p.colliders.length);
    } catch (e) { console.warn('[props] kollayder xato:', e?.message); }
  }
}

// Ko'cha chiroqlari: props kollayderlari bo'lmasa — shahar chiroq boshliqlaridan
function cityLampPoints() {
  const out = [];
  if (!world.city?.group) return out;
  const M = materials();   // xuddi shu kesh — lampGlass
  const m = new THREE.Matrix4();
  const v = new THREE.Vector3();
  world.city.group.updateMatrixWorld(true);
  world.city.group.traverse((o) => {
    if (!o.isInstancedMesh || o.material !== M.lampGlass) return;
    for (let i = 0; i < o.count; i++) {
      o.getMatrixAt(i, m);
      v.setFromMatrixPosition(m).applyMatrix4(o.matrixWorld);
      out.push({ x: v.x, z: v.z });
    }
  });
  return out;
}

function applyLamps() {
  if (!nightLights) return 0;
  let n = nightLights.setLamps(world.props?.colliders || []);
  if (n < 8) {
    const pts = cityLampPoints();
    if (pts.length) n = nightLights.setLampPoints(pts);
  }
  console.log('[night] chiroqlar:', n);
  return n;
}

// Harakatlanayotgan mashinalar — fonda yuklanadi (o'yin kutmaydi)
async function loadTraffic() {
  if (world.traffic) return;
  const t = new Traffic(world.city);
  world.traffic = t;
  scene.add(t.group);
  const TURL = LITE ? './v2/tmp/chevrolet-damas.glb' : './models/web/chevrolet-damas.glb';
  await t.load([{ url: TURL, len: 3.4, name: 'Damas' }]);
  t.spawn(QPARAM === 'low' || LITE ? 4 : 6);
  const parked = [];
  for (const b of world.city.blocks) {
    if (b.kind !== 'parking') continue;
    for (let i = 0; i < 5; i++) {
      parked.push({ x: b.cx - 20 + i * 5.6, z: b.cz - 38, rot: Math.PI / 2 });
      if (parked.length > 7) break;
    }
  }
  t.placeParked(parked.slice(0, 6));
}

async function boot() {
  try { window.Telegram?.WebApp?.ready?.(); window.Telegram?.WebApp?.expand?.(); } catch {}

  setProgress(6, 'PBR teksturalar yuklanmoqda…');
  await loadTextures(HIGH_Q ? 16 : 8);

  setProgress(24, 'Osmon (HDRI) va yorug‘lik…');
  const presetName = (() => {
    try { return localStorage.getItem('sru-env') || 'day'; } catch { return 'day'; }
  })();
  if (FAST) { scene.background = new THREE.Color(0x9ec9ff); scene.fog = new THREE.FogExp2(0x9ec9ff, 0.004); }
  else await env.load(presetName);
  env.setQuality(HIGH_Q);
  materials();

  // ---- post-processing zanjiri ----
  postfx = new PostFX(renderer, scene, camera, {
    mode: SETTINGS.gfx, post: SETTINGS.post, shadows: SETTINGS.shadows,
  });
  postfx.setMood(env.mood());
  postfx.setExposure((env.preset === 'night' ? 0.94 : env.preset === 'sunset' ? 1.05 : 0.98));
  applyGfxSettings();
  console.log('[postfx]', JSON.stringify(postfx.info()), postfx.available ? '' : (postfx.error?.message || ''));

  setProgress(42, 'Shahar qurilmoqda…');
  await new Promise((r) => setTimeout(r, 30));
  world.city = new MetroCity({ rings: FAST ? 1 : ((QPARAM === 'low' || LITE) ? 2 : (IS_MOBILE ? 3 : 4)) });
  scene.add(world.city.group);
  // tungi yorug'lik tizimi (chiroqlar, faralar, yulduzlar)
  nightLights = new NightLights(scene, carRoot, { mode: env.preset });
  applyLamps();
  nightLights.setMode(env.preset);
  const sp = world.city.spawn;
  veh.x = sp.x; veh.z = sp.z; veh.h = world.city.spawnDir;

  // MUHIM: traffic (katta GLB) o'yinni BLOKLAMAYDI — u fonda, o'yin boshlangach yuklanadi
  setProgress(64, 'Mashina modeli…');

  setProgress(76, 'Mashina modeli…');
  console.log('[b1] catalog');
  cars = await loadCatalog();
  console.log('[b2] catalog done', cars.length);
  if (MODEL_OVERRIDE) cars = [{ id: 'override', name: 'Test model', file: MODEL_OVERRIDE, len: 4.4 }];
  let saved = null;
  try { saved = new URLSearchParams(location.search).get('car') || localStorage.getItem('sru-car'); } catch {}
  current = cars.find((c) => c.id === saved) || cars[0];
  setWarnHandler((kind) => {
    if (kind === 'wheels-off') {
      const el = $('partsWarn');
      el.style.display = 'block';
      el.textContent = 'Bu modelda g‘ildirak animatsiyasi o‘chirildi — mashina to‘liq boshqariladi.';
    }
  });
  console.log('[b3] car load', current?.file);
  const res = await loadCarModel(current);
  console.log('[b4] car done', JSON.stringify(res));
  initSkid();
  initSmoke();
  carRoot.position.set(veh.x, 0, veh.z);
  carRoot.rotation.y = veh.h;

  // ---------------- RAPIER fizika dvigateli ----------------
  setProgress(90, 'Fizika dvigateli (RAPIER)…');
  try {
    // modeldan haqiqiy g'ildirak geometriyasi (koleya/o'qlar orasi)
    let layout = null;
    const wf = wheels.fl, wr = wheels.rl, wfr = wheels.fr, wrr = wheels.rr;
    if (wf && wr && wfr && wrr) {
      const trackX = (Math.abs(wf.position.x) + Math.abs(wfr.position.x)) / 2;
      const frontZ = (wf.position.z + wfr.position.z) / 2;
      const rearZ = (wr.position.z + wrr.position.z) / 2;
      if (trackX > 0.4 && Math.abs(rearZ - frontZ) > 1.6) {
        layout = { trackX, frontZ, rearZ };
      }
    }
    const ph = new Physics(world.city, {
      carSize: modelInfo.size || { x: 1.886, y: 1.403, z: 4.5 },
      wheelRadius: wheelMeta.fl?.radius || 0.335,
      layout,
    });
    const ok = await ph.init();
    if (ok) {
      world.physics = ph;
      physicsInfo = {
        engine: 'rapier3d-compat 0.14.0',
        staticColliders: ph.staticCount,
        buildings: ph.buildingCount,
        sidewalkSlabs: ph.slabCount,
        rideY: +ph.rideY.toFixed(3),
        layout: ph.layout,
      };
      console.log('[phys] tayyor', JSON.stringify(physicsInfo));
    } else {
      console.warn('[phys] ishga tushmadi — arcade fizika:', ph.error?.message);
      physicsInfo = { engine: 'arcade (fallback)', error: String(ph.error?.message || ph.error) };
    }
  } catch (e) {
    console.warn('[phys] xato — arcade fizika:', e?.message);
    physicsInfo = { engine: 'arcade (fallback)', error: String(e?.message || e) };
  }

  setProgress(94, 'Tayyor');
  const info = $('modelWarn');
  if (!res.ok) { info.style.display = 'block'; info.textContent = `⚠️ ${current.name} fayli topilmadi.`; }
  paintCars();
  paintEnv();

  applyNightVisuals(env.preset === 'night');
  initSettingsUI();

  setProgress(100, 'Tayyor');
  setTimeout(() => {
    loadScreen.classList.add('hidden');
    startScreen.classList.remove('hidden');
    setTimeout(() => { loadTraffic().catch((e) => console.warn('traffic:', e)); }, 800);
    setTimeout(() => {
      loadProps().catch((e) => {
        console.error('[props] xato:', (e && e.message) || e);
        world.props = null;
      });
    }, 1400);
  }, 220);
  requestAnimationFrame(tick);
}

// ---------------------------------------------------------------------------
// UI: garaj + muhit
// ---------------------------------------------------------------------------
function paintCars() {
  const g = $('garage');
  g.innerHTML = '';
  for (const c of cars) {
    const b = document.createElement('button');
    b.className = `car-pill${c.id === current?.id ? ' on' : ''}`;
    b.textContent = c.name;
    b.onclick = async () => {
      if (c.id === current?.id) return;
      current = c;
      paintCars();
      if (window.Telegram?.WebApp?.HapticFeedback) window.Telegram.WebApp.HapticFeedback.selectionChanged();
      await loadCarModel(c);
      veh.damage = 0;
    };
    g.appendChild(b);
  }
}
function paintEnv() {
  const cur = env.preset;
  document.querySelectorAll('.env-pill').forEach((el) => {
    el.classList.toggle('on', el.dataset.env === cur);
  });
  document.querySelectorAll('.env-pill2').forEach((el) => {
    el.classList.toggle('on', el.dataset.env2 === cur);
  });
}

// ---------------------------------------------------------------------------
// Tungi ko'rinish: derazalar, lavhalar, chiroqlar
// ---------------------------------------------------------------------------
const NIGHT_WINDOWS = { emissiveMap: null };
function applyNightVisuals(night) {
  const M = materials();
  try {
    // binolar derazalari — tunda iliq yorug'lik (emissive map bilan xilma-xil)
    if (night) {
      if (!NIGHT_WINDOWS.emissiveMap && T.nightC) {
        const t = T.nightC.clone();
        t.needsUpdate = true;
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
        t.repeat.set(2, 2);
        NIGHT_WINDOWS.emissiveMap = t;
      }
      if (M.windowGlass) {
        M.windowGlass.emissive.setHex(0xffd9a6);
        M.windowGlass.emissiveMap = NIGHT_WINDOWS.emissiveMap;
        M.windowGlass.emissiveIntensity = 1.15;
        M.windowGlass.needsUpdate = true;
      }
      if (M.shopGlass) {
        M.shopGlass.emissive.setHex(0xffe7c2);
        M.shopGlass.emissiveIntensity = 0.85;
        M.shopGlass.needsUpdate = true;
      }
      if (M.sign) { M.sign.emissiveIntensity = 2.1; }
      if (M.lampGlass) { M.lampGlass.emissiveIntensity = 2.6; }
    } else {
      if (M.windowGlass) {
        M.windowGlass.emissiveMap = null;
        M.windowGlass.emissive.setHex(0x000000);
        M.windowGlass.emissiveIntensity = 0;
        M.windowGlass.needsUpdate = true;
      }
      if (M.shopGlass) {
        M.shopGlass.emissive.setHex(0x000000);
        M.shopGlass.emissiveIntensity = 0;
        M.shopGlass.needsUpdate = true;
      }
      if (M.sign) { M.sign.emissiveIntensity = 0.35; }
      if (M.lampGlass) { M.lampGlass.emissiveIntensity = 1.6; }
    }
  } catch (e) { console.warn('[night visuals]', e?.message); }
}

/** yorug'lik rejimini almashtirish (kun/quyosh botishi/tun) */
async function switchEnv(name) {
  if (name === env.preset) return;
  try { setProgress(50, 'Yorug‘lik o‘zgartirilmoqda…'); } catch (e) { /* ignore */ }
  await env.load(name);
  applyNightVisuals(name === 'night');
  nightLights?.setMode(name === 'night' ? 'night' : 'day');
  if (postfx) {
    postfx.setMood(env.mood());
    postfx.setExposure(name === 'night' ? 1.05 : name === 'sunset' ? 1.06 : 0.98);
  }
  paintEnv();
  paintSettings();
  try { localStorage.setItem('sru-env', name); } catch (e) { /* ignore */ }
}
document.querySelectorAll('.env-pill').forEach((el) => {
  el.onclick = () => { switchEnv(el.dataset.env); };
});

$('camBtn').addEventListener('click', cycleCamera);
$('startBtn').addEventListener('click', () => {
  startScreen.classList.add('hidden');
  running = true;
  last = performance.now();
  try { window.Telegram?.WebApp?.HapticFeedback?.impactOccurred('medium'); } catch {}
});
$('exitBtn').addEventListener('click', () => {
  const tg = window.Telegram?.WebApp;
  if (tg?.close) tg.close(); else location.href = '../#home';
});

// ---------------------------------------------------------------------------
// Tsikl
// ---------------------------------------------------------------------------
let last = 0, frames = 0, fpsT = 0;
const _after = new THREE.Vector3();

function tick(t) {
  requestAnimationFrame(tick);
  const now = t || performance.now();
  const dt = clamp((now - last) / 1000, 0, 0.05);
  last = now;

  if (running) {
    world.time += dt;
    const ph = world.physics;
    if (ph?.ready) {
      ph.setInput({
        throttle: keys.gas ? 1 : 0,
        brake: keys.brake ? 1 : 0,
        steer: (keys.right ? 1 : 0) - (keys.left ? 1 : 0),
        handbrake: keys.hand ? 1 : 0,
      });
      ph.step(dt);                                   // qat'iy 1/60 qadam + interpolatsiya
      if (world.traffic?.cars) ph.syncTraffic(world.traffic.cars);
      syncFromPhysics(dt);
    } else {
      // zaxira: eski arcade model (RAPIER ishlamasa)
      stepPhysics(dt);
      carRoot.position.set(veh.x, 0, veh.z);
      carRoot.rotation.y = veh.h;
      carBody.rotation.x = veh.pitch;
      carBody.rotation.z = veh.roll;
      carBody.position.y = veh.bob;
      if (!isWheelsDisabled()) {
        for (const k of ['fl', 'fr', 'rl', 'rr']) {
          const w = wheels[k];
          if (!w) continue;
          w.rotation.x = veh.wheelSpin;
          if (k[0] === 'f') w.rotation.y = veh.steer;
        }
      }
      if (veh._brakeOn !== !!keys.brake) {
        veh._brakeOn = !!keys.brake;
        setCarLight('tail', veh._brakeOn);
      }
      if (Math.abs(veh.vLat) > 2.2 && Math.abs(veh.vLong) > 5) {
        driftScore += Math.abs(veh.vLat) * dt * 2.2;
        carRoot.updateMatrixWorld(true);
        for (const s of [-1, 1]) {
          _after.set(s * 0.78, 0.02, 1.35).applyMatrix4(carRoot.matrixWorld);
          addSkid(_after.x, _after.z, veh.h);
        }
      }
      distM += Math.abs(veh.vLong) * dt;
    }
    updateSmoke(dt);
    updateHUD();
    world.traffic?.update(dt, veh);
    world.city.update(dt, world.time);
    env.follow(veh.x, veh.z);
    world.city.cull(veh.x, veh.z, IS_MOBILE ? 320 : 460);
  } else {
    world.city.update(dt, world.time);
    env.follow(veh.x, veh.z);
    world.city.cull(veh.x, veh.z, IS_MOBILE ? 300 : 420);
  }

  updateCamera(dt);

  // tungi yorug'lik (chiroqlar pooling + faralar)
  if (nightLights) {
    nightLights.update(veh.x, veh.z);
    nightLights.updateCar(!!(keys.brake || keys.hand), Math.abs(veh.vLong) * 3.6);
  }
  // post-processing zanjiri (o'chirilgan bo'lsa — oddiy render)
  if (postfx) postfx.render(dt);
  else renderer.render(scene, camera);

  frames++; fpsT += dt;
  if (fpsT >= 1) {
    fpsEl.textContent = `${Math.round(frames / fpsT)} FPS · v${BUILD}`;
    frames = 0; fpsT = 0;
  }
}

// ---------------------------------------------------------------------------
// Resize
// ---------------------------------------------------------------------------
function resize() {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  if (postfx?.available) postfx.resize();
  else renderer.setPixelRatio(Math.min(devicePixelRatio || 1, DPR_CAP));
}
addEventListener('resize', resize);
addEventListener('orientationchange', () => setTimeout(resize, 250));

// keshni yangilash nazorati (build.txt bilan bir xil bo'lishi shart)
async function checkBuild() {
  try {
    const r = await fetch(`./build.txt?t=${Date.now()}`, { cache: 'no-store' });
    if (!r.ok) return;
    const v = (await r.text()).trim();
    if (!v || v === BUILD) return;
    let lastT = 0;
    try { lastT = Number(sessionStorage.getItem('sru-reload') || 0); } catch {}
    if (Date.now() - lastT > 20000) {
      try { sessionStorage.setItem('sru-reload', String(Date.now())); } catch {}
      const u = new URL(location.href);
      u.searchParams.set('u', String(Date.now()));
      location.replace(u.toString());
      return;
    }
    if (!document.getElementById('updBtn')) {
      const b = document.createElement('button');
      b.id = 'updBtn';
      b.textContent = '🔄 Yangilash';
      b.style.cssText = 'position:fixed;right:12px;top:calc(56px + env(safe-area-inset-top));z-index:40;'
        + 'padding:10px 14px;border-radius:12px;border:1px solid #22c55e88;background:#0d1a14ee;'
        + 'color:#eafff2;font:800 12px/1 inherit;pointer-events:auto';
      b.onclick = () => {
        const u = new URL(location.href); u.searchParams.set('u', String(Date.now()));
        location.replace(u.toString());
      };
      document.body.appendChild(b);
    }
  } catch {}
}

// debug / avtomatik testlar uchun
window.SRU = {
  scene, camera, renderer, carRoot, carBody, wheels, veh, keys, world, env,
  get physState() { return world.physics?.state || null; },
  stepPhysics, get modelInfo() { return modelInfo; },
  teleport(x, z, h) {
    veh.x = x; veh.z = z; if (h !== undefined) veh.h = h;
    veh.vLong = 0; veh.vLat = 0;
    carRoot.position.set(x, 0, z); carRoot.rotation.y = veh.h;
    world.physics?.reset(x, z, veh.h);
    camPos.set(x - Math.sin(veh.h) * 8, 3, z + Math.cos(veh.h) * 8);
    camLook.set(x, 1, z);
  },
  physics() { return world.physics; },
  get physicsInfo() { return physicsInfo; },
  setCamera(i) { camIdx = i % CAMS.length; },
  get postfx() { return postfx; },
  get nightLights() { return nightLights; },
  SETTINGS,
  setGfx(k, v) { SETTINGS[k] = v; return applyGfxSettings(); },
  switchEnv,
  get envInfo() { return env.mood(); },
  freeCam: false,
};

function fatal(msg) {
  let el = document.getElementById('fatalBox');
  if (!el) {
    el = document.createElement('div');
    el.id = 'fatalBox';
    el.style.cssText = 'position:fixed;left:8px;right:8px;bottom:8px;z-index:99;padding:10px 12px;'
      + 'border-radius:12px;background:#2a0d0dee;border:1px solid #ef444488;color:#ffd9d9;'
      + 'font:600 11px/1.4 ui-monospace,monospace;white-space:pre-wrap;max-height:40vh;overflow:auto';
    document.body.appendChild(el);
  }
  el.textContent = 'XATO: ' + msg;
  console.error(msg);
}
window.addEventListener('error', (e) => fatal(e.message + ' @ ' + (e.filename || '').split('/').pop() + ':' + e.lineno));
window.addEventListener('unhandledrejection', (e) => fatal(String(e.reason?.message || e.reason)));

boot().then(() => { checkBuild(); }).catch((e) => {
  fatal(e?.message || String(e));
  loadText.textContent = 'Xato: ' + (e?.message || e);
});
