// The one touch pad: walk, turn and run, stop, use what is ahead, look about
// from a seat, drive the car, and a ring of choices around it.
import {
  PAD,
  padPress,
  padReading,
  STILL,
  stickVector,
} from "./pad-gesture.js";

// What each choice is called where it applies.
const CHOICES = {
  walk: ["view", "run", "turn", "atlas"],
  drive: ["ahead", "atlas"],
  ride: ["ahead", "atlas"],
  road: ["view", "ahead", "atlas"],
};
const DOES = {
  walk: "Slide to walk and turn. Slide past the edge to run.",
  drive:
    "Slide up to drive, down to reverse and sideways to steer. Let go to brake.",
  ride: "Slide to look around.",
  road: "Slide to look around.",
};

export function createTouchPad(
  el,
  { on, release, wake, grab, use, choose, drive, looking },
) {
  const stick = el.querySelector("#move-stick"),
    cap = stick.querySelector(".stick-cap"),
    ring = el.querySelector("#pad-choices"),
    choices = [...ring.querySelectorAll("[data-pad]")];
  const axes = { ...STILL };
  const press = padPress();
  let id = null,
    last = null,
    originX = 0,
    originY = 0,
    travel = 1,
    timer,
    mode = null,
    does = "menu",
    spent = false,
    stroke = 0,
    boosted = false;

  const kind = () => (mode === "road" ? "ride" : (mode ?? "walk"));
  function apply(next) {
    const before = { ...axes };
    Object.assign(axes, next);
    stick.toggleAttribute("data-running", axes.running);
    if (
      before.pedal !== axes.pedal ||
      before.steer !== axes.steer ||
      before.range !== axes.range
    )
      drive({ pedal: axes.pedal, steer: axes.steer, range: axes.range });
  }
  function sample(e) {
    last = e;
    const dx = e.clientX - originX,
      dy = e.clientY - originY,
      v = stickVector(dx, dy, travel);
    apply(
      padReading(v, Math.hypot(dx, dy) / travel, {
        mode: kind(),
        looking: looking(),
        fast: axes.running,
        boost: boosted,
      }),
    );
    stick.style.setProperty("--stick-x", v.px + "px");
    stick.style.setProperty("--stick-y", v.py + "px");
  }
  function open(value) {
    // Focus on a choice goes back to the pad, not to the top of the page.
    if (!value && ring.contains(document.activeElement)) stick.focus();
    ring.hidden = !value;
    stick.setAttribute("aria-expanded", String(value));
  }
  // Let go, however the press ended. The gesture's last word is a tap or not.
  function clear(up) {
    clearTimeout(timer);
    const tap = press.finish(up),
      held = id;
    id = last = null;
    apply(STILL);
    stroke = 0;
    boosted = false;
    stick.removeAttribute("data-held");
    stick.style.removeProperty("--stick-x");
    stick.style.removeProperty("--stick-y");
    if (held !== null) release(stick, held);
    return tap;
  }
  function tapped() {
    if (!ring.hidden) open(false);
    // What the press already stopped is all this tap was for.
    else if (spent) return;
    else if (does === "use") use();
    else open(true);
  }

  on(stick, "pointerdown", (e) => {
    if (el.hidden || id !== null || e.button !== 0) return;
    e.preventDefault();
    wake();
    const r = stick.getBoundingClientRect(),
      centerX = r.left + r.width / 2,
      centerY = r.top + r.height / 2;
    travel = Math.max(1, (r.width - cap.offsetWidth) / 2 - 3);
    // Meet the thumb partway, so an off-centre grab stays predictable.
    const meet = (value) =>
      Math.max(-travel * 0.32, Math.min(travel * 0.32, value * 0.65));
    originX = centerX + meet(e.clientX - centerX);
    originY = centerY + meet(e.clientY - centerY);
    id = e.pointerId;
    stroke = 0;
    boosted = false;
    stick.setPointerCapture(id);
    stick.setAttribute("data-held", "");
    spent = grab();
    press.start(e);
    const go = () => {
      press.hold();
      sample(e);
    };
    if (looking()) press.hold();
    const v = stickVector(e.clientX - originX, e.clientY - originY, travel);
    timer =
      v.x || v.z
        ? setTimeout(go, PAD.hold)
        : setTimeout(() => {
            press.hold();
            open(true);
          }, PAD.menu);
  });
  on(stick, "pointermove", (e) => {
    if (e.pointerId !== id) return;
    e.preventDefault();
    if (!press.moved(e)) return;
    clearTimeout(timer);
    const distance =
      Math.hypot(e.clientX - originX, e.clientY - originY) / travel;
    if (stroke === 0 && distance >= 0.72) stroke = 1;
    else if (stroke === 1 && distance <= 0.28) stroke = 2;
    else if (stroke === 2 && distance >= 0.72) boosted = true;
    // A thumb that rested and then pushed wants to go, not to choose.
    if (Math.hypot(e.clientX - originX, e.clientY - originY) > travel * 0.3)
      open(false);
    if (ring.hidden) sample(e);
  });
  for (const name of ["pointerup", "pointercancel", "lostpointercapture"])
    on(stick, name, (e) => {
      if (e.pointerId === id && clear(name === "pointerup" ? e : null))
        tapped();
    });
  // Enter, Space and a screen reader press the pad without a pointer.
  on(stick, "click", (e) => {
    if (e.detail !== 0 || el.hidden) return;
    wake();
    spent = grab();
    tapped();
  });
  for (const button of choices)
    on(button, "click", () => {
      open(false);
      wake();
      choose(button.dataset.pad);
    });
  on(window, "keydown", (e) => {
    if (e.code === "Escape") open(false);
  });
  open(false);

  return {
    axes,
    get held() {
      return id !== null;
    },
    // A second finger began or stopped turning the view.
    relook() {
      if (id === null) return;
      press.hold();
      clearTimeout(timer);
      if (last) sample(last);
    },
    // Puts the choices away; true when there were any to put away.
    close() {
      const was = !ring.hidden;
      open(false);
      return was;
    },
    reset() {
      clear();
      open(false);
    },
    // What the pad is for now, and what a tap on it does.
    show({ mode: next, tap, name, running, third }) {
      if (next !== mode) {
        // Never carry a push from walking into driving, or back.
        if (mode !== null) clear();
        open(false);
        mode = next;
        stick.dataset.mode = kind();
        let place = 0;
        for (const button of choices) {
          button.hidden = !CHOICES[next].includes(button.dataset.pad);
          if (!button.hidden) button.style.setProperty("--place", place++);
        }
      }
      does = tap;
      stick.dataset.tap = tap;
      const label = `Touch pad. ${DOES[next]} Tap: ${name}.`;
      if (stick.getAttribute("aria-label") !== label)
        stick.setAttribute("aria-label", label);
      for (const [key, value] of [
        ["run", running],
        ["view", third],
      ])
        choices
          .find((b) => b.dataset.pad === key)
          .setAttribute("aria-pressed", String(value));
    },
  };
}
