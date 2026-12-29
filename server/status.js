import { createHash } from "node:crypto";
import { open } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { parsePlan } from "./status-plan.js";
import {
  plain,
  readPublicChecks,
  readTable,
  states,
} from "./status-records.js";
import { statusInventory } from "./status-inventory.js";
import { liveReader } from "./status-live.js";

// Only these files contribute to the public view, independently of PARK_FILES
// or the working directory used to launch the server.
const projectRoot = fileURLToPath(new URL("../", import.meta.url));
const paths = {
  owner: "docs/OWNER-REQUESTS.md",
  archive: "docs/REQUEST-HISTORY.md",
  plan: "docs/PLAN.md",
  handover: "docs/HANDOVER.md",
  checks: "docs/STATUS.md",
};
const currentHeader = [
  "#",
  "Date",
  "The owner's words",
  "Status",
  "Milestone",
  "Public task",
  "State",
];
const archiveHeader = ["#", "Milestone", "Public task", "State"];
const catalogHeader = ["Audit", "Command", "Covers"];
const archivedMessages = 92;

async function readSource(root, path) {
  let file;
  try {
    file = await open(join(root, path), "r");
    const before = await file.stat();
    const content = await file.readFile("utf8");
    const after = await file.stat();
    const clean = content.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
    const changed =
      before.mtimeMs !== after.mtimeMs || before.size !== after.size;
    return {
      path,
      lines: clean.split("\n"),
      modifiedAt: after.mtime.toISOString(),
      hash: createHash("sha256").update(clean).digest("hex"),
      error: changed
        ? path + " changed during this read."
        : !clean.trim()
          ? path + " is empty."
          : null,
    };
  } catch (error) {
    return {
      path,
      lines: [],
      modifiedAt: null,
      hash: "",
      error:
        path +
        (error.code === "ENOENT" ? " is missing." : " could not be read."),
    };
  } finally {
    await file?.close();
  }
}

function recordedTasks(file, historical, milestones, errors) {
  if (!file.lines.length) return [];
  const header = historical ? archiveHeader : currentHeader;
  const rows = readTable(file.lines, file.path, header, errors);
  const seen = new Set();
  const tasks = [];
  for (const { fields, source } of rows) {
    const number = Number(fields["#"]);
    const where = source.path + ":" + source.line;
    if (
      !/^[1-9]\d*$/.test(fields["#"]) ||
      !Number.isSafeInteger(number) ||
      seen.has(number) ||
      (historical && number > archivedMessages)
    ) {
      errors.push(where + " has a duplicate or invalid request number.");
      continue;
    }
    seen.add(number);
    const milestoneId = fields.Milestone;
    const milestone = milestones.find((item) => item.id === milestoneId);
    const status = fields.State;
    if (!milestone || !states.includes(status)) {
      errors.push(where + " needs a valid milestone and state.");
    }
    // Original messages and detailed handover notes may include credentials.
    // Only the public summary, state, and source reference belong in this DTO.
    tasks.push({
      id: (historical ? "archive-" : "request-") + number,
      kind: historical ? "archive" : "request",
      request: number,
      label: historical ? "A" + String(number).padStart(3, "0") : "#" + number,
      date: historical ? "30 Nov – 1 Dec 2026" : fields.Date,
      title: fields["Public task"],
      status: states.includes(status) ? status : "recorded",
      milestoneId: milestone?.id ?? null,
      milestone: milestone?.title ?? "Milestone unavailable",
      source,
    });
  }
  // Numbers of removed rows that only said to continue (owner, request 160):
  // listed once as "Retired numbers: 61, 66." so no number is reused.
  if (!historical)
    for (const line of file.lines) {
      const match = /^Retired numbers: ([\d, ]+)\./.exec(line.trim());
      if (!match) continue;
      for (const number of match[1].split(",").map(Number)) {
        if (seen.has(number))
          errors.push(file.path + " retires request " + number + " in use.");
        seen.add(number);
      }
    }
  const ordered = [...seen].sort((a, b) => a - b);
  if (
    ordered.some((id, i) => id !== i + 1) ||
    (historical && seen.size !== archivedMessages)
  ) {
    errors.push(file.path + " has missing request numbers.");
  }
  return tasks;
}

function publicQueue(file, errors) {
  const start = file.lines.findIndex(
    (line) => line.trim() === "## Queue, in order",
  );
  const queue = [];
  if (start >= 0) {
    for (let i = start + 1; i < file.lines.length; i++) {
      const line = file.lines[i];
      if (/^#{1,2}\s/.test(line)) break;
      if (!/^\d+\.\s/.test(line)) continue;
      const heading = line.match(/^\d+\.\s+\*\*(.+?)\*\*/);
      if (heading) queue.push(plain(heading[1]).replace(/[.:]$/, ""));
      else
        errors.push(file.path + ":" + (i + 1) + " needs a public queue title.");
    }
  }
  if (!queue.length) errors.push(file.path + " has no public queue entries.");
  return { queue };
}

export async function statusSnapshot(root = projectRoot) {
  const files = Object.fromEntries(
    await Promise.all(
      Object.entries(paths).map(async ([key, path]) => [
        key,
        await readSource(root, path),
      ]),
    ),
  );
  const sources = Object.values(files);
  const errors = sources.flatMap((file) => (file.error ? [file.error] : []));
  const { milestones, outline } = parsePlan(files.plan.lines, errors);
  const current = recordedTasks(files.owner, false, milestones, errors);
  const archive = recordedTasks(files.archive, true, milestones, errors);
  const tasks = [...current, ...archive];
  const handover = publicQueue(files.handover, errors);
  const checks = readPublicChecks(files.checks.lines, paths.checks, errors);
  const testCatalog = readTable(
    files.checks.lines,
    paths.checks,
    catalogHeader,
    errors,
  ).map(({ fields, source }) => ({
    name: plain(fields.Audit),
    command: plain(fields.Command),
    covers: plain(fields.Covers),
    source,
  }));
  const byStatus = Object.fromEntries(states.map((state) => [state, 0]));
  for (const task of tasks) byStatus[task.status]++;
  const {
    inventory,
    revision: inventoryRevision,
    errors: inventoryErrors,
  } = await statusInventory(root, milestones);
  errors.push(...inventoryErrors);
  return {
    generatedAt: new Date().toISOString(),
    revision: createHash("sha256")
      .update(sources.map((file) => file.hash).join("|"))
      .digest("hex")
      .slice(0, 16),
    sourceState: errors.length ? "incomplete" : "current",
    latestSourceAt:
      sources
        .map((file) => file.modifiedAt)
        .filter(Boolean)
        .sort()
        .at(-1) ?? null,
    errors,
    summary: {
      tasks: tasks.length,
      current: current.length,
      archived: archive.length,
      milestones: milestones.length,
      planTasks: milestones.reduce((n, m) => n + m.tasks.length, 0),
      byStatus,
    },
    sources: sources.map(({ path, modifiedAt }) => ({ path, modifiedAt })),
    milestones,
    tasks,
    planOutline: outline,
    checks,
    testCatalog,
    handover,
    inventory,
    inventoryRevision,
  };
}

// What the board is sent: the written records and the present state. A read
// of the records is shared only while it is in flight, so the next visit
// sees fresh ones.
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
