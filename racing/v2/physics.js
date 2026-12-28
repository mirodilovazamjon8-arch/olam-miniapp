// ---------------------------------------------------------------------------
// physics.js — STREET RACING v2 · RAPIER 3D rigid-body + 4-g'ildirakli ray-cast
// avtomobil fizikasi.
//
//  · @dimforge/rapier3d-compat (WASM inline base64 → statik hosting/Vercel uchun
//    qo'shimcha fayl so'ramaydi, import-map o'zgarmaydi)
//  · qat'iy qadam 1/60 s + render interpolatsiyasi (har xil FPS da bir xil)
//  · g'ildirak boshiga mustaqil osma: prujina + damping + tirqish (ray-cast)
//  · dvigatel moment egri chizig'i, 5 pog'onali avtomat, orqaga, tormoz, qo'l tormozi
//  · sirt bo'yicha ishqalanish: asfalt / ho'l asfalt / beton / trotuar / tuproq / maysa
//  · haqiqiy kolliziya: binolar, trotuar bordyurlari, ko'cha obyektlari, tirbandlik
//  · drift: orqa g'ildirak ishqalanishini pasaytirish, yon siljish, drift burchagi
//
// Modul THREE ga bog'lanmagan (sof matematika) — shuning uchun Node'da ham
// to'liq test qilinadi (test/physics.test.mjs).
// ---------------------------------------------------------------------------

const DEG = Math.PI / 180;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export const RAPIER_PATH = '../vendor/rapier/rapier.es.js';

// ---------------------------------------------------------------------------
// Yo'l qoplamalari — ishqalanish / tormoz / qarshilik koeffitsientlari
// ---------------------------------------------------------------------------
export const SURFACES = {
  asphalt: { label: 'Asfalt', slip: 2.05, brake: 1.00, drag: 1.00, roll: 0.015 },
  wet: { label: "Ho'l asfalt", slip: 1.05, brake: 0.66, drag: 1.00, roll: 0.021 },
  concrete: { label: 'Beton', slip: 1.75, brake: 0.95, drag: 1.06, roll: 0.022 },
  sidewalk: { label: 'Trotuar', slip: 1.60, brake: 0.90, drag: 1.12, roll: 0.030 },
  dirt: { label: 'Tuproq', slip: 0.70, brake: 0.62, drag: 1.35, roll: 0.080 },
  grass: { label: 'Maysa', slip: 0.52, brake: 0.52, drag: 1.55, roll: 0.120 },
};

// ---------------------------------------------------------------------------
// Avtomobil parametrlari (Gentra 1.5 sinfidagi real qiymatlar)
// ---------------------------------------------------------------------------
export const CAR = {
  mass: 1230,              // kg
  wheelRadius: 0.335,      // m
  restLength: 0.30,        // osma prujinasi erkin uzunligi
  maxTravel: 0.28,         // osma yo'li
  stiffness: 34,           // Rapier: prujina bikrligi
  compression: 0.85,       // siqilish dampingi
  relaxation: 0.95,        // bo'shash dampingi
  trackX: 0.80,            // yarim koleya
  frontZ: -1.34,           // oldingi o'q (mashina oldi = -Z)
  rearZ: 1.42,             // orqa o'q
  connY: -0.12,            // osma birikish nuqtasi (shassi markazidan)
  maxSteerDeg: 34,
  gearRatios: [3.60, 2.10, 1.45, 1.10, 0.88],
  reverseRatio: 3.40,
  finalDrive: 3.90,
  driveEff: 0.90,
  torquePeak: 172,         // N·m @ rpmPeak (1.6 sinfidagi dvigatel)
  rpmIdle: 820,
  rpmPeak: 4100,
  rpmRedline: 6400,
  rpmShiftUp: 5300,
  rpmShiftDown: 1900,
  shiftTime: 0.34,         // s
  idleForce: 900,          // N (g'ildirakda, "sirpanish" oldini oladi)
  brakeForce: 14500,       // N (jami, 4 g'ildirak)
  handbrakeForce: 2600,    // g'ildirak tormozi (orqa o'q, blokirovka)
  dragK: 0.44,             // 0.5·ρ·Cd·A
  rollResist: 0.016,
};

// ---------------------------------------------------------------------------
// Kichik vektor yordamchilari (THREE import qilmaslik uchun)
// ---------------------------------------------------------------------------
function quatRotate(q, x, y, z) {
  // q: {x,y,z,w} — vektorni quaternion bilan aylantirish
  const ix = q.w * x + q.y * z - q.z * y;
  const iy = q.w * y + q.z * x - q.x * z;
  const iz = q.w * z + q.x * y - q.y * x;
  const iw = -q.x * x - q.y * y - q.z * z;
  return [
    ix * q.w + iw * -q.x + iy * -q.z - iz * -q.y,
    iy * q.w + iw * -q.y + iz * -q.x - ix * -q.z,
    iz * q.w + iw * -q.z + ix * -q.y - iy * -q.x,
  ];
}
function quatFromAxis(ax, ay, az, angle) {
  const h = angle * 0.5, s = Math.sin(h);
  return { x: ax * s, y: ay * s, z: az * s, w: Math.cos(h) };
}
const yawOf = (q) => Math.atan2(2 * (q.w * q.y + q.x * q.z), 1 - 2 * (q.y * q.y + q.x * q.x));

