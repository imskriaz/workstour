// Run against demo accounts with PARK_URL, or start an isolated local server automatically.
import { browserPath } from "./kit.mjs";
import { chromium } from "playwright";
import { build } from "vite";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { app } from "../server/http.js";
import { accounts, auth } from "../server/auth.js";
import { siteOf } from "../shared/site.js";

const site = siteOf(),
  SHUTTLE_STOPS = site.carts.stops;

const output = resolve("test-results");
mkdirSync(output, { recursive: true });
const endpoint = process.env.PARK_URL;
const cartOnly = process.env.PARK_CART_ONLY === "1";
const authentication = endpoint ? null : auth(accounts(), true);
const server = authentication ? app(authentication, resolve("public")) : null;
if (server)
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const origin = endpoint || `http://127.0.0.1:${server.address().port}`;

let browser;
const report = {
  method:
    "Production campus and sector modules in Chromium with live grant and content requests. Pedestrian checks cover the 64-floor compact fixture. Cart checks use 60 Hz movement through production traffic and verify that locally locked floors and granted remote floors cannot be selected.",
  passes: {},
  errors: [],
};
try {
  const bundle = await build({
    configFile: false,
    logLevel: "silent",
    build: {
      write: false,
      minify: true,
      lib: {
        entry: resolve("tools/circulation-probe.js"),
        formats: ["iife"],
        name: "CirculationProbe",
      },
    },
  });
  const source = (Array.isArray(bundle) ? bundle[0] : bundle).output.find(
    (entry) => entry.type === "chunk",
  ).code;
  const executablePath = browserPath();
  browser = await chromium.launch({ headless: true, executablePath });
  report.browser = browser.version();
  const page = await browser.newPage();
  page.on("pageerror", (error) => report.errors.push(error.message));
  await page.route("**/__circulation__", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: '<html><head><link rel="icon" href="data:,"></head><body><script src="/__circulation.js"></script></body></html>',
    }),
  );
  await page.route("**/__circulation.js", (route) =>
    route.fulfill({
      contentType: "text/javascript",
      body: source,
    }),
  );
  for (const [username, password] of [
    ["visitor", "loom-pass"],
    ["weaver", "shuttle-pass"],
  ]) {
    const login = await page.request.post(origin + "/api/login", {
      data: { username, password },
    });
    if (!login.ok())
      throw Error(
        `Demo sign-in for ${username} returned HTTP ${login.status()}`,
      );
    const { grants } = await login.json();
    await page.goto(origin + "/__circulation__");
    // PARK_CART_ONLY=1 skips the walking checks while working on the cart.
    const pass = cartOnly
      ? { floors: [], traversals: [], bridges: [], roads: [], faults: [] }
      : await page.evaluate((grants) => CirculationProbe.run(grants), grants);
    report.passes[username] = pass;
    const freight = await page.evaluate(
      (grants) => CirculationProbe.freightRoutes(grants),
      grants,
    );
    pass.freight = freight;
    pass.faults.push(...freight.faults);
    const local = site.floors.filter((f) => grants.includes(f.id));
    const upper = local.filter((f) => f.level > 0).length;
    if (
      freight.deliveries.length !== local.length ||
      freight.denied.length !== site.floors.length - local.length ||
      freight.remote.length !== grants.length - local.length ||
      freight.pickups.length !== upper ||
      freight.curbs.length !== SHUTTLE_STOPS.length ||
      !freight.returned ||
      freight.liftCycle.length !== 4
    )
      pass.faults.push(
        "Incomplete cart delivery, denial, pickup, curb, gate or carriage checks",
      );
    console.log(
      username,
      pass.floors.length,
      "floor checks",
      pass.traversals.length,
      "stair traversals",
      pass.bridges.length,
      "bridges",
      pass.roads.length,
      "outdoor road and approach segments",
    );
    console.log(
      username,
      freight.deliveries.length,
      "cart deliveries",
      freight.denied.length,
      "denied cart destinations",
      freight.remote.length,
      "remote cart destinations refused",
      freight.pickups.length,
      "upper-floor pickups",
      freight.curbs.length,
      "curb pickups",
      freight.returned ? "and a return to the gate" : "",
    );
    if (!cartOnly) {
      const { bridges, outdoorWalks } = site.walk;
      if (
        pass.floors.length !== site.floors.length ||
        pass.traversals.length !== site.floors.length - site.buildings.length ||
        pass.bridges.length !== bridges.length ||
        pass.roads.length !== outdoorWalks.length
      )
        pass.faults.push("Incomplete compact floor or walking coverage");
    }
    for (const fault of pass.faults) console.error(fault);
    if (pass.faults.length) process.exitCode = 1;
  }
  if (report.errors.length) process.exitCode = 1;
} catch (error) {
  report.errors.push(error.message);
  console.error(error);
  process.exitCode = 1;
} finally {
  await browser?.close();
  authentication?.close();
  if (server) await new Promise((resolve) => server.close(resolve));
  writeFileSync(
    resolve(output, "circulation.json"),
    JSON.stringify(report, null, 2) + "\n",
  );
}
