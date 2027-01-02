// Takes the photographs in assets/photos/ from the running park.
//
//   node assets/photos.mjs                 every photo, after a fresh build
//   node assets/photos.mjs ring-hall gate  only those named
//   node assets/photos.mjs --no-build      reuse the last photo build
//   node assets/photos.mjs --scout         quarter-size drafts, to choose a view
//
// Every picture is one steady frame of the park's own scene at its highest
// picture settings, drawn at twice the size it is saved at. The server and
// the build are the photographer's own (photo-build.mjs): the park in service
// is not touched.
/* global darkroom -- set up in the page by setUpDarkroom */
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { openBrowser, screenPoint, telemetry, waitFor } from "../tools/kit.mjs";
import { siteOf } from "../shared/site.js";
import { origin, servePark } from "./photo-build.mjs";
import { SHOTS } from "./shots.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const scout = args.includes("--scout");
const names = args.filter((arg) => !arg.startsWith("--"));
// Posts go to photos/, backdrops for the other pieces to assets/.
const folder = (shot) =>
  scout
    ? resolve("test-results/photo-scout")
    : resolve(here, shot.asset ? "assets" : "photos");
for (const name of names)
  if (!SHOTS.some((shot) => shot.name.startsWith(name)))
    throw Error(`No photo called ${name}`);
const wanted = SHOTS.filter(
  (shot) => !names.length || names.some((name) => shot.name.startsWith(name)),
);

// Runs in the page. `darkroom.pose` is where the tripod stands; every frame
// the engine asks it for the camera just before drawing.
function setUpDarkroom() {
  globalThis.darkroom = {
    pose: null,
    stand: null,
    detail: undefined,
    parts: null,
    frame(parts) {
      this.parts = parts;
      const { cam, p, body, scene, sun } = parts;
      if (this.stand) {
        Object.assign(p, this.stand, { vx: 0, vz: 0, walkSpeed: 0 });
      }
      const pose = this.pose;
      if (!pose) return;
      body.group.visible = false;
      cam.position.set(...pose.from);
      cam.fov = pose.fov;
      cam.far = 1400;
      cam.up.set(0, 1, 0);
      cam.lookAt(...pose.at);
      cam.updateProjectionMatrix();
      if (pose.layer !== undefined) cam.layers.set(pose.layer);
      if (pose.haze !== undefined) scene.fog.density = pose.haze;
      if (pose.shadow && this.shadow !== pose.shadow) {
        // One shadow map over the ground the photo shows.
        const [x, z, half] = pose.shadow;
        this.shadow = pose.shadow;
        Object.assign(sun.shadow.camera, {
          left: -half,
          right: half,
          top: half,
          bottom: -half,
          near: 1,
          far: 900,
        });
        sun.shadow.camera.updateProjectionMatrix();
        this.sunAt = [x, z];
      }
      if (this.sunAt) {
        const [x, z] = this.sunAt;
        sun.position.set(x - 144, 260, z + 112);
        sun.target.position.set(x, 0, z);
        parts.renderer.shadowMap.needsUpdate = true;
      }
    },
  };
}

// Only the scene, unless the photo is of a conversation.
const HIDE =
  "body > :not(#world), #world > :not(canvas) { visibility: hidden !important; }";
const HIDE_BUT_TALK = HIDE.replace("canvas", "canvas, #info-panel");

// A visit is resumed from its address, so the sign-in page is never needed.
async function enter(page, campus) {
  if (!(await page.request.get(origin + "/api/session")).ok())
    await page.request.post(origin + "/api/login", {
      data: { username: "demo", password: "demo" },
    });
  await page.goto(`${origin}/?campus=${campus}&visit=continue`);
  await waitFor(
    page,
    (t, slug) => t.campus === slug && t.calls > 0,
    campus,
    90000,
  );
}

async function standOn(page, shot) {
  const site = siteOf(shot.campus);
  if (!shot.floor) {
    const { x, z } = shot.stand;
    await page.evaluate(
      (at) => {
        darkroom.stand = {
          x: at.x,
          y: at.y ?? 0,
          z: at.z,
          yaw: at.yaw ?? 0,
          pitch: 0,
        };
      },
      { ...shot.stand, x, z },
    );
    if (!shot.cart) return { x: 0, y: 0, z: 0 };
    // Framed on the campus cart, wherever it waits.
    const { shuttle } = await telemetry(page);
    return { x: shuttle.x, y: shuttle.y ?? 0, z: shuttle.z };
  }
  const floor = site.floors.find((f) => f.code === shot.floor),
    building = site.buildings.find((b) => b.id === floor.division),
    storey = site.floors
      .filter((f) => f.division === building.id)
      .indexOf(floor),
    y = storey * 5;
  // Stand at the floor's own door until the park has brought the floor in.
  const doorY = await page.evaluate(
    ([id]) => darkroom.parts?.world.doors.get(id)?.y,
    [floor.id],
  );
  const at = { x: building.x, y: doorY ?? y, z: building.z };
  await page.evaluate((at) => {
    darkroom.stand = { x: at.x, y: at.y, z: at.z + 14.6, yaw: 0, pitch: 0 };
  }, at);
  await waitFor(page, (t, id) => t.sector === id, floor.id, 60000);
  const [sx, sz] = shot.stand ?? [0, 6];
  await page.evaluate(
    (to) => {
      darkroom.stand = { x: to.x, y: to.y, z: to.z, yaw: 0, pitch: 0 };
    },
    { x: at.x + sx, y: at.y, z: at.z + sz },
  );
  await waitFor(page, (t, id) => t.floor === id, floor.id, 20000);
  return at;
}

