/**
 * Gera as páginas estáticas do blog e dos documentos legais a partir de
 * src/content, com o mesmo topo e rodapé do site, metadados de SEO,
 * dados estruturados (JSON-LD), sitemap.xml e robots.txt.
 *
 * Saída (ignorada pelo git, recriada no dev e no build):
 *   blog/index.html, blog/<slug>/index.html, termos/index.html, privacidade/index.html
 */
import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { posts, formatDate } from '../src/content/posts-meta.js';

const root = new URL('../', import.meta.url);
const BASE = '/imobiliaria/';
const SITE = 'https://luccas-souza7.github.io/imobiliaria/';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const read = (p) => readFileSync(new URL(p, root), 'utf8');
const write = (p, s) => {
  const url = new URL(p, root);
  mkdirSync(new URL('./', url), { recursive: true });
  writeFileSync(url, s);
};

const LEGAL_UPDATED = '2026-12-10';

const mark = `<svg class="brand-mark" viewBox="0 0 40 40" aria-hidden="true">
          <path d="M6 34V18L20 7l14 11v16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/>
          <path d="M14 34c0-6 3-10 6-12 3 2 6 6 6 12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>
          <path d="M20 22v12" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>
        </svg>`;

function head({ title, description, path, image, imageAlt, type = 'website', jsonld = [] }) {
  const url = SITE + path;
  const img = SITE + (image || 'og/casa-jardim.jpg');
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}" />
  <meta name="theme-color" content="#24332a" />
  <link rel="canonical" href="${url}" />
  <meta property="og:type" content="${type}" />
  <meta property="og:site_name" content="Alto Jardim Imóveis" />
  <meta property="og:locale" content="pt_BR" />
  <meta property="og:url" content="${url}" />
  <meta property="og:title" content="${esc(title)}" />
  <meta property="og:description" content="${esc(description)}" />
  <meta property="og:image" content="${img}" />
  <meta property="og:image:alt" content="${esc(imageAlt || title)}" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${esc(title)}" />
  <meta name="twitter:description" content="${esc(description)}" />
  <meta name="twitter:image" content="${img}" />
  <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
  <link rel="icon" href="/og/favicon-32.png" type="image/png" sizes="32x32" />
  <link rel="apple-touch-icon" href="/og/apple-touch-icon.png" />
  <link rel="manifest" href="/manifest.webmanifest" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400&family=Manrope:wght@300;400;500;600;700&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="/src/styles/base.css" />
  <link rel="stylesheet" href="/src/styles/site.css" />
  <link rel="stylesheet" href="/src/styles/page.css" />
