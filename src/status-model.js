import { drawPracticeForm } from "./practice-form-model.js";
import { drawLab } from "./lab-reference.js";
import { drawGate } from "./gate-reference.js";
import { drawReceiving } from "./receiving-reference.js";
import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { objectForms } from "./object-forms.js";
import { steel } from "./door-post-desk.js";
import { postFinish } from "./post-finish.js";
import { pieceMesh } from "./object-model.js";
import { drawFitting, officeFurnishings } from "./office-furnishings.js";
import { equipmentPiece } from "./line-equipment.js";
import { machine } from "./line-machines.js";
import { inspectMachine } from "./object-inspection.js";
import { Batch, disposeGroup, solid } from "./render-kit.js";
import { makeBody } from "./people.js";
import { cardFor } from "../core/identity.js";
import { buildRegistrySpecimen } from "./registry-specimen.js";
import { createGenericInspector } from "./generic-inspector.js";
import { lineHall } from "./line-hall.js";
import { createLineFloor } from "./line-floor.js";
import { WORLD } from "../core/world.js";
import { cardReader } from "./card-reader.js";

// Hierarchy floor records used to fall through to the small schematic block
// in registry-entity-specimen.js. The real campus renderer already has the
// authoritative hall layout, machine footprints, walls, floor finish and
// signage, so reuse it for a floor inspection instead of inventing a second
// approximation for Status and Library.
function drawFloorScene(root, specimen) {
  const code = specimen?.code;
  const floor = WORLD.floors.find((entry) => entry.code === code);
  if (!floor) return false;
  const source = WORLD.buildings[floor.division - 1];
  if (!source) return false;
  // The campus scene places a building in world coordinates. A viewer needs
  // the same geometry centred in its own stage, so retain all layout data and
  // neutralise only the building origin.
  const building = { ...source, x: 0, z: 0 };
  const targets = [];
  const hall = lineHall(root, building, { floor, targets, addbox() {} });
  if (!hall) return false;
  root.add(createLineFloor(floor).group);
  return true;
}

function drawGeneric(root, spec) {
  const category = spec.category;
  const tint =
    category === "machine"
      ? "#546d75"
      : category === "record"
        ? "#e3d7b4"
        : "#73878a";
  const width = category === "machine" ? 1.15 : category === "record" ? 0.8 : 1;
  const height =
    category === "machine" ? 0.92 : category === "record" ? 0.12 : 0.72;
  const depth =
    category === "machine" ? 0.82 : category === "record" ? 0.62 : 0.62;
  solid(root, "box", 0, height / 2, 0, width, height, depth, tint);
  if (category === "role") {
    solid(
      root,
      "cyl",
      0,
      height * 0.62,
      0,
      width * 0.28,
      height * 0.5,
      width * 0.28,
      "#cf9f82",
    );
    solid(
      root,
      "cyl",
      0,
      height * 0.22,
      0,
      width * 0.38,
      height * 0.46,
      depth * 0.38,
      "#345b71",
    );
    solid(
      root,
      "cyl",
      -width * 0.22,
      height * 0.16,
      0,
      width * 0.1,
      height * 0.38,
      depth * 0.1,
      "#22333b",
    );
    solid(
      root,
      "cyl",
      width * 0.22,
      height * 0.16,
      0,
      width * 0.1,
      height * 0.38,
      depth * 0.1,
      "#22333b",
    );
  } else if (category === "machine") {
    solid(
      root,
      "box",
      0,
      height * 0.64,
      depth / 2 + 0.012,
      width * 0.54,
      height * 0.22,
      0.025,
      "#1e3e49",
    );
    solid(
      root,
      "cyl",
      0,
      height * 0.34,
      depth / 2 + 0.03,
      0.16,
      0.08,
      0.16,
      "#f2b24a",
    );
  } else if (category === "equipment") {
    solid(
      root,
      "box",
      0,
      height + 0.06,
      0,
      width * 0.8,
      0.07,
      depth * 0.82,
      "#b5c1c1",
    );
  } else if (category === "record") {
    solid(
      root,
      "box",
      0,
      height + 0.04,
      0,
      width * 0.86,
      0.025,
      depth * 0.86,
      "#f8f3e4",
    );
  }
}

