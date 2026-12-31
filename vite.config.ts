import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import { headFor } from './src/data/seo';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

/** Uma cópia do index.html por página aberta, já com o título certo: o Google não precisa adivinhar. */
const publicPages = () => ({
  name: 'paginas-com-titulo',
  apply: 'build' as const,
  closeBundle() {
    const dist = path.resolve(__dirname, 'dist');
    const file = path.join(dist, 'index.html');
    if (!fs.existsSync(file)) return;
    const html = fs.readFileSync(file, 'utf-8');
    fs.mkdirSync(path.join(dist, 'paginas'), { recursive: true });
    for (const p of ['/cerebro', '/privacidade', '/termos']) fs.writeFileSync(path.join(dist, 'paginas', `${p.slice(1)}.html`), headFor(html, p));
  },
});

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      publicPages(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: ['apple-touch-icon.png', 'pwa-192x192.png', 'pwa-512x512.png', 'pwa-maskable-512x512.png'],
        manifest: {
          id: '/',
          name: 'Zé Pelintra Carioca — O Verdadeiro Malandro das Almas',
          short_name: 'Zé Pelintra',
          description: 'Entretenimento e orientação espiritual com Zé Pelintra Carioca: Tarot, Baralho Cigano, Baralho Tradicional, Búzios, Moedas e Dados.',
          theme_color: '#8B0000',
          background_color: '#070506',
          display: 'standalone',
          orientation: 'portrait',
          start_url: '/',
          scope: '/',
          lang: 'pt-BR',
          icons: [
            {
              src: '/pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,ico,png,jpg,svg,woff,woff2}'],
          // Leitor de PDF: só o administrador usa, não precisa ir para todo visitante.
          globIgnores: ['**/pdf.worker-*.js', '**/pdfReader-*.js', 'guia/**', 'guia.html', 'guia.css', 'og.jpg', '**/*-cyrillic-*.woff*', '**/*-vietnamese-*.woff*', '**/*.woff', 'livro-*.jpg', 'image/**'],
          maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
          // Com internet, a página vem sempre do servidor: mudou o site, aparece na hora.
          // Sem internet (ou lenta demais), abre a que está guardada no aparelho.
          navigateFallback: null,
          directoryIndex: null,
          cleanupOutdatedCaches: true,
          runtimeCaching: [
            {
              urlPattern: ({ request, url }) =>
                request.mode === 'navigate' && !/^\/(api\/|excluir-conta|politica-de-privacidade|guia|sitemap\.xml$|robots\.txt$)/.test(url.pathname),
              handler: 'NetworkFirst',
              options: { cacheName: 'paginas', networkTimeoutSeconds: 5, precacheFallback: { fallbackURL: '/index.html' } },
            },
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'gstatic-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
          ],
        },
        devOptions: {
          enabled: true,
          type: 'module',
        },
      }),
    ],
    worker: { format: 'es' as const },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      host: '0.0.0.0',
      port: 3000,
      allowedHosts: true as const,
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
