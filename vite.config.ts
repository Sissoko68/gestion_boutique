import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
// PWA : l'application s'installe sur le téléphone et s'ouvre même sans connexion Internet.
export default defineConfig({
  plugins: [react(), VitePWA({
    registerType: 'autoUpdate',
    manifest: { name: 'Gestion de Boutique', short_name: 'Boutique', start_url: '/', display: 'standalone', background_color: '#F5F9FF', theme_color: '#2563EB',
      icons: [{ src: 'pwa-192.png', sizes: '192x192', type: 'image/png' }, { src: 'pwa-512.png', sizes: '512x512', type: 'image/png' }] },
    workbox: { navigateFallback: '/index.html' }
  })]
})
