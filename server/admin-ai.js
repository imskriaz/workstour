import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { fail } from "./router.js";
import { connection, request, providerBase } from "./conversation-provider.js";

export const AI_SECRET = "PRIVATE_AI_CREDENTIAL";
function localKey(create) {
  const path = join(homedir(), ".workstour-ai-key");
  if (create) {
    try {
      writeFileSync(path, randomBytes(32), { mode: 0o600, flag: "wx" });
    } catch (e) {
      if (e.code !== "EEXIST") throw e;
    }
  }
  return readFileSync(path);
}
// Only the ciphertext goes into the settings transaction. Bind it to the
// entire base URL, including any tenant path on a shared provider.
function seal(key, base, localKey) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", localKey(true), iv);
  cipher.setAAD(Buffer.from(base));
  const bytes = Buffer.concat([cipher.update(key, "utf8"), cipher.final()]);
  return JSON.stringify({
    base,
    box: Buffer.concat([iv, cipher.getAuthTag(), bytes]).toString("base64"),
  });
}
function unlock(value, base, localKey) {
  if (!value) return "";
  const row = JSON.parse(value);
  if (row.base !== base) return "";
  const data = Buffer.from(row.box, "base64");
  const cipher = createDecipheriv(
    "aes-256-gcm",
    localKey(false),
    data.subarray(0, 12),
  );
  cipher.setAAD(Buffer.from(base));
  cipher.setAuthTag(data.subarray(12, 28));
  return Buffer.concat([
    cipher.update(data.subarray(28)),
    cipher.final(),
  ]).toString();
}
function validate(draft) {
  const base = providerBase(draft.aiEndpoint);
  let url;
  try {
    url = new URL(base);
  } catch {
    throw fail(400, "Enter a valid provider base URL.");
  }
  if (
    base.length > 300 ||
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    url.href.replace(/\/+$/, "") !== base ||
    (url.protocol !== "https:" &&
      !(
        url.protocol === "http:" &&
        ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) &&
        base === providerBase()
      ))
  )
    throw fail(
      400,
      "Use an HTTPS base URL without credentials, query or fragment.",
    );
  const key = draft.aiKey?.trim() ?? "";
  if (key && (!/^[!-~]{1,4096}$/.test(key) || draft.clearAiKey))
    throw fail(400, "Enter a valid API key or choose remove.");
  if (draft.aiModel?.trim() && !validModel(draft.aiModel.trim()))
    throw fail(400, "Enter a model ID of up to 120 characters.");
  return { base, key };
}
const validModel = (id) => typeof id === "string" && /^[!-~]{1,120}$/.test(id);
export function providerSettings(table, current, persistent) {
  const memoryKey = persistent ? null : randomBytes(32);
  let fileKey;
  const master = persistent
    ? (create) => (fileKey ??= localKey(create))
    : () => memoryKey;
  const saved = () => table.get(AI_SECRET)?.value;
  function options(patch = {}) {
    const draft = { ...current(), ...patch };
    const base = providerBase(draft.aiEndpoint);
    let aiKey = draft.aiKey?.trim();
    if (!aiKey && !draft.clearAiKey) {
      try {
        aiKey = unlock(saved(), base, master);
      } catch {
        aiKey = "";
      }
    }
    return { aiEndpoint: base, aiModel: draft.aiModel?.trim(), aiKey };
  }
  return {
    options,
    state() {
      const opts = options(),
        c = connection(opts);
      return {
        ai: c.enabled,
        savedKey: Boolean(saved()),
        persistent,
        environmentKey: Boolean(!opts.aiKey && c.key),
      };
    },
    stage(patch, put, drop) {
      if (
        !(
          "aiEndpoint" in patch ||
          "aiKey" in patch ||
          "aiModel" in patch ||
          patch.clearAiKey
        )
      )
        return;
      const { key, base } = validate({ ...current(), ...patch });
      if (key) {
        try {
          put.push({ name: AI_SECRET, value: seal(key, base, master) });
        } catch {
          throw fail(
            500,
            "Cannot access the server key file. Check the server account home directory permissions.",
          );
        }
      } else if (patch.clearAiKey === true) drop.push(AI_SECRET);
      else if (saved() && JSON.parse(saved()).base !== base)
        throw fail(
          400,
          "Enter a new key or remove the saved key before switching providers.",
        );
    },
    async probe(action, patch, signal) {
      validate({ ...current(), ...patch });
      const c = connection(options(patch));
      if (!c.enabled) throw fail(400, "Enter an API key for this endpoint.");
      if (action === "models") {
        const data = await request(c, "/models", undefined, {}, signal);
        const rows = data?.data ?? data?.models ?? data;
        const models = Array.isArray(rows)
          ? [
              ...new Set(
                rows
                  .map((row) => (typeof row === "string" ? row : row?.id))
                  .filter((id) => validModel(id) && !id.includes(c.key || " ")),
              ),
            ].sort()
          : [];
        if (!models.length)
          throw fail(
            502,
            "No models returned. Enter a model ID manually and test it.",
          );
        return { models };
      }
      const result = await request(
        c,
        "/chat/completions",
        JSON.stringify({
          model: c.model,
          messages: [{ role: "user", content: "Reply with OK only." }],
        }),
        { "Content-Type": "application/json" },
        signal,
      );
      const answer = result?.choices?.[0]?.message?.content;
      if (typeof answer !== "string" || !answer.trim())
        throw fail(502, "No text reply from this model.");
      return { ok: true };
    },
  };
}
