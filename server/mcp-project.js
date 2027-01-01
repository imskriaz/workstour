// The project's own tools for the MCP server: the tasks and checks the Status
// page shows, the state of the work and its release, and the browser audits.
// A change is on Status as soon as it is saved, and the record it is saved in
// is part of the project's history.
import { execFile, spawn } from "node:child_process";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import {
  STATUS_MILESTONES,
  TASK_STATUSES,
  removeStatusTask,
  saveStatusCheck,
  saveStatusTask,
} from "./status-data.js";

const run = promisify(execFile),
  root = fileURLToPath(new URL("../", import.meta.url)),
  MOST_FILES = 200;

const git = async (...args) => {
  const { stdout } = await run("git", args, {
    cwd: root,
    timeout: 8000,
    windowsHide: true,
  });
  return stdout.trimEnd();
};
const str = (description) => ({ type: "string", description });
const choice = (description, values) => ({ ...str(description), enum: values });
// Status names a task "status-release"; its record names it "release".
const plainId = (id) => String(id ?? "").replace(/^status-/, "");
// Read when asked: the tools folder is not part of a server-only install.
const auditCatalog = async () => (await import("./audit-catalog.js")).AUDITS;

export function createProjectTools({ guardWrite, getSnapshot, recordFile }) {
  return [
    {
      name: "status_task_save",
      description:
        "Add a Status task or update an existing one by id. Only the fields given are changed. Shown on /status at once.",
      schema: {
        type: "object",
        required: ["id"],
        properties: {
          id: str("Short id, e.g. ui-polish. An existing id is updated."),
          title: str("Task title (required for a new task)"),
          detail: str(
            "What is done and what remains, in two or three short sentences (required when new)",
          ),
          status: choice("State of the work", [...TASK_STATUSES]),
          milestone: choice(
            "Milestone id (required for a new task)",
            STATUS_MILESTONES.map(([id]) => id),
          ),
          kind: choice("request = asked by the owner, plan = planned work", [
            "request",
            "plan",
            "archive",
          ]),
          date: str("Optional date, e.g. 1 January 2027 (default today)"),
        },
      },
      run: async ({ id, title, detail, status, milestone, kind, date }) => {
        guardWrite();
        const saved = saveStatusTask(
          { id: plainId(id), title, detail, status, milestone, kind, date },
          recordFile,
        );
        return { saved: saved.id, status: saved.status };
      },
    },
    {
      name: "status_task_remove",
      description:
        "Remove a Status task by id, for one entered by mistake. Finished work is saved as built instead.",
      schema: {
        type: "object",
        required: ["id"],
        properties: { id: str("Task id") },
      },
      run: async ({ id }) => {
        guardWrite();
        return { removed: removeStatusTask(plainId(id), recordFile) };
      },
    },
    {
      name: "status_check_save",
      description:
        "Record the result of a check on Status. A newer result replaces the older one of the same name. Record only what was run and seen.",
      schema: {
        type: "object",
        required: ["check", "result", "report"],
        properties: {
          check: str("Name of the check"),
          result: str("What was run and what it showed, failures included"),
          report: str("Where the evidence is, e.g. tools/ui-sweep.mjs"),
          date: str("Optional date (default today)"),
        },
      },
      run: async ({ check, result, report, date }) => {
        guardWrite();
        return saveStatusCheck({ check, result, report, date }, recordFile);
      },
    },
    {
      name: "project_state",
      description:
        "Version, branch, last published commit, unpushed commits, uncommitted files, served build and latest browser checks.",
      readOnly: true,
      schema: { type: "object", properties: {} },
      run: async () => {
        const [pkg, branch, changed, unpushed, { live, summary }] =
          await Promise.all([
            readFile(`${root}package.json`, "utf8").then(JSON.parse),
            git("branch", "--show-current"),
            git("status", "--short"),
            git("log", "--oneline", "origin/main..HEAD").catch(() => ""),
            getSnapshot(),
          ]);
        const files = changed.split("\n").filter(Boolean);
        return {
          version: pkg.version,
          branch,
          unpushed: unpushed.split("\n").filter(Boolean),
          uncommitted: files.slice(0, MOST_FILES),
          uncommittedCount: files.length,
          tasks: summary.byStatus,
          live,
        };
      },
    },
    {
      name: "audits_list",
      description:
        "Every browser audit that can be run, with its latest result.",
      readOnly: true,
      schema: { type: "object", properties: {} },
      run: async () => {
        const { live } = await getSnapshot(),
          latest = new Map(live.checks.runs.map((r) => [r.name, r]));
        return {
          active: live.checks.active,
          audits: Object.keys(await auditCatalog()).map((name) => ({
            name,
            latest: latest.get(name) ?? null,
          })),
        };
      },
    },
    {
      name: "audit_run",
      description:
        "Start named browser audits in the background on their own port. Results appear in audits_list and on Status.",
      schema: {
        type: "object",
        required: ["names"],
        properties: {
          names: {
            type: "array",
            items: { type: "string" },
            description: "Audit names from audits_list",
          },
        },
      },
      run: async ({ names }) => {
        guardWrite();
        const known = await auditCatalog(),
          wrong = (Array.isArray(names) ? names : []).filter(
            (name) => !Object.hasOwn(known, name),
          );
        if (!Array.isArray(names) || !names.length || wrong.length)
          throw new Error(
            `Name audits from audits_list. Unknown: ${wrong.join(", ") || "none given"}.`,
          );
        const { live } = await getSnapshot();
        if (live.checks.active.length)
          throw new Error(
            `An audit is already running: ${live.checks.active.map(({ name }) => name).join(", ")}.`,
          );
        const child = spawn(
          process.execPath,
          ["tools/run-audits.mjs", ...names],
          { cwd: root, detached: true, stdio: "ignore", windowsHide: true },
        );
        child.unref();
        return { started: names, pid: child.pid };
      },
    },
  ];
}
