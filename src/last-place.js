// Log in where you left off (request 219). At log-in the park asks where the
// visitor last stood and builds that campus; while they walk it sends their
// place now and then, and once more as they leave. The address never chooses
// a campus: the park is one canvas.
import { PUBLIC_CAMPUSES } from "../shared/campus.js";
import { PLACE, cleanPlace, movedFrom } from "../shared/place.js";

// The saved place as a campus slug and a start position, or null. A place
// that cannot be read, or is slow to come, leaves the visit to start at the
// visitor centre (`home`). So does a place on another campus when the
// visitor can no longer travel between campuses, for which the park must
// offer regional travel and their pass the atlas and the cart: they would be
// stranded there.
export async function savedPlace(api, session, { home, regionalTravel }) {
  const travels =
    regionalTravel &&
    ["atlas", "cart"].every(
      (addon) => !session?.addons || session.addons.includes(addon),
    );
  try {
    const { place } = await api(
      "place",
      undefined,
      AbortSignal.timeout(PLACE.readMs),
    );
    const clean = cleanPlace(place, PUBLIC_CAMPUSES);
    if (!clean) return null;
    const campus = PUBLIC_CAMPUSES.find((c) => c.id === clean.campus);
    if (campus.slug !== home && !travels) return null;
    return {
      slug: campus.slug,
      entry: { x: clean.x, z: clean.z, yaw: clean.yaw, resumed: true },
    };
  } catch {
    return null;
  }
}

// Where the visitor stands now, if it is a place the park keeps: on foot,
// on the ground, outside every floor, not in a car or on the road.
function placeOf(state, campus) {
  // The park has gone: nothing to keep.
  if (!state) return null;
  const { player, floor, onFoot } = state;
  if (floor || !onFoot || player.y > 0.5) return null;
  return cleanPlace(
    { campus, x: player.x, z: player.z, yaw: player.yaw },
    PUBLIC_CAMPUSES,
  );
}

// `state()` is the park's state, `campus` the campus id and `api` the
// park's request function.
export function keepPlace({ state, campus, api }) {
  const send = (place) =>
      api("place", place, AbortSignal.timeout(PLACE.readMs)),
    // As the page goes, an ordinary request would be cut off.
    beacon = (place) =>
      navigator.sendBeacon(
        "/api/place",
        new Blob([JSON.stringify(place)], { type: "application/json" }),
      );
  let last = null;
  const note = (force = false) => {
    const now = placeOf(state(), campus);
    if (!now || (!force && !movedFrom(last, now))) return null;
    last = now;
    return now;
  };
  const timer = setInterval(() => {
    const place = note();
    if (place) send(place).catch(() => (last = null));
  }, PLACE.saveMs);
  return {
    // As the visit ends: the place is sent whether or not it moved.
    async end() {
      clearInterval(timer);
      const place = note(true);
      if (place) await send(place).catch(() => {});
    },
    // As the page goes, when an ordinary request would be cut off.
    leave() {
      clearInterval(timer);
      const place = note(true);
      if (place) beacon(place);
    },
    stop: () => clearInterval(timer),
  };
}
