import { Scene, Raycaster, Vector3 } from "three";
import { campusWorld } from "../src/campus-world.js";
import { move } from "../src/motion.js";
import { FloorSector } from "../src/sector.js";
import { createFloorPeople } from "../src/floor-people.js";
import { disposeKit } from "../src/render-kit.js";
import { H } from "../shared/campus.js";
import { siteOf } from "../shared/site.js";
import { cartJourney } from "../shared/cart-journey.js";
import { cartBay } from "../shared/cart-bay.js";
import { shuttleEnvelope, shuttleOverlaps } from "../shared/shuttle.js";
import { aabb, blocked, inside } from "../shared/traversal.js";

const site = siteOf(),
  GATE = site.gate,
  { bridges, outdoorWalks, routeTo, surface } = site.walk,
  { pickupFor, stops: SHUTTLE_STOPS } = site.carts;

const tick = 1 / 60;
const forward = new Set(["ArrowUp"]),
  idle = new Set();

function check(condition, message) {
  if (!condition) throw Error(message);
}
export function freightRoutes(grants) {
  const scene = new Scene(),
    world = campusWorld(scene, site, grants, {}),
    cart = cartJourney(site, grants, world.freight.lifts),
    p = { ...GATE, seated: false, yaw: 0 };
  const deliveries = [],
    denied = [],
    remote = [],
    pickups = [],
    curbs = [],
    phases = new Set(),
    faults = [];
  const liftCycle = new Set();
  let elapsed = 0,
    returned = false;
  for (const post of SHUTTLE_STOPS)
    world.boxes.push(aabb(post.x, 1.1, post.z, 0.54, 2.25, 0.2));

  function drive(label) {
    for (let i = 0; cart.phase !== "parked" && i < 240 / tick; i++) {
      elapsed += tick;
      phases.add(cart.phase);
      const pose = cart.pose;
      p.seated = cart.occupied;
      if (p.seated)
        Object.assign(p, { x: pose.x, y: pose.y + 0.36, z: pose.z });
      world.update(tick, elapsed, p, shuttleEnvelope(pose));
      const boxes = world.dynamicBoxes(pose);
      if (!p.seated) boxes.push(aabb(p.x, p.y + 0.88, p.z, 0.58, 1.76, 0.58));
      cart.step(tick, boxes);
      check(
        !boxes.some((box) => box.footprint && shuttleOverlaps(cart.pose, box)),
        label + " cart and delivery truck overlapped",
      );
      if (cart.phase === "rideUp" || cart.phase === "rideDown") {
        const lift = [...world.freight.lifts.values()].find(
          (l) =>
            Math.abs(cart.pose.x - l.g.position.x) < 0.002 &&
            Math.abs(cart.pose.z - l.g.position.z) < 0.002,
        );
        check(lift, label + " cart missed the carriage center");
        if (lift.active?.open > 0.02 && lift.active.open < 0.98) {
          const door = lift.active;
          const gate = lift.gates[door.side];
          const section = gate.sections[0];
          check(
            door.group.position.y > door.y &&
              door.group.position.y < door.y + cartBay.shutterRise &&
              section.frame.parent === lift.cab &&
              section.frame.position.x !== section.closed &&
              section.frame.position.x !== section.pocket,
            label + " gate geometry did not move",
          );
          liftCycle.add(door.side + " animated");
        }
        if (lift.moving) {
          const envelope = shuttleEnvelope(cart.pose);
          check(
            !lift.active &&
              lift.gates.front.open === 0 &&
              lift.gates.rear.open === 0,
            label + " carriage moved before its gates closed",
          );
          check(
            lift.cab.parent === lift.g &&
              lift.cab.position.y === lift.y &&
              cart.pose.y === lift.y &&
              envelope.x0 > lift.g.position.x - cartBay.platformWidth / 2 &&
              envelope.x1 < lift.g.position.x + cartBay.platformWidth / 2 &&
              envelope.z0 > lift.g.position.z - cartBay.platformLength / 2 &&
              envelope.z1 < lift.g.position.z + cartBay.platformLength / 2,
            label + " cart did not travel on the rendered carriage",
          );
          liftCycle.add(
            cart.phase === "rideUp"
              ? "moving up enclosed"
              : "moving down enclosed",
          );
        }
      }
    }
    if (cart.phase !== "parked") {
      // Report what the cart is waiting on: anything inside its own 0.12 m
      // clearance, and the state of the goods lift nearest to it.
      const round = (n) => (typeof n === "number" ? +n.toFixed(3) : n);
      const blockers = world
        .dynamicBoxes(cart.pose)
        .filter((box) => shuttleOverlaps(cart.pose, box, 0.13))
        .map(({ claims, ...box }) =>
          Object.fromEntries(
            Object.entries(box).map(([k, v]) => [
              k,
              typeof v === "object" ? v : round(v),
            ]),
          ),
        );
      const lift = [...world.freight.lifts.values()].reduce((a, b) =>
        Math.hypot(a.g.position.x - cart.pose.x, a.g.position.z - cart.pose.z) <
        Math.hypot(b.g.position.x - cart.pose.x, b.g.position.z - cart.pose.z)
          ? a
          : b,
      );
      const state = {
        y: round(lift.y),
        dest: lift.dest,
        side: lift.side,
        openSide: lift.openSide,
        moving: lift.moving,
        delay: round(lift.delay),
        door: lift.active && {
          side: lift.active.side,
          level: lift.active.level,
          open: round(lift.active.open),
        },
      };
      throw Error(
        `${label} stopped in ${cart.phase} at ${JSON.stringify(cart.pose)} blocked by ${JSON.stringify(blockers)} lift ${JSON.stringify(state)}`,
      );
    }
  }
  function checkLanding(f, d) {
    const { x, y, z } = cart.pose;
    check(
      cart.floor === f.id &&
        Math.abs(y - f.level * H) < 0.002 &&
        Math.hypot(x - d.x - cartBay.x, z - d.z - cartBay.landingZ) < 0.05,
      f.code + " missed its sill",
    );
  }
  try {
    for (const f of site.floors) {
      const d = site.building(f.division);
      if (!grants.includes(f.id)) {
        check(
          !cart.call({ stop: d.id, floor: f.id }),
          "Accepted locked call at " + f.code,
        );
        check(
          cart.board() && !cart.select(f.id) && cart.exit(),
          "Accepted locked ride to " + f.code,
        );
        denied.push(f.code);
        continue;
      }
      check(
        cart.board() && cart.select(f.id),
        "Refused assigned ride to " + f.code,
      );
      drive(f.code);
      checkLanding(f, d);
      check(cart.exit(), "No exit at " + f.code);
      deliveries.push(f.code);
    }
    const first = site.floors.find((f) => grants.includes(f.id));
    const other = site.buildings.find((d) => d.id !== first.division);
    check(
      !cart.call({ stop: other.id, floor: first.id }),
      "Accepted a floor address in another division",
    );
    for (const f of site.floors.filter(
      (floor) => floor.level > 0 && grants.includes(floor.id),
    )) {
      const d = site.building(f.division);
      Object.assign(p, { x: d.x, y: f.level * H, z: d.z, seated: false });
      check(cart.callAt(p), "Refused upstairs call from " + f.code);
      drive(f.code + " pickup");
      checkLanding(f, d);
      pickups.push(f.code);
    }
    check(cart.board() && cart.select(0), "Gate return refused");
    drive("Gate return");
    check(
      cart.stop === 0 && cart.floor === null && cart.exit(),
      "Return to gate failed",
    );
    returned = true;
    for (const id of grants.filter((id) => !site.floor(id))) {
      check(
        !cart.call({ stop: first.division, floor: id }),
        "Accepted remote floor pickup for " + id,
      );
      check(
        cart.board() && !cart.select(id) && cart.exit(),
        "Accepted remote floor ride to " + id,
      );
      remote.push(id);
    }
    for (const post of SHUTTLE_STOPS.slice(1).concat(SHUTTLE_STOPS[0])) {
      Object.assign(p, { x: post.curbX, y: 0, z: post.curbZ, seated: false });
      const goal = pickupFor(p, grants);
      check(
        goal.stop === post.id && goal.floor === null,
        post.code + " curb caller was assigned elsewhere",
      );
      check(cart.callAt(p), "Refused curb call from " + post.code);
      drive(post.code + " curb");
      const { x, y, z } = cart.pose;
      check(
        cart.stop === post.id &&
          cart.floor === null &&
          y === 0 &&
          Math.hypot(x - post.bayX, z - post.bayZ) < 0.05,
        post.code + " missed its curb",
      );
      curbs.push(post.code);
    }
  } catch (error) {
    faults.push(error.message);
  } finally {
    world.dispose();
    disposeKit();
  }
  return {
    deliveries,
    denied,
    remote,
    pickups,
    curbs,
    returned,
    phases: [...phases],
    liftCycle: [...liftCycle],
    faults,
  };
}

