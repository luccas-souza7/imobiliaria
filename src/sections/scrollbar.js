/**
 * Barra de rolagem própria, discreta: só o "polegar", sem trilho cinza.
 * Aparece enquanto a página rola (ou quando o mouse chega na borda direita)
 * e esmaece até sumir quando a rolagem para. Pode ser arrastada.
 * Em telas de toque fica a barra nativa, que já se comporta assim.
 */
export function initScrollbar() {
  if (!matchMedia('(pointer: fine)').matches) return;
  const root = document.documentElement;
  root.classList.add('has-scrollbar');

  const bar = document.createElement('div');
  bar.className = 'scrollbar';
  bar.setAttribute('aria-hidden', 'true');
  bar.innerHTML = '<span class="scrollbar-thumb"></span>';
  document.body.appendChild(bar);
  const thumb = bar.firstElementChild;

  let vh = 0;
  let max = 0;
  let thumbH = 0;
  let hideTimer = 0;
  let dragging = false;

  const measure = () => {
    vh = window.innerHeight;
    max = Math.max(0, document.documentElement.scrollHeight - vh);
    const track = vh - 8;
    thumbH = max > 0 ? Math.max(44, Math.round((vh / (max + vh)) * track)) : 0;
    thumb.style.height = `${thumbH}px`;
    bar.hidden = max <= 0;
    place();
  };
  const place = () => {
    const track = vh - 8 - thumbH;
    const k = max > 0 ? window.scrollY / max : 0;
    thumb.style.transform = `translate3d(0, ${(Math.min(1, Math.max(0, k)) * track).toFixed(1)}px, 0)`;
  };
  const show = () => {
    bar.classList.add('is-visible');
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => { if (!dragging && !bar.matches(':hover')) bar.classList.remove('is-visible'); }, 1000);
  };

  window.addEventListener('scroll', () => { place(); show(); }, { passive: true });
  window.addEventListener('resize', measure);
  new ResizeObserver(measure).observe(document.body);
  window.addEventListener('mousemove', (e) => { if (e.clientX > window.innerWidth - 18) show(); }, { passive: true });
  bar.addEventListener('mouseleave', show);

  // Arrastar o polegar
  let startY = 0;
  let startScroll = 0;
  thumb.addEventListener('pointerdown', (e) => {
    dragging = true;
    startY = e.clientY;
    startScroll = window.scrollY;
    thumb.setPointerCapture(e.pointerId);
    bar.classList.add('is-dragging', 'is-visible');
    e.preventDefault();
  });
  thumb.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const track = vh - 8 - thumbH;
    const y = startScroll + ((e.clientY - startY) / Math.max(1, track)) * max;
    if (window.__lenis) window.__lenis.scrollTo(y, { immediate: true });
    else window.scrollTo(0, y);
  });
  const end = () => { dragging = false; bar.classList.remove('is-dragging'); show(); };
  thumb.addEventListener('pointerup', end);
  thumb.addEventListener('pointercancel', end);

  measure();
}
