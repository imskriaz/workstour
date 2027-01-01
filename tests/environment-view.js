import * as T from "three";
import { campusWorld } from "../src/campus-world.js";
import { siteOf } from "../shared/site.js";
import { daylight } from "../src/daylight.js";
import { mapProjection } from "../src/map-projection.js";
import { mapAerial } from "../src/map-aerial.js";
import { adaptRender } from "../core/quality.js";
import { createParkDrawing } from "../src/campus-drawing.js";
import explorerStyles from "../src/campus-explorer.css?inline";
import { CAMPUSES } from "../shared/campus.js";

const site = siteOf(
  new URLSearchParams(location.search).get("site") || "woven-garments-washing",
);
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(66, 1, 0.055, 242);
const renderer = new T.WebGLRenderer({
  antialias: true,
  powerPreference: "high-performance",
});
renderer.toneMapping = T.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.shadowMap.type = T.PCFShadowMap;
renderer.shadowMap.enabled = true;
renderer.shadowMap.autoUpdate = false;
scene.fog = new T.FogExp2("#bdd1d3", 0.0048);
daylight(scene, renderer);
const sun = new T.DirectionalLight(0xffe8c7, 2.35);
scene.add(new T.HemisphereLight(0xf0f7ff, 0x6f766f, 1.35), sun, sun.target);
sun.castShadow = true;
Object.assign(sun.shadow.camera, {
  left: -25,
  right: 25,
  top: 23,
  bottom: -23,
  near: 1,
  far: 116,
});
sun.shadow.camera.updateProjectionMatrix();
sun.shadow.bias = -0.0008;
sun.shadow.normalBias = 0.025;
document.body.style.margin = 0;
document.body.append(renderer.domElement);
const world = campusWorld(scene, site, [], {});
const d = site.buildings[0],
  g = site.gate;
const gl = renderer.getContext();
console.log(
  "device",
  gl.getParameter(
    gl.getExtension("WEBGL_debug_renderer_info").UNMASKED_RENDERER_WEBGL,
  ),
  "boxes",
  world.boxes.length,
  "targets",
  world.targets.length,
);
let atlas;
const drawing = createParkDrawing(),
  svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
const style = document.createElement("style");
style.textContent = explorerStyles;
document.head.append(style);
window.capture = async (view, tier, offset = 0, frames = 0) => {
  const width = innerWidth,
    height = innerHeight;
  const quality = adaptRender(
    {
      quality: tier,
      maxPixelRatio: 1,
      minPixelRatio: 1,
      shadowMapSize: 1024,
      viewDistance: 242,
    },
    { threads: width === 390 ? 2 : 4 },
  );
  if (view.startsWith("atlas")) {
    renderer.domElement.remove();
    if (!atlas) {
      document.body.className = "campus-explorer";
      document.body.style.height = "100vh";
      svg.dataset.mapDrawing = "";
      document.body.append(svg);
      drawing.mount(svg);
      drawing.select(CAMPUSES.find((c) => c.slug === site.slug));
      atlas = mapAerial(
        document.body,
        { render: quality, trucks: true },
        () => {},
      );
    }
    const far = view === "atlas-far",
      scale = far ? Math.max(2.5, 1450 / width) : Math.max(0.11, 86 / width);
    const projection = mapProjection(
      site.origin.x + (far ? 0 : d.x),
      site.origin.z + (far ? 0 : d.z + 12),
      scale,
      width,
      height,
    );
    const [cx, , cz] = projection.target;
    const bounds = [
      cx - (width * scale) / 2,
      cz - (height * scale) / 2,
      width * scale,
      height * scale,
    ];
    svg.setAttribute("viewBox", bounds.join(" "));
    const layout = view === "atlas-layout";
    drawing.setView(
      scale,
      layout ? "layout" : "3d",
      bounds,
      layout ? null : projection,
    );
    if (layout) atlas.hide();
    else {
      // Populate the deferred plots before measuring label alignment.
      for (let i = 0; i < (far ? CAMPUSES.length : 1); i++)
        atlas.draw(projection, scale, site.slug, 0);
    }
    if (svg.getBoundingClientRect().top !== 0)
      throw Error("atlas overlay displaced");
    return;
  }
  renderer.setSize(width, height);
  if (sun.shadow.mapSize.x !== quality.shadowMapSize) {
    sun.shadow.map?.dispose();
    sun.shadow.map = null;
    sun.shadow.mapSize.setScalar(quality.shadowMapSize);
  }
  const [x, z, tx, ty, tz] = {
    gate: [g.x, g.z - 4, g.x + 9, 2.5, g.z - 32],
    road: [d.x + 19, d.z + 29, d.x + 3, 5, d.z + 10],
    entrance: [d.x + 1, d.z + 20, d.x, 2.35, d.z + 13],
    approach: [d.x + 12, d.z + 46 - offset, d.x + offset, 6, d.z + 12],
    pan: [g.x, g.z - 4, g.x + 9 + offset * 0.45, 2.5, g.z - 32],
    still: [g.x, g.z - 4, g.x + 9, 2.5, g.z - 32],
  }[view];
  camera.aspect = width / height;
  camera.far = quality.viewDistance;
  camera.updateProjectionMatrix();
  camera.position.set(x, 1.65, z);
  camera.lookAt(tx, ty, tz);
  sun.target.position.set(x, 0, z);
  sun.position.set(x - 44, 74, z + 33);
  renderer.shadowMap.needsUpdate = true;
  world.locality({ x, y: 0, z });
  world.update(0, 0, { x, y: 0, z });
  const draw = () => renderer.render(scene, camera);
  draw();
  if (frames) {
    const next = () => new Promise(requestAnimationFrame);
    for (let i = 0; i < 5; i++) {
      await next();
      draw();
    }
    const start = await next();
    for (let i = 0; i < frames; i++) {
      draw();
      await next();
    }
    return {
      ...renderer.info.render,
      ...renderer.info.memory,
      ms: (performance.now() - start) / frames,
    };
  }
};
