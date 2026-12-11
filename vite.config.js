import { defineConfig } from 'vite';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdirSync, writeFileSync, existsSync, readdirSync } from 'node:fs';

const root = fileURLToPath(new URL('.', import.meta.url));

// Páginas: a inicial, o painel e as geradas por scripts/build-pages.mjs
function pageInputs() {
  const inputs = { main: resolve(root, 'index.html'), corretor: resolve(root, 'corretor/index.html') };
  for (const dir of ['termos', 'privacidade']) {
    if (existsSync(resolve(root, dir, 'index.html'))) inputs[dir] = resolve(root, dir, 'index.html');
  }
  if (existsSync(resolve(root, 'blog/index.html'))) {
    inputs.blog = resolve(root, 'blog/index.html');
    for (const d of readdirSync(resolve(root, 'blog'), { withFileTypes: true })) {
      if (d.isDirectory()) inputs[`blog-${d.name}`] = resolve(root, 'blog', d.name, 'index.html');
    }
  }
  return inputs;
}

/**
 * Só em desenvolvimento: recebe capturas do visor 3D (data URL) e salva em
 * public/renders/<nome>.jpg. Usado para gerar as imagens da galeria.
 */
function saveRenders() {
  return {
    name: 'save-renders',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/__save-render', (req, res) => {
        if (req.method !== 'POST') { res.statusCode = 405; res.end(); return; }
        const params = new URL(req.url, 'http://x').searchParams;
        const name = params.get('name') || '';
        const dir = params.get('dir') === 'og' ? 'og' : 'renders';
        if (!/^[a-z0-9-]+$/.test(name)) { res.statusCode = 400; res.end('nome inválido'); return; }
        let body = '';
        req.on('data', (c) => { body += c; });
        req.on('end', () => {
          const m = body.match(/^data:image\/(jpeg|png);base64,/);
          if (!m) { res.statusCode = 400; res.end('formato inválido'); return; }
          const ext = m[1] === 'png' ? 'png' : 'jpg';
          mkdirSync(resolve(root, `public/${dir}`), { recursive: true });
          writeFileSync(resolve(root, `public/${dir}/${name}.${ext}`), Buffer.from(body.slice(m[0].length), 'base64'));
          res.end('ok');
        });
      });
    },
  };
}

export default defineConfig({
  base: '/imobiliaria/',
  plugins: [saveRenders()],
  build: {
    target: 'es2020',
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      input: pageInputs(),
    },
  },
});
