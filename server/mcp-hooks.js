// Auto-trigger event queue & optional HMAC-signed outbound webhook dispatcher
// for Works Tour MCP agents. Works identically on memory, PostgreSQL and Redis
// via records.settings with zero database migrations.
import { createHmac, randomUUID } from "node:crypto";

const CFG_KEY = "MCP_HOOK_CONFIG";
const SECRET_KEY = "MCP_HOOK_SECRET";
const LOG_KEY = "MCP_EVENT_LOG";
const CURSOR_KEY = "MCP_EVENT_CURSOR";
const STATUS_KEY = "MCP_HOOK_STATUS";
const MAX_EVENTS = 200;
const HOOK_TIMEOUT_MS = 8000;

const safeJson = (raw, fallback) => {
  try {
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

function matchesEvent(patternList, eventType) {
  const tokens = String(patternList || "*")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  if (!tokens.length || tokens.includes("*")) return true;
  const target = String(eventType || "").toLowerCase();
  return tokens.some((tok) =>
    tok.endsWith(".*") ? target.startsWith(tok.slice(0, -1)) : target === tok,
  );
}

function validHookUrl(raw) {
  const s = String(raw ?? "").trim();
  if (!s) return "";
  try {
    const u = new URL(s);
    if (u.protocol === "http:" || u.protocol === "https:") return u.toString();
  } catch {
    // Reject invalid URL below.
  }
  throw new Error("Hook URL must be a valid http:// or https:// URL.");
}

export function getHookConfig(settingsTable) {
  const saved = safeJson(settingsTable?.get?.(CFG_KEY)?.value, {});
  const envUrl = String(process.env.PARK_MCP_HOOK_URL || "").trim();
  const envSecret = String(process.env.PARK_MCP_HOOK_SECRET || "").trim();
  const savedSecret = String(settingsTable?.get?.(SECRET_KEY)?.value || "");
  const url = String(saved.url ?? envUrl ?? "").trim();
  const enabled =
    typeof saved.enabled === "boolean"
      ? saved.enabled
      : process.env.PARK_MCP_HOOK_ENABLED === "1" ||
        process.env.PARK_MCP_HOOK_ENABLED === "true" ||
        Boolean(url);
  const events = String(
    saved.events ?? process.env.PARK_MCP_HOOK_EVENTS ?? "*",
  ).trim();
  const includeSystem =
    typeof saved.includeSystem === "boolean"
      ? saved.includeSystem
      : process.env.PARK_MCP_HOOK_INCLUDE_SYSTEM === "1";
  const secret = savedSecret || envSecret;
  return {
    enabled: Boolean(enabled && url),
    url,
    events: events || "*",
    includeSystem,
    hasSecret: Boolean(secret),
    _secret: secret,
  };
}

export async function setHookConfig(settingsTable, patch = {}) {
  const prev = safeJson(settingsTable?.get?.(CFG_KEY)?.value, {});
  const next = {
    url: patch.url !== undefined ? validHookUrl(patch.url) : (prev.url ?? ""),
    events:
      patch.events !== undefined
        ? String(patch.events || "*")
            .trim()
            .slice(0, 400) || "*"
        : (prev.events ?? "*"),
    enabled:
      typeof patch.enabled === "boolean"
        ? patch.enabled
        : typeof prev.enabled === "boolean"
          ? prev.enabled
          : Boolean(patch.url || prev.url),
    includeSystem:
      typeof patch.includeSystem === "boolean"
        ? patch.includeSystem
        : Boolean(prev.includeSystem),
    updatedAt: new Date().toISOString(),
  };
  await settingsTable.put({ name: CFG_KEY, value: JSON.stringify(next) });
  if (typeof patch.secret === "string") {
    const clean = patch.secret.trim().slice(0, 256);
    if (clean) await settingsTable.put({ name: SECRET_KEY, value: clean });
    else await settingsTable.drop(SECRET_KEY);
  }
  const { _secret: _ignored, ...safe } = getHookConfig(settingsTable);
  void _ignored;
  return safe;
}

export function getHookStatus(settingsTable) {
  const { _secret: _ignored, ...config } = getHookConfig(settingsTable);
  void _ignored;
  const log = safeJson(settingsTable?.get?.(LOG_KEY)?.value, {
    seq: 0,
    items: [],
  });
  const cursor = Number(settingsTable?.get?.(CURSOR_KEY)?.value || 0) || 0;
  const stats = safeJson(settingsTable?.get?.(STATUS_KEY)?.value, {
    deliveredCount: 0,
    failedCount: 0,
    lastStatus: null,
    lastError: "",
    lastEventType: "",
    lastAt: null,
  });
  const items = Array.isArray(log.items) ? log.items : [];
  return {
    config,
    latestSeq: Number(log.seq) || 0,
    cursorSeq: cursor,
    unackedCount: items.filter((e) => (e.seq || 0) > cursor).length,
    queueLength: items.length,
    stats,
  };
}

export function pollMcpEvents(
  settingsTable,
  { afterSeq, type = "", limit = 40 } = {},
) {
  const log = safeJson(settingsTable?.get?.(LOG_KEY)?.value, {
    seq: 0,
    items: [],
  });
  const savedCursor = Number(settingsTable?.get?.(CURSOR_KEY)?.value || 0) || 0;
  const floor =
    Number.isFinite(Number(afterSeq)) && afterSeq !== undefined
      ? Number(afterSeq)
      : savedCursor;
  const max = Math.min(200, Math.max(1, Number(limit) || 40));
  const items = (Array.isArray(log.items) ? log.items : []).filter((e) => {
    if ((e.seq || 0) <= floor) return false;
    if (type && !matchesEvent(type, e.type)) return false;
    return true;
  });
  const sliced = items.slice(0, max);
  return {
    latestSeq: Number(log.seq) || 0,
    cursorSeq: savedCursor,
    afterSeq: floor,
    remaining: Math.max(0, items.length - sliced.length),
    events: sliced,
  };
}

export async function ackMcpEvents(settingsTable, seq) {
  const log = safeJson(settingsTable?.get?.(LOG_KEY)?.value, {
    seq: 0,
    items: [],
  });
  const target = Math.min(
    Number(log.seq) || 0,
    Math.max(0, Number(seq) || Number(log.seq) || 0),
  );
  await settingsTable.put({ name: CURSOR_KEY, value: String(target) });
  return { ok: true, cursorSeq: target, latestSeq: Number(log.seq) || 0 };
}

async function deliverWebhook(settingsTable, cfg, event) {
  const body = JSON.stringify({
    event: event.type,
    id: event.id,
    seq: event.seq,
    at: event.at,
    actor: event.actor,
    data: event,
  });
  const headers = {
    "Content-Type": "application/json",
    "X-WorksTour-Event": event.type,
    "X-WorksTour-Event-Id": event.id,
    "X-WorksTour-Timestamp": event.at,
  };
  if (cfg._secret) {
    const sig = createHmac("sha256", cfg._secret).update(body).digest("hex");
    headers["X-WorksTour-Signature"] = `sha256=${sig}`;
  }
  const prev = safeJson(settingsTable?.get?.(STATUS_KEY)?.value, {
    deliveredCount: 0,
    failedCount: 0,
  });
  try {
    const res = await fetch(cfg.url, {
      method: "POST",
      headers,
      body,
      signal: AbortSignal.timeout(HOOK_TIMEOUT_MS),
    });
    const ok = res.ok;
    const stats = {
      deliveredCount: (prev.deliveredCount || 0) + (ok ? 1 : 0),
      failedCount: (prev.failedCount || 0) + (ok ? 0 : 1),
      lastStatus: res.status,
      lastError: ok ? "" : `HTTP ${res.status}`,
      lastEventType: event.type,
      lastAt: new Date().toISOString(),
    };
    await settingsTable.put({ name: STATUS_KEY, value: JSON.stringify(stats) });
    return { delivered: ok, status: res.status, error: stats.lastError };
  } catch (err) {
    const stats = {
      deliveredCount: prev.deliveredCount || 0,
      failedCount: (prev.failedCount || 0) + 1,
      lastStatus: 0,
      lastError: String(err?.message || err).slice(0, 200),
      lastEventType: event.type,
      lastAt: new Date().toISOString(),
    };
    await settingsTable.put({ name: STATUS_KEY, value: JSON.stringify(stats) });
    return { delivered: false, status: 0, error: stats.lastError };
  }
}

export async function emitMcpEvent(settingsTable, rawEvent = {}) {
  if (!settingsTable?.get || !settingsTable?.put) return { queued: false };
  const actor = String(rawEvent.actor || "visitor").trim();
  const cfg = getHookConfig(settingsTable);
  if (actor.toLowerCase() === "system" && !cfg.includeSystem && !rawEvent.force)
    return { queued: false, skipped: "system-actor" };

  const log = safeJson(settingsTable.get(LOG_KEY)?.value, {
    seq: 0,
    items: [],
  });
  const seq = (Number(log.seq) || 0) + 1;
  const event = {
    id: `EV-${Date.now().toString(36)}-${randomUUID().slice(0, 6).toUpperCase()}`,
    seq,
    type: String(rawEvent.type || "event"),
    actor,
    entityType: String(rawEvent.entityType || ""),
    entityId: String(rawEvent.entityId || ""),
    refId: String(rawEvent.refId || ""),
    title: String(rawEvent.title || "").slice(0, 140),
    summary: String(rawEvent.summary || "").slice(0, 320),
    href: String(rawEvent.href || "").slice(0, 240),
    at: new Date().toISOString(),
  };
  const nextItems = [
    ...(Array.isArray(log.items) ? log.items : []),
    event,
  ].slice(-MAX_EVENTS);
  await settingsTable.put({
    name: LOG_KEY,
    value: JSON.stringify({ seq, items: nextItems }),
  });

  if (cfg.enabled && cfg.url && matchesEvent(cfg.events, event.type)) {
    const promise = deliverWebhook(settingsTable, cfg, event).catch(() => ({
      delivered: false,
      status: 0,
      error: "Dispatch error",
    }));
    if (rawEvent.awaitDelivery)
      return { queued: true, event, ...(await promise) };
    void promise;
    return { queued: true, event, dispatching: true };
  }
  return { queued: true, event, dispatching: false };
}

export function testMcpHook(settingsTable) {
  return emitMcpEvent(settingsTable, {
    type: "system.test",
    actor: "system",
    force: true,
    awaitDelivery: true,
    title: "Works Tour MCP hook test",
    summary: "Synthetic test ping triggered by hook_test.",
    href: "/status",
  });
}
