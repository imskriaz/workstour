// The site's own copy on the visitor's device. Whatever was loaded (pages,
// floors, models, articles) opens again without a connection. It all happens in
// the background: no screen, message or question. Built to /sw.js, with the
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
  // Built files kept at most: about three releases.
  MOST_BUILT = 360,
  // Articles, entries and floors kept at most.
  MOST_READ = 300,
  // The Status answer is large and changes often: written this seldom (ms).
  STATUS_EVERY = 600_000,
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
// What the pages read. Private messages, payments and the office are left out:
// they are never written to the device.
const ANSWERS =
  /^\/api\/(?:library\/(?!search|pending)|floors\/|campuses|config$|me\/access$|session$|profile$|status$|people|certificates\/|social\/(?:feed|articles|groups))/;
const STATIC = /\.(?:glb|lod|jpg|png|webp|svg|hdr|json|webmanifest)$/;
const shellOf = (path) => SHELLS.find(([pattern]) => pattern.test(path))?.[1];

self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting());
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
    return kept || Response.error();
  }
}

// Whether this answer is worth writing over the one kept.
function newer(response, kept, path) {
  if (!kept) return true;
  const tag = response.headers.get("ETag");
  if (tag && kept.headers.get("ETag") === tag) return false;
  return (
    path !== "/api/status" ||
    Date.now() - Date.parse(kept.headers.get("Date")) > STATUS_EVERY
  );
}

async function read(event) {
  const cache = await caches.open(READ),
    key = event.request.url,
    path = new URL(key).pathname;
  try {
    const response = await fetch(event.request);
    // A login that ran out leaves nothing behind either.
    if (path === "/api/session" && response.status === 401) {
      if (await cache.match(key)) await caches.delete(READ);
    } else if (response.ok) {
      const kept = await cache.match(key);
      if (newer(response, kept, path))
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
    if (navigator.onLine) throw error;
    // Each page shows an answer's own words where the content would be.
    return Response.json({ error: "Not on this device yet" }, { status: 503 });
  }
}

self.addEventListener("fetch", (event) => {
  const { request } = event,
    url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (request.method !== "GET") {
    // Another person may use this device next: nothing read stays behind, nor
    // what was still on its way while the account changed.
    if (/^\/api\/(?:login|logout|register)$/.test(url.pathname))
      event.respondWith(
        fetch(request).finally(() => caches.delete(READ).catch(() => {})),
      );
    return;
  }
  if (request.headers.has("range")) return;
  if (request.mode === "navigate") {
    if (shellOf(url.pathname)) event.respondWith(page(event));
    return;
  }
  if (url.pathname.startsWith("/assets/"))
    event.respondWith(keptFirst(request, BUILT, MOST_BUILT));
  else if (ANSWERS.test(url.pathname)) event.respondWith(read(event));
  else if (!url.pathname.startsWith("/api/") && STATIC.test(url.pathname))
    event.respondWith(keptFirst(request, MEDIA));
});

// A page tells what it loaded before this copy existed, so the first visit is
// kept like any later one. Then the frames of the other pages are kept, so that
// each of them opens. One file at a time, after everything the visitor sees.
async function keep(event, { loaded = [], frames }) {
  const quietly = { priority: "low" },
    one = async (address) => {
      const url = new URL(address, self.location.origin),
        request = new Request(url, quietly);
      if (url.origin !== self.location.origin) return;
      if (url.pathname.startsWith("/assets/"))
        return keptFirst(request, BUILT, MOST_BUILT);
      if (ANSWERS.test(url.pathname)) {
        const cache = await caches.open(READ);
        if (!(await cache.match(url.href)))
          await read({ request, waitUntil: (work) => event.waitUntil(work) });
      } else if (!url.pathname.startsWith("/api/") && STATIC.test(url.pathname))
        await keptFirst(request, MEDIA);
    },
    frame = async (shell) => {
      const cache = await caches.open(PAGES);
      let kept = await cache.match(shell);
      if (!kept) {
        const response = await fetch(new Request(shell, quietly));
        if (!response.ok || response.redirected) return;
        await cache.put(shell, response.clone());
        kept = response;
      }
      const html = await kept.text();
      for (const [, file] of html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g))
        await one(file);
    };
  for (const address of loaded) await one(address).catch(() => {});
  const own = shellOf(new URL(event.source.url).pathname);
  for (const shell of frames ? SHELLS.map(([, page]) => page) : [own])
    if (shell) await frame(shell).catch(() => {});
}

self.addEventListener("message", (event) => {
  if (event.data?.type === "keep") event.waitUntil(keep(event, event.data));
});
