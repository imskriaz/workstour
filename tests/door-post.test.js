import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Box3, Group, Raycaster, Vector3 } from "three";
import { aabb, boxesMeet } from "../core/boxes.js";
import { FACADE_PLINTH } from "../core/building-forms.js";
import officePlan from "../core/campus-plan-13.js";
import visitorPlan from "../core/campus-plan-23.js";
import { objectCode } from "../core/codes.js";
import { createFloorEntryRegister } from "../core/floor-entry-register.js";
import {
  WOODEN_GUARD_CHAIR,
  doorPostBox,
  doorPostOf,
  fullDoorPost,
} from "../core/door-post.js";
import { entranceTrack } from "../core/entrance-track.js";
import { lineHallOf } from "../core/line-layout.js";
import { STOREY_HEIGHT } from "../core/world.js";
import { pointerRoute } from "../shared/pointer-walk.js";
import { siteOf } from "../shared/site.js";
import { blocked } from "../shared/traversal.js";
import { processFacade } from "../src/campus-building.js";
import { doorPostFixtures } from "../src/door-post-fixtures.js";
import { DOOR_GUARD, floorDoorGuard } from "../src/floor-door-guard.js";
import { disposeGroup } from "../src/render-kit.js";
import { fakeCanvas } from "./kit.js";

const postSection = ({ sections }) => sections.find(({ perFloor }) => perFloor);
const forms = ["desk", "stool", "register", "radio"];
const visitorEquipment = [
  [
    "detector",
    "Hand-held metal detector, floor",
    [0.42, 0.0413, 0.083],
    /Garrett Super Scanner V 1165190/,
  ],
  [
    "torch",
    "Torch and whistle",
    [0.108, 0.0241, 0.0241],
    /Streamlight ProTac 1L-1AA/,
  ],
  ["whistle", "Torch and whistle", [0.0731, 0.0188, 0.0225], /Due Emme LJW2/],
  [
    "key-box",
    "Emergency exit key box",
    [0.12, 0.153, 0.04],
    /Securikey EK1SFA/,
  ],
];

test("D01 grain follows the timber and releases its maps independently per post", (t) => {
  fakeCanvas(t);
  const site = siteOf(visitorPlan.slug);
  const d = site.buildings.find(
    (entry) => entry.registerSlug === visitorPlan.slug,
  );
  const f = site.floor(d.first);
  const [desk, chair, , radio] = f.doorPost.fixtures;
  function build() {
    const scene = new Group(),
      targets = [];
    doorPostFixtures(scene, { d, f, y: 0 }, [], targets);
    const parts = (item) =>
      targets.filter((mesh) =>
        mesh.userData.title?.startsWith(item.code + " "),
      );
    const top = parts(desk).find(({ material }) => material.map);
    const map = top.material.map;
    assert.ok(map.isDataTexture && map.generateMipmaps);
    assert.ok(new Set(map.image.data).size > 32);
    assert.equal(map.rotation, 0);
    const feet = parts(desk).filter(
      ({ position, scale }) => position.y === scale.y / 2,
    );
    assert.equal(feet.length, 4);
    for (const { material } of feet) {
      assert.ok(!material.map);
      assert.ok(material.metalness > top.material.metalness);
    }
    assert.ok(parts(radio).every(({ material }) => !material.map));
    const maps = new Set(parts(chair).map(({ material }) => material.map));
    assert.ok(maps.has(map));
    assert.equal(maps.size, 2);
    assert.equal(
      parts(chair).find(({ scale }) => scale.y > 0.5).material.map.rotation,
      Math.PI / 2,
    );
    const events = [];
    for (const texture of maps)
      texture.addEventListener("dispose", () => events.push(texture));
    return { scene, map, events };
  }
  const one = build(),
    two = build();
  assert.notEqual(one.map, two.map);
  assert.equal(one.map.image.data, two.map.image.data);
  disposeGroup(one.scene);
  assert.equal(one.events.length, 2);
  assert.equal(new Set(one.events).size, 2);
  assert.equal(two.events.length, 0);
  disposeGroup(two.scene);
  assert.equal(two.events.length, 2);
});

