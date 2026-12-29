import { FloorSector } from "../src/sector.js";
import { aabb, blocked } from "../shared/traversal.js";
import assert from "node:assert/strict";
import test from "node:test";
import { Box3, Group, Raycaster, Scene, Vector3 } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { objectCode } from "../core/codes.js";
import {
  createFloorEntryRegister,
  FLOOR_VISIT_PURPOSE,
} from "../core/floor-entry-register.js";
import { HALL_SLAB, lineHallOf } from "../core/line-layout.js";
import { STOREY_HEIGHT } from "../core/world.js";
import { siteOf } from "../shared/site.js";
import { floorDetail } from "../server/floors.js";
import { campusWorld } from "../src/campus-world.js";
import { lineHall } from "../src/line-hall.js";
import { disposeGroup } from "../src/render-kit.js";
import { canvas } from "./kit.js";

const site = siteOf("visitor-centre"),
  teaching = site.buildings[2],
  ground = site.floor(teaching.first);

test("every visitor-centre fixture has an individual selection target and its own subject", (t) => {
  canvas(t);
  const root = new Group(),
    targets = [],
    building = site.buildings[0],
    floor = site.floor(building.first);
  t.after(() => disposeGroup(root));
  lineHall(root, building, { addbox() {}, targets, floor });
  const groups = lineHallOf(building, floor).groups;
  assert.equal(groups.length, 32);
  for (const group of groups) {
    for (const item of group.items) {
      const code = objectCode(floor.code, item.n);
      const matches = targets.filter(({ userData }) =>
        userData.prompt?.startsWith?.(code + " · "),
      );
      assert.equal(matches.length, 1, code);
      const { prompt, use } = matches[0].userData;
      assert.ok(prompt.endsWith(group.name.toLowerCase()), prompt);
      const { subject } = use();
      assert.deepEqual([subject.code, subject.name], [code, group.name]);
    }
  }
});

test("restricted equipment opens its own subject and ceiling fixtures select at the slab", (t) => {
  canvas(t);
  const targets = [],
    boxes = [],
    root = new Group(),
    underside = STOREY_HEIGHT + HALL_SLAB.y - HALL_SLAB.thickness / 2;
  t.after(() => disposeGroup(root));
  lineHall(root, teaching, {
    addbox: (...box) => boxes.push(box),
    targets,
    floor: ground,
  });
  root.updateMatrixWorld(true);
  const groups = lineHallOf(teaching, ground).groups.filter(
    ({ overhead }) => overhead,
  );
  assert.deepEqual(
    groups.map(({ kind, count }) => [kind, count]),
    [
      ["cctv", 4],
      ["smoke-detector", 20],
    ],
  );
  for (const g of lineHallOf(teaching, ground).groups.filter(
    (g) => !g.overhead && ["block-store", "chemistry-lab"].includes(g.section),
  )) {
    for (const item of g.items) {
      const code = objectCode(ground.code, item.n);
      const target = targets.find((t) =>
        t.userData.prompt?.startsWith?.(code + " "),
      );
      assert.equal(target.userData.supportFloor, ground.id);
      assert.equal(target.userData.use().subject.code, code);
    }
  }
  for (const group of groups) {
    for (const item of group.items) {
      const code = objectCode(ground.code, item.n),
        pick = targets.find((target) =>
          target.userData.prompt.startsWith(code + " · "),
        );
      assert.ok(pick, code);
      assert.equal(pick.userData.supportFloor, ground.id);
      const geometry = new Box3().setFromObject(pick, true);
      assert.ok(Math.abs(geometry.max.y - underside) < 1e-6, code);
      assert.ok(geometry.min.y >= underside - group.height - 1e-6, code);
      const drawn = new Box3();
      for (const mesh of pick.parent.children.filter(
        (child) => child.isInstancedMesh,
      ))
        drawn.union(new Box3().setFromObject(mesh));
      assert.ok(Math.abs(drawn.max.y - geometry.max.y) < 1e-6, code);
      assert.ok(Math.abs(drawn.min.y - geometry.min.y) < 1e-6, code);
      const x = teaching.x + item.x,
        z = teaching.z + item.z;
      assert.ok(
        boxes.some(
          ([cx, cy, cz, , height]) =>
            cx === x &&
            cz === z &&
            Math.abs(cy + height / 2 - underside) < 1e-6,
        ),
      );
      const fromBelow = new Raycaster(
          new Vector3(x, 1.6, z),
          new Vector3(0, 1, 0),
        ),
        [hit] = fromBelow.intersectObject(pick);
      assert.ok(hit, code);
      const { subject } = pick.userData.use(hit);
      assert.equal(subject.code, code);
      assert.equal(subject.floor, ground.id);
      // The panel turns the visitor to the fitting itself, at the ceiling.
      assert.ok(
        Math.abs(subject.at[1] - (geometry.max.y + geometry.min.y) / 2) < 0.3,
      );
    }
  }
});

