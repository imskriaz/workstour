// Shared fast mtimeMs-cached markdown docs index & jailed read/write helpers
// for the Works Tour MCP server. All paths stay strictly inside docs/.
import { mkdir, readdir, readFile, stat, writeFile } from "node:fs/promises";
import { dirname, relative, resolve, sep } from "node:path";

export const DOCS_ROOT = resolve("docs");

const docCache = new Map();

export function humanizeDocSlug(slug) {
  const leaf =
    String(slug || "")
      .split("/")
      .pop() || "Document";
  const spaced = leaf.replace(/[-_]+/g, " ").trim();
  return spaced ? spaced.charAt(0).toUpperCase() + spaced.slice(1) : "Document";
}

export function resolveSafeDoc(rawPath) {
  const clean = String(rawPath ?? "")
    .replace(/\\/g, "/")
    .replace(/^\/+/, "")
    .replace(/^docs\//i, "")
    .replace(/#.*$/, "")
    .replace(/\.md$/i, "")
    .trim();
  if (
    !clean ||
    clean.includes("..") ||
    clean.includes("\0") ||
    clean.split("/").some((p) => !p || p.startsWith(".")) ||
    !/^[a-z0-9/_-]+$/i.test(clean)
  )
    return null;
  const target = resolve(DOCS_ROOT, `${clean}.md`);
  if (!target.startsWith(DOCS_ROOT + sep)) return null;
  return { slug: clean, target };
}

function extractHeadings(lines) {
  const out = [];
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(/^(#{1,4})\s+(.+?)\s*$/);
    if (m) out.push({ level: m[1].length, text: m[2].trim(), line: i + 1 });
  }
  return out;
}

export async function readIndexedDoc(fullPath, slug) {
  const st = await stat(fullPath);
  const cached = docCache.get(fullPath);
  if (cached && cached.mtimeMs === st.mtimeMs) return cached;
  const content = await readFile(fullPath, "utf8");
  const lines = content.split(/\r?\n/);
  const headings = extractHeadings(lines);
  const title =
    headings.find((h) => h.level === 1)?.text || humanizeDocSlug(slug);
  const folder = slug.includes("/")
    ? slug.split("/").slice(0, -1).join(" / ")
    : "General";
  const entry = {
    mtimeMs: st.mtimeMs,
    updatedAt: st.mtime.toISOString(),
    slug,
    title,
    folder,
    totalLines: lines.length,
    headings,
    lines,
    lowerLines: lines.map((l) => l.toLowerCase()),
    lowerTitle: title.toLowerCase(),
    lowerSlug: slug.toLowerCase(),
    lowerFolder: folder.toLowerCase(),
    lowerHeadings: headings.map((h) => h.text.toLowerCase()).join(" \n "),
    lowerBody: content.toLowerCase(),
    content,
  };
  docCache.set(fullPath, entry);
  return entry;
}

export async function listIndexedDocs(dir = DOCS_ROOT) {
  const out = [];
  const entries = await readdir(dir, { withFileTypes: true }).catch(() => []);
  for (const ent of entries) {
    if (ent.name.startsWith(".")) continue;
    const full = resolve(dir, ent.name);
    if (!full.startsWith(DOCS_ROOT + sep)) continue;
    if (ent.isDirectory()) {
      out.push(...(await listIndexedDocs(full)));
    } else if (ent.isFile() && ent.name.toLowerCase().endsWith(".md")) {
      const rel = relative(DOCS_ROOT, full)
        .replace(/\\/g, "/")
        .replace(/\.md$/i, "");
      try {
        out.push(await readIndexedDoc(full, rel));
      } catch {
        // Skip unreadable or raced files.
      }
    }
  }
  return out.sort(
    (a, b) =>
      a.folder.localeCompare(b.folder) || a.title.localeCompare(b.title),
  );
}

function compactSnippet(line, term) {
  const clean = String(line || "")
    .replace(/\s+/g, " ")
    .trim();
  if (clean.length <= 160) return clean;
  const idx = clean.toLowerCase().indexOf(term);
  if (idx < 0) return clean.slice(0, 157) + "…";
  const start = Math.max(0, idx - 50);
  const end = Math.min(clean.length, start + 156);
  return (
    (start > 0 ? "…" : "") +
    clean.slice(start, end) +
    (end < clean.length ? "…" : "")
  );
}

export function searchIndexedDocs(
  allDocs,
  { q = "", folder = "", limit = 25, snippets = true } = {},
) {
  const qRaw = String(q || "").trim();
  const qLower = qRaw.toLowerCase();
  const terms = qLower.split(/\s+/).filter(Boolean).slice(0, 8);
  const folderRaw = String(folder || "")
    .trim()
    .replace(/^\/+|\/+$/g, "")
    .toLowerCase();
  const max = Math.min(200, Math.max(1, Number(limit) || 25));
  const results = [];

  for (const d of allDocs) {
    if (folderRaw) {
      const norm = d.lowerFolder.replace(/\s*\/\s*/g, "/");
      if (!d.lowerSlug.startsWith(`${folderRaw}/`) && norm !== folderRaw)
        continue;
    }
    if (!terms.length) {
      results.push({
        score: 0,
        item: {
          slug: d.slug,
          title: d.title,
          folder: d.folder,
          lines: d.totalLines,
          url: `/doc/${d.slug}`,
        },
      });
      continue;
    }
    const hay = `${d.lowerTitle} ${d.lowerSlug} ${d.lowerFolder} ${d.lowerBody}`;
    if (!terms.every((t) => hay.includes(t))) continue;

    let score = 0;
    if (d.lowerTitle.includes(qLower)) score += 100;
    else if (terms.every((t) => d.lowerTitle.includes(t))) score += 60;
    if (terms.some((t) => d.lowerHeadings.includes(t))) score += 25;
    if (d.lowerBody.includes(qLower)) score += 20;

    const matches = [];
    let matchCount = 0;
    for (let i = 0; i < d.lowerLines.length; i++) {
      const ll = d.lowerLines[i];
      if (!ll) continue;
      const hits = terms.filter((t) => ll.includes(t)).length;
      if (!hits) continue;
      matchCount += hits;
      if (snippets && matches.length < 2) {
        matches.push({
          line: i + 1,
          text: compactSnippet(d.lines[i], terms[0]),
        });
      }
    }
    score += Math.min(matchCount, 30);
    results.push({
      score,
      item: {
        slug: d.slug,
        title: d.title,
        folder: d.folder,
        lines: d.totalLines,
        url: `/doc/${d.slug}`,
        matchCount,
        ...(snippets ? { matches } : {}),
      },
    });
  }
  if (terms.length)
    results.sort(
      (a, b) => b.score - a.score || a.item.title.localeCompare(b.item.title),
    );
  const sliced = results.slice(0, max).map((r) => r.item);
  return {
    total: allDocs.length,
    matched: results.length,
    returned: sliced.length,
    ...(qRaw ? { query: qRaw } : {}),
    ...(folderRaw ? { folder: folderRaw } : {}),
    docs: sliced,
  };
}

export async function writeSafeDoc(rawPath, content, mode = "write") {
  const safe = resolveSafeDoc(rawPath);
  if (!safe) throw new Error("Invalid document path inside docs/.");
  const text = String(content ?? "");
  if (text.length > 200000)
    throw new Error("Document content exceeds 200,000 character limit.");
  await mkdir(dirname(safe.target), { recursive: true });
  let next = text;
  if (mode === "append") {
    const prev = await readFile(safe.target, "utf8").catch(() => "");
    next = prev ? `${prev.replace(/\s*$/, "")}\n\n${text}` : text;
  }
  await writeFile(safe.target, next, "utf8");
  docCache.delete(safe.target);
  const indexed = await readIndexedDoc(safe.target, safe.slug);
  return {
    slug: indexed.slug,
    title: indexed.title,
    folder: indexed.folder,
    totalLines: indexed.totalLines,
    mode,
    url: `/doc/${indexed.slug}`,
  };
}
