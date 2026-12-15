import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

// base './' + hash routing: the same build works at the site root,
// in a sub-folder (GitHub Pages /test/), as an installed PWA and inside Capacitor.
export default defineConfig({
  base: './',
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg'],
      manifest: {
        name: 'Scacchi Valle dell\'Aniene',
        short_name: 'S.V.A.',
        lang: 'it',
        start_url: './',
        scope: './',
        display: 'standalone',
        background_color: '#f7f2e9',
        theme_color: '#1c1a17',
        icons: [{ src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any maskable' }],
      },
    }),
  ],
})
