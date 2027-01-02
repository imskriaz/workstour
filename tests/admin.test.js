import test from "node:test";
import assert from "node:assert/strict";
import { ADMIN_COOKIE, createAdmin } from "../server/admin.js";
import { accounts, auth } from "../server/auth.js";
import { DEFAULTS, loadConfig } from "../server/config.js";
import { routes } from "../server/http.js";
import { createCoupons, createParkSettings } from "../server/park.js";
import { createPayments } from "../server/payments.js";
import { memoryRecords } from "../server/records.js";

const PASSWORD = "a-test-password";
const asAdmin = (token) => ({
  headers: { cookie: `${ADMIN_COOKIE}=${token}` },
});

test("the administrator signs in with the server's password and nothing else", async () => {
  const admin = createAdmin({ password: PASSWORD, attemptsPerMinute: 3 });
  assert.equal(admin.enabled, true);
  assert.equal(await admin.login("wrong-password", "a"), null);
  assert.equal(await admin.login(undefined, "a"), null);
  const token = await admin.login(PASSWORD, "a");
  assert.match(token, /^[a-f0-9]{64}$/);
  assert.equal(admin.of(asAdmin(token)), token);
  assert.equal(admin.of(asAdmin("0".repeat(64))), null);
  assert.equal(admin.of({ headers: {} }), null);
  // Too many tries from one address must wait, even with the right password.
  assert.equal(await admin.login(PASSWORD, "a"), "wait");
  assert.match(await admin.login(PASSWORD, "b"), /^[a-f0-9]{64}$/);
  admin.logout(token);
  assert.equal(admin.of(asAdmin(token)), null);
  // With no password set there is no administrator at all.
  const none = createAdmin();
  assert.equal(none.enabled, false);
  assert.equal(await none.login("", "a"), null);
  assert.equal(DEFAULTS.server.adminPassword, "");
  assert.throws(
    () => loadConfig({ PARK_ADMIN_PASSWORD: "short" }),
    /PARK_ADMIN_PASSWORD/,
  );
});

test("what the administrator changes is held to the same rules as the settings", async () => {
  const records = memoryRecords(),
    settings = createParkSettings(records.settings, DEFAULTS.access);
  assert.equal(settings.access().floorPrice, 20);
  await settings.set({ PARK_FLOOR_PRICE: "25", PARK_BKASH: "01700000000" });
  assert.equal(settings.access().floorPrice, 25);
  assert.equal(settings.access().campusPrice, 100, "the rest is untouched");
  // Another reader of the same records sees it.
  assert.equal(
    createParkSettings(records.settings, DEFAULTS.access).access().floorPrice,
    25,
  );
  // A wrong value is refused by name and changes nothing.
  await assert.rejects(
    settings.set({ PARK_FLOOR_PRICE: "-5" }),
    /PARK_FLOOR_PRICE/,
  );
  await assert.rejects(
    settings.set({ PARK_CURRENCY: "taka" }),
    /PARK_CURRENCY/,
  );
  await assert.rejects(
    settings.set({ PARK_ADMIN_PASSWORD: "let-me-in-please" }),
    /not a setting that can be changed here/,
  );
  assert.equal(settings.access().floorPrice, 25);
  // Cleared, a setting goes back to what the park started with.
  await settings.set({ PARK_FLOOR_PRICE: "" });
  assert.equal(settings.access().floorPrice, 20);

  const coupons = createCoupons(records.coupons);
  await coupons.save({ code: "eid25", kind: "percent", value: 25 });
  await coupons.save({ code: "EID25", kind: "percent", value: 30 });
  assert.equal(coupons.all().length, 1, "the same code replaces");
  assert.equal(coupons.find(" eid25 ").value, 30);
  await assert.rejects(coupons.save({ code: "x", kind: "percent", value: 5 }));
  await assert.rejects(coupons.remove("NONE"), /no coupon/);
  await coupons.remove("EID25");
  assert.deepEqual(coupons.all(), []);
});

