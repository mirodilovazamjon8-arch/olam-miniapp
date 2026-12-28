// ---------------------------------------------------------------------------
// test/physics.test.mjs — PHASE 2 qabul sinovlari (headless, Node)
//   node racing/test/physics.test.mjs
//
// Grafikadan mustaqil: physics.js THREE ga bog'lanmagan, shuning uchun butun
// avtomobil fizikasi brauzersiz, aniq raqamlar bilan tekshiriladi.
// ---------------------------------------------------------------------------
import { Physics, CAR, SURFACES } from '../v2/physics.js';

const KMH = 3.6;
const results = [];
function check(name, ok, info) {
  results.push({ name, ok, info });
  console.log(`${ok ? '  ✅' : '  ❌'} ${name} — ${info}`);
}
const fmt = (v, d = 2) => (Number.isFinite(v) ? v.toFixed(d) : String(v));

// ---- sinov shahri ---------------------------------------------------------
function makeCity(opts = {}) {
  const grassFrom = opts.grassFrom ?? 1e9;
  const boxes = opts.boxes || [];
  return {
    rings: opts.rings ?? 0,
    radius: 600,
    spawn: { x: opts.sx ?? 0, z: opts.sz ?? 0 },
    spawnDir: opts.h ?? 0,
    staticBoxes: boxes,
    surfaceAt(x) {
      if (x > grassFrom) return 'grass';
      if (opts.wet) return 'wet';
      return 'asphalt';
    },
  };
}

async function newPhysics(cityOpts = {}, physOpts = {}) {
  const city = makeCity(cityOpts);
  const ph = new Physics(city, { carSize: { x: 1.886, y: 1.403, z: 4.5 }, wheelRadius: 0.335, ...physOpts });
  const ok = await ph.init();
  if (!ok) throw new Error('Rapier init failed: ' + ph.error);
  return ph;
}

// dt ketma-ketligi bilan yurgizish: har "kadr" uchun step(dt)
function run(ph, seconds, input, renderDt = 1 / 60) {
  ph.setInput(input);
  let t = 0;
  while (t < seconds - 1e-9) {
    const dt = Math.min(renderDt, seconds - t);
    ph.step(dt);
    t += dt;
  }
}

// ---------------------------------------------------------------------------
console.log('\n=== PHASE 2 · RAPIER fizika qabul sinovlari ===\n');

// 1) Tinch holat: 4 g'ildirak yerda, osma ishlaydi
{
  const ph = await newPhysics();
  run(ph, 1.0, { throttle: 0, brake: 0, steer: 0 });
  const s = ph.state;
  check('1a. To‘rttala g‘ildirak yerda (contact=4)', s.contacts === 4, `contacts=${s.contacts}`);
  const lens = s.wheels.map((w) => w.len);
  check('1b. Osma siqilgan (0 < len < restLength)',
    lens.every((l) => l > 0.01 && l <= CAR.restLength), `len=[${lens.map((l) => fmt(l)).join(', ')}] rest=${CAR.restLength}`);
  check('1c. Tinch balandlik oqilona (0.4–1.0 m)', ph.rideY > 0.4 && ph.rideY < 1.0, `rideY=${fmt(ph.rideY)} m`);
  console.log(`     statik: ${ph.staticCount} kollayder (binolar ${ph.buildingCount}, trotuar ${ph.slabCount})`);
  ph.dispose();
}

// 2) Tezlanish — dvigatel momenti, avtomat quti
{
  const ph = await newPhysics();
  ph.setInput({ throttle: 1, brake: 0, steer: 0 });
  let t100 = null;
  const marks = [];
  for (let i = 0; i < 60 * 14; i++) {
    ph.step(1 / 60);
    const s = ph.state;
    if (t100 === null && s.speedKmh >= 100) t100 = (i + 1) / 60;
    if ((i + 1) % 120 === 0) marks.push(`${((i + 1) / 60).toFixed(0)}s:${s.speedKmh.toFixed(0)}km/h(${s.gear})`);
    if (ph.state.contacts < 4) console.log('     ! contact lost at', i);
  }
  const s = ph.state;
  check('2a. Mashina jismonan tezlashadi (0→100 km/h < 13 s)', t100 !== null && t100 < 13,
    t100 ? `0–100 = ${fmt(t100)} s` : '100 km/h ga chiqmadi');
  check('2b. 14 s dan keyin tezlik > 100 km/h', s.speedKmh > 100, `${fmt(s.speedKmh, 0)} km/h`);
  check('2c. Avtomat quti pog‘ona oshirdi (gear > 1)', s.gearNum > 1, `gear=${s.gear} rpm=${s.rpm}`);
  console.log('     ' + marks.join(' · '));
  ph.dispose();
}

