import { THREE, box, cyl, human, beep, vibrate } from '../engine/stage.js';
import { floor, clamp, rnd } from './util.js';

export async function setup(g) {
  const { scene, camera, hud, t, U } = g;
  floor(scene, 0xf0c27a, 40, 40);
  const wall = box(40, 6, 0.2, 0xfae3b5); wall.position.set(0, 3, -3.5); scene.add(wall);
  const p = human({ shirt: 0x1a2fa0, pants: 0x6a1a2a, hair: 0xe88a2a });
  p.upper.rotation.x = 1.25; p.position.set(0, 0, -0.3);
  scene.add(p);
  const stick = cyl(0.03, 0.03, 1.7, 0x5a3416, 12); stick.rotation.z = Math.PI / 2; stick.position.set(0, 0.04, 0.35); scene.add(stick);

  const W = [1.0, 0.85, 0.7, 0.55, 0.4, 0.28]; // eller arası mesafe (m)
  let level = 0, lives = 3, prog = 0, bal = 0, turning = false, dirL = false, dirR = false, running = false, tm = 0, best = W[0];
  const bProg = hud.bar(t({ tr: 'Dönüş', en: 'Turn' }), '#7fd6ff');
  const bBal = hud.bar(t({ tr: 'Denge', en: 'Balance' }), '#6bd96b'); bBal.mark(0.5);

  function info() {
    hud.info(`${t({ tr: 'Eller arası', en: 'Hand gap' })}: <b>${Math.round(W[level] * 100)} cm</b> · ${level + 1}/${W.length}`);
    hud.score('❤'.repeat(lives));
  }
  function arms() {
    const w = W[level]; const a = Math.atan2(w / 2 - 0.33, 0.55);
    p.armL.rotation.z = -a; p.armR.rotation.z = a; p.armL.rotation.x = p.armR.rotation.x = -1.2;
    stick.scale.y = 1; p.position.z = -0.3;
  }
  function fall() {
    lives--; running = false; vibrate(80); beep(120, 0.3, 'sawtooth');
    hud.info(t({ tr: 'Dengeni kaybettin!', en: 'You lost balance!' }));
    if (lives <= 0) return g.after(() => g.finish({ win: false, text: `${t({ tr: 'En kısa el mesafen', en: 'Smallest hand gap' })}: <b>${Math.round(best * 100)} cm</b>` }), 900);
    g.after(() => { prog = 0; bal = 0; info(); running = true; }, 1000);
  }
  function success() {
    beep(660, 0.2); best = Math.min(best, W[level]); level++; prog = 0; bal = 0;
    if (level >= W.length) { running = false; return g.finish({ win: true, text: `${t({ tr: 'En kısa mesafede başarıyla döndün', en: 'You turned with the hands closest together' })}: <b>${Math.round(best * 100)} cm</b>` }); }
    arms(); info();
  }

  g.frame((dt) => {
    if (running) {
      tm += dt;
      const amp = 0.6 + level * 0.18;
      const drift = (Math.sin(tm * 1.7) * 0.7 + Math.sin(tm * 3.3 + 1) * 0.3) * amp * (turning ? 1 : 0.35);
      bal += drift * dt + ((dirR ? 1 : 0) - (dirL ? 1 : 0)) * 1.35 * dt;
      if (turning) prog = clamp(prog + dt * 0.2, 0, 1);
      if (Math.abs(bal) >= 1) fall();
      else if (prog >= 1) success();
      bProg.set(prog); bBal.set(0.5 + bal / 2); bBal.mark(0.5 + bal / 2); bBal.color(Math.abs(bal) > 0.7 ? '#ff6b5a' : '#6bd96b');
    }
    p.upper.rotation.y = prog * Math.PI * 2 * 0.0 + Math.sin(prog * Math.PI) * 0.0;
    p.upper.rotation.x = 1.25 - Math.sin(prog * Math.PI) * 0.4;
    p.rotation.y = prog * Math.PI * 2; p.rotation.z = bal * 0.18;
    p.position.x = Math.sin(prog * Math.PI * 2) * 0.0;
    camera.position.set(2.0, 1.5, 3.0); camera.lookAt(0, 0.5, 0);
  });
  camera.fov = 48; camera.updateProjectionMatrix();

  arms(); info();
  return {
    start() {
      hud.button(t({ tr: '⬅', en: '⬅' }), { down: () => { dirL = true; }, up: () => { dirL = false; }, cls: 'big' });
      hud.button(t({ tr: '🌀 DÖN', en: '🌀 TURN' }), { down: () => { turning = true; }, up: () => { turning = false; }, cls: 'big wide' });
      hud.button('➡', { down: () => { dirR = true; }, up: () => { dirR = false; }, cls: 'big' });
      running = true; info();
    },
  };
}
