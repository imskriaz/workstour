import assert from "node:assert/strict";
import { resolve } from "node:path";
import { PUBLIC_CAMPUSES } from "../shared/campus.js";
import { audit, openPage, origin, results } from "./kit.mjs";

// Observe the actual scene, without adding debug state to the public page.
function observeViewer() {
  const events = (window.__THREE_DEVTOOLS__ = new EventTarget());
  events.addEventListener("observe", ({ detail: renderer }) => {
    if (!renderer.isWebGLRenderer) return;
    const render = renderer.render;
    renderer.render = function (scene, camera, ...args) {
      if (renderer.domElement.closest(".cap-media"))
        window.preview = { renderer, scene, camera };
      return render.call(this, scene, camera, ...args);
    };
  });
}

async function checkLayout(host, touch) {
  const problems = await host.evaluate((el, touch) => {
    const bounds = el.getBoundingClientRect();
    const issues = [];
    const boxes = [];
    for (const control of el.querySelectorAll("button, input, select, a")) {
      const box = control.getBoundingClientRect();
      if (!box.width || !box.height) continue;
      const label = control.getAttribute("aria-label") || control.innerText;
      if (touch && box.height < 43.99) issues.push(label + " too short");
      if (parseFloat(getComputedStyle(control).fontSize) < 12)
        issues.push(label + " too small");
      if (
        box.top < bounds.top - 1 ||
        box.bottom > bounds.bottom + 1 ||
        box.left < bounds.left - 1 ||
        box.right > bounds.right + 1
      )
        issues.push(label + " clipped");
      for (const other of boxes) {
        if (
          Math.min(box.right, other.right) - Math.max(box.left, other.left) >
            1 &&
          Math.min(box.bottom, other.bottom) - Math.max(box.top, other.top) > 1
        )
          issues.push(label + " overlaps " + other.label);
      }
      boxes.push({ ...box.toJSON(), label });
    }
    return issues;
  }, touch);
  assert.deepEqual(problems, []);
}

async function operate(host, press) {
  const selector = host.locator("select"),
    run = host.locator('[data-control="run"]'),
    apart = host.locator('[data-control="apart"]'),
    spread = host.locator('[data-range="apart"]'),
    feedback = host.locator(".viewer-feedback");
  const labels = await selector.locator("option").allTextContents();
  assert.equal(labels.length, 3);
  for (const [index, name] of [
    "lockstitch",
    "overlock",
    "flatlock",
  ].entries()) {
    assert.ok(labels[index].toLowerCase().includes(name));
    if (index) await selector.selectOption({ index });
    assert.equal(await run.getAttribute("aria-pressed"), "false");
    await press(run);
    await host.locator('[data-range="run"]').press("End");
    assert.equal(await host.locator('[data-range="run"]').inputValue(), "2");
    await press(apart);
    assert.match(await feedback.innerText(), /stop the machine first/i);
    assert.equal(await run.getAttribute("aria-pressed"), "true");
    await spread.press("End");
    assert.equal(await spread.inputValue(), "0");
    await press(run);
    await spread.press("End");
    assert.equal(await spread.inputValue(), "100");
    await press(run);
    assert.match(await feedback.innerText(), /join.*first/i);
    assert.equal(await run.getAttribute("aria-pressed"), "false");
    await spread.press("Home");
    await press(host.locator('[data-control="xray"]'));
    assert.ok(
      Number(await host.locator('[data-range="xray"]').inputValue()) > 0,
    );
  }
}

async function checkPageInput(canvas, press) {
  assert.equal(
    await canvas.evaluate((el) => getComputedStyle(el).touchAction),
    "pan-y",
  );
  const wheel = () =>
    canvas.evaluate(
      (el) =>
        !el.dispatchEvent(
          new WheelEvent("wheel", {
            cancelable: true,
            bubbles: true,
            deltaY: -90,
          }),
        ),
    );
  assert.equal(await wheel(), false, "wheel scrolls page before engagement");
  await press(canvas, { position: { x: 52, y: 64 } });
  assert.equal(await wheel(), true, "wheel zooms after a tap");
}

async function trace(host, press) {
  const steps = host.locator("[data-step]");
  assert.equal(await steps.count(), 7);
  const active = () =>
    host.locator('[data-step][aria-pressed="true"]').getAttribute("data-step");
  for (const i of [6, 5, 4, 3, 2, 1, 0]) {
    await press(steps.nth(i));
    assert.equal(await active(), String(i));
  }
  await press(host.getByRole("button", { name: "Next", exact: true }));
  assert.equal(await active(), "1");
  await press(host.getByRole("button", { name: "Back", exact: true }));
  assert.equal(await active(), "0");
}