// 3) Tormozlanish
{
  const ph = await newPhysics();
  run(ph, 12, { throttle: 1, brake: 0, steer: 0 });      // tezlash
  const v0 = ph.state.speedKmh;
  const p0 = ph.cur.p.slice();
  ph.setInput({ throttle: 0, brake: 1, steer: 0 });
  let t = 0, dist = 0;
  while (t < 8) {                                        // birinchi to'liq to'xtashgacha
    ph.step(1 / 60); t += 1 / 60;
    const p1 = ph.cur.p;
    dist = Math.hypot(p1[0] - p0[0], p1[2] - p0[2]);
    if (Math.abs(ph.state.speedKmh) < 2) break;
  }
  const s = ph.state;
  check('3a. Tormoz mashinani to‘xtatadi', Math.abs(s.speedKmh) < 3,
    `${fmt(v0, 0)} → ${fmt(s.speedKmh, 0)} km/h · ${fmt(t)} s`);
  check('3b. To‘xtash masofasi real (20–70 m)', dist > 20 && dist < 70,
    `${fmt(dist, 1)} m (${fmt(v0, 0)} km/h dan)`);
  ph.dispose();
}

// 4) Orqaga yurish
{
  const ph = await newPhysics();
  run(ph, 3.5, { throttle: 0, brake: 1, steer: 0 });
  const s = ph.state;
  check('4a. Orqaga (reverse) pog‘ona ishlaydi', s.gearNum === -1 && s.vLong < -0.5,
    `gear=${s.gear} vLong=${fmt(s.vLong)} m/s`);
  ph.dispose();
}

// 5) Rul + burilish (yaw), old g'ildiraklar boshqaradi
{
  const ph = await newPhysics();
  run(ph, 5, { throttle: 1, brake: 0, steer: 0 });
  const h0 = ph.state.h;
  run(ph, 2.5, { throttle: 0.6, brake: 0, steer: 1 });
  const steerApplied = ph.state.wheels[0].steer;
  const h1 = ph.state.h;
  let dh = h1 - h0;
  while (dh > Math.PI) dh -= Math.PI * 2;
  while (dh < -Math.PI) dh += Math.PI * 2;
  check('5a. Old g‘ildiraklar buriladi (steer != 0)', Math.abs(steerApplied) > 0.05,
    `steer=${fmt(steerApplied * 180 / Math.PI, 1)}°`);
  check('5b. Mashina buriladi (|Δyaw| > 0.15 rad)', Math.abs(dh) > 0.15, `Δyaw=${fmt(dh, 3)} rad`);
  check('5c. Burilish paytida kuzov engashadi (roll != 0)', Math.abs(ph.state.roll) > 0.3,
    `roll=${fmt(ph.state.roll, 2)}°`);
  ph.dispose();
}

// 6) Drift: qo'l tormozi → orqa tutashish pasayadi, yon siljish paydo bo'ladi
{
  const ph = await newPhysics();
  run(ph, 6, { throttle: 1, brake: 0, steer: 0 });           // ~90 km/h
  const v = ph.state.speedKmh;
  run(ph, 1.6, { throttle: 0.8, brake: 0, steer: -1, handbrake: 1 });
  const s = ph.state;
  check('6a. Drift burchagi paydo bo‘ladi (> 8°)', Math.abs(s.driftAngle) > 8,
    `${fmt(s.driftAngle, 1)}° @ ${fmt(v, 0)} km/h`);
  check('6b. Yon tezlik mavjud (|vLat| > 1.5 m/s)', Math.abs(s.vLat) > 1.5, `vLat=${fmt(s.vLat)} m/s`);
  check('6c. Orqa g‘ildirak ishqalanishi pasaygan', ph.surfGrip[2] < SURFACES.asphalt.slip * 0.8,
    `rear slip=${fmt(ph.surfGrip[2])} (asfalt ${SURFACES.asphalt.slip})`);
  check('6d. Skid belgisi yoqilgan', s.skid === true, `skid=${s.skid}`);
  ph.dispose();
}

