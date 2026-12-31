import assert from "node:assert/strict";
import test from "node:test";
import { Box3, Group, Vector3 } from "three";
import { WALL } from "../core/line-rooms.js";
import { ROOM_DOOR_NAME } from "../core/room-access.js";
import { designReference } from "../src/design-reference.js";
import { drawLab } from "../src/lab-reference.js";
import { disposeGroup } from "../src/render-kit.js";
import { DOOR } from "../src/room-doors.js";

test("lab references select distinct equipment without creating floor targets", () => {
  for (const [title, kind] of [
    ["Glassware set, titration", "glassware"],
    ["Burette and stand", "burette"],
    ["Eye-wash station", "eyewash"],
    ["Spill containment tray", "tray"],
    ["Chemical-resistant apron", "apron"],
    ["Safety shower", "shower"],
    [ROOM_DOOR_NAME, "sliding-door"],
  ]) {
    const [model] = designReference({ title, category: "equipment" });
    assert.equal(model.reference, true, title);
    assert.equal(model.kind, kind, title);
    const scene = new Group(),
      root = new Group();
    scene.add(root);
    assert.equal(drawLab(root, kind), true);
    assert.ok(root.children.length > 1, kind);
    const size = new Box3().setFromObject(root).getSize(new Vector3());
    assert.ok(
      size.toArray().every((n) => Number.isFinite(n) && n > 0),
      kind,
    );
    root.traverse((part) => {
      assert.equal(part.userData.use, undefined);
      assert.equal(part.userData.supportFloor, undefined);
    });
    if (kind === "sliding-door") {
      const reader = root.getObjectByName("Card reader");
      assert.equal(reader.position.y, DOOR.readerHeight);
      assert.equal(reader.position.x, WALL.entry / 2 + DOOR.readerOffset);
      assert.ok(new Box3().setFromObject(reader).min.x > WALL.entry / 2);
    }
    disposeGroup(scene);
  }
  const root = new Group();
  assert.equal(drawLab(root, "unknown"), false);
  assert.equal(root.children.length, 0);
});

test("dye-liquor pump reference draws a bounded pump envelope", () => {
  const [model] = designReference({
    title: "Dye liquor pump",
    category: "machine",
    review: { reference: { name: "Sellco Bangladesh" } },
  });
  assert.equal(model.reference, "online");
  assert.equal(model.kind, "dye-liquor-pump");
  const root = new Group();
  assert.equal(drawLab(root, model.kind), true);
  const size = new Box3().setFromObject(root).getSize(new Vector3());
  assert.ok(size.x > 1 && size.y > 0.7 && size.z > 0.4);
  disposeGroup(root);
});

test("dye dosing reference draws tanks, manifold and control cabinet", () => {
  const [model] = designReference({
    title: "Dye dosing unit",
    category: "machine",
    review: { reference: { name: "Tropical Knitex" } },
  });
  assert.equal(model.kind, "dye-dosing-unit");
  const root = new Group();
  assert.equal(drawLab(root, model.kind), true);
  const size = new Box3().setFromObject(root).getSize(new Vector3());
  assert.ok(size.x > 1.6 && size.y > 1.3 && size.z > 0.5);
  disposeGroup(root);
});

test("package dyeing machine reuses the complete sourced assembly envelope", () => {
  const [model] = designReference({
    title: "Package dyeing machine (Fong's or Thies type)",
    category: "machine",
    review: { reference: { name: "Sellco Bangladesh" } },
  });
  assert.equal(model.kind, "package-dyeing-machine");
  const root = new Group();
  assert.equal(drawLab(root, model.kind), true);
  const size = new Box3().setFromObject(root).getSize(new Vector3());
  assert.ok(size.x > 1.8 && size.y > 1.9 && size.z > 0.6);
  disposeGroup(root);
});
