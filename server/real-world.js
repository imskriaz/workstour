import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { plain, readTable } from "./status-records.js";

import { WORLD } from "../core/world.js";

// A change to a pinned input reopens a comparison even if the object kept its ID.
export function inputProblems(
  id,
  source,
  campus,
  read = (path) => readFileSync(path, "utf8"),
) {
  const problems = [];
  const files = new Set();
  for (const line of source
    .split(/\r?\n/)
    .filter((line) => line.startsWith("Input "))) {
    const [, path, digest] =
      /^Input ((?:core|shared|src|server|docs\/(?:campus-register|evidence))\/[\w/-]+\.(?:js|md|json)) (\S+)$/.exec(
        line,
      ) ?? [];
    if (
      !path ||
      path.startsWith("docs/evidence/real-world/") ||
      files.has(path)
    ) {
      problems.push(id + " invalid or duplicate input " + line);
      continue;
    }
    files.add(path);
    const hash = createHash("sha256")
      .update(read(path).replace(/\r\n?/g, "\n"))
      .digest("hex");
    if (hash !== digest) problems.push(id + " recheck " + path + " " + hash);
  }
  if (![...files].some((path) => path.startsWith("docs/evidence/")))
    problems.push(id + " needs a reference record");
  if (![...files].some((path) => !path.startsWith("docs/")))
    problems.push(id + " needs implementation inputs");
  if (campus) {
    const required = ["core/world.js"];
    if (campus.slug === "park") required.push("core/park.js");
    else {
      const floor = programmeFloors(campus, WORLD)[0];
      const site = floor && WORLD.campusById(floor.campus);
      const colocated = new Map(
        site?.floors.map((id) => {
          const { registerId, registerSlug } = WORLD.floors[id - 1];
          return [registerId, registerSlug];
        }) ?? [[campus.campus, campus.slug]],
      );
      required.push("core/section-fit.js");
      if (colocated.size > 1)
        required.push("core/offices-layout.js", "core/teaching-layout.js");
      for (const [id, slug] of colocated) {
        const number = String(id).padStart(2, "0");
        required.push(
          `core/campus-plan-${number}.js`,
          `docs/campus-register/${number}-${slug}.json`,
        );
      }
    }
    if (campus.siteStandard !== false)
      required.push("docs/campus-register/site-standard.json");
    for (const path of required)
      if (!files.has(path)) problems.push(id + " needs " + path);
  }
  return problems;
}

export const header = [
  "Subject",
  "Check",
  "Configuration",
  "Country",
  "Reference",
  "Expected",
  "Observed",
  "Date",
  "Result",
];
const unresolved =
  /\b(?:unknown|unverified|pending|tbd|todo|design values?|not measured|not checked|assumed)\b|^(?:n\/a|[-—?]+)$/i;

export function checkSheet(task, source, subjects = []) {
  const problems = [];
  const lines = source.split(/\r?\n/);
  if (lines[0] !== "# " + task.title)
    problems.push(task.id + " needs the current task title");
  const rows = readTable(lines, task.id, header, problems);
  // Do not silently ignore a failed comparison after a blank line.
  if (
    lines.filter((line) => line.trimStart().startsWith("|")).length !==
    rows.length + 2
  )
    problems.push(task.id + " needs one continuous comparison table");
  const seen = new Set();
  for (const { fields, source } of rows) {
    const at = task.id + ":" + source.line;
    const { Subject, Result, Date: day } = fields;
    const key = plain(Subject) + ":" + fields.Check;
    if (!/^[a-z][a-z0-9-]*$/.test(fields.Check))
      problems.push(at + " needs a stable check ID");
    if (seen.has(key)) problems.push(at + " repeats a comparison");
    seen.add(key);
    const date = new Date(day);
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(day) ||
      !Number.isFinite(date.getTime()) ||
      date.toISOString().slice(0, 10) !== day ||
      day > new Date().toISOString().slice(0, 10)
    )
      problems.push(at + " needs a valid check date");
    if (!["open", "fail", "pass"].includes(Result))
      problems.push(at + " has an unknown result");
    if (task.status === "built" && Result !== "pass")
      problems.push(at + " is still unresolved");
    if (Result === "pass")
      for (const [name, value] of Object.entries(fields))
        if (!plain(value) || unresolved.test(plain(value)))
          problems.push(at + " cannot pass with unresolved " + name);
  }
  if (task.status === "built") {
    const steps = {
      "first-visit": ["reception", "briefing", "kit"],
      "single-park-entrance": [
        "gate",
        "reception",
        "briefing",
        "kit",
        "boarding",
      ],
      "campus-park-route": ["cart", "traffic"],
    };
    for (const step of steps[task.id] ?? [])
      if (!rows.some(({ fields }) => fields.Check === step))
        problems.push(task.id + " lacks " + step);
    for (const subject of subjects)
      if (!seen.has(subject)) problems.push(task.id + " lacks " + subject);
  }
  return problems;
}

export function programmeFloors(programme, world) {
  return world.floors.filter(
    ({ registerSlug }) => registerSlug === programme.slug,
  );
}

export const objectChecks = {
  machines:
    "count size form placement spacing movement behaviour watch operate open trace",
  equipment: "count size form placement",
  people: "count placement work",
  records: "process",
};
