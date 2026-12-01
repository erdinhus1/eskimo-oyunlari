import { THREE, box, audio } from './engine/stage.js';

/** Yıldızlı gökyüzü + hareketli kuzey ışıkları (aurora). Tavandaki cam bölmeden görünür. */
export function buildSky(scene) {
  scene.background = new THREE.Color(0x040a18);
  const N = 900, pos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const u = Math.random() * Math.PI * 2, v = Math.acos(Math.random() * 0.95 + 0.05), r = 90;
    pos.set([r * Math.sin(v) * Math.cos(u), r * Math.cos(v), r * Math.sin(v) * Math.sin(u)], i * 3);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const stars = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0.9, fog: false }));
  scene.add(stars);

  const uniforms = { time: { value: 0 } };
  const mat = new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `varying vec2 vUv; uniform float time;
      float wv(float x, float h){ return sin(x*3.0+time*0.45)*0.5 + sin(x*7.0-time*0.7+h*2.0)*0.3 + sin(x*13.0+time*1.2)*0.2; }
      void main(){
        float h = vUv.y; float w = wv(vUv.x*5.0, h);
        float band = smoothstep(0.0,0.3,h) * smoothstep(1.0,0.3,h + 0.18*w);
        float streak = 0.55 + 0.45*sin(vUv.x*70.0 + w*7.0 + time*0.8);
        vec3 col = mix(vec3(0.1,1.0,0.55), vec3(0.6,0.25,0.95), smoothstep(0.4,1.0,h));
        float a = band * (0.3 + 0.7*streak) * (0.55 + 0.45*sin(time*0.3 + vUv.x*4.0));
        gl_FragColor = vec4(col*a, a);
      }`,
  });
  const curtains = [];
  [[55, 26, 0.9, 1.6], [75, 34, 3.4, 1.9], [95, 42, 5.0, 2.2]].forEach(([r, y, th, len], i) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 24 + i * 6, 96, 1, true, th, len), mat);
    m.position.y = y; m.renderOrder = 2; scene.add(m); curtains.push(m);
  });
  return { update(t) { uniforms.time.value = t; } };
}

/** Cam bölmenin üstünde yağan kar (yalnızca tavanın üstünde, salonun içine girmez). */
export function buildSnow(scene, { y0 = 5.4, y1 = 22, x = 16, z = 12, n = 700 } = {}) {
  const pos = new Float32Array(n * 3), vel = new Float32Array(n);
  for (let i = 0; i < n; i++) { pos.set([(Math.random() - 0.5) * 2 * x, y0 + Math.random() * (y1 - y0), (Math.random() - 0.5) * 2 * z], i * 3); vel[i] = 0.6 + Math.random() * 1.1; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 0.12, transparent: true, opacity: 0.9, depthWrite: false }));
  scene.add(pts);
  return {
    update(dt, t) {
      const a = g.attributes.position;
      for (let i = 0; i < n; i++) {
        let y = a.getY(i) - vel[i] * dt; let px = a.getX(i) + Math.sin(t * 0.7 + i) * dt * 0.35;
        if (y < y0) { y = y1; px = (Math.random() - 0.5) * 2 * x; a.setZ(i, (Math.random() - 0.5) * 2 * z); }
        a.setY(i, y); a.setX(i, px);
      }
      a.needsUpdate = true;
    },
  };
}

function iceTexture() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d');
  x.fillStyle = '#eaf6ff'; x.fillRect(0, 0, 512, 256);
  x.strokeStyle = '#a9cde6'; x.lineWidth = 4;
  const rows = 8, h = 256 / rows;
  for (let r = 0; r < rows; r++) {
    const y = r * h; x.beginPath(); x.moveTo(0, y); x.lineTo(512, y); x.stroke();
    const n = 12, w = 512 / n, off = (r % 2) * (w / 2);
    for (let k = 0; k <= n; k++) { x.beginPath(); x.moveTo(k * w + off, y); x.lineTo(k * w + off, y + h); x.stroke(); }
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}

