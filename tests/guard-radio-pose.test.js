import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { Box3, Group, Matrix4, Vector3 } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { doorPostBox } from "../core/door-post.js";
import { createFloorEntryRegister } from "../core/floor-entry-register.js";
import { siteOf } from "../shared/site.js";
import { doorPostFixtures } from "../src/door-post-fixtures.js";
import { floorDoorGuard } from "../src/floor-door-guard.js";
import { GUARD_LIP_VERTEX } from "../src/guard-radio-pose.js";
import { disposeGroup } from "../src/render-kit.js";

const site = siteOf("visitor-centre");
const [floor] = site.floors;
const door = { f: floor, d: site.building(floor.division), y: 0 };
const fixtures = floor.doorPost.fixtures;
const radio = fixtures.find(({ form }) => form === "radio");
const visitor = { x: door.d.x, y: 0, z: door.d.z + 11 };
const tabletop = fixtures
  .filter(
    ({ form, on }) => form !== "radio" && (form === "desk" || on === "desk"),
  )
  .map((item) => ({ form: item.form, ...doorPostBox(item, door) }));

function signedDistance(point, x, y, z, w, h, d) {
  const dx = Math.abs(point.x - x) - w / 2,
    dy = Math.abs(point.y - y) - h / 2,
    dz = Math.abs(point.z - z) - d / 2;
  return (
    Math.hypot(Math.max(dx, 0), Math.max(dy, 0), Math.max(dz, 0)) +
    Math.min(Math.max(dx, dy, dz), 0)
  );
}

function indexedSkin(actor) {
  const meshes = [];
  actor.traverse((mesh) => {
    if (!mesh.isSkinnedMesh || !mesh.visible) return;
    const { skinIndex, skinWeight } = mesh.geometry.attributes;
    const vertices = [...new Set(mesh.geometry.index.array)].map((index) => {
      let slot = 0;
      for (let i = 1; i < 4; i++)
        if (
          skinWeight.getComponent(index, i) >
          skinWeight.getComponent(index, slot)
        )
          slot = i;
      const bone =
        mesh.skeleton.bones[skinIndex.getComponent(index, slot)].name;
      return { index, bone: bone.replace(/\d+$/, "") };
    });
    meshes.push({ mesh, vertices });
  });
  return meshes;
}

