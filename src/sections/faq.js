/**
 * Perguntas frequentes em acordeão animado: abrir uma fecha a anterior,
 * e tanto a abertura quanto o fechamento deslizam (altura + opacidade).
 * Usa <details>, então sem JavaScript continua funcionando.
 */
export function initFaq(root = document) {
  const list = root.querySelector('.faq-list');
  if (!list) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const items = [...list.querySelectorAll('details')];
  const DUR = 520;
  const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';

  // envolve a resposta para animar a altura sem mexer no padding
  items.forEach((d) => {
    const summary = d.querySelector('summary');
    let body = d.querySelector('.faq-a');
    if (!body) {
      body = document.createElement('div');
      body.className = 'faq-a';
      [...d.childNodes].filter((n) => n !== summary).forEach((n) => body.appendChild(n));
      d.appendChild(body);
    }
  });

  const running = new WeakMap();

  function animate(d, open) {
    const body = d.querySelector('.faq-a');
    running.get(d)?.cancel();
    if (reduce) { d.open = open; return; }
    if (open) d.open = true;
    const from = open ? 0 : body.offsetHeight;
    const to = open ? body.scrollHeight : 0;
    d.classList.toggle('is-opening', open);
    d.classList.toggle('is-closing', !open);
    const anim = body.animate(
      [{ height: `${from}px`, opacity: open ? 0 : 1 }, { height: `${to}px`, opacity: open ? 1 : 0 }],
      { duration: DUR, easing: EASE },
    );
    running.set(d, anim);
    anim.onfinish = () => {
      running.delete(d);
      if (!open) d.open = false;
      d.classList.remove('is-opening', 'is-closing');
    };
    anim.oncancel = () => d.classList.remove('is-opening', 'is-closing');
  }

  items.forEach((d) => {
    d.querySelector('summary').addEventListener('click', (e) => {
      e.preventDefault();
      const willOpen = !d.open || d.classList.contains('is-closing');
      if (willOpen) {
        items.forEach((o) => { if (o !== d && o.open && !o.classList.contains('is-closing')) animate(o, false); });
        animate(d, true);
      } else {
        animate(d, false);
      }
    });
  });
}
