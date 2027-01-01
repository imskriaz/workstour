import test from "node:test";
import assert from "node:assert/strict";
import {
  angleDelta,
  clamp,
  ease,
  mix,
  range,
  turnToward,
  two,
} from "../core/math.js";
import { aabb, boxesMeet, inside, rayBox } from "../core/boxes.js";
import { kindOf, machineFacts, soundOf } from "../core/machine-kinds.js";
import { STATION_ROWS, isSewingHead } from "../shared/station-forms.js";
import { createRouter, fail } from "../server/router.js";
import { routes } from "../server/http.js";
import { accounts, auth } from "../server/auth.js";
import * as traversal from "../shared/traversal.js";

test("maths helpers: one definition each, behaving as their callers expect", () => {
  assert.equal(clamp(5, 0, 3), 3);
  assert.equal(clamp(-1, 0, 3), 0);
  assert.deepEqual(
    [-1, 0, 0.25, 0.5, 0.75, 1, 2].map(ease),
    [0, 0, 0.15625, 0.5, 0.84375, 1, 1],
  );
  assert.equal(mix(2, 6, 0.25), 3);
  assert.ok(Math.abs(angleDelta(0.1, -0.1) + 0.2) < 1e-12);
  assert.ok(
    Math.abs(angleDelta(3, -3) - (2 * Math.PI - 6)) < 1e-12,
    "turns the short way across the back",
  );
  assert.ok(
    Math.abs(turnToward(3, -3, 0.5) - (3 + (2 * Math.PI - 6) / 2)) < 1e-12,
  );
  assert.deepEqual(range(3, 6), [3, 4, 5, 6]);
  assert.deepEqual(range(4, 4), [4]);
  assert.equal(two(7), "07");
  assert.equal(two(64), "64");
  // The old import path still gives the same functions.
  assert.equal(traversal.clamp, clamp);
  assert.equal(traversal.aabb, aabb);
});

test("boxes: construction, overlap, containment and ray entry", () => {
  const a = aabb(0, 1, 0, 2, 2, 4);
  assert.deepEqual(a, { x0: -1, x1: 1, y0: 0, y1: 2, z0: -2, z1: 2 });
  assert.ok(boxesMeet(a, aabb(1.5, 1, 0, 2, 2, 2)));
  assert.equal(
    boxesMeet(a, aabb(2, 1, 0, 2, 2, 2)),
    false,
    "touching faces do not overlap",
  );
  assert.equal(
    boxesMeet(a, aabb(0, 5, 0, 2, 2, 2)),
    false,
    "boxes on another storey do not meet",
  );
  assert.ok(
    inside(0.9, 1.9, a) && !inside(1.1, 0, a) && inside(1.1, 0, a, 0.2),
  );
  assert.equal(rayBox({ x: -5, y: 1, z: 0 }, { x: 1, y: 0, z: 0 }, a, 10), 4);
  assert.equal(
    rayBox({ x: -5, y: 1, z: 3 }, { x: 1, y: 0, z: 0 }, a, 10),
    Infinity,
  );
});

test("every machine kind in the park has one record with its type and sound", () => {
  const keys = [...new Set(STATION_ROWS.flat())];
  assert.equal(keys.length, 261);
  const types = {};
  for (const key of keys) {
    const kind = kindOf(key);
    assert.equal(kindOf(key), kind, "the same record each time");
    assert.ok(Object.isFrozen(kind));
    assert.ok(
      ["powered", "sample", "observe", "handling"].includes(kind.type),
      key,
    );
    assert.equal(kind.sewingHead, isSewingHead(key));
    types[kind.type] = (types[kind.type] ?? 0) + 1;
    for (let group = 1; group <= 12; group++)
      assert.equal(typeof soundOf(key, group), "string");
  }
  assert.equal(types.handling, 1);
  assert.ok(types.powered > 100 && types.sample > 10 && types.observe > 10);
  assert.equal(soundOf("sackingloom", 2), "loom");
  assert.equal(soundOf("spindles", 1), "spindle");
  assert.equal(
    soundOf("bales", 1),
    "spindle",
    "an unnamed kind takes the sound of its kind of work",
  );
});