test("D01 contact shadows follow the eight rendered feet and leave the apron selectable", (t) => {
  fakeCanvas(t);
  const site = siteOf(visitorPlan.slug);
  const [f] = site.floors;
  const d = site.building(f.division);
  const [desk, chair] = f.doorPost.fixtures;
  const build = () => {
    const scene = new Group(),
      group = new Group(),
      targets = [],
      boxes = [],
      door = { d, f, group, y: 0 };
    group.position.set(d.x, 0, d.z);
    scene.add(group);
    doorPostFixtures(scene, door, boxes, targets);
    scene.updateMatrixWorld(true);
    assert.deepEqual(boxes, [
      doorPostBox(desk, door),
      doorPostBox(chair, door),
    ]);
    const shade = scene.getObjectByName("Guard furniture contact shadows");
    assert.ok(shade);
    const shadeAt = shade.getWorldPosition(new Vector3());
    assert.equal(shadeAt.x, d.x);
    assert.equal(shadeAt.z, d.z);
    assert.ok(!targets.includes(shade));
    return { scene, shade, targets };
  };
  const { scene, shade, targets } = build();
  const { geometry, material } = shade;
  const { position, color } = geometry.attributes;
  const feet = targets.filter(
    (mesh) =>
      [desk, chair].some(({ code }) => mesh.userData.title?.startsWith(code)) &&
      mesh.position.y - mesh.scale.y / 2 === 0,
  );
  assert.equal(feet.length, 8);
  assert.equal(position.count, 4 * 10);
  const patches = [desk, chair, ...feet.map((mesh) => mesh.position)];
  for (const [i, { x, z }] of patches.entries()) {
    const first = i * 4;
    assert.ok(
      Math.abs((position.getX(first) + position.getX(first + 2)) / 2 - x) <
        1e-6,
    );
    assert.ok(
      Math.abs((position.getZ(first) + position.getZ(first + 2)) / 2 - z) <
        1e-6,
    );
    if (i < 2) continue;
    assert.ok(color.getW(first) > color.getW(0));
    const { x: width, z: depth } = feet[i - 2].scale;
    const patchWidth = position.getX(first + 2) - position.getX(first);
    const patchDepth = position.getZ(first + 2) - position.getZ(first);
    assert.ok(patchWidth > width && patchWidth < width * 3);
    assert.ok(patchDepth > depth && patchDepth < depth * 3);
  }
  assert.ok(shade.position.y > 0.015 && shade.position.y < 0.02);
  assert.ok(!shade.castShadow && !shade.receiveShadow);
  assert.ok(material.transparent && material.depthTest && !material.depthWrite);
  assert.ok(material.polygonOffset && material.polygonOffsetFactor < 0);
  const ray = new Raycaster(
    new Vector3(d.x + chair.x, 0.2, d.z + chair.z),
    new Vector3(0, -1, 0),
  );
  assert.deepEqual(ray.intersectObject(scene, true), []);
  const second = build();
  assert.notEqual(material.map, second.shade.material.map);
  const events = [];
  for (const resource of [geometry, material, material.map])
    resource.addEventListener("dispose", () => events.push(resource));
  disposeGroup(second.scene);
  assert.deepEqual(events, []);
  disposeGroup(scene);
  assert.equal(events.length, 3);
  assert.equal(new Set(events).size, 3);
});

