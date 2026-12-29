import assert from "node:assert/strict";
import test from "node:test";
import {
  FLOOR_VISIT_PURPOSE,
  checkFloorPresentation,
  createFloorEntryRegister,
} from "../core/floor-entry-register.js";
import { createKernel } from "../core/kernel.js";
import { siteOf } from "../shared/site.js";
import { startVisitorCheckin } from "../src/visitor-checkin.js";

const centre = siteOf("visitor-centre"),
  [floor, office] = centre.floors;

test("the training presentation must match the registered floor, account and purpose", () => {
  const register = createFloorEntryRegister({
    floors: [floor],
    visitor: "demo",
  });
  const expected = register.presentation(floor.id);
  assert.deepEqual(expected, {
    floor: floor.id,
    visitor: "demo",
    purpose: "Visitor centre visit",
  });
  assert.equal(register.presentation(office.id), null);
  assert.equal(register.presentation(String(floor.id)), null);
  const checked = checkFloorPresentation(expected, {
    ...expected,
    granted: true,
  });
  assert.deepEqual(checked, expected);
  assert.ok(Object.isFrozen(checked));
  assert.notEqual(checked, expected);
  for (const presented of [
    null,
    {},
    { ...expected, floor: office.id },
    { ...expected, floor: String(floor.id) },
    { ...expected, visitor: "another" },
    { ...expected, purpose: "Supplier visit" },
  ])
    assert.equal(checkFloorPresentation(expected, presented), null);
  assert.equal(checkFloorPresentation(null, expected), null);
  for (const invalid of [
    { ...expected, floor: 0 },
    { ...expected, visitor: "  " },
    { ...expected, visitor: 17 },
    { ...expected, purpose: "Supplier visit" },
  ])
    assert.equal(checkFloorPresentation(invalid, invalid), null);
  assert.deepEqual(register.rows(floor.id), []);
});

test("a floor register closes the same reference, and later visits start new rows", () => {
  let clock = Date.UTC(2026, 11, 20, 8);
  const register = createFloorEntryRegister({
    floors: [floor],
    visitor: "demo",
    now: () => clock,
  });
  const updates = [];
  const stop = register.listen((id) =>
    updates.push(...register.rows(id).slice(-1)),
  );
  const cross = (direction, id = floor.id) =>
    register.crossed({ floor: id, direction });
  assert.deepEqual(register.rows(floor.id), []);
  cross("out");
  cross("in", office.id);
  cross("in", floor.code);
  cross("unknown");
  assert.deepEqual(updates, []);

  cross("in");
  clock += 30000;
  cross("in");
  cross("out");
  cross("out");
  assert.deepEqual(updates, [
    {
      pass: "FP-001",
      visitor: "demo",
      floor: floor.code,
      entry: "2026-12-20T08:00:00.000Z",
      exit: null,
      purpose: "Visitor centre visit",
      status: "Inside",
    },
    { ...updates[0], exit: "2026-12-20T08:00:30.000Z", status: "Left" },
  ]);
  assert.ok(Object.isFrozen(updates[0]));
  stop();
  clock += 30000;
  cross("in");
  assert.equal(updates.length, 2);
  assert.deepEqual(register.rows(floor.id), [
    updates[1],
    { ...updates[0], pass: "FP-002", entry: "2026-12-20T08:01:00.000Z" },
  ]);
  register.rows(floor.id).pop();
  assert.equal(register.rows(floor.id).length, 2);
});

