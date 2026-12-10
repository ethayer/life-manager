import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

const apiTarget = process.env.API_URL ?? 'http://localhost:4310';

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'icons/apple-touch-icon.png'],
      manifest: {
        name: 'Sage',
        short_name: 'Sage',
        description: 'A calm place for the things you want to do.',
        theme_color: '#E7EFE2',
        background_color: '#E7EFE2',
        display: 'standalone',
        start_url: '/',
        scope: '/',
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          {
            src: '/icons/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        // The API and its event stream are never served from the cache.
        navigateFallbackDenylist: [/^\/api\//],
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        // The notes editor (TinyMCE) is one large chunk; keep it offline too.
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
        // The full icon set loads on demand, a weight at a time; once
        // fetched, it works offline.
        runtimeCaching: [
          {
            urlPattern:
              /\/assets\/(thin|light|regular|bold|fill|duotone|tags)-[\w-]+\.json$/,
            handler: 'CacheFirst',
            options: {
              cacheName: 'sage-icons',
              expiration: { maxEntries: 14 },
            },
          },
        ],
      },
    }),
  ],
  server: {
    port: 5310,
    strictPort: true,
    // The Docker dev setup polls: Mac bind mounts don't reliably pass file
    // events into the container.
    watch: process.env.VITE_POLL ? { usePolling: true, interval: 300 } : undefined,
    proxy: {
      '/api': { target: apiTarget, changeOrigin: true },
    },
  },
});
