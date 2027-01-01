// What the map's panel says about the campus the visitor is on: where they
// are and what comes next, the cart, the process they follow, and for one of
// its floors the way in, what reaches it and where that goes. The map itself
// (campus-explorer.js) decides which place is chosen and asks for its part.
// Calling the cart, the nearest landing and the process to follow are among
// the map's options, behind the button at its right.
import { LINKS } from "../shared/process.js";
import { numberedMachines } from "./map-floor.js";
import { floorRoutes } from "../shared/floor-flow.js";
import { ITINERARIES } from "../shared/itineraries.js";
import { campusTransferRows, node, row } from "./map-controls.js";
import { svgElement } from "./hud.js";

const $ = (selector) => document.querySelector(selector);
const muted = (tag, text) => {
  const item = node(tag, text);
  item.className = "muted";
  return item;
};

function processArrow(a, b) {
  if (a === b) return `M${a.x + 12} ${a.z - 10}q14 -14 17 -4q3 9 -9 10`;
  const dx = b.x - a.x,
    dz = b.z - a.z,
    n = Math.hypot(dx, dz),
    ax = a.x + (dx / n) * 17,
    az = a.z + (dz / n) * 13,
    bx = b.x - (dx / n) * 17,
    bz = b.z - (dz / n) * 13;
  return `M${ax} ${az}Q${(ax + bx) / 2 + dz * 0.08} ${(az + bz) / 2 - dx * 0.08} ${bx} ${bz}`;
}

