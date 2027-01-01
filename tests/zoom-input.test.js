import assert from "node:assert/strict";
import test from "node:test";
import { ZOOM, createGlide, settled, wheelZoom } from "../src/zoom-input.js";

test("a mouse wheel, a trackpad and a pinch all zoom by a sensible step", () => {
  const notch = wheelZoom({ deltaY: -100, deltaMode: 0 });
  assert.ok(notch > 1.15 && notch < 1.3, "one notch in: " + notch);
  // The same notch out undoes it.
  assert.ok(
    Math.abs(notch * wheelZoom({ deltaY: 100, deltaMode: 0 }) - 1) < 1e-9,
  );
  // Firefox reports lines: three of them are about one notch's half.
  assert.ok(wheelZoom({ deltaY: -3, deltaMode: 1 }) > 1.08);
  // A trackpad pinch step is small and still seen.
  assert.ok(wheelZoom({ deltaY: -4, deltaMode: 0, ctrlKey: true }) > 1.03);
  // A flung wheel cannot jump to the limit.
  assert.equal(wheelZoom({ deltaY: -9000, deltaMode: 0 }), Math.exp(ZOOM.most));
});

test("a zoom settles over the same time at any frame rate", () => {
  const after = (fps) => {
    let left = 1;
    for (let i = 0; i < fps / 5; i++) left *= 1 - settled(1 / fps);
    return left;
  };
  assert.ok(Math.abs(after(30) - after(120)) < 1e-9);
  assert.ok(after(60) < 0.06);
});

test("a flick runs on and a finger that stopped first does not", () => {
  const glide = createGlide();
  for (let i = 0; i <= 5; i++) glide.add(i * 12, 0, i * 16);
  const speed = glide.end(84);
  assert.ok(speed.x > 600 && speed.x < 900 && speed.y === 0);
  for (let i = 0; i <= 5; i++) glide.add(i * 12, 0, i * 16);
  assert.equal(glide.end(400), null);
});
