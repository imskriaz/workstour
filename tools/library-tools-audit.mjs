import assert from "node:assert/strict";
import { audit, openPage, origin, results } from "./kit.mjs";
import { resolve } from "node:path";

await audit("library-tools", async ({ page, mark }) => {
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
      await p.goto(origin + "/library/tools", { waitUntil: "networkidle" });
      const main = p.locator("#lib-main");
      await main
        .getByRole("heading", { name: /Engineering Toolkit/i })
        .waitFor();
      const rows = main.locator(".lib-tool-card");
      assert.ok((await rows.count()) >= 20, "Expected compact tool list rows");

      // Expand native Spinning Waste Cascade inline tool
      const cascade = main.locator("#waste-cascade");
      await cascade.locator("summary").click();
      const initialOut = await cascade.locator(".lib-calc-out").textContent();
      assert.match(initialOut || "", /yield/i);
      await cascade.getByLabel("Blowroom loss percent").fill("10");
      const updatedOut = await cascade.locator(".lib-calc-out").textContent();
      assert.notEqual(updatedOut, initialOut);

      // AI assistant buttons launch support drawer
      const aiButton = rows.getByRole("button", { name: /Ask AI assistant/i });
      assert.ok((await aiButton.count()) >= 2);
      await aiButton.first().click();
      await p.locator(".wt-support-card").waitFor({ state: "visible" });
      await p.getByRole("button", { name: "Close live support" }).click();

      // Zero external references rendered on /library/tools
      assert.equal(
        await main.locator('a[href*="textileschool.com"]').count(),
        0,
      );
      assert.equal(await main.locator(".lib-tool-catalog").count(), 0);

      const search = main.getByPlaceholder("Filter tools…");
      await search.fill("waste");
      assert.ok((await rows.count()) >= 1 && (await rows.count()) <= 5);
      await search.fill("");

      const layout = await main.evaluate((el) => ({
        width: el.clientWidth,
        scrollWidth: el.scrollWidth,
      }));
      assert.ok(layout.scrollWidth <= layout.width + 1, `${width}x${height}`);
      await p.screenshot({
        path: resolve(results, `library-tools-${width}x${height}.png`),
        animations: "disabled",
      });
      assert.deepEqual(errors, []);
      mark(`${width}x${height} compact toolkit list passed`);
    } finally {
      await p.context().close();
    }
  }
});
