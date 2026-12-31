// Zero-migration persistence helper for user profiles, social feed posts,
// groups, journal articles and direct/group messages stored inside
// records.settings (works identically across memory, PostgreSQL and Redis).
import { randomUUID } from "node:crypto";

const PREFIX = Object.freeze({
  profile: "USER_PROFILE:",
  post: "SOC_POST:",
  group: "SOC_GROUP:",
  article: "SOC_ARTICLE:",
  message: "SOC_DM:",
});

const safeParse = (raw, fallback) => {
  try {
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

export const slugify = (text, fallback = "item") =>
  String(text ?? "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64) || fallback;

const PRIVACY_SCOPES = new Set(["public", "members", "private"]);

export const DEFAULT_PRIVACY = Object.freeze({
  activity: "public",
  contributions: "public",
  articles: "public",
  groups: "public",
  certificates: "public",
  leaderboard: "public",
  messages: "members",
  onlineStatus: "members",
});

export const DEFAULT_NOTIFICATIONS = Object.freeze({
  messages: true,
  comments: true,
  reactions: true,
  moderation: true,
  certificates: true,
});

function mergePrivacy(prev = {}, patch = {}) {
  const out = { ...DEFAULT_PRIVACY, ...(prev || {}) };
  if (patch && typeof patch === "object") {
    for (const key of Object.keys(DEFAULT_PRIVACY)) {
      if (PRIVACY_SCOPES.has(patch[key])) out[key] = patch[key];
    }
  }
  return out;
}

function mergeNotifications(prev = {}, patch = {}) {
  const out = { ...DEFAULT_NOTIFICATIONS, ...(prev || {}) };
  if (patch && typeof patch === "object") {
    for (const key of Object.keys(DEFAULT_NOTIFICATIONS)) {
      if (typeof patch[key] === "boolean") out[key] = patch[key];
    }
  }
  return out;
}

export function createSocialStore(settingsTable) {
  const listPrefix = (prefix) =>
    settingsTable
      .all()
      .filter((r) => r.name.startsWith(prefix))
      .map((r) => safeParse(r.value, null))
      .filter(Boolean);

  const getKey = (key, fallback = null) => {
    const row = settingsTable.get(key);
    return row ? safeParse(row.value, fallback) : fallback;
  };

  const putKey = (key, obj) =>
    settingsTable.put({ name: key, value: JSON.stringify(obj) });

  const dropKey = (key) => settingsTable.drop(key);

  const newId = (tag) =>
    `${tag}-${Date.now().toString(36)}-${randomUUID().slice(0, 6).toUpperCase()}`;

  return {
    getProfile: (username) => {
      const raw = getKey(
        PREFIX.profile + String(username ?? "").toLowerCase(),
        null,
      );
      return {
        headline: raw?.headline || "",
        bio: raw?.bio || "",
        location: raw?.location || "",
        publicProfile: raw?.publicProfile !== false,
        privacy: mergePrivacy(raw?.privacy),
        notifications: mergeNotifications(raw?.notifications),
        updatedAt: raw?.updatedAt || null,
      };
    },
    async setProfile(username, patch = {}) {
      const key = PREFIX.profile + String(username ?? "").toLowerCase();
      const prev = this.getProfile(username);
      const next = {
        headline:
          typeof patch.headline === "string"
            ? patch.headline.trim().slice(0, 120)
            : prev.headline,
        bio:
          typeof patch.bio === "string"
            ? patch.bio.trim().slice(0, 600)
            : prev.bio,
        location:
          typeof patch.location === "string"
            ? patch.location.trim().slice(0, 80)
            : prev.location,
        publicProfile:
          typeof patch.publicProfile === "boolean"
            ? patch.publicProfile
            : prev.publicProfile !== false,
        privacy: mergePrivacy(prev.privacy, patch.privacy),
        notifications: mergeNotifications(
          prev.notifications,
          patch.notifications,
        ),
        updatedAt: new Date().toISOString(),
      };
      await putKey(key, next);
      return next;
    },

    listPosts: () =>
      listPrefix(PREFIX.post).sort((a, b) =>
        String(b.at ?? "").localeCompare(String(a.at ?? "")),
      ),
    getPost: (id) => getKey(PREFIX.post + id),
    async savePost(post) {
      const id = post.id || newId("P");
      const saved = { ...post, id };
      await putKey(PREFIX.post + id, saved);
      return saved;
    },
    dropPost: (id) => dropKey(PREFIX.post + id),

    listGroups: () =>
      listPrefix(PREFIX.group).sort((a, b) =>
        String(b.createdAt ?? "").localeCompare(String(a.createdAt ?? "")),
      ),
    getGroup: (slug) => getKey(PREFIX.group + slugify(slug, "")),
    async saveGroup(group) {
      const slug = slugify(group.slug || group.name, newId("grp"));
      const saved = { ...group, slug };
      await putKey(PREFIX.group + slug, saved);
      return saved;
    },
    dropGroup: (slug) => dropKey(PREFIX.group + slugify(slug, "")),

    listArticles: () =>
      listPrefix(PREFIX.article).sort((a, b) =>
        String(b.updatedAt ?? b.at ?? "").localeCompare(
          String(a.updatedAt ?? a.at ?? ""),
        ),
      ),
    getArticle: (slug) => getKey(PREFIX.article + slugify(slug, "")),
    async saveArticle(article) {
      const slug = slugify(article.slug || article.title, newId("art"));
      const saved = { ...article, slug };
      await putKey(PREFIX.article + slug, saved);
      return saved;
    },
    dropArticle: (slug) => dropKey(PREFIX.article + slugify(slug, "")),

    listMessages: () =>
      listPrefix(PREFIX.message).sort((a, b) =>
        String(a.at ?? "").localeCompare(String(b.at ?? "")),
      ),
    async saveMessage(msg) {
      const id = msg.id || newId("DM");
      const saved = { ...msg, id };
      await putKey(PREFIX.message + id, saved);
      return saved;
    },
    dropMessage: (id) => dropKey(PREFIX.message + id),
  };
}
