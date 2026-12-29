import test from "node:test";
import assert from "node:assert/strict";
import {
  cleanCoupon,
  couponPrice,
  couponRunOut,
  couponUses,
} from "../shared/coupons.js";

const now = "2026-12-10T00:00:00.000Z";

test("a coupon is a code, what it takes off, and where it stops", () => {
  assert.deepEqual(
    cleanCoupon({ code: " eid25 ", kind: "percent", value: 25 }),
    {
      code: "EID25",
      kind: "percent",
      value: 25,
      plans: [
        "floor",
        "campus",
        "all",
        "cart",
        "atlas",
        "trucks",
        "ai",
        "guide",
      ],
      limit: 0,
      until: null,
      active: true,
    },
  );
  const narrow = cleanCoupon({
    code: "CAMPUS30",
    kind: "amount",
    value: "30",
    plans: ["campus", "campus"],
    limit: "50",
    until: "2026-12-31",
    active: false,
  });
  assert.deepEqual(narrow.plans, ["campus"]);
  assert.equal(narrow.limit, 50);
  assert.equal(narrow.until, "2026-12-31T00:00:00.000Z");
  assert.equal(narrow.active, false);
  for (const [raw, why] of [
    [{ code: "a", kind: "amount", value: 5 }, /3 to 20 letters and digits/],
    [
      { code: "SAVE 5", kind: "amount", value: 5 },
      /3 to 20 letters and digits/,
    ],
    [{ code: "SAVE5", kind: "gift", value: 5 }, /an amount or a percent/],
    [{ code: "SAVE5", kind: "amount", value: 0 }, /more than 0/],
    [{ code: "SAVE5", kind: "percent", value: 100 }, /less than 100/],
    [
      { code: "SAVE5", kind: "amount", value: 5, plans: ["year"] },
      /these passes/,
    ],
    [{ code: "SAVE5", kind: "amount", value: 5, limit: -1 }, /whole number/],
    [
      { code: "SAVE5", kind: "amount", value: 5, until: "soon" },
      /must be a date/,
    ],
  ])
    assert.throws(() => cleanCoupon(raw), why);
});

test("a coupon lowers the price only where the park said it would", () => {
  const quarter = cleanCoupon({ code: "EID25", kind: "percent", value: 25 }),
    thirty = cleanCoupon({
      code: "CAMPUS30",
      kind: "amount",
      value: 30,
      plans: ["campus"],
      limit: 2,
      until: "2026-12-31",
    }),
    at = { now, used: 0 };
  assert.deepEqual(couponPrice(quarter, "all", 500, at), {
    price: 375,
    off: 125,
  });
  assert.deepEqual(couponPrice(quarter, "floor", 20, at), {
    price: 15,
    off: 5,
  });
  assert.deepEqual(couponPrice(thirty, "campus", 100, at), {
    price: 70,
    off: 30,
  });
  // Money still has to be sent: a coupon never brings a price below 1.
  assert.deepEqual(
    couponPrice(
      cleanCoupon({ code: "BIG", kind: "amount", value: 999 }),
      "floor",
      20,
      at,
    ),
    { price: 1, off: 19 },
  );
  assert.throws(() => couponPrice(undefined, "all", 500, at), /no such coupon/);
  assert.throws(
    () => couponPrice(thirty, "floor", 20, at),
    /not for that pass/,
  );
  assert.throws(
    () => couponPrice(thirty, "campus", 100, { now, used: 2 }),
    /used up/,
  );
  assert.throws(
    () =>
      couponPrice(thirty, "campus", 100, {
        now: "2027-01-01T00:00:00.000Z",
        used: 0,
      }),
    /run out/,
  );
  assert.throws(
    () => couponPrice({ ...quarter, active: false }, "all", 500, at),
    /switched off/,
  );
});

test("a coupon is good to the end of its last day in Bangladesh", () => {
  const { until } = cleanCoupon({
      code: "DAY",
      kind: "amount",
      value: 5,
      until: "2026-12-31",
    }),
    out = (now) => couponRunOut({ until }, now);
  // 10:00 in Dhaka on the day itself, and its last second.
  assert.equal(out("2026-12-31T04:00:00.000Z"), false);
  assert.equal(out("2026-12-31T17:59:59.999Z"), false);
  assert.equal(out("2026-12-31T18:00:00.000Z"), true);
  // A moment that was given in full is that moment, and no date is no end.
  const moment = { until: "2026-12-31T09:30:00.000Z" };
  assert.equal(couponRunOut(moment, "2026-12-31T09:29:59.000Z"), false);
  assert.equal(couponRunOut(moment, "2026-12-31T09:30:00.000Z"), true);
  assert.equal(
    couponRunOut({ until: null }, "2099-01-01T00:00:00.000Z"),
    false,
  );
});

test("a use is a request the park has not rejected", () => {
  const requests = [
    { coupon: "EID25", state: "pending" },
    { coupon: "EID25", state: "verified" },
    { coupon: "EID25", state: "rejected" },
    { coupon: "OTHER", state: "verified" },
    { state: "verified" },
  ];
  assert.equal(couponUses(requests, "EID25"), 2);
  assert.equal(couponUses(requests, "NONE"), 0);
});
