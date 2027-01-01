// The present state of the work, read from the project itself: when a file
// last changed, when the record was last written, what was last published,
// which build is being served and how the browser checks went. Nobody types
// any of it, so the board cannot show an older state than the real one.
import { execFile } from "node:child_process";
import { readdir, readFile, stat } from "node:fs/promises";
import { join } from "node:path";
import { promisify } from "node:util";

const run = promisify(execFile);
const LIVE = {
  // What counts as work, and the record that must keep up with it.
  folders: ["core", "shared", "server", "src", "tests", "tools"],
  files: ["index.html", "status.html", "admin.html"],
  record: "server/status-record.json",
  checks: "data/checks.json",
  // The record may trail the work by this long before the board says so.
  behindMs: 20 * 60_000,
  // A start without a runner's ID says nothing of how it ended.
  longestCheckMs: 20 * 60_000,
  // One with an ID is over when its runner is gone. Windows gives the number of
  // an ended program to a new one, so that too is believed only for so long.
  longestRunMs: 3 * 60 * 60_000,
  // Every visitor's board asks every few seconds: look at the disk once.
  keepMs: 4000,
};

const changedAt = (path) =>
  stat(path).then(
    ({ mtimeMs }) => mtimeMs,
    () => 0,
  );
const iso = (ms) => (ms ? new Date(ms).toISOString() : null);

async function newestWork(root, now) {
  const lists = await Promise.all(
    LIVE.folders.map((folder) =>
      readdir(join(root, folder), {
        recursive: true,
        withFileTypes: true,
      }).then(
        (items) =>
          items
            .filter((item) => item.isFile())
            .map((item) => join(item.parentPath, item.name)),
        () => [],
      ),
    ),
  );
  const times = await Promise.all(
    [...lists.flat(), ...LIVE.files.map((file) => join(root, file))].map(
      changedAt,
    ),
  );
  // A file saved while the computer's clock ran ahead is stamped later than
  // now, which says nothing of when it was changed.
  return times.reduce((a, b) => (b > now ? a : Math.max(a, b)), 0);
}

// The last commit on the published branch: its time and its subject only.
async function published(root) {
  try {
    const { stdout } = await run(
      "git",
      ["log", "-1", "--format=%ct%n%s", "origin/main"],
      { cwd: root, timeout: 4000, windowsHide: true },
    );
    const [seconds, subject] = stdout.trim().split("\n");
    return subject ? { at: iso(seconds * 1000), subject } : null;
  } catch {
    // A copy without its history still has a board.
    return null;
  }
}

async function readCheck(path) {
  try {
    return JSON.parse(await readFile(path, "utf8"));
  } catch {
    return null;
  }
}

function runningHere(pid) {
  if (!Number.isSafeInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return error.code === "EPERM";
  }
}

// Older runners share checks.json. New ones each own their start record.
async function browserChecks(root, now) {
  const file = join(root, LIVE.checks),
    folder = file + ".d";
  const legacy = await readCheck(file);
  const keys = await readdir(folder).catch(() => []);
  const starts = [legacy?.running],
    results = Array.isArray(legacy?.runs) ? [...legacy.runs] : [];
  await Promise.all(
    keys
      .filter((key) => /^(running-\d+|result-[a-z0-9-]+)\.json$/.test(key))
      .map(async (key) => {
        const record = await readCheck(join(folder, key));
        (key.startsWith("running-") ? starts : results).push(record);
      }),
  );
  const valid = (r) =>
    typeof r?.name === "string" &&
    /^[a-z0-9-]+$/.test(r.name) &&
    typeof r.at === "string" &&
    Number.isFinite(Date.parse(r.at));
  const latest = (a, b) => Date.parse(b.at) - Date.parse(a.at);
  const active = starts
    .filter(valid)
    .filter((r) =>
      r.pid === undefined
        ? now - Date.parse(r.at) < LIVE.longestCheckMs
        : now - Date.parse(r.at) < LIVE.longestRunMs && runningHere(r.pid),
    )
    .sort(latest)
    .map(({ name, at }) => ({ name, at }));
  const byName = new Map();
  for (const { name, passed, at, seconds } of results
    .filter(valid)
    .sort(latest))
    if (!byName.has(name))
      byName.set(name, {
        name,
        passed: passed === true,
        at,
        seconds: Number(seconds) || 0,
      });
  return { running: active[0] ?? null, active, runs: [...byName.values()] };
}

export async function liveState(root, build = "dist", now = Date.now()) {
  const [work, record, built, release, checks] = await Promise.all([
    newestWork(root, now),
    changedAt(join(root, LIVE.record)),
    changedAt(join(root, build, "index.html")),
    published(root),
    browserChecks(root, now),
  ]);
  return {
    workAt: iso(work),
    recordAt: iso(record),
    // True while the work has moved on and nobody has written it down.
    behind: work - record > LIVE.behindMs,
    buildAt: iso(built),
    published: release,
    checks,
  };
}

// One reading shared by everyone who asks within a few seconds.
export function liveReader(root, build) {
  let kept = null,
    at = 0;
  return () => {
    if (!kept || Date.now() - at > LIVE.keepMs) {
      at = Date.now();
      kept = liveState(root, build);
      kept.catch(() => (kept = null));
    }
    return kept;
  };
}
