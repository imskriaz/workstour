import installed from "virtual:map-stations";
import { floorRoom, handlingBay } from "../shared/workspaces.js";
import { divisionOf } from "../shared/campus.js";
import { LINE_HALL, lineHallOf } from "../core/line-layout.js";
import {
  gradingBenches,
  gradingBenchSize,
  gradingDesk,
  gradingStock,
} from "../shared/jute-grading.js";

const SVG = "http://www.w3.org/2000/svg";

function ink(name, attrs, title) {
  const node = document.createElementNS(SVG, name);
  for (const [key, value] of Object.entries(attrs))
    node.setAttribute(key, value);
  if (title) {
    const label = document.createElementNS(SVG, "title");
    label.textContent = title;
    node.append(label);
  }
  return node;
}

function mark(item, key, fill, outline) {
  const { x, z, width, depth, title, id } = item;
  return ink(
    "rect",
    {
      x: x - width / 2,
      y: z - depth / 2,
      width,
      height: depth,
      fill,
      stroke: outline,
      "stroke-width": 0.13,
      [key]: id ?? title,
      "data-x": x,
      "data-z": z,
      "data-width": width,
      "data-depth": depth,
    },
    title,
  );
}

// A production hall's machines on the plan: every one of the line, each
// titled with its own name.
function lineMachines(hall) {
  return (hall?.groups ?? []).flatMap((g) =>
    g.items.map((i, k) => ({
      x: i.x,
      z: i.z,
      width: i.along === "x" ? g.length : g.width,
      depth: i.along === "x" ? g.width : g.length,
      id: `${g.name} ${k + 1}`,
      title: g.name,
    })),
  );
}

function drawOfficeRooms(plan, { rooms, partitions }) {
  for (const part of partitions)
    plan.append(
      mark(
        part,
        "data-office-partition",
        part.finish === "glass" ? "#62929c" : "#344f44",
        "none",
      ),
    );
  for (const room of rooms) {
    const { x, z, width } = room.entry;
    const entry = ink(
      "path",
      {
        d: `M${x - width / 2} ${z}h${width}`,
        stroke: "#537b68",
        "stroke-dasharray": "0.18 0.14",
        "stroke-width": 0.12,
        "data-office-entry": room.id,
      },
      `${room.name} entrance`,
    );
    const name = ink("text", {
      x: room.x,
      y: z - 0.32,
      fill: "#173d3a",
      "font-size": 0.43,
      "font-weight": 600,
      "text-anchor": "middle",
      "pointer-events": "none",
    });
    name.textContent = room.name;
    plan.append(entry, name);
  }
}

// The names of a floor's machines in the order their numbers run, for a floor
// whose order of work is written down (shared/floor-flow.js).
export function numberedMachines(floor) {
  const programme = installed.programmes[floor.id],
    stations =
      programme?.name === "fit-out"
        ? programme.stations
        : programme
          ? null
          : installed.byTemplate[floor.template];
  return stations?.map(({ title }) => title) ?? [];
}