for (const [plan, campus, previousLast] of [
  [officePlan, 13, 205],
  [visitorPlan, 23, 112],
]) {
  const site = siteOf(visitorPlan.slug);
  const d = site.buildings.find((b) => b.registerSlug === plan.slug);
  const f = site.floor(d.first);
  const door = { d, f, y: 0 };
  const fixtures = f.doorPost.fixtures;
  const [desk, seat, book, radio] = fixtures;
  const chair = seat.form === "chair";
  const seatTop = seat.seatHeight ?? seat.size[1];
  const newFixtures = campus === 23 ? visitorEquipment : [];
  const boxOf = (fixture) => doorPostBox(fixture, door);
  const at = (x, z) => ({ x: d.x + x, y: door.y, z: d.z + z });

  test(`${f.code} installs its registered floor guard fixtures after existing objects`, () => {
    const register = JSON.parse(
      readFileSync(
        new URL(
          `../docs/campus-register/${campus}-${plan.slug}.json`,
          import.meta.url,
        ),
        "utf8",
      ),
    );
    const section = register.sections.find(({ id }) => id === f.doorPost.id);
    const registered = [...section.machines, ...section.equipment];
    if (campus === 23) {
      const post = postSection(plan);
      assert.deepEqual(
        [...post.equipment, ...post.desktopItems, ...post.wallItems],
        section.equipment.map(({ name, count }) => [name, count]),
      );
      assert.deepEqual(post.wallItems, [[fixtures.at(-1).registeredAs, 1]]);
    }
    const hall = lineHallOf(d);
    assert.equal(hall.groups.at(-1).items.at(-1).n, previousLast);
    assert.ok(hall.groups.every((group) => group.section !== section.id));
    assert.deepEqual(
      fixtures.map(({ form }) => form),
      [
        "desk",
        campus === 23 ? "chair" : "stool",
        "register",
        "radio",
        ...newFixtures.map(([form]) => form),
      ],
    );
    for (const [index, item] of fixtures.entries()) {
      const name = item.registeredAs ?? item.name;
      assert.deepEqual(
        registered
          .filter((entry) => entry.name === name)
          .map(({ count }) => count),
        [1],
        name,
      );
      assert.equal(item.code, objectCode(f.code, previousLast + index + 1));
    }
    assert.deepEqual(desk.size, [1.2, 0.75, 0.7]);
    assert.match(desk.basis, /Beverley R004.*Bangladesh/);
    assert.equal(desk.y, 0);
    assert.equal(seat.y, 0);
    assert.equal(seatTop, 0.47);
    assert.deepEqual(
      fixtures.slice(1, forms.length).map(({ basis }) => basis),
      Array(3).fill("design"),
    );
    const desktop = boxOf(desk);
    const desktopProps = fixtures.filter(({ on }) => on === "desk");
    for (const [index, prop] of desktopProps.entries()) {
      const box = boxOf(prop);
      assert.equal(prop.y, desk.size[1]);
      assert.ok(box.x0 > desktop.x0 && box.x1 < desktop.x1, prop.name);
      assert.ok(box.z0 > desktop.z0 && box.z1 < desktop.z1, prop.name);
      for (const other of desktopProps.slice(index + 1))
        assert.ok(
          !boxesMeet(box, boxOf(other)),
          `${prop.name} and ${other.name}`,
        );
    }
    for (const [
      index,
      [form, registeredAs, size, model],
    ] of newFixtures.entries()) {
      const item = fixtures[forms.length + index];
      assert.equal(item.form, form);
      assert.equal(item.registeredAs, registeredAs);
      assert.deepEqual(item.size, size);
      assert.match(item.basis, model);
    }
  });

  test(`${f.code} keeps the approach, threshold and guard's refusal movement clear`, () => {
    const { post, block } = DOOR_GUARD;
    const ground = [desk, seat];
    const boxes = ground.map(boxOf);
    const sweep = aabb(
      d.x + (post.x + block.x) / 2,
      door.y + 0.9,
      d.z + (post.z + block.z) / 2,
      Math.abs(block.x - post.x) + 0.52,
      1.8,
      Math.abs(block.z - post.z) + 0.4,
    );
    assert.ok(fixtures.every((item) => !boxesMeet(sweep, boxOf(item))));
    assert.ok(!boxesMeet(...boxes));
    const front = d.shell.hallHalfDepth;
    for (const fixture of ground) {
      const point = at(fixture.x, fixture.z);
      assert.equal(site.walk.surface(point.x, point.z, point.y, new Map()), 0);
      assert.ok(blocked(point, boxes), fixture.code);
      assert.ok(boxOf(fixture).z0 > d.z + front, fixture.code);
    }

    const aisle = aabb(d.x, 0.9, d.z + front + 1, 3.4, 1.8, 6);
    assert.ok(fixtures.every((item) => !boxesMeet(aisle, boxOf(item))));
    const threshold = at(0, front);
    const outside = at(0, front + 4);
    const inside = at(0, front - 2);
    const closed = aabb(threshold.x, 2, threshold.z, 3.45, 4, 0.24);
    assert.ok(blocked(threshold, [...boxes, closed]));
    const walk = (from, to) =>
      pointerRoute(site.walk.surface, from, to, boxes, new Map());
    for (const [from, to] of [
      [outside, inside],
      [inside, outside],
    ]) {
      const route = walk(from, to);
      assert.ok(route.length);
      assert.ok(route.every(({ x, y }) => x === d.x && y === 0));
    }
    const visitor = at(post.x + 1.4, post.z + 1.7);
    const guard = at(post.x, post.z);
    assert.ok(walk(outside, visitor).length);
    assert.ok(Math.hypot(visitor.x - guard.x, visitor.z - guard.z) < 2.9);
  });

  test(`${f.code} rendered fixture faces can each open their own description`, (t) => {
    fakeCanvas(t);
    const scene = new Group();
    const boxes = [];
    const targets = [];
    doorPostFixtures(scene, door, boxes, targets);
    scene.updateMatrixWorld(true);
    t.after(() => disposeGroup(scene));
    assert.deepEqual(boxes, [boxOf(desk), boxOf(seat)]);
    const plate = targets.find(({ userData }) => userData.dismiss);
    assert.ok(plate);
    assert.equal(plate.userData.prompt, "Read the floor security sign");
    const viewZ = d.z + desk.z + desk.size[2] / 2 + 1.35;
    function checkDescription(item, eye, point) {
      const ray = new Raycaster(eye, point.sub(eye).normalize());
      const [hit] = ray.intersectObjects(targets, false);
      assert.equal(hit?.object.userData.title, `${item.code} · ${item.name}`);
      assert.equal(
        hit.object.userData.prompt,
        `${item.code} · Read about the ${item.name.toLowerCase()}`,
      );
      const result = hit.object.userData.use();
      if (result.framing) return assert.ok(result.framing === plate, item.code);
      assert.equal(result.subject.code, item.code);
      assert.equal(result.subject.use, item.note);
    }
    for (const item of [desk, seat, book, radio]) {
      const [width, height, depth] = item.size;
      const side = item === seat && seat.reviewSeat;
      const viewX = side
        ? desk.x - 1.15
        : item === seat
          ? seat.x - 0.32
          : desk.x;
      checkDescription(
        item,
        new Vector3(d.x + viewX, 1.61, side ? d.z + desk.z - 0.05 : viewZ),
        new Vector3(
          d.x + item.x - (item === desk ? width * 0.1 : 0),
          item.y +
            (item === seat ? seatTop : height * (item === radio ? 0.21 : 1)),
          d.z + item.z + depth * (item === radio ? 0.49 : 0.22),
        ),
      );
    }
    if (chair) {
      const [width, height, depth] = seat.size,
        x = d.x + seat.x,
        back = d.z + seat.z - depth / 2 + seat.backInset,
        slatY = seat.y + height - seat.upperSlatTopGap;
      checkDescription(
        seat,
        new Vector3(d.x + desk.x - 1.15, 1.61, d.z + desk.z - 0.05),
        new Vector3(x, slatY, back),
      );
      const air = new Raycaster(
        new Vector3(x, seat.y + seatTop + 0.08, back - 0.1),
        new Vector3(0, 0, 1),
        0,
        depth / 2,
      );
      assert.equal(air.intersectObjects(targets, false).length, 0);
      const visible = new Box3();
      for (const mesh of targets)
        if (mesh.userData.title?.startsWith(seat.code))
          visible.expandByObject(mesh, true);
      assert.ok(Math.abs(visible.max.y - (seat.y + height)) < 1e-6);
      assert.ok(Math.abs(visible.max.x - (x + width / 2)) < 1e-6);
      assert.ok(Math.abs(visible.min.z - (d.z + seat.z - depth / 2)) < 1e-6);
    }
    for (const item of fixtures.slice(forms.length)) {
      const visibleBox = new Box3();
      for (const target of targets) {
        if (target.userData.title?.startsWith(item.code))
          visibleBox.expandByObject(target, true);
      }
      const expected = boxOf(item);
      for (const axis of ["x", "y", "z"]) {
        assert.ok(
          Math.abs(visibleBox.min[axis] - expected[axis + "0"]) < 0.001,
          `${item.code} minimum ${axis}`,
        );
        assert.ok(
          Math.abs(visibleBox.max[axis] - expected[axis + "1"]) < 0.001,
          `${item.code} maximum ${axis}`,
        );
      }
      const mounted = item.mount === "wall";
      const standX = d.x + (mounted ? item.x : desk.x);
      const standZ = mounted ? d.z + item.z + 2.05 : viewZ;
      for (const dx of [-0.25, 0, 0.25])
        for (const dz of [-0.25, 0, 0.25])
          checkDescription(
            item,
            new Vector3(standX + dx, 1.61, standZ + dz),
            new Vector3(d.x + item.x, item.y + item.size[1] / 2, d.z + item.z),
          );
    }
    // Stand far enough back that the tabletop hides the seat. At the
    // near viewing point the higher sight line now clears the D01 desk.
    const front = new Vector3(
      d.x + seat.x + 1.05,
      1.61,
      viewZ + (seat.reviewSeat ? 0.9 : 0),
    );
    const point = new Vector3(d.x + seat.x, seatTop, d.z + seat.z);
    const ray = new Raycaster(front, point.sub(front).normalize());
    const hits = ray.intersectObjects(targets, false);
    assert.ok(hits[0]?.object.userData.title.startsWith(desk.code));
    assert.ok(
      hits.some(({ object }) => object.userData.title?.startsWith(seat.code)),
    );
  });
}

