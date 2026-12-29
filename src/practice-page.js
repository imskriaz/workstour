// The practice page on a record's card, set out as the form it is: columns
// under their headings with ruled rows left to fill in, or plain lines.
import { PRACTICE_MARK } from "../core/record-pages.js";
import { text, wrap } from "./render-kit.js";

const INK = "#233a34",
  RULE = "#b9b196",
  HEAD = "#e8dfc0";
// A blank written as a run of underscores is an empty cell in a table.
const cellsOf = (line) =>
  line.split(" · ").map((cell) => (/^_+$/.test(cell) ? "" : cell));

export function pageTable({ heading, lines }) {
  const rows = [heading, ...lines].map(cellsOf);
  return rows[0].length > 2 && rows.every((r) => r.length === rows[0].length)
    ? rows
    : null;
}

// Columns take their share of the width from their longest cell. Short ones
// keep room for a word, and a long one wraps.
export function columnWidths(rows, measure, total) {
  const need = rows[0].map((_, i) =>
      Math.min(
        Math.max(...rows.map((r) => measure(r[i])), total * 0.08),
        total / 3,
      ),
    ),
    sum = need.reduce((a, b) => a + b, 0);
  return need.map((n) => (n / sum) * total);
}

// `unit` is the height of the whole card, so that type keeps one size.
export function drawPracticePage(c, page, x, y, w, h, unit) {
  c.fillStyle = "#f6f1dc";
  c.fillRect(x, y, w, h);
  const pad = w * 0.022,
    left = x + pad,
    width = w - 2 * pad;
  text(c, PRACTICE_MARK, left, y + unit * 0.05, unit * 0.034, "#9b2c22", 700);
  const rows = pageTable(page);
  let at = y + unit * 0.08;
  if (!rows) {
    at += unit * 0.035;
    for (const line of [page.heading, ...page.lines])
      at =
        wrap(c, line, left, at, width, unit * 0.034, unit * 0.045, INK, 2) +
        unit * 0.012;
    return;
  }
  const px = unit * 0.031,
    gap = unit * 0.012,
    // As many two-line rows as fit, stretched to the foot of the page.
    room = y + h - pad - at,
    count = Math.floor(room / (unit * 0.088)),
    row = room / count;
  c.font = `500 ${px}px 'Segoe UI',Arial,sans-serif`;
  const widths = columnWidths(
    rows,
    (s) => c.measureText(s).width + 2 * gap,
    width,
  );
  c.fillStyle = HEAD;
  c.fillRect(left, at, width, row);
  c.fillStyle = RULE;
  const line = Math.max(1, unit * 0.0025);
  for (let i = 0; i <= count; i++) c.fillRect(left, at + i * row, width, line);
  let edge = left;
  for (const [i, wide] of widths.entries()) {
    c.fillStyle = RULE;
    c.fillRect(edge, at, line, count * row);
    for (const [n, cells] of rows.slice(0, count).entries())
      wrap(
        c,
        cells[i],
        edge + gap,
        at + n * row + unit * 0.038,
        wide - 2 * gap,
        px,
        px * 1.12,
        INK,
        2,
      );
    edge += wide;
  }
  c.fillStyle = RULE;
  c.fillRect(edge, at, line, count * row + line);
}
