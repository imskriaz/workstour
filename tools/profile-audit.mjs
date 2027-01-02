// A visitor's profile and the administrator's Activity section, in a real
// browser. A visitor makes an account and goes in
// through a floor's door; their profile lists it; after
// signing out and in again it is still there; a demonstration account shows
// its own visit alone; and the administrator finds it all, narrows it, reads
// the next page and takes it away as a file. Add --finger to do it by touch.
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  audit,
  enterFloor,
  openPage,
  origin,
  results,
  PERSON,
  signIn,
  telemetry,
  waitFor,
} from "./kit.mjs";
import { siteOf } from "../shared/site.js";

const touch = process.argv.includes("--finger"),
  name = touch ? "profile-touch" : "profile",
  floor = siteOf("park").floors[0],
  username = "rafi" + randomBytes(2).toString("hex"),
  password = randomBytes(8).toString("hex");

await audit(
  name,
  async ({ page, mark }) => {
    const press = (where) => {
        const item = typeof where === "string" ? page.locator(where) : where;
        return touch ? item.tap() : item.click();
      },
      dialog = page.locator("#profile-dialog"),
      shot = (file, on = page) =>
        on.screenshot({ path: resolve(results, `${name}-${file}.png`) }),
      // Opened from the visitor's own ID card.
      openProfile = async () => {
        await press("#id-card");
        if (touch) await press("#menu-profile");
        else {
          // By keyboard: the menu starts on its first item.
          assert.equal(
            await page.evaluate(() => document.activeElement.id),
            "menu-profile",
          );
          await page.keyboard.press("Enter");
        }
        await dialog.waitFor({ state: "visible" });
        await page.waitForFunction(
          () => document.querySelector("#profile-log").children.length > 0,
        );
      },
      fits = async (box = dialog) => {
        const { x, y, width, height } = await box.boundingBox(),
          view = page.viewportSize();
        assert.ok(
          x >= 0 &&
            y >= 0 &&
            x + width <= view.width &&
            y + height <= view.height,
          "the profile stays on the screen",
        );
        assert.ok(
          await box.evaluate((node) => node.scrollWidth <= node.clientWidth),
          "nothing in the profile is cut off at the side",
        );
      };

    // An account of their own.
    await page.goto(origin);
    const made = await page.evaluate(
      async (account) =>
        (
          await fetch("/api/register", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(account),
          })
        ).status,
      { username, password, ...PERSON },
    );
    assert.equal(made, 200);
    await signIn(page, username, password, { touch });
    await waitFor(page, (t) => t.avatarReady);

    // Before any floor: the profile says what will be listed, and where they
    // are now is already in the log.
    await openProfile();
    assert.equal(await page.locator("#profile-title").innerText(), username);
    assert.equal(
      await page.locator("#profile-contact").innerText(),
      "Amina Khatun · amina@example.com · +8801712345678",
    );
    assert.match(
      await page.locator("#profile-about").innerText(),
      /^Visitor · every floor free until \d+ \w+, \d\d:\d\d · member since \d+ \w+ \d{4}$/,
    );
    assert.equal(await page.locator("#profile-unseen").isVisible(), true);
    assert.equal(await page.locator("#profile-shared").isVisible(), false);
    assert.match(
      await page.locator("#profile-log").innerText(),
      /Arrived at[\s\S]*Signed in[\s\S]*Made an account/,
    );
    await fits();
    await shot("new");
    await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "hidden" });
    mark(
      "A new visitor opened their profile from the ID card: it named them, had no floors yet, and the log showed the account, the sign-in and the arrival.",
    );

    // In through a floor's door and out again by the atlas, as any visitor.
    await enterFloor(page, floor, { touch });
    await page.waitForTimeout(3000);
    await openProfile();
    const seen = page.locator("#profile-seen");
    assert.match(await seen.innerText(), new RegExp(floor.name));
    assert.match(
      await page.locator("#profile-tiles").innerText(),
      /^1\s+floors seen\s+\d+ s\s+on the floors\s/,
    );
    assert.match(
      await page.locator("#profile-log").innerText(),
      new RegExp(`Entered .*${floor.name}`),
    );
    await fits();
    await shot("seen");
    await press("#profile-close");
    await dialog.waitFor({ state: "hidden" });
    assert.ok(await telemetry(page), "the park is still running behind it");
    mark(
      "The visitor walked in through a floor's door; the profile listed that floor and the log said when.",
    );

    // Signed out and in again, the history is kept.
    await press("#id-card");
    await press("#menu-signout");
    await page.locator("#open-signin").waitFor({ state: "visible" });
    await signIn(page, username, password, { touch });
    await openProfile();
    assert.match(await seen.innerText(), new RegExp(`${floor.name}\\s+\\d+ s`));
    assert.match(
      await page.locator("#profile-log").innerText(),
      /Signed in[\s\S]*Signed out/,
    );
    await press("#profile-close");
    mark(
      "Signed out and in again, the visitor still had their history, with the time spent on the floor.",
    );

    // A demonstration account belongs to everyone: one visit does not show
    // another's.
    const shared = await page.context().browser().newContext(),
      other = await shared.newPage();
    await other.goto(origin);
    const visits = await other.evaluate(async (floor) => {
      const post = (path, data) =>
          fetch("/api/" + path, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(data),
          }),
        mine = async () => (await (await fetch("/api/profile")).json()) ?? {};
      const who = { username: "visitor", password: "loom-pass" };
      await post("login", who);
      await post("activity", { events: [{ kind: "floor", floor }] });
      const first = await mine();
      await post("logout", {});
      await post("login", who);
      return [first, await mine()].map((p) => [p.shared, p.seen.length]);
    }, floor.id);
    assert.deepEqual(visits, [
      [true, 1],
      [true, 0],
    ]);
    await shared.close();
    mark(
      "A demonstration account, which many people use, showed only the present visit.",
    );

    // The administrator.
    const { page: desk, errors } = await openPage(page.context().browser(), {
        touch,
        viewport: touch ? { width: 390, height: 780 } : undefined,
      }),
      go = (where) => (touch ? where.tap() : where.click());
    await desk.goto(origin + "/admin");
    await desk.locator("#password").fill(process.env.PARK_AUDIT_DESK);
    await go(desk.locator("#signin button"));
    // The menu button comes with the signed-in page.
    await desk.locator("#app").waitFor();
    if (await desk.locator("#side-menu-btn").isVisible())
      await go(desk.locator("#side-menu-btn"));
    await go(desk.locator('.side [data-view="activity"]'));
    const row = desk.locator("#engagement tbody tr", { hasText: username }),
      log = desk.locator("#activity tbody"),
      count = desk.locator("#activity-count"),
      counted = (pattern) =>
        desk.waitForFunction(
          (source) =>
            new RegExp(source).test(
              document.querySelector("#activity-count").textContent,
            ),
          pattern.source,
        );
    await row.waitFor();
    assert.match(await row.innerText(), /\s3\s+1\s+\d+ s\s/);
    await go(row.getByRole("button", { name: "Their log" }));
    assert.equal(await desk.locator("#activity-who").inputValue(), username);
    await desk.waitForFunction(
      (who) =>
        [...document.querySelectorAll("#activity tbody tr")].every(
          (tr) => tr.children[1]?.textContent === who,
        ),
      username,
    );
    await desk.locator("#activity-kind").selectOption("floor");
    await counted(/^1 of 1 entry$/);
    assert.match(await log.innerText(), new RegExp(`Entered .*${floor.name}`));
    await shot("admin", desk);
    const tomorrow = new Date(Date.now() + 86400000).toLocaleDateString(
      "en-CA",
    );
    const moreFilters = desk.locator("#activity-filters-btn");
    if (await moreFilters.isVisible()) await go(moreFilters);
    await desk.locator("#activity-from").fill(tomorrow);
    await counted(/^0 of 0 entries$/);
    assert.match(await log.innerText(), /Nothing matches/);
    await desk.locator("#activity-from").fill("");
    await counted(/^1 of 1 entry$/);

    // More than a page, then the next one; and all of it in a file.
    await page.evaluate(async (floor) => {
      for (let i = 0; i < 6; i++)
        await fetch("/api/activity", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            events: Array.from({ length: 20 }, () => ({
              kind: "machine",
              floor,
            })),
          }),
        });
    }, floor.id);
    await desk.locator("#activity-kind").selectOption("machine");
    await counted(/^100 of 12\d entries$/);
    await go(desk.locator("#activity-more"));
    await counted(/^(12\d) of \1 entries$/);
    assert.equal(await desk.locator("#activity-more").isVisible(), false);
    const [file] = await Promise.all([
        desk.waitForEvent("download"),
        go(desk.locator("#activity-save")),
      ]),
      lines = readFileSync(await file.path(), "utf8").split("\r\n");
    assert.equal(
      lines.length - 1,
      parseInt(await count.innerText(), 10),
      "a heading and every entry that matches",
    );
    assert.match(lines[1], new RegExp(`"${username}"`));
    if (touch)
      assert.equal(
        await desk.evaluate(() => document.documentElement.scrollWidth),
        390,
        "the wide tables scroll inside their panel",
      );
    await shot("admin-pages", desk);
    assert.deepEqual(errors, []);
    await desk.context().close();
    mark(
      "The administrator saw the visitor's visits, floors and time, opened their log, narrowed it by kind and day, read the next page and saved every matching entry as a file.",
    );
  },
  { touch, asTyped: true },
);
