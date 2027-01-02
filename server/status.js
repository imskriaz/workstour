import { createHash } from "node:crypto";
import { readdir, stat } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  STATUS_AUDITS,
  STATUS_MILESTONES,
  STATUS_RECORD,
  statusRecord,
  statusRecordAt,
  statusRecordProblem,
} from "./status-data.js";
import { statusInventory } from "./status-inventory.js";
import { liveReader } from "./status-live.js";

const projectRoot = fileURLToPath(new URL("../", import.meta.url));

function records(list) {
  const milestones = STATUS_MILESTONES.map(([id, title]) => ({
    id,
    title,
    status: "built",
    description: title,
    gate: "Software checks and live Status record",
    tasks: [],
  }));
  const byId = new Map(
    milestones.map((milestone) => [milestone.id, milestone]),
  );
  const tasks = list.map(
    (
      { id, title, milestone: milestoneId, status, detail, kind, date, at },
      index,
    ) => {
      const milestone = byId.get(milestoneId);
      const task = {
        id: "status-" + id,
        kind,
        request: index + 1,
        label: "S" + String(index + 1).padStart(2, "0"),
        date,
        updatedAt: at ?? null,
        title,
        detail,
        status,
        milestoneId,
        milestone: milestone?.title ?? milestoneId,
        source: { path: STATUS_RECORD },
        reference: "PT-" + String(index + 1).padStart(3, "0"),
        sequence: index + 1,
      };
      milestone?.tasks.push(task);
      return task;
    },
  );
  for (const milestone of milestones) {
    milestone.status =
      ["in-progress", "partly", "queued", "recorded"].find((status) =>
        milestone.tasks.some((task) => task.status === status),
      ) ?? "built";
  }
  return { milestones, tasks };
}

// The inventory of every campus takes over a second to read and changes only
// with the registers and their evidence, while the board asks every few
// seconds. How often to look for a change in those files:
const INVENTORY_KEEP_MS = 60_000;
const SNAPSHOT_KEEP_MS = 4_000;
const INVENTORY_SOURCES = ["docs/campus-register", "docs/evidence"];

// Names the state of every file the inventory is read from.
async function inventorySources(root) {
  const marks = await Promise.all(
    INVENTORY_SOURCES.map(async (folder) => {
      const entries = await readdir(join(root, folder), {
        recursive: true,
        withFileTypes: true,
      });
      return Promise.all(
        entries
          .filter((entry) => entry.isFile())
          .map(async (entry) => {
            const path = join(entry.parentPath, entry.name),
              { mtimeMs, size } = await stat(path);
            return `${path}:${mtimeMs}:${size}`;
          }),
      );
    }),
  );
  return marks.flat().sort().join("\n");
}

export async function statusSnapshot(
  root = projectRoot,
  readInventory = statusInventory,
) {
  const record = statusRecord(),
    { milestones, tasks } = records(record.tasks);
  const planOutline = milestones
    .map(({ title, tasks }) => ({
      title,
      entries: tasks
        .filter(({ status }) => status === "queued")
        .map(({ title }) => title),
    }))
    .filter(({ entries }) => entries.length);
  const {
    inventory,
    revision: inventoryRevision,
    errors,
  } = await readInventory(root, milestones);
  const problem = statusRecordProblem();
  const byStatus = {
    built: 0,
    partly: 0,
    "in-progress": 0,
    queued: 0,
    recorded: 0,
  };
  for (const task of tasks) byStatus[task.status]++;
  const revision = createHash("sha256")
    .update(
      JSON.stringify({
        record,
        problem,
        STATUS_MILESTONES,
        inventoryRevision,
      }),
    )
    .digest("hex")
    .slice(0, 16);
  const now = new Date().toISOString(),
    changed = statusRecordAt().toISOString();
  return {
    generatedAt: now,
    revision,
    sourceState: errors.length || problem ? "incomplete" : "current",
    latestSourceAt: changed,
    errors: problem ? [problem, ...errors] : errors,
    summary: {
      tasks: tasks.length,
      current: tasks.filter(({ kind }) => kind === "request").length,
      archived: tasks.filter(({ kind }) => kind === "archive").length,
      milestones: milestones.length,
      planTasks: tasks.filter(({ kind }) => kind !== "archive").length,
      byStatus,
    },
    sources: [{ path: STATUS_RECORD, modifiedAt: changed }],
    milestones,
    tasks,
    planOutline,
    checks: record.checks,
    testCatalog: STATUS_AUDITS.map(([name, command, covers]) => ({
      name,
      command,
      covers,
      source: { path: "server/status-data.js", line: 1 },
    })),
    handover: {
      queue: tasks
        .filter((task) => task.status === "in-progress")
        .map((task) => task.title),
    },
    inventory,
    inventoryRevision,
  };
}

function inventoryReader() {
  let kept = null,
    at = 0,
    sources = "";
  // The last reading again while its files are as they were.
  async function read(root, milestones, last) {
    const now =
      (await inventorySources(root).catch(() => "")) +
      JSON.stringify(milestones.map(({ tasks }) => tasks.map((t) => t.title)));
    if (last && now === sources) return last;
    const reading = await statusInventory(root, milestones);
    sources = now;
    return reading;
  }
  return (root, milestones) => {
    if (!kept || Date.now() - at > INVENTORY_KEEP_MS) {
      at = Date.now();
      const reading = read(root, milestones, kept);
      // The last full reading is shown while the next one is made.
      const last = kept;
      kept = last ?? reading;
      reading.then(
        () => (kept = reading),
        () => (kept = last),
      );
    }
    return kept;
  };
}

export function createStatusReader({
  build,
  root = projectRoot,
  readInventory = inventoryReader(),
  readLive = liveReader(root, build),
  readSnapshot = statusSnapshot,
  keepMs = SNAPSHOT_KEEP_MS,
  now = Date.now,
} = {}) {
  let pending = null,
    cached = null,
    cachedAt = 0;
  return async () => {
    if (!cached || now() - cachedAt >= keepMs) {
      pending ??= readSnapshot(root, readInventory)
        .then((record) => {
          cached = record;
          cachedAt = now();
          return record;
        })
        .finally(() => {
          pending = null;
        });
    }
    const recordPromise = pending ?? Promise.resolve(cached);
    const [record, live] = await Promise.all([recordPromise, readLive()]);
    // Names everything a visitor would see change.
    const tag = createHash("sha256")
      .update(record.revision + JSON.stringify(live))
      .digest("hex")
      .slice(0, 20);
    return { ...record, live, tag };
  };
}

export function statusReader(build) {
  return createStatusReader({ build });
}