// ---------------------------------------------------------------------------
export class Physics {
  /**
   * @param {object} city  MetroCity (surfaceAt/staticBoxes) yoki shunga o'xshash obyekt
   * @param {object} opts  { carSize:{x,y,z}, wheelRadius, quality }
   */
  constructor(city, opts = {}) {
    this.city = city;
    this.opts = opts;
    // modeldan olingan haqiqiy g'ildirak geometriyasi (bo'lmasa standart)
    this.layout = {
      trackX: CAR.trackX, frontZ: CAR.frontZ, rearZ: CAR.rearZ,
      connY: CAR.connY, restLength: CAR.restLength, wheelRadius: CAR.wheelRadius,
      ...(opts.layout || {}),
    };
    this.ready = false;
    this.error = null;

    this.R = null;
    this.world = null;
    this.events = null;
    this.vc = null;
    this.body = null;
    this.collider = null;

    this.day = 1 / 60;               // qat'iy fizika qadami
    this.accum = 0;
    this.maxSub = 5;                 // spiral of death dan himoya

    this.input = { throttle: 0, brake: 0, steer: 0, handbrake: 0 };
    this.gear = 1;
    this.reverse = false;
    this.rpm = CAR.rpmIdle;
    this.shiftT = 0;
    this.autoShift = true;

    this.state = {
      x: 0, y: 0, z: 0, h: 0,
      vLong: 0, vLat: 0, speedKmh: 0,
      driftAngle: 0, slip: 0, skid: false,
      damage: 0, shake: 0,
      surface: 'asphalt', surfaceLabel: 'Asfalt',
      gear: '1', rpm: CAR.rpmIdle, gearNum: 1,
      wheels: [
        { contact: false, len: CAR.restLength, rot: 0, steer: 0, slip: 0, surface: 'asphalt' },
        { contact: false, len: CAR.restLength, rot: 0, steer: 0, slip: 0, surface: 'asphalt' },
        { contact: false, len: CAR.restLength, rot: 0, steer: 0, slip: 0, surface: 'asphalt' },
        { contact: false, len: CAR.restLength, rot: 0, steer: 0, slip: 0, surface: 'asphalt' },
      ],
      roll: 0, pitch: 0, suspY: 0, connY: CAR.connY, restLength: CAR.restLength,
      prev: null, cur: null, alpha: 0,
      stepMs: 0, steps: 0, bodies: 0,
    };

    // oldingi/yangi pozitsiya — render interpolatsiyasi
    this.prev = { p: [0, 0, 0], q: { x: 0, y: 0, z: 0, w: 1 } };
    this.cur = { p: [0, 0, 0], q: { x: 0, y: 0, z: 0, w: 1 } };

    this.wheelRot = [0, 0, 0, 0];
    this.wheelSteer = [0, 0, 0, 0];
    this.wheelSpin = [0, 0, 0, 0];   // vizual aylanish burchagi (integrallangan)
    this.surfGrip = [1, 1, 1, 1];
    this.gripLoss = 0;               // zarbadan keyin tutashish pasayishi (s)
    this.flipT = 0;
    this.rideY = 0;                  // vizual balandlik kalibrovkasi
    this.traffic = [];
    this.impacts = [];
    this.skidFront = false;
    this.skidRear = false;
  }

  // -------------------------------------------------------------------------
  async init() {
    try {
      const mod = await import(RAPIER_PATH);
      const R = mod.default ?? mod;
      await R.init();
      this.R = R;

      const world = new R.World({ x: 0, y: -9.81, z: 0 });
      world.timestep = this.day;
      this.world = world;
      this.events = new R.EventQueue(true);

      this._buildStatics();
      this._spawnChassis();
      await this._settle();

      this.ready = true;
      return true;
    } catch (e) {
      this.error = e;
      this.ready = false;
      return false;
    }
  }

