import * as T from "three";
import { Batch, sign, text, disposeGroup } from "./render-kit.js";
import { aabb, blocked } from "../shared/traversal.js";
import { shuttleEnvelope, SHUTTLE_SIZE } from "../shared/shuttle.js";
import { passengerDrive } from "../shared/cart-driver.js";
import { cartServesLanding } from "../shared/cart-journey.js";
import { passengerDisplay } from "../shared/cart-console.js";
import { cartBay } from "../shared/cart-bay.js";
import { cartModel, CART_COLOURS } from "./cart-model.js";
import { DIVISIONS, FLOORS } from "../shared/campus.js";
import { campusPlan, parkPlan, tripBounds } from "./cart-map-plan.js";
import { keyAt, paintScreen, screenLayout } from "./cart-screen.js";

// How often the map on the cart's screen is drawn again while the cart
// moves, in seconds. A design value.
const REDRAW = 0.25;
const { chassis, steel } = CART_COLOURS,
  sea = "#3b6965";
export function createShuttle(
  scene,
  player,
  sound,
  world,
  grants,
  // Asks for a trip to another campus: its slug, and a signal that calls the
  // question off. Without it the car stays on this campus.
  { travelCampus } = {},
) {
  const carts = world.site.carts,
    stops = carts.stops;
  const root = new T.Group(),
    car = new T.Group(),
    targets = [],
    posts = [],
    wheels = [];
  root.name = "Campus shuttle service";
  car.name = "Electric passenger shuttle";
  scene.add(root);
  root.add(car);
  // How long the screen says that something was refused, in seconds.
  const NOTICE = 4;
  const dispatch = passengerDrive(world.site, grants, world.freight.lifts),
    // The pass is read as it stands: a floor bought during the visit counts.
    onPass = (floor) => grants.includes(floor);
  const screen = passengerDisplay;
  const { steering, glass } = cartModel(car, wheels);
  let lamp = "",
    arrivalTime = 0,
    focused = false,
    // The building whose floors are open on the map.
    building = null,
    // Pending destination confirmation shown on the physical screen.
    pending = null,
    notice = "",
    noticeFor = 0,
    // The question about another campus still waiting for the visitor desk.
    asking = null,
    // The visitor stays aboard when the car stops: they gave up a trip and
    // have not chosen another place yet.
    staying = false,
    pickup = null,
    speed = 0,
    // The car has brought the visitor from another campus to its gate, and
    // they have chosen no place to go on to.
    broughtHere = false,
    // The whole park is shown in place of this campus or this trip.
    wide = false,
    laid = [],
    undrawn = 0,
    regional = null,
    roadPose = null,
    roadWheel = 0;
  const seat = new T.Vector3(0.23, 0, 0.22);
  const ring = (k, pos) => sound.ping(k, pos.x, pos.y ?? 1.1, pos.z);
  function updateRider(turn = 0) {
    const s = car.localToWorld(seat.clone());
    Object.assign(player, {
      x: s.x,
      y: s.y + 0.36,
      z: s.z,
      eyeHeight: 1.01,
      seated: true,
      walkSpeed: 0,
      vx: 0,
      vz: 0,
      running: false,
    });
    player.yaw += turn;
  }
  function say(words) {
    notice = words;
    noticeFor = NOTICE;
    dash.userData.redraw();
  }
  function ask(slug) {
    asking?.call.abort();
    const question = (asking = { slug, call: new AbortController() });
    travelCampus(slug, question.call.signal).finally(() => {
      if (asking !== question) return;
      asking = null;
      dash.userData.redraw();
    });
  }
  // The visitor chose something else, so the answer no longer matters.
  function stopAsking() {
    asking?.call.abort();
    asking = null;
  }
  function board() {
    if (!dispatch.board()) return;
    staying = false;
    player.yaw = dispatch.pose.heading;
    player.pitch = -0.27;
    pickup = null;
    focused = true;
    building = null;
    pending = null;
    wide = false;
    notice = "";
    updateRider();
    dash.userData.redraw();
    ring("click", dispatch.pose);
    return { framing: dash };
  }
  function alight() {
    if (!dispatch.occupied) return;
    stopAsking();
    // Out on the road the same button stops the car and sends it on again.
    regional?.exit();
    if (roadPose) return;
    staying = broughtHere = false;
    const pose = dispatch.pose;
    if (dispatch.stop === null) {
      const s = carts.pickupPoint(carts.pickupFor({ ...pose, y: 0 }, []).stop);
      const clear =
        dispatch.canLeaveRoad() &&
        speed < 0.06 &&
        Math.hypot(pose.x - s.curbX, pose.z - s.curbZ) < 2.1 &&
        !blocked(
          { x: s.curbX, y: 0, z: s.curbZ },
          world.dynamicBoxes({ x: s.curbX, y: 0, z: s.curbZ }),
        );
      if (clear && dispatch.leaveAtRoad())
        return stepOut({ x: s.curbX, y: 0, z: s.curbZ });
      dispatch.requestExit();
      building = null;
      dash.userData.redraw();
      ring("click", pose);
      return;
    }
    const s = carts.pickupPoint(dispatch.stop);
    const curb = [0, 0.62, -0.62, 1, -1]
      .map((dx) =>
        dispatch.floor
          ? { x: pose.x - 1.36, y: pose.y, z: pose.z + dx }
          : { x: s.curbX + dx, y: 0, z: s.curbZ },
      )
      .find((p) => !blocked(p, world.dynamicBoxes(p)));
    if (!curb || !dispatch.exit()) {
      return say("Waiting for a clear exit");
    }
    return stepOut(curb);
  }
  function stepOut(curb) {
    Object.assign(player, curb, {
      eyeHeight: 1.61,
      seated: false,
      yaw: 0,
      pitch: 0,
      vx: 0,
      vz: 0,
      walkSpeed: 0,
    });
    focused = false;
    building = null;
    pending = null;
    wide = false;
    notice = "";
    ring("door", curb);
    return { overview: true };
  }
  function select(id) {
    arrivalTime = 0;
    if (!dispatch.select(id)) {
      say("The car cannot go there now");
      ring("deny", dispatch.pose);
      return { refused: "The car cannot go there now. Try again." };
    }
    focused = false;
    building = null;
    notice = "";
    player.yaw = dispatch.pose.heading;
    player.pitch = -0.075;
    ring("click", dispatch.pose);
    return { overview: true };
  }
  function requestCart(id) {
    if (!carts.pickupPoint(id) || !call({ stop: id, floor: null }))
      return false;
    ring("click", carts.pickupPoint(id));
    return true;
  }
  function call(goal) {
    if (!dispatch.call(goal)) return false;
    const point = carts.pickupPoint(goal.stop),
      floor = world.site.floor(goal.floor),
      building = floor && world.site.building(floor.division);
    pickup = cartServesLanding(building, floor)
      ? {
          x: building.x + cartBay.x,
          z: building.z + cartBay.landingZ,
          label: floor.code + " cart landing",
        }
      : {
          x: point.curbX,
          z: point.curbZ,
          curb: true,
          label: floor ? floor.code + " curb" : point.short,
        };
    return true;
  }
  // Sends the car to a building: to its lowest floor on this pass, or to
  // its door when the pass opens none. Its other floors open on the map.
  function visit(id) {
    const floors = floorsOf(id),
      open = floors.find((f) => onPass(f.id));
    if (floors.length === 1 && open) return select(open.id);
    building = id;
    notice = "";
    arrivalTime = 0;
    ring("click", dispatch.pose);
    // Already standing there, the car waits to be told the floor.
    if (dispatch.stop === id) return { standing: true };
    dispatch.go({ stop: id, floor: open?.id ?? null });
  }
  const plan = campusPlan(
      world.site,
      stops.filter((s) => s.id).map((s) => DIVISIONS[s.id - 1]),
    ),
    origin = world.site.origin,
    inPark = (p) => ({ ...p, x: p.x + origin.x, z: p.z + origin.z }),
    aspect = screen.width / screen.height,
    floorsOf = (id) =>
      FLOORS.slice(DIVISIONS[id - 1].first - 1, DIVISIONS[id - 1].last),
    opens = (key) =>
      key === "floor/0" ||
      floorsOf(Number(key.slice(5))).some((f) => onPass(f.id));
  let park;
  // What the campus map says at the top: what has just happened, where the
  // car is going, or what to do.
  function heading() {
    const { goal } = dispatch,
      going = goal?.floor && FLOORS[goal.floor - 1],
      stop = goal && DIVISIONS[goal.stop - 1];
    if (pending) return `Go to ${pending.caption}?`;
    if (notice) return notice;
    if (asking) return "Checking your pass…";
    if (dispatch.control === "manual") return dispatch.status;
    if (dispatch.held) return dispatch.held;
    if (dispatch.exitRequested) return "Stop requested";
    if (building && dispatch.stop === building)
      return opens("dept/" + building)
        ? "Which floor?"
        : "No floor here is on your pass";
    if (going) return `To ${going.code} ${going.name}`;
    if (stop) return `To ${stop.short}`;
    if (goal?.stop === 0) return "To the south gate";
    return dispatch.occupied ? "Where to?" : "Board to go somewhere";
  }
  // What the screen is to show now.
  function view() {
    const trip = regional?.journey();
    if (trip || wide) {
      park ??= parkPlan();
      return {
        plan: park,
        shown: trip && !wide ? tripBounds(trip.points) : undefined,
        confirm: pending,
        title:
          notice ||
          (pending
            ? `Go to ${pending.caption}?`
            : asking
              ? "Checking your pass…"
              : trip
                ? "To " + trip.to
                : "Which campus?"),
        left: trip?.left,
        zoom: trip
          ? wide
            ? ["zoom/trip", "This trip"]
            : ["zoom/park", "Whole park"]
          : ["zoom/campus", "This campus"],
        live: {
          pose: trip && roadPose ? trip.at : inPark(dispatch.pose),
          route: trip ? trip.points.slice(trip.done) : [],
          behind: trip && [...trip.points.slice(0, trip.done), trip.at],
          goal: pending
            ? pending.key
            : asking
              ? "campus/" + asking.slug
              : trip
                ? "campus/" + trip.slug
                : null,
          here: "campus/" + world.site.slug,
          open: () => true,
        },
      };
    }
    const goal =
      dispatch.goal?.stop ??
      (building && dispatch.stop === building ? building : null);
    return {
      plan,
      confirm: pending,
      title: heading(),
      zoom:
        dispatch.occupied && travelCampus ? ["zoom/park", "Whole park"] : null,
      floors: building && {
        of: "dept/" + building,
        keys: floorsOf(building).map((f) => [
          "floor/" + f.id,
          f.code,
          !onPass(f.id)
            ? "locked"
            : f.id === dispatch.destination
              ? "on"
              : "key",
          f.name,
        ]),
      },
      live: {
        pose: dispatch.pose,
        route: dispatch.route,
        goal: pending?.key
          ? pending.key
          : goal === null
            ? null
            : goal
              ? "dept/" + goal
              : "floor/0",
        open: opens,
      },
    };
  }
  // Every way to work the car comes here: its screen, the bar over the park,
  // the atlas and the steering wheel.
  function command(key) {
    if (!dispatch.occupied) return;
    pending = null;
    broughtHere = false;
    const [kind, value] = key.split("/"),
      floor = kind === "floor" ? Number(value) : 0;
    // A floor off the pass changes nothing: the car keeps to its trip.
    if (floor && !onPass(floor)) {
      say("This floor is not on your pass");
      ring("deny", dispatch.pose);
      return { refused: "This floor is not on your pass." };
    }
    if (["campus", "dept", "floor", "drive"].includes(kind)) stopAsking();
    let result;
    if (kind === "zoom") wide = value === "park";
    else if (kind === "pace")
      regional?.setPace(value === "quick" ? value : Number(value));
    else if (kind === "campus") {
      if (value !== world.site.slug || roadPose) ask(value);
      else {
        // This campus itself: the car stays, and so does the visitor.
        regional?.abandon();
        wide = false;
      }
    } else if (roadPose) return;
    else if (kind === "dept" || kind === "floor") {
      // Before it is through the gate, the car can still stay on campus.
      regional?.abandon();
      wide = staying = false;
      result = kind === "dept" ? visit(Number(value)) : select(floor);
    } else if (kind === "drive") {
      regional?.abandon();
      building = null;
      wide = false;
      dispatch.takeover();
    } else if (kind === "automatic") dispatch.automatic();
    else if (kind === "steer")
      dispatch.steering({ left: 1, straight: 0, right: -1 }[value]);
    else if (kind === "pedal")
      dispatch.pedal({ forward: 1, brake: 0, reverse: -1 }[value]);
    else if (kind === "range") dispatch.setRange(Number(value));
    if (kind !== "floor" && kind !== "dept") {
      notice = "";
      ring("click", dispatch.pose);
    }
    dash.userData.redraw();
    return result;
  }
  const dash = sign(
    car,
    screen.x,
    screen.y,
    screen.z,
    screen.width,
    screen.height,
    (c, w, h) => {
      const now = view();
      laid = screenLayout(now, w / h);
      paintScreen(c, w, h, now, laid);
      undrawn = 0;
    },
    { width: 1152 },
  );
  const pressed = (hit) => keyAt(laid, hit.uv.x, 1 - hit.uv.y, aspect);
  dash.name = "Shuttle physical destination console";
  // The screen fills more of the view than a sign does: it is a map.
  dash.userData.margin = 1.3;
  dash.userData.prompt = (hit) => {
    if (!dispatch.occupied) return "Board the cart";
    const found = pressed(hit);
    if (!found)
      return pending
        ? "Cancel"
        : building && !wide
          ? "Close floors"
          : "Choose a destination";
    if (found.key === "confirm/yes" && pending)
      return "Confirm · Go to " + pending.caption;
    if (found.key === "confirm/no") return "Cancel";
    if (found.tone === "locked") return found.caption + " · Not on your pass";
    if (
      found.key.startsWith("dept/") &&
      floorsOf(Number(found.key.slice(5))).length > 1
    )
      return "Choose a floor · " + found.caption;
    if (found.key.startsWith("zoom/")) return found.caption;
    if (found.key === "campus/" + world.site.slug && !roadPose)
      return regional ? "Stay on this campus" : "Show this campus";
    return "Select " + found.caption;
  };
  dash.userData.dismiss = () => {
    focused = false;
  };
  dash.userData.keyAt = (hit) =>
    dispatch.occupied ? (pressed(hit)?.key ?? null) : "board";
  dash.userData.use = (hit) => {
    if (!dispatch.occupied) return board();
    const found = pressed(hit);
    const key = found?.key ?? null;
    if (key === "confirm/yes" && pending) {
      const target = pending.key;
      pending = null;
      const result = command(target);
      if (result?.overview) return result;
      dash.userData.redraw();
      return;
    }
    if (key === "confirm/no") {
      pending = null;
      ring("click", dispatch.pose);
      dash.userData.redraw();
      return;
    }
    if (key) {
      const [kind, value] = key.split("/");
      const needsConfirm =
        (kind === "campus" && (value !== world.site.slug || roadPose)) ||
        (kind === "floor" && found.tone !== "locked") ||
        (kind === "dept" && floorsOf(Number(value)).length === 1 && opens(key));
      if (needsConfirm) {
        pending = { key, caption: found.caption };
        ring("click", dispatch.pose);
        dash.userData.redraw();
        if (!focused) {
          focused = true;
          return { framing: dash };
        }
        return;
      }
      const result = command(key);
      if (result?.overview) return result;
    } else if (pending) {
      pending = null;
      dash.userData.redraw();
    } else if (building) {
      // Open ground puts the floors away.
      building = null;
      dash.userData.redraw();
    }
    if (!focused) {
      focused = true;
      return { framing: dash };
    }
  };
  targets.push(dash);
  for (const side of [-1, 1]) {
    const marker = sign(
      car,
      side * 0.596,
      0.78,
      0.1,
      0.83,
      0.275,
      (c, w, h) => {
        c.fillStyle = sea;
        c.fillRect(0, 0, w, h);
        text(c, "BOARD SHUTTLE", w * 0.07, h * 0.53, w * 0.091, "#fcf4d9");
        text(
          c,
          "Choose a stop on board",
          w * 0.07,
          h * 0.84,
          w * 0.055,
          "#f3ecda",
        );
      },
      { ry: (side * Math.PI) / 2, width: 320 },
    );
    marker.name = "Board shuttle";
    marker.userData.use = board;
    marker.userData.prompt = "Board the cart";
    targets.push(marker);
  }
  // The wheel itself takes the car over, and gives it back.
  steering.traverse((mesh) => {
    if (!mesh.isMesh) return;
    mesh.userData.use = () =>
      dispatch.occupied
        ? command(dispatch.byHand ? "automatic" : "drive")
        : board();
    mesh.userData.prompt = () =>
      !dispatch.occupied
        ? "Board the cart"
        : roadPose
          ? "The car drives itself between campuses"
          : dispatch.byHand
            ? "Give the wheel back"
            : "Take the wheel";
    targets.push(mesh);
  });
  car.traverse((mesh) => {
    if (mesh.isMesh && mesh !== glass && !mesh.userData.use) {
      mesh.userData.use = board;
      mesh.userData.prompt = "Board the cart";
      targets.push(mesh);
    }
  });
  for (const s of stops) {
    const g = new T.Group();
    g.position.set(s.x, 0, s.z);
    root.add(g);
    const metal = new Batch(g);
    metal.box(0, 1.15, 0, 0.11, 2.3, 0.11, steel, "metal");
    metal.box(0, 2.08, 0, 1.25, 0.62, 0.12, sea);
    metal.box(0, 1.13, 0, 0.51, 0.49, 0.2, chassis);
    metal.flush();
    for (const front of [-1, 1]) {
      sign(
        g,
        0,
        2.08,
        front * 0.066,
        1.23,
        0.6,
        (c, w, h) => {
          c.fillStyle = sea;
          c.fillRect(0, 0, w, h);
          text(c, "CAMPUS SHUTTLE", w * 0.05, h * 0.32, w * 0.081);
          text(
            c,
            s.code + "  " + s.short,
            w * 0.05,
            h * 0.74,
            w * 0.073,
            "#f8e9c5",
          );
        },
        { width: 340, ry: front < 0 ? Math.PI : 0 },
      );
      const call = sign(
        g,
        0,
        1.13,
        front * 0.104,
        0.49,
        0.46,
        (c, w, h) => {
          c.fillStyle = "#283f40";
          c.fillRect(0, 0, w, h);
          c.fillStyle = "#edd39a";
          c.beginPath();
          c.arc(w * 0.5, h * 0.35, w * 0.17, 0, Math.PI * 2);
          c.fill();
          const boarding =
            dispatch.stop === s.id &&
            dispatch.floor === null &&
            !dispatch.occupied;
          text(
            c,
            boarding ? "At stop" : "Call shuttle",
            w * 0.11,
            h * 0.78,
            w * 0.12,
            "#f1eddb",
          );
        },
        { width: 192, ry: front < 0 ? Math.PI : 0 },
      );
      call.name = "Call shuttle " + s.code;
      call.userData.use = () => requestCart(s.id);
      call.userData.prompt = "Call the cart here";
      targets.push(call);
      posts.push({ s, g, call });
    }
    world.boxes.push(aabb(s.x, 1.1, s.z, 0.54, 2.25, 0.2));
  }
  const updatePose = (pose = dispatch.pose) => {
    car.position.set(pose.x, pose.y || 0, pose.z);
    car.rotation.y = pose.heading;
    car.updateMatrixWorld(true);
  };
  updatePose();
  // What was said on the screen goes again after a few seconds.
  function fade(dt) {
    if (!notice || (noticeFor -= dt) > 0) return;
    notice = "";
    dash.userData.redraw();
  }
  // The map keeps up with the cart.
  function refresh(dt) {
    undrawn += dt;
    if (dispatch.occupied && undrawn > REDRAW) dash.userData.redraw();
  }
  return {
    targets,
    // The cart, its stops and its call posts, shown or not at all.
    show(on) {
      root.visible = on;
    },
    call: () => call(carts.pickupFor(player, grants)),
    callAtGate: () => call({ stop: 0, floor: null }),
    // In from another campus: on to the floor chosen there, or out at the gate.
    boardArrival(floor) {
      const view = board();
      if (!floor || command("floor/" + floor)?.refused) {
        broughtHere = true;
        arrivalTime = 0;
      }
      return view;
    },
    regionalControl(control) {
      if (!control !== !regional) wide = false;
      // A trip that was given up leaves the visitor in the car.
      if (!control && regional) staying = dispatch.occupied;
      regional = control;
      building = null;
      pending = null;
      dash.userData.redraw();
    },
    goToGate() {
      if (dispatch.stop === 0 && dispatch.floor === null && dispatch.occupied)
        return true;
      return dispatch.select(0);
    },
    onGateBerth() {
      return (
        dispatch.stop === 0 &&
        dispatch.floor === null &&
        dispatch.control === "auto"
      );
    },
    moveRegional(next, dt) {
      const at = roadPose ?? dispatch.pose;
      const travelled = Math.hypot(next.x - at.x, next.z - at.z);
      roadPose = next;
      roadWheel += travelled;
      speed = travelled / dt;
      updatePose(next);
      refresh(dt);
      fade(dt);
      for (const { wheel } of wheels)
        wheel.rotation.x =
          -(dispatch.wheel + roadWheel) / SHUTTLE_SIZE.tireRadius;
      updateRider(
        Math.atan2(
          Math.sin(next.heading - at.heading),
          Math.cos(next.heading - at.heading),
        ),
      );
    },
    alight,
    command,
    brake() {
      if (dispatch.control === "manual") dispatch.pedal(0);
    },
    driveKey(code, down) {
      if (dispatch.control !== "manual") return false;
      const forward = ["ArrowUp", "KeyW"],
        reverse = ["ArrowDown", "KeyS"],
        left = ["ArrowLeft", "KeyA"],
        right = ["ArrowRight", "KeyD"];
      if (forward.includes(code) || reverse.includes(code))
        dispatch.pedal(down ? (forward.includes(code) ? 1 : -1) : 0);
      else if (left.includes(code) || right.includes(code))
        dispatch.steering(down ? (left.includes(code) ? 1 : -1) : 0);
      else if (code === "Space") dispatch.pedal(0);
      else if (/^Digit[1-9]$/.test(code)) {
        if (down && dispatch.setRange(Number(code.slice(5))))
          dash.userData.redraw();
      } else return false;
      return true;
    },
    // The touch pad drives by how far it is pushed, up to the full lock.
    drivePad({ pedal, steer, range }) {
      if (dispatch.control !== "manual") return;
      dispatch.pedal(pedal);
      dispatch.steering(steer);
      if (pedal && dispatch.setRange(range)) dash.userData.redraw();
    },
    get manual() {
      return dispatch.control === "manual";
    },
    get riding() {
      return dispatch.occupied;
    },
    get box() {
      return shuttleEnvelope(roadPose ?? dispatch.pose);
    },
    state() {
      const at = roadPose ?? dispatch.pose;
      return {
        x: at.x,
        y: at.y,
        z: at.z,
        heading: at.heading,
        stop: roadPose ? null : dispatch.stop,
        target: dispatch.target,
        floor: dispatch.floor,
        destination: dispatch.destination,
        phase: roadPose ? "regional-road" : dispatch.phase,
        control: dispatch.control,
        byHand: dispatch.byHand,
        goal: dispatch.goal?.stop ?? null,
        asking: asking?.slug ?? null,
        riding: dispatch.occupied,
        // What the screen holds as it stands, and where, in fractions of it.
        keys: laid.map((item) => item.key),
        cells: laid.map(({ cell }) => cell),
        route: dispatch.route,
        status: regional?.status() || dispatch.status,
        range: dispatch.range,
        gear: dispatch.gear,
        turn: dispatch.turn,
        paces: regional?.paces ?? null,
        pace: regional?.pace() ?? null,
        pickup,
        speed,
      };
    },
    step(dt) {
      const start = dispatch.pose,
        before = dispatch.stop;
      const obstacles = world.dynamicBoxes(start);
      if (!dispatch.occupied)
        obstacles.push(
          aabb(player.x, player.y + 0.88, player.z, 0.58, 1.76, 0.58),
        );
      dispatch.step(dt, obstacles);
      const pose = dispatch.pose;
      speed = Math.hypot(pose.x - start.x, pose.z - start.z) / dt;
      if (start !== pose) {
        updatePose();
        refresh(dt);
        steering.rotation.z = (pose.steering ?? 0) * 2.65;
        for (const { swivel, wheel, steers } of wheels) {
          wheel.rotation.x = -dispatch.wheel / SHUTTLE_SIZE.tireRadius;
          if (steers) swivel.rotation.y = pose.steering ?? 0;
        }
      }
      if (dispatch.occupied)
        updateRider(
          Math.atan2(
            Math.sin(pose.heading - start.heading),
            Math.cos(pose.heading - start.heading),
          ),
        );
      if (before === null && dispatch.stop !== null) {
        arrivalTime = 0;
        ring("door", pose);
      }
      if (
        !regional &&
        !asking &&
        !staying &&
        (dispatch.arrived || broughtHere) &&
        (arrivalTime += dt) > 1.15
      )
        alight();
      fade(dt);
      const current = [
        dispatch.stop,
        dispatch.target,
        dispatch.occupied,
        dispatch.control,
        dispatch.phase,
        dispatch.status,
        dispatch.goal?.stop,
        dispatch.goal?.floor,
        dispatch.gear,
        dispatch.turn,
        // A trip to another campus changes what it says while the cart
        // stands at the gate.
        regional?.status(),
      ].join("/");
      if (current !== lamp) {
        lamp = current;
        dash.userData.redraw();
        for (const post of posts) post.call.userData.redraw();
      }
      for (const { s, g } of posts)
        g.visible =
          Math.abs(s.x - player.x) < 48 && Math.abs(s.z - player.z) < 50;
    },
    dispose() {
      stopAsking();
      disposeGroup(root);
    },
  };
}
