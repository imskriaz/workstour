import assert from "node:assert/strict";
import { screenPoint } from "./kit.mjs";

// Check the actual rendered shirt, including the late-loading skin. Sample a
// chest patch wide enough for the dark lanyard to cross without dominating it.
export async function checkGuardShirt(page, guard) {
  const [x, y] = await screenPoint(page, guard.x, guard.y + 1.36, guard.z);
  const [, lower] = await screenPoint(page, guard.x, guard.y + 1.2, guard.z);
  const span = lower - y;
  const crop = await page.screenshot({
    clip: { x: x - span / 2, y: y - span / 4, width: span, height: span / 2 },
  });
  const sample = await page.evaluate(async (data) => {
    const bytes = Uint8Array.from(atob(data), (c) => c.charCodeAt(0));
    const bitmap = await createImageBitmap(
      new Blob([bytes], { type: "image/png" }),
    );
    const { width, height } = bitmap;
    const ctx = new OffscreenCanvas(width, height).getContext("2d");
    ctx.drawImage(bitmap, 0, 0);
    bitmap.close();
    const pixels = ctx.getImageData(0, 0, width, height).data;
    let warm = 0;
    for (let i = 0; i < pixels.length; i += 4) {
      const [r, g, b] = pixels.subarray(i, i + 3);
      if (r > g && g > b && r - b > 12) warm++;
    }
    return { warm, total: width * height };
  }, crop.toString("base64"));
  assert.ok(
    sample.warm > sample.total / 2,
    "Warm cloth must cover most of the guard's chest",
  );
  return sample;
}
