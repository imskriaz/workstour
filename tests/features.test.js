import test from "node:test";
import assert from "node:assert/strict";
import { features, resolveFeatures } from "../core/features.js";
import { adaptRender, tierFor } from "../core/quality.js";
import { DEFAULTS, loadConfig } from "../server/config.js";
import { createRouter } from "../server/router.js";
import { routes } from "../server/http.js";
import { accounts, auth } from "../server/auth.js";

test("features are on by default and switch by name", () => {
  const all = resolveFeatures("");
  assert.deepEqual(
    Object.keys(all).sort(),
    features.ids().slice().sort(),
    "every defined feature has a switch",
  );
  assert.deepEqual(
    Object.keys(all).filter((name) => !all[name]),
    [],
    "nothing that is built is off by default",
  );
  assert.equal(resolveFeatures("-crew-voice")["crew-voice"], false);
  assert.equal(resolveFeatures("-crew-voice")["crew-talk"], true);
  assert.equal(resolveFeatures("-atlas")["go-to-door"], false);
  assert.equal(resolveFeatures("-go-to-door").atlas, true);
  assert.equal(resolveFeatures("-landing-scene")["campus-map"], true);
  assert.equal(resolveFeatures("-campus-map")["campus-map"], false);
  assert.equal(resolveFeatures("-atlas")["regional-travel"], false);
  assert.equal(resolveFeatures("-cart")["regional-travel"], false);
  assert.equal(resolveFeatures("-regional-travel").cart, true);
  assert.equal(
    resolveFeatures("-regional-travel")["campus-process-links"],
    true,
  );
  assert.equal(resolveFeatures("-campus-map")["campus-process-links"], false);
  assert.equal(resolveFeatures("-atlas")["campus-process-links"], false);
  assert.equal(
    resolveFeatures("-campus-process-links")["regional-travel"],
    true,
  );
  assert.deepEqual(resolveFeatures("none +crew-talk"), {
    "crew-talk": true,
    "crew-ai": false,
    "crew-voice": false,
    payments: false,
    signup: false,
    "campus-map": false,
    "next-step": false,
    together: false,
    cart: false,
    atlas: false,
    "campus-process-links": false,
    "regional-travel": false,
    "go-to-door": false,
    sound: false,
    trucks: false,
    "ground-run": false,
    "jute-grading": false,
    "first-visit": false,
    "last-place": false,
    "room-readers": false,
    "visitor-checkin": false,
    "visitor-log": false,
    "campus-guide": false,
    status: false,
    library: false,
    feedback: false,
    "share-tags": false,
    "live-support": false,
    "app-install": false,
  });
  assert.ok(Object.values(resolveFeatures("none, all")).every(Boolean));
  // What needs a switched-off feature is off too.
  assert.deepEqual(resolveFeatures("-crew-talk"), {
    "crew-talk": false,
    "crew-ai": false,
    "crew-voice": false,
    payments: true,
    signup: true,
    "campus-map": true,
    "next-step": true,
    together: true,
    cart: true,
    atlas: true,
    "campus-process-links": true,
    "regional-travel": true,
    "go-to-door": true,
    sound: true,
    trucks: true,
    "ground-run": true,
    "jute-grading": true,
    "first-visit": true,
    "last-place": true,
    "room-readers": true,
    "visitor-checkin": true,
    "visitor-log": true,
    "campus-guide": false,
    status: true,
    library: true,
    feedback: true,
    "share-tags": true,
    "live-support": true,
    "app-install": true,
  });
  assert.throws(
    () => resolveFeatures("-teleport"),
    /Unknown feature "teleport"\. Known: crew-talk/,
  );
  assert.ok(Object.isFrozen(all));
});

test("a feature is defined with a title, a default and what it costs", () => {
  for (const feature of features.all()) {
    assert.ok(feature.title && feature.cost, feature.id);
    assert.equal(typeof feature.default, "boolean");
  }
  assert.throws(
    () => features.define("free-lunch", { title: "X", default: true }),
    /what it costs/,
  );
  assert.throws(
    () =>
      features.define("orphan", {
        title: "X",
        default: true,
        cost: "none",
        needs: ["nothing-here"],
      }),
    /needs "nothing-here"/,
  );
});

