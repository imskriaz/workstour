import test from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULTS,
  SETTINGS,
  freeFloorsOf,
  loadConfig,
} from "../server/config.js";
import { accounts, auth } from "../server/auth.js";
import { app } from "../server/http.js";
import { CAMPUSES, FLOORS } from "../shared/campus.js";
import { expectedFreeFloors } from "./kit.js";

test("the default server, rendering and access settings match the park", () => {
  assert.deepEqual(DEFAULTS.server, {
    port: 4173,
    host: "127.0.0.1",
    files: "dist",
    sessionHours: 8,
    loginAttemptsPerMinute: 18,
    clientHeader: "",
    websites: "",
    maxJsonBytes: 8192,
    maxAudioBytes: 4194304,
    providerTimeoutSeconds: 30,
    keepAliveSeconds: 95,
    presenceRadius: 60,
    presenceMax: 200,
    database: "",
    activityDays: 365,
    data: "data",
    adminPassword: "",
    features: "",
    visitorHostReply: "approved",
    ribbons: "",
  });
  assert.deepEqual(DEFAULTS.render, {
    maxPixelRatio: 1.6,
    minPixelRatio: 0.7,
    shadowMapSize: 1024,
    viewDistance: 242,
    targetFrameMs: 17.3,
    quality: "auto",
  });
  // The owner's prices of 2 December 2026, each for one month.
  assert.deepEqual(DEFAULTS.access, {
    floorPrice: 20,
    campusPrice: 100,
    allPrice: 500,
    passMonths: 1,
    aiPrice: 100,
    guidePrice: 80,
    cartPrice: 0,
    atlasPrice: 0,
    trucksPrice: 0,
    floorIncludes: "",
    campusIncludes: "",
    allIncludes: "",
    freeFloors: expectedFreeFloors().join(","),
    signupFree: "1d",
    currency: "BDT",
    bkash: "",
    rocket: "",
    nagad: "",
  });
  assert.deepEqual(freeFloorsOf(DEFAULTS.access), expectedFreeFloors());
  assert.throws(() => loadConfig({ PARK_BKASH: "call me" }), /PARK_BKASH/);
  assert.equal(
    loadConfig({ PARK_FLOOR_PRICE: "250.5", PARK_CURRENCY: "USD" }).access
      .floorPrice,
    250.5,
  );
  assert.throws(() => loadConfig({ PARK_CURRENCY: "taka" }), /PARK_CURRENCY/);
  // A pass cannot include an add-on that does not exist.
  assert.throws(
    () => loadConfig({ PARK_CAMPUS_INCLUDES: "cart,rocket" }),
    /PARK_CAMPUS_INCLUDES: Unknown add-on "rocket"/,
  );
  // A free floor that does not exist stops start-up by name.
  assert.throws(
    () => loadConfig({ PARK_FREE_FLOORS: "1,999" }),
    /PARK_FREE_FLOORS/,
  );
  assert.equal(
    loadConfig({ PARK_FREE_FLOORS: "none" }).access.freeFloors,
    "none",
  );
  assert.throws(
    () => loadConfig({ PARK_FLOOR_PRICE: "-1" }),
    /PARK_FLOOR_PRICE/,
  );
  assert.ok(
    Object.isFrozen(DEFAULTS) &&
      Object.isFrozen(DEFAULTS.server) &&
      Object.isFrozen(DEFAULTS.render),
  );
});

test("an explicit free-floor override uses the current floor IDs", () => {
  const teaching = FLOORS.find(({ code }) => code === "C23F3").id;
  const samples = FLOORS.find(({ code }) => code === "C23F6").id;
  const config = loadConfig({ PARK_FREE_FLOORS: String(teaching) });
  assert.deepEqual(freeFloorsOf(config.access), [teaching]);
  assert.deepEqual(
    freeFloorsOf(loadConfig({ PARK_FREE_FLOORS: String(samples) }).access),
    [samples],
  );
});

test("the environment overrides a setting, and a bad value stops start-up by name", () => {
  const c = loadConfig({
    PORT: "8080",
    PARK_SESSION_HOURS: "0.5",
    PARK_RENDER_SHADOW_MAP: "0",
    PARK_HOST: "0.0.0.0",
    PARK_LOGIN_ATTEMPTS: "",
  });
  assert.equal(c.server.port, 8080);
  assert.equal(c.server.sessionHours, 0.5);
  assert.equal(c.server.host, "0.0.0.0");
  assert.equal(
    c.server.loginAttemptsPerMinute,
    18,
    "an empty variable means the default",
  );
  assert.equal(c.render.shadowMapSize, 0);
  assert.equal(
    loadConfig({ PARK_DATABASE_URL: "redis://user:pass@localhost:6379/park" })
      .server.database,
    "redis://user:pass@localhost:6379/park",
  );
  assert.equal(
    loadConfig({ PARK_DATABASE_URL: "rediss://localhost/park" }).server
      .database,
    "rediss://localhost/park",
  );
  assert.throws(
    () => loadConfig({ PORT: "70000" }),
    /PORT must be a whole number from 1 to 65535/,
  );
  assert.throws(
    () => loadConfig({ PORT: "80.5" }),
    /PORT must be a whole number/,
  );
  assert.throws(
    () => loadConfig({ PARK_SESSION_HOURS: "soon" }),
    /PARK_SESSION_HOURS/,
  );
  assert.throws(() => loadConfig({ PARK_HOST: "bad host;rm" }), /PARK_HOST/);
  assert.throws(
    () => loadConfig({ PARK_VISITOR_HOST_REPLY: "pending" }),
    /PARK_VISITOR_HOST_REPLY must be "approved" or "refused"/,
  );
  assert.throws(
    () =>
      loadConfig({
        PARK_RENDER_MIN_PIXEL_RATIO: "2",
        PARK_RENDER_MAX_PIXEL_RATIO: "1",
      }),
    /must not exceed/,
  );
  // Every setting names a distinct variable.
  const names = Object.values(SETTINGS).flatMap((group) =>
    Object.values(group).map((s) => s.name),
  );
  assert.equal(new Set(names).size, names.length);
});

