import { TOUCH_TAP_TRAVEL } from "./pad-gesture.js";
import { createTouchPad } from "./touch-pad.js";

// Fingers on the park: one drags the view or taps a thing, a second one on the
// view pinches it closer, and the pad takes everything else. `pad` holds what the pad asks of the park.
export function createTouchInput(
  canvas,
  { look, zoom, wake, tap, cancelTap, pad },
) {
  const el = document.getElementById("touch-controls");
  const primary = matchMedia("(pointer: coarse)"),
    fine = matchMedia("(hover: hover) and (pointer: fine)");
  const abort = new AbortController(),
    options = { signal: abort.signal, passive: false };
  const on = (node, name, fn, more) =>
    node.addEventListener(name, fn, { ...options, ...more });
  let active = true,
    seenTouch = false,
    lookId = null,
    // The second finger of a pinch, where it is and how far apart the two are.
    pinchId = null,
    pinchX = 0,
    pinchY = 0,
    span = 0,
    lastX = 0,
    lastY = 0,
    downX = 0,
    downY = 0,
    tapTravel = 0,
    canTap = false;
  const capable = () =>
    primary.matches ||
    seenTouch ||
    (navigator.maxTouchPoints > 0 && !fine.matches);
  const release = (node, id) => {
    if (id !== null && node.hasPointerCapture(id))
      node.releasePointerCapture(id);
  };
  const apart = () => Math.max(1, Math.hypot(pinchX - lastX, pinchY - lastY));
  const clearLook = () => {
    const id = lookId,
      second = pinchId;
    lookId = pinchId = null;
    release(canvas, second);
    release(canvas, id);
    if (id !== null) stick.relook();
  };
  const stick = createTouchPad(el, {
    ...pad,
    on,
    release,
    wake,
    looking: () => lookId !== null,
  });
  function reset() {
    clearLook();
    stick.reset();
    cancelTap();
  }
  function show() {
    const visible = active && !document.hidden && capable();
    if (!visible) reset();
    el.hidden = !visible;
    document.body.toggleAttribute("data-touch-walking", visible);
  }
  function setActive(v) {
    active = v;
    reset();
    show();
  }
  // On a hybrid PC a first real finger can reveal the pad without relying on viewport width.
  // It hears a press before the park does.
  const first = (e) => {
    if (e.pointerType === "touch" && !seenTouch) {
      seenTouch = true;
      show();
    }
    if (!e.isPrimary || e.target !== canvas) {
      canTap = false;
      cancelTap();
    }
    // A press on the park beside the open choices only puts them away.
    if (!el.contains(e.target) && stick.close() && e.target === canvas) {
      e.preventDefault();
      e.stopPropagation();
    }
  };
  on(window, "pointerdown", first, { capture: true });
  const pinch = () => {
    const now = apart();
    zoom(now / span);
    span = now;
  };
  on(canvas, "pointerdown", (e) => {
    if (!active || e.pointerType !== "touch" || e.button !== 0) return;
    if (lookId !== null) {
      if (pinchId !== null) return;
      e.preventDefault();
      pinchId = e.pointerId;
      pinchX = e.clientX;
      pinchY = e.clientY;
      span = apart();
      canTap = false;
      // From here both fingers move the view at once, with no dead travel.
      tapTravel = TOUCH_TAP_TRAVEL;
      canvas.setPointerCapture(pinchId);
      return;
    }
    e.preventDefault();
    wake();
    lookId = e.pointerId;
    downX = lastX = e.clientX;
    downY = lastY = e.clientY;
    tapTravel = 0;
    canTap = e.isPrimary && !stick.held;
    canvas.setPointerCapture(lookId);
    stick.relook();
  });
  on(canvas, "pointermove", (e) => {
    if (e.pointerId === pinchId) {
      e.preventDefault();
      pinchX = e.clientX;
      pinchY = e.clientY;
      pinch();
      return;
    }
    if (e.pointerId !== lookId) return;
    e.preventDefault();
    if (pinchId !== null) {
      lastX = e.clientX;
      lastY = e.clientY;
      pinch();
      return;
    }
    const shortSide = Math.min(canvas.clientWidth, canvas.clientHeight);
    const gain = Math.min(
      0.009,
      Math.max(0.004, Math.PI / Math.max(1, shortSide)),
    );
    const previous = tapTravel;
    tapTravel += Math.hypot(e.clientX - lastX, e.clientY - lastY);
    if (tapTravel >= TOUCH_TAP_TRAVEL) {
      look(
        (e.clientX - (previous < TOUCH_TAP_TRAVEL ? downX : lastX)) * gain,
        (e.clientY - (previous < TOUCH_TAP_TRAVEL ? downY : lastY)) *
          gain *
          0.82,
      );
    }
    lastX = e.clientX;
    lastY = e.clientY;
  });
  for (const name of ["pointerup", "pointercancel", "lostpointercapture"])
    on(canvas, name, (e) => {
      if (e.pointerId === pinchId) {
        pinchId = null;
        return;
      }
      if (e.pointerId !== lookId) return;
      if (pinchId !== null) {
        // The finger still down carries on turning the view from where it is.
        lookId = pinchId;
        pinchId = null;
        lastX = pinchX;
        lastY = pinchY;
        return;
      }
      const select =
        name === "pointerup" &&
        canTap &&
        !stick.held &&
        tapTravel + Math.hypot(e.clientX - lastX, e.clientY - lastY) <
          TOUCH_TAP_TRAVEL;
      clearLook();
      if (select) tap(e);
      else cancelTap();
    });

  on(primary, "change", show);
  on(fine, "change", show);
  on(window, "blur", reset);
  on(document, "visibilitychange", () => {
    reset();
    show();
  });
  if (screen.orientation) on(screen.orientation, "change", reset);
  let width = innerWidth,
    landscape = innerWidth > innerHeight;
  on(window, "resize", () => {
    const nextLandscape = innerWidth > innerHeight;
    if (width !== innerWidth || landscape !== nextLandscape) reset();
    width = innerWidth;
    landscape = nextLandscape;
  });
  show();
  return {
    axes: stick.axes,
    get held() {
      return stick.held;
    },
    get visible() {
      return !el.hidden;
    },
    showPad: stick.show,
    setActive,
    reset,
    dispose() {
      setActive(false);
      abort.abort();
    },
  };
}