  // ------------------------- statik dunyo --------------------------------
  _buildStatics() {
    const R = this.R, world = this.world;
    const city = this.city;
    let n = 0;

    // yer (asfalt tekisligi). Isrof bo'lmasin: 2 ta katta kubo (markaz + chekka)
    const ground = world.createRigidBody(R.RigidBodyDesc.fixed().setTranslation(0, -0.5, 0));
    world.createCollider(R.ColliderDesc.cuboid(4000, 0.5, 4000).setFriction(1.0), ground);
    n++;

    // binolar / minoralar — bitta statik kollayder har biri
    const boxes = city?.staticBoxes || [];
    for (const b of boxes) {
      const body = world.createRigidBody(
        R.RigidBodyDesc.fixed().setTranslation(b.x, b.h / 2, b.z),
      );
      const col = world.createCollider(
        R.ColliderDesc.cuboid(b.hx, b.h / 2, b.hz).setFriction(0.75).setRestitution(0.05),
        body,
      );
      col.userData = { type: 'building' };
      n++;
    }
    this.buildingCount = boxes.length;

    // trotuar plitalari — bordyur (0.16 m) ham fizikaviy javob beradi
    const WALK_W = 5, HALF = 9;
    const CELL = 120, ROAD_W = 18;
    let slabs = 0;
    if (city?.rings != null) {
      const N = city.rings;
      const y = 0.08, hh = 0.08;      // 0..0.16
      for (let k = -N; k <= N; k++) {
        const c = k * CELL;
        for (let s = -N; s < N; s++) {
          const z0 = s * CELL + ROAD_W / 2, z1 = s * CELL + CELL - ROAD_W / 2;
          const len = z1 - z0, midZ = (z0 + z1) / 2;
          // shimol-janub yo'l bo'ylab 2 ta trotuar
          for (const side of [-1, 1]) {
            const x = c + side * (HALF + WALK_W / 2);
            const b = world.createRigidBody(R.RigidBodyDesc.fixed().setTranslation(x, y, midZ));
            world.createCollider(R.ColliderDesc.cuboid(WALK_W / 2, hh, len / 2).setFriction(0.9), b);
            slabs++;
          }
          // sharq-g'arb yo'l bo'ylab 2 ta trotuar
          for (const side of [-1, 1]) {
            const z = c + side * (HALF + WALK_W / 2);
            const b = world.createRigidBody(R.RigidBodyDesc.fixed().setTranslation(midZ, y, z));
            world.createCollider(R.ColliderDesc.cuboid(len / 2, hh, WALK_W / 2).setFriction(0.9), b);
            slabs++;
          }
        }
      }
    }
    this.slabCount = slabs;
    n += slabs;

    // ko'cha obyektlari (props.js bergan ro'yxat)
    this.propColliders = 0;
    if (this.opts.propColliders?.length) this.addPropColliders(this.opts.propColliders);

    this.staticCount = n;
  }

  /** props.js: {shape:'cyl'|'box', x, z, r|hx,hz, h, y?} */
  addPropColliders(list) {
    const R = this.R, world = this.world;
    for (const p of list) {
      const h = p.h ?? 1;
      const body = world.createRigidBody(
        R.RigidBodyDesc.fixed().setTranslation(p.x, (p.y ?? 0) + h / 2, p.z),
      );
      const desc = p.shape === 'cyl'
        ? R.ColliderDesc.cylinder(h / 2, p.r ?? 0.2)
        : R.ColliderDesc.cuboid(p.hx ?? 0.4, h / 2, p.hz ?? 0.4);
      const col = world.createCollider(desc.setFriction(0.8).setRestitution(0.1), body);
      col.userData = { type: p.kind || 'prop' };
      this.propColliders++;
    }
  }

