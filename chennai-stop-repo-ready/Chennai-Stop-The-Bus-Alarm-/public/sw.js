// Offline shell and notifications only. Service workers cannot continuously access GPS.
const CACHE = "chennai-shell-v3";
const CORE = [
  "/",
  "/manifest.webmanifest",
  "/icons/app-192.png",
  "/icons/app-512.png",
  "/icons/app-maskable.png",
];
self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      await cache.addAll(CORE);
      // Prime dependencies from the rendered document, including the lazy local map chunk.
      const html = await (await cache.match("/")).text();
      const paths = [...html.matchAll(/(?:src|href)=["']([^"']+)["']/g)].map((match) => match[1]);
      const visited = new Set();
      const prime = async (path, depth = 0) => {
        const url = new URL(path, self.location.origin);
        if (
          url.pathname.startsWith("/src/") ||
          url.pathname.startsWith("/@") ||
          url.origin !== self.location.origin ||
          visited.has(url.href) ||
          depth > 5 ||
          !/\.(?:js|css)(?:\?|$)/.test(url.href)
        )
          return;
        visited.add(url.href);
        try {
          const response = await fetch(url.href);
          if (!response.ok || response.headers.get("content-type")?.includes("text/html")) return;
          await cache.put(url.href, response.clone());
          if (/\.js(?:\?|$)/.test(url.href)) {
            const source = await response.text();
            const imports = [...source.matchAll(/["']([^"'\s]+\.(?:js|css))["']/g)].map(
              (match) => new URL(match[1], url).href,
            );
            await Promise.all(imports.map((path) => prime(path, depth + 1)));
          }
        } catch {
          /* leave the online interface usable if an optional asset fails */
        }
      };
      await Promise.all(paths.map((path) => prime(path)));
    })(),
  );
});
self.addEventListener("activate", (event) =>
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => key.startsWith("chennai-shell-") && key !== CACHE)
          .map((key) => caches.delete(key)),
      );
      await self.clients.claim();
    })(),
  ),
);
self.addEventListener("fetch", (event) => {
  const request = event.request,
    url = new URL(request.url);
  // No map-tile caching or prefetching; preserve OSM's usage policy and privacy.
  if (
    request.method !== "GET" ||
    url.origin !== self.location.origin ||
    url.pathname.startsWith("/api/") ||
    url.pathname.includes("__server") ||
    url.pathname.includes("__vite")
  )
    return;
  if (request.mode === "navigate") {
    event.respondWith(
      (async () => {
        try {
          const response = await fetch(request);
          if (response.ok && url.pathname === "/") {
            const cache = await caches.open(CACHE);
            await cache.put("/", response.clone());
          }
          return response;
        } catch {
          return (
            (await caches.match("/")) ||
            new Response("Open the app online once to enable offline access.", {
              status: 503,
              headers: { "Content-Type": "text/plain" },
            })
          );
        }
      })(),
    );
    return;
  }
  const developmentModule =
    url.pathname.startsWith("/src/") ||
    url.pathname.startsWith("/@") ||
    url.pathname.startsWith("/node_modules/");
  if (
    !developmentModule &&
    !/\.(?:js|css|png|webp|woff2?|webmanifest)(?:\?|$)/.test(url.href) &&
    !url.pathname.startsWith("/__l5e/assets-v1/")
  )
    return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      // Vite serves CSS and JS at the same source URL. Separate request destinations,
      // and never serve stale development modules while the network is available.
      const cacheUrl = new URL(request.url);
      if (developmentModule) cacheUrl.searchParams.set("__shell_destination", request.destination);
      const key = developmentModule ? cacheUrl.href : request;
      const hit = await cache.match(key);
      if (hit && !developmentModule) return hit;
      try {
        const response = await fetch(request);
        if (response.ok && response.type !== "opaque") await cache.put(key, response.clone());
        return response;
      } catch {
        if (hit) return hit;
        throw new Error("This asset has not been cached for offline use.");
      }
    })(),
  );
});
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clients) => {
      const client = clients.find((client) => new URL(client.url).origin === self.location.origin);
      return client ? client.focus() : self.clients.openWindow("/");
    }),
  );
});
