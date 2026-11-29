import { THREE, box, cyl, sph, human, loadModel, beep, vibrate } from '../engine/stage.js';
import { floor, clamp, rnd } from './util.js';

export async function setup(g) {
  const { scene, camera, hud, t, U, stage } = g;
  floor(scene, 0xb9a98c, 30, 30);
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(6, 6, 4.2, 32, 1, true), new THREE.MeshStandardMaterial({ color: 0xe4eef5, side: THREE.BackSide, roughness: 1 }));
  wall.position.y = 2.1; scene.add(wall);
  const ceil = new THREE.Mesh(new THREE.CircleGeometry(6, 32), new THREE.MeshStandardMaterial({ color: 0xcfd9e0 })); ceil.rotation.x = Math.PI / 2; ceil.position.y = 4.2; scene.add(ceil);

  // iğ: tavandan ip + gövde + delik
  const SP = new THREE.Vector3(0, 1.4, -1.35);
  const spin = new THREE.Group(); spin.position.copy(SP); scene.add(spin);
  const rope = cyl(0.008, 0.008, 4.2 - 1.4 - 0.28, 0xcfc4a8, 6); rope.position.set(SP.x, (4.2 + 1.4 + 0.28) / 2, SP.z); scene.add(rope);
  const prof = []; for (let i = 0; i <= 12; i++) { const u = i / 12; prof.push(new THREE.Vector2(0.015 + 0.075 * Math.sin(Math.PI * Math.pow(u, 0.9)), (u - 0.5) * 0.56)); }
  const body = new THREE.Mesh(new THREE.LatheGeometry(prof, 24), new THREE.MeshStandardMaterial({ color: 0xefe4c6, roughness: 0.5 }));
  spin.add(body);
  const holeMat = new THREE.MeshBasicMaterial({ color: 0x120c06 });
  for (const s of [1, -1]) { const h = new THREE.Mesh(new THREE.CircleGeometry(0.03, 20), holeMat); h.position.z = 0.0 + s * 0.077; h.rotation.y = s > 0 ? 0 : Math.PI; spin.add(h); }
  const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.16, 16), holeMat); hole.rotation.x = Math.PI / 2; spin.add(hole);

  // rakipler (daire)
  const rivals = [];
  const cols = [0xa83a2a, 0x2d8f5a, 0x8a5ac8];
  const angs = [-0.95, 0.95, Math.PI];
  for (let i = 0; i < 3; i++) {
    const h = human({ shirt: cols[i], pants: 0x333333, hood: true });
    const a = angs[i]; const R = 1.5;
    h.position.set(SP.x + Math.sin(a) * R, 0, SP.z + Math.cos(a) * R);
    h.lookAt(SP.x, 0, SP.z); h.rotation.x = 0; h.rotation.z = 0;
    h.armR.rotation.x = -1.35; h.armL.visible = false;
    scene.add(h); rivals.push({ h, next: rnd(1, 2.5) });
  }

  // mızrak (model) — oyuncunun elinde
  const spear = await loadModel('models/nuqluqtuk.glb', { size: 0.95, color: 0xd9a066, rough: 0.6 });
  // model uzun ekseni Y: z eksenine yatır
  const spearRoot = new THREE.Group(); spear.rotation.x = -Math.PI / 2; spearRoot.add(spear); camera.add(spearRoot);
  spear.traverse((o) => { if (o.isMesh) { o.material.emissive = new THREE.Color(0x3a2208); } });
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.07, 10), new THREE.MeshStandardMaterial({ color: 0xcfd8de, metalness: 0.7, roughness: 0.3 })); tip.rotation.x = -Math.PI / 2; tip.position.z = -0.5; spearRoot.add(tip);
  spearRoot.position.set(0.28, -0.22, -0.55);

  camera.fov = 58; camera.updateProjectionMatrix();
  camera.position.set(0, 0, 0); stage.rig.position.set(0, 1.5, 0); camera.rotation.x = -0.03;
  const camBase = new THREE.Vector3(0, 1.5, 0);

  let ax = 0, ay = 0, phi = 0, om = 2, round = 0, running = false, me = 0, them = 0, thrust = 0, cooldown = 0, msgT = 0;
  const cross = document.createElement('div'); cross.className = 'cross'; g.stage.container.parentElement.appendChild(cross);
  g.onCleanup(() => cross.remove());
  const dom = stage.renderer.domElement;
  const drag = (e) => { if (e.buttons || e.pointerType === 'touch') { ax = clamp(ax + e.movementX * 0.006, -1, 1); ay = clamp(ay - e.movementY * 0.006, -1, 1); } };
  let lx = 0, ly = 0;
  dom.addEventListener('pointerdown', (e) => { lx = e.clientX; ly = e.clientY; });
  dom.addEventListener('pointermove', (e) => { if (e.pressure > 0 || e.buttons) { ax = clamp(ax + (e.clientX - lx) * 0.004, -1, 1); ay = clamp(ay - (e.clientY - ly) * 0.004, -1, 1); lx = e.clientX; ly = e.clientY; } });

  function score() { hud.score(`${t({ tr: 'Sen', en: 'You' })} ${me} – ${them} ${t({ tr: 'Rakipler', en: 'Rivals' })}`); }
  function holeInfo() {
    const hw = new THREE.Vector3(SP.x + Math.sin(swayT * 1.7) * 0.03, SP.y, SP.z);
    return hw;
  }
  let swayT = 0;
  function point(winner) {
    running = false;
    winner === 'me' ? me++ : them++;
    beep(winner === 'me' ? 700 : 220, 0.3); vibrate(60); score();
    hud.info(winner === 'me' ? t({ tr: 'Mızrağın deliğe girdi! +1', en: 'Your spear is in the hole! +1' }) : t({ tr: 'Bir rakip deliği buldu.', en: 'A rival hit the hole.' }));
    if (me >= 3 || them >= 3) return g.after(() => g.finish({ win: me >= 3, text: `${me} – ${them}` }), 900);
    g.after(() => { om = rnd(1.5, 2.4) * (Math.random() < 0.5 ? -1 : 1); running = true; hud.info(''); }, 1200);
  }
  function doThrust() {
    if (!running || cooldown > 0) return;
    cooldown = 0.55; thrust = 0.001;
    g.after(() => {
      if (!running) return;
      const c = Math.cos(phi);
      const aimOk = Math.hypot(ax - 0, ay - 0) < 0.32; // nişan merkez
      const facing = Math.abs(c) > Math.cos(0.26);
      if (aimOk && facing) point('me');
      else { beep(1200, 0.05, 'square', 0.1); om += (om > 0 ? 0.3 : -0.3); }
    }, 130);
  }

  g.frame((dt) => {
    swayT += dt;
    if (cooldown > 0) cooldown -= dt;
    if (running) {
      phi += om * dt; om = clamp(om * (1 - 0.05 * dt), -3.2, 3.2); if (Math.abs(om) < 1.4) om = Math.sign(om || 1) * 1.4;
      for (const r of rivals) {
        r.next -= dt; if (r.next <= 0) {
          r.next = rnd(0.9, 2.4); beep(900 + Math.random() * 400, 0.04, 'square', 0.07);
          const c = Math.abs(Math.cos(phi)); if (c > Math.cos(0.26) && Math.random() < 0.22) { point('them'); break; }
        }
      }
    }
    spin.rotation.y = phi; spin.position.x = SP.x + Math.sin(swayT * 1.7) * 0.03; spin.position.z = SP.z + Math.sin(swayT * 1.1) * 0.02;
    // mızrak: nişan noktasına yönelir, hamlede ileri gider
    if (thrust > 0) { thrust += dt * 7; if (thrust >= 1) thrust = 0; }
    const k = thrust > 0 ? Math.sin(Math.min(1, thrust) * Math.PI) : 0;
    spearRoot.position.set(0.28 - ax * 0.12, -0.22 + ay * 0.08, -0.55 - k * 0.55);
    spearRoot.rotation.set(0.0 + ay * 0.08, -0.25 - ax * 0.12 + 0.0, 0);
    cross.style.transform = `translate(${ax * 22}vmin, ${-ay * 22}vmin)`;
    stage.rig.position.copy(camBase);
  });

  return {
    start() {
      hud.button(t({ tr: '🔱 SAPLA!', en: '🔱 THRUST!' }), { tap: doThrust, cls: 'big wide' });
      om = rnd(1.5, 2.2); phi = 0; me = 0; them = 0; score(); running = true;
      hud.info(t({ tr: 'Sürükleyerek nişan al', en: 'Drag to aim' }));
    },
  };
}
