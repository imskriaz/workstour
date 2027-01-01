// Zoom, drag and pinch on every surface that has them: the park, its map and an
// object viewer, by mouse, touch and keyboard, at the three sizes.
import assert from "node:assert/strict";
import { join } from "node:path";
import {
  audit,
  openPage,
  origin,
  results,
  signIn,
  telemetry,
  waitFor,
} from "./kit.mjs";

const SIZES = [
  { width: 1152, height: 720, touch: false },
  { width: 390, height: 844, touch: true },
  { width: 844, height: 390, touch: true },
];
const OBJECT = "/library/object/C5F3-yarn-dyeing-machine-dye-liquor-pump";

// Two fingers about a point, moved from one distance apart to another.
async function pinch(page, [x, y], from, to) {
  const cdp = await page.context().newCDPSession(page);
  const send = (type, half) =>
    cdp.send("Input.dispatchTouchEvent", {
      type,
      touchPoints:
        half === undefined
          ? []
          : [
              { x: x - half, y, id: 1 },
              { x: x + half, y, id: 2 },
            ],
    });
  await send("touchStart", from);
  for (let i = 1; i <= 8; i++) {
    await send("touchMove", from + ((to - from) * i) / 8);
    await page.waitForTimeout(16);
  }
  await send("touchEnd");
  await cdp.detach();
}
const middle = async (locator) => {
  const box = await locator.boundingBox();
  return [box.x + box.width * 0.55, box.y + box.height * 0.45];
};

async function park(page, touch) {
  const canvas = page.locator("#world canvas").first(),
    at = await middle(canvas),
    lens = async () => (await telemetry(page)).fieldOfView,
    zoom = async (closer) => {
      if (touch) return pinch(page, at, closer ? 30 : 75, closer ? 75 : 30);
      await page.mouse.move(...at);
      for (let i = 0; i < 4; i++)
        await page.mouse.wheel(0, closer ? -100 : 100);
    };
  await waitFor(page, (t) => Math.abs(t.fieldOfView - 66) < 0.5);
  const from = await telemetry(page);
  await zoom(true);
  await waitFor(page, (t) => t.fieldOfView < 50, null, 8000);
  const near = await telemetry(page);
  assert.ok(
    Math.hypot(
      near.position[0] - from.position[0],
      near.position[2] - from.position[2],
    ) < 0.05,
    "zooming never walks the visitor",
  );
  await page.screenshot({
    path: join(results, `controls-park-${page.viewportSize().width}.png`),
  });
  await zoom(false);
  await waitFor(page, (t) => t.fieldOfView > 62, null, 8000);
  await page.keyboard.press("Equal");
  await waitFor(page, (t) => t.fieldOfView < 55, null, 8000);
  await page.keyboard.press("Minus");
  await waitFor(page, (t) => t.fieldOfView > 65, null, 8000);
  return lens();
}

async function map(page, touch) {
  if (!(await page.locator("#atlas-map").isVisible()))
    await page.keyboard.press("KeyM");
  const svg = page.locator("#atlas-map [data-map-drawing]");
  await svg.waitFor();
  const still = () =>
      page
        .locator('#atlas-map [data-map-drawing]:not([data-moving="true"])')
        .waitFor(),
    view = () =>
      svg.evaluate((el) => el.getAttribute("viewBox").split(" ").map(Number));
  await still();
  const at = await middle(svg),
    before = await view();
  if (touch) await pinch(page, at, 30, 70);
  else {
    await page.mouse.move(...at);
    // Each frame of the glide is a small step: no jump to the end.
    await page.mouse.wheel(0, -100);
  }
  await still();
  const closer = await view();
  assert.ok(closer[2] < before[2] * 0.9, "the map comes closer");
  const cdp = await page.context().newCDPSession(page);
  const press = async (type, x, y) =>
    touch
      ? cdp.send("Input.dispatchTouchEvent", {
          type: { down: "touchStart", move: "touchMove", up: "touchEnd" }[type],
          touchPoints: type === "up" ? [] : [{ x, y, id: 1 }],
        })
      : type === "move"
        ? page.mouse.move(x, y)
        : page.mouse[type]();
  if (!touch) await page.mouse.move(...at);
  await press("down", ...at);
  for (let i = 1; i <= 6; i++) {
    await press("move", at[0] - i * 12, at[1]);
    await page.waitForTimeout(12);
  }
  await press("up");
  const released = await view();
  await still();
  const rest = await view();
  assert.ok(rest[0] >= released[0], "a flick runs on the same way");
  assert.ok(Math.abs(rest[2] - closer[2]) < 0.01, "a drag keeps the scale");
  await page.keyboard.press("Escape");
}