test("the server reads its switches from one setting and refuses a wrong name", () => {
  assert.deepEqual(
    Object.keys(DEFAULTS.features).filter((name) => !DEFAULTS.features[name]),
    [],
  );
  const quiet = loadConfig({ PARK_FEATURES: "-crew-ai, -crew-voice" });
  assert.deepEqual(quiet.features, {
    "crew-talk": true,
    "crew-ai": false,
    "crew-voice": false,
    payments: true,
    signup: true,
    "campus-map": true,
    "next-step": true,
    together: true,
    cart: true,
    atlas: true,
    "campus-process-links": true,
    "regional-travel": true,
    "go-to-door": true,
    sound: true,
    trucks: true,
    "ground-run": true,
    "jute-grading": true,
    "first-visit": true,
    "last-place": true,
    "room-readers": true,
    "visitor-checkin": true,
    "visitor-log": true,
    "campus-guide": false,
    status: true,
    library: true,
    feedback: true,
    "share-tags": true,
    "live-support": true,
    "app-install": true,
  });
  assert.throws(
    () => loadConfig({ PARK_FEATURES: "-rocket" }),
    /Unknown feature "rocket"/,
  );
  assert.throws(
    () => loadConfig({ PARK_FEATURES: "crew;talk" }),
    /PARK_FEATURES/,
  );
  assert.equal(DEFAULTS.render.quality, "auto");
  assert.throws(
    () => loadConfig({ PARK_RENDER_QUALITY: "ultra" }),
    /PARK_RENDER_QUALITY/,
  );
});

test("a switched-off feature's route says so, and the others still answer", async () => {
  const router = createRouter({
    sessionOf: () => ({ name: "v" }),
    features: { chat: false, map: true },
  });
  router.get("/chat", () => ({ json: { ok: 1 } }), { feature: "chat" });
  router.get("/map", () => ({ json: { ok: 2 } }), { feature: "map" });
  router.get("/plain", () => ({ json: { ok: 3 } }));
  const call = async (path) => {
    const out = {};
    await router.handle(
      {
        method: "GET",
        headers: {},
        async *[Symbol.asyncIterator]() {},
      },
      {
        get headersSent() {
          return false;
        },
        writeHead(status) {
          out.status = status;
        },
        end(text) {
          out.body = JSON.parse(text);
        },
      },
      path,
      "token",
    );
    return out;
  };
  assert.deepEqual(await call("/chat"), {
    status: 404,
    body: { error: "This feature is switched off on this server." },
  });
  assert.deepEqual((await call("/map")).body, { ok: 2 });
  assert.deepEqual((await call("/plain")).body, { ok: 3 });
  assert.deepEqual(router.list()[0], {
    method: "GET",
    path: "/chat",
    session: false,
    body: "none",
    feature: "chat",
  });
});

test("the park's crew routes each belong to a feature", () => {
  const a = auth(accounts(), true);
  try {
    const byPath = Object.fromEntries(
      routes(a)
        .list()
        .map((r) => [r.path, r.feature ?? null]),
    );
    assert.equal(byPath["/api/crew/talk"], "crew-talk");
    assert.equal(
      "/api/crew/settings" in byPath,
      false,
      "a visitor cannot set the AI service: it is set on the server",
    );
    assert.equal(byPath["/api/crew/transcribe"], "crew-voice");
    assert.equal(byPath["/api/crew/speech"], "crew-voice");
    assert.equal(byPath["/api/access/purchase"], "payments");
    assert.equal(byPath["/api/access/:floor(\\d{1,4})"], "payments");
    assert.equal(
      byPath["/api/login"],
      null,
      "signing in cannot be switched off",
    );
    for (const feature of Object.values(byPath))
      if (feature) assert.ok(features.has(feature), feature);
  } finally {
    a.close();
  }
});

test("picture quality fits the device, and never drops a feature", () => {
  const base = DEFAULTS.render;
  assert.equal(
    tierFor("auto", {}),
    "medium",
    "an unknown device is not punished",
  );
  assert.equal(tierFor("auto", { memory: 8, threads: 16 }), "medium");
  assert.equal(tierFor("auto", { memory: 2, threads: 8 }), "low");
  assert.equal(tierFor("auto", { memory: 8, threads: 2 }), "low");
  assert.equal(
    tierFor("high", { memory: 1 }),
    "high",
    "a forced tier is obeyed",
  );
  assert.throws(() => tierFor("ultra"), /Quality must be one of/);

  // Medium is exactly what the server configured.
  assert.deepEqual(adaptRender(base, { memory: 8 }), {
    ...base,
    tier: "medium",
  });
  const low = adaptRender(base, { memory: 2 });
  assert.equal(low.tier, "low");
  assert.equal(low.maxPixelRatio, 1);
  assert.equal(low.shadowMapSize, 256);
  assert.ok(low.viewDistance < base.viewDistance && low.viewDistance > 150);
  assert.ok(low.minPixelRatio <= low.maxPixelRatio);
  const high = adaptRender({ ...base, quality: "high" });
  assert.equal(high.maxPixelRatio, 2);
  assert.equal(high.shadowMapSize, 1024);
  assert.ok(high.viewDistance > base.viewDistance);
  // A server already set lower than a tier is not raised by "low".
  assert.equal(
    adaptRender({ ...base, quality: "low", maxPixelRatio: 0.8 }).maxPixelRatio,
    0.8,
  );
  assert.equal(low.targetFrameMs, base.targetFrameMs, "nothing else changes");
});
