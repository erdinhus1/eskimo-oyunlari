import { Stage, audio } from '../engine/stage.js';
import { Hud } from '../engine/hud.js';
import { pushLayer, closeTop } from '../engine/nav.js';
import { GAMES, UI } from './meta.js';

const impl = {
  'bench-reach': () => import('./bench-reach.js'),
  'ear-lift': () => import('./ear-lift.js'),
  'hand-pull': () => import('./hand-pull.js'),
  'imilugtaq': () => import('./imilugtaq.js'),
  'nuqluqtuk': () => import('./nuqluqtuk.js'),
  'ijuttaut': () => import('./ijuttaut.js'),
  'stick-jump': () => import('./stick-jump.js'),
  'twist-around-stick': () => import('./twist-around-stick.js'),
  'tunummijuk': () => import('./tunummijuk.js'),
};

export function gameMeta(id) { return GAMES.find((g) => g.id === id); }

export async function playGame(id, { lang = 'tr', onClose } = {}) {
  const meta = gameMeta(id); if (!meta) return;
  const wrap = document.createElement('div'); wrap.className = 'game';
  wrap.innerHTML = '<div class="game-view"></div><div class="hud"></div>';
  document.body.appendChild(wrap);
  let closed = false, session = null;

  const cleanup = () => { if (session) { session.timers.forEach(clearTimeout); session.cleanups.forEach((f) => { try { f(); } catch {} }); try { session.stage.dispose(); } catch {} session = null; } };
  const hardClose = () => { if (closed) return; closed = true; cleanup(); wrap.remove(); onClose && onClose(); };
  pushLayer(hardClose);
  const exit = () => closeTop();

  async function build(autostart) {
    cleanup();
    const view = wrap.querySelector('.game-view'); view.innerHTML = '';
    const hudEl = wrap.querySelector('.hud');
    const hud = new Hud(hudEl, { onExit: exit });
    const stage = new Stage(view, { bg: meta.bg });
    const t = (o) => (o && (o[lang] || o.tr)) || '';
    const U = UI[lang];
    const g = {
      id, lang, meta, stage, scene: stage.scene, camera: stage.camera, hud, t, U,
      timers: [], cleanups: [],
      frame: (fn) => stage.onFrame(fn),
      after(fn, ms) { const h = setTimeout(() => { if (!closed) fn(); }, ms); this.timers.push(h); return h; },
      onCleanup(fn) { this.cleanups.push(fn); },
      finish({ win, text, extra = '' }) {
        const head = win === true ? U.win : win === false ? U.lose : U.draw;
        hud.clear();
        hud.dialog(`<h2>${head}</h2><p>${text}</p>${extra}`, [
          { label: '↻ ' + U.again, cb: () => build(true), cls: 'pri' },
          { label: U.exit, cb: exit },
        ]);
      },
    };
    session = g;
    hud.title(meta.icon + ' ' + meta.title);
    hud.dialog(`<h2>${U.loading}</h2>`, []);
    try {
      const mod = await impl[id]();
      if (closed || session !== g) return;
      const game = await mod.setup(g);
      if (closed || session !== g) return;
      const go = () => { audio(); hud.hideDialog(); game.start(); };
      if (autostart) go();
      else hud.dialog(`<h2>${meta.icon} ${meta.title}</h2><p>${t(meta.rules)}</p><p class="how"><b>${U.how}:</b> ${t(meta.how)}</p>`,
        [{ label: '▶ ' + U.start, cb: go, cls: 'pri' }, { label: U.exit, cb: exit }]);
    } catch (e) {
      console.error(e);
      hud.dialog(`<h2>⚠</h2><p>${String(e && e.message || e)}</p>`, [{ label: U.exit, cb: exit }]);
    }
  }
  await build(false);
}
