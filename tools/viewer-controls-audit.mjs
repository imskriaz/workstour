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
        origin + "/library/object/C5F3-yarn-dyeing-machine-dye-liquor-pump",
      );
      const view = p.locator(".lib-viewer-box");
      const action = (label) =>
        view.getByRole("button", { name: label, exact: true });
      const press = async (item) =>
        touch ? item.tap() : item.click({ position: { x: 8, y: 9 } });
      const orbit = view.getByRole("button", { name: /auto-orbit/i });
      const canvas = view.locator("canvas");
      const run = action("Run mechanism");
      const hasRun = (await run.count()) === 1;
      if (!hasRun) assert.equal(await action("Pause mechanism").count(), 0);
      assert.equal(await orbit.getAttribute("aria-pressed"), "false");
      await press(orbit);
      assert.equal(await orbit.getAttribute("aria-pressed"), "true");
      await press(orbit);
      for (const id of ["run", "xray", "apart"]) {
        const input = view.locator(`[data-range="${id}"]`);
        if (!(await input.count())) continue;
        await input.press("End");
        assert.equal(await input.inputValue(), await input.getAttribute("max"));
        await input.press("Home");
      }
      if (hasRun) {
        await press(run);
        await action("Pause mechanism").waitFor();
        await press(action("Pause mechanism"));
      }
      await canvas.press("ArrowLeft");
      await press(action("Zoom in"));
      await press(action("Zoom out"));
      await press(action("Reset view"));
      const selector = view.getByRole("combobox");
      if (
        (await selector.count()) &&
        (await selector.locator("option").count()) > 1
      )
        await selector.selectOption({ index: 1 });
      assert.match(
        await canvas.getAttribute("aria-label"),
        /Dye liquor pump|TD241E/i,
      );
      assert.ok(
        await view.evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
      );
      assert.deepEqual(errors, []);
      mark(
        width +
          "x" +
          height +
          " camera controls, supported-control filtering and model switching passed",
      );
    } finally {
      await p.context().close();
    }
  }
});
