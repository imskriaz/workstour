import assert from "node:assert/strict";
import { audit, openPage, origin } from "./kit.mjs";
await audit("visit-preview", async ({ page, mark }) => {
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
    try {
      p.setDefaultTimeout(15000);
      await p.emulateMedia({ reducedMotion: "reduce" });
      await p.goto(origin + "/");
      const press = async (el) => (touch ? el.tap() : el.click());
      for (const mode of ["watch", "operate", "trace", "park", "crew"]) {
        const tab = p.locator("#cap-tab-" + mode);
        await press(tab);
        const panel = p.locator("#cap-panel-" + mode);
        await panel
          .locator(mode === "park" ? ".cap-live-map-svg" : ".cap-3d-canvas")
          .waitFor();
        assert.equal(await tab.getAttribute("aria-selected"), "true");
        const auto = panel.locator(".cap-3d-top-right button").first();
        assert.equal(await auto.isVisible(), mode !== "park");
        assert.equal(
          await panel.locator(".cap-3d-controls").isVisible(),
          mode === "operate",
        );
        if (mode === "operate") {
          const run = panel.locator(".cap-3d-toggle");
          await press(run);
          await press(auto);
          assert.equal(await run.getAttribute("aria-pressed"), "true");
          await panel.getByRole("slider", { name: "Split" }).press("End");
          assert.equal(await run.isDisabled(), true);
          assert.equal(await run.getAttribute("aria-pressed"), "false");
        }
        await press(panel.getByRole("button", { name: "Reset", exact: true }));
        if (mode === "operate")
          assert.equal(await panel.locator(".cap-3d-toggle").isEnabled(), true);
      }
      await p.locator("#cap-tab-crew").press("Home");
      assert.equal(
        await p.locator("#cap-tab-watch").getAttribute("aria-selected"),
        "true",
      );
      assert.deepEqual(errors, []);
      mark(
        width +
          "x" +
          height +
          " five tabs, map controls, split interlock, reset and keyboard passed",
      );
    } finally {
      await p.context().close();
    }
  }
});
