// Where everything stands on the car's map, in fractions of the display.
// North is up. Layout and drawing share one projection, including the
// smallest size of a park marker and of the gate.
import { inside } from "../core/boxes.js";
import { campusPlots } from "../shared/road-clearance.js";
import { regionalRoads } from "../shared/region-road.js";
import { PUBLIC_CAMPUSES } from "../shared/campus.js";
import { mapCode, mapName } from "./map-names.js";

export const GATE = "floor/0";
const PARK_MARK = 0.044,
  GATE_WIDTH = 0.096;

export function fit(bounds, area, aspect) {
  const wide = bounds.x1 - bounds.x0,
    deep = bounds.z1 - bounds.z0,
    scale = Math.min(area.width / wide, area.height / aspect / deep);
  const left = area.x + (area.width - wide * scale) / 2,
    top = area.y + (area.height - deep * scale * aspect) / 2;
  return {
    x: (x) => left + (x - bounds.x0) * scale,
    y: (z) => top + (z - bounds.z0) * scale * aspect,
    scale,
  };
}

export function campusPlan(site, buildings) {
  const boxes = buildings.map((b) => ({
    key: "dept/" + b.id,
    code: b.code,
    name: b.short,
    x0: b.x - b.shell.halfWidth,
    x1: b.x + b.shell.halfWidth,
    z0: b.z - b.shell.north,
    z1: b.z + b.shell.south,
  }));
  const { gate, bounds, roads } = site;
  boxes.push({
    key: GATE,
    code: "Gate",
    name: "South gate",
    x0: gate.x - 15,
    x1: gate.x + 15,
    z0: gate.z,
    z1: gate.z + 18,
  });
  const paths = [
    ...roads.eastWest.map((z) => [bounds.x0, bounds.x1].map((x) => ({ x, z }))),
    ...roads.northSouth.map((x) =>
      [bounds.z0, bounds.z1].map((z) => ({ x, z })),
    ),
    [roads.eastWest.at(-1), gate.z + 18].map((z) => ({ x: gate.x, z })),
  ];
  return mapPlan(boxes, 9, paths, bounds);
}

export function parkPlan() {
  const plots = campusPlots(),
    boxes = PUBLIC_CAMPUSES.map((campus) => ({
      ...plots.find(({ slug }) => slug === campus.slug),
      key: "campus/" + campus.slug,
      code: mapCode(campus),
      name: mapName(campus),
    }));
  return mapPlan(boxes, 116, regionalRoads());
}

function mapPlan(boxes, margin, roads, plot) {
  const bounds = {
    x0: Math.min(...boxes.map((b) => b.x0)) - margin,
    x1: Math.max(...boxes.map((b) => b.x1)) + margin,
    z0: Math.min(...boxes.map((b) => b.z0)) - margin,
    z1: Math.max(...boxes.map((b) => b.z1)) + margin,
  };
  return {
    boxes,
    bounds,
    roads,
    plot,
    places(area, aspect, shown = bounds) {
      const at = fit(shown, area, aspect);
      const placed = boxes.flatMap((b) => {
        const gate = b.key === GATE,
          width = gate
            ? GATE_WIDTH
            : Math.max(plot ? 0 : PARK_MARK, (b.x1 - b.x0) * at.scale),
          height =
            aspect *
            (gate
              ? 0.037
              : Math.max(plot ? 0 : 0.035, (b.z1 - b.z0) * at.scale)),
          x = at.x((b.x0 + b.x1) / 2) - width / 2,
          y = at.y((b.z0 + b.z1) / 2) - height / 2;
        // Trip zoom can bring parts of neighbouring campuses into view.
        if (
          x < 0 ||
          x + width > 1 ||
          y < area.y ||
          y + height > area.y + area.height
        )
          return [];
        return [
          {
            key: b.key,
            code: b.code,
            name: b.name,
            caption: gate ? b.name : b.code + " · " + b.name,
            cell: { x, y, width, height },
          },
        ];
      });
      if (!plot) spread(placed.map(({ cell }) => cell));
      return placed;
    },
  };
}

// Markers keep a size a finger can press, so on a long trip two neighbours
// can touch. Each gives way by half, along the shorter way out.
function spread(cells) {
  const gap = 0.002;
  for (let pass = 0; pass < 4; pass++) {
    let moved = false;
    for (const [i, a] of cells.entries())
      for (let j = i + 1; j < cells.length; j++) {
        const b = cells[j],
          dx = b.x + b.width / 2 - (a.x + a.width / 2),
          dy = b.y + b.height / 2 - (a.y + a.height / 2),
          across = (a.width + b.width) / 2 + gap - Math.abs(dx),
          down = (a.height + b.height) / 2 + gap - Math.abs(dy);
        if (across < 1e-9 || down < 1e-9) continue;
        moved = true;
        const axis = across < down ? "x" : "y",
          half =
            ((axis === "x" ? across : down) / 2) *
            ((axis === "x" ? dx : dy) < 0 ? -1 : 1);
        a[axis] -= half;
        b[axis] += half;
      }
    if (!moved) break;
  }
}

// Routes start and finish at berths near the south fence. Include the
// entire plot at either end even on a short gate-to-gate trip.
export function tripBounds(points) {
  const xs = points.map((p) => p.x),
    zs = points.map((p) => p.z),
    span = (all) => Math.max(...all) - Math.min(...all),
    pad = 190,
    across = pad + 0.06 * Math.max(span(xs), span(zs));
  const bounds = {
    x0: Math.min(...xs) - across,
    x1: Math.max(...xs) + across,
    z0: Math.min(...zs) - pad,
    z1: Math.max(...zs) + pad,
  };
  for (const { x, z } of [points[0], points.at(-1)]) {
    const plot = campusPlots().find((b) => inside(x, z, b));
    if (plot) {
      bounds.z0 = Math.min(bounds.z0, plot.z0 - 50);
      bounds.x1 = Math.max(bounds.x1, plot.x1 + 50);
    }
  }
  return bounds;
}
