import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { aabb, boxesMeet } from "../core/boxes.js";
import { DOOR_READER, READER } from "../core/door-reader.js";
import { entranceTrack } from "../core/entrance-track.js";
import { floorPostOf, POST_FIRST_OBJECT } from "../core/floor-post.js";
import { lineHallOf } from "../core/line-layout.js";
import { objectBox } from "../core/object-kinds.js";
import { WORLD } from "../core/world.js";
import { floorDetail } from "../server/floors.js";
import { DOOR_GUARD, sweep } from "../src/guard-station.js";

const standard = JSON.parse(
  readFileSync(
    new URL("../docs/campus-register/site-standard.json", import.meta.url),
    "utf8",
  ),
).sections.find(({ id }) => id === "floor-security");

const floors = WORLD.floors.filter(({ campus }) => campus);
const buildingOf = (floor) => WORLD.buildings[floor.division - 1];
const names = (objects) =>
  new Set(objects.map(({ name, registeredAs }) => registeredAs ?? name));

test("all 489 public floors have the full post, by a named layout", () => {
  assert.equal(floors.length, 489);
  const layouts = {};
  for (const floor of floors) {
    const post = floorPostOf(floor, buildingOf(floor));
    layouts[post.layout] = (layouts[post.layout] ?? 0) + 1;
    const held = names(post.objects);
    for (const { name } of [
      ...standard.machines.slice(1),
      ...standard.equipment,
    ]) {
      const furniture = name === standard.equipment[0].name;
      assert.ok(
        furniture
          ? [...held].some((n) => n.startsWith("Guard desk and "))
          : held.has(name),
        `${floor.code} ${name}`,
      );
    }
    for (const name of standard.records)
      assert.ok(held.has(name), `${floor.code} ${name}`);
    const forms = post.objects.map(({ form }) => form);
    assert.equal(forms.length, 12, floor.code);
    assert.equal(new Set(post.objects.map(({ kind }) => kind)).size, 12);
  }
  assert.deepEqual(layouts, {
    standard: 483,
    offices: 5,
    "offices-arrival": 1,
  });
  for (const floor of WORLD.floors.filter(({ campus }) => !campus))
    assert.equal(floorPostOf(floor, buildingOf(floor)), null);
});

test("post codes are unique on their floor, clear of machines and stations", () => {
  for (const floor of floors) {
    const d = buildingOf(floor);
    const post = floorPostOf(floor, d);
    const codes = post.objects.map(({ code }) => code);
    assert.equal(new Set(codes).size, codes.length, floor.code);
    const used = [
      ...(lineHallOf(d, floor)?.groups ?? []).flatMap(({ items }) =>
        items.map(({ n }) => n),
      ),
      ...(floorDetail(floor.id).stations ?? []).map(({ id }) =>
        parseInt(id, 10),
      ),
      ...(floor.fitOut?.stations ?? []).map(({ id }) => parseInt(id, 10)),
    ].filter(Number.isFinite);
    assert.ok(Math.max(0, ...used) < POST_FIRST_OBJECT, floor.code);
    for (const code of codes) {
      assert.ok(code.startsWith(floor.code + "E"), code);
      assert.ok(!used.includes(+code.split("E")[1]), code);
    }
  }
});

