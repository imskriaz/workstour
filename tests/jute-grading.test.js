import test from "node:test";
import assert from "node:assert/strict";
import {
  gradeAction,
  gradingBenches,
  startGrading,
} from "../shared/jute-grading.js";

test("jute grading keeps the physical sequence and prerequisites", () => {
  const state = startGrading();
  const lot = gradingBenches[0].readings;
  assert.equal(gradeAction(state, "read", lot), "Select a probe point first");
  assert.equal(
    gradeAction(state, "test", lot),
    "Battery check · needle in test range",
  );
  assert.equal(
    gradeAction(state, "compare", lot),
    "Purchase sample compared with this lot",
  );
  assert.equal(
    gradeAction(state, "file", lot),
    "Read all three probe points first",
  );
  for (let i = 0; i < lot.length; i++) {
    assert.equal(
      gradeAction(state, "probe", lot, i),
      `Probe ${"ABC"[i]} in bale · press white`,
    );
    assert.equal(
      gradeAction(state, "read", lot),
      `Point ${"ABC"[i]} · ${lot[i]}% regain`,
    );
  }
  assert.equal(gradeAction(state, "file", lot), "Recorded for stack grading");
  assert.equal(state.filed, true);
  assert.deepEqual(state.readings, lot);
});

test("battery inspection isolates the meter until the cover is closed and reconnected", () => {
  const state = startGrading();
  const lot = gradingBenches[1].readings;
  assert.equal(
    gradeAction(state, "inspect", lot),
    "Electrode unplugged · rear cover accessible",
  );
  assert.equal(
    gradeAction(state, "probe", lot, 0),
    "Close the cover and reconnect the meter",
  );
  assert.equal(
    gradeAction(state, "cover", lot),
    "Battery compartment open · 9 V cell",
  );
  assert.equal(
    gradeAction(state, "inspect", lot),
    "Close the battery cover first",
  );
  assert.equal(gradeAction(state, "cover", lot), "Battery cover closed");
  assert.equal(
    gradeAction(state, "inspect", lot),
    "Meter connected · select a probe point",
  );
});