  // ------------------------- shassi + g'ildiraklar ------------------------
  _spawnChassis(x = this.city?.spawn?.x ?? 0, z = this.city?.spawn?.z ?? 0, h = this.city?.spawnDir ?? 0) {
    const R = this.R, world = this.world;
    const size = this.opts.carSize || { x: 1.86, y: 1.4, z: 4.5 };
    const L = this.layout;
    const r = this.opts.wheelRadius || L.wheelRadius;

    const hx = clamp(size.x / 2 * 0.92, 0.7, 1.2);
    const hz = clamp(size.z / 2 * 0.94, 1.7, 2.6);
    const hy = 0.34;
    this.carHalf = { hx, hy, hz };

    // osma birikish nuqtalari balandligi: g'ildirak markazi + osma uzunligi
    const connY = L.connY;
    const startY = r + L.restLength - connY;        // g'ildirak yerga tegadigan balandlik

    const q = quatFromAxis(0, 1, 0, h);
    const body = world.createRigidBody(
      R.RigidBodyDesc.dynamic()
        .setTranslation(x, startY, z)
        .setRotation(q)
        .setLinearDamping(0.02)
        .setAngularDamping(0.55)
        .setCanSleep(false)
        .setCcdEnabled(true),
    );
    // massani aniq berish uchun density hisoblanadi
    const vol = 8 * hx * hy * hz;
    const col = world.createCollider(
      R.ColliderDesc.cuboid(hx, hy, hz)
        .setDensity(CAR.mass / vol)
        .setFriction(0.55)
        .setRestitution(0.08)
        .setActiveEvents(R.ActiveEvents.COLLISION_EVENTS),
      body,
    );
    col.userData = { type: 'player' };
    this.body = body;
    this.collider = col;

    // ray-cast avtomobil kontrolleri
    const vc = world.createVehicleController(body);
    vc.indexUpAxis = 1;
    const wheelsPos = [
      [-L.trackX, L.frontZ],   // 0 old chap
      [L.trackX, L.frontZ],    // 1 old o'ng
      [-L.trackX, L.rearZ],    // 2 orqa chap
      [L.trackX, L.rearZ],     // 3 orqa o'ng
    ];
    for (const [wx, wz] of wheelsPos) {
      vc.addWheel(
        { x: wx, y: connY, z: wz },
        { x: 0, y: -1, z: 0 },
        { x: 1, y: 0, z: 0 },       // o'q: +X → musbat kuch -Z ga (mashina oldi)
        L.restLength,
        r,
      );
    }
    for (let i = 0; i < 4; i++) {
      vc.setWheelSuspensionStiffness(i, CAR.stiffness);
      vc.setWheelSuspensionCompression(i, CAR.compression);
      vc.setWheelSuspensionRelaxation(i, CAR.relaxation);
      vc.setWheelMaxSuspensionTravel(i, CAR.maxTravel);
      vc.setWheelFrictionSlip(i, SURFACES.asphalt.slip);
      vc.setWheelSideFrictionStiffness(i, 0.85);
      vc.setWheelSuspensionRestLength(i, L.restLength);
    }
    this.vc = vc;
    this.wheelRadius = r;
    this.startHeight = startY;
    this.state.restLength = L.restLength;
    this.state.connY = connY;
    this.state.wheelRadius = r;
    this.settleLen = L.restLength;
  }

  /** bo'sh 1 s davomida qadam tashlab, tinch holatdagi balandlikni o'lchaymiz */
  async _settle() {
    for (let i = 0; i < 90; i++) {
      this.vc.updateVehicle(this.day);
      this.world.step(this.events);
      this.events.drainCollisionEvents(() => {});
    }
    const t = this.body.translation();
    this.rideY = t.y;
    this.settleLen = this.state.wheels[0].len;
    this.prev = { p: [t.x, t.y, t.z], q: { ...this.body.rotation() } };
    this.cur = { p: [t.x, t.y, t.z], q: { ...this.body.rotation() } };
    this._readState(0);
  }

  // ------------------------- boshqaruv -----------------------------------
  setInput(inp) {
    const i = this.input;
    i.throttle = clamp(inp.throttle ?? i.throttle, 0, 1);
    i.brake = clamp(inp.brake ?? i.brake, 0, 1);
    i.steer = clamp(inp.steer ?? i.steer, -1, 1);
    i.handbrake = clamp(inp.handbrake ?? i.handbrake, 0, 1);
  }

  _torqueAt(rpm) {
    const p = CAR.rpmPeak, idle = CAR.rpmIdle, red = CAR.rpmRedline;
    if (rpm <= idle) return CAR.torquePeak * 0.55;
    if (rpm < p) return CAR.torquePeak * (0.55 + 0.45 * (rpm - idle) / (p - idle));
    if (rpm >= red) return CAR.torquePeak * 0.12;
    const k = (rpm - p) / (red - p);
    return CAR.torquePeak * (1 - 0.88 * k * k);
  }

  _barrelSpeed(v) {                       // g'ildirakda "ishqalanish" beradigan tezlik
    return Math.abs(v) / this.wheelRadius; // rad/s
  }

