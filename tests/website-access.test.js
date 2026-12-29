import test from "node:test";
import assert from "node:assert/strict";
import { newcomer } from "./kit.js";
import { accounts, auth } from "../server/auth.js";
import { loadConfig } from "../server/config.js";
import { app } from "../server/http.js";
import { websitesFrom } from "../server/website.js";

const SITE = "https://site.example";

test("the website reaches accounts and passes, and nothing else does", async () => {
  const config = loadConfig({ PARK_WEBSITES: `${SITE}, https://old.example` }),
    service = auth(accounts(), true, config.server),
    server = app(service, "public", config);
  await new Promise((done) => server.listen(0, "127.0.0.1", done));
  const park = "http://127.0.0.1:" + server.address().port,
    ask = (path, { from = SITE, method = "GET", data, cookie } = {}) =>
      fetch(park + path, {
        method,
        headers: {
          Origin: from,
          ...(data && { "Content-Type": "application/json" }),
          ...(cookie && { Cookie: cookie }),
        },
        body: data && JSON.stringify(data),
      }),
    allowed = (answer) => answer.headers.get("access-control-allow-origin");
  try {
    // The browser asks first whether it may send a message.
    const first = await ask("/api/login", { method: "OPTIONS" });
    assert.equal(first.status, 204);
    assert.equal(allowed(first), SITE);
    assert.equal(first.headers.get("access-control-allow-credentials"), "true");
    assert.equal(
      first.headers.get("access-control-allow-headers"),
      "Content-Type",
    );

    const made = await ask("/api/register", {
      method: "POST",
      data: newcomer("nila"),
    });
    assert.equal(made.status, 200);
    assert.equal(allowed(made), SITE);
    const cookie = made.headers.get("set-cookie").split(";")[0],
      me = await (await ask("/api/session", { cookie })).json();
    assert.equal(me.username, "nila");
    assert.equal(
      (await (await ask("/api/config")).json()).website,
      SITE,
      "the park links to the first",
    );
    assert.equal(allowed(await ask("/api/profile", { cookie })), SITE);
    // A refusal is the website's to read too.
    const refused = await ask("/api/login", {
      method: "POST",
      data: { username: "nila", password: "wrong-password" },
    });
    assert.equal(refused.status, 401);
    assert.equal(allowed(refused), SITE);

    // Not what is inside the park, and never the administrator's page.
    for (const path of [
      "/api/admin/login",
      "/api/admin/state",
      "/api/presence",
      "/api/activity",
      "/api/crew/talk",
      "/api/floors/1",
      "/admin",
    ]) {
      assert.equal(allowed(await ask(path, { cookie })), null, path);
      const sent = await ask(path, { method: "POST", data: {}, cookie });
      assert.equal(sent.status, 403, path);
      assert.equal((await ask(path, { method: "OPTIONS" })).status, 405, path);
    }
    // Another site gets nothing, however like the website it looks.
    for (const from of [
      "https://site.example.evil.example",
      "http://site.example",
      "https://site.example:8443",
      "null",
    ]) {
      assert.equal(allowed(await ask("/api/session", { from, cookie })), null);
      const sent = await ask("/api/login", {
        from,
        method: "POST",
        data: newcomer("nila"),
      });
      assert.notEqual(sent.status, 200, from);
    }
  } finally {
    service.close();
    await new Promise((done) => server.close(done));
  }
});

test("a website's address is whole and secure, or the park does not start", () => {
  assert.deepEqual(websitesFrom(""), []);
  assert.deepEqual(websitesFrom("https://a.example/ , http://127.0.0.1:4186"), [
    "https://a.example",
    "http://127.0.0.1:4186",
  ]);
  for (const wrong of [
    "http://a.example",
    "a.example",
    "https://a.example/page",
    "*",
  ])
    assert.throws(() => loadConfig({ PARK_WEBSITES: wrong }), /PARK_WEBSITES/);
});

test("the profile names its floors, passes and entries for the website", async () => {
  const config = loadConfig({
      PARK_BKASH: "01700000000",
      PARK_WEBSITES: SITE,
    }),
    // The log keeps only floors the account may enter.
    service = auth(accounts(), true, {
      ...config.server,
      signupFreeHours: () => 24,
    }),
    server = app(service, "public", config);
  await new Promise((done) => server.listen(0, "127.0.0.1", done));
  const park = "http://127.0.0.1:" + server.address().port,
    send = (path, data, cookie = "") =>
      fetch(park + path, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: cookie },
        body: JSON.stringify(data),
      });
  try {
    const made = await send("/api/register", newcomer("rafi")),
      cookie = made.headers.get("set-cookie").split(";")[0],
      get = async (path) =>
        (await fetch(park + path, { headers: { Cookie: cookie } })).json();
    await send(
      "/api/activity",
      {
        events: [
          { kind: "floor", floor: 2 },
          { kind: "floor-left", floor: 2, seconds: 75 },
        ],
      },
      cookie,
    );
    const paid = await send(
      "/api/access/purchase",
      { plan: "campus", campus: 1, mode: "bKash", transaction: "AB12CD34EF" },
      cookie,
    );
    assert.equal(paid.status, 200);
    const me = await get("/api/profile");
    assert.deepEqual(
      [me.name, me.email, me.phone],
      ["Amina Khatun", "amina@example.com", "+8801712345678"],
    );
    // The session is what the rest of the park is told; it never has them.
    assert.equal("email" in (await get("/api/session")), false);
    assert.match(me.seen[0].name, /^C0F2 /);
    assert.ok(me.seen[0].place.length > 0);
    assert.match(me.passes[0].title, /^All of /);
    const { entries } = await get("/api/profile/log");
    assert.ok(entries.every((entry) => entry.text.length > 0));
    assert.ok(entries.some((entry) => /C0F2/.test(entry.text)));
  } finally {
    service.close();
    await new Promise((done) => server.close(done));
  }
});
