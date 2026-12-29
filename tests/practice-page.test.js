import assert from "node:assert/strict";
import test from "node:test";
import { objectKinds } from "../core/object-kinds.js";
import { columnWidths, pageTable } from "../src/practice-page.js";

const measure = (s) => s.length * 10;

test("a record in columns is set out as a table that fills its page", () => {
  let tables = 0;
  for (const { id, page } of objectKinds.all()) {
    const rows = page && pageTable(page);
    if (!rows) continue;
    tables++;
    const widths = columnWidths(rows, measure, 1000);
    assert.equal(widths.length, rows[0].length, id);
    assert.ok(Math.abs(widths.reduce((a, b) => a + b) - 1000) < 0.001, id);
    // Two lines of a cell are what a row holds.
    rows.forEach((cells) =>
      cells.forEach((cell, i) =>
        assert.ok(
          Math.max(...cell.split(/\s+/).map(measure)) <= widths[i] * 1.6,
          `${id}: ${cell}`,
        ),
      ),
    );
  }
  assert.ok(tables > 20);
});

test("a form of loose lines is not forced into columns", () => {
  assert.equal(pageTable(objectKinds.get("material-gate-pass").page), null);
  assert.equal(pageTable(objectKinds.get("incident-note").page), null);
});

test("a blank is an empty cell", () => {
  assert.deepEqual(
    pageTable({ heading: "A · B · C", lines: ["x · ___ · y"] }),
    [
      ["A", "B", "C"],
      ["x", "", "y"],
    ],
  );
});
