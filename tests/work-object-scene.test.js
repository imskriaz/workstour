// Each floor with placed work objects is built with its interior, and every
// piece is approached, selected and read. Walks check what now stands there.
import assert from "node:assert/strict";
import test from "node:test";
import { Raycaster, Scene, Vector3 } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { boxesMeet, inside } from "../core/boxes.js";
import { floorObjectsOf } from "../core/floor-objects.js";
import { lineHallOf } from "../core/line-layout.js";
import { objectBox, objectKinds } from "../core/object-kinds.js";
import { STOREY_HEIGHT } from "../core/world.js";
import { lineCrewPosts } from "../shared/line-crew.js";
import { pointerRoute } from "../shared/pointer-walk.js";
import { siteOf } from "../shared/site.js";
import { blocked } from "../shared/traversal.js";
import { floorDetail } from "../server/floors.js";
import { recordPageFor } from "../core/record-pages.js";
import { campusWorld } from "../src/campus-world.js";
import { floorWorkerBox } from "../src/floor-people.js";
import { createLineFloor } from "../src/line-floor.js";
import { canvas } from "./kit.js";
import { floorRoute } from "../tools/floor-route.mjs";
import { pageTable } from "../src/practice-page.js";

test("every placed floor object has a clear approach, its own hit and a shared card", (t) => {
  const painted = [];
  canvas(t, (line) => painted.push(String(line)));
  t.mock.method(GLTFLoader.prototype, "loadAsync", () => new Promise(() => {}));
  const site = siteOf("visitor-centre");
  for (const [code, pieces, walks] of [
    ["C23F2", 174, []],
    [
      "C23F4",
      44,
      [
        [8.7, -10, 5.8],
        [8.7, -5.7, 5.6],
        [0.775, -8.5, 0.775],
        [0.775, 9.6, 1.5],
        [-4.7, -4.5, -5.2],
        [-10, -8.25, -12],
        [-35.59, 4.2, -17.9],
      ],
    ],
    [
      "C23F5",
      107,
      [
        [10.72, -15.9, 10.72],
        ...[4.5, 6.5, 7, 11.5, 19.5].map((x) => [-0.25, x, -2.75]),
      ],
    ],
    ["C23F6", 37, []],
  ]) {
    const floor = site.floors.find((floor) => floor.code === code);
    const d = site.building(floor.division);
    const { post, work } = floorObjectsOf(floor, d);
    const openShelves = new Set(
      lineHallOf(d, floor)
        .groups.flatMap(({ items }) =>
          items.filter((item) => item.openShelf !== undefined),
        )
        .map(({ n }) => n),
    );
    const world = campusWorld(new Scene(), site, [], { trucks: false });
    const lowerWorktops = new Set(
      lineHallOf(d, floor)
        .groups.filter(
          (group) => group.worktop < group.height && !group.surfaceOnly,
        )
        .flatMap(({ items }) => items.map(({ n }) => n)),
    );
    t.after(() => world.dispose());
    const interior = createLineFloor(floorDetail(floor.id));
    t.after(() => interior.dispose());
    interior.group.position.set(d.x, floor.level * STOREY_HEIGHT, d.z);
    interior.group.traverse((part) => part.layers.enable(1));
    world.root.add(interior.group);
    world.root.updateMatrixWorld(true);
    const sceneMeshes = [];
    world.root.traverseVisible((o) => {
      if (o.isMesh && o.layers.isEnabled(1)) sceneMeshes.push(o);
    });
    const base = floor.level * STOREY_HEIGHT;
    const worldPoint = (x, y, z) => new Vector3(d.x + x, base + y, d.z + z);
    // One tall card for every record and one low card for the rest.
    for (const item of work) {
      const target = world.targets.find((mesh) => mesh.name === item.code);
      const kind = objectKinds.get(item.kind);
      assert.equal(target?.userData.supportFloor, floor.id, item.code);
      const origin = worldPoint(item.x, item.y, item.z);
      const box = objectBox({ ...item, x: origin.x, y: origin.y, z: origin.z });
      // Touching faces can differ by a few floating point units.
      for (const axis of ["x", "y", "z"]) {
        box[axis + "0"] += 1e-7;
        box[axis + "1"] -= 1e-7;
      }
      const solids = world.boxes.filter((solid) => boxesMeet(solid, box));
      // The rack keeps its walking envelope around the open shelf; the
      // visible shelf and carton geometry are tested separately below.
      assert.equal(
        solids.length,
        openShelves.has(item.on) ||
          lowerWorktops.has(item.on) ||
          (kind.mount === "floor" && !kind.walkable)
          ? 1
          : 0,
        item.code,
      );
      const owned = new Set();
      target.traverse((mesh) => owned.add(mesh));
      const nearby = sceneMeshes.filter(
        (mesh) => !owned.has(mesh) && mesh.material?.visible !== false,
      );
      if (
        kind.mount === "desk" ||
        (kind.mount === "floor" && code !== "C23F6")
      ) {
        const down = new Raycaster(
          origin.clone().setY(origin.y + 0.035),
          new Vector3(0, -1, 0),
          0,
          0.05,
        );
        assert.ok(
          Math.abs(down.intersectObjects(nearby)[0]?.point.y - origin.y) < 1e-5,
          item.code + " support",
        );
      }
      const w = item.size[0],
        h = item.size[1];
      const points =
        kind.mount === "desk"
          ? [0, -0.32, 0.32].map((fraction) =>
              origin.clone().add(new Vector3(w * fraction, h * 0.62, 0)),
            )
          : [
              origin
                .clone()
                .add(
                  new Vector3(0, h * (kind.mount === "floor" ? 0.81 : 0.5), 0),
                ),
            ];
      let selected;
      for (const distance of [1.15, 1.5, 1.9]) {
        if (selected) break;
        for (let i = 0; i < 16 && !selected; i++) {
          const angle = (i * Math.PI) / 8;
          const eye = worldPoint(
            item.x + distance * Math.sin(angle),
            1.61,
            item.z + distance * Math.cos(angle),
          );
          if (
            world.boxes.some(
              (b) =>
                b.y0 < base + 1.5 &&
                b.y1 > base + 0.1 &&
                inside(eye.x, eye.z, b, 0.23),
            )
          )
            continue;
          for (const point of points) {
            const ray = new Raycaster(
              eye,
              point.clone().sub(eye).normalize(),
              0,
              4.25,
            );
            const [hit] = ray.intersectObjects(world.targets);
            if (
              !owned.has(hit?.object) ||
              hit.object.userData.use !== target.userData.use
            )
              continue;
            ray.far = hit.distance + 0.015;
            if (ray.intersectObjects(sceneMeshes)[0]?.object !== hit.object)
              continue;
            selected = { point: hit.point, eye, object: hit.object };
            break;
          }
        }
      }
      assert.ok(selected, item.code + " selection");
      const { subject } = selected.object.userData.use(selected);
      assert.equal(subject.code, item.code);
      assert.equal(subject.floor, floor.id);
      assert.equal(subject.section, item.section);
      assert.equal(subject.use, item.note);
      const expectedPage = recordPageFor(item.kind, item.recordVariant);
      assert.deepEqual(subject.page, expectedPage);
      if (expectedPage && code === "C23F2")
        assert.ok(pageTable(expectedPage)?.length >= 2, item.code);
      if (item.stock)
        assert.equal(
          subject.holds,
          `${item.stock} ${item.stockLabel ?? "tags in this tray"}`,
        );
      if (item.units) {
        const total = work
          .filter((p) => p.kind === item.kind && p.section === item.section)
          .reduce((n, p) => n + (p.units ?? 1), 0);
        assert.equal(
          subject.holds,
          `${item.units} of ${total} in the register`,
        );
      }
    }
    assert.equal(work.length, pieces);
    // From the spine through each room's doorway, both ways, to what now
    // stands there: [door z, x, z].
    for (const [z, x, endZ] of walks) {
      const start = worldPoint(0, 0, z);
      const end = worldPoint(x, 0, endZ);
      for (const [from, to] of [
        [start, end],
        [end, start],
      ])
        assert.ok(
          pointerRoute(site.walk.surface, from, to, world.boxes, new Map())
            .length,
          `${code} accessible from ${from.x}, ${from.z}`,
        );
    }
    const guardTarget = world.targets.find(
      (mesh) => mesh.name === post.added[0].code,
    );
    assert.equal(guardTarget.userData.use().subject.code, post.added[0].code);
  }
});

