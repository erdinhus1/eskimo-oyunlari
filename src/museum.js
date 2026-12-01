import { THREE, Stage, loadModel, box, cyl, sph, labelSprite, plaque, audio } from './engine/stage.js';
import { Hud } from './engine/hud.js';
import { Gyro, lockLandscape } from './engine/gyro.js';
import { pushLayer, closeTop } from './engine/nav.js';
import { GAMES } from './games/meta.js';
import { playGame } from './games/runner.js';
import { comics as COMICS, models as MODELS } from './data.js';
import { buildSky, buildSnow, buildIgloo, buildInuksuk, startAmbient, stopAmbient, footstep, chime } from './scenery.js';

const MODEL_STYLE = {
  'bench-reach': { color: 0x7a4a24, size: 0.7 }, 'ear-lift': { color: 0x3d4650, size: 0.9, metal: 0.6, rough: 0.4 },
  'hand-pull': { color: 0xeadfc0, size: 0.9 }, 'imilugtaq': { color: 0xefe4c6, size: 0.95 }, 'nuqluqtuk': { color: 0x7a5a3a, size: 1.3 },
};
const XS = [-10, -5, 0, 5, 10];

export async function openMuseum({ lang = 'tr', onClose } = {}) {
  const t = (o) => (o && (o[lang] || o.tr)) || '';
  const L = {
    tr: { title: 'Eskimo Oyunları Müzesi', models: '3D Modeller', comics: 'Çizgi Romanlar', play: 'Oyna', close: 'Kapat', vr: '🕶 VR', gyro: '🧭 Jiroskop', hintVr: 'Telefonu Cardboard gözlüğe tak • Bir noktaya 1,5 sn bak: ışınlan / oyuna gir • Çıkış: geri tuşu', hintMove: 'Sol: yürü · Sağ: bak · Dokun: bilgi', loading: 'Müze yükleniyor…', tools: 'Araçlar' },
    en: { title: 'Eskimo Games Museum', models: '3D Models', comics: 'Comics', play: 'Play', close: 'Close', vr: '🕶 VR', gyro: '🧭 Gyro', hintVr: 'Insert the phone into a Cardboard viewer • Gaze 1.5 s: teleport / enter a game • Exit: back button', hintMove: 'Left: walk · Right: look · Tap: info', loading: 'Loading museum…', tools: 'Equipment' },
  }[lang];

  const wrap = document.createElement('div'); wrap.className = 'game';
  wrap.innerHTML = '<div class="game-view"></div><div class="hud"></div>';
  document.body.appendChild(wrap);
  let closed = false, vrOn = false, useGyro = false;
  const gyro = new Gyro();
  const stage = new Stage(wrap.querySelector('.game-view'), { bg: 0x0b1f33, fov: 70 });
  const hudEl = wrap.querySelector('.hud');
  const hud = new Hud(hudEl, { onExit: () => closeTop() });
  hud.title('🏛 ' + L.title);
  const { scene, camera, rig } = stage;

  const hardClose = () => {
    if (closed) return; closed = true; stopAmbient(); gyro.stop(); lockLandscape(false);
    stage.dispose(); wrap.remove(); onClose && onClose();
  };
  pushLayer(hardClose);

  // ---------- Salon ----------
  const HX = 14, HZ = 8, HY = 5;
  const tile = document.createElement('canvas'); tile.width = tile.height = 128;
  { const x = tile.getContext('2d'); x.fillStyle = '#e8f3fb'; x.fillRect(0, 0, 128, 128); x.fillStyle = '#d4e7f4'; x.fillRect(0, 0, 64, 64); x.fillRect(64, 64, 64, 64); }
  const ft = new THREE.CanvasTexture(tile); ft.wrapS = ft.wrapT = THREE.RepeatWrapping; ft.repeat.set(HX * 2 / 2, HZ * 2 / 2); ft.colorSpace = THREE.SRGBColorSpace;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(HX * 2, HZ * 2), new THREE.MeshStandardMaterial({ map: ft, roughness: 0.25, metalness: 0.08 }));
  floor.rotation.x = -Math.PI / 2; floor.userData.floor = true; scene.add(floor);
  const wallMat = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.95 });
  const mk = (w, h, d, x, y, z, c) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat(c)); m.position.set(x, y, z); scene.add(m); return m; };
  mk(HX * 2, HY, 0.3, 0, HY / 2, -HZ - 0.15, 0xeaf4fa); mk(HX * 2, HY, 0.3, 0, HY / 2, HZ + 0.15, 0xdcebf5);
  mk(0.3, HY, HZ * 2, -HX - 0.15, HY / 2, 0, 0xd4e6f2); mk(0.3, HY, HZ * 2, HX + 0.15, HY / 2, 0, 0xd4e6f2);
  // tavan: ortası cam (gökyüzü ve kuzey ışıkları görünür)
  const GX = 9, GZ = 4.8;
  mk(HX - GX, 0.3, HZ * 2, -(HX + GX) / 2, HY + 0.15, 0, 0x1f3f5c); mk(HX - GX, 0.3, HZ * 2, (HX + GX) / 2, HY + 0.15, 0, 0x1f3f5c);
  mk(GX * 2, 0.3, HZ - GZ, 0, HY + 0.15, (HZ + GZ) / 2, 0x1f3f5c); mk(GX * 2, 0.3, HZ - GZ, 0, HY + 0.15, -(HZ + GZ) / 2, 0x1f3f5c);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(GX * 2, GZ * 2), new THREE.MeshBasicMaterial({ color: 0x9fd6ff, transparent: true, opacity: 0.07, side: THREE.DoubleSide, depthWrite: false }));
  glass.rotation.x = Math.PI / 2; glass.position.y = HY; scene.add(glass);
  for (const x of [-12, 12]) { const s = box(0.5, 0.04, HZ * 2 - 2, 0xffffff, { emissive: 0xcfe9ff, emissiveIntensity: 1.2 }); s.position.set(x, HY - 0.02, 0); scene.add(s); }
  for (const z of [-HZ + 1.2, HZ - 1.2]) { const s = box(GX * 2, 0.04, 0.4, 0xffffff, { emissive: 0xcfe9ff, emissiveIntensity: 1.2 }); s.position.set(0, HY - 0.02, z); scene.add(s); }
  const sky = buildSky(scene); const snow = buildSnow(scene);
  buildIgloo(scene, -11.2, 4.6, { face: Math.PI / 2 }); buildIgloo(scene, 11.2, 4.6, { face: Math.PI / 2 });
  buildInuksuk(scene, -3.6, 5.2, 0.2); buildInuksuk(scene, 3.6, 5.2, -0.2);
  const hemi = scene.children.find((o) => o.isHemisphereLight);
  const rug = box(HX * 2 - 4, 0.012, 3.2, 0x1d4f7a); rug.position.set(0, 0.008, 0.4); scene.add(rug);
  // zemin şeritleri
  for (const z of [3.6, -5.0]) { const st = box(HX * 2 - 2, 0.012, 0.06, 0x7fd6ff, { emissive: 0x2a7fb5 }); st.position.set(0, 0.01, z); scene.add(st); }

  const banner = (text, w, h, x, y, z, ry) => {
    const c = document.createElement('canvas'); c.width = 1024; c.height = Math.round(1024 * h / w);
    const g = c.getContext('2d'); const gr = g.createLinearGradient(0, 0, c.width, 0); gr.addColorStop(0, '#0d2d47'); gr.addColorStop(1, '#2a7fb5');
    g.fillStyle = gr; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#fff'; g.font = '800 ' + Math.round(c.height * 0.46) + 'px system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, c.width / 2, c.height / 2 + 4);
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tx })); m.position.set(x, y, z); m.rotation.y = ry; scene.add(m);
  };
  banner('❄ ' + L.title, 9, 1.2, 0, 3.3, HZ - 0.02, Math.PI);
  banner(L.comics, 6, 0.8, 0, 4.45, -HZ + 0.03, 0);

  // ---------- Sergiler ----------
  const orbs = [], exhibits = [], spinners = [];
  const pedZ = -1.2;

  function orb(gameId, x, z) {
    const meta = GAMES.find((g) => g.id === gameId);
    const grp = new THREE.Group(); grp.position.set(x, 0, z);
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.55, 32), new THREE.MeshBasicMaterial({ color: 0xffb24a, side: THREE.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.02; grp.add(ring);
    const o = new THREE.Mesh(new THREE.IcosahedronGeometry(0.2, 1), new THREE.MeshStandardMaterial({ color: 0xffb24a, emissive: 0xff8a1a, emissiveIntensity: 0.9, roughness: 0.3 }));
    o.position.y = 1.0; o.userData = { game: gameId, orb: true }; grp.add(o);
    const lab = labelSprite(`▶ ${meta.title}`, { w: 512, h: 112, size: 52, scale: 0.55 }); lab.position.y = 1.45; grp.add(lab);
    const hit = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 2, 12), new THREE.MeshBasicMaterial({ visible: false })); hit.position.y = 1; hit.userData = { game: gameId, orb: true }; grp.add(hit);
    scene.add(grp); orbs.push(o, hit); spinners.push({ o, base: 1.0 });
  }

  function info(kind, id) {
    if (kind === 'model') { const m = MODELS.find((x) => x.id === id); const gm = GAMES.find((g) => g.model === id); return { title: m ? m.title : id, text: gm ? t(gm.rules) : '', game: gm && gm.id }; }
    const c = COMICS.find((x) => x.id === id); const gm = GAMES.find((g) => g.comic === id);
    return { title: c.title, text: (c.sub ? t(c.sub) + '. ' : '') + L.tools + ': ' + t(c.tools) + '. ' + (gm ? t(gm.how) : ''), game: gm && gm.id };
  }

  const pending = [];
  MODELS.forEach((m, i) => {
    const x = XS[i], st = MODEL_STYLE[m.id] || {};
    const ped = cyl(0.55, 0.62, 0.9, 0x20486b, 32); ped.position.set(x, 0.45, pedZ); scene.add(ped);
    const top = cyl(0.6, 0.6, 0.05, 0x7fd6ff, 32, { emissive: 0x2a7fb5 }); top.position.set(x, 0.92, pedZ); scene.add(top);
    const glass = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.5, 1.15), new THREE.MeshStandardMaterial({ color: 0xbfe6ff, transparent: true, opacity: 0.13, roughness: 0.05, depthWrite: false }));
    glass.position.set(x, 1.7, pedZ); scene.add(glass);
    pending.push(loadModel(m.file, { size: st.size || 0.9, color: st.color || 0xdddddd, metal: st.metal || 0.1, rough: st.rough || 0.6 }).then((obj) => {
      obj.position.set(x, 1.7, pedZ); obj.userData.exhibit = { kind: 'model', id: m.id }; scene.add(obj); exhibits.push(obj); spinners.push({ spin: obj });
      obj.traverse((o) => { o.userData.exhibit = { kind: 'model', id: m.id }; });
    }).catch(console.error));
    const inf = info('model', m.id);
    const pl = plaque(m.title, inf.text, { world: [1.7, 0.85] }); pl.position.set(x, 0.62, pedZ + 1.25); pl.rotation.x = -0.35; pl.userData.exhibit = { kind: 'model', id: m.id };
    const post = box(0.05, 0.5, 0.05, 0x333b44); post.position.set(x, 0.25, pedZ + 1.3); scene.add(post);
    scene.add(pl); exhibits.push(pl);
    if (inf.game) orb(inf.game, x, pedZ + 2.9);
  });

  const texLoader = new THREE.TextureLoader();
  COMICS.forEach((c, i) => {
    const x = XS[i];
    const h = 3.5, w = h * 0.72;
    const frame = box(w + 0.2, h + 0.2, 0.08, 0x0d2d47); frame.position.set(x, 2.4, -HZ + 0.08); scene.add(frame);
    const tex = texLoader.load(c.file, () => {}); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const pan = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex }));
    pan.position.set(x, 2.4, -HZ + 0.13); pan.userData.exhibit = { kind: 'comic', id: c.id }; scene.add(pan); exhibits.push(pan);
    const lab = labelSprite(c.title, { w: 512, h: 96, size: 46, scale: 0.6 }); lab.position.set(x, 0.55, -HZ + 0.4); scene.add(lab);
    const inf = info('comic', c.id);
    if (inf.game) orb(inf.game, x, -HZ + 2.1);
  });

  // pedestal çarpışma daireleri
  const solids = [...XS.map((x) => ({ x, z: pedZ, r: 0.95 })), { x: -11.2, z: 4.6, r: 2.0 }, { x: 11.2, z: 4.6, r: 2.0 }, { x: -3.6, z: 5.2, r: 0.7 }, { x: 3.6, z: 5.2, r: 0.7 }];
  // sergi ışıkları
  XS.forEach((x) => { const l = new THREE.PointLight(0xfff0d0, 30, 6, 2); l.position.set(x, 3.6, pedZ + 0.5); scene.add(l); });

  // ---------- Bakış noktası (VR) ----------
  const reticle = new THREE.Group();
  const dot = new THREE.Mesh(new THREE.RingGeometry(0.012, 0.02, 24), new THREE.MeshBasicMaterial({ color: 0xffffff, depthTest: false, transparent: true }));
  const prog = new THREE.Mesh(new THREE.RingGeometry(0.03, 0.04, 40, 1, Math.PI / 2, 0.0001), new THREE.MeshBasicMaterial({ color: 0xffb24a, depthTest: false, side: THREE.DoubleSide }));
  dot.renderOrder = prog.renderOrder = 999; reticle.add(dot, prog); reticle.position.set(0, 0, -1.2); reticle.visible = false; camera.add(reticle);
  const marker = new THREE.Mesh(new THREE.RingGeometry(0.25, 0.32, 32), new THREE.MeshBasicMaterial({ color: 0x7fd6ff, side: THREE.DoubleSide, transparent: true, opacity: 0.8 }));
  marker.rotation.x = -Math.PI / 2; marker.visible = false; scene.add(marker);

  // ---------- Hareket ----------
  rig.position.set(0, 1.6, 6); let yaw = 0, pitch = 0;
  const joy = { x: 0, y: 0 };
  hudEl.insertAdjacentHTML('beforeend', `<div class="joy"><i></i></div><div class="mu-btns"></div><div class="vr-hint">${L.hintMove}</div>`);
  const joyEl = hudEl.querySelector('.joy'), knob = joyEl.querySelector('i'), btns = hudEl.querySelector('.mu-btns'), hint = hudEl.querySelector('.vr-hint');
  let jid = null;
  const jset = (e) => { const r = joyEl.getBoundingClientRect(); let dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2), dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2); const m = Math.hypot(dx, dy); if (m > 1) { dx /= m; dy /= m; } joy.x = dx; joy.y = dy; knob.style.transform = `translate(${dx * 34}px,${dy * 34}px)`; };
  joyEl.addEventListener('pointerdown', (e) => { jid = e.pointerId; joyEl.setPointerCapture(jid); jset(e); });
  joyEl.addEventListener('pointermove', (e) => { if (e.pointerId === jid) jset(e); });
  const jend = (e) => { if (e.pointerId === jid) { jid = null; joy.x = joy.y = 0; knob.style.transform = ''; } };
  joyEl.addEventListener('pointerup', jend); joyEl.addEventListener('pointercancel', jend);

  const dom = stage.renderer.domElement;
  let drag = null;
  dom.addEventListener('pointerdown', (e) => { drag = { id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now() }; });
  dom.addEventListener('pointermove', (e) => {
    if (!drag || drag.id !== e.pointerId || vrOn) return;
    yaw -= (e.clientX - drag.x) * 0.0055; pitch = Math.max(-1.2, Math.min(1.2, pitch - (e.clientY - drag.y) * 0.0055)); drag.x = e.clientX; drag.y = e.clientY;
  });
  dom.addEventListener('pointerup', (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    const moved = Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy), dt = performance.now() - drag.t; drag = null;
    if (moved < 10 && dt < 400 && !vrOn) tap(e.clientX, e.clientY);
  });

  const ray = new THREE.Raycaster();
  function pick(ndc, list) { ray.setFromCamera(ndc, camera); return ray.intersectObjects(list, true)[0]; }
  function tap(cx, cy) {
    audio();
    const r = dom.getBoundingClientRect(); const ndc = new THREE.Vector2(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
    const ho = pick(ndc, orbs); const he = pick(ndc, exhibits);
    if (ho && (!he || ho.distance < he.distance + 0.5)) return play(ho.object.userData.game);
    if (he) { const ex = he.object.userData.exhibit || (he.object.parent && he.object.parent.userData.exhibit); if (ex) showInfo(ex); }
  }
  function showInfo(ex) {
    const inf = info(ex.kind, ex.id);
    hud.dialog(`<h2>${inf.title}</h2><p>${inf.text}</p>`, [...(inf.game ? [{ label: '▶ ' + L.play, cb: () => play(inf.game), cls: 'pri' }] : []), { label: L.close }]);
  }

  // ---------- VR ----------
  let gyroBtnOn = false;
  async function setVR(on) {
    if (on === vrOn) return;
    vrOn = on; stage.setVR(on); hudEl.classList.toggle('vr', on); reticle.visible = on; marker.visible = false;
    hint.textContent = on ? L.hintVr : L.hintMove; if (on) setTimeout(() => { if (vrOn) hint.textContent = ''; }, 7000);
    if (on) {
      pushLayer(() => { if (vrOn) setVR(false); });
      await gyro.start(); gyro.recenter(); useGyro = true; await lockLandscape(true);
      try { await document.documentElement.requestFullscreen(); } catch {}
    } else {
      useGyro = gyroBtnOn; if (!gyroBtnOn) gyro.stop(); await lockLandscape(false);
      if (document.fullscreenElement) { try { await document.exitFullscreen(); } catch {} }
    }
    stage.resize();
  }
  const mkBtn = (label, fn) => { const b = document.createElement('button'); b.className = 'hbtn'; b.textContent = label; b.onclick = fn; btns.appendChild(b); return b; };
  let muted = false;
  const mb = mkBtn('🔊', () => { muted = !muted; mb.textContent = muted ? '🔇' : '🔊'; muted ? stopAmbient() : startAmbient(); });
  mkBtn(L.vr, () => { audio(); setVR(true); });
  const gb = mkBtn(L.gyro, async () => { gyroBtnOn = !gyroBtnOn; gb.classList.toggle('pri', gyroBtnOn); if (gyroBtnOn) { await gyro.start(); gyro.recenter(); useGyro = true; } else { gyro.stop(); useGyro = false; } });

  async function play(gameId) {
    if (vrOn) { closeTop(); await new Promise((r) => window.addEventListener('popstate', r, { once: true })); await new Promise((r) => setTimeout(r, 50)); }
    chime(); stopAmbient(); stage.paused = true; hudEl.style.visibility = 'hidden';
    playGame(gameId, { lang, onClose: () => { stage.paused = false; hudEl.style.visibility = ''; stage.clock.getDelta(); if (!muted) startAmbient(); } });
  }

  // ---------- Döngü ----------
  const fwd = new THREE.Vector3(), rgt = new THREE.Vector3(), tmp = new THREE.Vector3();
  let gaze = null, gazeT = 0, hit = new THREE.Vector3(), tt = 0;
  const GAZE = 1.5;
  let stepT = 0, tint = 0;
  stage.onFrame((dt) => {
    tt += dt; sky.update(tt); snow.update(dt, tt);
    if (hemi) { tint += dt; hemi.color.setHSL(0.52 + 0.1 * Math.sin(tint * 0.15), 0.35, 0.9); }
    for (const s of spinners) { if (s.spin) s.spin.rotation.y += dt * 0.7; if (s.o) { s.o.position.y = s.base + Math.sin(tt * 2 + s.o.id) * 0.06; s.o.rotation.y += dt; } }
    // yönelme
    if (useGyro && gyro.has) { gyro.apply(camera); rig.rotation.set(0, yaw, 0); }
    else { rig.rotation.y = yaw; camera.rotation.set(pitch, 0, 0); }
    // yürüme
    camera.getWorldDirection(fwd); fwd.y = 0; if (fwd.lengthSq() < 1e-6) fwd.set(0, 0, -1); fwd.normalize(); rgt.set(-fwd.z, 0, fwd.x);
    const sp = 2.6;
    tmp.copy(fwd).multiplyScalar(-joy.y * sp * dt).addScaledVector(rgt, joy.x * sp * dt);
    let nx = rig.position.x + tmp.x, nz = rig.position.z + tmp.z;
    nx = Math.max(-HX + 0.6, Math.min(HX - 0.6, nx)); nz = Math.max(-HZ + 0.6, Math.min(HZ - 0.6, nz));
    for (const s of solids) { const dx = nx - s.x, dz = nz - s.z, d = Math.hypot(dx, dz); if (d < s.r) { nx = s.x + dx / d * s.r; nz = s.z + dz / d * s.r; } }
    const moved = Math.hypot(nx - rig.position.x, nz - rig.position.z);
    rig.position.x = nx; rig.position.z = nz;
    if (moved > 1e-4) { stepT += moved; if (stepT > 0.85) { stepT = 0; footstep(); } }
    // bakış noktası
    if (vrOn) {
      const o = pick(new THREE.Vector2(0, 0), orbs); const f = pick(new THREE.Vector2(0, 0), [floor]);
      let key = null, pos = null;
      if (o && (!f || o.distance < f.distance + 0.2)) { key = 'orb:' + o.object.userData.game; }
      else if (f && f.distance < 12) { key = 'floor'; pos = f.point; }
      marker.visible = key === 'floor'; if (pos) marker.position.set(pos.x, 0.03, pos.z);
      if (key !== gaze) { gaze = key; gazeT = 0; } else if (key) gazeT += dt;
      const k = key ? Math.min(1, gazeT / GAZE) : 0;
      prog.geometry.dispose(); prog.geometry = new THREE.RingGeometry(0.03, 0.04, 40, 1, Math.PI / 2, Math.max(0.0001, -k * Math.PI * 2));
      if (key && gazeT >= GAZE) {
        gazeT = 0;
        if (key === 'floor') { rig.position.x = Math.max(-HX + 0.6, Math.min(HX - 0.6, pos.x)); rig.position.z = Math.max(-HZ + 0.6, Math.min(HZ - 0.6, pos.z)); }
        else play(key.slice(4));
      }
    }
  });

  audio(); startAmbient();
  await Promise.allSettled(pending);
  return { close: () => closeTop() };
}
