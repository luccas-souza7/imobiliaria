const BASE = import.meta.env.BASE_URL;

// Imagens capturadas do próprio modelo 3D (scripts/capture-renders.mjs)
export const renders = [
  { file: 'fachada.jpg', caption: 'Fachada e varanda de entrada' },
  { file: 'piscina.jpg', caption: 'Piscina e deck' },
  { file: 'estar.jpg', caption: 'Estar integrado' },
  { file: 'cozinha.jpg', caption: 'Cozinha com ilha' },
  { file: 'suite.jpg', caption: 'Suíte master' },
  { file: 'gourmet.jpg', caption: 'Varanda gourmet' },
  { file: 'noite.jpg', caption: 'A casa à noite' },
  { file: 'maquete.jpg', caption: 'Maquete vista de cima' },
];

export function initGallery() {
  const grid = document.getElementById('gallery-grid');
  const box = document.getElementById('lightbox');
  if (!grid || !box) return;

  grid.innerHTML = renders
    .map((r, i) => `
      <button class="gallery-item reveal" data-index="${i}" aria-label="Ampliar: ${r.caption}">
        <figure style="margin:0;height:100%">
          <img src="${BASE}renders/${r.file}" alt="${r.caption}" loading="lazy" decoding="async" />
          <figcaption>${r.caption}</figcaption>
        </figure>
      </button>`)
    .join('');

  const visible = () => [...grid.querySelectorAll('.gallery-item')];
  grid.querySelectorAll('img').forEach((img) => {
    img.addEventListener('error', () => {
      img.closest('.gallery-item')?.remove();
      if (!visible().length) grid.innerHTML = '<p class="gallery-empty">As imagens da galeria estão sendo geradas a partir do modelo 3D.</p>';
    });
  });

  // Reaplica a animação de entrada nos itens criados agora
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
    const r = renders[Number(items[index].dataset.index)];
    img.src = `${BASE}renders/${r.file}`;
    img.alt = r.caption;
    cap.textContent = r.caption;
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
