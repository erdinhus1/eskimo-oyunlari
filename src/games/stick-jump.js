import { THREE, box, cyl, human, labelSprite, beep, vibrate } from '../engine/stage.js';
import { floor, clamp, rnd, ease } from './util.js';

export async function setup(g) {
  const { scene, camera, hud, t, U } = g;
  floor(scene, 0xc9e6a8, 40, 40);
  const wall = box(40, 6, 0.2, 0xeaf5da); wall.position.set(0, 3, -3); scene.add(wall);

  const p = human({ shirt: 0xd23a3a, pants: 0x2a2224, hair: 0x6a3a1a });
  scene.add(p);
  const stick = cyl(0.025, 0.025, 1.6, 0x5a3416, 12); stick.rotation.z = Math.PI / 2; scene.add(stick);

  const WIDTHS = [0.9, 0.8, 0.7, 0.6, 0.5, 0.4, 0.3, 0.2, 0.1, 0]; // eller arası; 0 = kollar arası boşluktan atlama
  let level = 0, lives = 3, side = 1, state = 'ready', tt = 0, marker = 0, ok = false;
  const bar = hud.bar(t({ tr: 'Zamanlama', en: 'Timing' }), '#7fd6ff'); bar.mark(0.5);
  const phaseOf = { v: 0 };

  function zoneOf() { const w = clamp(0.34 - level * 0.03, 0.08, 0.34); return [0.5 - w / 2, 0.5 + w / 2]; }
  function info() {
    const cm = Math.round(WIDTHS[level] * 50);
    hud.info(`${t({ tr: 'Eller arası', en: 'Hand gap' })}: <b>${level === 9 ? t({ tr: 'birleşik! kollardan atla', en: 'closed! jump through the arms' }) : cm + ' cm'}</b> · ${t({ tr: 'Atlayış', en: 'Jump' })} ${level + 1}/10`);
    hud.score('❤'.repeat(lives));
  }
  function arms() {
    const w = WIDTHS[level];
    const a = Math.atan2(w / 2 - 0.33, 0.62);
    p.armL.rotation.z = -a * -1 * -1; p.armR.rotation.z = a;
    p.armL.rotation.z = -a; // iki el sopada
    p.armL.rotation.x = p.armR.rotation.x = -0.35;
  }
  function pose(jy, zOff, bend) {
    p.position.set(0, jy, zOff);
    p.legL.rotation.x = p.legR.rotation.x = -bend;
    p.upper.rotation.x = bend * 0.4;
    stick.position.set(0, 0.75 + jy * 0.2, zOff + 0.28 * -side * 0 + (state === 'jump' ? 0 : 0.28 * side));
  }

  function jump(success) {
    state = 'jump'; tt = 0; const dir = side;
    const z0 = 0.0, z1 = 0.0;
    const f = g.frame((dt) => {
      tt += dt / 0.7; const k = clamp(tt, 0, 1);
      const jy = Math.sin(k * Math.PI) * (success ? 0.42 : 0.12);
      const bend = Math.sin(k * Math.PI) * 1.1;
      p.position.set(0, jy, 0); p.legL.rotation.x = p.legR.rotation.x = -bend; p.upper.rotation.x = bend * 0.35;
      const sz = (0.3 - ease(k) * 0.6) * dir; // sopa ayakların altından öne→arkaya geçer
      stick.position.set(0, 0.62 + Math.max(0, jy) * 0.0 + (success ? 0.05 : 0.2 * Math.sin(k * Math.PI)), sz);
      if (k >= 1) { g.stage.fns.splice(g.stage.fns.indexOf(f), 1); land(success); }
    });
  }
  function land(success) {
    p.legL.rotation.x = p.legR.rotation.x = 0; p.upper.rotation.x = 0;
    if (success) {
      beep(620, 0.12); side = -side; level++;
      if (level >= WIDTHS.length) return g.finish({ win: true, text: t({ tr: 'Eller birleşti ve kollar arasından atladın! 10/10', en: 'Hands together and you jumped through the arms! 10/10' }) });
      arms(); info(); state = 'ready'; rebar();
    } else {
      vibrate(70); beep(130, 0.3, 'sawtooth'); lives--;
      if (lives <= 0) return g.finish({ win: false, text: `${t({ tr: 'Sopaya takıldın. Ulaştığın atlayış', en: 'You tripped. Jump reached' })}: <b>${level + 1}/10</b>` });
      hud.info(t({ tr: 'Takıldın! Tekrar dene.', en: 'Tripped! Try again.' })); g.after(() => { info(); state = 'ready'; rebar(); }, 900);
    }
    place();
  }
  function place() { stick.position.set(0, 0.62, 0.3 * side); p.position.set(0, 0, 0); }
  function rebar() { const [a, b] = zoneOf(); bar.zone(a, b); }

  function press() {
    if (state !== 'ready') return;
    const [a, b] = zoneOf(); const ok = marker >= a && marker <= b;
    state = 'busy'; jump(ok);
  }

  g.frame((dt) => {
    if (state === 'ready') { phaseOf.v += dt * (1.6 + level * 0.18); marker = 0.5 + 0.5 * Math.sin(phaseOf.v); bar.mark(marker); bar.set(marker); }
    camera.position.set(0.0, 1.1, 3.8); camera.lookAt(0, 0.85, 0);
  });
  camera.fov = 45; camera.updateProjectionMatrix();

  arms(); place();
  return { start() { hud.button(t({ tr: '🦘 ZIPLA!', en: '🦘 JUMP!' }), { tap: press, cls: 'big wide' }); info(); rebar(); state = 'ready'; } };
}
