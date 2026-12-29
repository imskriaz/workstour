import test from "node:test";
import assert from "node:assert/strict";
import { createVisitLog } from "../src/visit-log.js";
import { lasted, sentence } from "../shared/log-words.js";
import { ACTIVITY, ACTIVITY_LIMITS } from "../shared/activity.js";
import { CAMPUSES, FLOORS } from "../shared/campus.js";

// A park that announces, a clock to move, and a server that remembers.
function visit({ send } = {}) {
  const heard = new Map(),
    batches = [];
  let time = 0;
  const log = createVisitLog({
    on(event, listener) {
      heard.set(event, listener);
      return () => heard.delete(event);
    },
    campus: 1,
    now: () => time,
    send:
      send ??
      (async (events) => {
        batches.push(events);
      }),
  });
  return {
    log,
    batches,
    heard,
    say: (event, detail = {}) => heard.get(event)(detail),
    wait: (seconds) => (time += seconds * 1000),
  };
}

test("a visit reports each floor and how long the visitor stayed", async () => {
  const { log, batches, heard, say, wait } = visit();
  say("floor:entered", { floor: 1 });
  wait(90);
  assert.deepEqual(log.here(), { floor: 1, seconds: 90 });
  say("floor:left", { floor: 1 });
  say("floor:entered", { floor: 2 });
  wait(30);
  // Straight from one floor to the next, with nothing said of leaving.
  say("floor:entered", { floor: 3 });
  wait(5);
  await log.end();
  assert.deepEqual(batches.flat(), [
    { kind: "campus", campus: 1 },
    { kind: "floor", floor: 1 },
    { kind: "floor-left", floor: 1, seconds: 90 },
    { kind: "floor", floor: 2 },
    { kind: "floor-left", floor: 2, seconds: 30 },
    { kind: "floor", floor: 3 },
    { kind: "floor-left", floor: 3, seconds: 5 },
  ]);
  assert.equal(log.here(), null);
  assert.equal(heard.size, 0, "it stops listening when the visit ends");
});

test("controls on one floor count once a minute, and doors outside do not", async () => {
  const { log, batches, say, wait } = visit();
  say("control:used", { floor: 4 });
  say("control:used", { floor: 4 });
  say("control:used", { floor: null });
  wait(61);
  say("control:used", { floor: 4 });
  await log.end();
  assert.equal(
    batches.flat().filter((entry) => entry.kind === "machine").length,
    2,
  );
});

test("entries go a batch at a time, and a park that cannot be reached stops nothing", async () => {
  const many = visit();
  for (let i = 0; i < 25; i++) many.say("cart:boarded");
  await many.log.end();
  assert.deepEqual(
    many.batches.map((batch) => batch.length),
    [ACTIVITY_LIMITS.batch, 6],
  );
  let up = false;
  const arrived = [],
    cut = visit({
      send: async (events) => {
        if (!up) throw Error("no network");
        arrived.push(...events);
      },
    });
  cut.say("kit:issued");
  await cut.log.flush();
  up = true;
  await cut.log.end();
  assert.deepEqual(
    arrived.map((entry) => entry.kind),
    ["campus", "kit"],
    "what could not be sent is sent later, in order",
  );
  // A closing page hands over what is waiting at once.
  const closing = visit(),
    last = [];
  closing.say("floor:entered", { floor: 1 });
  closing.wait(7);
  closing.log.end((events) => last.push(...events));
  assert.equal(last.at(-1).seconds, 7);
  assert.equal(closing.batches.length, 0);
});

test("every kind of entry reads as words", () => {
  const entry = { campus: 1, floor: 1, detail: "", seconds: 75 };
  for (const kind of Object.keys(ACTIVITY)) {
    const { text, place } = sentence({ ...entry, kind });
    assert.ok(text.startsWith(ACTIVITY[kind].title), kind);
    assert.doesNotMatch(text + place, /undefined|null|NaN/, kind);
  }
  assert.match(
    sentence({ ...entry, kind: "floor" }).text,
    new RegExp(FLOORS[0].name),
  );
  assert.equal(
    sentence({ ...entry, kind: "campus", floor: null }).text,
    `Arrived at ${CAMPUSES[1].name}`,
  );
  assert.deepEqual([0, 45, 75, 3600, 5400].map(lasted), [
    "",
    "45 s",
    "1 min",
    "1 h 0 min",
    "1 h 30 min",
  ]);
});
