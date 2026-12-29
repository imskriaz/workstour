import test from "node:test";
import assert from "node:assert/strict";
import { buildWorld, WORLD } from "../core/world.js";
import {
  campusTransfersFor,
  resolveCampusTransfers,
} from "../shared/campus-transfers.js";
import {
  registerSection,
  registerSections,
} from "../server/register-sections.js";
import { neighbors } from "../shared/process.js";
import { siteOf } from "../shared/site.js";

test("the spinning-to-weaving hand-off keeps its sender, receiver and source records", () => {
  const spinning = WORLD.floorAtSection("spinning/finished-goods-despatch"),
    woven = WORLD.floorAtSection("woven-fabric-mill/yarn-receiving");
  const [edge] = campusTransfersFor(spinning.id);
  assert.deepEqual(edge, {
    id: "spun-yarn-to-weaving",
    from: spinning.id,
    to: woven.id,
    type: "material",
    label: "Packed yarn in cartons or on pallets",
    carrier: "Covered van",
    basis: "design",
  });
  assert.deepEqual(campusTransfersFor(woven.id), [edge]);
  assert.deepEqual(campusTransfersFor(WORLD.floorAt("park/D01/1").id), []);
  // Despatch is the loading end of the yarn store.
  assert.match(
    registerSections(spinning).find((s) => s.id === "finished-goods-despatch")
      .out,
    /covered vans/i,
  );
  assert.match(registerSection(woven).in, /covered van from spinning/i);
  assert.equal(siteOf("spinning").floor(woven.id), undefined);
  assert.equal(siteOf("woven-fabric-mill").floor(spinning.id), undefined);
  assert.ok(
    neighbors(woven.id, "out").every((entry) => entry.type === "register"),
  );
  assert.ok(
    neighbors(1, "out").some(
      (entry) => entry.type === "material" && entry.to === 2,
    ),
  );
});

function makeCampus(slug, ...keys) {
  return {
    slug,
    origin: { x: 0, z: 0 },
    buildings: [
      {
        name: "Workroom",
        x: 0,
        z: 0,
        storeys: keys.map((sectionId) => ({ template: 1, id: sectionId })),
      },
    ],
  };
}
const route = {
  id: "one-lot",
  from: "sender/handling",
  to: "receiver/handling",
  type: "material",
  label: "One lot",
  carrier: "Cart",
  basis: "design",
};

test("a register key stays with its section when floor numbers change", () => {
  const before = buildWorld([
    makeCampus("sender", "handling", "office"),
    makeCampus("receiver", "handling"),
  ]);
  const after = buildWorld([
    makeCampus("receiver", "office", "handling"),
    makeCampus("sender", "office", "handling"),
  ]);
  assert.deepEqual(resolveCampusTransfers(before, [route]), [
    { ...route, from: 1, to: 3 },
  ]);
  assert.deepEqual(resolveCampusTransfers(after, [route]), [
    { ...route, from: 4, to: 2 },
  ]);
  assert.throws(
    () => buildWorld([makeCampus("sender", "handling", "handling")]),
    /duplicate register section "sender\/handling"/,
  );
  assert.throws(
    () => buildWorld([makeCampus("sender", "Handling")]),
    /Invalid or duplicate register section/,
  );
  for (const end of ["from", "to"])
    assert.throws(
      () =>
        resolveCampusTransfers(before, [{ ...route, [end]: "missing/key" }]),
      /"one-lot" has no section "missing\/key"/,
    );
  assert.throws(
    () => resolveCampusTransfers(before, [{ ...route, to: "sender/office" }]),
    /must link different campuses/,
  );
  assert.throws(
    () => resolveCampusTransfers(before, [route, { ...route, id: "second" }]),
    /Duplicate route for campus transfer "second"/,
  );
  assert.throws(
    () => resolveCampusTransfers(before, [route, route]),
    /duplicate campus transfer "one-lot"/,
  );
});
