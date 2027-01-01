import assert from "node:assert/strict";
import { resolve } from "node:path";
import { WORLD } from "../core/world.js";
import {
  chooseFloor,
  audit,
  origin,
  pickFloor,
  results,
  telemetry,
  waitFor,
  logOutFromLanding,
  enterPark,
} from "./kit.mjs";

const touch = process.argv.includes("--finger"),
  name = touch ? "campus-process-links-touch" : "campus-process-links",
  sender = WORLD.floorAtSection("spinning/finished-goods-despatch"),
  receiver = WORLD.floorAtSection("woven-fabric-mill/yarn-receiving"),
  transfer = '[data-campus-transfer="spun-yarn-to-weaving"]',
  press = (locator, options) =>
    touch ? locator.tap(options) : locator.click(options);

async function chooseSender(map) {
  const search = map.locator("[data-map-search]");
  await press(search);
  await search.fill("spinning");
  await press(map.locator('[data-pick-campus="spinning"]'));
  await pickFloor(map, sender, press);
}

async function enter(page, username, password) {
  await logOutFromLanding(page);
  await press(page.locator("#open-signin"));
  await page.locator("#username").fill(username);
  await page.locator("#password").fill(password);
  await press(page.locator("#enter"));
  await enterPark(page, { touch });
  await waitFor(page, (t) => t.position.length === 3);
  await press(page.locator("#open-minimap"));
}

async function leave(page) {
  await press(page.locator("#closemap"));
  await press(page.locator("#id-card"));
  await press(page.locator("#menu-signout"));
  await page.locator("#open-signin").waitFor();
}

const selectLocalSender = (page) => chooseFloor(page, sender, { touch });

async function assertSelection(map, floor) {
  const building = WORLD.buildings[floor.division - 1],
    campus = WORLD.campusById(floor.campus),
    title = map.locator("[data-map-title]");
  await map.locator('[data-map-drawing]:not([data-moving="true"])').waitFor();
  assert.equal(await title.textContent(), floor.name);
  assert.equal(
    await title.evaluate((el) => document.activeElement === el),
    true,
  );
  assert.equal(
    await map.locator("[data-map-search]").getAttribute("data-location"),
    campus.slug,
  );
  assert.match(
    await map.locator("[data-map-caption]").textContent(),
    new RegExp(
      `^${building.code} · ${floor.code} · Storey ${floor.level + 1}$`,
    ),
  );
}

