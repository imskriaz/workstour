import {
  ACESFilmicToneMapping,
  Color,
  DirectionalLight,
  FogExp2,
  HemisphereLight,
  PCFShadowMap,
  PerspectiveCamera,
  Scene,
  WebGLRenderer,
} from "three";
import { createMapLandscape } from "./map-landscape.js";
import { mapFieldOfView } from "./map-projection.js";
import { prepareScene, quietShaders } from "./shader-prep.js";

export function mapAerial(
  host,
  { render, trucks, fetchFloor, onChange },
  unavailable,
) {
  const canvas = document.createElement("canvas");
  canvas.dataset.mapAerial = "";
  canvas.dataset.quality = render.tier ?? "medium";
  canvas.setAttribute("aria-hidden", "true");
  canvas.hidden = true;
  const renderer = new WebGLRenderer({
    canvas,
    antialias: render.tier !== "low",
    powerPreference: render.tier === "high" ? "high-performance" : "low-power",
  });
  quietShaders(renderer);
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.35;
  renderer.setPixelRatio(
    Math.min(window.devicePixelRatio || 1, render.maxPixelRatio ?? 1.25),
  );
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const scene = new Scene(),
    camera = new PerspectiveCamera(mapFieldOfView, 1, 1, 24000),
    sun = new DirectionalLight(0xfff1da, 2.3);
  scene.background = new Color("#07151b");
  scene.fog = new FogExp2("#07151b", 0.00048);
  scene.add(new HemisphereLight(0x8bc9de, 0x10222a, 1.18), sun, sun.target);
  sun.shadow.mapSize.setScalar(render.shadowMapSize ?? 512);
  sun.shadow.bias = -0.00085;
  sun.shadow.normalBias = 0.32;
  let landscape;
  try {
    landscape = createMapLandscape(scene, { trucks, fetchFloor, onChange });
  } catch (error) {
    renderer.dispose();
    renderer.forceContextLoss();
    throw error;
  }
  host.prepend(canvas);
  canvas.addEventListener("webglcontextlost", unavailable);
  let width,
    height,
    shadowX,
    shadowZ,
    shadowReach,
    shaded,
    frame = 0;
  return {
    ready: () => prepareScene(renderer, scene, camera),
    draw(view, mpp, slug, dt, selection) {
      const distance = Math.hypot(
        ...view.eye.map((point, i) => point - view.target[i]),
      );
      const near = Math.max(0.15, distance * 0.07);
      const far = Math.max(1800, distance * 4);
      if (width !== view.width || height !== view.height) {
        width = view.width;
        height = view.height;
        renderer.setSize(width, height, false);
      }
      if (
        camera.near !== near ||
        camera.far !== far ||
        camera.aspect !== width / height
      ) {
        camera.aspect = width / height;
        camera.near = near;
        camera.far = far;
        camera.updateProjectionMatrix();
      }
      camera.position.set(...view.eye);
      camera.up.set(...view.up);
      camera.lookAt(...view.target);
      scene.fog.density = Math.min(0.00078, 0.00055 / mpp);
      const [x, , z] = view.target;
      const changed = landscape.update(
        mpp,
        view.footprint,
        slug,
        dt,
        selection,
      );
      // Shadows need materials of their own. They are prepared at the first
      // close look and come in when they are ready, so zooming never stops.
      const close = mpp < 1.42;
      if (close && !shaded) {
        shaded = "preparing";
        sun.castShadow = true;
        const prepared = prepareScene(renderer, scene, camera);
        sun.castShadow = false;
        prepared
          .catch(() => {})
          .then(() => {
            shaded = "ready";
            onChange?.();
          });
      }
      const shadows = close && shaded === "ready";
      const reach = Math.max(
        75,
        Math.ceil((mpp * Math.max(width, height)) / 90) * 30,
      );
      if (
        shadows &&
        (changed ||
          !sun.castShadow ||
          shadowReach !== reach ||
          Math.hypot(x - shadowX, z - shadowZ) > 35 ||
          shadowX === undefined)
      ) {
        shadowX = x;
        shadowZ = z;
        shadowReach = reach;
        sun.target.position.set(x, 0, z);
        sun.position.set(x - 180, 325, z + 180);
        Object.assign(sun.shadow.camera, {
          left: -reach,
          right: reach,
          bottom: -reach,
          top: reach,
          near: 80,
          far: 760,
        });
        sun.shadow.camera.updateProjectionMatrix();
        renderer.shadowMap.needsUpdate = true;
      }
      sun.castShadow = shadows;
      renderer.render(scene, camera);
      canvas.hidden = false;
      canvas.dataset.frame = String(++frame);
      canvas.dataset.cutaway = landscape.cutaway ?? "";
    },
    hide() {
      canvas.hidden = true;
    },
    get floorStatus() {
      return landscape.floorStatus;
    },
    retryFloor() {
      landscape.retryCutaway();
    },
    dispose() {
      canvas.removeEventListener("webglcontextlost", unavailable);
      landscape.dispose();
      sun.shadow.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
