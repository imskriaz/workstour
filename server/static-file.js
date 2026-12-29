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
  const mappedPath =
    pages[path] ??
    (path.startsWith("/library/") &&
    !/\.(js|css|svg|png|jpg|ico|glb|lod|html)$/i.test(path)
      ? "/library.html"
      : path);
  const file = resolve(root, "." + mappedPath);
  const rel = relative(root, file).toLowerCase();
  if (!features.status && rel === "status.html")
    return json(404, { error: "Project status is switched off." });
  if (!features.library && rel === "library.html")
    return json(404, { error: "Object library is switched off." });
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