test("the arrival register has a dedicated seat while the other posts keep their layout", () => {
  const [arrival, ...others] = siteOf(visitorPlan.slug).floors;
  const [desk, chair, book, handset] = arrival.doorPost.fixtures;
  assert.equal(chair.form, "chair");
  assert.equal(chair.reviewSeat, true);
  assert.equal(chair.x, book.x);
  assert.ok(chair.z + chair.size[2] / 2 < desk.z - desk.size[2] / 2);
  assert.ok(book.x + book.size[0] / 2 < handset.x - handset.size[0] / 2);
  for (const floor of others) {
    const furniture = floor.doorPost.fixtures.slice(0, forms.length);
    assert.equal(furniture[1].form, "stool");
    assert.equal(furniture[1].reviewSeat, undefined);
    assert.deepEqual(
      furniture.map(({ x, z }) => [x, z]),
      [
        [-4.1, 14.52],
        [-4.9, 13.85],
        [-3.9, 14.55],
        [-4.45, 14.47],
      ],
    );
  }
});

test("the shared door post fixtures keep their dimensions and independent instances", () => {
  const office = postSection(officePlan);
  const visitor = postSection(visitorPlan);
  const specification = ({ form, name, size, basis }) => ({
    form,
    name,
    size,
    basis,
  });
  assert.deepEqual(
    office.fixtures.filter(({ form }) => form !== "stool").map(specification),
    visitor.fixtures
      .slice(0, forms.length)
      .filter(({ form }) => form !== "chair")
      .map(specification),
  );
  const [, chair] = visitor.fixtures;
  const [, secondChair] = fullDoorPost(WOODEN_GUARD_CHAIR).fixtures;
  assert.deepEqual(specification(chair), specification(secondChair));
  assert.equal(chair.seatHeight, secondChair.seatHeight);
  assert.match(chair.formBasis, /Ekram Sweaters.*Bangladesh/);
  assert.notEqual(chair, secondChair);
  assert.notEqual(chair.size, secondChair.size);
  assert.notEqual(chair.size, WOODEN_GUARD_CHAIR.size);
  assert.notEqual(office.fixtures, visitor.fixtures);
  const building = siteOf(visitorPlan.slug).buildings.find(
    (b) => b.registerSlug === officePlan.slug,
  );
  const first = doorPostOf(office, building, "C13F1");
  const second = doorPostOf(office, building, "C13F2");
  for (const [index, item] of first.fixtures.entries()) {
    const other = second.fixtures[index];
    assert.notEqual(item, other);
    assert.notEqual(item.size, other.size);
    assert.notEqual(item.code, other.code);
    assert.notEqual(item.size, office.fixtures[index].size);
    assert.notEqual(office.fixtures[index].size, visitor.fixtures[index].size);
  }
});

