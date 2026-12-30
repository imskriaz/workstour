import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { CAMPUS_PLANS } from "../core/campus-plans.js";
import { TEMPLATE_NAMES } from "../core/floor-templates.js";
import { WORLD } from "../core/world.js";
import { FLOORS, PUBLIC_CAMPUSES, divisionOf } from "../shared/campus.js";
import { readSignoffs } from "./status-acceptance.js";
import { inventoryCategories, readStatusTargets } from "./status-targets.js";
const VISITOR_ROUTE = "docs/evidence/real-world/campus-visitor-centre-route.md";
const OFFICE_POST = "docs/evidence/office-guard-post.md";
const SEATED_REVIEW = "D01 guard chair, 21 December 2026";
const WRITING_REVIEW = "Writing at E115, 21 December 2026";
const PASS_REVIEW = "D01 pass review, 21 December 2026";
const OBJECT_REVIEWS = new Map([
  [
    "C23F3-chemistry-lab-machine-ultra-pure-water-purification-unit",
    {
      title: "Ultra-pure water purification unit",
      source: "docs/evidence/d03-room-access.md",
      heading: "Software checks, 22 December 2026",
      software:
        "The C23F3 chemistry-lab route selected the west purifier installation C23F3E175 on desktop and adaptive touch, showed its object label and dismissed it without changing the room access state.",
      comparison:
        "Confirm the installed purifier model, water-treatment capacity, service clearance, utilities and placement against a measured chemistry-lab schedule.",
    },
  ],
  [
    "C23F1-floor-security-equipment-guard-desk-and-wooden-chair-at-the-floor-entrance",
    {
      title: "Guard desk and wooden chair at the floor entrance",
      source: VISITOR_ROUTE,
      heading: SEATED_REVIEW,
      software:
        "Touch checks covered the wooden chair, guard movement and register. Contact shadows and lettering need review.",
      comparison:
        "Measure the installed chair and desk. Compare the backrest, seat height, writing reach and clear passage with the guard’s workstation.",
    },
  ],
  [
    "C23F1-floor-security-equipment-floor-entry-register",
    {
      title: "Floor entry register",
      source: VISITOR_ROUTE,
      heading: WRITING_REVIEW,
      software:
        "On desktop and phone, selecting the pen opened E115. The guard made separate practice marks after entry and exit, then returned the pen to its holder.",
      comparison:
        "Compare the installed book and its placement, pen and writing grip with observed guard work.",
    },
  ],
  [
    "C23F1-floor-security-machine-two-way-radio-handset",
    {
      title: "Two-way radio handset",
      source: OFFICE_POST,
      heading: "D01 training call, 20 December 2026",
      software:
        "Desktop and phone audits exercised E116 pickup, the push-to-talk simulation, a simulated reply and return.",
      comparison:
        "Confirm the installed model, antenna, mounting and local call procedure with actual security staff.",
    },
  ],
  [
    "C23F1-floor-security-role-floor-security-guard",
    {
      title: "Floor security guard",
      source: VISITOR_ROUTE,
      heading: WRITING_REVIEW,
      software:
        "Desktop and phone routes checked interception, acknowledgement of the practice presentation and seated writing. A scan alone left the register blank.",
      comparison:
        "Confirm the installed post, staffing, actual pass checks and the guard’s handling of records.",
    },
  ],
  [
    "C23F1-floor-security-machine-door-access-card-reader",
    {
      title: "Door access card reader",
      source: VISITOR_ROUTE,
      heading: PASS_REVIEW,
      software:
        "An off-centre click and a direct tap exercised the simulated floor grant and refusal. A drag release left the reader idle.",
      comparison:
        "Confirm the installed reader and the site's actual credential and access procedures.",
    },
  ],
  [
    "C23F1-floor-security-record-floor-entry-and-exit-log",
    {
      title: "Floor entry and exit log",
      source: VISITOR_ROUTE,
      heading: PASS_REVIEW,
      software:
        "Keyboard crossings on both browser routes opened and closed the same automatic practice row. A scan alone left the log unchanged.",
      comparison:
        "Observe the site's entry and departure records and how staff confirm the visitor, purpose and badge.",
    },
  ],
]);
const slug = (value) =>
  String(value)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "entry";
