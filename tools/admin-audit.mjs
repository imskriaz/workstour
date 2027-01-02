// The park's administration, in a real browser: only the right password
// opens it; its sections are reached from the sidebar; every entry is made in
// the dialog; a price and a wallet set there reach the visitors' checkout at
// once; a coupon made there lowers a visitor's price; a user made there signs
// in; and a payment verified there puts the floors on that visitor's pass.
// It also holds the page to its finish: at four sizes nothing is cut off, too
// small to read or press, or too faint; a table says when it is loading, empty
// or not answered; one press makes one change; the keyboard stays in place;
// and nothing written in the prices is lost.
//
// It starts a park of its own, on its own port, with its own administrator
// password, and keeps its records in memory. It serves the audit build when there is one
// (`npm run audits admin` makes it), otherwise `dist/`.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { CAMPUSES, FLOORS } from "../shared/campus.js";
import { siteOf } from "../shared/site.js";

const port = process.env.PARK_ADMIN_AUDIT_PORT || "4186",
  // A password and wallet numbers made up for this run only.
  password = randomBytes(9).toString("hex"),
  BKASH = "01700000000",
  NAGAD = "01700000001";
const server = spawn(process.execPath, ["server/start.js"], {
  stdio: "ignore",
  env: {
    ...process.env,
    PORT: port,
    PARK_FILES: existsSync("dist-audit/index.html") ? "dist-audit" : "dist",
    PARK_ADMIN_PASSWORD: password,
    PARK_BKASH: BKASH,
    // Kept in memory: nothing is left after the run.
    PARK_DATABASE_URL: "memory",
    // The machine's own settings file must not leak into the audit.
    PARK_ENV_FILE: "",
  },
});
process.env.PARK_URL = `http://127.0.0.1:${port}`;
const { audit, checkReleaseFooter, openPage, origin, results, signIn } =
  await import("./kit.mjs");

const says = (page, words) =>
    page.waitForFunction(
      ({ source, flags }) =>
        new RegExp(source, flags).test(
          document.querySelector("#toast").textContent,
        ),
      { source: words.source, flags: words.flags },
    ),
  focused = (page) =>
    page.evaluate(() => document.activeElement.textContent.trim());