  // ------------------------- bitta qadam ---------------------------------
  _substep(dt) {
    const R = this.R, vc = this.vc, body = this.body;
    const s = this.state;

    this.prev = { p: this.cur.p.slice(), q: { ...this.cur.q } };

    // Rapier'da addForce kuchlari keyingi qadamlarga SAQLANIB qoladi —
    // har qadamda tozalash shart, aks holda qarshilik kuchi yig'ilib ketadi.
    body.resetForces(false);
    body.resetTorques(false);

    const q = body.rotation();
    const p = body.translation();
    const v = body.linvel();
    const fwd = quatRotate(q, 0, 0, -1);      // mashina oldi
    const right = quatRotate(q, 1, 0, 0);
    const vLong = v.x * fwd[0] + v.y * fwd[1] + v.z * fwd[2];
    const vLat = v.x * right[0] + v.y * right[1] + v.z * right[2];
    const speedAbs = Math.abs(vLong);

    // ---------- qo'lda tormoz: orqa g'ildiraklar tutashishini pasaytirish ----
    const hand = this.input.handbrake > 0.5;

    // ---------- avtomat quti ----------
    const wheelRpmAt = (gearRatio) =>
      speedAbs / (2 * Math.PI * this.wheelRadius) * gearRatio * CAR.finalDrive * 60;
    const curRatio = this.reverse ? CAR.reverseRatio : CAR.gearRatios[this.gear - 1];

    if (this.shiftT > 0) this.shiftT -= dt;
    if (this.autoShift && this.shiftT <= 0) {
      const rpmNow = wheelRpmAt(curRatio);
      if (!this.reverse) {
        if (rpmNow > CAR.rpmShiftUp && this.gear < CAR.gearRatios.length && this.input.throttle > 0.15) {
          this.gear++; this.shiftT = CAR.shiftTime;
        } else if (rpmNow < CAR.rpmShiftDown && this.gear > 1) {
          this.gear--; this.shiftT = CAR.shiftTime * 0.6;
        }
      }
    }
    // orqaga / oldinga o'tish (0.25 s bosib turilganda)
    if (speedAbs < 0.6) {
      // To'xtab turib tormozni 0.5 s ushlab turish → orqaga (R) o'tadi.
      // Bu mobil o'yinlarda odatiy sxema: bitta pedal bilan oldinga/orqaga.
      if (this.input.brake > 0.3 && this.input.throttle < 0.05 && !hand) {
        this.revHold = (this.revHold || 0) + dt;
        if (this.revHold > 0.5) { this.reverse = true; this.revHold = 0; }
      } else this.revHold = 0;
      if (this.input.throttle > 0.15) { this.reverse = false; this.revHold = 0; }
    } else this.revHold = 0;

    const gearRatio = this.reverse ? CAR.reverseRatio : CAR.gearRatios[this.gear - 1];
    const rpmTarget = Math.max(CAR.rpmIdle, wheelRpmAt(gearRatio) + (this.shiftT > 0 ? 300 : 0));
    this.rpm += (rpmTarget - this.rpm) * Math.min(1, dt * 9);

    // ---------- sirt aniqlash (g'ildirak kontakt nuqtasi bo'yicha) --------
    let surfMain = null;
    for (let i = 0; i < 4; i++) {
      const contact = vc.wheelIsInContact(i);
      let surf = 'asphalt';
      if (contact) {
        const cp = vc.wheelContactPoint(i);
        if (cp) surf = this.city?.surfaceAt ? this.city.surfaceAt(cp.x, cp.z) : 'asphalt';
      }
      const sd = SURFACES[surf] || SURFACES.asphalt;
      this.state.wheels[i].surface = surf;
      this.state.wheels[i].contact = !!contact;

      // g'ildirakka tushayotgan yuk (osma siqilishi) → tutashish
      const len = vc.wheelSuspensionLength(i) ?? CAR.restLength;
      const load = clamp(1 - len / CAR.restLength, 0, 1);
      let slip = sd.slip * (0.84 + 0.45 * load);
      if (i >= 2) {                                  // orqa o'q
        slip *= 0.94;
        if (hand) slip *= 0.46;                      // qo'l tormozi → drift
      }
      slip *= this.gripLoss > 0 ? 0.72 : 1;          // zarbadan keyin tutashish pasayadi
      vc.setWheelFrictionSlip(i, slip);
      vc.setWheelSideFrictionStiffness(i, hand && i >= 2 ? 0.42 : 0.85);
      this.surfGrip[i] = slip;
      if (contact && (!surfMain || sd.slip > (SURFACES[surfMain]?.slip ?? 0))) surfMain = surf;
    }
    const surfKey = surfMain || (this.city?.surfaceAt ? this.city.surfaceAt(p.x, p.z) : 'asphalt');
    const surface = SURFACES[surfKey] || SURFACES.asphalt;
    s.surface = surfKey;
    s.surfaceLabel = surface.label;

    // ---------- dvigatel kuchi ----------
    const throttle = this.input.throttle;
    // uchirilish: 0–8 m/s da debriyaj sirpanadi → dvigatel quvvat diapazonida
    const launchRpm = (throttle > 0.5 && speedAbs < 8) ? Math.max(this.rpm, 2700) : this.rpm;
    let force = 0;
    if (this.shiftT <= 0) {
      const torque = this._torqueAt(launchRpm);
      force = throttle * torque * gearRatio * CAR.finalDrive * CAR.driveEff / this.wheelRadius;
      if (this.reverse) force = -Math.max(throttle, this.input.brake * 0.85) * torque
        * gearRatio * CAR.finalDrive * CAR.driveEff / this.wheelRadius * 0.9;
    }
    // sirpanish (aylanish) chegarasi: past tezlikda kuch cheklanadi
    const maxWheelForce = CAR.mass * 8.4;   // ≈0.85 g
    force = clamp(force, -maxWheelForce, maxWheelForce);
    if (!this.reverse && throttle < 0.02 && Math.abs(vLong) < 1.2) force = 0;

    // orqa g'ildiraklarga (RWD), oldingilar bo'sh
    vc.setWheelEngineForce(0, 0);
    vc.setWheelEngineForce(1, 0);
    vc.setWheelEngineForce(2, force * 0.5);
    vc.setWheelEngineForce(3, force * 0.5);

    // ---------- xizmat tormozi ----------
    // Muhim: Rapier'ning "wheel brake" kuchi g'ildirak kontakt nuqtasida juda
    // katta moment beradi va mashinani ag'darib yuboradi (real anti-dive yo'q).
    // Shuning uchun asosiy sekinlashish shassi darajasida (CG ga yaqin) beriladi,
    // g'ildirak tormozi esa faqat yengil "nosedive" effekti uchun qoladi.
    const brakeIn = this.input.brake;
    const decelMax = 9.6;                                 // ≈0.98 g (quruq asfalt)
    // orqaga rejimida tormoz pedali = orqaga yurish (mobil o'yin odatiy sxemasi)
    let brakeDecel = (this.reverse ? 0 : brakeIn) * decelMax * surface.brake;
    if (Math.abs(vLong) < 0.15) brakeDecel = 0;
    if (brakeDecel > 0) {
      const dir = vLong >= 0 ? -1 : 1;                    // harakatga qarshi
      body.addForce({
        x: fwd[0] * dir * brakeDecel * CAR.mass,
        y: 0,
        z: fwd[2] * dir * brakeDecel * CAR.mass,
      }, true);
    }
    // g'ildirak tormozi: kichik qiymat — kuzov oldiga engashadi, ag'darilmaydi
    const wheelBrake = (this.reverse ? 0 : brakeIn) * 12;
    const hold = (Math.abs(vLong) < 0.2 && brakeIn < 0.05 && throttle < 0.05) ? 90 : 0;
    for (let i = 0; i < 4; i++) vc.setWheelBrake(i, wheelBrake + hold);
    if (hand) {
      vc.setWheelBrake(2, CAR.handbrakeForce);
      vc.setWheelBrake(3, CAR.handbrakeForce);
      // qo'l tormozi ham sekinlashtiradi (orqa o'q)
      if (Math.abs(vLong) > 0.2) {
        const dir = vLong >= 0 ? -1 : 1;
        const d2 = 2.6 * surface.brake * Math.abs(vLong) / 12;
        body.addForce({ x: fwd[0] * dir * d2 * CAR.mass, y: 0, z: fwd[2] * dir * d2 * CAR.mass }, true);
      }
    }
    // sirt bo'yicha dumalash qarshiligi (maysa/tuproqda sekinroq)
    if (Math.abs(vLong) > 0.3) {
      const rr = (surface.roll ?? 0.015) * CAR.mass * 9.81 * (vLong >= 0 ? -1 : 1);
      body.addForce({ x: fwd[0] * rr, y: 0, z: fwd[2] * rr }, true);
    }
    // dvigatel tormozi (gaz qo'yib yuborilganda)
    if (throttle < 0.05 && brakeIn < 0.05 && Math.abs(vLong) > 3 && !hand) {
      const dir = vLong >= 0 ? -1 : 1;
      body.addForce({ x: fwd[0] * dir * 1.15 * CAR.mass, y: 0, z: fwd[2] * dir * 1.15 * CAR.mass }, true);
    }

    // ---------- rul ----------
    const speedRatio = clamp(speedAbs / 45, 0, 1);
    const maxSteer = CAR.maxSteerDeg * DEG * (1 - 0.62 * speedRatio);
    const targetSteer = this.input.steer * maxSteer;
    const steerResp = this.input.steer ? 7.5 : 10.5;
    this.steer = (this.steer ?? 0) + (targetSteer - (this.steer ?? 0)) * Math.min(1, dt * steerResp);
    vc.setWheelSteering(0, this.steer);
    vc.setWheelSteering(1, this.steer);
    this.wheelSteer[0] = this.wheelSteer[1] = this.steer;

    // ---------- aero / dumalash qarshiligi ----------
    if (Math.abs(vLong) > 0.1) {
      const drag = -CAR.dragK * surface.drag * vLong * Math.abs(vLong);
      body.addForce({ x: fwd[0] * drag, y: 0, z: fwd[2] * drag }, true);
    }

    // ---------- avtomobil kontrolleri + fizika qadami ----------
    vc.updateVehicle(dt);
    this.world.step(this.events);
    this._drainEvents();
    this.steps = (this.steps || 0) + 1;

    const np = body.translation();
    const nq = body.rotation();
    this.cur = { p: [np.x, np.y, np.z], q: { x: nq.x, y: nq.y, z: nq.z, w: nq.w } };

    if (this.gripLoss > 0) this.gripLoss -= dt;
    this._readState(dt);
  }

