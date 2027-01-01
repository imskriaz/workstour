import { buildingMaterials, roofSections } from "../core/building-forms.js";
import { roofLayout } from "./roof-layout.js";
import { frontWindows } from "./facade-layout.js";
import { entranceTrack } from "../core/entrance-track.js";
import { SHELL } from "../core/world.js";
import { H } from "../shared/campus.js";
import { clearOfRoads, keepClear } from "../shared/road-clearance.js";

export function svgNode(name, attributes = {}, text) {
  const node = document.createElementNS("http://www.w3.org/2000/svg", name);
  for (const [key, value] of Object.entries(attributes))
    node.setAttribute(key, value);
  if (text !== undefined) node.textContent = text;
  return node;
}
export const rectangle = (x, y, width, height, fill, extra) =>
  svgNode("rect", { x, y, width, height, fill, ...extra });
export const line = (d, stroke, width, extra) =>
  svgNode("path", { d, fill: "none", stroke, "stroke-width": width, ...extra });
const aabb = (r, fill, extra) =>
  rectangle(r.x0, r.z0, r.x1 - r.x0, r.z1 - r.z0, fill, extra);
const panel = (points, fill, extra) =>
  svgNode("polygon", {
    points: points.map((p) => p.join(",")).join(" "),
    fill,
    ...extra,
  });
const offset = (s, f) =>
  "#" +
  [1, 3, 5]
    .map((i) =>
      Math.round(Math.min(255, parseInt(s.slice(i, i + 2), 16) * f))
        .toString(16)
        .padStart(2, "0"),
    )
    .join("");
export const fallbackHall = {
  x0: -SHELL.hallHalfWidth,
  x1: SHELL.hallHalfWidth,
  z0: -SHELL.hallHalfDepth,
  z1: SHELL.hallHalfDepth,
};
const fallbackForm = {
  hall: fallbackHall,
  eave: {
    ...fallbackHall,
    x0: -SHELL.halfWidth,
    x1: SHELL.halfWidth,
    z0: -SHELL.north,
  },
  canopy: null,
  skin: "masonry",
  roof: "flat",
  rise: 0.35,
};