// Runs in the page: what a visitor to it could not read, press or reach.
// Chooses floors as an administrator does: "all", or the floors themselves.
async function pickFloors(modal, floors, touch = false) {
  const press = (control) => (touch ? control.tap() : control.click()),
    picker = modal.locator(".fp"),
    button = (name) => picker.getByRole("button", { name, exact: true });
  if (floors === "all") return press(button("All"));
  if (await button("Clear").first().isEnabled())
    await press(button("Clear").first());
  await press(button("Pick floors"));
  for (const { code } of floors) {
    await picker.getByRole("searchbox", { name: "Search floors" }).fill(code);
    await press(
      picker.locator(".fp-row", {
        has: modal.page().locator("code").getByText(code, { exact: true }),
      }),
    );
  }
  await press(button("Done"));
}
function faults() {
  // A finger needs 44 px; a mouse the 24 px of WCAG 2.2.
  const least = matchMedia("(pointer: coarse)").matches ? 43.5 : 23.5,
    found = new Set(),
    shown = (node) => node.checkVisibility(),
    named = (node) =>
      `${node.tagName.toLowerCase()}#${node.id || node.closest("[id]")?.id} "${node.textContent.trim().slice(0, 24)}"`,
    rgba = (text) => {
      const [r, g, b, a = 1] = text.match(/[\d.]+/g).map(Number);
      return [r, g, b, a];
    },
    over = (top, under) =>
      [0, 1, 2].map((i) => top[i] * top[3] + under[i] * (1 - top[3])),
    light = (colour) => {
      const [r, g, b] = colour.map((v) =>
        v / 255 <= 0.04045 ? v / 3294.6 : ((v / 255 + 0.055) / 1.055) ** 2.4,
      );
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
  if (document.documentElement.scrollWidth > innerWidth)
    found.add("the page scrolls sideways");
  const text = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (text.nextNode()) {
    const node = text.currentNode.parentElement;
    if (!text.currentNode.data.trim() || !shown(node)) continue;
    if (node.closest(".sr, .skip, script, option")) continue;
    const style = getComputedStyle(node);
    if (parseFloat(style.fontSize) < 11.99)
      found.add(`${style.fontSize} text: ${named(node)}`);
    if (node.closest(":disabled, [aria-disabled=true], [aria-busy=true]"))
      continue;
    const grounds = [];
    for (let at = node; at; at = at.parentElement) {
      const ground = rgba(getComputedStyle(at).backgroundColor);
      if (ground[3]) grounds.unshift(ground);
      if (ground[3] === 1) break;
    }
    const under = grounds.reduce((c, g) => over(g, c), [255, 255, 255]),
      [low, high] = [light(under), light(over(rgba(style.color), under))].sort(
        (a, b) => a - b,
      ),
      ratio = (high + 0.05) / (low + 0.05);
    if (ratio < 4.5) found.add(`contrast ${ratio.toFixed(2)}: ${named(node)}`);
  }
  for (const control of document.querySelectorAll("button, input, select, a")) {
    if (!shown(control) || control.closest(".skip")) continue;
    // A tick box is pressed by its label, a compact button by the height its
    // row lends it.
    const box = (
        (control.type === "checkbox" && control.closest("label")) ||
        control
      ).getBoundingClientRect(),
      more = getComputedStyle(control, "::after"),
      height =
        box.height +
        (more.position === "absolute"
          ? -parseFloat(more.top) - parseFloat(more.bottom)
          : 0);
    if (height < least || box.width < least)
      found.add(
        `${Math.round(box.width)}x${Math.round(height)} target: ${named(control)}`,
      );
  }
  for (const figure of document.querySelectorAll("td.num, th.num"))
    if (
      innerWidth >= 700 &&
      shown(figure) &&
      getComputedStyle(figure).textAlign !== "right"
    )
      found.add("a figure not set to the right: " + named(figure));
  // What can be done with a row is in view and covers no transaction ID.
  for (const cell of document.querySelectorAll("td.actions:not(:empty)")) {
    if (!shown(cell)) continue;
    const panel = cell.closest(".scroll").getBoundingClientRect(),
      own = cell.getBoundingClientRect(),
      id = cell.parentElement.querySelector("td.mono")?.getBoundingClientRect();
    if (own.right > panel.right + 1 || own.left < panel.left - 1)
      found.add("row buttons out of view: " + named(cell));
    if (innerWidth >= 700 && id && id.right > own.left + 1)
      found.add("a code is under the buttons: " + named(cell));
  }
  if (innerWidth < 700)
    for (const table of document.querySelectorAll(".scroll"))
      if (shown(table) && table.scrollWidth > table.clientWidth + 1)
        found.add("a table scrolls sideways: " + table.ariaLabel);
  return [...found];
}

const SIZES = [
    [1440, 900],
    [1024, 768],
    [390, 844],
    [320, 640],
  ],
  VIEWS = [
    "overview",
    "payments",
    "visitors",
    "activity",
    "users",
    "coupons",
    "settings",
  ];
// The page's finish, looked at in a session of its own. What the park answers
// is sometimes added to, held back or refused on the way, so that full, slow
// and failing pages are seen; nothing made up here reaches the park.
async function finish(browser, mark) {
  const context = await browser.newContext(),
    page = await context.newPage(),
    errors = [],
    // Every place is looked at before the faults are told, all in one go.
    seen = {},
    go = async (view) => {
      const menu = page.locator("#side-menu-btn");
      if (await menu.isVisible()) await menu.click();
      await page.locator(`.side nav [data-view="${view}"]`).click();
    },
    look = async (where) => {
      const { width, height } = page.viewportSize();
      const found = await page.evaluate(faults);
      if (found.length) seen[`${where} at ${width}x${height}`] = found;
    };
  page.on("pageerror", (error) => errors.push(String(error)));
  await page.goto(origin + "/admin");
  await page.locator("#password").fill(password);

  // The first answer is slow: the tables say so.
  const state = "**/api/admin/state";
  let answer = () => {};
  await page.route(state, async (route) => {
    await new Promise((done) => (answer = done));
    await route.abort();
  });
  // Pressed twice, it signs in once.
  let logins = 0;
  page.on("request", (request) => {
    if (request.url().endsWith("/api/admin/login")) logins++;
  });
  await page.locator("#signin button").dblclick();
  await page.locator("#waiting", { hasText: "Loading…" }).waitFor();
  await look("the overview, loading");
  // Then it fails: they say that, still signed in, and offer another try.
  answer();
  const again = page.locator("#waiting button", { hasText: "Try again" });
  await again.waitFor();
  assert.equal(logins, 1);
  await look("the overview, failed");
  assert.match(
    await page.locator("#waiting").innerText(),
    /cannot be reached\. Check the connection/,
  );
  await page.unroute(state);
  await page.route(state, async (route) => {
    const response = await route.fetch(),
      full = await response.json(),
      asked = new Date().toISOString();
    full.payments.push(
      ...["pending", "pending", "rejected", "verified"].map((state, i) => ({
        id: "P900" + i,
        username: "md.shafiqul.islam.dhaka",
        plan: ["floor", "campus", "all", "ai"][i],
        floor: i ? null : 14,
        campusName: i === 1 ? "Knit composite and dyeing" : undefined,
        price: 1200,
        coupon: "EID25",
        mode: "Rocket",
        transaction: "BHA82KQ0P3ZT",
        asked,
        decided: i > 1 ? asked : null,
        // One whose time is over is not shown as verified.
        until: state === "verified" ? "2026-01-31T00:00:00.000Z" : null,
        state,
      })),
    );
    await route.fulfill({ response, json: full });
  });
  await again.click();
  await page.locator('#waiting tr[data-id="P9000"]').waitFor();
  mark(
    "The first load said it was loading, then that the park could not be reached, and Try again filled it.",
  );

  // A narrow screen is a phone, so it is pressed with a finger.
  const device = await context.newCDPSession(page),
    asPhone = (enabled) =>
      device.send("Emulation.setTouchEmulationEnabled", {
        enabled,
        maxTouchPoints: enabled ? 5 : 1,
      });
  for (const [width, height] of SIZES) {
    await page.setViewportSize({ width, height });
    await asPhone(width < 700);
    assert.equal(
      await page.evaluate(() => matchMedia("(pointer: coarse)").matches),
      width < 700,
    );
    for (const view of VIEWS) {
      await go(view);
      if (view === "payments") {
        await page.locator('#payment-filter [data-state=""]').click();
        assert.match(
          await page.locator('#payments tr[data-id="P9003"]').innerText(),
          /Ended\s+31 Jan 2026/i,
        );
      }
      for (const tab of view === "visitors"
        ? ["online", "messages", "reports"]
        : [null]) {
        if (tab) await page.locator("#tab-" + tab).click();
        await page.waitForFunction(
          () =>
            ![...document.querySelectorAll("[aria-busy]")].some((table) =>
              table.checkVisibility(),
            ),
        );
        await look(tab ?? view);
        await page.screenshot({
          path: resolve(results, `admin-${width}-${tab ?? view}.png`),
        });
      }
    }
    // The dialogs: a verdict, a removal, and the longest forms.
    for (const [view, button, name] of [
      ["overview", '#waiting [data-id="P9000"] button >> nth=0', "verify"],
      ["overview", '#waiting [data-id="P9000"] button >> nth=1', "reject"],
      ["users", "#users button >> nth=0", "edit"],
      ["users", "#users button >> nth=1", "remove"],
      ["users", "#add-user", "user"],
      ["coupons", "#add-coupon", "coupon"],
    ]) {
      await go(view);
      const opener = page.locator(button);
      await opener.click();
      await page.locator("#modal").waitFor({ state: "visible" });
      await look("the dialog to " + name);
      const act = await page.locator("#modal-submit").boundingBox();
      assert.ok(act.y + act.height <= height, `${name}: its button is in view`);
      await page.keyboard.press("Escape");
      await page.locator("#modal").waitFor({ state: "hidden" });
      assert.ok(
        await opener.evaluate((node) => node === document.activeElement),
        `Escape gives the keyboard back after ${name}`,
      );
    }
  }
  assert.deepEqual(seen, {});
  mark(
    "At 1440, 1024, 390 and 320 px every section and dialog had text of 12 px or more, AA contrast, targets of 44 px for a finger and 24 px for a mouse, figures to the right, and row buttons in view with no transaction ID under them.",
  );

  // One change for two presses, and the keyboard stays on the button.
  await asPhone(false);
  await page.setViewportSize({ width: 1440, height: 900 });
  await go("coupons");
  let sent = 0;
  await page.route("**/api/admin/coupons", async (route) => {
    sent++;
    await new Promise((done) => setTimeout(done, 400));
    await route.continue();
  });
  const coupon = page.locator('#coupons tr[data-code="EID25"]');
  await coupon.locator("button", { hasText: "Switch off" }).dblclick();
  await says(page, /EID25 switched off\. Switch it on again at any time\./);
  assert.equal(sent, 1, "two presses, one change");
  assert.equal(await focused(page), "Switch on");
  assert.match(await coupon.innerText(), /\boff\b/i);
  await page.keyboard.press("Enter");
  await says(page, /EID25 switched on/);
  // While a dialog waits for its answer it cannot be sent twice or closed.
  await coupon.locator("button", { hasText: "Edit" }).click();
  await page.locator("#modal-submit").click();
  await page.locator("#modal-submit", { hasText: "Saving…" }).waitFor();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Escape");
  assert.equal(await page.locator("#modal").isVisible(), true);
  await says(page, /EID25 saved/);
  assert.equal(sent, 3);
  assert.equal(await focused(page), "Edit");
  await page.unroute("**/api/admin/coupons");
  mark(
    "Two quick presses made one change, a dialog waiting for its answer could not be sent again, and the keyboard returned to the same row.",
  );

  // Searches that find nothing, a log that fails, and older entries.
  await go("users");
  await page.locator("#user-search").fill("nobody at all");
  assert.match(await page.locator("#users").innerText(), /Clear it to see/);
  await page.route("**/api/admin/activity?*", (route) =>
    route.fulfill({ status: 500, json: {} }),
  );
  await go("activity");
  await page.locator("#activity .failed button").waitFor();
  assert.equal(await page.locator("#activity-save").isVisible(), false);
  await page.unroute("**/api/admin/activity?*");
  await page.route("**/api/admin/activity?*", async (route) => {
    const before = Number(
        new URL(route.request().url()).searchParams.get("before") || 151,
      ),
      entries = Array.from({ length: Math.min(100, before - 1) }, (_, i) => ({
        n: before - 1 - i,
        at: new Date().toISOString(),
        username: "weaver",
        kind: "admin-settings",
        campus: null,
        floor: null,
        detail: "PARK_FLOOR_PRICE",
        seconds: null,
      }));
    await route.fulfill({ json: { entries, total: 150 } });
  });
  await page.locator("#activity .failed button").click();
  await page.locator("#activity-more").dblclick();
  await page.locator("#activity-count", { hasText: "150 of 150" }).waitFor();
  assert.equal(await page.locator("#activity tbody tr").count(), 150);
  assert.match(
    await page.locator("#activity tbody tr").first().innerText(),
    /Price of one floor/,
    "a setting is named in words",
  );
  await page.unroute("**/api/admin/activity?*");
  mark(
    "A search with no match said how to clear it, a failed log offered another try, and Show older pressed twice repeated nothing.",
  );

  // A reload opens the same section.
  await page.reload();
  await page.locator("#view-activity").waitFor({ state: "visible" });
  await page.locator("#engagement tbody tr").first().waitFor();
  assert.match(await page.title(), /^Activity/);
  assert.deepEqual(errors, []);
  await context.close();
}

try {
  for (let i = 0; ; i++) {
    if (
      await fetch(origin + "/api/health").then(
        (r) => r.ok,
        () => false,
      )
    )
      break;
    if (i > 80) throw Error("The admin audit's own park did not start");
    await new Promise((done) => setTimeout(done, 250));
  }
  await audit(
    "admin",
    async ({ page, mark }) => {
      const config = async () =>
          (await (await fetch(origin + "/api/config")).json()).access,
        modal = page.locator("#modal"),
        go = async (view) => {
          const menu = page.locator("#side-menu-btn");
          if (await menu.isVisible()) await menu.click();
          await page.locator(`.side nav [data-view="${view}"]`).click();
        },
        // The dialog closes and the page says what was done.
        saved = async (words) => {
          await modal.waitFor({ state: "hidden" });
          await says(page, words);
        },
        // Prices and wallets are saved from a dialog that lists what changes.
        saveSettings = async (...listed) => {
          await page.locator("#settings button[type=submit]").click();
          await modal.waitFor({ state: "visible" });
          const list = await modal.locator("dl").innerText();
          for (const line of listed) assert.match(list, line);
          await page.locator("#modal-submit").click();
        },
        shot = (name) =>
          page.screenshot({
            path: resolve(results, `admin-${name}.png`),
            fullPage: true,
          }),
        signs = async (name, word) =>
          (
            await fetch(origin + "/api/login", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ username: name, password: word }),
            })
          ).status;
      // The browser's own boxes are never used: fail if one appears.
      page.on("dialog", (dialog) => {
        throw Error("A browser prompt appeared: " + dialog.message());
      });

      // Closed to everyone without the password.
      assert.equal((await fetch(origin + "/api/admin/state")).status, 401);
      await page.goto(origin + "/admin");
      await page.locator("#signin").waitFor({ state: "visible" });
      await checkReleaseFooter(page);
      assert.equal(await page.locator("#app").isVisible(), false);
      await page.locator("#password").fill("not-the-password");
      await page.locator("#signin button").click();
      await page.locator("#signin-error").waitFor({ state: "visible" });
      assert.match(
        await page.locator("#signin-error").innerText(),
        /not the administrator's password/,
      );
      await page.locator("#password").fill(password);
      await page.locator("#signin button").click();
      await page.locator("#app").waitFor({ state: "visible" });
      await page.locator("#stats .stat").first().waitFor({ state: "visible" });
      await checkReleaseFooter(page);
      assert.match(await page.locator("#stats").innerText(), /0\s*waiting/);
      mark("A wrong password was refused; the right one opened the overview.");

      // Prices and wallets.
      await go("settings");
      await page.locator('[data-stab="pricing"]').click();
      const field = (name) => page.locator(`#settings [name="${name}"]`);
      assert.equal(await field("PARK_FLOOR_PRICE").inputValue(), "20");
      assert.equal(await field("PARK_CAMPUS_PRICE").inputValue(), "100");
      assert.equal(await field("PARK_ALL_PRICE").inputValue(), "500");
      assert.equal(await field("PARK_BKASH").inputValue(), BKASH);
      assert.deepEqual(
        (await config()).wallets.map((wallet) => wallet.name),
        ["bKash"],
        "only the wallet with a number is offered",
      );
      await field("PARK_FLOOR_PRICE").fill("25");
      await field("PARK_NAGAD").fill(NAGAD);
      assert.equal(
        await page.locator("#settings-state").innerText(),
        "2 changes not saved.",
      );
      // What was written stays while other sections are used and refreshed.
      await go("overview");
      await page.locator("#refresh").click();
      await says(page, /Up to date/);
      await go("settings");
      await page.locator('[data-stab="pricing"]').click();
      assert.equal(await field("PARK_FLOOR_PRICE").inputValue(), "25");
      await saveSettings(
        /Price of one floor\s+BDT 20 → BDT 25/,
        /Nagad number/,
      );
      await saved(/saved and in force/);
      assert.equal(await page.locator("#settings-undo").isVisible(), false);
      const now = await config();
      assert.equal(now.plans.find((plan) => plan.id === "floor").price, 25);
      assert.deepEqual(now.wallets, [
        { name: "bKash", number: BKASH },
        { name: "Nagad", number: NAGAD },
      ]);
      // An add-on with no price is free and is not on sale. Priced, it is sold,
      // and a pass can include it.
      const onSale = async (id) =>
          (await config()).addons.find((addon) => addon.id === id),
        cart = page.locator('#addons tr[data-addon="cart"]');
      assert.equal(await onSale("cart"), undefined, "no price: free, not sold");
      assert.match(await cart.innerText(), /Campus cart/);
      await cart.locator('input:not([type="checkbox"])').fill("30");
      await cart.locator('input[data-plan="campus"]').check();
      await saveSettings(
        /Price of Campus cart\s+BDT 0 \(free\) → BDT 30/,
        /Comes with a campus pass\s+none → Campus cart/,
      );
      await saved(/saved and in force/);
      const sold = await config(),
        plan = (id) => sold.plans.find((item) => item.id === id);
      assert.equal((await onSale("cart")).price, 30);
      assert.deepEqual((await onSale("cart")).includedWith, ["campus"]);
      assert.deepEqual(plan("campus").includes, ["cart"]);
      assert.equal(plan("cart").price, 30);
      assert.equal(
        await cart.locator('input[data-plan="campus"]').isChecked(),
        true,
        "the tick is kept",
      );
      await shot("settings");
      mark(
        "An add-on with no price was free; given a price and ticked for the campus pass, it went on sale and came with that pass.",
      );
      // A wrong value is refused by the name it has on the page, its box takes
      // the keyboard again, and nothing changes.
      await field("PARK_ALL_PRICE").fill("lots");
      await saveSettings(/Price of every campus/);
      await page.locator("#modal-error").waitFor({ state: "visible" });
      assert.match(
        await page.locator("#modal-error").innerText(),
        /^Price of every campus must be a number/,
      );
      await page.keyboard.press("Escape");
      await modal.waitFor({ state: "hidden" });
      assert.equal(
        await field("PARK_ALL_PRICE").evaluate(
          (box) => box === document.activeElement && box.ariaInvalid,
        ),
        "true",
      );
      assert.equal(
        (await config()).plans.find((p) => p.id === "all").price,
        500,
      );
      await page.locator("#settings-undo").click();
      assert.equal(await field("PARK_ALL_PRICE").inputValue(), "500");
      await page.locator("#settings button[type=submit]").click();
      await says(page, /nothing to save/);
      mark(
        "A price and a wallet set on the page reached the visitors' checkout at once; a wrong value was refused by name.",
      );

      // A coupon, made and then edited in the dialog.
      await go("coupons");
      const couponRow = page.locator('#coupons tr[data-code="EID25"]');
      await page.locator("#add-coupon").click();
      await modal.waitFor({ state: "visible" });
      await modal.locator('[name="code"]').fill("x");
      await modal.locator('[name="value"]').fill("20");
      await page.locator("#modal-submit").click();
      await page.locator("#modal-error").waitFor({ state: "visible" });
      assert.match(
        await page.locator("#modal-error").innerText(),
        /3 to 20 letters and digits/,
        "a wrong entry is answered in the dialog, which stays open",
      );
      await modal.locator('[name="code"]').fill("eid25");
      await page.locator("#modal-submit").click();
      await saved(/^EID25 added/);
      assert.match(
        await couponRow.innerText(),
        /EID25\s+20%\s+Every pass\s+0\s+No end\s+On/,
      );
      await couponRow.locator("button", { hasText: "Edit" }).click();
      await modal.waitFor({ state: "visible" });
      assert.equal(await modal.locator('[name="code"]').isDisabled(), true);
      assert.equal(await modal.locator('[name="value"]').inputValue(), "20");
      await modal.locator('[name="value"]').fill("25");
      await shot("dialog");
      await page.locator("#modal-submit").click();
      await saved(/^EID25 saved/);
      assert.match(await couponRow.innerText(), /EID25\s+25%/);
      mark(
        "A coupon was made in the dialog, a wrong code was answered there, and an edit changed it.",
      );

      // Users: the park's own are only listed; one made here signs in, is
      // edited and is removed after a confirmation.
      await go("users");
      const addressed = siteOf("jute-mill").floors[1];
      const made = "karim" + randomBytes(2).toString("hex"),
        madePassword = randomBytes(6).toString("hex"),
        userRow = page.locator(`#users tr[data-user="${made}"]`);
      // A built-in account can be edited and removed like any other.
      const demoRow = page.locator('#users tr[data-user="demo"]');
      assert.match(
        await demoRow.innerText(),
        new RegExp(
          `demo\\s+—\\s+Built in(?:\\s+visitor){2}\\s+${FLOORS.length}\\b`,
        ),
      );
      await demoRow.locator("button", { hasText: "Edit" }).click();
      await modal.waitFor({ state: "visible" });
      assert.equal(
        await modal.locator('[name="floors"]').inputValue(),
        `1-${FLOORS.length}`,
      );
      await pickFloors(modal, FLOORS.slice(0, 2));
      await modal.locator('[name="password"]').fill("a-new-word");
      await page.locator("#modal-submit").click();
      await saved(/^demo saved/);
      assert.match(
        await demoRow.innerText(),
        /demo\s+—\s+Built in(?:\s+visitor){2}\s+2\s/,
      );
      assert.equal(
        await signs("demo", "demo"),
        401,
        "the old password is gone",
      );
      assert.equal(await signs("demo", "a-new-word"), 200);
      await demoRow.locator("button", { hasText: "Remove" }).click();
      await page.locator("#modal-submit").click();
      await saved(/^demo removed/);
      assert.equal(await demoRow.count(), 0);
      assert.equal(await signs("demo", "a-new-word"), 401);
      await page.locator("#add-user").click();
      await modal.waitFor({ state: "visible" });
      await modal.locator('[name="username"]').fill(made);
      await modal.locator('[name="password"]').fill(madePassword);
      await modal.locator('[name="email"]').fill("karim@example.com");
      await modal.locator('[name="phone"]').fill("01812-345678");
      await pickFloors(modal, [...FLOORS.slice(0, 3), addressed]);
      await modal.locator('[name="package"]').selectOption("student");
      await page.locator("#modal-submit").click();
      await saved(new RegExp(`^${made} added`));
      assert.match(await userRow.innerText(), /student\s+4\s+0/);
      assert.equal(await signs(made, madePassword), 200);
      await userRow.locator("button", { hasText: "Edit" }).click();
      await modal.waitFor({ state: "visible" });
      assert.equal(
        await modal.locator('[name="floors"]').inputValue(),
        `1-3,${addressed.id}`,
        "the named floor is recorded alongside the legacy grants",
      );
      assert.equal(
        await modal.locator('[name="phone"]').inputValue(),
        "+8801812345678",
      );
      await modal.locator('[name="name"]').fill("Karim Uddin");
      await pickFloors(modal, "all");
      await page.locator("#modal-submit").press("Enter");
      await saved(new RegExp(`^${made} saved`));
      assert.match(
        await userRow.innerText(),
        new RegExp(`student\\s+${FLOORS.length}\\s+0`),
      );
      assert.equal(
        await signs(made, madePassword),
        200,
        "the password is kept",
      );
      // Searching narrows the list.
      assert.match(
        await userRow.innerText(),
        /Karim Uddin\s+karim@example\.com\s+\+8801812345678/,
      );
      const remove = await userRow
          .locator("button", { hasText: "Remove" })
          .boundingBox(),
        table = await page.locator("#users").locator("xpath=..").boundingBox();
      assert.ok(
        remove.x + remove.width <= table.x + table.width,
        "the last button is in view beside the menu",
      );
      await page.locator("#user-search").fill("KARIM@");
      assert.equal(await page.locator("#users tbody tr").count(), 1);
      await userRow.locator("button", { hasText: "Remove" }).click();
      await modal.waitFor({ state: "visible" });
      assert.match(await modal.innerText(), /cannot be undone/);
      await page.locator("#modal-cancel").click();
      await modal.waitFor({ state: "hidden" });
      assert.equal(await userRow.count(), 1, "Cancel removes nothing");
      assert.equal(
        await focused(page),
        "Remove",
        "and gives the keyboard back",
      );
      await userRow.locator("button", { hasText: "Remove" }).click();
      await page.locator("#modal-submit").click();
      await saved(new RegExp(`^${made} removed`));
      assert.equal(await userRow.count(), 0);
      assert.equal(await signs(made, madePassword), 401);
      await page.locator("#user-search").fill("");
      mark(
        "A user made in the dialog signed in, was edited there, and was removed only after confirming.",
      );

      // A visitor, in a browser of their own, buys the campus pass with the
      // coupon; it shows on the overview and is verified after a confirmation.
      const context = await page.context().browser().newContext(),
        visitor = await context.newPage();
      await signIn(visitor, "weaver", "shuttle-pass");
      const bought = await visitor.evaluate(async () => {
        const response = await fetch("/api/access/purchase", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            plan: "campus",
            floor: 3,
            coupon: "EID25",
            mode: "Nagad",
            transaction: "7K2M9Q4X",
          }),
        });
        return response.json();
      });
      assert.equal(bought.price, 75, "25% off the campus pass");
      await go("overview");
      await page.locator("#refresh").click();
      const waiting = page.locator('#waiting tr[data-id="P0001"]');
      await waiting.waitFor();
      assert.match(await page.locator("#stats").innerText(), /1\s*waiting/);
      assert.match(
        await page.locator("#count-payments").textContent(),
        /^1 waiting/,
      );
      assert.match(
        await waiting.innerText(),
        /P0001\s+weaver\s+A campus\s+Works Tour park\s+BDT 75\s+with EID25\s+Nagad\s+7K2M9Q4X/,
      );
      await shot("overview");
      const grants = () =>
        visitor.evaluate(
          async () => (await (await fetch("/api/session")).json()).grants,
        );
      const local = siteOf("park").floors.map(({ id }) => id);
      const samples = (await config()).freeFloors;
      const before = await grants();
      assert.equal(
        before.filter((id) => local.includes(id)).length,
        10,
        "waiting is not access",
      );
      assert.deepEqual(
        before.filter((id) => !local.includes(id)).sort((a, b) => a - b),
        samples.filter((id) => !local.includes(id)).sort((a, b) => a - b),
      );
      await waiting.locator("button", { hasText: "Verify" }).click();
      await modal.waitFor({ state: "visible" });
      assert.match(
        await modal.innerText(),
        /Verify only if BDT 75 has arrived in your Nagad[\s\S]*cannot be changed back/,
      );
      // Enter pressed twice on Verify must not decide it: Cancel comes first.
      assert.equal(await focused(page), "Cancel");
      await page.locator("#modal-submit").click();
      await saved(/^P0001 verified/);
      assert.deepEqual(
        (await grants()).sort((a, b) => a - b),
        [...new Set([...local, ...samples])].sort((a, b) => a - b),
        "verified, the campus pass adds its floors to the park's samples",
      );
      assert.equal(await page.locator("#count-payments").isVisible(), false);
      await go("payments");
      assert.match(
        await page.locator("#payments tbody").innerText(),
        /Nothing is waiting/,
      );
      await page.locator('#payment-filter [data-state="verified"]').click();
      assert.match(
        await page.locator('#payments tr[data-id="P0001"]').innerText(),
        /Verified\s+until \d{1,2} \w{3,4} \d{4}/i,
      );
      await shot("payments");
      await context.close();
      mark(
        "A visitor's payment with the coupon appeared at the reduced price. Verification granted every floor at the purchased campus and preserved the sample floors.",
      );

      // Visitors: two visitors meet on a campus, one writes to the other and
      // the other reports them. The administrator sees both in the park, finds
      // the message, moves between the tabs by keyboard and opens the reported
      // visitor's messages from the report.
      const met = [];
      for (const [username, secret, x] of [
        ["visitor", "loom-pass", 0],
        ["weaver", "shuttle-pass", 2],
      ]) {
        const visitor = await page.context().browser().newContext();
        met.push(visitor);
        assert.ok(
          (
            await visitor.request.post(origin + "/api/login", {
              data: { username, password: secret },
            })
          ).ok(),
        );
        assert.ok(
          (
            await visitor.request.post(origin + "/api/presence", {
              data: {
                campus: "spinning",
                floor: 0,
                x,
                y: 0,
                z: 0,
                yaw: 0,
              },
            })
          ).ok(),
        );
      }
      const words = "Meet me at the dye house";
      assert.ok(
        (
          await met[0].request.post(origin + "/api/presence/say", {
            data: { to: "weaver", kind: "text", text: words },
          })
        ).ok(),
      );
      assert.ok(
        (
          await met[1].request.post(origin + "/api/presence/report", {
            data: { who: "visitor", text: "Asked me to leave the route" },
          })
        ).ok(),
      );
      await go("visitors");
      await page.waitForFunction(() =>
        /visitor[\s\S]*weaver/.test(
          document.querySelector("#online tbody").innerText,
        ),
      );
      assert.match(
        await page.locator("#online").innerText(),
        new RegExp(
          `${CAMPUSES.find(({ slug }) => slug === "spinning").name} · Grounds`,
        ),
      );
      await page.locator("#tab-online").focus();
      await page.keyboard.press("ArrowRight");
      assert.equal(
        await page.locator("#tab-messages").getAttribute("aria-selected"),
        "true",
      );
      await page.locator("#messages tbody", { hasText: words }).waitFor();
      await page.locator("#message-search").fill("no message says this");
      await page.locator("#messages td.empty").waitFor();
      await page.locator("#message-search").fill("dye house");
      await page.locator("#messages tbody", { hasText: words }).waitFor();
      assert.match(
        await page.locator("#messages-count").innerText(),
        /1 in all/,
      );
      await page.locator("#tab-reports").click();
      const report = page.locator("#reports tbody tr", {
        hasText: "Asked me to leave the route",
      });
      await report.getByRole("button", { name: "Their messages" }).click();
      assert.equal(await page.locator("#message-who").inputValue(), "visitor");
      assert.equal(await page.locator("#pane-messages").isVisible(), true);
      await shot("visitors");
      for (const visitor of met) await visitor.close();
      mark(
        "Two visitors met; the administrator saw both in the park, found the private message by its words, moved between the tabs with the arrow keys, and opened the reported visitor's messages from the report.",
      );

      await finish(page.context().browser(), mark);

      // Signed out, it is closed again. If the park does not answer, the page
      // does not pretend to be.
      await page.route("**/api/admin/logout", (route) => route.abort());
      await page.locator("#signout").click();
      await says(page, /may still be signed in/);
      assert.equal(await page.locator("#app").isVisible(), true);
      await page.unroute("**/api/admin/logout");
      await page.locator("#signout").click();
      await page.locator("#signin").waitFor({ state: "visible" });
      await page.reload();
      await page.locator("#signin").waitFor({ state: "visible" });
      assert.equal(await page.locator("#app").isVisible(), false);
      mark("Signed out, the page was closed again.");

      const { page: phone, errors } = await openPage(page.context().browser(), {
        touch: true,
        viewport: { width: 320, height: 720 },
      });
      try {
        await phone.goto(origin + "/admin");
        await checkReleaseFooter(phone);
        await phone.locator("#password").fill(password);
        await phone.locator("#signin button").tap();
        await phone.locator("#app").waitFor({ state: "visible" });
        const goPhone = async (view) => {
          if (await phone.locator("#side-menu-btn").isVisible())
            await phone.locator("#side-menu-btn").tap();
          await phone.locator(`.side [data-view="${view}"]`).tap();
        };
        await goPhone("users");
        await checkReleaseFooter(phone);
        await phone.locator("#add-user").tap();
        assert.equal(
          await phone.evaluate(() => document.documentElement.scrollWidth),
          320,
          "wide tables must scroll inside their panel",
        );
        const submit = phone.locator("#modal-submit");
        const box = await submit.boundingBox();
        assert.ok(
          box &&
            box.x >= 0 &&
            box.x + box.width <= 320 &&
            box.y >= 0 &&
            box.y + box.height <= 720,
          "the form actions stay onscreen",
        );
        await phone.screenshot({
          path: resolve(results, "admin-phone-form.png"),
        });
        const touchUser = made + "phone";
        await phone.locator('[name="username"]').fill(touchUser);
        await phone.locator('#modal [name="password"]').fill(madePassword);
        await pickFloors(phone.locator("#modal"), [addressed], true);
        await submit.tap();
        await phone.locator(`#users tr[data-user="${touchUser}"]`).waitFor();
        const login = await phone.request.post(origin + "/api/login", {
          data: { username: touchUser, password: madePassword },
        });
        assert.ok(login.ok());
        const floor = await phone.request.get(
          `${origin}/api/floors/${addressed.address}`,
        );
        assert.ok(floor.ok());
        assert.equal((await floor.json()).id, addressed.id);
        // Under a finger every section and control keeps its size.
        for (const view of VIEWS) {
          await goPhone(view);
          await phone.waitForFunction(
            () =>
              ![...document.querySelectorAll("[aria-busy]")].some((table) =>
                table.checkVisibility(),
              ),
          );
          assert.deepEqual(
            await phone.evaluate(faults),
            [],
            view + " by touch",
          );
        }
        // The Visitors tabs fit the phone, and a tap chooses one.
        await goPhone("visitors");
        await phone.locator("#tab-reports").tap();
        assert.equal(
          await phone.locator("#tab-reports").getAttribute("aria-selected"),
          "true",
        );
        assert.equal(
          await phone.evaluate(() => document.documentElement.scrollWidth),
          320,
          "the visitor tabs and tables stay inside the phone",
        );
        await phone.screenshot({
          path: resolve(results, "admin-phone-visitors.png"),
        });
        assert.deepEqual(errors, []);
        mark(
          "On a 320 px touch viewport, every section fitted a finger, the user form fit and a floor granted by address opened through the protected API.",
        );
      } finally {
        await phone.context().close();
      }
    },
    { asTyped: true },
  );
} finally {
  server.kill();
}
