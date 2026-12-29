import assert from "node:assert/strict";
import test from "node:test";
import { lookAside } from "../src/look-aside.js";

test("a portrait object stays above the dock without turning a conversation", () => {
  const panel = { left: 8, right: 382, top: 524, bottom: 834 };
  const { yaw, pitch } = lookAside(panel, 390, 844, true);
  assert.equal(yaw, 0);
  const focal = 422 / Math.tan((33 * Math.PI) / 180);
  assert.ok(Math.abs(422 + Math.tan(pitch) * focal - 314.4) < 0.01);
  assert.deepEqual(lookAside(panel, 390, 844), { yaw: 0, pitch: 0 });
  assert.equal(lookAside({ ...panel, top: 760 }, 390, 844, true).pitch, 0);
});

test("landscape and corner panels keep their ordinary framing", () => {
  for (const [width, height, left, top] of [
    [844, 390, 456, 72],
    [1152, 720, 760, 358],
    [768, 1024, 380, 680],
    [520, 360, 80, 100],
  ]) {
    const panel = { left, right: width - 8, top, bottom: height - 10 };
    assert.deepEqual(
      lookAside(panel, width, height, true),
      lookAside(panel, width, height),
    );
  }
});
