// Dynamic SEO & AI SEO routes (/sitemap.xml, /robots.txt, /llms.txt,
// /llms-full.txt) backed directly by the cached Library index so search
// engines and LLM crawlers always see every live cluster, campus, building,
// floor, process and object.
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

const ORIGIN = "https://workstour.com";
const xmlEsc = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

function urlTag(path, priority = "0.6", changefreq = "weekly", lastmod = "") {
  const mod = lastmod ? `<lastmod>${xmlEsc(lastmod)}</lastmod>` : "";
  return `<url><loc>${xmlEsc(ORIGIN + path)}</loc>${mod}<changefreq>${changefreq}</changefreq><priority>${priority}</priority></url>`;
}

export function mountSeoRoutes(router, { getLibrary }) {
  router.get("/sitemap.xml", async () => {
    const today = new Date().toISOString().slice(0, 10);
    const urls = [
      urlTag("/", "1.0", "daily", today),
      urlTag("/library", "0.9", "daily", today),
      urlTag("/library/cluster/textile-garment", "0.9", "weekly", today),
    ];
    try {
      const lib = await getLibrary();
      for (const c of lib.clusters)
        urls.push(
          urlTag(
            `/library/campus/${encodeURIComponent(c.slug)}`,
            "0.8",
            "weekly",
            today,
          ),
        );
      for (const b of lib.buildingByCode.values())
        urls.push(
          urlTag(
            `/library/building/${encodeURIComponent(b.key)}`,
            "0.7",
            "weekly",
            today,
          ),
        );
      for (const f of lib.floorByCode.values())
        urls.push(
          urlTag(
            `/library/floor/${encodeURIComponent(f.code)}`,
            "0.7",
            "weekly",
            today,
          ),
        );
      for (const p of lib.processes)
        urls.push(
          urlTag(
            `/library/process/${encodeURIComponent(p.id)}`,
            "0.6",
            "weekly",
            today,
          ),
        );
      for (const m of lib.curriculumModules ?? [])
        urls.push(
          urlTag(
            `/library/curriculum/${encodeURIComponent(m.id)}`,
            "0.7",
            "monthly",
            today,
          ),
        );
      for (const lesson of lib.lessons ?? [])
        urls.push(
          urlTag(
            `/library/lesson/${encodeURIComponent(lesson.id)}`,
            "0.6",
            "monthly",
            today,
          ),
        );
      for (const f of lib.formulaRegistry ?? [])
        urls.push(
          urlTag(
            `/library/formula/${encodeURIComponent(f.id)}`,
            "0.6",
            "monthly",
            today,
          ),
        );
      for (const id of lib.objectById.keys())
        urls.push(
          urlTag(
            `/library/object/${encodeURIComponent(id)}`,
            "0.5",
            "monthly",
            today,
          ),
        );
    } catch {
      // Keep core sitemap entries reachable even if library is switched off.
    }
    const xml =
      '<?xml version="1.0" encoding="UTF-8"?>\n' +
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
      urls.join("\n") +
      "\n</urlset>\n";
    return {
      status: 200,
      bytes: Buffer.from(xml, "utf8"),
      type: "application/xml; charset=utf-8",
    };
  });

  for (const file of ["robots.txt", "llms.txt", "llms-full.txt"]) {
    router.get(`/${file}`, async () => {
      const text = await readFile(resolve("public", file), "utf8");
      return {
        status: 200,
        bytes: Buffer.from(text, "utf8"),
        type: "text/plain; charset=utf-8",
      };
    });
  }
}
