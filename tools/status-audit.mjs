import assert from "node:assert/strict";
import { audit, openPage, origin } from "./kit.mjs";

async function checkTaskBoard(page, snapshot, press, touch = false) {
  const board = page.locator("#task-board");
  const cards = board.locator("[data-task-id]");
  await press(page.locator("#tab-tasks"));
  await cards.first().waitFor();

  const checkCards = async (expected) => {
    const ids = await cards.evaluateAll((nodes) =>
      nodes.map((card) => card.dataset.taskId),
    );
    assert.deepEqual(ids.sort(), expected.map(({ id }) => id).sort());
  };
  await checkCards(snapshot.tasks);
  for (const lane of ["plan", "running", "completed"]) {
    const column = board.locator(`[data-state="${lane}"]`);
    const count = await column.locator("[data-task-id]").count();
    assert.ok(count > 0, lane);
    const laneCount = await column.locator(".column-count").innerText();
    assert.ok(
      laneCount === String(count) || laneCount.endsWith("/" + count),
      `lane count ${laneCount} does not describe ${count} cards`,
    );
  }
  assert.equal(
    await page.locator("#filter-toggle [data-filter-badge]").isVisible(),
    false,
  );

  const task = snapshot.tasks.find(({ status }) => status === "queued");
  const card = board.locator(`[data-task-id="${task.id}"]`);
  const cardHeight = (await card.boundingBox()).height;
  const titleWrap = await card
    .locator(".card-title")
    .evaluate((title) => getComputedStyle(title).whiteSpace);
  if (touch) {
    assert.ok(cardHeight >= 44, `touch card height ${cardHeight} < 44`);
    assert.equal(titleWrap, "normal");
  } else {
    // One line, or two when the title needs them: it is never cut short.
    assert.ok(cardHeight <= 46, `desktop card height ${cardHeight} > 46`);
    assert.equal(titleWrap, "normal");
  }
  await press(card);
  assert.equal(
    await page.locator("#status-detail-title").innerText(),
    task.title,
  );
  assert.equal(
    await page
      .locator("#status-detail")
      .getByText("Order", { exact: true })
      .count(),
    0,
  );
  await page.keyboard.press("Escape");

  await press(page.locator("#filter-toggle"));
  const type = (value) =>
    page.locator(`[data-bind-select="task-type"] [data-value="${value}"]`);
  await press(type("plan"));
  await checkCards(snapshot.milestones.flatMap(({ tasks }) => tasks));
  await press(type("requests"));
  await checkCards(snapshot.tasks.filter(({ kind }) => kind !== "plan"));
  await press(type("archive"));
  await checkCards(snapshot.tasks.filter(({ kind }) => kind === "archive"));
  await press(page.locator("#filter-clear"));
  assert.equal(await page.locator("#task-type").inputValue(), "all");
  assert.equal(await page.locator("#task-filter").inputValue(), "all");
  await checkCards(snapshot.tasks);
}

await audit("status", async ({ page, mark }) => {
  // Chromium can evict the full inventory before Playwright reads the body.
  // Capture the actual response once, before passing it through to the page.
  const feed = Promise.withResolvers();
  await page.route(
    origin + "/api/status",
    async (route) => {
      try {
        const response = await route.fetch();
        feed.resolve(await response.json());
        await route.fulfill({ response });
      } catch (error) {
        feed.reject(error);
        await route.abort();
      }
    },
    { times: 1 },
  );
  await page.goto(origin + "/status");
  const snapshot = await feed.promise;
  assert.equal(snapshot.sourceState, "current", snapshot.errors?.join("\n"));
  assert.ok(snapshot.tasks.length > 0, "Status has current tasks");
  assert.ok(snapshot.checks.length > 0, "Status has current checks");
  for (const tab of [
    "overview",
    "tasks",
    "campuses",
    "processes",
    "teaching",
  ]) {
    await page.locator("#tab-" + tab).click();
    await page.locator("#view-" + tab).waitFor();
  }
  assert.ok(
    (await page.locator("#latest-progress-title").innerText()).length > 0,
  );
  await checkTaskBoard(page, snapshot, (locator) => locator.click());
  const browser = page.context().browser();
  for (const [width, height] of [
    [390, 844],
    [844, 390],
  ]) {
    const { page: phone, errors } = await openPage(browser, {
      touch: true,
      viewport: { width, height },
    });
    try {
      await phone.goto(origin + "/status");
      await checkTaskBoard(phone, snapshot, (locator) => locator.tap(), true);
      assert.deepEqual(errors, []);
    } finally {
      await phone.context().close();
    }
  }
  mark(
    "Task lanes, unique cards, wrapping, details and reset passed on desktop and touch",
  );
  mark(`Status source ${snapshot.revision} and five tabs passed`);
});