test("only an entry with the matching presentation records a practice check", () => {
  const register = createFloorEntryRegister({
    floors: [floor],
    visitor: "demo",
  });
  const expected = register.presentation(floor.id);
  const cross = (direction, presentation) =>
    register.crossed({ floor: floor.id, direction, presentation });

  cross("out", expected);
  assert.deepEqual(register.rows(floor.id), []);
  cross("in", checkFloorPresentation(expected, expected));
  const [entered] = register.rows(floor.id);
  assert.equal(entered.checked, true);
  assert.equal(entered.status, "Inside");
  assert.equal(entered.purpose, FLOOR_VISIT_PURPOSE);
  cross("out");
  const [left] = register.rows(floor.id);
  assert.equal(left.checked, true);
  assert.equal(left.status, "Left");
  assert.equal(left.pass, entered.pass);

  for (const presented of [
    undefined,
    { ...expected, floor: office.id },
    { ...expected, visitor: "another" },
    { ...expected, purpose: "Supplier visit" },
  ]) {
    cross("in", presented);
    cross("in", expected);
    cross("out", expected);
    const row = register.rows(floor.id).at(-1);
    assert.equal(Object.hasOwn(row, "checked"), false);
    assert.equal(row.status, "Left");
  }
  assert.equal(register.rows(floor.id).length, 5);
  assert.equal(register.rows(floor.id)[0], left);
});

test("the signed-in visitor keeps interrupted history when another park replaces the first", () => {
  const first = createKernel(),
    third = createKernel(),
    checkin = startVisitorCheckin("demo", {}),
    register = checkin.floorRegister,
    practicePass = { update() {} },
    entry = { floor: floor.id, direction: "in" },
    exit = { floor: floor.id, direction: "out" };
  checkin.attach(first, practicePass);
  first.emit("card:read", { floor: floor.id, granted: true });
  first.emit("floor:entered", { floor: floor.id });
  first.emit("floor:left", { floor: floor.id });
  assert.deepEqual(register.rows(floor.id), []);

  const presentation = register.presentation(floor.id);
  first.emit("door:crossed", { ...entry, presentation });
  first.emit("door:interrupted", { floor: floor.id });
  checkin.detach();
  first.emit("door:crossed", exit);
  first.emit("door:crossed", entry);
  const [interrupted] = register.rows(floor.id);
  assert.equal(interrupted.status, "Interrupted");
  assert.equal(interrupted.exit, null);
  assert.equal(interrupted.checked, true);
  checkin.attach(createKernel(), practicePass);
  checkin.attach(third, practicePass);
  third.emit("door:crossed", exit);
  assert.deepEqual(register.rows(floor.id), [interrupted]);
  third.emit("door:crossed", entry);
  const rows = register.rows(floor.id);
  assert.equal(rows[0], interrupted);
  assert.equal(rows[1].status, "Inside");
  assert.equal(Object.hasOwn(rows[1], "checked"), false);
  assert.notEqual(rows[1].pass, interrupted.pass);

  checkin.end();
  third.emit("door:crossed", exit);
  checkin.attach(third, practicePass);
  third.emit("door:crossed", { ...entry, presentation });
  assert.equal(register.has(floor.id), false);
  assert.equal(register.presentation(floor.id), null);
  assert.deepEqual(register.rows(floor.id), []);
  const newCheckin = startVisitorCheckin("another visitor", { site: centre });
  assert.deepEqual(newCheckin.floorRegister.rows(floor.id), []);
  newCheckin.end();
});

test("a sample book on a non-visitor floor starts no live register", () => {
  const shop = centre,
    checkin = startVisitorCheckin("demo", { site: shop }),
    park = createKernel();
  assert.ok(office.doorPost.fixtures.some(({ form }) => form === "register"));
  checkin.attach(park, { update() {} });
  park.emit("door:crossed", { floor: office.id, direction: "in" });
  assert.equal(checkin.floorRegister.has(office.id), false);
  assert.equal(checkin.floorRegister.presentation(office.id), null);
  assert.deepEqual(checkin.floorRegister.rows(office.id), []);
  checkin.floorRegister.open(office.id);
  checkin.end();
});

test("an already aborted session rejects register updates", () => {
  const register = createFloorEntryRegister({
    floors: [floor],
    visitor: "demo",
    signal: AbortSignal.abort(),
  });
  const stop = register.listen(() => assert.fail("Aborted listener ran"));
  register.crossed({ floor: floor.id, direction: "in" });
  assert.deepEqual(register.rows(floor.id), []);
  assert.equal(register.presentation(floor.id), null);
  stop();
});
