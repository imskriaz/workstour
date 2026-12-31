// Admin-only routes for support settings, feedback inbox & wiki moderation.
import { fail } from "./router.js";

import { adminSettingCatalog } from "./config.js";

const FEEDBACK_STATES = new Set(["open", "reviewed", "resolved"]);
const WIKI_STATUSES = new Set(["pending", "approved", "rejected"]);

export function mountAdminCommunityRoutes(
  router,
  { platform, feedback, wiki, features = {}, config },
) {
  router.get(
    "/api/admin/config",
    () => ({
      json: {
        settings: adminSettingCatalog(config),
        platform: platform.get(),
        communication: platform.ai.state(),
        features,
      },
    }),
    { admin: true },
  );
  router.get(
    "/api/admin/support",
    () => ({
      json: {
        settings: platform.get(),
        serverFeatures: features,
        communication: platform.ai.state(),
      },
    }),
    { admin: true },
  );
  router.post(
    "/api/admin/support",
    async ({ body }) => ({
      json: {
        ok: true,
        settings: await platform.set(body ?? {}),
        communication: platform.ai.state(),
        serverFeatures: features,
      },
    }),
    { admin: true },
  );
  for (const action of ["models", "test"])
    router.post(
      "/api/admin/ai/" + action,
      async ({ body, signal }) => ({
        json: await platform.ai.probe(action, body ?? {}, signal),
      }),
      { admin: true },
    );
  router.get(
    "/api/admin/feedback",
    ({ req }) => {
      const url = new URL(req.url, "http://localhost");
      const state = url.searchParams.get("state") || "";
      const source = url.searchParams.get("source") || "";
      const all = feedback.all();
      return {
        json: {
          entries: all
            .filter((e) => !state || e.state === state)
            .filter((e) => !source || e.source === source)
            .sort((a, b) => b.at.localeCompare(a.at)),
          openCount: all.filter((e) => e.state === "open").length,
          total: all.length,
        },
      };
    },
    { admin: true },
  );
  router.post(
    "/api/admin/feedback/:id",
    async ({ params, body }) => {
      const existing = feedback.get(params.id);
      if (!existing) throw fail(404, "Feedback entry not found.");
      if (body.delete === true) {
        await feedback.drop(params.id);
        return { json: { ok: true, deleted: params.id } };
      }
      const next = {
        ...existing,
        state: FEEDBACK_STATES.has(body.state) ? body.state : existing.state,
        note:
          typeof body.note === "string"
            ? body.note.slice(0, 600)
            : existing.note,
      };
      await feedback.put(next);
      return { json: { ok: true, entry: next } };
    },
    { admin: true },
  );
  router.get(
    "/api/admin/wiki",
    ({ req }) => {
      const url = new URL(req.url, "http://localhost");
      const status = url.searchParams.get("status") || "";
      const kind = url.searchParams.get("kind") || "";
      const all = wiki.all();
      return {
        json: {
          entries: all
            .filter((e) => !status || e.status === status)
            .filter((e) => !kind || e.kind === kind)
            .sort((a, b) => b.at.localeCompare(a.at)),
          pendingCount: all.filter((e) => e.status === "pending").length,
          total: all.length,
        },
      };
    },
    { admin: true },
  );
  router.post(
    "/api/admin/wiki/:id",
    async ({ params, body }) => {
      const existing = wiki.get(params.id);
      if (!existing) throw fail(404, "Library entry not found.");
      if (body.delete === true) {
        await wiki.drop(params.id);
        return { json: { ok: true, deleted: params.id } };
      }
      const next = {
        ...existing,
        status: WIKI_STATUSES.has(body.status) ? body.status : existing.status,
        moderatorNote:
          typeof body.moderatorNote === "string"
            ? body.moderatorNote.slice(0, 600)
            : existing.moderatorNote,
      };
      await wiki.put(next);
      return { json: { ok: true, entry: next } };
    },
    { admin: true },
  );
}
