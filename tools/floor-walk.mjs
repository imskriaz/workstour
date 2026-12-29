// Takes a signed-in visitor from the atlas to a floor's door and in, and
// walks them about it with the arrow key, for the checks of what stands on a
// floor. `walk(x, z)` goes straight to a spot; the legs of a walk round the
// furniture come from floor-route.mjs.
import assert from "node:assert/strict";
import { STOREY_HEIGHT } from "../core/world.js";
import { juteCamera } from "./jute-camera.mjs";
import { telemetry, waitFor } from "./kit.mjs";

export async function enterFloor(page, { site, floor, touch }) {
  const building = site.building(floor.division),
    base = floor.level * STOREY_HEIGHT;
  await waitFor(page, (t, s) => t.campus === s && t.calls > 0, site.slug);
  const go = page.locator("#go-to-door"),
    hit = (x, y) =>
      touch ? page.touchscreen.tap(x, y) : page.mouse.click(x, y);
  await (touch ? go.tap() : go.click());
  await waitFor(page, (t) => t.events["door:arrived"] >= 1, null, 60000);
  const { width, height } = page.viewportSize(),
    aim = await juteCamera(page, touch);
  await hit(width / 2 + 9, height / 2 + 5);
  await waitFor(page, (t) => t.doorOpen > 0.95);
  await aim(
    building.x,
    base + 1.6,
    building.z + building.shell.hallHalfDepth - 9,
  );
  await page.keyboard.down("ArrowUp");
  try {
    await waitFor(page, (t, id) => t.floor === id && t.sector === id, floor.id);
    await page.waitForTimeout(500);
  } finally {
    await page.keyboard.up("ArrowUp");
  }

  // Face the next corner and walk to it with the arrow key, correcting the
  // aim on the way, as a visitor in a narrow aisle does.
  const arrival = 0.3;
  const walk = async (x, z) => {
    for (let tries = 0; tries < 6; tries++) {
      const { position } = await telemetry(page),
        far = Math.hypot(position[0] - x, position[2] - z);
      // Stop within the accepted radius. A further key burst at low frame
      // rates can otherwise alternate between opposite sides of the target.
      if (far < arrival) return;
      await aim(x, base + 1.6, z);
      await page.keyboard.down("ArrowUp");
      await waitFor(
        page,
        (t, [x, z, near, px, pz]) =>
          Math.hypot(t.position[0] - x, t.position[2] - z) < near ||
          // Past it, whatever the frame rate.
          (x - t.position[0]) * (x - px) + (z - t.position[2]) * (z - pz) < 0,
        [x, z, Math.min(far * 0.7, arrival), position[0], position[2]],
        30000,
      ).finally(() => page.keyboard.up("ArrowUp"));
      await waitFor(page, (t) => t.walkingSpeed < 0.04);
    }
    const { position } = await telemetry(page);
    assert.ok(
      Math.hypot(position[0] - x, position[2] - z) < arrival,
      `walked to ${position} and not ${[x, z]}`,
    );
  };
  return { aim, walk };
}
