import { THREE } from './stage.js';

/** Cihaz yönelimini (jiroskop) kameraya uygular. Cardboard VR için. */
export class Gyro {
  constructor() {
    this.q = new THREE.Quaternion(); this.has = false; this.base = new THREE.Quaternion(); this.baseSet = false;
    this._e = new THREE.Euler(); this._q1 = new THREE.Quaternion(-Math.sqrt(0.5), 0, 0, Math.sqrt(0.5)); this._q0 = new THREE.Quaternion();
    this._z = new THREE.Vector3(0, 0, 1);
    this._h = (ev) => {
      if (ev.alpha == null) return;
      this.has = true;
      const o = (screen.orientation && screen.orientation.angle) || window.orientation || 0;
      this._e.set(THREE.MathUtils.degToRad(ev.beta), THREE.MathUtils.degToRad(ev.alpha), -THREE.MathUtils.degToRad(ev.gamma), 'YXZ');
      this.q.setFromEuler(this._e).multiply(this._q1).multiply(this._q0.setFromAxisAngle(this._z, -THREE.MathUtils.degToRad(o)));
    };
  }
  async start() {
    try {
      if (typeof DeviceOrientationEvent !== 'undefined' && DeviceOrientationEvent.requestPermission) await DeviceOrientationEvent.requestPermission();
    } catch {}
    window.addEventListener('deviceorientation', this._h, true);
    this.baseSet = false;
  }
  stop() { window.removeEventListener('deviceorientation', this._h, true); this.has = false; }
  /** Başlangıç yönünü (yaw) sıfırlar: bakılan yön = ileri. */
  recenter() { this.baseSet = false; }
  /** out: kamera quaternion'u; yaw sıfırlama dahil. */
  apply(camera) {
    if (!this.has) return false;
    if (!this.baseSet) {
      const e = new THREE.Euler().setFromQuaternion(this.q, 'YXZ');
      this.base.setFromAxisAngle(new THREE.Vector3(0, 1, 0), -e.y); this.baseSet = true;
    }
    camera.quaternion.copy(this.base).multiply(this.q);
    return true;
  }
}

export async function lockLandscape(on) {
  try {
    const { ScreenOrientation } = await import('@capacitor/screen-orientation');
    if (on) await ScreenOrientation.lock({ orientation: 'landscape' }); else await ScreenOrientation.unlock();
  } catch {
    try { if (on) await screen.orientation.lock('landscape'); else screen.orientation.unlock(); } catch {}
  }
}
