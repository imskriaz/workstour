import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { CAMPUS_PLANS } from "../core/campus-plans.js";
import { TEMPLATE_NAMES } from "../core/floor-templates.js";
import { WORLD } from "../core/world.js";
import { inventoryDescription } from "../core/inventory-writing.js";
import { FLOORS, PUBLIC_CAMPUSES, divisionOf } from "../shared/campus.js";
import { readSignoffs } from "./status-acceptance.js";
import {
  contextualReviewForInventoryGroup,
  readObjectReviews,
  reviewForInventoryGroup,
  statusSlug as slug,
} from "./status-object-reviews.js";
import { inventoryCategories, readStatusTargets } from "./status-targets.js";
import { variantsForObject } from "./status-object-variants.js";
import { OBJECT_REVIEW_REBASELINE } from "./status-data.js";
import { grounds, outdoorCommons } from "../core/object-library.js";
import { outdoorInventory, networkLength } from "../shared/outdoor-counts.js";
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
      const detail = inventoryDescription(
        title,
        category,
        entry?.does,
        section,
      );
      let id = `${scope}-${category}-${slug(title)}`;
      const earlier = used.get(id);
      if (earlier) {
        // Keep a generated reference review on the first register occurrence.
        // Duplicate records still receive a suffixed entry, while both entries
        // remain visibly covered by the same contextual source.
        if (earlier.review?.level !== "reference") delete earlier.review;
        delete earlier.acceptance;
        delete earlier.target;
        delete earlier.objectCode;
        delete earlier.crewCard;
        delete earlier.crewIndices;
        id += `-${index + 1}`;
      }
      const group = {
        id,
        title,
        category,
        sectionId: section.id,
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
      const candidate =
        reviews?.get(id) ??
        reviewForInventoryGroup(group) ??
        contextualReviewForInventoryGroup(group);
      if (candidate?.title === title) {
        group.review = OBJECT_REVIEW_REBASELINE
          ? { ...candidate.review, state: "reset" }
          : candidate.review;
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
      const variants = variantsForObject(title);
      if (variants.length) group.variants = variants;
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
    for (const section of value.sections) section.register = filename;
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
function workflow({ id, name, register, in: input, out: output }) {
  return { id, name, register, input, output };
}
function floorGroups(
  floor,
  local,
  standard,
  errors,
  { doorPostReviews, signoff, targetFor, workflows },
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
      reviews: doorPostReviews,
    });
  }
  return installed.flatMap(({ id, section, reviews }) => {
    if (section) workflows.push(workflow(section));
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
      workflows: standardSections.map(workflow),
      objects: standardSections.flatMap((section) =>
        groupsFor(section, `commons-${section.id}`, errors, { reviews }),
      ),
    },
    {
      id: grounds.id,
      title: grounds.name,
      workflows: [
        {
          id: grounds.id,
          name: grounds.name,
          register: "outdoor-objects.js",
        },
      ],
      objects: outdoorCommons(outdoorInventory(), networkLength()),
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
        !ambiguous &&
        (building.code === "D01" ||
          floor.code === "C23F3" ||
          floor.code === "C1F1")
          ? reviews
          : undefined;
      const targetFor =
        local && !ambiguous ? targetsForFloor?.(floor, building) : undefined;
      const workflows = [];
      return {
        id: String(floor.id),
        code: floor.code,
        title: floor.name,
        building: `${building.code} · ${building.short}`,
        setup: floorSetup(floor, building),
        routeTask: `campus-${floor.registerSlug}-route`,
        workflows,
        objects: floorGroups(floor, local, standardMap, errors, {
          workflows,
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
