import { readFileSync } from "node:fs";
import { Group } from "three";
import { CAMPUS_PLANS } from "../core/campus-plans.js";
import { objectCode } from "../core/codes.js";
import { WORLD, STOREY_HEIGHT } from "../core/world.js";
import { VISITOR_GUIDE } from "../core/visitor-centre-pass.js";
import { TEMPLATE_NAMES } from "../core/floor-templates.js";
import { lineHallOf } from "../core/line-layout.js";
import { siteOf } from "../shared/site.js";
import { floorDetail } from "../server/floors.js";
import {
  registerDoorPost,
  registerSections,
} from "../server/register-sections.js";
import { createInterior } from "../src/machines.js";
import { lineHall } from "../src/line-hall.js";
import { createFloorPeople } from "../src/floor-people.js";
import { floorRoom, handlingBay } from "../shared/workspaces.js";
import { disposeGroup, paint } from "../src/render-kit.js";

const read = (name) =>
  JSON.parse(
    readFileSync(
      new URL(`../docs/campus-register/${name}.json`, import.meta.url),
    ),
  );
const size = (items) => items.reduce((sum, entry) => sum + entry.count, 0);
const names = (items, key) => items.map((item) => item[key]);
const units = (items, key) =>
  items.flatMap((item) => Array(item.count).fill(item[key]));
const normalize = (name) =>
  String(name ?? "")
    .normalize("NFKC")
    .toLowerCase()
    .trim();
const noop = () => {};

// Give the scene builders a 2D canvas for texture creation. This runs the
// mesh, placement, target and crew constructors without a GPU or animation.
const context = new Proxy(
  {
    createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
    createLinearGradient: () => ({ addColorStop: noop }),
    createRadialGradient: () => ({ addColorStop: noop }),
    measureText: (text) => ({ width: String(text).length * 10 }),
  },
  { get: (object, key) => object[key] ?? noop },
);
const documentStub = { createElement: () => ({ getContext: () => context }) };
globalThis.document = documentStub;
for (const surface of ["enamel", "metal", "textile", "raw-fibre", "yarn"])
  paint(surface);
delete globalThis.document;

function compare(expected, actual) {
  const remainder = [...actual];
  const matched = [],
    missing = [];
  for (const name of expected) {
    const at = remainder.findIndex(
      (item) => normalize(item) === normalize(name),
    );
    if (at === -1) missing.push(name);
    else {
      matched.push(name);
      remainder.splice(at, 1);
    }
  }
  return { matched, missing, other: remainder };
}

const frequencies = (list) =>
  Object.entries(
    list.reduce((count, name) => {
      count[name] = (count[name] ?? 0) + 1;
      return count;
    }, Object.create(null)),
  ).map(([name, count]) => ({ name, count }));

function floorInventory(floor, building, detail, mode, sections, inner) {
  if (mode === "line") {
    const root = new Group();
    const targets = [];
    lineHall(root, building, { addbox: noop, targets, floor });
    const picks = new Set(targets.map((target) => target.userData.prompt));
    const groups = lineHallOf(building, floor).groups;
    const placed = groups.map((group) => ({
      ...group,
      section: group.section ?? sections[0].id,
      picked: group.items.filter(({ n }) =>
        picks.has(
          `${objectCode(floor.code, n)} · Read about the ${group.name.toLowerCase()}`,
        ),
      ).length,
    }));
    disposeGroup(root);
    return { lineGroups: placed, titles: [] };
  }
  const titles = names(
    inner.stations.map(({ spec }) => spec),
    "title",
  );
  if (mode === "jute-grading") {
    // The renderer builds a grading bench and three hooks at each meter.
    for (const station of inner.stations) {
      if (station.spec.key === "jute-moisture")
        titles.push("Grading table", "Bale hook", "Bale hook", "Bale hook");
    }
  }
  if (mode === "template") {
    const bay = handlingBay(detail);
    if (bay)
      titles.push(...Array(bay.positions.length).fill(`${bay.type} trolley`));
  }
  return { titles, lineGroups: [] };
}

