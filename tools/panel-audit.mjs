// The information panel on a sewing machine in the Sample room: selected off
// the middle of the view, its tabs read, run, looked through, taken apart and
// put back, by mouse or finger, and closed and opened again by keyboard.
import assert from "node:assert/strict";
import { resolve } from "node:path";
import { lineHallOf } from "../core/line-layout.js";
import { STOREY_HEIGHT } from "../core/world.js";
import { siteOf } from "../shared/site.js";
import { floorRoute } from "./floor-route.mjs";
import { enterFloor } from "./floor-walk.mjs";
import {
  audit,
  openMore,
  origin,
  results,
  screenPoint,
  signIn,
  telemetry,
  waitFor,
} from "./kit.mjs";

const touch = process.argv.includes("--finger"),
  name = "panel" + (touch ? "-touch" : ""),
  site = siteOf("visitor-centre"),
  floor = site.floors.find((f) => f.code === "C23F6"),
  building = site.building(floor.division),
  hall = lineHallOf(building, floor),
  group = hall.groups.find((g) => /lockstitch/i.test(g.name)),
  machine = group.items.find(({ x }) => x > 0),
  PANEL = "#info-panel",
  TABS = ["About", "Stitch", "Care", "Learn"];

await audit(
  name,
  async ({ page, mark, report }) => {
    const press = (locator) => (touch ? locator.tap() : locator.click()),
      hit = (x, y) =>
        touch ? page.touchscreen.tap(x, y) : page.mouse.click(x, y),
      shot = (label) =>
        page.screenshot({
          path: resolve(results, `${name}-${label}.jpg`),
          quality: 88,
        }),
      tab = (title) => page.locator(`${PANEL} [role=tab]`, { hasText: title }),
      control = (id) => page.locator(`${PANEL} [data-control="${id}"]`),
      state = async () => (await telemetry(page)).panel;
    if (touch)
      await page.addInitScript(() =>
        Object.defineProperty(navigator, "hardwareConcurrency", { value: 2 }),
      );
    report.quality = touch ? "auto" : "high";
    await page.route("**/api/config", async (route) => {
      const response = await route.fetch(),
        config = await response.json();
      await route.fulfill({
        response,
        json: {
          ...config,
          render: { ...config.render, quality: report.quality },
        },
      });
    });
    page.on("console", (message) => {
      if (
        message.type() === "error" &&
        message.text().startsWith("Factory initialization failed")
      )
        report.startup = message.text();
    });
    await signIn(page, "demo", "demo", {
      touch,
      url: `${origin}/?campus=${site.slug}&floor=${floor.code}`,
    });
    const route = floorRoute(site, floor),
      { aim, walk } = await enterFloor(page, { site, floor, touch });
    const x = building.x + machine.x,
      z = building.z + machine.z,
      head = [x - 0.1, floor.level * STOREY_HEIGHT + 0.93, z + 0.04];
    const { position } = await telemetry(page);
    // Approach from inside the sewing room. Its front partition blocks
    // the view from the cross aisle even where the floor is clear.
    const legs = route.path([position[0], position[2]], [x, z - 1.2]);
    assert.ok(legs, "open walk to the lockstitch station");
    for (const leg of legs) await walk(...leg);
    await aim(...head, 0.09);
    await shot("before");
    const pixel = await screenPoint(page, ...head);
    assert.ok(
      Math.abs(pixel[0] - page.viewportSize().width / 2) > 8,
      "off centre",
    );
    await hit(...pixel);
    await waitFor(page, (t) => t.panel?.view === "object", null, 15000);
    await page.waitForTimeout(900);
    assert.equal((await state()).tab, "glance");
    assert.deepEqual(
      await page.locator(`${PANEL} [role=tab]`).allTextContents(),
      TABS,
    );
    // Every tab is in sight at once, and nothing of the panel is off screen.
    const fits = await page.evaluate(() => {
      const strip = document.querySelector("#info-panel .talk-tabs"),
        box = document.querySelector("#info-panel").getBoundingClientRect();
      return {
        strip: strip.scrollWidth <= strip.clientWidth + 5,
        inside:
          box.left >= 0 &&
          box.top >= 0 &&
          box.right <= innerWidth &&
          box.bottom <= innerHeight,
        share: (box.width * box.height) / (innerWidth * innerHeight),
      };
    });
    assert.ok(fits.strip, "every tab is in sight");
    assert.ok(fits.inside, "the panel is on the screen");
    report.share = +fits.share.toFixed(3);
    // The machine itself is beside the panel, not under it.
    const seen = await screenPoint(page, ...head),
      over = await page.evaluate(
        ([x, y]) => document.elementFromPoint(x, y)?.tagName,
        seen,
      );
    assert.equal(over, "CANVAS", "the machine is in plain view");
    assert.equal(await page.locator("#prompt").isVisible(), false);
    async function checkRows(label) {
      const rows = await page
        .locator(PANEL + " .info-tools:not([hidden]) input")
        .evaluateAll((inputs) =>
          inputs.map((input) => {
            const box = input.getBoundingClientRect();
            const label = input.previousElementSibling.getBoundingClientRect();
            return {
              x: box.left,
              y: box.top,
              width: box.width,
              height: box.height,
              labelTop: label.top,
              labelBottom: label.bottom,
              value: input.getAttribute("aria-valuetext"),
            };
          }),
        );
      const panel = await page.locator(PANEL).boundingBox();
      assert.equal(rows.length, 3);
      rows.forEach((row, i) => {
        // A finger needs 44 px; with a mouse the rows sit closer together.
        assert.ok(
          row.width >= panel.width * 0.9 && row.height >= (touch ? 44 : 30),
        );
        assert.ok(
          row.labelTop >= row.y &&
            row.labelBottom <= row.y + row.height / 2 &&
            row.value,
        );
        assert.ok(
          row.x + row.width <= panel.x + panel.width &&
            row.y + row.height <= panel.y + panel.height,
        );
        if (i) assert.ok(row.y >= rows[i - 1].y + rows[i - 1].height);
      });
      report[label + "Rows"] = rows;
    }
    await checkRows(touch ? "landscape" : "desktop");
    async function touchLayout(label) {
      const positions = await page.evaluate((portrait) => {
        const [pad, atlas, panel] = [
          "#move-stick",
          "#open-minimap",
          "#info-panel",
        ].map((id) => {
          const el = document.querySelector(id),
            b = el.getBoundingClientRect();
          if (portrait && id !== "#info-panel") {
            if (getComputedStyle(el).visibility !== "hidden")
              throw Error(id + " still visible");
          } else if (
            !el.contains(
              document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2),
            )
          )
            throw Error(id + " covered");
          return { left: b.left, right: b.right, top: b.top, bottom: b.bottom };
        });
        return { pad, atlas, panel, width: innerWidth, height: innerHeight };
      }, label === "portrait");
      const { pad, atlas, panel, width } = positions;
      assert.ok(width - panel.right < 16 && panel.right <= width);
      if (label === "portrait") {
        assert.ok(
          atlas.bottom <= pad.top &&
            pad.top - atlas.bottom <= 12 &&
            panel.top < atlas.top &&
            panel.bottom >= pad.bottom &&
            positions.height - panel.bottom === 10,
        );
        assert.ok(
          Math.abs(atlas.left + atlas.right - pad.left - pad.right) < 2,
        );
      } else {
        assert.ok(
          atlas.left >= pad.right &&
            atlas.left - pad.right <= 12 &&
            panel.left >= atlas.right,
        );
        assert.ok(Math.abs(atlas.bottom - pad.bottom) < 2);
      }
      report[label] = positions;
    }
    if (touch) await touchLayout("landscape");
    await shot("glance");
    mark(
      `Selected a lockstitch machine by ${touch ? "touch" : "mouse"}: it opened on About, beside the machine.`,
    );

    // A single press from rest must show the cycle through the covers.
    await press(control("xray"));
    await waitFor(
      page,
      (t) => t.panel?.inspection?.xray && t.panel.inspection.running,
    );
    await shot("live-start");
    const first = (await state()).inspection.turn;
    await waitFor(
      page,
      (t, start) => (t.panel.inspection.turn - start + 1) % 1 > 0.22,
      first,
    );
    await shot("live-motion");
    await press(control("run"));
    await waitFor(page, (t) => !t.panel?.inspection?.running);
    const paused = (await state()).inspection.turn;
    await page.waitForTimeout(650);
    assert.equal((await state()).inspection.turn, paused);
    await press(control("xray"));
    await waitFor(
      page,
      (t) => !t.panel.inspection.xray && !t.panel.inspection.running,
    );

    const range = (id) => page.locator(`${PANEL} [data-range="${id}"]`),
      slide = async (id, ratio) => {
        const box = await range(id).boundingBox();
        assert.ok(box && box.height >= (touch ? 44 : 30) && box.width >= 60);
        const y = box.y + box.height / 2;
        const x = box.x + box.width * ratio;
        if (touch) await hit(x, y);
        else {
          await page.mouse.move(box.x + 10, y);
          await page.mouse.down();
          await page.mouse.move(x, y, { steps: 4 });
          await page.mouse.up();
        }
        return Number(await range(id).inputValue());
      };
    const half = await slide("apart", 0.5);
    assert.ok(half >= 40 && half <= 60);
    await waitFor(page, (t, p) => t.panel.inspection.apart === p / 100, half);
    assert.ok(await control("run").isDisabled());
    await shot("half");
    if (touch) {
      const original = page.viewportSize();
      const initial = await telemetry(page);
      await page.setViewportSize({ width: 390, height: 844 });
      await page.waitForFunction(
        () =>
          document.querySelector("#info-panel").getBoundingClientRect()
            .bottom ===
          innerHeight - 10,
      );
      await waitFor(
        page,
        (t, old) => Math.abs(t.heading - old) > 0.15 && t.fieldOfView > 80,
        initial.heading,
        8000,
      );
      await page.waitForTimeout(450);
      for (const id of ["run", "xray", "apart"]) {
        const box = await range(id).boundingBox();
        assert.ok(
          box &&
            box.height >= 44 &&
            box.x >= 0 &&
            box.x + box.width <= 390 &&
            box.y + box.height <= 844,
        );
      }
      await touchLayout("portrait");
      await checkRows("portrait");
      const [px, py] = await screenPoint(page, ...head);
      assert.ok(
        px > 0 && px < 390 && py > 110 && py < report.portrait.panel.top - 40,
        "selected head above the portrait panel",
      );
      report.rotation = {
        before: initial.heading,
        after: (await telemetry(page)).heading,
        head: [px, py],
      };
      await shot("portrait");
      await page.setViewportSize(original);
      await waitFor(
        page,
        (t, old) => Math.abs(t.heading - old) < 0.01 && t.fieldOfView < 67,
        initial.heading,
        8000,
      );
      await page.waitForTimeout(450);
    }
    await range("apart").focus();
    await page.keyboard.press("ArrowRight");
    assert.equal(Number(await range("apart").inputValue()), half + 1);
    await page.keyboard.press("Home");
    await waitFor(
      page,
      (t) => t.panel.inspection.apart === 0 && !t.panel.inspection.running,
    );
    const speed = await slide("run", 0.76);
    assert.ok(speed > 1 && speed <= 2);
    const veil = await slide("xray", 0.54);
    await waitFor(
      page,
      (t, [s, v]) =>
        t.panel.inspection.speed === s &&
        t.panel.inspection.transparency === v &&
        !t.panel.inspection.running,
      [speed, veil],
    );
    await press(control("run"));
    await waitFor(page, (t) => t.panel.inspection.running);
    await shot("adjusted");
    await press(control("run"));
    await press(control("xray"));
    await waitFor(
      page,
      (t) => !t.panel.inspection.running && !t.panel.inspection.xray,
    );
    mark(
      "Adjusted separation, transparency and cycle speed, then rejoined with the keyboard.",
    );
    await press(tab("Stitch"));
    await press(control("run"));
    await waitFor(
      page,
      (t, old) => t.panel.inspection.running && t.panel.inspection.turn !== old,
      paused,
    );
    await shot("run");
    await press(control("xray"));
    await waitFor(
      page,
      (t) => t.panel.inspection.xray && t.panel.inspection.running,
    );
    await press(page.locator(`${PANEL} .info-rail button`).nth(2));
    await page.waitForTimeout(500);
    const held = (await state()).inspection;
    assert.deepEqual(
      [held.running, held.xray, held.lit],
      [false, true, "Rotary hook"],
    );
    assert.equal(await control("run").getAttribute("aria-pressed"), "false");
    await shot("xray");
    mark(
      "X-ray started from rest, paused and resumed. Step 3 stopped the hook at the loop.",
    );

    await press(control("apart"));
    await waitFor(page, (t) => t.panel?.inspection?.apart === 1, null, 8000);
    assert.ok((await state()).inspection.names >= 9);
    assert.equal(await control("run").isDisabled(), true);
    await page.waitForTimeout(300);
    await shot("apart");
    await press(page.locator(`${PANEL} .info-parts button`).first());
    await waitFor(
      page,
      (t) => t.panel?.inspection?.lit === "Thread tension and take-up spring",
      null,
      3000,
    );
    await press(control("apart"));
    await waitFor(page, (t) => t.panel?.inspection?.apart === 0, null, 8000);
    await control("run").waitFor();
    assert.equal(await control("run").isEnabled(), true);
    mark("Took it apart, lit one part from the list, and put it together.");

    for (const title of ["Care", "Learn"]) {
      await press(tab(title));
      await shot(title.toLowerCase().replace(" ", "-"));
    }
    // By keyboard: along the tabs, out, and back in from the view.
    await tab("Learn").focus();
    await page.keyboard.press("Home");
    await waitFor(page, (t) => t.panel?.tab === "glance", null, 3000);
    assert.equal(await tab("About").getAttribute("aria-selected"), "true");
    await page.keyboard.press("ArrowRight");
    await waitFor(page, (t) => t.panel?.tab === "use", null, 3000);
    assert.equal(await tab("Stitch").getAttribute("aria-selected"), "true");
    await page.keyboard.press("Escape");
    await waitFor(page, (t) => !t.panel && t.fieldOfView > 65.8);
    await shot("closed");
    if (touch) {
      const original = page.viewportSize();
      await page.setViewportSize({ width: 390, height: 844 });
      for (const id of ["#open-minimap", "#move-stick"]) {
        await page.locator(id).tap({ trial: true, timeout: 5000 });
      }
      await shot("restored");
      await page.setViewportSize(original);
      await page.waitForTimeout(450);
    }
    await aim(...head);
    await page.keyboard.press("e");
    await waitFor(page, (t) => t.panel?.view === "object", null, 8000);
    if (touch) {
      const original = page.viewportSize();
      const start = (await telemetry(page)).heading;
      await page.mouse.move(250, 155);
      await page.mouse.down();
      await page.mouse.move(332, 160, { steps: 6 });
      await page.mouse.up();
      await waitFor(
        page,
        (t, h) => Math.abs(t.heading - h) > 0.03,
        start,
        5000,
      );
      // The view is still catching up with the finger when it is lifted.
      await page.waitForTimeout(600);
      const turned = (await telemetry(page)).heading;
      await page.setViewportSize({ width: 390, height: 844 });
      await page.waitForTimeout(600);
      report.manualTurn = [start, turned, (await telemetry(page)).heading];
      assert.ok(Math.abs(report.manualTurn[2] - turned) < 0.001);
      await page.setViewportSize(original);
      await page.waitForTimeout(450);
    }
    await page.locator("#world canvas").first().focus();
    await page.keyboard.press("Escape");
    await waitFor(page, (t) => !t.panel);
    mark(
      "Moved along the tabs, closed, opened and closed again by keyboard. The machine stood as before.",
    );
    // Leave the machine running and use the real route to the landing.
    // Leaving the floor must clear the object even when Atlas has focus.
    await aim(...head);
    await page.keyboard.press("e");
    await waitFor(page, (t) => t.panel?.view === "object");
    await press(tab("Stitch"));
    await press(control("run"));
    await waitFor(page, (t) => t.panel?.inspection?.running);
    await press(page.locator("#open-minimap"));
    await openMore(page, { touch });
    await press(page.locator("#return-landing"));
    await waitFor(
      page,
      (t, id) => t.floor !== id && t.events["floor:left"] && !t.panel,
      floor.id,
    );
    await shot("landing");
    mark(
      "Leaving the floor while running removed the old machine from the panel.",
    );
    route.dispose();
    const { calls, triangles } = await telemetry(page);
    report.scene = { calls, triangles };
  },
  { touch },
);
