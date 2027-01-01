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

  function humanizeDocSlug(slug) {
    const leaf = slug.split("/").pop() || slug;
    const spaced = leaf.replace(/[-_]+/g, " ").trim();
    return spaced.charAt(0).toUpperCase() + spaced.slice(1);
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
        const folder = rel.includes("/")
          ? rel.split("/").slice(0, -1).join(" / ")
          : "General";
        const text = await readFile(full, "utf8").catch(() => "");
        const h1 = text.match(/^#\s+(.+)$/m)?.[1]?.trim();
        out.push({
          slug: rel,
          title: h1 || humanizeDocSlug(rel),
          folder,
        });
      }
    }
    return out.sort(
      (a, b) =>
        a.folder.localeCompare(b.folder) || a.title.localeCompare(b.title),
    );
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

  router.get("/api/library/docs", async () => {
    const docs = await listMarkdownDocs();
    return { json: { docs, total: docs.length } };
  });

  router.get("/api/library/doc", async ({ req }) => {
    const url = new URL(req.url, "http://localhost");
    const safe = resolveSafeDoc(url.searchParams.get("path"));
    if (!safe) throw fail(400, "Invalid document path.");
    let content;
    let st;
    try {
      [content, st] = await Promise.all([
        readFile(safe.target, "utf8"),
        stat(safe.target),
      ]);
    } catch {
      throw fail(404, "Document not found.");
    }
    const h1 = content.match(/^#\s+(.+)$/m)?.[1]?.trim();
    const folder = safe.slug.includes("/")
      ? safe.slug.split("/").slice(0, -1).join(" / ")
      : "General";
    return {
      json: {
        slug: safe.slug,
        title: h1 || humanizeDocSlug(safe.slug),
        folder,
        markdown: content,
        updatedAt: st.mtime.toISOString(),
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
