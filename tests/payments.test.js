import test from "node:test";
import assert from "node:assert/strict";
import { expectedFreeFloors, newcomer } from "./kit.js";
import {
  addRequest,
  cleanPayment,
  coveredFloors,
  decideRequest,
  monthsOn,
  paidFloors,
  paymentStatus,
} from "../shared/payments.js";
import { createPayments, paymentCampusName } from "../server/payments.js";
import { memoryRecords } from "../server/records.js";
import { floorsFrom } from "../core/floor-grants.js";
import { accounts, auth } from "../server/auth.js";
import { DEFAULTS, loadConfig } from "../server/config.js";
import { routes } from "../server/http.js";
import { CAMPUSES, FLOORS } from "../shared/campus.js";
import {
  addonList,
  addonsFor,
  addonsOnSale,
  includedWith,
} from "../shared/addons.js";

// A small park of two campuses, to tell a campus pass from a pass for all.
const floors = [
    { id: 1, campus: 0 },
    { id: 2, campus: 0 },
    { id: 3, campus: 0 },
    { id: 4, campus: 1 },
    { id: 5, campus: 1 },
  ],
  rules = { modes: ["bKash", "Rocket", "Nagad"], floors },
  sold = (price) => ({ price, currency: "BDT", months: 1 }),
  pay = (plan, floor, transaction, mode = "bKash") =>
    cleanPayment({ plan, floor, mode, transaction }, rules);

test("a payment is a pass, a wallet the park takes and a transaction ID", () => {
  assert.deepEqual(
    cleanPayment(
      { floor: 3, mode: "bkash", transaction: " 8n7a 6d5ee7 " },
      rules,
    ),
    {
      plan: "floor",
      floor: 3,
      campus: 0,
      mode: "bKash",
      transaction: "8N7A6D5EE7",
    },
  );
  // A campus pass names a campus, or a floor in it as at a reader.
  assert.deepEqual(pay("campus", 4, "AAA111").campus, 1);
  assert.equal(pay("campus", 4, "AAA111").floor, null);
  assert.equal(
    cleanPayment(
      { plan: "campus", campus: 1, mode: "Nagad", transaction: "AAA111" },
      rules,
    ).campus,
    1,
  );
  // A pass for every campus names neither.
  assert.deepEqual(
    cleanPayment({ plan: "all", mode: "Rocket", transaction: "AAA111" }, rules),
    {
      plan: "all",
      floor: null,
      campus: null,
      mode: "Rocket",
      transaction: "AAA111",
    },
  );
  assert.throws(() => pay("floor", 99, "8N7A6D5EE7"), /Unknown floor/);
  assert.throws(
    () =>
      cleanPayment(
        { plan: "campus", campus: 7, mode: "bKash", transaction: "AAA111" },
        rules,
      ),
    /Unknown campus/,
  );
  assert.throws(() => pay("lifetime", 3, "8N7A6D5EE7"), /Choose what to add/);
  assert.throws(
    () => pay("floor", 3, "8N7A6D5EE7", "cheque"),
    /Choose how you sent it: bKash, Rocket, Nagad/,
  );
  for (const transaction of ["", "abc", "8N7A-6D5E", "X".repeat(21)])
    assert.throws(() => pay("floor", 3, transaction), /transaction ID/);
  assert.throws(() => cleanPayment(null, rules), /Unknown floor/);
});

test("a pass covers its floor, its campus or everything, for whole months", () => {
  assert.deepEqual(coveredFloors(pay("floor", 2, "AAA111"), floors), [2]);
  assert.deepEqual(
    coveredFloors(pay("campus", 2, "AAA111"), floors),
    [1, 2, 3],
  );
  assert.deepEqual(coveredFloors(pay("campus", 5, "AAA111"), floors), [4, 5]);
  assert.deepEqual(
    coveredFloors(pay("all", undefined, "AAA111"), floors),
    [1, 2, 3, 4, 5],
  );
  assert.equal(
    monthsOn("2026-12-02T09:30:00.000Z", 1),
    "2027-01-02T09:30:00.000Z",
  );
  // A month that is shorter ends on its own last day.
  assert.equal(
    monthsOn("2027-01-31T09:30:00.000Z", 1),
    "2027-02-28T09:30:00.000Z",
  );
  assert.equal(
    monthsOn("2026-12-02T09:30:00.000Z", 3),
    "2027-03-02T09:30:00.000Z",
  );
});

