import assert from "node:assert/strict";
import { resolve } from "node:path";
import { audit, checkCloseIcon, origin, results } from "./kit.mjs";

// Exercise the route from the board to the pallet, including both halves
// of each row. The full inventory sweep is in status-audit.
await audit(
  "status-dialogs",
  async ({ page, mark }) => {
    await page.goto(origin + "/status");
    await page.locator("#tab-campuses").tap();
    const dialog = page.locator("#status-detail[open]");
    const tabList = dialog.getByRole("tablist");
    const panel = dialog.getByRole("tabpanel");
    const shot = (name, width) =>
      page.screenshot({
        path: resolve(results, "status-" + name + "-" + width + ".png"),
      });
    for (const [width, height] of [
      [1152, 720],
      [390, 844],
      [844, 390],
    ]) {
      await page.setViewportSize({ width, height });
      const press = async (el) =>
        width === 1152 ? el.click({ position: { x: 12, y: 20 } }) : el.tap();
      const close = async (el, escape = false) => {
        const button = dialog.getByRole("button", {
          name: "Close",
          exact: true,
        });
        await checkCloseIcon(button);
        if (escape) await page.keyboard.press("Escape");
        else await press(button);
        await dialog.waitFor({ state: "hidden" });
        assert.ok(await el.evaluate((n) => n === document.activeElement));
      };
      for (const [kind, selector] of [
        ["campus", '[data-campus-select="spinning"]'],
        ["building", '[data-building-select^="D03 "]'],
        ["floor", '[data-campus-floor="C1F3"]'],
      ]) {
        const row = page.locator(selector);
        for (const el of [
          row,
          page.locator("[data-progress]:has(+ " + selector + ")"),
        ]) {
          await press(el);
          assert.equal(await dialog.getAttribute("data-detail-kind"), kind);
          assert.equal(await row.getAttribute("aria-pressed"), "true");
          assert.equal(
            await page
              .locator("[data-building-select][aria-expanded=true]")
              .count(),
            1,
          );
          const notes = tabList.getByRole("tab", {
            name: "Notes",
            exact: true,
          });
          await press(notes);
          assert.match(await panel.innerText(), /Next check/);
          if (kind === "campus")
            assert.match(await panel.innerText(), /C1F1 · /);
          await notes.press("Home");
          assert.equal(
            await dialog.locator("[aria-selected=true]").innerText(),
            "Status",
          );
          await page.keyboard.press("End");
          assert.equal(
            await panel.getAttribute("aria-labelledby"),
            await notes.getAttribute("id"),
          );
          await close(el, el !== row);
        }
      }
      assert.deepEqual(
        await page
          .locator("[data-campus-floor]")
          .evaluateAll((rows) => rows.map((r) => r.dataset.campusFloor)),
        ["C1F3"],
      );
      await shot("selection", width);
      const pallet = page
        .locator("[data-object-id]")
        .filter({ hasText: "Bale stacking pallet" });
      await press(pallet);
      const top = (await tabList.boundingBox()).y;
      await shot("pallet", width);
      for (const name of ["Status", "Actions", "Notes", "Locations"]) {
        const tab = tabList.getByRole("tab", { name, exact: true });
        await press(tab);
        assert.equal(await tab.getAttribute("aria-selected"), "true");
        assert.equal((await tabList.boundingBox()).y, top);
        assert.ok((await tab.boundingBox()).height >= 44);
        assert.ok(
          await panel.evaluate(
            (n) =>
              n.innerText.trim() &&
              n.clientHeight > 0 &&
              n.scrollWidth <= n.clientWidth + 1,
          ),
        );
        const box = await dialog.boundingBox();
        assert.ok(
          box.x >= 0 &&
            box.y >= 0 &&
            box.x + box.width <= width &&
            box.y + box.height <= height,
        );
      }
      await page.keyboard.press("ArrowRight");
      assert.equal(
        await dialog.locator("[aria-selected=true]").innerText(),
        "Status",
      );
      await close(pallet);
      const reader = page.locator(
        '[data-object-id$="-machine-door-access-card-reader"]',
      );
      await press(reader);
      await press(tabList.getByRole("tab", { name: "Locations", exact: true }));
      assert.equal(
        await panel.locator("h3").first().textContent(),
        "489 floors + Commons",
      );
      assert.equal(await panel.locator("li").count(), 489);
      assert.equal(
        await panel.locator("li").first().textContent(),
        "Commons / global register",
      );
      assert.ok(
        await panel.evaluate(
          (n) =>
            n.scrollWidth <= n.clientWidth + 1 &&
            n.scrollHeight > n.clientHeight,
        ),
      );
      await shot("shared", width);
      await close(reader);
      mark(
        width +
          " × " +
          height +
          " selected C1, D03, C1F3 and checked pallet tabs and shared reader locations. All four tabs stayed aligned and restored focus.",
      );
    }
  },
  { touch: true },
);
