import assert from "node:assert/strict";
import test from "node:test";
import { aabb, boxesMeet, inside } from "../core/boxes.js";
import plan from "../core/campus-plan-13.js";
import {
  layoutLine,
  lineHallOf,
  sectionLineItems,
} from "../core/line-layout.js";
import { SHELL, STOREY_HEIGHT } from "../core/world.js";
import { floorDetail } from "../server/floors.js";
import { lineCrewPosts } from "../shared/line-crew.js";
import { pointerRoute } from "../shared/pointer-walk.js";
import { siteOf } from "../shared/site.js";
import { blocked } from "../shared/traversal.js";

const office = siteOf("visitor-centre");
const building = office.buildings.find((b) => b.registerSlug === plan.slug);
const hall = lineHallOf(building);
const numbered = hall.groups.filter((group) => group.coded !== false);
const equipment = hall.groups.flatMap((group) =>
  group.items.map((item) => {
    const { x, z, along, n } = item;
    const { length, width, height, name } = group;
    const [w, d] = along === "x" ? [length, width] : [width, length];
    return {
      x,
      z,
      name,
      n,
      box: aabb(x, item.y ?? height / 2, z, w, height, d),
    };
  }),
);
const partitions = hall.partitions.map((wall) => ({
  ...wall,
  box: aabb(
    wall.x,
    wall.height / 2,
    wall.z,
    wall.width,
    wall.height,
    wall.depth,
  ),
}));

test("the office fit-out keeps the floor inventory in its packing order", () => {
  const sections = plan.sections.filter(
    ({ upperStorey, perFloor }) => !upperStorey && !perFloor,
  );
  const line = layoutLine(sections.flatMap(sectionLineItems), {
    halfWidth: SHELL.hallHalfWidth,
    depth: 2 * SHELL.hallHalfDepth,
  });
  const identities = (groups) =>
    groups.flatMap(({ section, name, items }) =>
      items.map(({ n }) => [section, name, n]),
    );
  assert.equal(building.line.width, line.width);
  assert.equal(building.line.depth, line.depth);
  assert.deepEqual(
    identities(numbered.slice(0, line.groups.length)),
    identities(line.groups),
  );
  assert.deepEqual(
    numbered.slice(line.groups.length).map(({ name }) => name),
    ["Meeting chair", "Whiteboard"],
  );
  assert.deepEqual(
    identities(numbered).map(([, , n]) => n),
    Array.from({ length: 205 }, (_, i) => i + 1),
  );
});

test("sample rooms keep the central aisle and machine service space clear", () => {
  const sample = office.floor(building.last),
    layout = lineHallOf(building, sample),
    floorY = sample.level * STOREY_HEIGHT,
    at = (x, z) => ({ x: building.x + x, y: floorY, z: building.z + z });
  const walls = layout.partitions.map(({ x, z, width, depth, height }) =>
    aabb(
      building.x + x,
      floorY + height / 2,
      building.z + z,
      width,
      height,
      depth,
    ),
  );
  const machines = layout.groups.flatMap(
    ({ name, length, width, height, items }) =>
      items.map(({ x, z, along }) => ({
        name,
        box: aabb(
          building.x + x,
          floorY + height / 2,
          building.z + z,
          along === "x" ? length : width,
          height,
          along === "x" ? width : length,
        ),
      })),
  );
  for (const { name, box } of machines)
    assert.ok(
      walls.every((wall) => !boxesMeet(box, wall)),
      name,
    );
  const ends = [at(0, layout.front - 1), at(0, layout.north + 1)];
  for (const [from, to] of [ends, ends.toReversed()]) {
    const path = pointerRoute(
      office.walk.surface,
      from,
      to,
      [...walls, ...machines.map(({ box }) => box)],
      new Map(),
    );
    assert.ok(path.length);
    assert.ok(path.every(({ y }) => y === floorY));
  }
});

