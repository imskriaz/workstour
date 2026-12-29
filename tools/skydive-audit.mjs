import assert from "node:assert/strict";
import { audit, origin } from "./kit.mjs";

const touch = process.argv.includes("--finger");
await audit(
  touch ? "skydive-touch" : "skydive",
  async ({ page, report, mark }) => {
    const press = (locator) => (touch ? locator.tap() : locator.click());
    await page.setViewportSize({ width: touch ? 460 : 660, height: 720 });
    await page.goto(origin + "/");
    const map = page.locator("#home-map .campus-explorer");
    const search = map.locator("[data-map-search]");
    await press(search);
    await search.fill("Offices");
    if (touch) await map.locator('[data-pick-campus="visitor-centre"]').tap();
    else await search.press("Enter");
    await map.locator("[data-pick-building]").first().waitFor();
    assert.equal(await map.locator("[data-pick-building]").count(), 3);
    mark("Offices search opened three buildings.");
    const response = page.waitForResponse(origin + "/api/status");
    await page.goto(origin + "/status#campuses");
    const data = await (await response).json();
    report.revision = data.revision;
    report.inventoryRevision = data.inventoryRevision;
    await page.waitForFunction(
      (r) => document.querySelector("#source-revision")?.textContent === r,
      data.revision,
    );
    await press(page.locator('[data-campus-select="visitor-centre"]'));
    await press(page.locator('[data-campus-floor="C23F6"]'));
    const floor = data.inventory.campuses
      .find((c) => c.code === "C23")
      .floors.find((f) => f.code === "C23F6");
    const dialog = page.locator("#status-detail");
    const input = touch ? await page.context().newCDPSession(page) : null;
    async function scroll(x) {
      if (!input) {
        await page.mouse.move(x, 185);
        await page.mouse.wheel(0, 110);
      } else {
        for (const y of [185, 165, 145, 125, 105, 85, 65])
          await input.send("Input.dispatchTouchEvent", {
            type: y === 185 ? "touchStart" : "touchMove",
            touchPoints: [{ x, y }],
          });
        await input.send("Input.dispatchTouchEvent", {
          type: "touchEnd",
          touchPoints: [],
        });
      }
      await page.waitForTimeout(250);
    }
    for (const [category, count] of [
      ["equipment", 300],
      ["record", 1],
    ]) {
      const item = floor.objects.find(
        (o) => o.category === category && o.title === "Sample tag",
      );
      assert.deepEqual(
        [item.count, item.target, item.objectCode],
        [count, "panel", "C23F6E76"],
      );
      const button = page.locator('[data-object-id="' + item.id + '"]');
      await press(button);
      await dialog.waitFor();
      assert.match(await dialog.innerText(), /Sample tag/i);
      const fields = await dialog
        .locator("dt")
        .evaluateAll((nodes) =>
          Object.fromEntries(
            nodes.map((node) => [
              node.textContent,
              node.nextElementSibling.textContent,
            ]),
          ),
        );
      assert.equal(fields.Count, String(count));
      assert.equal(fields.Category, category);
      assert.match(
        await dialog.innerText(),
        /Object card in the scene · C23F6E76/i,
      );
      if (category === "record")
        assert.match(await dialog.innerText(), /practice page/i);
      assert.equal(
        await page.evaluate(
          () => getComputedStyle(document.documentElement).overflowY,
        ),
        "hidden",
      );
      if (category === "equipment") {
        const previous = page.viewportSize();
        await page.setViewportSize({ width: 320, height: 240 });
        const offset = await page.evaluate(() => window.scrollY);
        await scroll(2);
        assert.equal(await page.evaluate(() => window.scrollY), offset);
        await scroll(160);
        assert.ok(await dialog.evaluate((d) => d.scrollTop > 0));
        await page.setViewportSize(previous);
        mark("Short dialog scrolled while the backdrop stayed fixed.");
      }
      await page.keyboard.press("Escape");
      await dialog.waitFor({ state: "hidden" });
      assert.ok(await button.evaluate((b) => b === document.activeElement));
      assert.notEqual(
        await page.evaluate(
          () => getComputedStyle(document.documentElement).overflowY,
        ),
        "hidden",
      );
      mark(
        "C23F6 " +
          category +
          " matched its quantity, interaction, scroll lock and focus return.",
      );
    }
  },
  { touch },
);
