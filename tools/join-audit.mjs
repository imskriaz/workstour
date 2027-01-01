// Making an account from the first page, and the time every floor is free
// after it, in a real browser. A visitor starts free, corrects a short
// password and a name already taken, goes in, and opens the door of a floor
// that is not a sample floor. When the free time ends during a visit the card
// shows the visitor's own pass. Add --finger to do it by touch.
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { resolve } from "node:path";
import {
  audit,
  enterFloor,
  openPage,
  origin,
  results,
  telemetry,
  waitFor,
  PERSON,
  fillPerson,
  enterPark,
} from "./kit.mjs";
import { siteOf } from "../shared/site.js";

const touch = process.argv.includes("--finger"),
  name = touch ? "join-touch" : "join",
  newName = () => "mina" + randomBytes(3).toString("hex"),
  password = randomBytes(8).toString("hex");

await audit(
  name,
  async ({ page, mark }) => {
    const presses = (on) => (where) =>
        touch ? on.locator(where).tap() : on.locator(where).click(),
      press = presses(page),
      dialog = page.locator("#signin-dialog"),
      shot = (file, on = page) =>
        on.screenshot({ path: resolve(results, `${name}-${file}.png`) }),
      card = page.locator("#id-card");
    // The website's two links open the form they ask for.
    for (const [link, heading] of [
      ["#signin", "Welcome back"],
      ["#join", "Create your account"],
    ]) {
      await page.goto("about:blank");
      await page.goto(origin + "/" + link);
      await dialog.waitFor({ state: "visible" });
      assert.equal(await page.locator("#signin-title").innerText(), heading);
      assert.equal(new URL(page.url()).hash, "");
    }
    await page.goto(origin + "/?campus=park");
    const { access } = await (await fetch(origin + "/api/config")).json();
    assert.equal(access.signupFreeHours, 24, "the default: one day");
    // Not one of the sample floors everyone may enter.
    const floor = siteOf("park").floors.find(
      ({ id }) => !access.freeFloors.includes(id),
    );
    const start = page.locator(".hero [data-join]");
    await start.waitFor({ state: "visible" });
    assert.match(await start.innerText(), /^Start free for 1 day$/i);
    assert.match(
      await page.locator("#landing-free").innerText(),
      /A new account also opens every floor free for 1 day\.$/,
    );
    await shot("first-page");
    await press(".hero [data-join]");
    await dialog.waitFor({ state: "visible" });
    const title = page.locator("#signin-title"),
      enter = page.locator("#enter");
    assert.equal(await title.innerText(), "Create your account");
    assert.match(
      await page.locator("#signin-intro").innerText(),
      /^Every floor of every campus is free for 1 day from now\./,
    );
    assert.match(await enter.innerText(), /^Create account/i);
    assert.equal(await page.locator("#person-contact").isVisible(), true);
    // Two tabs: Log in shows the short form, Create account the long one.
    await press("#signin-tab");
    assert.equal(await page.locator("#person-contact").isVisible(), false);
    assert.equal(await title.innerText(), "Welcome back");
    assert.equal(
      await page.locator("#signin-tab").getAttribute("aria-selected"),
      "true",
    );
    assert.match(await enter.innerText(), /^Log in/i);
    await press("#signin-switch");
    assert.equal(
      await page.locator("#signin-switch").getAttribute("aria-selected"),
      "true",
    );
    assert.equal(await title.innerText(), "Create your account");
    const box = await dialog.boundingBox(),
      view = page.viewportSize();
    assert.ok(box.x >= 0 && box.x + box.width <= view.width);
    await shot("form");
    mark(
      "The first page offered a free day; its button opened the form to make an account, which changed to signing in and back.",
    );

    // A short password is stopped in the form; a taken name is answered.
    await fillPerson(page);
    await page.locator("#person-email").fill("amina@example");
    await page.locator("#username").fill("visitor");
    await page.locator("#password").fill("short");
    await press("#enter");
    assert.equal(
      await page.locator("#password").evaluate((node) => node.validity.valid),
      false,
    );
    await page.locator("#password").fill(password);
    await press("#enter");
    await page.locator("#error").waitFor({ state: "visible" });
    assert.match(await page.locator("#error").innerText(), /taken/);
    await page.locator("#username").fill(newName());
    await press("#enter");
    await page
      .locator("#error")
      .filter({ hasText: "Give an email address" })
      .waitFor();
    await page.locator("#person-email").fill(PERSON.email);
    assert.equal(await title.innerText(), "Create your account");
    assert.match(await enter.innerText(), /^Create account/i);
    await page.locator("#username").fill(newName());
    await press("#enter");
    await enterPark(page, { touch });
    await waitFor(page, (t) => t.avatarReady, null, 45000);
    assert.equal(await dialog.isVisible(), false);
    assert.match(await card.innerText(), /All floors free until \d+ \w+/);
    await shot("inside");
    mark(
      "A short password, a taken name and a wrong email address were answered in the form; a new name made the account and went in, with every floor free on the card.",
    );

    await enterFloor(page, floor, { touch });
    assert.equal((await telemetry(page)).floor, floor.id);
    mark(
      `${floor.code}, which is not a sample floor, opened to the new visitor's card without a payment.`,
    );

    // The end of the free time, during a visit: the park's answers are given
    // a short time, then none.
    const { page: late, errors } = await openPage(page.context().browser(), {
      touch,
    });
    let until;
    await late.route("**/api/register", async (route) => {
      const response = await route.fetch(),
        json = await response.json();
      until = Date.now() + 25_000;
      await route.fulfill({
        response,
        json: { ...json, freeUntil: new Date(until).toISOString() },
      });
    });
    await late.route("**/api/session", async (route) => {
      const response = await route.fetch(),
        json = await response.json();
      if (!until || Date.now() < until)
        return route.fulfill({ response, json });
      delete json.freeUntil;
      await route.fulfill({
        response,
        json: { ...json, grants: access.freeFloors },
      });
    });
    await late.goto(origin + "/?campus=park");
    await presses(late)(".hero [data-join]");
    await fillPerson(late);
    await late.locator("#username").fill(newName());
    await late.locator("#password").fill(password);
    await presses(late)("#enter");
    await waitFor(late, (t) => t.avatarReady, null, 45000);
    await late.waitForFunction(
      (text) => document.querySelector("#id-card").innerText.includes(text),
      `Pass for ${access.freeFloors.length} floors`,
      { timeout: 60000 },
    );
    await late.getByText("Your free time on every floor has ended.").waitFor();
    await shot("ended", late);
    assert.deepEqual(errors, []);
    await late.close();
    mark(
      "When the free time ended during a visit, the card changed to the sample floors and the park said so.",
    );
  },
  { touch, asTyped: true },
);