test("former campus payments cover their Offices building only", async () => {
  const kept = memoryRecords().payments;
  const payments = createPayments(kept);
  const offices = CAMPUSES.find(({ slug }) => slug === "visitor-centre");
  for (const [sourceCampus, name] of [
    [13, "Buying office"],
    [22, "Teaching block"],
    [23, "Visitor centre"],
  ]) {
    const payment = {
      plan: "campus",
      campus: offices.id,
      sourceCampus,
      mode: "bKash",
      transaction: `ABC${sourceCampus}`,
    };
    const user = `buyer${sourceCampus}`;
    assert.equal(paymentCampusName(payment), name);
    const request = await payments.request(user, payment, sold(100));
    // A waiting request for part of Offices does not block a new full pass.
    const whole = await payments.request(
      user,
      {
        ...payment,
        transaction: `DEF${sourceCampus}`,
        sourceCampus: undefined,
      },
      sold(100),
    );
    const expected = FLOORS.filter(
      ({ registerId }) => registerId === sourceCampus,
    ).map(({ id }) => id);
    assert.equal(payments.status(user, expected[0]).status, "pending");
    await payments.decide(request.id, "verified");
    assert.deepEqual(payments.floors(user), expected);
    assert.deepEqual(
      payments.request_status(user, request.id).floors,
      expected,
    );
    await payments.decide(whole.id, "verified");
    assert.deepEqual(new Set(payments.floors(user)), new Set(offices.floors));
  }
});

test("a migrated floor payment covers its original and paired floors only", async () => {
  const payments = createPayments(memoryRecords().payments);
  const [office, samples, teaching] = ["C23F2", "C23F6", "C23F3"].map((code) =>
    FLOORS.find((floor) => floor.code === code),
  );
  const base = {
    plan: "floor",
    campus: office.campus,
    mode: "bKash",
  };
  const request = await payments.request(
    "buyer",
    {
      ...base,
      floor: office.id,
      pairedFloor: samples.id,
      transaction: "ABC123",
    },
    sold(20),
  );
  assert.equal(payments.status("buyer", samples.id).status, "pending");
  await assert.rejects(
    payments.request(
      "buyer",
      { ...base, floor: samples.id, transaction: "DEF456" },
      sold(20),
    ),
    /already waiting/,
  );
  await payments.decide(request.id, "verified");
  assert.deepEqual(payments.floors("buyer"), [office.id, samples.id]);
  assert.deepEqual(payments.request_status("buyer", request.id).floors, [
    office.id,
    samples.id,
  ]);
  assert.equal(payments.status("buyer", teaching.id).status, "none");
  const newPayment = cleanPayment(
    {
      ...base,
      floor: samples.id,
      pairedFloor: office.id,
      transaction: "GHI789",
    },
    { floors: FLOORS, modes: [base.mode] },
  );
  assert.deepEqual(coveredFloors(newPayment, FLOORS), [samples.id]);
});

