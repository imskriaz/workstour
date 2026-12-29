import { DIVISIONS, FLOORS, floorCode } from "../shared/campus.js";
import { LINKS } from "../shared/process.js";
import { text } from "./render-kit.js";
import { lineHallOf } from "../core/line-layout.js";

const majorTransfers = [
  [6, 12],
  [9, 19],
  [11, 12],
  [19, 21],
  [27, 30],
  [31, 33],
  [40, 41],
  [40, 47],
  [46, 47],
  [51, 64],
];
const transfers = majorTransfers
  .map(([source, destination]) =>
    LINKS.find(
      (e) => e.from === source && e.to === destination && e.type === "material",
    ),
  )
  .filter(Boolean);
const facilityLabels = [
  ["power", "Electrical yard"],
  ["boiler", "Boiler house"],
  ["water", "Effluent treatment"],
  ["fire", "Fire pump house"],
  ["logistics", "Loading docks"],
  ["welfare", "Welfare centre"],
  ["solar", "Rooftop solar"],
];

const cream = "#f1f4df",
  mapInk = "#b8c8ba",
  brass = "#f3b966";
const access = "#a6d5b6",
  denied = "#edbc9e",
  mark = "#fff5a8";

export function directory(site, here, grants, player) {
  const { gate: GATE, bounds: LIMIT } = site,
    { bridges } = site.walk,
    siteTransfers =
      site.slug === "park"
        ? transfers
        : LINKS.filter(
            (edge) =>
              edge.type === "register" &&
              site.floor(edge.from) &&
              site.floor(edge.to),
          ).slice(0, 28),
    facilities = facilityLabels
      .map(([id, label]) => [
        site.facilities.find((place) => place.id === id),
        label,
      ])
      .filter(([place]) => place);
  return (c, width, height) => {
    c.save();
    c.scale(width / 1040, height / 680);
    c.fillStyle = "#172f38";
    c.fillRect(0, 0, 1040, 680);
    text(c, "Works Tour", 26, 48, 42, cream, 700);
    text(c, "Visitor directory / " + here, 28, 78, 23, "#bad1c6");
    text(c, "বাংলাদেশ", 845, 51, 26, "#a8c3b4");
    text(c, "E / open walking atlas", 811, 77, 16, brass);
    c.fillStyle = "#344f54";
    c.fillRect(26, 94, 988, 2);
    c.fillRect(531, 108, 2, 547);
    text(c, "Site plan", 28, 131, 23, cream, 700);
    text(c, "Floor access", 556, 131, 23, cream, 700);

    const x = (v) => 40 + ((v - LIMIT.x0) / (LIMIT.x1 - LIMIT.x0)) * 464;
    const z = (v) => 149 + ((v - LIMIT.z0) / (LIMIT.z1 - LIMIT.z0)) * 352;
    function line(points, color, width) {
      c.beginPath();
      c.moveTo(x(points[0][0]), z(points[0][1]));
      for (const [px, pz] of points.slice(1)) c.lineTo(x(px), z(pz));
      c.lineWidth = width;
      c.strokeStyle = color;
      c.stroke();
    }
    c.fillStyle = "#243d42";
    c.fillRect(36, 143, 473, 364);
    c.strokeStyle = "#6c8078";
    c.lineWidth = 1.2;
    c.strokeRect(x(LIMIT.x0), z(LIMIT.z0), 464, 352);
    for (const edge of site.roads.eastWest)
      line(
        [
          [LIMIT.x0, edge],
          [LIMIT.x1, edge],
        ],
        "#677b78",
        11,
      );
    for (const edge of site.roads.northSouth)
      line(
        [
          [edge, LIMIT.z0],
          [edge, LIMIT.z1],
        ],
        "#677b78",
        8,
      );
    line(
      [
        [GATE.x, GATE.z - 6],
        [GATE.x, GATE.z + 6],
      ],
      "#809783",
      7,
    );
    for (const bridge of bridges)
      line(
        [
          [bridge.x0, bridge.z],
          [bridge.x1, bridge.z],
        ],
        "#b2c3b3",
        3,
      );
    for (const d of site.buildings) {
      // The standard storey, or the production hall in its place.
      const hall = lineHallOf(d),
        half = hall?.half ?? 22,
        north = hall?.north ?? -13,
        rect = [
          x(d.x - half),
          z(d.z + north),
          x(half) - x(-half),
          z(13) - z(north),
        ];
      c.fillStyle = d.color;
      c.globalAlpha = 0.46;
      c.fillRect(...rect);
      c.globalAlpha = 1;
      c.strokeStyle = d.color;
      c.lineWidth = 1.35;
      c.strokeRect(...rect);
    }
    for (const { from, to } of siteTransfers) {
      const a = DIVISIONS[FLOORS[from - 1].division - 1],
        b = DIVISIONS[FLOORS[to - 1].division - 1];
      const dx = b.x - a.x,
        dz = b.z - a.z;
      const n = Math.hypot(dx, dz);
      if (n < 1e-6) {
        line(
          [
            [a.x - 8, a.z - 3],
            [a.x + 8, a.z - 3],
          ],
          brass,
          2.15,
        );
        continue;
      }
      const px = a.x + (dx * 16) / n,
        pz = a.z + (dz * 15) / n;
      const tx = b.x - (dx * 19) / n,
        tz = b.z - (dz * 17) / n;
      line(
        [
          [px, pz],
          [tx, tz],
        ],
        brass,
        2.15,
      );
      const dir = Math.atan2(z(tz) - z(pz), x(tx) - x(px));
      c.beginPath();
      c.moveTo(x(tx), z(tz));
      c.lineTo(
        x(tx) - Math.cos(dir - 0.46) * 8,
        z(tz) - Math.sin(dir - 0.46) * 8,
      );
      c.lineTo(
        x(tx) - Math.cos(dir + 0.46) * 8,
        z(tz) - Math.sin(dir + 0.46) * 8,
      );
      c.closePath();
      c.fillStyle = brass;
      c.fill();
    }
    c.textAlign = "center";
    for (const d of site.buildings)
      text(c, d.code, x(d.x), z(d.z + 3), 16, cream, 750);
    for (const [i, [place]] of facilities.entries()) {
      const xx = x(place.x),
        yy = z(place.z) + (place.id === "solar" ? -18 : 0);
      if (place.id === "solar")
        line(
          [
            [place.x, place.z],
            [place.x, place.z - 9.4],
          ],
          place.accent,
          1,
        );
      c.fillStyle = place.accent;
      c.fillRect(xx - 7.5, yy - 7.5, 15, 15);
      text(c, String(i + 1), xx, yy + 4.5, 12, "#132b33", 800);
    }
    c.fillStyle = access;
    c.fillRect(x(GATE.x) - 3.5, z(GATE.z), 7, 9);
    text(c, "N ↑", 488, 167, 14, cream, 700);
    const playerX = x(player.x),
      playerZ = z(player.z);
    c.beginPath();
    c.arc(playerX, playerZ, 7, 0, Math.PI * 2);
    c.lineWidth = 2.5;
    c.strokeStyle = "#152c35";
    c.fillStyle = mark;
    c.fill();
    c.stroke();
    c.textAlign = "left";

    text(c, "●  You are here", 38, 529, 17, mark);
    text(
      c,
      site.slug === "park"
        ? "→  Main material transfers"
        : "→  Register section order",
      231,
      529,
      17,
      brass,
    );
    for (const [i, [place, label]] of facilities.entries()) {
      const xx = 38 + (i % 2) * 244,
        yy = 564 + Math.floor(i / 2) * 27;
      text(c, String(i + 1), xx, yy, 17, place.accent, 800);
      text(c, label, xx + 20, yy, 17, mapInk);
    }

    text(c, "• Assigned", 799, 129, 15, access, 700);
    text(c, "× Locked", 905, 129, 15, denied, 700);
    for (const [i, d] of site.buildings.entries()) {
      const y = 151 + 41.4 * i;
      c.fillStyle = i % 2 === 0 ? "#203a41" : "#293f45";
      c.fillRect(551, y, 468, 38);
      c.fillStyle = d.color;
      c.fillRect(551, y, 4, 38);
      text(c, d.code + "  " + d.short, 564, y + 14, 15, cream, 690);
      for (let n = d.first; n <= d.last; n++) {
        const allowed = grants.includes(n),
          xx = 564 + (n - d.first) * 48.2;
        text(
          c,
          (allowed ? "•" : "×") + floorCode(n),
          xx,
          y + 31,
          15,
          allowed ? access : denied,
          650,
        );
      }
    }
    c.restore();
  };
}
