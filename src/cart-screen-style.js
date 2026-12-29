// Dashboard dimensions are in screen widths until the final canvas pass.
export const MIN_TEXT = 0.024,
  INK = "#173642",
  CREAM = "#f6d49a",
  WHITE = "#ffffff",
  BLUE = "#1c6ea4",
  AMBER = "#f0b13c",
  LAND = "#dfe6d2";

// WCAG contrast with the ink below: open 4.80, locked 5.81, goal 6.73.
// White and cream on the panels give 12.78 and 9.01 respectively.
export const ROOFS = {
  open: { fill: "#55787e", edge: "#395760", ink: WHITE },
  locked: { fill: "#d7dcdc", edge: "#a1adae", ink: "#45525b" },
  goal: { fill: AMBER, edge: "#bd7a1b", ink: INK },
};

export function pixels({ x, y, width, height }, w, h) {
  return { x: x * w, y: y * h, width: width * w, height: height * h };
}

export const overlap = (a, b) =>
  Math.max(0, Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y));

export function block(c, { x, y, width, height }, radius, fill) {
  c.beginPath();
  c.roundRect(x, y, width, height, radius);
  c.fillStyle = fill;
  c.fill();
}

export function font(c, w, size = MIN_TEXT, weight = 700) {
  const px = Math.max(Math.ceil(w * MIN_TEXT), Math.round(size * w));
  c.font = `${weight} ${px}px 'Segoe UI', Arial, sans-serif`;
  return px;
}

// Leave the context set for the measured string. Never compress the glyphs.
export function sizeText(c, w, words, room, size, weight = 700) {
  const min = Math.ceil(w * MIN_TEXT);
  let px = font(c, w, size, weight);
  while (px > min && c.measureText(words).width > room)
    font(c, w, --px / w, weight);
  return c.measureText(words).width;
}

export function fitText(c, w, words, room, size, weight = 700) {
  if (sizeText(c, w, words, room, size, weight) <= room) return words;
  let lo = 0,
    hi = words.length;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (c.measureText(words.slice(0, mid) + "…").width <= room) lo = mid;
    else hi = mid;
  }
  return words.slice(0, lo).trimEnd() + "…";
}

export function lines(c, words, room) {
  const rows = [];
  for (const word of words.split(" ")) {
    const next = rows.at(-1) + " " + word;
    if (rows.length && c.measureText(next).width <= room)
      rows[rows.length - 1] = next;
    else rows.push(word);
  }
  return rows;
}

export function lock(c, x, y, size, ink) {
  c.beginPath();
  c.arc(x, y - size * 0.12, size * 0.31, Math.PI, 2 * Math.PI);
  c.lineWidth = size * 0.15;
  c.strokeStyle = ink;
  c.stroke();
  block(
    c,
    {
      x: x - size * 0.46,
      y: y - size * 0.14,
      width: size * 0.92,
      height: size * 0.66,
    },
    size * 0.12,
    ink,
  );
}

export function line(c, points, width, colour, cap = "round") {
  if (points.length < 2) return;
  c.beginPath();
  for (const [i, [x, y]] of points.entries())
    if (i) c.lineTo(x, y);
    else c.moveTo(x, y);
  c.lineWidth = width;
  c.strokeStyle = colour;
  c.lineJoin = "round";
  c.lineCap = cap;
  c.stroke();
}

function disc(c, x, y, r, fill) {
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fillStyle = fill;
  c.fill();
}

export function puck(c, x, y, heading, r) {
  disc(c, x, y, r * 1.08, "#21405266");
  disc(c, x, y, r, WHITE);
  c.save();
  c.translate(x, y);
  c.rotate(-heading);
  c.beginPath();
  c.moveTo(0, -r * 0.82);
  c.lineTo(r * 0.63, r * 0.58);
  c.lineTo(0, r * 0.32);
  c.lineTo(-r * 0.63, r * 0.58);
  c.closePath();
  c.fillStyle = BLUE;
  c.fill();
  c.restore();
}

export function pin(c, x, y, r) {
  c.beginPath();
  c.moveTo(x, y);
  c.arc(x, y - r * 1.65, r, Math.PI * 0.8, Math.PI * 0.2);
  c.closePath();
  c.lineWidth = r * 0.19;
  c.strokeStyle = WHITE;
  c.stroke();
  c.fillStyle = "#b74425";
  c.fill();
  disc(c, x, y - r * 1.65, r * 0.4, WHITE);
}

// A folded map, drawn at the button's leading edge.
export function mapIcon(c, x, y, s) {
  const folds = [-0.5, -0.17, 0.17, 0.5].map((dx, i) => [
    x + dx * s,
    y + (i % 2 ? -0.46 : -0.3) * s,
  ]);
  const base = folds.map(([x, y]) => [x, y + s * 0.76]);
  for (const i of [1, 2]) line(c, [folds[i], base[i]], s * 0.07, CREAM);
  line(c, [...folds, ...base.reverse(), folds[0]], s * 0.09, CREAM);
}
