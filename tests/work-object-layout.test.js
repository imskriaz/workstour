import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { aabb, boxesMeet } from "../core/boxes.js";
import {
  floorObjectsOf,
  surfaceTop,
  workObjectEntries,
} from "../core/floor-objects.js";
import { LINE_FLOOR_FINISH, lineHallOf } from "../core/line-layout.js";
import { objectBox, objectKinds } from "../core/object-kinds.js";
import { WORLD } from "../core/world.js";
import { floorDetail } from "../server/floors.js";
import { lineCrewPosts } from "../shared/line-crew.js";
import { siteOf } from "../shared/site.js";

test("every fitted floor places only its missing register groups at stable, supported positions", () => {
  const site = siteOf("visitor-centre");
  const specs = [
    [
      "C23F2",
      "13-buying-office",
      106,
      391,
      [
        "Visitor register book",
        "Visitor pass",
        "Fire extinguisher, dry powder",
        "Safety induction board",
        "Drinking water dispenser",
        "Sample hanger",
        "Visitor badge holder",
        "Time-and-action board",
        "Order file folder",
        "Production calendar wall chart",
        "Price list binder",
        "Fabric swatch book",
        "Trim card, buttons and zips",
        "Supplier sample bag",
        "AQL sampling chart",
        "Defect code card",
        "Factory compliance notice board",
        "Shipping set folder",
        "Cheque register",
        "Network cable tray",
        "Spare PC",
        "First-aid box",
        "Artwork version file",
        "Print approval sheet",
        "Prayer mat",
        "Ablution tap",
      ],
      ["CCTV camera"],
    ],
    [
      "C23F4",
      "22-teaching-block",
      30,
      181,
      [
        "Density column",
        "Fibre reference slide set",
        "Microscope camera",
        "Colour tile set, teaching",
        "Light tube, reference",
        "Fire extinguisher, CO2",
        "Hygrometer, wet and dry bulb",
        "Standard abradant and backing fabric",
        "Standard pill-test fabric",
        "Fabric specimen cutter template",
        "Sample lot set",
        "Control chart board",
        "Dice and sampling kit",
      ],
    ],
    [
      "C23F5",
      "22-teaching-block",
      14,
      206,
      [
        "Seat",
        "Prayer mat",
        "Visitor register book",
        "Standards file, current",
        "Marking tray",
      ],
    ],
    [
      "C23F6",
      "13-buying-office",
      27,
      135,
      [
        "Lab-dip card",
        "Standard colour reference tile",
        "Pattern ruler set",
        "Sample tag",
        "Fit mannequin, size set",
        "Measuring tape",
        "Size chart display",
        "Fit comment board",
      ],
    ],
  ];
  for (const [code, filename, count, last, equipment, machines = []] of specs) {
    const floor = site.floors.find((floor) => floor.code === code);
    const building = site.building(floor.division);
    const hall = lineHallOf(building, floor);
    const { post, work } = floorObjectsOf(floor, building);
    const detail = floorDetail(floor.id);
    const crew = lineCrewPosts(detail).map(({ x, z }) =>
      aabb(x, 0.85, z, 0.48, 1.7, 0.48),
    );
    const register = JSON.parse(
      readFileSync(
        new URL(`../docs/campus-register/${filename}.json`, import.meta.url),
      ),
    );
    const records = new Set(floor.sections.map(({ id }) => id));
    const expected = register.sections
      .filter(({ id }) => records.has(id))
      .flatMap((s) => [
        ...(s.records ?? []).map((name) => [s.id, "record", name, 1]),
        ...(s.machines ?? [])
          .filter(({ name }) => machines.includes(name))
          .map(({ name, count }) => [s.id, "machine", name, count]),
        ...(s.equipment ?? [])
          .filter(({ name }) => equipment.includes(name))
          .map(({ name, count }) => [s.id, "equipment", name, count]),
      ]);
    assert.equal(expected.length, count);
    assert.deepEqual(
      workObjectEntries(work)
        .map(({ section, category, name, count }) => [
          section,
          category,
          name,
          count,
        ])
        .sort(),
      expected.sort(),
    );

    const codes = [
      ...post.objects.map(({ code }) => code),
      ...hall.groups
        .filter((g) => !g.surfaceOnly)
        .flatMap((g) => g.items.map(({ n }) => floor.code + "E" + n)),
      ...work.map(({ code }) => code),
    ];
    assert.equal(new Set(codes).size, codes.length);
    assert.deepEqual(
      codes.map((code) => Number(code.split("E")[1])).sort((a, b) => a - b),
      Array.from({ length: last }, (_, i) => i + 1),
    );
    if (code === "C23F6")
      assert.equal(
        work.find(({ name }) => name === "Sample tag").code,
        "C23F6E76",
      );

    // New benches and floor pieces take room nothing else already holds.
    const footprint = (g, item) => {
      const [w, d] =
        item.along === "x" ? [g.length, g.width] : [g.width, g.length];
      return aabb(item.x, g.height / 2, item.z, w, g.height, d);
    };
    const installed = hall.groups.flatMap((g) =>
      g.overhead ? [] : g.items.map((item) => [g, item, footprint(g, item)]),
    );
    const walls = hall.partitions.map((p) =>
      aabb(p.x, p.height / 2, p.z, p.width, p.height, p.depth),
    );
    for (const [g, item, box] of installed.filter(([g]) => g.surfaceOnly)) {
      if (g.coded === false) assert.ok(!detail.equipment.includes(g.name));
      for (const [other, its, taken] of installed)
        if (its !== item)
          assert.equal(
            boxesMeet(box, taken),
            false,
            `${g.name}, ${other.name}`,
          );
      for (const wall of walls)
        assert.equal(boxesMeet(box, wall), false, `${g.name} meets a wall`);
      for (const body of crew)
        assert.equal(
          boxesMeet(box, body),
          false,
          `${g.name} meets a crew post`,
        );
    }
    for (const piece of work) {
      const { mount, walkable } = objectKinds.get(piece.kind);
      if (mount !== "floor") continue;
      const box = objectBox(piece);
      for (const [g, , taken] of installed)
        assert.equal(boxesMeet(box, taken), false, `${piece.code}, ${g.name}`);
      for (const wall of walls)
        assert.equal(boxesMeet(box, wall), false, `${piece.code} in a wall`);
      if (!walkable)
        for (const body of crew)
          assert.equal(
            boxesMeet(box, body),
            false,
            `${piece.code} meets a crew post`,
          );
    }

    for (const [i, piece] of work.entries()) {
      const box = objectBox(piece);
      for (const other of work.slice(0, i))
        assert.equal(
          boxesMeet(box, objectBox(other)),
          false,
          `${piece.code} meets ${other.code}`,
        );
      const { mount } = objectKinds.get(piece.kind);
      if (mount === "floor")
        assert.ok(
          Math.abs(box.y0 - (code === "C23F6" ? 0 : LINE_FLOOR_FINISH.top)) <
            1e-9,
          piece.code,
        );
      if (mount === "desk") {
        const group = hall.groups.find((g) =>
          g.items.some(({ n }) => n === piece.on),
        );
        const support = group.items.find(({ n }) => n === piece.on);
        assert.equal(group.section, piece.section, piece.code);
        assert.ok(
          Math.abs(box.y0 - surfaceTop(group, support)) < 1e-9,
          piece.code,
        );
        assert.ok(
          box.x0 >= support.x - group.length / 2 &&
            box.x1 <= support.x + group.length / 2,
          piece.code,
        );
        assert.ok(
          box.z0 >= support.z - group.width / 2 &&
            box.z1 <= support.z + group.width / 2,
          piece.code,
        );
      }
      if (mount === "wall") {
        // Rule 55: an extinguisher's base stays more than 1.0 m up.
        if (["co2-extinguisher", "extinguisher"].includes(piece.form))
          assert.ok(box.y0 - LINE_FLOOR_FINISH.top > 1, piece.code);
        assert.ok(
          hall.partitions.some(
            ({ x, z, width, depth, height }) =>
              (Math.abs(box.z1 - (z - depth / 2)) < 1e-9 ||
                Math.abs(box.z0 - (z + depth / 2)) < 1e-9) &&
              box.x0 >= x - width / 2 &&
              box.x1 <= x + width / 2 &&
              box.y0 > 0 &&
              box.y1 < height,
          ),
          piece.code,
        );
      }
    }
  }
  for (const other of WORLD.floors)
    if (other.campus && !specs.some(([code]) => other.code === code))
      assert.deepEqual(
        floorObjectsOf(
          other,
          WORLD.buildings.find(({ id }) => id === other.division),
        ).work,
        [],
        other.code,
      );
});
