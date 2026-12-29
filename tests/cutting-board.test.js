import assert from "node:assert/strict";
import test from "node:test";
import { WORLD } from "../core/world.js";
import { floorDetail } from "../server/floors.js";
import { processBoard, stationLayout } from "../src/process-board.js";

const width = 960;
const height = Math.round((width * 2.1) / 3.4);

function drawSheets() {
  const floor = floorDetail(WORLD.floorAtSection("knit-composite/cutting").id);
  const board = processBoard(floor, stationLayout(floor, []));
  const lines = [];
  const canvas = {
    fillRect() {},
    strokeRect() {},
    fillText(text, x, y) {
      lines.push({ text, x, y, size: fontSize() });
    },
    measureText(text) {
      return { width: text.length * fontSize() * 0.48 };
    },
  };
  const fontSize = () => Number(canvas.font.match(/([\d.]+)px/)[1]);
  return Array.from({ length: 8 }, () => {
    board.draw(canvas, width, height);
    board.next();
    return lines.splice(0);
  });
}

const lineFor = (sheet, text) => {
  const line = sheet.find((line) => line.text === text);
  assert.ok(line, `Missing board text ${text}`);
  return line;
};

test("the cutting board cycles at seven sheets and groups each choice by tool", () => {
  const sheets = drawSheets();
  const titles = [
    "From lay to cut panels",
    "Production floor plan",
    "Automatic cutting",
    "Manual cutting",
    "End trimming",
    "Cutting records",
    "Material handoffs",
  ];
  for (const [i, title] of titles.entries()) {
    const sheet = sheets[i];
    assert.equal(sheet[0].text, "C8F21    Cutting");
    assert.ok(lineFor(sheet, title).size >= width * 0.045);
    assert.match(sheet.at(-1).text, new RegExp(`^Sheet ${i + 1} / 7$`));
  }
  assert.deepEqual(sheets[7], sheets[0]);
  for (const [sheet, rows] of [
    [sheets[1], [["E11–E14", "2 m cutting table"]]],
    [sheets[2], [["E1", "Lectra Vector iX CNC"]]],
    [
      sheets[3],
      [
        ["E11–E14", "2 m cutting table"],
        ["E2", "Band knife"],
        ["E3–E4", "Straight knife"],
        ["E5", "Die press"],
      ],
    ],
    [sheets[4], [["E6–E9", "Hand-held end cutter"]]],
  ]) {
    for (const [code, name] of rows) {
      const codeLine = lineFor(sheet, code);
      const nameLine = lineFor(sheet, name);
      assert.equal(codeLine.y, nameLine.y);
      assert.equal(sheet.filter(({ text }) => text === name).length, 1);
      assert.ok(nameLine.size >= width * 0.03);
    }
  }
});

test("the cutting board keeps records readable and traces three separate handoffs", () => {
  const sheets = drawSheets();
  const records = sheets[5],
    handoffs = sheets[6];
  for (const [code, name] of [
    ["E14", "Cut plan"],
    ["E1", "Cutting report (plies, panels, waste)"],
    ["E10", "Knife change log"],
    ["E12", "Marker record"],
  ]) {
    const line = lineFor(records, name);
    assert.equal(line.y, lineFor(records, code).y);
    assert.ok(line.size >= width * 0.035);
  }
  const rows = [
    ["From", "C8F20", "Spread lays and lay sheet"],
    ["To", "C8F22", "Collar and cuff parts requiring interlining"],
    ["To", "C8F23", "Cut panels that bypass fusing"],
  ];
  const starts = rows.map(([, code]) => lineFor(handoffs, code).y);
  assert.ok(starts.every((start, i) => i === 0 || start > starts[i - 1]));
  for (const [i, [direction, , label]] of rows.entries()) {
    const row = handoffs.filter(
      ({ y }) => y >= starts[i] && y < (starts[i + 1] ?? height * 0.922),
    );
    assert.equal(row[0].text, direction);
    const description = row.slice(2);
    assert.equal(description.map(({ text }) => text).join(" "), label);
    assert.ok(description.every(({ size }) => size >= width * 0.035));
  }
});