function draw(root, model, frames, people, disposePeople) {
  if (model.paper) {
    drawPracticeForm(root, model.paper);
    return null;
  }
  if (model.kind) {
    if (["platform", "ticket-book", "clamp-truck"].includes(model.kind))
      drawReceiving(root, model.kind);
    else if (
      ["barrier", "mirror", "cabin", "keys", "kit-rack"].includes(model.kind)
    )
      drawGate(root, model.kind);
    else drawLab(root, model.kind);
    return null;
  }
  if (model.fitting) {
    const batch = new Batch(root);
    drawFitting(batch, model.fitting, { x: 0, z: 0, along: "x" });
    batch.flush();
    return null;
  }
  if (model.generic) {
    drawGeneric(root, model.generic);
    return null;
  }
  if (model.doorReader) {
    const reader = cardReader(root, 0, 0, 0);
    disposePeople.push(reader.userData.dispose);
    return null;
  }
  if (model.floorScene) {
    if (drawFloorScene(root, model.floorScene)) return null;
    return null;
  }
  if (model.specimen?.entityType === "floor") {
    if (drawFloorScene(root, model.specimen)) return null;
  }
  if (model.specimen) {
    buildRegistrySpecimen(root, model.specimen, people, disposePeople);
    return null;
  }
  if (model.pieces) {
    const finish = model.pieces.some((p) => p.form === "chair") && postFinish();
    for (const piece of model.pieces) {
      if (piece.form === "person") {
        const body = makeBody(root, {
          variant: piece.variant ?? 0,
          helmet: false,
          cover: "none",
          uniform: piece.job && piece.job !== "guard" ? 0 : 1,
          postUniforms: !piece.job || piece.job === "guard",
          card: cardFor({ job: piece.job ?? "guard" }).colour,
          task: null,
        });
        body.group.position.set(piece.x ?? 0, piece.y ?? 0, piece.z ?? 0);
        body.group.scale.setScalar((piece.size?.[1] ?? 1.8) / 1.8);
        body.group.rotation.y = (piece.turn ?? 0) + Math.PI;
        people.push(body);
        disposePeople.push(() => body.dispose());
        continue;
      }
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
    officeFurnishings(g, true);
  const batch = new Batch(root);
  if (office) office.draw(batch, item);
  else if (g.equipment) equipmentPiece(batch, g, item);
  else {
    const inspection = inspectMachine(
      { drawn: root, name: g.name, item },
      frames,
    );
    if (inspection) {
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
  let stepFn = null,
    inspection = null,
    generic = null,
    orbit = null,
    renderer = null,
    resize = null,
    frame = 0,
    last = 0,
    autoOrbit = false;
  const people = [],
    disposePeople = [];
  const events = new AbortController();
  function dispose() {
    events.abort();
    cancelAnimationFrame(frame);
    resize?.disconnect();
    orbit?.dispose();
    inspection?.release();
    generic?.release();
    for (const disposePerson of disposePeople) disposePerson();
    disposeGroup(scene);
    renderer?.dispose();
    renderer?.forceContextLoss();
  }
  try {
    inspection = draw(
      root,
      model,
      (tick) => {
        stepFn = tick;
        return () => {
          stepFn = null;
        };
      },
      people,
      disposePeople,
    );
    const bounds = new T.Box3().setFromObject(root);
    if (bounds.isEmpty()) throw Error("No model geometry");
    const modelRadius =
      model.pieces?.reduce(
        (largest, piece) =>
          Math.max(largest, Math.hypot(...(piece.size ?? [0, 0, 0])) / 2),
        0,
      ) ?? 0;
    const radius = Math.max(
      bounds.getBoundingSphere(new T.Sphere()).radius,
      modelRadius,
      model.doorReader || model.reference ? 0 : 0.4,
    );
    if (!Number.isFinite(radius) || radius <= 0)
      throw Error("No model geometry");
    root.position.sub(bounds.getCenter(new T.Vector3()));
    root.traverse((mesh) => {
      if (mesh.isMesh) mesh.castShadow = mesh.receiveShadow = true;
    });
    scene.background = new T.Color(0xdce6e9);
    scene.add(new T.HemisphereLight(0xf6fbff, 0x9aaab0, 1.85));
    const sun = new T.DirectionalLight(0xfff4de, 2.2);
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

    const floorY = -bounds.getSize(new T.Vector3()).y / 2 - radius * 0.003;
    const ground = new T.Mesh(
      new T.PlaneGeometry(radius * 40, radius * 40),
      new T.ShadowMaterial({ opacity: 0.2 }),
    );
    ground.userData.owned = true;
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = floorY;
    ground.receiveShadow = true;
    scene.add(ground);

    const grid = new T.GridHelper(radius * 7, 14, 0x73929b, 0xb8c8cd);
    grid.position.y = floorY + 0.001;
    grid.material.transparent = true;
    grid.material.opacity = 0.42;
    scene.add(grid);

    const camera = new T.PerspectiveCamera(34, 1, radius / 100, radius * 80);
    renderer = new T.WebGLRenderer({ canvas, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    orbit = new OrbitControls(camera, canvas);
    orbit.minDistance = radius * 0.4;
    orbit.maxDistance = radius * 16;
    orbit.enableDamping = true;
    orbit.dampingFactor = 0.08;
    orbit.zoomSpeed = 0.7;
    orbit.enablePan = true;
    orbit.screenSpacePanning = true;
    orbit.autoRotate = false;
    orbit.autoRotateSpeed = 1.6;
    const direction = new T.Vector3(0.62, 0.36, 1);
    if (people.length) direction.set(0.28, 0.16, 1);
    if (model.pieces?.some((p) => p.form === "desk"))
      direction.set(1, 0.6, -0.7);
    if (inspection && model.item.along !== "x")
      direction.applyAxisAngle(new T.Vector3(0, 1, 0), Math.PI / 2);
    if (model.pieces?.every((p) => p.size[1] < p.size[0] * 0.4))
      direction.y = 1.65;
    const book = model.pieces?.find((piece) => piece.recordVariant);
    if (model.paper || model.kind === "ticket-book")
      direction.set(0.14, 2.9, 1);
    if (model.kind === "platform") direction.set(0.5, 0.7, 1);
    if (model.kind === "clamp-truck") direction.set(1, 0.43, 0.78);
    if (book)
      direction
        .set(0.14, 2.9, 1)
        .applyAxisAngle(new T.Vector3(0, 1, 0), book.turn ?? 0);
    let distance, zoomGoal;
    const render = () => renderer.render(scene, camera);
    function reset() {
      zoomGoal = undefined;
      // Flush drag inertia before restoring the fitted camera.
      orbit.enableDamping = false;
      orbit.update();
      orbit.enableDamping = true;
      orbit.target.set(0, 0, 0);
      camera.position.copy(direction).setLength(distance).add(orbit.target);
      orbit.update();
      render();
    }
    function zoomBy(factor) {
      if (!Number.isFinite(factor) || factor <= 0) return;
      zoomGoal = T.MathUtils.clamp(
        (zoomGoal ?? orbit.getDistance()) * factor,
        orbit.minDistance,
        orbit.maxDistance,
      );
    }
    // Wheel deltas may be pixels, lines or pages. Consume them before the
    // native OrbitControls handler so each input changes distance only once.
    canvas.addEventListener(
      "wheel",
      (event) => {
        if (!event.deltaY) return;
        event.preventDefault();
        event.stopImmediatePropagation();
        const unit =
          event.deltaMode === 2
            ? canvas.clientHeight
            : event.deltaMode === 1
              ? 16
              : 1;
        zoomBy(
          Math.exp(T.MathUtils.clamp(event.deltaY * unit * 0.0018, -1, 1)),
        );
      },
      { capture: true, passive: false, signal: events.signal },
    );
    orbit.addEventListener("start", () => {
      zoomGoal = undefined;
    });
    orbit.listenToKeyEvents(canvas);
    canvas.tabIndex = 0;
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
      distance = (radius * (people.length ? 1.32 : 1.18)) / Math.sin(half);
      if (book) {
        const [bw, bh, bd] = book.size;
        const vertical = Math.tan((camera.fov * Math.PI) / 360);
        distance =
          (Math.max((bw + bd * 0.08) / camera.aspect, bd + bh * 0.3) * 0.55) /
            vertical +
          bh;
      }
      // Keep wheel and pinch zoom inside the fitted subject envelope. The
      // radius-only ceiling allowed a large scene to drift into an empty grid.
      const extent = bounds.getBoundingSphere(new T.Sphere()).radius;
      orbit.minDistance = Math.max(extent + camera.near * 2, distance * 0.22);
      // Bound the target even while damping or pinching. A sphere inside
      // the narrower field of view keeps the centred subject in frame through
      // any subsequent orbit, including a zoom straight to the near limit.
      orbit.maxTargetRadius = orbit.minDistance * Math.sin(half) * 0.8;
      orbit.maxDistance = Math.max(distance * 2.5, radius * 2.2);
      reset();
    }
    resize = new ResizeObserver(fit);
    resize.observe(canvas);
    fit();
    let cameraChanged = true;
    orbit.addEventListener("change", () => {
      cameraChanged = true;
    });
    if (!inspection && !model.reference)
      generic = createGenericInspector(root, radius, render);
    const activeInspector = inspection ?? generic;

    let previous;
    function animate(now) {
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      if (stepFn) stepFn(dt);
      const genericMoved = generic?.step(dt) ?? false;
      if (zoomGoal !== undefined) {
        const from = orbit.getDistance();
        const next = T.MathUtils.damp(from, zoomGoal, 18, dt);
        const settled = Math.abs(next - zoomGoal) < zoomGoal * 0.0001;
        camera.position
          .sub(orbit.target)
          .setLength(settled ? zoomGoal : next)
          .add(orbit.target);
        if (settled) zoomGoal = undefined;
      }
      orbit.update(dt);
      const state = activeInspector?.state();
      if (
        people.length ||
        genericMoved ||
        cameraChanged ||
        state?.turn !== previous?.turn ||
        state?.apart !== previous?.apart ||
        state?.transparency !== previous?.transparency
      )
        render();
      cameraChanged = false;
      previous = state;
      frame = requestAnimationFrame(animate);
    }
    last = performance.now();
    frame = requestAnimationFrame(animate);

    return {
      dispose,
      inspection: activeInspector,
      isSchematic: Boolean(model.specimen),
      reset,
      zoom(factor) {
        zoomBy(factor);
      },
      setAutoOrbit(on) {
        autoOrbit = Boolean(on);
        orbit.autoRotate = autoOrbit;
        render();
      },
    };
  } catch (error) {
    dispose();
    throw error;
  }
}
