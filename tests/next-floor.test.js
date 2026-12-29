import test from "node:test";
import assert from "node:assert/strict";
import { nextFloor, progressOf } from "../shared/next-floor.js";
import { CAMPUSES } from "../shared/campus.js";
import { ITINERARIES } from "../shared/itineraries.js";
import { LINKS } from "../shared/process.js";
import { siteOf } from "../shared/site.js";

const park = siteOf("park").floors,
  every = new Set(park.map(({ id }) => id)),
  ask = (more) =>
    nextFloor({
      floors: park,
      links: LINKS,
      seen: new Set(),
      allowed: every,
      ...more,
    });

test("the order of a register is not called a flow of material", () => {
  const ask = (type) =>
    nextFloor({
      floors: park,
      links: [{ from: 1, to: 2, type }],
      seen: new Set([1]),
      allowed: every,
      at: 1,
    });
  assert.equal(ask("register").why, "order");
  assert.equal(ask("material").why, "after");
  assert.equal(ask("register").from.id, 1);
});

test("a visitor is sent to the first floor, then where its material goes", () => {
  const first = ask();
  assert.equal(first.why, "start");
  assert.equal(first.floor.id, park[0].id);
  const after = ask({ seen: new Set([1]), at: 1 });
  assert.equal(after.why, "after");
  assert.equal(after.from.id, 1);
  assert.ok(
    LINKS.some(
      (link) => link.from === 1 && link.to === after.floor.id && link.label,
    ),
  );
  // Outside, with nothing to go on from, it is the first floor not seen.
  const unseen = ask({ seen: new Set([1, 2]) });
  assert.deepEqual([unseen.why, unseen.floor.id], ["unseen", 3]);
});

test("a product is followed stop by stop, then the rest of the campus is offered", () => {
  const route = ITINERARIES.find(({ id }) => id === "jute").floors;
  assert.equal(ask({ route }).floor.id, 7);
  const next = ask({ route, seen: new Set([7]), at: 7 });
  assert.deepEqual([next.why, next.floor.id], ["route", 8]);
  // A stop missed on the way is offered once the later ones are seen.
  assert.equal(ask({ route, seen: new Set([7, 9, 64]), at: 64 }).floor.id, 8);
  assert.notEqual(ask({ route, seen: new Set(route), at: 64 }).why, "route");
});

test("only floors on the pass are offered, and the end is told apart from the rest being locked", () => {
  const allowed = new Set([1, 5]);
  assert.equal(ask({ allowed, seen: new Set([1]), at: 1 }).floor.id, 5);
  const locked = ask({ allowed, seen: new Set([1, 5]), at: 5 });
  assert.deepEqual([locked.locked, locked.floor.id], [true, 2]);
  assert.deepEqual(ask({ seen: every, at: 64 }), { done: true });
  assert.deepEqual(progressOf(park, new Set([1, 2, 999])), {
    seen: 2,
    of: park.length,
  });
});

test("following the advice from the gate reaches every floor of every campus once", () => {
  for (const { slug } of CAMPUSES) {
    const { floors } = siteOf(slug),
      allowed = new Set(floors.map(({ id }) => id)),
      seen = new Set();
    let at;
    for (let step = 0; step < floors.length; step++) {
      const next = nextFloor({ floors, links: LINKS, seen, allowed, at });
      assert.ok(next.floor && !seen.has(next.floor.id), `${slug} at ${step}`);
      at = next.floor.id;
      seen.add(at);
    }
    assert.deepEqual(
      nextFloor({ floors, links: LINKS, seen, allowed, at }),
      { done: true },
      slug,
    );
  }
});