await audit(
  name,
  async ({ page, mark }) => {
    let regional = true,
      transfers = true;
    if (touch) {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.addInitScript(() => {
        Object.defineProperty(navigator, "hardwareConcurrency", { value: 2 });
      });
    }
    await page.route("**/api/config", async (route) => {
      const response = await route.fetch(),
        config = await response.json();
      config.render.quality = touch ? "auto" : "high";
      config.features["regional-travel"] = regional;
      config.features["campus-process-links"] = transfers;
      await route.fulfill({ response, json: config });
    });

    const requests = [];
    page.on("request", (request) =>
      requests.push(new URL(request.url()).pathname),
    );
    const home = page.locator("#home-map .campus-explorer"),
      map = page.locator("#atlas-map .campus-explorer"),
      local = page.locator(`#links ${transfer}`),
      mapTransfer = map.locator(transfer),
      visit = map.locator("[data-map-visit]"),
      frame = (stage) =>
        page.screenshot({ path: resolve(results, `${name}-${stage}.png`) });

    // The sender is local only to a visitor standing on the spinning campus;
    // a public visit starts at the visitor centre.
    await page.goto(`${origin}/?campus=spinning`);
    await chooseSender(home);
    await assertSelection(home, sender);
    assert.equal(
      await home.locator(`${transfer}, [data-map-visit]`).count(),
      0,
    );
    mark(
      "The public map framed the source floor without a transfer or car control.",
    );

    await enter(page, "visitor", "loom-pass");
    assert.ok(
      (
        await (await page.request.get(`${origin}/api/session`)).json()
      ).grants.includes(receiver.id),
    );
    const start = await telemetry(page);
    // The sender's register fails once, when its floor is first opened.
    await page.route("**/api/campuses/spinning", (route) => route.abort(), {
      times: 1,
    });
    await selectLocalSender(page);
    const retry = map.getByRole("button", { name: "Retry register" });
    await retry.waitFor();
    await local.waitFor();
    await press(retry);
    // A shared shed lists every section's register; the sender's despatch
    // section is among them.
    await map.locator(".section-register").first().waitFor();
    assert.ok(
      (await map.locator(".section-register").allInnerTexts()).some((text) =>
        /despatch/i.test(text),
      ),
    );
    await local.waitFor();
    assert.match(
      await local.textContent(),
      /Material transfer to Woven fabric/,
    );
    assert.match(
      await local.textContent(),
      /Packed yarn in cartons or on pallets · Covered van · Park design route/,
    );
    assert.equal(await page.locator("#linktype").inputValue(), "register");
    await frame("local-outgoing");

    const box = await local.boundingBox();
    await press(local, {
      position: { x: box.width * 0.35, y: box.height * 0.56 },
    });
    await assertSelection(map, receiver);
    assert.equal(await page.locator("#links").isVisible(), false);
    assert.match(
      await mapTransfer.textContent(),
      /Material transfer from Cotton spinning/,
    );
    assert.match(
      await map.locator("[data-map-content]").textContent(),
      /On your pass\. Visit this campus to see inside/,
    );
    assert.equal(await visit.textContent(), "Go there");
    assert.equal(
      await map
        .locator("[data-section], [data-interior-status], [data-floor-cutaway]")
        .count(),
      0,
    );
    assert.equal(
      requests.some(
        (path) =>
          path === `/api/floors/${receiver.id}` ||
          path.startsWith("/api/campuses/woven-fabric-mill"),
      ),
      false,
    );
    const still = await telemetry(page);
    assert.deepEqual(still.position, start.position);
    assert.equal(still.floor, start.floor);
    assert.equal(still.waypoint, start.waypoint);
    assert.equal(still.regional, start.regional);
    await frame("remote-incoming");
    mark(
      "Local Links opened the exact exterior destination without fetching it, moving the visitor or calling the car.",
    );

    if (touch) await press(mapTransfer);
    else await mapTransfer.press("Enter");
    await assertSelection(map, sender);
    // A shared shed lists every section's register; the sender's despatch
    // section is among them.
    await map.locator(".section-register").first().waitFor();
    assert.ok(
      (await map.locator(".section-register").allInnerTexts()).some((text) =>
        /despatch/i.test(text),
      ),
    );
    await mapTransfer.waitFor();
    await press(mapTransfer);
    await assertSelection(map, receiver);
    mark(
      "The map traced back to the sender, whose transfer had stayed visible through a register failure and retry.",
    );

    await leave(page);
    regional = false;
    await page.reload();
    await enter(page, "weaver", "shuttle-pass");
    await selectLocalSender(page);
    assert.match(
      await page.locator("#links").textContent(),
      /Locked\. The card reader at its door offers a pass/,
    );
    await press(local);
    await assertSelection(map, receiver);
    await mapTransfer.waitFor();
    assert.equal(await visit.count(), 0);
    mark(
      "A locked source still exposed the transfer, and the regional switch hid the separate car control.",
    );

    await leave(page);
    transfers = false;
    await page.reload();
    await enter(page, "weaver", "shuttle-pass");
    await selectLocalSender(page);
    assert.equal(await local.count(), 0);
    assert.equal(await page.locator("#linktype").inputValue(), "register");
    await chooseSender(map);
    await assertSelection(map, sender);
    assert.equal(await mapTransfer.count(), 0);
    mark(
      "The transfer switch hid both rows while the register-order directory remained available.",
    );
  },
  { touch },
);
