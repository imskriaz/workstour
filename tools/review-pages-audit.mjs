import assert from "node:assert/strict";
import { audit, origin } from "./kit.mjs";
import { installations } from "../src/status-installations.js";
await audit("review-pages", async ({ page, mark, report }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  page.setDefaultTimeout(16000);
  const s = await (await page.request.get(origin + "/api/status")).json();
  report.subjects = {};
  for (const f of [
    ...s.inventory.commons,
    ...s.inventory.campuses.flatMap((c) => c.floors),
  ]) {
    for (const o of f.objects) {
      if (
        !o.review ||
        !/^(commons-main-gate-|C23F3-(chemistry-lab|block-gate-and-security)-)/.test(
          o.id,
        )
      )
        continue;
      const models = f.code ? installations(o, f) : [];
      await page.goto(origin + "/library/object/" + o.id);
      await page.locator(".lib-hero h1").waitFor();
      assert.equal(await page.locator(".lib-hero h1").innerText(), o.title);
      const view = page.locator(".lib-viewer-box");
      if (models.length) {
        const canvas = view.locator("canvas");
        await canvas.waitFor();
        assert.ok(
          (await canvas.getAttribute("aria-label")).endsWith(models[0].code),
          o.id,
        );
        if (models.length > 1)
          assert.deepEqual(
            await view.locator("select option").allTextContents(),
            models.map((m) => m.code),
          );
      } else await view.getByText(/pending a measured installation/).waitFor();
      report.subjects[o.id] = models.map((m) => m.code);
      mark(o.id + " " + (models.length || "pending"));
    }
  }
  assert.ok(Object.keys(report.subjects).length >= 31);
});
