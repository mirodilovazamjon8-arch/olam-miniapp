// Olam MAFIA — 3D sahna: marmar dumaloq stol, charm kreslolar, tungi/kunduzgi shahar,
// binafsha neon, qora mushuk maskot. Bosh sahifa (startHero) va o'yin xonasi (startRoom).
// Tunda qorong'i + oy nuri, tongda yorug' + quyosh. Otilgan/osilgan o'yinchi sahnadan yo'qoladi.
import * as THREE from '/pet/three.module.min.js';

const LOOKS = {
  business: { suit: 0x15121c, tie: 0x7c3aed }, doctor: { suit: 0xe9eef5, tie: 0x2b6cb0 },
  teacher: { suit: 0x5a3b26, tie: 0xd4a73c }, taxi: { suit: 0x1b1b1b, tie: 0xf2c200 }, student: { suit: 0x3b1f6e, tie: 0xe2e2e2 }
};
const SKIN = [0xf1d2b8, 0xe8c2a0, 0xd8aa82, 0xc99a74, 0x9c6b4a];
const HAIR = [0x16110d, 0x3b2416, 0x0b0b0b, 0x6b4a2b, 0x2a1a10];
const hash = s => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h };
const PRESET = {
  lobby: { bg: 0x0b0614, hemi: 0.6, sky: 0x6b4bb5, lamp: 36, neon: 15, sun: 0, moon: 0, day: 0, fog: 22 },
  night: { bg: 0x020309, hemi: 0.1, sky: 0x24305a, lamp: 4, neon: 4, sun: 0, moon: 1.4, day: 0, fog: 15 },
  day: { bg: 0x9a8cc0, hemi: 2.1, sky: 0xfff4e0, lamp: 30, neon: 2, sun: 3.6, moon: 0, day: 1, fog: 45 }
};
const presetOf = phase => phase === 'night' ? PRESET.night : ['discussion', 'vote', 'last', 'elimination', 'finished'].includes(phase) ? PRESET.day : PRESET.lobby;

function cityTexture(day) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d');
  const grd = g.createLinearGradient(0, 0, 0, 256);
  if (day) { grd.addColorStop(0, '#7cc4ff'); grd.addColorStop(1, '#ffe2b0') } else { grd.addColorStop(0, '#0a0618'); grd.addColorStop(1, '#2a1250') }
  g.fillStyle = grd; g.fillRect(0, 0, 512, 256);
  g.fillStyle = day ? '#fff7d6' : '#f5f0ff'; g.beginPath(); g.arc(420, 50, day ? 26 : 18, 0, 7); g.fill();
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let x = 0; x < 512;) {
    const w = 18 + rnd() * 40, h = 60 + rnd() * 150;
    g.fillStyle = day ? `hsl(${220 + rnd() * 40},18%,${42 + rnd() * 20}%)` : '#07040e'; g.fillRect(x, 256 - h, w, h);
    for (let wy = 256 - h + 6; wy < 250; wy += 9) for (let wx = x + 4; wx < x + w - 4; wx += 7)
      if (rnd() < (day ? 0.5 : 0.28)) { g.fillStyle = day ? 'rgba(200,230,255,.7)' : (rnd() < 0.7 ? 'rgba(255,214,140,.85)' : 'rgba(190,140,255,.9)'); g.fillRect(wx, wy, 3, 4) }
    x += w + 2;
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

function label(text, me) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d');
  g.font = 'bold 30px system-ui,sans-serif'; const w = Math.min(244, g.measureText(text).width + 28);
  g.fillStyle = me ? 'rgba(226,184,79,.95)' : 'rgba(12,6,24,.78)'; g.beginPath(); g.roundRect((256 - w) / 2, 8, w, 46, 23); g.fill();
  g.fillStyle = me ? '#1b0f00' : '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 128, 32, 230);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true })); s.scale.set(0.95, 0.24, 1); s.renderOrder = 5; return s;
}

