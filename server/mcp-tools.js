// Declarative Works Tour MCP tool registry covering docs, full Status board,
// Library/products/processes/teaching, wiki discussions, users/profiles,
// community feed/articles/groups/messages/comments/reactions, feedback,
// safe settings, and auto-trigger event queue + outbound webhook hooks.
// All agent actions and replies execute strictly as "system" and match the
// live HTTP/UI schemas identically. Never leaks secrets, hashes, or emails.
import { randomUUID } from "node:crypto";
import { roleKey, roleOf } from "../core/identity.js";
import { buildProductIndex } from "./library-products.js";
import { buildLibraryCache } from "./library-cache.js";
import { buildLibraryItemPayload } from "./library-item.js";
import { searchLibraryEntries } from "./library-search.js";
import { answerFeedback, createPeopleTools } from "./mcp-people.js";
import { createProjectTools } from "./mcp-project.js";
import { statusReader } from "./status.js";
import {
  listIndexedDocs,
  readIndexedDoc,
  resolveSafeDoc,
  searchIndexedDocs,
  writeSafeDoc,
} from "./mcp-docs.js";
import {
  ackMcpEvents,
  getHookStatus,
  pollMcpEvents,
  setHookConfig,
  testMcpHook,
} from "./mcp-hooks.js";

export const SYSTEM_ACTOR = "system";
const SECRET_KEY_RE =
  /api.?key|password|secret|token|private|credential|hash|salt/i;