function setupFor(section, inventory, crew, recordTargets, mode) {
  const { machines = [], equipment = [], people, records } = section;
  const registeredMachines = units(machines, "name");
  const handling = units(equipment, "name");
  const positions = crew.filter(
    (c) => (c.section ?? section.id) === section.id,
  );
  const ofSection = inventory.lineGroups.filter(
    (g) => g.section === section.id,
  );
  const objects = (isEquipment) =>
    ofSection
      .filter((g) => Boolean(g.equipment) === isEquipment)
      .flatMap((g) => Array(g.picked).fill(g.name));
  const remaining =
    mode === "line" ? [] : compare(registeredMachines, inventory.titles).other;
  const installedRecords = recordTargets
    .filter((label) => label.startsWith("Read "))
    .map((label) => label.slice(5));
  if (recordTargets.includes("Read or file the moisture entry"))
    installedRecords.push("Moisture test entry");
  return {
    id: section.id,
    name: section.name,
    machines: compare(
      registeredMachines,
      mode === "line" ? objects(false) : inventory.titles,
    ),
    handling: compare(handling, mode === "line" ? objects(true) : remaining),
    people: compare(units(people, "role"), names(positions, "role")),
    records: compare(records, installedRecords),
    ...(mode === "line"
      ? {
          machineFootprints: frequencies(
            ofSection
              .filter((g) => !g.equipment && g.basis !== "maker")
              .map((g) => g.name),
          ),
        }
      : {}),
  };
}

async function floorSetup(floor, building) {
  const detail = floorDetail(floor.id);
  const sections = registerSections(floor);
  const mode = floor.fitOut ? "fit-out" : (detail.programme ?? "template");
  let inner, crewScene;
  try {
    globalThis.document = documentStub;
    inner = await createInterior(detail, { onSound: noop });
    const inventory = floorInventory(
      floor,
      building,
      detail,
      mode,
      sections,
      inner,
    );
    // Crew positions and contact identity are constructed independently of
    // the asynchronously fetched character meshes.
    delete globalThis.document;
    crewScene = createFloorPeople(
      inner.group,
      detail,
      inner.stations,
      inner.boxes,
    );
    const crew = [];
    inner.group.traverse((object) => {
      const contact = object.userData.contact;
      if (contact)
        crew.push({
          // The assigned guide shows an individual badge name in the scene.
          role:
            contact.job === "crew" &&
            contact.name === VISITOR_GUIDE.name &&
            detail.crew?.[contact.index]?.role === VISITOR_GUIDE.role
              ? VISITOR_GUIDE.role
              : contact.name,
          section: detail.crew?.[contact.index]?.section,
        });
    });
    const post = registerDoorPost(floor);
    const recordTargets = inner.targets
      .map((target) => target.userData.title ?? target.userData.prompt)
      .filter((label) => typeof label === "string");
    return {
      code: floor.code,
      registerSlug: floor.registerSlug,
      level: floor.level,
      template: floor.template,
      name: floor.name,
      mode,
      installed: {
        stations: frequencies(inventory.titles),
        lineObjects: inventory.lineGroups.map(
          ({ name, kind, items, equipment, picked, basis, section }) => ({
            name,
            kind,
            count: items.length,
            equipment: !!equipment,
            picked,
            basis,
            section,
          }),
        ),
        crew: frequencies(names(crew, "role")),
        recordTargets: recordTargets.filter((label) =>
          /log|record|sheet|plan|entry/i.test(label),
        ),
        room: mode === "template" ? floorRoom(floor.template)?.name : undefined,
      },
      sections: sections.map((section) =>
        setupFor(section, inventory, crew, recordTargets, mode),
      ),
      post: post
        ? {
            id: post.id,
            fixtures: floor.doorPost.fixtures?.map((item) => item.name) ?? [],
            register: post,
          }
        : null,
    };
  } finally {
    crewScene?.dispose();
    inner?.dispose();
    delete globalThis.document;
  }
}

