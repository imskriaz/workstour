import { openBrowser, openPage } from "../tools/kit.mjs";
import { resolve } from "node:path";
import { frameTitle } from "../core/machine-models/ring-data.js";
const b = await openBrowser();
try {
  const { page: p, errors } = await openPage(b);
  const origin = "http://127.0.0.1:4199";
  await p.route(origin + "/audit/**", (route) => {
    const path = new URL(route.request().url()).pathname.slice(7);
    if (path === "hall")
      return route.fulfill({
        contentType: "text/html",
        body: '<style>body{margin:0}</style><script type="importmap">{"imports":{"three":"/audit/node_modules/three/build/three.module.js","three/addons/":"/audit/node_modules/three/examples/jsm/"}}</script>',
      });
    if (!/^(src|shared|core|node_modules\/three)\/[\w./-]+\.js$/.test(path))
      return route.abort();
    return route.fulfill({
      path: resolve(path),
      contentType: "application/javascript",
    });
  });
  p.on("console", (m) => {
    if (m.type() === "error") console.error(m.text());
  });
  await p.goto(origin + "/audit/hall");
  console.log(
    await p.evaluate(async (name) => {
      const T = await import("three"),
        { WORLD } = await import("./core/world.js"),
        { lineHallOf } = await import("./core/line-layout.js"),
        { machine } = await import("./src/line-machines.js"),
        { Batch, disposeGroup } = await import("./src/render-kit.js");
      const floor = WORLD.floors.find((f) => f.code === "C1F5"),
        building = WORLD.buildings[floor.division - 1],
        hall = lineHallOf(building, floor);
      const renderer = new T.WebGLRenderer({ antialias: true }),
        scene = new T.Scene(),
        camera = new T.PerspectiveCamera(48, 1.6, 0.06, 500);
      renderer.setSize(1152, 720);
      document.body.append(renderer.domElement);
      scene.background = new T.Color("#dce6e9");
      const sun = new T.DirectionalLight(0xffffff, 2);
      sun.position.set(5, 9, 4);
      scene.add(sun, new T.HemisphereLight(0xffffff, 0x99aabb, 2));
      const gl = renderer.getContext(),
        gpu = gl.getParameter(
          gl.getExtension("WEBGL_debug_renderer_info").UNMASKED_RENDERER_WEBGL,
        );
      const stats = { gpu };
      const { lineHall } = await import("./src/line-hall.js");
      const targets = [];
      const level = lineHall(scene, building, { targets, addbox() {}, floor });
      const pick = targets.find(
        (o) =>
          typeof o.userData.prompt === "string" &&
          o.userData.prompt.endsWith(name.toLowerCase()),
      );
      const machines = pick.userData.use().subject.drawn;
      const group = new T.Group();
      level.add(group);
      const g = hall.groups.find((g) => g.name === name);
      const batch = new Batch(group),
        fine = new Batch(group);
      for (const item of g.items) {
        batch.owner = fine.owner = item;
        machine(batch, fine, { ...g, name: "Baseline" }, item);
      }
      batch.flush();
      fine.flush(false);
      scene.updateMatrixWorld(true);
      const bounds = new T.Box3().setFromObject(machines),
        centre = bounds.getCenter(new T.Vector3());
      const span = bounds.getSize(new T.Vector3());
      const contents = [...level.children];
      const comparison = ["hall-before", "hall-after"];
      for (const version of [
        "before",
        "after",
        ...comparison,
        ...comparison.toReversed(),
        ...comparison,
      ]) {
        const full = version.startsWith("hall");
        for (const child of contents) child.visible = full;
        group.visible = version.endsWith("before");
        machines.visible = !group.visible;
        camera.position
          .copy(centre)
          .add(
            new T.Vector3(0.55, 0.72, 1).multiplyScalar(
              Math.max(span.x, span.z),
            ),
          );
        camera.lookAt(centre);
        const frames = [];
        for (let i = 0; i < 65; i++) {
          await new Promise(requestAnimationFrame);
          camera.position.x += 0.01;
          renderer.render(scene, camera);
          if (i >= 12) frames.push(performance.now());
        }
        const samples = stats[version]?.samples ?? [];
        samples.push(
          (1000 * (frames.length - 1)) / (frames.at(-1) - frames[0]),
        );
        stats[version] = {
          count: g.items.length,
          span: span.toArray(),
          ...renderer.info.render,
          samples,
          fps: samples.toSorted((a, b) => a - b)[
            Math.floor(samples.length / 2)
          ],
        };
      }
      disposeGroup(group);
      return stats;
    }, frameTitle),
    errors,
  );
  await p.screenshot({ path: "test-results/machines-3d/ring-hall.png" });
} finally {
  await b.close();
}
