import { WORLD } from "../core/world.js";
import { sharedSections } from "./check-register.mjs";
import {
  checkSheet,
  inputProblems,
  programmeFloors,
  objectChecks,
} from "../server/real-world.js";
export { checkSheet, inputProblems, header } from "../server/real-world.js";
const groups = ["review", "phase-3", "phase-4", "phase-5"];
export const physicalTasks = new Set([
  "guided-learning",
  "learning-board",
  "shared-factory-and-classes",
  "site-layout",
  "storeys-follow-work",
  "building-dimensions",
  "campus-process-links",
  "physical-feedback",
  "first-visit",
  "reception-and-security",
  "figure-and-id-card",
  "shared-car",
  "product-trace-navigation",
]);
export function campusSubjects(campus, shared, world) {
  const installed = programmeFloors(campus, world);
  const site = world.campuses.find((site) => site.slug === campus.slug);
  const buildings = installed.length
    ? [...new Set(installed.map(({ division }) => division))]
    : site?.buildings;
  const floors = installed.length
    ? installed
    : site?.floors.map((id) => world.floors[id - 1]);
  if (!buildings?.length || !floors?.length)
    throw Error(`Register ${campus.slug} has no floors for comparison`);
  const subjects = [
    "layout:placement",
    "layout:spacing",
    "visitor journey:sequence",
  ];
  function requireChecks(subject, checks) {
    for (const check of checks.split(" ")) subjects.push(subject + ":" + check);
  }
  for (const id of buildings)
    requireChecks(world.buildings[id - 1].code, "size form placement");
  for (const floor of floors) requireChecks(floor.code, "layout guard");
  const sections =
    campus.siteStandard === false
      ? campus.sections
      : [...campus.sections, ...shared];
  for (const section of sections) {
    requireChecks(section.id, "process staffing placement");
    for (const kind of ["machines", "equipment", "people", "records"])
      for (const entry of section[kind] ?? []) {
        const name = entry.name ?? entry.role ?? entry;
        const key = section.id + "/" + kind + "/" + name;
        requireChecks(
          key + (entry.count ? " x " + entry.count : ""),
          objectChecks[kind],
        );
        if (entry.basis === "design")
          throw Error(key + " still has a design count");
      }
  }
  return subjects;
}

export function reviewProblems(milestones, campuses, sheets) {
  const problems = [];
  const required = new Map();
  for (const milestone of milestones) {
    const covered = groups.includes(milestone.id);
    for (const task of milestone.tasks) {
      if (covered || physicalTasks.has(task.id) || sheets.has(task.id))
        required.set(task.id, task);
      if (covered && milestone.status === "built" && task.status !== "built")
        problems.push(milestone.id + " closed before " + task.id);
    }
  }
  const routes = new Map();
  for (const campus of campuses) {
    const route = "campus-" + campus.slug + "-route";
    routes.set(route, campus);
    if (!required.has(route))
      problems.push(campus.slug + " has no route review");
    if (
      required.get(route)?.status !== "built" &&
      required.get("all-campus-visitor-route")?.status === "built"
    )
      problems.push("All-campus review closed before " + route);
  }
  for (const id of sheets.keys())
    if (!required.has(id)) problems.push(id + " has no roadmap task");
  for (const task of required.values()) {
    if (sheets.has(task.id)) {
      const campus = routes.get(task.id);
      const subjects =
        campus && task.status === "built"
          ? campusSubjects(campus, sharedSections(), WORLD)
          : [];
      const source = sheets.get(task.id);
      problems.push(...checkSheet(task, source, subjects));
      if (task.status === "built")
        problems.push(...inputProblems(task.id, source, campus));
    } else if (task.status === "built")
      problems.push(task.id + " lacks evidence");
  }
  return problems;
}
