import * as T from "three";
import { guidance } from "./guidance.js";
import { createTouchInput } from "./touch-input.js";
import { settled, wheelZoom } from "./zoom-input.js";
import "./touch-controls.css";
import "./together.css";
import "./together-chat.css";
import { FLOORS, H } from "../shared/campus.js";
import { angleDelta, clamp } from "../core/math.js";
import { SHELL } from "../core/world.js";
import { lineHallOf } from "../core/line-layout.js";
import { pointerGestures, pointerNavigation } from "./pointer-navigation.js";
import { campusWorld } from "./campus-world.js";
import { createShuttle } from "./campus-shuttle.js";
import { createRegionalRide } from "./regional-ride.js";
import { objectOutline } from "./object-outline.js";
import { crewRadio } from "./crew-radio.js";
import { infoPanel } from "./info-panel.js";
import { inspectMachine } from "./object-inspection.js";
import { createParkInfo } from "./park-info.js";
import { WorksAudio } from "./park-sound.js";
import { createSoundButton } from "./sound-button.js";
import { requestPassenger } from "./passenger-lift.js";
import { daylight } from "./daylight.js";
import { createFloorPeople } from "./floor-people.js";
import { FloorSector } from "./sector.js";
import { makeBody, move, follow, RUN } from "./motion.js";
import { disposeKit } from "./render-kit.js";
import { prepareScene, quietShaders } from "./shader-prep.js";
import { disposeObjectModels } from "./object-model.js";
import { createKernel } from "../core/kernel.js";
import { createDoorCrossing, DOOR_WALK_OPEN } from "../core/door-crossing.js";
import { createDoorWalk, walkLegs } from "./door-walk.js";
import { FLOOR_VISIT_PURPOSE } from "../core/floor-entry-register.js";
import { CARDS, bodyOf, cardFor, cleanAvatar } from "../core/identity.js";
import { READER, createCardTap } from "./card-reader.js";
import { blocked } from "../shared/traversal.js";
import { TOGETHER } from "../shared/presence.js";
import { createTogether } from "./together.js";

// The keys that walk the visitor.
const MOVE_KEYS = Object.freeze([
  "KeyW",
  "KeyA",
  "KeyS",
  "KeyD",
  "ArrowUp",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
]);
// One visit to one site. Going to another campus is a new engine: dispose
// this one and start another with that campus's site.
// How far from a door's reader a visitor is no longer at it, in metres. A
// design value.
const AWAY_FROM_DOOR = 5;
// How far beside its stopping place a visitor waits for the car, and how near
// it stands when it can be boarded, in metres. Design values.
const CAR_WAIT = 1.9;
const CAR_REACH = 3.4;
// How near the guide goes to a fixture, in metres: the nearest it can.
const FIXTURE_REACH = [2.08, 3];
// Walking in: seconds to wait for the door and a clear way, and between tries.
const ENTRY = Object.freeze({ patience: 4, again: 0.6 });
// Seconds held up within reach of it before that is near enough.
const ERRAND_STILL = 0.6;
const WAY_BLOCKED = "The way there is blocked. Move a little and try again.";
// Metres after which a visitor has walked. A design value.
const FIRST_STEPS = 1.5;
// How near to a reader a visitor who walked there is at its door, in metres.
const AT_DOOR = 1.8;
// How the view comes round to where a walk leads, in radians a second, and how
// long it stays where the visitor turned it, in seconds. Design values.
const LOOK_AHEAD = Object.freeze({ turn: 2.4, rest: 2.5 });
// How an object is looked at: the room left round it, and the closest view, in
// degrees. Design values.
const OBJECT_VIEW = Object.freeze({
  margin: 2.6,
  closest: 24,
  // In portrait the head and its raised cover share the space above the panel.
  headOffset: 0.3,
  portraitLens: 84,
});

function cuttingTelemetry(active) {
  if (!active?.inner.group.visible || !active.f.fitOut) return null;
  const point = new T.Vector3();
  return Object.fromEntries(
    active.inner.stations.map(({ id, spec, actions, state }) => [
      spec.fitKey,
      {
        id,
        state,
        controls: Object.fromEntries(
          Object.entries(actions)
            .filter(([, object]) => object.visible)
            .map(([action, object]) => [
              action,
              object.getWorldPosition(point).toArray(),
            ]),
        ),
      },
    ]),
  );
}

function guardReviewTelemetry(actor, doors) {
  if (!actor?.visible || !actor.userData.modelReady) return null;
  const targets = actor.userData.workTargets;
  const pen = doors.get(actor.userData.contact?.floor)?.pen;
  const point = new T.Vector3();
  const position = (name) =>
    actor.getObjectByName(name)?.getWorldPosition(point).toArray();
  return {
    ...(pen && {
      pen: {
        ...pen.sample(),
        stage: targets?.pen?.stage ?? "docked",
        contact: targets?.pen?.contact ?? false,
        grip: targets?.pen?.grip ?? 0,
        progress: targets?.pen?.progress ?? 0,
        index: position("RightHandIndex4"),
        thumb: position("RightHandThumb4"),
      },
    }),
    weight: targets?.reviewWeight ?? 0,
    seatWeight: targets?.seatWeight ?? 0,
    hips: position("Hips"),
    fingers:
      targets?.reviewWeight === 1
        ? ["Left", "Right"].map((side) => position(side + "HandMiddle4"))
        : null,
  };
}

function cuttingCrewTelemetry(active) {
  if (!active?.inner.group.visible || !active.f.fitOut) return null;
  const point = new T.Vector3();
  const crew = active.inner.group.getObjectByName("Floor crew");
  return crew?.children.map((actor) => {
    const { contact, workTargets, activity, idleStation, talking, modelReady } =
      actor.userData;
    return {
      index: contact.index,
      position: actor.getWorldPosition(point).toArray(),
      activity,
      phase: workTargets?.phase ?? null,
      idle: Boolean(idleStation),
      talking: Boolean(talking),
      ready: Boolean(modelReady),
    };
  });
}