test("a chair requires a seat surface below its overall height", () => {
  const site = siteOf(visitorPlan.slug),
    floor = site.floors[0],
    building = site.building(floor.division);
  for (const seatHeight of [undefined, 0, WOODEN_GUARD_CHAIR.size[1]]) {
    const post = fullDoorPost({ ...WOODEN_GUARD_CHAIR, seatHeight });
    assert.throws(
      () => doorPostOf(post, building, floor.code),
      /C23F1 has an invalid door post fixture: Guard chair/,
    );
  }
});

test("all six Offices handsets draw the DP1400 case and keep the antenna and controls selectable", (t) => {
  const site = siteOf(visitorPlan.slug);
  assert.deepEqual(
    site.floors.map(({ code, level }) => [code, level]),
    [
      ["C23F1", 0],
      ["C23F2", 0],
      ["C23F6", 1],
      ["C23F3", 0],
      ["C23F4", 1],
      ["C23F5", 2],
    ],
  );
  fakeCanvas(t);
  const near = (actual, expected) =>
    assert.ok(
      Math.abs(actual - expected) < 1e-6,
      `Expected ${expected} but measured ${actual}`,
    );
  for (const f of site.floors) {
    const d = site.building(f.division),
      y = f.level * STOREY_HEIGHT,
      desk = f.doorPost.fixtures.find(({ form }) => form === "desk"),
      radio = f.doorPost.fixtures.find(({ form }) => form === "radio"),
      scene = new Group(),
      targets = [];
    assert.deepEqual(radio.size, [0.062, 0.245, 0.044]);
    assert.equal(radio.bodyHeight, 0.128);
    assert.equal(radio.basis, "design");
    assert.match(
      radio.bodyBasis,
      /Motorola Solutions DP1400.*2,250 mAh.*United States/,
    );
    doorPostFixtures(scene, { d, f, y }, [], targets);
    scene.updateMatrixWorld(true);
    t.after(() => disposeGroup(scene));
    const title = `${radio.code} · ${radio.name}`,
      parts = targets.filter(({ userData }) => userData.title === title),
      casing = parts.find(
        ({ geometry }) => geometry.type === "RoundedBoxGeometry",
      ),
      antenna = parts.find(
        ({ geometry, scale }) =>
          geometry.type === "CylinderGeometry" && scale.y > 0.1,
      ),
      button = parts.find(({ position }) => position.x < radio.x - 0.03),
      casingBox = new Box3().setFromObject(casing, true),
      antennaBox = new Box3().setFromObject(antenna, true),
      handsetBox = new Box3();
    assert.equal(parts.length, 9);
    const casingSize = casingBox.getSize(new Vector3());
    near(casingSize.x, 0.062);
    near(casingSize.y, 0.128);
    near(casingSize.z, 0.044);
    near(casingBox.min.y, y + desk.y + desk.size[1]);
    near(antennaBox.min.y, casingBox.max.y);
    near(antennaBox.getSize(new Vector3()).y, 0.117);
    near(antennaBox.max.y, casingBox.min.y + 0.245);
    for (const part of parts) {
      handsetBox.expandByObject(part, true);
      const point = part.getWorldPosition(new Vector3());
      if (part === casing) point.y -= 0.035;
      const sight =
          part === button ? new Vector3(-1, 0, 0) : new Vector3(0, 0, 1),
        eye = point.clone().addScaledVector(sight, 0.15),
        [hit] = new Raycaster(eye, sight.negate()).intersectObjects(
          targets,
          false,
        );
      assert.equal(
        hit?.object.id,
        part.id,
        `${radio.code} part at ${point.toArray()}`,
      );
      assert.equal(
        hit.object.userData.prompt,
        `${radio.code} · Read about the two-way radio handset`,
      );
      assert.equal(hit.object.userData.use().subject.code, radio.code);
    }
    near(handsetBox.min.x, casingBox.min.x - 0.002);
    near(handsetBox.max.x, casingBox.max.x);
    near(handsetBox.min.z, casingBox.min.z);
    near(handsetBox.max.z, casingBox.max.z + 0.002);
    near(handsetBox.max.y, antennaBox.max.y);
  }
});

