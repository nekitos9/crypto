import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: '/Crypto/',
  plugins: [react(), VitePWA({
    registerType: 'prompt',
    includeAssets: ['icon.svg', 'icon-192.png', 'icon-512.png'],
    manifest: {
      name: 'Crypto', short_name: 'Crypto', lang: 'ru', description: 'Игра в расшифровку литературных текстов',
      id: '/Crypto/', start_url: '/Crypto/', scope: '/Crypto/', display: 'standalone',
      theme_color: '#244e43', background_color: '#f5f4ef',
      icons: [{ src: 'icon-192.png', sizes: '192x192', type: 'image/png' }, { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' }],
    },
    workbox: { globPatterns: ['**/*.{js,css,html,png,svg,json,webmanifest}'], maximumFileSizeToCacheInBytes: 8 * 1024 * 1024, navigateFallback: '/Crypto/index.html' },
  })],
});
