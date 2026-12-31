import { clamp } from "../core/math.js";
import { fit } from "./cart-map-plan.js";
import { paintMap, PUCK } from "./cart-map.js";
import {
  AMBER,
  INK,
  WHITE,
  CREAM,
  block,
  fitText,
  font,
  lines,
  lock,
  mapIcon,
  overlap,
  pixels,
  sizeText,
} from "./cart-screen-style.js";

// Map features sit between the controls, while the ground fills the display.
const REACH = 0.022,
  GAP = 0.012,
  ROW = 0.124,
  TOP = { x: GAP, y: 0.018, width: 1 - 2 * GAP, height: 0.095 },
  ZOOM = { ...TOP, x: 0.76, width: 1 - GAP - 0.76 },
  CONFIRM_YES = { x: 0.695, y: TOP.y, width: 0.125, height: TOP.height },
  CONFIRM_NO = {
    x: 0.832,
    y: TOP.y,
    width: 1 - GAP - 0.832,
    height: TOP.height,
  },
  DISTANCE = { x: GAP, y: 0.885, width: 0.19, height: 0.095 },
  MAP = { x: GAP, y: 0.132, width: 1 - 2 * GAP, height: 0.848 };

function contains({ x, y, width, height }, u, v) {
  return u >= x && u <= x + width && v >= y && v <= y + height;
}

// Keep the selected roof visible, then minimise the area of other roofs
// under the card. Try both sides as well as above and below.
function floorLabel(view, aspect, cell, others) {
  const floors = view.floors.keys,
    at = fit(view.plan.bounds, MAP, aspect),
    route = view.live
      ? [view.live.pose, ...view.live.route].map((p) => ({
          x: at.x(p.x),
          y: at.y(p.z),
        }))
      : [],
    car = route[0] && {
      x: route[0].x - PUCK,
      y: route[0].y - PUCK * aspect,
      width: 2 * PUCK,
      height: 2 * PUCK * aspect,
    },
    paths = route.slice(1).map(({ x, y }, i) => ({
      x: Math.min(x, route[i].x) - 0.008,
      y: Math.min(y, route[i].y) - 0.008 * aspect,
      width: Math.abs(x - route[i].x) + 0.016,
      height: Math.abs(y - route[i].y) + 0.016 * aspect,
    }));
  const named = floors.length <= 4,
    cols = named ? 1 : 3,
    width = named ? 0.425 : 0.414,
    height = ROW * Math.ceil(floors.length / cols) + GAP * 2,
    step = (width - 2 * GAP) / cols,
    cx = cell.x + cell.width / 2,
    cy = cell.y + cell.height / 2,
    cost = (box) =>
      (contains(box, cx, cy) ? 1 : 0) +
      overlap(box, cell) * 10 +
      (car && overlap(box, car) ? 0.25 : 0) +
      paths.reduce((sum, b) => sum + overlap(box, b), 0) * 2 +
      others.reduce((sum, b) => sum + overlap(box, b), 0),
    [{ label }] = [0.5, 0, 1]
      .flatMap((t) => {
        const x = cell.x + (cell.width - width) * t,
          y = cell.y + (cell.height - height) * t;
        return [
          [cell.x + cell.width + GAP, y],
          [cell.x - width - GAP, y],
          [x, cell.y + cell.height + GAP],
          ...(car && t === 0.5
            ? [
                [car.x + car.width + GAP, cell.y + cell.height + GAP],
                [car.x - width - GAP, cell.y + cell.height + GAP],
              ]
            : []),
          [x, cell.y - height - GAP],
        ];
      })
      .map(([x, y]) => ({
        x: clamp(x, MAP.x, 1 - GAP - width),
        y: clamp(y, MAP.y, 0.98 - height),
        width,
        height,
      }))
      .map((label) => ({ label, cost: cost(label) }))
      .sort((a, b) => a.cost - b.cost);
  return floors.map(([key, code, tone, name], i) => ({
    key,
    code,
    tone,
    name: named ? name : "",
    caption: [code, name].filter(Boolean).join(" · "),
    card: label,
    cell: {
      x: label.x + GAP + (i % cols) * step,
      y: label.y + GAP + Math.floor(i / cols) * ROW,
      width: step,
      height: ROW,
    },
  }));
}

// Reserve room beneath the route for the remaining distance.
function mapArea(view) {
  return Number.isFinite(view.left)
    ? { ...MAP, height: DISTANCE.y - MAP.y - 0.02 }
    : MAP;
}

export function screenLayout(view, aspect) {
  const places = view.plan
      .places(mapArea(view), aspect, view.shown)
      .map((place) => ({ ...place, place: true })),
    at = view.floors && places.find((p) => p.key === view.floors.of),
    floors = at
      ? floorLabel(
          view,
          aspect,
          at.cell,
          places.filter((p) => p !== at).map((p) => p.cell),
        )
      : [],
    card = floors[0]?.card;
  return [
    ...(view.confirm
      ? [
          {
            key: "confirm/yes",
            caption: "Go",
            tone: "confirm",
            cell: CONFIRM_YES,
          },
          {
            key: "confirm/no",
            caption: "Cancel",
            tone: "cancel",
            cell: CONFIRM_NO,
          },
        ]
      : view.zoom
        ? [{ key: view.zoom[0], caption: view.zoom[1], cell: ZOOM }]
        : []),
    ...floors,
    ...places.filter(
      ({ cell }) =>
        !card ||
        (!contains(card, cell.x + cell.width / 2, cell.y + cell.height / 2) &&
          overlap(card, cell) < cell.width * cell.height * 0.5),
    ),
  ];
}