${jsonld.map((j) => `  <script type="application/ld+json">${JSON.stringify(j)}</script>`).join('\n')}
</head>`;
}

function header(active) {
  const a = (href, label, key) => `<a href="${href}"${active === key ? ' class="is-active" aria-current="page"' : ''}>${label}</a>`;
  return `<body class="subpage">
  <a class="skip-link" href="#conteudo">Pular para o conteúdo</a>
  <header class="site-header is-solid" data-header>
    <div class="container header-inner">
      <a class="brand" href="${BASE}" aria-label="Alto Jardim Imóveis, página inicial">
        ${mark}
        <span class="brand-text"><strong>Alto Jardim</strong><small>Imóveis</small></span>
      </a>
      <nav class="main-nav" id="menu" aria-label="Principal">
        ${a(`${BASE}#conceito`, 'Conceito')}
        <a href="${BASE}#planta" class="nav-highlight">Planta 3D</a>
        ${a(`${BASE}#galeria`, 'Galeria')}
        ${a(`${BASE}#financiamento`, 'Financiamento')}
        ${a(`${BASE}#localizacao`, 'Localização')}
        ${a(`${BASE}blog/`, 'Blog', 'blog')}
        ${a(`${BASE}#contato`, 'Contato')}
        <a class="btn btn-gold menu-cta" href="${BASE}#contato">Agendar visita</a>
      </nav>
      <a class="btn btn-gold btn-sm header-cta" href="${BASE}#contato">Agendar visita</a>
      <button class="menu-toggle" aria-controls="menu" aria-expanded="false" aria-label="Abrir menu" data-menu-toggle>
        <span></span><span></span><span></span>
      </button>
    </div>
  </header>`;
}

const footer = `  <footer class="site-footer">
    <div class="container footer-top">
      <div class="footer-brand">
        <a class="brand brand-footer" href="${BASE}">
          ${mark}
          <span class="brand-text"><strong>Alto Jardim</strong><small>Imóveis</small></span>
        </a>
        <p>Imobiliária especializada em casas de campo e condomínios na Serra da Mantiqueira.</p>
        <a class="btn btn-gold btn-sm" href="${BASE}#contato">Agendar visita</a>
      </div>
      <nav class="footer-col" aria-label="O imóvel">
        <h3>O imóvel</h3>
        <a href="${BASE}#planta">Planta 3D</a>
        <a href="${BASE}#galeria">Galeria</a>
        <a href="${BASE}#ficha">Ficha técnica</a>
        <a href="${BASE}#financiamento">Simulador</a>
        <a href="${BASE}#localizacao">Localização</a>
      </nav>
      <nav class="footer-col" aria-label="Conteúdo">
        <h3>Conteúdo</h3>
        <a href="${BASE}blog/">Blog</a>
        <a href="${BASE}#duvidas">Perguntas frequentes</a>
        <a href="${BASE}#como-comprar">Como comprar</a>
        <a href="${BASE}corretor/">Área do corretor</a>
      </nav>
      <div class="footer-col">
        <h3>Atendimento</h3>
        <p>Segunda a sábado, das 9h às 18h</p>
        <p>Estrada das Oliveiras, 210<br />Santo Antônio do Pinhal/SP</p>
        <p><a href="mailto:contato@altojardim.exemplo">contato@altojardim.exemplo</a></p>
      </div>
    </div>
    <div class="container footer-bottom">
      <p>© 2026 Alto Jardim Imóveis · CRECI 00000-J (fictício)</p>
      <nav aria-label="Documentos legais">
        <a href="${BASE}termos/">Termos de uso</a>
        <a href="${BASE}privacidade/">Política de privacidade</a>
        <button type="button" class="linklike" data-cookie-prefs>Cookies</button>
      </nav>
    </div>
    <div class="container">
      <p class="disclaimer">Projeto de portfólio. Marca, imóvel, endereço, valores e contatos são fictícios. Fotos ilustrativas do <a href="https://unsplash.com" target="_blank" rel="noopener">Unsplash</a> e vídeo do <a href="https://www.pexels.com" target="_blank" rel="noopener">Pexels</a>, usados sob as licenças desses serviços.</p>
    </div>
  </footer>
  <script type="module" src="/src/page.js"></script>
</body>
</html>
`;

const org = {
  '@type': 'RealEstateAgent',
  name: 'Alto Jardim Imóveis',
  url: SITE,
  logo: `${SITE}og/icon-512.png`,
  address: { '@type': 'PostalAddress', streetAddress: 'Estrada das Oliveiras, 210', addressLocality: 'Santo Antônio do Pinhal', addressRegion: 'SP', addressCountry: 'BR' },
};

function breadcrumb(items) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SITE + path })),
  };
}

function postCard(p, { big = false } = {}) {
  return `<article class="post-card reveal${big ? ' post-card-big' : ''}">
          <a href="${BASE}blog/${p.slug}/" class="post-card-link">
            <figure class="post-card-img img-reveal"><img src="/${big ? p.cover : p.coverSm}" alt="${esc(p.coverAlt)}" loading="lazy" decoding="async" /></figure>
            <div class="post-card-body">
              <p class="post-meta"><span class="post-cat">${p.category}</span> · ${formatDate(p.date)} · ${p.readingMinutes} min de leitura</p>
              <h3>${esc(p.title)}</h3>
              <p>${esc(p.description)}</p>
              <span class="link-arrow">Ler artigo</span>
            </div>
          </a>
        </article>`;
}

/* ---------------- Blog: lista ---------------- */
rmSync(new URL('blog/', root), { recursive: true, force: true });
const sorted = [...posts].sort((a, b) => b.date.localeCompare(a.date));
const cats = [...new Set(sorted.map((p) => p.category))];
write('blog/index.html', `${head({
  title: 'Blog · Alto Jardim Imóveis',
  description: 'Guias práticos para comprar casa: visita, documentos, financiamento, manutenção e a vida na Serra da Mantiqueira.',
  path: 'blog/',
  jsonld: [
    { '@context': 'https://schema.org', '@type': 'Blog', name: 'Blog da Alto Jardim Imóveis', url: `${SITE}blog/`, publisher: org,
      blogPost: sorted.map((p) => ({ '@type': 'BlogPosting', headline: p.title, url: `${SITE}blog/${p.slug}/`, datePublished: p.date })) },
    breadcrumb([['Início', ''], ['Blog', 'blog/']]),
  ],
})}
${header('blog')}
  <main id="conteudo">
    <section class="page-hero page-hero-plain">
      <div class="container">
        <nav class="crumbs" aria-label="Você está em"><a href="${BASE}">Início</a><span>/</span><span aria-current="page">Blog</span></nav>
        <p class="eyebrow">Blog</p>
        <h1 class="page-title" data-split>Guias para quem está <em>procurando casa</em></h1>
        <p class="page-lead reveal">Visita, documentos, financiamento e manutenção, explicados com exemplos e números. Novos artigos toda semana.</p>
        <div class="post-filters reveal" role="group" aria-label="Filtrar por assunto">
          <button type="button" class="chip is-active" data-filter="">Todos</button>
          ${cats.map((c) => `<button type="button" class="chip" data-filter="${c}">${c}</button>`).join('\n          ')}
        </div>
      </div>
    </section>
    <section class="section section-tight">
      <div class="container">
        <div class="post-grid post-grid-page" data-stagger>
          ${sorted.map((p, i) => postCard(p, { big: i === 0 }).replace('<article class="post-card', `<article data-cat="${p.category}" class="post-card`)).join('\n          ')}
        </div>
      </div>
    </section>
    ${ctaBlock()}
  </main>
