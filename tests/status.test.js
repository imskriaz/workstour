import assert from "node:assert/strict";
import test from "node:test";
import { statusSnapshot } from "../server/status.js";
import { isSnapshot } from "../src/status-schema.js";

test("Status is the single owner instruction and progress source", async () => {
  const snapshot = await statusSnapshot();
  assert.equal(snapshot.sourceState, "current", snapshot.errors.join("\n"));
  assert.ok(
    snapshot.tasks.some((task) => /owner instruction/i.test(task.title)),
  );
  assert.ok(
    snapshot.tasks.some(
      (task) =>
        task.id === "status-all-systems" &&
        /process, lesson, reference, inventory/i.test(task.title),
    ),
  );
  assert.equal(snapshot.summary.archived, 0);
  assert.ok(
    snapshot.sources.every(({ path }) => path === "server/status-data.js"),
  );
  assert.ok(snapshot.handover.queue.length > 0);
  assert.ok(isSnapshot(snapshot));
});

test("Status publishes the installed campus inventory without progress documents", async () => {
  const snapshot = await statusSnapshot();
  assert.equal(snapshot.inventory.campuses.length, 21);
  assert.equal(
    snapshot.inventory.campuses.reduce(
      (n, campus) => n + campus.floors.length,
      0,
    ),
    489,
  );
  assert.equal(snapshot.errors.length, 0, snapshot.errors.join("\n"));
});
