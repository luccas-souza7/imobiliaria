import { renderPlanSvg } from '../plan/plan2d.js';

/**
 * Planta 2D sobreposta ao visor, com zoom (roda / pinça / botões) e arraste.
 * onRoom(id) é chamado ao clicar em um cômodo.
 */
export function mountPlan2d(host, { onRoom } = {}) {
  host.innerHTML = renderPlanSvg({ interactive: true, title: true });
  const svg = host.querySelector('svg');
  const vb0 = svg.getAttribute('viewBox').split(' ').map(Number);
  let vb = [...vb0];
  const apply = () => svg.setAttribute('viewBox', vb.join(' '));

  const zoomAt = (factor, cx, cy) => {
    const r = svg.getBoundingClientRect();
    // proporção do ponto na tela → coordenadas do viewBox (preserveAspectRatio meet)
    const scale = Math.max(vb[2] / r.width, vb[3] / r.height);
    const offX = (r.width * scale - vb[2]) / 2;
    const offY = (r.height * scale - vb[3]) / 2;
    const px = vb[0] - offX + (cx - r.left) * scale;
    const py = vb[1] - offY + (cy - r.top) * scale;
    const nw = Math.min(vb0[2] * 1.2, Math.max(vb0[2] / 8, vb[2] * factor));
    const k = nw / vb[2];
    vb = [px - (px - vb[0]) * k, py - (py - vb[1]) * k, vb[2] * k, vb[3] * k];
    apply();
  };

  host.addEventListener('wheel', (e) => {
    e.preventDefault();
    zoomAt(e.deltaY > 0 ? 1.15 : 1 / 1.15, e.clientX, e.clientY);
  }, { passive: false });

  const pointers = new Map();
  let moved = 0;
  let pinch0 = 0;
  host.addEventListener('pointerdown', (e) => {
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    host.setPointerCapture(e.pointerId);
    moved = 0;
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      pinch0 = Math.hypot(a.x - b.x, a.y - b.y);
    }
  });
  host.addEventListener('pointermove', (e) => {
    const p = pointers.get(e.pointerId);
    if (!p) return;
    const r = svg.getBoundingClientRect();
    const scale = Math.max(vb[2] / r.width, vb[3] / r.height);
    if (pointers.size === 1) {
      const dx = e.clientX - p.x;
      const dy = e.clientY - p.y;
      moved += Math.abs(dx) + Math.abs(dy);
      vb[0] -= dx * scale;
      vb[1] -= dy * scale;
      apply();
    }
    p.x = e.clientX;
    p.y = e.clientY;
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinch0) zoomAt(pinch0 / d, (a.x + b.x) / 2, (a.y + b.y) / 2);
      pinch0 = d;
      moved = 99;
    }
  });
  const end = (e) => {
    const wasTap = pointers.size === 1 && moved < 6;
    pointers.delete(e.pointerId);
    if (pointers.size < 2) pinch0 = 0;
    if (wasTap && e.type === 'pointerup') {
      const el = document.elementFromPoint(e.clientX, e.clientY);
      const id = el?.closest?.('[data-room]')?.dataset.room;
      if (id) onRoom?.(id);
    }
  };
  host.addEventListener('pointerup', end);
  host.addEventListener('pointercancel', end);

  const zoomUi = document.createElement('div');
  zoomUi.className = 'plan2d-zoom';
  zoomUi.innerHTML = '<button type="button" aria-label="Aproximar">+</button><button type="button" aria-label="Afastar">−</button><button type="button" aria-label="Enquadrar">⤢</button>';
  host.appendChild(zoomUi);
  zoomUi.addEventListener('pointerdown', (e) => e.stopPropagation());
  const [bIn, bOut, bFit] = zoomUi.querySelectorAll('button');
  const center = () => {
    const r = svg.getBoundingClientRect();
    return [r.left + r.width / 2, r.top + r.height / 2];
  };
  bIn.addEventListener('click', () => zoomAt(1 / 1.35, ...center()));
  bOut.addEventListener('click', () => zoomAt(1.35, ...center()));
  bFit.addEventListener('click', () => { vb = [...vb0]; apply(); });

  return {
    setActive(id) {
      svg.querySelectorAll('.room-hit').forEach((el) => el.classList.toggle('is-active', el.dataset.room === id));
    },
  };
}

/** Sem WebGL: mostra só a planta 2D. */
export function showPlan2dFallback(viewerEl) {
  const host = viewerEl.querySelector('#viewer-plan2d');
  host.hidden = false;
  viewerEl.querySelector('#viewer-loading')?.classList.add('is-done');
  viewerEl.querySelector('.viewer-toolbar')?.setAttribute('hidden', '');
  viewerEl.querySelector('.room-list')?.setAttribute('hidden', '');
  mountPlan2d(host);
}
