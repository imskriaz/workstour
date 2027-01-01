import {
  root,
  element,
  findFocus,
  selectionRow,
  boardColumn,
  columnScroll,
} from "./status-columns.js";
import { filterCampusObjects } from "./status-filters.js";
import {
  objectProgress,
  reviewRows,
  globalRegister,
  locationOf,
} from "./status-object.js";
import { objectCard } from "./status-object-card.js";
import { floorSceneModels } from "./status-installations.js";
import { placePages, sectionPages } from "./status-object-info.js";
import { discussionPage } from "./status-discussions.js";
import { lanes, laneByStatus } from "./status-lanes.js";

const unverified = "Unverified";
const selection = { campus: undefined, building: undefined, floor: undefined };
let routeTasks = new Map();
let inventory = { commons: [], campuses: [] };
let inventoryRevision;
let visibilityObserver;
let updatePending = false;

const routeId = (campus) => `campus-${campus.slug}-route`;
const routesFor = (campus) => [
  ...new Set([
    routeId(campus),
    ...campus.floors.map(({ routeTask }) => routeTask),
  ]),
];
const routeLane = (task) => laneByStatus.get(task?.status) ?? "plan";
function campusLane(campus) {
  const states = routesFor(campus).map((id) => routeLane(routeTasks.get(id)));
  if (states.includes("running")) return "running";
  if (states.every((lane) => lane === "completed")) return "completed";
  return "plan";
}

export function floorReviewLane(campus, floor, routeStatus) {
  return campus.floors.filter(({ routeTask }) => routeTask === floor.routeTask)
    .length === 1 && laneByStatus.get(routeStatus) === "running"
    ? "running"
    : "plan";
}

function selectCampus(campus, floor, focus) {
  if (
    selection.campus === campus &&
    (!inventory.commons.some((group) => group.id === selection.floor) || !floor)
  )
    return;
  selection.campus = campus;
  selection.building = undefined;
  selection.floor = floor;
  renderBoard({ focus, resetFloors: true, resetObjects: true });
}

function selectFloor(floor, focus) {
  if (selection.floor === floor) return;
  selection.floor = floor;
  renderBoard({ focus, resetObjects: true });
}

function buildingCard(name, campus) {
  const floors = campus.floors.filter((entry) => entry.building === name);
  const key = `building-${name}`;
  return selectionRow({
    key,
    reference: name.split(" · ")[0],
    title: name.split(" · ").slice(1).join(" · ") || name,
    lane: floors.some(
      (floor) =>
        floorReviewLane(
          campus,
          floor,
          routeTasks.get(floor.routeTask)?.status,
        ) === "running",
    )
      ? "running"
      : "plan",
    label: "Building",
    data: "buildingSelect",
    value: name,
    selected: selection.building === name,
    onSelect: () => {
      if (selection.building === name) return;
      selection.building = name;
      selection.floor = floors[0]?.code;
      renderBoard({ focus: key, resetObjects: true });
    },
    detail: () => ({
      kind: "building",
      title: name,
      pages: [
        ...placePages(floors, [
          ...new Set(floors.map((f) => routeTasks.get(f.routeTask))),
        ]),
        discussionPage({
          campus: campus.slug,
          floor: floors.length === 1 ? floors[0].code : "",
          defaultScope: "campus",
        }),
      ],
      rows: [
        ["Building", name],
        ["Floors", floors.length],
        [
          "Objects",
          floors.reduce((count, floor) => count + floor.objects.length, 0),
        ],
      ],
    }),
  });
}

function campusCard(campus) {
  const key = `campus-${campus.slug}`;
  const routes = routesFor(campus);
  const tasks = routes.map((id) => routeTasks.get(id));
  const lane = campusLane(campus);

  const label = tasks.some(Boolean) ? lanes.get(lane) : "Unavailable";
  return selectionRow({
    key,
    reference: campus.code,
    title: campus.title,
    lane,
    label,
    data: "campusSelect",
    value: campus.slug,
    selected: selection.campus === campus.slug,
    onSelect: () => selectCampus(campus.slug, campus.floors[0]?.code, key),
    detail: () => ({
      kind: "campus",
      title: campus.title,
      pages: [
        ...placePages(campus.floors, tasks),
        discussionPage({ campus: campus.slug, defaultScope: "all" }),
      ],
      rows: [
        ["Campus", campus.code],
        ["Route status", label],
        [
          routes.length === 1 ? "Route task" : "Route tasks",
          routes.map((id, index) => tasks[index]?.reference ?? id).join(", "),
        ],
        ["Buildings", campus.buildings],
        ["Floors", campus.floors.length],
        ...reviewRows(campus.floors.flatMap((floor) => floor.objects)),
      ],
    }),
  });
}

