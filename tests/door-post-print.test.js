import assert from "node:assert/strict";
import test from "node:test";
import { Group } from "three";
import { createFloorEntryRegister } from "../core/floor-entry-register.js";
import { siteOf } from "../shared/site.js";
import { doorPostFixtures } from "../src/door-post-fixtures.js";
import { disposeGroup } from "../src/render-kit.js";

const site = siteOf("visitor-centre"),
  entry = site.floors.find(({ code }) => code === "C23F1"),
  office = site.floors.find(({ code }) => code === "C23F2");

function paper(t, floor, book) {
  globalThis.document = {
    createElement() {
      const canvas = { text: [], rules: [] };
      const context = {
        save() {},
        restore() {},
        fillRect(x, y, w, h) {
          if (x || y || w !== canvas.width || h !== canvas.height) return;
          canvas.background = this.fillStyle;
          canvas.text.length = canvas.rules.length = 0;
        },
        beginPath() {},
        moveTo(_x, y) {
          this.ruleY = y;
        },
        lineTo() {},
        stroke() {
          canvas.rules.push(this.ruleY);
        },
        fillText(value, x, y, maxWidth) {
          const [weight, size] = this.font.split(" ");
          canvas.text.push({
            value,
            x,
            y,
            maxWidth,
            ink: this.fillStyle,
            weight: Number(weight),
            size: parseFloat(size),
          });
        },
        measureText(value) {
          return { width: value.length * 10 };
        },
      };
      canvas.getContext = () => context;
      return canvas;
    },
  };
  const door = { f: floor, d: site.building(floor.division), y: 0 };
  const scene = new Group(),
    targets = [],
    stop = doorPostFixtures(scene, door, [], targets, book);
  t.after(() => {
    stop?.();
    disposeGroup(scene);
    delete globalThis.document;
  });
  const leaf = targets.find(
    (mesh) =>
      mesh.material.map?.isCanvasTexture &&
      mesh.userData.title?.endsWith("Floor entry register"),
  );
  assert.ok(leaf, "The register page is a selectable physical target");
  return { leaf, canvas: leaf.material.map.image };
}

function luminance(hex) {
  const [r, g, b] = hex.match(/[0-9a-f]{2}/g).map((pair) => {
    const c = parseInt(pair, 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

test("E115 keeps the live register legible across six complete, bounded rows", (t) => {
  const visitor = "মোহাম্মদ আব্দুল রহমান · Mohammad Abdul Rahman";
  let minute = 7;
  const book = createFloorEntryRegister({
    floors: [entry],
    visitor,
    now: () => new Date(2026, 11, 22, 9, minute++).getTime(),
  });
  const opened = [];
  const { leaf, canvas } = paper(t, entry, {
    ...book,
    open: (floor, pen) => opened.push({ floor, pen }),
  });
  assert.equal(canvas.width, 640);
  assert.equal(leaf.material.map.generateMipmaps, true);
  const headings = ["Pass", "Visitor", "In", "Out", "Status"];
  const titles = ["FLOOR ENTRY · C23F1", "TRAINING REGISTER"];
  assert.deepEqual(
    canvas.text.map(({ value }) => value),
    ["STAFF MARKS", "Entry", "Exit", ...titles, ...headings],
  );

  for (let i = 0; i < 7; i++) {
    book.crossed({ floor: entry.id, direction: "in" });
    if (i === 1) book.interrupted({ floor: entry.id });
    else if (i < 6) book.crossed({ floor: entry.id, direction: "out" });
  }
  const shown = canvas.text.slice(3);
  for (const { ink, weight, size } of shown) {
    assert.ok(
      (luminance(canvas.background) + 0.05) / (luminance(ink) + 0.05) >= 7,
    );
    assert.ok(weight >= 600 && size >= canvas.height * 0.055);
  }
  const half = canvas.width / 2;
  assert.ok(shown[0].x + shown[0].maxWidth < half);
  assert.ok(shown[1].x > half);
  assert.ok(shown[1].x + shown[1].maxWidth < canvas.width);
  const [pass, visitorCell, timeIn, timeOut, status] = shown.slice(2, 7);
  const columns = [pass, visitorCell, timeIn, timeOut, status];
  for (const [i, column] of columns.entries()) {
    assert.ok(column.x + column.maxWidth < (columns[i + 1]?.x ?? canvas.width));
    assert.ok(column.y - column.size * 0.9 > shown[0].y);
    assert.ok(column.y + column.size * 0.25 < canvas.rules[0]);
  }
  assert.equal(canvas.rules.length, 7);
  const displayTime = (value) => new Date(value).toTimeString().slice(0, 5);
  const rows = book.rows(entry.id).slice(-6);
  assert.deepEqual(
    shown.slice(7).map(({ value }) => value),
    rows.flatMap(({ pass, visitor, entry, exit, status }) => [
      pass,
      visitor,
      displayTime(entry),
      exit ? displayTime(exit) : "—",
      status,
    ]),
  );
  for (const [i, cell] of shown.slice(7).entries()) {
    const column = columns[i % columns.length];
    const row = Math.floor(i / columns.length);
    assert.equal(cell.x, column.x);
    assert.equal(cell.maxWidth, column.maxWidth);
    assert.ok(cell.y - cell.size * 0.9 > canvas.rules[row]);
    assert.ok(cell.y + cell.size * 0.25 < canvas.rules[row + 1]);
  }
  assert.ok(leaf.userData.use().framing);
  assert.equal(opened[0].floor, entry.id);
  assert.equal(typeof opened[0].pen.draw, "function");
});

test("the office sample register keeps its original paper and labels", (t) => {
  const book = createFloorEntryRegister({ floors: [entry], visitor: "Demo" });
  const { canvas } = paper(t, office, book);
  assert.equal(canvas.background, "#f6f1dc");
  assert.deepEqual(
    canvas.text.map(({ value }) => value),
    ["SAMPLE · FLOOR ENTRY", "Pass", "In", "Out", "Purpose"],
  );
});
