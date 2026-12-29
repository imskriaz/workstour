import { browserPath, signIn } from "./kit.mjs";
import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";
import { PerspectiveCamera, Vector3 } from "three";
import { siteOf } from "../shared/site.js";

const LIMIT = siteOf().bounds;

const out = "output/playwright";
const executablePath = browserPath();
const browser = await chromium.launch({
  headless: true,
  executablePath,
  args: [
    "--disable-background-timer-throttling",
    "--disable-renderer-backgrounding",
  ],
});
const report = { browser: browser.version() };
mkdirSync(out, { recursive: true });
try {
  for (const touch of [false, true]) {
    const name = touch ? "touch" : "mouse";
    const viewport = touch
      ? { width: 844, height: 450 }
      : { width: 1152, height: 720 };
    const { width, height } = viewport;
    const page = await browser.newPage({
      viewport,
      hasTouch: touch,
      isMobile: touch,
      deviceScaleFactor: 1,
    });
    const errors = [];
    page.on("pageerror", (error) => errors.push(String(error)));
    const read = () =>
      page
        .locator("#world canvas")
        .evaluate((e) => JSON.parse(e.dataset.telemetry));
    const click = (x, y) =>
      touch ? page.touchscreen.tap(x, y) : page.mouse.click(x, y);
    const cdp = touch ? await page.context().newCDPSession(page) : null;
    const sendTouch = (type, x, y) =>
      cdp.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: x === undefined ? [] : [{ x, y, id: 1 }],
      });
    async function look(yaw, pitch) {
      const { heading, pitch: currentPitch } = await read();
      const turn = Math.atan2(Math.sin(yaw - heading), Math.cos(yaw - heading));
      const gain = touch ? Math.PI / Math.min(width, height) : 0.004;
      const dx = -turn / gain,
        dy = (currentPitch - pitch) / (touch ? gain * 0.82 : 0.0033);
      const count = Math.max(
        1,
        Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 170),
      );
      for (let i = 0; i < count; i++) {
        const x = width * 0.48,
          y = height * 0.42,
          toX = x + dx / count,
          toY = y + dy / count;
        if (touch) {
          await sendTouch("touchStart", x, y);
          if (Math.hypot(toX - x, toY - y) < 8)
            await sendTouch("touchMove", x + 10, y);
          await sendTouch("touchMove", toX, toY);
          await sendTouch("touchEnd");
        } else {
          await page.mouse.move(x, y);
          await page.mouse.down();
          await page.mouse.move(toX, toY, { steps: 3 });
          await page.mouse.up();
        }
      }
      await page.waitForFunction(
        ({ yaw, pitch }) => {
          const t = JSON.parse(
            document.querySelector("#world canvas").dataset.telemetry,
          );
          return (
            Math.abs(
              Math.atan2(Math.sin(yaw - t.heading), Math.cos(yaw - t.heading)),
            ) < 0.01 && Math.abs(pitch - t.pitch) < 0.01
          );
        },
        { yaw, pitch },
        { timeout: 5000 },
      );
    }
    async function select(x, y, z) {
      const t = await read(),
        [px, py, pz] = t.position,
        eye = py + t.eyeHeight;
      const c = new PerspectiveCamera(
        t.fieldOfView,
        width / height,
        0.055,
        242,
      );
      c.position.set(px, eye, pz);
      c.lookAt(
        px - Math.sin(t.heading) * Math.cos(t.pitch),
        eye + Math.sin(t.pitch),
        pz - Math.cos(t.heading) * Math.cos(t.pitch),
      );
      c.updateMatrixWorld();
      const q = new Vector3(x, y, z).project(c);
      assert.ok(
        Math.abs(q.x) > 0.06 && Math.abs(q.x) < 0.94 && Math.abs(q.y) < 0.94,
      );
      const point = [((1 + q.x) * width) / 2, ((1 - q.y) * height) / 2];
      await click(...point);
      return point.map(Math.round);
    }
    // Either the live landing preview or the signed-in park can load the sky first.
    const [sky] = await Promise.all([
      page.waitForResponse((response) =>
        response.url().endsWith("/landscape/day-sky.jpg"),
      ),
      signIn(page, undefined, undefined, { touch }),
    ]);
    assert.equal(sky.status(), 200);
    const skyBytes = (await sky.body()).length;
    const initial = (await read()).position;
    await look(Math.PI, -0.13);
    assert.deepEqual(
      (await read()).position,
      initial,
      "drag release must not start walking",
    );

    const apronClick = await select(-87.8, 0.01, 101.1);
    await page.waitForFunction(() => {
      const [x, , z] = JSON.parse(
        document.querySelector("#world canvas").dataset.telemetry,
      ).position;
      return Math.hypot(x + 87.8, z - 101.1) < 0.35;
    });
    await page.waitForTimeout(700);
    await look(Math.PI + 0.24, -0.06);
    const before = await read();
    const exteriorClick = await select(-84.5, -0.028, 111);
    await page.waitForTimeout(800);
    assert.deepEqual(
      (await read()).position,
      before.position,
      "outside road must not start walking",
    );
    await page.screenshot({ path: `${out}/perimeter-south-${name}.png` });
    if (!touch) {
      await page.keyboard.down("ArrowUp");
      await page.waitForFunction((limit) => {
        const [, , z] = JSON.parse(
          document.querySelector("#world canvas").dataset.telemetry,
        ).position;
        return z >= limit - 0.05;
      }, LIMIT.z1);
      await page.waitForTimeout(420);
      await page.keyboard.up("ArrowUp");
      assert.ok((await read()).position[2] <= LIMIT.z1);
      await page.keyboard.down("ArrowDown");
      await page.waitForFunction(() => {
        return (
          JSON.parse(document.querySelector("#world canvas").dataset.telemetry)
            .position[2] <= 101.7
        );
      });
      await page.keyboard.up("ArrowDown");
    }
    assert.deepEqual(errors, []);
    report[name] = {
      viewport,
      skyBytes,
      apronClick,
      exteriorClick,
      position: before.position,
      calls: before.calls,
      triangles: before.triangles,
      p50ms: before.p50ms,
      p95ms: before.p95ms,
    };
    console.log(name, JSON.stringify(report[name]));
    await page.close();
  }
} finally {
  writeFileSync(`${out}/perimeter.json`, JSON.stringify(report, null, 2));
  await browser.close();
}
