import assert from "node:assert/strict";
import { resolve } from "node:path";
import {
  audit,
  origin,
  results,
  screenPoint,
  telemetry,
  waitFor,
  logOutFromLanding,
  enterPark,
} from "./kit.mjs";
import { juteCamera as aimWithPointer } from "./jute-camera.mjs";
import { regionalPose, regionalRoute } from "../shared/region-road.js";
import { siteOf } from "../shared/site.js";
import { regionalDesign } from "../core/park-region.js";
import { WORLD } from "../core/world.js";

const touch = process.argv.includes("--finger");
const roundTrip = process.argv.includes("--round-trip");
const production = process.argv.includes("--production");
const name =
  (roundTrip ? "regional-round-trip" : "regional-journey") +
  (touch ? "-touch" : "");
const press = (page, target) =>
  touch ? page.locator(target).tap() : page.locator(target).click();

await audit(
  name,
  async ({ page, mark, report }) => {
    // Every visit starts at the visitor centre; its transport pool's car
    // takes the visitor out to a factory campus.
    const source = siteOf(WORLD.arrival.slug),
      destination = siteOf("jute-mill");
    const frame = (label) =>
      page.screenshot({
        path: resolve(results, name + "-" + label + ".jpg"),
        quality: 85,
        timeout: 6000,
      });
    let signIns = 0;
    page.on("request", (request) => {
      if (new URL(request.url()).pathname === "/api/login") signIns++;
    });
    page.on("console", (event) => {
      if (event.type() === "error") console.error(event.text());
    });
    await page.route("**/api/config", async (request) => {
      const response = await request.fetch();
      const json = await response.json();
      json.render.quality = touch ? "auto" : "high";
      await request.fulfill({ response, json });
    });
    await page.goto(origin);
    await logOutFromLanding(page);
    await press(page, "#open-signin");
    await page.locator("#username").fill("visitor");
    await page.locator("#password").fill("loom-pass");
    await press(page, "#enter");
    await enterPark(page, { touch });
    await waitFor(page, (t) => t.position.length === 3);
    const entry = await telemetry(page);
    assert.deepEqual(entry.position, [
      source.entryApproach.x,
      source.entryApproach.y,
      source.entryApproach.z,
    ]);
    assert.equal(entry.shuttle.riding, false);
    const home = page.url();
    const sessionCookie = async () =>
      (await page.context().cookies(origin)).find(
        (cookie) => cookie.name === "sw_session",
      )?.value;
    const originalSession = await sessionCookie();
    assert.ok(originalSession, "Sign-in must have set a session cookie.");
    async function checkSession() {
      assert.equal(signIns, 1, "The same login must cover every leg.");
      assert.ok(
        (await sessionCookie()) === originalSession,
        "The visitor's session cookie must survive the handoff.",
      );
      const response = await page.request.get(origin + "/api/session");
      assert.equal(response.status(), 200);
      assert.equal((await response.json()).username, "visitor");
    }
    await checkSession();
    mark(
      `The visitor signed in at the public entrance and started at the ${source.name} gate.`,
    );
    // On foot the atlas offers a button. In the car, selecting the campus
    // there sends the car at once and the atlas closes (request 308).
    async function requestCampus(target) {
      const { riding } = (await telemetry(page)).shuttle;
      await press(page, "#open-minimap");
      await press(page, "#atlas [data-map-directory-toggle]");
      await page.locator("#atlas [data-map-search]").fill(target.slug);
      await press(
        page,
        `#atlas [data-map-directory] [data-pick-campus="${target.slug}"]`,
      );
      if (riding) {
        await page.locator("#atlas").waitFor({ state: "hidden" });
        return;
      }
      const targetButton = "#atlas [data-map-visit]";
      assert.equal(
        (await page.locator(targetButton).textContent()).trim(),
        "Call car",
      );
      await press(page, targetButton);
    }
    // Where each stands once the bars have slid into place.
    const boxes = () =>
      page.evaluate(async () => {
        const found = ["#together-bar", "#trip-feedback"].map((selector) =>
            document.querySelector(selector),
          ),
          slides = document
            .getAnimations()
            .filter(({ effect }) =>
              found.some((box) => box && effect?.target?.contains(box)),
            );
        await Promise.allSettled(slides.map(({ finished }) => finished));
        return found.map((box) => {
          if (!box || box.hidden) return null;
          const { top, bottom, left, right } = box.getBoundingClientRect();
          return { top, bottom, left, right };
        });
      });
    const [barBefore] = await boxes();
    await requestCampus(destination);
    await waitFor(
      page,
      (t, slug) =>
        t.regional?.phase === "pickup" && t.regional.destination === slug,
      destination.slug,
    );
    // The people and chat bar keeps its place while the journey's message
    // shows, and the message stands clear of it (request 215).
    const [bar, message] = await boxes();
    assert.ok(message, "The journey's message shows during the pickup.");
    if (barBefore) {
      assert.equal(bar.top, barBefore.top);
      assert.ok(
        message.top >= bar.bottom ||
          message.right <= bar.left ||
          message.left >= bar.right,
        `The message ${JSON.stringify(message)} covers the bar ${JSON.stringify(bar)}.`,
      );
      // Nor does it stand on the place's name, the car's keys or the car's map.
      const under = await page.evaluate(() => {
        const strip = document
            .querySelector("#trip-feedback")
            .getBoundingClientRect(),
          meets = (box) =>
            box.width > 0 &&
            box.left < strip.right &&
            box.right > strip.left &&
            box.top < strip.bottom &&
            box.bottom > strip.top;
        return [
          ...document.querySelectorAll(
            "#radar > *, #ride-actions, #open-minimap, #touch-controls > *",
          ),
        ]
          .filter((e) => meets(e.getBoundingClientRect()))
          .map((e) => e.id || e.className);
      });
      assert.deepEqual(under, [], "the trip's strip covers nothing");
      mark(
        "The people and chat bar stayed in place; the message stood under it.",
      );
    }
    assert.equal(page.url(), home);
    const near = source.carts.pickupPoint(0);
    await waitFor(page, (t) => t.shuttle.stop === 0);
    const point = async (...world) => {
      const [x, y] = await screenPoint(page, ...world);
      if (touch) await page.touchscreen.tap(x, y);
      else await page.mouse.click(x, y);
    };
    // Cross the pedestrian lane before walking diagonally to the curb.
    for (const [x, z] of [
      [source.entryApproach.x, source.gate.z + 1.1],
      [near.curbX, near.curbZ],
    ]) {
      await point(x, 0, z);
      await waitFor(
        page,
        (t, [x, z]) =>
          t.walkingSpeed === 0 &&
          Math.hypot(t.position[0] - x, t.position[2] - z) < 0.4,
        [x, z],
        60000,
      );
    }
    mark("The visitor walked through the pedestrian lane to the gate curb.");
    const aim = await aimWithPointer(page, touch);
    const board = async (near) => {
      const marker = [
        near.bayX -
          0.596 * Math.cos(near.heading) +
          0.1 * Math.sin(near.heading),
        0.8,
        near.bayZ +
          0.596 * Math.sin(near.heading) +
          0.1 * Math.cos(near.heading),
      ];
      await aim(...marker);
      await point(...marker);
    };
    await board(near);
    await waitFor(
      page,
      (t) => t.shuttle.riding && t.regional?.phase === "road",
    );
    mark(
      "The same visible cart was boarded at the source gate before the regional road started.",
    );
    // On the road the corner tile follows the visitor at a readable scale,
    // rather than showing every campus at once (request 176).
    const tile = page.locator("#mini-map");
    if (await tile.isVisible()) {
      // Wait for the road frame itself: a campus frame is also under 2.5 km
      // wide, so the old check could pass before the tile switched.
      await page.waitForFunction(() => {
        const box = document.querySelector("#mini-map").viewBox.baseVal;
        return box.width >= 900 && box.width < 2500;
      });
      assert.equal(
        await tile.locator("[data-route-end]").count(),
        2,
        "the trip's two campuses are marked on the tile",
      );
      await page.locator("#open-minimap").screenshot({
        path: resolve(results, name + "-tile.png"),
      });
      mark(
        "On the road the corner tile followed the visitor at a readable scale, with the trip's two campuses marked.",
      );
    }
    async function ride(source, destination, returning = 0) {
      const sourcePage = page.url();
      const route = regionalRoute(source.slug, destination.slug);
      const journeyFrame = (label) =>
        frame(roundTrip ? `${source.slug}-${label}` : label);
      let last = 0;
      // The destination's boom is down: the car stops at it, the gate guard
      // checks the pass, and only then does the boom rise.
      const gateCheck = async () => {
        await waitFor(
          page,
          (t) => t.regional?.checking || t.events["gate:checked"],
          null,
          125000,
        );
        const check = await telemetry(page);
        assert.equal(
          check.regional.checking,
          true,
          `${destination.name}: the car must stop at the lowered boom for the pass check.`,
        );
        assert.equal(check.events["gate:checked"] ?? 0, 0);
        await journeyFrame("gate-check");
        await page.waitForTimeout(900);
        const held = await telemetry(page);
        assert.equal(held.regional.distance, check.regional.distance);
        assert.equal(held.regional.checking, true);
        await waitFor(
          page,
          (t, distance) =>
            t.events["gate:checked"] === 1 && t.regional.distance > distance,
          check.regional.distance,
          20000,
        );
        const stop = (await telemetry(page)).regional.gateStop;
        assert.ok(
          stop.held >= regionalDesign.gateCheck,
          "the guard took the time to check the pass",
        );
        report.gateStops = [...(report.gateStops ?? []), stop];
        mark(
          `The car stopped at the lowered boom ${Math.round(route.length - stop.distance)} m before the berth, the gate guard checked the pass for ${stop.held} s, and the boom rose before the car drove in.`,
        );
      };
      for (const fraction of [0.05, 0.4, 0.75, 0.97]) {
        if (fraction === 0.97) await gateCheck();
        const metres = route.length * fraction;
        try {
          await waitFor(
            page,
            (t, distance) => t.regional?.distance >= distance,
            metres,
            fraction === 0.05 ? 42000 : 125000,
          );
        } catch (error) {
          const at = await telemetry(page);
          throw Error("Road progress stalled at " + JSON.stringify(at), {
            cause: error,
          });
        }
        const step = await telemetry(page);
        assert.ok(step.regional.distance > last);
        assert.equal(step.regional.destination, destination.slug);
        assert.equal(step.regional.total, route.length);
        assert.equal(step.regional.phase, "road");
        // Leaving, the gate guard checked the pass before the boom rose.
        assert.equal(step.events["gate:checked-out"], 1);
        assert.ok(step.regional.leaving >= regionalDesign.gateCheck);
        assert.equal(step.shuttle.riding, true);
        assert.equal(step.shuttle.phase, "regional-road");
        const pose = regionalPose(route, step.regional.distance);
        assert.ok(
          Math.hypot(
            step.shuttle.x + source.origin.x - pose.x,
            step.shuttle.z + source.origin.z - pose.z,
          ) < 0.02,
          `${source.name} to ${destination.name} shuttle must follow the road.`,
        );
        assert.equal(page.url(), sourcePage);
        last = step.regional.distance;
        await journeyFrame("road-" + Math.round(fraction * 100));
        mark("On the regional road at " + Math.round(last) + " metres.");
        if (fraction === 0.05) {
          await press(page, "#exit-cart");
          await waitFor(
            page,
            (t) => t.regional?.paused && t.regional.speed === 0,
          );
          const stopped = await telemetry(page);
          assert.equal(stopped.shuttle.riding, true);
          await page.waitForTimeout(800);
          assert.equal(
            (await telemetry(page)).regional.distance,
            stopped.regional.distance,
          );
          await requestCampus(destination);
          await waitFor(
            page,
            (t, distance) =>
              t.shuttle.riding &&
              !t.regional.paused &&
              t.regional.distance > distance + 1,
            stopped.regional.distance,
          );
          assert.equal(page.url(), sourcePage);
          mark(
            "The same occupied cart braked, held its position and resumed the route from the visitor atlas.",
          );
        }
      }
      const arrivalReply = Promise.withResolvers();
      const berth = destination.carts.pickupPoint(0);
      await page.route(
        "**/api/session",
        async (request) => {
          const response = await request.fetch();
          await arrivalReply.promise;
          await request.fulfill({ response });
        },
        { times: 1 },
      );
      // One park, one page: the destination is built in place, so the page
      // never navigates and the landing page never shows (request 214).
      let navigations = 0;
      const counted = (frame) => {
        if (frame === page.mainFrame()) navigations++;
      };
      page.on("framenavigated", counted);
      try {
        await waitFor(
          page,
          (t) => t.regional?.phase === "arrival",
          null,
          55000,
        );
        const physicalArrival = await telemetry(page);
        assert.equal(physicalArrival.regional.distance, route.length);
        assert.equal(physicalArrival.regional.destination, destination.slug);
        assert.equal(physicalArrival.regional.retry, false);
        assert.equal(physicalArrival.shuttle.riding, true);
        // Back from the other campus they had been let out of the car there.
        assert.equal(physicalArrival.events["cart:boarded"], 1 + returning);
        assert.equal(physicalArrival.events["cart:left"] ?? 0, returning);
        assert.equal(physicalArrival.events["regional:departed"], 1);
        assert.equal(physicalArrival.events["regional:arrived"], 1);
        assert.equal(physicalArrival.events["gate:checked"], 1);
        assert.ok(
          Math.abs(
            physicalArrival.shuttle.x +
              source.origin.x -
              destination.origin.x -
              berth.bayX,
          ) < 0.02,
        );
        assert.ok(
          Math.abs(
            physicalArrival.shuttle.z +
              source.origin.z -
              destination.origin.z -
              berth.bayZ,
          ) < 0.02,
        );
        assert.equal(page.url(), sourcePage);
        await journeyFrame("physical-arrival");
      } finally {
        arrivalReply.resolve();
      }
      await waitFor(
        page,
        (t, slug) =>
          t.campus === slug &&
          !t.shuttle.riding &&
          t.events["cart:left"] === 1 &&
          t.shuttle.stop === 0 &&
          t.regional === null,
        destination.slug,
        55000,
      );
      page.off("framenavigated", counted);
      assert.equal(navigations, 0, "Arriving must not load another page.");
      assert.equal(await page.locator("#desk").isVisible(), false);
      const arrival = await telemetry(page);
      assert.ok(Math.abs(arrival.shuttle.x - berth.bayX) < 0.02);
      assert.ok(Math.abs(arrival.shuttle.z - berth.bayZ) < 0.02);
      assert.equal(arrival.floor, null);
      assert.equal(arrival.shuttle.floor, null);
      assert.equal(
        await page.evaluate(() => history.state?.regionalArrival ?? null),
        null,
      );
      assert.equal(page.url(), home);
      await checkSession();
      await journeyFrame("arrived");
      mark(
        `${destination.name} was built in the same page, at the same address, and the visitor was let out of the car at its gate berth.`,
      );
      return route.length;
    }
    report.routeMetres = await ride(source, destination);
    if (roundTrip) {
      await requestCampus(source);
      await waitFor(page, (t) => t.regional?.phase === "pickup");
      await board(destination.carts.pickupPoint(0));
      await waitFor(
        page,
        (t, slug) =>
          t.shuttle.riding &&
          t.regional?.phase === "road" &&
          t.regional.destination === slug,
        source.slug,
      );
      mark(
        "Requested the return from the Jute mill atlas and boarded the car at its gate berth.",
      );
      report.returnMetres = await ride(destination, source, 1);
    }
    const walking = await telemetry(page);
    const curb = (roundTrip ? source : destination).carts.pickupPoint(0);
    assert.equal(walking.shuttle.stop, 0);
    assert.equal(walking.floor, null);
    assert.equal(walking.position[1], 0);
    assert.ok(Math.abs(walking.position[0] - curb.curbX) < 1.02);
    assert.ok(Math.abs(walking.position[2] - curb.curbZ) < 0.02);
    await checkSession();
    if (roundTrip) await frame("disembarked");
    report.tier = touch ? "adaptive" : "high";
    report.production = production;
    mark(
      "The car stopped at the actual destination gate berth and let the visitor out onto the curb, with the same visitor session.",
    );
  },
  { touch },
);
