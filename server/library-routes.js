// Public Object Library HTTP routes (/api/library/*).
// Payload builders live in library-item.js; search in library-search.js;
// cache helpers in library-cache.js.
import { lessonSummary } from "../core/academy.js";
import {
  CURRICULUM,
  FOLDERS,
  LEARNING_LOOP,
  PILLARS,
  formulas,
  tags,
} from "../core/curriculum-directory.js";
import { randomUUID } from "node:crypto";
import { readdir, readFile, stat } from "node:fs/promises";
import { relative, resolve, sep } from "node:path";
import { freeFloorsOf } from "./config.js";
import { fail } from "./router.js";
import { SECTOR_CLUSTER } from "./library-cache.js";
import { buildLibraryItemPayload } from "./library-item.js";
import { searchLibraryEntries } from "./library-search.js";
import { MASTER_LMS_DIRECTORY } from "../core/lms-master-directory.js";
import { TEXTILE_TOOLS } from "../core/textile-tools.js";
import { TEXTILE_CALCULATORS } from "../core/textileschool-calculators.js";
import { withProductModels } from "../core/product-models.js";
import { emitMcpEvent } from "./mcp-hooks.js";

const productIndexCache = new WeakMap();
function buildProductIndex(lib) {
  let cached = productIndexCache.get(lib);
  if (cached) return cached;
  const byId = new Map();
  const seenTitles = new Map();
  for (const e of lib.objectById.values()) {
    const titleKey = `${e.object.category}::${e.object.title}`;
    let variants = seenTitles.get(titleKey);
    if (!variants) {
      variants = withProductModels(e.object).variants ?? [];
      seenTitles.set(titleKey, variants);
    }
    for (const v of variants) {
      if (!v?.id) continue;
      let rec = byId.get(v.id);
      if (!rec) {
        rec = {
          product: {
            id: v.id,
            name: v.name,
            source: v.source || "",
            url: v.url || "",
            note: v.note || "",
            match: v.match || "alternative",
            level: v.level || "reference",
            has3d: Boolean(v.renderKind),
            subjectTitle: e.object.title,
            category: e.object.category,
          },
          siblingIds: new Set(
            variants.map((s) => s.id).filter((x) => x && x !== v.id),
          ),
          linkedObjects: [],
        };
        byId.set(v.id, rec);
      }
      if (rec.linkedObjects.length < 40) {
        rec.linkedObjects.push({
          id: e.object.id,
          title: e.object.title,
          code: e.object.objectCode || e.floorCode || e.clusterCode || "",
          location: [e.clusterCode, e.floorCode].filter(Boolean).join(" · "),
        });
      }
    }
  }
  cached = byId;
  productIndexCache.set(lib, cached);
  return cached;
}

const ALLOWED_TYPES = new Set([
  "cluster",
  "campus",
  "building",
  "floor",
  "object",
  "process",
  "lesson",
  "curriculum",
  "formula",
  "doc",
]);
const ALLOWED_ATTACH_RE =
  /^data:(image\/(png|jpe?g|webp|gif)|application\/pdf|text\/(plain|csv)|application\/msword|application\/vnd\.openxmlformats-officedocument\.(wordprocessingml\.document|spreadsheetml\.sheet)|application\/(x-)?zip(-compressed)?);base64,[A-Za-z0-9+/=]+$/;
const WIKI_KINDS = new Set([
  "discussion",
  "suggestion",
  "edit",
  "feedback",
  "media",
]);