const ALLOWED_WIKI_TYPES = new Set([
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
const REACTION_ALIAS = new Map([
  ["👍", "👍"],
  ["❤️", "❤️"],
  ["🔥", "🔥"],
  ["💡", "💡"],
  ["like", "👍"],
  ["thumbsup", "👍"],
  ["love", "❤️"],
  ["heart", "❤️"],
  ["celebrate", "🔥"],
  ["fire", "🔥"],
  ["insightful", "💡"],
  ["helpful", "💡"],
  ["idea", "💡"],
]);
const FEEDBACK_STATES = new Set(["open", "reviewed", "resolved"]);
const WIKI_STATUSES = new Set(["pending", "approved", "rejected"]);
const VISIBILITIES = new Set(["public", "members", "private"]);

const slugify = (text, fallback = "item") =>
  String(text ?? "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64) || fallback;

const normalizeWikiType = (type) => (type === "campus" ? "cluster" : type);

const safeJson = (raw, fallback = {}) => {
  try {
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

function normalizeReaction(raw) {
  const key = String(raw || "").trim();
  return REACTION_ALIAS.get(key) || REACTION_ALIAS.get(key.toLowerCase()) || "";
}

function sanitizeAccount(acc, social, settings) {
  const profile = social.getProfile(acc.username);
  return {
    username: acc.username,
    name: acc.name || acc.username,
    role: roleOf(settings.get(roleKey(acc.username))?.value ?? acc),
    package: acc.package || null,
    grants: acc.grants || [],
    addons: acc.addons || [],
    made: acc.made || null,
    removed: Boolean(acc.removed),
    freeUntil: acc.freeUntil || null,
    profile,
  };
}

const str = (d) => ({ type: "string", description: d });
const num = (d) => ({ type: "number", description: d });
const bool = (d) => ({ type: "boolean", description: d });

const isFinished = ({ status }) => status === "built" || status === "recorded";

export function createMcpTools({
  records,
  social,
  readOnly = false,
  dbMode = "memory",
}) {
  // Tasks and checks are read from disk each time, so an edit shows at once.
  // `force` starts a reader of its own and so reads the inventory again too.
  let readStatus = statusReader(),
    library = null;
  const getSnapshot = async (force = false) => {
    if (force) {
      readStatus = statusReader();
      library = null;
    }
    return readStatus();
  };
  const getLibrary = async (force = false) => {
    const snap = await getSnapshot(force);
    if (library?.revision !== snap.inventoryRevision)
      library = {
        revision: snap.inventoryRevision,
        cache: buildLibraryCache(snap),
      };
    return library.cache;
  };

  const guardWrite = () => {
    if (readOnly) throw new Error("MCP server is running in read-only mode.");
  };

  const newId = (tag) =>
    `${tag}-${Date.now().toString(36)}-${randomUUID().slice(0, 6).toUpperCase()}`;

  const engKey = (targetKey) => `SOC_ENG:${targetKey}`;
  const getEng = (targetKey) => {
    const parsed = safeJson(records.settings.get(engKey(targetKey))?.value, {});
    return {
      reactions:
        parsed?.reactions && typeof parsed.reactions === "object"
          ? parsed.reactions
          : {},
      comments: Array.isArray(parsed?.comments) ? parsed.comments : [],
      flags: Array.isArray(parsed?.flags) ? parsed.flags : [],
    };
  };
  const saveEng = (targetKey, data) =>
    records.settings.put({
      name: engKey(targetKey),
      value: JSON.stringify(data),
    });

  // Whatever a visitor flagged, on a post itself or on any other feed entry.
  const flagsOf = () => [
    ...social
      .listPosts()
      .filter((post) => post.flags?.length)
      .map(({ id, author, text, flags }) => ({ id, author, text, flags })),
    ...records.settings
      .all()
      .filter(({ name }) => name.startsWith("SOC_ENG:"))
      .map(({ name }) => {
        const id = name.slice("SOC_ENG:".length);
        return { id, flags: getEng(id).flags };
      })
      .filter(({ flags }) => flags.length),
  ];

  const makeComment = (text, parentId = "") => ({
    id: `CM-${Date.now().toString(36)}-${randomUUID().slice(0, 4).toLowerCase()}`,
    author: SYSTEM_ACTOR,
    text: String(text).trim().slice(0, 1000),
    parentId: parentId ? String(parentId).slice(0, 64) : "",
    reactions: {},
    at: new Date().toISOString(),
  });

  const defs = [
    // Meta
    {
      name: "mcp_capabilities",
      description:
        "Inspect Works Tour MCP server mode, actor ('system'), database backing, hook status and all tool groups.",
      readOnly: true,
      schema: { type: "object", properties: {} },
      run: async () => ({
        actor: SYSTEM_ACTOR,
        dbMode,
        readOnly,
        toolCount: defs.length,
        hooks: getHookStatus(records.settings),
        groups: {
          meta: ["mcp_capabilities"],
          docs: [
            "docs_search",
            "docs_headings",
            "docs_read",
            "docs_write",
            "docs_add_reference",
          ],
          status: [
            "status_overview",
            "status_tasks",
            "status_campuses",
            "status_checks",
            "status_processes",
            "status_teaching",
            "status_note",
            "status_task_save",
            "status_task_remove",
            "status_check_save",
          ],
          people: [
            "inbox",
            "activity_search",
            "activity_visitors",
            "world_messages",
            "payments_list",
            "payment_decide",
            "user_set_role",
          ],
          project: ["project_state", "audits_list", "audit_run"],
          library: [
            "library_summary",
            "library_search",
            "library_get_item",
            "products_list",
            "product_get",
          ],
          wiki: [
            "wiki_list",
            "wiki_post",
            "wiki_reply",
            "wiki_update",
            "wiki_delete",
          ],
          users: ["users_list", "user_get", "user_update_profile"],
          community: [
            "community_list",
            "community_create",
            "community_update",
            "community_delete",
            "community_interact",
            "community_reply",
            "group_manage",
          ],
          admin: [
            "feedback_list",
            "feedback_update",
            "feedback_reply",
            "settings_get",
            "settings_set",
          ],
          hooks: [
            "events_poll",
            "events_ack",
            "hook_status",
            "hook_configure",
            "hook_test",
          ],
        },
      }),
    },

    // Docs (token-saving full-text + line slicing + write + reference attachment)
    {
      name: "docs_search",
      description:
        "Fast full-text search across docs/ titles, headings, folders and body content with compact line-numbered snippets.",
      readOnly: true,
      schema: {
        type: "object",
        properties: {
          q: str("Search keywords (multi-word AND)"),
          folder: str(
            "Optional folder prefix, e.g. evidence or evidence/real-world",
          ),
          limit: num("Max results (1-200, default 20)"),
          snippets: bool(
            "Include line-numbered snippets (false saves maximum tokens)",
          ),
        },
      },
      run: async (args) => searchIndexedDocs(await listIndexedDocs(), args),
    },
    {
      name: "docs_headings",
      description:
        "Get compact markdown heading TOC with line numbers and total line count (no body).",
      readOnly: true,
      schema: {
        type: "object",
        required: ["path"],
        properties: {
          path: str("Doc slug, e.g. evidence/real-world/campus-spinning-route"),
        },
      },
      run: async ({ path }) => {
        const safe = resolveSafeDoc(path);
        if (!safe) throw new Error("Invalid doc path.");
        const d = await readIndexedDoc(safe.target, safe.slug);
        return {
          slug: d.slug,
          title: d.title,
          folder: d.folder,
          totalLines: d.totalLines,
          headings: d.headings,
          updatedAt: d.updatedAt,
        };
      },
    },
    {
      name: "docs_read",
      description:
        "Read a markdown doc or exact 1-indexed line slice (saves tokens on large files).",
      readOnly: true,
      schema: {
        type: "object",
        required: ["path"],
        properties: {
          path: str("Doc slug"),
          startLine: num("Optional 1-indexed start line"),
          endLine: num("Optional 1-indexed inclusive end line"),
        },
      },
      run: async ({ path, startLine, endLine }) => {
        const safe = resolveSafeDoc(path);
        if (!safe) throw new Error("Invalid doc path.");
        const d = await readIndexedDoc(safe.target, safe.slug);
        const s = Math.max(1, Number(startLine) || 1);
        const e = Math.min(d.totalLines, Number(endLine) || d.totalLines);
        return {
          slug: d.slug,
          title: d.title,
          folder: d.folder,
          totalLines: d.totalLines,
          startLine: s,
          endLine: e,
          markdown: d.lines.slice(s - 1, e).join("\n"),
          updatedAt: d.updatedAt,
        };
      },
    },
    {
      name: "docs_write",
      description:
        "Create, overwrite or append a markdown document strictly inside docs/.",
      schema: {
        type: "object",
        required: ["path", "content"],
        properties: {
          path: str("Doc slug inside docs/ (no .. or .md required)"),
          content: str("Markdown content"),
          mode: { type: "string", enum: ["write", "append"] },
        },
      },
      run: async ({ path, content, mode = "write" }) => {
        guardWrite();
        return writeSafeDoc(
          path,
          content,
          mode === "append" ? "append" : "write",
        );
      },
    },
    {
      name: "docs_add_reference",
      description:
        "Attach a reference note, URL link or base64 file to a doc (always shown as 'system').",
      schema: {
        type: "object",
        required: ["path", "title", "body"],
        properties: {
          path: str("Doc slug"),
          title: str("Reference title"),
          body: str("Citation summary or note"),
          refUrl: str("Optional https:// reference link"),
          mediaData: str("Optional data: URI attachment"),
          mediaCaption: str("Optional filename/caption"),
        },
      },
      run: async ({ path, title, body, refUrl, mediaData, mediaCaption }) => {
        guardWrite();
        const safe = resolveSafeDoc(path);
        if (!safe) throw new Error("Invalid doc path.");
        const entry = {
          id: newId("WK"),
          entityType: "doc",
          entityId: safe.slug,
          kind: mediaData ? "media" : "discussion",
          author: SYSTEM_ACTOR,
          title: String(title).trim().slice(0, 120),
          body: String(body).trim().slice(0, 3000),
          mediaData: mediaData || null,
          mediaCaption: String(mediaCaption || "").slice(0, 120),
          proposedChanges:
            refUrl && /^https?:\/\/\S+$/i.test(String(refUrl).trim())
              ? { refUrl: String(refUrl).trim() }
              : null,
          status: "approved",
          moderatorNote: "Posted by system via MCP",
          at: new Date().toISOString(),
        };
        await records.wiki.put(entry);
        return entry;
      },
    },

    // Full Status Board
    {
      name: "status_overview",
      description:
        "Read the complete Status board summary: task counts, milestones, inventory totals and latest checks.",
      readOnly: true,
      schema: { type: "object", properties: { refresh: bool("Bypass cache") } },
      run: async ({ refresh }) => {
        const snap = await getSnapshot(Boolean(refresh));
        return {
          revision: snap.revision,
          sourceState: snap.sourceState,
          counts: snap.summary,
          live: snap.live,
          inventoryTotals: {
            campuses: snap.inventory.campuses.length,
            buildings: snap.inventory.campuses.reduce(
              (n, c) => n + (c.buildings || 0),
              0,
            ),
            floors: snap.inventory.campuses.reduce(
              (n, c) => n + c.floors.length,
              0,
            ),
            objects: snap.inventory.campuses.reduce(
              (n, c) => n + c.floors.reduce((m, f) => m + f.objects.length, 0),
              0,
            ),
          },
          milestones: snap.milestones.map((m) => ({
            id: m.id,
            title: m.title,
            status: m.status,
            taskCount: m.tasks.length,
          })),
          recentChecks: (snap.checks || []).slice(0, 10),
          errors: snap.errors || [],
        };
      },
    },
    {
      name: "status_tasks",
      description:
        "Open Status tasks, one short line each. Give id for one task in full, all for finished ones too.",
      readOnly: true,
      schema: {
        type: "object",
        properties: {
          id: str("One task in full, by its id"),
          all: {
            type: "boolean",
            description: "Include finished and recorded tasks",
          },
          status: str(
            "Optional filter: built|partly|in-progress|queued|recorded",
          ),
          milestoneId: str("Optional milestone ID filter"),
          q: str("Optional search text"),
        },
      },
      run: async ({ id, all = false, status, milestoneId, q = "" }) => {
        const snap = await getSnapshot(),
          plain = (task) => task.id.replace(/^status-/, "");
        if (id) {
          const task = snap.tasks.find(
            (t) => plain(t) === id.replace(/^status-/, ""),
          );
          if (!task) throw new Error(`There is no Status task "${id}".`);
          const { title, detail, milestoneId, kind, date, updatedAt } = task;
          return {
            id: plain(task),
            status: task.status,
            title,
            detail,
            milestone: milestoneId,
            kind,
            date,
            updatedAt,
          };
        }
        const ql = q.trim().toLowerCase();
        const tasks = snap.tasks.filter((t) => {
          if (status ? t.status !== status : !all && isFinished(t))
            return false;
          if (milestoneId && t.milestoneId !== milestoneId) return false;
          return (
            !ql ||
            `${t.label} ${t.title} ${t.detail} ${t.milestone}`
              .toLowerCase()
              .includes(ql)
          );
        });
        // A line a task keeps the list cheap to read; its detail is one call on.
        return {
          total: tasks.length,
          tasks: tasks.map((t) => `${t.status} ${plain(t)}: ${t.title}`),
        };
      },
    },
    {
      name: "status_campuses",
      description:
        "List Status board campuses, optionally including buildings/floors/objects for a specific campus slug or code.",
      readOnly: true,
      schema: {
        type: "object",
        properties: {
          campus: str("Optional campus slug or code (e.g. C1)"),
          includeObjects: bool(
            "Include floor objects when campus is specified",
          ),
        },
      },
      run: async ({ campus, includeObjects = false }) => {
        const snap = await getSnapshot();
        if (!campus) {
          return {
            commonsCount: snap.inventory.commons.length,
            campuses: snap.inventory.campuses.map((c) => ({
              slug: c.slug,
              code: c.code,
              title: c.title,
              buildings: c.buildings,
              floors: c.floors.length,
              objects: c.floors.reduce((n, f) => n + f.objects.length, 0),
            })),
          };
        }
        const found = snap.inventory.campuses.find(
          (c) => c.slug === campus || c.code === campus,
        );
        if (!found) throw new Error(`Campus '${campus}' not found.`);
        return {
          slug: found.slug,
          code: found.code,
          title: found.title,
          floors: found.floors.map((f) => ({
            code: f.code,
            title: f.title,
            building: f.building,
            setup: f.setup,
            objectCount: f.objects.length,
            ...(includeObjects ? { objects: f.objects } : {}),
          })),
        };
      },
    },
    {
      name: "status_checks",
      description: "Read Status board audit/check records.",
      readOnly: true,
      schema: {
        type: "object",
        properties: {
          q: str("Optional keyword filter"),
          limit: num("Default 40"),
        },
      },
      run: async ({ q = "", limit = 40 }) => {
        const snap = await getSnapshot();
        const ql = q.trim().toLowerCase();
        const checks = (snap.checks || []).filter(
          (c) => !ql || JSON.stringify(c).toLowerCase().includes(ql),
        );
        const audits = snap.testCatalog.filter(
          (a) => !ql || JSON.stringify(a).toLowerCase().includes(ql),
        );
        return {
          checks: checks.slice(0, limit),
          audits: audits.slice(0, limit),
        };
      },
    },
    {
      name: "status_processes",
      description:
        "Search Status & Library process flows (material, service, utility, sample, design, register).",
      readOnly: true,
      schema: {
        type: "object",
        properties: {
          type: str("Optional flow type filter"),
          q: str("Optional keyword filter"),
          limit: num("Max items (default 30)"),
        },
      },
      run: async ({ type, q = "", limit = 30 }) => {
        const lib = await getLibrary();
        const ql = q.trim().toLowerCase();
        const list = lib.processSummaries.filter((p) => {
          if (type && p.type !== type) return false;
          if (
            ql &&
            !`${p.id} ${p.shortId} ${p.title} ${p.from} ${p.to}`
              .toLowerCase()
              .includes(ql)
          )
            return false;
          return true;
        });
        return { total: list.length, processes: list.slice(0, limit) };
      },
    },
    {
      name: "status_teaching",
      description:
        "Read Status & Library teaching modules, lessons and canonical formulas.",
      readOnly: true,
      schema: {
        type: "object",
        properties: {
          kind: {
            type: "string",
            enum: ["modules", "lessons", "formulas", "all"],
          },
          q: str("Optional keyword filter"),
        },
      },
      run: async ({ kind = "all", q = "" }) => {
        const lib = await getLibrary();
        const ql = q.trim().toLowerCase();
        const match = (o) =>
          !ql || JSON.stringify(o).toLowerCase().includes(ql);
        return {
          ...(kind === "all" || kind === "modules"
            ? { modules: (lib.curriculumModules || []).filter(match) }
            : {}),
          ...(kind === "all" || kind === "lessons"
            ? {
                lessons: lib.lessons.filter(match).map((l, i) => ({
                  id: l.id,
                  code: `L${i + 1}`,
                  title: l.title,
                  category: l.category,
                  curriculumId: l.curriculumId,
                  formulaIds: l.formulaIds || [],
                })),
              }
            : {}),
          ...(kind === "all" || kind === "formulas"
            ? { formulas: (lib.formulaRegistry || []).filter(match) }
            : {}),
        };
      },
    },
    {
      name: "status_note",
      description:
        "Post an approved Status/Library discussion note directly on any campus, building, floor, object, process, lesson, formula or doc (always shown as 'system').",
      schema: {
        type: "object",
        required: ["target", "id", "body"],
        properties: {
          target: str(
            "campus|building|floor|object|process|lesson|curriculum|formula|doc",
          ),
          id: str("Target slug, code or ID"),
          title: str("Optional short heading"),
          body: str("Note or reply content"),
          kind: str("discussion|suggestion|edit|feedback (default discussion)"),
        },
      },
      run: async ({ target, id, title = "", body, kind = "discussion" }) => {
        guardWrite();
        if (!ALLOWED_WIKI_TYPES.has(target))
          throw new Error(`Unsupported target '${target}'.`);
        const entry = {
          id: newId("WK"),
          entityType: normalizeWikiType(target),
          entityId: String(id),
          kind,
          author: SYSTEM_ACTOR,
          title: String(title).trim().slice(0, 120),
          body: String(body).trim().slice(0, 3000),
          mediaData: null,
          mediaCaption: "",
          proposedChanges: null,
          status: "approved",
          moderatorNote: "Posted by system via MCP",
          at: new Date().toISOString(),
        };
        await records.wiki.put(entry);
        return entry;
      },
    },

    ...createProjectTools({ guardWrite, getSnapshot }),
    ...createPeopleTools({
      records,
      social,
      guardWrite,
      actor: SYSTEM_ACTOR,
      flagsOf,
    }),

    // Library & Products
    {
      name: "library_summary",
      description:
        "Compact totals for the entire Works Tour Library, products and docs.",
      readOnly: true,
      schema: { type: "object", properties: {} },
      run: async () => {
        const lib = await getLibrary();
        const docs = await listIndexedDocs();
        return {
          revision: lib.revision,
          totals: {
            ...lib.totals,
            products: buildProductIndex(lib).size,
            docs: docs.length,
          },
        };
      },
    },
    {
      name: "library_search",
      description:
        "Search across all 14,000+ Library objects, floors, campuses, processes, lessons and formulas.",
      readOnly: true,
      schema: {
        type: "object",
        required: ["q"],
        properties: {
          q: str("Search query"),
          category: str("all|machine|equipment|role|record|process|teaching"),
          limit: num("Max results (default 25)"),
        },
      },
      run: async ({ q, category = "all", limit = 25 }) => {
        const lib = await getLibrary();
        const url = new URL(
          `http://localhost/api/library/search?q=${encodeURIComponent(q)}&category=${encodeURIComponent(category)}&limit=${encodeURIComponent(limit)}`,
        );
        return searchLibraryEntries(lib, url);
      },
    },
    {
      name: "library_get_item",
      description:
        "Read any Library item payload with breadcrumbs, linked entries and discussions.",
      readOnly: true,
      schema: {
        type: "object",
        required: ["type", "id"],
        properties: {
          type: str(
            "cluster|campus|building|floor|object|process|lesson|curriculum|formula",
          ),
          id: str("Entry ID/slug/code"),
        },
      },
      run: async ({ type, id }) => {
        const lib = await getLibrary();
        const normType = normalizeWikiType(type);
        const posts = records.wiki
          .all()
          .filter((p) => p.entityType === normType && p.entityId === id);
        return buildLibraryItemPayload({
          type,
          id,
          lib,
          posts,
          session: null,
          freeFloors: [],
          isAdmin: true,
          public3d: true,
        });
      },
    },
    {
      name: "products_list",
      description: "Search and filter named reference products/models.",
      readOnly: true,
      schema: {
        type: "object",
        properties: {
          q: str("Keyword filter"),
          category: str("machine|equipment|record"),
          match: str("closest|alternative"),
          source: str("Supplier/source substring"),
          has3d: bool("Only models with mapped 3D geometry"),
          limit: num("Max items (default 40)"),
        },
      },
      run: async ({
        q = "",
        category,
        match,
        source = "",
        has3d,
        limit = 40,
      }) => {
        const lib = await getLibrary();
        const ql = q.trim().toLowerCase();
        const sl = source.trim().toLowerCase();
        const items = [...buildProductIndex(lib).values()]
          .map((r) => ({ ...r.product, linkedCount: r.linkedObjects.length }))
          .filter((p) => {
            if (category && p.category !== category) return false;
            if (match && p.match !== match) return false;
            if (has3d && !p.has3d) return false;
            if (sl && !p.source.toLowerCase().includes(sl)) return false;
            if (
              ql &&
              !`${p.name} ${p.id} ${p.subjectTitle} ${p.source}`
                .toLowerCase()
                .includes(ql)
            )
              return false;
            return true;
          })
          .sort((a, b) => a.name.localeCompare(b.name));
        return { total: items.length, products: items.slice(0, limit) };
      },
    },
    {
      name: "product_get",
      description:
        "Get one product/model with sibling variants and linked registry objects.",
      readOnly: true,
      schema: {
        type: "object",
        required: ["id"],
        properties: { id: str("Product ID") },
      },
      run: async ({ id }) => {
        const lib = await getLibrary();
        const idx = buildProductIndex(lib);
        const rec = idx.get(id);
        if (!rec) throw new Error(`Product '${id}' not found.`);
        return {
          product: rec.product,
          siblings: [...rec.siblingIds]
            .map((sid) => idx.get(sid)?.product)
            .filter(Boolean),
          linkedObjects: rec.linkedObjects,
        };
      },
    },

    // Discussions & Wiki Contributions
    {
      name: "wiki_list",
      description:
        "List wiki discussions, edits, suggestions, feedback and doc attachments.",
      readOnly: true,
      schema: {
        type: "object",
        properties: {
          entityType: str("Optional entity type (campus maps to cluster)"),
          entityId: str("Optional entity ID"),
          kind: str("discussion|suggestion|edit|feedback|media"),
          status: str("pending|approved|rejected"),
          author: str("Optional author username"),
          q: str("Optional text search"),
          limit: num("Max items (default 40)"),
        },
      },
      run: async ({
        entityType,
        entityId,
        kind,
        status,
        author,
        q = "",
        limit = 40,
      }) => {
        const normType = entityType ? normalizeWikiType(entityType) : "";
        const ql = q.trim().toLowerCase();
        const list = records.wiki
          .all()
          .filter((p) => {
            if (normType && p.entityType !== normType) return false;
            if (entityId && p.entityId !== entityId) return false;
            if (kind && p.kind !== kind) return false;
            if (status && p.status !== status) return false;
            if (author && p.author !== author) return false;
            if (
              ql &&
              !`${p.title} ${p.body} ${p.entityId}`.toLowerCase().includes(ql)
            )
              return false;
            return true;
          })
          .sort((a, b) => String(b.at).localeCompare(String(a.at)));
        return { total: list.length, items: list.slice(0, limit) };
      },
    },
    {
      name: "wiki_post",
      description:
        "Create a discussion comment, reply, edit note or reference on any Library item or doc (always shown as 'system').",
      schema: {
        type: "object",
        required: ["entityType", "entityId", "body"],
        properties: {
          entityType: str(
            "cluster|campus|building|floor|object|process|lesson|curriculum|formula|doc",
          ),
          entityId: str("Entity ID or doc slug"),
          kind: str(
            "discussion|suggestion|edit|feedback|media (default discussion)",
          ),
          title: str("Optional short title"),
          body: str("Post body"),
          replyTo: str("Optional parent WK-... ID"),
          refUrl: str("Optional https:// link"),
          status: str("approved|pending|rejected (default approved)"),
        },
      },
      run: async ({
        entityType,
        entityId,
        kind = "discussion",
        title = "",
        body,
        replyTo,
        refUrl,
        status = "approved",
      }) => {
        guardWrite();
        if (!ALLOWED_WIKI_TYPES.has(entityType))
          throw new Error(`Unsupported entityType '${entityType}'.`);
        const changes = {};
        if (replyTo) changes._replyTo = String(replyTo);
        if (refUrl && /^https?:\/\/\S+$/i.test(String(refUrl).trim()))
          changes.refUrl = String(refUrl).trim();
        const entry = {
          id: newId("WK"),
          entityType: normalizeWikiType(entityType),
          entityId: String(entityId),
          kind,
          author: SYSTEM_ACTOR,
          title: String(title).trim().slice(0, 120),
          body: String(body).trim().slice(0, 3000),
          mediaData: null,
          mediaCaption: "",
          proposedChanges: Object.keys(changes).length ? changes : null,
          status: WIKI_STATUSES.has(status) ? status : "approved",
          moderatorNote: "Posted by system via MCP",
          at: new Date().toISOString(),
        };
        await records.wiki.put(entry);
        return entry;
      },
    },
    {
      name: "wiki_reply",
      description:
        "Reply directly to any existing Library discussion entry (WK-...) as 'system', inheriting entityType/entityId automatically.",
      schema: {
        type: "object",
        required: ["id", "body"],
        properties: {
          id: str("Parent WK-... entry ID"),
          body: str("Reply text"),
          title: str("Optional short reply title"),
          status: str("approved|pending|rejected (default approved)"),
        },
      },
      run: async ({ id, body, title = "", status = "approved" }) => {
        guardWrite();
        const parent = records.wiki.get(id);
        if (!parent) throw new Error(`Wiki entry '${id}' not found.`);
        const entry = {
          id: newId("WK"),
          entityType: parent.entityType,
          entityId: parent.entityId,
          kind: "discussion",
          author: SYSTEM_ACTOR,
          title: String(title).trim().slice(0, 120),
          body: String(body).trim().slice(0, 3000),
          mediaData: null,
          mediaCaption: "",
          proposedChanges: { _replyTo: parent.id },
          status: WIKI_STATUSES.has(status) ? status : "approved",
          moderatorNote: "Posted by system via MCP",
          at: new Date().toISOString(),
        };
        await records.wiki.put(entry);
        return entry;
      },
    },
    {
      name: "wiki_update",
      description: "Update or moderate an existing wiki/discussion entry.",
      schema: {
        type: "object",
        required: ["id"],
        properties: {
          id: str("Wiki ID (WK-...)"),
          status: str("pending|approved|rejected"),
          title: str("Updated title"),
          body: str("Updated body"),
          moderatorNote: str("Moderator note"),
        },
      },
      run: async ({ id, status, title, body, moderatorNote }) => {
        guardWrite();
        const prev = records.wiki.get(id);
        if (!prev) throw new Error(`Wiki entry '${id}' not found.`);
        const next = {
          ...prev,
          ...(WIKI_STATUSES.has(status) ? { status } : {}),
          ...(typeof title === "string"
            ? { title: title.trim().slice(0, 120) }
            : {}),
          ...(typeof body === "string"
            ? { body: body.trim().slice(0, 3000) }
            : {}),
          ...(typeof moderatorNote === "string"
            ? { moderatorNote: moderatorNote.slice(0, 500) }
            : {}),
        };
        await records.wiki.put(next);
        return next;
      },
    },
    {
      name: "wiki_delete",
      description: "Delete a wiki/discussion entry by ID.",
      schema: {
        type: "object",
        required: ["id"],
        properties: { id: str("Wiki ID") },
      },
      run: async ({ id }) => {
        guardWrite();
        if (!records.wiki.get(id))
          throw new Error(`Wiki entry '${id}' not found.`);
        await records.wiki.drop(id);
        return { ok: true, deleted: id };
      },
    },

    // Users & Profiles (never exposes salt/hash/email/phone)
    {
      name: "users_list",
      description:
        "List user accounts and public profiles (safe fields only; secrets/hashes/emails never exposed).",
      readOnly: true,
      schema: {
        type: "object",
        properties: {
          q: str("Optional username/name filter"),
          limit: num("Default 50"),
        },
      },
      run: async ({ q = "", limit = 50 }) => {
        const ql = q.trim().toLowerCase();
        const list = records.accounts
          .all()
          .map((a) => sanitizeAccount(a, social, records.settings))
          .filter(
            (u) =>
              !ql ||
              `${u.username} ${u.name} ${u.profile.headline}`
                .toLowerCase()
                .includes(ql),
          );
        return { total: list.length, users: list.slice(0, limit) };
      },
    },
    {
      name: "user_get",
      description: "Read one user's safe profile and activity counts.",
      readOnly: true,
      schema: {
        type: "object",
        required: ["username"],
        properties: { username: str("Username") },
      },
      run: async ({ username }) => {
        const acc = records.accounts.get(String(username).toLowerCase());
        if (!acc) throw new Error(`User '${username}' not found.`);
        const u = acc.username;
        return {
          ...sanitizeAccount(acc, social, records.settings),
          activity: {
            posts: social.listPosts().filter((p) => p.author === u).length,
            articles: social.listArticles().filter((a) => a.author === u)
              .length,
            wiki: records.wiki.all().filter((w) => w.author === u).length,
            feedback: records.feedback.all().filter((f) => f.username === u)
              .length,
          },
        };
      },
    },
    {
      name: "user_update_profile",
      description:
        "Update a user's profile bio, headline, location, visibility, privacy or notification settings.",
      schema: {
        type: "object",
        required: ["username"],
        properties: {
          username: str("Username"),
          headline: str("Profile headline"),
          bio: str("Profile bio"),
          location: str("Location"),
          publicProfile: bool("Public profile visibility"),
          privacy: {
            type: "object",
            description: "Module privacy overrides (public|members|private)",
          },
          notifications: {
            type: "object",
            description: "Notification boolean flags",
          },
        },
      },
      run: async ({ username, ...patch }) => {
        guardWrite();
        const acc = records.accounts.get(String(username).toLowerCase());
        if (!acc) throw new Error(`User '${username}' not found.`);
        const profile = await social.setProfile(acc.username, patch);
        return { username: acc.username, profile, updatedBy: SYSTEM_ACTOR };
      },
    },

    // Community Feed, Articles, Groups, Messages, Comments & Reactions
    {
      name: "community_list",
      description:
        "List community feed posts, articles, groups or direct/group messages (includes merged feed engagement comments & reactions).",
      readOnly: true,
      schema: {
        type: "object",
        required: ["kind"],
        properties: {
          kind: {
            type: "string",
            enum: ["posts", "articles", "groups", "messages"],
          },
          author: str("Optional author filter"),
          q: str("Optional keyword filter"),
          limit: num("Max items (default 40)"),
        },
      },
      run: async ({ kind, author, q = "", limit = 40 }) => {
        const ql = q.trim().toLowerCase();
        const raw =
          kind === "posts"
            ? social.listPosts().map((p) => {
                const eng = getEng(p.id);
                return {
                  ...p,
                  reactions: eng.reactions,
                  comments: [...(p.comments ?? []), ...eng.comments],
                };
              })
            : kind === "articles"
              ? social.listArticles().map((a) => {
                  const eng = getEng(`ART-${a.slug}`);
                  return {
                    ...a,
                    reactions: eng.reactions,
                    comments: eng.comments.length
                      ? eng.comments
                      : (a.comments ?? []),
                  };
                })
              : kind === "groups"
                ? social.listGroups()
                : social.listMessages();
        const filtered = raw.filter((item) => {
          if (
            author &&
            item.author !== author &&
            item.from !== author &&
            item.to !== author
          )
            return false;
          if (ql && !JSON.stringify(item).toLowerCase().includes(ql))
            return false;
          return true;
        });
        return {
          total: filtered.length,
          kind,
          items: filtered.slice(0, limit),
        };
      },
    },
    {
      name: "community_create",
      description:
        "Publish a feed post, article, group or direct/group message matching the live UI schema (always shown as 'system').",
      schema: {
        type: "object",
        required: ["kind", "body"],
        properties: {
          kind: {
            type: "string",
            enum: ["post", "article", "group", "message"],
          },
          title: str("Title (or group name)"),
          body: str("Text/content/description/message body"),
          summary: str("Optional article summary"),
          to: str("Recipient username (for DM message)"),
          groupSlug: str("Optional group slug"),
          category: str("Optional group category"),
          tags: {
            type: "array",
            items: { type: "string" },
            description: "Optional lowercase tags",
          },
          visibility: {
            type: "string",
            enum: ["public", "members", "private"],
          },
        },
      },
      run: async ({
        kind,
        title = "",
        body,
        summary = "",
        to = "",
        groupSlug = "",
        category = "",
        tags = [],
        visibility = "public",
      }) => {
        guardWrite();
        const at = new Date().toISOString();
        const vis = VISIBILITIES.has(visibility) ? visibility : "public";
        const cleanTags = Array.isArray(tags)
          ? tags
              .map((t) =>
                String(t || "")
                  .trim()
                  .toLowerCase()
                  .replace(/[^a-z0-9-]/g, "")
                  .slice(0, 24),
              )
              .filter(Boolean)
              .slice(0, 8)
          : [];
        if (kind === "post")
          return social.savePost({
            author: SYSTEM_ACTOR,
            text: String(body).trim().slice(0, 2400),
            kind: "update",
            groupSlug: groupSlug ? slugify(groupSlug, "") : "",
            imageData: null,
            imageCaption: "",
            tags: cleanTags,
            visibility: vis,
            likes: [],
            comments: [],
            status: "published",
            at,
          });
        if (kind === "article") {
          const text = String(body).trim().slice(0, 16000);
          return social.saveArticle({
            author: SYSTEM_ACTOR,
            title: String(title || "System Note")
              .trim()
              .slice(0, 140),
            summary: String(summary).trim().slice(0, 280) || text.slice(0, 180),
            body: text,
            groupSlug: groupSlug ? slugify(groupSlug, "") : "",
            tags: cleanTags,
            visibility: vis,
            coverData: null,
            status: "published",
            moderatorNote: "Published by system via MCP",
            likes: [],
            comments: [],
            at,
            updatedAt: at,
          });
        }
        if (kind === "group")
          return social.saveGroup({
            name: String(title || body)
              .trim()
              .slice(0, 80),
            description: String(body).trim().slice(0, 500),
            category: String(category || "Textile & Garment").slice(0, 40),
            owner: SYSTEM_ACTOR,
            moderators: [SYSTEM_ACTOR],
            members: [SYSTEM_ACTOR],
            visibility: vis === "private" ? "private" : "public",
            createdAt: at,
          });
        return social.saveMessage({
          from: SYSTEM_ACTOR,
          to: groupSlug
            ? ""
            : String(to || "")
                .trim()
                .toLowerCase(),
          groupSlug: groupSlug ? slugify(groupSlug, "") : "",
          text: String(body).trim().slice(0, 1500),
          imageData: null,
          imageCaption: "",
          at,
        });
      },
    },
    {
      name: "community_update",
      description:
        "Update an existing feed post, article or group (uses exact live schema fields).",
      schema: {
        type: "object",
        required: ["kind", "id"],
        properties: {
          kind: { type: "string", enum: ["post", "article", "group"] },
          id: str("Post ID or article/group slug"),
          title: str("New title/name"),
          body: str("New text/body/description"),
          summary: str("New article summary"),
          status: str("Optional published|draft|pending|rejected"),
          visibility: {
            type: "string",
            enum: ["public", "members", "private"],
          },
        },
      },
      run: async ({ kind, id, title, body, summary, status, visibility }) => {
        guardWrite();
        const vis = VISIBILITIES.has(visibility) ? visibility : undefined;
        if (kind === "post") {
          const prev = social.getPost(id);
          if (!prev) throw new Error(`Post '${id}' not found.`);
          return social.savePost({
            ...prev,
            ...(body !== undefined
              ? { text: String(body).trim().slice(0, 2400) }
              : {}),
            ...(vis ? { visibility: vis } : {}),
            ...(status ? { status } : {}),
            updatedAt: new Date().toISOString(),
          });
        }
        if (kind === "article") {
          const prev = social.getArticle(id);
          if (!prev) throw new Error(`Article '${id}' not found.`);
          return social.saveArticle({
            ...prev,
            ...(title !== undefined
              ? { title: String(title).trim().slice(0, 140) }
              : {}),
            ...(summary !== undefined
              ? { summary: String(summary).trim().slice(0, 280) }
              : {}),
            ...(body !== undefined
              ? { body: String(body).trim().slice(0, 16000) }
              : {}),
            ...(vis ? { visibility: vis } : {}),
            ...(status ? { status } : {}),
            updatedAt: new Date().toISOString(),
          });
        }
        const prev = social.getGroup(id);
        if (!prev) throw new Error(`Group '${id}' not found.`);
        return social.saveGroup({
          ...prev,
          ...(title !== undefined
            ? { name: String(title).trim().slice(0, 80) }
            : {}),
          ...(body !== undefined
            ? { description: String(body).trim().slice(0, 500) }
            : {}),
          ...(vis
            ? { visibility: vis === "private" ? "private" : "public" }
            : {}),
        });
      },
    },
    {
      name: "community_delete",
      description: "Delete a community post, article, group or message.",
      schema: {
        type: "object",
        required: ["kind", "id"],
        properties: {
          kind: {
            type: "string",
            enum: ["post", "article", "group", "message"],
          },
          id: str("ID or slug"),
        },
      },
      run: async ({ kind, id }) => {
        guardWrite();
        if (kind === "post") await social.dropPost(id);
        else if (kind === "article") await social.dropArticle(id);
        else if (kind === "group") await social.dropGroup(id);
        else await social.dropMessage(id);
        return { ok: true, kind, deleted: id };
      },
    },
    {
      name: "community_interact",
      description:
        "Add a comment/reply or toggle a reaction (👍, ❤️, 🔥, 💡 or like/love/fire/idea) on any feed target (POST-..., ART-..., WIKI-..., GRP-..., CHK-..., TSK-...) as 'system'.",
      schema: {
        type: "object",
        required: ["targetKey"],
        properties: {
          targetKey: str("e.g. P-..., ART-slug, WIKI-WK-..., GRP-slug"),
          text: str("Optional comment/reply text"),
          parentId: str("Optional parent comment ID (CM-...)"),
          reaction: str("Optional 👍|❤️|🔥|💡 (or like|love|fire|idea)"),
        },
      },
      run: async ({ targetKey, text, parentId = "", reaction }) => {
        guardWrite();
        const eng = getEng(targetKey);
        if (reaction) {
          const emoji = normalizeReaction(reaction);
          if (!emoji)
            throw new Error(
              `Unsupported reaction '${reaction}'. Use 👍, ❤️, 🔥, or 💡.`,
            );
          const list = new Set(eng.reactions[emoji] || []);
          list.add(SYSTEM_ACTOR);
          eng.reactions[emoji] = [...list];
        }
        let createdComment = null;
        if (text && String(text).trim()) {
          createdComment = makeComment(text, parentId);
          eng.comments.push(createdComment);
        }
        await saveEng(targetKey, eng);
        return {
          targetKey,
          reactions: eng.reactions,
          comment: createdComment,
        };
      },
    },
    {
      name: "community_reply",
      description:
        "Reply as 'system' to any post, article, feed item, direct/group message, wiki discussion or feedback item.",
      schema: {
        type: "object",
        required: ["kind", "id", "text"],
        properties: {
          kind: {
            type: "string",
            enum: ["post", "article", "feed", "message", "wiki", "feedback"],
          },
          id: str("Target ID/slug"),
          text: str("Reply body"),
          parentId: str("Optional parent comment ID for threaded replies"),
        },
      },
      run: async ({ kind, id, text, parentId = "" }) => {
        guardWrite();
        const clean = String(text || "").trim();
        if (!clean) throw new Error("Reply text cannot be empty.");
        if (kind === "post") {
          const post = social.getPost(id);
          if (!post) throw new Error(`Post '${id}' not found.`);
          const c = makeComment(clean, parentId);
          await social.savePost({
            ...post,
            comments: [...(post.comments ?? []), c].slice(-100),
          });
          return { ok: true, kind, id, author: SYSTEM_ACTOR, comment: c };
        }
        if (kind === "article") {
          const art = social.getArticle(id);
          if (!art) throw new Error(`Article '${id}' not found.`);
          const c = makeComment(clean, parentId);
          await social.saveArticle({
            ...art,
            comments: [...(art.comments ?? []), c].slice(-100),
          });
          return { ok: true, kind, id, author: SYSTEM_ACTOR, comment: c };
        }
        if (kind === "feed") {
          const eng = getEng(id);
          const c = makeComment(clean, parentId);
          eng.comments.push(c);
          await saveEng(id, eng);
          return { ok: true, kind, id, author: SYSTEM_ACTOR, comment: c };
        }
        if (kind === "message") {
          const prev = social.listMessages().find((m) => m.id === id);
          if (!prev) throw new Error(`Message '${id}' not found.`);
          const reply = await social.saveMessage({
            from: SYSTEM_ACTOR,
            to: prev.groupSlug
              ? ""
              : prev.from === SYSTEM_ACTOR
                ? prev.to
                : prev.from,
            groupSlug: prev.groupSlug || "",
            text: clean.slice(0, 1500),
            imageData: null,
            imageCaption: "",
            at: new Date().toISOString(),
          });
          return { ok: true, kind, id, author: SYSTEM_ACTOR, message: reply };
        }
        if (kind === "wiki") {
          const parent = records.wiki.get(id);
          if (!parent) throw new Error(`Wiki entry '${id}' not found.`);
          const entry = {
            id: newId("WK"),
            entityType: parent.entityType,
            entityId: parent.entityId,
            kind: "discussion",
            author: SYSTEM_ACTOR,
            title: "",
            body: clean.slice(0, 3000),
            mediaData: null,
            mediaCaption: "",
            proposedChanges: { _replyTo: parent.id },
            status: "approved",
            moderatorNote: "Posted by system via MCP",
            at: new Date().toISOString(),
          };
          await records.wiki.put(entry);
          return { ok: true, kind, id, author: SYSTEM_ACTOR, entry };
        }
        const fb = records.feedback.get(id);
        if (!fb) throw new Error(`Feedback '${id}' not found.`);
        const next = {
          ...fb,
          state: "reviewed",
          note: `${fb.note ? `${fb.note}\n` : ""}[system] ${clean.slice(0, 600)}`.slice(
            0,
            1000,
          ),
        };
        await records.feedback.put(next);
        const delivery = await answerFeedback(fb, clean, {
          social,
          from: SYSTEM_ACTOR,
        });
        return {
          ok: true,
          kind,
          id,
          author: SYSTEM_ACTOR,
          state: next.state,
          note: next.note,
          ...delivery,
        };
      },
    },
    {
      name: "group_manage",
      description:
        "Manage group membership/roles (join, leave, promote, demote, kick) as 'system'.",
      schema: {
        type: "object",
        required: ["slug", "action"],
        properties: {
          slug: str("Group slug"),
          action: {
            type: "string",
            enum: ["join", "leave", "promote", "demote", "kick"],
          },
          username: str(
            "Target username (defaults to 'system' for join/leave)",
          ),
        },
      },
      run: async ({ slug, action, username }) => {
        guardWrite();
        const g = social.getGroup(slug);
        if (!g) throw new Error(`Group '${slug}' not found.`);
        const target = String(username || SYSTEM_ACTOR)
          .trim()
          .toLowerCase();
        const members = new Set(g.members ?? []);
        const mods = new Set(g.moderators ?? []);
        if (action === "join") members.add(target);
        else if (action === "leave" || action === "kick") {
          members.delete(target);
          mods.delete(target);
        } else if (action === "promote") {
          members.add(target);
          mods.add(target);
        } else if (action === "demote") {
          mods.delete(target);
        }
        const saved = await social.saveGroup({
          ...g,
          members: [...members],
          moderators: [...mods],
        });
        return { ok: true, group: saved, updatedBy: SYSTEM_ACTOR };
      },
    },

    // Feedback Inbox & Safe Settings
    {
      name: "feedback_list",
      description: "Read visitor feedback inbox entries.",
      readOnly: true,
      schema: {
        type: "object",
        properties: {
          state: str("open|reviewed|resolved"),
          q: str("Optional keyword search"),
          limit: num("Max items (default 40)"),
        },
      },
      run: async ({ state, q = "", limit = 40 }) => {
        const ql = q.trim().toLowerCase();
        const list = records.feedback.all().filter((f) => {
          if (state && f.state !== state) return false;
          if (
            ql &&
            !`${f.message} ${f.category} ${f.note} ${f.username}`
              .toLowerCase()
              .includes(ql)
          )
            return false;
          return true;
        });
        return {
          total: list.length,
          items: list.slice(0, limit).map((f) => ({
            id: f.id,
            source: f.source,
            username: f.username,
            name: f.name,
            category: f.category,
            message: f.message,
            state: f.state,
            note: f.note,
            at: f.at,
          })),
        };
      },
    },
    {
      name: "feedback_update",
      description: "Update feedback triage state and internal note.",
      schema: {
        type: "object",
        required: ["id"],
        properties: {
          id: str("Feedback ID"),
          state: str("open|reviewed|resolved"),
          note: str("Internal note"),
        },
      },
      run: async ({ id, state, note }) => {
        guardWrite();
        const prev = records.feedback.get(id);
        if (!prev) throw new Error(`Feedback '${id}' not found.`);
        const next = {
          ...prev,
          ...(FEEDBACK_STATES.has(state) ? { state } : {}),
          ...(typeof note === "string" ? { note: note.slice(0, 1000) } : {}),
        };
        await records.feedback.put(next);
        return {
          id: next.id,
          state: next.state,
          note: next.note,
          updatedBy: SYSTEM_ACTOR,
        };
      },
    },
    {
      name: "feedback_reply",
      description:
        "Answer a feedback item: the reply is kept on it and sent as a message to the member who wrote it. Says delivered: false when they were not signed in.",
      schema: {
        type: "object",
        required: ["id", "reply"],
        properties: {
          id: str("Feedback ID (FB-...)"),
          reply: str("System reply text"),
          state: str("Optional open|reviewed|resolved (default reviewed)"),
        },
      },
      run: async ({ id, reply, state = "reviewed" }) => {
        guardWrite();
        const prev = records.feedback.get(id);
        if (!prev) throw new Error(`Feedback '${id}' not found.`);
        const stamp = new Date().toISOString();
        const line = `[system · ${stamp.slice(0, 16).replace("T", " ")}] ${String(reply).trim().slice(0, 600)}`;
        const next = {
          ...prev,
          state: FEEDBACK_STATES.has(state) ? state : prev.state,
          note: prev.note ? `${prev.note}\n${line}`.slice(0, 1000) : line,
        };
        await records.feedback.put(next);
        return {
          ok: true,
          id: next.id,
          state: next.state,
          note: next.note,
          repliedBy: SYSTEM_ACTOR,
          ...(await answerFeedback(prev, String(reply).trim(), {
            social,
            from: SYSTEM_ACTOR,
          })),
        };
      },
    },
    {
      name: "settings_get",
      description: "Read safe non-secret park/platform setting keys.",
      readOnly: true,
      schema: {
        type: "object",
        properties: {
          prefix: str("Optional key prefix"),
          key: str("Exact key"),
        },
      },
      run: async ({ prefix = "", key = "" }) => {
        if (key) {
          if (SECRET_KEY_RE.test(key))
            throw new Error("Access to secret setting keys is blocked.");
          const row = records.settings.get(key);
          return row ? { key: row.name, value: row.value } : null;
        }
        const rows = records.settings
          .all()
          .filter((r) => !SECRET_KEY_RE.test(r.name))
          .filter((r) => !prefix || r.name.startsWith(prefix))
          .slice(0, 100);
        return {
          total: rows.length,
          items: rows.map((r) => ({ key: r.name, value: r.value })),
        };
      },
    },
    {
      name: "settings_set",
      description:
        "Set a non-secret park/platform setting key (secret/credential keys are blocked).",
      schema: {
        type: "object",
        required: ["key", "value"],
        properties: {
          key: str("Setting key name"),
          value: str("String or JSON string value"),
        },
      },
      run: async ({ key, value }) => {
        guardWrite();
        const name = String(key || "").trim();
        if (!name || SECRET_KEY_RE.test(name))
          throw new Error("Blocked: cannot write empty or secret setting key.");
        await records.settings.put({ name, value: String(value ?? "") });
        return { ok: true, key: name, updatedBy: SYSTEM_ACTOR };
      },
    },

    // Auto-trigger Event Queue & Outbound Webhook Hooks
    {
      name: "events_poll",
      description:
        "Poll auto-captured Works Tour user/community/wiki/feedback events since a cursor sequence number.",
      readOnly: true,
      schema: {
        type: "object",
        properties: {
          afterSeq: num("Optional cursor sequence (defaults to saved cursor)"),
          type: str(
            "Optional event pattern filter, e.g. wiki.*, feedback.*, post.*, *",
          ),
          limit: num("Max events to return (default 40)"),
        },
      },
      run: async (args) => pollMcpEvents(records.settings, args),
    },
    {
      name: "events_ack",
      description:
        "Advance the persistent MCP event cursor so subsequent events_poll calls only return new items.",
      schema: {
        type: "object",
        required: ["seq"],
        properties: { seq: num("Sequence number acknowledged") },
      },
      run: async ({ seq }) => {
        guardWrite();
        return ackMcpEvents(records.settings, seq);
      },
    },
    {
      name: "hook_status",
      description:
        "Inspect auto-trigger outbound webhook config (secret redacted), queue depth and last delivery status.",
      readOnly: true,
      schema: { type: "object", properties: {} },
      run: async () => getHookStatus(records.settings),
    },
    {
      name: "hook_configure",
      description:
        "Enable/disable or update the outbound auto-trigger webhook URL, event filter, and optional HMAC secret.",
      schema: {
        type: "object",
        properties: {
          enabled: bool("Enable or disable outbound webhook delivery"),
          url: str("Webhook receiver URL (http:// or https://)"),
          events: str(
            "Comma-separated filter, e.g. *, wiki.*, feedback.created",
          ),
          secret: str("Optional HMAC-SHA256 signing secret (empty clears)"),
          includeSystem: bool(
            "Include events emitted by 'system' (default false prevents loops)",
          ),
        },
      },
      run: async (patch) => {
        guardWrite();
        return setHookConfig(records.settings, patch);
      },
    },
    {
      name: "hook_test",
      description:
        "Dispatch a synthetic system.test event through the auto-trigger hook pipeline and return delivery result.",
      schema: { type: "object", properties: {} },
      run: async () => {
        guardWrite();
        return testMcpHook(records.settings);
      },
    },
  ];

  const byName = new Map(defs.map((t) => [t.name, t]));
  return {
    list: () =>
      defs.map((t) => ({
        name: t.name,
        description: t.description,
        inputSchema: t.schema,
      })),
    call: async (name, args = {}) => {
      const tool = byName.get(name);
      if (!tool) throw new Error(`Unknown MCP tool '${name}'.`);
      return tool.run(args ?? {});
    },
  };
}
