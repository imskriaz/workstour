import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { objectForms } from "./object-forms.js";
import { steel } from "./door-post-desk.js";
import { postFinish } from "./post-finish.js";
import { pieceMesh } from "./object-model.js";
import { officeFurnishings } from "./office-furnishings.js";
import { equipmentPiece } from "./line-equipment.js";
import { machine } from "./line-machines.js";
import { inspectMachine } from "./object-inspection.js";
import { Batch, disposeGroup, solid } from "./render-kit.js";

function draw(root, model, frames) {
  if (model.pieces) {
    const finish = model.pieces.some((p) => p.form === "chair") && postFinish();
    for (const piece of model.pieces) {
      if (finish) {
        objectForms[piece.form](
          piece,
          (shape, x, y, z, w, h, d, tint, surface) => {
            const part = solid(
              root,
              shape,
              x + piece.x,
              y + piece.y,
              z + piece.z,
              w,
              h,
              d,
              tint,
            );
            if (surface !== "plain") finish(part, tint === steel);
            return part;
          },
        );
      } else {
        const mesh = pieceMesh(piece);
        mesh.rotation.y = piece.turn ?? 0;
        root.add(mesh);
      }
    }
    return null;
  }
  const { group: g, hall, item } = model;
  const office =
    item.openShelf === undefined &&
    (g.furnishing || g.overhead || hall.visitor || hall.rooms?.length) &&
    officeFurnishings(g);
  const batch = new Batch(root);
  if (office) office.draw(batch, item);
  else if (g.equipment) equipmentPiece(batch, g, item);
  else {
    const inspection = inspectMachine(
      { drawn: root, name: g.name, item },
      frames,
    );
    if (inspection) {
      // Start assembled with the park's moving parts already in place.
      inspection.adjust("xray", 0);
      return inspection;
    }
    machine(batch, batch, g, item);
  }
  batch.flush();
  return null;
}

export function showModel(canvas, model) {
  const scene = new T.Scene(),
    root = new T.Group();
  scene.add(root);
  let step, inspection, orbit, renderer, resize, frame, last;
  function dispose() {
    cancelAnimationFrame(frame);
    resize?.disconnect();
    orbit?.dispose();
    inspection?.release();
    disposeGroup(scene);
    renderer?.dispose();
    renderer?.forceContextLoss();
  }
  try {
    inspection = draw(root, model, (tick) => {
      step = tick;
      return () => {
        step = null;
      };
    });
    const bounds = new T.Box3().setFromObject(root);
    const radius = bounds.getBoundingSphere(new T.Sphere()).radius;
    if (!Number.isFinite(radius) || radius <= 0)
      throw Error("No model geometry");
    root.position.sub(bounds.getCenter(new T.Vector3()));
    root.traverse((mesh) => {
      if (mesh.isMesh) mesh.castShadow = mesh.receiveShadow = true;
    });
    scene.background = new T.Color(0xd6e1e4);
    scene.add(new T.HemisphereLight(0xf4faff, 0xc3c5c9, 1.85));
    const sun = new T.DirectionalLight(0xfff4db, 2.25);
    sun.position.set(3, 5, 3).multiplyScalar(radius);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    const side = radius * 1.8;
    Object.assign(sun.shadow.camera, {
      left: -side,
      right: side,
      bottom: -side,
      top: side,
      near: radius,
      far: radius * 10,
    });
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.normalBias = radius * 0.002;
    sun.addEventListener("removed", () => sun.shadow.dispose());
    scene.add(sun);
    const ground = new T.Mesh(
      new T.PlaneGeometry(radius * 40, radius * 40),
      new T.ShadowMaterial({ opacity: 0.21 }),
    );
    ground.userData.owned = true;
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -bounds.getSize(new T.Vector3()).y / 2 - radius * 0.002;
    ground.receiveShadow = true;
    scene.add(ground);
    const camera = new T.PerspectiveCamera(34, 1, radius / 100, radius * 80);
    renderer = new T.WebGLRenderer({ canvas, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    orbit = new OrbitControls(camera, canvas);
    orbit.minDistance = radius * 0.4;
    orbit.maxDistance = radius * 16;
    orbit.enablePan = false;
    const direction = new T.Vector3(0.58, 0.38, 1);
    if (model.pieces?.some((p) => p.form === "desk"))
      direction.set(1, 0.6, -0.7);
    if (inspection && model.item.along !== "x")
      direction.applyAxisAngle(new T.Vector3(0, 1, 0), Math.PI / 2);
    if (model.pieces?.every((p) => p.size[1] < p.size[0] * 0.4))
      direction.y = 1.65;
    let distance;
    const render = () => renderer.render(scene, camera);
    function reset() {
      camera.position.copy(direction).setLength(distance);
      orbit.update();
      render();
    }
    function fit() {
      const w = canvas.clientWidth,
        h = canvas.clientHeight;
      if (!w || !h) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      const half = Math.atan(
        Math.tan((camera.fov * Math.PI) / 360) * Math.min(1, camera.aspect),
      );
      distance = (radius * 1.09) / Math.sin(half);
      reset();
    }
    resize = new ResizeObserver(fit);
    resize.observe(canvas);
    fit();
    orbit.addEventListener("change", render);
    let previous;
    function animate(now) {
      step(Math.min((now - last) / 1000, 0.1));
      last = now;
      const state = inspection.state();
      if (
        !previous ||
        state.turn !== previous.turn ||
        state.apart !== previous.apart ||
        state.transparency !== previous.transparency
      )
        render();
      previous = state;
      frame = requestAnimationFrame(animate);
    }
    if (step) {
      last = performance.now();
      frame = requestAnimationFrame(animate);
    }
    return {
      dispose,
      inspection,
      reset,
      zoom(factor) {
        camera.position.multiplyScalar(factor);
        orbit.update();
      },
    };
  } catch (error) {
    dispose();
    throw error;
  }
}
