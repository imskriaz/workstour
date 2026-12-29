// Tells the server what this visitor does in the park, for their profile and
// for the administrator's audit (shared/activity.js). It listens to what the
// engine announces and sends a few entries at a time; nothing waits for it,
// and a visit goes on if the log cannot be reached.
import { ACTIVITY_LIMITS } from "../shared/activity.js";

// Design values: how often entries are sent, and how long the same control
// on the same floor counts as one use.
const SEND_MS = 8000,
  REPEAT_MS = 60000,
  // The most entries that wait while the server cannot be reached.
  MOST = 10 * ACTIVITY_LIMITS.batch;

// `on(event, listener)` hears the park; `send(events)` asks the server.
export function createVisitLog({ on, campus, send, now = Date.now }) {
  const waiting = [],
    used = new Map();
  let floor = null,
    since = 0;
  const note = (kind, more = {}) => {
    waiting.push({ kind, ...more });
    if (waiting.length > MOST) waiting.shift();
  };
  function leaveFloor() {
    if (floor === null) return;
    note("floor-left", { floor, seconds: (now() - since) / 1000 });
    floor = null;
  }
  // What could not be sent waits for the next time, up to the same limit.
  async function flush() {
    while (waiting.length) {
      const batch = waiting.splice(0, ACTIVITY_LIMITS.batch);
      try {
        await send(batch);
      } catch {
        waiting.unshift(...batch);
        waiting.splice(0, waiting.length - MOST);
        return;
      }
    }
  }
  note("campus", { campus });
  const off = [
    on("floor:entered", (event) => {
      leaveFloor();
      floor = event.floor;
      since = now();
      note("floor", { floor });
    }),
    on("floor:left", leaveFloor),
    on("crew:addressed", ({ contact }) =>
      note("crew", {
        campus,
        floor: contact?.floor ?? floor,
        detail: [contact?.name, contact?.floor ? "" : contact?.site]
          .filter(Boolean)
          .join(", "),
      }),
    ),
    on("control:used", (event) => {
      const at = event.floor ?? "grounds";
      if (now() - (used.get(at) ?? -Infinity) < REPEAT_MS) return;
      used.set(at, now());
      // Doors and lifts outside a floor are not machines.
      if (event.floor) note("machine", { floor: event.floor });
    }),
    on("cart:boarded", () => note("cart", { campus })),
    on("kit:issued", () => note("kit", { campus })),
  ];
  const timer = setInterval(flush, SEND_MS);
  return {
    flush,
    // The floor the visitor is on and how long they have been there, or null.
    here: () =>
      floor === null
        ? null
        : { floor, seconds: Math.round((now() - since) / 1000) },
    // Leaving the park: the floor the visitor is on is left, and what is
    // waiting goes now. `last` takes the entries when the page is closing.
    end(last) {
      clearInterval(timer);
      for (const stop of off) stop?.();
      leaveFloor();
      if (!last) return flush();
      while (waiting.length) last(waiting.splice(0, ACTIVITY_LIMITS.batch));
    },
  };
}