  // ------------------------- kolliziya hodisalari ------------------------
  _drainEvents() {
    const bodyChanged = this.events.drainCollisionEvents((h1, h2, started) => {
      if (!started) return;
      const mine = this.collider.handle;
      if (h1 !== mine && h2 !== mine) return;
      const v = this.body.linvel();
      const sp = Math.hypot(v.x, v.y, v.z);
      if (sp < 1.2) return;
      const dmg = clamp((sp - 1.2) * 2.6, 0, 34);
      this.state.damage = Math.min(100, this.state.damage + dmg);
      this.state.shake = Math.min(1, this.state.shake + clamp(sp * 0.06, 0.1, 1));
      this.gripLoss = Math.max(this.gripLoss, clamp(sp * 0.09, 0.25, 1.4));
      this.impacts.push({ speed: sp, damage: dmg });
      if (this.impacts.length > 8) this.impacts.shift();
    });
    return bodyChanged;
  }

  // ------------------------- holatni o'qish -----------------------------
  _readState(dt) {
    const s = this.state, vc = this.vc, body = this.body;
    if (!body) return;
    const p = body.translation(), q = body.rotation(), v = body.linvel();
    const fwd = quatRotate(q, 0, 0, -1);
    const right = quatRotate(q, 1, 0, 0);
    const up = quatRotate(q, 0, 1, 0);

    s.x = p.x; s.y = p.y; s.z = p.z;
    s.h = yawOf(q);
    s.vLong = v.x * fwd[0] + v.y * fwd[1] + v.z * fwd[2];
    s.vLat = v.x * right[0] + v.y * right[1] + v.z * right[2];
    s.speedKmh = Math.hypot(v.x, v.z) * 3.6;
    s.driftAngle = Math.abs(s.vLong) > 1.5 ? Math.atan2(s.vLat, Math.abs(s.vLong)) / DEG : 0;
    s.roll = Math.asin(clamp(right[1], -1, 1)) / DEG;   // chap/o'ng engash
    s.pitch = Math.asin(clamp(-fwd[1], -1, 1)) / DEG;

    // g'ildiraklar
    // ESLATMA: Rapier'ning wheelRotation() qiymati amalda 0 bo'lib qoladi,
    // shuning uchun aylanishni tezlikdan o'zimiz integrallaymiz (haqiqiy burchak).
    const r = this.wheelRadius || CAR.wheelRadius;
    const dSpin = (s.vLong / r) * dt;
    let contactCount = 0, suspSum = 0;
    for (let i = 0; i < 4; i++) {
      const w = s.wheels[i];
      w.contact = !!vc.wheelIsInContact(i);
      w.len = vc.wheelSuspensionLength(i) ?? CAR.restLength;
      // qo'l tormozi bosilganda orqa g'ildiraklar bloklanadi (aylanmaydi)
      const locked = (this.input.handbrake > 0.5 && i >= 2 && Math.abs(s.vLong) > 1.5)
        || (this.input.brake > 0.5 && Math.abs(s.vLong) > 2.5 && Math.abs(this.input.throttle) < 0.05);
      if (!locked) this.wheelSpin[i] = (this.wheelSpin[i] || 0) - dSpin;
      w.rot = this.wheelSpin[i] || 0;
      w.steer = this.wheelSteer[i] || 0;
      if (w.contact) contactCount++;
      suspSum += w.len;
    }
    s.contacts = contactCount;
    s.suspY = (CAR.restLength - suspSum / 4);
    s.slip = clamp(Math.abs(s.vLat) / 6 + (Math.abs(s.vLong) > 30 ? 0.15 : 0), 0, 1);
    const totalV = Math.hypot(s.vLong, s.vLat);
    this.skidRear = Math.abs(s.vLat) > 1.6 && totalV > 4.5;
    s.skid = this.skidRear;

    // g'ildirak vizual aylanishi (osma yo'li bilan birga)
    for (let i = 0; i < 4; i++) this.wheelRot[i] = s.wheels[i].rot;

    s.gearNum = this.reverse ? -1 : this.gear;
    s.gear = this.reverse ? 'R' : (Math.abs(s.vLong) < 0.3 && this.input.throttle < 0.05 ? 'N' : String(this.gear));
    s.rpm = Math.round(this.rpm);

    // ag'darilib qolsa — o'z-o'zini tiklash
    if (up[1] < 0.25) {
      this.flipT += dt;
      if (this.flipT > 2.0) this.reset();
    } else this.flipT = 0;

    // iqlim/chegara: shahar tashqarisiga chiqib ketmaslik
    const lim = (this.city?.radius || 600) * 1.02;
    if (Math.abs(p.x) > lim || Math.abs(p.z) > lim) {
      this.reset(clamp(p.x, -lim, lim) * 0.995, clamp(p.z, -lim, lim) * 0.995);
    }

    if (s.shake > 0) s.shake = Math.max(0, s.shake - dt * 1.7);
  }

