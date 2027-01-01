import assert from "node:assert/strict";
import { resolve } from "node:path";
import {
  audit,
  logOutFromLanding,
  origin,
  results,
  telemetry,
  waitFor,
  enterPark,
} from "./kit.mjs";

const touch = process.argv.includes("--finger"),
  name = touch ? "spinning-flow-touch" : "spinning-flow";
const click = (page, selector) =>
  touch ? page.locator(selector).tap() : page.locator(selector).click();

await audit(
  name,
  async ({ page, mark, report }) => {
    const response = await page.request.get(origin + "/api/campuses/spinning"),
      detail = await response.json();
    assert.equal(response.status(), 200);
    const floors = detail.buildings.flatMap((building) => building.floors),
      expected = [
        ["C1F1", "Bale receiving and weighing"],
        ["C1F3", "Raw cotton and staple bale godown"],
        ["C1F5", "Spinning shed: laydown to twisting"],
      ];
    for (const [code, title] of expected) {
      const floor = floors.find((item) => item.code === code);
      assert.ok(floor, `${code} is listed in the spinning catalogue`);
      assert.equal(floor.name, title);
      assert.ok(floor.register && floor.register.kind);
    }
    report.measurements = {
      floors: expected.map(([code]) => {
        const floor = floors.find((item) => item.code === code);
        return {
          code,
          machines: floor.register.machines?.length ?? 0,
          equipment: floor.register.equipment.length,
          roles: floor.register.people.length,
          records: floor.register.records.length,
        };
      }),
    };
    await page.goto(origin + "/?campus=spinning");
    await logOutFromLanding(page);
    await click(page, "#open-signin");
    await page.locator("#username").fill("demo");
    await page.locator("#password").fill("demo");
    await click(page, "#enter");
    await enterPark(page, { touch });
    await waitFor(page, (state) => state.calls > 0);
    await page.goto(origin + "/?campus=spinning&floor=C1F1&visit=continue");
    await page.locator("#go-to-door").waitFor();
    await click(page, "#go-to-door");
    await waitFor(page, (state) => state.events["door:arrived"] === 1);
    const { width, height } = page.viewportSize();
    await (touch
      ? page.touchscreen.tap(width / 2 + 9, height / 2 + 5)
      : page.mouse.click(width / 2 + 9, height / 2 + 5));
    await waitFor(
      page,
      (state) => state.card.last === "granted" && !state.card.busy,
    );
    await page.keyboard.down("ArrowUp");
    await waitFor(
      page,
      (state, id) => state.floor === id && state.walkingSpeed < 0.03,
      floors.find((item) => item.code === "C1F1").id,
    );
    await page.keyboard.up("ArrowUp");
    await page.screenshot({ path: resolve(results, `${name}-receiving.png`) });
    assert.equal(
      (await telemetry(page)).floor,
      floors.find((item) => item.code === "C1F1").id,
    );
    mark("Entered C1F1 receiving through its floor security check.");
    for (const code of ["C1F3", "C1F5"]) {
      await page.goto(
        origin + `/?campus=spinning&floor=${code}&visit=continue`,
      );
      await page.locator("#go-to-door").waitFor();
      await click(page, "#go-to-door");
      await waitFor(page, (state) => state.events["door:arrived"] >= 1);
      await (touch
        ? page.touchscreen.tap(width / 2 + 9, height / 2 + 5)
        : page.mouse.click(width / 2 + 9, height / 2 + 5));
      await waitFor(
        page,
        (state) => state.card.last === "granted" && !state.card.busy,
      );
      await page.keyboard.down("ArrowUp");
      await waitFor(
        page,
        (state, id) => state.floor === id,
        floors.find((item) => item.code === code).id,
      );
      await page.keyboard.up("ArrowUp");
      assert.equal(
        (await telemetry(page)).floor,
        floors.find((item) => item.code === code).id,
      );
      await page.screenshot({ path: resolve(results, `${name}-${code}.png`) });
      mark(`Entered ${code} through its floor security check.`);
    }
  },
  { touch },
);