export function engine(
  host,
  site,
  session,
  ui,
  fetchFloor,
  onExpiry,
  settings = {},
) {
  if (!site.carts)
    throw Error(site.name + " needs roads and a gate before it can be visited");
  const { gate } = site,
    { buildingAt, routeTo, surface } = site.walk;
  // Picture settings come from the server; these are the defaults it ships with.
  const quality = {
    maxPixelRatio: 1.6,
    minPixelRatio: 0.7,
    shadowMapSize: 1024,
    viewDistance: 242,
    targetFrameMs: 17.3,
    ...settings,
  };
  const visitorJourney = site.buildings.some((d) => d.line?.visitor)
    ? settings.visitorJourney
    : null;
  // What happens in the park is announced here. A feature listens for what it
  // cares about (park.on("floor:entered", …)) rather than being wired into
  // the engine. `tally` counts announcements for the browser audits.
  const hub = createKernel(),
    tally = {};
  const announce = (event, detail = {}) => {
    tally[event] = (tally[event] ?? 0) + 1;
    hub.emit(event, detail);
  };
  const floorRegister = visitorJourney ? settings.floorRegister : undefined,
    doorCrossing = floorRegister ? createDoorCrossing(announce) : null;
  let lastFloor = null,
    wasStuck = false,
    wasRiding = false;
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(66, 1, 0.055, quality.viewDistance),
    renderer = quietShaders(
      new T.WebGLRenderer({
        antialias: true,
        powerPreference: "high-performance",
      }),
    );
  renderer.setClearColor("#b8d2da");
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.outputColorSpace = T.SRGBColorSpace;
  host.replaceChildren(renderer.domElement);
  scene.add(cam);
  // What runs only while it is wanted, such as an opened machine.
  const stepping = new Set(),
    eachFrame = (step) => {
      stepping.add(step);
      return () => stepping.delete(step);
    };
  // Everything the park tells a visitor is shown in this one panel.
  const panel = infoPanel(host, {
      home: () => canvas,
      opened: (view) => {
        if (view !== "visit") settings.notices?.close();
        if (view === "object") together?.shutPeople();
      },
      closed: () => releaseLens(),
    }),
    radio = crewRadio(host, panel, settings.cards, settings.visitorGuide),
    info = createParkInfo(panel, {
      get: settings.get,
      look: lookAtObject,
      inspect: (subject) => inspectMachine(subject, eachFrame),
    });
  const stopWatchingFloor = hub.on("floor:left", info.leave);
  settings.notices?.attach(panel);
  const canvas = renderer.domElement;
  canvas.tabIndex = 0;
  canvas.setAttribute(
    "aria-label",
    "Click or tap a path to walk. " +
      (settings.groundRun
        ? "Double-click or double-tap the same spot to run. "
        : "") +
      "Select a door, sign or control to use it. Drag to look. Arrow keys walk, R switches running on and off and M opens the map.",
  );
  scene.fog = new T.FogExp2("#bdd1d3", 0.0048);
  const light = daylight(scene, renderer);
  const hemi = new T.HemisphereLight(0xf0f7ff, 0x6f766f, 1.35),
    sun = new T.DirectionalLight(0xffe8c7, 2.35);
  sun.position.set(-44, 74, 33);
  scene.add(hemi, sun, sun.target);
  hemi.layers.enable(1);
  sun.layers.enable(1);
  renderer.shadowMap.enabled = quality.shadowMapSize > 0;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  sun.castShadow = quality.shadowMapSize > 0;
  sun.shadow.mapSize.set(
    quality.shadowMapSize || 1,
    quality.shadowMapSize || 1,
  );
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
  const lane = guidance(scene, site);
  let shadowX = NaN,
    shadowZ = NaN,
    shadowY = NaN,
    shadowSector = -1;
  const p = {
    ...(settings.entryPosition ?? gate),
    yaw: settings.entryPosition?.yaw ?? 0,
    pitch: 0.045,
    vx: 0,
    vz: 0,
    stride: 0,
  };
  // The visitor's own figure, as they chose it, with a visitor's ID card.
  // The ribbon the park issued at sign-in; the visitor presents this card.
  // The ear defenders reception issues hang round the neck outside and cover
  // the ears on a production floor; the figure keeps them when it is changed.
  let earsNow = "none";
  const ribbon = (session.card ?? CARDS.visitor).colour,
    figure = () =>
      makeBody(scene, {
        ...bodyOf(avatar, ribbon),
        presents: true,
        ears: earsNow,
      });
  function wearEars(floor) {
    if (earsNow === "none") return;
    earsNow = floor ? "on" : "neck";
    body.setEars(earsNow);
  }
  let avatar = cleanAvatar(settings.avatar),
    body = figure();
  const audio = new WorksAudio(site, { enabled: settings.sound !== false });
  audio.start();
  const speaker =
    settings.sound === false
      ? null
      : createSoundButton({ className: "", onPress: () => audio.start() });
  if (speaker) {
    speaker.root.id = "park-sound";
    document.querySelector("#park-tools")?.append(speaker.root);
  }
  const sector = new FloorSector(
    scene,
    session.grants,
    audio,
    fetchFloor,
    (group, floor, stations, boxes) =>
      createFloorPeople(group, floor, stations, boxes, settings.cards),
  );
  const keys = new Set(),
    abort = new AbortController(),
    ev = (el, n, fn, opt = {}) =>
      el.addEventListener(n, fn, { ...opt, signal: abort.signal });
  let paused = false,
    third = false,
    running = true,
    elapsed = 0,
    frame = 0,
    acc = 0,
    prev = 0,
    waypoint = null,
    route = [],
    lastRoute = "",
    lastUI = -1,
    lastNear = -2,
    lastData = -2,
    lastFps = -2,
    ratio = Math.max(
      quality.minPixelRatio,
      Math.min(devicePixelRatio || 1, quality.maxPixelRatio),
    ),
    dprMax = ratio,
    intervals = [],
    samples = [],
    drag = null,
    reading = null,
    // The view is closed in on an object the panel is about.
    near = false,
    framedObject = null,
    activeLeaf = null,
    avatarLayerReady = false,
    lensTarget = 66,
    // How many times closer the visitor has brought the view themselves.
    closer = 1,
    expired = false,
    held = 0,
    anchor = null,
    abandoned = 0,
    offerUntil = 0,
    arrivalFloor = null,
    // The door the visitor was taken to, while they are still at it.
    atDoor = null,
    // The floor whose door was opened last, until it closes again, and when
    // the visitor last turned the view themselves.
    openedDoor = null,
    lookedAt = -Infinity,
    // The floor the visitor is going to by car, whether the car stands ready
    // beside them, and whether they boarded it.
    carTrip = null,
    // Metres walked so far, counted until the first few are done.
    walked = 0;
  const ray = new T.Raycaster(),
    ndc = new T.Vector2(),
    eye = new T.Vector3(),
    dv = new T.Vector3();
  // What this visitor has of the park's add-ons. A session that says nothing
  // about add-ons has them all.
  function has(addon) {
    return !session.addons || session.addons.includes(addon);
  }
  const world = campusWorld(scene, site, session.grants, {
    map: () => map(),
    cards: settings.cards,
    trucks: has("trucks"),
    door: useDoor,
    lane: (direction) => announce("gate:lane", { direction }),
    call: callLift,
    ride,
    // The receptionist's tray: the visitor's own ribbon colour, and a word
    // to whoever listens once the kit is collected.
    ribbon,
    kit: () => {
      earsNow = "neck";
      wearEars(ctx().f?.id);
      announce("kit:issued");
    },
    visitorJourney,
    floorRegister,
    paused: () => paused,
    visitorAction: visitorJourney
      ? (name) => {
          const feedback = visitorJourney.use(name);
          announce(
            feedback.changed ? "visitor:journey" : "visitor:refused",
            feedback,
          );
          return feedback;
        }
      : undefined,
  });
  // A place kept from the last visit that a change to the campus has since
  // covered starts the visit at the gate instead (request 219).
  if (
    settings.entryPosition?.resumed &&
    (ctx().f || blocked(p, world.dynamicBoxes(p)))
  )
    Object.assign(p, site.entryApproach ?? gate, { yaw: 0 });
  const shuttle = createShuttle(scene, p, audio, world, session.grants, {
    travelCampus:
      settings.regionalTravel && has("atlas") ? rideToCampus : undefined,
  });
  // Without the cart add-on there is no cart: nothing to see, select or bump.
  const cartOn = has("cart");
  shuttle.show(cartOn);
  if (settings.regionalArrival && cartOn && !settings.rideWith)
    shuttle.boardArrival(settings.linkedFloor);
  let arrivalSelection = settings.regionalArrival
    ? settings.linkedFloor
    : undefined;
  const regional =
    settings.regionalTravel && cartOn && has("atlas")
      ? createRegionalRide(scene, site, shuttle, {
          range: quality.viewDistance,
          player: p,
          gate: world.regionalGate,
          depart() {
            releaseLens();
            p.yaw = shuttle.state().heading;
            p.pitch = -0.075;
            if (paused) map(false);
            announce("regional:departed");
          },
          error: (message) => ui.travelMessage?.(message),
          // A visitor offered the other seat, whom the car waits for.
          passenger: () => together?.waitingFor() ?? null,
          checked(destination) {
            announce("gate:checked", { campus: destination.slug });
          },
          checkedOut(source) {
            announce("gate:checked-out", { campus: source.slug });
          },
          arrive(destination, floorCode) {
            announce("regional:arrived", { campus: destination.slug });
            return settings.regionalArrivalHandler(destination.slug, floorCode);
          },
          preview(destination) {
            const x = destination.origin.x - site.origin.x;
            const z = destination.origin.z - site.origin.z;
            const other = campusWorld(scene, destination, session.grants, {
              cards: settings.cards,
              trucks: false,
            });
            other.root.position.set(x, 0, z);
            // The boom stays down until the gate guard has checked the pass.
            const toOther = (p) => ({ ...p, x: p.x - x, z: p.z - z });
            const shift = (box) => ({
              x0: box.x0 + x,
              x1: box.x1 + x,
              y0: box.y0,
              y1: box.y1,
              z0: box.z0 + z,
              z1: box.z1 + z,
            });
            return {
              raise: () => other.regionalGate(true),
              barrier() {
                const box = other.gateBarrier();
                return box && shift(box);
              },
              step(dt, time, p) {
                other.update(dt, time, toOther(p));
                other.locality(toOther(p));
              },
              boxes(p) {
                return other.dynamicBoxes(toOther(p)).map(shift);
              },
              dispose: other.dispose,
            };
          },
          obstacles(at, preview) {
            return world.dynamicBoxes(at).concat(preview?.boxes(at) ?? []);
          },
        })
      : null;
  const walking = pointerNavigation(p, world, () => sector.active);
  // Visiting together: other visitors near this one, and their cars.
  const together =
    settings.together && settings.post
      ? createTogether(scene, {
          panel,
          post: settings.post,
          get: settings.get,
          site,
          range: quality.viewDistance,
          hooks: {
            talking: () => Boolean(radio.active || settings.notices.active),
            opened: () => {
              settings.notices.close();
              if (radio.active) radio.close();
            },
            seated(on, spots = []) {
              doorCrossing?.interrupt();
              walking.stop();
              keys.clear();
              if (on) return;
              const spot =
                spots.find((at) => !blocked(at, world.dynamicBoxes(at))) ??
                spots[0];
              Object.assign(p, spot ?? {}, {
                eyeHeight: 1.61,
                seated: false,
                vx: 0,
                vz: 0,
                walkSpeed: 0,
              });
            },
            driving: () => cartOn && shuttle.riding,
            canOffer: () =>
              (cartOn && shuttle.riding) ||
              regional?.state()?.phase === "pickup",
            ownCartAt: (car) => {
              if (!cartOn) return false;
              const own = shuttle.state();
              return Math.hypot(own.x - car.x, own.z - car.z) < 1.5;
            },
            walkTo(at, gap) {
              if (!walking.active)
                walking.go({ x: at.x, y: at.y, z: at.z }, gap);
            },
            // Going to another visitor: a route across this campus, to
            // the door of the floor they are on (the pass is read there as
            // always), or the road to their campus.
            floor: () => ctx().f?.id ?? 0,
            approach: (at, gap) =>
              walking.go({ x: at.x, y: at.y ?? 0, z: at.z }, gap),
            toDoor(id) {
              const stand = world.doors.get(id)?.reader.userData.stand;
              if (!stand) return "Their floor's door is not on this campus.";
              if (shuttle.riding || p.seated)
                return "Step out of the cart first.";
              return walking.go(stand, 0.3)
                ? null
                : "There is no way through to their floor's door from here.";
            },
            travel: async (slug) =>
              (await settings.travelCampus?.(slug)) ??
              (settings.travelCampus
                ? null
                : "Travel to other campuses is unavailable."),
            arrive: (slug, host) =>
              settings.regionalArrivalHandler?.(slug, undefined, {
                rideWith: host,
              }),
            say: (message) => ui.travelMessage?.(message),
            notice: (from, left) =>
              ui.travelMessage?.(
                from +
                  (left ? " got out of your car." : " is riding in your car."),
              ),
          },
        })
      : null;
  if (settings.rideWith) together?.rejoin(settings.rideWith);
  // Where this visitor is, for the visitors near them.
  function presenceReport() {
    const own = cartOn && shuttle.riding ? shuttle.state() : null,
      trip = regional?.state();
    return {
      campus: site.slug,
      floor: ctx().f?.id ?? 0,
      x: p.x,
      y: p.y,
      z: p.z,
      yaw: p.yaw,
      speed: p.walkSpeed ?? 0,
      seated: Boolean(p.seated),
      driving: Boolean(own),
      car: own && { x: own.x, y: own.y ?? 0, z: own.z, heading: own.heading },
      trip:
        trip && trip.phase === "road"
          ? {
              destination: trip.destination,
              distance: trip.distance,
              total: trip.total,
            }
          : null,
      avatar,
    };
  }
  const gestures = pointerGestures();
  const touch = createTouchInput(canvas, {
    look: turn,
    zoom: zoomView,
    tap: pointAtCanvas,
    cancelTap: gestures.reset,
    wake: () => audio.start(),
    pad: {
      // Taking hold of the pad ends whatever was going on by itself.
      grab() {
        const busy = goingOn();
        walking.stop();
        together?.stopFollowing();
        releaseLens();
        if (radio.active) radio.close();
        turning = 0;
        return busy;
      },
      use: () => operateAt(),
      drive: (push) => shuttle.drivePad(push),
      choose: (id) =>
        ({
          view: switchView,
          run: switchRun,
          turn: () => (turning = Math.PI),
          ahead() {
            p.yaw = shuttle.state().heading;
            p.pitch = 0;
          },
          atlas: () => map(true),
        })[id]?.(),
    },
  });
  // Half a turn asked for on the pad, in radians still to go.
  let turning = 0;
  const TURN_ROUND = 5; // rad/s, a design value: quick, but the eye follows it
  const goingOn = () =>
    Boolean(walking.active || together?.following || reading || radio.active);
  function switchView() {
    releaseLens();
    third = !third;
  }
  function switchRun() {
    if (!keys.delete(RUN)) keys.add(RUN);
  }
  // Tells the pad what it is for and what a tap on it would do.
  function showPad(ahead) {
    const stops = goingOn();
    touch.showPad({
      mode: !shuttle.riding
        ? "walk"
        : regional?.onRoad
          ? "road"
          : shuttle.manual
            ? "drive"
            : "ride",
      tap: stops ? "stop" : ahead ? "use" : "menu",
      name: stops ? "stop" : ahead ? ahead.prompt : "show more choices",
      running: keys.has(RUN),
      third,
    });
  }
  function releaseLens() {
    if (reading) gestures.viewChanged();
    reading?.userData.dismiss?.();
    reading = null;
    framedObject = null;
    near = false;
    lensTarget = 66;
    closer = 1;
  }
  // The same wheel, pinch, key and menu choice bring the view closer without
  // the visitor taking a step, and back out again.
  const CLOSEST = 5,
    CLOSER_STEP = 1.5;
  function zoomView(factor) {
    if (paused || radio.active) return;
    closer = clamp(closer * factor, 1, CLOSEST);
    // Close to none at all is none: the view comes all the way back out.
    if (closer < 1.02) closer = 1;
  }
  const lensNow = () =>
    closer === 1
      ? lensTarget
      : Math.max(
          4,
          T.MathUtils.radToDeg(
            2 *
              Math.atan(
                Math.tan(T.MathUtils.degToRad(lensTarget / 2)) / closer,
              ),
          ),
        );
  function turn(dx, dy) {
    if (paused || radio.active) return;
    // Brought close, the same drag turns less, so the view stays under the hand.
    const gain =
      reading || closer > 1
        ? Math.tan(T.MathUtils.degToRad(cam.fov * 0.5)) /
          Math.tan(T.MathUtils.degToRad(33))
        : 1;
    turning = 0;
    p.yaw -= dx * gain;
    p.pitch = clamp(p.pitch - dy * gain, -1.2, 1.22);
  }
  function frameSurface(surface) {
    if (!surface) return;
    if (reading !== surface) gestures.viewChanged();
    if (reading && reading !== surface) releaseLens();
    reading = surface;
    third = false;
    const target = surface.getWorldPosition(dv);
    const dx = target.x - p.x,
      dy = target.y - p.y - (p.eyeHeight ?? 1.61),
      dz = target.z - p.z;
    p.yaw = Math.atan2(-dx, -dz);
    p.pitch = clamp(Math.atan2(dy, Math.hypot(dx, dz)), -1.2, 1.22);
    const { width, height } = surface.geometry.parameters;
    // Held upright, a wide surface needs all the width there is.
    const margin = surface.userData.margin ?? 1.54,
      span =
        Math.max(height, width / cam.aspect) *
        (surface.userData.margin && cam.aspect < 1 ? 1.06 : margin);
    lensTarget = clamp(
      T.MathUtils.radToDeg(2 * Math.atan2(span / 2, Math.hypot(dx, dy, dz))),
      4,
      // Only a surface that asks to fill the view may widen it.
      surface.userData.margin ? 84 : 52,
    );
  }
  // Turn to an object that was selected, close enough to see it and clear of
  // the panel. The visitor can look round and walk on as they read.
  function lookAtObject({ at, size }, aside) {
    const [x, y, z] = at.toArray?.() ?? at,
      above = aside.pitch && info.state()?.inspection,
      lift = above ? size[1] * OBJECT_VIEW.headOffset : 0,
      dx = x - p.x,
      dy = y + lift - p.y - (p.eyeHeight ?? 1.61),
      dz = z - p.z,
      span = Math.max(...size) * OBJECT_VIEW.margin;
    releaseLens();
    third = false;
    p.yaw = Math.atan2(-dx, -dz);
    p.pitch = clamp(Math.atan2(dy, Math.hypot(dx, dz)), -1.2, 1.22);
    lensTarget = clamp(
      T.MathUtils.radToDeg(2 * Math.atan2(span / 2, Math.hypot(dx, dy, dz))),
      OBJECT_VIEW.closest,
      above ? OBJECT_VIEW.portraitLens : 66,
    );
    // The closer the view, the less a turn has to be to stand clear of it.
    const gain =
      Math.tan(T.MathUtils.degToRad(lensTarget / 2)) /
      Math.tan(T.MathUtils.degToRad(33));
    p.yaw += Math.atan(Math.tan(aside.yaw) * gain);
    p.pitch = clamp(
      p.pitch + Math.atan(Math.tan(aside.pitch) * gain),
      -1.2,
      1.22,
    );
    near = lensTarget !== 66;
    framedObject = { at, size, yaw: p.yaw, pitch: p.pitch, x: p.x, z: p.z };
  }
  function ctx() {
    const d = buildingAt(p.x, p.z);
    let f = null;
    // A production hall is one floor out to its own walls; a floor ends just
    // inside the front wall.
    const shell = d?.shell ?? SHELL,
      half = lineHallOf(d)?.half ?? shell.hallHalfWidth;
    if (
      d &&
      Math.abs(p.x - d.x) < half &&
      p.z < d.z + shell.hallHalfDepth - 0.03
    ) {
      const l = Math.round(p.y / H);
      if (l >= 0 && l <= d.last - d.first) f = FLOORS[d.first + l - 1];
    }
    return { d, f };
  }
  function onFoot() {
    return !shuttle.riding && !p.seated && !regional?.onRoad;
  }
  function state() {
    const { d, f } = ctx();
    return {
      player: { x: p.x, y: p.y, z: p.z, yaw: p.yaw },
      division: d?.id ?? null,
      floor: f?.id ?? null,
      grants: session.grants,
      waypoint,
      route,
      camera: third ? "third" : "first",
      stuck: elapsed < offerUntil,
      shuttle: shuttle.state(),
      regional: regional?.state() ?? null,
      // Walking, not seated in a car of one's own or another visitor's.
      onFoot: onFoot(),
      location: regional?.onRoad
        ? "Regional road"
        : shuttle.riding
          ? "Campus shuttle"
          : f
            ? f.name
            : d
              ? `${d.short} / ${d.groundOnly ? "entrance" : `landing ${Math.round(p.y / H) + 1}`}`
              : p.y > 1
                ? "Transfer bridge"
                : p.z > 92
                  ? "South gate"
                  : "Works road",
    };
  }
  function gps(force = false) {
    const loc = ctx(),
      k = [Math.round(p.x), Math.round(p.y), Math.round(p.z), waypoint].join(
        "/",
      );
    if (force || k !== lastRoute) {
      lastRoute = k;
      route = waypoint ? routeTo(p, waypoint, session.grants) : [];
      if (loc.f?.id === waypoint && Math.abs(p.z - loc.d.z - 10) < 2.1) {
        waypoint = null;
        route = [];
      }
      lane.update(route);
    }
  }
  // The card in the visitor's hand, and the hand at rest beside them.
  const tap = createCardTap(scene, ribbon),
    handAt = new T.Vector3(),
    presentAt = new T.Vector3(),
    hand = () =>
      handAt.set(
        p.x + Math.cos(p.yaw) * 0.24,
        p.y + 0.95,
        p.z - Math.sin(p.yaw) * 0.24,
      );
  // Where the view goes back to after a tap, or null when none is under way.
  let lookedFrom = null,
    // True while the visitor is walking to a reader to tap.
    approaching = false;
  // Go to a reader, face it and present the card. `then(granted)` runs when
  // the reader has read it. Moving off on the way calls the tap off.
  function present(reader, granted, then, begin) {
    if (tap.active) return;
    const at = reader.getWorldPosition(new T.Vector3()),
      stand = reader.userData.stand;
    const tapNow = () => {
      if (!running || tap.active) return;
      // Look at the reader while the card is presented, then look up again.
      const ahead = reader.userData.ahead;
      gestures.viewChanged();
      lookedFrom = {
        pitch: p.pitch,
        // A door's reader leaves the visitor looking on through the doorway.
        yaw: ahead ? Math.atan2(p.x - ahead.x, p.z - ahead.z) : p.yaw,
      };
      p.yaw = Math.atan2(p.x - at.x, p.z - at.z);
      p.pitch = Math.atan2(
        at.y - p.y - (p.eyeHeight ?? 1.61),
        Math.hypot(p.x - at.x, p.z - at.z),
      );
      approaching = false;
      begin?.();
      tap.start(reader, hand, granted, (ok) => {
        audio.ping(ok ? "click" : "deny", at.x, at.y, at.z);
        then(ok);
      });
    };
    if (
      !stand ||
      p.seated ||
      (Math.hypot(p.x - stand.x, p.z - stand.z) < READER.reach &&
        Math.abs(p.y - stand.y) < 0.5)
    )
      tapNow();
    else {
      approaching = true;
      walking.go(stand, 0.18, tapNow);
    }
  }
  function useDoor(r) {
    const inside = p.z < r.d.z + 13 && ctx().f?.id === r.f.id;
    if (r.pending) return;
    if (r.want && r.open > 0.95 && Math.abs(p.z - r.d.z - 13) > 0.62) {
      r.want = false;
      doorCrossing?.cancel(r);
      return;
    }
    // Leaving needs no card, and a door already opening needs no second tap.
    if (inside || r.want) {
      openDoor(r, inside);
      return;
    }
    let check, presentation;
    present(
      r.reader,
      session.grants.includes(r.f.id),
      (granted) => {
        doorCrossing?.observe(p, onFoot());
        // Only the still-present visitor can have this check attached to a
        // crossing. The reader and the server retain their own access checks.
        const live = !paused && !radio.active && doorCrossing?.reading(check);
        const checked = world.floorGuard?.checked(
          r,
          granted,
          live ? presentation : null,
        );
        doorCrossing?.read(check, granted, checked ? presentation : null);
        announce("card:read", {
          floor: r.f.id,
          granted,
          point: "door",
          ...(checked && { passChecked: true }),
        });
        if (granted) openDoor(r, false, check);
        else announce("door:refused", { floor: r.f.id });
      },
      () => {
        announce("card:presented", { floor: r.f.id });
        if (floorRegister?.has(r.f.id)) {
          presentation = Object.freeze({
            floor: r.f.id,
            visitor: session.username,
            purpose: FLOOR_VISIT_PURPOSE,
          });
          check = doorCrossing.begin(r, r.reader.userData.stand, READER.reach);
        }
      },
    );
  }
  async function openDoor(r, inside, check) {
    if (r.pending) return;
    r.pending = true;
    try {
      if (!inside && !(await sector.load(r.f))) {
        if (check) doorCrossing.cancel(r);
        announce("door:unavailable", { floor: r.f.id });
        return;
      }
      if (!running) return;
      doorCrossing?.observe(p, onFoot());
      if (arrivalFloor === r.f.id) arrivalFloor = null;
      r.want = true;
      r.hold = elapsed + 3.0;
      doorCrossing?.opened(check);
      audio.ping("door", r.d.x, r.y + 1.4, r.d.z + 13);
      openedDoor = r.f.id;
      announce("door:opened", { floor: r.f.id });
    } catch (e) {
      if (check) doorCrossing.cancel(r);
      if (!running) return;
      announce("door:unavailable", { floor: r.f.id });
      ui.travelMessage?.(
        e.status === 401
          ? "Session expired. Sign in again."
          : "Entry unavailable. Check your connection and try the reader again.",
      );
      audio.ping("deny", r.d.x, r.y + 1, r.d.z + 13);
      if (e.status === 401 && !inside) {
        expired = true;
        onExpiry();
      }
    } finally {
      r.pending = false;
    }
  }
  // A visitor who walked up to a door by themselves is at it too.
  function noticeDoor(floor) {
    if (atDoor || floor || doorWalk.active || !onFoot()) return;
    const d = buildingAt(p.x, p.z),
      f = d && FLOORS[d.first + Math.round(p.y / H) - 1],
      door = f?.division === d?.id && world.doors.get(f?.id),
      stand = door && door.reader.userData.stand;
    if (
      !stand ||
      Math.abs(p.y - stand.y) > 0.5 ||
      Math.hypot(p.x - stand.x, p.z - stand.z) > AT_DOOR
    )
      return;
    atDoor = { floor: f.id, x: stand.x, y: stand.y, z: stand.z };
    announce("door:near", { floor: f.id });
  }
  function callLift(d, l) {
    const v = world.lifts.get(d.id);
    requestPassenger(v, l);
    audio.ping("click", d.x + 11, l * H + 1.4, d.z + 19);
  }
  function ride(d, l) {
    const v = world.lifts.get(d.id);
    if (
      Math.abs(p.x - d.x - 11) > 1.43 ||
      p.z < d.z + 19.31 ||
      p.z > d.z + 22.52
    )
      return;
    // The ground floor is the way out and needs no card; a floor does.
    if (l === 0) {
      requestPassenger(v, l);
      audio.ping("click", d.x + 11, p.y + 1.5, d.z + 22);
      return;
    }
    present(v.reader, session.grants.includes(d.first + l), (granted) => {
      announce("card:read", { floor: d.first + l, granted, point: "lift" });
      if (granted) requestPassenger(v, l);
    });
  }
  // Somewhere certain to be clear: the landing in front of this storey's
  // door, or outdoors the nearer of the gate and a ground-floor landing.
  function nearestLanding() {
    const inside = buildingAt(p.x, p.z);
    const spots = (
      inside &&
      (p.y > 1 ||
        Math.abs(p.x - inside.x) <
          (lineHallOf(inside)?.half ?? SHELL.hallHalfWidth))
        ? [inside]
        : site.buildings
    ).map((d) => ({
      x: d.x,
      y: inside === d ? clamp(Math.round(p.y / H), 0, d.last - d.first) * H : 0,
      z: d.z + 15,
    }));
    if (!inside || p.y < 1) spots.push({ x: gate.x, y: 0, z: gate.z });
    spots.sort(
      (a, b) =>
        Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z),
    );
    return (
      spots.find((s) => {
        const y = surface(s.x, s.z, s.y, world.supportLifts ?? world.lifts);
        return y !== null && Math.abs(y - s.y) < 0.2;
      }) || { x: gate.x, y: 0, z: gate.z }
    );
  }
  function unstuck() {
    if (!running || shuttle.riding) return;
    doorCrossing?.interrupt();
    if (radio.active) radio.close();
    walking.stop();
    releaseLens();
    keys.clear();
    announce("visitor:returned");
    Object.assign(p, nearestLanding(), {
      vx: 0,
      vz: 0,
      walkSpeed: 0,
      running: false,
    });
    held = 0;
    anchor = null;
    offerUntil = 0;
    if (paused) map(false);
    gps(true);
    ui.update(state());
  }
  // The same landing on foot, and only where there is no way, as above.
  function walkToLanding() {
    if (!running || shuttle.riding) return;
    if (paused) map(false);
    doorWalk.stop();
    releaseLens();
    if (!walking.go(nearestLanding(), 0.3)) unstuck();
  }
  function allBoxes(at = p) {
    const a = sector.active;
    const result = a
      ? [
          ...world.dynamicBoxes(at),
          ...a.inner.worldBoxes.filter(
            (b) =>
              at.x > b.x0 - 7 &&
              at.x < b.x1 + 7 &&
              at.z > b.z0 - 7 &&
              at.z < b.z1 + 7,
          ),
        ]
      : world.dynamicBoxes(at);
    if (cartOn && !shuttle.riding) result.push(shuttle.box);
    if (a?.inner.group.visible && a.people) result.push(...a.people.boxes(at));
    return result;
  }
  // A campus chosen on the car's own map: the same trip, and the same check
  // of the pass, as one chosen in the atlas.
  async function rideToCampus(slug, signal) {
    const message = await settings.travelCampus?.(slug, undefined, signal);
    if (message && !signal.aborted) ui.travelMessage?.(message);
  }
  // What the car is told by the bar over the park.
  function cartControl(key) {
    const result = shuttle.command(key);
    if (key === "drive" || result?.overview) releaseLens();
    ui.update(state());
  }
  // A building chosen in the atlas from inside the car, and its floor if one
  // was named. Says why when the car cannot go.
  function rideTo(building, floor) {
    if (!shuttle.riding) return "Board the car first.";
    if (regional?.onRoad)
      return "The car is on the road. Choose a building when it arrives.";
    const { refused, standing } =
      shuttle.command(floor ? "floor/" + floor : "dept/" + building) ?? {};
    if (refused) return refused;
    if (standing)
      return "The car is already at this building. Choose a floor on your pass.";
    if (paused) map(false);
    ui.update(state());
  }
  function goToDoor(id) {
    if (!running || !settings.doorTravel || !has("atlas"))
      return "Going straight to a door is not available here.";
    rest();
    const door = world.doors.get(id);
    if (!door) return "That door is unavailable on this campus.";
    if (!session.grants.includes(id)) return "This floor is not on your pass.";
    if (shuttle.riding || p.seated) return "Step out of the cart first.";
    const stand = door.reader.userData.stand;
    // A lift cabin can move while the atlas is open. Both feet need fixed support.
    const noLifts = new Map();
    if (surface(p.x, p.z, p.y, noLifts) === null)
      return "Step onto a landing before going to another door.";
    if (tap.active || door.pending || sector.request)
      return "Wait for the reader to finish, then try again.";
    if (
      !stand ||
      stand.y !== door.y ||
      stand.z <= door.block.z1 ||
      surface(stand.x, stand.z, stand.y, noLifts) !== stand.y ||
      blocked(stand, allBoxes(stand))
    )
      return "The space outside this door is blocked. Try again.";
    doorCrossing?.interrupt();
    if (settings.straightToDoor) {
      Object.assign(p, stand);
      if (paused) map(false);
      return reachedDoor(door);
    }
    const way = routeTo(p, id, session.grants);
    if (!way.length) return "No way on foot leads there from here.";
    if (paused) map(false);
    releaseLens();
    const noLift = world.supportLifts ?? world.lifts;
    doorWalk.start(
      walkLegs(way, {
        stand,
        free: (at) =>
          surface(at.x, at.z, at.y, noLift) === at.y &&
          !blocked(at, allBoxes(at)),
      }),
      (why) => {
        if (!running) return;
        announce("walk:ended", { floor: id, arrived: !why });
        if (!why) reachedDoor(door);
        else if (why !== "stopped") ui.travelMessage?.(why);
      },
    );
    announce("walk:started", { floor: id });
  }
  // The visitor stands before a door's reader, and looks at it.
  function reachedDoor(door) {
    const at = door.reader.getWorldPosition(dv),
      id = door.f.id;
    p.yaw = Math.atan2(p.x - at.x, p.z - at.z);
    p.pitch = Math.atan2(
      at.y - p.y - (p.eyeHeight ?? 1.61),
      Math.hypot(p.x - at.x, p.z - at.z),
    );
    arrivalFloor = id;
    atDoor = { floor: id, x: p.x, y: p.y, z: p.z };
    waypoint = null;
    held = offerUntil = 0;
    anchor = hoverAt = null;
    gestures.reset();
    world.locality(p);
    gps(true);
    announce("door:arrived", { floor: id });
  }
  // Whether the car can save a walk to a floor: it is in another building.
  function carServes(id) {
    const floor = site.floor(id);
    return Boolean(
      cartOn &&
        floor &&
        session.grants.includes(id) &&
        !shuttle.riding &&
        !regional?.onRoad &&
        buildingAt(p.x, p.z)?.id !== floor.division,
    );
  }
  // Goes to a floor by car: called to the nearest stop, walked to, boarded
  // and ridden. The visitor is let out at the floor and walks to its door.
  function takeCar(id) {
    if (!running || !carServes(id)) return "The car cannot go there now.";
    if (p.seated) return "Stand up first.";
    rest();
    if (paused) map(false);
    if (!shuttle.call()) return "The car is busy. Try again in a moment.";
    releaseLens();
    const { pickup } = shuttle.state(),
      { f, d } = ctx(),
      y = f ? f.level * H : Math.round(p.y / H) * H,
      noLift = world.supportLifts ?? world.lifts,
      // Beside the place where the car will stand, clear of it.
      beside = [-CAR_WAIT, CAR_WAIT, 0]
        .map((aside) => ({ x: pickup.x + aside, y, z: pickup.z }))
        .find(
          (at) =>
            (pickup.curb ? at.x === pickup.x : at.x !== pickup.x) &&
            surface(at.x, at.z, at.y, noLift) === at.y &&
            !blocked(at, allBoxes(at)),
        ) ?? { x: pickup.x, y, z: pickup.z },
      out = (part) =>
        site.walk.nodes.find(({ key }) => key === `${d.id}/${f.level}/${part}`),
      legs = f
        ? [
            { kind: "walk", to: out("in") },
            { kind: "leave", key: out("in").key },
            { kind: "walk", to: out("door") },
          ]
        : [];
    carTrip = { floor: id, ready: false };
    const mine = carTrip;
    announce("car:called", { floor: id });
    doorWalk.start(
      [...legs, { kind: "walk", to: beside, outdoors: !f, last: true }],
      (why) => {
        if (!why || carTrip !== mine) return;
        leaveCar();
        if (why !== "stopped" && running) ui.travelMessage?.(why);
      },
    );
  }
  function leaveCar() {
    if (!carTrip) return;
    carTrip = null;
    announce("car:ended");
  }
  function boardCar() {
    if (!carTrip?.ready || shuttle.riding) return;
    if (paused) map(false);
    walking.stop();
    releaseLens();
    carTrip.aboard = true;
    shuttle.boardArrival(carTrip.floor);
    ui.update(state());
  }
  // Tells the guide when the called car stands beside the waiting visitor,
  // and sends them on to the door when it has let them out.
  function followCar() {
    if (!carTrip) return;
    if (carTrip.aboard) {
      if (shuttle.riding) return;
      const { floor } = carTrip;
      leaveCar();
      if (buildingAt(p.x, p.z)?.id === site.floor(floor).division)
        goToDoor(floor);
      return;
    }
    // Boarded by hand: the trip is the visitor's own.
    if (shuttle.riding) return leaveCar();
    const car = shuttle.state(),
      ready =
        !doorWalk.active &&
        car.phase === "parked" &&
        car.target === null &&
        Math.abs(car.y - p.y) < 0.5 &&
        Math.hypot(car.x - p.x, car.z - p.z) < CAR_REACH;
    if (ready === carTrip.ready) return;
    carTrip.ready = ready;
    announce("car:ready", { floor: carTrip.floor, ready });
  }
  // What a click on the reader does, for the button that says so.
  function scanCard(id) {
    const door = world.doors.get(id);
    if (!running || !door || shuttle.riding || p.seated) return;
    if (paused) map(false);
    if (!door.want) useDoor(door);
  }
  // Through a door, to the head of the floor's aisle. A door still swinging
  // open is waited for, and so is somebody standing in the doorway.
  let entry = null;
  function walkIn(id) {
    const door = world.doors.get(id),
      inside = site.walk.nodes.find(
        ({ key }) => key === `${door?.f.division}/${door?.f.level}/in`,
      );
    if (!running || !inside) return;
    if (paused) map(false);
    if (!door.want) return scanCard(id);
    releaseLens();
    entry = { door, inside, left: ENTRY.patience, again: 0 };
    stepEntry(0);
  }
  function stepEntry(dt, moving) {
    if (!entry) return;
    // The visitor moved or chose another way.
    if (moving || walking.active || !entry.door.want) {
      entry = null;
      return;
    }
    entry.again -= dt;
    if (entry.door.open >= DOOR_WALK_OPEN && entry.again <= 0) {
      if (walking.go(entry.inside, 0.3)) {
        entry = null;
        return;
      }
      entry.again = ENTRY.again;
    }
    if ((entry.left -= dt) > 0) return;
    entry = null;
    ui.travelMessage?.("The way in is blocked. Try again.");
  }
  // Brings the view round to a point, unless the visitor is looking about.
  function face(at, dt) {
    if (drag || elapsed - lookedAt < LOOK_AHEAD.rest) return;
    const off = angleDelta(p.yaw, Math.atan2(p.x - at.x, p.z - at.z)),
      most = LOOK_AHEAD.turn * dt;
    p.yaw += clamp(off * Math.min(1, dt * 5), -most, most);
    p.pitch += -p.pitch * Math.min(1, dt * 3);
  }
  const doorWalk = createDoorWalk({
    player: p,
    walking,
    doors: world.doors,
    lifts: world.lifts,
    storeyHeight: H,
    callLift,
    chooseFloor: ride,
    openDoor: (door) => openDoor(door, true),
    face,
  });
  // Whether an object, and everything above it in the scene, is shown.
  const visible = (object) => {
    for (let o = object; o; o = o.parent) if (!o.visible) return false;
    return true;
  };
  // Every mesh the camera can see: anything in front of a target hides it.
  const meshes = () => {
    const list = [];
    scene.traverseVisible((o) => {
      if (o.isMesh && cam.layers.test(o.layers)) list.push(o);
    });
    return list;
  };
  // The person an object belongs to, if any.
  function crewOf(object) {
    for (let o = object; o; o = o.parent) if (o.userData.contact) return o;
    return null;
  }
  // Another visitor, or their car, that an object belongs to.
  function visitorOf(object) {
    for (let o = object; o; o = o.parent) if (o.userData.visitor) return o;
    return null;
  }
  // Another visitor standing where this one does is not drawn, so a press
  // passes through them to what can be seen.
  const inside = (object) => {
    const other = !third && visitorOf(object);
    if (!other || !other.userData.visitor.onFoot) return false;
    const at = other.position;
    return Math.hypot(p.x - at.x, p.z - at.z) < TOGETHER.tooClose;
  };
  const KERB_SIDE = 0.04;
  // The ground at height y under a point, or behind it where the point lies on
  // the side of a kerb that hides that ground.
  function onGround(at, y, level) {
    const { origin, direction } = ray.ray,
      over = at.y - y;
    return !level && over > 0 && over < KERB_SIDE && direction.y < -0.01
      ? origin.clone().addScaledVector(direction, (y - origin.y) / direction.y)
      : at.clone().setY(y);
  }
  // What lies under a point of the screen: the nearest selectable object, the
  // nearest surface of any kind, and the person that surface belongs to.
  // Acting on a point and pointing at it both start here, so they agree.
  function sight(sx, sy, direct) {
    scene.updateMatrixWorld(true);
    ray.setFromCamera(ndc.set(sx, sy), cam);
    ray.layers.mask = cam.layers.mask;
    ray.far = direct ? 100 : third ? 8 : 4.5;
    const a = sector.active,
      targets = shuttle.riding
        ? shuttle.targets
        : [
            ...(cartOn ? shuttle.targets : []),
            ...world.targets,
            ...(a?.inner.group.visible ? a.inner.targets : []),
          ];
    const hit = ray.intersectObjects(targets.filter(visible), false)[0];
    if (hit) ray.far = hit.distance + 0.015;
    const front = ray
      .intersectObjects(meshes(), false)
      .find(({ object }) => !inside(object));
    const fellow = front && visitorOf(front.object);
    if (fellow)
      return {
        kind: "visitor",
        anchor: fellow,
        point: front.point,
        prompt: "Talk to " + fellow.userData.visitor.name,
      };
    const actor = front && crewOf(front.object);
    if (actor && !p.seated) {
      const name = actor.userData.contact.name;
      return {
        kind: "person",
        anchor: actor,
        point: front.point,
        prompt: "Talk to the " + name.charAt(0).toLowerCase() + name.slice(1),
      };
    }
    if (
      hit &&
      (!front ||
        front.object === hit.object ||
        front.distance >= hit.distance - 0.012)
    ) {
      const named = hit.object.userData.prompt;
      return {
        kind: "control",
        anchor: hit.object,
        point: hit.point,
        hit,
        hint: hit.object.userData.hint?.(hit),
        prompt: (typeof named === "function" ? named(hit) : named) || "Use",
      };
    }
    if (direct && front && !p.seated && !front.object.isSkinnedMesh) {
      const y = surface(
        front.point.x,
        front.point.z,
        front.point.y,
        world.supportLifts ?? world.lifts,
      );
      // From far off, a kerb hides the ground just behind it.
      const level = Math.abs(front.face?.normal.y ?? 0) >= 0.6;
      if (
        y !== null &&
        Math.abs(y - front.point.y) < (level ? 0.16 : KERB_SIDE)
      )
        return {
          kind: "ground",
          anchor: front.object,
          point: onGround(front.point, y, level),
          prompt: "Walk here",
        };
    }
    return null;
  }
  function pointedAt(sx, sy) {
    return paused || !running || radio.active ? null : sight(sx, sy, true);
  }
  // Where the mouse rests, what it rests on, and the outline drawn round it.
  const HOVER_MS = 160;
  let hoverAt = null,
    hoverDue = 0,
    hover = null,
    shownPrompt = null,
    outline = null;
  function clearOutline() {
    if (!outline) return;
    scene.remove(outline);
    outline.geometry.dispose();
    outline.material.dispose();
    outline = null;
  }
  function updateHover() {
    let next = null;
    if (hoverAt && !drag) {
      const r = canvas.getBoundingClientRect();
      next = pointedAt(
        ((hoverAt.x - r.left) / r.width) * 2 - 1,
        1 - ((hoverAt.y - r.top) / r.height) * 2,
      );
    }
    // A finger does not hover, so what is straight ahead takes its place: a
    // tap on the pad uses it. It is not looked for while the pad is held.
    if (touch.visible) {
      const ahead =
        next || touch.held || paused || reading || radio.active
          ? null
          : sight(0, 0, false);
      if (!touch.held) showPad(ahead);
      next ??= ahead;
    }
    const straight = touch.visible && !hoverAt;
    // A nearby training call can use the existing status line without
    // overriding an action under the pointer.
    const caption =
      (!next || straight) && !paused && !radio.active && !reading && !drag
        ? world.guardRadio?.caption(p)
        : null;
    const prompt = panel.active
      ? null
      : straight && caption
        ? caption
        : next?.hint
          ? next.prompt + " · " + next.hint
          : (next?.prompt ?? caption ?? null);
    if (prompt !== shownPrompt) {
      ui.prompt(prompt);
      shownPrompt = prompt;
    }
    if (next?.prompt === hover?.prompt && next?.anchor === hover?.anchor)
      return;
    hover = next;
    // The native cursor stays; it becomes a hand over what can be used.
    canvas.style.cursor = hover && hover.kind !== "ground" ? "pointer" : "";
    clearOutline();
    if (hover?.kind === "control") {
      outline = objectOutline(hover.anchor);
      outline.follow();
      scene.add(outline);
    }
  }
  // The thing a menu was opened on, kept so the choice acts on that thing
  // even if it or the visitor has moved since.
  let menuTarget = null;
  const menuPoint = new T.Vector3();
  // Open the menu for whatever is at a point of the page: what it is, what a
  // click would do, and walking up to it without using it.
  function openMenu(clientX, clientY) {
    gestures.reset();
    const r = canvas.getBoundingClientRect(),
      sx = ((clientX - r.left) / r.width) * 2 - 1,
      sy = 1 - ((clientY - r.top) / r.height) * 2,
      found = pointedAt(sx, sy);
    menuTarget = null;
    if (!found) {
      ui.menu(null);
      return;
    }
    const { anchor, point } = found;
    let title = "Open ground",
      about = "";
    if (found.kind === "person") {
      title = anchor.userData.contact.name;
      about = cardFor(anchor.userData.contact, settings.cards).label + " card";
    } else if (found.kind === "visitor") {
      title = anchor.userData.visitor.name;
      about = "Visitor";
    } else if (found.kind === "control") {
      const named = anchor.userData.title;
      about = found.hint ?? "";
      title =
        (typeof named === "function" ? named() : named) ||
        found.prompt.split(" · ").pop();
    }
    menuTarget = {
      anchor,
      local: anchor.worldToLocal(point.clone()),
      kind: found.kind,
    };
    walking.stop();
    keys.clear();
    ui.menu(
      {
        x: clientX,
        y: clientY,
        title,
        about,
        actions: [
          { id: "use", label: found.prompt },
          ...(found.kind === "ground"
            ? []
            : [
                {
                  id: "walk",
                  label:
                    found.kind === "person" || found.kind === "visitor"
                      ? "Walk to them"
                      : "Walk to it",
                },
              ]),
          { id: "zoom", label: closer > 1 ? "Zoom out" : "Zoom in" },
        ],
      },
      chooseFromMenu,
    );
  }
  function chooseFromMenu(action) {
    const target = menuTarget;
    menuTarget = null;
    if (action === "zoom") {
      zoomView(closer > 1 ? 1 / CLOSEST : CLOSER_STEP ** 2);
      return;
    }
    if (!target || !running || !scene.getObjectById(target.anchor.id)) return;
    scene.updateMatrixWorld(true);
    const at = target.anchor.localToWorld(menuPoint.copy(target.local));
    if (action === "walk") {
      const stand = controlStand(target.anchor);
      if (stand) {
        walking.go(stand, 0.1);
        return;
      }
      const destination = approachPoint(target.anchor, at);
      if (destination) walking.go(destination, 1.5);
      return;
    }
    // "Use" is the click itself, made where the thing now is on the page.
    const q = at.clone().project(cam);
    if (Math.abs(q.x) > 1 || Math.abs(q.y) > 1 || q.z > 1) return;
    operateAt(q.x, q.y, true);
  }
  // Ceiling fixtures belong to the floor below their mounts. Inferring a
  // storey from the hit height can send the visitor to a nonexistent floor.
  function approachPoint(object, at) {
    const floor = object.userData.supportFloor;
    if (floor != null && ctx().f?.id !== floor) return null;
    const dy = at.y - p.y;
    const y =
      floor != null
        ? FLOORS[floor - 1].level * H
        : dy > -0.3 && dy < 4.4
          ? p.y
          : Math.round((at.y - 1.25) / H) * H;
    return { x: at.x, y, z: at.z };
  }
  function controlStand(object) {
    const local = object.userData.floorStand,
      active = sector.active;
    if (!local || !active?.inner.targets.includes(object)) return null;
    return {
      x: local.x + active.d.x,
      y: active.f.level * H,
      z: local.z + active.d.z,
    };
  }
  // Go to a person and start a conversation.
  function address(actor, direct) {
    walking.stop();
    releaseLens();
    const point = actor.getWorldPosition(new T.Vector3()),
      height = actor.userData.seated ? 1.18 : 1.55;
    const talk = () => {
      actor.userData.waitUntil = 0;
      if (!visible(actor) || !scene.getObjectById(actor.id)) return;
      const at = actor.getWorldPosition(new T.Vector3());
      eye.set(p.x, p.y + (p.eyeHeight ?? 1.61), p.z);
      dv.set(at.x, at.y + height, at.z).sub(eye);
      const length = dv.length();
      if (length > 3.15 || length < 0.1) return;
      ray.set(eye, dv.multiplyScalar(1 / length));
      ray.far = length - 0.25;
      if (
        ray.intersectObjects(
          meshes().filter(
            (m) => crewOf(m) !== actor && !body.group.getObjectById(m.id),
          ),
          false,
        ).length
      )
        return;
      keys.clear();
      p.vx = p.vz = 0;
      third = false;
      // Someone met while reading a sign is seen with the open view again.
      releaseLens();
      p.yaw = Math.atan2(p.x - at.x, p.z - at.z);
      p.pitch = Math.atan2(
        at.y + height - eye.y,
        Math.hypot(p.x - at.x, p.z - at.z),
      );
      together?.shut();
      settings.notices.close();
      const aside = radio.open(actor);
      // The person stays in view, clear of the words beside them.
      p.yaw += aside.yaw;
      p.pitch = clamp(p.pitch + aside.pitch, -1.2, 1.22);
      announce("crew:addressed", { contact: actor.userData.contact });
    };
    if (Math.hypot(p.x - point.x, p.y - point.y, p.z - point.z) < 2.9) talk();
    else if (direct) {
      actor.userData.waitUntil = performance.now() + 18000;
      walking.go(point, 1.72, talk);
    }
  }
  // The first things to do at the gate, each done the way a click does it.
  function firstStep(name) {
    if (!running || shuttle.riding) return;
    if (name === "atlas") return map(true);
    if (paused) map(false);
    doorWalk.stop();
    const receptionist = world.people.find(
      (one) => one.userData.contact?.site === "Gate reception",
    );
    if (name === "kit") {
      const tray = world.root.getObjectByName("Visitor kit tray"),
        use = world.targets.find((o) => o.parent === tray && o.userData.use);
      if (!use) return;
      const at = use.getWorldPosition(new T.Vector3()),
        take = () => {
          p.yaw = Math.atan2(p.x - at.x, p.z - at.z);
          use.userData.use();
        };
      if (Math.hypot(p.x - at.x, p.z - at.z) < 2.3) take();
      else walking.go({ x: at.x, y: 0, z: at.z }, 2.08, take);
    } else if (receptionist) {
      if (name === "talk") return address(receptionist, true);
      const at = receptionist.getWorldPosition(new T.Vector3());
      if (walking.go({ x: at.x, y: 0, z: at.z }, 1.72))
        announce("ground:chosen", {});
    }
  }
  // Walks up to a fixture of this floor and uses it, as a click on it does.
  // Of several alike, such as sofas, the nearest. Says whether it set off.
  let errand = null;
  function useFixture(name) {
    if (!running || paused || shuttle.riding) return false;
    const at = new T.Vector3(),
      far = (object) => {
        object.getWorldPosition(at);
        return Math.hypot(p.x - at.x, p.z - at.z);
      },
      // A hall's own machines are among the world's, not the floor's.
      [object] = [...world.targets, ...(sector.active?.inner.targets ?? [])]
        .filter((one) => one.userData.fixture === name)
        .sort((a, b) => far(a) - far(b));
    if (!object) return false;
    doorWalk.stop();
    walking.stop();
    releaseLens();
    const use = () => {
      errand = null;
      if (!scene.getObjectById(object.id)) return;
      const away = far(object);
      p.yaw = Math.atan2(p.x - at.x, p.z - at.z);
      p.pitch = clamp(
        Math.atan2(at.y - p.y - (p.eyeHeight ?? 1.61), Math.max(away, 1)),
        -0.45,
        0.3,
      );
      object.userData.use();
      announce("control:used", { floor: ctx().f?.id ?? null });
    };
    for (const reach of FIXTURE_REACH) {
      if (far(object) <= reach) {
        use();
        return true;
      }
      const goal = { x: at.x, y: p.y, z: at.z };
      if (!walking.go(goal, reach, use)) continue;
      errand = {
        goal,
        use,
        still: 0,
        lost: walking.abandoned,
        far: () => far(object),
      };
      return true;
    }
    ui.travelMessage?.(WAY_BLOCKED);
    return false;
  }
  // Somebody may stand in the last step of the way to a fixture: close by is
  // near enough then. Going anywhere else ends the errand.
  function stepErrand(dt) {
    if (!errand) return;
    if (walking.active) {
      if (walking.goal !== errand.goal) errand = null;
      else if (p.walkSpeed > 0.3) {
        errand.still = 0;
        face({ x: p.x + p.vx, z: p.z + p.vz }, dt);
      } else if (
        (errand.still += dt) > ERRAND_STILL &&
        errand.far() <= FIXTURE_REACH.at(-1)
      ) {
        walking.stop();
        errand.use();
      }
      return;
    }
    const { use, lost, far } = errand;
    errand = null;
    if (walking.abandoned === lost) return;
    if (far() <= FIXTURE_REACH.at(-1)) use();
    else ui.travelMessage?.(WAY_BLOCKED);
  }
  function pointAtCanvas(event) {
    // A press that only dismisses the menu does nothing else.
    if (ui.menuBusy?.()) {
      gestures.reset();
      return;
    }
    const { clientX, clientY } = event;
    const r = canvas.getBoundingClientRect();
    operateAt(
      ((clientX - r.left) / r.width) * 2 - 1,
      1 - ((clientY - r.top) / r.height) * 2,
      true,
      event,
    );
  }
  function operateAt(sx = 0, sy = 0, direct = false, input = null) {
    if (paused || !running) return;
    const target = radio.active ? null : sight(sx, sy, direct);
    const gesture = input
      ? gestures.select(
          input,
          reading && target?.kind === "ground" ? null : target,
        )
      : "single";
    if (gesture === "repeat") return;
    if (radio.active) {
      radio.close();
      return;
    }
    if (target?.kind === "visitor") {
      walking.stop();
      together?.open(target.anchor.userData.visitor.name);
      return;
    }
    if (target?.kind === "person") return address(target.anchor, direct);
    if (target?.kind === "control") {
      const { hit } = target;
      walking.stop();
      const localPoint = hit.object.worldToLocal(hit.point.clone());
      const stand = controlStand(hit.object);
      const destination = approachPoint(hit.object, hit.point);
      if (!destination) return;
      const atStand = () =>
        !stand ||
        (Math.abs(p.y - stand.y) < 0.3 &&
          Math.hypot(p.x - stand.x, p.z - stand.z) < 0.65);
      function useSelected() {
        if (
          !atStand() ||
          (hit.object.userData.supportFloor != null &&
            ctx().f?.id !== hit.object.userData.supportFloor) ||
          !visible(hit.object) ||
          !scene.getObjectById(hit.object.id)
        )
          return;
        scene.updateMatrixWorld(true);
        const point = hit.object.localToWorld(localPoint.clone());
        eye.set(p.x, p.y + (p.eyeHeight ?? 1.61), p.z);
        dv.copy(point).sub(eye);
        const reach = dv.length();
        if (reach > 4.25 || reach < 0.012) return;
        ray.set(eye, dv.multiplyScalar(1 / reach));
        ray.far = reach - 0.015;
        const obstacles = meshes().filter(
          (o) => o !== hit.object && !body.group.getObjectById(o.id),
        );
        if (ray.intersectObjects(obstacles, false).length) return;
        if (target.hint && (input?.pointerType === "touch" || !direct))
          ui.travelMessage?.(target.hint);
        const result = hit.object.userData.use?.({ ...hit, point, eye });
        announce("control:used", { floor: ctx().f?.id ?? null });
        if (result?.overview) releaseLens();
        if (result?.framing) frameSurface(result.framing);
        if (result?.subject) {
          keys.clear();
          info.show(result.subject);
        }
        audio.start();
      }
      const at = hit.point,
        dy = at.y - p.y;
      if (
        atStand() &&
        Math.hypot(at.x - p.x, dy - (p.eyeHeight ?? 1.61), at.z - p.z) <= 4.25
      )
        useSelected();
      else if (direct && !p.seated) {
        releaseLens();
        if (stand) walking.go(stand, 0.1, useSelected);
        else walking.go(destination, 2.08, useSelected);
      }
      return;
    }
    if (reading) {
      releaseLens();
      return;
    }
    if (target?.kind === "ground") {
      const run = settings.groundRun && gesture === "run";
      if (walking.go(target.point, 0.12, undefined, run))
        announce("ground:chosen", { run });
      else gestures.reset();
    }
  }
  function map(open = !paused, floor) {
    if (open && !has("atlas")) {
      announce("addon:needed", { addon: "atlas" });
      return;
    }
    if (open) shuttle.brake();
    if (radio.active) radio.close();
    walking.stop();
    paused = Boolean(open);
    releaseLens();
    touch.setActive(!paused);
    drag = null;
    const run = keys.has(RUN);
    keys.clear();
    if (run) keys.add(RUN);
    p.vx = p.vz = p.walkSpeed = 0;
    p.running = false;
    gps(true);
    ui.showMap(paused, state(), floor ?? (open ? arrivalSelection : undefined));
    if (open) arrivalSelection = undefined;
    announce(paused ? "map:opened" : "map:closed");
    if (!paused) canvas.focus({ preventScroll: true });
  }
  ev(window, "keydown", (e) => {
    gestures.reset();
    // A dialog over the view, such as the figure chooser, keeps its own keys.
    if (e.target.closest?.("dialog, #object-menu, #account-menu, #next-panel"))
      return;
    if (radio.active) {
      if (e.code === "Escape") radio.close();
      return;
    }
    if (e.code === "Escape" && !paused && panel.active) {
      e.preventDefault();
      panel.close();
      return;
    }
    if (paused) {
      if (
        e.code === "Escape" ||
        (e.code === "KeyM" && !/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))
      ) {
        e.preventDefault();
        map(false);
      }
      return;
    }
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    // The menu key, or Shift+F10: the menu for what is ahead.
    if (e.code === "ContextMenu" || (e.shiftKey && e.code === "F10")) {
      e.preventDefault();
      const r = canvas.getBoundingClientRect();
      openMenu(r.left + r.width / 2, r.top + r.height / 2);
      return;
    }
    // Space presses the button that the keyboard is on, and brakes otherwise.
    const pressing =
      e.code === "Space" && e.target.closest?.("button:focus-visible");
    if (shuttle.riding && !pressing && shuttle.driveKey(e.code, true)) {
      e.preventDefault();
      return;
    }
    const step =
      { Equal: CLOSER_STEP, NumpadAdd: CLOSER_STEP }[e.code] ??
      { Minus: 1 / CLOSER_STEP, NumpadSubtract: 1 / CLOSER_STEP }[e.code];
    if (step) {
      e.preventDefault();
      zoomView(step);
      return;
    }
    const accepted = [
      "KeyM",
      "KeyV",
      "KeyE",
      "KeyW",
      "KeyA",
      "KeyS",
      "KeyD",
      "KeyR",
      "KeyI",
      "KeyJ",
      "KeyK",
      "KeyL",
      "Escape",
      "ArrowLeft",
      "ArrowRight",
      "ArrowUp",
      "ArrowDown",
    ];
    if (!accepted.includes(e.code)) return;
    e.preventDefault();
    if (!["KeyI", "KeyJ", "KeyK", "KeyL", "KeyR"].includes(e.code))
      walking.stop();
    if (e.code !== "KeyE") releaseLens();
    if (e.code === "KeyM" && !e.repeat) {
      map(true);
      return;
    }
    if (e.code === "KeyV" && !e.repeat) switchView();
    if (e.code === "KeyE" && !e.repeat) operateAt();
    if (e.code === "KeyR") {
      if (!e.repeat) switchRun();
      return;
    }
    keys.add(e.code);
  });
  ev(window, "keyup", (e) => {
    keys.delete(e.code);
    shuttle.driveKey(e.code, false);
  });
  // Stand still and let go of everything: the view is about to be covered.
  function rest() {
    shuttle.brake();
    walking.stop();
    // Running stays switched on, as a toggle does, until R is pressed again.
    const run = keys.has(RUN);
    keys.clear();
    if (run) keys.add(RUN);
    drag = null;
    hoverAt = null;
  }
  ev(window, "blur", rest);
  // The visitor changed their figure during the visit: it is rebuilt in place.
  function setAvatar(next) {
    avatar = cleanAvatar(next);
    body.dispose();
    body = figure();
    avatarLayerReady = false;
  }
  ev(document, "visibilitychange", () => {
    if (document.hidden) shuttle.brake();
    walking.stop();
    keys.clear();
    prev = 0;
    acc = 0;
  });
  ev(canvas, "pointerdown", (e) => {
    if (paused || e.pointerType === "touch" || drag) return;
    if (e.button !== 0) gestures.reset();
    canvas.focus({ preventScroll: true });
    audio.start();
    canvas.setPointerCapture(e.pointerId);
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, dist: 0 };
  });
  ev(canvas, "pointermove", (e) => {
    if (e.pointerType === "mouse") hoverAt = { x: e.clientX, y: e.clientY };
  });
  ev(canvas, "pointerleave", () => {
    hoverAt = null;
  });
  ev(canvas, "pointermove", (e) => {
    if (!drag || e.pointerId !== drag.id || paused) return;
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    drag.dist += Math.abs(dx) + Math.abs(dy);
    lookedAt = elapsed;
    turn(dx * 0.004, dy * 0.0033);
    drag.x = e.clientX;
    drag.y = e.clientY;
  });
  ev(
    canvas,
    "wheel",
    (e) => {
      // Also keeps the browser from resizing the page under a trackpad pinch.
      e.preventDefault();
      if (e.deltaY) zoomView(wheelZoom(e, canvas.clientHeight));
    },
    { passive: false },
  );
  ev(canvas, "pointerup", (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const distance =
      drag.dist + Math.abs(e.clientX - drag.x) + Math.abs(e.clientY - drag.y);
    // An action can open a dialog and synchronously reset pointer state.
    drag = null;
    if (distance >= 5) gestures.reset();
    else if (e.button === 0) pointAtCanvas(e);
    else if (e.button === 2 && !radio.active) openMenu(e.clientX, e.clientY);
  });
  for (const event of ["pointercancel", "lostpointercapture"])
    ev(canvas, event, (e) => {
      if (drag?.id === e.pointerId) {
        drag = null;
        gestures.reset();
      }
    });
  // The browser's own menu never shows. A mouse opens ours on releasing a
  // right click (above); a long press opens it where the browser sends one.
  ev(canvas, "contextmenu", (e) => {
    e.preventDefault();
    if (paused || radio.active || e.pointerType !== "touch") return;
    openMenu(e.clientX, e.clientY);
  });
  function size() {
    const w = host.clientWidth || innerWidth,
      h = host.clientHeight || innerHeight;
    renderer.setPixelRatio(ratio);
    renderer.setSize(w, h, false);
    const changed = cam.aspect !== w / h;
    cam.aspect = w / h;
    cam.updateProjectionMatrix();
    // A rotation moves the panel. Reframe only if the visitor has not
    // already walked away or turned to look at something else.
    if (
      changed &&
      panel.view === "object" &&
      framedObject &&
      // Standing still still moves a body by a rounding error.
      ["x", "z", "yaw", "pitch"].every(
        (key) => Math.abs(framedObject[key] - p[key]) < 1e-6,
      )
    )
      lookAtObject(framedObject, panel.aside());
  }
  size();
  ev(window, "resize", size);
  const resize = new ResizeObserver(size);
  resize.observe(host);
  world.locality(p);
  world.update(0, 0, p);
  follow(cam, p, body, false, [], 0, true);
  function tick(dt) {
    elapsed += dt;
    for (const step of stepping) step(dt);
    world.update(dt, elapsed, p, cartOn ? shuttle.box : undefined);
    const previouslySeated = shuttle.riding;
    if (!regional?.onRoad) shuttle.step(dt);
    regional?.step(dt, elapsed);
    if (previouslySeated && !shuttle.riding) {
      releaseLens();
      walking.stop();
    }
    together?.step(dt, elapsed, presenceReport(), p);
    together?.hold(p);
    doorCrossing?.observe(p, onFoot());
    if (!paused && !radio.active) {
      if (touch.axes.x || touch.axes.z) {
        walking.stop();
        together?.stopFollowing();
      }
      // Walking on one's own, by stick or keys, ends following another visitor.
      if (MOVE_KEYS.some((k) => keys.has(k))) together?.stopFollowing();
      const boxes = allBoxes(),
        axes = walking.axes(touch.axes, dt),
        from = doorCrossing?.tracking && { x: p.x, y: p.y, z: p.z };
      if (turning) {
        const step = Math.min(turning, TURN_ROUND * dt);
        p.yaw += step;
        turning -= step;
      }
      move(p, keys, dt, world, boxes, axes);
      doorWalk.step(dt, MOVE_KEYS.some((k) => keys.has(k)) || touch.axes.z);
      // A guided walk looks where it goes.
      if (doorWalk.active && walking.active && p.walkSpeed > 0.3)
        face({ x: p.x + p.vx, z: p.z + p.vz }, dt);
      stepErrand(dt);
      stepEntry(dt, MOVE_KEYS.some((k) => keys.has(k)) || touch.axes.z);
      if (from) doorCrossing.walk(from, p, sector.active?.f.id);
      if ((reading || near || closer > 1) && p.walkSpeed > 0.08) releaseLens();
      // Trying to move for three seconds without getting anywhere, or a
      // click-to-walk that found no way through, offers a way out.
      const trying =
        !p.seated &&
        (walking.active ||
          touch.axes.x ||
          touch.axes.z ||
          MOVE_KEYS.some((k) => keys.has(k)));
      // The offer stays up for a few seconds after the visitor lets go, so
      // there is time to press it, and goes as soon as they get moving.
      const moved =
        anchor &&
        Math.hypot(p.x - anchor.x, p.y - anchor.y, p.z - anchor.z) > 0.4;
      if (moved) offerUntil = 0;
      if (!trying || !anchor || moved) {
        anchor = { x: p.x, y: p.y, z: p.z };
        held = 0;
      } else if ((held += dt) > 3) offerUntil = elapsed + 8;
      if (walking.abandoned !== abandoned) {
        abandoned = walking.abandoned;
        offerUntil = elapsed + 8;
      }
      // The first steps of a visit, however they are taken.
      if (walked < FIRST_STEPS && (walked += p.walkSpeed * dt) >= FIRST_STEPS)
        announce("visitor:walked");
      p.stride += p.walkSpeed * dt * (p.running ? 2.48 : 4.45);
    }
    const a = sector.active;
    if (a) {
      a.inner.step(dt, elapsed, p);
      const { f } = ctx(),
        r = world.doors.get(a.f.id),
        near = Math.hypot(p.x - a.d.x, p.z - a.d.z - 13);
      a.inner.group.visible =
        f?.id === a.f.id ||
        (r.open > 0.02 && near < 11 && Math.abs(p.y - r.y) < 0.65);
      if (a.inner.group.visible) a.people?.step(dt, elapsed, p);
      if (f?.id !== a.f.id && near > 11 && !r.want) {
        r.want = false;
        r.open = 0;
        r.door.position.x = r.back.position.x = 0;
        r.handle.position.x = 0.95;
        sector.drop();
      }
    }
  }
  function draw(now) {
    if (!running) return;
    frame = requestAnimationFrame(draw);
    if (document.hidden) {
      prev = 0;
      return;
    }
    if (now >= hoverDue) {
      hoverDue = now + HOVER_MS;
      updateHover();
    }
    const raw = prev ? (now - prev) / 1000 : 0;
    prev = now;
    if (raw > 0) {
      intervals.push(raw * 1000);
      if (intervals.length > 240) intervals.shift();
      samples.push(raw * 1000);
    }
    acc += Math.min(raw, 0.12);
    for (let i = 0; acc >= 1 / 60 && i < 8; i++, acc -= 1 / 60) tick(1 / 60);
    if (elapsed - lastNear > 0.7) {
      world.locality(p);
      lastNear = elapsed;
      const d = buildingAt(p.x, p.z);
      if (
        !expired &&
        d &&
        Math.abs(p.x - d.x) < 2.7 &&
        p.z > d.z + 13.03 &&
        p.z < d.z + 16.9
      ) {
        const f = FLOORS[d.first + Math.round(p.y / H) - 1];
        if (
          f &&
          f.division === d.id &&
          f.id !== arrivalFloor &&
          session.grants.includes(f.id) &&
          !sector.request &&
          sector.active?.f.id !== f.id
        )
          sector.load(f).catch((e) => {
            if (e.status === 401 && !expired && running) {
              expired = true;
              onExpiry();
            }
          });
      }
    }
    if (elapsed - lastUI > 0.105) {
      gps();
      const s = state();
      ui.update(s);
      if (
        atDoor &&
        Math.hypot(p.x - atDoor.x, p.y - atDoor.y, p.z - atDoor.z) >
          AWAY_FROM_DOOR
      ) {
        announce("door:left", { floor: atDoor.floor });
        atDoor = null;
      }
      if (openedDoor && !world.doors.get(openedDoor).want) {
        announce("door:closed", { floor: openedDoor });
        openedDoor = null;
      }
      noticeDoor(s.floor);
      followCar();
      if (s.floor !== lastFloor) {
        if (lastFloor) announce("floor:left", { floor: lastFloor });
        if (s.floor) announce("floor:entered", { floor: s.floor });
        lastFloor = s.floor;
        wearEars(s.floor);
      }
      if (s.stuck !== wasStuck) {
        wasStuck = s.stuck;
        announce(wasStuck ? "stuck:offered" : "stuck:cleared");
      }
      if (s.shuttle.riding !== wasRiding) {
        wasRiding = s.shuttle.riding;
        announce(wasRiding ? "cart:boarded" : "cart:left", {
          floor: s.shuttle.floor,
        });
      }
      const { f } = ctx(),
        a = sector.active;
      // A raised door transmits machine sound only through the opening on its own storey.
      const door = a && world.doors.get(a.f.id);
      let aperture = 0;
      if (door && p.z >= a.d.z + 13 && Math.abs(p.y - door.y) < 2) {
        const lateral = Math.abs(p.x - a.d.x);
        aperture =
          door.open *
          clamp(1 - lateral / (2.2 + (p.z - a.d.z - 13) * 0.65), 0, 1);
      }
      audio.update(p, a, !!f, aperture, {
        selection: info.state(),
        shuttle: s.shuttle,
        lifts: world.lifts,
        onFoot: s.onFoot,
      });
      speaker?.setSounding(audio.voices.size > 0);
      light.indoors(!!f);
      lastUI = elapsed;
    }
    if (elapsed - lastFps > 2.6 && samples.length > 15) {
      samples.sort((a, b) => a - b);
      const ms = samples[Math.floor(samples.length * 0.6)];
      samples = [];
      lastFps = elapsed;
      const old = ratio;
      if (ms > quality.targetFrameMs * 1.39)
        ratio = Math.max(quality.minPixelRatio, ratio - 0.14);
      else if (ms < quality.targetFrameMs)
        ratio = Math.min(dprMax, ratio + 0.07);
      if (Math.abs(ratio - old) > 0.02) size();
    }
    tap.update(Math.min(raw, 0.09));
    // Moving off on the way to a reader calls the tap off.
    if (approaching && !walking.active) approaching = false;
    if (lookedFrom !== null && !tap.active) {
      p.pitch = lookedFrom.pitch;
      p.yaw = lookedFrom.yaw;
      lookedFrom = null;
    }
    body.group.userData.presenting = tap.active
      ? body.group.worldToLocal(presentAt.copy(tap.point))
      : null;
    follow(
      cam,
      p,
      body,
      third && (!shuttle.riding || regional?.onRoad),
      allBoxes(),
      Math.min(raw, 0.09),
      false,
    );
    const lens = lensNow();
    if (Math.abs(cam.fov - lens) > 0.001) {
      cam.fov += (lens - cam.fov) * settled(Math.min(raw, 0.1));
      cam.updateProjectionMatrix();
    }
    // Behind a fully closed door the outdoor park, the other five facades and
    // their service yards cannot contribute a pixel. Keep the actual leaf so
    // the exit remains clickable. The same geometry serves both render layers.
    const active = sector.active;
    const leaf = active ? world.doors.get(active.f.id) : null;
    if (activeLeaf !== leaf) {
      for (const [record, enabled] of [
        [activeLeaf, false],
        [leaf, true],
      ]) {
        if (record)
          for (const mesh of [record.door, record.back, record.handle])
            mesh.layers[enabled ? "enable" : "disable"](1);
      }
      activeLeaf = leaf;
    }
    if (!avatarLayerReady && body.group.userData.modelReady) {
      body.group.traverse((o) => o.layers.enable(1));
      avatarLayerReady = true;
    }
    const enclosed =
      active &&
      ctx().f?.id === active.f.id &&
      leaf.open <= 0.001 &&
      cam.position.z < active.d.z + 12.98 &&
      Math.abs(cam.position.x - active.d.x) <
        (lineHallOf(active.d)?.half ?? SHELL.hallHalfWidth);
    cam.layers.set(enclosed ? 1 : 0);
    const sx = Math.round(p.x / 3) * 3,
      sz = Math.round(p.z / 3) * 3,
      sy = Math.round(p.y),
      sid = sector.active?.f.id ?? 0;
    if (
      sx !== shadowX ||
      sz !== shadowZ ||
      sy !== shadowY ||
      sid !== shadowSector
    ) {
      shadowX = sx;
      shadowZ = sz;
      shadowY = sy;
      shadowSector = sid;
      sun.position.set(sx - 36, sy + 65, sz + 28);
      sun.target.position.set(sx, sy, sz);
      renderer.shadowMap.needsUpdate = true;
    }
    // The outline stays on a thing that moves, such as a driving cart: it is
    // placed after everything has moved for this frame.
    outline?.follow();
    if (!prepared) return;
    renderer.render(scene, cam);
    if (elapsed - lastData > 0.12) {
      const sorted = [...intervals].sort((a, b) => a - b);
      const nearestLift = world.lifts.get(buildingAt(p.x, p.z)?.id);
      canvas.dataset.telemetry = JSON.stringify({
        campus: site.slug,
        avatarVisible: body.group.visible,
        avatar,
        ears: body.ears,
        hover: hover && {
          kind: hover.kind,
          prompt: hover.prompt,
          ...(import.meta.env.MODE === "audit" &&
            hover.kind === "control" && { title: hover.anchor.userData.title }),
        },
        avatarReady: body.group.userData.modelReady === true,
        cameraDistance: +Math.hypot(
          cam.position.x - p.x,
          cam.position.y - (p.y + 1.61),
          cam.position.z - p.z,
        ).toFixed(3),
        heading: p.yaw,
        pitch: p.pitch,
        eyeHeight: p.eyeHeight ?? 1.61,
        fieldOfView: cam.fov,
        readingObject:
          reading?.userData.objectCode ?? info.state()?.code ?? null,
        panel: panel.view && { view: panel.view, ...info.state() },
        nearestLift: nearestLift?.y ?? null,
        liftDoors: nearestLift?.aperture ?? null,
        shuttle: (({
          riding,
          stop,
          target,
          floor,
          destination,
          phase,
          control,
          goal,
          byHand,
          x,
          y,
          z,
          heading,
          speed,
          status,
          range,
          gear,
          keys,
          cells,
        }) => ({
          riding,
          keys,
          cells,
          stop,
          target,
          floor,
          destination,
          phase,
          control,
          goal,
          byHand,
          x,
          y,
          z,
          heading,
          speed,
          status,
          range,
          gear,
        }))(shuttle.state()),
        firstStation: sector.active?.inner.states[0]?.feedback ?? null,
        secondStation: sector.active?.inner.states[1]?.feedback ?? null,
        ...(import.meta.env.MODE === "audit"
          ? {
              cutting: cuttingTelemetry(sector.active),
              cuttingCrew: cuttingCrewTelemetry(sector.active),
              guardReview: guardReviewTelemetry(
                world.floorGuard?.group,
                world.doors,
              ),
              guardRadio: world.guardRadio?.sample() ?? null,
            }
          : {}),
        card: { ribbon, ...tap.report(), busy: approaching || tap.active },
        doorOpen: sector.active
          ? world.doors.get(sector.active.f.id).open
          : null,
        location: state().location,
        regional: regional?.state() ?? null,
        walkingSpeed: +(p.walkSpeed ?? 0).toFixed(2),
        stuck: elapsed < offerUntil,
        events: tally,
        truckDistance: +world.nearestTruck(p).toFixed(1),
        roomDoors: sector.active?.inner.roomDoors?.snapshot(),
        floorGuard: world.floorGuard?.state() ?? null,
        gateLog: world.gateLog(),
        visitorJourney: visitorJourney?.state(),
        together: together?.state() ?? null,
        position: [p.x, p.y, p.z].map((n) => +n.toFixed(2)),
        camera: third ? "third" : "first",
        floor: ctx().f?.id ?? null,
        sector: sector.active?.f.id ?? null,
        calls: renderer.info.render.calls,
        triangles: renderer.info.render.triangles,
        geometries: renderer.info.memory.geometries,
        textures: renderer.info.memory.textures,
        p50ms: sorted[Math.floor(sorted.length * 0.5)] ?? 0,
        p95ms: sorted[Math.floor(sorted.length * 0.95)] ?? 0,
        pixelRatio: ratio,
      });
      lastData = elapsed;
    }
  }
  // The opening screen stays until the first picture can be drawn at once.
  let prepared = false;
  const firstPicture = prepareScene(renderer, scene, cam)
    .catch(() => {})
    .then(() => (prepared = true));
  frame = requestAnimationFrame(draw);
  return {
    firstPicture,
    // park.on(event, listener) returns a function that stops listening.
    on: hub.on,
    map,
    goToDoor,
    scanCard,
    walkIn,
    stopWalk() {
      doorWalk.stop();
      leaveCar();
    },
    carServes,
    takeCar,
    boardCar,
    firstStep,
    useFixture,
    travelCampus(slug, floorCode) {
      if (!regional) return "Regional travel is unavailable on this pass.";
      const message = regional.start(slug, floorCode);
      if (!message && paused) map(false);
      ui.update(state());
      return message;
    },
    cancelCampusTravel() {
      regional?.cancel();
      ui.update(state());
    },
    cartControl,
    rideTo,
    exitCart() {
      const r = shuttle.alight();
      if (r?.overview) {
        releaseLens();
        walking.stop();
      }
      ui.update(state());
    },
    callCart() {
      if (!cartOn) {
        announce("addon:needed", { addon: "cart" });
        return false;
      }
      const accepted = shuttle.call();
      ui.update(state());
      return Boolean(accepted);
    },
    rest,
    readInfo() {
      rest();
      together?.shut();
      panel.close();
    },
    setAvatar,
    toggleView: switchView,
    unstuck,
    walkToLanding,
    state,
    captureScreenshot() {
      try {
        renderer.render(scene, cam);
        return canvas.toDataURL("image/jpeg", 0.72);
      } catch {
        return null;
      }
    },
    setWaypoint(id) {
      if (id !== null && !session.grants.includes(id)) return;
      waypoint = id;
      gps(true);
      if (paused) map(false);
      ui.update(state());
    },
    // Leave the shared park while still signed in.
    farewell: () => together?.leave() ?? Promise.resolve(),
    dispose() {
      if (!running) return;
      running = false;
      doorCrossing?.interrupt();
      cancelAnimationFrame(frame);
      stopWatchingFloor();
      info.dispose();
      radio.dispose();
      together?.leave();
      together?.dispose();
      panel.dispose();
      abort.abort();
      touch.dispose();
      resize.disconnect();
      sector.dispose();
      regional?.dispose();
      shuttle.dispose();
      world.dispose();
      lane.dispose();
      sun.shadow.dispose();
      body.dispose();
      tap.dispose();
      audio.dispose();
      speaker?.dispose();
      light.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      clearOutline();
      ui.prompt(null);
      canvas.remove();
      disposeObjectModels();
      disposeKit();
    },
  };
}
