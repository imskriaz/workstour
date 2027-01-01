import assert from "node:assert/strict";
import { mkdir, mkdtemp, rm, utimes, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import test from "node:test";
import { checkFeed } from "../tools/check-feed.mjs";
import { liveReader, liveState } from "../server/status-live.js";

const NOW = Date.parse("2026-12-26T12:00:00Z"),
  minutes = (n) => new Date(NOW - n * 60_000);

async function project(t, files) {
  const root = await mkdtemp(join(tmpdir(), "status-live-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const put = async (name, age, text = "x") => {
    const path = join(root, name);
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, text);
    await utimes(path, minutes(age), minutes(age));
  };
  for (const [name, age, text] of files) await put(name, age, text);
  return { root, put };
}

test("the board says when the work is ahead of its record", async (t) => {
  const { root, put } = await project(t, [
    ["src/deep/part.js", 5],
    ["core/old.js", 300],
    // Saved while the clock ran ahead.
    ["src/ahead.js", -110],
    ["server/status-record.json", 40],
    ["dist/index.html", 90],
  ]);
  const before = await liveState(root, "dist", NOW);
  assert.equal(before.workAt, minutes(5).toISOString());
  assert.equal(before.recordAt, minutes(40).toISOString());
  assert.equal(before.buildAt, minutes(90).toISOString());
  assert.equal(before.behind, true);
  assert.equal(before.published, null, "a copy without history has none");
  await put("server/status-record.json", 1);
  assert.equal((await liveState(root, "dist", NOW)).behind, false);
});

test("browser checks show their latest run, and an interrupted one is not running", async (t) => {
  const at = (age) => minutes(age).toISOString();
  const feed = (running) =>
    JSON.stringify({
      running,
      runs: [
        { name: "touch", passed: true, seconds: 133, at: at(30) },
        { name: "map-entry", passed: false, seconds: 166, at: at(3) },
        { name: "../x", passed: true, seconds: 1, at: at(1) },
      ],
    });
  const { root, put } = await project(t, [
    ["data/checks.json", 1, feed({ name: "next", at: at(2) })],
  ]);
  const { checks } = await liveState(root, "dist", NOW);
  assert.deepEqual(
    checks.runs.map(({ name, passed }) => [name, passed]),
    [
      ["map-entry", false],
      ["touch", true],
    ],
  );
  assert.equal(checks.running.name, "next");
  await put("data/checks.json", 0, feed({ name: "next", at: at(50) }));
  assert.equal((await liveState(root, "dist", NOW)).checks.running, null);
  await put("data/checks.json", 0, "{ half");
  assert.deepEqual((await liveState(root, "dist", NOW)).checks.runs, []);
});

test("many visitors share one reading of the project", async (t) => {
  const { root } = await project(t, [["server/status-record.json", 1]]);
  const read = liveReader(root, "dist"),
    [first, second] = await Promise.all([read(), read()]);
  assert.equal(first, second);
});

test("the published version names no person", async () => {
  const { published } = await liveState(process.cwd());
  if (published) assert.deepEqual(Object.keys(published), ["at", "subject"]);
});

test("an idle feed and malformed entries do not take the board offline", async (t) => {
  const { root } = await project(t, [
    [
      "data/checks.json",
      1,
      JSON.stringify({ running: null, runs: [null, {}, { at: minutes(1) }] }),
    ],
  ]);
  assert.deepEqual((await liveState(root)).checks, {
    running: null,
    active: [],
    runs: [],
  });
});

test("overlapping runners retain their start times and independent results", async (t) => {
  const file = "data/checks.json",
    start = new Date(Date.now() - 52 * 60_000).toISOString();
  const { root, put } = await project(t, [
    [
      file,
      0,
      JSON.stringify({
        running: null,
        runs: [{ name: "status", passed: false, at: start }],
      }),
    ],
  ]);
  const active = (name, pid) => JSON.stringify({ name, pid, at: start });
  await put(file + ".d/running-1.json", 52, active("campuses", process.pid));
  await put(file + ".d/running-2.json", 52, active("bad", -1));
  await put(file + ".d/running-3.json", 52, active("gone", 2147483647));
  const feed = checkFeed(join(root, file));
  feed.start("status");
  const checks = async () => (await liveState(root)).checks;
  const both = await checks();
  assert.deepEqual(
    both.active.map((r) => r.name),
    ["status", "campuses"],
  );
  assert.equal(both.runs[0].passed, false);
  feed.end("status", true, 34);
  const one = await checks();
  assert.deepEqual(one.active, [{ name: "campuses", at: start }]);
  assert.deepEqual(one.running, one.active[0]);
  assert.equal(one.runs.length, 1);
  assert.equal(one.runs[0].passed, true);
  feed.start("office");
  feed.end("office", false, 12);
  assert.deepEqual((await checks()).runs.map((r) => r.name).sort(), [
    "office",
    "status",
  ]);
});
