import { roomsInfo, totals, fmt } from '../plan/house.js';

export function initHeader() {
  const header = document.querySelector('[data-header]');
  const toggle = document.querySelector('[data-menu-toggle]');
  const menu = document.getElementById('menu');
  if (!header) return;

  // Sobre o hero (vídeo) o topo fica transparente; depois dele, sólido
  const hero = document.querySelector('.hero-scroll');
  let lastY = window.scrollY;
  const onScroll = () => {
    const y = window.scrollY;
    const solid = hero ? hero.getBoundingClientRect().bottom < 90 : y > 40;
    const open = header.classList.contains('menu-open');
    header.classList.toggle('is-solid', solid || open);
    // esconde ao descer (fora do hero) e volta ao subir
    const inHero = hero && hero.getBoundingClientRect().bottom > 90;
    if (!open && !inHero && y > lastY + 4 && y > 300) header.classList.add('is-hidden');
    else if (y < lastY - 4 || inHero || y < 300) header.classList.remove('is-hidden');
    lastY = y;
  };
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  toggle?.addEventListener('click', () => {
    const open = toggle.getAttribute('aria-expanded') !== 'true';
    toggle.setAttribute('aria-expanded', String(open));
    menu.classList.toggle('is-open', open);
    header.classList.toggle('menu-open', open);
    if (open) header.classList.add('is-solid');
  });
  menu?.addEventListener('click', (e) => {
    if (e.target.closest('a')) {
      toggle?.setAttribute('aria-expanded', 'false');
      menu.classList.remove('is-open');
    }
  });

  // Destaca o link da seção visível
  const links = [...document.querySelectorAll('.main-nav a[href^="#"]')];
  const map = new Map(links.map((a) => [a.getAttribute('href').slice(1), a]));
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (e.isIntersecting) {
        links.forEach((a) => a.classList.remove('is-active'));
        map.get(e.target.id)?.classList.add('is-active');
      }
    }
  }, { rootMargin: '-45% 0px -50% 0px' });
  map.forEach((_, id) => {
    const el = document.getElementById(id);
    if (el) io.observe(el);
  });
}

export function initReveal() {
  const els = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window)) {
    els.forEach((el) => el.classList.add('is-in'));
    return;
  }
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (e.isIntersecting) {
        e.target.classList.add('is-in');
        io.unobserve(e.target);
      }
    }
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
  els.forEach((el) => io.observe(el));
}

export function initCounters() {
  const els = document.querySelectorAll('[data-count]');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      io.unobserve(e.target);
      const el = e.target;
      const to = Number(el.dataset.count);
      if (reduce) { el.textContent = to.toLocaleString('pt-BR'); continue; }
      const t0 = performance.now();
      const dur = 1600;
      const step = (t) => {
        const k = Math.min(1, (t - t0) / dur);
        const eased = 1 - Math.pow(1 - k, 4);
        el.textContent = Math.round(to * eased).toLocaleString('pt-BR');
        if (k < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }
  }, { threshold: 0.6 });
  els.forEach((el) => io.observe(el));
}

export function initSpecTable() {
  const tbody = document.querySelector('#room-areas tbody');
  if (!tbody) return;
  const rows = roomsInfo
    .filter((r) => r.id !== 'jardim')
    .map((r) => `<tr><th>${r.name}</th><td>${fmt(r.area)} m²</td></tr>`)
    .join('');
  tbody.innerHTML = rows
    + `<tr class="total"><th>Área fechada</th><td>${fmt(totals.closed)} m²</td></tr>`
    + `<tr class="total"><th>Área coberta externa</th><td>${fmt(totals.covered)} m²</td></tr>`;
}

/** Botões "Agendar visita" levam ao formulário e podem pré-preencher o cômodo. */
export function initScheduleLinks() {
  document.addEventListener('click', (e) => {
    const a = e.target.closest('[data-schedule], [data-whatsapp]');
    if (!a) return;
    e.preventDefault();
    const room = a.dataset.roomName;
    const target = document.getElementById('contato');
    if (window.__lenis) window.__lenis.scrollTo(target, { offset: -60 });
    else target?.scrollIntoView({ behavior: 'smooth' });
    window.dispatchEvent(new CustomEvent('schedule:focus', { detail: { room } }));
  });
}
