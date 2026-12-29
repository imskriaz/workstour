import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Box3, Group, Vector3 } from "three";
import {
  basisText,
  checkObjectKind,
  DESIGN_VALUE,
  objectBox,
  objectKinds,
  placeKind,
  USE_LENGTH,
} from "../core/object-kinds.js";
import {
  PRACTICE_MARK,
  RECORD_PAGES,
  recordPageFor,
  recordUseFor,
} from "../core/record-pages.js";
import {
  disposeObjectModels,
  pieceMesh,
  placeObject,
} from "../src/object-model.js";
import { fakeCanvas } from "./kit.js";

const standard = JSON.parse(
  readFileSync(
    new URL("../docs/campus-register/site-standard.json", import.meta.url),
    "utf8",
  ),
).sections.find(({ id }) => id === "floor-security");

test("a kind is refused by name when its record is incomplete", () => {
  const good = objectKinds.get("guard-desk");
  for (const [change, reason] of [
    [{ name: "" }, /name/],
    [{ form: "sofa" }, /unknown form "sofa"/],
    [{ size: [1, 0, 1] }, /size/],
    [{ registeredAs: [] }, /register names/],
    [{ use: " " }, /what it is for/],
    [{ mount: "roof" }, /mount/],
    [{ category: "thing" }, /category/],
    [{ basis: { model: "A desk" } }, /citation, or design value/],
    [{ basis: undefined }, /basis/],
    [{ category: "record" }, /practice page/],
  ])
    assert.throws(() => checkObjectKind({ ...good, ...change }), reason);
  assert.throws(
    () => objectKinds.define("bad-desk", { ...good, size: [1, 1] }),
    /object kind "bad-desk" is not valid/,
  );
  assert.throws(() => placeKind("sofa"), /No object kind called "sofa"/);
});

test("the kinds answer to everything a floor security post must hold", () => {
  const answered = new Set(
    objectKinds.all().flatMap(({ registeredAs }) => registeredAs),
  );
  const required = [
    // The card reader and the guard are built with the door.
    ...standard.machines.slice(1),
    ...standard.equipment,
  ].map(({ name }) => name);
  for (const name of [...required, ...standard.records])
    assert.ok(answered.has(name), name);
});