test("a request waits until the park verifies it, counts for a month, then runs out", () => {
  const t1 = "2026-12-02T09:00:00.000Z",
    t2 = "2026-12-02T10:00:00.000Z",
    during = "2026-12-20T00:00:00.000Z",
    after = "2027-01-02T10:00:00.001Z";
  let { list, entry } = addRequest(
    [],
    "amina",
    pay("floor", 3, "AAA111"),
    sold(20),
    t1,
  );
  assert.deepEqual(entry, {
    id: "P0001",
    username: "amina",
    plan: "floor",
    floor: 3,
    campus: 0,
    mode: "bKash",
    transaction: "AAA111",
    coupon: null,
    listPrice: 20,
    price: 20,
    currency: "BDT",
    months: 1,
    state: "pending",
    asked: t1,
    decided: null,
    until: null,
  });
  assert.deepEqual(
    paidFloors(list, "amina", floors, t2),
    [],
    "waiting is not paid",
  );
  assert.equal(paymentStatus(list, "amina", 3, floors, t2).status, "pending");
  assert.equal(paymentStatus(list, "amina", 4, floors, t2).status, "none");
  assert.equal(paymentStatus(list, "karim", 3, floors, t2).status, "none");
  // One waiting request for the same thing, and a transaction ID used once.
  assert.throws(
    () => addRequest(list, "amina", pay("floor", 3, "BBB222"), sold(20), t2),
    /already waiting/,
  );
  assert.throws(
    () => addRequest(list, "karim", pay("floor", 5, "AAA111"), sold(20), t2),
    /already been given/,
  );
  // Another floor, or the campus, is another thing; so is the same ID from
  // another wallet.
  ({ list } = addRequest(
    list,
    "karim",
    pay("campus", 5, "AAA111", "Nagad"),
    sold(100),
    t2,
  ));

  ({ list, entry } = decideRequest(list, "P0001", "verified", t2));
  assert.equal(entry.state, "verified");
  assert.equal(
    entry.until,
    "2027-01-02T10:00:00.000Z",
    "a month from verifying",
  );
  assert.deepEqual(paidFloors(list, "amina", floors, during), [3]);
  assert.deepEqual(paymentStatus(list, "amina", 3, floors, during), {
    status: "verified",
    id: "P0001",
    plan: "floor",
    mode: "bKash",
    transaction: "AAA111",
    until: "2027-01-02T10:00:00.000Z",
    floors: [3],
  });
  // After the month it is no longer on the pass, and says when it ran out.
  assert.deepEqual(paidFloors(list, "amina", floors, after), []);
  assert.equal(
    paymentStatus(list, "amina", 3, floors, after).status,
    "expired",
  );
  assert.throws(
    () => decideRequest(list, "P0001", "rejected", t2),
    /already verified/,
  );
  assert.throws(
    () => decideRequest(list, "P0009", "verified", t2),
    /No payment request/,
  );
  assert.throws(
    () => decideRequest(list, "P0002", "paid", t2),
    /verified or rejected/,
  );

  // A campus pass puts every floor of that campus on the pass, and no other.
  ({ list } = decideRequest(list, "P0002", "verified", t2));
  assert.deepEqual(paidFloors(list, "karim", floors, during), [4, 5]);
  assert.equal(paymentStatus(list, "karim", 4, floors, during).plan, "campus");
  assert.equal(paymentStatus(list, "karim", 1, floors, during).status, "none");
  // Rejected, the visitor may try again; the latest try is what is shown.
  ({ list } = addRequest(
    list,
    "karim",
    pay("all", undefined, "CCC333"),
    sold(500),
    t2,
  ));
  ({ list } = decideRequest(list, "P0003", "rejected", t2));
  assert.equal(
    paymentStatus(list, "karim", 1, floors, during).status,
    "rejected",
  );
  ({ list } = addRequest(
    list,
    "karim",
    pay("all", undefined, "DDD444"),
    sold(500),
    t2,
  ));
  ({ list } = decideRequest(list, "P0004", "verified", t2));
  assert.deepEqual(paidFloors(list, "karim", floors, during), [4, 5, 1, 2, 3]);
});

