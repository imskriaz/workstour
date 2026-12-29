import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { LINE_HALL, lineHallOf } from "../core/line-layout.js";
import { siteOf } from "../shared/site.js";
import { floorDetail } from "../server/floors.js";
import { lineCrewPosts } from "../shared/line-crew.js";
import {
  createVisitorCentreJourney,
  visitorCentreJourneySteps,
} from "../core/visitor-centre-journey.js";

test("one visitor building keeps all four sections, their fittings and the guarded entrance", () => {
  const site = siteOf("visitor-centre");
  assert.equal(site.buildings.length, 3);
  assert.equal(site.floors.length, 6);
  assert.equal(site.buildings[0].first, site.buildings[0].last);
  const [b] = site.buildings,
    [f] = site.floors;
  assert.ok(b.groundOnly);
  assert.equal(f.code, "C23F1");
  assert.equal(f.doorPost.id, "floor-security");
  const hall = lineHallOf(b),
    detail = floorDetail(f.id);
  assert.ok(hall.visitor);
  assert.equal(detail.quantityBasis, "design");
  assert.doesNotMatch(detail.explain, /merchandising|material door/i);
  const { sections } = JSON.parse(
    readFileSync("docs/campus-register/23-visitor-centre.json", "utf8"),
  );
  const inside = sections.filter((s) => s.id !== "floor-security");
  assert.deepEqual(
    detail.bands.map((s) => s.id),
    inside.map((s) => s.id),
  );
  const outside = new Set(["Vehicle boom barrier"]);
  for (const section of inside) {
    const groups = hall.groups.filter((g) => g.section === section.id);
    for (const item of [...section.machines, ...section.equipment]) {
      if (outside.has(item.name)) continue;
      assert.equal(
        groups.find((g) => g.name === item.name)?.items.length,
        item.count,
        item.name,
      );
    }
  }
  const posts = lineCrewPosts(detail);
  for (const { role, count } of detail.crew)
    assert.equal(posts.filter((p) => p.role === role).length, count, role);
});

test("visitor fittings and partitions leave a continuous central aisle with no intersecting fixtures", () => {
  const hall = lineHallOf(siteOf("visitor-centre").buildings[0]);
  const boxes = hall.groups.flatMap((g) =>
    g.items.map((i) => ({
      name: g.name,
      x: i.x,
      z: i.z,
      y: i.y ?? g.height / 2,
      width: g.length,
      depth: g.width,
      height: g.height,
    })),
  );
  for (const wall of hall.partitions)
    boxes.push({ ...wall, name: wall.id, y: wall.height / 2 });
  for (const [i, a] of boxes.entries()) {
    // Pendants must clear the aisle vertically and still pass every
    // wall, fixture and mutual intersection check.
    assert.ok(
      a.y - a.height / 2 > 4 ||
        Math.abs(a.x) - a.width / 2 >= LINE_HALL.aisle / 2,
      a.name,
    );
    assert.ok(Math.abs(a.x) + a.width / 2 <= hall.half, a.name);
    assert.ok(
      a.z - a.depth / 2 >= hall.north && a.z + a.depth / 2 <= hall.front,
      a.name,
    );
    for (const b of boxes.slice(i + 1))
      assert.ok(
        [
          ["x", "width"],
          ["z", "depth"],
          ["y", "height"],
        ].some(
          ([axis, size]) =>
            Math.abs(a[axis] - b[axis]) + 1e-6 >= (a[size] + b[size]) / 2,
        ),
        a.name + " intersects " + b.name,
      );
  }
});

test("journey names every installed control and keeps its eleven step ids", () => {
  const hall = lineHallOf(siteOf("visitor-centre").buildings[0]);
  const installed = new Set(hall.groups.map((group) => group.name));
  assert.deepEqual(
    visitorCentreJourneySteps.map((step) => step.id),
    [
      "arrival",
      "call",
      "wait",
      "pass",
      "briefing",
      "sign",
      "kit",
      "dispatch",
      "return-kit",
      "notify",
      "departure",
    ],
  );
  for (const step of visitorCentreJourneySteps)
    for (const fixture of step.fixtures)
      assert.ok(installed.has(fixture), fixture);
  assert.equal(
    visitorCentreJourneySteps[6].name,
    "Visitor safety kit rack (vest, cap, ear plugs, mask)",
  );
});

