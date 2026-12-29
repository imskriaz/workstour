// The campus register: for every planned campus, every section in process
// order, and in each section every machine, piece of handling equipment,
// role and record. This checks inventory rules. Factory acceptance needs evidence.
//
// Usage: node tools/check-register.mjs [file ...]   (no files: the whole register)
// A register file is docs/campus-register/<nn>-<slug>.json; site-standard.json
// holds the sections every factory campus shares.
import { readdirSync, readFileSync } from "node:fs";
import { basename, join, resolve } from "node:path";

export const REGISTER = resolve("docs/campus-register");
export const SITE_STANDARD = "site-standard.json";

export const SECTION_KINDS = [
  "gate",
  "receiving",
  "store",
  "inspection",
  "preparation",
  "production",
  "finishing",
  "quality",
  "laboratory",
  "sample",
  "design",
  "planning",
  "maintenance",
  "utilities",
  "effluent",
  "despatch",
  "office",
  "welfare",
  "safety",
  "transport",
  "teaching",
];
export const ROLE_LEVELS = [
  "manager",
  "officer",
  "supervisor",
  "operator",
  "helper",
  "quality",
  "technician",
  "store",
  "security",
  "admin",
  "medical",
  "cleaner",
  "driver",
];

// Sections where work is done on machines, so a machine must be listed.
const NEEDS_MACHINE = new Set([
  "inspection",
  "preparation",
  "production",
  "finishing",
  "laboratory",
  "sample",
  "maintenance",
  "utilities",
  "effluent",
]);
// Sections that run a process, so someone operates and someone supervises.
const NEEDS_LINE_CREW = new Set(["preparation", "production", "finishing"]);
// What a whole factory campus must have, its own sections and the shared ones together.
const FACTORY_KINDS = [
  "gate",
  "receiving",
  "store",
  "inspection",
  "production",
  "quality",
  "maintenance",
  "utilities",
  "despatch",
  "office",
  "welfare",
  "safety",
];
const FACTORY_LEVELS = [
  "manager",
  "supervisor",
  "operator",
  "helper",
  "quality",
  "technician",
  "store",
  "security",
  "admin",
  "medical",
  "cleaner",
];
// Things a campus must have because of what it handles. Each entry: a
// pattern that some machine or equipment name must match, and why.
const BY_MATERIAL = {
  fibre: [[/bale|weigh/i, "a way to weigh or handle bales"]],
  yarn: [
    [/count|wrap reel|balance/i, "a yarn count test"],
    [/strength|tensile|lea/i, "a yarn strength test"],
  ],
  fabric: [
    [
      /fabric inspection machine|inspection frame/i,
      "a fabric inspection machine",
    ],
    [
      /gsm|weight per|fabric weight/i,
      "a fabric weight (GSM) cutter and balance",
    ],
  ],
  garments: [
    [
      /fabric inspection machine|inspection frame/i,
      "a fabric inspection machine in the fabric store",
    ],
    [/needle detector|metal detector/i, "a needle or metal detector"],
    [
      /broken.needle|needle (box|cabinet|store)/i,
      "a broken-needle control point",
    ],
    [/light box|shade/i, "a light box for shade checking"],
  ],
  chemicals: [
    [/eye.?wash/i, "an eye-wash station"],
    [/spill|bund/i, "spill containment for chemicals"],
  ],
};

const staffed = (section, role) =>
  (section.people ?? []).some((p) => role.test(p.role ?? ""));
const fitted = (section, thing) =>
  [...(section.machines ?? []), ...(section.equipment ?? [])].some((m) =>
    thing.test(m.name ?? ""),
  );
// What stands at every gate and on every floor.
const GATE_AND_FLOOR = [
  [
    (s) =>
      s.kind === "gate" &&
      /reception/i.test(s.name ?? "") &&
      staffed(s, /reception/i),
    "reception at the gate, with a receptionist",
  ],
  [
    (s) =>
      s.kind === "gate" &&
      /security gate/i.test(s.name ?? "") &&
      staffed(s, /security guard/i) &&
      fitted(s, /barrier|turnstile/i),
    "security gate with a guard and a barrier or turnstile",
  ],
  [
    (s) => s.perFloor === true && staffed(s, /security guard/i),
    "security guard on every floor (a section marked perFloor)",
  ],
];

