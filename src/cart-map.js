// The drawing of the car's map: ground, roads, plates, names, car and goal.
import { parkRiver } from "../core/park-region.js";
import { fit, GATE } from "./cart-map-plan.js";
import {
  LAND,
  WHITE,
  INK,
  BLUE,
  NAME_INK,
  ROOFS,
  block,
  font,
  line,
  lines,
  lock,
  overlap,
  pin,
  pixels,
  puck,
  sizeText,
} from "./cart-screen-style.js";

export const PUCK = 0.024;

function ground(c, w, h, plan, project, metre, live) {
  c.fillStyle = LAND;
  c.fillRect(0, 0, w, h);
  if (plan.plot) {
    const { x0, x1, z0, z1 } = plan.plot,
      [x, y] = project({ x: x0, z: z0 });
    block(
      c,
      { x, y, width: (x1 - x0) * metre, height: (z1 - z0) * metre },
      8,
      "#122a33",
    );
  } else {
    line(
      c,
      parkRiver.centre.map(([x, z]) => project({ x, z })),
      parkRiver.width * metre,
      "#1d4b59",
    );
  }
  const roads = plan.roads.map((path) => path.map(project)),
    width = Math.max(w * 0.006, metre * (plan.plot ? 8 : 26));
  const cap = plan.plot ? "butt" : "round";
  for (const path of roads) line(c, path, width + w * 0.003, "#1d3c47", cap);
  for (const path of roads) line(c, path, width, "#2c505e", cap);

  const past = live.behind?.map(project) ?? [],
    next = [live.pose, ...live.route].map(project),
    stroke = w * 0.01;
  for (const path of [past, next]) line(c, path, stroke + w * 0.005, INK);
  line(c, past, stroke, "#5e7f8c");
  line(c, next, stroke, BLUE);
}

// The car can stand on a campus's plate: its code moves to the wider side.
function beside(w, { key }, { x, y, width, height }, [px, py]) {
  const r = w * PUCK,
    left = px - r - x,
    right = x + width - px - r,
    room = Math.max(left, right),
    apart = Math.abs(py - y - height / 2) > r + w * 0.014;
  if (!key.startsWith("campus/") || apart || room > width || room < w * 0.032)
    return [x + width / 2, width];
  return [left > right ? x + room / 2 : x + width - room / 2, room];
}

function roof(c, w, place, box, live, car) {
  const { key, code, name } = place,
    { x, y, width, height } = box,
    [cx, room] = beside(w, place, box, car),
    cy = y + height / 2,
    goal = key === live.goal,
    locked = key !== GATE && !live.open(key),
    tone = goal ? ROOFS.goal : locked ? ROOFS.locked : ROOFS.open,
    gate = key === GATE,
    radius = gate ? height / 2 : w * 0.005;
  block(c, { ...box, x: x + 2, y: y + 4 }, radius, tone.edge);
  block(c, box, radius, gate && !goal ? INK : tone.fill);
  if (key === live.here || gate) {
    c.lineWidth = 3;
    c.strokeStyle = gate ? WHITE : BLUE;
    c.stroke();
  }
  c.fillStyle = tone.ink;
  if (gate) {
    font(c, w, 0.026);
    c.fillText(code, cx, cy);
    return;
  }
  const small = font(c, w, undefined, 600),
    rows = lines(c, name.replace(/ \(.*\)/, ""), width - 10),
    badge = locked ? w * 0.017 : 0,
    showName =
      !key.startsWith("campus/") &&
      height >= w * 0.044 + rows.length * small * 1.12 + badge &&
      rows.every((row) => c.measureText(row).width <= width - 10),
    dy = showName ? rows.length * small * 1.12 : 0;
  if (locked)
    lock(
      c,
      cx,
      cy - (dy + Math.min(height - badge, w * 0.037)) / 2,
      badge * 0.8,
      tone.ink,
    );
  sizeText(
    c,
    w,
    code,
    room - 3,
    Math.min(0.038, ((height - badge) * 0.76) / w),
  );
  c.fillText(code, cx, cy + (badge - dy) / 2);
  if (showName) {
    font(c, w, undefined, 600);
    rows.forEach((row, i) =>
      c.fillText(row, cx, cy + (badge - dy) / 2 + small * (1.45 + i * 1.12)),
    );
  }
}

