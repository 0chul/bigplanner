import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { fireSafetyGlobalPages } from './scripts/fire-safety-global/pages.js';

export default defineConfig(() => {
  return {
    base: '/',
    plugins: [
      react(), 
      tailwindcss(),
      fireSafetyGlobalPages(),
      VitePWA({
        registerType: 'autoUpdate',
        injectRegister: 'inline',
        workbox: {
          // Allow an open site's next reload to receive updated policy pages after activation.
          skipWaiting: true,
          clientsClaim: true,
          globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
          // A link from a feed can target a section that did not exist in the
          // installed worker's HTML. Fetch the two published resource types before
          // falling back to their last visited copy. Keep the compact embeds precached.
          globIgnores: [
            'fire-safety-ai/**/resources/index.html', 'fire-safety-ai/resources/index.html',
            'fire-safety-ai/**/workload-calculator/index.html', 'fire-safety-ai/workload-calculator/index.html',
            '**/node_modules/**/*',
          ],
          navigateFallbackDenylist: [
            // Child pages have their own published HTML. A referral query or a
            // newly released path can miss precache and must not return the SPA home.
            /^\/fire-safety-ai\/[^/?]+(?:\/|\?|$)/,
            /^\/robots\.txt$/i,
            /^\/sitemap\.xml$/i,
            /^\/llms[^/]*\.txt$/i,
            /\/rss\.xml$/i,
            /\.xml$/i,
            /\.txt$/i,
          ],
          runtimeCaching: [
            {
              // Keep referral queries and private inputs out of the offline copy.
              urlPattern: ({ request, url, sameOrigin }) =>
                sameOrigin && request.mode === 'navigate' && !url.search &&
                /^\/fire-safety-ai\/(?:[a-zA-Z-]+\/)?(?:resources|workload-calculator)\/(?:index\.html)?$/.test(url.pathname),
              handler: 'NetworkFirst',
              options: {
                cacheName: 'facilities-resource-library',
                networkTimeoutSeconds: 5,
                cacheableResponse: { statuses: [200] },
              }
            },
            {
              // Storage(이미지 등) 요청만 캐싱하도록 정규식 수정 (REST API는 캐싱 제외)
              urlPattern: /^https:\/\/injrbniytgtubemniaps\.supabase\.co\/storage\/v1\/object\/public\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'supabase-images',
                expiration: {
                  maxEntries: 50,
                  maxAgeSeconds: 60 * 60 * 24 * 30 // 30 days
                },
                cacheableResponse: {
                  statuses: [0, 200]
                }
              }
            },
            {
              urlPattern: /^https:\/\/images\.unsplash\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'unsplash-images',
                expiration: {
                  maxEntries: 50,
                  maxAgeSeconds: 60 * 60 * 24 * 30 // 30 days
                },
                cacheableResponse: {
                  statuses: [0, 200]
                }
              }
            }
          ]
        }
      })
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    build: {
      sourcemap: process.env.BUILD_SOURCEMAP === 'true',
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modifyâfile watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
    },
  };
});
