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
    await page.goto(origin + "/status");
    // Read the source feed through Playwright's request context. Chromium can
    // evict a large response body from the inspector cache while the scene
    // renders, which makes response.json() fail even when the endpoint is
    // healthy.
    const snapshot = await (
      await page.request.get(origin + "/api/status")
    ).json();
    assert.equal(snapshot.sourceState, "current", snapshot.errors.join("\n"));
    await page
      .locator("#source-revision")
      .filter({ hasText: snapshot.revision })
      .waitFor({ state: "attached" });
    for (const tab of [
      "overview",
      "tasks",
      "campuses",
      "processes",
      "teaching",
    ]) {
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
      `Five tabs and release footer matched the feed at ${snapshot.revision} · ${snapshot.checks[0].check}`,
    );
    await page.locator("#tab-campuses").tap();
    const dialog = page.locator("#status-detail[open]");
    const tabList = dialog.getByRole("tablist");
    const panel = dialog.getByRole("tabpanel");
    const undersizedTabs = [];
    const readerFloors = snapshot.inventory.campuses
      .flatMap(({ floors }) => floors)
      .filter(({ objects }) =>
        objects.some(
          ({ title, category }) =>
            title === "Door access card reader" && category === "machine",
        ),
      ).length;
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
      const officesDetail = offices.locator("..").locator("[data-progress]");
      await press(officesDetail);
      await close(officesDetail);
      const first = page.locator('[data-building-select^="D01 "]');
      const firstDetail = first.locator("..").locator("[data-progress]");
      await press(firstDetail);
      await close(firstDetail);
      const search = page.locator(
        "#status-global-search:visible, #campus-object-search:visible",
      );
      assert.ok(
        await page
          .locator(
            "#status-global-search:visible, #campus-object-search:visible",
          )
          .count(),
        "campus search is available",
      );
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
      const open = async (text) => {
        const row = cards.filter({ hasText: text }).first();
        await press(row);
        await dialog.waitFor();
        return async () => {
          await close(row);
        };
      };
      const canvas = dialog.locator("canvas");
      const role = await open("Security supervisor");
      assert.match(await dialog.innerText(), /C23F1 . 1\/1 \(design\)/i);
      assert.equal(await dialog.locator(".object-stage").count(), 1);
      await dialog.locator('canvas[data-figure="ready"]').waitFor();
      await shot("security-supervisor", width);
      await role();
      const sofa = await open("Visitor waiting sofa");
      await canvas.waitFor({ timeout: 12000 });
      const unit = dialog.locator(".viewer-camera select");
      assert.equal(await unit.locator("option").count(), 7);
      await unit.selectOption("C23F1E16");
      assert.match(await canvas.getAttribute("aria-label"), /C23F1E16$/);
      const initial = await canvas.screenshot();
      await press(dialog.getByRole("button", { name: "Zoom in", exact: true }));
      assert.ok(
        !initial.equals(await canvas.screenshot()),
        "zoom changes the model view",
      );
      await press(
        dialog.getByRole("button", { name: "Reset view", exact: true }),
      );
      for (const item of [canvas, dialog]) {
        const box = await item.boundingBox();
        assert.ok(
          box.height >= 44 &&
            box.y >= 0 &&
            box.y + box.height <= height + 1 &&
            box.x >= 0 &&
            box.x + box.width <= width + 1,
          JSON.stringify(box),
        );
      }
      await sofa();
      const camera = await open("CCTV camera");
      await canvas.waitFor({ timeout: 12000 });
      assert.match(await canvas.getAttribute("aria-label"), /C23F1E107$/);
      assert.match(await dialog.innerText(), /Simple park model/i);
      assert.equal(await dialog.locator(".viewer-camera select").count(), 0);
      await camera();
      const desk = await open("Guard desk and wooden chair");
      await canvas.waitFor({ timeout: 12000 });
      assert.match(
        await canvas.getAttribute("aria-label"),
        /C23F1E113 \+ C23F1E114$/,
      );
      assert.match(await dialog.innerText(), /Simple park model/i);
      await desk();
      const second = page.locator('[data-building-select^="D02 "]');
      const secondDetail = second.locator("..").locator("[data-progress]");
      await press(secondDetail);
      await close(secondDetail);
      const sample = page.locator('[data-campus-floor="C23F6"]');
      const sampleDetail = sample.locator("..").locator("[data-progress]");
      await press(sampleDetail);
      await close(sampleDetail);
      const sewingHead = await open("Single-needle lockstitch sewing head");
      await canvas.waitFor({ timeout: 12000 });
      assert.match(await dialog.innerText(), /Park model/i);
      const control = (id) => dialog.locator(`[data-control="${id}"]`);
      const slider = (id) => dialog.locator(`[data-range="${id}"]`);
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
      for (const item of [canvas, slider("apart"), control("xray"), dialog]) {
        const box = await item.boundingBox();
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
      // The machine may run again once its parts are back in place.
      const closed = await control("run").elementHandle();
      await closed.waitForElementState("enabled", { timeout: 3000 });
      await sewingHead();
      mark(
        width +
          "px: E107 search, filters, role preview, sofa selection and zoom, and sewing-head motion, X-ray and separation.",
      );
      for (const [kind, selector] of [
        ["campus", '[data-campus-select="spinning"]'],
        ["building", '[data-building-select^="D03 "]'],
        ["floor", '[data-campus-floor="C1F3"]'],
      ]) {
        const row = page.locator(selector);
        for (const target of [
          page.locator("[data-progress]:has(+ " + selector + ")"),
        ]) {
          await press(target);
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
          assert.match(await panel.innerText(), /Next check/i);
          if (kind === "campus") assert.match(await panel.innerText(), /C1F1/);
          await notes.press("Home");
          assert.equal(
            (
              await dialog.locator("[aria-selected=true]").innerText()
            ).toLowerCase(),
            "status",
          );
          await page.keyboard.press("End");
          assert.equal(
            await panel.getAttribute("aria-labelledby"),
            await tabList.getByRole("tab").last().getAttribute("id"),
          );
          await close(target, true);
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
      assert.match(await dialog.innerText(), /3D view pending/i);
      assert.match(
        await dialog.innerText(),
        /No model is linked to this entry/i,
      );
      assert.equal(await canvas.count(), 0);
      const top = (await tabList.boundingBox()).y;
      await shot("pallet", width);
      for (const name of ["Status", "Actions", "Notes", "Locations"]) {
        const tab = tabList.getByRole("tab", { name, exact: true });
        await press(tab);
        assert.equal(await tab.getAttribute("aria-selected"), "true");
        assert.equal((await tabList.boundingBox()).y, top);
        const tabHeight = (await tab.boundingBox()).height;
        if (tabHeight < 44)
          undersizedTabs.push(`${width} × ${height} ${name}: ${tabHeight}px`);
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
        (
          await dialog.locator("[aria-selected=true]").innerText()
        ).toLowerCase(),
        "status",
      );
      await close(pallet);
      const reader = page.locator(
        '[data-object-id$="-machine-door-access-card-reader"]',
      );
      await press(reader);
      await press(tabList.getByRole("tab", { name: "Locations", exact: true }));
      assert.equal(
        await panel.locator("h3").first().textContent(),
        `${readerFloors} floors + Commons`,
      );
      assert.equal(await panel.locator("li").count(), readerFloors);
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
    assert.deepEqual(
      undersizedTabs,
      [],
      "Status detail tabs must be at least 44px high",
    );
  },
  { touch: true },
);
