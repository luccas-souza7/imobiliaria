const BASE = import.meta.env.BASE_URL;

/*
 * Galeria: fotos ilustrativas (Unsplash, licença gratuita) e imagens
 * geradas do próprio modelo 3D da casa (public/renders).
 */
export const gallery = [
  { src: 'photos/fachada.jpg', thumb: 'photos/fachada-sm.jpg', caption: 'Fachada com ripado de madeira', kind: 'Foto ilustrativa' },
  { src: 'photos/piscina.jpg', thumb: 'photos/piscina-sm.jpg', caption: 'Piscina e deck', kind: 'Foto ilustrativa' },
  { src: 'photos/estar.jpg', thumb: 'photos/estar-sm.jpg', caption: 'Estar aberto para o jardim', kind: 'Foto ilustrativa' },
  { src: 'photos/cozinha.jpg', thumb: 'photos/cozinha-sm.jpg', caption: 'Cozinha com ilha', kind: 'Foto ilustrativa' },
  { src: 'photos/suite.jpg', thumb: 'photos/suite-sm.jpg', caption: 'Suíte master', kind: 'Foto ilustrativa' },
  { src: 'renders/fundos.jpg', thumb: 'renders/fundos.jpg', caption: 'Piscina e varanda gourmet da Casa Jardim', kind: 'Modelo 3D' },
  { src: 'renders/noite.jpg', thumb: 'renders/noite.jpg', caption: 'A Casa Jardim à noite', kind: 'Modelo 3D' },
  { src: 'photos/banho.jpg', thumb: 'photos/banho-sm.jpg', caption: 'Banho da suíte', kind: 'Foto ilustrativa' },
  { src: 'photos/gourmet.jpg', thumb: 'photos/gourmet-sm.jpg', caption: 'Varanda gourmet', kind: 'Foto ilustrativa' },
  { src: 'renders/bairro-noite.jpg', thumb: 'renders/bairro-noite.jpg', caption: 'O condomínio Vale das Oliveiras à noite', kind: 'Modelo 3D' },
  { src: 'renders/maquete.jpg', thumb: 'renders/maquete.jpg', caption: 'Maquete 3D: abra a planta interativa para explorar', kind: 'Modelo 3D' },
];

export function initGallery() {
  const grid = document.getElementById('gallery-grid');
  const box = document.getElementById('lightbox');
  if (!grid || !box) return;

  grid.innerHTML = gallery
    .map((r, i) => `
      <button class="gallery-item reveal" data-index="${i}" aria-label="Ampliar: ${r.caption}">
        <figure>
          <img src="${BASE}${r.thumb}" alt="${r.caption}" loading="lazy" decoding="async" />
          <figcaption><span>${r.kind}</span>${r.caption}</figcaption>
        </figure>
      </button>`)
    .join('');

  const visible = () => [...grid.querySelectorAll('.gallery-item')];
  grid.querySelectorAll('img').forEach((img) => {
    img.addEventListener('error', () => {
      img.closest('.gallery-item')?.remove();
      if (!visible().length) grid.innerHTML = '<p class="gallery-empty">Imagens indisponíveis no momento.</p>';
    });
  });

  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
  }, { threshold: 0.1 });
  grid.querySelectorAll('.reveal').forEach((el) => io.observe(el));

  /* ---------- Lightbox ---------- */
  const img = box.querySelector('img');
  const cap = box.querySelector('figcaption');
  let index = 0;
  let lastFocus = null;

  const show = (i) => {
    const items = visible();
    if (!items.length) return;
    index = (i + items.length) % items.length;
    const r = gallery[Number(items[index].dataset.index)];
    img.src = `${BASE}${r.src}`;
    img.alt = r.caption;
    cap.textContent = `${r.caption} · ${r.kind}`;
  };
  const open = (i) => {
    lastFocus = document.activeElement;
    show(i);
    box.hidden = false;
    document.body.style.overflow = 'hidden';
    box.querySelector('[data-lightbox-close]').focus();
  };
  const close = () => {
    box.hidden = true;
    document.body.style.overflow = '';
    lastFocus?.focus();
  };

  grid.addEventListener('click', (e) => {
    const item = e.target.closest('.gallery-item');
    if (item) open(visible().indexOf(item));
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