test("only the administrator reaches the admin routes, and a coupon's price is the server's", async () => {
  const payments = createPayments(memoryRecords().payments),
    config = loadConfig({
      PARK_BKASH: "01700000000",
      PARK_ADMIN_PASSWORD: PASSWORD,
    }),
    service = auth(accounts(), true, { paidFloors: payments.floors }),
    router = routes(service, config, { payments });
  const call = async (method, path, { token, admin, body } = {}) => {
    const out = { headers: {} };
    await router.handle(
      {
        method,
        socket: { remoteAddress: "a" },
        headers: {
          ...(body ? { "content-type": "application/json" } : {}),
          ...(admin ? { cookie: `${ADMIN_COOKIE}=${admin}` } : {}),
        },
        async *[Symbol.asyncIterator]() {
          if (body) yield Buffer.from(JSON.stringify(body));
        },
      },
      {
        get headersSent() {
          return false;
        },
        setHeader(name, value) {
          out.headers[name] = value;
        },
        writeHead(status) {
          out.status = status;
        },
        end(text) {
          out.body = JSON.parse(text);
        },
      },
      path,
      token,
    );
    return out;
  };
  try {
    // Every admin route but signing in is closed to everyone else.
    const closed = router.list().filter((route) => route.admin);
    assert.deepEqual(closed.map((route) => route.path).sort(), [
      "/api/admin/activity",
      "/api/admin/ai/models",
      "/api/admin/ai/test",
      "/api/admin/config",
      "/api/admin/coupons",
      "/api/admin/engagement",
      "/api/admin/engagement/:name([^/]{1,40})",
      "/api/admin/feedback",
      "/api/admin/feedback/:id",
      "/api/admin/notifications",
      "/api/admin/payments/:id(P\\d{4,})",
      "/api/admin/presence",
      "/api/admin/presence/messages",
      "/api/admin/presence/reports",
      "/api/admin/roles/:username",
      "/api/admin/settings",
      "/api/admin/state",
      "/api/admin/support",
      "/api/admin/support",
      "/api/admin/users",
      "/api/admin/wiki",
      "/api/admin/wiki/:id",
    ]);
    const { token } = await service.login("weaver", "shuttle-pass", "a");
    for (const route of closed)
      assert.equal(
        (
          await call(
            route.method,
            route.path.replace(/:id.*/, "P0001").replace(/:name.*/, "weaver"),
            {
              token,
              body: route.method === "POST" ? {} : undefined,
            },
          )
        ).status,
        401,
        route.path + " must refuse a visitor",
      );
    assert.equal(
      (await call("POST", "/api/admin/login", { body: { password: "nope" } }))
        .status,
      401,
    );
    const signed = await call("POST", "/api/admin/login", {
      body: { password: PASSWORD },
    });
    assert.equal(signed.status, 200);
    const admin = signed.headers["Set-Cookie"].match(/=([a-f0-9]{64});/)[1];
    assert.match(signed.headers["Set-Cookie"], /HttpOnly; SameSite=Strict/);
    const state = (await call("GET", "/api/admin/state", { admin })).body;
    assert.equal(state.access.floorPrice, 20);
    assert.equal("adminPassword" in state.access, false);

    // The administrator changes a price; the visitor's checkout follows.
    const changed = await call("POST", "/api/admin/settings", {
      admin,
      body: { changes: { PARK_ALL_PRICE: "400" } },
    });
    assert.equal(changed.body.access.allPrice, 400);
    assert.deepEqual(
      (await call("GET", "/api/config")).body.access.plans.find(
        (plan) => plan.id === "all",
      ),
      { id: "all", price: 400, includes: [] },
    );
    assert.equal(
      (
        await call("POST", "/api/admin/settings", {
          admin,
          body: { changes: { PARK_ALL_PRICE: "many" } },
        })
      ).status,
      400,
    );

    // A coupon for campus passes only, good for one use.
    await call("POST", "/api/admin/coupons", {
      admin,
      body: {
        coupon: {
          code: "campus30",
          kind: "amount",
          value: 30,
          plans: ["campus"],
          limit: 1,
        },
      },
    });
    const quote = (plan, coupon) =>
      call("POST", "/api/access/quote", { token, body: { plan, coupon } });
    assert.deepEqual((await quote("campus", "campus30")).body, {
      price: 70,
      off: 30,
      listPrice: 100,
      coupon: "CAMPUS30",
      currency: "BDT",
    });
    assert.match((await quote("floor", "CAMPUS30")).body.error, /not for that/);
    assert.match((await quote("campus", "NOPE")).body.error, /no such coupon/);
    assert.equal((await quote("campus")).body.price, 100);
    // Bought with it, at the server's price whatever the browser says.
    const bought = await call("POST", "/api/access/purchase", {
      token,
      body: {
        plan: "campus",
        floor: 3,
        coupon: "campus30",
        price: 1,
        mode: "bKash",
        transaction: "8N7A6D5EE7",
      },
    });
    assert.equal(bought.body.price, 70);
    assert.equal(payments.all()[0].coupon, "CAMPUS30");
    assert.equal(payments.all()[0].listPrice, 100);
    // Its one use is taken, even while the payment waits.
    assert.match((await quote("campus", "CAMPUS30")).body.error, /used up/);
    // The administrator verifies it, and the floors are on the pass.
    assert.equal(
      (
        await call("POST", "/api/admin/payments/P0001", {
          admin,
          body: { verdict: "verified" },
        })
      ).body.payments[0].state,
      "verified",
    );
    assert.equal(service.get(token).grants.includes(3), true);
    assert.equal(
      (await call("GET", "/api/admin/state", { admin })).body.coupons[0].used,
      1,
    );
    // Signed out, the admin routes are closed again.
    await call("POST", "/api/admin/logout", { admin });
    assert.equal(
      (await call("GET", "/api/admin/state", { admin })).status,
      401,
    );
  } finally {
    service.close();
  }
});
