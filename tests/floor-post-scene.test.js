// Every public campus is built as the visitor sees it, and every floor's post
// is selected, read and checked for room among all that campus's solids.
import assert from "node:assert/strict";
import test from "node:test";
import { Raycaster, Scene, Vector3 } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { boxesMeet } from "../core/boxes.js";

import { floorPostOf } from "../core/floor-post.js";
import { objectBox, objectKinds } from "../core/object-kinds.js";
import { STOREY_HEIGHT, WORLD } from "../core/world.js";
import { statusInventory } from "../server/status-inventory.js";
import { PUBLIC_CAMPUSES } from "../shared/campus.js";
import { siteOf } from "../shared/site.js";
import { campusWorld } from "../src/campus-world.js";

import { canvas } from "./kit.js";

// Where a visitor's pointer comes from for each piece: down onto what lies on
// the desk, and level from the front for what stands or hangs.
function aim(item, d, y) {
  const [width, height] = item.size;
  const target = new Vector3(d.x + item.x, y + item.y, d.z + item.z);
  if (item.on) {
    target.y += height / 2;
    return [target.clone().setY(target.y + 0.5), new Vector3(0, -1, 0)];
  }
  if (item.form === "desk") {
    target.x += width * 0.3;
    target.y += height - 0.017;
  } else if (item.form === "stool") target.y += height - 0.023;
  else target.y += height / 2;
  return [target.clone().setZ(target.z + 0.45), new Vector3(0, 0, -1)];
}

test("every campus builds its posts, clear and selectable piece by piece", (t) => {
  const painted = [];
  canvas(t, (line) => painted.push(String(line)));
  t.mock.method(GLTFLoader.prototype, "loadAsync", async () => ({
    scene: new Scene(),
  }));
  let checked = 0,
    mostSelected = 0;
  for (const campus of PUBLIC_CAMPUSES) {
    const site = siteOf(campus.slug);
    const world = campusWorld(new Scene(), site, [], { trucks: false });
    world.root.updateMatrixWorld(true);
    const added = new Set();
    for (const floor of site.floors) {
      const d = site.building(floor.division);
      const post = floorPostOf(floor, d);
      const y = floor.level * STOREY_HEIGHT;
      for (const item of post.objects.filter(
        (o) => !o.on && o.mount !== "wall",
      )) {
        const box = objectBox({
          ...item,
          x: d.x + item.x,
          y: y + item.y,
          z: d.z + item.z,
        });
        const met = world.boxes.filter((other) => boxesMeet(box, other));
        assert.equal(met.length, 1, `${item.code} has ${met.length} solids`);
      }
      const targets = world.targets.filter((mesh) =>
        mesh.userData.title?.startsWith(floor.code + "E"),
      );
      for (const item of post.objects) {
        const ray = new Raycaster(...aim(item, d, y));
        const [hit] = ray.intersectObjects(targets, false);
        assert.equal(
          hit?.object.userData.title,
          `${item.code} · ${item.name}`,
          `${campus.slug} ${item.form}`,
        );
        if (!post.added.includes(item)) continue;
        added.add(hit.object);
        const { subject } = hit.object.userData.use(),
          kind = objectKinds.get(item.kind);
        assert.equal(subject.code, item.code);
        assert.equal(subject.floor, floor.id);
        assert.equal(subject.use, item.note);
        assert.equal(subject.page, kind.page);
        assert.ok(!kind.page || kind.category === "record");
      }
      checked++;
    }
    mostSelected = Math.max(mostSelected, added.size);
    // One merged geometry for each kind and one surface for them all.
    const meshes = [...added].filter(
      (mesh) => mesh.material.vertexColors && !mesh.material.transparent,
    );
    assert.ok(new Set(meshes.map((m) => m.material)).size <= 1);
    assert.ok(new Set(meshes.map((m) => m.geometry)).size <= 16);
    world.dispose();
  }
  assert.equal(checked, WORLD.floors.filter(({ campus }) => campus).length);
  t.diagnostic(
    `most added post targets selected on one campus: ${mostSelected}`,
  );
});

test("the status board publishes the expected target for every floor security entry", async () => {
  const { inventory, errors } = await statusInventory(process.cwd());
  assert.deepEqual(errors, []);
  const installed = new Map(WORLD.floors.map((floor) => [floor.code, floor]));
  let floors = 0;
  for (const campus of inventory.campuses)
    for (const floor of campus.floors) {
      const entries = floor.objects.filter(({ id }) =>
        id.startsWith(`${floor.code}-floor-security-`),
      );
      assert.equal(entries.length, 12, floor.code);
      const hasPost = Boolean(installed.get(floor.code).doorPost);
      const arrival = floor.code === "C23F1";
      for (const { id, title, category, target } of entries) {
        let expected = "panel";
        if (category === "role") expected = hasPost ? "crew" : "door-guard";
        if (title === "Door access card reader")
          expected = hasPost ? "reader" : "door-reader";
        if (title === "Two-way radio handset" && arrival) expected = "register";
        assert.equal(target, expected, id);
      }
      assert.equal(
        entries.filter(({ review }) => review).length,
        floor.code === "C23F1"
          ? 6
          : floor.code === "C23F3"
            ? 12
            : floor.code === "C1F1"
              ? 12
              : 0,
      );
      if (floor.code === "C23F3") {
        const detector = siteOf("visitor-centre")
          .floors.find(({ code }) => code === floor.code)
          .doorPost.fixtures.find(({ form }) => form === "detector");
        assert.equal(detector.code, "C23F3E216");
        assert.match(
          entries.find(
            ({ title }) => title === "Hand-held metal detector, floor",
          )?.review.software,
          /C23F3E216/,
        );
        const radio = siteOf("visitor-centre")
          .floors.find(({ code }) => code === floor.code)
          .doorPost.fixtures.find(({ form }) => form === "radio");
        assert.equal(radio.code, "C23F3E215");
        assert.equal(
          entries.find(({ title }) => title === "Two-way radio handset")
            ?.target,
          "panel",
        );
      }
      floors++;
    }
  assert.equal(floors, 489);
});
