import { ROOM_DOOR_NAME } from "../core/room-access.js";
import assert from "node:assert/strict";
import test from "node:test";
import { CAMPUS_PLANS } from "../core/campus-plans.js";
import { lineHallOf } from "../core/line-layout.js";
import { STOREY_HEIGHT, WORLD } from "../core/world.js";
import { siteOf } from "../shared/site.js";
import { neighbors } from "../shared/process.js";

test("the atlas keeps the programmes independent and shows the sample handoffs both ways", () => {
  const floors = siteOf("visitor-centre").floors;
  const [, office, sample, , lab, seminar] = floors;
  assert.deepEqual(
    floors.map(({ id }) => neighbors(id).map(({ to, type }) => [to, type])),
    [
      [],
      [
        [sample.id, "service"],
        [sample.id, "sample"],
      ],
      [[office.id, "sample"]],
      [[lab.id, "register"]],
      [[seminar.id, "register"]],
      [],
    ],
  );
  assert.match(neighbors(sample.id)[0].label, /Tagged samples.*buyer review/);
  assert.match(
    neighbors(office.id, "out", ["sample"])[0].label,
    /swatches and trims/i,
  );
});

test("Offices occupies the arrival campus and keeps the source registers", () => {
  const offices = WORLD.arrival;
  assert.equal(WORLD.campuses.length, 22);
  assert.equal(WORLD.campusById(23), offices);
  assert.equal(WORLD.campusById(13), null);
  assert.equal(WORLD.campusById(22), null);
  assert.equal(WORLD.campusById(14).slug, "container-depot");
  assert.equal(offices.name, "Offices");
  assert.equal(offices.slug, "visitor-centre");
  const { buildings, floors } = siteOf(offices.slug);
  assert.deepEqual(
    buildings.map(({ code, registerId, registerSlug, name }) => [
      code,
      registerId,
      registerSlug,
      name,
    ]),
    [
      ["D01", 23, "visitor-centre", "Visitor centre"],
      ["D02", 13, "buying-office", "Buying office"],
      ["D03", 22, "teaching-block", "Teaching block"],
    ],
  );
  assert.deepEqual(
    floors.map(({ address, code, registerId, level }) => [
      address,
      code,
      registerId,
      level,
    ]),
    [
      ["visitor-centre/D01/1", "C23F1", 23, 0],
      ["visitor-centre/D02/1", "C23F2", 13, 0],
      ["visitor-centre/D02/2", "C23F6", 13, 1],
      ["visitor-centre/D03/1", "C23F3", 22, 0],
      ["visitor-centre/D03/2", "C23F4", 22, 1],
      ["visitor-centre/D03/3", "C23F5", 22, 2],
    ],
  );
  for (const plan of CAMPUS_PLANS) {
    for (const { id, perFloor } of plan.sections) {
      if (perFloor) continue;
      const floor = WORLD.floorAtSection(`${plan.slug}/${id}`);
      assert.ok(floor, `${plan.slug}/${id}`);
      assert.equal(floor.registerId, plan.campus);
    }
  }
  for (const floor of floors) {
    assert.equal(floor.doorPost.id, "floor-security");
    assert.ok(floor.doorPost.fixtures.length >= 4);
    assert.ok(
      floor.doorPost.fixtures.every(({ code }) =>
        code.startsWith(floor.code + "E"),
      ),
    );
  }
});

test("the two buying-office storeys have separate circulation and physical guarding", () => {
  const site = siteOf("visitor-centre"),
    [, building] = site.buildings,
    [, office, sample] = site.floors,
    { walk } = site,
    curb = site.carts.pickupPoint(building.id),
    approach = { x: curb.curbX, y: 0, z: curb.curbZ },
    grants = [office.id, sample.id];
  assert.equal(building.last, building.first + 1);
  assert.equal(building.curbGroundFloor, true);
  assert.equal(
    walk.bridges.some(({ a, b }) => [a, b].includes(building.id)),
    false,
  );
  assert.deepEqual(walk.routeTo(approach, sample.id, [office.id]), []);
  const up = walk.routeTo(approach, sample.id, grants);
  assert.ok(up.some(({ label }) => label === `Entry ${sample.code}`));
  assert.ok(up.some(({ y }) => y === STOREY_HEIGHT));
  assert.ok(up.some(({ y }) => y === 0));
  const down = walk.routeTo(up.at(-1), office.id, grants);
  assert.ok(down.some(({ label }) => label === `Entry ${office.code}`));
  assert.equal(down.at(-1).y, 0);
  const deep = { x: building.x, z: building.z - 20 };
  for (const y of [0, STOREY_HEIGHT])
    assert.equal(walk.surface(deep.x, deep.z, y, new Map()), y);
});