export async function run(grants) {
  const scene = new Scene(),
    p = { ...GATE, yaw: 0, pitch: 0, vx: 0, vz: 0 };
  const floors = [],
    traversals = [],
    faults = [],
    staffed = [];
  const ray = new Raycaster();
  let elapsed = 0,
    used = null;
  const floorResponse = (id) => fetch(`/api/floors/${id}`);
  const sector = new FloorSector(
    scene,
    grants,
    { ping() {} },
    async (id) => {
      const response = await floorResponse(id);
      check(response.ok, `F${id} content returned HTTP ${response.status}`);
      return response.json();
    },
    createFloorPeople,
  );
  // The isolated page binds production door meshes to the same sector authorization and door animation.
  const world = campusWorld(scene, site, grants, {
    async door(r) {
      used = r.f.id;
      if (p.z >= r.d.z + 13 && !(await sector.load(r.f))) return;
      r.want = true;
      r.hold = elapsed + 3;
    },
  });
  function seed(x, y, z) {
    Object.assign(p, { x, y, z, vx: 0, vz: 0 });
    world.locality(p);
  }
  function step(keys = idle) {
    elapsed += tick;
    world.update(tick, elapsed, p);
    const boxes = world.dynamicBoxes(p);
    if (sector.active) boxes.push(...sector.active.inner.worldBoxes);
    move(p, keys, tick, world, boxes);
  }
  function wait(seconds) {
    for (let i = 0; i < seconds / tick; i++) step();
  }
  function walk(x, z, distance = 0.075) {
    const maxTicks = Math.ceil(
      (Math.hypot(p.x - x, p.z - z) / 1.55 + 2) / tick,
    );
    for (let i = 0; i < maxTicks; i++) {
      const dx = x - p.x,
        dz = z - p.z;
      if (Math.hypot(dx, dz) <= distance) {
        wait(0.23);
        return true;
      }
      p.yaw = Math.atan2(-dx, -dz);
      step(forward);
    }
    return false;
  }
  function reach(x, z, location) {
    check(
      walk(x, z),
      `${location} at (${x}, ${z}) blocked near (${p.x.toFixed(2)}, ${p.y.toFixed(2)}, ${p.z.toFixed(2)})`,
    );
  }
  async function useDoor(r, inside) {
    scene.updateMatrixWorld(true);
    const surface = inside ? r.back : r.door;
    const eye = new Vector3(p.x, p.y + 1.61, p.z);
    const target = surface.getWorldPosition(new Vector3());
    ray.set(eye, target.sub(eye).normalize());
    ray.far = 4.25;
    const hit = ray
      .intersectObjects(world.targets, false)
      .find(({ object }) => {
        for (let node = object; node; node = node.parent)
          if (!node.visible) return false;
        return true;
      });
    check(hit?.object === surface, `${r.f.code} door is obscured`);
    used = null;
    await hit.object.userData.use();
    check(used === r.f.id, `${r.f.code} door resolved another control`);
  }
  async function doorway(f, d) {
    const r = world.doors.get(f.id);
    const z = d.z + 13;
    const granted = grants.includes(f.id);
    const route = routeTo(GATE, f.id, grants);
    check(Boolean(route.length) === granted, `${f.code} atlas grant mismatch`);
    if (granted) {
      const end = route.at(-1);
      check(
        end.x === d.x && end.y === r.y && end.z === d.z + 10,
        `${f.code} atlas route points elsewhere`,
      );
    } else {
      const response = await floorResponse(f.id);
      check(
        response.status === 403,
        `${f.code} restricted HTTP response is ${response.status}`,
      );
    }
    reach(d.x, z + 2.1, f.code + " landing");
    check(!walk(d.x, z - 0.45), `${f.code} closed door is passable`);
    check(
      p.z > z && blocked({ ...p, z }, world.dynamicBoxes(p)),
      `${f.code} door collision missing`,
    );
    await useDoor(r, false);
    wait(0.45);
    if (!granted) {
      check(
        r.open === 0 && sector.active === null,
        `${f.code} denied sector became active`,
      );
      check(!walk(d.x, z - 0.45), `${f.code} denied door can be crossed`);
      reach(d.x, z + 3, f.code + " restricted landing return");
      return "denied";
    }
    check(
      r.open > 0.95 && sector.active?.f.id === f.id,
      `${f.code} assigned door remained closed`,
    );
    reach(d.x, z - 1.25, f.code + " crossing into sector");
    check(p.z < z, `${f.code} did not physically enter`);
    // The closed exit reader must also open toward the landing.
    reach(d.x, z - 2.0, f.code + " exit approach");
    reach(d.x, z - 2.6, f.code + " automatic close distance");
    reach(d.x, z - 3.45, f.code + " sector interior");
    const { inner, people } = sector.active;
    inner.group.visible = true;
    const crew = inner.group.getObjectByName("Floor crew").children;
    check(crew.length > 0, f.code + " has no floor crew");
    for (let sample = 0; sample < 120; sample++) {
      people.step(0.14, elapsed + sample * 0.14);
      for (const worker of crew) {
        const { x, z } = worker.position;
        check(
          Math.abs(x) > 2.3 &&
            !inner.boxes.some(
              (b) =>
                !(worker.userData.seated && b.staffSeat) &&
                inside(x, z, b, worker.userData.seated ? 0.12 : 0.28),
            ),
          f.code + " crew path intersects equipment or the central aisle",
        );
      }
    }
    staffed.push({
      floor: f.code,
      workers: crew.length,
      assignments: crew.map((g) => g.userData.contact?.name),
    });
    wait(3.45);
    check(r.open === 0, `${f.code} did not auto-close`);
    reach(d.x, z - 1.72, f.code + " exit reader approach");
    await useDoor(r, true);
    wait(0.45);
    reach(d.x, z + 3, f.code + " crossing onto landing");
    reach(d.x, z + 3.62, f.code + " return corridor");
    wait(3.45);
    check(r.open === 0, `${f.code} did not close after exit`);
    sector.drop();
    return "entered and exited";
  }
  try {
    const roads = [];
    // Scan the full swept pedestrian capsule at kerb crossings, underpasses,
    // the pedestrian gate and all twelve building approaches in the actual campus.
    for (const [from, to] of outdoorWalks) {
      const length = Math.hypot(to.x - from.x, to.z - from.z);
      const steps = Math.ceil(length / 0.12);
      for (let n = 0; n <= steps; n++) {
        const t = n / steps;
        const at = {
          x: from.x + (to.x - from.x) * t,
          z: from.z + (to.z - from.z) * t,
          y: 0,
        };
        if (
          surface(at.x, at.z, 0, world.lifts) !== 0 ||
          blocked(at, world.boxes)
        ) {
          faults.push(
            `Outdoor route ${from.key} → ${to.key} obstructed at ${at.x.toFixed(2)},${at.z.toFixed(2)}`,
          );
          break;
        }
        if (n === steps) roads.push([from.key, to.key]);
      }
    }
    for (const d of site.buildings) {
      seed(d.x, 0, d.z + 15.95);
      for (const f of site.floors.filter((floor) => floor.division === d.id)) {
        const y = f.level * H;
        if (f.level) {
          try {
            reach(d.x - 19.3, d.z + 16, f.code + " west gallery");
            reach(d.x - 19.3, d.z + 21.4, f.code + " stair foot");
            reach(d.x - 4.6, d.z + 21.4, f.code + " stair head");
            check(
              Math.abs(p.y - y) < 0.07,
              `${f.code} stairs did not attain landing height`,
            );
            reach(d.x - 4.6, d.z + 16, f.code + " east gallery");
            reach(d.x, d.z + 16, f.code + " front gallery");
            traversals.push(f.code);
          } catch (error) {
            faults.push(error.message);
            seed(d.x, y, d.z + 16);
          }
        }
        try {
          floors.push({ floor: f.code, result: await doorway(f, d) });
        } catch (error) {
          faults.push(error.message);
          sector.drop();
          seed(d.x, y, d.z + 16);
        }
      }
      await new Promise((resolve) => setTimeout(resolve, 0));
    }
    const crossedBridges = [];
    for (const bridge of bridges) {
      try {
        const from = site.building(bridge.a),
          to = site.building(bridge.b);
        seed(from.x, bridge.y, bridge.z);
        reach(to.x, bridge.z, `${from.code} to ${to.code} bridge`);
        check(
          Math.abs(p.y - bridge.y) < 0.07,
          `${from.code} bridge changed elevation`,
        );
        crossedBridges.push(`${from.code} to ${to.code}`);
      } catch (error) {
        faults.push(error.message);
      }
    }
    return {
      floors,
      traversals,
      roads,
      bridges: crossedBridges,
      staffed,
      faults,
    };
  } finally {
    sector.dispose();
    world.dispose();
    disposeKit();
  }
}
