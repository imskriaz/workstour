import { node } from "./map-controls.js";
import { FLOORS } from "../shared/campus.js";
import { TOUCH_TAP_TRAVEL } from "./pad-gesture.js";

function goButton(label, activate) {
  const button = node("button", label);
  button.type = "button";
  let press,
    dragged = false;
  const track = (event) => {
    if (press?.id === event.pointerId) {
      const distance = Math.hypot(
        event.clientX - press.x,
        event.clientY - press.y,
      );
      if (distance >= press.limit) dragged = true;
    }
  };
  button.onpointerdown = (event) => {
    if (!event.isPrimary || event.button !== 0 || button.disabled) return;
    dragged = false;
    press = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      limit: event.pointerType === "touch" ? TOUCH_TAP_TRAVEL : 4,
    };
    button.setPointerCapture(press.id);
  };
  button.onpointermove = track;
  button.onpointerup = (event) => {
    if (press?.id !== event.pointerId) return;
    track(event);
    if (
      !button.contains(
        button.ownerDocument.elementFromPoint(event.clientX, event.clientY),
      )
    )
      dragged = true;
    press = null;
  };
  const cancel = (event) => {
    if (press?.id !== event.pointerId) return;
    press = null;
    dragged = true;
  };
  button.onpointercancel = cancel;
  button.onlostpointercapture = cancel;
  button.onclick = (event) => {
    if (event.detail === 0 || !dragged) activate();
  };
  return button;
}

function lowestOpen({ first, last }, canViewFloor) {
  const floors = FLOORS.slice(first - 1, last);
  return floors.find(({ id }) => canViewFloor(id)) ?? floors[0];
}

export function mapVisit(
  actions,
  {
    site,
    selection,
    canViewFloor,
    doorTravel,
    goToDoor,
    riding,
    rideTo,
    travelCampus,
    cancelCampusTravel,
  },
) {
  let journey,
    travelEnabled,
    request,
    error = "",
    actionKey = "",
    destinationKey = "";
  function reset() {
    request?.abort();
    request = undefined;
    error = "";
    actionKey = destinationKey = "";
  }
  function show() {
    const { campus, building, floor, inside } = selection();
    const next =
      inside && campus ? [campus.slug, building?.id, floor?.id].join("|") : "";
    if (next !== destinationKey) {
      reset();
      destinationKey = next;
    }
    const inCar = riding(),
      // A building by itself means its lowest floor on this pass.
      target = floor ?? (building && lowestOpen(building, canViewFloor)),
      onRoad = journey?.phase === "road" || journey?.phase === "arrival",
      local = Boolean(
        next &&
          site.slug === campus.slug &&
          target &&
          (inCar ? !onRoad : doorTravel()),
      ),
      remote = Boolean(next && site.slug !== campus.slug && travelEnabled),
      sameTrip = remote && journey?.destination === campus.slug,
      // The car takes a visitor to the door of a building that no floor of
      // the pass opens, as its own map does.
      toDoor = local && inCar && !floor,
      available = !target || toDoor || canViewFloor(target.id),
      resume = sameTrip && (journey.retry || journey.paused),
      // Out on the road the car finishes one trip before it takes another.
      busy = Boolean(journey && !resume && (sameTrip || onRoad)),
      status =
        error ||
        (inCar &&
          !remote &&
          !target &&
          !onRoad &&
          "In the car: select a place on the map to go there.") ||
        (remote &&
          journey &&
          !sameTrip &&
          onRoad &&
          "The car is on the road. Choose the next campus when it arrives.") ||
        (remote && sameTrip && journey.status) ||
        (!available && "This floor is not on your pass.") ||
        (toDoor &&
          !canViewFloor(target.id) &&
          "No floor here is on your pass. The car goes to the door.") ||
        (remote && target && "The car takes you to this campus gate.") ||
        "";
    const key = [
      next,
      local,
      remote,
      inCar,
      available,
      journey?.destination,
      journey?.phase,
      journey?.paused,
      journey?.retry,
      Boolean(request),
      error,
    ].join("|");
    if (key === actionKey) {
      const live = actions.querySelector('[role="status"]');
      if (live && live.textContent !== status) live.textContent = status;
      return;
    }
    actionKey = key;
    actions.replaceChildren();
    if (!local && !remote) {
      if (status) {
        const message = node("p", status);
        message.setAttribute("role", "status");
        actions.append(message);
      }
      return;
    }
    const label = request
      ? "Checking pass…"
      : sameTrip && journey.retry
        ? "Retry arrival"
        : sameTrip && journey.paused
          ? "Resume journey"
          : sameTrip
            ? "Car requested"
            : target
              ? "Go there"
              : inCar
                ? "Go there"
                : "Call car";
    const button = goButton(label, async () => {
      if (button.disabled || request) return;
      const asked = new AbortController();
      error = "";
      request = asked;
      show();
      try {
        const result = local
          ? await (inCar
              ? rideTo(building.id, floor?.id)
              : goToDoor(target.id, asked.signal))
          : await travelCampus(
              campus.slug,
              resume ? undefined : target?.code,
              asked.signal,
            );
        if (!asked.signal.aborted) error = result ?? "";
      } catch {
        if (!asked.signal.aborted)
          error = local
            ? "Could not reach this door. Try again."
            : "The car could not be called. Try again.";
      } finally {
        if (!asked.signal.aborted) {
          request = undefined;
          show();
          if (error)
            actions.querySelector("button")?.focus({ preventScroll: true });
        }
      }
    });
    // The panel's head has room for two words; a screen reader hears them all.
    if (label === "Call car")
      button.setAttribute("aria-label", "Call car to this campus");
    // On a narrow phone such a button goes under the name, not beside it.
    if (label.length > 10) button.dataset.long = "";
    button.disabled = Boolean(request || (!available && !resume) || busy);
    if (local) button.id = "go-to-door";
    else button.dataset.mapVisit = "";
    actions.append(button);
    if (
      remote &&
      sameTrip &&
      cancelCampusTravel &&
      !journey.paused &&
      !journey.retry
    ) {
      const cancel = node(
        "button",
        journey.phase === "road" ? "Pause journey" : "Cancel request",
      );
      cancel.type = "button";
      cancel.onclick = cancelCampusTravel;
      actions.append(cancel);
    }
    const message = node("p", status);
    if (local) message.id = "door-travel-status";
    message.setAttribute("role", "status");
    actions.append(message);
  }
  return {
    reset,
    show,
    // A place selected from inside the car: it goes there at once, by the
    // same button a visitor could press.
    ride() {
      if (riding()) actions.querySelector("button")?.click();
    },
    travelState(state, allowed) {
      journey = state;
      travelEnabled = Boolean(allowed);
      if (selection().inside && selection().campus) show();
    },
  };
}