test("a sample floor is free to everyone, and add-ons follow the park's rules", async () => {
  const payments = createPayments(memoryRecords().payments),
    // The cart is sold at 30 and comes with a campus pass; the atlas is free.
    access = {
      ...DEFAULTS.access,
      cartPrice: 30,
      campusIncludes: "cart",
    },
    having = (account, ready = { ai: true }, features = {}) =>
      addonsFor({
        account,
        access,
        features,
        plans: payments.plans(account.username),
        ready,
      }),
    service = auth(accounts(), true, {
      paidFloors: payments.floors,
      freeFloors: () => [5],
      addonsOf: (account) => having(account),
    });
  try {
    const made = await service.register(newcomer("amina"), "a");
    assert.deepEqual(made.info.grants, [5], "the free floor, and no other");
    // With no price an add-on is free; with a price it has to be had.
    assert.deepEqual(made.info.addons, ["atlas", "trucks"]);
    // Bought, it opens no floor and is on the account for a month.
    const asked = await payments.request(
      "amina",
      cleanPayment({ plan: "ai", mode: "bKash", transaction: "AAA111" }, rules),
      sold(100),
    );
    assert.equal(asked.floor, null);
    assert.deepEqual(coveredFloors(asked, floors), []);
    assert.equal(
      service.get(made.token).addons.includes("ai"),
      false,
      "waiting is not having",
    );
    await payments.decide(asked.id, "verified");
    assert.deepEqual(service.get(made.token).addons, ["atlas", "trucks", "ai"]);
    assert.deepEqual(service.get(made.token).grants, [5]);
    assert.equal(payments.request_status("amina", asked.id).status, "verified");
    assert.equal(payments.request_status("karim", asked.id).status, "none");
    // A pass that includes an add-on brings it along.
    await payments.decide(
      (
        await payments.request(
          "amina",
          cleanPayment(
            { plan: "campus", floor: 1, mode: "Nagad", transaction: "BBB222" },
            rules,
          ),
          sold(100),
        )
      ).id,
      "verified",
    );
    assert.ok(service.get(made.token).addons.includes("cart"));
    // The park may put an add-on on an account; a feature switched off, or
    // something an add-on needs that is missing, takes it from everyone.
    const karim = { username: "karim", addons: ["cart"] };
    assert.deepEqual(having(karim), ["cart", "atlas", "trucks"]);
    assert.deepEqual(having(karim, { ai: true }, { cart: false }), [
      "atlas",
      "trucks",
    ]);
    assert.equal(
      having({ username: "amina" }, { ai: false }).includes("ai"),
      false,
      "bought, but the AI service is not there",
    );
    // What is on sale: only what has a price, with the passes that include it.
    assert.deepEqual(
      addonsOnSale(access, {}, { ai: true }).map((a) => [
        a.id,
        a.price,
        a.includedWith,
      ]),
      [
        ["cart", 30, ["campus"]],
        ["ai", 100, []],
        ["guide", 80, []],
      ],
    );
    assert.deepEqual(includedWith(access, "campus"), ["cart"]);
    assert.throws(() => addonList("cart, wings"), /Unknown add-on "wings"/);
    // One waiting request for the same add-on at a time.
    await payments.request(
      "karim",
      cleanPayment(
        { plan: "cart", mode: "bKash", transaction: "CCC333" },
        rules,
      ),
      sold(30),
    );
    await assert.rejects(
      () =>
        payments.request(
          "karim",
          cleanPayment(
            { plan: "cart", mode: "bKash", transaction: "DDD444" },
            rules,
          ),
          sold(30),
        ),
      /already waiting/,
    );
  } finally {
    service.close();
  }
  // Floors as the park writes them.
  assert.deepEqual(floorsFrom("1-3, 12", 64), [1, 2, 3, 12]);
  assert.deepEqual(floorsFrom("none", 64), []);
  assert.equal(floorsFrom("all", 64).length, 64);
  assert.throws(() => floorsFrom("0-3", 64), /run from 1 to 64/);
  assert.throws(() => floorsFrom("first", 64), /written like/);
});

