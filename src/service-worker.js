// The installed app's own copy of the site: pages open at once, and the pages a
// visitor has read still open without a connection. Built to /sw.js, with the
// release written in so that each one starts a fresh copy.
const RELEASE = "{{release}}",
  PREFIX = "works-tour-",
  // Files whose names change with their content, kept across releases.
  BUILT = PREFIX + "built",
  // Pictures and figures, checked again on each release.
  MEDIA = PREFIX + "media-" + RELEASE,
  PAGES = PREFIX + "pages-" + RELEASE,
  // What was read. Emptied whenever someone logs in or out on this device.
  READ = PREFIX + "read",
  OFFLINE = "/offline.html",
  // Built files kept at most: about three releases.
  MOST_BUILT = 360,
  // Articles and entries kept at most.
  MOST_READ = 120,
  // How long a slow connection may hold up a page that is already kept (ms).
  PATIENCE = 4000;

// Many addresses are one page that reads its own address, so one copy serves all.
const SHELLS = [
  [/^\/(?:visit(?:\/.*)?)?$/, "/"],
  [/^\/(?:library|products?|docs?)(?:\/.*)?$/, "/library"],
  [
    /^\/(?:people|profile|feed|groups|messages|articles|journal|certificate|leaderboard)(?:\/.*)?$/,
    "/feed",
  ],
  [/^\/status(?:\/.*)?$/, "/status"],
];
const shellOf = (path) => SHELLS.find(([pattern]) => pattern.test(path))?.[1];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(PAGES)
      .then((cache) => cache.add(new Request(OFFLINE, { cache: "reload" })))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  const kept = new Set([BUILT, MEDIA, PAGES, READ]);
  event.waitUntil(
    caches
      .keys()
      .then((names) =>
        Promise.all(
          names
            .filter((name) => name.startsWith(PREFIX) && !kept.has(name))
            .map((name) => caches.delete(name)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

async function trim(cache, most) {
  const keys = await cache.keys();
  await Promise.all(
    keys
      .slice(0, Math.max(0, keys.length - most))
      .map((key) => cache.delete(key)),
  );
}

// From the copy, or fetched once and kept.
async function keptFirst(request, name, most) {
  const cache = await caches.open(name),
    kept = await cache.match(request);
  if (kept) return kept;
  const response = await fetch(request);
  if (response.ok && response.status === 200) {
    await cache.put(request, response.clone()).catch(() => {});
    if (most) await trim(cache, most);
  }
  return response;
}

// Fresh while there is a connection, and the copy when there is none.
async function page(event) {
  const shell = shellOf(new URL(event.request.url).pathname),
    cache = await caches.open(PAGES),
    kept = shell && (await cache.match(shell));
  const fresh = fetch(event.request).then((response) => {
    if (shell && response.ok && !response.redirected)
      event.waitUntil(cache.put(shell, response.clone()).catch(() => {}));
    return response;
  });
  try {
    if (!kept) return await fresh;
    fresh.catch(() => {});
    return await Promise.race([
      fresh,
      new Promise((resolve) => setTimeout(resolve, PATIENCE, kept)),
    ]);
  } catch {
    return kept || (await cache.match(OFFLINE)) || Response.error();
  }
}

async function read(event) {
  const cache = await caches.open(READ),
    key = event.request.url;
  try {
    const response = await fetch(event.request);
    if (response.ok) {
      const kept = await cache.match(key),
        tag = response.headers.get("ETag");
      // An answer that has not changed is not written again.
      if (!tag || kept?.headers.get("ETag") !== tag)
        event.waitUntil(
          cache
            .put(key, response.clone())
            .then(() => trim(cache, MOST_READ))
            .catch(() => {}),
        );
    }
    return response;
  } catch (error) {
    const kept = await cache.match(key);
    if (kept) return kept;
    throw error;
  }
}

self.addEventListener("fetch", (event) => {
  const { request } = event,
    url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (request.method !== "GET") {
    // Another person may use this device next: nothing read stays behind.
    if (/^\/api\/(?:login|logout|register)$/.test(url.pathname))
      event.waitUntil(caches.delete(READ));
    return;
  }
  if (request.headers.has("range")) return;
  if (request.mode === "navigate") {
    if (shellOf(url.pathname)) event.respondWith(page(event));
    return;
  }
  if (url.pathname.startsWith("/assets/"))
    event.respondWith(keptFirst(request, BUILT, MOST_BUILT));
  else if (
    /^\/(?:people|landing|landscape|icons)\/.+\.(?:glb|lod|jpg|png|svg)$/.test(
      url.pathname,
    ) ||
    ["/favicon.svg", "/logo.svg"].includes(url.pathname)
  )
    event.respondWith(keptFirst(request, MEDIA));
  else if (
    url.pathname.startsWith("/api/library/") &&
    !url.pathname.startsWith("/api/library/search")
  )
    event.respondWith(read(event));
});