// The ground plane is the map's metre grid. An oblique parallel projection
// keeps every gate, road, floor and live marker at the same ground coordinates.
function p(x, z, height) {
  return [x - height * 0.29, z - height * 0.64];
}
function slab(group, r, zHeight, tint) {
  const { x0, x1, z0, z1 } = r;
  group.append(
    panel(
      [
        p(x0, z1, zHeight),
        p(x1, z1, zHeight),
        p(x1, z0, zHeight),
        p(x0, z0, zHeight),
      ],
      tint,
    ),
  );
}
function walls(group, r, bottom, top, color) {
  const { x0, x1, z0, z1 } = r;
  group.append(
    panel(
      [p(x1, z0, bottom), p(x1, z1, bottom), p(x1, z1, top), p(x1, z0, top)],
      offset(color, 0.72),
    ),
    panel(
      [p(x0, z1, bottom), p(x1, z1, bottom), p(x1, z1, top), p(x0, z1, top)],
      color,
    ),
  );
}
export function buildingArt(building, detailed) {
  const form = building.form ?? fallbackForm,
    { hall, eave, canopy, rise, roof } = form;
  const material = buildingMaterials[form.skin];
  const { equipment, raised } = roofLayout(form);
  const juteRoof =
    form.profile === "jute-weaving" || form.profile === "jute-workshop";
  const height = (building.last - building.first + 1) * H;
  const aerial = svgNode("g", { class: "map-building-aerial" }),
    layout = svgNode("g", { class: "map-building-plan" });
  const { x0, x1, z0, z1 } = eave;
  aerial.append(
    panel(
      [
        [x0, z0],
        [x1 + height * 0.46, z0 + height * 0.2],
        [x1 + height * 0.46, z1 + height * 0.2],
        [x0, z1],
      ],
      "#62735e",
      { opacity: 0.42 },
    ),
  );
  walls(aerial, hall, 0, height, material.wall);
  const windows = svgNode("g", { class: "map-window-detail" });
  const spans = detailed
    ? frontWindows(form, entranceTrack(building).inside)
    : [];
  for (let n = 0; detailed && n < building.last - building.first + 1; n++) {
    for (const { x, end, bottom, top } of spans) {
      const low = n * H + bottom,
        high = n * H + top;
      windows.append(
        panel(
          [
            p(x, hall.z1, low),
            p(end, hall.z1, low),
            p(end, hall.z1, high),
            p(x, hall.z1, high),
          ],
          "#455e60",
        ),
      );
    }
    windows.append(
      line(
        "M" +
          p(hall.x0, hall.z1, n * H).join(" ") +
          "L" +
          p(hall.x1, hall.z1, n * H).join(" "),
        material.frame,
        0.42,
      ),
    );
  }
  aerial.append(windows);
  if (canopy) slab(aerial, canopy, height - 0.16, material.frame);
  slab(aerial, eave, height, material.roof);
  if (juteRoof) {
    const bays = form.profile === "jute-weaving" ? 4 : 2;
    const pitch = (z1 - z0) / bays;
    const juteRise = form.profile === "jute-weaving" ? 1.15 : 2.05;
    for (let i = 0; i < bays; i++) {
      const a = i === 0 || form.profile === "jute-weaving" ? 0 : juteRise;
      const b =
        form.profile === "jute-weaving" ? juteRise : i === 0 ? juteRise : 0;
      aerial.append(
        panel(
          [
            p(x0, z0 + i * pitch, height + a),
            p(x1, z0 + i * pitch, height + a),
            p(x1, z0 + (i + 1) * pitch, height + b),
            p(x0, z0 + (i + 1) * pitch, height + b),
          ],
          material.roof,
        ),
      );
    }
  } else if (roof === "monitor" || roof === "stepped") {
    walls(aerial, raised, height, height + rise, material.frame);
    slab(aerial, raised, height + rise, offset(material.roof, 1.18));
  } else if (roof === "hip") {
    const mid = (z0 + z1) / 2,
      ridge0 = x0 + 8,
      ridge1 = x1 - 8;
    aerial.append(
      panel(
        [
          p(x0, z1, height),
          p(x1, z1, height),
          p(ridge1, mid, height + rise),
          p(ridge0, mid, height + rise),
        ],
        offset(material.roof, 1.2),
      ),
      panel(
        [p(x1, z0, height), p(x1, z1, height), p(ridge1, mid, height + rise)],
        offset(material.roof, 0.77),
      ),
    );
  } else if (roof !== "flat") {
    const sections = roofSections(roof, rise);
    for (let i = 1; i < sections.length; i++) {
      const [u, a] = sections[i - 1],
        [v, b] = sections[i],
        za = z0 + u * (z1 - z0),
        zb = z0 + v * (z1 - z0);
      aerial.append(
        panel(
          [
            p(x0, za, height + a),
            p(x1, za, height + a),
            p(x1, zb, height + b),
            p(x0, zb, height + b),
          ],
          offset(
            material.roof,
            u === v ? 0.72 : 1 + (0.24 * (a - b)) / Math.max(rise, 0.1),
          ),
        ),
      );
    }
  } else {
    const rim = 0.55;
    slab(
      aerial,
      { x0: x0 + rim, x1: x1 - rim, z0: z0 + rim, z1: z1 - rim },
      height,
      offset(material.roof, 1.18),
    );
  }
  if (canopy) layout.append(aabb(canopy, "#d3c7b0"));
  layout.append(
    aabb(eave, offset(material.roof, 1.36), {
      stroke: "#52695e",
      "stroke-width": 0.6,
    }),
  );
  for (const { kind, x, z, width: w, depth: l, height: h } of equipment) {
    const item = (cx, cy) =>
      kind === "tank"
        ? svgNode("circle", {
            cx,
            cy,
            r: w / 2,
            fill: "#45585c",
            stroke: "#a2afa9",
            "stroke-width": 0.24,
          })
        : rectangle(cx - w / 2, cy - l / 2, w, l, "#aeb8ad", {
            stroke: "#5d716e",
            "stroke-width": 0.27,
          });
    aerial.append(item(...p(x, z, height + h)));
    layout.append(item(x, z));
  }
  return [aerial, layout];
}

