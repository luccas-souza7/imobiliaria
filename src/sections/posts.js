import { posts, formatDate } from '../content/posts-meta.js';

const BASE = import.meta.env.BASE_URL;

/** Três artigos mais recentes na página inicial. */
export function initPostTeasers() {
  const host = document.getElementById('post-teasers');
  if (!host) return;
  const latest = [...posts].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3);
  host.innerHTML = latest.map((p, i) => `
    <article class="post-card reveal" style="--d:${i * 90}ms">
      <a href="${BASE}blog/${p.slug}/" class="post-card-link">
        <figure class="post-card-img img-reveal"><img src="${BASE}${p.coverSm}" alt="${p.coverAlt}" loading="lazy" decoding="async" /></figure>
        <div class="post-card-body">
          <p class="post-meta"><span class="post-cat">${p.category}</span> · ${formatDate(p.date)}</p>
          <h3>${p.title}</h3>
          <p>${p.description}</p>
          <span class="link-arrow">Ler artigo</span>
        </div>
      </a>
    </article>`).join('');
}
