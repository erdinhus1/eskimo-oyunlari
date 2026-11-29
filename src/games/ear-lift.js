import { THREE, box, cyl, loadModel, human, labelSprite, beep, vibrate } from '../engine/stage.js';
import { floor, clamp, rnd, line3, setLine } from './util.js';

export async function setup(g) {
  const { scene, camera, hud, t, U } = g;
  floor(scene, 0xcfc7b4, 200, 40);
  const wall = box(200, 8, 0.2, 0xe9e2d2); wall.position.set(0, 4, -4); scene.add(wall);
  for (let i = 0; i <= 30; i++) {
    const m = box(0.05, 0.01, 1.2, i % 5 === 0 ? 0xffffff : 0x9a927f); m.position.set(i * 1, 0.006, 1.6); scene.add(m);
    if (i % 5 === 0) { const s = labelSprite(i + ' m', { w: 192, h: 80, size: 44, scale: 0.7 }); s.position.set(i, 0.5, 2.6); scene.add(s); }
  }

  const p = human({ shirt: 0x2d8f5a, pants: 0x2b2f3a, hair: 0x2a1a10 });
  p.rotation.y = Math.PI / 2; scene.add(p);
  p.armL.rotation.z = p.armR.rotation.z = 0; // eller arkada
  const ear = new THREE.Object3D(); ear.position.set(0, 0.83, 0.16); p.upper.add(ear); // kulak (yerel)

  const weight = await loadModel('models/ear-lift.glb', { size: 0.34, color: 0x3d4650, metal: 0.6, rough: 0.4 });
  scene.add(weight);
  const rope = line3(0xf2e6c8, 2);
  scene.add(rope);

  camera.fov = 50; camera.updateProjectionMatrix();

  const WEIGHTS = [5, 10, 15];
  let round = 0, x = 0, swing = 0, pain = 0, last = 0, lastSide = '', running = false, steps = 0, clock = 0;
  const res = [];
  const bSwing = hud.bar(t({ tr: 'Sallanma', en: 'Swing' }), '#ffb24a');
  const bPain = hud.bar(t({ tr: 'Kulak yorgunluğu', en: 'Ear strain' }), '#ff6b5a');
  const rivalW = 15, rivalD = +(rnd(5.5, 8.5)).toFixed(1);

  function head() { hud.info(`${t({ tr: 'Tur', en: 'Round' })} ${round + 1}/3 · <b>${WEIGHTS[round]} lb</b> · ${x.toFixed(1)} m`); }

  function pose(tm) {
    p.position.set(x, 0, 0);
    const lean = 0.5 + swing * 0.1;
    p.upper.rotation.z = -lean; p.head.rotation.z = 0.35; // başı yana eğik
    const ph = steps * Math.PI; const s = running ? Math.sin(ph + (tm || 0)) : 0;
    p.legL.rotation.x = s * 0.5; p.legR.rotation.x = -s * 0.5;
  }

  function place(tm) {
    const wp = new THREE.Vector3(); ear.getWorldPosition(wp);
    const L = 0.62 - WEIGHTS[round] * 0.004; const ang = Math.sin(tm * 5) * swing * 0.7;
    weight.position.set(wp.x + Math.sin(ang) * L, wp.y - Math.cos(ang) * L - 0.17, wp.z);
    weight.rotation.z = ang;
    setLine(rope, [wp, new THREE.Vector3(weight.position.x, weight.position.y + 0.17, weight.position.z)]);
  }

  function fail(why) {
    if (!running) return;
    running = false; vibrate(70); beep(110, 0.35, 'sawtooth');
    res.push({ w: WEIGHTS[round], d: +x.toFixed(1) });
    hud.info(`${why} → <b>${x.toFixed(1)} m</b>`);
    g.after(() => { round++; if (round >= 3) end(); else newRound(); }, 1400);
  }

  function newRound() { x = 0; swing = 0; pain = 0; steps = 0; last = 0; lastSide = ''; running = true; head(); }

  function step(side) {
    if (!running) return;
    const now = performance.now() / 1000;
    const dt = last ? now - last : 0.5;
    if (side === lastSide) { swing += 0.25; beep(180, 0.05); }
    else if (dt < 0.26) { swing += 0.2; }
    else if (dt > 0.8) { pain += 0.04; }
    x += 0.42; steps++; last = now; lastSide = side; beep(side === 'L' ? 300 : 360, 0.04, 'triangle', 0.08);
    head();
  }

  function end() {
    const sorted = [...res].sort((a, b) => b.w - a.w || b.d - a.d)[0];
    const win = sorted.w > rivalW ? true : sorted.w < rivalW ? false : sorted.d > rivalD;
    g.finish({ win, text: `${res.map((r) => `${r.w} lb → ${r.d} m`).join('<br>')}<br>${t({ tr: 'Rakip', en: 'Rival' })}: ${rivalW} lb → ${rivalD} m` });
  }

  let tm = 0;
  g.frame((dt) => {
    tm += dt;
    if (running) {
      const w = WEIGHTS[round];
      swing = clamp(swing - dt * 0.45, 0, 1.2);
      pain += dt * (0.03 + w * 0.0125);
      if (swing >= 1) fail(t({ tr: 'Ağırlık fırladı', en: 'Weight swung off' }));
      else if (pain >= 1) fail(t({ tr: 'Kulak dayanamadı', en: 'Ear gave out' }));
      bSwing.set(swing); bPain.set(pain);
    }
    pose(tm * 0); place(tm);
    camera.position.set(p.position.x + 0.9, 1.1, 3.3); camera.lookAt(p.position.x + 1.1, 0.8, 0);
  });

  return {
    start() {
      hud.button(t({ tr: '⬅ SOL', en: '⬅ LEFT' }), { tap: () => step('L'), cls: 'big' });
      hud.button(t({ tr: 'SAĞ ➡', en: 'RIGHT ➡' }), { tap: () => step('R'), cls: 'big' });
      newRound();
    },
  };
}
