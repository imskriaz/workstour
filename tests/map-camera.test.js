import assert from "node:assert/strict";
import test from "node:test";
import { mapCamera } from "../src/map-camera.js";

// The least of a browser the camera asks for. Reduced motion lands every move
// at once, so nothing here waits for a frame.
globalThis.window = { addEventListener() {} };
globalThis.ResizeObserver = class {
  observe() {}
};
globalThis.matchMedia = () => ({ matches: true });
globalThis.cancelAnimationFrame = () => {};

const world = [0, 0, 10000, 10000];

function harness(size, tilt) {
  let view;
  const svg = {
    size,
    getBoundingClientRect: () => ({ left: 0, top: 0, ...svg.size }),
    setAttribute() {},
    addEventListener() {},
    dataset: {},
  };
  const camera = mapCamera(
    svg,
    world,
    (mpp, box, { projection }) => (view = { mpp, box, projection }),
    () => tilt !== undefined,
    () => tilt,
  );
  camera.resize();
  return {
    camera,
    svg,
    // Where a point of the world is on screen.
    at: (x, z) => [(x - view.box[0]) / view.mpp, (z - view.box[1]) / view.mpp],
    onSlope: (x, z) => view.projection.project(x, 0, z).slice(0, 2),
    // The world point under a point of the screen.
    under: (px, py) => [
      view.box[0] + px * view.mpp,
      view.box[1] + py * view.mpp,
    ],
  };
}
const near = (a, b) =>
  a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) < 0.01, `${a} ≈ ${b}`));

// A panel down the left of a small map, and a sheet at the top of a phone.
const beside = () => ({ left: 288, right: 16, top: 60, bottom: 28 });
const above = () => ({ left: 16, right: 16, top: 410, bottom: 64 });

test("the buttons zoom about a place brought into view, whatever the panel does", () => {
  const { camera, at } = harness({ width: 588, height: 582 });
  let panel = beside;
  camera.center(4000, 3000, false, () => panel());
  near(at(4000, 3000), [430, 291]);
  camera.zoom(1.6);
  panel = () => ({});
  camera.zoom(1.6);
  near(at(4000, 3000), [430, 291]);
});

test("a place the edge of the park keeps from the middle stays put too", () => {
  const phone = { width: 390, height: 844 };
  const flat = harness(phone);
  flat.camera.center(5000, 1000, false, above);
  const [, y] = flat.at(5000, 1000);
  assert.ok(y > 410 && y < 594, "held short of the middle in view, at " + y);
  flat.camera.zoom(4);
  near(flat.at(5000, 1000), [195, y]);

  const live = harness(phone, 0.9);
  live.camera.center(5000, 1000, false, above);
  const before = live.onSlope(5000, 1000);
  live.camera.zoom(4);
  near(live.onSlope(5000, 1000), before);
});

test("a framed box stays under the zoom that follows it", () => {
  const { camera, at } = harness({ width: 1280, height: 800 });
  camera.frame([3900, 2900, 200, 200], false, () => ({
    ...beside(),
    left: 354,
  }));
  near(at(4000, 3000), [809, 416]);
  camera.zoom(1.6);
  camera.zoom(1.6);
  near(at(4000, 3000), [809, 416]);
});

test("a turned phone or a changed view keeps the chosen place in view", () => {
  const { camera, svg, at } = harness({ width: 390, height: 844 });
  let panel = above;
  camera.center(5000, 6000, false, () => panel());
  near(at(5000, 6000), [195, 595]);
  svg.size = { width: 667, height: 375 };
  panel = () => ({ left: 327, right: 16, top: 60, bottom: 28 });
  camera.resize();
  near(at(5000, 6000), [489, 187.5]);
  camera.redraw();
  near(at(5000, 6000), [489, 187.5]);
});

test("after a drag the visitor's own view is left alone", () => {
  const { camera, svg, under } = harness({ width: 390, height: 844 });
  camera.center(5000, 6000, false, above);
  camera.zoom(2);
  const middle = under(195, 422);
  svg.size = { width: 844, height: 390 };
  camera.resize();
  near(under(422, 195), middle);
});
