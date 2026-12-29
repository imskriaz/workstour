import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { Box3, Group, Vector3 } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { FACADE_PLINTH } from "../core/building-forms.js";
import { REGISTER_PEN } from "../core/door-post.js";
import { createFloorEntryRegister } from "../core/floor-entry-register.js";
import { siteOf } from "../shared/site.js";
import { doorPostFixtures } from "../src/door-post-fixtures.js";
import { floorDoorGuard } from "../src/floor-door-guard.js";
import { disposeGroup } from "../src/render-kit.js";

test("the guard sits on E114 and steadies E115 while picking up, writing and returning its pen", async (t) => {
  // Keep the production skin, weights and animation. Replace image decoding,
  // network requests and Canvas drawings for this geometry check.
  const file = await readFile(
    new URL("../public/people/visitor.glb", import.meta.url),
  );
  globalThis.self = globalThis;
  globalThis.createImageBitmap = async () => ({
    width: 1,
    height: 1,
    close() {},
  });
  const context = new Proxy(
    { measureText: (text) => ({ width: text.length * 10 }) },
    { get: (methods, name) => methods[name] ?? (() => {}) },
  );
  globalThis.document = {
    createElement: () => ({ getContext: () => context }),
  };
  t.after(() => {
    delete globalThis.self;
    delete globalThis.createImageBitmap;
    delete globalThis.document;
  });
  const asset = await new GLTFLoader().parseAsync(
    file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength),
    "",
  );
  t.mock.method(GLTFLoader.prototype, "loadAsync", async () => asset);
  t.mock.method(globalThis, "fetch", async () => ({ ok: false }));

  const site = siteOf("visitor-centre"),
    f = site.floors.find(({ code }) => code === "C23F1"),
    d = site.building(f.division),
    door = { f, d, y: 0 },
    [desk, chair, register] = f.doorPost.fixtures,
    root = new Group(),
    fixtures = [],
    boxes = [],
    radios = new Map(),
    floorRegister = createFloorEntryRegister({ floors: [f], visitor: "demo" }),
    stop = doorPostFixtures(root, door, boxes, fixtures, floorRegister, radios),
    guard = floorDoorGuard(root, new Map([[f.id, door]]), {
      boxes,
      floorRegister,
      radios,
    }),
    { group } = guard,
    visitor = { x: d.x, y: 0, z: d.z + 11 };
  t.after(() => {
    stop?.();
    guard.dispose();
    disposeGroup(root);
  });
  await new Promise((resolve) => setImmediate(resolve));
  assert.ok(group.userData.modelReady);

  root.updateMatrixWorld(true);
  const point = new Vector3(),
    tip = new Vector3(),
    axis = new Vector3(),
    penOffset = new Vector3(),
    pen = fixtures.find((mesh) => mesh.name.endsWith("red writing pen")),
    holder = fixtures.find((mesh) => mesh.name.endsWith("pen holder")),
    holderCentre = holder.getWorldPosition(new Vector3()),
    holderRadius = Math.max(
      ...holder.geometry.parameters.points.map((p) => p.x),
    ),
    pads = ["RightHandIndex3", "RightHandThumb3", "RightHandMiddle3"],
    meshes = [],
    wall = d.z + d.form.hall.z1 + FACADE_PLINTH.depth / 2,
    pageHeight = register.y + register.size[1],
    bounds = fixtures.flatMap((mesh) => {
      if (!mesh.userData.title || mesh === pen) return [];
      return [
        {
          mesh,
          code: mesh.userData.title.split(" · ")[0],
          box: new Box3().setFromObject(mesh, true),
        },
      ];
    }),
    seat = bounds.find(
      ({ code, box }) =>
        code === chair.code &&
        Math.abs(box.max.y - chair.y - chair.seatHeight) < 1e-6,
    )?.box,
    page = bounds.find(
      ({ code, box }) =>
        code === register.code && Math.abs(box.max.y - pageHeight) < 1e-6,
    )?.box,
    desktop = bounds.find(
      ({ code, box }) =>
        code === desk.code && Math.abs(box.max.y - desk.size[1]) < 1e-6,
    )?.box,
    all = bounds.reduce((a, { box }) => a.union(box), new Box3()),
    joints = [
      "Hips",
      "LeftFoot",
      "RightFoot",
      "LeftLeg",
      "RightLeg",
      "LeftHand",
      "RightHand",
    ].map((name) => ({
      bone: group.getObjectByName(name),
      last: new Vector3(),
    }));
  assert.ok(page && seat && desktop && pen);
  group.traverse((mesh) => {
    if (!mesh.isSkinnedMesh || !mesh.visible) return;
    const { name } = mesh.material;
    const { skinIndex, skinWeight } = mesh.geometry.attributes;
    const vertices = new Set(mesh.geometry.index.array);
    meshes.push({
      mesh,
      shoes: name === "Shoes",
      trousers: name === "Uniform trousers",
      skin: name === "Skin",
      vertices,
      rightHand: new Map(
        name === "Skin"
          ? Array.from(vertices).flatMap((vertex) => {
              const strongest = [1, 2, 3].reduce(
                (best, i) =>
                  skinWeight.getComponent(vertex, i) >
                  skinWeight.getComponent(vertex, best)
                    ? i
                    : best,
                0,
              );
              const bone =
                mesh.skeleton.bones[skinIndex.getComponent(vertex, strongest)];
              return bone.name.startsWith("RightHand")
                ? [[vertex, pads.indexOf(bone.name)]]
                : [];
            })
          : [],
      ),
    });
  });
  const crossings = [30, 60, 120].flatMap((rate) =>
    ["in", "out"].map((direction) => ({ rate, direction })),
  );
  for (const { rate, direction } of crossings) {
    const dt = 1 / rate,
      feet = [
        [Infinity, -Infinity],
        [Infinity, -Infinity],
      ],
      leftHand = [Infinity, -Infinity],
      padGap = pads.map(() => 0),
      stages = new Set(),
      penetration = new Map();
    let seatGap = Infinity,
      worstSeatGap = -Infinity,
      wallGap = Infinity,
      seatEdgeGap = Infinity,
      desktopGap = Infinity,
      penGap = Infinity,
      writingClearance = Infinity,
      maxMotion = 0,
      lastSample = false,
      samples = 0,
      ended = false;
    guard.step(dt, visitor, false);
    assert.equal(guard.state().duty, "post");
    floorRegister.crossed({ floor: f.id, direction });
    for (let i = 0; i < rate * 15; i++) {
      guard.step(dt, visitor, false);
      const state = guard.state(),
        targets = group.userData.workTargets;
      if (state.duty === "post") {
        ended = true;
        break;
      }
      group.updateMatrixWorld(true);
      for (const { bone, last } of joints) {
        bone.getWorldPosition(point);
        if (lastSample || targets)
          maxMotion = Math.max(maxMotion, point.distanceTo(last));
        last.copy(point);
      }
      lastSample = Boolean(targets);
      const fullySeated = targets?.seatWeight === 1,
        pageContact = targets?.reviewWeight === 1,
        walking = !targets?.seatWeight,
        writing = targets?.pen,
        gripping = writing?.grip === 1;
      if (writing) {
        stages.add(writing.stage);
        pen.getWorldPosition(tip);
        axis.set(0, 1, 0).transformDirection(pen.matrixWorld);
        group.localToWorld(penOffset.copy(writing.tip));
        assert.ok(tip.distanceTo(penOffset) < 1e-5);
        if (writing.contact) {
          assert.ok(Math.abs(tip.y - pageHeight) < 1e-5);
          assert.ok(page.containsPoint(penOffset.copy(tip).setY(page.max.y)));
        }
      }
      let seatContact = Infinity;
      const floorContact = [Infinity, Infinity],
        contacts = pads.map(() => Infinity);
      let leftContact = Infinity;
      samples++;
      for (const {
        mesh,
        vertices,
        shoes,
        trousers,
        skin,
        rightHand,
      } of meshes) {
        mesh.skeleton.update();
        for (const vertex of vertices) {
          mesh.getVertexPosition(vertex, point).applyMatrix4(mesh.matrixWorld);
          const { x, y, z } = point,
            side = Number(x > group.position.x);
          const pad = writing ? rightHand.get(vertex) : undefined;
          if (pad != null) {
            penOffset.copy(point).sub(tip);
            const height = penOffset.dot(axis);
            // The shaft has its full radius beyond the nib and below the cap.
            if (height >= 0.014 && height <= REGISTER_PEN.length - 0.002) {
              const radius = penOffset.addScaledVector(axis, -height).length();
              penGap = Math.min(penGap, radius - REGISTER_PEN.radius);
              if (
                gripping &&
                pad >= 0 &&
                Math.abs(height - REGISTER_PEN.gripOffset) < 0.018
              )
                contacts[pad] = Math.min(
                  contacts[pad],
                  radius - REGISTER_PEN.radius,
                );
            }
          }
          wallGap = Math.min(wallGap, z - wall);
          if (fullySeated && shoes)
            floorContact[side] = Math.min(floorContact[side], y);
          if (
            walking &&
            y > desktop.min.y &&
            y < desktop.max.y &&
            x > desktop.min.x &&
            x < desktop.max.x
          )
            desktopGap = Math.min(desktopGap, desktop.min.z - z);
          const inFixtures = all.containsPoint(point);
          const atSeatHeight = y > seat.min.y && y < seat.max.y;
          if (
            !inFixtures &&
            !(walking && atSeatHeight) &&
            !(fullySeated && trousers) &&
            !(pageContact && skin)
          )
            continue;
          if (atSeatHeight || (fullySeated && trousers)) {
            const sideGap = Math.max(
              seat.min.x - x,
              x - seat.max.x,
              seat.min.z - z,
              z - seat.max.z,
            );
            if (walking && atSeatHeight)
              seatEdgeGap = Math.min(seatEdgeGap, sideGap);
            if (fullySeated && trousers && sideGap <= 0)
              seatContact = Math.min(seatContact, y - seat.max.y);
          }
          if (
            pageContact &&
            skin &&
            x > page.min.x &&
            x < page.max.x &&
            z > page.min.z &&
            z < page.max.z
          ) {
            if (side) leftContact = Math.min(leftContact, y - pageHeight);
            else if (writing?.contact && pad != null)
              writingClearance = Math.min(writingClearance, y - pageHeight);
          }
          if (!inFixtures) continue;
          for (const { box, code, mesh: fixture } of bounds) {
            if (box.containsPoint(point)) {
              // A square bounding box includes the empty corners outside
              // the round base. Keep the full maximum radius at every height.
              if (
                fixture === holder &&
                Math.hypot(x - holderCentre.x, z - holderCentre.z) >
                  holderRadius
              )
                continue;
              const depth = Math.min(
                x - box.min.x,
                box.max.x - x,
                y - box.min.y,
                box.max.y - y,
                z - box.min.z,
                box.max.z - z,
              );
              if (depth > (penetration.get(code)?.depth ?? 0))
                penetration.set(code, {
                  depth,
                  material: mesh.material.name,
                  x: x - d.x,
                  y,
                  z: z - d.z,
                  duty: state.duty,
                  yaw: group.rotation.y,
                  seat: targets?.seatWeight,
                  stance: [state.x - d.x, state.z - d.z],
                });
            }
          }
        }
      }
      seatGap = Math.min(seatGap, seatContact);
      if (fullySeated) worstSeatGap = Math.max(worstSeatGap, seatContact);
      if (fullySeated)
        for (const [side, gap] of floorContact.entries()) {
          feet[side][0] = Math.min(feet[side][0], gap);
          feet[side][1] = Math.max(feet[side][1], gap);
        }
      if (pageContact) {
        leftHand[0] = Math.min(leftHand[0], leftContact);
        leftHand[1] = Math.max(leftHand[1], leftContact);
      }
      if (gripping)
        for (const [finger, gap] of contacts.entries())
          padGap[finger] = Math.max(padGap[finger], gap);
    }
    t.diagnostic(
      JSON.stringify({
        rate,
        direction,
        samples,
        feet,
        leftHand,
        padGap,
        penGap,
        writingClearance,
        seatGap,
        worstSeatGap,
        wallGap,
        seatEdgeGap,
        desktopGap,
        maxMotion,
        penetration: [...penetration],
      }),
    );
    assert.ok(ended && samples >= rate * 3);
    assert.deepEqual(
      [...stages],
      [
        "approach-dock",
        "grasp",
        "lift",
        "approach-page",
        "mark",
        "return",
        "release",
        "withdraw",
      ],
    );
    assert.equal(penetration.size, 0);
    assert.ok(seatGap >= 0 && worstSeatGap <= 0.015);
    assert.ok(wallGap >= 0, `wall clearance ${wallGap} m`);
    assert.ok(seatEdgeGap >= 0, `seat edge clearance ${seatEdgeGap} m`);
    assert.ok(desktopGap >= 0, `desktop clearance ${desktopGap} m`);
    for (const [min, max] of feet) assert.ok(min >= -0.002 && max <= 0.015);
    assert.ok(leftHand[0] >= 0 && leftHand[1] <= 0.015);
    assert.ok(Number.isFinite(writingClearance) && writingClearance > 0);
    assert.ok(penGap >= -0.0015, `pen shaft clearance ${penGap} m`);
    assert.ok(padGap[0] <= 0.003 && padGap[1] <= 0.003 && padGap[2] <= 0.004);
    assert.ok(
      maxMotion < 3 / rate,
      `maximum pose movement ${maxMotion} m at ${rate} Hz`,
    );
  }
});
