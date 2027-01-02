// Community, public feedback, Object Library API & admin mount.
// Cache/changelog helpers live in library-cache.js, library routes in
// library-routes.js and admin routes in admin-community-routes.js.
import { providerSettings } from "./admin-ai.js";
import { randomUUID } from "node:crypto";
import { freeFloorsOf } from "./config.js";
import { fail } from "./router.js";
import { buildLibraryCache } from "./library-cache.js";
import { mountLibraryRoutes } from "./library-routes.js";
import { mountAdminCommunityRoutes } from "./admin-community-routes.js";
import { mountSupportChatRoute } from "./support-chat.js";
import { mountSeoRoutes } from "./seo-routes.js";
import { mountCommunityHubRoutes } from "./community-hub-routes.js";
import { emitMcpEvent } from "./mcp-hooks.js";
import {
  UPLOAD_LIMIT_BYTES,
  UPLOAD_LIMIT_TEXT,
  UPLOAD_REQUEST_BYTES,
} from "../shared/upload-limit.js";

const ALLOWED_IMAGE_RE =
  /^data:image\/(png|jpe?g|webp|gif);base64,[A-Za-z0-9+/=]+$/;
const FEEDBACK_SOURCES = new Set(["website", "app", "library"]);
const FEEDBACK_CATEGORIES = new Set([
  "general",
  "bug",
  "ui",
  "accuracy",
  "feature",
  "access",
  "sales",
]);

const PLATFORM_DEFAULTS = Object.freeze({
  supportEnabled: true,
  whatsappNumber: "",
  whatsappMessage:
    "Hello Works Tour support, I have a question about the platform.",
  supportLabel: "Live Support",
  supportHours: "Sat–Thu · 09:00–18:00 BST",
  feedbackEnabled: true,
  libraryEnabled: true,
  public3dEnabled: true,
  brand: "Works Tour",
  tagline:
    "Interactive 3D industrial clusters, digital twin floors and live library.",
  get aiEndpoint() {
    return process.env.PARK_AI_BASE_URL || "";
  },
  get aiModel() {
    return process.env.PARK_AI_MODEL || "gpt-4o-mini";
  },
  aiFallback: "floor-notes",
});
const SETTING_KEYS = {
  supportEnabled: "UI_SUPPORT_ENABLED",
  whatsappNumber: "UI_WHATSAPP_NUMBER",
  whatsappMessage: "UI_WHATSAPP_MESSAGE",
  supportLabel: "UI_SUPPORT_LABEL",
  supportHours: "UI_SUPPORT_HOURS",
  feedbackEnabled: "UI_FEEDBACK_ENABLED",
  libraryEnabled: "UI_LIBRARY_ENABLED",
  public3dEnabled: "UI_PUBLIC_3D_ENABLED",
  brand: "UI_SITE_BRAND",
  tagline: "UI_TAGLINE",
  aiEndpoint: "PARK_AI_BASE_URL",
  aiModel: "PARK_AI_MODEL",
  aiFallback: "PARK_AI_FALLBACK",
};

const cleanText = (v, max = 2000) =>
  typeof v === "string" ? v.trim().slice(0, max) : "";
const cleanWhatsapp = (v) =>
  String(v ?? "")
    .replace(/[^\d]/g, "")
    .slice(0, 15);
export const decodedDataUrlBytes = (value) => {
  const comma = value.indexOf(",");
  if (comma < 0) return 0;
  const encoded = value.slice(comma + 1);
  const padding = encoded.endsWith("==") ? 2 : encoded.endsWith("=") ? 1 : 0;
  return Math.max(0, Math.floor((encoded.length * 3) / 4) - padding);
};

export const cleanUpload = (value, label, re) => {
  if (value === undefined || value === null || value === "") return null;
  if (typeof value !== "string")
    throw fail(400, `${label} must be valid data.`);
  if (!re.test(value)) throw fail(400, `${label} file type is not permitted.`);
  if (decodedDataUrlBytes(value) > UPLOAD_LIMIT_BYTES)
    throw fail(413, `${label} exceeds the ${UPLOAD_LIMIT_TEXT} limit.`);
  return value;
};

