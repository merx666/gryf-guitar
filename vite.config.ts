import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { generateGryfStaticSeoOutputs } from './scripts/seoStaticPages';

function seoStaticPagesPlugin(): Plugin {
  return {
    name: 'gryf-seo-static-pages',
    apply: 'build',
    writeBundle(_, bundle) {
      const entry = Object.values(bundle).find(file => file.type === 'chunk' && file.name === 'privacy');
      if (!entry) this.error('Missing shared privacy module');
      generateGryfStaticSeoOutputs('dist', '/' + entry.fileName);
    },
  };
}

export default defineConfig({
  base: '/',
  appType: 'mpa',
  plugins: [react(), tailwindcss(), seoStaticPagesPlugin(), {
    name: 'gryf-preview-policy',
    configurePreviewServer(server) {
      server.middlewares.use((req, res, next) => {
        if (/^\/(blog|privacy)\//.test(req.url || '')) {
          res.setHeader('Permissions-Policy', 'microphone=(), camera=(), display-capture=()');
        }
        if (req.url?.split('?')[0] === '/sw.js') res.setHeader('Content-Security-Policy', "script-src 'none'");
        next();
      });
    },
  }],
  build: {
    rollupOptions: { input: { index: 'index.html', privacy: 'src/lib/analytics.ts' } },
    chunkSizeWarningLimit: 1200,
  },
  server: {
    port: 3000,
    headers: {
      'Cross-Origin-Opener-Policy': 'same-origin',
      'Cross-Origin-Embedder-Policy': 'require-corp',
    },
  },
  preview: {
    port: 3000,
    host: '0.0.0.0',
    headers: {
      'Cross-Origin-Opener-Policy': 'same-origin',
      'Cross-Origin-Embedder-Policy': 'require-corp',
    },
  },
});
