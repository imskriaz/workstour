import test from "node:test";
import assert from "node:assert/strict";
import { newcomer } from "./kit.js";
import { accounts, auth } from "../server/auth.js";
import { contactFrom } from "../shared/contact.js";
import { routes } from "../server/http.js";
import { memoryRecords } from "../server/records.js";
import { clientAddress, secureMark } from "../server/client.js";
import { offerOf } from "../server/park-routes.js";
import { loadConfig } from "../server/config.js";
import { freeHours, freeTimeName } from "../shared/free-time.js";
import { createFreeWatch } from "../src/free-watch.js";
import { FLOORS } from "../shared/campus.js";

test("a visitor makes an account of their own, with no floors until a pass is bought", async () => {
  const records = memoryRecords(),
    service = auth(accounts(), true, {
      kept: records,
      loginAttemptsPerMinute: 50,
    });
  try {
    const made = await service.register(newcomer(" Amina.K "), "a");
    assert.equal(made.status, 200);
    assert.deepEqual(made.info.grants, []);
    assert.equal(made.info.username, "amina.k", "names are kept in lower case");
    assert.equal(made.info.package, "visitor");
    assert.equal(made.info.card.kind, "visitor");
    assert.equal(service.get(made.token).username, "amina.k");
    // Only a salted verifier is kept, never the password.
    const [kept] = records.accounts.all();
    assert.equal(JSON.stringify(kept).includes("a-good-password"), false);
    assert.match(kept.hash, /^[0-9a-f]{64}$/);
    // They sign in with it afterwards; a wrong password does not.
    assert.equal(
      (await service.login("amina.k", "a-good-password", "a")).status,
      200,
    );
    // A phone may write the first letter large, as it did when it was made.
    assert.equal(
      (await service.login("Amina.K", "a-good-password", "a")).status,
      200,
    );
    assert.equal(
      (await service.login("amina.k", "wrong-one", "a")).status,
      401,
    );
    // Another park process reading the same records knows the account.
    const other = auth(accounts(), true, { kept: records });
    assert.equal(
      (await other.login("amina.k", "a-good-password", "b")).status,
      200,
    );
    other.close();
    // What cannot be made, and why.
    for (const [name, password, status, why] of [
      ["amina.k", "another-password", 409, /taken/],
      ["AMINA.K", "another-password", 409, /taken/],
      ["visitor", "another-password", 409, /taken/],
      ["ab", "a-good-password", 400, /3 to 24/],
      ["has space", "a-good-password", 400, /3 to 24/],
      ["-dash", "a-good-password", 400, /3 to 24/],
      ["karim", "short", 400, /at least 8/],
      ["karim", "x".repeat(201), 400, /too long/],
      ["karim", undefined, 400, /at least 8/],
    ]) {
      const refused = await service.register(
        { ...newcomer(name), password },
        "a",
      );
      assert.equal(refused.status, status, name);
      assert.match(refused.error, why);
    }
    assert.equal(records.accounts.all().length, 1);
  } finally {
    service.close();
  }
  // Too many tries from one address must wait.
  const strict = auth(accounts(), true, { loginAttemptsPerMinute: 2 });
  try {
    await strict.register(newcomer("one"), "z");
    await strict.register(newcomer("two"), "z");
    assert.equal((await strict.register(newcomer("three"), "z")).status, 429);
  } finally {
    strict.close();
  }
});

test("an account says who its visitor is, and only they and the administrator are told", async () => {
  const records = memoryRecords(),
    service = auth(accounts(), true, {
      kept: records,
      loginAttemptsPerMinute: 99,
    }),
    row = (name) => service.list().find((a) => a.username === name),
    of = ({ name, email, phone }) => [name, email, phone];
  try {
    const made = await service.register(
      {
        ...newcomer("amina"),
        name: "  আমিনা   খাতুন ",
        email: " Amina@Example.com ",
        phone: "০১৭১২-৩৪৫৬৭৮",
      },
      "a",
    );
    const who = ["আমিনা খাতুন", "amina@example.com", "+8801712345678"];
    assert.deepEqual(of(service.contactOf("amina")), who);
    assert.deepEqual(of(row("amina")), who);
    for (const told of [made.info, service.get(made.token)])
      assert.equal(/example\.com|01712/.test(JSON.stringify(told)), false);
    for (const [given, why] of [
      [{ name: "" }, /your name/],
      [{ name: "7" }, /your name/],
      [{ name: undefined }, /your name/],
      [{ name: ["Amina"] }, /your name/],
      [{ email: "amina" }, /email address/],
      [{ email: "amina@example" }, /email address/],
      [{ email: "a b@example.com" }, /email address/],
      [{ phone: "" }, /mobile number/],
      [{ phone: "01212345678" }, /mobile number/],
      [{ phone: "+880171234567" }, /mobile number/],
      [{ phone: "call me" }, /mobile number/],
    ]) {
      const refused = await service.register(
        { ...newcomer("karim"), ...given },
        "a",
      );
      assert.equal(refused.status, 400, JSON.stringify(given));
      assert.match(refused.error, why);
    }
    for (const [typed, kept] of [
      ["+880 1712-345678", "+8801712345678"],
      ["8801712345678", "+8801712345678"],
      ["+44 (20) 7946 0958", "+442079460958"],
    ])
      assert.equal(
        contactFrom({ phone: typed }, { required: false }).phone,
        kept,
      );
    // The administrator corrects one and leaves the rest, or clears it.
    await service.change("amina", { phone: "01812345678" });
    assert.deepEqual(of(row("amina")), [who[0], who[1], "+8801812345678"]);
    await service.change("amina", { phone: "" });
    assert.equal(row("amina").phone, null);
    await assert.rejects(service.change("amina", { email: "x" }), /email/);
    // One made by the administrator, or before this was asked, has none.
    await service.create({ username: "karim", password: "word" });
    assert.deepEqual(of(row("karim")), [null, null, null]);
    assert.deepEqual(of(service.contactOf("visitor")), [null, null, null]);
  } finally {
    service.close();
  }
});

