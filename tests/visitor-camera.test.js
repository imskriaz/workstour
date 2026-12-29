import test from "node:test";
import assert from "node:assert/strict";
import { Box3 } from "three";
import { aabb, rayBox } from "../core/boxes.js";
import { bandFrontOf, lineHallOf } from "../core/line-layout.js";
import { STOREY_HEIGHT } from "../core/world.js";
import { siteOf } from "../shared/site.js";
import { officeFurnishings } from "../src/office-furnishings.js";

const visitorHall = () => lineHallOf(siteOf("visitor-centre").buildings[0]);

test("visitor-centre camera codes follow the complete existing inventory", () => {
  const { groups } = visitorHall();
  assert.deepEqual(
    groups.map(({ name, items }) => [name, items[0].n, items.at(-1).n]),
    [
      ["Walk-through metal detector", 1, 1],
      ["Security desk", 2, 2],
      ["Visitor register book", 3, 4],
      ["Vehicle movement register", 5, 5],
      ["Fire extinguisher, dry powder", 6, 7],
      ["Visitor pass printer", 8, 9],
      ["Self check-in workstation", 10, 11],
      ["Briefing display screen", 12, 12],
      ["Intercom and telephone set", 13, 13],
      ["Reception counter", 14, 14],
      ["Visitor waiting sofa", 15, 20],
      ["Visitor safety kit rack (vest, cap, ear plugs, mask)", 21, 22],
      ["Locker for phones and bags", 23, 62],
      ["Park model table", 63, 63],
      ["Safety induction board", 64, 64],
      ["Drinking water dispenser", 65, 66],
      ["Water purification unit", 67, 67],
      ["Tea corner counter", 68, 68],
      ["Visitor washroom toilet cubicle", 69, 70],
      ["Accessible visitor washroom toilet cubicle", 71, 71],
      ["Visitor washroom handwashing basin", 72, 73],
      ["Prayer mat", 74, 83],
      ["Ablution tap row", 84, 84],
      ["First aid box", 85, 85],
      ["Trip dispatch and vehicle tracking terminal", 86, 86],
      ["Pool car, sedan", 87, 90],
      ["Microbus, 11-seat", 91, 94],
      ["Vehicle key cabinet", 95, 95],
      ["Trip dispatch desk", 96, 96],
      ["Drivers' rest bench", 97, 98],
      ["Vehicle log book", 99, 106],
      ["CCTV camera", 107, 112],
    ],
  );
  assert.deepEqual(
    groups.flatMap(({ items }) => items.map(({ n }) => n)),
    Array.from({ length: 112 }, (_, index) => index + 1),
  );
  const gate = "visitor-gate-and-security";
  const hall = visitorHall();
  assert.equal(
    bandFrontOf(hall, gate),
    bandFrontOf({ ...hall, groups: groups.slice(0, -1) }, gate),
  );
});

test("all six camera mounts reach the roof and face their indoor areas", () => {
  const hall = visitorHall();
  const cameras = hall.groups.at(-1);
  assert.equal(cameras.name, "CCTV camera");
  assert.equal(cameras.section, "visitor-gate-and-security");
  assert.equal(cameras.basis, "design");
  assert.equal(cameras.count, 6);
  const furnishings = officeFurnishings(cameras);
  // Match the process roof's lower face in src/campus-building.js.
  const underside = STOREY_HEIGHT - 0.09;
  const checkpoints = [
    ["Shared entrance and exit", 0, 12.7],
    ["Screening lane", 4.1, 5],
    ["Reception counter", -4.65, -0.4],
    ["Visitor waiting area", 7.7, -7.8],
    ["Dispatch counter", -4.65, -40.4],
    ["Dispatch bay vehicle aisle", 2, -49.5],
  ];
  const obstructions = [
    ...hall.partitions.map((wall) =>
      aabb(
        wall.x,
        wall.height / 2,
        wall.z,
        wall.width,
        wall.height,
        wall.depth,
      ),
    ),
    ...hall.groups
      .slice(0, -1)
      .flatMap(({ items, length, width, height }) =>
        items.map(({ x, z, y = height / 2 }) =>
          aabb(x, y, z, length, height, width),
        ),
      ),
  ];
  for (const [index, item] of cameras.items.entries()) {
    const [name, x, z] = checkpoints[index];
    const pick = furnishings.pick(item);
    pick.updateMatrixWorld();
    const bounds = new Box3().setFromObject(pick, true);
    assert.ok(Math.abs(bounds.max.y - underside) < 1e-6, name);
    assert.ok(bounds.min.y > 4, name);
    assert.ok(bounds.min.x > -hall.half && bounds.max.x < hall.half, name);
    assert.ok(bounds.min.z > hall.north && bounds.max.z < hall.front, name);
    const draw = [];
    furnishings.draw({ add: (...part) => draw.push(part) }, item);
    const [, lensX, lensY, lensZ] = draw.find((part) => part[8] === "glazing");
    const origin = { x: lensX, y: lensY, z: lensZ };
    const sight = { x: x - lensX, y: 1.55 - lensY, z: z - lensZ };
    assert.ok(Math.abs(Math.atan2(sight.x, sight.z) - item.yaw) < 1e-6, name);
    assert.ok(
      obstructions.every((box) => rayBox(origin, sight, box, 1) === Infinity),
      name,
    );
  }
});