  // ------------------------- asosiy step (tashqaridan) -------------------
  /**
   * @param {number} dt render kadr vaqti (s). Fizika har doim 1/60 qadamda.
   * @returns {number} interpolatsiya alfa (0..1)
   */
  step(dt) {
    if (!this.ready) return 0;
    const t0 = (typeof performance !== 'undefined' ? performance.now() : Date.now());
    this.accum += Math.min(dt, 0.2);          // katta sakrashlarni kesamiz
    let n = 0;
    while (this.accum >= this.day && n < this.maxSub) {
      this._substep(this.day);
      this.accum -= this.day;
      n++;
    }
    if (n === this.maxSub) this.accum = 0;    // orqada qolib ketmasin
    const t1 = (typeof performance !== 'undefined' ? performance.now() : Date.now());
    this.state.stepMs = this.state.stepMs * 0.9 + (t1 - t0) * 0.1;
    this.state.alpha = this.accum / this.day;
    return this.state.alpha;
  }

  /** render uchun interpolatsiyalangan transform */
  sample(out = {}) {
    const a = this.state.alpha ?? 0;
    const p0 = this.prev.p, p1 = this.cur.p;
    out.px = p0[0] + (p1[0] - p0[0]) * a;
    out.py = p0[1] + (p1[1] - p0[1]) * a;
    out.pz = p0[2] + (p1[2] - p0[2]) * a;
    // quaternion slerp (qisqa yo'l)
    const q0 = this.prev.q, q1 = this.cur.q;
    let cy = q0.x * q1.x + q0.y * q1.y + q0.z * q1.z + q0.w * q1.w;
    let s = 1;
    if (cy < 0) { cy = -cy; s = -1; }
    let k0, k1;
    if (cy > 0.9995) { k0 = 1 - a; k1 = a * s; }
    else {
      const th = Math.acos(cy), sn = Math.sin(th);
      k0 = Math.sin((1 - a) * th) / sn;
      k1 = Math.sin(a * th) / sn * s;
    }
    out.qx = q0.x * k0 + q1.x * k1;
    out.qy = q0.y * k0 + q1.y * k1;
    out.qz = q0.z * k0 + q1.z * k1;
    out.qw = q0.w * k0 + q1.w * k1;
    return out;
  }

