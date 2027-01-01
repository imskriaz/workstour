import assert from "node:assert/strict";
import { join } from "node:path";
import {
  openBrowser,
  openPage,
  origin,
  results,
  checkReleaseFooter,
} from "./kit.mjs";
import { engineeringGuide } from "../core/engineering-guides.js";

const pump = "C5F3-yarn-dyeing-machine-dye-liquor-pump";
const guide = engineeringGuide({
  category: "machine",
  title: "Dye liquor pump",
});
const browser = await openBrowser();
try {
  for (const [width, height] of [
    [1152, 720],
    [390, 844],
    [844, 390],
  ]) {
    const touch = width < 1152;
    const { page, errors } = await openPage(browser, {
      viewport: { width, height },
      touch,
    });
    page.setDefaultTimeout(30000);
    const select = (target) =>
      touch
        ? target.tap()
        : target.click({ position: { x: Math.min(55, width / 8), y: 10 } });
    const capture = async (name) => {
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
        name,
      );
      await page.screenshot({
        path: join(results, `writing-${name}-${width}.png`),
      });
    };
    await page.goto(origin + "/library/object/" + pump + "#content");
    const article = page.locator(".lib-mat-article").first();
    await article.getByText(guide.principle, { exact: true }).waitFor();
    for (const key of ["control", "example", "handoff"])
      assert.ok((await article.innerText()).includes(guide[key]));
    await capture("pump");
    const sources = page.locator("details.lib-dossier-card");
    await select(sources.locator("summary"));
    for (const src of guide.sources) {
      await sources.getByText(src.supports, { exact: true }).waitFor();
      assert.equal(
        await sources
          .getByText(src.title, { exact: true })
          .getAttribute("href"),
        src.url,
      );
    }
    await sources.scrollIntoViewIfNeeded();
    await capture("references");
    const floorLink = article.locator('a[href="/library/floor/C5F3"]');
    await select(floorLink);
    await page.waitForURL("**/library/floor/C5F3");
    await page.locator("#lib-tab-content").click();
    await page.waitForURL("**/library/floor/C5F3#content");
    await page.reload();
    const back = article.locator(`a[href="/library/object/${pump}"]`);
    await back.waitFor();
    await back.scrollIntoViewIfNeeded();
    await capture("floor");
    await select(back);
    await page.waitForURL("**/library/object/" + pump);
    await page.goto(origin + "/status#campuses");
    await page.locator('[data-campus-select="woven-fabric-mill"]').click();
    await page.locator('[data-building-select^="D03"]').click();
    await select(page.locator(`[data-object-id="${pump}"]`));
    const panel = page.locator("#status-detail");
    await panel.getByRole("tab", { name: "Notes" }).click();
    const toggle = panel.getByText("Engineering guide", { exact: true });
    if (touch) await toggle.tap();
    else await toggle.press("Enter");
    await panel.getByText(guide.principle, { exact: true }).waitFor();
    await capture("status");
    await panel.getByText("Sources and scope", { exact: true }).click();
    for (const source of guide.sources)
      await panel.getByText(source.supports, { exact: true }).waitFor();
    await checkReleaseFooter(page);
    assert.deepEqual(errors, []);
    console.log(
      `${width} × ${height} · pump, citations, reciprocal floor links and Status passed`,
    );
    await page.close();
  }
} finally {
  await browser.close();
}
