const q = (el, s) => el.querySelector(s);

export class Hud {
  constructor(root, { onExit }) {
    this.root = root;
    root.innerHTML = `
      <div class="hud-top"><div class="hud-title"></div><div class="hud-score"></div><button class="hud-x" aria-label="close">✕</button></div>
      <div class="hud-info"></div>
      <div class="hud-mid"></div>
      <div class="hud-bottom"></div>
      <div class="hud-dialog" hidden></div>`;
    q(root, '.hud-x').onclick = onExit;
    this.mid = q(root, '.hud-mid'); this.bottom = q(root, '.hud-bottom'); this.dlg = q(root, '.hud-dialog');
  }
  title(t) { q(this.root, '.hud-title').textContent = t; }
  score(t) { q(this.root, '.hud-score').textContent = t; }
  info(t) { q(this.root, '.hud-info').innerHTML = t; }
  clear() { this.mid.innerHTML = ''; this.bottom.innerHTML = ''; }

  /** İlerleme çubuğu. set(0..1), zone(a,b) hedef bölge, mark(v) işaretçi. */
  bar(label, color = '#7fd6ff') {
    const el = document.createElement('div'); el.className = 'hbar';
    el.innerHTML = `<span class="l"></span><div class="track"><i class="zone" hidden></i><b class="fill"></b><u class="mark" hidden></u></div>`;
    q(el, '.l').textContent = label; q(el, '.fill').style.background = color;
    this.mid.appendChild(el);
    const fill = q(el, '.fill'), zone = q(el, '.zone'), mark = q(el, '.mark'), l = q(el, '.l');
    const cl = (v) => Math.max(0, Math.min(1, v));
    return {
      el, set(v) { fill.style.width = cl(v) * 100 + '%'; },
      zone(a, b) { zone.hidden = false; zone.style.left = cl(a) * 100 + '%'; zone.style.width = cl(b - a) * 100 + '%'; },
      mark(v) { mark.hidden = false; mark.style.left = cl(v) * 100 + '%'; },
      label(t) { l.textContent = t; }, color(c) { fill.style.background = c; },
    };
  }

  /** Dokunmatik düğme. down/up (basılı tutma) veya tap. */
  button(label, { down, up, tap, cls = '' } = {}) {
    const b = document.createElement('button'); b.className = 'hbtn ' + cls; b.innerHTML = label;
    const on = (e) => { e.preventDefault(); b.classList.add('on'); down && down(); tap && tap(); };
    const off = (e) => { e && e.preventDefault(); if (!b.classList.contains('on')) return; b.classList.remove('on'); up && up(); };
    b.addEventListener('pointerdown', (e) => { b.setPointerCapture && b.setPointerCapture(e.pointerId); on(e); });
    b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('lostpointercapture', off);
    b.addEventListener('contextmenu', (e) => e.preventDefault());
    this.bottom.appendChild(b);
    return b;
  }

  dialog(html, buttons = []) {
    this.dlg.hidden = false;
    this.dlg.innerHTML = `<div class="dbox"><div class="dbody">${html}</div><div class="dbtns"></div></div>`;
    const wrap = q(this.dlg, '.dbtns');
    buttons.forEach(({ label, cb, cls }) => { const b = document.createElement('button'); b.className = 'hbtn ' + (cls || ''); b.innerHTML = label; b.onclick = () => { this.dlg.hidden = true; cb && cb(); }; wrap.appendChild(b); });
  }
  hideDialog() { this.dlg.hidden = true; }
}
