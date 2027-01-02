// Community Hub routes: People Directory, Leaderboard, Public Profiles,
// Certificate Verification, Role Management, Inline Library Moderation &
// Author Edit/Delete, plus Feed, Groups, Journal Articles & Messaging/Chat.
import { canModerate, cleanRole } from "../core/identity.js";
import {
  POINTS,
  RANKS,
  TARGET_DEFS,
  CERTIFICATE_CATALOG,
  buildVerifyId,
  computeProfileStats,
  summarizeLeaderboard,
} from "../shared/gamification.js";
import { PUBLIC_CAMPUSES } from "../shared/campus.js";
import { UPLOAD_REQUEST_BYTES } from "../shared/upload-limit.js";
import { fail } from "./router.js";
import { createSocialStore, slugify } from "./social-store.js";
import { statusRecord } from "./status-data.js";
import { emitMcpEvent } from "./mcp-hooks.js";

function toFeedIso(dateText, fallback = "2026-12-30T00:00:00.000Z") {
  const ms = Date.parse(String(dateText ?? ""));
  return Number.isFinite(ms) ? new Date(ms).toISOString() : fallback;
}

const ALLOWED_IMAGE_RE =
  /^data:image\/(png|jpe?g|webp|gif);base64,[A-Za-z0-9+/=]+$/;
const ALLOWED_REACTIONS = new Set(["👍", "❤️", "🔥", "💡"]);
const WIKI_STATUSES = new Set(["pending", "approved", "rejected"]);

