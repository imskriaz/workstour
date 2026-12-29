import assert from "node:assert/strict";
import { resolve } from "node:path";
import { audit, checkReleaseFooter, origin, results } from "./kit.mjs";
import { PRACTICE_MARK, VISITOR_BOOK_VARIANTS } from "../core/record-pages.js";

await audit(
  "visitor-books",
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
        await page.locator("#latest-progress-title").textContent(),
        snapshot.checks[0].check,
      );
      assert.equal(
        await page.locator("#source-revision").textContent(),
        snapshot.revision,
      );
    }
    mark("All three tabs and footer matched revision " + snapshot.revision);
    const dialog = page.locator("#status-detail[open]");
    const search = page.locator(
      "#status-global-search:visible, #campus-object-search:visible",
    );
    for (const [width, height] of [
      [1152, 720],
      [390, 844],
      [844, 390],
    ]) {
      await page.setViewportSize({ width, height });
      const press = (el) =>
        width === 1152 ? el.click({ position: { x: 12, y: 16 } }) : el.tap();
      const select = async (selector) => {
        await press(page.locator(selector));
        if (await dialog.isVisible()) await page.keyboard.press("Escape");
        await dialog.waitFor({ state: "hidden" });
      };
      await select('[data-campus-select="visitor-centre"]');
      for (const [building, floor, id, variant] of [
        ["D02", "C23F2", "E231", "reception"],
        ["D02", "C23F2", "E224", "security"],
        ["D03", "C23F5", "E160", "seminar"],
      ]) {
        await search.fill("");
        await select('[data-building-select^="' + building + ' "]');
        await select('[data-campus-floor="' + floor + '"]');
        const code = floor + id;
        await search.fill(code);
        const row = page.locator("[data-object-id]");
        assert.equal(await row.count(), 1, code);
        assert.equal(await row.locator(".card-id").textContent(), id);
        await press(row);
        await dialog.waitFor();
        await press(dialog.getByRole("tab", { name: "Notes", exact: true }));
        const details = dialog
          .locator("details")
          .filter({ hasText: "Visitor register book" });
        await press(details.locator("summary"));
        const notes = await details.innerText();
        const form = VISITOR_BOOK_VARIANTS[variant];
        for (const expected of [
          form.title,
          form.use,
          PRACTICE_MARK,
          form.page.heading,
          ...form.page.lines,
        ])
          assert.ok(
            notes.toLowerCase().includes(expected.toLowerCase()),
            code + " missing " + expected,
          );
        await press(dialog.getByRole("tab", { name: "Status", exact: true }));
        const open = dialog.locator(".detail-view");
        const separate = await open.isVisible();
        if (separate) await press(open);
        const stage = separate
          ? page.locator("#status-object-view[open]")
          : dialog;
        const canvas = stage.locator("canvas");
        await canvas.waitFor({ timeout: 12000 });
        assert.ok((await canvas.getAttribute("aria-label")).endsWith(code));
        const box = await canvas.boundingBox();
        assert.ok(
          box.width > 100 &&
            box.height > 90 &&
            box.y >= 0 &&
            box.y + box.height <= height + 1,
          JSON.stringify(box),
        );
        const still = await canvas.screenshot({
          path: resolve(results, code + "-" + width + ".png"),
        });
        await page.waitForTimeout(240);
        assert.ok(
          still.equals(await canvas.screenshot()),
          code + " flickered at rest",
        );
        await press(
          stage.getByRole("button", { name: "Zoom in", exact: true }),
        );
        assert.ok(
          !still.equals(await canvas.screenshot()),
          code + " zoom did not change",
        );
        await press(
          stage.getByRole("button", { name: "Reset view", exact: true }),
        );
        if (variant === "security") {
          await stage
            .locator(".viewer-camera select")
            .selectOption("C23F2E225");
          assert.ok(
            (await canvas.getAttribute("aria-label")).endsWith("C23F2E225"),
          );
          await canvas.screenshot({
            path: resolve(results, "C23F2E225-" + width + ".png"),
          });
        }
        await page.keyboard.press("Escape");
        if (separate) await page.keyboard.press("Escape");
        await dialog.waitFor({ state: "hidden" });
        mark(
          code +
            " " +
            variant +
            " form, binding view, zoom and reset at " +
            width +
            " x " +
            height,
        );
      }
    }
  },
  { touch: true },
);
