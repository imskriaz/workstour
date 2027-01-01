// What Status is built from. The tasks and the checks are data of their own, in
// status-record.json: the server reads that file again whenever it changes and
// the project MCP writes to it, so progress is live without a restart and every
// change is kept in the history of the project.
import { readFileSync, renameSync, statSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

// Object reviews are being rebaselined against the stricter fidelity gates.
// Source links and model references remain available, but no prior review is
// allowed to present itself as checked until the new gates are rerun.
export const OBJECT_REVIEW_REBASELINE = true;

export const STATUS_MILESTONES = Object.freeze([
  ["delivery", "Release and live status"],
  ["library", "Library and curriculum"],
  ["objects", "Object software coverage"],
  ["interaction", "Visitor interaction"],
  ["process", "Process catalogue"],
  ["content", "Lessons and reference content"],
  ["review", "Real-world review"],
  ["3d", "3D fidelity and factory acceptance"],
]);

export const STATUS_AUDITS = Object.freeze([
  [
    "viewer-bounds",
    "node tools/run-audits.mjs viewer-bounds",
    "Register visibility in Status and Library",
  ],
  [
    "viewer-controls",
    "node tools/run-audits.mjs viewer-controls",
    "Machine controls and camera interaction",
  ],
  [
    "controls",
    "node tools/run-audits.mjs controls",
    "Zoom, drag and pinch in the park, its map and the object viewer",
  ],
  [
    "app-install",
    "node tools/run-audits.mjs app-install",
    "Installing the site as an app and reading without a connection",
  ],
  [
    "ui-sweep",
    "node tools/run-audits.mjs ui-sweep",
    "Every page at three sizes for overlap, overflow, small text and targets",
  ],
  [
    "library-academy",
    "node tools/run-audits.mjs library-academy",
    "Library lesson and process routes",
  ],
  [
    "status-dialogs",
    "node tools/run-audits.mjs status-dialogs",
    "Status tabs, object dialogs and touch controls",
  ],
  [
    "object-library",
    "node tools/run-audits.mjs object-library",
    "Object Library interaction",
  ],
]);

export const STATUS_RECORD = "server/status-record.json";
export const TASK_STATUSES = Object.freeze([
  "built",
  "partly",
  "in-progress",
  "queued",
  "recorded",
]);
const TASK_KINDS = ["request", "plan", "archive"];
const recordFile = fileURLToPath(
  new URL("./status-record.json", import.meta.url),
);

const words = (value, name, most) => {
  if (typeof value !== "string" || !value.trim())
    throw new Error(`${STATUS_RECORD}: ${name} is missing.`);
  if (value.length > most)
    throw new Error(`${STATUS_RECORD}: ${name} is over ${most} characters.`);
};
const oneOf = (value, name, allowed) => {
  if (!allowed.includes(value))
    throw new Error(
      `${STATUS_RECORD}: ${name} must be one of ${allowed.join(", ")}.`,
    );
};

// A record that breaks a rule is refused whole and says which entry is wrong.
export function checkStatusRecord(record) {
  if (!Array.isArray(record?.tasks) || !Array.isArray(record.checks))
    throw new Error(`${STATUS_RECORD}: tasks and checks must be lists.`);
  const seen = new Set();
  for (const task of record.tasks) {
    const name = `task "${task?.id}"`;
    if (!/^[a-z0-9-]{2,60}$/.test(task?.id ?? ""))
      throw new Error(`${STATUS_RECORD}: ${name} needs a short plain id.`);
    if (seen.has(task.id))
      throw new Error(`${STATUS_RECORD}: ${name} is listed twice.`);
    seen.add(task.id);
    words(task.title, `${name} title`, 200);
    words(task.detail, `${name} detail`, 3000);
    words(task.date, `${name} date`, 40);
    if (task.at !== undefined && !Number.isFinite(Date.parse(task.at)))
      throw new Error(`${STATUS_RECORD}: ${name} has an unreadable time.`);
    oneOf(task.status, `${name} status`, TASK_STATUSES);
    oneOf(task.kind, `${name} kind`, TASK_KINDS);
    oneOf(
      task.milestone,
      `${name} milestone`,
      STATUS_MILESTONES.map(([id]) => id),
    );
  }
  for (const check of record.checks) {
    words(check?.check, "a check's name", 120);
    for (const field of ["date", "result", "report"])
      words(check[field], `check "${check.check}" ${field}`, 2000);
  }
  return record;
}

let kept = null,
  keptFile = "",
  keptStamp = "",
  problem = "";
// The record as it stands on disk, read again only after it changed. A change
// by hand that breaks a rule does not take Status down: the last good record
// stays, and the page says what is wrong until the file is right again.
export function statusRecord(file = recordFile) {
  const { mtimeMs, size } = statSync(file),
    stamp = `${file}:${mtimeMs}:${size}`;
  if (stamp !== keptStamp) {
    try {
      kept = checkStatusRecord(JSON.parse(readFileSync(file, "utf8")));
      keptFile = file;
      problem = "";
    } catch (error) {
      if (keptFile !== file) throw error;
      problem = `The newest change is not shown. ${error.message}`;
    }
    keptStamp = stamp;
  }
  return kept;
}
// What is wrong with the record on disk, in words; empty when it is right.
export const statusRecordProblem = () => problem;

export const statusRecordAt = (file = recordFile) => statSync(file).mtime;

// Changes the record in one step: a reader sees the old file or the new one.
export function editStatusRecord(change, file = recordFile) {
  const record = structuredClone(
      checkStatusRecord(JSON.parse(readFileSync(file, "utf8"))),
    ),
    result = change(record),
    draft = `${file}.${process.pid}.tmp`;
  checkStatusRecord(record);
  writeFileSync(draft, JSON.stringify(record, null, 2) + "\n");
  renameSync(draft, file);
  return result;
}

export const statusDay = (now = new Date()) =>
  new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Dhaka",
  }).format(now);

export function saveStatusTask(changes, file) {
  return editStatusRecord((record) => {
    const given = Object.fromEntries(
        Object.entries(changes).filter(([, value]) => value !== undefined),
      ),
      found = record.tasks.find((task) => task.id === given.id);
    const at = new Date().toISOString();
    if (found)
      return Object.assign(found, { date: statusDay() }, given, { at });
    const task = {
      id: given.id,
      title: given.title,
      milestone: given.milestone,
      status: given.status ?? "queued",
      kind: given.kind ?? "plan",
      date: given.date ?? statusDay(),
      detail: given.detail,
      at,
    };
    record.tasks.push(task);
    return task;
  }, file);
}

export function removeStatusTask(id, file) {
  return editStatusRecord((record) => {
    const at = record.tasks.findIndex((task) => task.id === id);
    if (at < 0) throw new Error(`There is no Status task "${id}".`);
    return record.tasks.splice(at, 1)[0];
  }, file);
}

// The newest check of a name stands first and replaces the older one.
export function saveStatusCheck({ check, result, report, date }, file) {
  return editStatusRecord((record) => {
    const entry = { check, date: date ?? statusDay(), result, report };
    record.checks = [
      entry,
      ...record.checks.filter((old) => old.check !== check),
    ];
    return entry;
  }, file);
}
