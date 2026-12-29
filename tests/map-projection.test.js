import assert from "node:assert/strict";
import test from "node:test";
import { PerspectiveCamera, Vector3 } from "three";
import {
  centreFor,
  clearMiddle,
  mapFieldOfView,
  mapProjection,
} from "../src/map-projection.js";
import { outline, projectVolume } from "../src/map-targets.js";

const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-7, `${a} ≈ ${b}`);

test("map targets and ground anchors use the same projection as the Three scene", () => {
  for (const [width, height] of [
    [1040, 580],
    [390, 430],
  ]) {
    for (const [scale, level] of [
      [5, 0],
      [0.48, 0],
      [0.14, 12.6],
      [0.026, 24],
    ]) {
      const projected = mapProjection(245, -516, scale, width, height, level);
      const camera = new PerspectiveCamera(
        mapFieldOfView,
        width / height,
        0.1,
        20000,
      );
      camera.position.set(...projected.eye);
      camera.up.set(...projected.up);
      camera.lookAt(...projected.target);
      camera.updateMatrixWorld();
      for (const [px, py] of [
        [0, 0],
        [width / 2, height / 2],
        [width - 12, height - 41],
      ]) {
        const [x, z] = projected.ground(px, py);
        const [sx, sy] = projected.project(x, level, z);
        const world = new Vector3(x, level, z).project(camera);
        close(sx, px);
        close(sy, py);
        close(sx, ((world.x + 1) * width) / 2);
        close(sy, ((1 - world.y) * height) / 2);
      }
    }
  }
});

test("a zoom around a screen point keeps its metre coordinates when the view tilts", () => {
  const [x, z] = mapProjection(90, 20, 3.9, 650, 410).ground(179, 135);
  const [dx, dz] = mapProjection(0, 0, 0.56, 650, 410).ground(179, 135);
  const view = mapProjection(x - dx, z - dz, 0.56, 650, 410);
  const [sx, sy] = view.project(x, 0, z);
  close(sx, 179);
  close(sy, 135);
  assert.equal(
    outline(projectVolume((x, _y, z) => [x, z], 0, 0, 4, 5, 3)),
    "0,0 4,0 4,5 0,5",
  );
});

test("a chosen place comes to the middle of what the panel leaves in view", () => {
  // The screen, the panel's margins and the point left clear.
  for (const [width, height, insets, clear] of [
    [1280, 800, { left: 354, right: 16, top: 60, bottom: 28 }, [640, 400]],
    [390, 844, { left: 16, right: 16, top: 454, bottom: 64 }, [195, 617]],
    [667, 375, { left: 327, right: 16, top: 60, bottom: 28 }, [489, 187.5]],
  ]) {
    const at = clearMiddle(width, height, insets);
    assert.deepEqual(at, clear);
    for (const scale of [5, 2, 1.5, 1, 0.5, 0.2]) {
      const [cx, cz] = centreFor([245, -516], at, scale, width, height, 0),
        [x, y] = mapProjection(cx, cz, scale, width, height).project(
          245,
          0,
          -516,
        );
      close(x, at[0]);
      close(y, at[1]);
    }
    const [x, z] = centreFor([245, -516], at, 2, width, height);
    close(width / 2 + (245 - x) / 2, at[0]);
    close(height / 2 + (-516 - z) / 2, at[1]);
  }
});