const campuses = [];
const shared = read("site-standard").sections;
const registers = new Map(
  CAMPUS_PLANS.map(({ campus, slug }) => {
    const filename = `${String(campus).padStart(2, "0")}-${slug}`;
    return [slug, { filename, register: read(filename) }];
  }),
);
for (const campus of WORLD.campuses) {
  const site = siteOf(campus.slug);
  const buildings = [];
  for (const building of site.buildings) {
    const floors = [];
    for (let id = building.first; id <= building.last; id++) {
      const floor = site.floor(id);
      try {
        floors.push(await floorSetup(floor, building));
      } catch (error) {
        if (process.argv.includes("--debug"))
          console.error(floor.code, error.stack);
        const detail = floorDetail(id);
        floors.push({
          code: floor.code,
          registerSlug: floor.registerSlug,
          level: floor.level,
          template: floor.template,
          name: floor.name,
          mode: floor.fitOut ? "fit-out" : (detail.programme ?? "template"),
          sections: registerSections(floor).map(({ id, name }) => ({
            id,
            name,
          })),
          error: error.message,
        });
      }
    }
    const { shell } = building;
    buildings.push({
      code: building.code,
      title: building.short,
      profile: building.form?.profile ?? building.style ?? "standard",
      position: { x: building.x, z: building.z },
      footprint: [2 * shell.halfWidth, shell.north + shell.south],
      groundOnly: !!building.groundOnly,
      floors,
    });
  }
  const floorSets = buildings.flatMap(({ floors }) => floors);
  const programmes = [
    ...new Set(
      floorSets.map(({ registerSlug }) => registerSlug).filter(Boolean),
    ),
  ].map((slug) => registers.get(slug));
  const mapped = new Set(
    floorSets.flatMap(({ registerSlug, sections }) =>
      sections.map(({ id }) => `${registerSlug}/${id}`),
    ),
  );
  campuses.push({
    id: campus.id,
    slug: campus.slug,
    name: campus.name,
    programmes: programmes.map(({ filename, register }) => ({
      filename,
      name: register.name,
    })),
    gate: !!site.gate,
    openSite: programmes.some(({ register }) => register.openSite),
    facilities: names(site.facilities, "en"),
    missingPlacement: programmes.flatMap(({ register }) =>
      register.sections
        .filter(
          ({ id, perFloor }) =>
            !perFloor && !mapped.has(`${register.slug}/${id}`),
        )
        .map(({ id }) => `${register.slug}/${id}`),
    ),
    shared: programmes.some(({ register }) => register.siteStandard !== false)
      ? shared
      : [],
    buildings,
  });
}

const dimensions = new Intl.NumberFormat("en", {
  maximumFractionDigits: 2,
  useGrouping: false,
});
const number = (value) => dimensions.format(value);
const cell = (value) => String(value ?? "").replaceAll("|", "\\|");
const row = (...values) => `| ${values.map(cell).join(" | ")} |`;
const namesOf = (list) =>
  frequencies(list)
    .map(({ name, count }) => (count === 1 ? name : `${name} × ${count}`))
    .join(", ");

const metrics = ["machines", "handling", "people", "records"];
function ratio(sections, metric) {
  const matched = sections.flatMap((section) => section[metric].matched);
  const missing = sections.flatMap((section) => section[metric].missing);
  return `${matched.length}/${matched.length + missing.length}`;
}

