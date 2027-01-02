// The visitor's figure on a small stage of its own. It is built by the same
// function the park uses, so what is chosen here is what walks out of the gate.
import {
  ACESFilmicToneMapping,
  DirectionalLight,
  HemisphereLight,
  PerspectiveCamera,
  Scene,
  SRGBColorSpace,
  WebGLRenderer,
} from "three";
import { bodyOf } from "../core/identity.js";
import { makeBody } from "./people.js";
import { quietShaders } from "./shader-prep.js";

// The stage. Design values: the camera stands back far enough for the tallest
// figure in a hard hat, and the figure starts a little side-on so the ID card
// and the headwear both show.
const STAGE = Object.freeze({
  fieldOfView: 30,
  eye: Object.freeze({ y: 1.05, z: 3.95 }),
  aimHeight: 0.98,
  facing: 0.42,
  turnStep: Math.PI / 8,
  dragTurn: 0.012, // radians for each pixel dragged
  walkSpeed: 1.35, // m/s, an easy indoor walk
  cycleSeconds: 1.05, // one left and one right step
  maxPixelRatio: 2,
});

// `ribbon` is the colour of the card ribbon the park issued.
export function figurePreview(host, avatar, ribbon) {
  // A canvas of its own each time: a released drawing context cannot be reused.
  const canvas = document.createElement("canvas");
  canvas.tabIndex = 0;
  canvas.setAttribute("role", "img");
  canvas.setAttribute(
    "aria-label",
    "Your figure. Drag it, or press the left and right arrow keys, to turn it",
  );
  host.append(canvas);
  const renderer = quietShaders(
    new WebGLRenderer({ canvas, antialias: true, alpha: true }),
  );
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.setPixelRatio(
    Math.min(window.devicePixelRatio || 1, STAGE.maxPixelRatio),
  );
  const scene = new Scene(),
    camera = new PerspectiveCamera(STAGE.fieldOfView, 1, 0.1, 30),
    sun = new DirectionalLight(0xffe8c7, 2.15);
  sun.position.set(2.4, 4.2, 3.6);
  scene.add(new HemisphereLight(0xf0f7ff, 0x969487, 1.55), sun);
  camera.position.set(0, STAGE.eye.y, STAGE.eye.z);
  camera.lookAt(0, STAGE.aimHeight, 0);

  let current = avatar,
    body = makeBody(scene, bodyOf(current, ribbon)),
    yaw = STAGE.facing,
    walking = false,
    phase = 0,
    last = performance.now(),
    frame = 0,
    drag = null;

  function fit() {
    const width = host.clientWidth,
      height = host.clientHeight;
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }
  const watcher = new ResizeObserver(fit);
  watcher.observe(host);
  fit();

  function draw(now) {
    frame = requestAnimationFrame(draw);
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    if (walking) phase += (dt / STAGE.cycleSeconds) * 2 * Math.PI;
    // The model faces away from the camera at rest; half a turn brings it round.
    body.group.rotation.y = Math.PI + yaw;
    body.setMotion(phase, walking ? STAGE.walkSpeed : 0, false, dt);
    renderer.render(scene, camera);
    // What the stage shows, for the browser audit.
    canvas.dataset.figure = JSON.stringify({
      ...current,
      ready: body.group.userData.modelReady === true,
      yaw: +yaw.toFixed(3),
      walking,
    });
  }
  frame = requestAnimationFrame(draw);

  const turn = (steps) => (yaw += steps * STAGE.turnStep);
  const listeners = [
    [
      "pointerdown",
      (e) => {
        if (e.button) return;
        drag = { id: e.pointerId, x: e.clientX };
        canvas.setPointerCapture(e.pointerId);
      },
    ],
    [
      "pointermove",
      (e) => {
        if (drag?.id !== e.pointerId) return;
        yaw += (e.clientX - drag.x) * STAGE.dragTurn;
        drag.x = e.clientX;
      },
    ],
    ["pointerup", () => (drag = null)],
    ["pointercancel", () => (drag = null)],
    [
      "keydown",
      (e) => {
        if (e.code !== "ArrowLeft" && e.code !== "ArrowRight") return;
        e.preventDefault();
        turn(e.code === "ArrowLeft" ? -1 : 1);
      },
    ],
  ];
  for (const [type, listener] of listeners)
    canvas.addEventListener(type, listener);

  return {
    turn,
    walk(on) {
      walking = Boolean(on);
    },
    // A new choice: the figure is rebuilt where it stands, facing as it was.
    set(next) {
      current = next;
      body.dispose();
      body = makeBody(scene, bodyOf(current, ribbon));
    },
    dispose() {
      cancelAnimationFrame(frame);
      watcher.disconnect();
      for (const [type, listener] of listeners)
        canvas.removeEventListener(type, listener);
      body.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