/** İglu: buz bloklu yarım küre, giriş tüneli ve içeride sıcak ışık. */
export function buildIgloo(scene, x, z, { r = 1.8, face = Math.PI / 2 } = {}) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = face - Math.PI / 2;
  const tex = iceTexture(); tex.repeat.set(3, 1);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(r, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ map: tex, color: 0xf4fbff, roughness: 0.45, emissive: 0x1a3a55, emissiveIntensity: 0.25 }));
  g.add(dome);
  const tunnel = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 1.3, 24, 1, true, Math.PI / 2, Math.PI), new THREE.MeshStandardMaterial({ map: tex, color: 0xf4fbff, roughness: 0.45, side: THREE.DoubleSide }));
  tunnel.rotation.x = Math.PI / 2; tunnel.position.set(0, 0, r + 0.15);
  g.add(tunnel);
  const door = new THREE.Mesh(new THREE.CircleGeometry(0.55, 24, 0, Math.PI), new THREE.MeshBasicMaterial({ color: 0x0b0f14, side: THREE.DoubleSide }));
  door.position.set(0, 0, r + 0.78); g.add(door);
  const glow = new THREE.PointLight(0xffa24a, 14, 5, 2); glow.position.set(0, 0.8, r * 0.2); g.add(glow);
  const snow = new THREE.Mesh(new THREE.CircleGeometry(r + 1.1, 40), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 }));
  snow.rotation.x = -Math.PI / 2; snow.position.y = 0.012; g.add(snow);
  scene.add(g); return g;
}

/** İnuksuk: üst üste dizilmiş taşlardan insan biçimli İnuit yol işareti. */
export function buildInuksuk(scene, x, z, ry = 0) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry;
  const rock = 0x7d8791, rock2 = 0x6b747d;
  const add = (w, h, d, px, py, pz, c = rock, rz = 0) => { const m = box(w, h, d, c, { roughness: 0.95 }); m.position.set(px, py, pz); m.rotation.z = rz; g.add(m); return m; };
  add(0.34, 0.8, 0.3, -0.26, 0.4, 0, rock2); add(0.34, 0.8, 0.3, 0.26, 0.4, 0, rock);
  add(0.9, 0.22, 0.32, 0, 0.9, 0, rock2);
  add(0.42, 0.55, 0.34, 0, 1.28, 0, rock);
  add(1.7, 0.2, 0.28, 0, 1.45, 0, rock2, 0.04);
  add(0.3, 0.3, 0.3, 0, 1.72, 0, rock);
  scene.add(g); return g;
}

// ---- Ses: rüzgâr ve adım sesi ----
let wind = null;
export function startAmbient() {
  const a = audio(); if (!a || wind) return;
  const len = a.sampleRate * 2, buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0);
  let last = 0; for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; }
  const src = a.createBufferSource(); src.buffer = buf; src.loop = true;
  const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420;
  const gain = a.createGain(); gain.gain.value = 0.16;
  const lfo = a.createOscillator(), lg = a.createGain(); lfo.frequency.value = 0.12; lg.gain.value = 0.07; lfo.connect(lg); lg.connect(gain.gain); lfo.start();
  src.connect(lp); lp.connect(gain); gain.connect(a.destination); src.start();
  wind = { stop() { try { src.stop(); lfo.stop(); } catch {} wind = null; } };
}
export function stopAmbient() { wind && wind.stop(); }
export function footstep() {
  const a = audio(); if (!a) return;
  const len = Math.floor(a.sampleRate * 0.07), buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
  const s = a.createBufferSource(); s.buffer = buf; const f = a.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 0.8;
  const g = a.createGain(); g.gain.value = 0.22; s.connect(f); f.connect(g); g.connect(a.destination); s.start();
}
export function chime(freq = 880) {
  const a = audio(); if (!a) return;
  [1, 1.5].forEach((m, i) => { const o = a.createOscillator(), g = a.createGain(); o.type = 'sine'; o.frequency.value = freq * m; g.gain.value = 0.09; g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + 0.5 + i * 0.1); o.connect(g); g.connect(a.destination); o.start(a.currentTime + i * 0.07); o.stop(a.currentTime + 0.7); });
}