function outputMarkdown() {
  const totals = campuses.slice(1).flatMap((campus) => campus.buildings);
  const floors = totals.flatMap((building) => building.floors);
  const byMode = Object.entries(Object.groupBy(floors, (floor) => floor.mode));
  const publicCampuses = campuses.filter(({ id }) => id !== 0);
  const floorSections = (list) =>
    list.filter((floor) => !floor.error).flatMap((floor) => floor.sections);
  const lines = [
    `${publicCampuses.length} public campuses, ${totals.length} public buildings and ${floors.length} public floors. ` +
      byMode.map(([mode, entries]) => `${entries.length} ${mode}`).join(", ") +
      ".",
    `${floorSections(floors).length} work sections checked across ${publicCampuses.flatMap(({ programmes }) => programmes).length} programme registers. ` +
      `${campuses.flatMap((campus) => campus.missingPlacement).length} lacked a floor assignment. ` +
      `${floors.filter((floor) => floor.error).length} public floors reported a constructor error. ` +
      `The shared factory register applies on ${campuses.filter((campus) => campus.shared.length).length} campuses.`,
    "",
    "| Floor setup | Machines | Handling | People | Records |",
    "| --- | ---: | ---: | ---: | ---: |",
    ...byMode.map(([mode, entries]) =>
      row(
        mode,
        ...metrics.map((metric) => ratio(floorSections(entries), metric)),
      ),
    ),
    "",
    "| Campus | Buildings | Floors | Sections | Hall | Teaching | Fitted | Jute | Door registers |",
    "| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |",
  ];
  for (const campus of campuses) {
    const floors = campus.buildings.flatMap((building) => building.floors);
    const modes = Object.groupBy(floors, (floor) => floor.mode);
    lines.push(
      row(
        `[C${campus.id} ${campus.name}](#c${campus.id}-${campus.slug})`,
        campus.buildings.length,
        floors.length,
        floors.flatMap((floor) => floor.sections).length,
        modes.line?.length ?? 0,
        modes.template?.length ?? 0,
        modes["fit-out"]?.length ?? 0,
        modes["jute-grading"]?.length ?? 0,
        floors.filter((floor) => floor.post).length,
      ),
    );
  }
  for (const campus of campuses) {
    lines.push(
      "",
      `### C${campus.id} ${campus.slug}`,
      "",
      `**${campus.name}.** ${campus.gate ? "Generated gate." : "No gate."} ` +
        (campus.openSite ? "The register specifies an open site. " : "") +
        (campus.shared.length
          ? `${campus.shared.length} shared factory sections apply. `
          : "") +
        (campus.programmes.length
          ? campus.programmes
              .map(
                ({ filename, name }) =>
                  `[${campus.programmes.length === 1 ? "Campus register" : name}](../campus-register/${filename}.json)`,
              )
              .join(" · ")
          : "Compact park inventory (`node tools/write-inventory.mjs`)"),
      "",
      ...(campus.missingPlacement.length
        ? [
            `Sections without a floor assignment: ${campus.missingPlacement.join(", ")}.`,
            "",
          ]
        : []),
      "| Building and shell | Floor, level and template | Register sections | Setup | M / H / P / R | Observed inventory or gap |",
      "| --- | --- | --- | --- | --- | --- |",
    );
    for (const building of campus.buildings)
      for (const [index, floor] of building.floors.entries()) {
        const label =
          index === 0
            ? `**${building.code}** ${building.title} · ${building.profile} · ${building.footprint.map(number).join(" × ")} m · (${number(building.position.x)}, ${number(building.position.z)})${building.groundOnly ? " · grade entry" : ""}`
            : building.code;
        const source =
          floor.sections.map((section) => section.id).join(", ") ||
          "Compact programme";
        const place = `**${floor.code}** ${floor.name} · ${number(floor.level * STOREY_HEIGHT)} m · T${floor.template}`;
        if (floor.error) {
          lines.push(
            row(
              label,
              place,
              source,
              floor.mode,
              "Unverified",
              `Scene constructor failed. ${floor.error}`,
            ),
          );
          continue;
        }
        const tally = floor.sections.length
          ? metrics.map((metric) => ratio(floor.sections, metric)).join(" · ")
          : "—";
        const { stations, lineObjects, crew, room } = floor.installed;
        let observed;
        if (floor.mode === "line") {
          const gaps = floor.sections.flatMap((section) => [
            ...section.machines.missing,
            ...section.handling.missing,
          ]);
          const reception = floor.sections.some(
            (section) => section.id === "visitor-reception",
          );
          observed =
            `${size(lineObjects)} positioned objects, ${size(crew)} crew contacts, ` +
            (reception
              ? "session-only visitor practice"
              : "read-only hall objects") +
            (gaps.length
              ? `. ${reception ? "Outside the hall count" : "Missing"} ${namesOf(gaps)}`
              : "");
        } else {
          const matches = floor.sections.flatMap((section) => [
            ...section.machines.matched,
            ...section.handling.matched,
            ...section.people.matched,
          ]);
          observed =
            `${size(stations)} stations and handling positions, ${size(crew)} crew contacts` +
            (room ? `, ${room}` : "") +
            (matches.length && floor.mode === "template"
              ? `. Exact labels ${namesOf(matches)}`
              : "") +
            (floor.mode === "template" && floor.sections.length
              ? `. Template ${TEMPLATE_NAMES[floor.template - 1]}.`
              : "");
        }
        lines.push(row(label, place, source, floor.mode, tally, observed));
      }
  }
  return lines.join("\n");
}

console.log(
  process.argv.includes("--json")
    ? JSON.stringify(campuses, null, 2)
    : outputMarkdown(),
);