for (const [rate, idle] of [
  [30, 0],
  [60, 0.8],
  [120, 1.6],
])
  test(`installed E116 and the skinned guard stay aligned and clear at ${rate} Hz`, async (t) => {
    const file = await readFile(
      new URL("../public/people/visitor.glb", import.meta.url),
    );
    const noop = () => {};
    // Use the installed meshes and rig. Rendered text and image decoding
    // are independent of the clearances exercised here.
    globalThis.self = globalThis;
    globalThis.createImageBitmap = async () => ({
      width: 1,
      height: 1,
      close: noop,
    });
    t.after(() => {
      delete globalThis.self;
      delete globalThis.document;
      delete globalThis.createImageBitmap;
    });
    const asset = await new GLTFLoader().parseAsync(
      file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength),
      "",
    );
    t.mock.method(GLTFLoader.prototype, "loadAsync", async () => asset);
    t.mock.method(globalThis, "fetch", async () => ({ ok: false }));
    const context = {
      save: noop,
      restore: noop,
      fillRect: noop,
      beginPath: noop,
      moveTo: noop,
      lineTo: noop,
      stroke: noop,
      fillText: noop,
      measureText: (value) => ({ width: value.length * 10 }),
    };
    globalThis.document = {
      createElement: () => ({ getContext: () => context }),
    };

    const root = new Group(),
      radios = new Map(),
      boxes = [],
      register = createFloorEntryRegister({ floors: [floor], visitor: "demo" }),
      stop = doorPostFixtures(root, door, boxes, [], register, radios),
      guard = floorDoorGuard(root, new Map([[floor.id, door]]), {
        boxes,
        floorRegister: register,
        radios,
      });
    t.after(() => {
      guard.dispose();
      stop();
      disposeGroup(root);
    });
    // At the higher rates the visitor reaches the area before the model loads.
    if (idle) guard.step(1 / rate, visitor, false);
    await new Promise((resolve) => setImmediate(resolve));
    assert.ok(guard.group.userData.modelReady);
    const skins = indexedSkin(guard.group),
      handset = root.getObjectByName(radio.code),
      [body, antenna, , face, ...controls] = handset.children,
      button = controls.at(-1),
      docked = handset.position.clone(),
      handsetLocal = new Matrix4(),
      world = new Vector3(),
      local = new Vector3(),
      receiver = new Vector3(),
      receiverBounds = new Box3();
    const call = radios.get(floor.id);
    for (let i = 0; i <= idle * rate; i++) guard.step(1 / rate, visitor, false);
    assert.ok(call.request());
    const clears = {
      case: Infinity,
      antenna: Infinity,
      sleeve: Infinity,
      head: Infinity,
      button: Infinity,
    };
    const contacts = new Map();
    const fingers = [
      "RightHand",
      "RightHandThumb",
      "RightHandIndex",
      "RightHandMiddle",
      "RightHandRing",
      "RightHandPinky",
    ];
    const furniture = Object.fromEntries(
      tabletop.map(({ form }) => [form, Infinity]),
    );
    let frames = 0,
      nearestLip = Infinity,
      farthestLip = 0;
    for (let i = 0; call.active && i < 15 * rate; i++) {
      guard.step(1 / rate, visitor, false);
      const pose = guard.group.userData.radioPose;
      if (!pose) continue;
      frames++;
      root.updateMatrixWorld(true);
      handsetLocal.copy(handset.matrixWorld).invert();
      receiver.copy(face.position).z += face.scale.z / 2;
      receiver.applyMatrix4(handset.matrixWorld);
      receiverBounds.setFromObject(handset);
      const closest = new Map();
      let lipGap = Infinity;
      for (const box of tabletop) {
        if (
          receiverBounds.min.x >= box.x1 ||
          receiverBounds.max.x <= box.x0 ||
          receiverBounds.min.z >= box.z1 ||
          receiverBounds.max.z <= box.z0
        )
          continue;
        assert.ok(
          receiverBounds.min.y >= box.y1 - 1e-8,
          `Handset clears ${box.form}`,
        );
      }
      for (const { mesh, vertices } of skins) {
        mesh.skeleton.update();
        for (const { index, bone } of vertices) {
          mesh.getVertexPosition(index, world).applyMatrix4(mesh.matrixWorld);
          for (const box of tabletop)
            if (
              world.x >= box.x0 &&
              world.x <= box.x1 &&
              world.z >= box.z0 &&
              world.z <= box.z1
            )
              furniture[box.form] = Math.min(
                furniture[box.form],
                world.y - box.y1,
              );
          local.copy(world).applyMatrix4(handsetLocal);
          if (local.lengthSq() > 0.15) continue;
          const gap = signedDistance(
            local,
            body.position.x,
            body.position.y,
            body.position.z,
            body.scale.x,
            body.scale.y,
            body.scale.z,
          );
          clears.case = Math.min(clears.case, gap);
          if (!bone.startsWith("RightHand"))
            clears.sleeve = Math.min(clears.sleeve, gap);
          if (bone === "Head") clears.head = Math.min(clears.head, gap);
          if (bone.startsWith("RightHand") && pose.weight === 1)
            closest.set(bone, Math.min(closest.get(bone) ?? Infinity, gap));
          const dy =
            Math.abs(local.y - antenna.position.y) - antenna.scale.y / 2;
          if (dy <= 0)
            clears.antenna = Math.min(
              clears.antenna,
              Math.hypot(
                local.x - antenna.position.x,
                local.z - antenna.position.z,
              ) -
                antenna.scale.x / 2,
            );
          if (pose.pressed && bone === "RightHandThumb")
            clears.button = Math.min(
              clears.button,
              signedDistance(
                local,
                button.position.x,
                button.position.y,
                button.position.z,
                button.scale.x,
                button.scale.y,
                button.scale.z,
              ),
            );
          if (
            pose.pressed &&
            mesh.material.name === "Skin" &&
            index === GUARD_LIP_VERTEX
          )
            lipGap = world.distanceTo(receiver);
        }
      }
      if (pose.weight === 1)
        for (const name of fingers)
          contacts.set(
            name,
            Math.max(
              contacts.get(name) ?? -Infinity,
              closest.get(name) ?? Infinity,
            ),
          );
      if (pose.pressed) {
        nearestLip = Math.min(nearestLip, lipGap);
        farthestLip = Math.max(farthestLip, lipGap);
      }
    }
    assert.ok(!call.active);
    assert.deepEqual(handset.position.toArray(), docked.toArray());
    assert.equal(handset.rotation.y, 0);
    t.diagnostic(
      JSON.stringify({
        frames,
        furniture,
        clears,
        contacts: [...contacts],
        lipGap: [nearestLip, farthestLip],
      }),
    );
    assert.ok(frames >= rate * 5.9);
    assert.ok(furniture.desk >= 0 && furniture.detector > 0.025);
    assert.ok(Object.values(furniture).every((gap) => gap >= 0));
    assert.ok(clears.case > -0.002 && clears.sleeve > 0 && clears.antenna > 0);
    for (const name of fingers)
      assert.ok(contacts.get(name) < 0.004, `${name} reaches the case`);
    assert.ok(
      clears.button >= -0.002 && clears.button < 0.003,
      "Thumb reaches the push-to-talk switch",
    );
    assert.ok(
      nearestLip >= 0.025 && farthestLip <= 0.05,
      "Handset is 25–50 mm from the modeled lip seam",
    );
  });
