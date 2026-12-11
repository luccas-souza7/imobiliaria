/**
 * Hero com vídeo controlado pela rolagem.
 *
 * O vídeo aéreo foi convertido em uma sequência de quadros WebP (um conjunto
 * paisagem para desktop e um retrato 9:16 para celular). Os quadros são
 * desenhados num canvas conforme a rolagem, com mistura entre quadros
 * vizinhos para a animação ficar suave mesmo com poucos quadros.
 */
const BASE = import.meta.env.BASE_URL;
const FRAMES = 110;

export function initHeroScroll() {
  const section = document.querySelector('.hero-scroll');
  const canvas = document.getElementById('hero-canvas');
  if (!section || !canvas) return;
  const ctx = canvas.getContext('2d', { alpha: false });
  const panels = [...section.querySelectorAll('.hero-panel')];
  const bar = section.querySelector('.hero-progress span');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const portrait = () => window.innerWidth / window.innerHeight < 1;
  let set = portrait() ? 'm' : 'd';
  let images = [];
  let loadedCount = 0;

  function load(which) {
    set = which;
    images = new Array(FRAMES).fill(null);
    loadedCount = 0;
    // ordem de carregamento: quadros espaçados primeiro, depois preenche
    const order = [];
    const seen = new Set();
    for (const step of [16, 8, 4, 2, 1]) {
      for (let i = 0; i < FRAMES; i += step) if (!seen.has(i)) { seen.add(i); order.push(i); }
    }
    if (!seen.has(FRAMES - 1)) order.push(FRAMES - 1);
    let cursor = 0;
    const parallel = 6;
    const next = () => {
      if (cursor >= order.length || set !== which) return;
      const i = order[cursor++];
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        if (set !== which) return;
        images[i] = img;
        loadedCount++;
        if (i === 0 || Math.abs(i - current) < 3) needsDraw = true;
        if (loadedCount === 1) section.classList.add('has-frames');
        next();
      };
      img.onerror = next;
      img.src = `${BASE}hero/${which}/f_${String(i + 1).padStart(3, '0')}.webp`;
    };
    for (let k = 0; k < parallel; k++) next();
  }

  // quadro carregado mais próximo de i, procurando para trás e para frente
  function nearest(i) {
    if (images[i]) return i;
    for (let d = 1; d < FRAMES; d++) {
      if (images[i - d]) return i - d;
      if (images[i + d]) return i + d;
    }
    return -1;
  }

  let cw = 0;
  let ch = 0;
  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const r = canvas.getBoundingClientRect();
    cw = Math.round(r.width * dpr);
    ch = Math.round(r.height * dpr);
    canvas.width = cw;
    canvas.height = ch;
    const want = portrait() ? 'm' : 'd';
    if (want !== set) load(want);
    needsDraw = true;
  }

  function drawCover(img, alpha) {
    const s = Math.max(cw / img.naturalWidth, ch / img.naturalHeight);
    const w = img.naturalWidth * s;
    const h = img.naturalHeight * s;
    ctx.globalAlpha = alpha;
    ctx.drawImage(img, (cw - w) / 2, (ch - h) / 2, w, h);
  }

  let progress = 0;
  let current = 0;
  let needsDraw = true;
  let lastDrawn = -1;

  function readProgress() {
    const r = section.getBoundingClientRect();
    const total = r.height - window.innerHeight;
    progress = total > 0 ? Math.min(1, Math.max(0, -r.top / total)) : 0;
  }

  function updatePanels() {
    for (const p of panels) {
      const from = Number(p.dataset.from);
      const to = Number(p.dataset.to);
      const span = to - from;
      const fade = Math.min(0.05, span / 3);
      let o = 0;
      if (progress >= from && progress <= to) {
        o = Math.min(1, (progress - from) / fade, (to - progress) / fade);
        if (from === 0) o = Math.min(1, (to - progress) / fade);
      }
      o = Math.max(0, Math.min(1, o));
      p.style.opacity = o.toFixed(3);
      p.style.transform = `translate3d(0, ${((1 - o) * 24).toFixed(1)}px, 0)`;
      p.classList.toggle('is-active', o > 0.5);
      p.inert = o < 0.5;
    }
    if (bar) bar.style.transform = `scaleX(${progress.toFixed(4)})`;
    section.classList.toggle('is-scrolled', progress > 0.02);
  }

  function frame() {
    const target = progress * (FRAMES - 1);
    current += (target - current) * (reduce ? 1 : 0.18);
    if (Math.abs(target - current) < 0.002) current = target;
    const key = Math.round(current * 100);
    if (needsDraw || key !== lastDrawn) {
      const i0 = Math.floor(current);
      const t = current - i0;
      const a = nearest(i0);
      if (a >= 0) {
        drawCover(images[a], 1);
        const b = images[Math.min(FRAMES - 1, i0 + 1)];
        if (b && a === i0 && t > 0.01) drawCover(b, t);
        ctx.globalAlpha = 1;
        lastDrawn = key;
        needsDraw = false;
      }
    }
    raf = visible ? requestAnimationFrame(frame) : 0;
  }

  let raf = 0;
  let visible = true;
  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible && !raf) raf = requestAnimationFrame(frame);
  });
  io.observe(section);

  window.addEventListener('scroll', () => { readProgress(); updatePanels(); }, { passive: true });
  window.addEventListener('resize', () => { resize(); readProgress(); updatePanels(); });

  load(set);
  resize();
  readProgress();
  updatePanels();
  raf = requestAnimationFrame(frame);
}
