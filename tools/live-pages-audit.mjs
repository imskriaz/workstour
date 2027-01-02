// Open pages follow the server by themselves, in a real browser: a changed
// Library list and a changed article appear without a reload, nothing moves
// while the reader is typing, and a new version of a page is taken silently, only
// while nobody is looking at it.
import assert from "node:assert/strict";
import { audit, origin } from "./kit.mjs";

await audit("live-pages", async ({ page: first, mark }) => {
  // The service worker fetches past the answers changed below.
  const page = await first.context().browser().newPage({
    viewport: first.viewportSize(),
    serviceWorkers: "block",
  });
  await page.clock.install();
  const turn = (seconds) => page.clock.runFor(seconds * 1000);
  // What the server would answer after someone changed the record.
  let title = null,
    version = null;
  await page.route("**/api/library/index", async (route) => {
    if (!title) return route.continue();
    const answer = await route.fetch({
        headers: { ...route.request().headers(), "if-none-match": "" },
      }),
      index = await answer.json(),
      [cluster] = index.sectorClusters;
    cluster.title = title;
    await route.fulfill({ json: index, headers: { etag: `"${title}"` } });
  });
  for (const path of ["/library", "/status", "/people"])
    await page.route(origin + path, async (route) => {
      if (route.request().method() !== "HEAD" || !version)
        return route.continue();
      await route.fulfill({ status: 200, headers: { etag: version } });
    });

  await page.goto(origin + "/library");
  const tree = page.locator("#lib-tree"),
    search = page.getByPlaceholder("Search Library");
  await tree.locator("a").first().waitFor();
  await turn(20);
  title = "Textile, live";
  await search.focus();
  await turn(40);
  assert.equal(
    await tree.getByText(title).count(),
    0,
    "nothing moves while the reader is typing",
  );
  await search.evaluate((input) => input.blur());
  await turn(20);
  await tree.getByText(title).first().waitFor();
  mark("A changed Library list appeared by itself, once typing had ended.");

  for (const path of ["/library", "/status", "/people"]) {
    version = null;
    await page.goto(origin + path);
    await page.locator("h1, h2").first().waitFor({ state: "attached" });
    // The page learns which version it is first.
    await turn(65);
    await page.waitForTimeout(600);
    const loads = [];
    page.on("load", () => loads.push(path));
    version = '"next"';
    await turn(130);
    await page.waitForTimeout(600);
    assert.deepEqual(loads, [], path + " stays as it is while it is read");
    // The reader turns to another window: now it may change.
    const loaded = page.waitForEvent("load");
    await page.evaluate(() => {
      Object.defineProperty(document, "hidden", { get: () => true });
      document.dispatchEvent(new Event("visibilitychange"));
    });
    await loaded;
    page.removeAllListeners("load");
    assert.equal(await page.getByText(/new version/i).count(), 0);
  }
  mark(
    "A new version was taken on three pages while nobody looked, without a word.",
  );
});
