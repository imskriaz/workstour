// The website on this computer, for the Cloudflare tunnel to reach: builds it
// and serves it at http://127.0.0.1:4175 (WEBSITE_PORT changes that). It is a
// program of its own, so the website still opens, and says the park is
// offline, while the park is stopped.
// Usage: npm run website:serve
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { readdir, readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, relative, resolve, sep } from "node:path";
import { pathToFileURL } from "node:url";
import { gzipSync } from "node:zlib";
import { buildWebsite, WEBSITE } from "./build-website.mjs";

const PORT = 4175,
  TYPES = {
    ".html": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".svg": "image/svg+xml",
    ".jpg": "image/jpeg",
    ".png": "image/png",
  },
  SHRINKS = /^text|svg/,
  ALWAYS = {
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    // Files keep their names between versions, so a browser asks each time.
    "Cache-Control": "no-cache",
    Vary: "Accept-Encoding",
  };

// Every file of the built website, by the path it is asked for. Only these
// are ever answered, so a request never reaches the disk.
async function filesIn(dir) {
  const files = new Map();
  for (const entry of await readdir(dir, {
    recursive: true,
    withFileTypes: true,
  })) {
    const type = TYPES[extname(entry.name)];
    if (!entry.isFile() || !type) continue;
    const path = resolve(entry.parentPath, entry.name),
      body = await readFile(path);
    files.set("/" + relative(dir, path).split(sep).join("/"), {
      type,
      body,
      small: SHRINKS.test(type) ? gzipSync(body) : null,
      mark: createHash("sha256").update(body).digest("hex").slice(0, 20),
    });
  }
  files.set("/", files.get("/index.html"));
  return files;
}

// `url` is the address visitors use. Its other form, with or without www, is
// sent on to it: the park lets in one exact address.
export async function websiteServer({ dir, url }) {
  const files = await filesIn(dir),
    { host, origin } = new URL(url),
    other = host.startsWith("www.") ? host.slice(4) : "www." + host;
  return createServer((req, res) => {
    const say = (status, headers = {}, body) =>
      res
        .writeHead(status, { ...ALWAYS, ...headers })
        .end(req.method === "HEAD" ? undefined : body);
    if (!["GET", "HEAD"].includes(req.method))
      return say(405, { Allow: "GET, HEAD" });
    if (req.headers.host === other && req.url.startsWith("/"))
      return say(301, { Location: origin + req.url });
    const file = files.get(req.url.split("?")[0]);
    if (!file)
      return say(
        404,
        { "Content-Type": TYPES[".html"] },
        files.get("/404.html").body,
      );
    // Cloudflare marks a copy it has shrunk as weak: W/"…".
    if (req.headers["if-none-match"]?.includes(`"${file.mark}"`))
      return say(304, { ETag: `"${file.mark}"` });
    const small =
        file.small && /\bgzip\b/.test(req.headers["accept-encoding"] ?? ""),
      body = small ? file.small : file.body;
    say(
      200,
      {
        "Content-Type": file.type,
        "Content-Length": body.length,
        ETag: `"${file.mark}"`,
        ...(small && { "Content-Encoding": "gzip" }),
      },
      body,
    );
  });
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const settings = resolve(WEBSITE, ".env");
  if (existsSync(settings)) process.loadEnvFile(settings);
  const port = Number(process.env.WEBSITE_PORT || PORT);
  if (!Number.isInteger(port) || port < 1 || port > 65535)
    throw Error("WEBSITE_PORT must be a port number, 1 to 65535");
  const dir = resolve(WEBSITE, "../website-dist"),
    used = await buildWebsite({ out: dir }),
    server = await websiteServer({ dir, url: used.WEBSITE_URL });
  server.on("error", (error) => {
    console.error(`The website cannot use port ${port}: ${error.message}`);
    process.exit(1);
  });
  // Only this computer, and the tunnel that runs on it, can reach it.
  server.listen(port, "127.0.0.1", () =>
    console.log(
      `${used.WEBSITE_URL} is served at http://127.0.0.1:${port}, with the park at ${used.WEBSITE_PARK_URL}`,
    ),
  );
}
