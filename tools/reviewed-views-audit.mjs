import assert from "node:assert/strict";
import { resolve } from "node:path";
import { audit, origin, results } from "./kit.mjs";
import { statusSnapshot } from "../server/status.js";
import { viewerModels } from "../src/status-installations.js";

await audit(
  "reviewed-views",
  async ({ page, report, mark }) => {
    page.setDefaultTimeout(12000);
    await page.emulateMedia({ reducedMotion: "reduce" });
    const local = await statusSnapshot();
    const snapshot = await (
      await page.request.get(origin + "/api/status")
    ).json();
    assert.equal(
      snapshot.inventoryRevision,
      local.inventoryRevision,
      "Restart the server to load the current inventory",
    );
    const sets = [
      ...snapshot.inventory.commons.map((group) => ({ group })),
      ...snapshot.inventory.campuses.flatMap((c) =>
        c.floors.map((group) => ({ group, slug: c.slug })),
      ),
    ].filter(({ group }) => group.objects.some((o) => o.review));
    report.checked = [];
    const sample = "commons-main-gate-equipment-hand-held-metal-detector";
    for (const [width, height] of [
      [1152, 720],
      [390, 844],
      [844, 390],
    ]) {
      await page.setViewportSize({ width, height });
      const press = async (locator) =>
        width === 1152
          ? locator.click({ position: { x: 10, y: 12 } })
          : locator.tap();
      for (const surface of ["library", "status"]) {
        if (surface === "status") await page.goto(origin + "/status#campuses");
        for (const { group, slug } of sets) {
          const objects = group.objects.filter(
            (o) => o.review && (width === 1152 || o.id === sample),
          );
          if (!objects.length) continue;
          if (surface === "status") {
            if (!slug)
              await press(page.locator("[data-common-select]").first());
            else {
              await press(page.locator('[data-campus-select="' + slug + '"]'));
              await press(
                page.locator('[data-campus-floor="' + group.code + '"]'),
              );
            }
          }
          for (const obj of objects) {
            const model = viewerModels(obj, slug ? group : null)[0];
            assert.ok(model, obj.id);
            const library = surface === "library";
            if (library)
              await page.goto(origin + "/library/object/" + obj.id, {
                waitUntil: "domcontentloaded",
              });
            else await press(page.locator('[data-object-id="' + obj.id + '"]'));
            const host = page.locator(
              library ? ".lib-viewer-box" : "#status-detail[open]",
            );
            const canvas = host.locator("canvas").first();
            await canvas.waitFor();
            assert.ok(
              (await canvas.getAttribute("aria-label")).includes(obj.title),
              obj.id,
            );
            if (model.reference)
              await host.getByText("REFERENCE ONLY", { exact: true }).waitFor();
            const img = await canvas.screenshot();
            const pixels = await page.evaluate(async (data) => {
              const image = new Image();
              image.src = "data:image/png;base64," + data;
              await image.decode();
              const ctx = document.createElement("canvas").getContext("2d");
              ctx.drawImage(image, 0, 0, 300, 150);
              const rgba = ctx.getImageData(45, 36, 210, 78).data;
              let count = 0;
              for (let i = 0; i < rgba.length; i += 4)
                if (rgba[i] < 150 || rgba[i + 1] < 160 || rgba[i + 2] < 150)
                  count++;
              return count;
            }, img.toString("base64"));
            assert.ok(pixels > 12, obj.id + " empty centre");
            if (obj.id === sample)
              await page.screenshot({
                path: resolve(
                  results,
                  "review-" + surface + "-" + width + ".png",
                ),
              });
            if (library)
              await press(
                page
                  .locator("summary.lib-ov-fold-head")
                  .filter({ hasText: /^Notes$/i }),
              );
            else
              await press(
                host.getByRole("tab", { name: "Notes", exact: true }),
              );
            const source = page
              .getByRole("link", {
                name: obj.review.reference.name,
                exact: true,
              })
              .first();
            await source.waitFor();
            assert.equal(
              await source.getAttribute("href"),
              obj.review.reference.url,
            );
            if (!library) await page.keyboard.press("Escape");
            report.checked.push({ id: obj.id, surface, width, pixels });
          }
          mark(
            surface +
              " " +
              group.id +
              " " +
              width +
              " checked " +
              objects.length,
          );
        }
      }
    }
  },
  { touch: true },
);
