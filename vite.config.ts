import { execSync } from 'node:child_process';
import pkg from './package.json' with { type: 'json' };

const getBuildVersion = () => {
  try {
    const count = execSync('git rev-list --count HEAD').toString().trim();
    const hash = execSync('git rev-parse --short HEAD').toString().trim();
    return `${pkg.version}-dev.${count}+${hash}`;
  } catch {
    return pkg.version;
  }
};
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  define: { __APP_VERSION__: JSON.stringify(getBuildVersion()) },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      devOptions: { enabled: false },
      includeAssets: ['icon.svg'],
      minify: false,
      manifest: {
        name: 'مدیریت مرغداری',
        short_name: 'مرغداری',
        description: 'نرم‌افزار جامع مدیریت مرغداری — آفلاین',
        theme_color: '#f1f5f9',
        background_color: '#f1f5f9',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '/',
        scope: '/',
        lang: 'fa',
        dir: 'rtl',
        icons: [
          {
            src: '/icon.svg',
            sizes: '192x192',
            type: 'image/svg+xml',
            purpose: 'any maskable'
          },
          {
            src: '/icon.svg',
            sizes: '512x512',
            type: 'image/svg+xml',
            purpose: 'any maskable'
          }
        ]
      },
      workbox: {
        mode: 'development',
        globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2}'],
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: true,
        navigateFallback: 'index.html',
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/cdn\.jsdelivr\.net\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'pm-fonts',
              expiration: { maxEntries: 20, maxAgeSeconds: 60 * 60 * 24 * 365 }
            }
          }
        ]
      }
    })
  ],
  build: {
    minify: 'esbuild',
    chunkSizeWarningLimit: 1000
  },
  server: {
    host: '0.0.0.0',
    port: 3000,
    strictPort: true
  },
    test: {
    environment: 'jsdom',
    pool: 'vmThreads',
    isolate: true,
    globals: true,
    testTimeout: 15000,
    hookTimeout: 15000,
    cache: true,
  },
});