export function drawMapFloor(floor, hall, record, stationTitle) {
  const programme = installed.programmes[floor.id];
  const fit = programme?.name === "fit-out" ? floor.fitOut : null;
  const jute = programme?.name === "jute-grading",
    line = programme?.name === "line",
    layout = line ? lineHallOf(divisionOf(floor.id), floor) : null,
    office = layout?.rooms?.length > 0;
  const stations = fit
    ? [...programme.stations].sort((a, b) => a.y - b.y)
    : line
      ? lineMachines(layout)
      : jute
        ? programme.equipment.map((title, index) => ({
            x: gradingBenches[index].x,
            z: gradingBenches[index].z,
            ...gradingBenchSize,
            id: String(index + 1),
            title: `Grading table ${"AB"[index]} · ${title}`,
          }))
        : (installed.byTemplate[floor.template] ?? []);
  const basis = fit
    ? "Installed cutting layout, design clearances"
    : office
      ? "Buying office, design layout"
      : layout?.visitor
        ? "Visitor centre, design layout"
        : stations.length
          ? jute
            ? "Installed raw-jute grading room"
            : line
              ? floor.line
                ? "Teaching rooms, design layout"
                : "Production line, design layout"
              : "Installed teaching layout"
          : "Hall outline · station coordinates unavailable";
  const { x0, x1, z0, z1 } = hall,
    aisle = fit?.aisle.half ?? (line ? LINE_HALL.aisle / 2 : 2.16);
  const plan = ink(
    "g",
    {
      "data-floor-cutaway": floor.address,
      "data-layout-basis": basis,
      role: "img",
      "aria-label": `${floor.name}. ${basis}. Dimensions in metres.`,
    },
    // A shed several sections share is named as a whole.
    (floor.sections?.length > 1 ? null : record?.register?.name) ?? floor.name,
  );

  plan.append(
    ink("rect", {
      x: x0,
      y: z0,
      width: x1 - x0,
      height: z1 - z0,
      fill: "#f0eadb",
    }),
    ink(
      "path",
      {
        d:
          `M${-aisle} ${z0}V${z1} M${aisle} ${z0}V${z1}` +
          (fit
            ? ` M${x0} ${fit.aisle.front}H${x1} M${x0} ${fit.aisle.rear}H${x1}`
            : ""),
        stroke: "#a46e38",
        "stroke-width": 0.12,
        "data-floor-aisle": "",
      },
      "Marked centre aisle",
    ),
    ink("path", {
      d: `M-1.7 ${z1}H${x0}V${z0}H${x1}V${z1}H1.7`,
      fill: "none",
      stroke: "#344f44",
      "stroke-width": 0.33,
    }),
    ink(
      "path",
      {
        d: `M-1.7 ${z1}H1.7`,
        stroke: "#91653c",
        "stroke-width": 0.14,
        "stroke-dasharray": "0.26 0.2",
        "data-floor-door": "",
      },
      "Visitor entrance and card reader",
    ),
  );

  if (office) {
    const visitorAisle = { ...layout.visitorAisle, title: "Visitor corridor" };
    plan.append(mark(visitorAisle, "data-office-aisle", "#e0e6d6", "none"));
    for (const room of layout.rooms)
      plan.append(
        mark(
          { ...room, title: room.name },
          "data-office-room",
          "#d5e3dc",
          "none",
        ),
      );
  }
  for (const [index, station] of stations.entries()) {
    const match =
      stationTitle ===
      (fit ? station.id : jute ? programme.equipment[index] : station.title);
    const part = mark(
      station,
      "data-map-station",
      match ? "#d8a74d" : "#63928a",
      match ? "#694914" : "#315c54",
    );
    if (match) part.dataset.searchMatch = "";
    plan.append(part);
  }

  if (fit) {
    const desc = ink("desc", {});
    desc.textContent = fit.explain;
    plan.append(desc);
    for (const fixture of fit.fixtures)
      plan.append(mark(fixture, "data-map-handling", "#cfad75", "#806349"));
  } else if (office) {
    drawOfficeRooms(plan, layout);
  } else if (layout?.partitions) {
    for (const part of layout.partitions)
      plan.append(
        mark(
          {
            ...part,
            title: floor.line
              ? "Teaching room partition"
              : part.id.startsWith("bay-")
                ? "Transport bay partition"
                : "Prayer screen",
          },
          floor.line ? "data-teaching-partition" : "data-visitor-screen",
          "#344f44",
          "none",
        ),
      );
  } else if (jute) {
    plan.append(
      mark(
        { ...gradingDesk, title: "Grading supervisor desk" },
        "data-map-desk",
        "#c0ab87",
        "#806349",
      ),
    );
    for (const stock of gradingStock)
      plan.append(
        mark(
          { ...stock, title: stock.name },
          "data-map-handling",
          "#cfad75",
          "#806349",
        ),
      );
  } else if (!line) {
    const room = floorRoom(floor.template);
    if (room) {
      const x = room.x - room.width / 2,
        z = room.z + room.depth / 2;
      plan.append(
        mark(
          { ...room, title: room.name },
          "data-map-workroom",
          "#afbec3",
          "none",
        ),
        ink("path", {
          d: `M${x} ${z}v${-room.depth}h${room.width}v${room.depth}H${x + room.doorWidth}`,
          fill: "none",
          stroke: "#546873",
          "stroke-width": 0.17,
        }),
      );
    }
    const bay = handlingBay(floor);
    for (const x of bay?.positions ?? [])
      plan.append(
        mark(
          {
            x,
            z: bay.z,
            width: bay.width,
            depth: bay.depth,
            title: bay.type + " trolley",
          },
          "data-map-handling",
          "#cfad75",
          "#806349",
        ),
      );
  }
  return plan;
}
