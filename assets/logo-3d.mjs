// The logo as a solid model, turned once round on a clear ground:
//
//   node assets/logo-3d.mjs      then python assets/logo-3d.py
//
// The first draws the frames into test-results/logo-3d/, the second joins them
// into public/logo-3d.webp and the kit's own copies. The shapes are those of
// marks.mjs, given depth, with real light and shadow.
/* global draw -- set up in the page by build */
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { openBrowser } from "../tools/kit.mjs";

const FRAMES = 60,
  SIZE = 512,
  OUT = "test-results/logo-3d";
rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });

// Runs in the page.
async function build(size) {
  const T = await import("/three.module.js");
  const renderer = new T.WebGLRenderer({
    antialias: true,
    alpha: true,
    preserveDrawingBuffer: true,
  });
  renderer.setSize(size, size);
  renderer.setClearColor(0, 0);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.toneMapping = T.NeutralToneMapping;
  document.body.append(renderer.domElement);
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(20.5, 1, 1, 400);
  camera.position.set(0, 42, 118);
  camera.lookAt(0, 6.6, 0);
  scene.add(new T.HemisphereLight("#eaf6ff", "#27414a", 1.7));
  const sun = new T.DirectionalLight("#fff3dc", 3.2);
  sun.position.set(-40, 70, 60);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, {
    left: -32,
    right: 32,
    top: 32,
    bottom: -32,
  });
  sun.shadow.normalBias = 0.05;
  scene.add(sun);
  const paint = (color, more) =>
      new T.MeshStandardMaterial({ color, roughness: 0.5, ...more }),
    cream = paint("#f7efd6"),
    roof = paint("#2f8ca1", { roughness: 0.35 }),
    gold = paint("#f2a93f", { roughness: 0.32 }),
    dark = paint("#0c2a34"),
    glass = paint("#bfe9f2", { emissive: "#5fb4c6", emissiveIntensity: 0.35 });
  const turn = new T.Group();
  scene.add(turn);
  const add = (geometry, material, x = 0, y = 0, z = 0) => {
    const mesh = new T.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = true;
    turn.add(mesh);
    return mesh;
  };
  const shape = (points) => new T.Shape(points.map((p) => new T.Vector2(...p)));
  const solid = (outline, depth, bevel = 0.25) =>
    new T.ExtrudeGeometry(outline, {
      depth,
      bevelEnabled: bevel > 0,
      bevelSize: bevel,
      bevelThickness: bevel,
      bevelSegments: 3,
      curveSegments: 32,
    });
  // The ground it stands on: one round slab, so it turns without a corner
  // leaving the picture.
  const slab = new T.LatheGeometry(
    [
      [0, 0],
      [21.2, 0],
      [21.8, 0.3],
      [22, 0.9],
      [22, 1.7],
      [21.7, 2.2],
      [21, 2.4],
      [0, 2.4],
    ].map((p) => new T.Vector2(...p)),
    96,
  );
  add(slab, paint("#1d5666", { roughness: 0.7 }), 0, -2.4, 0);
  // The works: three bays, one door through the front.
  const W = 28,
    D = 15,
    bay = W / 3,
    EAVE = 11,
    RIDGE = 18,
    z0 = -10;
  const wall = shape([
    [-W / 2, 0],
    [W / 2, 0],
    [W / 2, EAVE],
    ...[2, 1, 0].flatMap((i) => [
      [-W / 2 + i * bay, RIDGE],
      ...(i ? [[-W / 2 + i * bay, EAVE]] : []),
    ]),
  ]);
  const doorX = -6.5,
    door = new T.Path();
  door.moveTo(doorX - 3.4, 0.01);
  door.lineTo(doorX - 3.4, 6);
  door.absarc(doorX, 6, 3.4, Math.PI, 0, true);
  door.lineTo(doorX + 3.4, 0.01);
  door.closePath();
  const front = wall.clone();
  front.holes.push(door);
  add(solid(front, 1, 0.12), cream, 0, 0, z0 + D - 1);
  add(solid(wall, D - 2.3, 0.12), cream, 0, 0, z0);
  add(new T.BoxGeometry(7.4, 10, 0.2), dark, doorX, 5, z0 + D - 1.9);
  for (let i = 0; i < 3; i++) {
    const x = -W / 2 + i * bay,
      run = Math.hypot(bay, RIDGE - EAVE),
      slope = add(
        new T.BoxGeometry(run + 0.9, 0.7, D + 1.4),
        roof,
        x + bay / 2 + 0.2,
        (RIDGE + EAVE) / 2 + 0.45,
        z0 + D / 2,
      );
    slope.rotation.z = -Math.atan2(RIDGE - EAVE, bay);
    // North light stands in the upright face of every bay.
    add(
      new T.BoxGeometry(0.2, 4.2, D - 3),
      glass,
      x - 0.16,
      EAVE + 3.6,
      z0 + D / 2,
    );
  }
  for (const z of [-7, -2.5, 2])
    add(new T.BoxGeometry(0.2, 4, 2.6), glass, W / 2 + 0.1, 6, z);
  // The way: a raised path out of the door and round to the pin.
  const way = new T.CatmullRomCurve3(
    [
      [doorX, 0],
      [doorX, 7],
      [doorX + 1.2, 11.5],
      [doorX + 5.5, 14],
      [2.5, 14],
      [9, 12.5],
    ].map(([x, z]) => new T.Vector3(x, 0, z + (z ? 0 : 2))),
    false,
    "centripetal",
  );
  const strip = new T.Shape();
  strip.moveTo(0, -1.5);
  strip.lineTo(-0.7, -1.3);
  strip.lineTo(-0.7, 1.3);
  strip.lineTo(0, 1.5);
  add(
    new T.ExtrudeGeometry(strip, { steps: 120, extrudePath: way }),
    gold,
    0,
    0.02,
    0,
  ).material.side = T.DoubleSide;
  const walker = add(
    new T.SphereGeometry(1.15, 32, 24),
    paint("#fffbe8", { emissive: "#ffe9b0", emissiveIntensity: 0.7 }),
  );
  // The pin, standing at the end of the way.
  const pinShape = new T.Shape();
  pinShape.moveTo(0, 0);
  pinShape.bezierCurveTo(-2.3, 4, -5.2, 6.2, -5.2, 10);
  pinShape.absarc(0, 10, 5.2, Math.PI, 0, true);
  pinShape.bezierCurveTo(5.2, 6.2, 2.3, 4, 0, 0);
  const eye = new T.Path();
  eye.absarc(0, 10, 2, 0, Math.PI * 2, false);
  pinShape.holes.push(eye);
  const pin = add(solid(pinShape, 2.2, 0.4), gold, 9, 0.6, 11.4);
  globalThis.draw = (t) => {
    // It looks left and right rather than round its back, where there is no
    // door and no name to read; the same place is reached at both ends.
    turn.rotation.y = -0.38 + Math.sin(t * Math.PI * 2) * 0.62;
    const walk = Math.min(1, t / 0.72);
    walker.visible = walk < 1;
    walker.position.copy(way.getPointAt(walk));
    walker.position.y = 1.7 + Math.abs(Math.sin(walk * Math.PI * 7)) * 0.8;
    const hop = Math.max(0, (t - 0.72) / 0.28);
    pin.position.y = 0.6 + Math.sin(hop * Math.PI) * 4 * (1 - hop * 0.3);
    pin.rotation.y = hop * Math.PI * 2;
    renderer.render(scene, camera);
  };
}

const browser = await openBrowser();
try {
  const page = await browser.newPage({
    viewport: { width: SIZE, height: SIZE },
  });
  page.on("pageerror", (error) => console.error(error));
  await page.route("http://logo.test/**", (route) => {
    const path = new URL(route.request().url()).pathname;
    return path === "/"
      ? route.fulfill({
          contentType: "text/html",
          body: '<body style="margin:0;background:transparent">',
        })
      : route.fulfill({
          contentType: "text/javascript",
          body: readFileSync("node_modules/three/build" + path),
        });
  });
  await page.goto("http://logo.test/");
  await page.evaluate(build, SIZE);
  for (let i = 0; i < FRAMES; i++) {
    const data = await page.evaluate((t) => {
      draw(t);
      return document.querySelector("canvas").toDataURL("image/png");
    }, i / FRAMES);
    writeFileSync(
      `${OUT}/${String(i).padStart(2, "0")}.png`,
      Buffer.from(data.split(",")[1], "base64"),
    );
  }
} finally {
  await browser.close();
}