test("the training post moves all nine targets once and restores the plate and switch", (t) => {
  const site = siteOf(visitorPlan.slug),
    [f] = site.floors,
    d = site.building(f.division),
    group = new Group(),
    door = { d, f, group, y: 0 },
    p = { x: d.x - 4, y: 0, z: d.z + 16 },
    root = new Group(),
    targets = [],
    boxes = [],
    radios = new Map(),
    floorRegister = createFloorEntryRegister({ floors: [f], visitor: "demo" }),
    ink = fakeCanvas(t);
  group.position.set(d.x, 0, d.z);
  root.add(group);
  floorRegister.open = t.mock.fn();
  const stop = doorPostFixtures(
    root,
    door,
    boxes,
    targets,
    floorRegister,
    radios,
  );
  // Use the guard's ordinary duty loop without fetching the separate GLB rig.
  delete globalThis.document;
  const guard = floorDoorGuard(root, new Map([[f.id, door]]), {
    boxes,
    radios,
    floorRegister,
  });
  t.after(() => {
    guard.dispose();
    stop();
    disposeGroup(root);
  });
  const handset = radios.get(f.id),
    parts = targets.filter((mesh) =>
      mesh.userData.title?.startsWith("C23F1E116 "),
    ),
    plate = targets.find((mesh) => mesh.userData.dismiss),
    torch = targets.find((mesh) => mesh.userData.title?.includes("Torch")),
    tick = () => guard.step(1 / 60, p, false),
    until = (stage) => {
      for (let i = 0; i < 800; i++) {
        tick();
        if (guard.state().radio === stage) return;
      }
      assert.fail("Missing handset phase " + stage);
    },
    locations = () => parts.map((m) => m.getWorldPosition(new Vector3())),
    rest = locations();
  const book = f.doorPost.fixtures.find(({ form }) => form === "register");
  const page = targets.find(
    (mesh) =>
      mesh.userData.title?.startsWith(book.code) &&
      mesh.material.map &&
      mesh.rotation.x < 0,
  );
  assert.deepEqual(page.getWorldPosition(new Vector3()).toArray(), [
    d.x + book.x,
    book.y + book.size[1],
    d.z + book.z,
  ]);
  assert.ok(page.userData.use().framing === plate);
  assert.deepEqual(floorRegister.open.mock.calls[0].arguments, [
    f.id,
    door.pen.view,
  ]);
  assert.ok(parts.every((mesh) => group.getObjectById(mesh.id) === mesh));
  assert.equal(parts.length, 9);
  tick();
  assert.ok(parts[0].userData.use().framing === plate);
  assert.match(ink.at(-1), /Guard busy/);
  plate.userData.dismiss();
  guard.group.userData.modelReady = true;
  for (const part of parts)
    assert.deepEqual(part.userData.use(), { overview: true });
  assert.equal(guard.state().radio, "approach");
  until("talk");
  assert.equal(handset.sample().pressed, true);
  assert.ok(locations().every((point, i) => point.y > rest[i].y + 0.5));
  assert.match(ink.at(-1), /Press to talk/);
  // Reading about the torch leaves the call on the training sign.
  assert.match(torch.userData.use().subject.name, /Torch/);
  until("listen");
  assert.equal(handset.sample().pressed, false);
  assert.match(ink.at(-1), /Control replies/);
  until("return");
  assert.deepEqual(locations(), rest);
  until(null);
  assert.equal(handset.sample(), null);
  assert.match(ink.at(-1), /Show your pass/);
  assert.deepEqual(floorRegister.rows(f.id), []);
  parts.at(-1).userData.use();
  until("talk");
  guard.step(1 / 60, p, true);
  assert.deepEqual(locations(), rest);
  assert.equal(handset.sample(), null);
  assert.equal(guard.state(), null);
});