test("teaching chemistry and store bands publish staff-card access notes", () => {
  const floor = floorDetail(site.floor(teaching.first).id),
    bands = new Map(floor.bands.map((band) => [band.id, band]));
  assert.equal(bands.get("chemistry-lab").access, "staff-card");
  assert.match(bands.get("chemistry-lab").accessNote, /staff/i);
  assert.equal(bands.get("block-store").access, "staff-card");
  assert.match(bands.get("block-store").accessNote, /staff/i);
});

test("the physical leaf and exit give directions only on selection and share the reader action", (t) => {
  const painted = [];
  canvas(t, (line) => painted.push(String(line)));
  t.mock.method(GLTFLoader.prototype, "loadAsync", async () => ({
    scene: new Group(),
  }));
  const floor = site.floor(site.buildings[0].first);
  const grants = [],
    used = [];
  const world = campusWorld(new Scene(), site, grants, {
    trucks: false,
    door: (record) => used.push(record.f.id),
    floorRegister: createFloorEntryRegister({
      floors: [floor],
      visitor: "visitor",
    }),
  });
  t.after(() => world.dispose());
  world.root.updateMatrixWorld(true);
  const record = world.doors.get(floor.id);
  assert.ok(painted.includes("বাহির  /  Exit"));
  assert.ok(painted.includes(floor.code + " " + floor.name));
  assert.ok(!painted.some((line) => line.includes("Card reader on the right")));
  const center = record.door.getWorldPosition(new Vector3());
  const select = (side, y) => {
    const origin = new Vector3(center.x, y, center.z + side);
    const ray = new Raycaster(origin, new Vector3(0, 0, -side));
    const [hit] = ray.intersectObjects(world.targets, false);
    hit.object.userData.use(hit);
    return hit;
  };
  const outside = select(1, 2.18);
  assert.equal(outside.object.id, record.door.id);
  const leaf = record.door.userData;
  assert.equal(
    leaf.hint(outside),
    FLOOR_VISIT_PURPOSE + " · Card reader on the right",
  );
  assert.match(leaf.prompt(outside), /not on your pass/);
  grants.push(floor.id);
  assert.equal(leaf.prompt(outside), "Scan card · Enter " + floor.code);
  const sign = select(-1, 1.82),
    inside = select(-1, 1);
  assert.equal(sign.object.id, record.back.id);
  assert.equal(inside.object.id, record.door.id);
  assert.equal(leaf.prompt(inside), "Leave " + floor.code);
  assert.equal(leaf.hint(inside), record.back.userData.hint(sign));
  assert.notEqual(leaf.hint(inside), leaf.hint(outside));
  record.reader.userData.body.userData.use();
  assert.deepEqual(used, Array(4).fill(floor.id));
});

test("the arrival door and entrance stay in view when the interior changes detail", (t) => {
  canvas(t);
  t.mock.method(GLTFLoader.prototype, "loadAsync", async () => ({
    scene: new Group(),
  }));
  const world = campusWorld(new Scene(), site, [], { trucks: false });
  t.after(() => world.dispose());
  const d = site.buildings[0];
  const door = world.doors.get(d.first);
  const interior = world.root.getObjectByName(
    site.floor(d.first).code + " line hall",
  ).parent;
  for (const distance of [44, 44.99, 45, 45.01, 50, 45, 44.99, 44]) {
    world.locality({ x: d.x, y: 0, z: d.z + distance });
    assert.equal(door.group.visible, true);
    assert.equal(interior.visible, distance < 45);
  }
  world.locality({ x: d.x, y: 0, z: d.z + 212 });
  assert.equal(door.group.visible, false);
});

test("a Teaching block cutaway hides upper halls and restores all levels on exit", (t) => {
  canvas(t);
  t.mock.method(GLTFLoader.prototype, "loadAsync", async () => ({
    scene: new Group(),
  }));
  const scene = new Scene(),
    world = campusWorld(scene, site, [], { aerial: true, trucks: false });
  try {
    const rooms = site.floors
        .filter(({ division }) => division === teaching.id)
        .map(({ code }) => world.root.getObjectByName(`${code} line hall`)),
      visibility = () => rooms.map(({ visible }) => visible);
    assert.deepEqual(visibility(), [true, true, true]);
    world.cutaway(teaching.id, 0);
    assert.deepEqual(visibility(), [true, false, false]);
    world.cutaway(teaching.id, 1);
    assert.deepEqual(visibility(), [true, true, false]);
    world.cutaway();
    assert.deepEqual(visibility(), [true, true, true]);
  } finally {
    world.dispose();
  }
});

