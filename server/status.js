import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import {
  STATUS_AUDITS,
  STATUS_CHECKS,
  STATUS_MILESTONES,
  STATUS_TASKS,
} from "./status-data.js";
import { statusInventory } from "./status-inventory.js";
import { liveReader } from "./status-live.js";

const projectRoot = fileURLToPath(new URL("../", import.meta.url));

function records() {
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
  const tasks = STATUS_TASKS.map(
    ([id, title, milestoneId, status, detail, kind = "request"], index) => {
      const milestone = byId.get(milestoneId);
      const task = {
        id: "status-" + id,
        kind,
        request: index + 1,
        label: "S" + String(index + 1).padStart(2, "0"),
        date: kind === "plan" ? "31 December 2026" : "30 December 2026",
        title,
        detail,
        status,
        milestoneId,
        milestone: milestone?.title ?? milestoneId,
        source: { path: "server/status-data.js" },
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

export async function statusSnapshot(root = projectRoot) {
  const { milestones, tasks } = records();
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
  } = await statusInventory(root, milestones);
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
        STATUS_CHECKS,
        STATUS_TASKS,
        STATUS_MILESTONES,
        inventoryRevision,
      }),
    )
    .digest("hex")
    .slice(0, 16);
  const now = new Date().toISOString();
  return {
    generatedAt: now,
    revision,
    sourceState: errors.length ? "incomplete" : "current",
    latestSourceAt: now,
    errors,
    summary: {
      tasks: tasks.length,
      current: tasks.filter(({ kind }) => kind === "request").length,
      archived: tasks.filter(({ kind }) => kind === "archive").length,
      milestones: milestones.length,
      planTasks: tasks.filter(({ kind }) => kind !== "archive").length,
      byStatus,
    },
    sources: [{ path: "server/status-data.js", modifiedAt: now }],
    milestones,
    tasks,
    planOutline,
    checks: STATUS_CHECKS,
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

export function statusReader(build) {
  const present = liveReader(projectRoot, build);
  let pending = null;
  return async () => {
    pending ??= statusSnapshot().finally(() => {
      pending = null;
    });
    const [record, live] = await Promise.all([pending, present()]);
    return { ...record, live };
  };
}