function postsFor(wiki, entityType, entityId, session, canMod) {
  return wiki
    .all()
    .filter((p) => p.entityType === entityType && p.entityId === entityId)
    .filter(
      (p) =>
        canMod ||
        p.status === "approved" ||
        (session && p.author === session.username),
    )
    .sort((a, b) => b.at.localeCompare(a.at))
    .map((p) => {
      const raw =
        p.proposedChanges && typeof p.proposedChanges === "object"
          ? p.proposedChanges
          : null;
      const replyTo = typeof raw?._replyTo === "string" ? raw._replyTo : null;
      const pub = raw
        ? Object.fromEntries(
            Object.entries(raw).filter(([k]) => !k.startsWith("_")),
          )
        : null;
      return {
        id: p.id,
        kind: p.kind,
        author: p.author,
        title: p.title,
        body: p.body,
        mediaData: p.mediaData,
        mediaCaption: p.mediaCaption,
        proposedChanges: pub && Object.keys(pub).length ? pub : null,
        replyTo,
        status: p.status,
        moderatorNote: p.moderatorNote,
        at: p.at,
      };
    });
}

export function mountLibraryRoutes(
  router,
  {
    getLibrary,
    wiki,
    settings,
    settingsTable,
    platform,
    admin,
    cleanText,
    cleanUpload,
  },
) {
  async function countMarkdownDocs(dir = DOCS_ROOT) {
    let total = 0;
    const entries = await readdir(dir, { withFileTypes: true }).catch(() => []);
    for (const ent of entries) {
      if (ent.name.startsWith(".")) continue;
      const full = resolve(dir, ent.name);
      if (!full.startsWith(DOCS_ROOT + sep)) continue;
      if (ent.isDirectory()) total += await countMarkdownDocs(full);
      else if (ent.isFile() && ent.name.toLowerCase().endsWith(".md")) total++;
    }
    return total;
  }

  router.get("/api/library/index", async () => {
    const lib = await getLibrary();
    const docsCount = await countMarkdownDocs();
    return {
      json: {
        revision: lib.revision,
        totals: {
          ...lib.totals,
          products: buildProductIndex(lib).size,
          docs: docsCount,
        },
        sectorClusters: [
          {
            ...SECTOR_CLUSTER,
            campusCount: lib.clusters.length,
            buildingCount: lib.totals.buildings,
            floorCount: lib.totals.floors,
            objectCount: lib.totals.objects,
          },
        ],
        clusters: lib.clusters,
        commons: lib.commons,
        processes: lib.processSummaries,
        academy: lib.lessons.map((lesson, index) =>
          lessonSummary(lesson, index, lib.formulaRegistry),
        ),
        formulas: lib.formulaRegistry,
        tools: TEXTILE_TOOLS,
        calculatorCatalog: TEXTILE_CALCULATORS,
        curriculum: lib.curriculumModules ?? CURRICULUM,
        curriculumMeta: {
          folders: FOLDERS,
          formulas: lib.formulaRegistry ?? formulas,
          tags,
          pillars: PILLARS,
          learningLoop: LEARNING_LOOP,
          masterDirectory: lib.masterDirectory ?? MASTER_LMS_DIRECTORY,
        },
      },
    };
  });

  router.get("/api/library/search", async ({ req }) => {
    const lib = await getLibrary();
    const url = new URL(req.url, "http://localhost");
    return { json: searchLibraryEntries(lib, url) };
  });

  router.get("/api/library/products", async () => {
    const lib = await getLibrary();
    const index = buildProductIndex(lib);
    const products = [...index.values()]
      .map((r) => ({ ...r.product, linkedCount: r.linkedObjects.length }))
      .sort((a, b) => a.name.localeCompare(b.name));
    return { json: { products, total: products.length } };
  });

  const DOCS_ROOT = resolve("docs");
  const docFileCache = new Map();

  function humanizeDocSlug(slug) {
    const leaf = slug.split("/").pop() || slug;
    const spaced = leaf.replace(/[-_]+/g, " ").trim();
    return spaced.charAt(0).toUpperCase() + spaced.slice(1);
  }

  function extractHeadings(lines) {
    const out = [];
    for (let i = 0; i < lines.length; i++) {
      const m = lines[i].match(/^(#{1,4})\s+(.+?)\s*$/);
      if (m) out.push({ level: m[1].length, text: m[2].trim(), line: i + 1 });
    }
    return out;
  }

  async function readIndexedDoc(fullPath, slug) {
    const st = await stat(fullPath);
    const cached = docFileCache.get(fullPath);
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
    docFileCache.set(fullPath, entry);
    return entry;
  }

  async function listMarkdownDocs(dir = DOCS_ROOT) {
    const out = [];
    const entries = await readdir(dir, { withFileTypes: true }).catch(() => []);
    for (const ent of entries) {
      if (ent.name.startsWith(".")) continue;
      const full = resolve(dir, ent.name);
      if (!full.startsWith(DOCS_ROOT + sep)) continue;
      if (ent.isDirectory()) {
        out.push(...(await listMarkdownDocs(full)));
      } else if (ent.isFile() && ent.name.toLowerCase().endsWith(".md")) {
        const rel = relative(DOCS_ROOT, full)
          .replace(/\\/g, "/")
          .replace(/\.md$/i, "");
        try {
          out.push(await readIndexedDoc(full, rel));
        } catch {
          // Ignore unreadable/raced files.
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

  function searchDocs(allDocs, url) {
    const qRaw = String(url.searchParams.get("q") || "").trim();
    const qLower = qRaw.toLowerCase();
    const terms = qLower.split(/\s+/).filter(Boolean).slice(0, 8);
    const folderRaw = String(url.searchParams.get("folder") || "")
      .trim()
      .replace(/^\/+|\/+$/g, "")
      .toLowerCase();
    const limit = Math.min(
      200,
      Math.max(
        1,
        Number.parseInt(url.searchParams.get("limit") || "100", 10) || 100,
      ),
    );
    const wantSnippets =
      url.searchParams.get("snippets") === "0"
        ? false
        : url.searchParams.get("snippets") === "1" || terms.length > 0;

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
            apiUrl: `/api/library/doc?path=${encodeURIComponent(d.slug)}`,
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
        if (wantSnippets && matches.length < 2) {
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
          apiUrl: `/api/library/doc?path=${encodeURIComponent(d.slug)}`,
          matchCount,
          ...(wantSnippets ? { matches } : {}),
        },
      });
    }
    if (terms.length)
      results.sort(
        (a, b) => b.score - a.score || a.item.title.localeCompare(b.item.title),
      );
    const sliced = results.slice(0, limit).map((r) => r.item);
    return {
      total: allDocs.length,
      matched: results.length,
      returned: sliced.length,
      ...(qRaw ? { query: qRaw } : {}),
      ...(folderRaw ? { folder: folderRaw } : {}),
      docs: sliced,
    };
  }

  function resolveSafeDoc(rawPath) {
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

  router.get("/api/library/docs", async ({ req }) => {
    const url = new URL(req.url, "http://localhost");
    const docs = await listMarkdownDocs();
    return { json: searchDocs(docs, url) };
  });

  router.get("/api/library/doc", async ({ req, session }) => {
    const url = new URL(req.url, "http://localhost");
    const safe = resolveSafeDoc(url.searchParams.get("path"));
    if (!safe) throw fail(400, "Invalid document path.");
    let indexed;
    try {
      indexed = await readIndexedDoc(safe.target, safe.slug);
    } catch {
      throw fail(404, "Document not found.");
    }
    const isAdmin = Boolean(admin?.of?.(req));
    const canMod = Boolean(isAdmin || session?.canModerate);
    const attachments = postsFor(wiki, "doc", safe.slug, session, canMod);
    if (url.searchParams.get("headings") === "1") {
      return {
        json: {
          slug: indexed.slug,
          title: indexed.title,
          folder: indexed.folder,
          totalLines: indexed.totalLines,
          headings: indexed.headings,
          updatedAt: indexed.updatedAt,
          attachmentsCount: attachments.length,
        },
      };
    }
    const lineRange = url.searchParams.get("lines") || "";
    const rm = lineRange.match(/^(\d+)(?:-(\d+))?$/);
    if (rm) {
      const startLine = Math.max(1, Number.parseInt(rm[1], 10));
      const endLine = Math.min(
        indexed.totalLines,
        Math.max(startLine, Number.parseInt(rm[2] || rm[1], 10)),
      );
      return {
        json: {
          slug: indexed.slug,
          title: indexed.title,
          folder: indexed.folder,
          totalLines: indexed.totalLines,
          startLine,
          endLine,
          markdown: indexed.lines.slice(startLine - 1, endLine).join("\n"),
          updatedAt: indexed.updatedAt,
        },
      };
    }
    return {
      json: {
        slug: indexed.slug,
        title: indexed.title,
        folder: indexed.folder,
        totalLines: indexed.totalLines,
        headings: indexed.headings,
        markdown: indexed.content,
        updatedAt: indexed.updatedAt,
        attachments,
      },
    };
  });

  router.get("/api/library/product/:id", async ({ params }) => {
    const pid = decodeURIComponent(params.id);
    const lib = await getLibrary();
    const index = buildProductIndex(lib);
    const rec = index.get(pid);
    if (!rec) throw fail(404, "Product or model not found.");
    const siblings = [...rec.siblingIds]
      .map((sid) => index.get(sid)?.product)
      .filter(Boolean);
    return {
      json: {
        product: rec.product,
        siblings,
        linkedObjects: rec.linkedObjects,
        totalLinked: rec.linkedObjects.length,
      },
    };
  });

  router.get("/api/library/discussions", async ({ req, session }) => {
    const url = new URL(req.url, "http://localhost");
    const campusParam = String(url.searchParams.get("campus") || "").trim();
    const floorParam = String(url.searchParams.get("floor") || "").trim();
    const scopeParam = String(url.searchParams.get("scope") || "").trim();
    const scope =
      scopeParam === "all" || (!campusParam && !floorParam) ? "all" : "campus";
    const ql = String(url.searchParams.get("q") || "")
      .trim()
      .toLowerCase();
    const limit = Math.min(
      200,
      Math.max(
        1,
        Number.parseInt(url.searchParams.get("limit") || "100", 10) || 100,
      ),
    );
    const lib = await getLibrary();
    const isAdmin = Boolean(admin?.of?.(req));
    const canMod = Boolean(isAdmin || session?.canModerate);

    const resolveMeta = (p) => {
      const et = p.entityType === "campus" ? "cluster" : p.entityType;
      const eid = String(p.entityId || "");
      let campusSlug = "";
      let floorCode = "";
      let label = eid;
      let href = `/library/${et === "cluster" ? "campus" : et}/${encodeURIComponent(eid)}`;
      if (et === "cluster") {
        const c = lib.clusterBySlug.get(eid);
        if (c) {
          campusSlug = c.slug;
          label = `${c.code} · ${c.title}`;
        }
      } else if (et === "building") {
        const b =
          lib.buildingByCode.get(eid) ??
          [...lib.buildingByCode.values()].find((x) => x.code === eid);
        if (b) {
          campusSlug = b.clusterSlug;
          label = `${b.clusterCode} · ${b.code} ${b.name}`;
        }
      } else if (et === "floor") {
        const f = lib.floorByCode.get(eid) ?? lib.floorById.get(Number(eid));
        if (f) {
          campusSlug = f.clusterSlug;
          floorCode = f.code;
          label = `${f.code} · ${f.title}`;
        }
      } else if (et === "object") {
        const o = lib.objectById.get(eid);
        if (o) {
          campusSlug = o.clusterSlug || "";
          floorCode = o.floorCode || "";
          label = `${o.floorCode ? `${o.floorCode} · ` : ""}${o.object.title}`;
        }
      } else if (et === "doc") {
        href = `/doc/${eid}`;
        label = `Doc · ${eid}`;
      } else if (et === "process") {
        label = `Process · ${eid}`;
      } else if (et === "lesson") {
        label = `Lesson · ${eid}`;
      } else if (et === "formula") {
        label = `Formula · ${eid}`;
      } else if (et === "curriculum") {
        label = `Curriculum · ${eid}`;
      }
      return { campusSlug, floorCode, label, href, normType: et };
    };

    const visible = wiki
      .all()
      .filter(
        (p) =>
          canMod ||
          p.status === "approved" ||
          (session && p.author === session.username),
      )
      .map((p) => {
        const meta = resolveMeta(p);
        const raw =
          p.proposedChanges && typeof p.proposedChanges === "object"
            ? p.proposedChanges
            : null;
        const replyTo = typeof raw?._replyTo === "string" ? raw._replyTo : null;
        const pub = raw
          ? Object.fromEntries(
              Object.entries(raw).filter(([k]) => !k.startsWith("_")),
            )
          : null;
        const row = settingsTable?.get?.(`SOC_ENG:WIKI-${p.id}`);
        let reactions = {};
        if (row?.value) {
          try {
            reactions = JSON.parse(row.value)?.reactions ?? {};
          } catch {
            reactions = {};
          }
        }
        return {
          id: p.id,
          entityType: meta.normType,
          entityId: p.entityId,
          campusSlug: meta.campusSlug,
          floorCode: meta.floorCode,
          label: meta.label,
          href: meta.href,
          kind: p.kind,
          author: p.author,
          title: p.title,
          body: p.body,
          mediaCaption: p.mediaCaption || "",
          hasMedia: Boolean(p.mediaData),
          isImage: Boolean(p.mediaData?.startsWith?.("data:image/")),
          proposedChanges: pub && Object.keys(pub).length ? pub : null,
          replyTo,
          status: p.status,
          moderatorNote: p.moderatorNote || "",
          reactions,
          at: p.at,
        };
      })
      .sort((a, b) => String(b.at ?? "").localeCompare(String(a.at ?? "")));

    const campusMatches = campusParam
      ? visible.filter((p) => p.campusSlug === campusParam)
      : [];
    const scoped =
      scope === "all"
        ? visible
        : floorParam
          ? visible.filter((p) => p.floorCode === floorParam)
          : campusMatches;
    const filtered = ql
      ? scoped.filter((p) =>
          `${p.title} ${p.body} ${p.author} ${p.label} ${p.entityId}`
            .toLowerCase()
            .includes(ql),
        )
      : scoped;

    return {
      json: {
        scope,
        campus: campusParam || null,
        total: visible.length,
        campusTotal: campusMatches.length,
        returned: Math.min(limit, filtered.length),
        items: filtered.slice(0, limit),
      },
    };
  });

  router.get(
    "/api/library/item/:type/:id",
    async ({ req, params, session }) => {
      const type = params.type;
      const id = decodeURIComponent(params.id);
      if (!ALLOWED_TYPES.has(type))
        throw fail(404, "Unknown library entry type.");
      const lib = await getLibrary();
      const isAdmin = Boolean(admin?.of?.(req));
      const canMod = Boolean(isAdmin || session?.canModerate);
      const freeFloors = freeFloorsOf(settings.access());
      const public3d = Boolean(platform?.get?.().public3dEnabled);
      const posts = postsFor(
        wiki,
        type === "campus" ? "cluster" : type,
        id,
        session,
        canMod,
      ).map((p) => {
        const row = settingsTable?.get?.(`SOC_ENG:WIKI-${p.id}`);
        let reactions = {};
        if (row?.value) {
          try {
            reactions = JSON.parse(row.value)?.reactions ?? {};
          } catch {
            reactions = {};
          }
        }
        return { ...p, reactions };
      });
      return {
        json: buildLibraryItemPayload({
          type,
          id,
          lib,
          posts,
          session,
          freeFloors,
          isAdmin,
          public3d,
        }),
      };
    },
  );

  router.post(
    "/api/library/item/:type/:id/post",
    async ({ req, params, session, body }) => {
      const lib = await getLibrary();
      const type = params.type;
      const id = decodeURIComponent(params.id);
      if (!ALLOWED_TYPES.has(type))
        throw fail(404, "Unknown library entry type.");
      if (type === "lesson" && !lib.academyById.has(id))
        throw fail(404, "Lesson not found.");
      if (type === "curriculum" && !lib.curriculumById.has(id))
        throw fail(404, "Curriculum module not found.");
      if (type === "formula" && !lib.formulaById.has(id))
        throw fail(404, "Formula not found.");
      if (type === "doc" && !resolveSafeDoc(id))
        throw fail(404, "Document not found.");
      const kind = WIKI_KINDS.has(body.kind) ? body.kind : "discussion";
      const isAdmin = Boolean(admin?.of?.(req));
      const canMod = Boolean(isAdmin || session?.canModerate);
      if (kind !== "feedback" && !session && !isAdmin)
        throw fail(401, "Sign in to contribute to the library.");
      const text = cleanText(body.body, 3000);
      if (text.length < 3)
        throw fail(400, "Please enter at least 3 characters.");
      const mediaData = cleanUpload(
        body.mediaData,
        "Attachment",
        ALLOWED_ATTACH_RE,
      );
      if (kind === "media" && !mediaData)
        throw fail(400, "Please attach a file to upload.");
      const baseChanges =
        kind === "edit" &&
        body.proposedChanges &&
        typeof body.proposedChanges === "object" &&
        !Array.isArray(body.proposedChanges)
          ? Object.fromEntries(
              Object.entries(body.proposedChanges)
                .filter(([k]) => !String(k).startsWith("_"))
                .slice(0, 8)
                .map(([k, v]) => [
                  String(k).slice(0, 32),
                  String(v ?? "").slice(
                    0,
                    k === "materialArticle" ? 16000 : 500,
                  ),
                ]),
            )
          : {};
      const replyTo = cleanText(body.replyTo, 32);
      if (replyTo && /^WK-[A-Z0-9]+$/i.test(replyTo))
        baseChanges._replyTo = replyTo;
      if (type === "doc" && body.refUrl) {
        const refUrl = cleanText(body.refUrl, 500);
        if (/^https?:\/\/\S+$/i.test(refUrl)) baseChanges.refUrl = refUrl;
      }
      let authorName = "";
      if (!session && !isAdmin) {
        authorName = cleanText(body.authorName, 60);
        const authorEmail = cleanText(body.authorEmail, 160);
        if (authorName.length < 2)
          throw fail(400, "Please enter your name before posting.");
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(authorEmail))
          throw fail(400, "Please enter a valid email address before posting.");
        baseChanges._email = authorEmail;
      }
      const status =
        canMod || kind === "discussion" || kind === "feedback"
          ? "approved"
          : "pending";
      const post = {
        id: "WK-" + randomUUID().slice(0, 8).toUpperCase(),
        entityType: type === "campus" ? "cluster" : type,
        entityId: id,
        kind,
        author:
          session?.username ?? (isAdmin ? "admin" : authorName || "Visitor"),
        title: cleanText(body.title, 120),
        body: text,
        mediaData,
        mediaCaption: cleanText(body.mediaCaption, 160),
        proposedChanges: Object.keys(baseChanges).length ? baseChanges : null,
        status,
        moderatorNote: "",
        at: new Date().toISOString(),
      };
      await wiki.put(post);
      if (settingsTable) {
        void emitMcpEvent(settingsTable, {
          type: baseChanges._replyTo ? "wiki.replied" : "wiki.created",
          actor: post.author,
          entityType: post.entityType,
          entityId: post.entityId,
          refId: post.id,
          title: post.title || `${post.kind} on ${post.entityId}`,
          summary: post.body,
          href:
            post.entityType === "doc"
              ? `/doc/${post.entityId}`
              : `/library/${post.entityType === "cluster" ? "campus" : post.entityType}/${encodeURIComponent(post.entityId)}`,
        });
      }
      return {
        status: 201,
        json: {
          ok: true,
          post,
          message:
            status === "pending"
              ? "Submitted for moderator review."
              : "Published.",
        },
      };
    },
    { maxBytes: 5_000_000 },
  );
}