test("both restricted rooms block movement until fully open and release from inside", async (t) => {
  canvas(t);
  const root = new Group(),
    hallBoxes = [];
  lineHall(root, teaching, {
    addbox: (...box) => hallBoxes.push(aabb(...box)),
    targets: [],
    floor: ground,
  });
  t.after(() => disposeGroup(root));
  const doors = lineHallOf(teaching, ground).roomDoors;
  assert.equal(doors.length, 4);
  const detail = floorDetail(ground.id);
  const sector = new FloorSector(
    new Scene(),
    [ground.id],
    {},
    async () => detail,
  );
  t.after(() => sector.dispose());
  for (const fps of [30, 60, 120]) {
    for (const b of detail.bands.filter((b) => b.access))
      Object.assign(b, { readerEnabled: true, staffCard: false });
    assert.ok(await sector.load(ground));
    const { inner } = sector.active;
    const states = () => inner.roomDoors.snapshot();
    assert.ok(states().every((d) => d.state === "locked"));
    for (const [index, d] of doors.entries()) {
      const band = detail.bands.find((b) => b.id === d.section);
      const threshold = {
        x: teaching.x + d.x,
        y: 0,
        z: teaching.z + d.z,
      };
      const player = { ...threshold, x: teaching.x };
      const tick = (seconds) => {
        for (let i = 0; i < seconds * fps; i++) inner.step(1 / fps, 0, player);
      };
      const obstacleAt = (at) =>
        blocked(at, hallBoxes) || blocked(at, inner.worldBoxes);
      const isBlocked = () => obstacleAt(threshold);
      const target = (prefix) =>
        inner.targets.find(
          ({ position, userData }) =>
            Math.sign(position.x) === d.side &&
            Math.abs(position.z - d.z) < 1.5 &&
            typeof userData.prompt === "string" &&
            userData.prompt.startsWith(prefix),
        ).userData;
      tick(1);
      const cue = target("Present staff card");
      const reader = inner.targets.find(
        ({ position, userData }) =>
          Math.sign(position.x) === d.side &&
          Math.abs(position.z - d.z) > d.width / 2 &&
          Math.abs(position.z - d.z) < 1.5 &&
          userData.prompt === cue.prompt,
      ).userData;
      assert.notEqual(reader, cue);
      assert.equal(cue.use, reader.use);
      cue.use();
      tick(1);
      assert.equal(states()[index].state, "denied");
      assert.ok(isBlocked());
      band.staffCard = true;
      reader.use();
      tick(0.4);
      assert.ok(isBlocked());
      tick(0.6);
      assert.ok(!isBlocked());
      assert.ok(states().every(({ open }, i) => open === Number(i === index)));
      if (d.section === "block-store" && d.side < 0) {
        // Moving the door back to the middle of the band would hit the shelf.
        assert.ok(
          blocked(
            {
              ...threshold,
              x: threshold.x - d.width / 2,
              z: threshold.z - 0.2,
            },
            hallBoxes,
          ),
        );
      }
      // A centred approach should reach the working aisle, even at the
      // western shelf. Sweep both directions with a body radius margin.
      for (const dz of [-0.1, 0, 0.1]) {
        for (const direction of [1, -1]) {
          for (let i = 0; i <= 24; i++) {
            const distance = (direction === 1 ? i : 24 - i) / 20;
            const at = {
              ...threshold,
              x: threshold.x + d.side * distance,
              z: threshold.z + dz,
            };
            assert.ok(!obstacleAt(at), JSON.stringify({ d, at }));
          }
        }
      }
      player.x = threshold.x;
      tick(6);
      assert.ok(!isBlocked());
      player.x += d.side;
      tick(6);
      assert.ok(isBlocked());
      band.staffCard = false;
      target("Exit ").use();
      tick(1);
      assert.ok(!isBlocked());
      player.x = teaching.x;
      tick(6);
      assert.ok(isBlocked());
    }
    sector.drop();
  }
  for (const b of detail.bands.filter((b) => b.access))
    Object.assign(b, { readerEnabled: false, staffCard: true });
  assert.ok(await sector.load(ground));
  const { inner } = sector.active;
  assert.ok(
    !inner.targets.some((t) =>
      String(t.userData.prompt).startsWith("Present staff card"),
    ),
  );
  const d = doors[0],
    p = { x: teaching.x, y: 0, z: teaching.z + d.z };
  inner.step(0, 0, p);
  const leaf = inner.targets.find((t) => t.userData.prompt === "Staff only");
  leaf.userData.use();
  inner.step(1, 0, p);
  assert.ok(inner.roomDoors.snapshot().every((d) => d.state === "locked"));
  p.x = teaching.x + d.x + d.side;
  leaf.userData.use();
  inner.step(1, 0, p);
  assert.equal(inner.roomDoors.snapshot()[0].state, "open");
});
