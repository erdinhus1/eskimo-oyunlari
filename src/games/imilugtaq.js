import { THREE, loadModel, sph, cyl, makeWhirr, vibrate } from '../engine/stage.js';
import { clamp } from './util.js';

const K_LO = 20, K_HI = 30, FRIC = 0.35, DRAG = 0.008, GOAL = 20;

export async function setup(g) {
  const { scene, camera, hud, t, U } = g;
  scene.fog = new THREE.Fog(0x1d3550, 6, 18);
  const spot = new THREE.PointLight(0x9fd6ff, 40, 12); spot.position.set(1, 2, 2); scene.add(spot);

  const disc = await loadModel('models/imilugtaq.glb', { size: 1.2, color: 0xefe4c6, rough: 0.45 });
  // model: disk x ekseninde ince (normal = x). Diski x ekseni etrafında döndüreceğiz.
  const pivot = new THREE.Group(); pivot.add(disc); scene.add(pivot);

  // eller (iki uçta)
  const handL = sph(0.11, 0xf2c9a0), handR = sph(0.11, 0xf2c9a0);
  handL.position.set(-1.9, 0, 0); handR.position.set(1.9, 0, 0); scene.add(handL, handR);
  const sleeveL = cyl(0.1, 0.1, 0.9, 0x1d3f9c, 16), sleeveR = cyl(0.1, 0.1, 0.9, 0x1d3f9c, 16);
  sleeveL.rotation.z = sleeveR.rotation.z = Math.PI / 2; sleeveL.position.set(-2.4, 0, 0); sleeveR.position.set(2.4, 0, 0); scene.add(sleeveL, sleeveR);

  const N = 48;
  const mkStrand = () => { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); const l = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: 0xffe7a3 })); l.frustumCulled = false; scene.add(l); return l; };
  const s1 = mkStrand(), s2 = mkStrand();

  camera.fov = 45; camera.updateProjectionMatrix();
  camera.position.set(1.6, 0.9, 4.4); camera.lookAt(0, 0, 0);

  let th = 0, w = 12, pull = false, running = false, time = 0, rots = 0, pulled = 0;
  const bTwist = hud.bar(t({ tr: 'İp bükülmesi', en: 'String twist' }), '#7fd6ff'); bTwist.mark(0.5);
  const bGoal = hud.bar(t({ tr: 'Süre', en: 'Time' }), '#6bd96b');
  const whirr = makeWhirr(); g.onCleanup(() => whirr.stop());

  function strands(tight) {
    const A = [s1, s2];
    A.forEach((s, k) => {
      const pos = s.geometry.attributes.position;
      for (let i = 0; i < N; i++) {
        const u = i / (N - 1); const x = -1.9 + 3.8 * u; const d = 1 - Math.abs(x) / 1.9; // diskte 1, ellerde 0
        const r = (tight ? 0.05 : 0.11) * Math.max(0.02, d);
        const ph = th * d + k * Math.PI;
        pos.setXYZ(i, x, Math.cos(ph) * r, Math.sin(ph) * r);
      }
      pos.needsUpdate = true;
    });
  }

  g.frame((dt) => {
    if (running) {
      const steps = 4, h = dt / steps;
      for (let i = 0; i < steps; i++) {
        const K = pull ? K_HI : K_LO;
        w += (-K * th - FRIC * w - DRAG * w * Math.abs(w)) * h; th += w * h; rots += Math.abs(w * h) / (2 * Math.PI);
      }
      time += dt;
      const E = 0.5 * w * w + 0.5 * K_LO * th * th;
      const A = Math.sqrt(th * th + (w * w) / K_LO);
      const ideal = Math.abs(th) > 0.8 * A;
      bTwist.set(0.5 + th / (2 * Math.max(6, A))); bTwist.color(ideal ? '#ffb24a' : '#7fd6ff');
      hud.info(ideal ? t({ tr: '⬆ ŞİMDİ ÇEK!', en: '⬆ PULL NOW!' }) : Math.abs(th) < 0.45 * A ? t({ tr: 'BIRAK', en: 'RELEASE' }) : '…');
      hud.score(`${time.toFixed(1)} s · ${Math.floor(rots)} ${t({ tr: 'tur', en: 'turns' })}`);
      bGoal.set(time / GOAL);
      whirr.set(Math.abs(w));
      if (time >= GOAL) return finish(true);
      if (time > 2.5 && E < 4) return finish(false);
    }
    pivot.rotation.x = th; strands(pull);
    handL.position.x = pull ? -2.1 : -1.9; handR.position.x = pull ? 2.1 : 1.9;
  });
  function finish(win) {
    running = false; whirr.set(0); vibrate(50);
    g.finish({ win, text: `${t({ tr: 'Disk', en: 'The disc spun for' })} <b>${time.toFixed(1)} s</b> · ${Math.floor(rots)} ${t({ tr: 'tur attı', en: 'turns' })}${win ? '' : '<br>' + t({ tr: `Hedef: ${GOAL} s`, en: `Goal: ${GOAL} s` })}` });
  }

  strands(false);
  return {
    start() {
      hud.button(t({ tr: '⬌ ÇEK (basılı tut)', en: '⬌ PULL (hold)' }), { down: () => { pull = true; }, up: () => { pull = false; }, cls: 'big wide' });
      th = 0; w = 12; time = 0; rots = 0; running = true;
    },
  };
}
