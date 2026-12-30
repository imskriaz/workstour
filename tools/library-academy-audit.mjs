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
  const processBranch = tree
    .locator("details.t-records")
    .filter({ hasText: "Process flows" });
  const curriculumBranch = tree
    .locator("details.t-records")
    .filter({ hasText: "Curriculum" });
  await assertDirectOverviewFirst(processBranch);
  await assertDirectOverviewFirst(curriculumBranch);
  assert.ok(
    (await curriculumBranch.locator('a[href^="/library/lesson/"]').count()) > 0,
  );
  assert.ok(
    (await curriculumBranch.locator('a[href^="/library/process/"]').count()) >
      0,
  );
  const search = page.locator("#lib-search");
  await search.fill("P1");
  await page.locator("#lib-search-results a").first().waitFor();
  assert.match(
    await page.locator("#lib-search-results a").first().innerText(),
    /^P1\s·/,
  );
  await search.fill("L1");
  await page.waitForTimeout(260);
  await page.locator("#lib-search-results a").first().waitFor();
  assert.match(
    await page.locator("#lib-search-results a").first().innerText(),
    /^L1\s·/,
  );
  await search.fill("");

  await page.locator('#lib-cat-filters button[data-cat="lesson"]').click();
  await page.locator("#academy").waitFor();
  assert.ok((await page.locator("#academy .lib-academy-card").count()) > 0);
  assert.ok((await tree.locator('a[href^="/library/lesson/"]').count()) > 0);
  const lessonLink = page.locator("#academy .lib-academy-card").first();
  await lessonLink.click();
  await page.locator(".lib-academy-process").waitFor();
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
  assert.ok(
    (await page.getByText("Formula references", { exact: true }).count()) > 0,
  );
  assert.ok((await page.getByText("Sources", { exact: true }).count()) > 0);
  assert.ok((await page.locator(".lib-academy-card").count()) >= 1);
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

async function assertDirectOverviewFirst(branch) {
  const direct = branch.locator(":scope > .t-kids > *");
  if (!(await branch.count())) return;
  assert.equal(
    await direct.first().getAttribute("class"),
    "t-leaf t-process-link t-overview-link",
  );
}
