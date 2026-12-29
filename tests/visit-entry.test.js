import assert from "node:assert/strict";
import test from "node:test";
import { visitEntry } from "../src/visit-entry.js";

test("entry links cannot select a campus or door in a normal visitor session", () => {
  const entry = visitEntry(
    "?campus=jute-mill&floor=C2F1&visit=continue",
    false,
  );
  assert.equal(entry.entrance.slug, "visitor-centre");
  assert.equal(entry.fixtureEntry, false);
  assert.equal(entry.continuing, false);
  assert.equal(entry.linkedFloor, false);
});
test("audit links resolve the explicit sample floor code and reject an unrelated floor", () => {
  const address = "?campus=visitor-centre&visit=continue&floor=";
  const entry = visitEntry(address + "C23F6", true);
  assert.equal(entry.continuing, true);
  assert.equal(entry.linkedFloor.address, "visitor-centre/D02/2");
  assert.equal(visitEntry(address + "C2F1", true).linkedFloor, undefined);
});