// `markers` is what the map draws over the campus; `has()` says what this
// visitor may use: { transfers }; `grants()` the floors on their
// pass; `section(floor)` a floor's register; `choose(id)` chooses a floor on
// the map; `setWaypoint(id)` is the park's;
// `follow(floors)` is told which process is followed; `where()` says in a few
// words where the visitor is.
export function createMapPlaces({
  site,
  markers,
  has,
  grants,
  section,
  choose,
  setWaypoint,
  follow,
  passed = () => false,
  where,
}) {
  const store = $("#map-parts"),
    home = $("#map-home"),
    list = $("#map-buildings"),
    panel = $("#links"),
    layer = $("#linktype"),
    itinerary = $("#itinerary"),
    stops = $("#trace-stops"),
    floorOf = (id) => site.floor(id),
    trip = () => trips.find(({ id }) => id === itinerary.value),
    // Every kind of movement the park knows, by its words on the page.
    kinds = [...layer.options].map(({ value, text }) => [value, text]);
  let chosen = null,
    // The kind the visitor asked to see, and the one drawn: a floor that
    // has none of the first shows the first it has.
    wanted = "material",
    kind = wanted,
    trips = [];
  // The processes to follow and the register's order belong to the campus the
  // visitor is on, so they are listed again when a car brings them to another.
  function listCampus() {
    trips = [...ITINERARIES, ...(site.itineraries ?? [])].filter((trip) =>
      trip.floors.every(floorOf),
    );
    wanted = site.slug === "park" ? "material" : "register";
    offerKinds();
    itinerary.replaceChildren(new Option("Choose one", ""));
    for (const { id, name } of trips) itinerary.add(new Option(name, id));
    $("#follow-row").hidden = !trips.length;
  }
  // The links of the chosen floor to the other floors of this campus.
  const linksOf = (id) =>
    LINKS.filter(
      (link) =>
        (link.from === id || link.to === id) &&
        floorOf(link.from) &&
        floorOf(link.to),
    );
  // Only the kinds of movement this floor has, so there is no choice that
  // leads to an empty list.
  function offerKinds() {
    const has = new Set(linksOf(chosen).map(({ type }) => type)),
      offered = [...kinds, ["register", "Section order"]].filter(
        ([value]) => has.has(value) || (!has.size && value === wanted),
      );
    // Samples are the main movement of an office floor.
    kind =
      [wanted, "sample"].find((one) =>
        offered.some(([value]) => value === one),
      ) ?? offered[0][0];
    layer.replaceChildren(
      ...offered.map(([value, name]) => new Option(name, value)),
    );
    layer.value = kind;
    return has.size;
  }
  listCampus();

  function trace() {
    const followed = trip();
    stops.replaceChildren();
    stops.hidden = !followed;
    followed?.floors.forEach((id, i) => {
      const floor = floorOf(id),
        stop = node("li"),
        button = node("button", floor.code);
      button.type = "button";
      button.title = floor.name;
      const done = passed(id);
      stop.toggleAttribute("data-done", done);
      button.setAttribute(
        "aria-label",
        `${floor.code} ${floor.name}${done ? ", done" : ""}`,
      );
      button.setAttribute("aria-pressed", String(id === chosen));
      button.onclick = () => {
        const edge =
          LINKS.find(
            (link) => link.from === id && link.to === followed.floors[i + 1],
          ) ||
          LINKS.find(
            (link) => link.from === followed.floors[i - 1] && link.to === id,
          );
        if (edge) wanted = edge.type;
        choose(id);
      };
      stop.append(button);
      stops.append(stop);
    });
  }
  // The floor's material in and out, the followed process and the chosen
  // building, drawn over the campus.
  function draw() {
    const group = markers.group.querySelector(".map-process"),
      used = new Set(),
      followed = trip()
        ?.floors.map((id) => site.building(floorOf(id).division))
        .filter((building, i, order) => building !== order[i - 1]);
    group.replaceChildren();
    if (chosen !== null) {
      const works = site.building(floorOf(chosen).division);
      group.append(
        svgElement("circle", {
          cx: works.x,
          cy: works.z,
          r: 2,
          class: "map-floor-marker",
        }),
      );
    }
    if (followed?.length > 1)
      group.append(
        svgElement("polyline", {
          class: "map-itinerary",
          points: followed
            .map((building) => building.x + "," + (building.z - 9))
            .join(" "),
        }),
      );
    for (const edge of LINKS) {
      if (
        chosen === null ||
        edge.type !== kind ||
        (edge.from !== chosen && edge.to !== chosen)
      )
        continue;
      const from = floorOf(edge.from),
        to = floorOf(edge.to);
      if (!from || !to) continue;
      const a = site.building(from.division),
        b = site.building(to.division),
        dir = edge.to === chosen ? "in" : "out",
        key = a.id + "/" + b.id + "/" + dir;
      if (used.has(key)) continue;
      used.add(key);
      group.append(
        svgElement("path", {
          d: processArrow(a, b),
          class: "map-process-" + dir,
          "marker-end": "url(#atlas-arrow-" + dir + ")",
        }),
      );
    }
    markers.process();
  }

  function routeGuide(floor) {
    const actions = node("div"),
      walk = node("button", "Show the way");
    actions.className = "map-floor-actions";
    walk.type = "button";
    walk.onclick = () => setWaypoint(floor.id);
    actions.append(walk);
    return actions;
  }
  function neighbours(floor, dir) {
    const rows = node("div"),
      found = LINKS.filter(
        (link) =>
          link.type === kind &&
          (dir === "in" ? link.to : link.from) === floor.id &&
          floorOf(link.from) &&
          floorOf(link.to),
      );
    if (!found.length) return null;
    rows.className = "map-rows";
    rows.append(node("h4", dir === "in" ? "Comes from" : "Goes next to"));
    for (const link of found) {
      const other = floorOf(dir === "in" ? link.from : link.to),
        button = row("neighbor", other.id, other.code, other.name);
      button.className = "neighbor";
      button.querySelector("span").append(node("small", link.label));
      button.onclick = () => choose(other.id);
      rows.append(button);
    }
    return rows;
  }
  // The order the floor's own machines work in. A choice of machine at one
  // step is named as a choice.
  function workOrder(floor) {
    const machines = numberedMachines(floor),
      routes = machines.length ? floorRoutes(floor) : null;
    if (!routes?.length) return null;
    const rows = node("details");
    rows.className = "map-work";
    rows.append(node("summary", "Order of work"));
    for (const { name, stages } of routes) {
      const steps = node("ol");
      for (const stage of stages) {
        const names = new Set(stage.map((n) => machines[n - 1]));
        steps.append(node("li", [...names].join(" or ")));
      }
      rows.append(node("h4", name), steps);
    }
    const records = floor.fitOut?.records ?? [];
    if (records.length)
      rows.append(
        node("h4", "Records kept"),
        node("p", records.map(({ name }) => name).join(", ")),
      );
    return rows;
  }
  function fill() {
    const floor = floorOf(chosen),
      allowed = grants().includes(chosen),
      what = node("label", "What moves");
    what.className = "map-layer";
    what.append(layer);
    // With one kind of movement there is nothing to choose.
    what.hidden = !offerKinds() || layer.options.length < 2;
    panel.replaceChildren(
      ...[
        allowed
          ? routeGuide(floor)
          : muted("p", "Locked. The card reader at its door offers a pass."),
        what,
        neighbours(floor, "in"),
        neighbours(floor, "out"),
        workOrder(floor),
      ].filter(Boolean),
    );
    if (has().transfers) {
      const others = node("div"),
        rows = campusTransferRows(floor.id, choose);
      others.className = "map-rows";
      if (rows.length) others.append(node("h4", "Other campuses"), ...rows);
      panel.append(others);
    }
    // With the pass, the map adds the register itself, tied to its plan.
    if (floor.section && !allowed)
      panel.append(section(floor, { folded: true }));
  }

  layer.onchange = () => {
    if (chosen === null) return;
    wanted = layer.value;
    fill();
    layer.focus({ preventScroll: true });
    draw();
  };
  itinerary.onchange = () => {
    follow(trip());
    trace();
    draw();
  };
  const put = () => store.append(home, panel);
  // What a fold opens is brought into view: on a phone it is below the edge.
  // A section the map opens by itself moves nothing.
  let pressed = null;
  const atlas = document.querySelector("#atlas");
  atlas.addEventListener("click", ({ target }) => {
    pressed = target.closest("summary")?.parentElement ?? null;
  });
  atlas.addEventListener(
    "toggle",
    ({ target }) => {
      if (target === pressed && target.open)
        target.scrollIntoView({ block: "nearest" });
      if (target === pressed) pressed = null;
    },
    true,
  );
  return {
    // The panel's parts for a place on this campus, as the map chose it.
    home(buildings) {
      store.append(panel);
      list.replaceChildren(...buildings);
      trace();
      return [home];
    },
    where,
    floor() {
      store.append(home);
      fill();
      return [panel];
    },
    // Nothing of this campus is shown now: the parts wait out of sight.
    put,
    chosen(id) {
      if (chosen === id) return;
      chosen = id;
      if (id !== null) offerKinds();
      trace();
      draw();
    },
    // A car brought the visitor to another campus.
    campusChanged() {
      chosen = null;
      listCampus();
      put();
    },
    // The pass or a switch has changed.
    refresh() {
      if (chosen !== null && panel.isConnected) fill();
      trace();
    },
    draw,
    reset() {
      itinerary.value = "";
      follow();
      trace();
    },
  };
}