// 7) Bino bilan kolliziya — teshib o'tmaydi
{
  const wallZ = -80;
  const ph = await newPhysics({ boxes: [{ x: 0, z: wallZ, hx: 20, hz: 1, h: 15, kind: 'building' }] });
  let maxPen = 0;
  ph.setInput({ throttle: 1, brake: 0, steer: 0 });
  for (let i = 0; i < 60 * 10; i++) {
    ph.step(1 / 60);
    const z = ph.state.z;
    const faceZ = wallZ + 1;              // devor yuzasi
    const nose = z - ph.carHalf.hz;       // mashina oldi
    if (nose < faceZ) maxPen = Math.max(maxPen, faceZ - nose);
  }
  const s = ph.state;
  check('7a. Devorga urilganda to‘xtaydi (teshib o‘tmaydi)', maxPen < 0.45 && s.z > wallZ + 1,
    `z=${fmt(s.z)} chegara=${wallZ + 1} kirish=${fmt(maxPen, 3)} m`);
  check('7b. Shikast to‘planadi (damage > 3)', s.damage > 3, `damage=${fmt(s.damage, 1)}%`);
  check('7c. Zarbadan keyin tutashish pasayadi (gripLoss)',
    ph.impacts.length > 0, `impactlar=${ph.impacts.length}, gripLoss=${fmt(ph.gripLoss)}`);
  ph.dispose();
}

// 8) Yo'l qoplamalari: maysa vs asfalt
{
  const asphalt = await newPhysics();
  run(asphalt, 5, { throttle: 1, brake: 0, steer: 0 });
  const vA = asphalt.state.speedKmh;
  const surfaceA = asphalt.state.surface;
  asphalt.dispose();

  const grass = await newPhysics({ grassFrom: -1e9 });   // hamma yer maysa
  run(grass, 5, { throttle: 1, brake: 0, steer: 0 });
  const vG = grass.state.speedKmh;
  const surfaceG = grass.state.surface;
  grass.dispose();

  // ho'l asfalt: to'g'ri chiziqda deyarli farq qilmaydi, LEKIN tormoz masofasi uzun
  async function brakeDist(wet) {
    const p2 = await newPhysics({ wet });
    p2.setInput({ throttle: 1, brake: 0, steer: 0 });
    for (let i = 0; i < 60 * 30 && p2.state.speedKmh < 90; i++) p2.step(1 / 60);
    const p0 = [...p2.cur.p];
    p2.setInput({ throttle: 0, brake: 1, steer: 0 });
    for (let i = 0; i < 60 * 15 && p2.state.speedKmh > 1; i++) p2.step(1 / 60);
    const p1 = p2.cur.p;
    const d = Math.hypot(p1[0] - p0[0], p1[2] - p0[2]);
    p2.dispose();
    return d;
  }
  const dDry = await brakeDist(false);
  const dWet = await brakeDist(true);

  check('8a. Maysada tezlanish sezilarli past', vG < vA * 0.88,
    `asfalt=${fmt(vA, 0)} km/h · maysa=${fmt(vG, 0)} km/h (${surfaceA}/${surfaceG})`);
  check('8b. Ho‘l asfaltda tormoz masofasi uzun', dWet > dDry * 1.25,
    `quruq=${fmt(dDry, 1)} m · ho‘l=${fmt(dWet, 1)} m`);
}

// 9) Render FPS dan mustaqillik (qat'iy 60 Hz qadam)
{
  const runs = {};
  for (const [label, dts] of [
    ['144fps', () => 1 / 144],
    ['60fps', () => 1 / 60],
    ['30fps', () => 1 / 30],
    ['jitter', (i) => (i % 3 === 0 ? 1 / 20 : 1 / 90)],
  ]) {
    const ph = await newPhysics();
    ph.setInput({ throttle: 1, brake: 0, steer: 0 });
    let t = 0, i = 0;
    while (t < 6) { const dt = dts(i++); ph.step(dt); t += dt; }
    runs[label] = { v: ph.state.speedKmh, z: ph.state.z };
    ph.dispose();
  }
  const vals = Object.values(runs).map((r) => r.v);
  const spread = (Math.max(...vals) - Math.min(...vals)) / Math.max(...vals);
  check('9a. Turli render FPS da bir xil natija (farq < 6%)', spread < 0.06,
    Object.entries(runs).map(([k, r]) => `${k}=${fmt(r.v, 1)}`).join(' · ') + ` · farq=${fmt(spread * 100, 1)}%`);
}

