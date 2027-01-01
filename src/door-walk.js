// Takes a visitor to a floor's door the way a person goes: on foot along the
// ways of shared/traversal.js, out through the door of the floor they are on,
// and up in the lift, which is called, waited for and ridden. It ends in
// front of the door's card reader. The visitor can stop it at any moment by
// moving, by clicking somewhere else or with the guide's Stop button.
import { DOOR_WALK_OPEN } from "../core/door-crossing.js";

// Design values.
const WAY = Object.freeze({
  // How far beside the middle of a road to walk, in metres, widest first.
  beside: Object.freeze([5.6, 4.4]),
  // Runs outdoors on stretches longer than this, in metres; never indoors.
  run: 14,
  // Turns into the next stretch this far before the end of one, in metres.
  corner: 0.9,
  // Seconds between two presses of a lift button while nothing comes.
  press: 4,
  // Seconds after which a door or lift that does not answer ends the walk.
  patience: 75,
  // How close to stand in front of the reader, in metres.
  reach: 0.1,
});
const storeyOf = (key) => Number(key.split("/")[1]);
const isRoad = (node) => /^r\d/.test(node.key ?? "");
const isCar = (node) => node?.key?.endsWith("/car");

// Turns the points of a route into what to do: walk somewhere, leave the
// floor by its door, or take a lift. `stand` is the spot before the reader,
// and `free(point)` whether a person can stand at a point.
export function walkLegs(path, { stand, free = () => true }) {
  const points = path.slice(1),
    legs = [];
  // The route ends inside the floor; the visitor stops before its door.
  while (points.length && /\/(in|door)$/.test(points.at(-1).key)) points.pop();
  // The first point may lie behind the visitor: go to the second instead.
  while (
    points.length > 1 &&
    isRoad(points[0]) &&
    Math.hypot(points[1].x - path[0].x, points[1].z - path[0].z) <=
      Math.hypot(points[1].x - points[0].x, points[1].z - points[0].z)
  )
    points.shift();
  points.forEach((node, i) => {
    const before = points[i - 1] ?? path[0],
      after = points[i + 1];
    if (isCar(node) && isCar(before)) {
      legs.push({ kind: "ride", key: node.key, to: storeyOf(node.key) });
      return;
    }
    if (isCar(node))
      legs.push({ kind: "call", key: node.key, at: storeyOf(node.key) });
    else if (before.key?.endsWith("/in") && node.key.endsWith("/door"))
      legs.push({ kind: "leave", key: before.key });
    legs.push({
      kind: "walk",
      to: isRoad(node) ? besideRoad(node, before, after ?? stand, free) : node,
      outdoors: isRoad(node) || node.key === "gate",
    });
  });
  legs.push({ kind: "walk", to: stand, last: true });
  return legs;
}

// The edge of the road nearest to where the visitor goes next, not its middle,
// where the carts and trucks are.
function besideRoad(node, before, after, free) {
  const along = (axis) =>
      Math.abs(node[axis] - before[axis]) > 1 ||
      (isRoad(after) && Math.abs(after[axis] - node[axis]) > 1),
    side = (axis) => (after[axis] > node[axis] ? 1 : -1);
  for (const far of WAY.beside) {
    const at = {
      x: node.x + (along("z") ? side("x") * far : 0),
      y: node.y,
      z: node.z + (along("x") ? side("z") * far : 0),
    };
    if (free(at)) return at;
  }
  return node;
}

