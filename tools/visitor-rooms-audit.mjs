import assert from "node:assert/strict";
import { resolve } from "node:path";
import { objectCode } from "../core/codes.js";
import { lineHallOf } from "../core/line-layout.js";
import { adaptRender } from "../core/quality.js";
import { lineCrewPosts } from "../shared/line-crew.js";
import { siteOf } from "../shared/site.js";
import { juteCamera } from "./jute-camera.mjs";
import { runCheckinJourney } from "./visitor-checkin.mjs";
import {
  delayHostReply,
  dragOverCounter,
  refusalPark,
} from "./visitor-host-audit.mjs";
import {
  audit,
  chooseFloor,
  logOutFromLanding,
  origin as runnerOrigin,
  results,
  screenPoint,
  telemetry,
  waitFor,
} from "./kit.mjs";
const touch = process.argv.includes("--finger");
const refused = process.argv.includes("--refusal");
const name =
  (refused ? "visitor-refusal" : "visitor-rooms") + (touch ? "-touch" : "");
const quality = touch ? "auto" : "high";
const press = (locator) => (touch ? locator.tap() : locator.click());
const hit = (page, x, y) =>
  touch ? page.touchscreen.tap(x, y) : page.mouse.click(x, y);
const site = siteOf("visitor-centre");
const rooms = [
  {
    section: "visitor-gate-and-security",
    fixture: "Walk-through metal detector",
    fixtures: {
      "Security desk": 1,
      "Walk-through metal detector": 1,
      "CCTV camera": 6,
    },
    record: "Vehicle movement register",
  },
  {
    section: "visitor-reception",
    fixture: "Reception counter",
    fixtures: {
      "Reception counter": 1,
      "Visitor pass printer": 2,
      "Visitor waiting sofa": 6,
      "Locker for phones and bags": 40,
      "Briefing display screen": 1,
    },
    role: "Receptionist",
    record: "Induction sign-off",
  },
  {
    section: "visitor-amenities",
    fixture: "Tea corner counter",
    fixtures: {
      "Tea corner counter": 1,
      "Water purification unit": 1,
      "Prayer mat": 10,
      "Ablution tap row": 1,
    },
    record: "Toilet cleaning checklist",
  },
  {
    section: "transport-pool",
    fixture: "Trip dispatch desk",
    fixtures: {
      "Trip dispatch desk": 1,
      "Trip dispatch and vehicle tracking terminal": 1,
      "Pool car, sedan": 4,
      "Microbus, 11-seat": 4,
    },
    record: "Driver duty roster",
  },
];
const isolated = refused ? await refusalPark() : null;
const origin = isolated?.origin ?? runnerOrigin;
await audit(
  name,
  async ({ page, mark, report }) => {
    if (touch)
      await page.addInitScript(() => {
        Object.defineProperty(navigator, "hardwareConcurrency", { value: 2 });
      });
    let render;
    await page.route("**/api/config", async (route) => {
      const response = await route.fetch();
      const config = await response.json();
      render = { ...config.render, quality };
      await route.fulfill({ response, json: { ...config, render } });
    });
    await page.goto(`${origin}/?campus=visitor-centre`);
    await logOutFromLanding(page, { touch });
    await (touch
      ? page.locator("#open-signin").tap()
      : page.locator("#open-signin").click());
    await page.locator("#username").fill("demo");
    await page.locator("#password").fill("demo");
    await (touch
      ? page.locator("#enter").tap()
      : page.locator("#enter").click());
    await waitFor(page, (t) => t.campus === "visitor-centre" && t.calls > 0);
    const grants = async () => {
      const response = await page.request.get(origin + "/api/session");
      assert.equal(response.status(), 200);
      const { grants } = await response.json();
      assert.ok(Array.isArray(grants));
      return grants;
    };
    const beforeGrants = await grants();
    const assertGrants = async () =>
      assert.deepEqual(await grants(), beforeGrants);
    const device = await page.evaluate(() => ({
      threads: navigator.hardwareConcurrency,
      memory: navigator.deviceMemory,
    }));
    report.render = {
      setting: quality,
      tier: adaptRender(render, device).tier,
      device,
    };
    assert.equal(report.render.tier, touch ? "low" : "high");
    report.frames = [];
    const aim = await juteCamera(page, touch);
    const { width, height } = page.viewportSize();
    const atlas = page.locator("#atlas");
    const shot = async (suffix) => {
      const file = `${name}-C23F1-${suffix}.png`;
      await page.screenshot({ path: resolve(results, file) });
      report.frames.push(file);
    };
    const select = async (point, prompt, viewOffset = 0.08) => {
      await aim(...point, viewOffset);
      const pixel = await screenPoint(page, ...point);
      assert.ok(Math.abs(pixel[0] - width / 2) > 12, "Off-centre selection");
      if (!touch && prompt) {
        await page.mouse.move(...pixel);
        await waitFor(
          page,
          (t, text) => t.hover?.prompt?.startsWith(text),
          prompt,
          4000,
        );
      }
      await hit(page, ...pixel);
    };
    const walk = async (x, z, tolerance = 0.56) => {
      const state = await telemetry(page);
      if (
        Math.hypot(state.position[0] - x, state.position[2] - z) <=
        tolerance + 0.08
      )
        return;
      await select([x, 0, z]);
      await waitFor(
        page,
        (t, [x, z, limit]) =>
          Math.hypot(t.position[0] - x, t.position[2] - z) < limit &&
          t.walkingSpeed < 0.04,
        [x, z, tolerance],
        30000,
      ).catch((error) => {
        throw Error(`Could not walk to (${x.toFixed(2)}, ${z.toFixed(2)})`, {
          cause: error,
        });
      });
    };
    const catalog = await page.request.get(
      `${origin}/api/campuses/${site.slug}`,
    );
    assert.equal(catalog.status(), 200);
    const { buildings } = await catalog.json();
    assert.deepEqual(
      buildings.map((b) => b.name),
      ["Visitor centre", "Buying office", "Teaching block"],
    );
    const [registered] = buildings;
    assert.equal(registered.code, "D01");
    assert.equal(registered.floors.length, 1);
    const [catalogued] = registered.floors;
    assert.equal(catalogued.code, "C23F1");
    assert.equal(catalogued.doorPost.id, "floor-security");
    const sectionIds = rooms.map(({ section }) => section);
    assert.deepEqual(
      catalogued.registers.map(({ id }) => id),
      sectionIds,
    );
    const [floor] = site.floors;
    assert.equal(floor.id, catalogued.id);
    const building = site.building(floor.division);
    assert.equal(building.groundOnly, true);
    const hall = lineHallOf(building);
    assert.ok(hall?.visitor, "The visitor centre has its own fit-out");
    const response = await page.request.get(`${origin}/api/floors/${floor.id}`);
    assert.equal(response.status(), 200);
    const detail = await response.json();
    assert.equal(detail.code, floor.code);
    assert.equal(detail.programme, "line");
    assert.deepEqual(
      detail.bands.map(({ id }) => id),
      sectionIds,
    );
    await press(page.locator("#open-minimap"));
    await chooseFloor(page, floor, { touch });
    const toggle = atlas.locator("[data-map-mode]");
    if ((await toggle.getAttribute("aria-pressed")) === "true")
      await press(toggle);
    const plan = atlas.locator(`[data-floor-cutaway="${floor.address}"]`);
    await plan.waitFor();
    assert.equal(
      await plan.getAttribute("data-layout-basis"),
      "Visitor centre, design layout",
    );
    const markers = await plan
      .locator("[data-map-station] title")
      .allTextContents();
    assert.equal(
      markers.length,
      hall.groups.reduce((n, g) => n + g.count, 0),
    );
    for (const room of rooms) {
      assert.ok(detail.records.includes(room.record));
      for (const [item, count] of Object.entries(room.fixtures)) {
        assert.ok(
          detail.equipment.includes(item),
          `${floor.code} lists ${item}`,
        );
        assert.equal(
          markers.filter((title) => title === item).length,
          count,
          item,
        );
      }
    }
    mark(
      "D01 / C23F1 shows security, reception, amenities and transport on the same floor plan.",
    );
    const beforeDoor = await telemetry(page);
    await press(page.locator("#go-to-door"));
    await waitFor(
      page,
      (t, n) => t.events["door:arrived"] === n + 1,
      beforeDoor.events["door:arrived"] ?? 0,
    );
    await hit(page, width / 2 + 9, height / 2 + 5);
    await waitFor(
      page,
      (t, id) =>
        t.card.last === "granted" &&
        !t.card.busy &&
        t.doorOpen > 0.95 &&
        t.floorGuard?.floor === id,
      floor.id,
    );
    const at = (x, y, z) => [building.x + x, y, building.z + z];
    const walkTo = (x, z) => walk(building.x + x, building.z + z);
    // Short ground clicks keep each destination visible at phone resolution.
    const alongAisle = async (z) => {
      const start = (await telemetry(page)).position[2] - building.z;
      const steps = Math.max(1, Math.ceil(Math.abs(z - start) / 9));
      for (let i = 1; i <= steps; i++)
        await walkTo(0, start + ((z - start) * i) / steps);
    };
    const threshold = hall.front - 3;
    await aim(...at(0, 1.61, hall.front - 9));
    await page.keyboard.down("ArrowUp");
    try {
      await waitFor(
        page,
        (t, [id, z]) => t.floor === id && t.position[2] < z,
        [floor.id, building.z + threshold],
        16000,
      );
    } finally {
      await page.keyboard.up("ArrowUp");
    }
    await waitFor(page, (t) => t.walkingSpeed < 0.04);
    await shot("entered");
    const entered = await telemetry(page);
    mark(
      "The floor guard admitted the visitor at the physical reader and the keyboard crossed the entrance at ground level.",
    );
    if (!refused) {
      const cameras = hall.groups.find(({ name }) => name === "CCTV camera");
      assert.equal(cameras?.items.length, 6);
      const cameraEvents = (await telemetry(page)).events["control:used"] ?? 0;
      for (const item of cameras.items) {
        // Select the pendant from the aisle, including the distant screening
        // camera. One click must handle its approach on this same floor.
        await alongAisle(item.z);
        const beforeCamera = await telemetry(page);
        const code = objectCode(floor.code, item.n);
        const mount = at(item.x, item.y, item.z);
        if (item.n === 108 && !touch) {
          await aim(...mount, 0.23);
          const [x, y] = await screenPoint(page, ...mount);
          assert.ok(Math.abs(x - width / 2) > 12, "Off-centre camera menu");
          await page.mouse.click(x, y, { button: "right" });
          const menu = page.locator("#object-menu");
          await menu.waitFor({ state: "visible", timeout: 4000 });
          assert.ok(
            (await menu.getByRole("menuitem").first().innerText()).startsWith(
              code,
            ),
          );
          await menu
            .getByRole("menuitem", { name: "Walk to it", exact: true })
            .click();
          await waitFor(
            page,
            (t, x) => t.position[0] > x + 3 && t.walkingSpeed < 0.04,
            beforeCamera.position[0],
            12000,
          );
          const stood = await telemetry(page);
          assert.equal(stood.floor, floor.id);
          assert.equal(stood.position[1], 0);
          assert.equal(
            stood.events["control:used"],
            beforeCamera.events["control:used"],
          );
          await walkTo(0, item.z);
          mark(
            "Walk to it approached the screening camera at ground level without opening its plaque.",
          );
        }
        await select(mount, code + " ·", 0.23);
        await waitFor(
          page,
          (t, [n, code]) =>
            t.events["control:used"] === n + 1 &&
            t.fieldOfView < 58 &&
            t.readingObject === code,
          [beforeCamera.events["control:used"] ?? 0, code],
          12000,
        );
        const afterCamera = await telemetry(page);
        assert.equal(afterCamera.floor, floor.id);
        assert.equal(afterCamera.position[1], 0);
        assert.equal(
          afterCamera.events["stuck:offered"],
          entered.events["stuck:offered"],
        );
        assert.equal(afterCamera.card.taps, entered.card.taps);
        if (item.n === 108) {
          assert.ok(mount[0] - beforeCamera.position[0] > 6);
          assert.ok(afterCamera.position[0] - beforeCamera.position[0] > 3);
          await page.waitForTimeout(550);
          await shot("screening-camera");
          await page.waitForTimeout(450);
          await shot("screening-camera-held");
          await walkTo(0, item.z);
        }
      }
      assert.equal(
        (await telemetry(page)).events["control:used"],
        cameraEvents + cameras.items.length,
      );
      mark(
        `All ${cameras.items.length} overhead CCTV cameras were selected from their indoor positions by ${touch ? "direct touch" : "off-centre mouse"}.`,
      );
    }
    const greet = async (role) => {
      const posts = lineCrewPosts(detail);
      assert.equal(
        posts.length,
        detail.crew.reduce((n, person) => n + person.count, 0),
      );
      const post = posts
        .filter((person) => person.role === role)
        .sort((a, b) => Math.abs(a.x) - Math.abs(b.x))[0];
      assert.ok(post, `${floor.code} has a ${role}`);
      // Face the upper body from a short clear stance on the aisle side.
      await walkTo(0, post.z);
      await walkTo(post.x - Math.sign(post.x) * 1.45, post.z);
      const before = await telemetry(page);
      await select(
        at(post.x, 1.48, post.z),
        `Talk to the ${role.toLowerCase()}`,
      );
      const radio = page.getByRole("dialog", {
        name: "Conversation with the crew",
      });
      await radio.waitFor({ state: "visible", timeout: 12000 });
      assert.equal(await radio.locator("strong").innerText(), role);
      const talking = await telemetry(page);
      assert.deepEqual(talking.visitorJourney, before.visitorJourney);
      assert.equal(
        talking.events["crew:addressed"],
        (before.events["crew:addressed"] ?? 0) + 1,
      );
      assert.equal(talking.card.taps, before.card.taps);
      assert.equal(
        talking.events["control:used"],
        before.events["control:used"],
      );
      await shot("reception-conversation");
      await press(radio.getByRole("button", { name: "End conversation" }));
      await radio.waitFor({ state: "hidden" });
      await walkTo(0, post.z);
      mark(
        `A ${touch ? "direct tap" : "mouse click"} opened a conversation with the ${role.toLowerCase()}.`,
      );
    };
    const checkin = runCheckinJourney({
      page,
      floor,
      hall,
      at,
      walkTo,
      select,
      shot,
      alongAisle,
      mark,
      press,
      assertGrants,
      retryHost: refused ? await delayHostReply(page) : null,
    });
    let lastRoomZ = hall.front;
    for (const room of rooms) {
      const group = hall.groups.find(
        (g) => g.section === room.section && g.name === room.fixture,
      );
      assert.ok(group, `${room.fixture} stands in ${room.section}`);
      const item = group.items[0];
      assert.ok(
        item.z < lastRoomZ,
        "Rooms follow the aisle north from the entrance",
      );
      lastRoomZ = item.z;
      const [halfX, halfZ] =
        item.along === "x"
          ? [group.length / 2, group.width / 2]
          : [group.width / 2, group.length / 2];
      const side = Math.sign(item.x) || 1;
      const standX = item.x - side * (halfX + 1.55);
      const dispatch = room.section === "transport-pool";
      const point = at(
        item.x - (dispatch ? side * halfX * 0.45 : 0),
        dispatch ? group.height - 0.025 : (item.y ?? group.height / 2),
        item.z,
      );
      await alongAisle(item.z);
      await walkTo(standX, item.z);
      await aim(...point);
      await shot(`${room.section}-approach`);
      const still = await telemetry(page);
      await page.waitForTimeout(550);
      const held = await telemetry(page);
      assert.deepEqual(held.position, still.position);
      assert.equal(held.heading, still.heading);
      await shot(`${room.section}-held`);
      await aim(...point, -0.23);
      await shot(`${room.section}-pan`);
      if (room.role) {
        await dragOverCounter(page, point, touch);
        mark(
          "Releasing a drag on the reception counter left the journey unchanged.",
        );
      }
      const uses = still.events["control:used"] ?? 0;
      await select(point, `${objectCode(floor.code, item.n)} ·`);
      await waitFor(
        page,
        (t, n) => t.events["control:used"] === n + 1 && t.fieldOfView < 58,
        uses,
        8000,
      );
      const after = await telemetry(page);
      assert.equal(after.floor, floor.id);
      assert.equal(after.position[1], 0);
      assert.equal(after.card.taps, entered.card.taps);
      assert.equal(after.events["door:opened"], entered.events["door:opened"]);
      assert.equal(
        after.events["floor:entered"],
        entered.events["floor:entered"],
      );
      await shot(`${room.section}-fixture-plaque`);
      await walkTo(0, item.z + halfZ + 1.2);
      await aim(...point);
      await shot(`${room.section}-retreat`);
      mark(
        `${floor.code} reached the ${room.fixture.toLowerCase()} from the shared aisle and read its plaque by ${touch ? "direct tap" : "off-centre click"}.`,
      );
      if (room.role) await greet(room.role);
      if (room.section === "visitor-gate-and-security")
        await checkin.register();
      if (room.role) {
        await checkin.receive();
        if (refused) break;
      }
      if (dispatch) await checkin.dispatched();
    }
    if (!refused)
      for (const z of rooms
        .slice(0, -1)
        .map(
          ({ fixture }) =>
            hall.groups.find(({ name }) => name === fixture).items[0].z,
        )
        .reverse()) {
        await alongAisle(z);
        if (
          z ===
          hall.groups.find((g) => g.name === "Reception counter").items[0].z
        )
          await checkin.returnKit();
      }
    await checkin.close();
    await assertGrants();
    await walkTo(0, threshold);
    const returned = await telemetry(page);
    assert.equal(returned.floor, floor.id);
    assert.equal(returned.position[1], 0);
    assert.equal(
      returned.events["floor:entered"],
      entered.events["floor:entered"],
    );
    mark(
      "The visitor walked back to the entrance along the same ground-level aisle.",
    );

    mark(
      refused
        ? "After an unavailable then pending reply, Administration refused the visit. Security recorded departure without a badge. Account grants stayed unchanged."
        : `The visitor completed the eleven-step check-in and return journey by ${touch ? "direct touch" : "off-centre mouse"}, including a refused early printer action.`,
    );
  },
  { touch },
).finally(() => isolated?.close());
