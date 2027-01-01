import assert from "node:assert/strict";
import test from "node:test";
import { visitEntry } from "../src/visit-entry.js";
import {
  SECTOR_CLUSTER,
  visitCluster,
  visitPath,
} from "../core/visit-clusters.js";

test("visit links resolve a live cluster only, never a floor or a planned cluster", () => {
  assert.equal(visitPath(), "/visit/CL-01");
  for (const path of [visitPath(), "/visit/cl-01/", "/visit/textile-garment"]) {
    assert.equal(visitCluster(path), SECTOR_CLUSTER);
  }
  for (const path of [
    "/",
    "/visit",
    "/visit/",
    "/visit/CL-02",
    "/visit/C1F1",
    "/visit/CL-01/extra",
    "/visit/CL-01.json",
  ])
    assert.equal(visitCluster(path), undefined);
});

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
