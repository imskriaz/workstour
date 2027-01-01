// The site as an installed app: it can be installed, opened pages come back
// without a connection, and nothing read is left for the next person to log in.
import assert from "node:assert/strict";
import { audit, origin } from "./kit.mjs";

const OBJECT = "/library/object/C5F3-yarn-dyeing-machine-dye-liquor-pump",
  TITLE = /Dye liquor pump/i;

await audit("app-install", async ({ page, mark, report }) => {
  page.setDefaultTimeout(25000);
  const context = page.context(),
    title = page.locator("#lib-main h1").first(),
    kept = () =>
      page.evaluate(async () =>
        Object.fromEntries(
          await Promise.all(
            (await caches.keys()).map(async (name) => [
              name.replace(/-[0-9a-f]{12}$/, ""),
              (await (await caches.open(name)).keys()).length,
            ]),
          ),
        ),
      );
  await page.goto(origin + OBJECT);
  await title.filter({ hasText: TITLE }).waitFor();
  const cdp = await context.newCDPSession(page),
    { installabilityErrors } = await cdp.send("Page.getInstallabilityErrors"),
    { errors, url } = await cdp.send("Page.getAppManifest");
  assert.ok(url.endsWith("/site.webmanifest"));
  assert.deepEqual(errors, []);
  assert.deepEqual(
    // A private window is how the audit browser runs, and not a fault.
    installabilityErrors.filter(({ errorId }) => errorId !== "in-incognito"),
    [],
  );
  mark("The browser accepts the app for installing.");

  await page.evaluate(() => navigator.serviceWorker.ready);
  // The first visit is made before the copy exists: the second one is kept.
  await page.reload();
  await title.filter({ hasText: TITLE }).waitFor();
  await page.waitForFunction(async () => {
    const names = await caches.keys();
    return names.some((name) => name.endsWith("-read"));
  });
  await page.waitForTimeout(500);
  report.kept = await kept();
  await context.setOffline(true);
  await page.reload();
  await title.filter({ hasText: TITLE }).waitFor();
  mark("An opened object page opens again without a connection.");
  await page.goto(origin + "/feed?fresh=1").catch(() => {});
  await page.getByRole("heading", { name: "No connection" }).waitFor();
  mark("A page never opened says there is no connection.");
  await context.setOffline(false);

  await page.goto(origin + "/library");
  await page.evaluate(() => fetch("/api/logout", { method: "POST" }));
  await page.waitForFunction(
    async () => !(await caches.keys()).some((name) => name.endsWith("-read")),
  );
  mark("Logging out removes everything that was read.");
  await page.evaluate(() =>
    dispatchEvent(
      Object.assign(new Event("beforeinstallprompt", { cancelable: true }), {
        prompt() {},
        userChoice: Promise.resolve({ outcome: "accepted" }),
      }),
    ),
  );
  assert.equal(await page.locator("[data-install-app]").count(), 1);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator(".lib-nav-menu-btn").click();
  const entry = page.locator("[data-install-app]");
  assert.ok((await entry.boundingBox()).height >= 44);
  await entry.click({ position: { x: 20, y: 12 } });
  await entry.waitFor({ state: "detached" });
  mark("The menu offers the app once and lets go when it is installed.");
});
