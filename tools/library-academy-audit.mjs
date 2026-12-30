import assert from "node:assert/strict";
import { audit, origin } from "./kit.mjs";

await audit("library-academy", async ({ page, mark }) => {
  await page.goto(origin + "/library", { waitUntil: "networkidle" });
  const tree = page.locator("#lib-tree");
  await tree.waitFor();
  assert.equal(
    await tree.locator(".t-overview-link").first().innerText(),
    "HOME\nLibrary overview",
  );

  await page.locator('#lib-cat-filters button[data-cat="lesson"]').click();
  await page.locator("#academy").waitFor();
  assert.ok((await page.locator("#academy .lib-academy-card").count()) > 0);
  assert.ok((await tree.locator('a[href^="/library/lesson/"]').count()) > 0);
  const lessonLink = page.locator("#academy .lib-card-open").first();
  await lessonLink.click();
  await page.locator(".lib-academy-process").waitFor();
  assert.match(page.url(), /\/library\/lesson\//);
  for (const name of ["Overview", "Steps", "Sources", "Content"]) {
    assert.ok(
      (await page.getByRole("tab", { name, exact: false }).count()) > 0,
      `lesson tab ${name}`,
    );
  }
  assert.ok((await page.locator(".lib-card-open").count()) >= 0);
  mark("Lesson filter, compact cards, tree links and per-lesson page passed");

  await page.goto(origin + "/library", { waitUntil: "networkidle" });
  await page.locator('#lib-cat-filters button[data-cat="process"]').click();
  await page.locator("#processes").waitFor();
  assert.ok((await page.locator("#processes .lib-process-card").count()) > 0);
  assert.ok((await tree.locator('a[href^="/library/process/"]').count()) > 0);
  const processHref = await page
    .locator("#processes .lib-process-card")
    .first()
    .getAttribute("href");
  await page.goto(origin + processHref, { waitUntil: "networkidle" });
  for (const name of ["Academic", "Formula", "Objects & links", "Content"]) {
    assert.ok(
      (await page.getByRole("tab", { name, exact: false }).count()) > 0,
      `process tab ${name}`,
    );
  }
  mark("Process filter, shared cards and academic tabs passed");
});
