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
  await processBranch.first().waitFor();
  await curriculumBranch.first().waitFor();
  assert.ok(
    await curriculumBranch.locator('a[href="/library/modules"]').count(),
  );
  assert.ok(
    (await curriculumBranch.locator('a[href^="/library/lesson/"]').count()) > 0,
  );
  assert.equal(
    await curriculumBranch.locator('a[href^="/library/formula/"]').count(),
    0,
  );
  assert.ok(
    (await curriculumBranch.locator('a[href*="#chapter-"]').count()) > 0,
  );
  assert.ok(
    (await processBranch.locator('a[href^="/library/process/"]').count()) > 0,
  );
  const search = page.locator("#lib-search");
  const firstResultTitle = page.locator("#lib-search-results a").first();
  for (const code of ["P1", "L1"]) {
    await search.fill(code);
    await firstResultTitle
      .locator(".lib-search-title")
      .filter({ hasText: new RegExp(`^${code}\\s·`) })
      .waitFor();
  }
  await search.fill("");

  await page.locator("#lib-cat-filters").selectOption("teaching");
  await page.locator("#curriculum .lib-curriculum-card").first().waitFor();
  await page.goto(origin + "/library/lessons", { waitUntil: "networkidle" });
  const lessonTitle = "Pattern engineering, grading and marker efficiency";
  const lessonPath = "/library/lesson/pattern-cad-marker";
  const lessonCards = page.locator("#lib-main .lib-product-row");
  const lessonLink = lessonCards.filter({ hasText: lessonTitle });
  await lessonCards.first().waitFor();
  await page.getByPlaceholder("Filter lessons…").fill(lessonTitle);
  await lessonLink.waitFor();
  assert.equal(await lessonCards.count(), 1);
  assert.equal(await lessonLink.locator("a").getAttribute("href"), lessonPath);
  await lessonLink.click();
  await page.waitForURL(origin + lessonPath);
  const main = page.locator("#lib-main");
  await main.getByRole("heading", { level: 1, name: lessonTitle }).waitFor();
  await main.getByRole("tab", { name: "Overview", exact: true }).waitFor();
  await page.getByRole("tab", { name: "Content", exact: true }).click();
  const content = main.locator(".lib-mat-wrap");
  for (const name of ["Steps", "Checks", "Formulas", "Sources & references"]) {
    await content.getByRole("heading", { name, exact: true }).waitFor();
  }
  await content.getByText(/Set marker width, piece ratio, grain/).waitFor();
  await content.getByText(/marker revision and utilization/).waitFor();
  await content
    .getByText("pattern-piece area / marker area × 100", { exact: true })
    .waitFor();
  const sources = content.locator('a[href^="https://"]');
  assert.deepEqual(
    await sources.evaluateAll((links) =>
      links.map((link) => new URL(link.href).hostname).sort(),
    ),
    ["bteb.gov.bd", "textilescommittee.gov.in", "www.bgmea.com.bd"],
  );
  mark(
    "Teaching catalogue, lesson search, steps, checks, formula and citations passed",
  );

  const formulaPath = "/library/formula/marker-efficiency";
  await main.locator(`a[href="${formulaPath}"]`).click();
  await page.waitForURL(origin + formulaPath);
  await main
    .getByRole("heading", { level: 1, name: "Marker efficiency" })
    .waitFor();
  // Textile School was a source of wording only: nothing links to it.
  assert.equal(await main.locator('a[href*="textileschool"]').count(), 0);
  const markerArea = main.getByRole("spinbutton", { name: /^Marker/ });
  await main.getByRole("spinbutton", { name: /^Pattern/ }).fill("10");
  await markerArea.fill("20");
  const calculatorResult = main.locator(".lib-calc-out");
  assert.equal(await calculatorResult.innerText(), "50 %");
  await markerArea.fill("0");
  assert.equal(await calculatorResult.innerText(), "—");
  mark("Lesson formula link and calculator values passed");

  await page.goBack({ waitUntil: "networkidle" });
  await main.getByRole("tab", { name: "Content", exact: true }).click();
  // The box beside the lesson lists the routes it belongs to.
  const related = page.locator("#lib-infobox");
  const lessonProcesses = related.locator('a[href^="/library/process/"]');
  await lessonProcesses.first().waitFor();
  const processPaths = await lessonProcesses.evaluateAll((links) =>
    links.map((link) => link.getAttribute("href")),
  );
  assert.deepEqual(processPaths, [
    "/library/process/P0958",
    "/library/process/P0959",
    "/library/process/P0960",
  ]);
  for (const processPath of processPaths) {
    const routeLink = related.locator(`a[href="${processPath}"]`);
    const routeTitle = (await routeLink.innerText()).replace(/^P\d+ · /, "");
    await routeLink.click();
    await page.waitForURL(origin + processPath);
    await main.getByRole("heading", { level: 1, name: routeTitle }).waitFor();
    // The overview links back to the lesson; the content holds the work.
    await main.locator(`a[href="${lessonPath}"]`).first().waitFor();
    await main.getByRole("tab", { name: "Content", exact: true }).click();
    await content.getByRole("heading", { name: "Working sequence" }).waitFor();
    await page.goBack({ waitUntil: "networkidle" });
    await main.getByRole("tab", { name: "Content", exact: true }).click();
  }
  mark(
    "All three lesson process links and their reciprocal lesson links passed",
  );

  await page.goto(origin + "/library", { waitUntil: "networkidle" });
  await page.locator("#lib-cat-filters").selectOption("process");
  const processCard = page.locator("#process-tree .lib-process-card").first();
  await processCard.waitFor();
  const processHref = await processCard.getAttribute("href");
  await processCard.click();
  await page.waitForURL(origin + processHref);
  for (const name of ["Overview", "Content"]) {
    await main.getByRole("tab", { name, exact: true }).waitFor();
  }
  mark("Process category, compact rows and academic tabs passed");
});
