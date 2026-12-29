import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { Group, Vector3 } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { siteOf } from "../shared/site.js";
import { DOOR_GUARD, floorDoorGuard } from "../src/floor-door-guard.js";
import { makeBody } from "../src/people.js";
import { fakeCanvas } from "./kit.js";

const garments = ["Uniform shirt", "Uniform trousers", "Epaulettes"];

function skinsOf(group) {
  const skins = new Map();
  group.traverse((mesh) => {
    if (mesh.isSkinnedMesh) skins.set(mesh.material.name, mesh);
  });
  return skins;
}

function materialsOf(skins) {
  return garments.map((name) => {
    const mesh = skins.get(name);
    assert.ok(mesh?.visible, `${name} is a visible skinned mesh`);
    return mesh.material;
  });
}

function checkCuffSeam(group, skins, side, range, pose) {
  group.updateMatrixWorld(true);
  const wrist = group
    .getObjectByName(side + "Hand")
    .getWorldPosition(new Vector3());
  const point = new Vector3();
  const edges = new Map();
  for (const name of ["Skin", "Uniform shirt"]) {
    const mesh = skins.get(name);
    const { array } = mesh.geometry.index;
    const vertices = new Map();
    function welded(index) {
      if (!vertices.has(index)) {
        mesh.getVertexPosition(index, point).applyMatrix4(mesh.matrixWorld);
        // UV seams split GLB vertices. Match posed endpoints on a 10 micron grid.
        const key =
          point.distanceTo(wrist) < 0.09
            ? point
                .toArray()
                .map((axis) => Math.round(axis * 1e5))
                .join(",")
            : null;
        vertices.set(index, key);
      }
      return vertices.get(index);
    }
    for (let i = 0; i < array.length; i += 3) {
      const triangle = [
        welded(array[i]),
        welded(array[i + 1]),
        welded(array[i + 2]),
      ];
      if (new Set(triangle).size < 3 && triangle.every(Boolean)) continue;
      for (let corner = 0; corner < 3; corner++) {
        const a = triangle[corner],
          b = triangle[(corner + 1) % 3];
        if (!a || !b || a === b) continue;
        const forward = a < b;
        const key = forward ? `${a}/${b}` : `${b}/${a}`;
        const uses = edges.get(key) ?? [0, 0];
        uses[forward ? 0 : 1]++;
        edges.set(key, uses);
      }
    }
  }
  assert.ok(edges.size, `${side} wrist contains posed triangles`);
  const unmatched = [...edges.values()].filter(
    ([forward, reverse]) => forward !== 1 || reverse !== 1,
  ).length;
  assert.equal(
    unmatched,
    0,
    `${side} cuff has unmatched edges at ${range} m (${pose})`,
  );
}

