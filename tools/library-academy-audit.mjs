import assert from "node:assert/strict";
import { audit, origin } from "./kit.mjs";

await audit("library-academy", async ({ page, mark }) => {
  await page.goto(origin + "/library", { waitUntil: "networkidle" });
  const tree = page.locator("#lib-tree");
  await tree.waitFor();
  const processBranch = tree
    .locator(".t-group")
    .filter({ hasText: "Process flows" });
  const curriculumBranch = tree
    .locator(".t-group")
    .filter({ hasText: "Teaching" });
  assert.ok(await processBranch.count());
  assert.ok(await curriculumBranch.count());
  assert.ok(
    await curriculumBranch.locator('a[href="/library#curriculum"]').count(),
  );
  assert.ok(
    (await curriculumBranch.locator('a[href^="/library/lesson/"]').count()) > 0,
  );
  assert.ok(
    (await curriculumBranch.locator('a[href^="/library/formula/"]').count()) >
      0,
  );
  assert.ok(
    (await curriculumBranch.locator('a[href*="#chapter-"]').count()) > 0,
  );
  assert.ok(
    (await processBranch.locator('a[href^="/library/process/"]').count()) > 0,
  );
  const search = page.locator("#lib-search");
  await search.fill("P1");
  await page.locator("#lib-search-results a").first().waitFor();
  assert.match(
    await page.locator("#lib-search-results a").first().innerText(),
    /P1\s·/,
  );
  await search.fill("L1");
  await page.waitForTimeout(260);
  await page.locator("#lib-search-results a").first().waitFor();
  assert.match(
    await page.locator("#lib-search-results a").first().innerText(),
    /L1\s·/,
  );
  await search.fill("");

  await page.locator('#lib-cat-filters button[data-cat="teaching"]').click();
  await page.locator("#academy").waitFor();
  await page.locator("#academy > summary").click();
  assert.ok((await page.locator("#academy .lib-academy-card").count()) > 0);
  assert.ok((await tree.locator('a[href^="/library/lesson/"]').count()) > 0);
  const firstLessonGroup = page.locator("#academy details").first();
  await firstLessonGroup.locator("summary").click();
  const lessonLink = firstLessonGroup.locator(".lib-academy-card").first();
  await lessonLink.click();
  await page.locator("#lib-main .lib-ov-split").waitFor();
  assert.match(page.url(), /\/library\/lesson\//);
  for (const name of ["Overview", "Content"]) {
    assert.ok(
      (await page.getByRole("tab", { name, exact: false }).count()) > 0,
      `lesson tab ${name}`,
    );
  }
  await page.getByRole("tab", { name: "Content", exact: true }).click();
  assert.ok((await page.getByText("Steps", { exact: true }).count()) > 0);
  assert.ok((await page.getByText("Checks", { exact: true }).count()) > 0);
  if (!(await page.getByText("Formula references", { exact: true }).count())) {
    await page.goto(origin + "/library/lesson/pattern-cad-marker", {
      waitUntil: "networkidle",
    });
    await page.getByRole("tab", { name: "Content", exact: true }).click();
  }
  assert.ok(
    (await page.getByText("Formula references", { exact: true }).count()) > 0,
  );
  assert.ok((await page.getByText("Sources", { exact: true }).count()) > 0);
  assert.ok((await page.locator("#lib-main .lib-mat-wrap").count()) >= 1);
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
  for (const name of ["Overview", "Content"]) {
    assert.ok(
      (await page.getByRole("tab", { name, exact: false }).count()) > 0,
      `process tab ${name}`,
    );
  }
  mark("Process filter, shared cards and academic tabs passed");
});
