// The moving scenes behind the home page's presentations. Each one is the
// park's own machines, halls and crew, shown through the shared model viewer.
import * as T from "three";
import { createInterior, FORMS } from "./machines.js";
import { createFloorPeople } from "./floor-people.js";
import { makeParts } from "./equipment-parts.js";
import { disposeGroup } from "./render-kit.js";
import { equipmentPiece } from "./line-equipment.js";
import { form } from "./stock.js";
import { initialState } from "./safety.js";
import { stationSpec } from "../shared/station-forms.js";

export function equipmentTitles(installed, template) {
  return installed.byTemplate[template]
    .filter(({ id }) => /^\d+$/.test(id))
    .map(({ title }) => title);
}

// Keep the whole batch in one WebGL context. Fit each station with its two
// pallets into a common envelope so a step change preserves the chosen angle.
export function traceScene(data, installed, playback, changed) {
  const span = 10;
  const seconds = 5;
  const target = new T.Vector3(0, 1.25, 0);
  const model = {
    radius: span * 0.62,
    ground: true,
    target,
    eye: [1.9, 4.9, 11],
    distance(camera) {
      const half = Math.tan(T.MathUtils.degToRad(camera.fov / 2));
      return Math.max(3.25, (span * 0.55) / camera.aspect) / half + 1.35;
    },
    build({ root, onFrame, invalidate, canvas }) {
      let current,
        elapsed = 0,
        step = 0,
        move;
      function select(index) {
        step = (index + data.trace.length) % data.trace.length;
        elapsed = 0;
        if (current) disposeGroup(current);
        current = new T.Group();
        root.add(current);
        const [, template, source, input, words] = data.trace[step];
        const output = data.trace[step + 1]?.[3] ?? data.packed;
        const floor = {
          template,
          equipment: equipmentTitles(installed, template),
        };
        const spec = stationSpec(floor, source);
        const recipe = FORMS[spec.variant ?? spec.key];
        const [build, ...args] = Array.isArray(recipe) ? recipe : [recipe];
        const parts = makeParts(current, spec, floor);
        build(parts, args);
        const state = initialState();
        const { width, depth, rate = 0.34 } = parts.bounds;
        const pallet = { kind: "platform", length: 1.48, width: 1.25 };
        const offset = (width + pallet.length) / 2 + 0.28;
        current.scale.setScalar(span / (offset * 2 + pallet.length));
        for (const [x, material] of [
          [-offset, input],
          [offset, output],
        ]) {
          const z = depth * 0.24;
          equipmentPiece(parts, pallet, { x, z, along: "x" });
          form(parts, material, x, 0.14, z);
        }
        // Add feed motion only where the park form has a static workpiece.
        if (spec.key === "sewing") {
          parts.moving(
            -0.35,
            0.874,
            0,
            (piece, angle, cycle) => {
              piece.position.z = (0.5 - (cycle % 1)) * 0.32;
            },
            (piece) => piece.cloth(0, 0, 0, 0.41, 0.38),
          );
        }
        if (spec.key === "cnc") {
          parts.moving(
            0,
            1.003,
            0.14,
            (piece, angle, cycle) => {
              piece.position.x = ((cycle % 1) - 0.5) * width * 0.74;
            },
            (piece) => piece.cloth(0, 0, 0, 0.57, 0.55, "#7896ab"),
          );
        }
        const update = parts.finish();
        move = () => update(elapsed * rate, state);
        move();
        canvas.dataset.machine = spec.key;
        canvas.setAttribute("aria-label", spec.title);
        changed(step, words);
        invalidate();
      }
      model.select = select;
      select(0);
      onFrame((dt) => {
        if (!playback.playing) return false;
        elapsed += dt;
        if (elapsed >= seconds) select(step + 1);
        else move();
      });
    },
  };
  return model;
}

const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const between = (a, b, t) => a.clone().lerp(b, t);

