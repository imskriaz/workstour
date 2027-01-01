// Coming back to the park (requests 219 and 220), in a real browser. A
// newcomer's first page asks nobody who is signed in. The visitor makes an
// account, walks a few metres from the visitor centre gate, signs out in the
// park and logs in again: they stand where they stopped, with the address
// unchanged. Back on the first page their name replaces Log in; its menu
// enters the park and logs out. Add --finger to do it by touch.
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { resolve } from "node:path";
import {
  audit,
  fillPerson,
  origin,
  results,
  screenPoint,
  telemetry,
  waitFor,
  enterPark,
} from "./kit.mjs";

const touch = process.argv.includes("--finger"),
  name = touch ? "return-touch" : "return",
  username = "rafi" + randomBytes(3).toString("hex"),
  password = randomBytes(8).toString("hex"),
  home = origin + "/";

await audit(
  name,
  async ({ page, mark }) => {
    const press = (where) =>
        touch ? page.locator(where).tap() : page.locator(where).click(),
      shot = (file) =>
        page.screenshot({ path: resolve(results, `${name}-${file}.png`) }),
      asked = [];
    page.on("request", (request) => {
      if (new URL(request.url()).pathname === "/api/session")
        asked.push(request.url());
    });
    const inside = () => waitFor(page, (t) => t.avatarReady, null, 45000),
      logIn = async () => {
        await press("#open-signin");
        await page.locator("#username").fill(username);
        await page.locator("#password").fill(password);
        await press("#enter");
        await enterPark(page, { touch });
        await inside();
      };

    await page.goto(home);
    await page.locator("#open-signin").waitFor();
    await page.waitForLoadState("networkidle");
    assert.deepEqual(asked, [], "a newcomer's first page asks nobody");
    assert.equal(await page.locator("#landing-account").isVisible(), false);
    mark("A newcomer's first page showed Log in and asked the park nothing.");

    await press(".hero [data-join]");
    await fillPerson(page);
    await page.locator("#username").fill(username);
    await page.locator("#password").fill(password);
    await press("#enter");
    await enterPark(page, { touch });
    await inside();
    const start = await telemetry(page);
    assert.equal(start.campus, "visitor-centre", "a first visit starts here");

    // Walk a few metres: by the keyboard, or by a tap on the ground ahead.
    if (touch) {
      const [x, y] = await screenPoint(page, (t) => [
        t.position[0] - Math.sin(t.heading) * 6,
        0,
        t.position[2] - Math.cos(t.heading) * 6,
      ]);
      await page.touchscreen.tap(x, y);
    } else {
      await page.locator("#world canvas").focus();
      await page.keyboard.down("ArrowUp");
      await page.waitForTimeout(2200);
      await page.keyboard.up("ArrowUp");
    }
    await waitFor(
      page,
      (t, [x, z]) => Math.hypot(t.position[0] - x, t.position[2] - z) > 2,
      [start.position[0], start.position[2]],
    );
    await page.waitForTimeout(touch ? 4000 : 600);
    const stood = await telemetry(page);
    mark(
      `Walked from the gate (${start.position[0].toFixed(1)}, ${start.position[2].toFixed(1)}) to (${stood.position[0].toFixed(1)}, ${stood.position[2].toFixed(1)}).`,
    );

    await press("#id-card");
    await press("#menu-signout");
    await page.locator("#open-signin").waitFor();
    assert.equal(
      await page.evaluate(() => localStorage.getItem("tourfactory.signed-in")),
      null,
    );
    await logIn();
    const back = await telemetry(page);
    assert.equal(back.campus, stood.campus);
    assert.ok(
      Math.hypot(
        back.position[0] - stood.position[0],
        back.position[2] - stood.position[2],
      ) < 0.6,
      `back at ${back.position} instead of ${stood.position}`,
    );
    assert.equal(
      page.url(),
      origin + "/visit/CL-01",
      "the address names only the cluster",
    );
    await shot("back");
    mark(
      "Signed out in the park and logged in again: the visitor stood where they stopped, and the address named only the cluster.",
    );

    // The first page again, still signed in: their name, and its menu.
    await page.goto(home);
    const chip = page.locator("#account-open");
    await chip.waitFor();
    assert.equal(await page.locator("#open-signin").isVisible(), false);
    assert.equal(
      (await page.locator("#landing-account .account-name").innerText()).trim(),
      // The session carries the account name, never the person's contact details.
      username,
    );
    assert.equal(await page.locator("#hero-enter").isVisible(), true);
    await press("#account-open");
    await page.locator("#account-options").waitFor();
    if (!touch) {
      // The menu's own keys: the arrows move, Escape closes.
      assert.equal(
        await page.evaluate(() => document.activeElement.id),
        "account-enter",
      );
      await page.keyboard.press("ArrowDown");
      assert.equal(
        await page.evaluate(() => document.activeElement.id),
        "account-profile",
      );
      await page.keyboard.press("Escape");
      assert.equal(await page.locator("#account-options").isVisible(), false);
      await press("#account-open");
    }
    await shot("account-menu");
    await press("#account-enter");
    await inside();
    assert.equal((await telemetry(page)).campus, stood.campus);
    mark(
      "Back on the first page the visitor's name replaced Log in; its menu answered the keyboard and entered the park.",
    );

    await page.goto(home);
    await press("#account-open");
    await press("#account-signout");
    await page.locator("#open-signin").waitFor();
    assert.equal(
      await page.evaluate(() => document.activeElement.id),
      "open-signin",
    );
    const before = asked.length;
    await page.goto(home);
    await page.locator("#open-signin").waitFor();
    await page.waitForLoadState("networkidle");
    assert.equal(asked.length, before, "after logging out it asks nobody");
    mark(
      "Log out in the name's menu showed Log in again, and the next page asked nobody.",
    );
  },
  { touch },
);