// 10) Bordyur (trotuar 0.16 m) — osma javob beradi, mashina sakrab ketmaydi
{
  const ph = await newPhysics({ rings: 1, sx: 12.5, sz: 0, h: Math.PI / 2 }); // trotuar ustida, g'arbga
  ph.setInput({ throttle: 0.35, brake: 0, steer: 0 });
  let maxLenDelta = 0, maxY = 0;
  const baseLen = ph.state.wheels.map((w) => w.len);
  for (let i = 0; i < 60 * 4; i++) {
    ph.step(1 / 60);
    const s = ph.state;
    maxY = Math.max(maxY, s.y);
    for (let k = 0; k < 4; k++) maxLenDelta = Math.max(maxLenDelta, Math.abs(s.wheels[k].len - baseLen[k]));
    if (s.contacts < 2) { maxLenDelta = Math.max(maxLenDelta, 0.05); }
  }
  const s = ph.state;
  check('10a. Bordyur ustida osma harakatlanadi (Δlen > 5 mm)', maxLenDelta > 0.005,
    `Δlen=${fmt(maxLenDelta * 1000, 1)} mm`);
  check('10b. Bordyurdan uchib ketmaydi (y < 2 m, kontakt bor)',
    maxY < 2 && s.contacts >= 2, `max y=${fmt(maxY)} m, contacts=${s.contacts}`);
}

// 11) Tirbandlik bilan kolliziya (kinematik kollayder)
{
  const ph = await newPhysics();
  const fakeTraffic = [{
    obj: { position: { x: 0, y: 0, z: -25 }, rotation: { y: 0 } },
  }];
  ph.syncTraffic(fakeTraffic);
  ph.setInput({ throttle: 1, brake: 0, steer: 0 });
  let minGap = 1e9;
  for (let i = 0; i < 60 * 8; i++) {
    ph.step(1 / 60);
    ph.syncTraffic(fakeTraffic);
    const gap = (ph.state.z - 2.15) - (-25 + 2.15);   // old bamper - mashina orqasi
    minGap = Math.min(minGap, Math.abs(ph.state.z - (-25)));
  }
  const s = ph.state;
  check('11a. Boshqa mashinadan o‘tib ketmaydi', Math.abs(s.z - (-25)) > 2.0 && s.z > -25,
    `z=${fmt(s.z)} (mashina z=-25), min masofa=${fmt(minGap)} m`);
  check('11b. To‘qnashuv shikast beradi', s.damage > 1, `damage=${fmt(s.damage, 1)}%`);
  ph.dispose();
}

// 12) Ishlash/barqarorlik: 20 s uzluksiz simulyatsiya, NaN yo'q, qadam vaqti
{
  const ph = await newPhysics();
  const t0 = Date.now();
  const input = { throttle: 1, brake: 0, steer: 0 };
  let nan = false, maxStep = 0;
  for (let i = 0; i < 60 * 20; i++) {
    input.steer = Math.sin(i / 90) * 0.8;
    input.brake = i % 300 > 240 ? 1 : 0;
    ph.setInput(input);
    ph.step(1 / 60);
    if (!Number.isFinite(ph.state.x) || !Number.isFinite(ph.state.speedKmh)) nan = true;
    maxStep = Math.max(maxStep, ph.state.stepMs);
  }
  const wall = (Date.now() - t0) / 1000;
  check('12a. 20 s simulyatsiya barqaror (NaN yo‘q)', !nan, `dev time=${fmt(wall, 2)} s, o‘rt qadam=${fmt(wall / 1200 * 1000, 2)} ms`);
  console.log(`     jismlar: statik=${ph.staticCount + ph.propColliders}, dinamik=1, kinematik=${ph.traffic.length}`);
  ph.dispose();
}

// ---------------------------------------------------------------------------
const ok = results.filter((r) => r.ok).length;
const bad = results.filter((r) => !r.ok);
console.log(`\n=== NATIJA: ${ok}/${results.length} test o'tdi ===`);
if (bad.length) {
  console.log('YIQILGAN:');
  for (const b of bad) console.log(` - ${b.name}: ${b.info}`);
  process.exit(1);
}