test("journey enforces notification, waiting, authorisation, pass and dispatch order", async () => {
  const events = [];
  const hostReply = Promise.withResolvers();
  let requests = 0;
  const journey = createVisitorCentreJourney({
    now: () => new Date("2026-12-18T09:00:00.000Z"),
    onChange: (result, state) => events.push({ result, state }),
    askHost: () => {
      requests++;
      return hostReply.promise;
    },
  });
  assert.equal(journey.state().current, "arrival");
  assert.equal(journey.state().hostDecision, null);
  assert.equal(journey.prompt("Trip dispatch desk"), "Use Security desk");
  assert.equal(journey.use("Visitor pass printer").blocked, true);
  assert.equal(journey.use("Trip dispatch desk").blocked, true);
  assert.deepEqual(journey.use("unrelated fixture"), {
    changed: false,
    blocked: false,
    title: "Unknown control",
    message: "No visitor action is assigned here.",
  });
  assert.equal(requests, 0);
  for (const step of visitorCentreJourneySteps.slice(0, 2))
    assert.equal(journey.use(step.name).changed, true, step.name);
  const called = journey.state();
  assert.equal(called.hostDecision, "pending");
  assert.equal(called.hostReplyReady, false);
  assert.equal(requests, 1);
  assert.equal(journey.use("Reception counter").blocked, true);
  assert.deepEqual(journey.state(), called);
  assert.equal(journey.use("Visitor waiting sofa").changed, true);
  assert.equal(journey.prompt("Visitor pass printer"), "Use Reception counter");
  const waiting = journey.state();
  assert.equal(waiting.waiting, true);
  assert.equal(journey.use("Visitor waiting sofa").blocked, true);
  assert.equal(journey.use("Visitor pass printer").blocked, true);
  assert.deepEqual(journey.use("Reception counter"), {
    changed: false,
    blocked: true,
    title: "Host reply pending",
    message: "Wait for Administration. Check here again.",
  });
  assert.equal(requests, 1);
  assert.deepEqual(journey.state(), waiting);
  const eventCount = events.length;
  hostReply.resolve("approved");
  await hostReply.promise;
  assert.deepEqual(journey.state(), { ...waiting, hostReplyReady: true });
  assert.equal(events.length, eventCount);
  assert.equal(journey.use("Reception counter").changed, true);
  assert.equal(journey.state().waiting, false);
  assert.equal(journey.state().hostDecision, "approved");
  assert.equal(journey.state().hostReplyReady, false);
  assert.equal(journey.state().records[2].data.hostDecision, "approved");
  assert.equal(events.at(-1).state.hostDecision, "approved");
  assert.equal(
    journey.use("Visitor safety kit rack (vest, cap, ear plugs, mask)").blocked,
    true,
  );
  assert.equal(journey.use("Visitor pass printer").changed, true);
  assert.equal(journey.state().records[3].data.pass.simulated, true);
  assert.match(journey.state().records[3].data.pass.id, /^TEMP-/);
  assert.equal(journey.use("Briefing display screen").changed, true);
  assert.equal(journey.use("Safety induction board").changed, true);
  assert.equal(
    journey.use("Visitor safety kit rack (vest, cap, ear plugs, mask)").changed,
    true,
  );
  assert.equal(journey.use("Trip dispatch desk").changed, true);
  assert.equal(
    journey.use("Visitor safety kit rack (vest, cap, ear plugs, mask)").changed,
    true,
  );
  assert.equal(journey.use("Intercom and telephone set").changed, true);
  assert.equal(requests, 1);
  assert.equal(journey.use("Security desk").changed, true);
  assert.equal(journey.state().current, "closed");
  assert.equal(journey.state().done, true);
  assert.equal(
    journey.state().records.length,
    visitorCentreJourneySteps.length,
  );
  assert.equal(events.length, visitorCentreJourneySteps.length + 8);
});

test("security screening records identity, purpose, bags and detector result", () => {
  const journey = createVisitorCentreJourney({ visitor: "Amina" });
  assert.equal(journey.use("Security desk").changed, true);
  assert.equal(
    journey.use("Walk-through metal detector").title,
    "Screening recorded",
  );
  const { screening, records, current } = journey.state();
  assert.deepEqual(
    records.map(({ id }) => id),
    ["arrival"],
  );
  assert.equal(current, "call");
  assert.ok(Date.parse(screening.time) >= Date.parse(records[0].timestamp));
  assert.equal(journey.use("Intercom and telephone set").changed, true);
  assert.deepEqual(
    journey.state().records.map(({ id }) => id),
    ["arrival", "call"],
  );
  assert.deepEqual(journey.state().screening, screening);
  assert.deepEqual(screening, {
    visitor: "Amina",
    identityChecked: true,
    purposeRecorded: "Escorted factory visit",
    bagsScreened: true,
    detector: "passed",
    belongings: "locker available",
    time: screening.time,
  });
});

