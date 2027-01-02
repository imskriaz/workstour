import assert from "node:assert/strict";
import { resolve } from "node:path";
import { audit, origin, results } from "./kit.mjs";

// A paper that has its 3D view in the Library and in Status alike.
const objectId = "C1F1-floor-security-record-exit-and-aisle-check-sheet";
const title = "Exit and aisle check sheet";

async function openViewer(page, surface) {
  if (surface === "library") {
    await page.goto(`${origin}/library/object/${objectId}`);
    const viewer = page.locator(".lib-viewer-box");
    await viewer.waitFor();
    assert.equal(await page.locator(".lib-hero h1").innerText(), title);
    return viewer;
  }
  await page.goto(`${origin}/status#campuses`);
  await page.locator('[data-campus-select="spinning"]').click();
  await page.locator('[data-campus-floor="C1F1"]').click();
  await page.locator("#status-global-search").fill(title);
  await page.locator(`[data-object-id="${objectId}"]`).click();
  return page.locator("#status-detail[open]");
}

async function geometryPixels(page, frame) {
  return page.evaluate(async (base64) => {
    const image = new Image();
    image.src = `data:image/png;base64,${base64}`;
    await image.decode();
    const sample = document.createElement("canvas");
    sample.width = image.width;
    sample.height = image.height;
    const ctx = sample.getContext("2d");
    ctx.drawImage(image, 0, 0);
    const { data } = ctx.getImageData(0, 0, sample.width, sample.height);
    let pixels = 0;
    // Below the row of controls, which light up in the same warm colours.
    for (let y = 44; y < sample.height - 3; y++) {
      for (let x = 3; x < sample.width - 3; x++) {
        const i = (y * sample.width + x) * 4;
        const [r, g, b] = [data[i], data[i + 1], data[i + 2]];
        // Match the book's cream paper or green binding, outside the blue-grey grid palette.
        if ((r - b > 10 && g - b > 5) || (g - r > 18 && g - b > 4)) pixels++;
      }
    }
    return pixels;
  }, frame.toString("base64"));
}

// How much of the picture changed. The browser's own smoothing of the window's
// round corners differs by a few shades from frame to frame and is not movement.
async function changedPixels(page, before, after) {
  return page.evaluate(
    async (frames) => {
      const [a, b] = await Promise.all(
        frames.map(async (base64) => {
          const image = new Image();
          image.src = `data:image/png;base64,${base64}`;
          await image.decode();
          const sheet = document.createElement("canvas");
          sheet.width = image.width;
          sheet.height = image.height;
          const context = sheet.getContext("2d");
          context.drawImage(image, 0, 0);
          return context.getImageData(0, 0, sheet.width, sheet.height).data;
        }),
      );
      let changed = 0;
      for (let i = 0; i < a.length; i += 4)
        if (
          Math.max(
            Math.abs(a[i] - b[i]),
            Math.abs(a[i + 1] - b[i + 1]),
            Math.abs(a[i + 2] - b[i + 2]),
          ) > 8
        )
          changed++;
      return changed;
    },
    [before.toString("base64"), after.toString("base64")],
  );
}

await audit("viewer-bounds", async ({ page, mark, report }) => {
  report.geometry = {};
  page.setDefaultTimeout(12000);
  await page.emulateMedia({ reducedMotion: "reduce" });

  for (const surface of ["library", "status"]) {
    const viewer = await openViewer(page, surface);
    const canvas = viewer.locator("canvas");
    const orbit = viewer.getByRole("button", { name: /turn/i });
    const reset = viewer.getByRole("button", { name: "Reset view" });
    await viewer.locator("canvas[data-drawn]").waitFor();
    assert.match(
      await canvas.getAttribute("aria-label"),
      new RegExp(title, "i"),
    );
    assert.equal(await orbit.getAttribute("aria-pressed"), "false");
    assert.equal(
      await viewer.locator('[data-control="run"], [data-range="run"]').count(),
      0,
    );
    const samples = (report.geometry[surface] = {});
    const capture = async (name) => {
      const frame = await canvas.screenshot({
        animations: "disabled",
        path: resolve(results, `viewer-bounds-${surface}-${name}.png`),
      });
      samples[name] = await geometryPixels(page, frame);
      return frame;
    };

    const initial = await capture("reset");
    const visible = (name) =>
      assert.ok(
        samples[name] >= Math.max(35, samples.reset * 0.015),
        `${surface} ${name} lost the register (${samples[name]} book pixels, reset ${samples.reset})`,
      );
    assert.ok(samples.reset >= 150, `${surface} reset is missing the register`);
    assert.equal(
      await changedPixels(
        page,
        initial,
        await canvas.screenshot({ animations: "disabled" }),
      ),
      0,
      `${surface} moved at rest`,
    );
    await orbit.click();
    assert.equal(await orbit.getAttribute("aria-pressed"), "true");
    await page.waitForTimeout(350);
    assert.ok(
      (await changedPixels(page, initial, await capture("orbit"))) > 100,
      `${surface} auto-orbit did not turn the view`,
    );
    visible("orbit");
    await orbit.click();
    await reset.click();

    const { x, y, width, height } = await canvas.boundingBox();
    const move = (u, v) => page.mouse.move(x + width * u, y + height * v);
    const wheelLimit = async (delta) => {
      await move(0.53, 0.44);
      for (let i = 0; i < 4; i++) await page.mouse.wheel(0, delta);
      await page.waitForTimeout(750);
    };
    await wheelLimit(-2400);
    await capture("zoom-near");
    visible("zoom-near");
    assert.ok(
      samples["zoom-near"] > samples.reset,
      `${surface} did not zoom in`,
    );

    for (const [name, u, v] of [
      ["upper-left", 0.1, 0.1],
      ["upper-right", 0.9, 0.1],
      ["lower-right", 0.9, 0.9],
      ["lower-left", 0.1, 0.9],
    ]) {
      for (let i = 0; i < 3; i++) {
        await move(1 - u, 1 - v);
        await page.mouse.down({ button: "right" });
        await move(u, v);
        await page.mouse.up({ button: "right" });
      }
      await page.waitForTimeout(250);
      await capture(name);
      visible(name);
    }
    await wheelLimit(2400);
    await capture("zoom-far");
    visible("zoom-far");
    assert.ok(
      samples["zoom-far"] < samples.reset,
      `${surface} did not zoom out`,
    );
    await reset.click();
    await page.waitForTimeout(850);
    await capture("restored");
    assert.ok(
      Math.abs(samples.restored - samples.reset) <= samples.reset * 0.02,
      `${surface} reset did not restore the register's original size`,
    );
    mark(
      `${surface} ${title} remained visible during orbit, wheel zoom and extreme pan`,
    );
  }
});