  // ------------------------- tirbandlik (kinematik) ----------------------
  /** traffic.cars → kinematik jismlar; har qadamda pozitsiya uzatiladi */
  syncTraffic(cars = []) {
    if (!this.ready) return;
    const R = this.R, world = this.world;
    // yangi mashinalar uchun kollayder
    for (let i = 0; i < cars.length; i++) {
      const c = cars[i];
      if (!c._rb) {
        const rb = world.createRigidBody(
          R.RigidBodyDesc.kinematicPositionBased().setTranslation(c.obj.position.x, 0.72, c.obj.position.z),
        );
        const col = world.createCollider(
          R.ColliderDesc.cuboid(0.92, 0.62, 2.15).setFriction(0.7).setRestitution(0.15)
            .setActiveEvents(R.ActiveEvents.COLLISION_EVENTS),
          rb,
        );
        col.userData = { type: 'traffic' };
        c._rb = rb; c._col = col;
      }
      const yaw = c.obj.rotation.y;
      const q = quatFromAxis(0, 1, 0, yaw);
      c._rb.setNextKinematicTranslation({ x: c.obj.position.x, y: 0.72, z: c.obj.position.z });
      c._rb.setNextKinematicRotation(q);
    }
    this.traffic = cars;
  }

  // ------------------------- tiklash -------------------------------------
  reset(x = this.city?.spawn?.x ?? 0, z = this.city?.spawn?.z ?? 0, h = this.city?.spawnDir ?? 0) {
    if (!this.body) return;
    const r = this.wheelRadius || CAR.wheelRadius;
    const y = r + this.layout.restLength - this.layout.connY;
    const q = quatFromAxis(0, 1, 0, h);
    this.body.setTranslation({ x, y, z }, true);
    this.body.setRotation(q, true);
    this.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    this.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
    this.gear = 1; this.reverse = false; this.rpm = CAR.rpmIdle; this.shiftT = 0;
    this.prev = { p: [x, y, z], q: { ...q } };
    this.cur = { p: [x, y, z], q: { ...q } };
    this.accum = 0;
    this.flipT = 0;
    this._readState(0);
  }

  dispose() {
    if (!this.world) return;
    try { this.world.removeVehicleController(this.vc); } catch (e) { /* ignore */ }
    for (const c of this.traffic) { if (c._rb) { try { this.world.removeRigidBody(c._rb); } catch (e) { /* ignore */ } c._rb = null; } }
    try { this.world.free(); } catch (e) { /* ignore */ }
    this.world = null; this.ready = false;
  }
}
