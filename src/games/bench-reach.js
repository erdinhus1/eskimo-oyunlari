import { THREE, box, loadModel, human, labelSprite, beep, vibrate } from '../engine/stage.js';
import { floor, clamp, rnd, ease } from './util.js';

export async function setup(g) {
  const { scene, camera, hud, t, U } = g;
  floor(scene, 0xb7c9d6);
  const wall = box(30, 8, 0.2, 0xe6f1f8); wall.position.set(0, 4, -3); scene.add(wall);

  // bank (18 inç ≈ 0.46 m)
  const BENCH_END = 0.35;
  const bench = new THREE.Group();
  const seat = box(1.6, 0.06, 0.4, 0x8a5a33); seat.position.set(BENCH_END - 0.8, 0.46, 0); bench.add(seat);
  for (const x of [BENCH_END - 0.15, BENCH_END - 1.45]) { const l = box(0.06, 0.43, 0.36, 0x333b44); l.position.set(x, 0.215, 0); bench.add(l); }
  scene.add(bench);

  // yarışmacı (diz çökmüş): bacaklar bankta geriye, gövde kalçadan öne eğilir
  const p = human({ shirt: 0x1d3f9c, pants: 0x28406e, hair: 0xe8d27a });
  p.rotation.y = Math.PI / 2; p.position.set(0.05, 0.6 - 0.82, 0);
  p.legL.rotation.x = p.legR.rotation.x = Math.PI / 2; // geriye (yerel -z = dünya -x)... yerel +z öne bakar
  p.armL.visible = false;
  scene.add(p);
  const hand = new THREE.Object3D(); hand.position.y = -0.62; p.armR.add(hand);

  // yardımcı (bankta oturan, bacakları tutan)
  const h = human({ shirt: 0xc0305a, pants: 0x151f40, hair: 0x6a2a1a });
  h.rotation.y = Math.PI / 2; h.position.set(-0.75, 0.58 - 0.82, 0.3);
  h.legL.rotation.x = h.legR.rotation.x = -Math.PI / 2; h.upper.rotation.z = -0.1;
  h.armR.rotation.x = -1.2; h.armR.rotation.z = 0.2;
  scene.add(h);

  // ölçek (cm)
  for (let i = 0; i <= 10; i++) { const m = box(0.012, 0.012, 0.3, i % 5 === 0 ? 0xffffff : 0x7aa3c0); m.position.set(BENCH_END + i * 0.1, 0.006, 0.55); scene.add(m); }
  for (const cm of [0, 50, 100]) { const s = labelSprite(cm + ' cm', { w: 256, h: 96, size: 44, scale: 0.55 }); s.position.set(BENCH_END + cm / 100, 0.18, 0.9); scene.add(s); }

  const block = await loadModel('models/bench-reach.glb', { size: 0.16, color: 0x7a4a24, rough: 0.8 });
  hand.add(block); block.position.set(0, -0.06, 0);

  camera.fov = 48; camera.updateProjectionMatrix();
  camera.position.set(0.1, 0.95, 3.6); camera.lookAt(0.1, 0.55, 0);

  const bLean = hud.bar(t({ tr: 'Eğilme', en: 'Lean' }), '#7fd6ff');
  const bBal = hud.bar(t({ tr: 'Denge', en: 'Balance' }), '#6bd96b');
  let tries = 0, best = 0, L = 0, holding = false, lim = 0.9, state = 'idle', fall = 0, danger = 0;
  const results = [];
  const rival = Math.round(rnd(62, 92));
  const THETA = 1.65;
  const placed = [];

  function pose(wob = 0) {
    const th = L * THETA + wob;
    p.upper.rotation.z = -th; // öne eğil (+x)
    p.armR.rotation.z = th * 1.0 + 0.05; // kol yere sarkar
    p.head.rotation.z = th * 0.3;
  }
  pose();

  function updateInfo() {
    hud.score(`${U.best}: ${best ? best + ' cm' : '–'}`);
    hud.info(`${t({ tr: 'Deneme', en: 'Try' })} ${Math.min(tries + 1, 3)}/3 · ${t({ tr: 'Rakip', en: 'Rival' })}: ${rival} cm`);
  }

  function release() {
    if (state !== 'lean') return;
    holding = false;
    if (L >= lim) return tip();
    const th = L * THETA;
    const dist = Math.max(0, 0.62 * Math.sin(th) + 0.08 * Math.sin(th) - 0.12) ; // bank ucundan mesafe (m)
    const cm = Math.round(dist * 100 * 1.1);
    const wp = new THREE.Vector3(); hand.getWorldPosition(wp);
    scene.attach(block); block.position.set(wp.x, wp.y - 0.06, wp.z);
    const x0 = block.position.x, y0 = block.position.y;
    state = 'placing'; beep(330, 0.1);
    let tt = 0;
    const f = g.frame((dt) => {
      tt += dt * 2.2; const k = Math.min(1, tt);
      block.position.set(lerp1(x0, BENCH_END + cm / 100, ease(k)), Math.max(0.08, y0 * (1 - k * k)), wp.z);
      if (k >= 1) { stage_remove(f); }
    });
    function stage_remove(fn) { const i = g.stage.fns.indexOf(fn); if (i >= 0) g.stage.fns.splice(i, 1); }
    g.after(() => { placed.push(block.clone()); done(cm, true); }, 700);
  }
  const lerp1 = (a, b, k) => a + (b - a) * k;

  function tip() {
    state = 'fall'; fall = 0; vibrate(80); beep(120, 0.3, 'sawtooth');
    hud.info(t({ tr: 'Dengeni kaybettin! Deneme sayıldı.', en: 'You lost balance! Counts as an attempt.' }));
    g.after(() => done(0, false), 1100);
  }

  function done(cm, ok) {
    tries++; results.push(cm); best = Math.max(best, cm);
    if (ok) hud.info(`${cm} cm ✔`);
    block.parent && block.parent.remove(block);
    if (tries >= 3) return end();
    g.after(reset, 700);
  }

  function reset() {
    L = 0; fall = 0; danger = 0; lim = rnd(0.78, 0.96); state = 'lean';
    hand.add(block); block.position.set(0, -0.06, 0); block.rotation.set(0, 0, 0);
    pose(); updateInfo();
  }

  function end() {
    const win = best > rival;
    g.finish({ win: best === rival ? null : win, text: `${t({ tr: 'En iyi mesafen', en: 'Your best' })}: <b>${best} cm</b> · ${t({ tr: 'Rakip', en: 'Rival' })}: <b>${rival} cm</b><br>${results.map((r) => (r ? r + ' cm' : '✗')).join(' · ')}` });
  }

  const t0 = performance.now();
  g.frame((dt) => {
    if (state === 'lean') {
      if (holding) L = clamp(L + dt * 0.34, 0, 1.05);
      else L = clamp(L - dt * 0.5, 0, 1);
      danger = clamp((L - (lim - 0.3)) / 0.3, 0, 1);
      if (holding && L >= lim) { tip(); }
      const wob = Math.sin((performance.now() - t0) / 1000 * 28) * 0.05 * danger;
      pose(wob);
      bLean.set(L); bBal.set(1 - danger); bBal.color(danger > 0.7 ? '#ff6b5a' : danger > 0.35 ? '#ffb24a' : '#6bd96b');
    } else if (state === 'fall') {
      fall += dt; p.upper.rotation.z = -(L * THETA + fall * 1.2); p.position.y -= dt * 0.0; p.armR.rotation.z = L * THETA + fall * 1.2;
    }
  });

  return {
    start() {
      hud.button(t({ tr: '⬇ EĞİL', en: '⬇ LEAN' }), { down: () => { if (state === 'lean') holding = true; }, up: () => { if (holding) release(); }, cls: 'big' });
      reset();
    },
  };
}
