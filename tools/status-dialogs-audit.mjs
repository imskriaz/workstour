import assert from "node:assert/strict";
import { resolve } from "node:path";
import {
  audit,
  checkCloseIcon,
  checkReleaseFooter,
  origin,
  results,
} from "./kit.mjs";

// Exercise the route from the board to the pallet, including both halves
// of each row. The full inventory sweep is in status-audit.
await audit(
  "status-dialogs",
  async ({ page, mark }) => {
    const feed = page.waitForResponse(origin + "/api/status");
    await page.goto(origin + "/status");
    const snapshot = await (await feed).json();
    assert.equal(snapshot.sourceState, "current", snapshot.errors.join("\n"));
    await page
      .locator("#source-revision")
      .filter({ hasText: snapshot.revision })
      .waitFor({ state: "attached" });
    for (const tab of ["overview", "tasks", "campuses"]) {
      await page.locator("#tab-" + tab).tap();
      await page.locator("#view-" + tab).waitFor();
      await checkReleaseFooter(page);
      assert.equal(
        await page.locator("#source-revision").textContent(),
        snapshot.revision,
      );
      assert.equal(
        await page.locator("#latest-progress-title").textContent(),
        snapshot.checks[0].check,
      );
    }
    mark(
      `Three tabs and release footer matched the feed at ${snapshot.revision} · ${snapshot.checks[0].check}`,
    );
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
      const press = async (el) => {
        if (width === 1152) await el.click({ position: { x: 12, y: 20 } });
        else await el.tap();
        // Measure the final hit area, after the modal entrance transform.
        await page.evaluate(() =>
          Promise.all(
            [...document.querySelectorAll("dialog[open]")].flatMap((d) =>
              d.getAnimations().map((animation) => animation.finished),
            ),
          ),
        );
      };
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
      const offices = page.locator('[data-campus-select="visitor-centre"]');
      await press(offices);
      await close(offices);
      const first = page.locator('[data-building-select^="D01 "]');
      await press(first);
      await close(first);
      const search = page.locator("#campus-object-search");
      assert.ok(await page.locator("#latest-progress").isHidden());
      await search.fill("e107");
      const cards = page.locator("[data-object-id]");
      assert.equal(await cards.count(), 1);
      assert.equal(await cards.locator(".card-id").innerText(), "E107");
      await search.fill("C23F1E108");
      assert.equal(await cards.count(), 1);
      assert.match(await cards.innerText(), /CCTV camera/);
      await press(page.locator("#campus-filter-toggle"));
      await page.locator("#campus-category").selectOption("role");
      assert.equal(await cards.count(), 0);
      await press(page.locator("#campus-filter-clear"));
      await shot("objects", width);
      const viewer = page.locator("#status-object-view[open]");
      const view = dialog.locator(".detail-view");
      const open = async (text) => {
        const row = cards.filter({ hasText: text }).first();
        await press(row);
        await press(view);
        await viewer.waitFor();
        return async () => {
          const x = viewer.locator("[data-detail-close]");
          await checkCloseIcon(x);
          if (width === 1152) await page.keyboard.press("Escape");
          else await press(x);
          await viewer.waitFor({ state: "hidden" });
          assert.ok(await view.evaluate((n) => n === document.activeElement));
          await close(row);
        };
      };
      const canvas = viewer.locator("canvas");
      const role = await open("Security supervisor");
      assert.match(await viewer.innerText(), /Unverified\s+No 3D model/);
      assert.equal(await canvas.count(), 0);
      await role();
      const camera = await open("CCTV camera");
      await canvas.waitFor({ timeout: 12000 });
      const unit = viewer.locator("select");
      assert.equal(await unit.locator("option").count(), 6);
      await unit.selectOption("C23F1E108");
      assert.match(await canvas.getAttribute("aria-label"), /C23F1E108/);
      await camera();
      const desk = await open("Guard desk and wooden chair");
      await canvas.waitFor({ timeout: 12000 });
      await shot("desk", width);
      const initial = await canvas.screenshot();
      await press(viewer.getByRole("button", { name: "Zoom in" }));
      assert.ok(!initial.equals(await canvas.screenshot()));
      await press(viewer.getByRole("button", { name: "Reset view" }));
      await desk();
      const second = page.locator('[data-building-select^="D02 "]');
      await press(second);
      await close(second);
      const sample = page.locator('[data-campus-floor="C23F6"]');
      await press(sample);
      await close(sample);
      const finish = await open("Single-needle lockstitch sewing head");
      await canvas.waitFor({ timeout: 12000 });
      const control = (id) => viewer.locator('[data-control="' + id + '"]');
      const slider = (id) => viewer.locator('[data-range="' + id + '"]');
      await press(control("xray"));
      assert.equal(await control("run").getAttribute("aria-pressed"), "true");
      await slider("run").press("End");
      assert.equal(await slider("run").inputValue(), "2");
      const running = await canvas.screenshot();
      await page.waitForTimeout(320);
      assert.ok(
        !running.equals(await canvas.screenshot()),
        "running parts move",
      );
      await shot("xray", width);
      await press(control("run"));
      await slider("xray").press("End");
      const uncovered = await canvas.screenshot();
      await slider("xray").press("Home");
      assert.equal(await slider("xray").inputValue(), "0");
      assert.ok(
        !uncovered.equals(await canvas.screenshot()),
        "X-ray changes the stationary model",
      );
      await slider("apart").press("End");
      assert.ok(await control("run").isDisabled());
      assert.equal(await slider("apart").inputValue(), "100");
      await shot("split", width);
      for (const el of [canvas, slider("apart"), control("xray"), viewer]) {
        const box = await el.boundingBox();
        assert.ok(
          box.height >= 44 &&
            box.y >= 0 &&
            box.y + box.height <= height + 1 &&
            box.x >= 0 &&
            box.x + box.width <= width + 1,
          JSON.stringify(box),
        );
      }
      await press(control("apart"));
      await page.waitForFunction(
        () => document.querySelector('[data-range="apart"]').value === "0",
      );
      assert.ok(await control("run").isEnabled());
      await finish();
      mark(
        width +
          "px: E107 search, filters, missing role model, camera selector, desk zoom, lockstitch motion, X-ray, split and rejoin.",
      );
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
