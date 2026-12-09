/** Cache immutable assets and the anonymous local viewer only. Never cache
 * authentication, cloud data, or private pages on a shared device. */

const CACHE_VERSION = "maples-v10";
const SHELL_CACHE   = `${CACHE_VERSION}-shell`;
const CDN_CACHE     = `${CACHE_VERSION}-cdn`;

/** Static app-shell assets to pre-cache on install */
const PRECACHE_URLS = [
  "/viewer",
  "/offline.html",
  "/manifest.json",
  "/favicon.png",
  "/images/codeex-logo.png",
  "/icon-192.png",
  "/icon-512.png",
  "/icon-maskable-512.png",
];

/** CDN origins to cache aggressively (pdfjs worker, fonts) */
const CDN_ORIGINS = [
  "unpkg.com",
  "fonts.googleapis.com",
  "fonts.gstatic.com",
];

// ─── Install ──────────────────────────────────────────────────────────────────
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE).then((cache) =>
      // Don't fail install if individual assets are missing (e.g. dev mode)
      Promise.allSettled(
        PRECACHE_URLS.map((url) =>
          cache.add(url).catch(() => null)
        )
      )
    ).then(() => self.skipWaiting())
  );
});

// ─── Activate ─────────────────────────────────────────────────────────────────
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((k) => k.startsWith("maples-") && !k.startsWith(CACHE_VERSION))
          .map((k) => caches.delete(k))
      )
    ).then(() => self.clients.claim())
  );
});

// ─── Fetch ────────────────────────────────────────────────────────────────────
self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Only handle GET requests
  if (request.method !== "GET") return;

  // Skip chrome-extension and non-http(s) requests
  if (!url.protocol.startsWith("http")) return;

  // Auth, storage and all other cross-origin API requests are never cached.
  if (url.origin !== self.location.origin && !CDN_ORIGINS.includes(url.hostname)) return;

  // ── CDN (pdfjs worker, Google Fonts) → cache-first ──
  if (url.origin !== self.location.origin && CDN_ORIGINS.includes(url.hostname)) {
    event.respondWith(cacheFirst(request, CDN_CACHE));
    return;
  }

  // Next's development chunks have stable names but change contents. Let the
  // browser fetch all Next assets normally, rather than mixing cached webpack
  // runtimes and chunks from different builds or dependency versions.
  if (url.origin === self.location.origin && url.pathname.startsWith("/_next/")) return;

  // Only the anonymous local viewer may fall back to the cached shell.
  // Never store cloud-document pages, APIs, auth or other private responses.
  if (url.origin === self.location.origin && request.mode === "navigate" &&
      url.pathname === "/viewer" && (!url.searchParams.has("doc") || url.searchParams.get("local") === "1")) {
    event.respondWith(networkFirst(request, SHELL_CACHE, 4000));
  }

});

// ─── Strategies ───────────────────────────────────────────────────────────────

/**
 * Cache-First: serve from cache immediately; fetch and update cache in background.
 * Best for immutable assets (hashed JS bundles, icons, CDN resources).
 */
async function cacheFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  if (cached) {
    // Revalidate in background so next visit gets fresh content
    void fetchAndCache(request, cache).catch(() => {});
    return cached;
  }
  return fetchAndCache(request, cache);
}

/**
 * Network-First with timeout: try network, fall back to cache if offline or slow.
 * Used only for the anonymous local-viewer navigation.
 */
async function networkFirst(request, cacheName, timeoutMs) {
  const cache = await caches.open(cacheName);
  try {
    const networkResponse = await Promise.race([
      fetch(request.clone()),
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error("timeout")), timeoutMs)
      ),
    ]);
    if (networkResponse.ok && !/no-store|private/i.test(networkResponse.headers.get("cache-control") ?? "")) {
      await cache.put(request, networkResponse.clone());
    }
    return networkResponse;
  } catch {
    const cached = await cache.match(request);
    if (cached) return cached;
    // Last resort: return the offline viewer shell
    const offlineFallback = await cache.match("/viewer")
      ?? await cache.match("/offline.html")
      ?? await caches.match("/offline.html");
    return offlineFallback ?? new Response("You are offline. Open the app while connected first.", {
      status: 503,
      headers: { "Content-Type": "text/plain" },
    });
  }
}

async function fetchAndCache(request, cache) {
  const response = await fetch(request.clone());
  if ((response.ok || response.type === "opaque") && !/no-store|private/i.test(response.headers.get("cache-control") ?? "")) {
    await cache.put(request, response.clone());
  }
  return response;
}
