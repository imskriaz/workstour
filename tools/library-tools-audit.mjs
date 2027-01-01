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

      // A row opens its tool from anywhere along it, and the tool works.
      const row = rows.filter({ hasText: "Spinning Waste Cascade" });
      await (touch ? row.tap() : row.click());
      await p.waitForURL("**/library/tool/waste-cascade");
      const cascade = main.locator("#waste-cascade");
      const out = cascade.locator(".lib-calc-out");
      const initialOut = await out.textContent();
      assert.match(initialOut || "", /yield/i);
      await cascade.getByLabel("Blowroom loss percent").fill("10");
      assert.notEqual(await out.textContent(), initialOut);
      await p.goBack({ waitUntil: "networkidle" });

      // Zero external references rendered on /library/tools
      assert.equal(
        await main.locator('a[href*="textileschool.com"]').count(),
        0,
      );
      assert.equal(await main.locator(".lib-tool-catalog").count(), 0);

      const search = main.getByPlaceholder(/^Filter tools/);
      await search.fill("waste");
      assert.ok((await rows.count()) >= 1 && (await rows.count()) < 20);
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