test("no piece meets another, the sliding door, the reader, the guard or the walking way", () => {
  for (const floor of floors) {
    const d = buildingOf(floor);
    const { objects } = floorPostOf(floor, d);
    const boxes = objects.map((item) => ({
      item,
      box: objectBox({ ...item, x: d.x + item.x, z: d.z + item.z }),
    }));
    const track = entranceTrack(d);
    const clear = {
      "the door's travel": aabb(
        d.x - track.travel / 2,
        2,
        d.z + track.z,
        track.width + track.travel,
        4,
        track.depth,
      ),
      "the doorway": aabb(d.x, 1, d.z + 16, 2 * 1.7, 2, 6),
      "the reader": aabb(
        d.x + DOOR_READER.x,
        READER.mount,
        d.z + DOOR_READER.z,
        READER.width,
        READER.height,
        READER.depth,
      ),
      "the guard": sweep(
        { x: d.x + DOOR_GUARD.post.x, y: 0, z: d.z + DOOR_GUARD.post.z },
        { x: d.x + DOOR_GUARD.block.x, y: 0, z: d.z + DOOR_GUARD.block.z },
      ),
    };
    for (const [i, { item, box }] of boxes.entries()) {
      for (const [what, space] of Object.entries(clear))
        assert.ok(!boxesMeet(box, space), `${item.code} meets ${what}`);
      // Stairs and lifts start beyond the gallery's walking width.
      assert.ok(box.z1 <= d.z + 15.01, item.code);
      for (const other of boxes.slice(i + 1))
        assert.ok(
          !boxesMeet(box, other.box) || touching(box, other.box),
          `${item.code} meets ${other.item.code}`,
        );
    }
    const desk = boxes.find(({ item }) => item.form === "desk").box;
    for (const { item, box } of boxes.filter(({ item }) => item.on)) {
      assert.ok(Math.abs(box.y0 - desk.y1) < 1e-9, item.code);
      assert.ok(box.x0 >= desk.x0 && box.x1 <= desk.x1, item.code);
      assert.ok(box.z0 >= desk.z0 && box.z1 <= desk.z1, item.code);
    }
  }
});

// The desk and a seat drawn up to it may share a corner of their envelopes.
function touching(a, b) {
  const overlap = (axis) =>
    Math.min(a[axis + "1"], b[axis + "1"]) -
    Math.max(a[axis + "0"], b[axis + "0"]);
  return Math.min(...["x", "y", "z"].map(overlap)) < 1e-6;
}

// As the six posts stand on origin/main at eb0c1ac: code number, form, x, y, z.
const arrival =
  "113 desk -4.1 0 14.65;114 chair -4.39 0 13.51;115 register -4.39 0.75 14.47;116 radio -3.87 0.75 14.6;117 detector -3.84 0.75 14.865;118 torch -4.49 0.75 14.87;119 whistle -4.2 0.75 14.87;120 key-box -5.58 0.84 13.135";
const basic = (n) =>
  `${n} desk -4.1 0 14.52;${n + 1} stool -4.9 0 13.85;${n + 2} register -3.9 0.75 14.55;${n + 3} radio -4.45 0.75 14.47`;
const full = (n) =>
  `${basic(n)};${n + 4} detector -4.16 0.75 14.29;${n + 5} torch -4.55 0.75 14.68;${n + 6} whistle -4.26 0.75 14.77;${n + 7} key-box -5.58 0.84 13.135`;
const OFFICES = {
  C23F1: arrival,
  C23F2: basic(206),
  C23F6: basic(88),
  C23F3: full(212),
  C23F4: full(126),
  C23F5: full(88),
};

test("the six Offices posts keep their pieces, positions and codes", () => {
  for (const [code, expected] of Object.entries(OFFICES)) {
    const floor = floors.find((f) => f.code === code);
    const actual = floor.doorPost.fixtures.map(
      (i) =>
        `${i.code.split("E")[1]} ${i.form} ${i.x} ${+i.y.toFixed(3)} ${+i.z.toFixed(3)}`,
    );
    assert.equal(actual.join(";"), expected, code);
    const post = floorPostOf(floor, buildingOf(floor));
    assert.deepEqual(
      post.objects.slice(0, actual.length),
      floor.doorPost.fixtures,
      code,
    );
  }
  const second = floorPostOf(
    floors.find((f) => f.code === "C23F2"),
    buildingOf(floors.find((f) => f.code === "C23F2")),
  );
  assert.deepEqual(
    second.added.slice(0, 4).map(({ code, form }) => [code, form]),
    [
      ["C23F2E210", "detector"],
      ["C23F2E211", "torch"],
      ["C23F2E212", "whistle"],
      ["C23F2E213", "key-box"],
    ],
  );
});