function floorCard(floor, campus) {
  const key = `floor-${floor.code}`;
  const task = routeTasks.get(floor.routeTask);
  const lane = floorReviewLane(campus, floor, task?.status);
  const label = lanes.get(lane);
  const floorModels = floorSceneModels(floor.code);
  const hasView = floorModels.length > 0;
  return selectionRow({
    key,
    reference: floor.code,
    title: floor.title,
    lane,
    label,
    hasView,
    data: "campusFloor",
    value: floor.code,
    selected: selection.floor === floor.code,
    onSelect: () => selectFloor(floor.code, key),
    detail: () => {
      const building = element("span", "", floor.building);
      building.dataset.campusBuilding = floor.building.split(" · ")[0];
      return {
        kind: "floor",
        title: floor.title,
        pages: [
          ...placePages([floor], [task]),
          discussionPage({
            campus: campus.slug,
            floor: floor.code,
            defaultScope: "floor",
          }),
        ],
        ...(hasView
          ? {
              view: {
                object: {
                  title: floor.title,
                  category: "floor",
                  section: floor.code,
                  code: floor.code,
                  entityType: "floor",
                },
                status: "Design floor model",
                models: floorModels,
                floorId: floor.id ?? null,
              },
            }
          : {}),
        rows: [
          ["Floor", floor.code],
          ["Building", building],
          ["Setup", floor.setup],
          ["Review status", label],
          ["Route task", task?.reference ?? floor.routeTask],
          ["Objects", floor.objects.length],
          ...reviewRows(floor.objects),
        ],
      };
    },
  });
}

function commonCard(common, column) {
  const key = column + "-" + common.id;
  const isCampus = column === "campuses";
  return selectionRow({
    key,
    reference: "GLOBAL",
    title: common.title,
    lane: "unverified",
    label: unverified,
    data: "commonSelect",
    value: common.id,
    selected: selection[isCampus ? "campus" : "floor"] === common.id,
    onSelect: () => {
      if (isCampus) selectCampus(common.id, common.id, key);
      else selectFloor(common.id, key);
    },
    detail: () => ({
      kind: "commons",
      title: common.title,
      pages: [
        ...sectionPages(common.objects),
        discussionPage({ defaultScope: "all" }),
      ],
      rows: [
        ["Status", unverified],
        ["Objects", common.objects.length],
      ],
      description:
        "Shared requirements from the global register. Installation at each site still needs checking.",
    }),
  });
}

function objectsColumn(campus, floor) {
  const common = inventory.commons.find(
    (group) => group.id === selection.floor,
  );
  const objects = (floor ?? common)?.objects ?? [];
  const matches = filterCampusObjects(objects, floor);
  const context = {
    floor,
    inventory,
    location: floor ? locationOf(campus, floor) : globalRegister,
  };
  const doneCount = matches.filter(
    (object) => objectProgress(object).lane === "completed",
  ).length;
  const softCount = matches.filter(
    (object) => objectProgress(object).lane === "software",
  ).length;
  return boardColumn(
    "objects",
    "Objects",
    matches.map((object) => objectCard(object, context)),
    `${doneCount}/${matches.length}`,
    objects.length ? "No matching objects" : "No registered object groups",
    `${doneCount} accepted, ${softCount} software checked of ${matches.length}`,
  );
}

export function refreshCampusObjects() {
  const column = root().querySelector('[data-campus-column="objects"]');
  if (!column) return;
  const campus = inventory.campuses.find(
    ({ slug }) => slug === selection.campus,
  );
  const floor = campus?.floors.find(({ code }) => code === selection.floor);
  column.replaceWith(objectsColumn(campus, floor));
}

