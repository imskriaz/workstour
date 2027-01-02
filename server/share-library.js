import { SECTOR_CLUSTER } from "../core/visit-clusters.js";
import { WORKBENCHES } from "../core/library-workbenches.js";
import { buildProductIndex } from "./library-products.js";

const listings = new Map([
  [
    "campuses",
    ["Campuses", "Explore the buildings and floors of each campus."],
  ],
  [
    "modules",
    [
      "Modules",
      "Choose a module to find lessons, formulas and assignments.",
      "learn",
    ],
  ],
  [
    "formulas",
    ["Formulas", "Look up equations, units and worked examples.", "learn"],
  ],
  [
    "tools",
    [
      "Toolkit",
      "Use calculators and workbenches to plan production and check results.",
    ],
  ],
  [
    "lessons",
    [
      "Lessons",
      "Follow a lesson from its inputs to its output and practise each step.",
      "learn",
    ],
  ],
  [
    "processes",
    ["Processes", "Trace the work from one floor to the next.", "learn"],
  ],
  [
    "commons",
    [
      "Common facilities",
      "Find the facilities and equipment shared across campuses.",
    ],
  ],
  [
    "objects",
    [
      "Objects",
      "Browse machines, equipment, roles and records by floor.",
      "machine",
    ],
  ],
  [
    "products",
    ["Products", "Compare product models and see where each is used."],
  ],
  [
    "docs",
    [
      "Documents",
      "Search the Library’s manuals, guides and reference documents.",
    ],
  ],
]);

const count = (n, noun) => `${n} ${noun}${n === 1 ? "" : "s"}`;
const campusText = (c) =>
  `Explore ${count(c.buildingCount ?? c.buildings?.length, "building")} and ${count(c.floorCount ?? c.floors?.length, "floor")} at ${c.title ?? c.name}.`;

function details(kind, item, data) {
  if (data.description || data.summary) return data.description || data.summary;
  switch (kind) {
    case "campus":
    case "cluster":
      return campusText(item);
    case "building":
      return `Explore ${count(item.floors.length, "floor")} in ${item.name} at ${item.clusterTitle}.`;
    case "floor": {
      const machines =
        item.stats?.byCategory?.machine ??
        item.objects.filter((o) => o.category === "machine").length;
      return `${item.buildingName} at ${item.clusterTitle} has ${count(machines, "machine")} on floor ${item.code}.`;
    }
    case "object":
      return (
        data.detail ||
        (item.floorTitle
          ? `Find ${data.title} in ${data.section} on ${item.floorCode}, ${item.floorTitle}.`
          : `Find ${data.title} in ${data.section || item.common?.title} at ${item.clusterTitle}.`)
      );
    case "process":
      return `Follow ${data.title} from ${data.fromFloor?.title ?? data.fromTitle ?? data.from} to ${data.toFloor?.title ?? data.toTitle ?? data.to}.`;
    case "lesson":
      return (
        data.lesson || `Follow the work from ${data.inputs} to ${data.outputs}.`
      );
    case "curriculum":
      return (
        data.assignment ||
        `Study ${count(data.lessonIds.length, "lesson")} in ${data.title}.`
      );
    case "formula":
      return data.expression;
    case "tool":
      return data.desc;
    case "product":
      return (
        data.note ||
        `Compare ${data.name} with other models for ${data.subjectTitle}.`
      );
  }
}

export async function libraryShare(path, options) {
  if (options.libraryEnabled?.() === false) return;
  const parts = path.slice(1).split("/");
  if (parts[0] === "library") parts.shift();
  let [kind, ...rest] = parts;
  const id = rest.join("/");
  if (kind === "module") kind = "curriculum";
  if (kind === "toolkit") kind = "tools";
  if (!id) {
    if (kind === "curriculum") kind = "modules";
    if (kind === "product") kind = "products";
    const list = listings.get(kind);
    if (!list) return;
    const [title, description, image = "library"] = list;
    return { title, description, image };
  }
  if (kind === "doc" || kind === "docs") {
    const doc = await options.getDocument?.(id);
    if (!doc) return;
    const intro = doc.lines.find((line) => /^[\p{L}\p{N}]/u.test(line.trim()));
    return {
      title: doc.title,
      description:
        intro || `Read ${doc.title} in the ${doc.folder} collection.`,
      image: "library",
    };
  }
  if (kind === "tool") {
    const tool = WORKBENCHES.find((w) => w.id === id);
    if (tool)
      return { title: tool.title, description: tool.desc, image: "library" };
    return;
  }

  const lib = await options.getLibrary?.();
  if (!lib) return;
  let item,
    image = "library";
  switch (kind) {
    case "cluster":
    case "campus":
      item =
        kind === "cluster" && id === SECTOR_CLUSTER.slug
          ? SECTOR_CLUSTER
          : lib.clusterBySlug.get(id);
      break;
    case "building":
      item =
        lib.buildingByCode.get(id) ??
        [...lib.buildingByCode.values()].find((b) => b.code === id);
      break;
    case "floor":
      item = lib.floorByCode.get(id);
      break;
    case "object":
      item = lib.objectById.get(id);
      image = "machine";
      break;
    case "process":
      item = lib.processById.get(id);
      image = "learn";
      break;
    case "lesson":
      item = lib.academyById.get(id);
      image = "learn";
      break;
    case "curriculum":
      item = lib.curriculumById.get(id);
      image = "learn";
      break;
    case "formula":
      item = lib.formulaById.get(id);
      image = "learn";
      break;
    case "product":
      // The API's product index is already memoized by library in a WeakMap.
      item = buildProductIndex(lib).get(id)?.product;
      break;
  }
  if (!item) return;
  const data = item.object ?? item;
  return {
    title: data.title || data.name,
    description: details(kind, item, data),
    image,
  };
}