test("every Buying office prop has a selection approach and a return path to the entry", () => {
  const site = siteOf("visitor-centre");
  const floor = site.floors.find(({ code }) => code === "C23F2");
  const building = site.building(floor.division);
  const { work } = floorObjectsOf(floor, building);
  const door = [building.x, building.z + building.shell.hallHalfDepth - 0.9];
  const route = floorRoute(site, floor);
  try {
    const crew = lineCrewPosts(floorDetail(floor.id)),
      receptionist = crew.find(({ role }) => role === "Gate receptionist"),
      escort = crew.find(({ role }) => role === "Visitor escort"),
      escortX = building.x + escort.x,
      escortZ = building.z + escort.z,
      book = work.find(({ code }) => code === "C23F2E231"),
      stand = route.approach(book)?.stand;
    assert.ok(stand, `${book.code} has a reading position`);
    // The security post has a desk in front of its standing worker. The route
    // must reject the straight crossing through that furniture and find a
    // detour when one is available, matching the browser's collision boxes.
    const guardFurnitureStart = [building.x - 14, building.z + 10.6],
      guardFurniture = [building.x - 18, building.z + 10.6],
      guardFurnitureDetour = [building.x - 18, building.z + 11.4];
    assert.equal(
      route.path(guardFurnitureStart, guardFurniture),
      null,
      "the route does not cross the security post furniture",
    );
    assert.ok(
      route.path(guardFurnitureStart, guardFurnitureDetour)?.length > 1,
      "the route can go around the security post furniture",
    );
    assert.equal(
      blocked({ x: stand[0], y: 0, z: stand[1] }, [
        floorWorkerBox(
          building.x + receptionist.x,
          0,
          building.z + receptionist.z,
          false,
        ),
      ]),
      false,
      `${book.code} can be read without standing on the receptionist`,
    );
    assert.ok(
      route.path([escortX - 0.8, escortZ], [escortX + 0.8, escortZ])?.length >
        1,
      "the walk to the showroom goes around the visitor escort",
    );
    for (const item of work) {
      const approach = route.approach(item);
      assert.ok(approach, item.code + " approach");
      assert.ok(
        route.path(door, approach.stand)?.length,
        item.code + " from door",
      );
      assert.ok(
        route.path(approach.stand, door)?.length,
        item.code + " back to door",
      );
    }
  } finally {
    route.dispose();
  }
});
