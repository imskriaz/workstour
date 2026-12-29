export const ROOM_DOOR_NAME = "Sliding room door with staff card reader";

// Room-level access decisions are separate from the floor pass. A visitor may
// hold a floor grant and still need an authorised staff card at a restricted
// room boundary.
export const ROOM_ACCESS = Object.freeze({
  STAFF_CARD: "staff-card",
});

export function roomAccessDecision(requirement, { staffCard = false } = {}) {
  if (requirement == null)
    return Object.freeze({ granted: true, reason: "open" });
  if (requirement === ROOM_ACCESS.STAFF_CARD)
    return Object.freeze({
      granted: staffCard === true,
      reason:
        staffCard === true ? "staff-card-accepted" : "staff-card-required",
    });
  throw new Error(`Unknown room access requirement: ${requirement}`);
}
