import assert from "node:assert/strict";
import test from "node:test";
import { Box3, Group, Raycaster, Vector3 } from "three";
import { doorPostBox } from "../core/door-post.js";
import { siteOf } from "../shared/site.js";
import { FACADE_WALL_DEPTH } from "../src/campus-building.js";
import { doorPostFixtures } from "../src/door-post-fixtures.js";
import { disposeGroup } from "../src/render-kit.js";
import { fakeCanvas } from "./kit.js";

test("only the D01 guard post adds permanent readable notices after its fixture targets", (t) => {
  const ink = fakeCanvas(t);
  const site = siteOf("visitor-centre");
  for (const f of site.floors) {
    const d = site.building(f.division);
    const scene = new Group(),
      group = new Group(),
      boxes = [],
      targets = [],
      door = { d, f, group, y: 0 };
    group.position.set(d.x, 0, d.z);
    scene.add(group);
    doorPostFixtures(scene, door, boxes, targets);
    scene.updateMatrixWorld(true);
    t.after(() => disposeGroup(scene));
    assert.ok(targets.every((mesh) => group.getObjectById(mesh.id) === mesh));
    group.visible = false;
    const visible = [];
    scene.traverseVisible((object) => visible.push(object));
    assert.ok(targets.every((mesh) => !visible.includes(mesh)));
    group.visible = true;

    const notices = targets.filter((mesh) =>
      mesh.userData.objectCode?.endsWith("-notice"),
    );
    if (f.code !== "C23F1") {
      assert.deepEqual(notices, [], f.code);
      continue;
    }
    assert.deepEqual(notices, targets.slice(-2));
    const [plate] = targets;
    assert.equal(plate.userData.prompt, "Read the floor security sign");
    assert.deepEqual(plate.userData.use(), { framing: plate });
    assert.deepEqual(
      boxes,
      f.doorPost.fixtures.slice(0, 2).map((item) => doorPostBox(item, door)),
    );

    const wall = d.z + d.form.hall.z1 + FACADE_WALL_DEPTH / 2;
    for (const [index, [subject, x, copy]] of [
      [
        "safety",
        -5.55,
        [
          "Safety notice",
          "Talk to the guard",
          "Keep the exit clear",
          "Follow marked routes",
        ],
      ],
      [
        "visitor",
        -4.53,
        [
          "Visitor entry",
          "Account card",
          "Present it at the door reader.",
          "Reception",
          "Ask staff about the practice visit.",
          "Practice badges are for training only.",
        ],
      ],
    ].entries()) {
      const notice = notices[index];
      const centre = notice.getWorldPosition(new Vector3());
      const face = new Box3().setFromObject(notice);
      assert.equal(centre.x, d.x + x);
      assert.equal(centre.y, 2.3);
      assert.ok(Math.abs(centre.z - wall - 0.018) < 1e-6);
      assert.ok(face.min.y > new Box3().setFromObject(plate).max.y);
      const eye = new Vector3(d.x - 4.9, 1.61, wall + 2.55);
      const point = centre.clone().add(new Vector3(0.16, -0.12, 0));
      const [hit] = new Raycaster(
        eye,
        point.sub(eye).normalize(),
      ).intersectObjects(targets, false);
      assert.equal(hit?.object, notice);
      assert.equal(
        hit.object.userData.objectCode,
        `${f.code}-${subject}-notice`,
      );
      assert.equal(hit.object.userData.prompt, `Read the ${subject} notice`);
      assert.deepEqual(hit.object.userData.use(), { framing: notice });
      ink.length = 0;
      notice.userData.redraw();
      assert.deepEqual(ink, copy);
    }
  }
});