const text = (v) => typeof v === "string" && v.trim().length > 0;
const count = (v) => Number.isInteger(v) && v > 0;

// Problems with one section, as sentences.
function checkSection(section, where) {
  const out = [],
    at = `${where} / ${section.name ?? section.id}`;
  if (!/^[a-z][a-z0-9-]*$/.test(section.id ?? ""))
    out.push(`${at}: needs an id in lower-case words joined by hyphens`);
  if (!text(section.name)) out.push(`${at}: needs a name`);
  if (!SECTION_KINDS.includes(section.kind))
    out.push(`${at}: kind must be one of ${SECTION_KINDS.join(", ")}`);
  if (!text(section.in) || !text(section.out))
    out.push(`${at}: say what comes in and what goes out`);
  const machines = section.machines ?? [],
    equipment = section.equipment ?? [],
    people = section.people ?? [],
    records = section.records ?? [];
  for (const m of machines) {
    if (!text(m.name) || !count(m.count) || !text(m.does))
      out.push(
        `${at}: machine "${m.name}" needs a name, a count and what it does`,
      );
    if (!["sourced", "design"].includes(m.basis))
      out.push(
        `${at}: machine "${m.name}" must say whether its count is sourced or a design value`,
      );
    if (m.basis === "sourced" && !text(m.source))
      out.push(
        `${at}: machine "${m.name}" is marked sourced but names no source`,
      );
  }
  for (const e of equipment)
    if (!text(e.name) || !count(e.count))
      out.push(`${at}: equipment "${e.name}" needs a name and a count`);
  for (const p of people) {
    if (!text(p.role) || !count(p.count) || !text(p.does))
      out.push(
        `${at}: role "${p.role}" needs a name, a headcount and what the person does`,
      );
    if (!ROLE_LEVELS.includes(p.level))
      out.push(
        `${at}: role "${p.role}" level must be one of ${ROLE_LEVELS.join(", ")}`,
      );
  }
  const names = [...machines, ...equipment].map((m) => m.name);
  for (const name of new Set(names))
    if (names.filter((n) => n === name).length > 1)
      out.push(`${at}: "${name}" is listed twice`);
  if (NEEDS_MACHINE.has(section.kind) && !machines.length)
    out.push(`${at}: a ${section.kind} section with no machine`);
  if (!machines.length && !equipment.length)
    out.push(`${at}: nothing in it — list its machines or equipment`);
  if (!people.length) out.push(`${at}: nobody works here — list its roles`);
  if (!records.length || !records.every(text))
    out.push(`${at}: no record is kept — list what is written or logged here`);
  else if (new Set(records).size !== records.length)
    out.push(`${at}: a record is listed twice in the same section`);
  if (NEEDS_LINE_CREW.has(section.kind))
    for (const level of ["supervisor", "operator"])
      if (!people.some((p) => p.level === level))
        out.push(`${at}: a ${section.kind} section with no ${level}`);
  return out;
}

