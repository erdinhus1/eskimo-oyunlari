import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { StereoEffect } from 'three/examples/jsm/effects/StereoEffect.js';
export { THREE };

const loader = new GLTFLoader();
const cache = new Map();

/** GLB yükler, ortalar, istenen boyuta (en büyük kenar = size) ölçekler, tek renk malzeme verir. */
export function loadModel(url, { size = 1, color = 0xdddddd, metal = 0.1, rough = 0.6 } = {}) {
  let p = cache.get(url);
  if (!p) { p = new Promise((res, rej) => loader.load(url, (g) => res(g.scene), undefined, rej)); cache.set(url, p); }
  return p.then((src) => {
    const obj = src.clone(true);
    obj.traverse((o) => {
      if (o.isMesh) o.material = new THREE.MeshStandardMaterial({ color, metalness: metal, roughness: rough, side: THREE.DoubleSide });
    });
    const box = new THREE.Box3().setFromObject(obj);
    const c = box.getCenter(new THREE.Vector3());
    const s = box.getSize(new THREE.Vector3());
    const k = size / Math.max(s.x, s.y, s.z);
    obj.position.sub(c);
    const inner = new THREE.Group(); inner.add(obj); inner.scale.setScalar(k);
    const w = new THREE.Group(); w.add(inner);
    w.userData.size = s.multiplyScalar(k);
    return w;
  });
}

export class Stage {
  constructor(container, { bg = 0x9fd6f2, fov = 60 } = {}) {
    this.container = container;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(bg);
    this.camera = new THREE.PerspectiveCamera(fov, 1, 0.05, 200);
    this.rig = new THREE.Object3D();
    this.rig.add(this.camera);
    this.scene.add(this.rig);
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    container.appendChild(this.renderer.domElement);
    this.renderer.domElement.style.cssText = 'display:block;width:100%;height:100%;touch-action:none';
    this.paused = false; this.vr = false; this.stereo = null; this.fns = []; this.clock = new THREE.Clock(); this.alive = true;
    this.scene.add(new THREE.HemisphereLight(0xffffff, 0x8aa4b8, 1.1));
    const d = new THREE.DirectionalLight(0xffffff, 1.2); d.position.set(4, 8, 5); this.scene.add(d);
    this._ro = new ResizeObserver(() => this.resize()); this._ro.observe(container);
    this.resize();
    const loop = () => {
      if (!this.alive) return;
      this._raf = requestAnimationFrame(loop);
      const dt = Math.min(this.clock.getDelta(), 0.05);
      if (this.paused) return;
      for (const f of this.fns) f(dt);
      this.render();
    };
    loop();
  }
  onFrame(fn) { this.fns.push(fn); return fn; }
  resize() {
    const w = this.container.clientWidth || 1, h = this.container.clientHeight || 1;
    this.renderer.setSize(w, h, false);
    if (this.stereo) this.stereo.setSize(w, h);
    this.camera.aspect = this.vr ? (w / 2) / h : w / h;
    this.camera.zoom = this.vr || this.noZoom ? 1 : Math.min(1, Math.max(0.5, this.camera.aspect / 1.1));
    this.camera.updateProjectionMatrix();
  }
  setVR(on) {
    this.vr = on;
    if (on && !this.stereo) { this.stereo = new StereoEffect(this.renderer); this.stereo.setEyeSeparation(0.064); }
    this.resize();
  }
  render() { if (this.vr && this.stereo) this.stereo.render(this.scene, this.camera); else this.renderer.render(this.scene, this.camera); }
  dispose() {
    this.alive = false; cancelAnimationFrame(this._raf); this._ro.disconnect();
    this.scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach((m) => { m.map && m.map.dispose(); m.dispose(); }); });
    this.renderer.dispose(); this.renderer.forceContextLoss(); this.renderer.domElement.remove();
  }
}

const M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, metalness: 0, ...o });
export const mat = M;

export function box(w, h, d, color, o) { return new THREE.Mesh(new THREE.BoxGeometry(w, h, d), M(color, o)); }
export function cyl(rt, rb, h, color, seg = 24, o) { return new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), M(color, o)); }
export function sph(r, color, o) { return new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), M(color, o)); }