function build(canvas, quality) {
  const high = quality !== 'low';
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: high, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, high ? 1.6 : 1));
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(PRESET.lobby.bg); scene.fog = new THREE.Fog(PRESET.lobby.bg, 9, 22);
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 60);
  const hemi = new THREE.HemisphereLight(PRESET.lobby.sky, 0x0a0612, 0.6); scene.add(hemi);
  const lamp = new THREE.SpotLight(0xffd79a, 36, 14, 0.62, 0.55, 1.4); lamp.position.set(0, 6.2, 0.4); scene.add(lamp, lamp.target);
  const neon = new THREE.PointLight(0xa855f7, 15, 11, 1.6); neon.position.set(-3.2, 2.4, -2.6); scene.add(neon);
  const neon2 = new THREE.PointLight(0x7c3aed, 9, 9, 1.6); neon2.position.set(3.4, 1.8, 1.6); scene.add(neon2);
  const sun = new THREE.DirectionalLight(0xffe6b8, 0); sun.position.set(2, 6, -6); scene.add(sun);
  const moon = new THREE.DirectionalLight(0x8fb0ff, 0); moon.position.set(-3, 5, -6); scene.add(moon);

  const marble = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
    g.fillStyle = '#ecebf0'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 26; i++) {
      g.strokeStyle = `rgba(${90 + Math.random() * 40},${80 + Math.random() * 30},${110 + Math.random() * 40},${0.08 + Math.random() * 0.22})`;
      g.lineWidth = 0.6 + Math.random() * 2.2; g.beginPath(); let x = Math.random() * 256, y = Math.random() * 256; g.moveTo(x, y);
      for (let k = 0; k < 6; k++) { x += (Math.random() - 0.4) * 70; y += (Math.random() - 0.5) * 70; g.lineTo(x, y) } g.stroke();
    }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const M = {
    gold: new THREE.MeshStandardMaterial({ color: 0xd4a73c, metalness: 1, roughness: 0.28, emissive: 0x2a1a00 }),
    leather: new THREE.MeshStandardMaterial({ color: 0x141118, roughness: 0.38, metalness: 0.15 }),
    marble: new THREE.MeshStandardMaterial({ map: marble, roughness: 0.18, metalness: 0.05 }),
    black: new THREE.MeshStandardMaterial({ color: 0x0b0a0f, roughness: 0.45, metalness: 0.1 })
  };
  const floor = new THREE.Mesh(new THREE.CircleGeometry(14, 48), new THREE.MeshStandardMaterial({ color: 0x0d0914, roughness: 0.32, metalness: 0.4 }));
  floor.rotation.x = -Math.PI / 2; scene.add(floor);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(3.6, 0.025, 8, 96), new THREE.MeshBasicMaterial({ color: 0xb06cff })); ring.rotation.x = Math.PI / 2; ring.position.y = 0.01; scene.add(ring);

  // Oyna: tungi va kunduzgi shahar ustma-ust, kunduzgisi shaffofligi bilan almashadi
  const winN = new THREE.Mesh(new THREE.PlaneGeometry(26, 10), new THREE.MeshBasicMaterial({ map: cityTexture(false), fog: false }));
  const winD = new THREE.Mesh(new THREE.PlaneGeometry(26, 10), new THREE.MeshBasicMaterial({ map: cityTexture(true), fog: false, transparent: true, opacity: 0 }));
  winN.position.set(0, 4, -9.5); winD.position.set(0, 4, -9.45); scene.add(winN, winD);
  for (let i = -5; i <= 5; i++) { const bar = new THREE.Mesh(new THREE.BoxGeometry(0.1, 10, 0.1), M.gold); bar.position.set(i * 2.5, 4, -9.4); scene.add(bar) }

  // Mushuk
  const cat = new THREE.Group(); cat.position.y = 0.98;
  const cb = new THREE.Mesh(new THREE.SphereGeometry(0.3, 20, 16), M.black); cb.scale.set(1, 0.85, 1.05); cb.position.y = 0.24; cat.add(cb);
  const ch = new THREE.Mesh(new THREE.SphereGeometry(0.22, 20, 16), M.black); ch.position.set(0, 0.6, 0.06); cat.add(ch);
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  for (const sx of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.17, 4), M.black); ear.position.set(sx * 0.12, 0.8, 0.04); ear.rotation.z = -sx * 0.25; cat.add(ear);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.048, 12, 10), eyeMat); eye.position.set(sx * 0.085, 0.63, 0.25); eye.scale.set(1, 1.25, 0.6); cat.add(eye);
  }
  const tail = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.04, 8, 20, Math.PI * 1.2), M.black); tail.position.set(0.18, 0.2, -0.22); tail.rotation.set(0, Math.PI / 2, 0.4); cat.add(tail);
  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.012, 6, 48), new THREE.MeshBasicMaterial({ color: 0xd4a73c })); halo.rotation.x = Math.PI / 2; halo.position.y = 0.02; cat.add(halo);
  scene.add(cat);

  return { renderer, scene, camera, hemi, lamp, neon, neon2, sun, moon, winD, cat, M, floor };
}