export function keyAt(layout, u, v, aspect) {
  let best = null,
    least = REACH;
  for (const item of layout) {
    if (!item.place) {
      if (contains(item.cell, u, v)) return item;
      continue;
    }
    const { x, y, width, height } = item.cell,
      du = Math.max(x - u, 0, u - x - width),
      dv = Math.max(y - v, 0, v - y - height) / aspect,
      away = Math.hypot(du, dv);
    if (away < least) {
      best = item;
      least = away;
    }
  }
  const card = layout.find((item) => item.card)?.card;
  if (card && contains(card, u, v)) return null;
  return best;
}

function panel(c, w, box, fill = INK, rim = "#48b8d055") {
  block(c, { ...box, y: box.y + w * 0.002 }, w * 0.008, "#02090c66");
  block(c, box, w * 0.008, fill);
  if (rim && c.stroke) {
    c.lineWidth = Math.max(1, w * 0.0018);
    c.strokeStyle = rim;
    c.stroke();
  }
}

// Measure first so park names can use the space left beside each panel.
function caption(c, w, box, words, size, colour) {
  const pad = w * 0.019,
    label = fitText(c, w, words, box.width - 2 * pad, size);
  box.width = c.measureText(label).width + 2 * pad;
  return { box, label, colour, style: c.font };
}

function paintFloor(c, w, h, { cell, code, name, tone }) {
  const box = pixels(cell, w, h),
    { x, y, width, height } = box,
    locked = tone === "locked",
    selected = tone === "on",
    ink = selected ? INK : locked ? CREAM : WHITE,
    cy = y + height / 2,
    pad = w * (name ? 0.01 : 0.006),
    badge = locked ? w * 0.024 : 0;
  block(
    c,
    { x: x + 2, y: y + 2, width: width - 4, height: height - 4 },
    w * 0.009,
    selected ? CREAM : locked ? INK : "#30535e",
  );
  c.fillStyle = ink;
  if (locked) lock(c, x + width - pad - badge / 2, cy, badge * 0.83, ink);
  const codeWidth = name ? w * 0.101 : width - 2 * pad - badge;
  sizeText(c, w, code, codeWidth, 0.028);
  c.textAlign = name ? "left" : "center";
  c.fillText(code, x + pad + (name ? 0 : codeWidth / 2), cy);
  if (!name) return;
  const left = codeWidth + 2 * pad,
    room = width - left - pad - badge,
    px = font(c, w, undefined, 600),
    rows = lines(c, name, room);
  const first = rows.shift();
  c.fillText(
    fitText(c, w, first, room, undefined, 600),
    x + left,
    cy - (rows.length ? px * 0.58 : 0),
  );
  if (rows.length)
    c.fillText(
      fitText(c, w, rows.join(" "), room, undefined, 600),
      x + left,
      cy + px * 0.58,
    );
}

export function paintScreen(c, w, h, view, layout) {
  c.save();
  c.textBaseline = "middle";
  const area = mapArea(view),
    zoom = layout.find((item) => item.key.startsWith("zoom/")),
    confirms = layout.filter((item) => item.key.startsWith("confirm/")),
    floors = layout.filter((item) => item.card),
    // A card removes covered keys from the hit list, but the roofs remain.
    places = floors.length
      ? view.plan.places(area, w / h, view.shown)
      : layout.filter((item) => item.place),
    top = pixels(TOP, w, h),
    panels = [top],
    labels = [];
  if (confirms.length) {
    top.width = (CONFIRM_YES.x - 2 * GAP) * w;
    for (const btn of confirms) panels.push(pixels(btn.cell, w, h));
  } else if (zoom) {
    top.width = (zoom.cell.x - 2 * GAP) * w;
    panels.push(pixels(zoom.cell, w, h));
  }
  labels.push(caption(c, w, top, view.title, 0.036, CREAM));
  if (Number.isFinite(view.left)) {
    const distance = pixels(DISTANCE, w, h);
    panels.push(distance);
    labels.push(
      caption(
        c,
        w,
        distance,
        (view.left / 1000).toFixed(1) + " km",
        0.031,
        WHITE,
      ),
    );
  }
  paintMap(c, w, h, view, area, places, panels);
  c.textAlign = "left";
  for (const { box, label, colour, style } of labels) {
    panel(c, w, box);
    c.font = style;
    c.fillStyle = colour;
    c.fillText(label, box.x + w * 0.019, box.y + box.height / 2);
  }
  if (confirms.length) {
    c.textAlign = "center";
    for (const [i, btn] of confirms.entries()) {
      const box = panels[1 + i],
        yes = btn.tone === "confirm";
      panel(c, w, box, yes ? AMBER : "#173440", yes ? AMBER : "#48b8d066");
      sizeText(c, w, btn.caption, box.width - w * 0.02, 0.026);
      c.fillStyle = yes ? INK : WHITE;
      c.fillText(btn.caption, box.x + box.width / 2, box.y + box.height / 2);
    }
    c.textAlign = "left";
  } else if (zoom) {
    const box = panels[1],
      cy = box.y + box.height / 2;
    panel(c, w, box);
    mapIcon(c, box.x + w * 0.028, cy, w * 0.026);
    c.fillStyle = WHITE;
    c.fillText(
      fitText(c, w, zoom.caption, box.width - w * 0.068, 0.025),
      box.x + w * 0.052,
      cy,
    );
  }
  if (floors.length) {
    panel(c, w, pixels(floors[0].card, w, h));
    for (const floor of floors) paintFloor(c, w, h, floor);
  }
  c.restore();
}