// A post is drawn at twice its size and brought down to it, which is what
// keeps thin threads and distant edges clean. Backdrops stay at full size.
async function save(page, shot, file) {
  if (scout)
    return page.screenshot({
      path: resolve(folder(shot), file + ".png"),
      scale: "css",
    });
  const path = resolve(folder(shot), file + ".jpg");
  if (shot.asset) return page.screenshot({ path, type: "jpeg", quality: 92 });
  const { width, height } = shot.size;
  const frame = (await page.screenshot()).toString("base64");
  const paper = await page
    .context()
    .browser()
    .newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
  await paper.setContent(
    `<body style="margin:0"><img width="${width}" height="${height}" style="display:block" src="data:image/png;base64,${frame}">`,
  );
  await paper.locator("img").evaluate((img) => img.decode());
  await paper.screenshot({ path, type: "jpeg", quality: 95 });
  await paper.close();
}

// A conversation is photographed as the visitor has it: from their own eyes,
// after a real click on the person and a real question.
async function converse(page, shot, at) {
  const { person, ask } = shot.talk;
  const [sx, sz] = shot.stand;
  await page.evaluate(
    ([x, z]) => {
      darkroom.stand.yaw = Math.atan2(-x, -z);
      darkroom.stand.pitch = -0.1;
    },
    [person[0] - sx, person[1] - sz],
  );
  await page.waitForTimeout(3000);
  const spot = await screenPoint(
    page,
    at.x + person[0],
    // The head: a bench or a screen may stand in front of the rest.
    at.y + 1.55,
    at.z + person[1],
  );
  await page.mouse.click(...spot);
  const radio = page.locator("#crew-radio");
  await radio.waitFor({ state: "visible", timeout: 15000 });
  // Look down a little, so the person stands clear above the terminal.
  await page.evaluate(() => {
    darkroom.stand.pitch = -0.42;
  });
  await radio.locator("input").fill(ask);
  await radio.getByRole("button", { name: "Send" }).click();
  await page.waitForTimeout(6000);
  await save(page, shot, shot.name);
}

async function photograph(page, shot) {
  const at = await standOn(page, shot);
  if (shot.talk) return converse(page, shot, at);
  const move = ([x, y, z]) => [at.x + x, at.y + y, at.z + z];
  for (const view of scout ? [shot, ...(shot.views ?? [])] : [shot]) {
    const pose = {
      from: move(view.from),
      at: move(view.at),
      fov: view.fov ?? shot.fov ?? 50,
      haze: shot.haze,
      shadow: shot.shadow,
    };
    await page.evaluate(
      ([pose, detail]) => {
        darkroom.detail = detail;
        darkroom.pose = pose;
      },
      [pose, shot.detail],
    );
    // Let figures, textures and shadows arrive before the frame is taken.
    await page.waitForTimeout(shot.settle ?? 5000);
    const file =
      shot.name + (view === shot ? "" : "-" + (shot.views.indexOf(view) + 2));
    await save(page, shot, file);
    const t = await telemetry(page);
    console.log(
      file,
      "calls",
      t.calls,
      "triangles",
      t.triangles,
      "ratio",
      t.pixelRatio,
    );
  }
}

const stop = await servePark({ rebuild: !args.includes("--no-build") });
const browser = await openBrowser({
  args: [
    "--disable-background-timer-throttling",
    "--disable-renderer-backgrounding",
    "--ignore-gpu-blocklist",
  ],
});
try {
  const context = await browser.newContext({
    deviceScaleFactor: scout ? 1 : 2,
  });
  await context.addInitScript(setUpDarkroom);
  for (const shot of wanted) {
    // A page of its own: a second park in the same page starts while the
    // graphics memory of the first is still held, and may never draw.
    const page = await context.newPage();
    page.on("pageerror", (error) => console.error("page error", error));
    const { width, height } = shot.size;
    mkdirSync(folder(shot), { recursive: true });
    await page.setViewportSize(
      scout || shot.talk
        ? { width: width >> 1, height: height >> 1 }
        : { width, height },
    );
    try {
      await enter(page, shot.campus);
      await page.addStyleTag({ content: shot.talk ? HIDE_BUT_TALK : HIDE });
      await photograph(page, shot);
    } catch (error) {
      console.error(shot.name, String(error.message).split("\n")[0]);
      process.exitCode = 1;
      if (!scout) throw error;
    } finally {
      await page.close();
    }
  }
} finally {
  await browser.close();
  stop();
}
