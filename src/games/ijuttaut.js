import { THREE, box, sph, human, beep, vibrate } from '../engine/stage.js';
import { clamp, rnd, ease, line3, setLine } from './util.js';

export async function setup(g) {
  const { scene, camera, hud, t, U } = g;
  const HALF = 12; // buz pistinin yarı uzunluğu (z)
  const ice = new THREE.Mesh(new THREE.PlaneGeometry(7, HALF * 2 + 8), new THREE.MeshStandardMaterial({ color: 0xcdeeff, roughness: 0.15, metalness: 0.1 }));
  ice.rotation.x = -Math.PI / 2; scene.add(ice);
  const snow = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 })); snow.rotation.x = -Math.PI / 2; snow.position.y = -0.02; scene.add(snow);
  for (const z of [-HALF, HALF]) { const l = box(7, 0.01, 0.12, z < 0 ? 0xff6b5a : 0x4a8bff); l.position.set(0, 0.01, z); scene.add(l); }
  const mid = box(7, 0.01, 0.06, 0x9fb7c8); mid.position.set(0, 0.01, 0); scene.add(mid);
  for (const x of [-3.6, 3.6]) { const b = box(0.2, 0.4, HALF * 2 + 8, 0xdde8ef); b.position.set(x, 0.2, 0); scene.add(b); }

  const me = human({ shirt: 0x1d2f8c, pants: 0x1a1a1a, hood: true });
  const rv = human({ shirt: 0x7a2a8c, pants: 0x1a1a1a, hood: true });
  for (const p of [me, rv]) { p.upper.rotation.x = 0.45; p.armL.visible = true; scene.add(p); }
  me.rotation.y = Math.PI; // oyuncu -z'ye (rakip çizgisine) bakar... aşağıda yerleştirilir
  rv.rotation.y = 0;
  const ball = sph(0.16, 0x111111, { roughness: 0.3 }); ball.position.y = 0.16; scene.add(ball);
  const whip = line3(0x6a4a2a, 24); scene.add(whip);

  // z: oyuncu +z tarafında (arkası +z çizgisi), rakip -z tarafında. b=-1 → oyuncu çizgisi (+HALF), b=+1 → rakip çizgisi (-HALF)
  let b = 0, bTarget = 0, state = 'idle', pw = 0, aim = 0, phase = 0, tt = 0, rivalWins = 0, myWins = 0;
  const zOf = (v) => -v * HALF;

  const bPow = hud.bar(t({ tr: 'GÜÇ', en: 'POWER' }), '#ff9a4a'); bPow.mark(0);
  const bAim = hud.bar(t({ tr: 'YÖN', en: 'AIM' }), '#7fd6ff'); bAim.mark(0.5); bAim.zone(0.4, 0.6);
  bPow.zone(0.65, 0.95);

  function place() {
    const bz = zOf(b);
    ball.position.set(0, 0.16, bz);
    me.position.set(-0.7, 0, bz + 1.9); me.rotation.y = Math.PI;
    rv.position.set(0.7, 0, bz - 1.9); rv.rotation.y = 0;
    hud.score(`${t({ tr: 'Top', en: 'Ball' })}: ${(b * 100).toFixed(0)}%`);
  }
  function whipAnim(from, to, k) {
    const pts = [];
    for (let i = 0; i < 24; i++) {
      const u = i / 23; const p = new THREE.Vector3().lerpVectors(from, to, u);
      p.y += Math.sin(u * Math.PI) * (1 - k) * 1.1 + 0.9 * (1 - u) * (1 - k);
      p.x += Math.sin(u * 9 + k * 12) * 0.12 * (1 - k) * u;
      pts.push(p);
    }
    setLine(whip, pts);
  }

  function hit(who, power, aimErr) {
    const dir = who === 'me' ? 1 : -1;
    const good = 1 - clamp(Math.abs(aimErr), 0, 1) * 0.9;
    const step = 0.04 + 0.27 * power * good;
    state = 'whip'; tt = 0;
    const striker = who === 'me' ? me : rv;
    const hand = new THREE.Vector3(striker.position.x + (who === 'me' ? 0.3 : -0.3), 1.1, striker.position.z);
    const bz0 = ball.position.z; const b0 = b; b = clamp(b + dir * step, -1.05, 1.05);
    const bz1 = zOf(b);
    beep(who === 'me' ? 480 : 360, 0.1, 'triangle');
    const f = g.frame((dt) => {
      tt += dt;
      const k = clamp(tt / 0.55, 0, 1);
      whipAnim(hand, new THREE.Vector3(0, 0.16, bz0), clamp(k * 1.6, 0, 1) * (k < 0.6 ? 0 : 1));
      if (tt > 0.5) { const m = clamp((tt - 0.5) / 0.8, 0, 1); ball.position.z = bz0 + (bz1 - bz0) * ease(m); }
      striker.upper.rotation.x = 0.45 + Math.sin(k * Math.PI) * 0.5;
      if (tt >= 1.3) { g.stage.fns.splice(g.stage.fns.indexOf(f), 1); whip.visible = false; striker.upper.rotation.x = 0.45; after(who); }
    });
    whip.visible = true;
  }
  function after(who) {
    place();
    if (b >= 1) return g.finish({ win: true, text: t({ tr: 'Topu rakibin çizgisinin ardına geçirdin!', en: 'You drove the ball past the rival\'s line!' }) });
    if (b <= -1) return g.finish({ win: false, text: t({ tr: 'Top senin çizginin ardına geçti.', en: 'The ball crossed your line.' }) });
    if (who === 'me') { state = 'rival'; hud.info(t({ tr: 'Rakip vuruyor…', en: 'Rival\'s turn…' })); g.after(() => hit('rv', rnd(0.35, 1) ** 0.9, rnd(-0.6, 0.6)), 700); }
    else turn();
  }
  function turn() { state = 'power'; phase = 0; pw = 0; aim = 0; hud.info(t({ tr: 'GÜÇ: ölçer yüksekken dokun', en: 'POWER: tap when high' })); bPow.set(0); }

  function tap() {
    if (state === 'power') { pw = Math.abs(Math.sin(phase)); state = 'aim'; phase = 0; hud.info(t({ tr: 'YÖN: ortada dokun', en: 'AIM: tap in the middle' })); beep(500, 0.05); }
    else if (state === 'aim') { aim = Math.sin(phase); state = 'busy'; hit('me', pw, aim); }
  }

  g.frame((dt) => {
    if (state === 'power') { phase += dt * 3.4; const v = Math.abs(Math.sin(phase)); bPow.set(v); bPow.mark(v); }
    if (state === 'aim') { phase += dt * 4.2; const v = Math.sin(phase); bAim.mark(0.5 + v / 2); bAim.set(0.5 + v / 2); }
    const bz = ball.position.z;
    camera.position.set(6.5, 4.2, bz + 0.5); camera.lookAt(0, 0.4, bz);
  });
  camera.fov = 50; camera.updateProjectionMatrix();
  whip.visible = false; place();

  return { start() { hud.button(t({ tr: '🪢 VUR!', en: '🪢 WHIP!' }), { tap, cls: 'big wide' }); turn(); } };
}
