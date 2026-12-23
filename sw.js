/*
 * E-Paper Manager application shell cache.
 * config.js is network-first because it contains the public Dropbox App Key
 * and may be edited independently from the application release.
 * Dropbox API responses, OAuth callback URLs, tokens and user photos are never cached.
 */
const CACHE_PREFIX = "epaper-manager-shell-";
const CACHE_NAME = `${CACHE_PREFIX}v2`;
const APP_ASSETS = [
  "./",
  "./index.html",
  "./styles.css",
  "./app.js",
  "./manifest.webmanifest",
  "./icons/favicon-32.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png",
  "./icons/apple-touch-icon.png"
];
const APP_ASSET_URLS = new Set(
  APP_ASSETS.map(path => new URL(path, self.registration.scope).href)
);
const APP_SHELL_URL = new URL("./", self.registration.scope).href;
const CONFIG_JS_URL = new URL("./config.js", self.registration.scope).href;

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(APP_ASSETS.map(path => new Request(new URL(path, self.registration.scope), { cache: "reload" })));

    // First installation can activate immediately. Updates wait for the user.
    if (!self.registration.active) {
      await self.skipWaiting();
    }
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter(key => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("message", event => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Always try the current config.js from the local server first.
  // Keep the latest successful copy only as an offline fallback.
  if (url.href === CONFIG_JS_URL) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      try {
        const response = await fetch(request, { cache: "no-store" });
        if (response.ok && response.type !== "opaque") {
          await cache.put(request, response.clone());
        }
        return response;
      } catch {
        const cached = await cache.match(request);
        return cached || new Response("config.js недоступний. Підключись до інтернету та онови сторінку.", {
          status: 503,
          headers: { "Content-Type": "text/plain; charset=utf-8" }
        });
      }
    })());
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const isOAuthCallback = ["code", "state", "error", "error_description", "access_token"]
        .some(key => url.searchParams.has(key));

      // Always fetch OAuth callback navigations directly. Never store their query strings.
      if (isOAuthCallback) {
        try {
          return await fetch(request);
        } catch {
          const cachedShell = await cache.match(APP_SHELL_URL);
          return cachedShell || new Response("Немає підключення до інтернету.", { status: 503 });
        }
      }

      // Serve a consistent app-shell release. A waiting Service Worker replaces it
      // only after the user confirms the update.
      const cached = await cache.match(APP_SHELL_URL) || await cache.match(new URL("./index.html", self.registration.scope).href);
      if (cached) return cached;
      try {
        const response = await fetch(request);
        if (response.ok) await cache.put(APP_SHELL_URL, response.clone());
        return response;
      } catch {
        return new Response("<!doctype html><html lang=\"uk\"><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>E-Paper Manager</title><body><h1>Немає підключення</h1><p>Підключись до інтернету та відкрий E-Paper Manager ще раз.</p></body></html>", {
          status: 503,
          headers: { "Content-Type": "text/html; charset=utf-8" }
        });
      }
    })());
    return;
  }

  // Cache-first for the known static app shell files. The new worker pre-caches
  // its own release before it becomes active.
  if (!APP_ASSET_URLS.has(url.href)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(request);
    if (cached) return cached;
    try {
      const response = await fetch(request);
      if (response.ok && response.type !== "opaque") await cache.put(request, response.clone());
      return response;
    } catch {
      return new Response("Ресурс недоступний офлайн.", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } });
    }
  })());
});