test("the administrator can edit and remove any account, the park's own included", async () => {
  const records = memoryRecords(),
    service = auth(accounts(), true, { kept: records });
  try {
    const row = (name) => service.list().find((a) => a.username === name);
    assert.equal(row("demo").source, "park");
    assert.equal(row("demo").floors, FLOORS.length);
    assert.equal(service.list().length, 3);
    // A change to a built-in account is kept and wins over the built-in one.
    const { token } = await service.login("demo", "demo", "a");
    await service.change("demo", { grants: [1, 2] });
    assert.equal(row("demo").floors, 2);
    assert.equal(row("demo").source, "park");
    assert.equal(service.list().length, 3, "it is listed once");
    assert.deepEqual(
      service.get(token).grants,
      [1, 2],
      "whoever is in follows",
    );
    // A new password ends every visit made with the old one.
    await service.change("demo", { password: "another-word" });
    assert.equal(service.get(token), null);
    assert.equal((await service.login("demo", "demo", "a")).status, 401);
    assert.equal(
      (await service.login("demo", "another-word", "a")).status,
      200,
    );
    // Another park process reading the same records sees the change.
    const other = auth(accounts(), true, { kept: records });
    assert.equal((await other.login("demo", "another-word", "b")).status, 200);
    other.close();
    // Removed, it cannot sign in, is not listed, and its name stays taken.
    await service.remove("demo");
    assert.equal(row("demo"), undefined);
    assert.equal(service.get(token), null);
    assert.equal(
      (await service.login("demo", "another-word", "a")).status,
      401,
    );
    assert.equal((await service.register(newcomer("demo"), "a")).status, 409);
    // One made here is made, changed and removed the same way.
    await service.create({ username: "Karim", password: "word", grants: [5] });
    assert.equal(row("karim").source, "visitor");
    await service.change("karim", { package: "teacher" });
    assert.equal(row("karim").package, "teacher");
    assert.equal(row("karim").floors, 1, "what was not changed is kept");
    await service.remove("karim");
    assert.equal(row("karim"), undefined);
    await assert.rejects(service.change("nobody", {}), /no account "nobody"/);
    await assert.rejects(service.remove("nobody"), /no account "nobody"/);
    await assert.rejects(
      service.create({ username: "visitor", password: "word" }),
      /taken/,
    );
    await assert.rejects(
      service.create({ username: "amina", password: "abc" }),
      /4 to 200/,
    );
  } finally {
    service.close();
  }
});

test("making an account is a feature the park can switch off", () => {
  const service = auth(accounts(), true);
  try {
    const route = routes(service)
      .list()
      .find((r) => r.path === "/api/register");
    assert.equal(route.feature, "signup");
    assert.equal(route.session, false, "it is for people with no account yet");
  } finally {
    service.close();
  }
});

test("every floor is free for the set time after signing up, then the pass is the visitor's own", async (t) => {
  t.mock.timers.enable({
    apis: ["Date"],
    now: Date.parse("2026-12-11T08:00Z"),
  });
  let hours = 24;
  const records = memoryRecords(),
    service = auth(accounts(), true, {
      kept: records,
      sessionHours: 720,
      freeFloors: () => [1],
      paidFloors: (name) => (name === "amina" ? [7] : []),
      signupFreeHours: () => hours,
    });
  try {
    const made = await service.register(newcomer("amina"), "a");
    assert.equal(made.info.grants.length, FLOORS.length);
    assert.equal(made.info.freeUntil, "2026-12-12T08:00:00.000Z");
    assert.deepEqual(
      service.ownFloors("amina").sort(),
      [1, 7],
      "what they hold without the free time, so a pass can still be bought",
    );
    const row = () => service.list().find((a) => a.username === "amina");
    assert.equal(row().freeUntil, "2026-12-12T08:00:00.000Z");
    // Changing the setting, or the account, does not move a time given.
    hours = 0;
    await service.change("amina", { package: "student" });
    t.mock.timers.setTime(Date.parse("2026-12-12T07:59:59Z"));
    assert.equal(service.get(made.token).grants.length, FLOORS.length);
    t.mock.timers.setTime(Date.parse("2026-12-12T08:00:00Z"));
    assert.deepEqual(service.get(made.token).grants.sort(), [1, 7]);
    assert.equal(service.get(made.token).freeUntil, undefined);
    assert.equal(row().freeUntil, null);
    // Signing in again does not start it again.
    const back = await service.login("amina", "a-good-password", "a");
    assert.equal(back.info.freeUntil, undefined);
    // With the setting at 0 a new account has only the sample floors.
    const later = await service.register(newcomer("karim"), "a");
    assert.deepEqual(later.info.grants, [1]);
    assert.equal(later.info.freeUntil, undefined);
  } finally {
    service.close();
  }
});

