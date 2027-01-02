// Buying a pass from the first page, in a real browser: choose the pass,
// make an account, be told where to send the money, give the transaction ID,
// and go in once the park has verified it; then an add-on the pass does not
// include, bought with the same account. Add --finger to do it by touch.
//
// It starts a park of its own, on its own port, with a made-up wallet number
// and its records in memory. It serves the audit build when there is one
// (`npm run audits buy buy-touch` makes it), otherwise `dist/`.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { PUBLIC_CAMPUSES } from "../shared/campus.js";
import { siteOf } from "../shared/site.js";
import { deskPassword, parkDesk } from "./park-desk.mjs";

const touch = process.argv.includes("--finger"),
  name = touch ? "buy-touch" : "buy",
  port = process.env.PARK_BUY_AUDIT_PORT || (touch ? "4188" : "4187"),
  BKASH = "01700000000",
  // An account made for this run only.
  username = "amina" + randomBytes(2).toString("hex"),
  password = randomBytes(8).toString("hex"),
  desk = deskPassword();
const env = {
  ...process.env,
  PORT: port,
  PARK_FILES: existsSync("dist-audit/index.html") ? "dist-audit" : "dist",
  PARK_BKASH: BKASH,
  // The cart is an add-on with a price in this park, and no pass includes it.
  PARK_CART_PRICE: "30",
  // No free time after signing up: what a pass opens is what is checked.
  PARK_SIGNUP_FREE: "0",
  PARK_ADMIN_PASSWORD: desk,
  // Kept in memory: nothing is left after the run.
  PARK_DATABASE_URL: "memory",
  // The machine's own settings file must not leak into the audit.
  PARK_ENV_FILE: "",
};
const server = spawn(process.execPath, ["server/start.js"], {
  stdio: "ignore",
  env,
});
process.env.PARK_URL = `http://127.0.0.1:${port}`;
const {
  enterPark,
  audit,
  fillPerson,
  origin,
  results,
  signIn,
  telemetry,
  waitFor,
} = await import("./kit.mjs");

