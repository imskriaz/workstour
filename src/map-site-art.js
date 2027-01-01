import { DIVISIONS } from "../shared/campus.js";
import { buildingArt, line, rectangle, svgNode } from "./map-art.js";
import { parkRiver } from "../core/park-region.js";
import { yardPlan, boundaryGarden, stripes } from "./yard-plan.js";
import { SERVICE_PLOT } from "../core/yard-layout.js";
const group = (attrs = {}) => svgNode("g", attrs);
const move = (x, z) => "translate(" + x + " " + z + ")";
export function selectable(attribute, value, name) {
  const node = group({
    ["data-" + attribute]: value,
    role: "button",
    tabindex: -1,
    "aria-label": name,
    class: "map-target",
  });
  node.append(svgNode("title", {}, name));
  return node;
}
export function road(group, d, width, regional = false) {
  group.append(
    line(d, regional ? "#1e3741" : "#345059", width + 2.6, {
      "stroke-linejoin": "round",
      "stroke-linecap": "round",
      class: "map-road-edge",
    }),
    line(d, regional ? "#14242a" : "#22343b", width, {
      "stroke-linejoin": "round",
      "stroke-linecap": "round",
      class: "map-road-surface",
    }),
  );
  group.append(
    line(d, "#f2b24a", regional ? 0.75 : 0.3, {
      "stroke-dasharray": regional ? "6 10" : "3 5",
      opacity: regional ? 0.42 : 0.38,
      class: "map-lane-marking",
    }),
  );
}
// The river on the drawn map: its banks, its water and its name, along the
// same centre line the ride and the 3D map use.
export function riverArt() {
  const river = group({ class: "map-river", "aria-hidden": "true" }),
    d = "M" + parkRiver.centre.map(([x, z]) => x + " " + z).join("L");
  river.append(
    line(d, "#112a33", parkRiver.width + parkRiver.bank * 2.2, {
      "stroke-linejoin": "round",
      class: "map-river-bank",
    }),
    line(d, "#0e4b61", parkRiver.width, {
      "stroke-linejoin": "round",
      class: "map-river-water",
    }),
    line(d, "#2f8aa8", parkRiver.width * 0.24, {
      "stroke-linejoin": "round",
      opacity: 0.34,
      class: "map-river-channel",
    }),
  );
  const [a, b] = parkRiver.centre.slice(2, 4);
  river.append(
    svgNode(
      "text",
      {
        x: (a[0] + b[0]) / 2,
        y: (a[1] + b[1]) / 2 + 9,
        "text-anchor": "middle",
        "font-size": 28,
        fill: "#a7dce9",
        opacity: 0.85,
        class: "map-river-name",
      },
      `${parkRiver.name} · ${parkRiver.bn}`,
    ),
  );
  return river;
}
// A campus on the drawn map. It starts as two empty groups in their place;
// `fill` draws its ground, roads and buildings when they are first looked at,
// and `shell` the building's own walls and roof, which the live 3D stands in
// for. All of them at once is over ten thousand shapes.
export function siteArt(c, detailed, compact) {
  const base = group({
      transform: move(c.origin.x, c.origin.z),
      class: "map-campus-art",
    }),
    overlay = group({
      transform: move(c.origin.x, c.origin.z),
      class: "map-live-overlay",
      "pointer-events": "none",
    }),
    site = {
      base,
      overlay,
      buildings: new Map(),
      filled: false,
      drawn: "",
      fill() {
        if (site.filled) return;
        site.filled = true;
        drawSite(c, site, compact);
      },
      shell(fine) {
        const level = fine ? "fine" : "plain";
        if (site.drawn === level || site.drawn === "fine") return;
        site.fill();
        site.drawn = level;
        for (const { art, definition } of site.buildings.values())
          art.replaceChildren(...buildingArt(definition, fine));
      },
    };
  // Its plot always shows where it is.
  const { x0, x1, z0, z1 } = c.bounds;
  base.append(
    rectangle(x0, z0, x1 - x0, z1 - z0, "#14272f", {
      stroke: "#3c717e",
      "stroke-width": 1.3,
      class: "map-site-ground",
    }),
  );
  if (compact) site.shell(detailed);
  return site;
}
function drawSite(c, { base, buildings }, compact) {
  const pavement = group({ "pointer-events": "none" });
  const blocks = c.buildings.map((id) => DIVISIONS[id - 1]);
  const { streets, walks, crossings } = yardPlan(c, blocks);
  for (const { horizontal, axis, from, to, width } of streets)
    road(
      pavement,
      horizontal
        ? "M" + from + " " + axis + "H" + to
        : "M" + axis + " " + from + "V" + to,
      width,
    );
  const rect = ({ x, z, w, l }) =>
    "M" + (x - w / 2) + " " + (z - l / 2) + "h" + w + "v" + l + "h" + -w + "Z";
  pavement.append(
    svgNode("path", { d: walks.map(rect).join(""), fill: "#78908d" }),
  );
  const marks = crossings
    .map(({ x, z, width }) => "M" + (x - width / 2) + " " + z + "h" + width)
    .join("");
  if (crossings.length)
    pavement.append(
      line(marks, "#d4d6c6", crossings[0].length - 2 * stripes.inset, {
        "stroke-dasharray": [stripes.width, stripes.pitch - stripes.width].join(
          " ",
        ),
        opacity: 0.72,
      }),
    );
  const trees = boundaryGarden(c).map(({ x, z, species }) => {
    const r = species === "narrow" ? 1.55 : 2.6;
    return (
      "M" +
      x +
      " " +
      z +
      "m-" +
      r +
      " 0a" +
      r +
      " " +
      r +
      " 0 1 0 " +
      2 * r +
      " 0a" +
      r +
      " " +
      r +
      " 0 1 0 " +
      -2 * r +
      " 0"
    );
  });
  pavement.append(
    svgNode("path", {
      d: trees.join(""),
      fill: "#416452",
      stroke: "#557761",
      "stroke-width": 0.42,
    }),
  );
  base.append(pavement);
  for (const d of blocks.sort((a, b) => a.z - b.z || a.x - b.x)) {
    const n = compact
      ? group()
      : selectable("building", d.id, d.code + " · " + d.short);
    n.setAttribute("transform", move(d.x, d.z));
    const art = group({ class: "map-building-shell" });
    const hit = svgNode("polygon", {
      class: "map-building-hit",
      fill: "transparent",
    });
    const label = svgNode(
      "text",
      { x: 0, y: 3, class: "map-building-label", "text-anchor": "middle" },
      d.code,
    );
    n.append(art, hit, label);
    base.append(n);
    buildings.set(d.id, { node: n, art, hit, label, definition: d });
  }
  const { width, depth } = c.garden ? { width: 4, depth: 3 } : SERVICE_PLOT;
  for (const facility of c.facilities ?? [])
    base.append(
      rectangle(
        facility.x - width / 2,
        facility.z - depth / 2,
        width,
        depth,
        "#9e967d",
        {
          stroke: "#756f5f",
          "stroke-width": 0.4,
        },
      ),
    );
  if (c.gate) {
    const gate = group({
      transform: move(c.gate.x, c.gate.z),
      class: "map-gate",
    });
    gate.append(
      rectangle(1.6, 1.8, 5.1, 3.4, "#c9bc9c"),
      line("M-5 4.4H1.2", "#a76348", 0.6),
      svgNode("text", { x: 8, y: 5 }, "Gate"),
    );
    base.append(gate);
  }
}
