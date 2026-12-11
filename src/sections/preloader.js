/**
 * Abertura do site: "Carregando seu próximo lar".
 *
 * O HTML do preloader já está no index.html (aparece antes do JavaScript).
 * O progresso soma etapas reais: fontes, carregamento da página e o download
 * do vídeo do hero (eventos hero:progress / hero:ready). Fica pelo menos
 * MIN_MS na tela e no máximo MAX_MS (o vídeo continua baixando depois).
 * Ao terminar, dispara "site:ready" e a cortina sobe revelando o hero.
 */
const MIN_MS = 2400;
const MAX_MS = 8000;

export function initPreloader() {
  const el = document.getElementById('preloader');
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!el) {
    root.classList.remove('is-loading');
    queueMicrotask(() => window.dispatchEvent(new Event('site:ready')));
    return;
  }

  const pctEl = el.querySelector('[data-pct]');
  const bar = el.querySelector('.preloader-bar span');
  const t0 = performance.now();
  const parts = { dom: 1, fonts: 0, load: 0, video: 0 };
  const weights = { dom: 0.1, fonts: 0.15, load: 0.2, video: 0.55 };
  let shown = 0;
  let finished = false;

  document.fonts?.ready.then(() => { parts.fonts = 1; });
  if (!document.fonts) parts.fonts = 1;
  if (document.readyState === 'complete') parts.load = 1;
  else window.addEventListener('load', () => { parts.load = 1; }, { once: true });
  window.addEventListener('hero:progress', (e) => { parts.video = Math.max(parts.video, e.detail || 0); });
  window.addEventListener('hero:ready', () => { parts.video = 1; });
  // Sem hero com vídeo (ou movimento reduzido): essa etapa não conta
  if (!document.getElementById('hero-video') || reduce) parts.video = 1;

  const target = () => Object.keys(parts).reduce((s, k) => s + parts[k] * weights[k], 0);

  function tick(now) {
    if (finished) return;
    const elapsed = now - t0;
    let goal = target();
    if (elapsed > MAX_MS) goal = 1;
    // nunca passa de um ritmo que acompanha o tempo mínimo
    goal = Math.min(goal, elapsed / MIN_MS);
    shown += (goal - shown) * 0.08;
    if (goal >= 1 && shown > 0.995) shown = 1;
    const pct = Math.round(shown * 100);
    if (pctEl) pctEl.textContent = String(pct);
    if (bar) bar.style.transform = `scaleX(${shown.toFixed(4)})`;
    if (shown >= 1) { finish(); return; }
    requestAnimationFrame(tick);
  }

  function finish() {
    finished = true;
    window.scrollTo(0, 0);
    el.classList.add('is-done');
    el.setAttribute('aria-busy', 'false');
    // a cortina sobe; o site libera a rolagem logo em seguida
    setTimeout(() => {
      root.classList.remove('is-loading');
      root.classList.add('is-loaded');
      window.dispatchEvent(new Event('site:ready'));
    }, reduce ? 0 : 650);
    setTimeout(() => el.remove(), reduce ? 50 : 1700);
  }

  requestAnimationFrame(tick);
}