// Try a complete name on each side, then wrap at a word boundary. Reserve
// the halo too, so adjoining labels never share a pixel.
function nameBeside(c, w, h, places, boxes, taken) {
  const px = font(c, w, undefined, 600),
    gap = px * 0.25;
  c.fillStyle = NAME_INK;
  c.strokeStyle = INK;
  c.lineWidth = px * 0.25;
  c.lineJoin = "round";
  for (const [i, { name }] of places.entries()) {
    const { x, y, width, height } = boxes[i];
    for (const rows of [[name], lines(c, name, w * 0.165)]) {
      const bw = Math.max(...rows.map((s) => c.measureText(s).width)) + gap,
        bh = rows.length * px * 1.1 + gap,
        left = x + (width - bw) / 2,
        top = y + (height - bh) / 2,
        spot = [
          [left, y + height + gap],
          [left, y - bh - gap],
          [x + width + gap, top],
          [x - bw - gap, top],
        ]
          .map(([x, y]) => ({ x, y, width: bw, height: bh }))
          .find(
            (b) =>
              b.x > gap &&
              b.x + bw < w - gap &&
              b.y > gap &&
              b.y + bh < h - gap &&
              taken.every((other) => !overlap(b, other)),
          );
      if (!spot) continue;
      taken.push(spot);
      rows.forEach((row, j) => {
        const cx = spot.x + bw / 2,
          cy = spot.y + gap / 2 + (j + 0.5) * px * 1.1;
        c.strokeText(row, cx, cy);
        c.fillText(row, cx, cy);
      });
      break;
    }
  }
}

// At rest on the park map the whole campus may be smaller than the puck.
function carPosition(point, places, boxes, live, r, panels, w, h) {
  const home = boxes[places.findIndex((p) => p.key === live.here)];
  if (!home || live.route.length || live.behind) return point;
  const { x, y, width, height } = home,
    gap = r * 1.22,
    cx = x + width / 2,
    cy = y + height / 2;
  const taken = [...boxes, ...panels];
  return (
    [
      [cx, y + height + gap],
      [x - gap, cy],
      [x + width + gap, cy],
      [cx, y - gap],
    ]
      .filter(([x, y]) => x > r && x < w - r && y > r && y < h - r)
      .map(([x, y]) => ({
        point: [x, y],
        cost: taken.reduce(
          (sum, b) =>
            sum +
            overlap(b, { x: x - r, y: y - r, width: 2 * r, height: 2 * r }),
          0,
        ),
      }))
      .sort((a, b) => a.cost - b.cost)[0]?.point ?? point
  );
}

export function paintMap(c, w, h, view, area, places, panels) {
  font(c, w);
  const { plan, shown, live } = view,
    at = fit(shown ?? plan.bounds, area, w / h),
    project = ({ x, z }) => [at.x(x) * w, at.y(z) * h],
    boxes = places.map(({ cell, code }) => {
      const box = pixels(cell, w, h);
      const extra = Math.max(0, c.measureText(code).width + 3 - box.width);
      box.x -= extra / 2;
      box.width += extra;
      return box;
    }),
    r = w * PUCK,
    [x, y] = carPosition(
      project(live.pose),
      places,
      boxes,
      live,
      r,
      panels,
      w,
      h,
    ),
    taken = [
      ...boxes,
      ...panels,
      { x: x - r, y: y - r, width: 2 * r, height: 2 * r },
    ];
  ground(c, w, h, plan, project, at.scale * w, live);
  c.textAlign = "center";
  places.forEach((place, i) => roof(c, w, place, boxes[i], live, [x, y]));
  const goal = boxes[places.findIndex((p) => p.key === live.goal)];
  if (goal) {
    const size = w * 0.014,
      cx = goal.x + goal.width / 2,
      cy = goal.y + goal.height / 2,
      options = [
        [cx, goal.y],
        [goal.x + goal.width + size * 1.25, cy + size],
        [goal.x - size * 1.25, cy + size],
        [cx, goal.y + goal.height + 3 * size],
      ].map(([x, y]) => ({
        x: x - size * 1.1,
        y: y - size * 2.8,
        width: size * 2.2,
        height: size * 2.8,
      })),
      spot =
        options.find(
          (b) =>
            b.y > 0 && b.y + b.height < h && taken.every((o) => !overlap(b, o)),
        ) ?? options[0];
    pin(c, spot.x + size * 1.1, spot.y + spot.height, size);
    taken.push(spot);
  }
  if (!plan.plot) nameBeside(c, w, h, places, boxes, taken);
  puck(c, x, y, live.pose.heading, r);
}