test("journey is idempotent, timestamped and isolated between state snapshots", async () => {
  let time = Date.parse("2026-12-18T08:59:00Z");
  const reply = Promise.resolve("approved");
  const journey = createVisitorCentreJourney({
    now: () => (time += 60_000),
    askHost: () => reply,
  });
  const before = journey.state();
  assert.equal(journey.use("Security desk").changed, true);
  assert.equal(journey.use("Security desk").blocked, true);
  assert.equal(journey.state().records.length, 1);
  assert.equal(before.records.length, 0);
  assert.equal(before.current, "arrival");
  for (const step of visitorCentreJourneySteps.slice(1)) {
    if (step.id === "wait") {
      journey.use("Visitor waiting sofa");
      await reply;
      journey.use("Reception counter");
      continue;
    }
    journey.use(step.name);
  }
  const final = journey.state();
  assert.equal(final.current, "closed");
  assert.equal(final.records.length, visitorCentreJourneySteps.length);
  assert.equal(final.records[0].timestamp, "2026-12-18T09:00:00.000Z");
  assert.equal(final.records[3].data.pass.issuedAt, final.records[3].timestamp);
  assert.equal(
    final.records.at(-1).data.pass.returnedAt,
    "2026-12-18T09:10:00.000Z",
  );
  assert.equal(
    final.records[3].data.pass.id,
    final.records.at(-1).data.pass.id,
  );
  assert.throws(() => final.records.push({}), TypeError);
  assert.throws(() => (final.records[0].data.visitor = "changed"), TypeError);
});

test("an Administration refusal sends the visitor to Security and closes without a pass", async () => {
  const hostReply = Promise.withResolvers();
  const journey = createVisitorCentreJourney({
    now: () => Date.parse("2026-12-18T09:00:00.000Z"),
    askHost: () => hostReply.promise,
  });
  journey.use("Visitor register book");
  journey.use("Intercom and telephone set");
  hostReply.resolve("refused");
  await hostReply.promise;
  const before = journey.state();
  assert.equal(before.hostDecision, "pending");
  assert.equal(before.hostReplyReady, true);
  assert.equal(journey.use("Reception counter").blocked, true);
  assert.deepEqual(journey.state(), before);
  assert.equal(journey.use("Visitor waiting sofa").changed, true);
  const refusal = journey.use("Reception counter");
  assert.equal(refusal.changed, true);
  assert.equal(refusal.blocked, false);
  assert.equal(refusal.title, "Host refused the visit");
  assert.match(refusal.message, /Return to Security/);
  const refused = journey.state();
  assert.equal(refused.current, "departure");
  assert.equal(refused.completed, 3);
  assert.equal(refused.total, 4);
  assert.equal(refused.done, false);
  assert.equal(refused.waiting, false);
  assert.equal(refused.hostDecision, "refused");
  assert.equal(refused.hostReplyReady, false);
  assert.equal(refused.records.at(-1).id, "wait");
  assert.equal(refused.records.at(-1).data.hostDecision, "refused");
  assert.equal(
    journey.prompt("Visitor register book"),
    "Sign out at Security desk",
  );
  for (const step of visitorCentreJourneySteps.slice(1, -1))
    for (const fixture of step.fixtures)
      assert.equal(journey.use(fixture).blocked, true, fixture);
  assert.deepEqual(journey.state(), refused);
  const signOut = journey.use("Visitor register book");
  assert.equal(signOut.changed, true);
  assert.equal(signOut.title, "Refused visit closed");
  const closed = journey.state();
  assert.equal(closed.current, "closed");
  assert.equal(closed.done, true);
  assert.equal(closed.total, 4);
  assert.equal(closed.completed, 4);
  assert.deepEqual(
    closed.records.map(({ id }) => id),
    ["arrival", "call", "wait", "departure"],
  );
  assert.deepEqual(closed.records.at(-1).data, {
    time: "2026-12-18T09:00:00.000Z",
    simulated: true,
  });
  assert.equal(journey.prompt("Security desk"), "Refused visit closed");
  const repeat = journey.use("Security desk");
  assert.equal(repeat.title, "Refused visit closed");
  assert.equal(repeat.changed, false);
  assert.equal(repeat.blocked, true);
  assert.deepEqual(journey.state(), closed);
  assert.equal(before.hostDecision, "pending");
  assert.equal(before.total, 11);
  assert.equal(refused.records.length, 3);
  assert.throws(
    () => (refused.records[2].data.hostDecision = "approved"),
    TypeError,
  );
  for (const feedback of [refusal, signOut, repeat]) {
    assert.ok(feedback.title.length <= 28, feedback.title);
    assert.ok(feedback.message.length <= 54, feedback.message);
  }
});

