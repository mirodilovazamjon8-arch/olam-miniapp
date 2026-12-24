// Olam maskoti: qora mushuk boshi, oq oval ko‘zlar, neon chekka nuri + ixtiyoriy aksessuar.
import * as THREE from 'three';
import { neonMaterial } from './materials.js';

const G = {
  body: new THREE.SphereGeometry(1, 28, 20),
  ear: new THREE.ConeGeometry(0.36, 0.78, 18),
  eye: new THREE.SphereGeometry(0.27, 18, 14)
};
const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
const gold = () => new THREE.MeshStandardMaterial({ color: '#ffc44d', metalness: 0.9, roughness: 0.25, emissive: '#ff9a1a', emissiveIntensity: 0.45 });
const glowMat = c => new THREE.MeshBasicMaterial({ color: c, toneMapped: false });

// Aksessuarlar bosh koordinatalarida (bosh radiusi ≈ 1)
function accessory(id) {
  const g = new THREE.Group();
  if (id === 'crown') {
    const m = gold();
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.52, 0.3, 10, 1, true), m); band.material.side = THREE.DoubleSide;
    g.add(band);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2, c = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.32, 8), m);
      c.position.set(Math.cos(a) * 0.48, 0.28, Math.sin(a) * 0.48); g.add(c);
      const gem = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), glowMat(i % 2 ? '#ff4fd8' : '#38d9ff'));
      gem.position.set(Math.cos(a) * 0.52, 0, Math.sin(a) * 0.52); g.add(gem);
    }
    g.position.set(0, 0.98, -0.05);
  } else if (id === 'glasses') {
    const lens = new THREE.MeshStandardMaterial({ color: '#10061f', metalness: 0.6, roughness: 0.1, transparent: true, opacity: 0.82, emissive: '#5a1fb0', emissiveIntensity: 0.35 });
    const frame = glowMat('#c08bff');
    for (const sx of [-1, 1]) {
      const l = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.3, 0.06), lens); l.position.set(0.38 * sx, 0, 0); g.add(l);
      const f = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.04, 0.07), frame); f.position.set(0.38 * sx, 0.16, 0); g.add(f);
    }
    const br = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.05, 0.05), frame); br.position.y = 0.06; g.add(br);
    g.position.set(0, 0.5, 0.92); g.rotation.x = -0.55;
  } else if (id === 'horns') {
    const m = new THREE.MeshStandardMaterial({ color: '#ff3d6e', roughness: 0.35, emissive: '#ff1f4f', emissiveIntensity: 0.6 });
    for (const sx of [-1, 1]) {
      const h = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.6, 12), m);
      h.position.set(0.26 * sx, 1.05, 0.2); h.rotation.set(0.5, 0, -0.35 * sx); g.add(h);
    }
  } else if (id === 'halo') {
    const h = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.06, 10, 40), glowMat('#ffe9a6'));
    h.rotation.x = Math.PI / 2; h.position.y = 1.55; g.add(h); g.userData.bob = h;
  } else if (id === 'party') {
    const c = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.85, 20), new THREE.MeshStandardMaterial({ color: '#ff4fd8', roughness: 0.4, emissive: '#c0249e', emissiveIntensity: 0.5 }));
    const pom = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), glowMat('#ffe14d'));
    pom.position.y = 0.47; c.add(pom);
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.04, 8, 24), glowMat('#38d9ff'));
    band.rotation.x = Math.PI / 2; band.position.y = -0.3; c.add(band);
    c.position.set(0.12, 1.25, 0); c.rotation.z = -0.25; g.add(c);
  } else if (id === 'headset') {
    const m = new THREE.MeshStandardMaterial({ color: '#1a1030', metalness: 0.7, roughness: 0.3 });
    const arc = new THREE.Mesh(new THREE.TorusGeometry(0.98, 0.07, 10, 36, Math.PI), m); arc.position.y = 0.1; g.add(arc);
    for (const sx of [-1, 1]) {
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.2, 20), m);
      cup.rotation.z = Math.PI / 2; cup.position.set(0.98 * sx, 0.1, 0); g.add(cup);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.035, 8, 24), glowMat('#38d9ff'));
      ring.rotation.y = Math.PI / 2; ring.position.set(1.09 * sx, 0.1, 0); g.add(ring);
    }
  }
  return g;
}

export function makeMascot(rimColor = '#9b5cff', acc = 'none') {
  const group = new THREE.Group();
  const mat = neonMaterial({ color: '#0b0712', useVColor: false, rimColor, rim: 1.6, glow: 0.02, roughness: 0.42, metalness: 0.2 });
  const body = new THREE.Mesh(G.body, mat);
  body.scale.set(1, 0.86, 1.08);
  group.add(body);
  for (const sx of [-1, 1]) {
    const ear = new THREE.Mesh(G.ear, mat);
    ear.position.set(0.56 * sx, 0.72, -0.12);
    ear.rotation.set(-0.15, 0, -0.38 * sx);
    group.add(ear);
  }
  const eyes = [];
  for (const sx of [-1, 1]) {
    const e = new THREE.Mesh(G.eye, eyeMat);
    e.position.set(0.4 * sx, 0.52, 0.8);
    e.scale.set(0.95, 1.35, 0.5);
    e.rotation.set(-0.85, 0.28 * sx, 0);
    group.add(e); eyes.push(e);
  }
  let accG = null;
  const setAcc = id => {
    if (accG) { group.remove(accG); accG.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } }); accG = null; }
    if (id && id !== 'none') { accG = accessory(id); group.add(accG); }
  };
  setAcc(acc);
  let blinkT = 2 + Math.random() * 3, t = 0;
  return {
    group, mat, eyes,
    setRim(c) { mat.userData.u.uRimColor.value.set(c); },
    setAcc,
    tick(dt) {                       // ko‘z qisish + halo tebranishi
      t += dt; blinkT -= dt;
      const k = blinkT < 0.12 && blinkT > 0 ? 0.15 : 1;
      if (blinkT < 0) blinkT = 2.5 + Math.random() * 4;
      for (const e of eyes) e.scale.y = 1.35 * k;
      const bob = accG?.userData.bob; if (bob) bob.position.y = 1.55 + Math.sin(t * 3) * 0.06;
    },
    dispose() { setAcc('none'); mat.dispose(); }
  };
}
