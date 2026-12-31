import assert from "node:assert/strict";
import { audit, openPage, origin } from "./kit.mjs";

await audit("viewer-controls", async ({ page, mark }) => {
  for (const [width, height] of [
    [1152, 720],
    [390, 844],
    [844, 390],
  ]) {
    const touch = width !== 1152;
    const { page: p, errors } = await openPage(page.context().browser(), {
      touch,
      viewport: { width, height },
    });
    p.setDefaultTimeout(12000);
    try {
      await p.emulateMedia({ reducedMotion: "reduce" });
      await p.goto(
        origin +
          "/library/object/C23F3-garment-sewing-teaching-machine-overlock-machine-teaching",
      );
      const view = p.locator(".lib-viewer-box");
      const action = (label) =>
        view.getByRole("button", { name: label, exact: true });
      const press = async (item) =>
        touch ? item.tap() : item.click({ position: { x: 8, y: 9 } });
      const orbit = action("Auto-orbit camera"),
        canvas = view.locator("canvas");
      const run = action("Run mechanism"),
        pause = action("Pause mechanism");
      await run.waitFor();
      assert.equal(await orbit.getAttribute("aria-pressed"), "false");
      await press(run);
      await pause.waitFor();
      assert.equal(await orbit.getAttribute("aria-pressed"), "false");
      await press(orbit);
      await press(pause);
      assert.equal(await orbit.getAttribute("aria-pressed"), "true");
      await press(orbit);
      for (const id of ["run", "xray", "apart"]) {
        const input = view.locator('[data-range="' + id + '"]');
        await input.press("End");
        assert.equal(await input.inputValue(), await input.getAttribute("max"));
        if (id === "apart") assert.equal(await run.isDisabled(), true);
        await input.press("Home");
      }
      assert.equal(await run.isEnabled(), true);
      await canvas.press("ArrowLeft");
      await press(action("Zoom in"));
      await press(action("Zoom out"));
      await press(action("Reset view"));
      const selector = view.getByRole("combobox");
      await selector.selectOption({ index: 1 });
      assert.match(await canvas.getAttribute("aria-label"), /C23F3E57/);
      assert.equal(await run.count(), 1);
      assert.equal(await view.locator('[data-range="run"]').inputValue(), "1");
      assert.ok(
        await view.evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
      );
      assert.deepEqual(errors, []);
      mark(
        width +
          "x" +
          height +
          " independent machine and camera controls, sliders, interlock, reset and installation switch passed",
      );
    } finally {
      await p.context().close();
    }
  }
});
