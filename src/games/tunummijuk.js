import { THREE, box, human, beep, vibrate } from '../engine/stage.js';
import { floor, clamp, rnd } from './util.js';

export async function setup(g) {
  const { scene, camera, hud, t, U } = g;
  floor(scene, 0xe8c6d2, 40, 40);
  const wall = box(40, 6, 0.2, 0xf5dde6); wall.position.set(0, 3, -3); scene.add(wall);
  const LINE = 2.4;
  for (const x of [-LINE, LINE]) { const l = box(0.07, 0.01, 2.2, 0xffffff); l.position.set(x, 0.006, 0); scene.add(l); }

  const me = human({ shirt: 0x14307c, pants: 0x6a3a1a, hood: true });
  const rv = human({ shirt: 0x14307c, pants: 0x6a3a1a, hood: true });
  for (const [h, d] of [[me, -1], [rv, 1]]) {
    h.rotation.y = d * Math.PI / 2; // me: -x'e bakar (sırtı +x), rv: +x'e bakar
    h.legL.rotation.x = h.legR.rotation.x = -1.0; h.upper.rotation.x = 0.1; h.armL.rotation.x = h.armR.rotation.x = -0.9;
    h.userData.baseY = 0.28 - 0.82; scene.add(h);
  }
  // rakip kırmızı eşarp
  const sc = box(0.52, 0.08, 0.3, 0xd23a3a); sc.position.y = 0.68; rv.upper.add(sc);

  let pos = 0, running = false, round = 0, wins = 0, losses = 0, last = '', tt = 0, rate = 0.34, boost = 0;
  const bar = hud.bar(t({ tr: 'İtiş', en: 'Push' }), '#7fd6ff'); bar.mark(0.5); bar.zone(0.47, 0.53);
  const bPow = hud.bar(t({ tr: 'Bacak gücü', en: 'Leg power' }), '#ffb24a');

  function info() { hud.info(`${t({ tr: 'Tur', en: 'Round' })} ${Math.min(round + 1, 3)}/3`); hud.score(`${wins} – ${losses}`); }
  function newRound() { pos = 0; tt = 0; boost = 0; rate = 0.3 + 0.05 * round; last = ''; running = true; info(); }
  function endRound(win) {
    running = false; win ? wins++ : losses++; round++; beep(win ? 660 : 200, 0.25); vibrate(50); info();
    hud.info(win ? t({ tr: 'Rakibi çizginin dışına ittin!', en: 'You pushed the rival over the line!' }) : t({ tr: 'Çizginin dışına itildin!', en: 'You were pushed over the line!' }));
    g.after(() => {
      if (wins >= 2 || losses >= 2 || round >= 3) g.finish({ win: wins > losses, text: `${wins} – ${losses}` });
      else newRound();
    }, 1400);
  }
  function leg(side) {
    if (!running) return;
    boost = clamp(boost + (side !== last ? 0.1 : 0.03), 0, 1); last = side; beep(side === 'L' ? 240 : 300, 0.03, 'triangle', 0.06);
    pos = clamp(pos + (side !== last ? 0 : 0), -1.1, 1.1);
    (side === 'L' ? me.legL : me.legR).rotation.x = -0.5;
    g.after(() => { me.legL.rotation.x = me.legR.rotation.x = -1.0; }, 90);
  }

  g.frame((dt) => {
    if (running) {
      tt += dt;
      boost = clamp(boost - dt * 0.55, 0, 1);
      const mine = boost * 1.15;
      const theirs = rate * (0.7 + 0.6 * Math.abs(Math.sin(tt * 2.3 + round))) + 0.25;
      pos = clamp(pos + (mine - theirs) * dt * 0.6, -1.1, 1.1);
      bPow.set(boost); bar.set((pos + 1) / 2); bar.mark((pos + 1) / 2);
      if (pos >= 1) endRound(true); else if (pos <= -1) endRound(false);
    }
    const cx = pos * LINE * 0.95;
    me.position.set(cx + 0.28, me.userData.baseY, 0); rv.position.set(cx - 0.28, rv.userData.baseY, 0);
    me.upper.rotation.z = -pos * 0.1; rv.upper.rotation.z = pos * 0.1;
    camera.position.set(0, 3.2, 4.4); camera.lookAt(0, 0.4, 0);
  });
  camera.fov = 48; camera.updateProjectionMatrix();

  return {
    start() {
      hud.button(t({ tr: '🦵 SOL', en: '🦵 LEFT' }), { tap: () => leg('L'), cls: 'big' });
      hud.button(t({ tr: 'SAĞ 🦵', en: 'RIGHT 🦵' }), { tap: () => leg('R'), cls: 'big' });
      newRound();
    },
  };
}