function makeFigure(S, p) {
  const h = hash(p.id), look = LOOKS[(p.avatar || '').split('-')[0]] || LOOKS.business, female = p.gender === 'ayol';
  const g = new THREE.Group(), mats = [];
  const mat = (color, extra = {}) => { const m = new THREE.MeshStandardMaterial({ color, roughness: 0.6, transparent: true, ...extra }); mats.push(m); return m };
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(female ? 0.18 : 0.2, 0.42, 4, 10), mat(look.suit)); body.position.set(0, 0.92, 0.1); g.add(body);
  const head = new THREE.Group(); head.position.set(0, 1.36, 0.06); g.add(head);
  head.add(new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 12), mat(SKIN[h % 5], { roughness: 0.7 })));
  const hm = mat(HAIR[(h >> 3) % 5], { roughness: 0.9 });
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.157, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), hm); cap.position.y = 0.02; head.add(cap);
  if (female) { const back = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.32, 0.1), hm); back.position.set(0, -0.08, 0.1); head.add(back) }
  const eyes = new THREE.Group(); head.add(eyes);
  for (const sx of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), mat(0x111111)); e.position.set(sx * 0.055, 0.02, -0.135); eyes.add(e) }
  const tie = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.22, 0.02), mat(look.tie, { emissive: 0x120620 })); tie.position.set(0, 1.0, -0.11); g.add(tie);
  return { g, head, eyes, mats, phase: (h % 100) / 16 };
}

export function startHero(canvas, { seats = 8, quality = 'high' } = {}) {
  const demo = Array.from({ length: seats }, (_, i) => ({ id: 'd' + i, name: '', avatar: ['business', 'doctor', 'teacher', 'taxi', 'student'][i % 5] + '-x', gender: i % 3 === 1 ? 'ayol' : 'erkak', alive: true }));
  const room = startRoom(canvas, { quality, labels: false });
  room.update({ players: demo, seats, phase: 'lobby' });
  return room;
}

