import { buildingMaterials, roofSections } from "../core/building-forms.js";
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
  for (let n = 0; detailed && n < building.last - building.first + 1; n++) {
    const low = n * H + (form.skin === "service" ? 3.6 : 1.5),
      high = n * H + (form.skin === "service" ? 4.65 : 3.68);
    for (let x = hall.x0 + 1; x < hall.x1 - 1; x += material.size) {
      const end = Math.min(x + material.size * material.window, hall.x1 - 0.4);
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
    const raised =
      roof === "monitor"
        ? { x0: x0 + 2, x1: x1 - 2, z0: -3.5, z1: 3.5 }
        : { x0: x1 - 14, x1: x1 - 1.5, z0: -11.9, z1: 6.8 };
    walls(aerial, raised, height, height + rise, material.frame);
    slab(aerial, raised, height + rise, offset(material.roof, 1.18));
  } else if (roof === "hip") {
    const mid = (z0 + z1) / 2,
      ridge0 = x0 + (z1 - z0) * 0.26,
      ridge1 = x1 - (z1 - z0) * 0.26;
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
  return [aerial, layout];
}

function hash(x, y) {
  const k = Math.sin(151.13 * x + 49.17 * y) * 43758.5453;
  return k - Math.floor(k);
}
const greens = [
  "#1a2e30",
  "#17292c",
  "#1e3434",
  "#152629",
  "#213736",
  "#182b2e",
  "#1c3132",
  "#16282a",
  "#1f3535",
];
export function landscapeArt(group, box, uid) {
  const defs = svgNode("defs");
  // Subtle blueprint survey grid overlay for machined cartographic texture.
  const grid = svgNode("pattern", {
    id: uid + "-grid",
    width: 120,
    height: 120,
    patternUnits: "userSpaceOnUse",
  });
  grid.append(
    line("M0 0H120M0 0V120", "#4bb8cc", 0.9, { opacity: 0.1 }),
    line("M60 0V120M0 60H120", "#4bb8cc", 0.5, {
      opacity: 0.055,
      "stroke-dasharray": "4 6",
    }),
  );
  defs.append(grid);
  // Subtle topographic shading gradients for parcel depth.
  for (let i = 0; i < 3; i++) {
    const pattern = svgNode("pattern", {
      id: uid + "-furrow" + i,
      width: 14 + i * 4,
      height: 14 + i * 4,
      patternUnits: "userSpaceOnUse",
      patternTransform: "rotate(" + [-18, 36, 72][i] + ")",
    });
    pattern.append(line("M0 0V28", "#6cc4d4", 0.85, { opacity: 0.075 }));
    defs.append(pattern);
  }
  const wash = svgNode("radialGradient", {
    id: uid + "-wash",
    cx: "50%",
    cy: "48%",
    r: "65%",
  });
  wash.append(
    svgNode("stop", {
      offset: "0%",
      "stop-color": "#28505a",
      "stop-opacity": 0.24,
    }),
    svgNode("stop", {
      offset: "100%",
      "stop-color": "#061116",
      "stop-opacity": 0.55,
    }),
  );
  defs.append(wash);
  const coppice = svgNode("g", { id: uid + "-trees" });
  for (const [cx, cy, r] of [
    [2, 4, 5.1],
    [-3, 1, 4.1],
    [0, -3, 5],
    [3, 0, 4.2],
    [-2, -2, 4.1],
  ])
    coppice.append(
      svgNode("circle", {
        cx,
        cy,
        r,
        fill: cy > 0 ? "#122624" : "#22463d",
        opacity: 0.9,
      }),
    );
  defs.append(coppice);
  group.append(defs);
  const [x, z, w, h] = box,
    spacingX = 208,
    spacingZ = 153;
  group.append(
    rectangle(x - 4000, z - 4000, w + 8000, h + 8000, "#0c1b20", {
      class: "map-earth",
    }),
  );
  function corner(col, row) {
    return [
      col * spacingX + hash(col, row) * 66 + row * 13,
      row * spacingZ + hash(-col - 1, row) * 49 + col * 5,
    ];
  }
  // Fields share their boundaries. Narrow cadastral seams and tree belts follow
  // the plot edges instead of cutting across factory parcels.
  const col0 = Math.floor((x - ((z + h) / spacingZ) * 13) / spacingX) - 3,
    col1 = Math.ceil((x + w - (z / spacingZ) * 13) / spacingX) + 3;
  const row0 = Math.floor((z - col1 * 5) / spacingZ) - 2,
    row1 = Math.ceil((z + h - col0 * 5) / spacingZ) + 2;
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
          stroke: "#29464a",
          "stroke-width": 1.6,
          opacity: 0.92,
        }),
      );
      if (seed < 0.65)
        rows.append(
          panel(
            pts,
            "url(#" + uid + "-furrow" + (Math.floor(seed * 13) % 3) + ")",
          ),
        );
      if (seed < 0.36) {
        const [a, b] = pts;
        for (let n = 0; n < 8; n++) {
          const t = (n + seed) / 8,
            v = 0.72 + hash(i + n, j) * 0.62,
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
