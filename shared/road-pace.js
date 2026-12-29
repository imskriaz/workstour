// How fast the cart goes on the regional road at the visitor's chosen pace.
// 1 is the cart's rated road speed; 2 and 4 are time-lapse multiples; quick
// fits the open road of any route into a fixed time. A time-lapse pace
// speeds the whole film, rising and braking too, and every gate is still
// passed at gate speed.
import { regionalDesign } from "../core/park-region.js";
import { CART_DRIVE } from "./cart-driver.js";
import { SHUTTLE_BRAKE } from "./shuttle.js";

const PACE = regionalDesign.pace,
  RATED = CART_DRIVE.ranges.at(-1).speed;

export function roadPace(length, pace) {
  const top =
      pace === "quick"
        ? Math.max(RATED, length / PACE.quickSeconds)
        : RATED * (PACE.choices.includes(pace) ? pace : 1),
    rise = Math.max(regionalDesign.acceleration, top / PACE.rise),
    lapse = top / RATED;
  return {
    top,
    rise,
    brake: Math.max(SHUTTLE_BRAKE, rise),
    lapse,
    // The gates are passed slowly too, at the same time-lapse up to a limit.
    gate: regionalDesign.gateSpeed * Math.min(lapse, PACE.gateLapse),
  };
}

// The fastest the cart may go with `remaining` metres to the end and
// `travelled` from the start: gate speed within each gate's zone, slowing
// in time to reach it, and to a stop at the end.
export function roadLimit({ top, brake, gate }, travelled, remaining) {
  const zone = regionalDesign.gateApproach * 3;
  // Within a gate's zone the cart also stops at the end as the real one
  // brakes; out on the road it slows in time to enter the zone at gate speed.
  if (Math.min(remaining, travelled) < zone)
    return Math.min(gate, top, Math.sqrt(2 * SHUTTLE_BRAKE * remaining));
  return Math.min(
    top,
    Math.sqrt(gate * gate + 2 * brake * Math.max(0, remaining - zone)),
  );
}
