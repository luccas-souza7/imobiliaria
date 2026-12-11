/**
 * Sistema de animações do site.
 *
 * - [data-split]: títulos entram palavra a palavra, de baixo para cima.
 * - .reveal: entrada suave; dentro de [data-stagger] os filhos entram em cascata.
 * - [data-parallax="0.15"]: deslocamento vertical leve conforme a rolagem.
 * - .feature-grid svg: os ícones se desenham ao aparecer.
 * - Rolagem suave (Lenis) no desktop; no toque fica a rolagem nativa.
 * Tudo respeita prefers-reduced-motion.
 */
import Lenis from 'lenis';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

function splitWords(el) {
  if (el.dataset.splitDone) return;
  el.dataset.splitDone = '1';
  const walk = (node) => {
    const out = [];
    node.childNodes.forEach((child) => {
      if (child.nodeType === Node.TEXT_NODE) {
        child.textContent.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) { out.push(document.createTextNode(' ')); return; }
          const w = document.createElement('span');
          w.className = 'w';
          const inner = document.createElement('span');
          inner.textContent = part;
          w.appendChild(inner);
          out.push(w);
        });
      } else if (child.nodeType === Node.ELEMENT_NODE) {
        const clone = child.cloneNode(false);
        walk(child).forEach((n) => clone.appendChild(n));
        // um elemento (ex.: <em>) vira uma "palavra" com seus próprios spans
        out.push(clone);
      }
    });
    return out;
  };
  const label = el.textContent.replace(/\s+/g, ' ').trim();
  const nodes = walk(el);
  el.textContent = '';
  nodes.forEach((n) => el.appendChild(n));
  el.setAttribute('aria-label', label);
  el.querySelectorAll('.w').forEach((w, i) => {
    w.setAttribute('aria-hidden', 'true');
    w.style.setProperty('--i', i);
  });
}

export function initMotion() {
  document.documentElement.classList.add('js-motion');

  // Títulos palavra a palavra
  document.querySelectorAll('[data-split]').forEach(splitWords);

  // Cascata: atraso por índice dentro de [data-stagger]
  document.querySelectorAll('[data-stagger]').forEach((group) => {
    [...group.children].forEach((c, i) => c.style.setProperty('--d', `${Math.min(i, 8) * 80}ms`));
  });

  const targets = document.querySelectorAll('.reveal, [data-split], .feature-grid li, .img-reveal');
  if (reduce || !('IntersectionObserver' in window)) {
    targets.forEach((el) => el.classList.add('is-in'));
  } else {
    // .img-reveal começa recortado (clip-path) e por isso nunca "intersecta":
    // observa o pai e aplica a classe no próprio elemento
    const proxies = new Map();
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        (proxies.get(e.target) || [e.target]).forEach((el) => el.classList.add('is-in'));
        io.unobserve(e.target);
      }
    }, { threshold: 0.15, rootMargin: '0px 0px -8% 0px' });
    targets.forEach((el) => {
      if (el.classList.contains('img-reveal') && el.parentElement) {
        const host = el.parentElement;
        if (!proxies.has(host)) proxies.set(host, []);
        proxies.get(host).push(el);
        io.observe(host);
      } else io.observe(el);
    });
  }

  // Elementos criados depois (galeria, blog) chamam isto
  window.__observeReveal = (root) => {
    const els = root.querySelectorAll('.reveal, .img-reveal');
    if (reduce) { els.forEach((el) => el.classList.add('is-in')); return; }
    const io2 = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        (e.target.__revealTargets || [e.target]).forEach((el) => el.classList.add('is-in'));
        io2.unobserve(e.target);
      });
    }, { threshold: 0.12 });
    els.forEach((el) => {
      if (el.classList.contains('img-reveal') && el.parentElement) {
        const host = el.parentElement;
        (host.__revealTargets ||= []).push(el);
        io2.observe(host);
      } else io2.observe(el);
    });
  };

  // Ícones dos diferenciais: prepara o traço para "desenhar"
  document.querySelectorAll('.feature-grid svg path, .feature-grid svg circle, .feature-grid svg rect').forEach((p) => {
    try {
      const len = Math.ceil(p.getTotalLength());
      p.style.setProperty('--len', len);
    } catch { /* ignorado */ }
  });

  if (reduce) return;

  // Parallax leve
  const par = [...document.querySelectorAll('[data-parallax]')];
  let ticking = false;
  const updateParallax = () => {
    ticking = false;
    const vh = window.innerHeight;
    for (const el of par) {
      const r = el.parentElement.getBoundingClientRect();
      if (r.bottom < -100 || r.top > vh + 100) continue;
      const k = Number(el.dataset.parallax) || 0.12;
      const center = r.top + r.height / 2 - vh / 2;
      el.style.transform = `translate3d(0, ${(-center * k).toFixed(1)}px, 0) scale(${1 + k})`;
    }
  };
  window.addEventListener('scroll', () => {
    if (!ticking) { ticking = true; requestAnimationFrame(updateParallax); }
  }, { passive: true });
  updateParallax();

  // Rolagem suave no desktop (mouse/trackpad)
  if (matchMedia('(pointer: fine)').matches) {
    const lenis = new Lenis({ duration: 1.1, smoothWheel: true, anchors: true });
    window.__lenis = lenis;
    // durante a abertura a página fica parada no topo
    if (document.documentElement.classList.contains('is-loading')) {
      lenis.stop();
      window.addEventListener('site:ready', () => { lenis.scrollTo(0, { immediate: true, force: true }); lenis.start(); }, { once: true });
    }
    const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
    // dentro do visor 3D a roda é do visor
    document.querySelectorAll('.viewer, .viewer-plan2d, .lightbox').forEach((el) => el.setAttribute('data-lenis-prevent', ''));
  }
}
