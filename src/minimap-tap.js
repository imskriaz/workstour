import { TOUCH_TAP_TRAVEL } from "./pad-gesture.js";

export function bindMinimapTap(button, activate) {
  const document = button.ownerDocument;
  const window = document.defaultView;
  let tap = null;

  function cancel() {
    tap = null;
  }

  // A second finger cancels the tap even when it lands elsewhere on the page.
  window.addEventListener(
    "pointerdown",
    (event) => {
      if (event.pointerType === "touch") cancel();
    },
    true,
  );
  window.addEventListener("blur", cancel);

  button.addEventListener("pointerdown", (event) => {
    if (
      event.pointerType !== "touch" ||
      !event.isPrimary ||
      event.button !== 0 ||
      button.disabled
    )
      return;
    tap = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      travel: 0,
    };
    button.setPointerCapture(tap.id);
  });

  function sample({ clientX, clientY }) {
    tap.travel += Math.hypot(clientX - tap.x, clientY - tap.y);
    tap.x = clientX;
    tap.y = clientY;
  }

  button.addEventListener("pointermove", (event) => {
    if (!tap || tap.id !== event.pointerId) return;
    for (const point of event.getCoalescedEvents?.() ?? []) sample(point);
    sample(event);
    if (tap.travel >= TOUCH_TAP_TRAVEL) cancel();
  });

  button.addEventListener("pointerup", (event) => {
    if (!tap || tap.id !== event.pointerId) return;
    sample(event);
    const valid = tap.travel < TOUCH_TAP_TRAVEL && !button.disabled;
    cancel();
    if (
      valid &&
      button.contains(document.elementFromPoint(event.clientX, event.clientY))
    )
      activate();
  });

  for (const type of ["pointercancel", "lostpointercapture"]) {
    button.addEventListener(type, (event) => {
      if (tap && tap.id === event.pointerId) cancel();
    });
  }

  // TouchEvent still goes to its start target if opening the atlas hid the radar.
  // Cancelling it prevents legacy clicks from landing on the newly visible view.
  button.addEventListener(
    "touchend",
    (event) => {
      if (event.cancelable) event.preventDefault();
    },
    { passive: false },
  );
  button.addEventListener("click", (event) => {
    if (
      event.detail !== 0 &&
      (event.pointerType === "touch" ||
        event.sourceCapabilities?.firesTouchEvents)
    ) {
      event.preventDefault();
      event.stopImmediatePropagation();
      return;
    }
    activate();
  });
}