${footer}`);

function ctaBlock() {
  return `<section class="cta-band">
      <div class="container cta-band-inner reveal">
        <div>
          <p class="eyebrow">Casa Jardim</p>
          <h2>Quer ver a casa de perto?</h2>
          <p>Escolha um horário no calendário e visite com um corretor, pessoalmente ou por vídeo.</p>
        </div>
        <div class="cta-band-actions">
          <a class="btn btn-gold" href="${BASE}#contato">Agendar visita</a>
          <a class="btn btn-ghost-light" href="${BASE}#planta">Explorar a planta 3D</a>
        </div>
      </div>
    </section>`;
}

/* ---------------- Blog: artigos ---------------- */
for (const p of sorted) {
  const body = read(`src/content/posts/${p.slug}.html`);
  const toc = [...body.matchAll(/<h2>(.*?)<\/h2>/g)].map((m) => m[1].replace(/<[^>]+>/g, ''));
  let n = 0;
  const bodyWithIds = body.replace(/<h2>(.*?)<\/h2>/g, (_, t) => `<h2 id="s${++n}">${t}</h2>`);
  const related = sorted.filter((x) => x.slug !== p.slug).slice(0, 3);
  const words = body.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;
  write(`blog/${p.slug}/index.html`, `${head({
    title: `${p.title} · Blog Alto Jardim`,
    description: p.description,
    path: `blog/${p.slug}/`,
    image: p.cover,
    imageAlt: p.coverAlt,
    type: 'article',
    jsonld: [
      { '@context': 'https://schema.org', '@type': 'BlogPosting', headline: p.title, description: p.description,
        image: [SITE + p.cover], datePublished: p.date, dateModified: p.date, wordCount: words, inLanguage: 'pt-BR',
        author: { '@type': 'Organization', name: 'Equipe Alto Jardim' }, publisher: org,
        mainEntityOfPage: `${SITE}blog/${p.slug}/`, articleSection: p.category },
      breadcrumb([['Início', ''], ['Blog', 'blog/'], [p.title, `blog/${p.slug}/`]]),
    ],
  })}
${header('blog')}
  <div class="read-progress" aria-hidden="true"><span></span></div>
  <main id="conteudo">
    <article class="post">
      <header class="post-hero">
        <div class="post-hero-media"><img src="/${p.cover}" alt="" fetchpriority="high" data-parallax="0.08" /></div>
        <div class="container post-hero-inner">
          <nav class="crumbs" aria-label="Você está em"><a href="${BASE}">Início</a><span>/</span><a href="${BASE}blog/">Blog</a><span>/</span><span aria-current="page">${p.category}</span></nav>
          <p class="post-meta"><span class="post-cat">${p.category}</span> · <time datetime="${p.date}">${formatDate(p.date)}</time> · ${p.readingMinutes} min de leitura</p>
          <h1 class="page-title" data-split>${esc(p.title)}</h1>
        </div>
      </header>
      <div class="container post-layout">
        <aside class="post-toc" aria-label="Neste artigo">
          <p>Neste artigo</p>
          <ol>${toc.map((t, i) => `<li><a href="#s${i + 1}">${t}</a></li>`).join('')}</ol>
          <div class="post-share">
            <p>Compartilhar</p>
            <a href="https://wa.me/?text=${encodeURIComponent(`${p.title} ${SITE}blog/${p.slug}/`)}" target="_blank" rel="noopener">WhatsApp</a>
            <a href="https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(`${SITE}blog/${p.slug}/`)}" target="_blank" rel="noopener">LinkedIn</a>
            <button type="button" class="linklike" data-copy-link>Copiar link</button>
          </div>
        </aside>
        <div class="post-body prose">