test("the review and meeting rooms hold their fixtures and keep the entries clear", () => {
  for (const [index, item] of equipment.entries()) {
    for (const wall of partitions)
      assert.ok(
        !boxesMeet(item.box, wall.box),
        `${item.name} E${item.n} meets ${wall.id}`,
      );
    for (const other of equipment.slice(index + 1))
      assert.ok(
        !boxesMeet(item.box, other.box),
        `E${item.n} meets E${other.n}`,
      );
  }
  const rooms = hall.rooms.map((room) => {
    const boundary = aabb(room.x, 1.5, room.z, room.width, 3, room.depth);
    const found = equipment.filter((item) => inside(item.x, item.z, boundary));
    for (const { box } of found) {
      assert.ok(box.x0 > boundary.x0 && box.x1 < boundary.x1, room.name);
      assert.ok(box.z0 > boundary.z0 && box.z1 < boundary.z1, room.name);
    }
    return found.map(({ name }) => name);
  });
  assert.deepEqual(rooms[0], [
    "Display screen, range presentation",
    "Display screen, range presentation",
    "Sample wall, hanging rail",
    "Hanger sorting bench",
  ]);
  const meetingFurnishings = [
    "Video conference unit",
    "Projector and screen",
    "Meeting table",
    ...Array(12).fill("Meeting chair"),
    "Whiteboard",
  ];
  assert.deepEqual(rooms.slice(1), [meetingFurnishings, meetingFurnishings]);
});

test("the office route crosses the lobby and openings in both directions", () => {
  const at = (x, z) => ({ x: building.x + x, y: 0, z: building.z + z });
  const obstacles = [...equipment, ...partitions].map(({ box }) => ({
    ...box,
    x0: box.x0 + building.x,
    x1: box.x1 + building.x,
    z0: box.z0 + building.z,
    z1: box.z1 + building.z,
  }));
  const walk = (from, to) =>
    pointerRoute(office.walk.surface, from, to, obstacles, new Map());
  const reception = at(-4.75, 7.25);
  for (const room of hall.rooms) {
    assert.ok(blocked(at(room.x, room.entry.z), obstacles), room.name);
    assert.ok(!blocked(at(room.entry.x, room.entry.z), obstacles), room.name);
    const inside = at(room.entry.x, room.entry.z - 0.55);
    for (const [from, to] of [
      [reception, inside],
      [inside, reception],
    ]) {
      const path = walk(from, to);
      assert.ok(path.length, room.name);
      assert.ok(
        path.every(({ z }) => z > building.z + 5.2),
        room.name,
      );
    }
  }
  for (const room of hall.rooms.slice(1)) {
    // Visitors can walk past the table to the presentation wall and back
    // through the same opening from several points in the lobby.
    const rear = at(room.x - 2.15, room.z - room.depth / 2 + 0.75);
    for (const offset of [-0.25, 0, 0.25]) {
      const lobby = at(room.entry.x + offset, hall.visitorAisle.z);
      assert.ok(walk(lobby, rear).length, `${room.name}: to the rear`);
      assert.ok(walk(rear, lobby).length, `${room.name}: to the exit`);
    }
  }
  const mainRoute = walk(at(0, hall.front - 1), at(0, hall.north + 2.6));
  assert.ok(mainRoute.length);
  assert.ok(mainRoute.every(({ x }) => x === building.x));
});

test("assigned office crew stand beside their posts and away from partitions", () => {
  const floor = office.floor(building.first);
  const crew = lineCrewPosts(floorDetail(floor.id));
  for (const [role, expected] of Object.entries(hall.rolePosts)) {
    const posts = crew.filter((post) => post.role === role);
    assert.equal(posts.length, 1, role);
    const [{ x, z, yaw }] = posts;
    assert.deepEqual({ x, z, yaw }, expected, role);
  }
  for (const post of crew)
    for (const wall of partitions)
      assert.ok(
        !inside(post.x, post.z, wall.box, 0.29),
        `${post.role} at ${wall.id}`,
      );
});
