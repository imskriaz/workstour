import { strict as assert } from "node:assert";
import { join } from "node:path";
import { openBrowser, openPage, origin, results } from "./kit.mjs";

// An Admin Deck session and a public account can coexist in the same browser.
const browser = await openBrowser();
try {
  for (const [width, height] of [
    [1152, 720],
    [390, 844],
    [844, 390],
  ]) {
    const touch = width !== 1152;
    const { page, errors } = await openPage(browser, {
      touch,
      viewport: { width, height },
    });
    const activate = (locator) => (touch ? locator.tap() : locator.click());
    let account = { signedIn: false, role: "admin", isAdmin: true };
    let requests = 0;
    let status = 200;
    let items = [];
    await page.route("**/api/me/access", (r) => r.fulfill({ json: account }));
    await page.route("**/api/admin/notifications", (r) => {
      requests++;
      return r.fulfill({
        status,
        json: { total: items.length, openFeedback: items.length, items },
      });
    });
    const bell = page.locator(".wt-admin-bell");
    const pop = page.locator(".wt-admin-pop");
    const checkBounds = async (locator) => {
      const box = await locator.boundingBox();
      assert.ok(
        box &&
          box.x >= 0 &&
          box.x + box.width <= width + 1 &&
          box.y >= 0 &&
          box.y + box.height <= height + 1,
        JSON.stringify(box),
      );
    };
    const capture = async (name) =>
      page.screenshot({ path: join(results, `header-${name}-${width}.png`) });
    await page.goto(origin + "/library");
    await page.locator("#lib-account-link").waitFor();
    await page.waitForLoadState("networkidle");
    assert.equal(await bell.count(), 0);
    account = {
      signedIn: true,
      username: "Demo",
      role: "visitor",
      isAdmin: true,
    };
    for (const route of ["/feed", "/library"]) {
      await page.goto(origin + route);
      const avatar = page.locator(".lib-avatar-btn");
      await activate(avatar);
      const menu = page.locator(".lib-avatar-menu");
      await menu.waitFor();
      const labels = await menu
        .locator('[role="menuitem"]:visible')
        .allTextContents();
      assert.ok(labels.some((s) => s.includes("Profile")));
      assert.ok(labels.some((s) => s.includes("Messages")));
      assert.ok(labels.some((s) => s.includes("Log out")));
      assert.equal(
        labels.length,
        await menu.locator('[role="menuitem"]:not([hidden])').count(),
      );
      await checkBounds(menu);
      await capture("avatar-" + route.slice(1));
      await page.keyboard.press("Escape");
      assert.equal(await menu.isVisible(), false);
      assert.equal(await bell.count(), 0);
    }
    assert.equal(requests, 0);
    account = { ...account, role: "admin" };
    await page.goto(origin + "/");
    await page.locator("#landing-nav").waitFor({ state: "attached" });
    assert.equal(await bell.count(), 0);
    await capture("home");
    await page.goto(origin + "/library");
    await activate(bell);
    await pop.getByText("No notifications").waitFor();
    await checkBounds(pop);
    assert.ok((await pop.boundingBox()).height <= 50);
    await capture("empty");
    items = [
      {
        kind: "feedback",
        title: "Review floor notes",
        snippet: "Check the process link",
        href: "/admin#feedback",
      },
    ];
    await activate(pop.getByRole("button", { name: "Refresh notifications" }));
    await pop.getByText(items[0].title).waitFor();
    await checkBounds(pop);
    await capture("pending");
    await page.keyboard.press("Escape");
    assert.equal(await pop.isVisible(), false);
    status = 403;
    await activate(bell);
    await bell.waitFor({ state: "detached" });
    assert.equal(await pop.count(), 0);
    assert.deepEqual(errors, []);
    console.log(
      width,
      "guest, visitor, admin, avatar menus, empty, pending and revoked access passed",
    );
    await page.close();
  }
} finally {
  await browser.close();
}