// `walking` is the visitor's own click-to-walk; `callLift`, `chooseFloor`
// and `openDoor` press the same buttons a visitor presses. `done(why)` is
// told how it ended: nothing when they arrived, "stopped" when the visitor
// did something else, or a sentence for them.
export function createDoorWalk({
  player,
  walking,
  doors,
  lifts,
  storeyHeight,
  callLift,
  chooseFloor,
  openDoor,
  face,
}) {
  let trip = null;
  function end(why) {
    const { done } = trip;
    trip = null;
    done(why);
  }
  const running = (leg) =>
    Boolean(leg.outdoors) &&
    Math.hypot(leg.to.x - player.x, leg.to.z - player.z) > WAY.run;
  function begin() {
    const leg = trip.legs[trip.index],
      mine = trip;
    trip.waited = 0;
    trip.pressed = -Infinity;
    if (leg.kind !== "walk") return;
    const arrive = () => {
      if (trip === mine && trip.legs[trip.index] === leg) advance();
    };
    leg.started = walking.go(
      leg.to,
      leg.last ? WAY.reach : 0.3,
      arrive,
      running(leg),
    );
  }
  function advance() {
    trip.index++;
    if (trip.index === trip.legs.length) return end();
    begin();
  }
  function stepWalk(leg, dt) {
    const next = trip.legs[trip.index + 1];
    // A click elsewhere has sent the visitor another way.
    if (leg.started && walking.goal && walking.goal !== leg.to)
      return end("stopped");
    // Round a corner without stopping at it.
    if (
      next?.kind === "walk" &&
      walking.active &&
      Math.abs(player.y - leg.to.y) < 0.4 &&
      Math.hypot(player.x - leg.to.x, player.z - leg.to.z) < WAY.corner
    )
      return advance();
    if (walking.active) return;
    if (leg.started) return end("stopped");
    // Somebody or something may stand in the way for a moment.
    if ((trip.waited += dt) > 2.5)
      return end("The way is blocked. Move a little and try again.");
    if (trip.waited - trip.pressed > 0.8) {
      const { waited } = trip;
      begin();
      trip.waited = trip.pressed = waited;
    }
  }
  function stepLift(leg) {
    const lift = lifts.get(Number(leg.key.split("/")[0])),
      level = leg.kind === "call" ? leg.at : leg.to,
      here = !lift.moving && Math.abs(lift.y - level * storeyHeight) < 0.01;
    if (here && lift.stops[level].open > 0.98) return advance();
    if (here && lift.opening) return;
    if (trip.waited - trip.pressed < WAY.press) return;
    trip.pressed = trip.waited;
    if (leg.kind === "call") callLift(lift.d, level);
    // The card is read once; the floor stays chosen while the lift moves.
    else if (!lift.moving && lift.dest !== level && !lift.queue.has(level))
      chooseFloor(lift.d, level);
  }
  function stepDoor(leg) {
    const [building, level] = leg.key.split("/").map(Number),
      door = [...doors.values()].find(
        ({ f }) => f.division === building && f.level === level,
      );
    if (!door) return advance();
    if (door.open >= DOOR_WALK_OPEN) return advance();
    if (!door.want && !door.pending) openDoor(door);
  }
  return {
    get active() {
      return trip !== null;
    },
    // True while standing for a lift or a door, when nothing else moves.
    get waiting() {
      return trip !== null && trip.legs[trip.index].kind !== "walk";
    },
    start(legs, done) {
      if (trip) end("stopped");
      walking.stop();
      trip = { legs, done, index: 0, waited: 0, pressed: -Infinity };
      begin();
    },
    stop() {
      if (!trip) return;
      walking.stop();
      end("stopped");
    },
    // Once a tick, before the visitor is moved.
    step(dt, moving = false) {
      if (!trip) return;
      const leg = trip.legs[trip.index];
      if (leg.kind === "walk") return stepWalk(leg, dt);
      // Walking off from a lift ends the trip as it ends any other walk.
      if (moving || walking.active) return end("stopped");
      if ((trip.waited += dt) > WAY.patience)
        return end(
          leg.kind === "leave"
            ? "The door did not open. Try again."
            : "The lift did not come. Try again.",
        );
      const ahead = trip.legs[trip.index + 1]?.to;
      if (ahead) face(ahead, dt);
      if (leg.kind === "leave") stepDoor(leg);
      else stepLift(leg);
    },
  };
}
