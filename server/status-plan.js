import { cells, isDivider, plain, readTable } from "./status-records.js";

const path = "docs/PLAN.md";
const required = [
  "phase-0",
  "phase-1",
  "phase-2",
  "multiplayer",
  "phase-3",
  "phase-4",
  "phase-5",
  "phase-6",
  "review",
  "delivery",
];
const annotation =
  /<!--\s*(milestone|task):\s+([a-z0-9]+(?:-[a-z0-9]+)*)\s+(built|partly|in-progress|queued)(?:\s+@([a-z0-9]+(?:-[a-z0-9]+)*))?\s*-->/;
const listMarker = /^\s*(?:[-+*]|\d+[.)])\s+/;
const provenance = (line) => ({ path, line });
const scheduleHeader = ["Project task ID", "Roadmap key"];
const referencePattern = /^PT-(?:00[1-9]|0[1-9]\d|[1-9]\d{2,})$/;

function taskContent(text, row) {
  if (row) {
    const catalogRow = /^\d+$/.test(row[0]);
    const title = row[catalogRow ? 1 : 0]?.replace(/^\d+\.\s+/, "");
    const description = row.slice(catalogRow ? 2 : 1).join(" — ");
    return { title, description };
  }
  const item = text.replace(listMarker, "");
  const lead = item.match(/^\*\*(.+?)\*\*\s*(.*)$/);
  if (!lead) return {};
  const title = plain(lead[1]).replace(/[:.]$/, "");
  return { title, description: plain(lead[2]) };
}

export function parsePlan(lines, errors = []) {
  const outline = [];
  const milestones = [];
  const byId = new Map();
  const tasks = new Map();
  let section;
  let milestone;
  let orphan = null;
  let inPhaseSections = false;
  let table;
  const errorAt = (line, message) =>
    errors.push(path + ":" + line + " " + message + ".");
  const finishTable = () => {
    if (table?.hasTasks) {
      for (const line of table.unannotated)
        errorAt(line, "has an unannotated task table row");
    }
    table = undefined;
  };

  for (const [index, sourceLine] of lines.entries()) {
    const line = index + 1;
    const record = sourceLine.match(annotation);
    const text = record ? sourceLine.replace(record[0], "") : sourceLine;
    const malformed = /<!--\s*(?:milestone|task)\b/.test(text);
    if (malformed) {
      errorAt(line, "has a malformed or extra roadmap annotation");
    }

    const row = text.trimStart().startsWith("|")
      ? cells(text).map(plain)
      : null;
    const divider = row && isDivider(row);
    const isTask = record?.[1] === "task";
    if (!row) {
      finishTable();
    } else if (divider && lines[index - 1]?.trimStart().startsWith("|")) {
      finishTable();
      table = { hasTasks: false, unannotated: [] };
    } else if (table) {
      if (isTask) table.hasTasks = true;
      else if (!malformed) table.unannotated.push(line);
    }

    const heading = text.match(/^(#{1,6})\s+(.+?)\s*$/);
    if (heading) {
      const headingTitle = plain(heading[2]);
      section = {
        title: headingTitle.replace(/^\d+\.\s+/, ""),
        level: heading[1].length,
        source: provenance(line),
        entries: [],
      };
      outline.push(section);
      if (section.level <= 3) milestone = undefined;
      if (section.level === 2 && /^3\.\s+Phases\b/i.test(headingTitle))
        inPhaseSections = true;
      else if (section.level === 2 && inPhaseSections) inPhaseSections = false;
      if (
        heading[1].length === 3 &&
        inPhaseSections &&
        record?.[1] !== "milestone" &&
        !malformed
      ) {
        errorAt(line, "has an unannotated phase milestone heading");
      }
    }

    if (record?.[1] === "milestone") {
      const [, , id, status, target] = record;
      if (!heading || section.level !== 3 || !section.title || target) {
        errorAt(line, "needs a level 3 milestone heading with an ID and state");
      } else if (byId.has(id)) {
        errorAt(line, "repeats milestone " + id);
      } else {
        milestone = {
          id,
          title: section.title,
          status,
          description: "",
          tasks: [],
          gate: "",
          source: section.source,
        };
        byId.set(id, milestone);
        milestones.push(milestone);
      }
      continue;
    }

    if (!section || heading) continue;
    const entry = plain(text).replace(listMarker, "");
    if (entry && !divider) {
      section.entries.push(row ? row.join(" — ") : entry);
    }
    if (isTask) {
      const [, , id, status, target = milestone?.id] = record;
      const { title, description } = taskContent(text, row);
      if (!title || !description) {
        errorAt(line, "needs a roadmap task title and description");
      } else if (tasks.has(id)) {
        errorAt(line, "repeats roadmap task " + id);
      } else if (!target) {
        orphan ??= line;
      } else {
        tasks.set(id, {
          target,
          task: { id, title, description, status, source: provenance(line) },
        });
      }
      continue;
    }
    if (milestone && listMarker.test(text) && !malformed) {
      errorAt(line, "has an unannotated roadmap task bullet");
    }

    const gate = text.match(/^\*\*Gate:\*\*\s*(.*)$/);
    if (gate) {
      if (!milestone) {
        orphan ??= line;
      } else if (!plain(gate[1])) {
        errorAt(line, "needs acceptance criteria after Gate");
      } else if (milestone.gate) {
        errorAt(line, "repeats the gate for " + milestone.id);
      } else {
        milestone.gate = plain(gate[1]);
      }
    } else if (milestone && !milestone.description && entry && !row) {
      milestone.description = entry;
    }
  }
  finishTable();

  const references = new Set();
  const schedule = readTable(lines, path, scheduleHeader, errors);
  for (const [index, { fields, source }] of schedule.entries()) {
    const reference = fields["Project task ID"];
    const id = fields["Roadmap key"];
    const task = tasks.get(id)?.task;
    if (!referencePattern.test(reference))
      errorAt(source.line, "has an invalid project task ID " + reference);
    else if (references.has(reference))
      errorAt(source.line, "repeats project task ID " + reference);
    else if (!task) errorAt(source.line, "orders unknown roadmap task " + id);
    else if (task.reference)
      errorAt(source.line, "orders roadmap task " + id + " more than once");
    else {
      task.reference = reference;
      task.sequence = index + 1;
      references.add(reference);
    }
  }
  const unscheduled = [...tasks.values()]
    .map(({ task }) => task)
    .filter(({ reference }) => !reference)
    .map(({ id }) => id);
  if (unscheduled.length)
    errors.push(
      path +
        " is missing project task order for " +
        unscheduled.join(", ") +
        ".",
    );

  const unknownTargets = new Set();
  for (const { target, task } of tasks.values()) {
    const parent = byId.get(target);
    if (parent) parent.tasks.push(task);
    else unknownTargets.add(target);
  }

  const missing = required.filter((id) => !byId.has(id));
  if (missing.length) {
    errors.push(path + " is missing milestones " + missing.join(", ") + ".");
  }
  if (unknownTargets.size) {
    errors.push(
      path +
        " has tasks for unknown milestones " +
        [...unknownTargets].join(", ") +
        ".",
    );
  }
  if (orphan && !missing.length) {
    errorAt(orphan, "has roadmap tasks or gates without a milestone");
  }
  for (const { description, gate, id, tasks, source } of milestones) {
    const fields = [];
    if (!description) fields.push("description");
    if (!gate) fields.push("gate");
    if (!tasks.length) fields.push("tasks");
    if (fields.length) {
      errorAt(source.line, "is missing " + fields.join(", ") + " for " + id);
    }
  }

  return { milestones, outline };
}
