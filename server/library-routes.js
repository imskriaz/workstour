// Public Object Library HTTP routes (/api/library/*).
// Payload builders live in library-item.js; cache helpers in library-cache.js.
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
import { freeFloorsOf } from "./config.js";
import { fail } from "./router.js";
import { SECTOR_CLUSTER, objectStatusOf } from "./library-cache.js";
import { buildLibraryItemPayload } from "./library-item.js";
import { processSummary } from "./library-processes.js";
import { MASTER_LMS_DIRECTORY } from "../core/lms-master-directory.js";

const ALLOWED_ATTACH_RE =
  /^data:(image\/(png|jpe?g|webp|gif)|application\/pdf|text\/(plain|csv)|application\/msword|application\/vnd\.openxmlformats-officedocument\.(wordprocessingml\.document|spreadsheetml\.sheet)|application\/(x-)?zip(-compressed)?);base64,[A-Za-z0-9+/=]+$/;
const WIKI_KINDS = new Set([
  "discussion",
  "suggestion",
  "edit",
  "feedback",
  "media",
]);

function postsFor(wiki, entityType, entityId, session, isAdmin) {
  return wiki
    .all()
    .filter((p) => p.entityType === entityType && p.entityId === entityId)
    .filter(
      (p) =>
        isAdmin ||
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
  { getLibrary, wiki, settings, platform, admin, cleanText, cleanUpload },
) {
  router.get("/api/library/index", async () => {
    const lib = await getLibrary();
    return {
      json: {
        revision: lib.revision,
        totals: lib.totals,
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
          lessonSummary(lesson, index),
        ),
        curriculum: CURRICULUM,
        curriculumMeta: {
          folders: FOLDERS,
          formulas,
          tags,
          pillars: PILLARS,
          learningLoop: LEARNING_LOOP,
          masterDirectory: MASTER_LMS_DIRECTORY,
        },
      },
    };
  });

  router.get("/api/library/search", async ({ req }) => {
    const lib = await getLibrary();
    const url = new URL(req.url, "http://localhost");
    const q = (url.searchParams.get("q") || "").trim().toLowerCase();
    const cluster = url.searchParams.get("cluster") || "all";
    const category = url.searchParams.get("category") || "all";
    const status = url.searchParams.get("status") || "all";
    const limit = Math.min(
      80,
      Math.max(1, Number(url.searchParams.get("limit")) || 30),
    );
    const results = [];
    if (q && category === "all") {
      for (const c of lib.clusters)
        if (`${c.code} ${c.title} ${c.slug}`.toLowerCase().includes(q))
          results.push({
            type: "campus",
            id: c.slug,
            code: c.code,
            title: c.title,
            meta: `${c.buildingCount} buildings · ${c.floorCount} floors`,
          });
      for (const b of lib.buildingByCode.values())
        if (`${b.code} ${b.name}`.toLowerCase().includes(q))
          results.push({
            type: "building",
            id: b.key,
            code: b.code,
            title: b.name,
            meta: `${b.clusterCode} ${b.clusterTitle}`,
          });
      for (const f of lib.floorByCode.values())
        if (`${f.code} ${f.title}`.toLowerCase().includes(q))
          results.push({
            type: "floor",
            id: f.code,
            code: f.code,
            title: f.title,
            meta: `${f.clusterCode} ${f.clusterTitle} · ${f.buildingCode}`,
          });
    }
    if ((q || category === "lesson") && ["all", "lesson"].includes(category)) {
      for (const [index, l] of lib.lessons.entries()) {
        const code = `L${index + 1}`;
        if (
          (cluster === "all" ||
            l.linkedFloors.some((f) => f.clusterSlug === cluster)) &&
          [code, l.id, l.title, l.category, l.inputs, l.outputs]
            .join(" ")
            .toLowerCase()
            .includes(q)
        )
          results.push({
            type: "lesson",
            id: l.id,
            code,
            title: l.title,
            meta: l.category,
          });
      }
    }
    if (
      (q || category === "process") &&
      ["all", "process"].includes(category)
    ) {
      for (const p of lib.processes) {
        const code = processSummary(p).shortId;
        if (cluster === "all" || p.campuses.some((c) => c.slug === cluster))
          if (
            `${code} ${p.id} ${p.title} ${p.type} ${p.fromFloor?.code ?? p.from} ${p.toFloor?.code ?? p.to} ${p.fromFloor?.title ?? ""} ${p.toFloor?.title ?? ""}`
              .toLowerCase()
              .includes(q)
          )
            results.push({
              type: "process",
              id: p.id,
              code,
              title: p.title,
              meta: `${p.fromFloor?.code ?? p.from} → ${p.toFloor?.code ?? p.to} · ${p.type}`,
            });
      }
    }
    let objectResults = 0;
    if (!["lesson", "process"].includes(category))
      for (const item of lib.objectById.values()) {
        const obj = item.object;
        if (cluster !== "all" && item.clusterSlug !== cluster) continue;
        if (category !== "all" && obj.category !== category) continue;
        const st = objectStatusOf(obj);
        if (status !== "all" && st.lane !== status) continue;
        if (
          q &&
          !`${obj.id} ${obj.objectCode ?? ""} ${obj.title} ${obj.section} ${item.floorCode ?? ""} ${item.clusterTitle}`
            .toLowerCase()
            .includes(q)
        )
          continue;
        results.push({
          type: "object",
          id: obj.id,
          code: obj.objectCode || item.floorCode || "GLOBAL",
          title: obj.title,
          category: obj.category,
          lane: st.lane,
          status: st.status,
          count: obj.count,
          meta: item.location,
          clusterSlug: item.clusterSlug,
          floorCode: item.floorCode,
        });
        objectResults++;
        if (objectResults >= limit) break;
      }
    return {
      json: {
        query: q,
        count: Math.min(limit, results.length),
        results: results
          .sort(
            (a, b) =>
              Number(b.type === "object") - Number(a.type === "object") ||
              Number((a.code || "").toLowerCase() !== q) -
                Number((b.code || "").toLowerCase() !== q),
          )
          .slice(0, limit),
      },
    };
  });

  router.get(
    "/api/library/item/:type/:id",
    async ({ req, params, session }) => {
      const type = params.type;
      const id = decodeURIComponent(params.id);
      if (
        ![
          "cluster",
          "campus",
          "building",
          "floor",
          "object",
          "process",
          "lesson",
        ].includes(type)
      )
        throw fail(404, "Unknown library entry type.");
      const lib = await getLibrary();
      const isAdmin = Boolean(admin?.of?.(req));
      const freeFloors = freeFloorsOf(settings.access());
      const public3d = Boolean(platform?.get?.().public3dEnabled);
      const posts = postsFor(
        wiki,
        type === "campus" ? "cluster" : type,
        id,
        session,
        isAdmin,
      );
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
      if (
        ![
          "cluster",
          "campus",
          "building",
          "floor",
          "object",
          "process",
          "lesson",
        ].includes(type)
      )
        throw fail(404, "Unknown library entry type.");
      if (type === "lesson" && !lib.academyById.has(id))
        throw fail(404, "Lesson not found.");
      const kind = WIKI_KINDS.has(body.kind) ? body.kind : "discussion";
      const isAdmin = Boolean(admin?.of?.(req));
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
                    k === "materialArticle" ? 8000 : 500,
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
        isAdmin || kind === "discussion" || kind === "feedback"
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
