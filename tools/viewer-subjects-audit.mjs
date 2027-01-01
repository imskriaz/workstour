import assert from "node:assert/strict";
import { resolve } from "node:path";
import { audit, origin, results } from "./kit.mjs";
await audit(
  "viewer-subjects",
  async ({ page, mark }) => {
    page.setDefaultTimeout(45000);
    await page.emulateMedia({ reducedMotion: "reduce" });
    const { inventory } = await (
      await page.request.get(origin + "/api/status")
    ).json();
    for (const [id, label] of [
      ["C1F5-bale-laydown-role-bale-helper", "Bale helper"],
      ["C5F21-quality-lab-machine-ph-meter", "Orion Versa Star"],
      ["C5F13-lab-dip-machine-spectrophotometer", "Datacolor Spectro 1050"],
    ]) {
      const code = id.split("-")[0];
      const campus = inventory.campuses.find((c) =>
        c.floors.some((f) => f.code === code),
      );
      const crew = id.includes("-role-");
      for (const surface of ["library", "status"]) {
        await page.setViewportSize({ width: 1152, height: 720 });
        if (surface === "library")
          await page.goto(origin + "/library/object/" + id);
        else {
          await page.goto(origin + "/status#campuses");
          await page
            .locator('[data-campus-select="' + campus.slug + '"]')
            .click();
          const building = campus.floors.find((f) => f.code === code).building;
          await page
            .locator('[data-building-select="' + building + '"]')
            .click();
          await page.locator('[data-campus-floor="' + code + '"]').click();
          await page.locator('[data-object-id="' + id + '"]').click();
        }
        const host = page.locator(
          surface === "library" ? ".lib-viewer-box" : "#status-detail[open]",
        );
        const canvas = host.locator(
          crew ? 'canvas[data-figure="ready"]' : "canvas",
        );
        await canvas.waitFor();
        assert.ok((await canvas.getAttribute("aria-label")).includes(label));
        if (crew) {
          const picker = host.getByRole("combobox");
          assert.equal(await picker.locator("option").count(), 3);
          await picker.selectOption({ index: 2 });
          await canvas.waitFor();
          assert.match(await canvas.getAttribute("aria-label"), /3\/3/);
        } else
          await host.getByText("REFERENCE ONLY", { exact: true }).waitFor();
        for (const [width, height] of [
          [1152, 720],
          [390, 844],
          [844, 390],
        ]) {
          await page.setViewportSize({ width, height });
          await page.evaluate(
            () =>
              new Promise((r) =>
                requestAnimationFrame(() => requestAnimationFrame(() => r())),
              ),
          );
          const image = await canvas.screenshot({
            path: resolve(results, surface + "-" + code + "-" + width + ".png"),
          });
          const dark = await page.evaluate(async (data) => {
            const img = new Image();
            img.src = "data:image/png;base64," + data;
            await img.decode();
            const c = document.createElement("canvas");
            c.width = c.height = 100;
            const ctx = c.getContext("2d");
            ctx.drawImage(img, 0, 0, 100, 100);
            const pixels = ctx.getImageData(20, 20, 60, 60).data;
            let count = 0;
            for (let i = 0; i < pixels.length; i += 4)
              if (pixels[i] < 140 && pixels[i + 1] < 155) count++;
            return count;
          }, image.toString("base64"));
          assert.ok(
            dark > 25,
            surface + " " + label + " " + width + " empty centre " + dark,
          );
        }
        mark(surface + " " + label + " rendered at three sizes");
      }
    }
  },
  { touch: true },
);