test("a verified payment puts the access on the pass; the browser's word does not", async () => {
  const payments = createPayments(memoryRecords().payments),
    config = loadConfig({
      PARK_BKASH: "01700000000",
      PARK_NAGAD: "01700000001",
    }),
    service = auth(accounts(), true, { paidFloors: payments.floors }),
    router = routes(service, config, { payments });
  const call = async (target, method, path, token, body) => {
    const out = {};
    await target.handle(
      {
        method,
        headers: body ? { "content-type": "application/json" } : {},
        async *[Symbol.asyncIterator]() {
          if (body) yield Buffer.from(JSON.stringify(body));
        },
      },
      {
        get headersSent() {
          return false;
        },
        setHeader() {},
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
  const buy = (token, body) =>
    call(router, "POST", "/api/access/purchase", token, body);
  try {
    // The owner's prices, each for one month, are what is on sale.
    assert.deepEqual((await call(router, "GET", "/api/config")).body.access, {
      currency: "BDT",
      months: 1,
      freeFloors: expectedFreeFloors(),
      signupFreeHours: 24,
      // A wallet is offered only if its number is set: no Rocket here.
      wallets: [
        { name: "bKash", number: "01700000000" },
        { name: "Nagad", number: "01700000001" },
      ],
      plans: [
        { id: "floor", price: 20, includes: [] },
        { id: "campus", price: 100, includes: [] },
        { id: "all", price: 500, includes: [] },
      ],
      // No AI service is set here, so the AI crew is not on sale.
      addons: [],
    });
    const { token } = await service.login("weaver", "shuttle-pass", "a");
    assert.equal(service.get(token).grants.includes(3), false);
    assert.deepEqual((await call(router, "GET", "/api/access/3", token)).body, {
      floor: 3,
      onPass: false,
      status: "none",
    });
    // A floor already on the pass, a bad wallet and a bad ID are refused.
    assert.equal(
      (await buy(token, { floor: 1, mode: "bKash", transaction: "AAA111" }))
        .status,
      409,
    );
    assert.equal(
      (await buy(token, { floor: 3, mode: "cash", transaction: "AAA111" }))
        .status,
      400,
    );
    // A field claiming it is already verified, or a price, changes nothing.
    const asked = await buy(token, {
      floor: 3,
      mode: "bKash",
      transaction: "8n7a6d5ee7",
      state: "verified",
      price: 1,
    });
    assert.equal(asked.status, 200);
    assert.equal(asked.body.status, "pending");
    assert.equal(payments.all()[0].price, 20);
    assert.equal(
      service.get(token).grants.includes(3),
      false,
      "waiting is not access",
    );
    await payments.decide(asked.body.id, "verified");
    assert.equal(service.get(token).grants.includes(3), true);
    const now = (await call(router, "GET", "/api/access/3", token)).body;
    assert.equal(now.onPass, true);
    assert.equal(now.status, "verified");
    assert.deepEqual(now.floors, [3]);
    // The whole campus, at its own price, puts every floor on the pass.
    const campus = await buy(token, {
      floor: 3,
      plan: "campus",
      mode: "Nagad",
      transaction: "7K2M9Q4X",
    });
    assert.equal(campus.status, 200);
    assert.equal(payments.all()[1].price, 100);
    await payments.decide(campus.body.id, "verified");
    assert.equal(
      service.get(token).grants.length,
      FLOORS.filter((floor) => floor.campus === 0).length,
    );
    // The campus pass covers the compact park. The every-campus pass can
    // still add every public campus's floors.
    const all = await buy(token, {
      plan: "all",
      mode: "Nagad",
      transaction: "9999999999",
    });
    assert.equal(all.status, 200);
    await payments.decide(all.body.id, "verified");
    assert.equal(service.get(token).grants.length, FLOORS.length);
    // Signed out, nothing answers.
    assert.equal(
      (await call(router, "GET", "/api/access/3", "nobody")).status,
      401,
    );
  } finally {
    service.close();
  }
  // With no number set, the park is not taking payments; a pass priced at
  // zero is off sale.
  assert.equal(DEFAULTS.access.bkash, "");
  const bare = auth(accounts(), true);
  try {
    const { token } = await bare.login("weaver", "shuttle-pass", "a"),
      refused = await call(
        routes(bare),
        "POST",
        "/api/access/purchase",
        token,
        {
          floor: 3,
          mode: "bKash",
          transaction: "AAA111",
        },
      );
    assert.equal(refused.status, 503);
    assert.match(refused.body.error, /has not set up payment/);
    const noCampus = routes(
      bare,
      loadConfig({ PARK_BKASH: "01700000000", PARK_CAMPUS_PRICE: "0" }),
    );
    assert.deepEqual(
      (await call(noCampus, "GET", "/api/config")).body.access.plans.map(
        (plan) => plan.id,
      ),
      ["floor", "all"],
    );
    assert.equal(
      (
        await call(noCampus, "POST", "/api/access/purchase", token, {
          floor: 3,
          plan: "campus",
          mode: "bKash",
          transaction: "AAA111",
        })
      ).status,
      400,
    );
  } finally {
    bare.close();
  }
});