test("the D01 guard wears khaki with closed cuff seams and shares the visitor asset safely", async (t) => {
  fakeCanvas(t);
  globalThis.self = globalThis;
  const closed = new Map();
  globalThis.createImageBitmap = async () => {
    const image = {
      width: 1,
      height: 1,
      close() {
        closed.set(image, (closed.get(image) ?? 0) + 1);
      },
    };
    return image;
  };
  t.after(() => {
    delete globalThis.self;
    delete globalThis.createImageBitmap;
  });
  const [file, lod] = await Promise.all(
    ["visitor.glb", "visitor.lod"].map((name) =>
      readFile(new URL(`../public/people/${name}`, import.meta.url)),
    ),
  );
  const model = await new GLTFLoader().parseAsync(
      new Uint8Array(file).buffer,
      "",
    ),
    source = skinsOf(model.scene),
    [sourceShirt, sourceTrousers, sourceEpaulettes] = materialsOf(source),
    loading = Promise.withResolvers();
  t.mock.method(GLTFLoader.prototype, "loadAsync", () => loading.promise);
  t.mock.method(globalThis, "fetch", async () => ({
    ok: true,
    arrayBuffer: async () => new Uint8Array(lod).buffer,
  }));

  const site = siteOf("visitor-centre");
  const doors = new Map(
    ["C23F1", "C23F2"].map((code) => {
      const f = site.floors.find((floor) => floor.code === code);
      return [f.id, { f, d: site.building(f.division), y: 0 }];
    }),
  );
  const [arrival, office] = doors.values();
  const root = new Group(),
    guard = floorDoorGuard(root, doors),
    other = floorDoorGuard(root, doors),
    visitor = makeBody(root, { helmet: false }),
    tinted = makeBody(root, { helmet: false, uniform: 1 });
  t.after(() => {
    for (const person of [guard, other, visitor, tinted]) person.dispose();
  });

  function approach(person, { f, d, y }, range = 2) {
    const { x, z } = DOOR_GUARD.post;
    person.step(1 / 60, { x: d.x + x, y, z: d.z + z + range }, false);
    assert.equal(person.state().code, f.code);
    assert.ok(person.group.visible);
  }

  approach(guard, arrival);
  approach(other, arrival);
  approach(other, office);
  assert.ok(!guard.group.userData.modelReady);
  loading.resolve(model);
  await new Promise((resolve) => setImmediate(resolve));
  for (const person of [guard, other, visitor, tinted])
    assert.ok(person.group.userData.modelReady);

  const guardSkins = skinsOf(guard.group),
    otherSkins = skinsOf(other.group),
    visitorSkins = skinsOf(visitor.group),
    sourceSkin = source.get("Skin").geometry,
    [shirt, trousers, epaulettes] = materialsOf(guardSkins),
    standard = materialsOf(skinsOf(tinted.group));
  assert.deepEqual(materialsOf(otherSkins), standard);
  assert.deepEqual(materialsOf(visitorSkins), [
    sourceShirt,
    sourceTrousers,
    sourceEpaulettes,
  ]);
  assert.strictEqual(visitorSkins.get("Skin").geometry, sourceSkin);
  assert.strictEqual(otherSkins.get("Skin").geometry, sourceSkin);
  assert.strictEqual(standard[0].map, sourceShirt.map);
  assert.strictEqual(standard[1], sourceTrousers);
  assert.strictEqual(standard[2], sourceEpaulettes);
  assert.notStrictEqual(shirt, standard[0]);
  assert.notStrictEqual(trousers, standard[1]);
  for (const { color } of [shirt, trousers])
    assert.ok(color.r > color.g && color.g > color.b);
  const lightness = (material) => material.color.getHSL({}).l;
  assert.ok(lightness(shirt) > lightness(trousers));
  assert.ok(lightness(epaulettes) < lightness(trousers) / 2);
  assert.strictEqual(shirt.map, sourceTrousers.map);
  assert.strictEqual(trousers.map, sourceTrousers.map);
  assert.strictEqual(shirt.normalMap, sourceShirt.normalMap);
  assert.strictEqual(trousers.normalMap, sourceTrousers.normalMap);

  const fittedLevels = new Set();
  for (const range of [2, 8, 17.5]) {
    approach(guard, arrival, range);
    approach(other, office, range);
    const fitted = guardSkins.get("Skin").geometry;
    const original = otherSkins.get("Skin").geometry;
    fittedLevels.add(fitted);
    for (const side of ["Left", "Right"]) {
      checkCuffSeam(guard.group, guardSkins, side, range, "idle");
      const hand = guard.group.getObjectByName(side + "Hand");
      const idle = hand.quaternion.clone();
      hand.rotateX(Math.PI / 4);
      checkCuffSeam(guard.group, guardSkins, side, range, "flexed");
      hand.quaternion.copy(idle);
    }
    assert.notStrictEqual(fitted, original);
    for (const attribute of ["position", "skinIndex", "skinWeight"]) {
      assert.strictEqual(
        fitted.getAttribute(attribute),
        original.getAttribute(attribute),
      );
    }
    approach(guard, office, range);
    assert.strictEqual(guardSkins.get("Skin").geometry, original);
    approach(guard, arrival, range);
    assert.strictEqual(guardSkins.get("Skin").geometry, fitted);
    assert.strictEqual(otherSkins.get("Skin").geometry, original);
  }
  assert.equal(fittedLevels.size, 3);
  for (const name of garments) {
    const mesh = guardSkins.get(name),
      template = source.get(name);
    assert.notStrictEqual(mesh.geometry, template.geometry);
    assert.notStrictEqual(mesh.skeleton, template.skeleton);
    for (const attribute of ["skinIndex", "skinWeight"])
      assert.strictEqual(
        mesh.geometry.getAttribute(attribute),
        template.geometry.getAttribute(attribute),
      );
  }
  const disposals = new Map();
  const textures = [sourceShirt.map, sourceTrousers.map];
  const disposables = [...textures, ...fittedLevels];
  for (const item of disposables)
    item.addEventListener("dispose", () =>
      disposals.set(item, (disposals.get(item) ?? 0) + 1),
    );

  approach(guard, office);
  assert.deepEqual(materialsOf(guardSkins), standard);
  approach(guard, arrival);
  assert.deepEqual(materialsOf(guardSkins), [shirt, trousers, epaulettes]);
  guard.step(1 / 60, { x: 0, y: 0, z: 0 }, true);
  assert.equal(guard.group.visible, false);
  assert.deepEqual(materialsOf(guardSkins), standard);
  assert.strictEqual(guardSkins.get("Skin").geometry, sourceSkin);
  assert.strictEqual(visitorSkins.get("Skin").geometry, sourceSkin);

  guard.dispose();
  other.dispose();
  visitor.dispose();
  assert.equal(disposals.size, 0);
  assert.equal(closed.size, 0);
  tinted.dispose();
  for (const item of disposables) assert.equal(disposals.get(item), 1);
  for (const texture of textures) assert.equal(closed.get(texture.image), 1);
});