test("the free time is written in hours or days, and a wrong value is refused by name", () => {
  for (const [written, hours] of [
    ["0", 0],
    ["1h", 1],
    ["12 h", 12],
    ["3d", 72],
  ]) {
    assert.equal(
      loadConfig({ PARK_SIGNUP_FREE: written }).access.signupFree,
      written,
    );
    assert.equal(freeHours(written), hours);
  }
  for (const wrong of ["1", "0d", "-1d", "2w", "1000d", "1.5h"])
    assert.throws(
      () => loadConfig({ PARK_SIGNUP_FREE: wrong }),
      /PARK_SIGNUP_FREE must be a number of hours or days/,
    );
  assert.equal(freeHours(loadConfig({}).access.signupFree), 24);
  assert.deepEqual([1, 12, 24, 72, 36].map(freeTimeName), [
    "1 hour",
    "12 hours",
    "1 day",
    "3 days",
    "36 hours",
  ]);
  // It is offered only where an account can be made.
  const access = loadConfig({}).access;
  assert.equal(
    offerOf(access, { features: { signup: true } }).signupFreeHours,
    24,
  );
  assert.equal(offerOf(access, { features: {} }).signupFreeHours, 0);
});

test("the visitor's own address is taken from the tunnel's header only when the request comes from this machine", () => {
  const ask = (from, headers = {}) => ({
      socket: { remoteAddress: from },
      headers,
    }),
    told = { "cf-connecting-ip": "203.0.113.9" },
    of = clientAddress("CF-Connecting-IP");
  assert.equal(of(ask("127.0.0.1", told)), "203.0.113.9");
  assert.equal(of(ask("::1", told)), "203.0.113.9");
  assert.equal(of(ask("198.51.100.4", told)), "198.51.100.4");
  assert.equal(of(ask("127.0.0.1")), "127.0.0.1");
  assert.equal(
    of(ask("127.0.0.1", { "cf-connecting-ip": "anyone" })),
    "127.0.0.1",
  );
  assert.equal(clientAddress("")(ask("127.0.0.1", told)), "127.0.0.1");
  assert.equal(
    secureMark(ask("::1", { "x-forwarded-proto": "https" })),
    "; Secure",
  );
  assert.equal(secureMark(ask("::1")), "");
});

test("when the free time ends during a visit the pass on the card is the one the server gives", async (t) => {
  t.mock.timers.enable({ apis: ["Date", "setTimeout"], now: 0 });
  const here = {
    username: "amina",
    grants: [1, 2, 3],
    freeUntil: new Date(1000).toISOString(),
  };
  let visitor = here,
    asked = 0,
    ended = 0,
    // First the park's clock is a little behind; then the network fails.
    answers = [
      { username: "amina", grants: [1, 2, 3], freeUntil: here.freeUntil },
      Error("offline"),
      { username: "amina", grants: [1] },
    ];
  const settle = () => new Promise((done) => setImmediate(done)),
    watch = createFreeWatch({
      current: () => visitor,
      session: async () => {
        asked++;
        const answer = answers.shift();
        if (answer instanceof Error) throw answer;
        return answer;
      },
      ended: () => ended++,
    });
  watch.start();
  t.mock.timers.tick(999);
  await settle();
  assert.equal(asked, 0);
  t.mock.timers.tick(1);
  await settle();
  assert.deepEqual([asked, ended], [1, 0]);
  t.mock.timers.tick(60_000);
  await settle();
  assert.deepEqual([asked, ended], [2, 0]);
  t.mock.timers.tick(60_000);
  await settle();
  assert.deepEqual([asked, ended], [3, 1]);
  assert.deepEqual(here.grants, [1]);
  assert.equal(here.freeUntil, undefined);
  // Someone who has left is not asked about.
  visitor = { ...here, freeUntil: new Date(Date.now() + 10).toISOString() };
  watch.start();
  watch.stop();
  t.mock.timers.tick(1000);
  await settle();
  assert.equal(asked, 3);
});