test("floors that inspect cloth have a fabric inspection machine, not a table", () => {
  // The grey store, the finished-fabric room and the pre-cut fabric store.
  for (const template of [19, 27, 30]) {
    assert.ok(
      STATION_ROWS[template - 1].includes("fabricinspection"),
      "floor template " + template,
    );
  }
  const kind = kindOf("fabricinspection");
  assert.equal(kind.type, "powered", "it runs, starts and stops");
  assert.equal(kind.sound, "drive");
  assert.deepEqual(kind.ratedSpeed, { value: 60, unit: "m/min" });
  assert.match(kind.model, /inspection machine/);
  assert.equal(kind.envelope, null, "its overall size is still a design value");
});

test("facts about real machines are checked, and only they replace design values", () => {
  const card = kindOf("card");
  assert.equal(card.model, "Rieter C 81");
  assert.deepEqual(card.envelope, { length: 3.44, width: 2.45 });
  assert.match(card.source, /^https:\/\/www\.rieter\.com\//);
  assert.equal(
    kindOf("plucker").model,
    null,
    "no fact yet: still a design value",
  );
  assert.equal(kindOf("plucker").envelope, null);
  const source = "https://example.org";
  assert.throws(
    () => machineFacts.define("comber", { source }),
    /make and model/,
  );
  assert.throws(
    () => machineFacts.define("comber", { model: "X" }),
    /source link/,
  );
  assert.throws(
    () =>
      machineFacts.define("comber", {
        model: "X",
        source,
        envelope: { length: -1 },
      }),
    /envelope length/,
  );
  assert.throws(
    () =>
      machineFacts.define("comber", {
        model: "X",
        source,
        ratedSpeed: { value: 5 },
      }),
    /rated speed/,
  );
  assert.equal(machineFacts.has("comber"), false);
});

test("the jute moisture meter keeps its measured envelope and named source", () => {
  const kind = kindOf("jute-moisture");
  assert.equal(kind.type, "sample");
  assert.equal(kind.model, "Aqua-Boy JFM I");
  assert.deepEqual(kind.envelope, { width: 0.115, height: 0.05, length: 0.17 });
  assert.match(kind.source, /aqua-boy_moisture_meter_JFMI\.pdf$/);
});

test("a route states who may call it and what it accepts; the router enforces it", async () => {
  const router = createRouter({
    sessionOf: (token) => (token === "good" ? { name: "v" } : null),
    maxJsonBytes: 64,
  });
  router.get("/open", () => ({ json: { ok: 1 } }));
  router.get(
    "/floors/:id(\\d{1,2})",
    ({ params, session }) => ({
      json: { id: Number(params.id), who: session.name },
    }),
    { session: true },
  );
  router.post("/echo", ({ body }) => ({ status: 201, json: body }));
  router.post("/boom", () => {
    throw fail(409, "Already taken");
  });
  router.post("/crash", () => {
    throw Error("internal detail");
  });
  assert.throws(() => router.get("/open", () => ({})), /already defined/);
  assert.deepEqual(router.list()[1], {
    method: "GET",
    path: "/floors/:id(\\d{1,2})",
    session: true,
    body: "none",
  });

  const call = async (
    method,
    path,
    { token, body, type = "application/json" } = {},
  ) => {
    const out = { sent: false };
    const res = {
      get headersSent() {
        return out.sent;
      },
      writeHead(status) {
        out.status = status;
        out.sent = true;
      },
      end(text) {
        out.body = text ? JSON.parse(text) : undefined;
      },
    };
    const req = {
      method,
      headers: body === undefined ? {} : { "content-type": type },
      async *[Symbol.asyncIterator]() {
        if (body !== undefined) yield Buffer.from(body);
      },
    };
    out.handled = await router.handle(req, res, path, token);
    return out;
  };
  assert.deepEqual((await call("GET", "/open")).body, { ok: 1 });
  assert.equal((await call("GET", "/missing")).handled, false);
  assert.equal(
    (await call("POST", "/open")).handled,
    false,
    "a route answers only its own method",
  );
  const refused = await call("GET", "/floors/7");
  assert.deepEqual(
    [refused.status, refused.body],
    [401, { error: "Sign in again" }],
  );
  assert.deepEqual((await call("GET", "/floors/7", { token: "good" })).body, {
    id: 7,
    who: "v",
  });
  assert.equal(
    (await call("GET", "/floors/abc", { token: "good" })).handled,
    false,
    "the path pattern is part of the route",
  );
  const echoed = await call("POST", "/echo", { body: '{"a":1}' });
  assert.deepEqual([echoed.status, echoed.body], [201, { a: 1 }]);
  assert.equal(
    (await call("POST", "/echo", { body: '{"a":1}', type: "text/plain" }))
      .status,
    415,
  );
  assert.equal(
    (
      await call("POST", "/echo", {
        body: JSON.stringify({ a: "x".repeat(80) }),
      })
    ).status,
    413,
  );
  assert.deepEqual((await call("POST", "/echo", { body: "{not json" })).body, {
    error: "Invalid request",
  });
  const taken = await call("POST", "/boom", { body: "{}" });
  assert.deepEqual(
    [taken.status, taken.body],
    [409, { error: "Already taken" }],
  );
  assert.deepEqual(
    (await call("POST", "/crash", { body: "{}" })).body,
    { error: "Invalid request" },
    "internal detail is not leaked",
  );
});

test("the API of the park is one table of routes", () => {
  const a = auth(accounts(), true);
  try {
    const table = routes(a)
      .list()
      .map((r) => `${r.method} ${r.path}${r.session ? " *" : ""}`);
    assert.deepEqual(table, [
      "GET /api/config",
      "GET /api/health",
      "GET /api/campuses",
      "GET /api/campuses/:slug([a-z0-9-]+)",
      "GET /api/me/access",
      "POST /api/feedback",
      "GET /api/library/index",
      "GET /api/library/search",
      "GET /api/library/products",
      "GET /api/library/docs",
      "GET /api/library/doc",
      "GET /api/library/product/:id",
      "GET /api/library/discussions",
      "GET /api/library/item/:type/:id",
      "POST /api/library/item/:type/:id/post",
      "GET /sitemap.xml",
      "GET /robots.txt",
      "GET /llms.txt",
      "GET /llms-full.txt",
      "POST /api/support/chat",
      "GET /api/people",
      "GET /api/people/:username",
      "GET /api/certificates/:id",
      "POST /api/profile/settings *",
      "POST /api/admin/roles/:username",
      "GET /api/library/pending",
      "POST /api/library/moderate/:id",
      "POST /api/library/post/:id",
      "GET /api/social/feed",
      "POST /api/social/feed/:id/engage",
      "POST /api/social/posts",
      "POST /api/social/posts/:id",
      "GET /api/social/groups",
      "POST /api/social/groups",
      "POST /api/social/groups/:slug",
      "GET /api/social/articles",
      "GET /api/social/articles/:slug",
      "POST /api/social/articles",
      "POST /api/social/articles/:slug/action",
      "GET /api/social/messages",
      "POST /api/social/messages",
      "GET /api/social/unread",
      "POST /api/social/messages/read",
      "POST /api/social/messages/:id",
      "GET /api/admin/notifications",
      "GET /api/admin/config",
      "GET /api/admin/support",
      "POST /api/admin/support",
      "POST /api/admin/ai/models",
      "POST /api/admin/ai/test",
      "GET /api/admin/feedback",
      "POST /api/admin/feedback/:id",
      "GET /api/admin/wiki",
      "POST /api/admin/wiki/:id",
      "GET /api/status",
      "GET /api/session",
      "GET /api/visitor-checkin/host *",
      "GET /api/place *",
      "POST /api/place *",
      "GET /api/floors/:id(\\d{1,4}) *",
      "GET /api/floors/:campus/:building/:storey *",
      "POST /api/login",
      "POST /api/register",
      "POST /api/logout",
      "POST /api/access/purchase *",
      "POST /api/access/quote",
      "GET /api/access/request/:id(P\\d{4,}) *",
      "GET /api/access/:floor(\\d{1,4}) *",
      "GET /api/admin/session",
      "POST /api/admin/login",
      "POST /api/admin/logout",
      "GET /api/admin/state",
      "POST /api/admin/settings",
      "POST /api/admin/payments/:id(P\\d{4,})",
      "POST /api/admin/users",
      "POST /api/admin/coupons",
      "POST /api/activity *",
      "GET /api/profile *",
      "GET /api/profile/log *",
      "GET /api/admin/engagement",
      "GET /api/admin/engagement/:name([^/]{1,40})",
      "GET /api/admin/activity",
      "POST /api/presence *",
      "POST /api/presence/say *",
      "POST /api/presence/mute *",
      "GET /api/presence/people *",
      "POST /api/presence/block *",
      "POST /api/presence/group/leave *",
      "POST /api/presence/report *",
      "POST /api/presence/leave *",
      "GET /api/admin/presence",
      "GET /api/admin/presence/messages",
      "GET /api/admin/presence/reports",
      "POST /api/crew/transcribe *",
      "POST /api/crew/speech *",
      "POST /api/crew/talk *",
    ]);
  } finally {
    a.close();
  }
});
