/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

/** Preload the landing poster so it downloads in parallel with the JS. (Questions are fetched by
 * loadBank: on the landing page only after the poster, so the two don't compete for bandwidth.) */
function preloadPoster(): Plugin {
  return {
    name: 'preload-poster',
    transformIndexHtml: {
      order: 'post',
      handler(_html, ctx) {
        const files = Object.values(ctx.bundle ?? {}).map((f) => f.fileName)
        const find = (re: RegExp) => files.find((f) => re.test(f))
        const p540 = find(/landing-540-[\w-]+\.webp$/)
        const p720 = find(/landing-720-[\w-]+\.webp$/)
        const p1086 = find(/landing-1086-[\w-]+\.webp$/)
        const tags = []
        // Same srcset/sizes as src/ui/Landing.tsx, so the browser picks the same file.
        if (p540 && p720 && p1086)
          tags.push({
            tag: 'link',
            attrs: {
              rel: 'preload',
              as: 'image',
              imagesrcset: `/${p540} 540w, /${p720} 720w, /${p1086} 1086w`,
              imagesizes: '(min-aspect-ratio: 3/4) 75vh, 120vw',
              fetchpriority: 'high',
            },
            injectTo: 'head' as const,
          })
        return tags
      },
    },
  }
}

export default defineConfig({
  plugins: [
    react(),
    preloadPoster(),
    VitePWA({
      strategies: 'generateSW',
      registerType: 'autoUpdate',
      injectRegister: 'script-defer',
      includeAssets: ['icon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Quizit',
        short_name: 'Quizit',
        description: 'Κουίζ γνώσεων ένας εναντίον ενός, και χωρίς σύνδεση.',
        lang: 'el',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        background_color: '#0c2424',
        theme_color: '#0c2424',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          { src: 'icon.svg', sizes: 'any', type: 'image/svg+xml' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,webp,json,webmanifest}'],
        navigateFallback: '/index.html',
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  test: {
    include: ['src/**/*.test.ts'],
  },
})