const makeCommentId = () =>
  `CM-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

function toggleCommentReaction(comments, { commentId, index, emoji, actor }) {
  if (!ALLOWED_REACTIONS.has(emoji))
    throw fail(400, "Unsupported reaction emoji.");
  const list = [...(comments ?? [])];
  const idx = commentId
    ? list.findIndex((c) => c.id === commentId)
    : Number.isInteger(index)
      ? index
      : -1;
  if (idx < 0 || idx >= list.length) throw fail(404, "Comment not found.");
  const target = list[idx];
  const nextReactions = { ...(target.reactions ?? {}) };
  const set = new Set(nextReactions[emoji] ?? []);
  if (set.has(actor)) set.delete(actor);
  else set.add(actor);
  if (set.size > 0) nextReactions[emoji] = [...set];
  else delete nextReactions[emoji];
  list[idx] = { ...target, reactions: nextReactions };
  return list;
}

const cleanTags = (raw) =>
  (Array.isArray(raw) ? raw : String(raw ?? "").split(","))
    .map((t) =>
      String(t ?? "")
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9-]/g, "")
        .slice(0, 24),
    )
    .filter(Boolean)
    .slice(0, 8);

const wikiHrefOf = (post) =>
  `/library/${post.entityType === "cluster" ? "campus" : post.entityType}/${encodeURIComponent(post.entityId)}`;

// A public group is readable to everyone.  Any other visibility is private
// until the viewer is a member, owner or moderator.
export function canAccessGroup(group, username, moderator = false) {
  if (!group) return false;
  const visibility = group.visibility ?? "public";
  if (moderator || visibility === "public") return true;
  const viewer = String(username ?? "").toLowerCase();
  if (!viewer) return false;
  return [group.owner, ...(group.moderators ?? []), ...(group.members ?? [])]
    .filter(Boolean)
    .some((name) => String(name).toLowerCase() === viewer);
}

export function mountCommunityHubRoutes(
  router,
  {
    auth,
    activity,
    wiki,
    admin,
    settingsTable,
    cleanText,
    cleanUpload,
    checkRate,
  },
) {
  const social = createSocialStore(settingsTable);
  const readKey = (u) => `USER_READ_AT:${String(u ?? "").toLowerCase()}`;
  const getReadAt = (u) => settingsTable.get(readKey(u))?.value || "";
  const setReadAt = (u, iso) =>
    settingsTable.put({ name: readKey(u), value: iso });
  const isModReq = (req, session) =>
    Boolean(admin?.of?.(req) || session?.canModerate || canModerate(session));
  const requireMod = (req, session) => {
    if (!isModReq(req, session))
      throw fail(403, "Moderator or administrator access is required.");
  };
  const requireSignedIn = (req, session) => {
    if (!session && !admin?.of?.(req)) throw fail(401, "Sign in required.");
  };
  const actorName = (req, session) =>
    session?.username ?? (admin?.of?.(req) ? "admin" : null);
  const groupForViewer = (slug, username, moderator = false) => {
    const group = social.getGroup(slug);
    return group && canAccessGroup(group, username, moderator) ? group : null;
  };
  const groupSlugOfEvent = (eventId) => {
    if (eventId.startsWith("GRP-")) return slugify(eventId.slice(4), "");
    const post = social.getPost(eventId);
    if (post?.groupSlug) return post.groupSlug;
    if (eventId.startsWith("ART-"))
      return social.getArticle(eventId.slice(4))?.groupSlug || "";
    return "";
  };

  async function buildUserBundle(account, includePrivate = false) {
    const username = account.username;
    const profile = social.getProfile(username);
    const act = activity?.of
      ? await activity.of(username).catch(() => ({ seen: [], last: null }))
      : { seen: [], last: null };
    const seenFloorIds = (act?.seen ?? [])
      .map((f) => Number(f.floor))
      .filter(Boolean);
    const allWiki = wiki.all().filter((p) => p.author === username);
    const approvedContribs = allWiki.filter(
      (p) =>
        p.status === "approved" &&
        ["edit", "suggestion", "media"].includes(p.kind),
    );
    const pendingContribs = allWiki.filter((p) => p.status === "pending");
    const communityPosts = allWiki.filter(
      (p) => p.status === "approved" && p.kind === "discussion",
    ).length;
    const publishedArticles = social
      .listArticles()
      .filter((a) => a.author === username && a.status === "published");
    const groupsJoined = social
      .listGroups()
      .filter((g) => (g.members ?? []).includes(username));

    const stats = computeProfileStats({
      username,
      displayName: account.name || username,
      role: account.role,
      seenFloorIds,
      approvedContributions: approvedContribs.length,
      pendingContributions: pendingContribs.length,
      communityPosts:
        communityPosts +
        social.listPosts().filter((p) => p.author === username).length +
        publishedArticles.length,
      floorDates: (act?.seen ?? []).map((f) => [f.floor, f.first]),
      contributionDates: approvedContribs.map((p) => p.at),
    });

    return {
      username,
      name: account.name || username,
      role: account.role,
      package: account.package,
      card: account.card,
      made: account.made ?? null,
      headline: profile.headline || "",
      bio: profile.bio || "",
      location: profile.location || "",
      publicProfile: profile.publicProfile !== false,
      ...(includePrivate
        ? {
            privacy: profile.privacy,
            notifications: profile.notifications,
          }
        : {}),
      points: stats.points,
      breakdown: stats.breakdown,
      rank: stats.rank,
      metrics: stats.metrics,
      targets: stats.targets,
      campusesCompleted: stats.campusesCompleted,
      certificates: stats.certificates,
      certificatesCount: stats.certificates.length,
      approvedContributions: approvedContribs.length,
      contributions: approvedContribs.slice(0, 40).map((p) => ({
        id: p.id,
        kind: p.kind,
        entityType: p.entityType,
        entityId: p.entityId,
        title: p.title || p.body.slice(0, 72),
        href: wikiHrefOf(p),
        at: p.at,
      })),
      articles: publishedArticles.slice(0, 20).map((a) => ({
        slug: a.slug,
        title: a.title,
        summary: a.summary,
        tags: a.tags ?? [],
        at: a.updatedAt ?? a.at,
      })),
      groups: groupsJoined.map((g) => ({
        slug: g.slug,
        name: g.name,
        category: g.category,
        membersCount: (g.members ?? []).length,
      })),
      ...(includePrivate
        ? {
            pendingContributions: pendingContribs.map((p) => ({
              id: p.id,
              kind: p.kind,
              entityType: p.entityType,
              entityId: p.entityId,
              title: p.title || p.body.slice(0, 72),
              status: p.status,
              href: wikiHrefOf(p),
              at: p.at,
            })),
          }
        : {}),
    };
  }

  // ---- Directory, Leaderboard & Public Profiles ----
  router.get("/api/people", async () => {
    const accounts = auth?.publicAccounts ? auth.publicAccounts() : [];
    const bundles = [];
    for (const acc of accounts) {
      const prof = social.getProfile(acc.username);
      if (
        prof.publicProfile === false ||
        prof.privacy?.leaderboard === "private"
      )
        continue;
      const b = await buildUserBundle(acc, false);
      if (!b.publicProfile) continue;
      bundles.push({
        username: b.username,
        name: b.name,
        role: b.role,
        headline: b.headline,
        location: b.location,
        points: b.points,
        rank: b.rank,
        certificatesCount: b.certificatesCount,
        approvedContributions: b.approvedContributions,
        floorsSeen: b.metrics.floorsSeen,
        campusesCompleted: b.campusesCompleted.length,
        groupsCount: b.groups.length,
        articlesCount: b.articles.length,
        made: b.made,
      });
    }
    return {
      json: {
        people: summarizeLeaderboard(bundles),
        rules: {
          points: POINTS,
          ranks: RANKS,
          targets: TARGET_DEFS,
          certificates: CERTIFICATE_CATALOG.map(({ threshold, ...rest }) => {
            void threshold;
            return rest;
          }),
        },
      },
    };
  });

  const accountFor = (wanted) =>
    auth?.publicAccounts?.().find((a) => a.username.toLowerCase() === wanted);
  router.get("/api/people/:username", async ({ params, req, session }) => {
    const wanted = String(params.username ?? "").toLowerCase();
    const acc = accountFor(wanted);
    if (!acc) throw fail(404, "User profile not found.");
    const isSelf = session?.username?.toLowerCase() === wanted;
    const isMod = isModReq(req, session);
    const bundle = await buildUserBundle(acc, isSelf || isMod);
    if (!bundle.publicProfile && !isSelf && !isMod) {
      return {
        json: {
          username: bundle.username,
          name: bundle.name,
          private: true,
        },
      };
    }
    if (!isSelf && !isMod) {
      const priv = social.getProfile(acc.username).privacy || {};
      const viewerSignedIn = Boolean(session?.username);
      const canSee = (scope) =>
        scope === "public" || (scope === "members" && viewerSignedIn);
      if (!canSee(priv.contributions)) bundle.contributions = [];
      if (!canSee(priv.articles)) bundle.articles = [];
      if (!canSee(priv.groups)) bundle.groups = [];
      if (!canSee(priv.certificates)) bundle.certificates = [];
      if (!canSee(priv.activity)) {
        bundle.campusesCompleted = [];
        if (bundle.metrics) bundle.metrics.floorsSeen = 0;
      }
      bundle.badges = (bundle.targets ?? [])
        .filter(
          (t) => Number(t.goal) > 0 && Number(t.current) >= Number(t.goal),
        )
        .map(({ badge, title }) => ({ badge, title }));
      delete bundle.targets;
    }
    return { json: bundle };
  });

  // Check possible IDs first. Only the matching account needs an activity
  // lookup, and the bundle still decides whether the award was earned.
  const certificateIds = [
    ...CERTIFICATE_CATALOG.map(({ id }) => id),
    ...PUBLIC_CAMPUSES.map(({ slug }) => `campus-${slug}`),
  ];
  async function findCertificate(id) {
    for (const account of auth?.publicAccounts?.() ?? []) {
      if (
        !certificateIds.some(
          (key) => buildVerifyId(account.username, key) === id,
        )
      )
        continue;
      const bundle = await buildUserBundle(account);
      const certificate = bundle.certificates.find((c) => c.verifyId === id);
      if (certificate) return { certificate, rank: bundle.rank };
    }
    return null;
  }
  const certificates = new Map();
  const certificateLimit = 128,
    certificateLifetimeMs = 15000;
  function lookupCertificate(value) {
    const id = String(value).trim().toUpperCase();
    if (!/^WT-CERT-[0-9A-F]{10}$/.test(id)) return null;
    const prior = certificates.get(id);
    if (prior?.until > Date.now()) return prior.result;
    certificates.delete(id);
    if (certificates.size >= certificateLimit)
      certificates.delete(certificates.keys().next().value);
    const result = findCertificate(id);
    certificates.set(id, { until: Date.now() + certificateLifetimeMs, result });
    result.catch(() => certificates.delete(id));
    return result;
  }
  router.get("/api/certificates/:id", async ({ params }) => {
    const match = await lookupCertificate(params.id);
    if (!match) throw fail(404, "Certificate verification ID not found.");
    const recipientPublic = social.getProfile(
      match.certificate.username,
    ).publicProfile;
    return { json: { valid: true, ...match, recipientPublic } };
  });

  router.post(
    "/api/profile/settings",
    async ({ session, body }) => {
      if (auth?.shared?.(session.username))
        throw fail(
          403,
          "Shared demo account settings cannot be overwritten. Create your own account.",
        );
      const saved = await social.setProfile(session.username, body ?? {});
      return { json: { ok: true, profile: saved } };
    },
    { session: true },
  );

  // ---- Role Management (Admin only) ----
  router.post(
    "/api/admin/roles/:username",
    async ({ params, body }) => {
      const role = cleanRole(body?.role);
      const next = await auth.setRole(params.username, role);
      return {
        json: {
          ok: true,
          username: String(params.username).toLowerCase(),
          role: next,
        },
      };
    },
    { admin: true },
  );

  // ---- Inline Moderation & Author Edit/Delete on ALL Library Entries ----
  router.get("/api/library/pending", ({ req, session }) => {
    requireMod(req, session);
    const all = wiki.all();
    const pending = all
      .filter((e) => e.status === "pending")
      .sort((a, b) => b.at.localeCompare(a.at))
      .map((e) => ({ ...e, href: wikiHrefOf(e) }));
    const pendingArticles = social
      .listArticles()
      .filter((a) => a.status === "pending")
      .map((a) => ({
        slug: a.slug,
        title: a.title,
        author: a.author,
        summary: a.summary,
        status: a.status,
        at: a.updatedAt ?? a.at,
      }));
    return {
      json: {
        entries: pending,
        articles: pendingArticles,
        pendingCount: pending.length + pendingArticles.length,
      },
    };
  });

  router.post(
    "/api/library/moderate/:id",
    async ({ req, session, params, body }) => {
      requireMod(req, session);
      const existing = wiki.get(params.id);
      if (!existing) throw fail(404, "Library entry not found.");
      if (body?.delete === true || body?.action === "delete") {
        await wiki.drop(params.id);
        return { json: { ok: true, deleted: params.id } };
      }
      const statusMap = {
        approve: "approved",
        reject: "rejected",
        pending: "pending",
      };
      const status =
        statusMap[body?.action] ||
        (WIKI_STATUSES.has(body?.status) ? body.status : existing.status);
      const next = {
        ...existing,
        status,
        moderatorNote:
          typeof body?.moderatorNote === "string"
            ? body.moderatorNote.trim().slice(0, 600)
            : existing.moderatorNote,
      };
      await wiki.put(next);
      return { json: { ok: true, entry: next } };
    },
  );

  // Author may edit or delete their own post/edit/media while NOT approved;
  // moderators/admins may edit or delete at any time.
  router.post(
    "/api/library/post/:id",
    async ({ req, session, params, body }) => {
      requireSignedIn(req, session);
      const existing = wiki.get(params.id);
      if (!existing) throw fail(404, "Library entry not found.");
      const mod = isModReq(req, session);
      const isAuthor = session && existing.author === session.username;
      if (!mod && !isAuthor)
        throw fail(403, "You can only edit or delete your own contributions.");
      if (!mod && existing.status === "approved")
        throw fail(
          403,
          "Approved entries are locked. Submit a new update or ask a moderator.",
        );
      if (body?.action === "delete" || body?.delete === true) {
        await wiki.drop(params.id);
        return { json: { ok: true, deleted: params.id } };
      }
      const nextBody =
        typeof body?.body === "string"
          ? cleanText(body.body, 3000)
          : existing.body;
      if (nextBody.length < 3)
        throw fail(400, "Please enter at least 3 characters.");
      const nextTitle =
        typeof body?.title === "string"
          ? cleanText(body.title, 120)
          : existing.title;
      const nextChanges =
        body?.proposedChanges && typeof body.proposedChanges === "object"
          ? {
              ...(existing.proposedChanges ?? {}),
              ...Object.fromEntries(
                Object.entries(body.proposedChanges)
                  .filter(([k]) => !k.startsWith("_"))
                  .map(([k, v]) => [
                    String(k).slice(0, 32),
                    String(v ?? "").slice(
                      0,
                      k === "materialArticle" ? 16000 : 500,
                    ),
                  ]),
              ),
            }
          : existing.proposedChanges;
      const next = {
        ...existing,
        title: nextTitle,
        body: nextBody,
        proposedChanges: nextChanges,
        status: mod ? existing.status : "pending",
        at: new Date().toISOString(),
      };
      await wiki.put(next);
      return { json: { ok: true, entry: next } };
    },
  );

  // ---- Unified Activity & Social Feed ----
  router.get("/api/social/feed", async ({ req, session }) => {
    const url = new URL(req.url, "http://localhost");
    const groupFilter = slugify(url.searchParams.get("group") || "", "");
    const kindFilter = url.searchParams.get("kind") || "";
    const mod = isModReq(req, session);
    const viewer = session?.username || "";
    const cleanVis = (v) => (v === "members" || v === "private" ? v : "public");
    const canViewScoped = (itemVis, acctVis, author) => {
      if (mod || (viewer && viewer === author)) return true;
      const rank = { public: 0, members: 1, private: 2 };
      const effective =
        (rank[itemVis] ?? 0) >= (rank[acctVis] ?? 0)
          ? itemVis || "public"
          : acctVis || "public";
      if (effective === "private") return false;
      if (effective === "members") return Boolean(viewer);
      return true;
    };
    const events = [];
    const groupVisible = (slug) =>
      !slug || Boolean(groupForViewer(slug, viewer, mod));

    for (const p of social.listPosts()) {
      if (groupFilter && p.groupSlug !== groupFilter) continue;
      if (p.groupSlug && !groupVisible(p.groupSlug)) continue;
      const acctVis =
        social.getProfile(p.author)?.privacy?.activity || "public";
      const vis = cleanVis(p.visibility);
      if (!canViewScoped(vis, acctVis, p.author)) continue;
      events.push({
        id: p.id,
        eventType: "post",
        author: p.author,
        title: "",
        body: p.text,
        groupSlug: p.groupSlug || "",
        imageData: p.imageData || null,
        imageCaption: p.imageCaption || "",
        tags: p.tags ?? [],
        likes: p.likes ?? [],
        comments: p.comments ?? [],
        visibility: vis,
        status: p.status || "published",
        at: p.at,
      });
    }

    if (!groupFilter) {
      for (const a of social.listArticles()) {
        if (a.status !== "published" && !mod && a.author !== viewer) continue;
        if (a.groupSlug && !groupVisible(a.groupSlug)) continue;
        const acctVis =
          social.getProfile(a.author)?.privacy?.articles || "public";
        const vis = cleanVis(a.visibility);
        if (!canViewScoped(vis, acctVis, a.author)) continue;
        events.push({
          id: `ART-${a.slug}`,
          eventType: "article",
          slug: a.slug,
          author: a.author,
          title: a.title,
          body: a.summary || a.body.slice(0, 220),
          groupSlug: a.groupSlug || "",
          imageData: a.coverData || null,
          imageCaption: a.title,
          tags: a.tags ?? [],
          likes: a.likes ?? [],
          comments: a.comments ?? [],
          visibility: vis,
          status: a.status,
          href: `/articles/${a.slug}`,
          at: a.updatedAt ?? a.at,
        });
      }
      for (const g of social.listGroups()) {
        if (!canAccessGroup(g, viewer, mod)) continue;
        events.push({
          id: `GRP-${g.slug}`,
          eventType: "group",
          author: g.owner,
          title: `Group created: ${g.name}`,
          body: g.description,
          groupSlug: g.slug,
          tags: [g.category].filter(Boolean),
          href: `/groups/${g.slug}`,
          status: "published",
          at: g.createdAt,
        });
      }
      for (const w of wiki.all().slice(0, 80)) {
        if (w.status !== "approved" && !mod && w.author !== session?.username)
          continue;
        events.push({
          id: `WIKI-${w.id}`,
          eventType: "wiki",
          wikiId: w.id,
          author: w.author,
          title: `${w.kind.toUpperCase()} · ${w.entityId}`,
          body: w.title ? `${w.title} — ${w.body}` : w.body,
          status: w.status,
          imageData: w.mediaData?.startsWith?.("data:image/")
            ? w.mediaData
            : null,
          imageCaption: w.mediaCaption || "",
          href: wikiHrefOf(w),
          at: w.at,
        });
      }
      const record = statusRecord();
      for (const c of record.checks) {
        events.push({
          id: `CHK-${slugify(c.check, "check")}`,
          eventType: "status",
          system: true,
          author: c.report || "System",
          title: c.check,
          body: c.result,
          tags: ["status", "check"],
          status: "verified",
          href: "/status",
          at: toFeedIso(c.date),
        });
      }
      const builtTasks = record.tasks.filter(
        ({ status }) => status === "built",
      );
      builtTasks.forEach((t, idx) => {
        events.push({
          id: `TSK-${t.id}`,
          eventType: "status",
          system: true,
          author: "Works Tour",
          title: t.title,
          body: t.detail,
          tags: ["status", t.milestone],
          status: "built",
          href: "/status#tasks",
          at: new Date(
            Date.parse("2026-12-29T18:00:00.000Z") - idx * 3_600_000,
          ).toISOString(),
        });
      });
    }

    const readEng = (eventId) => {
      const row = settingsTable.get(`SOC_ENG:${eventId}`);
      if (!row?.value) return { reactions: {}, comments: [], flags: [] };
      try {
        const parsed = JSON.parse(row.value);
        return {
          reactions: parsed?.reactions ?? {},
          comments: Array.isArray(parsed?.comments) ? parsed.comments : [],
          flags: Array.isArray(parsed?.flags) ? parsed.flags : [],
        };
      } catch {
        return { reactions: {}, comments: [], flags: [] };
      }
    };
    const allowedKinds = kindFilter
      ? new Set(
          kindFilter
            .split(",")
            .map((k) => k.trim().toLowerCase())
            .filter(Boolean),
        )
      : null;
    const filtered = events
      .filter((e) => !allowedKinds || allowedKinds.has(e.eventType))
      .sort((a, b) => String(b.at ?? "").localeCompare(String(a.at ?? "")))
      .slice(0, 120)
      .map((e) => {
        const eng = readEng(e.id);
        const mergedComments =
          e.eventType === "post" && (e.comments?.length ?? 0) > 0
            ? [...e.comments, ...eng.comments]
            : eng.comments.length
              ? eng.comments
              : (e.comments ?? []);
        return {
          ...e,
          reactions: eng.reactions,
          comments: mergedComments,
          flags: eng.flags,
        };
      });
    return { json: { entries: filtered, total: filtered.length } };
  });

  // Universal engagement endpoint: react, comment, reply, and comment-react
  // on ANY feed activity item (post, article, wiki, group, status).
  router.post(
    "/api/social/feed/:id/engage",
    async ({ req, session, params, body }) => {
      requireSignedIn(req, session);
      const eventId = String(params.id ?? "").slice(0, 120);
      if (!eventId) throw fail(400, "Missing feed item ID.");
      const me = actorName(req, session);
      const eventGroup = groupSlugOfEvent(eventId);
      if (eventGroup && !groupForViewer(eventGroup, me, isModReq(req, session)))
        throw fail(404, "Feed item not found.");
      const key = `SOC_ENG:${eventId}`;
      let cur = { reactions: {}, comments: [] };
      try {
        const row = settingsTable.get(key);
        if (row?.value) {
          const p = JSON.parse(row.value);
          cur = {
            reactions: p?.reactions ?? {},
            comments: Array.isArray(p?.comments) ? p.comments : [],
          };
        }
      } catch {
        // Reset malformed JSON entry safely.
      }
      const action = body?.action;
      if (action === "react") {
        const emoji = String(body?.emoji ?? "");
        if (!ALLOWED_REACTIONS.has(emoji))
          throw fail(400, "Unsupported reaction emoji.");
        const next = { ...(cur.reactions ?? {}) };
        const set = new Set(next[emoji] ?? []);
        if (set.has(me)) set.delete(me);
        else set.add(me);
        if (set.size > 0) next[emoji] = [...set];
        else delete next[emoji];
        cur = { ...cur, reactions: next };
      } else if (action === "comment" || action === "reply") {
        const text = cleanText(body?.text, 800);
        if (!text) throw fail(400, "Write a comment first.");
        const parentId =
          typeof body?.parentId === "string" ? body.parentId.slice(0, 64) : "";
        cur = {
          ...cur,
          comments: [
            ...cur.comments,
            {
              id: makeCommentId(),
              author: me,
              text,
              parentId,
              reactions: {},
              at: new Date().toISOString(),
            },
          ].slice(-120),
        };
      } else if (action === "react-comment") {
        cur = {
          ...cur,
          comments: toggleCommentReaction(cur.comments, {
            commentId: body?.commentId,
            index: Number.isInteger(body?.index) ? body.index : -1,
            emoji: String(body?.emoji ?? ""),
            actor: me,
          }),
        };
      } else if (action === "delete-comment") {
        const cid = String(body?.commentId ?? "");
        const target = cur.comments.find((c) => c.id === cid);
        if (!target) throw fail(404, "Comment not found.");
        if (target.author !== me && !isModReq(req, session))
          throw fail(
            403,
            "Only the comment author or a moderator can delete it.",
          );
        cur = {
          ...cur,
          comments: cur.comments.filter(
            (c) => c.id !== cid && c.parentId !== cid,
          ),
        };
      } else if (action === "flag-comment") {
        const cid = String(body?.commentId ?? "");
        const reason = cleanText(body?.reason, 240) || "Reported for review";
        const idx = cur.comments.findIndex((c) => c.id === cid);
        if (idx < 0) throw fail(404, "Comment not found.");
        const next = cur.comments.slice();
        const prevFlags = Array.isArray(next[idx].flags)
          ? next[idx].flags.filter((f) => f.by !== me)
          : [];
        next[idx] = {
          ...next[idx],
          flags: [
            ...prevFlags,
            { by: me, reason, at: new Date().toISOString() },
          ],
        };
        cur = { ...cur, comments: next };
      } else if (action === "flag") {
        const reason = cleanText(body?.reason, 240) || "Reported for review";
        const prevFlags = Array.isArray(cur.flags)
          ? cur.flags.filter((f) => f.by !== me)
          : [];
        cur = {
          ...cur,
          flags: [
            ...prevFlags,
            { by: me, reason, at: new Date().toISOString() },
          ],
        };
      } else {
        throw fail(400, "Unknown engagement action.");
      }
      await settingsTable.put({ name: key, value: JSON.stringify(cur) });
      void emitMcpEvent(settingsTable, {
        type: `feed.${String(action || "engage").replace(/-/g, "_")}`,
        actor: me || "visitor",
        entityType: "feed",
        entityId: eventId,
        refId: eventId,
        title: `Feed ${action}: ${eventId}`,
        summary: cleanText(body?.text || body?.reason || body?.emoji, 240),
        href: `/community`,
      });
      return { json: { ok: true, id: eventId, ...cur } };
    },
  );

  router.post(
    "/api/social/posts",
    async ({ req, session, body }) => {
      requireSignedIn(req, session);
      checkRate(req, "social-post");
      const text = cleanText(body?.text, 2400);
      if (text.length < 2) throw fail(400, "Write a short message first.");
      const groupSlug = slugify(body?.groupSlug, "");
      if (
        groupSlug &&
        !groupForViewer(
          groupSlug,
          actorName(req, session),
          isModReq(req, session),
        )
      )
        throw fail(404, "Group not found.");
      const imageData = cleanUpload(
        body?.imageData,
        "Post image",
        ALLOWED_IMAGE_RE,
      );
      const post = await social.savePost({
        author: actorName(req, session),
        text,
        kind: "update",
        groupSlug,
        imageData,
        imageCaption: cleanText(body?.imageCaption, 140),
        tags: cleanTags(body?.tags),
        visibility:
          body?.visibility === "members" || body?.visibility === "private"
            ? body.visibility
            : "public",
        likes: [],
        comments: [],
        status: "published",
        at: new Date().toISOString(),
      });
      void emitMcpEvent(settingsTable, {
        type: "post.created",
        actor: post.author,
        entityType: "post",
        entityId: post.id,
        refId: post.id,
        title: "New community post",
        summary: post.text,
        href: `/community/post/${encodeURIComponent(post.id)}`,
      });
      return { status: 201, json: { ok: true, post } };
    },
    { maxBytes: UPLOAD_REQUEST_BYTES },
  );

  router.post(
    "/api/social/posts/:id",
    async ({ req, session, params, body }) => {
      requireSignedIn(req, session);
      const post = social.getPost(params.id);
      if (!post) throw fail(404, "Post not found.");
      const me = actorName(req, session);
      const mod = isModReq(req, session);
      const action = body?.action;
      if (action === "like") {
        const likes = new Set(post.likes ?? []);
        if (likes.has(me)) likes.delete(me);
        else likes.add(me);
        const saved = await social.savePost({ ...post, likes: [...likes] });
        return { json: { ok: true, post: saved } };
      }
      if (action === "comment") {
        const text = cleanText(body?.text, 800);
        if (text.length < 1) throw fail(400, "Comment cannot be empty.");
        const comments = [
          ...(post.comments ?? []),
          {
            id: makeCommentId(),
            author: me,
            text,
            reactions: {},
            at: new Date().toISOString(),
          },
        ].slice(-100);
        const saved = await social.savePost({ ...post, comments });
        void emitMcpEvent(settingsTable, {
          type: "post.comment",
          actor: me,
          entityType: "post",
          entityId: post.id,
          refId: post.id,
          title: `Comment on ${post.id}`,
          summary: text,
          href: `/community/post/${encodeURIComponent(post.id)}`,
        });
        return { json: { ok: true, post: saved } };
      }
      if (action === "react") {
        const comments = toggleCommentReaction(post.comments, {
          commentId: body?.commentId,
          index: Number.isInteger(body?.index) ? body.index : -1,
          emoji: String(body?.emoji ?? ""),
          actor: me,
        });
        const saved = await social.savePost({ ...post, comments });
        return { json: { ok: true, post: saved } };
      }
      if (action === "delete-comment") {
        const cid = String(body?.commentId ?? "");
        const target = (post.comments ?? []).find((c) => c.id === cid);
        if (!target) throw fail(404, "Comment not found.");
        if (target.author !== me && !mod)
          throw fail(
            403,
            "Only the comment author or a moderator can delete it.",
          );
        const comments = (post.comments ?? []).filter(
          (c) => c.id !== cid && c.parentId !== cid,
        );
        return {
          json: {
            ok: true,
            post: await social.savePost({ ...post, comments }),
          },
        };
      }
      if (action === "flag-comment") {
        const cid = String(body?.commentId ?? "");
        const reason = cleanText(body?.reason, 240) || "Reported for review";
        const prev = post.comments ?? [];
        const idx = prev.findIndex((c) => c.id === cid);
        if (idx < 0) throw fail(404, "Comment not found.");
        const next = prev.slice();
        const prevFlags = Array.isArray(next[idx].flags)
          ? next[idx].flags.filter((f) => f.by !== me)
          : [];
        next[idx] = {
          ...next[idx],
          flags: [
            ...prevFlags,
            { by: me, reason, at: new Date().toISOString() },
          ],
        };
        return {
          json: {
            ok: true,
            post: await social.savePost({ ...post, comments: next }),
          },
        };
      }
      if (action === "privacy") {
        if (post.author !== me && !mod)
          throw fail(403, "Only the author or a moderator can change privacy.");
        const visibility =
          body?.visibility === "members" || body?.visibility === "private"
            ? body.visibility
            : "public";
        const saved = await social.savePost({
          ...post,
          visibility,
          updatedAt: new Date().toISOString(),
        });
        return { json: { ok: true, post: saved } };
      }
      if (action === "edit") {
        if (post.author !== me && !mod)
          throw fail(403, "Only the author or a moderator can edit this post.");
        const text = cleanText(body?.text, 2400);
        if (text.length < 2) throw fail(400, "Post text is too short.");
        const visibility =
          body?.visibility === "members" ||
          body?.visibility === "private" ||
          body?.visibility === "public"
            ? body.visibility
            : post.visibility || "public";
        const saved = await social.savePost({
          ...post,
          text,
          visibility,
          updatedAt: new Date().toISOString(),
        });
        return { json: { ok: true, post: saved } };
      }
      if (action === "delete") {
        if (post.author !== me && !mod)
          throw fail(
            403,
            "Only the author or a moderator can delete this post.",
          );
        await social.dropPost(params.id);
        return { json: { ok: true, deleted: params.id } };
      }
      throw fail(400, "Unknown post action.");
    },
  );

  // ---- Groups ----
  router.get("/api/social/groups", ({ req, session }) => ({
    json: {
      groups: social
        .listGroups()
        .filter((group) =>
          canAccessGroup(group, session?.username, isModReq(req, session)),
        ),
    },
  }));

  router.post("/api/social/groups", async ({ req, session, body }) => {
    requireSignedIn(req, session);
    const name = cleanText(body?.name, 80);
    if (name.length < 3) throw fail(400, "Group name must be 3+ characters.");
    const slug = slugify(body?.slug || name);
    if (social.getGroup(slug))
      throw fail(409, "A group with that name exists.");
    const owner = actorName(req, session);
    const group = await social.saveGroup({
      slug,
      name,
      description: cleanText(body?.description, 500),
      category: cleanText(body?.category, 40) || "Textile & Garment",
      owner,
      moderators: [owner],
      members: [owner],
      visibility: body?.visibility === "private" ? "private" : "public",
      createdAt: new Date().toISOString(),
    });
    void emitMcpEvent(settingsTable, {
      type: "group.created",
      actor: owner,
      entityType: "group",
      entityId: group.slug,
      refId: group.slug,
      title: `Group created: ${group.name}`,
      summary: group.description,
      href: `/groups/${group.slug}`,
    });
    return { status: 201, json: { ok: true, group } };
  });

  router.post(
    "/api/social/groups/:slug",
    async ({ req, session, params, body }) => {
      requireSignedIn(req, session);
      const g = social.getGroup(params.slug);
      if (!g) throw fail(404, "Group not found.");
      const me = actorName(req, session);
      const isAdminOrOwner =
        isModReq(req, session) ||
        g.owner === me ||
        (g.moderators ?? []).includes(me);
      const action = body?.action;
      if (action === "join") {
        const members = [...new Set([...(g.members ?? []), me])];
        return {
          json: { ok: true, group: await social.saveGroup({ ...g, members }) },
        };
      }
      if (action === "leave") {
        const members = (g.members ?? []).filter((m) => m !== me);
        return {
          json: { ok: true, group: await social.saveGroup({ ...g, members }) },
        };
      }
      if (action === "update") {
        if (!isAdminOrOwner)
          throw fail(403, "Only group managers can update this group.");
        const next = await social.saveGroup({
          ...g,
          name: cleanText(body?.name, 80) || g.name,
          description:
            typeof body?.description === "string"
              ? cleanText(body.description, 500)
              : g.description,
        });
        return { json: { ok: true, group: next } };
      }
      if (action === "promote" || action === "demote") {
        if (!isModReq(req, session) && g.owner !== me)
          throw fail(403, "Only the group owner or an admin can change roles.");
        const target = String(body?.username ?? "")
          .trim()
          .toLowerCase();
        if (!target) throw fail(400, "Username required.");
        const mods = new Set(g.moderators ?? []);
        if (action === "promote") mods.add(target);
        else if (target !== g.owner) mods.delete(target);
        const members =
          action === "promote"
            ? [...new Set([...(g.members ?? []), target])]
            : (g.members ?? []);
        return {
          json: {
            ok: true,
            group: await social.saveGroup({
              ...g,
              moderators: [...mods],
              members,
            }),
          },
        };
      }
      if (action === "kick") {
        if (!isAdminOrOwner)
          throw fail(403, "Only group managers can remove members.");
        const target = String(body?.username ?? "")
          .trim()
          .toLowerCase();
        if (!target || target === g.owner)
          throw fail(400, "Cannot remove the group owner.");
        return {
          json: {
            ok: true,
            group: await social.saveGroup({
              ...g,
              members: (g.members ?? []).filter((m) => m !== target),
              moderators: (g.moderators ?? []).filter((m) => m !== target),
            }),
          },
        };
      }
      if (action === "delete") {
        if (!isModReq(req, session) && g.owner !== me)
          throw fail(
            403,
            "Only the group owner or an admin can delete this group.",
          );
        await social.dropGroup(g.slug);
        return { json: { ok: true, deleted: g.slug } };
      }
      throw fail(400, "Unknown group action.");
    },
  );

  // ---- Journal Articles ----
  const canReadArticle = (a, req, session) => {
    const mod = req && isModReq(req, session);
    const viewer = session?.username || "";
    if (a.groupSlug && !groupForViewer(a.groupSlug, viewer, mod)) return false;
    if (mod || (viewer && viewer === a.author)) return true;
    if (a.status !== "published") return false;
    const rank = { public: 0, members: 1, private: 2 };
    const itemVis = a.visibility || "public";
    const acctVis = social.getProfile(a.author)?.privacy?.articles || "public";
    const eff =
      (rank[itemVis] ?? 0) >= (rank[acctVis] ?? 0) ? itemVis : acctVis;
    if (eff === "private") return false;
    if (eff === "members") return Boolean(viewer);
    return true;
  };
  router.get("/api/social/articles", ({ req, session }) => {
    const list = social
      .listArticles()
      .filter((a) => canReadArticle(a, req, session));
    return { json: { articles: list } };
  });

  router.get("/api/social/articles/:slug", ({ req, session, params }) => {
    const a = social.getArticle(params.slug);
    if (!a) throw fail(404, "Article not found.");
    if (!canReadArticle(a, req, session))
      throw fail(
        403,
        a.status !== "published"
          ? "This article is awaiting moderation."
          : "This article is restricted by privacy settings.",
      );
    return { json: { article: a } };
  });

  router.post(
    "/api/social/articles",
    async ({ req, session, body }) => {
      requireSignedIn(req, session);
      const title = cleanText(body?.title, 140);
      const content = cleanText(body?.body, 16000);
      if (title.length < 4)
        throw fail(400, "Title must be at least 4 characters.");
      if (content.length < 20)
        throw fail(400, "Article content must be at least 20 characters.");
      const me = actorName(req, session);
      const mod = isModReq(req, session);
      const groupSlug = slugify(body?.groupSlug, "");
      if (groupSlug && !groupForViewer(groupSlug, me, mod))
        throw fail(404, "Group not found.");
      const existing = body?.slug ? social.getArticle(body.slug) : null;
      if (existing && existing.author !== me && !mod)
        throw fail(
          403,
          "Only the author or a moderator can edit this article.",
        );
      if (existing && existing.status === "published" && !mod)
        throw fail(403, "Published articles require moderator access to edit.");
      const coverData = body?.coverData
        ? cleanUpload(body.coverData, "Cover image", ALLOWED_IMAGE_RE)
        : (existing?.coverData ?? null);
      const now = new Date().toISOString();
      const status = mod
        ? body?.status === "draft"
          ? "draft"
          : "published"
        : body?.status === "draft"
          ? "draft"
          : "pending";
      const article = await social.saveArticle({
        slug: existing?.slug || slugify(title),
        title,
        summary: cleanText(body?.summary, 280) || content.slice(0, 180),
        body: content,
        author: existing?.author || me,
        groupSlug,
        tags: cleanTags(body?.tags),
        visibility:
          body?.visibility === "members" || body?.visibility === "private"
            ? body.visibility
            : existing?.visibility || "public",
        coverData,
        status,
        moderatorNote: existing?.moderatorNote || "",
        likes: existing?.likes ?? [],
        comments: existing?.comments ?? [],
        at: existing?.at || now,
        updatedAt: now,
      });
      void emitMcpEvent(settingsTable, {
        type: existing ? "article.updated" : "article.created",
        actor: me,
        entityType: "article",
        entityId: article.slug,
        refId: article.slug,
        title: article.title,
        summary: article.summary,
        href: `/articles/${article.slug}`,
      });
      return { status: existing ? 200 : 201, json: { ok: true, article } };
    },
    { maxBytes: UPLOAD_REQUEST_BYTES },
  );

  router.post(
    "/api/social/articles/:slug/action",
    async ({ req, session, params, body }) => {
      requireSignedIn(req, session);
      const a = social.getArticle(params.slug);
      if (!a) throw fail(404, "Article not found.");
      const me = actorName(req, session);
      const mod = isModReq(req, session);
      const action = body?.action;
      if (action === "like") {
        const likes = new Set(a.likes ?? []);
        if (likes.has(me)) likes.delete(me);
        else likes.add(me);
        return {
          json: {
            ok: true,
            article: await social.saveArticle({ ...a, likes: [...likes] }),
          },
        };
      }
      if (action === "comment") {
        const text = cleanText(body?.text, 1000);
        if (!text) throw fail(400, "Write a comment first.");
        const comments = [
          ...(a.comments ?? []),
          {
            id: makeCommentId(),
            author: me,
            text,
            reactions: {},
            at: new Date().toISOString(),
          },
        ].slice(-100);
        void emitMcpEvent(settingsTable, {
          type: "article.comment",
          actor: me,
          entityType: "article",
          entityId: a.slug,
          refId: a.slug,
          title: `Comment on ${a.title}`,
          summary: text,
          href: `/articles/${a.slug}`,
        });
        return {
          json: {
            ok: true,
            article: await social.saveArticle({ ...a, comments }),
          },
        };
      }
      if (action === "react") {
        const comments = toggleCommentReaction(a.comments, {
          commentId: body?.commentId,
          index: Number.isInteger(body?.index) ? body.index : -1,
          emoji: String(body?.emoji ?? ""),
          actor: me,
        });
        return {
          json: {
            ok: true,
            article: await social.saveArticle({ ...a, comments }),
          },
        };
      }
      if (action === "approve" || action === "reject") {
        requireMod(req, session);
        const status = action === "approve" ? "published" : "rejected";
        return {
          json: {
            ok: true,
            article: await social.saveArticle({
              ...a,
              status,
              moderatorNote: cleanText(body?.moderatorNote, 400),
              updatedAt: new Date().toISOString(),
            }),
          },
        };
      }
      if (action === "delete") {
        if (!mod && (a.author !== me || a.status === "published"))
          throw fail(403, "Only moderators can remove published articles.");
        await social.dropArticle(a.slug);
        return { json: { ok: true, deleted: a.slug } };
      }
      throw fail(400, "Unknown article action.");
    },
  );

  // ---- Direct Messaging & Group Chat ----
  router.get("/api/social/messages", ({ req, session }) => {
    requireSignedIn(req, session);
    const me = actorName(req, session);
    const url = new URL(req.url, "http://localhost");
    const peer = String(url.searchParams.get("with") || "").toLowerCase();
    const groupSlug = slugify(url.searchParams.get("group") || "", "");
    if (groupSlug && !groupForViewer(groupSlug, me, isModReq(req, session)))
      throw fail(404, "Group not found.");
    const all = social.listMessages();
    const visible = all.filter((m) => {
      if (groupSlug) return m.groupSlug === groupSlug;
      if (peer)
        return (
          !m.groupSlug &&
          ((m.from === me && m.to === peer) || (m.from === peer && m.to === me))
        );
      return m.from === me || m.to === me;
    });
    const peers = new Set();
    for (const m of all) {
      if (m.groupSlug) continue;
      if (m.from === me && m.to) peers.add(m.to);
      if (m.to === me && m.from) peers.add(m.from);
    }
    return {
      json: {
        messages: visible.slice(-150),
        conversations: [...peers].sort(),
      },
    };
  });

  router.post(
    "/api/social/messages",
    async ({ req, session, body }) => {
      requireSignedIn(req, session);
      const from = actorName(req, session);
      const text = cleanText(body?.text, 1500);
      const groupSlug = slugify(body?.groupSlug, "");
      const to = String(body?.to ?? "")
        .trim()
        .toLowerCase();
      if (!groupSlug && !to)
        throw fail(400, "Specify a recipient username or group channel.");
      if (groupSlug && !groupForViewer(groupSlug, from, isModReq(req, session)))
        throw fail(404, "Group not found.");
      if (!groupSlug) {
        const accounts = auth?.publicAccounts ? auth.publicAccounts() : [];
        const recipient = accounts.find((a) => a.username.toLowerCase() === to);
        if (!recipient) throw fail(404, "Select a registered user to message.");
        const recPriv = social.getProfile(recipient.username).privacy || {};
        if (recPriv.messages === "private" && !isModReq(req, session))
          throw fail(403, "This member has disabled direct messages.");
      }
      if (text.length < 1 && !body?.imageData)
        throw fail(400, "Write a message or attach an image.");
      const imageData = body?.imageData
        ? cleanUpload(body.imageData, "Attachment", ALLOWED_IMAGE_RE)
        : null;
      const message = await social.saveMessage({
        from,
        to: groupSlug ? "" : to,
        groupSlug,
        text,
        imageData,
        imageCaption: cleanText(body?.imageCaption, 120),
        at: new Date().toISOString(),
      });
      void emitMcpEvent(settingsTable, {
        type: "message.created",
        actor: from,
        entityType: "message",
        entityId: message.id,
        refId: message.groupSlug || message.to,
        title: message.groupSlug
          ? `Group chat: ${message.groupSlug}`
          : `DM to ${message.to}`,
        summary: message.text || message.imageCaption,
        href: message.groupSlug ? `/groups/${message.groupSlug}` : `/messages`,
      });
      return { status: 201, json: { ok: true, message } };
    },
    { maxBytes: UPLOAD_REQUEST_BYTES },
  );

  router.get("/api/social/unread", ({ req, session }) => {
    requireSignedIn(req, session);
    const me = actorName(req, session);
    const since = getReadAt(me);
    const myGroups = new Set(
      social
        .listGroups()
        .filter((g) => (g.members ?? []).includes(me))
        .map((g) => g.slug),
    );
    const unreadMessages = social.listMessages().filter((m) => {
      if (m.from === me) return false;
      if (since && String(m.at ?? "") <= since) return false;
      if (m.groupSlug) return myGroups.has(m.groupSlug);
      return m.to === me;
    }).length;
    const mod = isModReq(req, session);
    const unreadPending = mod
      ? wiki.all().filter((w) => w.status === "pending").length +
        social.listArticles().filter((a) => a.status === "pending").length
      : 0;
    return { json: { unreadMessages, unreadPending } };
  });

  router.post("/api/social/messages/read", async ({ req, session }) => {
    requireSignedIn(req, session);
    const me = actorName(req, session);
    const at = new Date().toISOString();
    await setReadAt(me, at);
    return { json: { ok: true, readAt: at } };
  });

  router.post(
    "/api/social/messages/:id",
    async ({ req, session, params, body }) => {
      requireSignedIn(req, session);
      const me = actorName(req, session);
      const mod = isModReq(req, session);
      const existing = social.listMessages().find((m) => m.id === params.id);
      if (!existing) throw fail(404, "Message not found.");
      if (existing.from !== me && !mod)
        throw fail(403, "You can only edit or delete your own messages.");
      if (body?.action === "delete") {
        await social.dropMessage(params.id);
        return { json: { ok: true, deleted: params.id } };
      }
      if (body?.action === "edit") {
        const text = cleanText(body?.text, 1500);
        if (!text) throw fail(400, "Message cannot be empty.");
        const saved = await social.saveMessage({
          ...existing,
          text,
          editedAt: new Date().toISOString(),
        });
        return { json: { ok: true, message: saved } };
      }
      throw fail(400, "Unknown message action.");
    },
  );

  return {
    getArticle(slug) {
      const article = social.getArticle(slug);
      return article?.slug === slug && canReadArticle(article) ? article : null;
    },
    getGroup(slug) {
      const group = social.getGroup(slug);
      return group?.slug === slug && canAccessGroup(group, "") ? group : null;
    },
    getPublicAccount(username) {
      const account = accountFor(username.toLowerCase());
      if (!account) return null;
      const profile = social.getProfile(account.username);
      if (profile.publicProfile === false) return null;
      return {
        username: account.username,
        name: account.name || account.username,
        headline: profile.headline || "",
        bio: profile.bio || "",
      };
    },
    async getCertificate(id) {
      const { certificate } = (await lookupCertificate(id)) ?? {};
      if (!certificate) return null;
      // Privacy can change during the cache lifetime.
      const profile = social.getProfile(certificate.username);
      return profile.publicProfile && profile.privacy.certificates === "public"
        ? certificate
        : null;
    },
  };
}
