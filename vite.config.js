import { defineConfig } from 'vite';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdirSync, writeFileSync } from 'node:fs';

const root = fileURLToPath(new URL('.', import.meta.url));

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
        const name = new URL(req.url, 'http://x').searchParams.get('name') || '';
        if (!/^[a-z0-9-]+$/.test(name)) { res.statusCode = 400; res.end('nome inválido'); return; }
        let body = '';
        req.on('data', (c) => { body += c; });
        req.on('end', () => {
          const b64 = body.replace(/^data:image\/jpeg;base64,/, '');
          mkdirSync(resolve(root, 'public/renders'), { recursive: true });
          writeFileSync(resolve(root, `public/renders/${name}.jpg`), Buffer.from(b64, 'base64'));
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
      input: {
        main: resolve(root, 'index.html'),
        corretor: resolve(root, 'corretor/index.html'),
      },
    },
  },
});