function hash(x, y) {
  const k = Math.sin(151.13 * x + 49.17 * y) * 43758.5453;
  return k - Math.floor(k);
}
const greens = [
  "#0c1e25",
  "#0e2129",
  "#0b1c23",
  "#0f242c",
  "#0d2027",
  "#0c1f26",
  "#0e222a",
  "#0b1b22",
  "#10252d",
];
export function landscapeArt(group, box, uid) {
  const defs = svgNode("defs");
  // Subtle blueprint survey grid overlay for machined cartographic texture.
  const grid = svgNode("pattern", {
    id: uid + "-grid",
    width: 240,
    height: 240,
    patternUnits: "userSpaceOnUse",
  });
  grid.append(
    line("M0 0H240M0 0V240", "#48b8d0", 0.9, { opacity: 0.11 }),
    line("M120 0V240M0 120H240", "#48b8d0", 0.5, {
      opacity: 0.055,
      "stroke-dasharray": "4 8",
    }),
  );
  defs.append(grid);
  const wash = svgNode("radialGradient", {
    id: uid + "-wash",
    cx: "50%",
    cy: "46%",
    r: "62%",
  });
  wash.append(
    svgNode("stop", {
      offset: "0%",
      "stop-color": "#1a4250",
      "stop-opacity": 0.28,
    }),
    svgNode("stop", {
      offset: "100%",
      "stop-color": "#050f14",
      "stop-opacity": 0.52,
    }),
  );
  defs.append(wash);
  const coppice = svgNode("g", { id: uid + "-trees" });
  for (const [cx, cy, r] of [
    [2, 4, 4.8],
    [-3, 1, 3.8],
    [0, -3, 4.6],
    [3, 0, 3.9],
    [-2, -2, 3.8],
  ])
    coppice.append(
      svgNode("circle", {
        cx,
        cy,
        r,
        fill: cy > 0 ? "#0e2220" : "#16352e",
        opacity: 0.72,
      }),
    );
  defs.append(coppice);
  group.append(defs);
  const [x, z, w, h] = box,
    spacingX = 240,
    spacingZ = 180;
  group.append(
    rectangle(x - 4000, z - 4000, w + 8000, h + 8000, "#07151b", {
      class: "map-earth",
    }),
  );
  function corner(col, row) {
    return [
      col * spacingX + hash(col, row) * 34 + row * 8,
      row * spacingZ + hash(-col - 1, row) * 26 + col * 4,
    ];
  }
  // Cadastral parcels stay restrained so campus sites, river and roads lead.
  const col0 = Math.floor((x - ((z + h) / spacingZ) * 8) / spacingX) - 3,
    col1 = Math.ceil((x + w - (z / spacingZ) * 8) / spacingX) + 3;
  const row0 = Math.floor((z - col1 * 4) / spacingZ) - 2,
    row1 = Math.ceil((z + h - col0 * 4) / spacingZ) + 2;
  const fields = svgNode("g", { class: "map-fields" }),
    rows = svgNode("g", { class: "map-furrows" }),
    trees = svgNode("g", { class: "map-tree-belts" });
  for (let j = row0; j <= row1; j++)
    for (let i = col0; i <= col1; i++) {
      const pts = [
        corner(i, j),
        corner(i + 1, j),
        corner(i + 1, j + 1),
        corner(i, j + 1),
      ];
      if (
        pts[2][0] < x - 170 ||
        pts[0][0] > x + w + 170 ||
        pts[2][1] < z - 170 ||
        pts[0][1] > z + h + 170
      )
        continue;
      const seed = hash(i + 9, j - 18),
        color = greens[Math.floor(seed * greens.length)];
      fields.append(
        panel(pts, color, {
          stroke: "#183640",
          "stroke-width": 0.9,
          opacity: 0.9,
        }),
      );
      if (seed < 0.24) {
        const [a, b] = pts;
        for (let n = 0; n < 6; n++) {
          const t = (n + seed) / 6,
            v = 0.7 + hash(i + n, j) * 0.55,
            tx = a[0] + t * (b[0] - a[0]),
            tz = a[1] + t * (b[1] - a[1]);
          if (!clearOfRoads(keepClear(), tx, tz, 9.6 * v)) continue;
          trees.append(
            svgNode("use", {
              href: "#" + uid + "-trees",
              transform: "translate(" + tx + " " + tz + ") scale(" + v + ")",
            }),
          );
        }
      }
    }
  group.append(
    fields,
    rows,
    rectangle(
      x - 4000,
      z - 4000,
      w + 8000,
      h + 8000,
      "url(#" + uid + "-grid)",
      {
        class: "map-survey-grid",
        "pointer-events": "none",
      },
    ),
    trees,
    rectangle(
      x - 4000,
      z - 4000,
      w + 8000,
      h + 8000,
      "url(#" + uid + "-wash)",
      {
        class: "map-vignette",
        "pointer-events": "none",
      },
    ),
  );
}
