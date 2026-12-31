import { readFile } from "node:fs/promises";
import { join } from "node:path";
import {
  checkSheet,
  header,
  inputProblems,
  objectChecks,
} from "./real-world.js";
import { plain, readTable } from "./status-records.js";

// Individual comparison rows cannot sign off a group. The lead's separate
// whole-group decision names the installed ID, including its floor.
export function groupSignoff(rows, group, subject, kind, path) {
  if (!group.review?.reference || group.basis !== "measured") return;
  const related = rows.filter(
    ({ fields }) => plain(fields.Subject) === subject,
  );
  const decisions = rows.filter(
    ({ fields }) => plain(fields.Subject) === group.id,
  );
  const decision = decisions.find(
    ({ fields }) => fields.Check === "whole-group",
  );
  if (!decision || decision.fields.Configuration !== group.id) return;
  if ([...related, ...decisions].some(({ fields }) => fields.Result !== "pass"))
    return;
  for (const check of objectChecks[kind].split(" "))
    if (
      !related.some(
        ({ fields }) =>
          fields.Check === check && fields.Configuration === group.id,
      )
    )
      return;
  return {
    finding: plain(decision.fields.Observed),
    source: path + "#L" + decision.source.line,
  };
}

export async function readSignoffs(root, register, title) {
  const id = "campus-" + register.slug + "-route";
  const path = "docs/evidence/real-world/" + id + ".md";
  const text = await readFile(join(root, path), "utf8").catch(() => "");
  if (!text.includes("whole-group") || !title) return;
  if (checkSheet({ id, title }, text).length) return;
  try {
    const inputs = new Map();
    for (const [, name] of text.matchAll(
      /^Input ((?:core|shared|src|server|docs\/(?:campus-register|evidence))\/[\w/-]+\.(?:js|md|json)) /gm,
    ))
      inputs.set(name, await readFile(join(root, name), "utf8"));
    if (inputProblems(id, text, register, (name) => inputs.get(name)).length)
      return;
  } catch {
    return;
  }
  const rows = readTable(text.split(/\r?\n/), path, header, []);
  return (group, subject, kind) =>
    groupSignoff(rows, group, subject, kind, path);
}
