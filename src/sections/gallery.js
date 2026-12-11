const BASE = import.meta.env.BASE_URL;

/*
 * Galeria horizontal: a seção fica presa na tela e a rolagem vertical faz
 * as imagens passarem da direita para a esquerda, quase em tela cheia,
 * agrupadas em capítulos. Fotos ilustrativas (Unsplash, licença gratuita)
 * e imagens geradas do próprio modelo 3D da casa (public/renders).
 */
export const gallery = [
  { src: 'photos/fachada.jpg', thumb: 'photos/fachada-sm.jpg', chapter: 'A casa', caption: 'Fachada em madeira ripada e vidro', kind: 'Foto ilustrativa' },
  { src: 'photos/estar.jpg', thumb: 'photos/estar-sm.jpg', chapter: 'A casa', caption: 'Estar aberto para o jardim', kind: 'Foto ilustrativa' },
  { src: 'photos/cozinha.jpg', thumb: 'photos/cozinha-sm.jpg', chapter: 'A casa', caption: 'Cozinha com ilha', kind: 'Foto ilustrativa' },
  { src: 'photos/suite.jpg', thumb: 'photos/suite-sm.jpg', chapter: 'A casa', caption: 'Suíte master com closet', kind: 'Foto ilustrativa' },
  { src: 'photos/banho.jpg', thumb: 'photos/banho-sm.jpg', chapter: 'A casa', caption: 'Banho da suíte', kind: 'Foto ilustrativa' },
  { src: 'photos/piscina.jpg', thumb: 'photos/piscina-sm.jpg', chapter: 'Lazer', caption: 'Piscina de 7 × 4 m com deck', kind: 'Foto ilustrativa' },
  { src: 'photos/gourmet.jpg', thumb: 'photos/gourmet-sm.jpg', chapter: 'Lazer', caption: 'Varanda gourmet sob pergolado', kind: 'Foto ilustrativa' },
  { src: 'photos/clube-piscina.jpg', thumb: 'photos/clube-piscina-sm.jpg', chapter: 'Condomínio', caption: 'Clube com piscina entre ciprestes', kind: 'Foto ilustrativa' },
  { src: 'photos/academia.jpg', thumb: 'photos/academia-sm.jpg', chapter: 'Condomínio', caption: 'Academia equipada', kind: 'Foto ilustrativa' },
  { src: 'photos/quadra.jpg', thumb: 'photos/quadra-sm.jpg', chapter: 'Condomínio', caption: 'Quadra de tênis de saibro', kind: 'Foto ilustrativa' },
  { src: 'photos/spa.jpg', thumb: 'photos/spa-sm.jpg', chapter: 'Condomínio', caption: 'Spa com sala de banho', kind: 'Foto ilustrativa' },
  { src: 'photos/jardins.jpg', thumb: 'photos/jardins-sm.jpg', chapter: 'Condomínio', caption: 'Jardins e trilhas para caminhada', kind: 'Foto ilustrativa' },
  { src: 'renders/fundos.jpg', thumb: 'renders/fundos.jpg', chapter: 'Modelo 3D', caption: 'Piscina e varanda gourmet da Casa Jardim', kind: 'Modelo 3D' },
  { src: 'renders/bairro-noite.jpg', thumb: 'renders/bairro-noite.jpg', chapter: 'Modelo 3D', caption: 'O condomínio Vale das Oliveiras à noite', kind: 'Modelo 3D' },
];

const pad = (n) => String(n).padStart(2, '0');
// larguras reais dos arquivos: fotos novas 1200/2400, antigas 960/1920, renders 1600
const HI = ['fachada', 'clube-piscina', 'academia', 'quadra', 'spa', 'jardins'];
function srcset(r) {
  if (r.thumb === r.src) return '';
  const hi = HI.some((n) => r.src.includes(`/${n}.`));
  const [a, b] = hi ? [1200, 2400] : [960, 1920];
  return `srcset="${BASE}${r.thumb} ${a}w, ${BASE}${r.src} ${b}w"`;
}
// pixels de rolagem vertical por pixel de deslocamento horizontal
const SPEED = 0.75;

