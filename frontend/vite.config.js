/**
 * vite.config.js
 * ----------------------------------------------------------------------------
 * - plugin React (JSX + Fast Refresh) et plugin Tailwind CSS v4 ;
 * - proxy : en développement, les appels à /api sont redirigés vers le backend
 *   Express. Le navigateur ne parle qu'à Vite (même origine, pas de CORS) et
 *   ne voit JAMAIS la clé API, qui reste dans le backend ;
 * - test : configuration Vitest (environnement navigateur simulé par jsdom).
 */
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: process.env.VITE_BACKEND_URL ?? 'http://localhost:3001',
        changeOrigin: true,
      },
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.js',
    globals: true,
  },
});