async function readObjectReviews(root) {
  const paths = [
    ...new Set(Array.from(OBJECT_REVIEWS.values(), (r) => r.source)),
  ];
  const headings = new Map(
    await Promise.all(
      paths.map(async (path) => {
        const text = await readFile(join(root, path), "utf8").catch(() => "");
        return [
          path,
          new Set(
            Array.from(text.matchAll(/^#{2,3} ([^\r\n]+)$/gm), ([, name]) =>
              name.trim(),
            ),
          ),
        ];
      }),
    ),
  );
  const reviews = new Map();
  for (const [
    id,
    { title, source, heading, software, comparison },
  ] of OBJECT_REVIEWS)
    if (headings.get(source).has(heading))
      reviews.set(id, {
        title,
        review: {
          software,
          comparison,
          evidence: `${source}#${slug(heading)}`,
        },
      });
  return reviews;
}

function groupsFor(
  section,
  scope,
  errors,
  { reviews, signoff, targetFor } = {},
) {
  const groups = [],
    used = new Map();
  for (const [field, category] of inventoryCategories)
    for (const [index, entry] of (section?.[field] ?? []).entries()) {
      const title =
        typeof entry === "string" ? entry : (entry?.name ?? entry?.role);
      const count = entry?.count === undefined ? 1 : entry.count;
      if (
        typeof title !== "string" ||
        !title.trim() ||
        !Number.isSafeInteger(count) ||
        count < 1
      ) {
        errors.push(
          `${scope}/${field} has an invalid entry at position ${index + 1}.`,
        );
        continue;
      }
      const basis =
        typeof entry === "object" && typeof entry.basis === "string"
          ? entry.basis
          : "register";
      const detail =
        typeof entry === "object" && typeof entry.does === "string"
          ? entry.does
          : category === "record"
            ? "Record required by the campus register."
            : "Registered entry requiring a completion check.";
      let id = `${scope}-${category}-${slug(title)}`;
      const earlier = used.get(id);
      if (earlier) {
        delete earlier.review;
        delete earlier.acceptance;
        delete earlier.target;
        delete earlier.objectCode;
        id += `-${index + 1}`;
      }
      const group = {
        id,
        title,
        category,
        section: section?.name ?? "Unnamed register section",
        count,
        basis,
        detail,
      };
      const target = targetFor?.(section, category, title, count);
      if (target && !earlier) {
        if (typeof target === "string") group.target = target;
        else Object.assign(group, target);
      }
      const candidate = reviews?.get(id);
      if (candidate?.title === title) {
        group.review = candidate.review;
        const subject =
          section.id +
          "/" +
          field +
          "/" +
          title +
          (entry.count ? " x " + count : "");
        const acceptance = signoff?.(group, subject, field);
        if (acceptance) group.acceptance = acceptance;
      }
      used.set(id, group);
      groups.push(group);
    }
  return groups;
}
function floorSetup(floor, building) {
  if (floor.fitOut) return "Dedicated fit-out";
  if (floor.line || building.line) return "Line layout";
  if (floor.sectionId === "raw-jute-grading") return "Jute grading lesson";
  return `Teaching template ${floor.template} · ${TEMPLATE_NAMES[floor.template - 1]}`;
}

async function readRegister(root, filename, errors) {
  const path = join(root, "docs", "campus-register", filename);
  const source = "docs/campus-register/" + filename;
  try {
    const text = await readFile(path, "utf8");
    let value;
    try {
      value = JSON.parse(text);
    } catch {
      errors.push(`${source} is not valid JSON.`);
      return null;
    }
    if (!Array.isArray(value?.sections) || !value.sections.length) {
      errors.push(`${source} has no sections.`);
      return null;
    }
    value.sections = value.sections.filter((section) => {
      if (
        typeof section?.id === "string" &&
        section.id.trim() &&
        typeof section.name === "string" &&
        section.name.trim() &&
        inventoryCategories.every(
          ([field]) =>
            section[field] === undefined || Array.isArray(section[field]),
        )
      )
        return true;
      errors.push(`${source} has a malformed section.`);
      return false;
    });
    return value;
  } catch (error) {
    errors.push(
      `${source}${error.code === "ENOENT" ? " is missing." : " could not be read."}`,
    );
    return null;
  }
}
function sectionMap(register) {
  return new Map(
    (register?.sections ?? []).map((section) => [section.id, section]),
  );
}
function floorGroups(
  floor,
  local,
  standard,
  errors,
  { doorPostReviews, signoff, targetFor },
) {
  const installed = [...(floor.sections ?? [])].map(({ id }) => ({
    id,
    section: local?.get(id),
    reviews: doorPostReviews,
  }));
  if (floor.doorPost) {
    const { id } = floor.doorPost;
    const post = local?.get(id);
    installed.push({
      id,
      section: post?.perFloor ? post : undefined,
      reviews: doorPostReviews,
    });
  } else if (standard.has("floor-security")) {
    installed.push({
      id: "floor-security",
      section: standard.get("floor-security"),
    });
  }
  return installed.flatMap(({ id, section, reviews }) => {
    if (local && !section)
      errors.push(`${floor.registerSlug}/${id} is missing from its register.`);
    return section
      ? groupsFor(section, `${floor.code}-${id}`, errors, {
          reviews,
          signoff,
          targetFor,
        })
      : [];
  });
}
export async function statusInventory(root, milestones = []) {
  const titles = new Map(
    milestones.flatMap((m) => m.tasks.map((t) => [t.id, t.title])),
  );
  const signoffs = new Map();
  const errors = [];
  const [standard, reviews, targetsForFloor] = await Promise.all([
    readRegister(root, "site-standard.json", errors),
    readObjectReviews(root),
    readStatusTargets(),
  ]);
  const standardSections = standard?.sections ?? [];
  const standardMap = sectionMap(standard);
  const commons = [
    {
      id: "commons",
      title: "Commons",
      objects: standardSections.flatMap((section) =>
        groupsFor(section, `commons-${section.id}`, errors),
      ),
    },
  ];
  const registers = new Map(),
    ambiguousRegisters = new Set();
  for (const { campus, slug } of CAMPUS_PLANS) {
    const filename = `${String(campus).padStart(2, "0")}-${slug}.json`;
    const register = await readRegister(root, filename, errors);
    if (!register) continue;
    if (register.campus !== campus || register.slug !== slug) {
      errors.push(`${filename} differs from its installed programme.`);
      continue;
    }
    const sections = sectionMap(register);
    if (sections.size !== register.sections.length) {
      errors.push(`${filename} has duplicate section IDs.`);
      ambiguousRegisters.add(slug);
    }
    for (const [id, section] of sections)
      if (!section.perFloor && !WORLD.floorAtSection(`${slug}/${id}`))
        errors.push(`${slug}/${id} has no installed floor.`);
    registers.set(slug, sections);
    if (slug === "visitor-centre")
      signoffs.set(
        slug,
        await readSignoffs(
          root,
          register,
          titles.get("campus-" + slug + "-route"),
        ),
      );
  }
  const campuses = [];
  for (const campus of PUBLIC_CAMPUSES) {
    const floors = campus.floors.map((id) => {
      const floor = FLOORS[id - 1],
        building = divisionOf(id),
        local = registers.get(floor.registerSlug),
        ambiguous = ambiguousRegisters.has(floor.registerSlug);
      const doorPostReviews =
        !ambiguous && (building.code === "D01" || floor.code === "C23F3")
          ? reviews
          : undefined;
      const targetFor =
        local && !ambiguous ? targetsForFloor?.(floor, building) : undefined;
      return {
        id: String(floor.id),
        code: floor.code,
        title: floor.name,
        building: `${building.code} · ${building.short}`,
        setup: floorSetup(floor, building),
        routeTask: `campus-${floor.registerSlug}-route`,
        objects: floorGroups(floor, local, standardMap, errors, {
          doorPostReviews,
          signoff: signoffs.get(floor.registerSlug),
          targetFor,
        }),
      };
    });
    campuses.push({
      id: String(campus.id),
      slug: campus.slug,
      code: `C${campus.id}`,
      title: campus.name,
      buildings: campus.buildings.length,
      floors,
    });
  }
  const inventory = { commons, campuses };
  const revision = createHash("sha256")
    .update(JSON.stringify(inventory))
    .digest("hex")
    .slice(0, 16);
  return { inventory, errors, revision };
}
