// vite.config.js
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

function readBuildVersionMeta(command) {
  let gitCommit = 'dev';
  try {
    gitCommit = execSync('git rev-parse --short HEAD', {
      stdio: ['ignore', 'pipe', 'ignore'],
    })
      .toString()
      .trim() || 'dev';
  } catch {
    // Fallback when .git is unavailable
  }

  let appVersion = '2.12.0';
  try {
    const backendVerPath = path.resolve(process.cwd(), '../backend/version.json');
    if (fs.existsSync(backendVerPath)) {
      const parsed = JSON.parse(fs.readFileSync(backendVerPath, 'utf8'));
      if (parsed?.version) appVersion = String(parsed.version);
    } else {
      const pkgPath = path.resolve(process.cwd(), 'package.json');
      if (fs.existsSync(pkgPath)) {
        const parsed = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
        if (parsed?.version && parsed.version !== '0.0.0') {
          appVersion = String(parsed.version);
        }
      }
    }
  } catch {
    // Fallback to default appVersion
  }

  const builtAt = new Date().toISOString();
  const buildId =
    command === 'build'
      ? `${appVersion}-${gitCommit}-${Date.now()}`
      : `${appVersion}-${gitCommit}-dev`;

  return { appVersion, gitCommit, builtAt, buildId };
}

export default defineConfig(({ mode, command }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const brand =
    (env.VITE_BRAND || process.env.VITE_BRAND || 'kap').toLowerCase() === 'generic'
      ? 'generic'
      : 'kap';
  const apiUrl = env.VITE_API_URL || process.env.VITE_API_URL || 'https://kapi.itrcpak.com/api';
  const apiTarget = apiUrl.replace(/\/api\/?$/, '');
  const isGeneric = brand === 'generic';

  const { appVersion, gitCommit, builtAt, buildId } = readBuildVersionMeta(command);
  const versionPayload = JSON.stringify(
    { version: appVersion, buildId, commit: gitCommit, builtAt },
    null,
    2
  );

  const kapAppVersionPlugin = {
    name: 'kap-app-version',
    configureServer(server) {
      server.middlewares.use('/app-version.json', (_req, res) => {
        res.statusCode = 200;
        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Cache-Control', 'no-store');
        res.end(versionPayload);
      });
    },
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'app-version.json',
        source: versionPayload,
      });
    },
  };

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
    define: {
      __APP_VERSION__: JSON.stringify(appVersion),
      __APP_BUILD_ID__: JSON.stringify(buildId),
      __APP_COMMIT__: JSON.stringify(gitCommit),
    },
    plugins: [
      react(),
      tailwindcss(),
      kapAppVersionPlugin,
      brandHtmlPlugin,
      VitePWA({
        /* Use our own sw.js so we can control Background Sync */
        strategies: 'injectManifest',
        srcDir: 'src',
        filename: 'sw.js',
        registerType: 'prompt',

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
