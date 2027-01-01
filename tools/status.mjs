// Status from the command line, for any agent or person. It reads and writes
// the same record as the page and the project MCP (server/status-record.json),
// and the open page shows a change within seconds.
//
//   npm run status                                   what is open
//   npm run status -- all                            every task
//   npm run status -- show home-page                 one task in full
//   npm run status -- save home-page status=built detail="What was done"
//   npm run status -- save new-id title="…" milestone=interaction detail="…"
//   npm run status -- check "Home page" result="What it showed" report=tools/x.mjs
import {
  STATUS_MILESTONES,
  TASK_STATUSES,
  saveStatusCheck,
  saveStatusTask,
  statusRecord,
} from "../server/status-data.js";

const [command = "open", name, ...pairs] = process.argv.slice(2),
  TASK_FIELDS = ["title", "detail", "status", "milestone", "kind", "date"],
  CHECK_FIELDS = ["result", "report", "date"];

function fields(allowed) {
  return Object.fromEntries(
    pairs.map((pair) => {
      const at = pair.indexOf("="),
        key = pair.slice(0, at);
      if (at < 1 || !allowed.includes(key))
        throw new Error(
          `"${pair}" is not one of ${allowed.join(", ")}, written as field="words".`,
        );
      return [key, pair.slice(at + 1)];
    }),
  );
}
const line = ({ id, status, title }) => `${status.padEnd(12)} ${id}: ${title}`;

try {
  if (command === "open" || command === "all") {
    const { tasks } = statusRecord();
    for (const status of TASK_STATUSES.toReversed())
      for (const task of tasks)
        if (
          task.status === status &&
          (command === "all" || !["built", "recorded"].includes(status))
        )
          console.log(line(task));
  } else if (command === "show" && name) {
    const task = statusRecord().tasks.find(({ id }) => id === name);
    if (!task) throw new Error(`There is no Status task "${name}".`);
    console.log(`${line(task)}\n${task.detail}`);
  } else if (command === "save" && name)
    console.log(
      line(
        saveStatusTask({
          id: name.replace(/^status-/, ""),
          ...fields(TASK_FIELDS),
        }),
      ),
    );
  else if (command === "check" && name) {
    saveStatusCheck({ check: name, ...fields(CHECK_FIELDS) });
    console.log(`checked      ${name}`);
  } else
    throw new Error(
      `Use open, all, show <id>, save <id> or check <name>. Statuses: ${TASK_STATUSES.join(", ")}. Milestones: ${STATUS_MILESTONES.map(([id]) => id).join(", ")}.`,
    );
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