async function park(host, press) {
  const campus = PUBLIC_CAMPUSES.find((c) => c.slug === "spinning");
  await press(host.locator(`[data-campus="${campus.slug}"] .map-campus-hit`));
  const label = host.locator(".cap-map-label");
  assert.ok(
    (await label.innerText()).includes(campus.floors.length + " floor"),
  );
  assert.equal(
    await label.locator("a").getAttribute("href"),
    "/library/campus/" + campus.slug,
  );
}

async function crew(host, press) {
  const caption = host.locator(".showcase-caption");
  const people = host.locator("[data-step]");
  assert.equal(await people.count(), 3);
  for (let i = 2; i >= 0; i--) {
    await press(people.nth(i));
    assert.equal(await people.nth(i).getAttribute("aria-pressed"), "true");
    const answers = new Set();
    for (const name of [
      "What comes in?",
      "What's next?",
      "Staying safe?",
      "Your job?",
    ]) {
      await press(host.getByRole("button", { name, exact: true }));
      const answer = await caption.innerText();
      assert.ok(answer.length > 12 && !answer.includes("undefined"), answer);
      answers.add(answer);
    }
    assert.equal(answers.size, 4);
  }
}

async function watch(host, press, mark) {
  const caption = host.locator(".showcase-caption");
  const places = host.locator("[data-step]");
  assert.equal(await places.count(), 4);
  for (const i of [3, 2, 1]) {
    await press(places.nth(i));
    assert.equal(await places.nth(i).getAttribute("aria-pressed"), "true");
  }
  // The person the camera looks at stands in the middle: press them.
  await host.page().waitForTimeout(1500);
  await press(host.locator("canvas"));
  assert.match(await caption.innerText(), /^Sewing operator, working at /);
  await press(places.first());
  await host.page().waitForTimeout(1500);
  const counters = await host.evaluate(() => {
    const { renderer, scene } = window.preview;
    const { calls, triangles } = renderer.info.render;
    let operators = 0;
    scene.traverseVisible((object) => {
      if (object.userData.contact?.job === "operator") operators++;
    });
    return { calls, triangles, operators, ...renderer.info.memory };
  });
  assert.ok(counters.triangles > 0 && counters.operators > 30);
  mark("Sewing hall " + JSON.stringify(counters));
}

await audit("visit-preview", async ({ page, mark }) => {
  for (const [width, height] of [
    [1152, 720],
    [390, 844],
    [844, 390],
  ]) {
    const touch = width !== 1152;
    const { page: p, errors } = await openPage(page.context().browser(), {
      touch,
      viewport: { width, height },
    });
    const size = width + "x" + height;
    const press = (el, options) =>
      touch ? el.tap(options) : el.click(options);
    const shot = (mode) =>
      resolve(results, "visit-preview-" + size + "-" + mode + ".png");
    try {
      p.setDefaultTimeout(15000);
      await p.addInitScript(observeViewer);
      await p.emulateMedia({ reducedMotion: "reduce" });
      await p.goto(origin + "/");
      await p.waitForTimeout(1500);
      for (const [mode, exercise] of Object.entries({
        operate,
        trace,
        watch,
        crew,
        park,
      })) {
        const tab = p.locator("#cap-tab-" + mode);
        await p.locator("#signin-dialog").evaluate((dialog) => {
          if (dialog.open) dialog.close();
        });
        await press(tab);
        const host = p.locator("#cap-panel-" + mode + " .cap-media");
        await host
          .locator(mode === "park" ? ".cap-live-map-svg" : "canvas")
          .waitFor();
        await host.scrollIntoViewIfNeeded();
        assert.equal(await tab.getAttribute("aria-selected"), "true");
        assert.equal(await p.locator(".cap-media .cap-3d-stage").count(), 1);
        if (mode !== "park") {
          await p.waitForFunction(() => {
            const view = window.preview;
            if (
              !view?.renderer.domElement.isConnected ||
              !view.renderer.info.render.triangles
            )
              return false;
            let ready = true;
            view.scene.traverseVisible((obj) => {
              if (obj.userData.contact && !obj.userData.modelReady)
                ready = false;
            });
            return ready;
          });
        }
        if (mode === "operate")
          await checkPageInput(host.locator("canvas"), press);
        await exercise(host, press, mark);
        await checkLayout(host, touch);
        await host.screenshot({ path: shot(mode) });
        mark(size + " " + mode + " passed");
      }
      await p.locator("#cap-tab-park").press("Home");
      assert.equal(
        await p.locator("#cap-tab-watch").getAttribute("aria-selected"),
        "true",
      );
      assert.deepEqual(errors, []);
    } catch (error) {
      await p.screenshot({ path: shot("failure") });
      if (errors.length) console.error(errors);
      throw error;
    } finally {
      await p.context().close();
    }
  }
});
