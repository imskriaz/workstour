import assert from "node:assert/strict";
import { resolve } from "node:path";
import { build } from "vite";
import { objectKinds } from "../core/object-kinds.js";
import { audit, results } from "./kit.mjs";

await audit("object-library", async ({ page, mark, report }) => {
  const [{ output }] = await build({
    configFile: false,
    logLevel: "error",
    build: {
      write: false,
      lib: {
        entry: resolve("tools/object-library-probe.js"),
        name: "libraryProbe",
        formats: ["iife"],
      },
    },
  });
  await page.addScriptTag({ content: output[0].code });
  const probe = await page.evaluateHandle(() => window.libraryProbe.inspect());
  const ids = [];
  for (let start = 0; start < objectKinds.ids().length; start += 12) {
    const draw = (angle) =>
      probe.evaluate(
        (p, [index, turn]) => p.sheet(index, turn),
        [start, angle],
      );
    ids.push(...(await draw(0)));
    const file = "object-library-" + (start / 12 + 1);
    const frame = await page.screenshot({
      path: resolve(results, file + ".png"),
    });
    await draw(0);
    assert.ok(frame.equals(await page.screenshot()), file + " changed at rest");
    await draw(0.08);
    assert.ok(!frame.equals(await page.screenshot()), file + " did not turn");
  }
  assert.deepEqual(ids, objectKinds.ids());
  report.kinds = ids;
  await probe.evaluate((p) => p.dispose());
  mark(
    ids.length +
      " isolated models visible in WebGL. Each sheet repeated at rest and turned.",
  );
});
