/* src/sw.js — Custom Service Worker
 * Injected by vite-plugin-pwa (injectManifest strategy).
 * __WB_MANIFEST is replaced at build time with the precache manifest.
 */
import { precacheAndRoute, cleanupOutdatedCaches } from 'workbox-precaching';
import { registerRoute }         from 'workbox-routing';
import { NetworkFirst, NetworkOnly } from 'workbox-strategies';
import { BackgroundSyncPlugin }  from 'workbox-background-sync';
import { ExpirationPlugin }      from 'workbox-expiration';
import { CacheableResponsePlugin } from 'workbox-cacheable-response';
import { replayQueueSafely }     from './utils/offlineSyncReplay.js';

/* ── 1. Precache all static assets ─────────────────────────────── */
precacheAndRoute(self.__WB_MANIFEST);
cleanupOutdatedCaches();

/* ── 1b. Never cache app-version.json so update checks stay live ── */
registerRoute(
  ({ url }) => url.pathname.endsWith('/app-version.json'),
  new NetworkOnly()
);

/* ── 2. Cache GET /api/* with NetworkFirst (5s timeout) ─────────
 * If network responds → serve it and update cache.
 * If offline or timeout → serve stale cached response.
 */
registerRoute(
  ({ url, request }) =>
    url.pathname.startsWith('/api/') && request.method === 'GET',
  new NetworkFirst({
    cacheName: 'kap-api-v1',
    networkTimeoutSeconds: 5,
    plugins: [
      new CacheableResponsePlugin({ statuses: [0, 200] }),
      new ExpirationPlugin({
        maxEntries:    400,
        maxAgeSeconds: 24 * 60 * 60, // 24 h
      }),
    ],
  })
);

/* ── 3. Background Sync for mutations ────────────────────────────
 * POST / PUT / PATCH / DELETE to /api/* are attempted normally.
 * If the network fails (offline), Workbox stores the request in
 * IndexedDB and retries it when connectivity returns.
 * If replay receives 403 (e.g. SHOP_SUSPENDED), the entry is pushed
 * back via unshiftRequest so offline sales are NEVER discarded.
 */
const bgSync = new BackgroundSyncPlugin('kap-mutations', {
  maxRetentionTime: 72 * 60, // store up to 72 hours
  async onSync({ queue }) {
    const clients = await self.clients.matchAll({ includeUncontrolled: true });
    clients.forEach(c => c.postMessage({ type: 'KAP_SYNC_START' }));

    let result = { anyFailed: false, suspended: false, statusReason: null };
    try {
      result = await replayQueueSafely(queue);
    } catch {
      result = { anyFailed: true, suspended: false, statusReason: null };
    }

    const clients2 = await self.clients.matchAll({ includeUncontrolled: true });
    clients2.forEach(c =>
      c.postMessage({
        type: 'KAP_SYNC_DONE',
        anyFailed: result.anyFailed,
        suspended: result.suspended,
        statusReason: result.statusReason,
      })
    );
  },
});

for (const method of ['POST', 'PUT', 'PATCH', 'DELETE']) {
  registerRoute(
    ({ url }) => url.pathname.startsWith('/api/'),
    new NetworkOnly({ plugins: [bgSync] }),
    method
  );
}

/* ── 4. Activate new SW only when user triggers SKIP_WAITING ─────── */
self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') self.skipWaiting();
});