${bodyWithIds}
          <p class="post-author">Escrito pela equipe da Alto Jardim Imóveis. Este conteúdo é informativo e não substitui a orientação de um profissional para o seu caso.</p>
        </div>
      </div>
    </article>
    <section class="section section-tight related">
      <div class="container">
        <h2 class="section-title section-title-sm" data-split>Continue <em>lendo</em></h2>
        <div class="post-grid" data-stagger>
          ${related.map((r) => postCard(r)).join('\n          ')}
        </div>
      </div>
    </section>
    ${ctaBlock()}
  </main>
${footer}`);
}

/* ---------------- Páginas legais ---------------- */
for (const [slug, title, description, lead, image] of [
  ['termos', 'Termos de uso', 'Condições de uso do site da Alto Jardim Imóveis: informações do imóvel, simulador, agendamento e conteúdo.',
    'As regras para usar o site, o simulador e o agendamento de visitas, em linguagem direta.', 'photos/termos'],
  ['privacidade', 'Política de privacidade', 'Como a Alto Jardim Imóveis trata os dados enviados pelo site, conforme a LGPD: finalidade, base legal, prazo de guarda e direitos do titular.',
    'O que fazemos com os dados que você envia, por quanto tempo guardamos e como exercer os seus direitos.', 'photos/privacidade'],
]) {
  const body = read(`src/content/legal/${slug}.html`);
  rmSync(new URL(`${slug}/`, root), { recursive: true, force: true });
  write(`${slug}/index.html`, `${head({ title: `${title} · Alto Jardim Imóveis`, description, path: `${slug}/`, image: `${image}-sm.jpg`, imageAlt: title, jsonld: [breadcrumb([['Início', ''], [title, `${slug}/`]])] })}
${header(slug)}
  <main id="conteudo">
    <header class="post-hero legal-hero">
      <div class="post-hero-media"><img src="/${image}-sm.jpg" srcset="/${image}-sm.jpg 1200w, /${image}.jpg 2400w" sizes="100vw" alt="" fetchpriority="high" data-parallax="0.08" /></div>
      <div class="container post-hero-inner">
        <nav class="crumbs" aria-label="Você está em"><a href="${BASE}">Início</a><span>/</span><span aria-current="page">${title}</span></nav>
        <p class="eyebrow">Documentos</p>
        <h1 class="page-title" data-split>${title}</h1>
        <p class="legal-lead reveal">${lead}</p>
        <p class="post-meta">Última atualização: ${formatDate(LEGAL_UPDATED)}</p>
      </div>
    </header>
    <section class="section section-tight">
      <div class="container legal-layout">
        <div class="prose">
${body}
        </div>
      </div>
    </section>
  </main>
${footer}`);
}

/* ---------------- sitemap.xml e robots.txt ---------------- */
const today = '2026-12-10';
const urls = [
  ['', today, '1.0'],
  ['blog/', sorted[0].date, '0.8'],
  ...sorted.map((p) => [`blog/${p.slug}/`, p.date, '0.7']),
  ['termos/', LEGAL_UPDATED, '0.2'],
  ['privacidade/', LEGAL_UPDATED, '0.2'],
];
write('public/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(([path, mod, pr]) => `  <url><loc>${SITE}${path}</loc><lastmod>${mod}</lastmod><priority>${pr}</priority></url>`).join('\n')}
</urlset>
`);
write('public/robots.txt', `User-agent: *
Allow: /
Disallow: /imobiliaria/corretor/

Sitemap: ${SITE}sitemap.xml
`);

console.log(`Páginas geradas: blog (${sorted.length} artigos), termos, privacidade, sitemap.`);