function renderBoard({ focus, resetFloors, resetObjects } = {}) {
  const panel = root();
  const oldScroll = columnScroll(panel);
  const pageY = window.scrollY;
  const common = inventory.commons[0];
  const active = inventory.campuses.find(
    (campus) => campusLane(campus) === "running",
  );
  const campuses = active
    ? [active, ...inventory.campuses.filter((campus) => campus !== active)]
    : inventory.campuses;
  let campus = campuses.find(({ slug }) => slug === selection.campus);
  if (
    !campus &&
    !inventory.commons.some((group) => group.id === selection.campus)
  ) {
    campus = campuses[0];
    selection.campus = campus?.slug ?? common?.id;
    selection.floor = campus?.floors[0]?.code ?? common?.id;
    resetFloors = true;
    resetObjects = true;
  }

  const floors = campus?.floors ?? [];
  const buildings = [...new Set(floors.map(({ building }) => building))];
  let floor = floors.find(({ code }) => code === selection.floor);
  if (
    !floor &&
    !inventory.commons.some((group) => group.id === selection.floor)
  ) {
    floor = floors[0];
    selection.floor = floor?.code ?? common?.id;
    resetObjects = true;
  }
  selection.building = floor?.building;
  if (selection.campus) panel.dataset.selectedCampus = selection.campus;
  else delete panel.dataset.selectedCampus;
  if (selection.floor) panel.dataset.selectedFloor = selection.floor;
  else delete panel.dataset.selectedFloor;

  const heading = element("h2", "sr-only", "Campus inventory");
  heading.dataset.campusFocus = "heading";
  heading.tabIndex = -1;
  const board = element("div", "kanban");
  board.classList.add("campus-board");
  const campusCards = campuses.map(campusCard);
  const buildingFloorCards = [];
  for (const name of buildings) {
    const row = buildingCard(name, campus);
    const selected = name === selection.building;
    row
      .querySelector("[data-building-select]")
      .setAttribute("aria-expanded", String(selected));
    buildingFloorCards.push(row);
    if (!selected) continue;
    for (const entry of floors.filter((item) => item.building === name)) {
      const card = floorCard(entry, campus);
      card.classList.add("nested-floor-card");
      buildingFloorCards.push(card);
    }
  }
  for (const group of [...inventory.commons].reverse()) {
    campusCards.unshift(commonCard(group, "campuses"));
    buildingFloorCards.unshift(commonCard(group, "floors"));
  }
  const completedCampuses = campuses.filter(
    (item) => campusLane(item) === "completed",
  ).length;
  const campusColumn = boardColumn(
    "campuses",
    "Campuses",
    campusCards,
    `${completedCampuses}/${campuses.length}`,
    "No campuses",
  );
  campusColumn.querySelector(".column-count").title =
    `${completedCampuses} completed of ${campuses.length}`;
  const completedFloors = floors.filter(
    (entry) => routeLane(routeTasks.get(entry.routeTask)) === "completed",
  ).length;
  const buildingFloorColumn = boardColumn(
    "building-floors",
    "Buildings · Floors",
    buildingFloorCards,
    `${completedFloors}/${floors.length}`,
    "No buildings or floors",
    `${completedFloors} completed floors of ${floors.length}`,
  );
  const objectColumn = objectsColumn(campus, floor);
  board.append(campusColumn, buildingFloorColumn, objectColumn);
  panel.replaceChildren(heading, board);

  campusColumn.scrollTop = oldScroll.get("campuses") ?? 0;
  if (!resetFloors)
    buildingFloorColumn.scrollTop = oldScroll.get("building-floors") ?? 0;
  if (!resetObjects) objectColumn.scrollTop = oldScroll.get("objects") ?? 0;
  window.scrollTo({ top: pageY });
  if (focus) {
    const target = findFocus(focus) ?? heading;
    target.focus({ preventScroll: true });
    if (target.hasAttribute("data-building-select"))
      target.scrollIntoView({ block: "nearest" });
  }
}

function renderPendingUpdate() {
  const panel = root();
  // Read the old columns' scroll positions when the panel has a layout.
  if (!updatePending || panel.closest("[hidden]")) return;
  updatePending = false;
  const focused = document.activeElement;
  renderBoard({
    focus: panel.contains(focused) ? focused.dataset.campusFocus : undefined,
  });
}

export function renderCampusBoards(snapshot) {
  const panel = root();
  const tasks = new Map(
    snapshot.milestones.flatMap(({ tasks }) =>
      (tasks ?? []).map((task) => [task.id, task]),
    ),
  );
  const next = new Map(
    snapshot.inventory.campuses
      .flatMap(routesFor)
      .map((id) => [id, tasks.get(id)]),
  );
  const routesChanged = [...next].some(([id, task]) => {
    const current = routeTasks.get(id);
    return (
      current?.status !== task?.status ||
      current?.reference !== task?.reference ||
      current?.description !== task?.description
    );
  });
  const inventoryChanged =
    snapshot.inventoryRevision == null
      ? JSON.stringify(inventory) !== JSON.stringify(snapshot.inventory)
      : inventoryRevision !== snapshot.inventoryRevision;
  routeTasks = next;
  inventory = snapshot.inventory;
  inventoryRevision = snapshot.inventoryRevision;

  if (!visibilityObserver) {
    visibilityObserver = new MutationObserver(renderPendingUpdate);
    visibilityObserver.observe(panel.closest("[role=tabpanel]"), {
      attributes: true,
      attributeFilter: ["hidden"],
    });
  }
  updatePending ||=
    !panel.querySelector("[data-campus-column]") ||
    inventoryChanged ||
    routesChanged;
  renderPendingUpdate();
}