test("a radio fixture requires a sourced case height below the antenna tip", () => {
  const site = siteOf(visitorPlan.slug),
    [f] = site.floors,
    d = site.building(f.division),
    post = postSection(visitorPlan);
  for (const change of [
    { bodyHeight: undefined },
    { bodyHeight: 0 },
    { bodyHeight: 0.245 },
    { bodyBasis: " " },
  ]) {
    const fixtures = post.fixtures.map((item) =>
      item.form === "radio" ? { ...item, ...change } : item,
    );
    assert.throws(
      () => doorPostOf({ ...post, fixtures }, d, f.code),
      /C23F1 has an invalid door post fixture: Two-way radio handset/,
    );
  }
});

test("C23's staff key box sits flush to the solid plinth outside the sliding door's travel", () => {
  const {
    buildings: [d],
    floors: [f],
  } = siteOf(visitorPlan.slug);
  const item = f.doorPost.fixtures.find(({ form }) => form === "key-box");
  assert.equal(item.mount, "wall");
  assert.match(item.note, /without a key/);
  const door = { d, f, y: 0 };
  const box = doorPostBox(item, door);
  const face = d.z + d.form.hall.z1 + FACADE_PLINTH.depth / 2;
  assert.ok(Math.abs(box.z0 - face) < 1e-9);
  assert.ok(box.y0 > door.y && box.y1 < door.y + FACADE_PLINTH.height);
  const rendered = [];
  processFacade(
    {
      box(x, y, z, w, h, depth) {
        rendered.push(aabb(d.x + x, y, d.z + z, w, h, depth));
      },
    },
    d.form,
    1,
    true,
  );
  assert.ok(
    rendered.some(
      (wall) =>
        Math.abs(wall.z1 - box.z0) < 1e-9 &&
        wall.x0 < box.x0 &&
        wall.x1 > box.x1 &&
        wall.y0 < box.y0 &&
        wall.y1 > box.y1,
    ),
    "The fitted cabinet needs a continuous physical backing.",
  );
  const track = entranceTrack(d);
  assert.ok(box.x1 < d.x - track.width / 2 - track.travel);
  const section = postSection(visitorPlan);
  const fixture = section.fixtures.find(({ form }) => form === "key-box");
  for (const change of [{ x: 0 }, { y: FACADE_PLINTH.height }]) {
    const fixtures = section.fixtures.map((entry) =>
      entry === fixture ? { ...entry, ...change } : entry,
    );
    assert.throws(
      () => doorPostOf({ ...section, fixtures }, d, f.code),
      /C23F1 has an invalid door post fixture: Staff emergency key box/,
    );
  }
});