export function createRateLimiter({ limit = 10, windowMs = 60_000 } = {}) {
  const recent = new Map();
  return (key, scope = "default") => {
    const now = Date.now();
    const bucketKey = `${scope}:${key}`;
    const list = (recent.get(bucketKey) ?? []).filter(
      (at) => now - at < windowMs,
    );
    if (list.length >= limit)
      throw fail(429, "Too many submissions. Please wait a minute.");
    list.push(now);
    // A busy day must not leave one entry behind for every visitor.
    if (recent.size >= 1000)
      for (const [name, times] of recent)
        if (now - times.at(-1) >= windowMs) recent.delete(name);
    recent.set(bucketKey, list);
  };
}

export function createPlatformSettings(
  keptSettings,
  features = {},
  persistent = false,
) {
  const readBool = (k, fb) => {
    const r = keptSettings.get(SETTING_KEYS[k]);
    return r ? r.value === "true" || r.value === "1" : fb;
  };
  const readStr = (k, fb, max = 200) => {
    const r = keptSettings.get(SETTING_KEYS[k]);
    return r ? r.value.slice(0, max) : fb;
  };
  const current = () => ({
    supportEnabled:
      features["live-support"] !== false &&
      readBool("supportEnabled", PLATFORM_DEFAULTS.supportEnabled),
    whatsappNumber: cleanWhatsapp(
      readStr("whatsappNumber", PLATFORM_DEFAULTS.whatsappNumber, 24),
    ),
    whatsappMessage: readStr(
      "whatsappMessage",
      PLATFORM_DEFAULTS.whatsappMessage,
      240,
    ),
    supportLabel: readStr("supportLabel", PLATFORM_DEFAULTS.supportLabel, 40),
    supportHours: readStr("supportHours", PLATFORM_DEFAULTS.supportHours, 80),
    feedbackEnabled:
      features.feedback !== false &&
      readBool("feedbackEnabled", PLATFORM_DEFAULTS.feedbackEnabled),
    libraryEnabled:
      features.library !== false &&
      readBool("libraryEnabled", PLATFORM_DEFAULTS.libraryEnabled),
    public3dEnabled: readBool(
      "public3dEnabled",
      PLATFORM_DEFAULTS.public3dEnabled,
    ),
    brand: readStr("brand", PLATFORM_DEFAULTS.brand, 48),
    tagline: readStr("tagline", PLATFORM_DEFAULTS.tagline, 200),
    aiEndpoint: readStr("aiEndpoint", PLATFORM_DEFAULTS.aiEndpoint, 300),
    aiModel: readStr("aiModel", PLATFORM_DEFAULTS.aiModel, 120),
    aiFallback: ["floor-notes", "disabled"].includes(
      readStr("aiFallback", PLATFORM_DEFAULTS.aiFallback, 30),
    )
      ? readStr("aiFallback", PLATFORM_DEFAULTS.aiFallback, 30)
      : PLATFORM_DEFAULTS.aiFallback,
  });
  const ai = providerSettings(keptSettings, current, persistent);
  return {
    ai,
    get: current,
    public: () => {
      const { aiEndpoint, aiModel, ...safe } = current();
      return safe;
    },
    async set(patch = {}) {
      const put = [],
        drop = [];
      ai.stage(patch, put, drop);
      const b = (k) =>
        typeof patch[k] === "boolean" &&
        put.push({ name: SETTING_KEYS[k], value: String(patch[k]) });
      const s = (k, max, fn = (v) => v) =>
        typeof patch[k] === "string" &&
        put.push({ name: SETTING_KEYS[k], value: fn(patch[k]).slice(0, max) });
      [
        "supportEnabled",
        "feedbackEnabled",
        "libraryEnabled",
        "public3dEnabled",
      ].forEach(b);
      s("whatsappNumber", 15, cleanWhatsapp);
      s("whatsappMessage", 240, (v) => v.trim());
      s("supportLabel", 40, (v) => v.trim() || PLATFORM_DEFAULTS.supportLabel);
      s("supportHours", 80, (v) => v.trim());
      s("brand", 48, (v) => v.trim() || PLATFORM_DEFAULTS.brand);
      s("tagline", 200, (v) => v.trim() || PLATFORM_DEFAULTS.tagline);
      s("aiEndpoint", 300, (v) => v.trim());
      s("aiModel", 120, (v) => v.trim() || PLATFORM_DEFAULTS.aiModel);
      if (["floor-notes", "disabled"].includes(patch.aiFallback))
        s("aiFallback", 30, (v) => v);
      if (put.length || drop.length) await keptSettings.apply({ put, drop });
      return current();
    },
  };
}