test("missing, rejected and invalid replies keep the counter pending and allow one retry at a time", async () => {
  const replies = Array.from({ length: 3 }, () => Promise.withResolvers());
  let requests = 0;
  const journey = createVisitorCentreJourney({
    askHost: () => replies[requests++].promise,
  });
  const isolated = createVisitorCentreJourney();
  for (const visit of [journey, isolated]) {
    visit.use("Security desk");
    visit.use("Intercom and telephone set");
    visit.use("Visitor waiting sofa");
  }
  const waiting = journey.state();
  assert.equal(requests, 1);
  replies[0].reject(new Error("Host service unavailable"));
  await replies[0].promise.catch(() => {});
  const retry = journey.use("Reception counter");
  assert.equal(retry.title, "Host reply unavailable");
  assert.equal(retry.changed, false);
  assert.equal(retry.blocked, true);
  assert.ok(retry.title.length <= 28, retry.title);
  assert.ok(retry.message.length <= 54, retry.message);
  assert.equal(journey.use("Reception counter").title, "Host reply pending");
  assert.equal(requests, 2);
  assert.deepEqual(journey.state(), waiting);
  replies[1].resolve({ decision: "approved" });
  await replies[1].promise;
  assert.equal(
    journey.use("Reception counter").title,
    "Host reply unavailable",
  );
  assert.equal(journey.use("Reception counter").title, "Host reply pending");
  assert.equal(requests, 3);
  assert.deepEqual(journey.state(), waiting);
  const isolatedWaiting = isolated.state();
  assert.equal(
    isolated.use("Reception counter").title,
    "Host reply unavailable",
  );
  replies[2].resolve("approved");
  await replies[2].promise;
  assert.equal(isolated.use("Reception counter").blocked, true);
  assert.deepEqual(isolated.state(), isolatedWaiting);
  assert.equal(journey.use("Reception counter").changed, true);
  assert.equal(journey.state().hostDecision, "approved");
  assert.equal(journey.use("Reception counter").blocked, true);
  assert.equal(requests, 3);
});

test("an expired host session tells the visitor to sign in again without retrying", async () => {
  const reply = Promise.withResolvers();
  let requests = 0;
  const journey = createVisitorCentreJourney({
    askHost: () => {
      requests++;
      return reply.promise;
    },
  });
  journey.use("Security desk");
  journey.use("Intercom and telephone set");
  journey.use("Visitor waiting sofa");
  const waiting = journey.state();
  reply.reject(Object.assign(new Error("Sign in required"), { status: 401 }));
  await reply.promise.catch(() => {});
  const feedback = {
    changed: false,
    blocked: true,
    title: "Sign-in required",
    message: "Sign in again before checking in.",
  };
  assert.deepEqual(journey.use("Reception counter"), feedback);
  assert.deepEqual(journey.use("Reception counter"), feedback);
  assert.equal(requests, 1);
  assert.deepEqual(journey.state(), waiting);
});

test("abandoning the visit discards late Administration replies", async () => {
  const visit = new AbortController();
  const reply = Promise.withResolvers();
  const events = [];
  const journey = createVisitorCentreJourney({
    signal: visit.signal,
    askHost: () => reply.promise,
    onChange: (result) => events.push(result),
  });
  journey.use("Security desk");
  journey.use("Intercom and telephone set");
  journey.use("Visitor waiting sofa");
  const waiting = journey.state();
  visit.abort();
  reply.resolve("approved");
  await reply.promise;
  assert.deepEqual(journey.state(), waiting);
  assert.equal(journey.prompt("Reception counter"), null);
  assert.equal(journey.use("Reception counter").blocked, true);
  assert.equal(events.length, 3);
});

test("journey feedback stays within the physical control limits", async () => {
  for (const step of visitorCentreJourneySteps) {
    assert.ok(step.title.length <= 28, step.title);
    assert.ok(step.message.length <= 54, step.message);
  }
  const reply = Promise.resolve("approved");
  const journey = createVisitorCentreJourney({ askHost: () => reply });
  for (const step of visitorCentreJourneySteps) {
    const feedback = [
      step.id === "wait"
        ? journey.use("Visitor waiting sofa")
        : journey.use(step.name),
    ];
    if (step.id === "wait") {
      await reply;
      feedback.push(journey.use("Reception counter"));
    }
    for (const { title, message } of feedback) {
      assert.ok(title.length <= 28, title);
      assert.ok(message.length <= 54, message);
    }
  }
  assert.equal(journey.prompt("unrelated fixture"), null);
  assert.equal(journey.prompt("Security desk"), null);
});
