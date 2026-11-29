import { THREE, box, loadModel, human, beep, vibrate } from '../engine/stage.js';
import { floor, clamp, rnd } from './util.js';

export async function setup(g) {
  const { scene, camera, hud, t, U } = g;
  floor(scene, 0xcdbfa6, 40, 40);
  const wall = box(40, 6, 0.2, 0xe9dfcb); wall.position.set(0, 3, -2.5); scene.add(wall);

  const me = human({ shirt: 0x1d3f9c, pants: 0x3a3a3a, hair: 0x5a3a1a });
  const rv = human({ shirt: 0xa83a2a, pants: 0x3a3a3a, hair: 0x1a1a1a });
  for (const [h, dir] of [[me, 1], [rv, -1]]) {
    h.rotation.y = dir * Math.PI / 2; h.position.set(-dir * 0.95, 0.12 - 0.82, 0);
    h.legL.rotation.x = h.legR.rotation.x = -Math.PI / 2; // oturur, bacaklar ileri
    h.armL.visible = false;
    h.armR.rotation.x = -1.4; // kol ileri
    scene.add(h);
  }
  const item = await loadModel('models/hand-pull.glb', { size: 0.5, color: 0xeadfc0, rough: 0.5 });
  item.position.set(0, 0.45, 0); item.rotation.z = 0; scene.add(item);

  camera.fov = 45; camera.updateProjectionMatrix();
  camera.position.set(0, 1.1, 4.4); camera.lookAt(0, 0.55, 0);

  let pos = 0, round = 0, running = false, wins = 0, losses = 0, tt = 0, rivalRate = 0.4, taps = 0;
  const marks = [];
  const bar = hud.bar(t({ tr: 'Çekiş', en: 'Pull' }), '#7fd6ff'); bar.mark(0.5); bar.set(0.5);
  const bTime = hud.bar(t({ tr: 'Süre', en: 'Time' }), '#9bb9d1');

  function hand() { return round < 3 ? t({ tr: 'Sağ el', en: 'Right hand' }) : t({ tr: 'Sol el', en: 'Left hand' }); }
  function head() {
    hud.info(`${hand()} · ${t({ tr: 'Deneme', en: 'Try' })} ${(round % 3) + 1}/3 · ${marks.map((m) => (m ? '●' : '○')).join('')}`);
    hud.score(`${wins} – ${losses}`);
  }
  function apply() {
    item.position.x = -pos * 0.35;
    me.upper.rotation.z = pos * -0.35; // kazanırken geri yaslanır; (dönmüş eksende)
    rv.upper.rotation.z = pos * 0.25;
    me.upper.rotation.x = 0;
    bar.set((pos + 1) / 2);
  }
  function endRound(win) {
    running = false; marks.push(win); win ? wins++ : losses++;
    beep(win ? 660 : 200, 0.25); vibrate(40);
    head();
    hud.info(win ? t({ tr: 'Rakip kolu tamamen uzandı!', en: 'Opponent\'s arm is fully extended!' }) : t({ tr: 'Dengeni kaybettin!', en: 'You lost your balance!' }));
    round++;
    g.after(() => {
      if (round >= 6) {
        g.finish({ win: wins > losses ? true : wins < losses ? false : null, text: `${t({ tr: 'Sağ el', en: 'Right' })} ${marks.slice(0, 3).map((m) => (m ? '✔' : '✗')).join(' ')}<br>${t({ tr: 'Sol el', en: 'Left' })} ${marks.slice(3).map((m) => (m ? '✔' : '✗')).join(' ')}<br><b>${wins}/6</b>` });
      } else newRound();
    }, 1400);
  }
  function newRound() { pos = 0; tt = 0; rivalRate = 0.36 + 0.025 * round; running = true; head(); }

  g.frame((dt) => {
    if (running) {
      tt += dt;
      const noise = 0.5 + 0.5 * Math.sin(tt * 3.1 + round) * Math.sin(tt * 1.3);
      pos -= dt * rivalRate * (0.6 + noise * 0.9);
      bTime.set(tt / 9);
      if (pos >= 1) endRound(true); else if (pos <= -1) endRound(false);
      else if (tt >= 9) endRound(pos > 0);
    }
    apply();
  });

  return {
    start() {
      hud.button(t({ tr: '✊ ÇEK!', en: '✊ PULL!' }), { tap: () => { if (running) { pos = clamp(pos + 0.075, -1, 1); beep(260 + pos * 80, 0.04, 'triangle', 0.08); } }, cls: 'big wide' });
      newRound();
    },
  };
}
