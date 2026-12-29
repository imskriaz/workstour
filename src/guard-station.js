import { Vector3 } from "three";
import { aabb, boxesMeet } from "../core/boxes.js";
import { clamp } from "../core/math.js";
import { guardPenDuty } from "./guard-pen-duty.js";

// Where a floor's security guard stands, in the building's own metres from
// the door's centre line: on the gallery outside the door, on the side away
// from the card reader, and the step he takes into the doorway to turn a
// visitor away. Design values: no measured floor entrance was available.
export const DOOR_GUARD = Object.freeze({
  post: { x: -2.55, z: 13.75 },
  block: { x: -0.95, z: 13.75 },
  // How near, in metres, the visitor comes before the guard is at his post,
  // and how far apart two storeys must be to count as another gallery.
  reach: 18,
  storey: 2.2,
  // How long he stands in the doorway after a refused pass, and his pace.
  hold: 4.2,
  pace: 1.1,
  body: { width: 0.52, height: 1.8, depth: 0.4 },
  // View the book from the staff side of the desk. These are design values.
  review: {
    clearance: 0.38,
    duration: 3.2,
    blend: 0.55,
    pageInset: 0.025,
    seat: { clearance: 0.35, blend: 0.65, pageInset: 0.04, settle: 0.25 },
  },
});
export const TIME_EPSILON = 1e-9;

export function sweep(from, to = from) {
  const { width, height, depth } = DOOR_GUARD.body;
  return aabb(
    (from.x + to.x) / 2,
    from.y + height / 2,
    (from.z + to.z) / 2,
    width + Math.abs(to.x - from.x),
    height,
    depth + Math.abs(to.z - from.z),
  );
}

export function registerStation({ f, d, y, pen }, post) {
  const fixtures = f.doorPost?.fixtures,
    desk = fixtures?.find(({ form }) => form === "desk"),
    book = fixtures?.find(({ form }) => form === "register"),
    seat = fixtures?.find(({ reviewSeat }) => reviewSeat);
  if (!desk || !book) throw Error(f.code + " has no desk and register");
  const { review } = DOOR_GUARD,
    front = d.z + desk.z - desk.size[2] / 2,
    standingZ = front - review.clearance,
    pose = seat ? review.seat : review;
  const stance = {
    x: d.x + book.x,
    y,
    z: front - pose.clearance,
  };
  // The model faces local -z. A half turn places its right hand on the
  // negative-x leaf of the book, toward the desk's near edge.
  const handY = book.y + book.size[1] + (seat ? 0 : 0.02),
    handZ = stance.z - d.z - book.z + book.size[2] / 2 - pose.pageInset,
    handX = book.size[0] * 0.3,
    targets = {
      left: new Vector3(-handX, handY, handZ),
      right: new Vector3(handX, handY, handZ),
      reviewWeight: 0,
      ...(seat && {
        seatWeight: 0,
        seatOffset: stance.z - d.z - seat.z,
        seatHeight: seat.y + (seat.seatHeight ?? seat.size[1]),
      }),
    };
  return {
    stance,
    standingZ,
    // Walk laterally once clear of the seat, and retrace the same lane.
    side: seat ? { ...post, z: stance.z } : null,
    targets,
    pen: seat && pen ? guardPenDuty(targets, pen, review.blend) : null,
  };
}

export function clearRoute(boxes, points) {
  return points.slice(1).every((end, i) => {
    const path = sweep(points[i], end);
    return !boxes.some((box) => boxesMeet(path, box));
  });
}

export function withdraw(station, dt) {
  const { targets, pen } = station ?? {};
  if (targets?.seatWeight == null) return true;
  if (pen && !pen.withdraw(dt)) return false;
  const { review } = DOOR_GUARD;
  if (targets.reviewWeight > 0)
    targets.reviewWeight = Math.max(
      0,
      targets.reviewWeight - dt / review.blend,
    );
  else
    targets.seatWeight = Math.max(
      0,
      targets.seatWeight - dt / review.seat.blend,
    );
  return targets.seatWeight <= TIME_EPSILON;
}

// After an interruption, regain the previous reach before resuming the clock.
export function advanceReview(station, row, reviewTime, dt) {
  const { targets, pen } = station;
  const { duration, blend, seat } = DOOR_GUARD.review;
  if (targets.seatWeight != null && targets.seatWeight < 1 - TIME_EPSILON) {
    targets.seatWeight = Math.min(1, targets.seatWeight + dt / seat.blend);
  } else {
    if (targets.seatWeight != null) targets.seatWeight = 1;
    if (pen) return pen.advance(row, dt) ? duration : reviewTime;
    const weightAt = (time) =>
      clamp(Math.min(time, duration - time) / blend, 0, 1);
    if (targets.reviewWeight >= weightAt(reviewTime) - TIME_EPSILON)
      reviewTime = Math.min(duration, reviewTime + dt);
    const desired = weightAt(reviewTime);
    targets.reviewWeight = Math.min(desired, targets.reviewWeight + dt / blend);
  }
  return reviewTime;
}