test("every basis is a cited model or says it is a design value", () => {
  for (const kind of objectKinds.all())
    if (kind.basis !== DESIGN_VALUE) {
      assert.match(kind.basis.citation, /^https:\/\//, kind.id);
      assert.equal(basisText(kind), kind.basis.model);
    } else assert.equal(basisText(kind), DESIGN_VALUE);
});

test("each record has practice content and nothing presented as real", () => {
  const records = objectKinds
    .all()
    .filter(({ category }) => category === "record");
  const readable = objectKinds.all().filter(({ page }) => page);
  assert.deepEqual(
    records.slice(0, standard.records.length).map(({ name }) => name),
    standard.records,
  );
  assert.equal(Object.keys(RECORD_PAGES).length, readable.length);
  for (const record of readable)
    assert.equal(record.page, RECORD_PAGES[record.id]);
  assert.match(PRACTICE_MARK, /not a real record/);
});

test("every kind draws within its size, sharing geometry and material", (t) => {
  fakeCanvas(t);
  const root = new Group();
  let surface;
  for (const kind of objectKinds.all()) {
    const one = placeObject(root, kind.id, { x: 1, y: 2, z: 3 });
    const two = pieceMesh(placeKind(kind.id, { x: 0, z: 0 }));
    assert.equal(one.geometry, two.geometry, kind.id);
    surface ??= one.material;
    assert.equal(one.material, surface, kind.id);
    one.geometry.computeBoundingBox();
    const drawn = one.geometry.boundingBox.getSize(new Vector3());
    // Fixings and switches may stand a few millimetres proud of a case.
    kind.size.forEach((size, i) =>
      assert.ok(
        drawn.getComponent(i) <= size + 0.005 &&
          drawn.getComponent(i) >= size * 0.6,
        `${kind.id} axis ${i}: ${drawn.getComponent(i)} of ${size}`,
      ),
    );
    one.updateMatrixWorld();
    const box = objectBox(placeKind(kind.id, { x: 1, y: 2, z: 3 }));
    const world = new Box3().setFromObject(one, true);
    assert.ok(Math.abs(world.min.y - box.y0) < 0.002, kind.id + " base");
  }
});

test("renderer teardown releases the shared object resources and the next visit rebuilds them", (t) => {
  fakeCanvas(t);
  const resources = () => {
    const book = pieceMesh(placeKind("floor-entry-register"));
    const box = pieceMesh(placeKind("break-glass-key-box"));
    const [leaf] = book.children;
    const [pane] = box.children;
    return [
      book.geometry,
      box.geometry,
      book.material,
      leaf.geometry,
      leaf.material,
      leaf.material.map,
      pane.geometry,
      pane.material,
    ];
  };
  const cached = resources();
  const disposed = [];
  for (const resource of cached)
    resource.addEventListener("dispose", () => disposed.push(resource));
  disposeObjectModels();
  disposeObjectModels();
  assert.equal(disposed.length, cached.length);
  assert.deepEqual(new Set(disposed), new Set(cached));
  const rebuilt = resources();
  rebuilt.forEach((resource, i) => assert.notEqual(resource, cached[i]));
});

test("different register sizes share the page artwork and fit their own book", (t) => {
  fakeCanvas(t);
  const piece = placeKind("floor-entry-register");
  const [width, height, depth] = piece.size;
  const book = pieceMesh(piece);
  const wider = pieceMesh({ ...piece, size: [width * 2, height, depth / 2] });
  const [leaf] = book.children;
  const [wideLeaf] = wider.children;
  const sizeOf = (page) =>
    new Box3().setFromObject(page).getSize(new Vector3());
  assert.equal(wideLeaf.geometry, leaf.geometry);
  assert.equal(wideLeaf.material.map, leaf.material.map);
  assert.equal(sizeOf(wideLeaf).x, sizeOf(leaf).x * 2);
  assert.equal(sizeOf(wideLeaf).z, sizeOf(leaf).z / 2);
  assert.ok(sizeOf(wideLeaf).x < width * 2);
  assert.ok(sizeOf(wideLeaf).z < depth / 2);
});

test("visitor books keep their desk context in the page artwork and card", (t) => {
  const rendered = fakeCanvas(t);
  const security = placeKind("visitor-sign-in-book", {
      recordVariant: "security",
    }),
    reception = placeKind("visitor-sign-in-book", {
      recordVariant: "reception",
    }),
    seminar = placeKind("visitor-sign-in-book", {
      recordVariant: "seminar",
    });
  assert.equal(security.note, recordUseFor("visitor-sign-in-book", "security"));
  assert.equal(
    reception.note,
    recordUseFor("visitor-sign-in-book", "reception"),
  );
  assert.notEqual(security.note, reception.note);
  assert.notDeepEqual(
    recordPageFor("visitor-sign-in-book", "security"),
    recordPageFor("visitor-sign-in-book", "reception"),
  );
  const securityMesh = pieceMesh(security),
    receptionMesh = pieceMesh(reception),
    seminarMesh = pieceMesh(seminar),
    [securityLeaf] = securityMesh.children,
    [receptionLeaf] = receptionMesh.children,
    [seminarLeaf] = seminarMesh.children;
  assert.notEqual(securityLeaf.material.map, receptionLeaf.material.map);
  assert.notEqual(receptionLeaf.material.map, seminarLeaf.material.map);
  assert.ok(rendered.includes("SECURITY VISITOR LOG"));
  assert.ok(rendered.includes("RECEPTION VISITOR LOG"));
  assert.ok(rendered.includes("INDUCTION VISITOR LOG"));
  assert.ok(!rendered.includes(undefined));
  for (const label of [
    "Visitor name",
    "Badge no.",
    "ID checked",
    "Purpose",
    "Group",
    "Office tour",
    "Induction",
    "Departure",
  ])
    assert.ok(rendered.includes(label), label);
  assert.ok(!rendered.some((text) => text.includes("?")));
  assert.throws(
    () => placeKind("visitor-sign-in-book", { recordVariant: "unknown" }),
    /Unknown record variant/,
  );
  assert.equal(securityMesh.geometry, receptionMesh.geometry);
  assert.equal(securityLeaf.geometry, seminarLeaf.geometry);
  assert.notEqual(
    securityLeaf.material,
    pieceMesh(placeKind("floor-entry-register")).children[0].material,
  );
  const surfaces = new Set([
    securityLeaf.material,
    receptionLeaf.material,
    seminarLeaf.material,
  ]);
  for (const material of [...surfaces]) surfaces.add(material.map);
  for (const resource of surfaces)
    resource.addEventListener("dispose", () => surfaces.delete(resource));
  disposeObjectModels();
  assert.equal(surfaces.size, 0);
});

test("the EK0 pane is shared and the key sits behind it in the case", (t) => {
  fakeCanvas(t);
  const piece = placeKind("break-glass-key-box");
  const box = pieceMesh(piece);
  const [pane] = box.children;
  const [copy] = pieceMesh(piece).children;
  assert.equal(pane.geometry, copy.geometry);
  assert.equal(pane.material, copy.material);
  assert.ok(pane.material.transparent && !pane.material.depthWrite);
  assert.ok(pane.material.opacity > 0 && pane.material.opacity < 1);
  const bound = new Box3().setFromObject(box);
  const paneBound = new Box3().setFromObject(pane);
  const { position, color } = box.geometry.attributes;
  const key = new Box3();
  const vertex = new Vector3();
  for (let i = 0; i < position.count; i++)
    if (
      color.getX(i) > color.getY(i) &&
      color.getY(i) > color.getX(i) / 2 &&
      color.getY(i) > color.getZ(i)
    )
      key.expandByPoint(vertex.fromBufferAttribute(position, i));
  assert.ok(!key.isEmpty());
  assert.ok(key.max.z < paneBound.min.z);
  assert.ok(key.min.z > bound.min.z);
  assert.ok(key.min.x > paneBound.min.x && key.max.x < paneBound.max.x);
  assert.ok(key.min.y > paneBound.min.y && key.max.y < paneBound.max.y);
  const drawn = bound.getSize(vertex);
  piece.size.forEach((size, i) =>
    assert.ok(drawn.getComponent(i) <= size + 1e-8),
  );
});

test("a turned piece takes the space its mesh does", (t) => {
  fakeCanvas(t);
  for (const turn of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    const at = { x: 1, y: 0, z: 3, turn };
    const mesh = placeObject(new Group(), "guard-desk", at);
    mesh.updateMatrixWorld();
    const world = new Box3().setFromObject(mesh, true);
    const box = objectBox(placeKind("guard-desk", at));
    for (const [side, axis] of ["x", "z"].flatMap((a) => [
      ["min", a],
      ["max", a],
    ]))
      assert.ok(
        Math.abs(world[side][axis] - box[axis + (side === "min" ? 0 : 1)]) <
          0.03,
        `${turn} ${side} ${axis}`,
      );
  }
});

test("what an object is for fits its card", () => {
  const kind = objectKinds.get("guard-desk");
  assert.throws(
    () => checkObjectKind({ ...kind, use: "x".repeat(USE_LENGTH + 1) }),
    /must fit its card/,
  );
});
