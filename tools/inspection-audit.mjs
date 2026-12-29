// The fabric inspection machine, seen in a real browser on each floor that
// has one: it is there, it is a machine and not a table, it is running, and
// its cloth moves. Needs the app served (npm run dev), or run it through
// `npm run audits inspection`.
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { build } from "vite";
import { audit, origin, results, signIn } from "./kit.mjs";

const FLOORS_WITH_ONE = [19, 27, 30];

await audit("inspection", async ({ page, mark, report }) => {
  const built = await build({
    configFile: false,
    logLevel: "silent",
    build: {
      write: false,
      minify: true,
      lib: {
        entry: resolve("tools/station-probe.js"),
        formats: ["iife"],
        name: "StationProbe",
      },
    },
  });
  const js = (Array.isArray(built) ? built[0] : built).output.find(
    (chunk) => chunk.type === "chunk",
  ).code;
  await signIn(page);
  await page.route("**/__audit__", (r) =>
    r.fulfill({
      contentType: "text/html; charset=utf-8",
      body: '<html><head><meta charset="utf-8"><link rel="icon" href="data:,"></head><body><canvas width="960" height="600"></canvas><script src="/__probe.js"></script></body></html>',
    }),
  );
  await page.route("**/__probe.js", (r) =>
    r.fulfill({ contentType: "text/javascript; charset=utf-8", body: js }),
  );
  report.machines = [];
  for (const floor of FLOORS_WITH_ONE) {
    await page.goto(origin + "/__audit__");
    const seen = await page.evaluate(
      (id) => StationProbe.look(id, "fabricinspection"),
      floor,
    );
    for (const view of ["before", "after", "other"])
      writeFileSync(
        resolve(results, `inspection-${seen.floor}-${view}.jpg`),
        Buffer.from(seen[view].split(",")[1], "base64"),
      );
    const { before, after, other, ...facts } = seen;
    report.machines.push(facts);
    assert.equal(facts.type, "powered", facts.floor + ": it is a machine");
    assert.ok(facts.running, facts.floor + ": it is running");
    assert.ok(facts.moved, facts.floor + ": the cloth moves");
    assert.ok(
      facts.stopped && facts.restarted,
      facts.floor + ": its own stop and start buttons stop and restart it",
    );
    for (const control of ["start", "stop", "estop", "info"])
      assert.ok(
        facts.controls.includes(control),
        facts.floor + ": it has a " + control + " control",
      );
    assert.ok(
      facts.size.height > 2 && facts.size.width > 2.2,
      facts.floor + ": it is the size of an inspection machine, not a table",
    );
    assert.ok(before.length > 20000 && other.length > 20000, "pictures taken");
    mark(
      `${facts.floor}: "${facts.title}" is a running machine ${facts.size.width} m wide, ${facts.size.depth} m deep and ${facts.size.height} m high, its cloth moves, and its stop and start buttons work.`,
    );
  }
});
