// vite.config.js
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const brand =
    (env.VITE_BRAND || process.env.VITE_BRAND || 'kap').toLowerCase() === 'generic'
      ? 'generic'
      : 'kap';
  const apiUrl = env.VITE_API_URL || process.env.VITE_API_URL || 'https://kapi.itrcpak.com/api';
  const apiTarget = apiUrl.replace(/\/api\/?$/, '');
  const isGeneric = brand === 'generic';

  const brandHtmlPlugin = {
    name: 'rf-brand-html-title',
    transformIndexHtml(html) {
      if (!isGeneric) return html;
      return html.replace(
        /<title>.*?<\/title>/,
        '<title>Shop Inventory &amp; Sales</title>'
      );
    },
  };

  return {
    plugins: [
      react(),
      tailwindcss(),
      brandHtmlPlugin,
      VitePWA({
        /* Use our own sw.js so we can control Background Sync */
        strategies: 'injectManifest',
        srcDir: 'src',
        filename: 'sw.js',
        registerType: 'autoUpdate',

        /* Enable SW in dev so you can test offline without building */
        devOptions: {
          enabled: true,
          type: 'module',
        },

        /* Web-app manifest — makes the site installable */
        manifest: {
          name: isGeneric ? 'Shop Inventory & Sales' : 'KAP – Karachi Auto Parts',
          short_name: isGeneric ? 'Shop' : 'KAP',
          description: 'Inventory, sales and customer management',
          theme_color: '#0B4D94',
          background_color: '#101010',
          display: 'standalone',
          start_url: '/',
          icons: [
            { src: 'favicon.png', sizes: 'any',     type: 'image/png' },
            { src: 'icon192.png', sizes: '192x192', type: 'image/png', purpose: 'any maskable' },
            { src: 'icon512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
          ],
        },

        /* Cache every static asset Vite emits */
        workbox: {
          globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2}'],
        },
      }),
    ],
    server: {
      host: true,
      port: 5173,
      strictPort: true,
      allowedHosts: ['.localhost'],
      proxy: {
        '/api': {
          target: apiTarget,
          changeOrigin: true,
          secure: apiTarget.startsWith('https://'),
        },
      },
    },
  };
});
