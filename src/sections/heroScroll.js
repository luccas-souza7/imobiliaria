/**
 * Hero com vídeo controlado pela rolagem.
 *
 * O vídeo foi recodificado com quadro-chave a cada 8 quadros, o que deixa a
 * busca (currentTime) rápida. Ele é baixado inteiro (blob) antes de ser
 * controlado, para que cada salto de tempo seja local e instantâneo.
 * Há um arquivo paisagem para desktop e um retrato 9:16 para celular.
 * O download começa já durante a abertura (preloader), que acompanha o
 * progresso pelos eventos hero:progress e hero:ready.
 *
 * Os textos são uma função direta da rolagem (sem transições por tempo):
 * cada bloco entra, fica e sai dentro do seu trecho, linha a linha. Como não
 * há animação "atrasada", nunca sobra um texto fantasma de um bloco anterior.
 */
const BASE = import.meta.env.BASE_URL;

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const easeIn = (t) => t * t;

export function initHeroScroll() {
  const section = document.querySelector('.hero-scroll');
  const video = document.getElementById('hero-video');
  if (!section || !video) return;
  const panels = [...section.querySelectorAll('.hero-panel')].map((el) => ({
    el,
    from: Number(el.dataset.from),
    to: Number(el.dataset.to),
    lines: [...el.querySelectorAll('.hp-line')],
    active: null,
  }));
  const loadBar = section.querySelector('.hero-loading span');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const portrait = () => window.innerWidth / window.innerHeight < 1;
  let variant = portrait() ? 'm' : 'd';
  let ready = false;
  let objectUrl = null;

  const emit = (name, detail) => window.dispatchEvent(new CustomEvent(name, { detail }));

  async function load(which) {
    variant = which;
    ready = false;
    section.classList.remove('video-ready');
    const url = `${BASE}hero/sobrevoo-${which}.mp4`;
    try {
      const res = await fetch(url);
      if (!res.ok || !res.body) throw new Error('fetch');
      const total = Number(res.headers.get('content-length')) || 0;
      const reader = res.body.getReader();
      const chunks = [];
      let got = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value);
        got += value.length;
        if (total) {
          const k = got / total;
          if (loadBar) loadBar.style.transform = `scaleX(${k.toFixed(3)})`;
          emit('hero:progress', k * 0.95);
        }
      }
      if (variant !== which) return;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      objectUrl = URL.createObjectURL(new Blob(chunks, { type: 'video/mp4' }));
      video.src = objectUrl;
    } catch {
      video.src = url; // sem streams: deixa o navegador buscar direto
    }
    video.load();
    const onReady = async () => {
      // iOS só pinta quadros depois de um play() inicial
      try { await video.play(); } catch { /* ignorado */ }
      video.pause();
      video.currentTime = current * video.duration || 0;
      ready = true;
      section.classList.add('video-ready');
      emit('hero:ready');
    };
    video.addEventListener('loadeddata', onReady, { once: true });
    video.addEventListener('error', () => emit('hero:ready'), { once: true });
  }

  let progress = 0;
  let current = 0;

  function readProgress() {
    const r = section.getBoundingClientRect();
    const total = r.height - window.innerHeight;
    progress = total > 0 ? clamp01(-r.top / total) : 0;
  }

  // Entrada do primeiro bloco, depois da abertura
  let introStart = -1;
  window.addEventListener('site:ready', () => { introStart = performance.now(); }, { once: true });

  function renderPanels(now) {
    const intro = introStart < 0 ? 0 : reduce ? 10 : (now - introStart) / 1000;
    let best = null;
    let bestOp = 0;
    panels.forEach((p, i) => {
      const first = i === 0;
      const last = i === panels.length - 1;
      const t = (current - p.from) / (p.to - p.from);
      let maxOp = 0;
      p.lines.forEach((line, j) => {
        let kIn;
        if (first) kIn = clamp01((intro - 0.1 - j * 0.12) / 0.8);
        else kIn = clamp01((t - j * 0.045) / 0.24);
        const kOut = last ? 0 : clamp01((t - 0.74 + j * 0.03) / 0.2);
        const a = easeOut(kIn);
        const b = easeIn(kOut);
        const op = a * (1 - b);
        const y = (1 - a) * 44 - b * 34;
        line.style.opacity = op.toFixed(3);
        line.style.transform = op > 0 ? `translate3d(0, ${y.toFixed(1)}px, 0)` : 'translate3d(0, 44px, 0)';
        if (op > maxOp) maxOp = op;
      });
      const visible = maxOp > 0.001;
      p.el.style.visibility = visible ? 'visible' : 'hidden';
      if (maxOp > bestOp) { bestOp = maxOp; best = p; }
    });
    panels.forEach((p) => {
      const active = p === best && bestOp > 0.5;
      if (p.active === active) return;
      p.active = active;
      p.el.classList.toggle('is-active', active);
      p.el.inert = !active;
      p.el.setAttribute('aria-hidden', String(!active));
    });
  }

  function frame(now) {
    current += (progress - current) * (reduce ? 1 : 0.14);
    if (Math.abs(progress - current) < 0.0004) current = progress;
    if (ready && video.duration && !video.seeking) {
      const t = current * (video.duration - 0.05);
      if (Math.abs(video.currentTime - t) > 1 / 60) video.currentTime = t;
    }
    if (!reduce) renderPanels(now);
    raf = visible ? requestAnimationFrame(frame) : 0;
  }

  let raf = 0;
  let visible = true;
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible && !raf) raf = requestAnimationFrame(frame);
  }).observe(section);

  window.addEventListener('scroll', readProgress, { passive: true });
  let started = false;
  window.addEventListener('resize', () => {
    const want = portrait() ? 'm' : 'd';
    if (started && want !== variant) load(want);
    else variant = want;
    readProgress();
  });

  if (reduce) {
    emit('hero:ready');
  } else {
    started = true;
    load(variant);
  }
  readProgress();
  raf = requestAnimationFrame(frame);
}
