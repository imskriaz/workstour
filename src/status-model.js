import { drawOutdoor, outdoorView } from "./outdoor-forms.js";
import { drawMeter } from "./meter-reference.js";
import { crewAppearance, floorUniform } from "./staff-work.js";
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
import { prepareScene, quietShaders } from "./shader-prep.js";
import { makeBody } from "./people.js";
import { cardFor } from "../core/identity.js";
import { buildRegistrySpecimen } from "./registry-specimen.js";
import { createGenericInspector } from "./generic-inspector.js";
import { lineHall } from "./line-hall.js";
import { createLineFloor } from "./line-floor.js";
import { settled, wheelZoom } from "./zoom-input.js";
import { WORLD } from "../core/world.js";
import { cardReader } from "./card-reader.js";

function hasAssemblies(root) {
  let found = false;
  root.traverse((node) => (found ||= Boolean(node.userData.explodeDir)));
  return found;
}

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

function draw(root, model, frames, people, disposePeople) {
  if (model.outdoor) {
    drawOutdoor(root, model.outdoor);
    return null;
  }
  if (model.meter) {
    drawMeter(root, model.meter);
    return null;
  }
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
        const floor = WORLD.floors[piece.floorId - 1];
        const body = makeBody(root, {
          variant: piece.variant ?? 0,
          helmet: false,
          cover: "none",
          uniform: piece.job && piece.job !== "guard" ? 0 : 1,
          postUniforms: !piece.job || piece.job === "guard",
          ...(floor
            ? {
                ...crewAppearance(floor, "crew", piece.crewIndex),
                uniform: floorUniform(floor, piece.crewIndex),
              }
            : {}),
          card: cardFor({
            job: piece.job === "supervisor" ? "desk" : (piece.job ?? "guard"),
          }).colour,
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

// Embedded views leave the wheel to the page until an intentional tap or
// click. A drag that returns to its starting point is still a drag.
function pageInput(canvas, signal, onTap) {
  canvas.style.touchAction = "pan-y";
  let down,
    engaged = false;
  const within = (event) =>
    down?.pointerId === event.pointerId &&
    Math.hypot(event.clientX - down.clientX, event.clientY - down.clientY) <= 5;
  const listen = (name, fn) => canvas.addEventListener(name, fn, { signal });
  listen("pointerdown", (event) => {
    down = event.isPrimary && event.button === 0 ? event : null;
  });
  listen("pointermove", (event) => {
    if (!within(event)) down = null;
  });
  listen("pointercancel", () => {
    down = null;
  });
  listen("pointerup", (event) => {
    const tap = within(event);
    down = null;
    if (!tap) return;
    engaged = true;
    canvas.focus({ preventScroll: true });
    onTap?.(event);
  });
  listen("blur", () => {
    engaged = false;
  });
  return () => engaged;
}

export function showModel(canvas, model, { page = model.page } = {}) {
  const custom = model.scene;
  const callbacks = new Set();
  const scene = new T.Scene(),
    root = new T.Group();
  scene.add(root);
  let stepFn = null,
    inspection = null,
    generic = null,
    orbit = null,
    renderer = null,
    resize = null,
    sight = null,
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
    sight?.disconnect();
    orbit?.dispose();
    inspection?.release();
    generic?.release();
    for (const disposePerson of disposePeople) disposePerson();
    disposeGroup(scene);
    renderer?.dispose();
    renderer?.forceContextLoss();
  }
  try {
    if (!custom)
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
    // Frame the declared standing envelope while the actual rig loads.
    for (const piece of model.pieces ?? []) {
      if (piece.form !== "person") continue;
      const [w, h, d] = piece.size;
      bounds.union(
        new T.Box3().setFromCenterAndSize(
          new T.Vector3(piece.x ?? 0, (piece.y ?? 0) + h / 2, piece.z ?? 0),
          new T.Vector3(w, h, d),
        ),
      );
    }
    if (!custom && bounds.isEmpty()) throw Error("No model geometry");
    const modelRadius =
      model.pieces?.reduce(
        (largest, piece) =>
          Math.max(largest, Math.hypot(...(piece.size ?? [0, 0, 0])) / 2),
        0,
      ) ?? 0;
    const radius =
      custom?.radius ??
      Math.max(
        bounds.getBoundingSphere(new T.Sphere()).radius,
        modelRadius,
        // A whistle fills the view as a loom does; nothing smaller is shown.
        0.03,
      );
    if (!Number.isFinite(radius) || radius <= 0)
      throw Error("No model geometry");
    if (!custom) root.position.sub(bounds.getCenter(new T.Vector3()));
    root.traverse((mesh) => {
      if (!mesh.isMesh) return;
      mesh.receiveShadow = true;
      // A lone flat surface would only stripe itself with its own shadow.
      mesh.castShadow = !mesh.userData.flat;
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

    if (!custom || custom.ground) {
      const floorY = custom
        ? -radius * 0.001
        : -bounds.getSize(new T.Vector3()).y / 2 - radius * 0.003;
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
      grid.userData.owned = true;
      scene.add(grid);
    }

    const camera = new T.PerspectiveCamera(
      custom?.fov ?? 34,
      1,
      custom?.near ?? radius / 100,
      radius * 80,
    );
    renderer = quietShaders(new T.WebGLRenderer({ canvas, antialias: true }));
    const phone =
      page &&
      window.matchMedia("(pointer: coarse), (max-width: 900px)").matches;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, phone ? 1.5 : 2));
    renderer.shadowMap.enabled = custom?.shadows ?? true;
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
    const wheelEnabled =
      page &&
      pageInput(canvas, events.signal, (event) => custom?.onTap?.(event));
    if (custom) {
      orbit.enablePan = false;
      orbit.maxPolarAngle = custom.maxPolarAngle ?? Math.PI * 0.49;
    }
    const direction = new T.Vector3(0.62, 0.36, 1);
    if (model.outdoor)
      direction.fromArray(
        outdoorView(model.outdoor, bounds.getSize(new T.Vector3())),
      );
    if (model.meter) direction.set(0.45, 0.55, 1);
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
    let distance,
      // How much farther back the camera stands while the parts are apart.
      spread = 1,
      fittedReach = 1,
      zoomGoal,
      // The visitor has turned or zoomed the model since it was last fitted.
      ownView = false;
    let cameraChanged = true;
    // Nothing is drawn before the graphics card has the scene's materials: a
    // first frame that has to wait for them stops the whole page for seconds.
    let prepared = false;
    const render = () => {
      if (prepared) renderer.render(scene, camera);
    };
    const frameView = (eye, target) => {
      orbit.target.copy(target);
      camera.position.copy(eye);
      orbit.update();
    };
    const point = (v) => (Array.isArray(v) ? new T.Vector3(...v) : v);
    if (custom) {
      custom.build({
        root,
        scene,
        camera,
        canvas,
        renderer,
        frameView,
        onFrame(fn) {
          callbacks.add(fn);
          return () => callbacks.delete(fn);
        },
        onDispose(fn) {
          disposePeople.push(fn);
        },
        invalidate() {
          cameraChanged = true;
        },
      });
    }
    function reset() {
      zoomGoal = undefined;
      ownView = false;
      // Flush drag inertia before restoring the fitted camera.
      orbit.enableDamping = false;
      orbit.update();
      orbit.enableDamping = true;
      if (custom) {
        const target = point(custom.target);
        frameView(
          point(custom.eye).clone().sub(target).setLength(distance).add(target),
          target,
        );
        return render();
      }
      orbit.target.set(0, 0, 0);
      camera.position.copy(direction).setLength(distance).add(orbit.target);
      orbit.update();
      render();
    }
    function zoomBy(factor) {
      if (!Number.isFinite(factor) || factor <= 0) return;
      ownView = true;
      zoomGoal = T.MathUtils.clamp(
        (zoomGoal ?? orbit.getDistance()) * factor,
        orbit.minDistance,
        orbit.maxDistance,
      );
    }
    // Consumed before the native OrbitControls handler, so each input changes
    // the distance only once.
    canvas.addEventListener(
      "wheel",
      (event) => {
        if (page && !wheelEnabled()) {
          event.stopImmediatePropagation();
          return;
        }
        if (!event.deltaY) return;
        event.preventDefault();
        event.stopImmediatePropagation();
        zoomBy(1 / wheelZoom(event, canvas.clientHeight));
      },
      { capture: true, passive: false, signal: events.signal },
    );
    orbit.addEventListener("start", () => {
      ownView = true;
      zoomGoal = undefined;
    });
    orbit.listenToKeyEvents(canvas);
    canvas.tabIndex = 0;
    const margin = people.length ? 1.32 : 1.18;
    let covered = () => 0;
    // Parts that move outwards take the camera back with them, so that none
    // leaves the picture; joined again, it returns.
    function follow(apart) {
      const needed = Math.max(1, (generic.reach * 1.04) / (radius * margin)),
        next = 1 + (needed - 1) * apart,
        change = next / spread;
      if (change === 1) return;
      spread = next;
      distance *= change;
      orbit.maxDistance *= change;
      zoomGoal = zoomGoal && zoomGoal * change;
      camera.position
        .sub(orbit.target)
        .multiplyScalar(change)
        .add(orbit.target);
    }
    function fit() {
      const w = canvas.clientWidth,
        h = canvas.clientHeight;
      if (!w || !h) return;
      let fitted = distance;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      // What lies over the lower edge leaves the model the rest: it is fitted
      // to that and raised to its middle.
      const cover = custom ? 0 : Math.min(covered(), h * 0.4);
      if (cover) camera.setViewOffset(w, h, 0, cover / 2, w, h);
      else camera.clearViewOffset();
      const half = Math.atan(
        Math.tan((camera.fov * Math.PI) / 360) *
          Math.min(1 - cover / h, camera.aspect),
      );
      distance = (radius * margin * spread) / Math.sin(half);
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
      if (custom) {
        const start = point(custom.eye).distanceTo(point(custom.target));
        distance = custom.distance?.(camera, start) ?? start;
        // The scene may look at another place by now. Only what the new shape
        // of the canvas asks for may move the camera.
        if (fitted) fitted = start * fittedReach;
        fittedReach = distance / start;
        orbit.minDistance = custom.minDistance ?? start * 0.45;
        orbit.maxDistance = custom.maxDistance ?? distance * 2;
        orbit.maxTargetRadius = Infinity;
      }
      if (!fitted || (!ownView && !custom)) return reset();
      // A phone's address bar coming or going resizes the canvas. The visitor
      // keeps the side they turned to and how close they came.
      zoomGoal = undefined;
      camera.position
        .sub(orbit.target)
        .multiplyScalar(distance / fitted)
        .add(orbit.target);
      orbit.update();
      render();
    }
    resize = new ResizeObserver(fit);
    resize.observe(canvas);
    fit();
    orbit.addEventListener("change", () => {
      cameraChanged = true;
    });
    if (
      !custom &&
      !inspection &&
      !model.reference &&
      // Outdoor objects can be separated only where they are drawn as real
      // assemblies; planting, paving and ground are one piece.
      (!model.outdoor || hasAssemblies(root)) &&
      !people.length
    )
      generic = createGenericInspector(root, radius, render);
    const activeInspector = inspection ?? generic;

    let awaitingPeople = people.length > 0;
    if (awaitingPeople) {
      canvas.dataset.figure = "loading";
      canvas.dispatchEvent(new Event("figureloading"));
    }
    // A breathing person is drawn all the time, but not while scrolled away.
    let onScreen = !page;
    sight = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      cameraChanged = true;
    });
    sight.observe(canvas);
    let previous;
    function animate(now) {
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      if (awaitingPeople) {
        if (people.some((body) => body.group.userData.modelFailed)) {
          canvas.dataset.figure = "failed";
          canvas.dispatchEvent(new Event("figureerror"));
          return;
        }
        if (people.every((body) => body.group.userData.modelReady)) {
          awaitingPeople = false;
          canvas.dataset.figure = "ready";
          canvas.dispatchEvent(new Event("figureready"));
        }
      }
      if ((!onScreen || document.hidden) && !awaitingPeople) {
        frame = requestAnimationFrame(animate);
        return;
      }
      if (stepFn) stepFn(dt);
      for (const tick of callbacks) {
        if (tick(dt) !== false) cameraChanged = true;
      }
      const genericMoved = generic?.step(dt) ?? false;
      if (generic) follow(generic.state().apart);
      if (zoomGoal !== undefined) {
        const from = orbit.getDistance();
        const next = from + (zoomGoal - from) * settled(dt);
        const arrived = Math.abs(next - zoomGoal) < zoomGoal * 0.0001;
        camera.position
          .sub(orbit.target)
          .setLength(arrived ? zoomGoal : next)
          .add(orbit.target);
        if (arrived) zoomGoal = undefined;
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
    prepareScene(renderer, scene, camera)
      .catch(() => {})
      .then(() => {
        if (events.signal.aborted) return;
        prepared = true;
        render();
        canvas.dataset.drawn = "true";
      });

    return {
      dispose,
      inspection: activeInspector,
      isSchematic: Boolean(model.specimen),
      reset,
      // `height` tells how much of the picture's lower edge is covered.
      keepClear(height) {
        covered = height;
        fit();
      },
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
