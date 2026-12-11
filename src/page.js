/* Entrada das páginas internas (blog, termos, privacidade). */
import { initHeader } from './sections/site.js';
import { initMotion } from './sections/motion.js';
import { initConsent } from './sections/consent.js';
import { initScrollbar } from './sections/scrollbar.js';

initHeader();
initMotion();
initConsent();
initScrollbar();

// Barra de leitura nos artigos
const bar = document.querySelector('.read-progress span');
const body = document.querySelector('.post-body');
if (bar && body) {
  const update = () => {
    const r = body.getBoundingClientRect();
    const total = r.height - window.innerHeight * 0.6;
    const p = Math.min(1, Math.max(0, -r.top / total));
    bar.style.transform = `scaleX(${p.toFixed(4)})`;
  };
  window.addEventListener('scroll', update, { passive: true });
  update();
}

// Sumário: destaca a seção atual
const tocLinks = [...document.querySelectorAll('.post-toc a')];
if (tocLinks.length) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      tocLinks.forEach((a) => a.classList.toggle('is-active', a.getAttribute('href') === `#${e.target.id}`));
    });
  }, { rootMargin: '-20% 0px -70% 0px' });
  document.querySelectorAll('.post-body h2[id]').forEach((h) => io.observe(h));
}

// Copiar link
document.querySelector('[data-copy-link]')?.addEventListener('click', async (e) => {
  try {
    await navigator.clipboard.writeText(location.href.split('#')[0]);
    e.target.textContent = 'Link copiado';
  } catch {
    e.target.textContent = 'Não foi possível copiar';
  }
  setTimeout(() => { e.target.textContent = 'Copiar link'; }, 2200);
});

// Filtro de categorias no blog
const chips = document.querySelectorAll('[data-filter]');
chips.forEach((chip) => chip.addEventListener('click', () => {
  const f = chip.dataset.filter;
  chips.forEach((c) => c.classList.toggle('is-active', c === chip));
  document.querySelectorAll('.post-grid-page .post-card').forEach((card) => {
    const show = !f || card.dataset.cat === f;
    card.hidden = !show;
    if (show) card.classList.add('is-in');
  });
}));
