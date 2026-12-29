import { test } from "node:test";
import assert from "node:assert/strict";
import { createCampusArrival } from "../src/campus-arrival.js";

// What a car's arrival does with the session the server gives back.
function arrivalWith(answer) {
  const done = [];
  const now = { park: {}, visitor: { username: "visitor" } };
  const arrival = createCampusArrival({
    api: async () => answer(),
    current: () => now,
    go: async (slug, session, ride) => done.push(["go", slug, session, ride]),
    ended: () => done.push(["ended"]),
  });
  return { arrival, done, now };
}

test("an arrival goes on in the same page with the same visitor", async () => {
  const { arrival, done } = arrivalWith(() => ({ username: "visitor" }));
  await arrival.arrive("jute-mill", "C2F3", { rideWith: "weaver" });
  assert.deepEqual(done, [
    [
      "go",
      "jute-mill",
      { username: "visitor" },
      { floorCode: "C2F3", rideWith: "weaver" },
    ],
  ]);
});

test("a changed or ended session signs the visitor out instead", async () => {
  for (const answer of [
    () => ({ username: "someone-else" }),
    () => {
      throw Object.assign(Error("Signed out"), { status: 401 });
    },
  ]) {
    const { arrival, done } = arrivalWith(answer);
    await arrival.arrive("jute-mill");
    assert.deepEqual(done, [["ended"]]);
  }
});

test("an arrival for a park already left does nothing", async () => {
  let release;
  const { arrival, done, now } = arrivalWith(
    () => new Promise((resolve) => (release = resolve)),
  );
  const pending = arrival.arrive("jute-mill");
  now.park = {};
  release({ username: "visitor" });
  await pending;
  assert.deepEqual(done, []);
});