try {
  for (let i = 0; ; i++) {
    if (
      await fetch(origin + "/api/health").then(
        (r) => r.ok,
        () => false,
      )
    )
      break;
    if (i > 80) throw Error("The buy audit's own park did not start");
    await new Promise((done) => setTimeout(done, 250));
  }
  const park = await parkDesk(origin, desk);
  await audit(
    name,
    async ({ page, mark }) => {
      const press = (selector) =>
          touch ? page.locator(selector).tap() : page.locator(selector).click(),
        dialog = page.locator("#buy-dialog"),
        said = (selector, pattern) =>
          page.waitForFunction(
            ({ selector, source }) =>
              new RegExp(source).test(
                document.querySelector(selector).textContent,
              ),
            { selector, source: pattern.source },
          ),
        shot = (file) =>
          page.screenshot({ path: resolve(results, `${name}-${file}.png`) });

      // The passes are for members: an account first, then the first page
      // sells to it.
      await page.goto(origin + "/?campus=park");
      await page.locator("#landing-passes").waitFor({ state: "hidden" });
      await press(".hero [data-join]");
      await fillPerson(page);
      await page.locator("#username").fill(username);
      await page.locator("#password").fill(password);
      await press("#enter");
      await enterPark(page, { touch });
      await waitFor(page, (t) => t.avatarReady, null, 45000);
      await page.goto(origin + "/");
      await press('#landing-passes li[data-plan="campus"] button');
      await dialog.waitFor({ state: "visible" });
      assert.equal(
        await page.locator("#buy-campus option").count(),
        PUBLIC_CAMPUSES.length,
        "every campus can be ordered",
      );
      await page.goto(origin + "/?campus=park");
      await page.locator("#landing-passes button").first().waitFor();
      const { access } = await (await fetch(origin + "/api/config")).json();
      const grants = [
        ...new Set([
          ...siteOf("park").floors.map(({ id }) => id),
          ...access.freeFloors,
        ]),
      ].sort((a, b) => a - b);
      const floorCount = new RegExp(`Pass for ${grants.length} floors`);
      // Three passes and the one add-on that has a price.
      assert.deepEqual(
        await page
          .locator("#landing-passes li")
          .evaluateAll((items) => items.map((item) => item.dataset.plan)),
        ["floor", "campus", "all", "cart"],
      );
      assert.equal(await page.locator("#landing-passes button").count(), 4);
      await press('#landing-passes li[data-plan="campus"] button');
      await dialog.waitFor({ state: "visible" });
      await said(
        "#buy-price",
        /Access to every floor of Works Tour park: BDT 100 for one month/,
      );
      await said(
        "#buy-send",
        /Send BDT 100 by Send Money to 01700000000 with bKash/,
      );
      assert.equal(await page.locator("#buy-floor-row").isVisible(), false);
      // One floor instead: which floor is asked, and the order follows.
      await press('#buy-plans label:has-text("One floor")');
      await page.locator("#buy-floor-row").waitFor({ state: "visible" });
      // This park is a campus of its own, so there is no other to choose.
      assert.equal(await page.locator("#buy-campus option").count(), 1);
      await page.locator("#buy-floor").selectOption("3");
      await said("#buy-price", /Access to C0F3 · .*: BDT 20 for one month/);
      await press('#buy-plans label:has-text("Every floor of")');
      await said("#buy-price", /BDT 100 for one month/);
      await shot("checkout");
      mark(
        "A pass's Buy button opened the checkout with that pass, its price and where to send the money.",
      );

      // The pass goes to the account signed in; a slip is answered there.
      await page.locator("#buy-transaction").fill("12");
      await press("#buy-submit");
      await said("#buy-answer", /6 to 20 letters and digits/);
      await said("#buy-signed", new RegExp("Signed in as " + username));
      assert.equal(await page.locator("#buy-account").isVisible(), false);
      assert.deepEqual(await park.payments(), []);
      await page.locator("#buy-transaction").fill("8n7a6d5ee7");
      await press("#buy-submit");
      await page.locator("#buy-waiting").waitFor({ state: "visible" });
      await said("#buy-state", /Waiting for the park to check/);
      await said("#buy-detail", /bKash transaction 8N7A6D5EE7/);
      await shot("waiting");
      mark(
        "An impossible transaction ID was answered, and the payment for the signed-in account was taken to be checked.",
      );

      // The park verifies it; the page says so; the visitor goes in.
      const [asked] = await park.payments();
      assert.deepEqual(
        [asked.id, asked.state, asked.username, asked.plan, asked.price],
        ["P0001", "pending", username, "campus", 100],
      );
      await park.verify("P0001");
      await press("#buy-check");
      await said("#buy-state", /Paid and verified/);
      await said("#buy-detail", /is on your pass until \d+ \w+ \d{4}/);
      await press("#buy-enter");
      await waitFor(page, (t) => t.avatarReady);
      assert.equal(await dialog.isVisible(), false);
      assert.match(
        await page.locator("#id-card").innerText(),
        new RegExp(username + "[\\s\\S]*" + floorCount.source),
      );
      assert.equal((await telemetry(page)).card.ribbon, "#2f9e6e");
      mark(
        "Once the park verified it, the visitor entered with every floor at the purchased campus and the park's sample floors.",
      );

      // The account is theirs: they can sign in with it another day, and
      // nobody else can take the name.
      await signIn(page, username, password, { touch });
      await waitFor(page, (t) => t.avatarReady);
      assert.match(await page.locator("#id-card").innerText(), floorCount);
      assert.deepEqual(
        await page.evaluate(async () =>
          (await (await fetch("/api/session")).json()).grants.sort(
            (a, b) => a - b,
          ),
        ),
        grants,
      );
      const taken = await page.evaluate(async (username) => {
        const response = await fetch("/api/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ username, password: "another-password" }),
        });
        return response.status;
      }, username);
      assert.equal(taken, 409);
      mark(
        "The account signed in again from the form, and its name could not be taken by another.",
      );

      // The cart has a price here and the campus pass does not include it:
      // its button is not offered until the account buys the add-on.
      const cartHidden = () =>
        page.locator("#call-cart").evaluate((node) => node.hidden);
      assert.equal(await cartHidden(), true);
      await page.goto(origin + "/?campus=park");
      await press('#landing-passes li[data-plan="cart"] button');
      await dialog.waitFor({ state: "visible" });
      await page.locator("#buy-form").waitFor({ state: "visible" });
      await said("#buy-price", /The Campus cart add-on: BDT 30 for one month/);
      await said("#buy-signed", new RegExp("Signed in as " + username));
      await page.locator("#buy-transaction").fill("9C8B7A6D5E");
      await press("#buy-submit");
      await said("#buy-state", /Waiting for the park to check/);
      await said("#buy-detail", /for the campus cart add-on/);
      await park.verify("P0002");
      await press("#buy-check");
      await said("#buy-state", /Paid and verified/);
      await shot("addon");
      await press("#buy-enter");
      await waitFor(page, (t) => t.avatarReady);
      assert.equal(await cartHidden(), false);
      mark(
        "The cart, priced as an add-on, was not offered with the pass; bought on the first page with the same account and verified, it was.",
      );
    },
    { touch, asTyped: true },
  );
} finally {
  server.kill();
}
