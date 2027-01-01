import { buildingFloorCodes } from "../shared/campus.js";
import { lineHallOf } from "../core/line-layout.js";
import { text } from "./render-kit.js";

// The site plan at a campus gate, as a factory paints one: a white board with
// the roads, the buildings and where the reader stands. What a visitor's pass
// opens and how material moves are in the atlas, one click on the board away.
const WIDTH = 1040,
  HEIGHT = 680;
const PLAN = { x: 30, y: 104, width: 500, height: 546 };
const LIST = { x: 560, y: 112, width: 450, row: 54 };
const paint = Object.freeze({
  board: "#f4f3ec",
  band: "#1f5a46",
  ink: "#24343a",
  quiet: "#56676b",
  grass: "#d5dfc4",
  road: "#a9aeac",
  building: "#fdfcf7",
  here: "#c0392b",
});

export function directory(site, at) {
  const { bounds } = site,
    wide = bounds.x1 - bounds.x0,
    long = bounds.z1 - bounds.z0,
    scale = Math.min(PLAN.width / wide, PLAN.height / long),
    left = PLAN.x + (PLAN.width - wide * scale) / 2,
    top = PLAN.y + (PLAN.height - long * scale) / 2,
    x = (v) => left + (v - bounds.x0) * scale,
    z = (v) => top + (v - bounds.z0) * scale;
  return (c, width, height) => {
    c.save();
    c.scale(width / WIDTH, height / HEIGHT);
    const block = (colour, ...rect) => {
      c.fillStyle = colour;
      c.fillRect(...rect);
    };
    block(paint.board, 0, 0, WIDTH, HEIGHT);
    block(paint.band, 0, 0, WIDTH, 78);
    text(c, "সাইট প্ল্যান  /  Site plan", 30, 53, 38, "#ffffff", 700);

    block(paint.grass, x(bounds.x0), z(bounds.z0), wide * scale, long * scale);
    for (const road of site.roads?.eastWest ?? [])
      block(paint.road, x(bounds.x0), z(road) - 5, wide * scale, 10);
    for (const road of site.roads?.northSouth ?? [])
      block(paint.road, x(road) - 4, z(bounds.z0), 8, long * scale);
    for (const d of site.buildings) {
      // The standard storey, or the production hall in its place.
      const hall = lineHallOf(d),
        half = hall?.half ?? 22,
        north = hall?.north ?? -13,
        rect = [
          x(d.x - half),
          z(d.z + north),
          2 * half * scale,
          (13 - north) * scale,
        ];
      block(paint.building, ...rect);
      c.strokeStyle = paint.ink;
      c.lineWidth = 2;
      c.strokeRect(...rect);
      c.textAlign = "center";
      text(
        c,
        d.code,
        x(d.x),
        z(d.z + (13 + north) / 2) + 6,
        18,
        paint.ink,
        700,
      );
    }
    c.beginPath();
    c.arc(x(at.x), z(at.z), 9, 0, Math.PI * 2);
    c.fillStyle = paint.here;
    c.fill();
    c.textAlign = "left";

    // The rows close up on a campus of many buildings.
    const room = HEIGHT - LIST.y - 60,
      row = Math.min(LIST.row, room / site.buildings.length);
    for (const [i, d] of site.buildings.entries()) {
      const y = LIST.y + row * (i + 0.5),
        size = Math.min(23, row * 0.5);
      text(c, d.code, LIST.x, y, size, paint.band, 700);
      text(c, d.short, LIST.x + 62, y, size, paint.ink, 600);
      c.textAlign = "right";
      text(
        c,
        buildingFloorCodes(d),
        LIST.x + LIST.width,
        y,
        size * 0.85,
        paint.quiet,
        500,
      );
      c.textAlign = "left";
    }
    c.beginPath();
    c.arc(LIST.x + 9, HEIGHT - 33, 9, 0, Math.PI * 2);
    c.fillStyle = paint.here;
    c.fill();
    text(
      c,
      "আপনি এখানে  /  You are here",
      LIST.x + 28,
      HEIGHT - 26,
      21,
      paint.ink,
      600,
    );
    c.restore();
  };
}