async function viewer(page, touch) {
  await page.goto(origin + OBJECT);
  const box = page.locator(".lib-viewer-box"),
    canvas = box.locator("canvas");
  await canvas.scrollIntoViewIfNeeded();
  await page.waitForTimeout(600);
  const look = () => canvas.screenshot(),
    fitted = await look(),
    at = await middle(canvas);
  if (touch) await pinch(page, at, 25, 60);
  else {
    await page.mouse.move(...at);
    for (let i = 0; i < 3; i++) await page.mouse.wheel(0, -100);
  }
  await page.waitForTimeout(500);
  const close = await look();
  assert.ok(!close.equals(fitted), "the model comes closer");
  // An address bar coming and going changes the height by about this much.
  const size = page.viewportSize();
  await page.setViewportSize({ ...size, height: size.height - 56 });
  await page.waitForTimeout(200);
  await page.setViewportSize(size);
  await canvas.scrollIntoViewIfNeeded();
  await page.waitForTimeout(400);
  const after = await look();
  assert.ok(!after.equals(fitted), "the visitor's own view survives a resize");
}

// The live map on the home page: the same zoom as the rest, and on a phone a
// finger moving up it still scrolls the page.
async function homeMap(page, touch) {
  await page.goto(origin + "/");
  await page.locator("#cap-tab-park").click();
  const svg = page.locator(".cap-live-map-svg");
  await svg.scrollIntoViewIfNeeded();
  const width = () =>
      svg.evaluate((el) => Number(el.getAttribute("viewBox").split(" ")[2])),
    at = await middle(svg);
  // The tour is paused first, so what follows is the visitor's doing.
  const auto = page
    .locator("#cap-panel-park")
    .getByRole("button", { name: /pause/i });
  await page.waitForTimeout(300);
  await auto.click();
  await page.waitForTimeout(100);
  const before = await width();
  if (touch) {
    await pinch(page, at, 70, 30);
    assert.ok((await width()) > before * 1.2, "two fingers zoom the map out");
    const cdp = await page.context().newCDPSession(page),
      top = await page.evaluate(() => scrollY);
    await cdp.send("Input.synthesizeScrollGesture", {
      x: at[0],
      y: at[1],
      yDistance: -120,
      gestureSourceType: "touch",
    });
    await cdp.detach();
    assert.ok(
      (await page.evaluate(() => scrollY)) > top + 40,
      "a finger on the map scrolls the page",
    );
  } else {
    await page.mouse.move(...at);
    for (let i = 0; i < 3; i++) await page.mouse.wheel(0, 100);
    await page.waitForTimeout(700);
    assert.ok((await width()) > before * 1.2, "the wheel zooms the map out");
  }
}

await audit("controls", async ({ page, mark }) => {
  const browser = page.context().browser();
  // A software renderer draws one park at a time well, and three badly, so the
  // parks wait their turn while the object viewers open together.
  let turn = Promise.resolve();
  const inTurn = (work) => (turn = turn.catch(() => {}).then(work));
  await Promise.all(
    SIZES.map(async ({ width, height, touch }) => {
      const { page: p, errors } = await openPage(browser, {
        touch,
        viewport: { width, height },
      });
      p.setDefaultTimeout(20000);
      const size = `${width}x${height}`;
      try {
        await viewer(p, touch);
        mark(`${size} object viewer: zoom and kept view passed`);
        await homeMap(p, touch);
        mark(`${size} home map: zoom and page scroll passed`);
        await inTurn(async () => {
          await signIn(p, undefined, undefined, { touch });
          await park(p, touch);
          mark(`${size} park: closer, back out and keys passed`);
          await map(p, touch);
          mark(`${size} map: zoom and flick passed`);
          await p.context().close();
        });
        assert.deepEqual(errors, []);
      } catch (error) {
        await p
          .screenshot({ path: join(results, `controls-failure-${width}.png`) })
          .catch(() => {});
        throw Error(`${size}: ${error.message}`, { cause: error });
      } finally {
        await p.context().close();
      }
    }),
  );
});
