const prefix = "polaris-selector-v";
const version = prefix + "3.8.2";
const shell = ["./", "index.html", "app.css?v=3.8.0", "app.js?v=3.8.2",
  "engine.js?v=3.8.1", "vision.js?v=3.8.0", "reader.js?v=3.7.0",
  "manifest.webmanifest", "icon.svg", "icon-512.png", "../assets/archivo-var.woff2",
  "../assets/SpaceMono-Regular.ttf", "../assets/SpaceMono-Bold.ttf"];
const urls = new Set(shell.map(path => new URL(path, self.location.href).href));

// Leave the previous worker active if any part of the new shell is missing.
// Activate between sessions, so an update cannot interrupt a set.
self.addEventListener("install", event => {
  event.waitUntil(caches.open(version).then(cache =>
    cache.addAll(shell.map(path => new Request(path, { cache: "reload" })))));
});
self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(name => name.startsWith(prefix) && name !== version)
      .map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});
self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (request.mode === "navigate") url.search = "";
  if (!urls.has(url.href)) return;
  event.respondWith((async () => {
    const cached = await caches.match(url.href, { cacheName: version });
    return cached || fetch(request);
  })());
});
