/**
 * Hero com vídeo controlado pela rolagem.
 *
 * O vídeo foi recodificado com quadro-chave a cada 8 quadros, o que deixa a
 * busca (currentTime) rápida. Ele é baixado inteiro (blob) antes de ser
 * controlado, para que cada salto de tempo seja local e instantâneo.
 * Há um arquivo paisagem para desktop e um retrato 9:16 para celular.
 *
 * Os textos mudam por estado (futuro, ativo, passado) e cada linha entra
 * com um pequeno atraso, subindo. Nunca há dois blocos visíveis juntos.
 */
const BASE = import.meta.env.BASE_URL;

export function initHeroScroll() {
  const section = document.querySelector('.hero-scroll');
  const video = document.getElementById('hero-video');
  if (!section || !video) return;
  const panels = [...section.querySelectorAll('.hero-panel')];
  const bar = section.querySelector('.hero-progress span');
  const loadBar = section.querySelector('.hero-loading span');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const portrait = () => window.innerWidth / window.innerHeight < 1;
  let variant = portrait() ? 'm' : 'd';
  let ready = false;
  let objectUrl = null;

  async function load(which) {
    variant = which;
    ready = false;
    section.classList.remove('video-ready');
    const url = `${BASE}hero/sobrevoo-${which}.mp4`;
    try {
      const res = await fetch(url);
      const total = Number(res.headers.get('content-length')) || 0;
      const reader = res.body.getReader();
      const chunks = [];
      let got = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value);
        got += value.length;
        if (total && loadBar) loadBar.style.transform = `scaleX(${(got / total).toFixed(3)})`;
      }
      if (variant !== which) return;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      objectUrl = URL.createObjectURL(new Blob(chunks, { type: 'video/mp4' }));
      video.src = objectUrl;
    } catch {
      video.src = url; // sem streams: deixa o navegador buscar direto
    }
    video.load();
    video.addEventListener('loadeddata', async () => {
      // iOS só pinta quadros depois de um play() inicial
      try { await video.play(); } catch { /* ignorado */ }
      video.pause();
      video.currentTime = current * video.duration || 0;
      ready = true;
      section.classList.add('video-ready');
    }, { once: true });
  }

  let progress = 0;
  let current = 0;

  function readProgress() {
    const r = section.getBoundingClientRect();
    const total = r.height - window.innerHeight;
    progress = total > 0 ? Math.min(1, Math.max(0, -r.top / total)) : 0;
  }

  // Estado de cada bloco de texto
  function updatePanels() {
    let activeIndex = -1;
    panels.forEach((p, i) => {
      const from = Number(p.dataset.from);
      const to = Number(p.dataset.to);
      if (progress >= from && progress < to) activeIndex = i;
    });
    panels.forEach((p, i) => {
      const active = i === activeIndex;
      p.classList.toggle('is-active', active);
      p.classList.toggle('is-past', activeIndex > i || (activeIndex === -1 && progress >= Number(p.dataset.to)));
      p.inert = !active;
      p.setAttribute('aria-hidden', String(!active));
    });
    if (bar) bar.style.transform = `scaleX(${progress.toFixed(4)})`;
    section.classList.toggle('is-scrolled', progress > 0.015);
  }

  function frame() {
    current += (progress - current) * (reduce ? 1 : 0.12);
    if (Math.abs(progress - current) < 0.0005) current = progress;
    if (ready && video.duration && !video.seeking) {
      const t = current * (video.duration - 0.05);
      if (Math.abs(video.currentTime - t) > 1 / 60) video.currentTime = t;
    }
    raf = visible ? requestAnimationFrame(frame) : 0;
  }

  let raf = 0;
  let visible = true;
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible && !raf) raf = requestAnimationFrame(frame);
  }).observe(section);

  const onScroll = () => { readProgress(); updatePanels(); };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', () => {
    const want = portrait() ? 'm' : 'd';
    if (started && want !== variant) load(want);
    else variant = want;
    onScroll();
  });

  // O vídeo começa a baixar depois que a página termina de carregar (o pôster
  // já está na tela), ou antes, na primeira rolagem.
  let started = false;
  const start = () => { if (started) return; started = true; load(variant); };
  if (document.readyState === 'complete') setTimeout(start, 250);
  else window.addEventListener('load', () => setTimeout(start, 250), { once: true });
  window.addEventListener('scroll', start, { once: true, passive: true });
  onScroll();
  raf = requestAnimationFrame(frame);
}