for (const [name, env, status, body] of [
  ["standard approval", {}, 200, { decision: "approved" }],
  [
    "training refusal",
    { PARK_VISITOR_HOST_REPLY: "refused" },
    200,
    { decision: "refused" },
  ],
  [
    "switched off",
    { PARK_FEATURES: "-visitor-checkin" },
    404,
    { error: "This feature is switched off on this server." },
  ],
]) {
  test(`the practice host response is server-controlled: ${name}`, async (t) => {
    const config = loadConfig(env);
    const a = auth(accounts(), true, config.server);
    const server = app(a, "public", config);
    await new Promise((done) => server.listen(0, "127.0.0.1", done));
    t.after(async () => {
      a.close();
      await new Promise((done) => server.close(done));
    });
    const origin = `http://127.0.0.1:${server.address().port}`;
    const host = origin + "/api/visitor-checkin/host";
    const { token } = await a.login("visitor", "loom-pass", "test");
    const signedIn = { headers: { cookie: `sw_session=${token}` } };

    const ordinary = await fetch(host, signedIn);
    assert.equal(ordinary.status, status);
    assert.equal(ordinary.headers.get("cache-control"), "no-store");
    assert.deepEqual(await ordinary.json(), body);

    const supplied = await fetch(
      host + "?decision=approved&decision=refused",
      signedIn,
    );
    assert.equal(supplied.status, status);
    assert.deepEqual(await supplied.json(), body);

    if (status === 200) {
      const signedOut = await fetch(host);
      assert.equal(signedOut.status, 401);
      assert.deepEqual(await signedOut.json(), { error: "Sign in again" });
    }
  });
}

test("the server applies its settings: session length, login limit, body limit, picture settings and health", async () => {
  const config = loadConfig({
    PARK_SESSION_HOURS: "1",
    PARK_LOGIN_ATTEMPTS: "3",
    PARK_MAX_JSON_BYTES: "600",
    PARK_RENDER_VIEW_DISTANCE: "400",
  });
  const a = auth(accounts(), true, config.server),
    server = app(a, "public", config);
  await new Promise((done) => server.listen(0, "127.0.0.1", done));
  const origin = "http://127.0.0.1:" + server.address().port;
  const post = (path, data, raw) =>
    fetch(origin + path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: raw ?? JSON.stringify(data),
    });
  try {
    const shown = await (await fetch(origin + "/api/config")).json();
    assert.equal(shown.render.viewDistance, 400);
    assert.equal(shown.render.maxPixelRatio, 1.6);
    assert.equal(shown.server, undefined, "server limits are not published");

    const health = await fetch(origin + "/api/health"),
      before = await health.json();
    assert.equal(
      health.headers.get("access-control-allow-origin"),
      "*",
      "the website reads this from its own address",
    );
    assert.equal(
      (await fetch(origin + "/api/config")).headers.get(
        "access-control-allow-origin",
      ),
      null,
      "nothing else is open to other sites",
    );
    assert.deepEqual(
      {
        ok: before.ok,
        sessions: before.sessions,
        campuses: before.campuses,
        floors: before.floors,
      },
      {
        ok: true,
        sessions: 0,
        campuses: CAMPUSES.length - 1,
        floors: FLOORS.length,
      },
    );
    assert.ok(before.uptimeSeconds >= 0);

    const campuses = await (await fetch(origin + "/api/campuses")).json();
    assert.equal(campuses.length, CAMPUSES.length - 1);
    assert.equal(campuses[0].slug, "spinning");
    assert.equal(campuses[0].state, "visit-ready-design");
    const juteSummary = campuses.find((campus) => campus.slug === "jute-mill");
    assert.ok(juteSummary.floors > 0);
    assert.equal(juteSummary.sections.length, juteSummary.floors);
    assert.equal(juteSummary.state, "visit-ready-design");
    const jute = await (await fetch(origin + "/api/campuses/jute-mill")).json();
    assert.equal(jute.slug, "jute-mill");
    assert.equal(jute.state, "visit-ready-design");
    assert.ok(jute.origin && jute.bounds && jute.roads);
    assert.ok(jute.buildings.length > 0 && jute.buildings[0].floors.length > 0);
    assert.equal(
      (await fetch(origin + "/api/campuses/no-such-campus")).status,
      404,
    );

    const ok = await post("/api/login", {
      username: "visitor",
      password: "loom-pass",
    });
    assert.equal(ok.status, 200);
    assert.match(ok.headers.get("set-cookie"), /Max-Age=3600\b/);
    assert.equal(
      (await (await fetch(origin + "/api/health")).json()).sessions,
      1,
    );

    assert.equal(
      (
        await post(
          "/api/login",
          null,
          JSON.stringify({ username: "visitor", password: "x".repeat(700) }),
        )
      ).status,
      413,
    );

    // Three attempts a minute are allowed; the first was the sign-in above and the oversized one never reached the check.
    assert.equal(
      (await post("/api/login", { username: "visitor", password: "wrong" }))
        .status,
      401,
    );
    assert.equal(
      (await post("/api/login", { username: "visitor", password: "wrong" }))
        .status,
      401,
    );
    assert.equal(
      (await post("/api/login", { username: "visitor", password: "loom-pass" }))
        .status,
      429,
    );
  } finally {
    a.close();
    await new Promise((done) => server.close(done));
  }
});