// Problems with one campus. `shared` is the site standard's sections.
export function checkCampus(campus, shared = []) {
  const where = campus.name ?? campus.slug ?? "campus",
    out = [];
  if (
    !count(campus.campus) ||
    !/^[a-z][a-z0-9-]*$/.test(campus.slug ?? "") ||
    !text(campus.name)
  )
    out.push(`${where}: needs a campus number, a slug and a name`);
  if (!text(campus.size))
    out.push(`${where}: state the size the counts are for`);
  if (!Array.isArray(campus.handles))
    out.push(
      `${where}: "handles" must list what it handles (${Object.keys(BY_MATERIAL).join(", ")})`,
    );
  const own = campus.sections ?? [];
  if (!own.length) out.push(`${where}: has no sections`);
  for (const section of own) out.push(...checkSection(section, where));
  const ids = own.map((s) => s.id);
  for (const id of new Set(ids))
    if (ids.filter((v) => v === id).length > 1)
      out.push(`${where}: section id "${id}" is used twice`);

  // A factory campus also has the shared sections; an office or a depot says why it does not.
  const factory = campus.siteStandard !== false;
  if (!factory && !text(campus.siteStandardReason))
    out.push(
      `${where}: says it does not follow the site standard but gives no reason`,
    );
  const all = factory ? [...own, ...shared] : own;
  if (factory) {
    for (const kind of FACTORY_KINDS)
      if (!all.some((s) => s.kind === kind))
        out.push(`${where}: has no ${kind} section`);
    const levels = new Set(
      all.flatMap((s) => (s.people ?? []).map((p) => p.level)),
    );
    for (const level of FACTORY_LEVELS)
      if (!levels.has(level))
        out.push(`${where}: nobody at the ${level} level`);
  }
  // The owner's rule for every campus with a gate: a reception and a
  // security gate at the gate, and a security guard on every floor.
  if (campus.openSite === true) {
    if (!text(campus.openSiteReason))
      out.push(`${where}: says it has no gate but gives no reason`);
  } else
    for (const [has, what] of GATE_AND_FLOOR)
      if (!all.some(has)) out.push(`${where}: has no ${what}`);
  const things = all.flatMap((s) =>
    [...(s.machines ?? []), ...(s.equipment ?? [])].map((m) => m.name ?? ""),
  );
  for (const material of campus.handles ?? []) {
    if (!BY_MATERIAL[material]) {
      out.push(`${where}: handles unknown material "${material}"`);
      continue;
    }
    for (const [pattern, what] of BY_MATERIAL[material])
      if (!things.some((name) => pattern.test(name)))
        out.push(
          `${where}: handles ${material} but has no ${what.replace(/^an? /, "")}`,
        );
  }
  if (
    (campus.handles ?? []).includes("chemicals") &&
    !all.some((s) => s.kind === "effluent")
  )
    out.push(`${where}: handles chemicals but has no effluent section`);
  return out;
}

export const readRegister = (file) => JSON.parse(readFileSync(file, "utf8"));
export function registerFiles() {
  return readdirSync(REGISTER)
    .filter((name) => name.endsWith(".json") && name !== SITE_STANDARD)
    .sort()
    .map((name) => join(REGISTER, name));
}
export const sharedSections = () =>
  readRegister(join(REGISTER, SITE_STANDARD)).sections;

// Totals of one campus, for a report line.
export function totals(campus, shared = []) {
  const sections =
    campus.siteStandard === false
      ? campus.sections
      : [...campus.sections, ...shared];
  const sum = (key) =>
    sections.reduce(
      (n, s) => n + (s[key] ?? []).reduce((m, v) => m + (v.count ?? 1), 0),
      0,
    );
  return {
    sections: sections.length,
    machineKinds: sections.reduce((n, s) => n + (s.machines ?? []).length, 0),
    machines: sum("machines"),
    roles: sections.reduce((n, s) => n + (s.people ?? []).length, 0),
    people: sum("people"),
    records: sections.reduce((n, s) => n + (s.records ?? []).length, 0),
  };
}

if (process.argv[1] && basename(process.argv[1]) === "check-register.mjs") {
  const files = process.argv.slice(2).length
    ? process.argv.slice(2).map((f) => resolve(f))
    : registerFiles();
  let shared = [];
  try {
    shared = sharedSections();
  } catch {
    console.log(
      "No site-standard.json yet: factory campuses are checked without the shared sections.",
    );
  }
  let problems = 0;
  for (const file of files) {
    const campus = readRegister(file),
      found =
        basename(file) === SITE_STANDARD
          ? campus.sections.flatMap((s) => checkSection(s, "Site standard"))
          : checkCampus(campus, shared);
    problems += found.length;
    if (found.length)
      console.log(
        `${basename(file)}: ${found.length} problems\n  ` + found.join("\n  "),
      );
    else if (basename(file) !== SITE_STANDARD) {
      const t = totals(campus, shared);
      console.log(
        `${basename(file)}: structure valid — ${t.sections} sections, ${t.machineKinds} kinds of machine (${t.machines} listed), ${t.roles} roles (${t.people} people), ${t.records} records`,
      );
    } else console.log(`${basename(file)}: structure valid`);
  }
  process.exitCode = problems ? 1 : 0;
}
