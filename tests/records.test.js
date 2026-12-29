import test from "node:test";
import assert from "node:assert/strict";
import { newcomer } from "./kit.js";
import { spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { accounts, auth } from "../server/auth.js";
import { createActivity } from "../server/activity.js";
import { createPayments } from "../server/payments.js";
import { createCoupons, createParkSettings } from "../server/park.js";
import { createPresenceLog } from "../server/presence-log.js";
import { moveData } from "../server/move-data.js";
import { memoryRecords, openRecords } from "../server/records.js";
import { addressOf } from "../server/database.js";
import { movedGrant } from "../server/floor-move.js";
import { WORLD } from "../core/world.js";
import { FLOORS } from "../shared/campus.js";

// The same checks over memory and over PostgreSQL. The second needs a server
// to make a database on and is skipped without one:
//   PARK_TEST_DATABASE_URL=postgres://user@127.0.0.1:5432/postgres npm test
// Each run makes its own database and removes it afterwards.
const server = process.env.PARK_TEST_DATABASE_URL;
const ways = [
  { name: "memory", skip: false, open: async () => [memoryRecords()] },
  {
    name: "PostgreSQL",
    skip: server ? false : "PARK_TEST_DATABASE_URL is not set",
    async open(t, processes = 1) {
      const { default: pg } = await import("pg"),
        name = "tour_test_" + randomUUID().slice(0, 8),
        admin = new pg.Client({ connectionString: server }),
        url = new URL(server);
      await admin.connect();
      await admin.query(`create database ${name}`);
      url.pathname = "/" + name;
      const opened = [];
      t.after(async () => {
        for (const records of opened) await records.close();
        await admin.query(`drop database ${name} with (force)`);
        await admin.end();
      });
      // Together, as two processes starting at once would: one brings the
      // schema up to date and the other waits.
      opened.push(
        ...(await Promise.all(
          Array.from({ length: processes }, () =>
            openRecords({ url: url.href, log: () => {} }),
          ),
        )),
      );
      for (const records of opened) records.url = url.href;
      return opened;
    },
  },
];
const until = async (check, what) => {
  for (let i = 0; i < 100; i++) {
    if (await check()) return;
    await new Promise((r) => setTimeout(r, 30));
  }
  assert.fail("never happened: " + what);
};
const pay = (transaction, floor = 3) => ({
    plan: "floor",
    floor,
    campus: 0,
    mode: "bKash",
    transaction,
  }),
  offer = { price: 20.5, currency: "BDT", months: 1 };

for (const { name, skip, open } of ways) {
  test(
    `${name}: accounts, sessions, payments, settings and coupons are kept as given`,
    {
      skip,
    },
    async (t) => {
      const [records] = await open(t),
        service = auth(accounts(), true, {
          kept: records,
          loginAttemptsPerMinute: 99,
        });
      t.after(() => service.close());
      const made = await service.register(newcomer("amina"), "a");
      assert.equal(made.status, 200);
      assert.equal(service.get(made.token).username, "amina");
      assert.match(service.visitOf(made.token), /^[0-9a-f-]{36}$/);
      // Neither the password nor the token itself is kept.
      const all = JSON.stringify([
        records.accounts.all(),
        records.sessions.all(),
      ]);
      assert.equal(all.includes("a-good-password"), false);
      assert.equal(all.includes(made.token), false);
      // Two people asking for one name at the same moment: one gets it.
      const both = await Promise.all([
        service.register(newcomer("karim"), "a"),
        service.register(newcomer("karim", "other-password"), "b"),
      ]);
      assert.deepEqual(both.map((r) => r.status).sort(), [200, 409]);
      await service.logout(made.token);
      assert.equal(service.get(made.token), null);

      const payments = createPayments(records.payments);
      // Two requests at once get two numbers; a transfer is used once.
      const [a, b] = await Promise.all([
        payments.request("amina", pay("AAA111"), offer),
        payments.request("karim", pay("BBB222"), offer),
      ]);
      assert.deepEqual([a.id, b.id].sort(), ["P0001", "P0002"]);
      await assert.rejects(
        payments.request("karim", pay("AAA111", 4), offer),
        /already been given/,
      );
      assert.deepEqual(payments.floors("amina"), []);
      const verdicts = await Promise.allSettled([
        payments.decide(a.id, "verified"),
        payments.decide(a.id, "rejected"),
      ]);
      assert.deepEqual(
        verdicts.map((v) => v.status),
        ["fulfilled", "rejected"],
        "a request is decided once",
      );
      assert.deepEqual(payments.floors("amina"), [3]);
      const entry = payments.all().find((e) => e.id === a.id);
      assert.equal(entry.price, 20.5);
      assert.equal(entry.coupon, null);
      await assert.rejects(payments.decide("P9999", "verified"), /No payment/);

      const settings = createParkSettings(records.settings);
      await settings.set({ PARK_FLOOR_PRICE: "25", PARK_BKASH: "01700000000" });
      assert.equal(settings.access().floorPrice, 25);
      // One wrong value and nothing changes.
      await assert.rejects(
        settings.set({ PARK_CAMPUS_PRICE: "90", PARK_FLOOR_PRICE: "-5" }),
        /PARK_FLOOR_PRICE/,
      );
      assert.deepEqual(settings.changes(), {
        PARK_FLOOR_PRICE: "25",
        PARK_BKASH: "01700000000",
      });
      await settings.set({ PARK_FLOOR_PRICE: "" });
      assert.equal(settings.access().floorPrice, 20);

      const coupons = createCoupons(records.coupons);
      await coupons.save({ code: "eid26", kind: "percent", value: 10 });
      const coupon = coupons.find(" EID26 ");
      assert.equal(coupon.code, "EID26");
      await coupons.remove("EID26");
      assert.deepEqual(coupons.all(), []);
      await assert.rejects(coupons.remove("EID26"), /no coupon/);
    },
  );

  test(`${name}: what visitors said is searched`, { skip }, async (t) => {
    const [records] = await open(t),
      log = createPresenceLog(records),
      say = (from, to, text, channel = "direct", kind = "text") =>
        records.messages.add({
          id: "m",
          from,
          to,
          text,
          channel,
          kind,
          at: new Date().toISOString(),
        });
    await say("amina", "karim", "Where is the 100% cotton floor?");
    await say("karim", "amina", "Upstairs");
    await say("rafi", null, "wave", "near", "emote");
    await records.reports.add({
      from: "rafi",
      who: "karim",
      text: "rude",
      at: new Date().toISOString(),
    });
    assert.equal((await log.messages({ who: "AMINA" })).total, 2);
    assert.equal((await log.messages({ q: "100%" })).total, 1);
    assert.equal((await log.messages({ kind: "emote" })).entries[0].to, null);
    const newest = await log.messages({ limit: 1 });
    assert.equal(newest.entries.length, 1);
    assert.equal(newest.entries[0].from, "rafi", "newest first");
    assert.equal(newest.total, 3);
    assert.equal((await log.reports({ who: "karim" })).entries[0].text, "rude");
  });

  test(
    `${name}: a visitor's log adds up, page by page`,
    { skip },
    async (t) => {
      const [records] = await open(t);
      let clock = Date.parse("2026-12-11T06:00:00.000Z");
      const activity = createActivity(records, {
          days: 30,
          now: () => (clock += 1000),
        }),
        visit = randomUUID(),
        later = randomUUID(),
        amina = { username: "amina", grants: [1, 2, 3] };
      await activity.note("amina", "signed-in", { visit });
      const { kept } = await activity.report(amina, visit, [
        { kind: "floor", floor: 1 },
        { kind: "machine", floor: 1, detail: "Start\u0007" },
        { kind: "floor-left", floor: 1, seconds: 90.4 },
        { kind: "floor", floor: 2 },
        { kind: "crew", floor: 2, detail: "Ring spinning master" },
        // None of these may be reported by a browser.
        { kind: "floor", floor: 9 },
        { kind: "floor", floor: 99999 },
        { kind: "campus", campus: 999 },
        { kind: "payment-verified", floor: 1 },
        { kind: "toString" },
        null,
      ]);
      assert.equal(kept, 5);
      await activity.report(amina, later, [{ kind: "floor", floor: 1 }]);
      await activity.note("karim", "registered", { visit: randomUUID() });

      const mine = await activity.of("amina");
      assert.equal(mine.visits, 2);
      assert.equal(mine.floors, 2);
      assert.equal(mine.campuses, 1);
      assert.equal(mine.seconds, 90);
      assert.equal(mine.machines, 1);
      assert.equal(mine.people, 1);
      assert.deepEqual(
        mine.seen.map(({ floor, times, seconds }) => [floor, times, seconds]),
        [
          [1, 2, 90],
          [2, 1, 0],
        ],
      );
      // One visit alone, for an account many people share.
      const once = await activity.of("amina", later);
      assert.equal(once.floors, 1);
      assert.equal(once.visits, 1);
      const nobody = await activity.of("nobody");
      assert.equal(nobody.last, null);
      assert.deepEqual(nobody.seen, []);

      const all = await activity.visitors();
      assert.deepEqual(
        all.map((v) => [v.username, v.visits, v.floors]),
        [
          ["karim", 1, 0],
          ["amina", 2, 2],
        ],
      );
      // Page by page, nothing twice and nothing missed.
      const page = await activity.search({ who: "amina", limit: 4 }),
        rest = await activity.search({
          who: "amina",
          limit: 4,
          before: page.entries.at(-1).n,
        });
      assert.equal(page.total, 7);
      assert.equal(page.entries.length + rest.entries.length, 7);
      assert.equal(page.entries[0].visit, later);
      assert.equal(rest.entries.at(-1).kind, "signed-in");
      assert.equal((await activity.search({ q: "master" })).total, 1);
      assert.equal((await activity.search({ kind: "machine" })).total, 1);
      assert.equal(
        (await activity.search({ kind: "machine" })).entries[0].detail,
        "Start",
      );
      assert.equal((await activity.search({ campus: "0" })).total, 6);
      assert.equal(
        (await activity.search({ from: "2026-12-12T00:00:00Z" })).total,
        0,
      );
      // Old entries go when their time is up.
      assert.equal(await activity.tidy(), 0);
      clock += 31 * 86400000;
      assert.equal(await activity.tidy(), 8);
      assert.equal((await activity.search()).total, 0);
    },
  );

  test(`${name}: an older park's files are moved once`, { skip }, async (t) => {
    const [records] = await open(t),
      dir = mkdtempSync(join(tmpdir(), "park-move-")),
      put = (file, text) => writeFileSync(join(dir, file), text);
    put(
      "accounts.json",
      JSON.stringify([
        {
          username: "amina",
          salt: "ab",
          hash: "C".repeat(64),
          // As an older file may write them: an address, a capital digest.
          grants: [
            1,
            2,
            "jute-mill/D12/1",
            "buying-office/D01/2",
            "buying-office/D02/2",
          ],
          package: "visitor",
          made: "2026-12-06T10:00:00.000Z",
        },
        { username: "demo", removed: true },
      ]),
    );
    put(
      "settings.json",
      '{"PARK_FLOOR_PRICE":"30","PARK_FREE_FLOORS":"1,505,509,695"}',
    );
    put(
      "payments.json",
      JSON.stringify([
        {
          ...pay("OFFICE", 509),
          ...offer,
          id: "P0001",
          username: "amina",
          campus: 13,
          listPrice: offer.price,
          state: "pending",
          asked: "2026-12-06T10:00:00.000Z",
        },
      ]),
    );
    put(
      "visitor-messages.jsonl",
      '{"id":"1","from":"a","to":"b","kind":"text","text":"hi","channel":"direct","at":"2026-12-09T10:00:00.000Z"}\n{"id":"2","fr',
    );
    // A fault in any file is named, and nothing has been moved.
    put("coupons.json", '[{"code":"x"}]');
    await assert.rejects(moveData(dir, records), /coupons\.json: .*letters/);
    assert.equal(records.accounts.all().length, 0);
    put("coupons.json", "[]");
    const first = await moveData(dir, records);
    assert.deepEqual(first.accounts, { found: 2, moved: 2 });
    assert.deepEqual(first.messages, { found: 1, moved: 1 });
    assert.deepEqual(first.payments, { found: 1, moved: 1 });
    const again = await moveData(dir, records);
    for (const { moved } of Object.values(again)) assert.equal(moved, 0);
    const { grants, hash } = records.accounts.get("amina");
    assert.equal(hash, "c".repeat(64));
    assert.deepEqual(grants.slice(0, 2), [1, 2]);
    // The files are in the old numbering: the address moves with its section.
    assert.equal(grants[2], movedGrant("jute-mill/D12/1"));
    const office = WORLD.floorAtSection("buying-office/merchandising").id;
    const samples = WORLD.floorAtSection("buying-office/sample-room").id;
    assert.deepEqual(grants.slice(3), [office, samples]);
    assert.equal(records.payments.get("P0001").floor, office);
    assert.equal(records.payments.get("P0001").pairedFloor, samples);
    assert.equal(records.payments.get("P0001").campus, 23);
    assert.equal(
      records.accounts.get("amina").made,
      "2026-12-06T10:00:00.000Z",
    );
    const service = auth(accounts(), true, { kept: records });
    t.after(() => service.close());
    assert.equal((await service.login("demo", "demo", "a")).status, 401);
    const access = createParkSettings(records.settings).access();
    assert.equal(access.floorPrice, 30);
    assert.equal(access.freeFloors, `1,${office},${samples}`);
  });
}

test(
  "PostgreSQL: two park processes agree, and a restart forgets nothing",
  {
    skip: ways[1].skip,
  },
  async (t) => {
    const [one, two] = await ways[1].open(t, 2),
      here = auth(accounts(), true, { kept: one }),
      there = auth(accounts(), true, { kept: two });
    t.after(() => {
      here.close();
      there.close();
    });
    const { token } = await here.register(newcomer("amina"), "a");
    await until(() => there.get(token), "the other process knows the session");
    assert.equal(
      (await there.login("amina", "a-good-password", "b")).status,
      200,
    );
    // The payments tool decides while the park runs.
    const park = createPayments(one.payments),
      tool = createPayments(two.payments);
    const [a, b] = await Promise.all([
      park.request("amina", pay("AAA111"), offer),
      tool.request("karim", pay("BBB222"), offer),
    ]);
    assert.notEqual(a.id, b.id, "two processes never give one number twice");
    await until(() => tool.all().length === 2, "the tool sees both requests");
    await tool.decide(a.id, "verified");
    await until(
      () => here.get(token) && park.floors("amina").includes(3),
      "the verified floor is on the pass",
    );
    await assert.rejects(park.decide(a.id, "rejected"), /already verified/);
    // So do the park's own tools, run beside it.
    const run = (tool, ...words) =>
      spawnSync(process.execPath, [`server/${tool}.js`, ...words], {
        env: {
          ...process.env,
          PARK_ENV_FILE: "",
          PARK_ACCOUNTS: "",
          PARK_PASSWORD: "a-long-password",
          PARK_DATABASE_URL: one.url,
        },
        encoding: "utf8",
      });
    const made = run("account", "rafi", "1-3");
    assert.equal(made.status, 0, made.stderr);
    assert.match(run("account", "rafi", "1").stderr, /taken/);
    await until(
      async () =>
        (await here.login("rafi", "a-long-password", "c")).status === 200,
      "the account made by the tool signs in",
    );
    const waiting = run("verify");
    assert.equal(waiting.status, 0, waiting.stderr);
    assert.match(waiting.stdout, new RegExp(b.id));
    const verified = run("verify", "verify", b.id);
    assert.equal(verified.status, 0, verified.stderr);
    assert.match(verified.stdout, /is on karim's pass/);
    await until(() => park.floors("karim").includes(3), "that pass too");
    await there.remove("amina");
    await until(() => !here.get(token), "the removed visitor is signed out");
    // The connection that hears of changes drops: what was missed is read in.
    await two.db.query(
      "select pg_terminate_backend(pid) from pg_stat_activity where datname = current_database() and query like 'listen%'",
    );
    await two.settings.put({ name: "PARK_FLOOR_PRICE", value: "33" });
    await until(
      () => one.settings.get("PARK_FLOOR_PRICE")?.value === "33",
      "a change made meanwhile is read in",
    );
  },
);

test("a database that cannot be used is named without its password", async () => {
  assert.equal(
    addressOf("postgres://tour:secret-word@127.0.0.1:1/park"),
    "127.0.0.1:1/park",
  );
  await assert.rejects(
    openRecords({
      url: "postgres://tour:secret-word@127.0.0.1:1/park",
      log: () => {},
    }),
    (error) =>
      /PARK_DATABASE_URL.*127\.0\.0\.1:1\/park/.test(error.message) &&
      !error.message.includes("secret-word"),
  );
  assert.ok(FLOORS.length > 3);
});