// A working hall with its installed machines and its crew at their posts.
// `stops` says, from the people found there, where the camera goes in turn;
// `picked` hears about a person or machine the visitor pressed.
export function hallScene(floor, { stops, playback, changed, picked, ready }) {
  const seconds = 7,
    glide = 1100;
  const model = {
    radius: 9,
    eye: [9, 7, 12],
    target: [0, 0.8, 0],
    near: 0.08,
    fov: 38,
    minDistance: 1.4,
    maxDistance: 34,
    maxPolarAngle: Math.PI * 0.47,
    // An upright screen sees less to the sides, so it stands further back.
    distance: (camera, start) => start * reach(camera),
    onTap: () => {},
    build({
      root,
      camera,
      canvas,
      renderer,
      frameView,
      onFrame,
      onDispose,
      invalidate,
    }) {
      // Nothing large moves in the hall, so its shadows are drawn a few times
      // a second and every other frame is spent on the scene itself.
      renderer.shadowMap.autoUpdate = false;
      let shadowAge = Infinity;
      const viewer = new T.Vector3();
      let inner,
        people,
        gone = false,
        places = [],
        step = 0,
        elapsed = 0,
        time = 0,
        move = null;
      const crew = [];
      const poseOf = ({ eye, target }) => {
        const to = new T.Vector3(...target);
        const from = new T.Vector3(...eye).sub(to);
        return { to, from: from.multiplyScalar(reach(camera)).add(to) };
      };
      function look(place, jump) {
        model.eye = place.eye;
        model.target = place.target;
        const { from, to } = poseOf(place);
        if (jump || still()) {
          move = null;
          frameView(from, to);
        } else
          move = {
            began: performance.now(),
            eye: camera.position.clone(),
            target: move?.now ?? model.looking ?? to,
            from,
            to,
          };
        model.looking = to;
        invalidate();
      }
      model.select = (index, jump) => {
        if (!places.length) return;
        step = (index + places.length) % places.length;
        elapsed = 0;
        look(places[step], jump);
        changed(step, places[step]);
      };
      // Whoever speaks faces their work again when someone else answers.
      model.speak = (person) => {
        for (const other of crew)
          other.group.userData.talking = other === person;
      };
      model.onTap = (event) => {
        if (!inner) return;
        const box = canvas.getBoundingClientRect();
        const ray = new T.Raycaster();
        ray.setFromCamera(
          new T.Vector2(
            ((event.clientX - box.left) / box.width) * 2 - 1,
            1 - ((event.clientY - box.top) / box.height) * 2,
          ),
          camera,
        );
        // A person in front of a machine is the one who was pressed.
        const near = (object, size, lift) =>
          ray.ray.intersectBox(
            new T.Box3().setFromCenterAndSize(
              object.getWorldPosition(new T.Vector3()).add(lift),
              size,
            ),
            new T.Vector3(),
          );
        let best = null;
        const offer = (found, at) => {
          const distance = at?.distanceTo(camera.position);
          if (at && (!best || distance < best.distance))
            best = { ...found, distance };
        };
        for (const person of crew)
          offer(
            { person },
            near(
              person.group,
              new T.Vector3(0.6, 1.6, 0.6),
              new T.Vector3(0, 0.8, 0),
            ),
          );
        for (const station of inner.stations) {
          const { x0, x1, y0, y1, z0, z1 } = station.footprint;
          // Rails and busbars hang over everything and would take each press.
          if (y0 > 1.5 || ["overhead", "rail"].includes(station.spec.key))
            continue;
          offer(
            { station },
            ray.ray.intersectBox(
              new T.Box3(
                new T.Vector3(x0, y0, z0),
                new T.Vector3(x1, y1, z1),
              ).translate(inner.group.getWorldPosition(new T.Vector3())),
              new T.Vector3(),
            ),
          );
        }
        if (best) picked(best);
      };
      // A hand on the scene stops the camera where it is.
      for (const type of ["pointerdown", "wheel"])
        canvas.addEventListener(
          type,
          () => {
            if (move) model.looking = move.now ?? model.looking;
            move = null;
          },
          { passive: true },
        );
      onDispose(() => {
        gone = true;
        people?.dispose();
        inner?.dispose();
      });
      onFrame((dt) => {
        if (!inner) return false;
        if (playback.playing) {
          elapsed += dt;
          if (elapsed >= seconds) model.select(step + 1);
        }
        if (move) {
          // By the clock, so that a slow device arrives on time as well.
          const t = Math.min(1, (performance.now() - move.began) / glide);
          const ease = t * t * (3 - 2 * t);
          move.now = between(move.target, move.to, ease);
          frameView(between(move.eye, move.from, ease), move.now);
          if (t === 1) move = null;
        }
        // A visitor who asked for less motion starts the hall with Play.
        const resting = !playback.playing && still();
        // Far crew are drawn simpler and moved less often, as in the park, but
        // the view over the whole hall never leaves a machine without its crew.
        viewer.copy(camera.position).clampLength(0, 22);
        people.step(resting ? 0 : dt, time, viewer);
        if (resting) return Boolean(move);
        time += dt;
        inner.step(dt);
        shadowAge += dt;
        if (shadowAge > 0.25) {
          shadowAge = 0;
          renderer.shadowMap.needsUpdate = true;
        }
      });
      createInterior(floor, {
        isCurrent: () => !gone,
        cutaway: true,
        onSound() {},
      }).then((built) => {
        if (!built || gone) return built?.dispose();
        inner = built;
        root.add(inner.group);
        people = createFloorPeople(
          inner.group,
          floor,
          inner.stations,
          inner.boxes,
        );
        inner.group.traverse((object) => {
          if (object.userData.contact) crew.push({ group: object });
        });
        // Draw everyone once at their post, moving or not.
        people.step(0.05, 0);
        places = stops(crew, inner);
        canvas.dataset.hall = floor.code;
        ready?.(crew, inner);
        renderer.shadowMap.needsUpdate = true;
        model.select(0, true);
      });
    },
  };
  return model;
}

const reach = ({ aspect }) => Math.max(1, 1.2 / aspect);

// A place to stand that looks at one person from the front quarter.
export function facing(person, { distance = 2.6, side = 0.7, height = 1.5 }) {
  const { position, rotation, userData } = person.group;
  const turn = rotation.y + Math.PI + side;
  const chest = userData.seated ? 0.85 : 1.1;
  return {
    target: [position.x, chest, position.z],
    eye: [
      position.x + Math.sin(turn) * distance,
      height,
      position.z + Math.cos(turn) * distance,
    ],
  };
}
