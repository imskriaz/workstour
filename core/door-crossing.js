// The same motion clearance is used for collision, routing and crossing.
export const DOOR_WALK_OPEN = 0.94;
export const DOOR_HOLD_REACH = 3.3;

const plane = ({ block }) => (block.z0 + block.z1) / 2;
const inside = (door, p) => p.z < plane(door);
const atStorey = (door, p) => Math.abs(p.y - door.y) < 0.5;

function direction(door, from, to) {
  const { block, open } = door;
  // Movement resolves X before Z, so to.x is the X at the crossing.
  if (
    open < DOOR_WALK_OPEN ||
    !atStorey(door, from) ||
    !atStorey(door, to) ||
    to.x < block.x0 ||
    to.x > block.x1 ||
    inside(door, from) === inside(door, to)
  )
    return null;
  return inside(door, to) ? "in" : "out";
}

// A read authorizes one approach to one opening. Only physical movement
// changes the visit, so a scan or a location update cannot write an entry.
export function createDoorCrossing(emit) {
  let attempt = null,
    visit = null;

  const reading = (check) => attempt?.phase === "reading" && attempt === check;

  function interrupt() {
    attempt = null;
    const door = visit;
    visit = null;
    if (door) emit("door:interrupted", { floor: door.f.id });
  }

  function observe(p, onFoot) {
    if (!onFoot || (visit && (!inside(visit, p) || !atStorey(visit, p)))) {
      interrupt();
      return;
    }
    if (!attempt) return;
    const { door, stand, reach, phase } = attempt;
    const nearby =
      phase === "reading"
        ? Math.hypot(p.x - stand.x, p.z - stand.z) < reach
        : Math.hypot(p.x - door.d.x, p.z - plane(door)) <= DOOR_HOLD_REACH;
    if (
      !atStorey(door, p) ||
      inside(door, p) ||
      !nearby ||
      (phase === "opening" && !door.want)
    )
      attempt = null;
  }

  return {
    get tracking() {
      return Boolean(attempt || visit);
    },
    begin(door, stand, reach) {
      attempt = { door, stand, reach, phase: "reading" };
      return attempt;
    },
    reading,
    read(check, granted, presentation = null) {
      if (!reading(check)) return false;
      if (!granted) {
        attempt = null;
        return false;
      }
      check.phase = "loading";
      if (presentation?.floor === check.door.f.id)
        check.presentation = presentation;
      return true;
    },
    opened(check) {
      if (check && attempt === check && check.phase === "loading")
        check.phase = "opening";
    },
    cancel(door) {
      if (attempt?.door === door) attempt = null;
    },
    interrupt,
    observe,
    walk(from, to, activeFloor) {
      if (visit && direction(visit, from, to) === "out") {
        const { id } = visit.f;
        visit = null;
        emit("door:crossed", { floor: id, direction: "out" });
      } else if (
        !visit &&
        attempt?.phase === "opening" &&
        attempt.door.f.id === activeFloor &&
        direction(attempt.door, from, to) === "in"
      ) {
        const { door, presentation } = attempt;
        visit = door;
        attempt = null;
        emit("door:crossed", {
          floor: door.f.id,
          direction: "in",
          ...(presentation && { presentation }),
        });
      }
      observe(to, true);
    },
  };
}