export function initGallery() {
  const section = document.getElementById('galeria');
  const track = document.getElementById('hg-track');
  const box = document.getElementById('lightbox');
  if (!section || !track || !box) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const chapters = [...new Set(gallery.map((g) => g.chapter))];
  track.insertAdjacentHTML('beforeend', gallery.map((r, i) => `
    <button class="hg-slide" data-index="${i}" aria-label="Ampliar: ${r.caption}">
      <span class="hg-media"><img src="${BASE}${r.thumb}" ${srcset(r)} sizes="(min-width: 900px) 76vw, 86vw" alt="${r.caption}" loading="lazy" decoding="async" /></span>
      <span class="hg-cap">
        <span class="hg-num">${pad(i + 1)}</span>
        <span class="hg-text"><small>${r.chapter === r.kind ? r.kind : `${r.chapter} · ${r.kind}`}</small>${r.caption}</span>
      </span>
    </button>`).join(''));

  const hud = section.querySelector('.hg-hud');
  hud.innerHTML = `
    <ol class="hg-chapters">${chapters.map((c) => `<li data-chapter="${c}">${c}</li>`).join('')}</ol>
    <p class="hg-count"><strong data-hg-current>01</strong> / ${pad(gallery.length)}</p>
    <span class="hg-bar"><span></span></span>`;
  const chapterEls = [...hud.querySelectorAll('[data-chapter]')];
  const countEl = hud.querySelector('[data-hg-current]');
  const barEl = hud.querySelector('.hg-bar span');
  const slides = [...track.querySelectorAll('.hg-slide')];
  const imgs = slides.map((s) => s.querySelector('img'));

  /* ---------- Rolagem vertical → deslocamento horizontal ---------- */
  let distance = 0;
  let vw = 0;
  let vh = 0;
  let x = 0;
  let target = 0;
  let raf = 0;
  const pinned = !reduce;
  section.classList.toggle('is-static', !pinned);

  function measure() {
    vw = window.innerWidth;
    vh = window.innerHeight;
    distance = Math.max(0, track.scrollWidth - vw);
    if (pinned) section.style.height = `${Math.round(distance * SPEED + vh)}px`;
    read();
    x = target;
    render();
  }
  function read() {
    if (!pinned) return;
    const r = section.getBoundingClientRect();
    const k = distance > 0 ? Math.min(1, Math.max(0, -r.top / (distance * SPEED))) : 0;
    target = k * distance;
  }
  let lastIdx = -1;
  let lastChapter = '';
  function render() {
    track.style.transform = `translate3d(${(-x).toFixed(1)}px, 0, 0)`;
    // paralaxe dentro de cada imagem e slide mais próximo do centro
    let idx = 0;
    let best = Infinity;
    slides.forEach((s, i) => {
      const left = s.offsetLeft - x;
      const center = left + s.offsetWidth / 2;
      const d = (center - vw / 2) / vw;
      if (Math.abs(d) < 1.4) imgs[i].style.transform = `translate3d(${(-d * 9).toFixed(2)}%, 0, 0) scale(1.18)`;
      if (Math.abs(d) < best) { best = Math.abs(d); idx = i; }
    });
    const k = distance > 0 ? x / distance : 0;
    barEl.style.transform = `scaleX(${k.toFixed(4)})`;
    if (idx !== lastIdx) {
      lastIdx = idx;
      countEl.textContent = pad(idx + 1);
      slides.forEach((s, i) => s.classList.toggle('is-current', i === idx));
      const ch = gallery[idx].chapter;
      if (ch !== lastChapter) {
        lastChapter = ch;
        chapterEls.forEach((el) => el.classList.toggle('is-active', el.dataset.chapter === ch));
      }
    }
  }
  function loop() {
    x += (target - x) * 0.16;
    if (Math.abs(target - x) < 0.3) x = target;
    render();
    raf = x !== target ? requestAnimationFrame(loop) : 0;
  }
  const kick = () => { read(); if (!raf) raf = requestAnimationFrame(loop); };

  if (pinned) {
    window.addEventListener('scroll', kick, { passive: true });
  } else {
    track.parentElement.addEventListener('scroll', () => { x = track.parentElement.scrollLeft; render(); }, { passive: true });
  }
  window.addEventListener('resize', measure);
  measure();
  window.addEventListener('load', measure, { once: true });

  // Entrada: o primeiro slide "abre" quando a seção chega
  new IntersectionObserver(([e], io) => {
    if (e.isIntersecting) { section.classList.add('is-in'); io.disconnect(); }
  }, { threshold: 0.05 }).observe(section);

  // imagem que falhar some da galeria
  imgs.forEach((img) => img.addEventListener('error', () => { img.closest('.hg-slide')?.classList.add('is-broken'); }));

  /* ---------- Lightbox ---------- */
  const lbImg = box.querySelector('img');
  const cap = box.querySelector('figcaption');
  let index = 0;
  let lastFocus = null;

  const show = (i) => {
    index = (i + gallery.length) % gallery.length;
    const r = gallery[index];
    lbImg.src = `${BASE}${r.src}`;
    lbImg.alt = r.caption;
    cap.textContent = `${r.caption} · ${r.kind}`;
  };
  const open = (i) => {
    lastFocus = document.activeElement;
    show(i);
    box.hidden = false;
    window.__lenis?.stop();
    document.body.style.overflow = 'hidden';
    box.querySelector('[data-lightbox-close]').focus();
  };
  const close = () => {
    box.hidden = true;
    window.__lenis?.start();
    document.body.style.overflow = '';
    lastFocus?.focus({ preventScroll: true });
  };

  track.addEventListener('click', (e) => {
    const item = e.target.closest('.hg-slide');
    if (item) open(Number(item.dataset.index));
  });
  // Foco pelo teclado leva o slide para a tela
  track.addEventListener('focusin', (e) => {
    const item = e.target.closest('.hg-slide');
    if (!item || !pinned) return;
    const want = Math.min(distance, Math.max(0, item.offsetLeft - (vw - item.offsetWidth) / 2));
    const top = section.getBoundingClientRect().top + window.scrollY + want * SPEED;
    if (window.__lenis) window.__lenis.scrollTo(top, { immediate: true });
    else window.scrollTo(0, top);
  });
  box.querySelector('[data-lightbox-close]').addEventListener('click', close);
  box.querySelector('[data-lightbox-prev]').addEventListener('click', () => show(index - 1));
  box.querySelector('[data-lightbox-next]').addEventListener('click', () => show(index + 1));
  box.addEventListener('click', (e) => { if (e.target === box) close(); });
  document.addEventListener('keydown', (e) => {
    if (box.hidden) return;
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowLeft') show(index - 1);
    if (e.key === 'ArrowRight') show(index + 1);
  });
}
