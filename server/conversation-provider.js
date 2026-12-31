const official = "https://api.openai.com/v1";
const clean = (value) =>
  String(value ?? "")
    .trim()
    .replace(/\/+$/, "");
const fail = (status, message) => Object.assign(new Error(message), { status });

export const providerBase = (value) =>
  clean(value || process.env.PARK_AI_BASE_URL) || official;
function config(overrides = {}) {
  return {
    base: providerBase(overrides.aiEndpoint),
    model: overrides.aiModel || process.env.PARK_AI_MODEL || "gpt-4o-mini",
    audioModel: process.env.PARK_AI_TRANSCRIPTION_MODEL || "whisper-1",
    speechModel: process.env.PARK_AI_SPEECH_MODEL || "",
    voice: process.env.PARK_AI_VOICE || "alloy",
  };
}

export function connection(overrides = {}) {
  const same = providerBase(overrides.aiEndpoint) === providerBase();
  const key = overrides.aiKey || (same && process.env.PARK_AI_API_KEY) || "";
  return {
    ...config(overrides),
    key,
    enabled: Boolean(key || (same && process.env.PARK_AI_NO_AUTH === "1")),
  };
}

export function communicationOptions(overrides = {}) {
  return { ai: connection(overrides).enabled };
}

export async function request(c, suffix, body, headers, signal) {
  let response;
  try {
    response = await fetch(c.base + suffix, {
      method: body === undefined ? "GET" : "POST",
      redirect: "error",
      headers: {
        ...headers,
        ...(c.key ? { Authorization: "Bearer " + c.key } : {}),
      },
      body,
      signal,
    });
  } catch {
    throw fail(502, "The configured provider could not be reached.");
  }
  if (!response.ok)
    throw fail(
      response.status === 429 ? 429 : 502,
      response.status === 401 || response.status === 403
        ? "The provider rejected the configured key."
        : response.status === 429
          ? "The provider is busy or its usage limit was reached."
          : "The provider rejected the request. Check its model and endpoint.",
    );
  try {
    return await response.json();
  } catch {
    throw fail(502, "The provider returned an unreadable response.");
  }
}
