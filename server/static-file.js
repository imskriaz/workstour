// Static built-file serving helper extracted from server/http.js.
import { readFile, stat } from "node:fs/promises";
import { createHash } from "node:crypto";
import { extname, relative, resolve, sep } from "node:path";
import { sendPacked } from "./compress.js";
import { shareTags } from "./share-tags.js";
import { visitCluster, visitPath } from "../core/visit-clusters.js";

const APP_REMOVER = `self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil((async () => {
  for (const name of await caches.keys())
    if (name.startsWith("works-tour-")) await caches.delete(name);
  await self.registration.unregister();
})()));`;

const MISSING_WORDS = [
  ["No connection", "No page here"],
  [
    "Library pages you have already opened still work.",
    "The address may be wrong, or the page has moved.",
  ],
  ['<a href="">Try again</a>', '<a href="/">Home</a>'],
];

const PACKED_TYPES = new Set([
  ".html",
  ".js",
  ".css",
  ".svg",
  ".json",
  ".txt",
  ".webmanifest",
]);

export const isStaticAssetPath = (path) =>
  /\.(js|css|svg|png|jpe?g|webp|ico|glb|lod|html)$/i.test(path);

export async function serveStaticFile({
  req,
  res,
  path,
  root,
  pages,
  mime,
  features,
  json,
  share,
}) {
  // Somebody who opens an address that leads nowhere gets a page with the ways
  // on; a program gets the reason as data.
  const missing = async (reason = {}) => {
    // The one plain page of the app, offline.html, with this page's words.
    const plain =
      req.headers.accept?.includes("text/html") &&
      (await readFile(resolve(root, "offline.html"), "utf8").catch(() => null));
    if (!plain) return json(404, reason);
    const page = MISSING_WORDS.reduce(
      (text, [from, to]) => text.replaceAll(from, to),
      plain,
    );
    res.writeHead(404, {
      "Content-Type": mime[".html"],
      "Cache-Control": "no-store",
    });
    return res.end(page);
  };
  const cluster = visitCluster(path);
  if (
    cluster &&
    new URL(req.url, "http://localhost").pathname !== visitPath(cluster)
  ) {
    res.writeHead(308, {
      Location:
        visitPath(cluster) + new URL(req.url, "http://localhost").search,
    });
    return res.end();
  }
  if (cluster) path = "/";
  else if (/^\/visit(?:\/|$)/i.test(path))
    return missing({ error: "Cluster unavailable." });
  const isAsset = isStaticAssetPath(path);
  const mappedPath =
    pages[path] ??
    (!isAsset &&
    (path.startsWith("/library/") ||
      path === "/product" ||
      path === "/products" ||
      path.startsWith("/product/") ||
      path === "/docs" ||
      path.startsWith("/docs/") ||
      path.startsWith("/doc/"))
      ? "/library.html"
      : !isAsset &&
          (path.startsWith("/people/") ||
            path.startsWith("/feed/") ||
            path.startsWith("/groups/") ||
            path.startsWith("/articles/") ||
            path.startsWith("/journal/") ||
            path.startsWith("/certificate/"))
        ? "/people.html"
        : path);
  // Switched off, the app takes its copies away and lets go of every page.
  if (path === "/sw.js" && features["app-install"] === false) {
    res.writeHead(200, {
      "Content-Type": mime[".js"],
      "Cache-Control": "no-cache",
    });
    return res.end(APP_REMOVER);
  }
  const file = resolve(root, "." + mappedPath);
  const rel = relative(root, file).toLowerCase();
  if (!features.status && rel === "status.html")
    return missing({ error: "Project status is switched off." });
  if (!features.library && rel === "library.html")
    return missing({ error: "Library is switched off." });
  if (!file.startsWith(root + sep) || !mime[extname(file)]) return missing();
  let data, tag;
  try {
    const { mtimeMs, size } = await stat(file);
    tag = `${size.toString(36)}-${Math.round(mtimeMs).toString(36)}`;
    data = await readFile(file);
  } catch {
    return missing();
  }
  if (extname(file) === ".html" && features["share-tags"] !== false) {
    data = Buffer.from(
      await shareTags(
        data.toString("utf8"),
        // A visit's own address leads to the home page.
        cluster ? visitPath(cluster) : req.url,
        share ?? {},
        resolve(root, "share"),
      ),
    );
    // The words come from records, so the file's own time says too little.
    tag = createHash("sha256").update(data).digest("base64url").slice(0, 22);
  }
  await sendPacked(req, res, {
    headers: {
      "Content-Type": mime[extname(file)],
      "Cache-Control": path.startsWith("/assets/")
        ? "public, max-age=31536000, immutable"
        : "no-cache",
    },
    body: data,
    key: file,
    tag,
    // Pictures and models are packed already.
    pack: PACKED_TYPES.has(extname(file)),
  });
}
