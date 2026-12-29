// The car's controls beside the park: taking and giving back the wheel,
// stopping and stepping out, the trip's pace, and the pedals and steering
// while a visitor drives with the mouse. The car's own screen is only a map,
// and a press on it brings it close.
import { CART_DRIVE } from "../shared/cart-driver.js";
import { node } from "./map-controls.js";

// What a button shows, and what completes it for a screen reader and its tip.
const QUICK = "quick";
const paceName = (pace) => (pace === 1 ? "Real speed" : `${pace}× speed`);
const LEAVING = {
  exit: ["Exit", "Exit cart"],
  entering: ["Arriving…", "Arriving…"],
  retry: ["Retry", "Retry entry"],
  pause: ["Pause", "Pause trip"],
  resume: ["Resume", "Resume trip"],
};
const icon = (path) =>
  `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`;
// The wheel and the pedals, laid out as they are used: what turns at the
// sides, forward above, brake in the middle and reverse below it.
const DRIVING = [
  ["steer/left", "Left", icon("M9 4 4.5 8.5 9 13M5 8.5h8a6 6 0 0 1 6 6V20")],
  ["pedal/forward", "Forward", icon("M12 20V5M5.5 11.5 12 5l6.5 6.5")],
  [
    "steer/right",
    "Right",
    icon("m15 4 4.5 4.5L15 13m4-4.5h-8a6 6 0 0 0-6 6V20"),
  ],
  ["steer/straight", "Straight", icon("M12 4v16M8 4v16m8-16v16")],
  ["pedal/brake", "Brake", icon("M7 7h10v10H7z")],
  ["pedal/reverse", "Reverse", icon("M12 4v15M5.5 12.5 12 19l6.5-6.5")],
];

export function createRideBar({ control, exit }) {
  const find = (id) => document.getElementById(id),
    actions = find("ride-actions"),
    drive = find("drive-cart"),
    leave = find("exit-cart"),
    pad = find("cart-drive"),
    paces = find("trip-pace");
  const buttons = new Map();
  // One button for one thing the car can be told: `face` is what it shows,
  // `caption` its name.
  function add(host, key, caption, face) {
    const button = node("button");
    button.type = "button";
    button.innerHTML = face;
    button.title = caption;
    button.setAttribute("aria-label", caption);
    button.dataset.cart = key;
    button.onclick = () => control(key);
    buttons.set(key, button);
    host.append(button);
  }
  const ranges = node("div");
  ranges.className = "cart-ranges";
  ranges.setAttribute("role", "group");
  ranges.setAttribute("aria-label", "Top speed");
  CART_DRIVE.ranges.forEach((range, i) =>
    add(
      ranges,
      "range/" + (i + 1),
      `${range.label}, ${Math.round(range.speed * 3.6)} km/h`,
      String(Math.round(range.speed * 3.6)),
    ),
  );
  pad.append(ranges);
  for (const [key, caption, face] of DRIVING) add(pad, key, caption, face);
  leave.onclick = exit;
  drive.onclick = () => control(drive.dataset.cart);

  const press = (key, on) =>
    buttons.get(key).setAttribute("aria-pressed", String(on));
  // The button shows the short word and is called by the whole of it.
  function label(button, [short, name]) {
    if (button.title === name) return;
    button.title = name;
    button.setAttribute("aria-label", name);
    button.textContent = short;
  }
  function wheel(byHand) {
    const name = byHand ? "Let the car drive" : "Drive it yourself";
    if (drive.title === name) return;
    drive.title = name;
    drive.setAttribute("aria-label", "Drive it yourself");
    drive.dataset.cart = byHand ? "automatic" : "drive";
    drive.setAttribute("aria-pressed", String(byHand));
  }
  return {
    // `car` and `trip` are the shuttle's and the regional journey's state.
    update(car, trip) {
      const riding = Boolean(car?.riding),
        onRoad = trip?.phase === "road" || trip?.phase === "arrival",
        // While the car finds its lane again, the wheel can be taken back.
        byHand = riding && !onRoad && car.byHand,
        entering = trip?.phase === "arrival" && !trip.retry;
      actions.hidden = !riding;
      drive.hidden = !riding || onRoad;
      wheel(byHand);
      leave.disabled = entering;
      label(
        leave,
        LEAVING[
          entering
            ? "entering"
            : trip?.phase === "arrival"
              ? "retry"
              : trip?.phase !== "road"
                ? "exit"
                : trip.paused
                  ? "resume"
                  : "pause"
        ],
      );
      pad.hidden = !riding || onRoad || car.control !== "manual";
      if (!pad.hidden) {
        CART_DRIVE.ranges.forEach((_, i) =>
          press("range/" + (i + 1), car.range === i + 1),
        );
        press("steer/left", car.turn === 1);
        press("steer/straight", car.turn === 0);
        press("steer/right", car.turn === -1);
        press("pedal/forward", car.gear === 1);
        press("pedal/brake", car.gear === 0);
        press("pedal/reverse", car.gear === -1);
      }
      paces.hidden = !riding || !trip || !car.paces;
      if (paces.hidden) return;
      if (!paces.childElementCount) {
        add(paces, "pace/next", "Real speed", "1×");
        add(paces, "pace/" + QUICK, "Quick trip", "Quick");
      }
      // One button for the speeds: it shows the speed now, and a press gives
      // the next.
      const speeds = car.paces.filter((pace) => pace !== QUICK),
        now = speeds.indexOf(car.pace),
        shown = speeds[Math.max(0, now)],
        next = now < 0 ? shown : speeds[(now + 1) % speeds.length],
        button = buttons.get("pace/next"),
        face = shown + "×";
      if (button.textContent !== face) button.textContent = face;
      button.onclick = () => control("pace/" + next);
      const caption = `${paceName(shown)}. Press for ${paceName(next).toLowerCase()}`;
      if (button.title !== caption) {
        button.title = caption;
        button.setAttribute("aria-label", caption);
      }
      press("pace/next", now >= 0);
      press("pace/" + QUICK, car.pace === QUICK);
    },
  };
}
