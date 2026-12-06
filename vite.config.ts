import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { generateGryfStaticSeoOutputs } from './scripts/seoStaticPages';

function seoStaticPagesPlugin(): Plugin {
  return {
    name: 'gryf-seo-static-pages',
    closeBundle() {
      generateGryfStaticSeoOutputs('dist');
    },
  };
}

export default defineConfig({
  base: '/',
  plugins: [react(), tailwindcss(), seoStaticPagesPlugin()],
  build: {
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