/** Basit insan figürü (≈1.7 m). Parçalar: upper (kalça pivotlu gövde grubu), torso, head, armL/armR (omuz pivotu), legL/legR (kalça pivotu). */
export function human({ shirt = 0x1d3f9c, pants = 0x2a2a2a, skin = 0xf2c9a0, hair = 0x5a3a1a, hood = false } = {}) {
  const g = new THREE.Group();
  const up = new THREE.Group(); up.position.y = 0.82; g.add(up); g.upper = up;
  const torso = box(0.5, 0.62, 0.28, shirt); torso.position.y = 0.3; up.add(torso);
  const head = sph(0.17, skin); head.position.y = 0.82; up.add(head);
  if (hood) { const h = sph(0.2, shirt); h.position.set(0, 0.84, -0.03); up.add(h); const f = sph(0.14, skin); f.position.set(0, 0.82, 0.06); up.add(f); }
  else { const h = sph(0.175, hair); h.position.set(0, 0.86, -0.02); h.scale.set(1, 0.9, 1); up.add(h); }
  const limb = (parent, len, w, color, x, y) => { const p = new THREE.Group(); p.position.set(x, y, 0); const m = box(w, len, w, color); m.position.y = -len / 2; p.add(m); parent.add(p); return p; };
  g.armL = limb(up, 0.62, 0.13, shirt, -0.33, 0.58); g.armR = limb(up, 0.62, 0.13, shirt, 0.33, 0.58);
  g.legL = limb(g, 0.8, 0.17, pants, -0.14, 0.82); g.legR = limb(g, 0.8, 0.17, pants, 0.14, 0.82);
  g.torso = torso; g.head = head;
  return g;
}

export function labelSprite(text, { w = 512, h = 128, size = 56, color = '#fff', bg = 'rgba(8,30,50,.75)', scale = 1 } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d');
  x.fillStyle = bg; x.beginPath(); x.roundRect(4, 4, w - 8, h - 8, 28); x.fill();
  x.fillStyle = color; x.font = `700 ${size}px system-ui,sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(text, w / 2, h / 2 + 3);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true }));
  s.scale.set(scale * w / 256, scale * h / 256, 1); s.renderOrder = 10;
  return s;
}

/** Kelime kaydırmalı metin plaketi (canvas dokusu). */
export function plaque(title, body, { w = 1024, h = 512, world = [1.6, 0.8] } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d');
  x.fillStyle = '#0d2d47'; x.fillRect(0, 0, w, h);
  x.strokeStyle = '#7fd6ff'; x.lineWidth = 8; x.strokeRect(12, 12, w - 24, h - 24);
  x.fillStyle = '#7fd6ff'; x.font = '700 64px system-ui,sans-serif'; x.textBaseline = 'top'; x.fillText(title, 40, 36);
  x.fillStyle = '#eaf6ff'; x.font = '400 38px system-ui,sans-serif';
  const words = body.split(' '); let line = '', y = 130;
  for (const wd of words) { const t = line ? line + ' ' + wd : wd; if (x.measureText(t).width > w - 80) { x.fillText(line, 40, y); y += 50; line = wd; } else line = t; }
  x.fillText(line, 40, y);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return new THREE.Mesh(new THREE.PlaneGeometry(world[0], world[1]), new THREE.MeshBasicMaterial({ map: t }));
}

// ---- Ses ----
let actx;
export function audio() { try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); } catch {} return actx; }
export function beep(freq = 440, dur = 0.12, type = 'sine', vol = 0.15) {
  const a = audio(); if (!a) return;
  const o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.value = freq; g.gain.value = vol;
  g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + dur);
  o.connect(g); g.connect(a.destination); o.start(); o.stop(a.currentTime + dur);
}
export function makeWhirr() {
  const a = audio(); if (!a) return { set() {}, stop() {} };
  const o = a.createOscillator(), g = a.createGain(); o.type = 'sawtooth'; g.gain.value = 0; o.connect(g); g.connect(a.destination); o.start();
  return { set(v) { o.frequency.value = 60 + v * 18; g.gain.value = Math.min(0.08, v * 0.01); }, stop() { try { o.stop(); } catch {} } };
}
export function vibrate(ms = 30) { try { navigator.vibrate && navigator.vibrate(ms); } catch {} }