test("each teaching level installs its own equipment within the walls", () => {
  const site = siteOf("visitor-centre");
  const teaching = site.buildings[2],
    plan = CAMPUS_PLANS.find(({ slug }) => slug === teaching.registerSlug),
    levels = site.floors.filter((floor) => floor.division === teaching.id),
    envelope = lineHallOf(teaching);
  for (const floor of levels) {
    const hall = lineHallOf(teaching, floor);
    assert.equal(hall.north, envelope.north);
    assert.equal(hall.half, envelope.half);
    const sections = floor.sections.map(({ id }) =>
      plan.sections.find((section) => section.id === id),
    );
    const expected = sections.flatMap(({ id, machines, equipment }) =>
      [...(machines ?? []), ...(equipment ?? [])].map(([name, count]) => [
        id,
        name,
        count,
      ]),
    );
    const installed = hall.groups
      .filter((group) => !group.surfaceOnly)
      .map(({ section, name, items }) => [section, name, items.length]);
    for (const [id, doors] of Map.groupBy(
      hall.roomDoors ?? [],
      (d) => d.section,
    )) {
      assert.deepEqual(doors.map((d) => d.side).sort(), [-1, 1]);
      installed.push([id, ROOM_DOOR_NAME, doors.length]);
    }
    assert.deepEqual(installed.sort(), expected.sort());
    for (const group of hall.groups) {
      for (const item of group.items) {
        const [width, depth] =
          item.along === "x"
            ? [group.length, group.width]
            : [group.width, group.length];
        assert.ok(Math.abs(item.x) + width / 2 <= hall.half);
        assert.ok(
          item.z - depth / 2 >= hall.north && item.z + depth / 2 <= hall.front,
        );
        if (group.overhead) continue;
        assert.ok(
          hall.partitions.every(
            (wall) =>
              Math.abs(item.x - wall.x) >= (width + wall.width) / 2 ||
              Math.abs(item.z - wall.z) >= (depth + wall.depth) / 2,
          ),
          `${floor.code} ${group.name} E${item.n}`,
        );
      }
    }
  }
});

test("the sample room installs its pressing, tagging and fire controls", () => {
  const site = siteOf("visitor-centre");
  const building = site.buildings[1];
  const floor = site.floors.find(({ code }) => code === "C23F6");
  const groups = lineHallOf(building, floor).groups;
  assert.deepEqual(
    groups
      .filter(({ name }) =>
        [
          "Pressing iron, steam",
          "Sample tag",
          "Fire extinguisher, CO2",
        ].includes(name),
      )
      .map(({ name, count, kind, items }) => [name, count, kind, items.length]),
    [
      ["Pressing iron, steam", 4, "pressing-iron", 4],
      ["Sample tag", 300, "sample-tag", 1],
      ["Fire extinguisher, CO2", 2, "sample-extinguisher", 2],
    ],
  );
});

test("the Offices roads reach each building and the teaching hall supports every level", () => {
  const site = siteOf("visitor-centre"),
    teaching = site.buildings[2],
    levels = site.floors.filter((floor) => floor.division === teaching.id),
    hall = lineHallOf(teaching);
  assert.deepEqual(site.carts.unreachable(), []);
  assert.deepEqual(
    site.carts.stops.map(({ code }) => code),
    ["Gate", "D01", "D02", "D03"],
  );
  for (const [index, building] of site.buildings.entries()) {
    assert.ok(site.roads.eastWest.includes(building.z + building.shell.road));
    for (const neighbour of site.buildings.slice(index + 1)) {
      const gap = neighbour.x - building.x;
      assert.ok(gap > building.shell.halfWidth + neighbour.shell.halfWidth);
    }
  }
  for (const floor of levels) {
    const y = floor.level * STOREY_HEIGHT,
      x = teaching.x,
      z = teaching.z + hall.north + 1;
    assert.equal(site.walk.surface(x, z, y, new Map()), y);
    assert.equal(
      site.walk.surface(x, z, y + STOREY_HEIGHT / 2, new Map()),
      null,
    );
    assert.deepEqual(site.walk.routeTo(site.gate, floor.id, []), []);
    const path = site.walk.routeTo(site.gate, floor.id, [floor.id]);
    assert.ok(
      path.some(
        (point) => point.y === y && point.label === `Entry ${floor.code}`,
      ),
    );
    const exit = site.walk.routeTo({ x, y, z }, site.floors[0].id, [
      floor.id,
      site.floors[0].id,
    ]);
    assert.equal(exit[1].label, "Hall walkway");
    assert.equal(exit[1].y, y);
  }
});
