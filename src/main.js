import { initHeader, initCounters, initSpecTable, initScheduleLinks } from './sections/site.js';
import { initGallery } from './sections/gallery.js';
import { initHeroScroll } from './sections/heroScroll.js';
import { initSchedule } from './sections/schedule.js';
import { initSimulator } from './sections/simulator.js';
import { initMotion } from './sections/motion.js';
import { initConsent } from './sections/consent.js';
import { initPostTeasers } from './sections/posts.js';
import { initPreloader } from './sections/preloader.js';
import { initScrollbar } from './sections/scrollbar.js';
import { initFaq } from './sections/faq.js';

initHeroScroll();
initPreloader();
initScrollbar();
initHeader();
initSpecTable();
initGallery();
initPostTeasers();
initMotion();
initCounters();
initFaq();
initSimulator();
initSchedule(document.getElementById('schedule'));
initScheduleLinks();
initConsent();

/* ---------- Visor 3D: carregado só quando a seção se aproxima ---------- */
const viewerEl = document.getElementById('viewer');

function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGL2RenderingContext && c.getContext('webgl2')) || !!c.getContext('webgl');
  } catch {
    return false;
  }
}

let viewerLoading = false;
async function loadViewer() {
  if (viewerLoading) return;
  viewerLoading = true;
  const loading = document.getElementById('viewer-loading');
  try {
    if (!hasWebGL()) throw new Error('webgl');
    const { createViewer } = await import('./viewer/index.js');
    await createViewer(viewerEl);
  } catch (err) {
    console.error(err);
    loading.querySelector('p').textContent = 'Seu navegador não conseguiu abrir o 3D. Mostrando a planta 2D.';
    loading.querySelector('.loader-ring')?.remove();
    const { showPlan2dFallback } = await import('./viewer/plan2dOverlay.js');
    showPlan2dFallback(viewerEl);
  }
}

if (viewerEl) {
  const io = new IntersectionObserver((entries) => {
    if (entries.some((e) => e.isIntersecting)) {
      io.disconnect();
      loadViewer();
    }
  }, { rootMargin: '600px 0px' });
  io.observe(viewerEl);
}