export function startRoom(canvas, { quality = 'high', labels = true } = {}) {
  const S = build(canvas, quality), { renderer, scene, camera } = S;
  const furniture = new THREE.Group(); scene.add(furniture);
  let seatCount = 0, R = 1.5, seatPos = [];
  const people = new Map();
  let phase = 'lobby', prevPhase = 'lobby', target = presetOf('lobby'), focusId = '', talkId = '', meId = '';
  const cur = { ...PRESET.lobby };
  const bgCol = new THREE.Color(PRESET.lobby.bg), skyCol = new THREE.Color(PRESET.lobby.sky);

  function setSeats(n) {
    n = Math.max(5, Math.min(20, n | 0)); if (n === seatCount) return; seatCount = n;
    furniture.traverse(o => o.geometry?.dispose()); furniture.clear();
    R = 1.15 + n * 0.075;
    const top = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 0.12, 64), S.M.marble); top.position.y = 0.92; furniture.add(top);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(R, 0.045, 10, 72), S.M.gold); rim.rotation.x = Math.PI / 2; rim.position.y = 0.92; furniture.add(rim);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.5, 0.86, 24), S.M.gold); leg.position.y = 0.43; furniture.add(leg);
    const seatGeo = new THREE.BoxGeometry(0.62, 0.14, 0.6), backGeo = new THREE.BoxGeometry(0.66, 0.92, 0.12), trimGeo = new THREE.BoxGeometry(0.68, 0.03, 0.14);
    seatPos = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2, d = R + 0.62;
      const chair = new THREE.Group(); chair.position.set(Math.sin(a) * d, 0, Math.cos(a) * d); chair.rotation.y = a;
      const s = new THREE.Mesh(seatGeo, S.M.leather); s.position.y = 0.5; chair.add(s);
      const b = new THREE.Mesh(backGeo, S.M.leather); b.position.set(0, 0.95, 0.28); chair.add(b);
      const t = new THREE.Mesh(trimGeo, S.M.gold); t.position.set(0, 1.42, 0.28); chair.add(t);
      furniture.add(chair); seatPos.push({ pos: chair.position.clone(), rot: a });
    }
    people.forEach(o => place(o));
  }
  function place(o) {
    const sp = seatPos[o.seat]; if (!sp) { o.fig.g.visible = false; return }
    o.fig.g.visible = true; o.fig.g.position.copy(sp.pos); o.fig.g.rotation.y = sp.rot; o.baseY = 0;
    if (o.ring) { o.ring.position.set(sp.pos.x * 0.86, 0.02, sp.pos.z * 0.86) }
  }
  function remove(o) {
    scene.remove(o.fig.g); o.fig.g.traverse(x => { x.geometry?.dispose(); if (x.material?.map) x.material.map.dispose() });
    o.fig.mats.forEach(m => m.dispose()); if (o.ring) { scene.remove(o.ring); o.ring.geometry.dispose() } people.delete(o.id);
  }

  function update({ players = [], seats, phase: ph = 'lobby', me = '', focus = '', talk = '' }) {
    prevPhase = phase; phase = ph; target = presetOf(ph); focusId = focus || ''; talkId = talk || ''; meId = me;
    setSeats(seats || players.length);
    const seen = new Set();
    players.forEach((p, i) => {
      seen.add(p.id); let o = people.get(p.id);
      if (!o) {
        if (p.alive === false) return; // o'yin o'rtasida kirsa, o'lganlar ko'rsatilmaydi
        const fig = makeFigure(S, p); scene.add(fig.g);
        o = { id: p.id, fig, seat: i, state: 'in', t: 0, alive: true };
        if (labels && p.name) { o.label = label(p.name.replace(/ ?🤖$/, '') + (p.id === me ? ' (siz)' : ''), p.id === me); o.label.position.set(0, 1.72, 0.06); fig.g.add(o.label) }
        if (p.id === me) { o.ring = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.03, 8, 40), new THREE.MeshBasicMaterial({ color: 0xe2b84f, transparent: true })); o.ring.rotation.x = Math.PI / 2; scene.add(o.ring) }
        people.set(p.id, o); place(o);
      }
      if (o.seat !== i) { o.seat = i; place(o) }
      if (o.alive && p.alive === false && o.state === 'in') {
        // Osish: ovoz natijasidan keyin; aks holda tunda otilgan
        o.state = (prevPhase === 'elimination' || ph === 'elimination') ? 'hanged' : 'shot'; o.t = 0; o.alive = false;
      }
      if (o.label) o.label.material.opacity = p.online === false ? 0.45 : 1;
    });
    people.forEach(o => { if (!seen.has(o.id) && o.state === 'in') { o.state = 'left'; o.t = 0 } });
  }

  let w = 0, h = 0, running = true, raf = 0, last = performance.now(), t0 = last;
  const camPos = new THREE.Vector3(0, 4, 8), camLook = new THREE.Vector3(0, 0.95, 0), tmp = new THREE.Vector3(), tmpL = new THREE.Vector3();
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.motion === 'low';
  function size() {
    const r = canvas.getBoundingClientRect(); const nw = Math.max(1, r.width | 0), nh = Math.max(1, r.height | 0);
    if (nw === w && nh === h) return; w = nw; h = nh; renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.fov = w / h < 0.9 ? 50 : 40; camera.updateProjectionMatrix();
  }
  function frame(now) {
    if (!running) return; raf = requestAnimationFrame(frame); size();
    const dt = Math.min(0.05, (now - last) / 1000); last = now; const t = (now - t0) / 1000, k = 1 - Math.exp(-dt * 2.2);
    // Yorug'lik silliq o'tadi
    for (const key of ['hemi', 'lamp', 'neon', 'sun', 'moon', 'day', 'fog']) cur[key] += (target[key] - cur[key]) * k;
    bgCol.lerp(tmpColor.set(target.bg), k); skyCol.lerp(tmpColor.set(target.sky), k);
    scene.background.copy(bgCol); scene.fog.color.copy(bgCol); scene.fog.far = cur.fog;
    S.hemi.intensity = cur.hemi; S.hemi.color.copy(skyCol); S.lamp.intensity = cur.lamp; S.sun.intensity = cur.sun; S.moon.intensity = cur.moon;
    S.neon.intensity = cur.neon + Math.sin(t * 2.2) * cur.neon * 0.2; S.neon2.intensity = cur.neon * 0.6; S.winD.material.opacity = cur.day; S.floor.material.color.copy(floorNight).lerp(floorDay, cur.day);
    // Kamera: odatda aylanadi; ovoz natijasi / oxirgi so'zda o'sha o'yinchiga yaqinlashadi
    const fo = focusId && people.get(focusId), dist = (camera.aspect < 0.9 ? 7.2 : 5.6) + R * 1.1;
    if (fo && fo.fig.g.visible && seatPos[fo.seat]) {
      const sp = seatPos[fo.seat].pos;
      tmp.set(sp.x * -0.35, 2.2, Math.max(-5, sp.z * -0.35)); tmpL.set(sp.x, 1.25, sp.z);
    } else {
      const ang = Math.sin(t * (reduce ? 0.03 : 0.09)) * 0.75; tmp.set(Math.sin(ang) * dist, 3.3 + R * 0.35 + Math.sin(t * 0.3) * 0.12, Math.cos(ang) * dist); tmpL.set(0, 0.9, 0);
    }
    camPos.lerp(tmp, k * 1.3); camLook.lerp(tmpL, k * 1.3); camera.position.copy(camPos); camera.lookAt(camLook);
    S.cat.rotation.y = Math.sin(t * 0.6) * 0.5; S.cat.position.y = 0.98 + Math.abs(Math.sin(t * 1.6)) * 0.03;
    // Odamlar
    const night = phase === 'night';
    people.forEach(o => {
      const f = o.fig;
      if (o.state === 'in') {
        const talking = o.id === talkId || (phase === 'last' && o.id === focusId);
        const nod = night ? 0.55 : talking ? Math.sin(t * 9) * 0.08 : 0;
        f.head.rotation.x += ((night ? 0.55 : 0) + nod - f.head.rotation.x) * k * 3;
        f.head.rotation.y = night ? 0 : Math.sin(t * 0.7 + f.phase) * 0.35;
        f.eyes.scale.y = night || (Math.sin(t * 1.3 + f.phase * 3) > 0.985) ? 0.15 : 1; // uxlash / ko'z qisish
        f.g.position.y = talking ? Math.abs(Math.sin(t * 6)) * 0.02 : 0;
      } else {
        o.t += dt; const p = Math.min(1, o.t / 1.4);
        if (o.state === 'shot') { f.g.rotation.x = -p * 1.2; f.g.position.y = -p * 0.5 }
        else if (o.state === 'hanged') { f.g.position.y = p * 1.6; f.head.rotation.x = 0.6 * p }
        else f.g.position.y = -p * 0.3;
        f.mats.forEach(m => m.opacity = 1 - p); if (o.label) o.label.material.opacity = 1 - p;
        if (o.ring) o.ring.material.opacity = 1 - p;
        if (p >= 1) remove(o);
      }
    });
    if (meId && people.get(meId)?.ring) people.get(meId).ring.rotation.z = t;
    renderer.render(scene, camera);
  }
  const tmpColor = new THREE.Color(), floorNight = new THREE.Color(0x0d0914), floorDay = new THREE.Color(0x6a5a80);
  raf = requestAnimationFrame(frame);
  const vis = () => { if (document.hidden) stop(); else resume() };
  document.addEventListener('visibilitychange', vis);
  function stop() { running = false; cancelAnimationFrame(raf) }
  function resume() { if (!running) { running = true; last = performance.now(); raf = requestAnimationFrame(frame) } }
  return {
    update, stop, resume,
    dispose() { stop(); document.removeEventListener('visibilitychange', vis); people.forEach(remove); renderer.dispose(); scene.traverse(o => o.geometry?.dispose()) }
  };
}
