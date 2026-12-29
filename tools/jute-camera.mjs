import { telemetry, waitFor } from "./kit.mjs";

export async function juteCamera(page, touch) {
  const driver = touch ? await page.context().newCDPSession(page) : null;
  const { width, height } = page.viewportSize();
  const sx = width * 0.48;
  const sy = height * 0.45;
  const gain = touch
    ? Math.min(0.009, Math.max(0.004, Math.PI / Math.min(width, height)))
    : 0.004;
  const finger = (type, position = []) =>
    driver.send("Input.dispatchTouchEvent", { type, touchPoints: position });

  return async (x, y, z, offset = 0) => {
    const first = await telemetry(page);
    if (first.fieldOfView < 65.8) {
      await page.keyboard.press("Escape");
      await waitFor(page, (t) => t.fieldOfView > 65.8);
    }
    for (let i = 0; i < 12; i++) {
      const t = await telemetry(page);
      const dx = x - t.position[0],
        dz = z - t.position[2],
        yaw = Math.atan2(-dx, -dz) + offset,
        pitch = Math.max(
          -1.18,
          Math.min(
            1.2,
            Math.atan2(y - t.position[1] - t.eyeHeight, Math.hypot(dx, dz)),
          ),
        ),
        delta = Math.atan2(
          Math.sin(yaw - t.heading),
          Math.cos(yaw - t.heading),
        );
      if (Math.abs(delta) < 0.014 && Math.abs(t.pitch - pitch) < 0.014) return;
      const mx = -delta / gain;
      const my = (t.pitch - pitch) / (touch ? gain * 0.82 : 0.0033);
      const steps = Math.max(
        1,
        Math.ceil(Math.max(Math.abs(mx), Math.abs(my)) / 125),
      );
      for (let step = 0; step < steps; step++) {
        const ex = sx + mx / steps;
        const ey = sy + my / steps;
        if (touch) {
          await finger("touchStart", [{ x: sx, y: sy, id: 1 }]);
          await finger("touchMove", [{ x: sx + 12, y: sy, id: 1 }]);
          await finger("touchMove", [{ x: ex, y: ey, id: 1 }]);
          await finger("touchEnd");
        } else {
          await page.mouse.move(sx, sy);
          await page.mouse.down({ button: "right" });
          await page.mouse.move(sx + 12, sy);
          await page.mouse.move(ex, ey, { steps: 3 });
          await page.mouse.up({ button: "right" });
        }
      }
      await page.waitForTimeout(150);
    }
    throw Error(`Could not face ${x}, ${y}, ${z}`);
  };
}
