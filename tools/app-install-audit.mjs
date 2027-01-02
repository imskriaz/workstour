// The site as an installed app: it can be installed, whatever was loaded comes
// back without a connection, on the very first visit and without a message, and
// nothing read is left for the next person to log in.
import assert from "node:assert/strict";
import { resolve } from "node:path";
import { audit, origin, results, signIn } from "./kit.mjs";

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
  // Until the frames are in and nothing was added for a while.
  async function allKept() {
    let before = "";
    for (let i = 0; i < 40; i++) {
      const now = await kept(),
        text = JSON.stringify(now);
      if (
        now["works-tour-pages"] === 4 &&
        now["works-tour-read"] &&
        text === before
      )
        return;
      before = text;
      await page.waitForTimeout(1500);
    }
    throw Error("Not everything was kept: " + before);
  }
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
  // All of it is kept in the background on this one visit.
  await allKept();
  report.kept = await kept();
  await context.setOffline(true);
  await page.reload();
  await title.filter({ hasText: TITLE }).waitFor();
  await page.locator(".lib-viewer-box canvas[data-drawn]").waitFor();
  mark("An object page opened once opens again, in 3D, without a connection.");
  for (const path of ["/", "/library", "/feed", "/status"]) {
    await page.goto(origin + path);
    await page.locator("header, .lib-header").first().waitFor();
    await page.waitForTimeout(1200);
    assert.equal(
      await page
        .getByText(
          /no connection|you are offline|failed to fetch|could not be/i,
        )
        .filter({ visible: true })
        .count(),
      0,
      path + " says nothing about the connection",
    );
    await page.screenshot({
      path: resolve(results, `app-offline${path.replace("/", "-")}.png`),
    });
  }
  mark("Every other page opens its own frame, with no screen or message.");
  await context.setOffline(false);

  // The park: walked into once, it is there again without a connection.
  await signIn(page);
  await allKept();
  report.park = await kept();
  await context.setOffline(true);
  await page.goto(origin + "/?campus=park#enter");
  await page.waitForFunction(
    () => document.querySelector("#world canvas")?.dataset.telemetry,
    null,
    { timeout: 60000 },
  );
  await page.waitForTimeout(3000);
  assert.equal(
    await page.getByText(/no connection|you are offline/i).count(),
    0,
  );
  await page.screenshot({ path: resolve(results, "app-offline-park.png") });
  mark("The park opened again without a connection.");
  await context.setOffline(false);

  await page.goto(origin + "/library");
  await allKept();
  await page.evaluate(() => fetch("/api/logout", { method: "POST" }));
  assert.equal((await kept())["works-tour-read"], undefined);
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