export function communityRoutes(
  router,
  {
    clientOf,
    platform,
    feedback,
    wiki,
    readStatus,
    settings,
    settingsTable,
    auth,
    activity,
    admin,
    features = {},
    config,
  },
) {
  let cache = null;
  async function getLibrary() {
    if (!platform.get().libraryEnabled)
      throw fail(404, "The library is switched off.");
    const snapshot = await readStatus();
    if (
      !cache ||
      cache.revision !== snapshot.inventoryRevision ||
      cache.statusRev !== (snapshot.revision ?? "")
    )
      cache = buildLibraryCache(snapshot);
    return cache;
  }

  router.get("/api/me/access", ({ req, session }) => {
    const isAdmin = Boolean(admin?.of?.(req));
    return {
      json: {
        signedIn: Boolean(session),
        isAdmin,
        role: session?.role ?? (isAdmin ? "admin" : "visitor"),
        canModerate: Boolean(isAdmin || session?.canModerate),
        username: session?.username ?? null,
        grants: session?.grants ?? [],
        freeFloors: freeFloorsOf(settings.access()),
        public3dEnabled: Boolean(platform.get().public3dEnabled),
      },
    };
  });

  // Each visitor has a limit of their own: through the tunnel they all reach
  // this server from one address, so the limit goes by the visitor's.
  const limit = createRateLimiter(),
    checkRate = (req, scope) => limit(clientOf(req), scope);

  router.post(
    "/api/feedback",
    async ({ req, session, body }) => {
      if (!platform.get().feedbackEnabled)
        throw fail(404, "Feedback is switched off.");
      checkRate(req, "feedback");
      const message = cleanText(body.message, 3000);
      if (message.length < 3)
        throw fail(
          400,
          "Please write a short message (at least 3 characters).",
        );
      const context =
        body.context &&
        typeof body.context === "object" &&
        !Array.isArray(body.context)
          ? Object.fromEntries(
              Object.entries(body.context)
                .slice(0, 12)
                .map(([k, v]) => [
                  String(k).slice(0, 32),
                  String(v ?? "").slice(0, 160),
                ]),
            )
          : {};
      const isAdmin = Boolean(admin?.of?.(req));
      const entry = {
        id: "FB-" + randomUUID().slice(0, 8).toUpperCase(),
        source: FEEDBACK_SOURCES.has(body.source) ? body.source : "website",
        username: session?.username ?? (isAdmin ? "admin" : null),
        category: FEEDBACK_CATEGORIES.has(body.category)
          ? body.category
          : "general",
        name:
          cleanText(body.name, 80) ||
          session?.name ||
          session?.username ||
          (isAdmin ? "admin" : "Anonymous"),
        email: cleanText(body.email, 160),
        message,
        context,
        imageData: cleanUpload(
          body.imageData,
          "Attached image",
          ALLOWED_IMAGE_RE,
        ),
        screenshotData: cleanUpload(
          body.screenshotData,
          "Screenshot",
          ALLOWED_IMAGE_RE,
        ),
        state: "open",
        note: "",
        at: new Date().toISOString(),
      };
      await feedback.put(entry);
      if (settingsTable) {
        void emitMcpEvent(settingsTable, {
          type: "feedback.created",
          actor: session?.username || entry.name || "visitor",
          entityType: "feedback",
          entityId: entry.id,
          refId: entry.id,
          title: `Feedback (${entry.category})`,
          summary: entry.message,
          href: "/admin",
        });
      }
      return {
        status: 201,
        json: { ok: true, id: entry.id, at: entry.at },
      };
    },
    { maxBytes: UPLOAD_REQUEST_BYTES },
  );

  const getDocument = mountLibraryRoutes(router, {
    getLibrary,
    wiki,
    settings,
    settingsTable,
    platform,
    admin,
    cleanText,
    cleanUpload,
  });
  mountSeoRoutes(router, { getLibrary });
  mountSupportChatRoute(router, { platform, checkRate, cleanText });
  const hub =
    settingsTable &&
    mountCommunityHubRoutes(router, {
      auth,
      activity,
      wiki,
      admin,
      settingsTable,
      cleanText,
      cleanUpload,
      checkRate,
    });
  mountAdminCommunityRoutes(router, {
    platform,
    feedback,
    wiki,
    features,
    config,
    settingsTable,
  });
  return {
    ...hub,
    getDocument,
    libraryEnabled: () => platform.get().libraryEnabled,
    getLibrary: () => cache ?? getLibrary(),
  };
}
