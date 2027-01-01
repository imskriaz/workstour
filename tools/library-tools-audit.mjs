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
      const cards = main.locator(".lib-tool-card");
      assert.ok((await cards.count()) >= 20, "Expected built-in toolkit cards");

      // Native Spinning Waste Cascade calculator runs right on the page
      const cascade = main.locator("#waste-cascade");
      await cascade.waitFor();
      const initialOut = await cascade.locator(".lib-calc-out").textContent();
      assert.match(initialOut || "", /yield/i);
      await cascade.getByLabel("Blowroom loss percent").fill("10");
      const updatedOut = await cascade.locator(".lib-calc-out").textContent();
      assert.notEqual(updatedOut, initialOut);

      // AI assistant buttons still wire into the support drawer
      const aiButton = cards.getByRole("button", { name: /Ask AI assistant/i });
      assert.ok((await aiButton.count()) >= 2);
      await aiButton.first().click();
      await p.locator(".wt-support-card").waitFor({ state: "visible" });
      await p.getByRole("button", { name: "Close live support" }).click();

      // Secondary collapsed reference-only footnote index
      const catalog = main.locator(".lib-tool-catalog");
      assert.equal(await catalog.getAttribute("data-calculator-count"), "569");
      assert.equal(await catalog.evaluate((el) => el.open), false);
      await catalog.locator("summary").click();
      await catalog.locator(".lib-tool-ref-search").fill("fabric consumption");
      await catalog
        .getByRole("link", {
          name: "Fabric Consumption per Garment Calculator",
        })
        .waitFor();

      const search = main.getByPlaceholder("Filter built-in tools…");
      await search.fill("waste");
      assert.ok((await cards.count()) >= 1 && (await cards.count()) <= 5);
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
      mark(`${width}x${height} native engineering toolkit passed`);
    } finally {
      await p.context().close();
    }
  }
});
