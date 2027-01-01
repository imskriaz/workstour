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
      await main.getByRole("heading", { name: /Tools & references/ }).waitFor();
      const cards = main.locator(".lib-tool-card");
      assert.ok((await cards.count()) >= 8);
      for (const source of [
        "textileschool.com/calculators",
        "textileschool.com/pro/waste-cascade",
        "textileschool.com/machinery",
      ])
        await cards.locator(`a[href*="${source}"]`).waitFor();
      const aiButton = cards.getByRole("button", { name: /Ask AI assistant/i });
      assert.ok((await aiButton.count()) >= 2);
      await aiButton.first().click();
      await p.locator(".wt-support-card").waitFor({ state: "visible" });
      await p.getByRole("button", { name: "Close live support" }).click();
      const catalog = main.locator(".lib-tool-catalog");
      assert.equal(await catalog.getAttribute("data-calculator-count"), "569");
      await catalog.locator("summary").click();
      await catalog
        .getByRole("link", {
          name: "Fabric Consumption per Garment Calculator",
        })
        .waitFor();
      const search = main.getByPlaceholder("Filter tools and references…");
      await search.fill("waste");
      assert.equal(await cards.count(), 1);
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
      mark(`${width}x${height} tools catalogue and source links passed`);
    } finally {
      await p.context().close();
    }
  }
});
