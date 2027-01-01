import assert from "node:assert/strict";
import test from "node:test";
import { statusSnapshot } from "../server/status.js";
import { isSnapshot } from "../src/status-schema.js";
import { computeOverviewStats } from "../src/status-figures.js";

test("overview counts campus and Global Commons reviews separately from acceptance", () => {
  const { inventory } = computeOverviewStats({
    tasks: [],
    inventory: {
      commons: [{ objects: [{ review: {} }, {}] }],
      campuses: [{ floors: [{ objects: [{ review: {}, acceptance: {} }] }] }],
    },
  });
  assert.equal(inventory.groups, 3);
  assert.equal(inventory.software, 2);
  assert.equal(inventory.accepted, 1);
});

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
    snapshot.sources.every(({ path }) => path === "server/status-record.json"),
  );
  assert.ok(snapshot.handover.queue.length > 0);
  assert.ok(isSnapshot(snapshot));
});

test("Status publishes unique work across all three lanes and derives its plan", async () => {
  const { tasks, milestones, planOutline, summary } = await statusSnapshot();
  const queued = tasks.filter(({ status }) => status === "queued");
  assert.ok(queued.length > 0);
  assert.ok(tasks.some(({ status }) => status === "in-progress"));
  assert.ok(tasks.some(({ status }) => status === "built"));
  assert.equal(new Set(tasks.map(({ id }) => id)).size, tasks.length);
  assert.equal(summary.tasks, tasks.length);
  assert.equal(
    summary.planTasks,
    milestones.flatMap(({ tasks }) => tasks).length,
  );
  assert.equal(
    summary.current,
    tasks.filter(({ kind }) => kind === "request").length,
  );
  assert.equal(summary.byStatus.queued, queued.length);
  assert.deepEqual(
    planOutline.flatMap(({ entries }) => entries).sort(),
    queued.map(({ title }) => title).sort(),
  );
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
