import { THREE, box } from '../engine/stage.js';
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const rnd = (a, b) => a + Math.random() * (b - a);
export const ease = (t) => t * t * (3 - 2 * t);
export function floor(scene, color = 0xdfeaf2, w = 60, d = 60) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ color, roughness: 0.9 }));
  m.rotation.x = -Math.PI / 2; scene.add(m); return m;
}
export function line3(color = 0xffffff, n = 2) {
  const geo = new THREE.BufferGeometry().setFromPoints(Array.from({ length: n }, () => new THREE.Vector3()));
  const l = new THREE.Line(geo, new THREE.LineBasicMaterial({ color })); l.frustumCulled = false; return l;
}
export function setLine(l, pts) {
  if (l.geometry.attributes.position.count !== pts.length) l.geometry.setFromPoints(pts);
  else { l.geometry.setFromPoints(pts); }
}
export function tickRow(scene, { n = 20, step = 1, z = 0, y = 0.005, color = 0xffffff, w = 0.06, d = 0.5 } = {}) {
  for (let i = 0; i <= n; i++) { const t = box(w, 0.01, d, color); t.position.set(i * step, y, z); scene.add(t); }
}
