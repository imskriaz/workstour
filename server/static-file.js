// Static built-file serving helper extracted from server/http.js.
import { readFile } from "node:fs/promises";
import { extname, relative, resolve, sep } from "node:path";

export async function serveStaticFile({
  req,
  res,
  path,
  root,
  pages,
  mime,
  features,
  json,
}) {
  const isAsset = /\.(js|css|svg|png|jpg|ico|glb|lod|html)$/i.test(path);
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
  const file = resolve(root, "." + mappedPath);
  const rel = relative(root, file).toLowerCase();
  if (!features.status && rel === "status.html")
    return json(404, { error: "Project status is switched off." });
  if (!features.library && rel === "library.html")
    return json(404, { error: "Library is switched off." });
  if (!file.startsWith(root + sep) || !mime[extname(file)])
    return json(404, {});
  let data;
  try {
    data = await readFile(file);
  } catch {
    return json(404, {});
  }
  res.writeHead(200, {
    "Content-Type": mime[extname(file)],
    "Cache-Control": path.startsWith("/assets/")
      ? "public, max-age=31536000, immutable"
      : "no-cache",
  });
  res.end(req.method === "HEAD" ? undefined : data);
}
