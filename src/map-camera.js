import { clamp } from "../core/math.js";
import { GLIDE, createGlide, settled, wheelZoom } from "./zoom-input.js";
import { centreFor, clearMiddle, mapProjection } from "./map-projection.js";

// The single camera is measured in world metres per CSS pixel at every scale.
// How long centring on a chosen place takes (ms).
const MAP_CENTER_MS = 300;

export function mapCamera(
  svg,
  world,
  onFrame,
  aerial = () => false,
  elevation = () => 0,
  // The margins taken by what lies over the map.
  covered = () => ({}),
  onManual = () => {},
) {
  let mpp,
    cx,
    cz,
    width = 1,
    height = 1,
    fitSize = 1,
    animation = 0,
    targetBox = world,
    padding = null,
    // Where on screen the buttons and keys zoom about, held for a run of
    // presses so that a panel coming or going cannot move it.
    anchor = null,
    // The place last brought into view, until the visitor moves the map. A
    // turn of the phone or a change of view brings it back there.
    chosen = null,
    focusPoint,
    autoPose = false;
  const minimum = 0.026;
  const limit = (m) => clamp(m, minimum, fitSize * 1.35);
  // How far the middle of the view may go past the edge of the park.
  const within = (x, z) => [
    clamp(x, world[0] - world[2] * 0.13, world[0] + world[2] * 1.13),
    clamp(z, world[1] - world[3] * 0.13, world[1] + world[3] * 1.13),
  ];
  function paint() {
    if (!mpp) return;
    [cx, cz] = within(cx, cz);
    const box = [
      cx - (width * mpp) / 2,
      cz - (height * mpp) / 2,
      width * mpp,
      height * mpp,
    ];
    svg.setAttribute("viewBox", box.join(" "));
    onFrame(mpp, box, {
      projection: aerial()
        ? mapProjection(cx, cz, mpp, width, height, elevation(mpp))
        : null,
      zoom: fitSize / mpp,
      manual: !targetBox && !autoPose,
      point: focusPoint ?? [cx, cz],
      min: mpp >= fitSize * 1.35 - 0.0001,
      max: mpp <= minimum + 0.00001,
    });
  }
  // Where a run of wheel turns or button presses is heading, until it is there.
  let goal = null;
  function stop() {
    if (animation) cancelAnimationFrame(animation);
    animation = 0;
    goal = null;
    svg.dataset.moving = "false";
  }
  function frame(box = world, animate = true, insets = null) {
    stop();
    chosen = null;
    anchor = null;
    targetBox = box;
    padding = insets;
    const margins = insets?.() ?? {},
      left = margins.left ?? 0,
      top = margins.top ?? 0,
      right = margins.right ?? 0,
      bottom = margins.bottom ?? 0;
    // The buttons zoom about where the box is put, not the screen's middle.
    if (insets)
      anchor = [(width + left - right) / 2, (height + top - bottom) / 2];
    let scale = limit(
      Math.max(
        box[2] / Math.max(1, width - left - right),
        box[3] / Math.max(1, height - top - bottom),
      ),
    );
    const middleX = box[0] + box[2] / 2,
      middleZ = box[1] + box[3] / 2;
    let x = middleX + ((right - left) * scale) / 2,
      z = middleZ + ((bottom - top) * scale) / 2;
    // Fit the entire site against the slanted camera and the inspector's
    // safe area. The offset is resolved on the ground, before fly-to.
    for (let attempt = 0; aerial() && attempt < 12; attempt++) {
      const camera = mapProjection(
        middleX,
        middleZ,
        scale,
        width,
        height,
        elevation(scale),
      );
      const [offsetX, offsetZ] = camera.ground(
        (width + left - right) / 2,
        (height + top - bottom) / 2,
      );
      x = 2 * middleX - offsetX;
      z = 2 * middleZ - offsetZ;
      if (scale >= fitSize * 1.35) break;
      const fitted = mapProjection(
        x,
        z,
        scale,
        width,
        height,
        elevation(scale),
      );
      const corners = [
        fitted.project(box[0], 0, box[1]),
        fitted.project(box[0] + box[2], 0, box[1]),
        fitted.project(box[0], 0, box[1] + box[3]),
        fitted.project(box[0] + box[2], 0, box[1] + box[3]),
      ];
      if (
        corners.every(
          (p) =>
            p &&
            p[0] >= left &&
            p[0] <= width - right &&
            p[1] >= top &&
            p[1] <= height - bottom,
        )
      )
        break;
      scale = limit(scale * 1.09);
    }
    if (
      !animate ||
      !mpp ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      mpp = scale;
      cx = x;
      cz = z;
      paint();
      return;
    }
    const from = [cx, cz, mpp],
      start = performance.now(),
      duration = 400;
    svg.dataset.moving = "true";
    function step(time) {
      const t = clamp((time - start) / duration, 0, 1),
        ease = 1 - (1 - t) ** 3;
      mpp = from[2] * Math.pow(scale / from[2], ease);
      // Interpolate the projection of each endpoint. A distant campus stays
      // inside the expanding viewport throughout the flight to its gate.
      const f = from[2] === scale ? ease : (from[2] - mpp) / (from[2] - scale);
      cx = from[0] + (x - from[0]) * f;
      cz = from[1] + (z - from[1]) * f;
      paint();
      if (t < 1) animation = requestAnimationFrame(step);
      else stop();
    }
    animation = requestAnimationFrame(step);
  }
  // Bring a point to the middle of the view at the present scale, briefly
  // animated: what choosing a search result does. Nothing else moves.
  // To the middle of the map or, where the panel lies over that, as on a
  // phone, to the middle of what is still in view.
  function center(x, z, animate = true, insets = null) {
    stop();
    if (!mpp) return;
    chosen = insets && { x, z, insets };
    anchor = clearMiddle(width, height, insets?.());
    const place = [x, z],
      tilt = aerial() ? elevation(mpp) : null;
    [x, z] = within(...centreFor(place, anchor, mpp, width, height, tilt));
    // Far out, the edge of the park can hold the place short of there. The
    // buttons then zoom about where it does stand, or it would slide away.
    anchor =
      tilt === null
        ? [width / 2 + (place[0] - x) / mpp, height / 2 + (place[1] - z) / mpp]
        : (mapProjection(x, z, mpp, width, height, tilt).project(
            place[0],
            0,
            place[1],
          ) ?? anchor);
    targetBox = [
      x - (width * mpp) / 2,
      z - (height * mpp) / 2,
      width * mpp,
      height * mpp,
    ];
    padding = null;
    if (!animate || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      cx = x;
      cz = z;
      paint();
      return;
    }
    const from = [cx, cz],
      start = performance.now();
    svg.dataset.moving = "true";
    function step(time) {
      const t = clamp((time - start) / MAP_CENTER_MS, 0, 1),
        ease = 1 - (1 - t) ** 3;
      cx = from[0] + (x - from[0]) * ease;
      cz = from[1] + (z - from[1]) * ease;
      paint();
      if (t < 1) animation = requestAnimationFrame(step);
      else stop();
    }
    animation = requestAnimationFrame(step);
  }
  function resize() {
    const r = svg.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return;
    width = r.width;
    height = r.height;
    anchor = null;
    fitSize = Math.max(world[2] / width, world[3] / height);
    if (chosen) {
      mpp = limit(mpp ?? fitSize);
      center(chosen.x, chosen.z, false, chosen.insets);
    } else if (targetBox) frame(targetBox, false, padding);
    else {
      mpp = limit(mpp ?? fitSize);
      paint();
    }
  }
  // Draws again after a change of view, keeping the chosen place where it was.
  function redraw() {
    if (chosen) center(chosen.x, chosen.z, false, chosen.insets);
    else paint();
  }
  function userMove() {
    stop();
    chosen = null;
    targetBox = null;
    padding = null;
    onManual();
  }
  function setPose(x, z, scale) {
    stop();
    chosen = null;
    targetBox = null;
    padding = null;
    mpp = limit(scale);
    cx = x;
    cz = z;
    focusPoint = null;
    autoPose = true;
    paint();
    autoPose = false;
  }
  // Without a point, as from the buttons and keys, it is about the place last
  // brought to the middle, or the middle of what is in view.
  function zoom(factor, screenX, screenY) {
    if (!mpp) return;
    userMove();
    const r = svg.getBoundingClientRect();
    const own = screenX === undefined;
    anchor = own ? (anchor ?? clearMiddle(width, height, covered())) : null;
    const px = own ? anchor[0] : screenX - r.left,
      py = own ? anchor[1] : screenY - r.top,
      x = px - width / 2,
      z = py - height / 2;
    const next = limit(mpp / factor);
    if (aerial()) {
      focusPoint = mapProjection(
        cx,
        cz,
        mpp,
        width,
        height,
        elevation(mpp),
      ).ground(px, py);
      const [nextX, nextZ] = mapProjection(
        0,
        0,
        next,
        width,
        height,
        elevation(next),
      ).ground(px, py);
      cx = focusPoint[0] - nextX;
      cz = focusPoint[1] - nextZ;
    } else {
      focusPoint = [cx + x * mpp, cz + z * mpp];
      cx += x * (mpp - next);
      cz += z * (mpp - next);
    }
    mpp = next;
    paint();
  }
  // The same zoom, drawn as a short glide that further turns or presses extend.
  function zoomTo(factor, screenX, screenY) {
    if (!mpp) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches)
      return zoom(factor, screenX, screenY);
    const held = goal;
    if (!held) stop();
    goal = {
      mpp: limit((held?.mpp ?? mpp) / factor),
      x: screenX,
      y: screenY,
    };
    if (held) return;
    svg.dataset.moving = "true";
    let last = performance.now();
    animation = requestAnimationFrame(function step(time) {
      const to = goal,
        part = settled(clamp((time - last) / 1000, 0.001, 0.05));
      last = time;
      const near = Math.abs(Math.log(to.mpp / mpp)) < 0.002;
      // Zooming ends any motion, so this one is taken up again after each step.
      zoom(near ? mpp / to.mpp : Math.pow(mpp / to.mpp, part), to.x, to.y);
      if (near) return;
      goal = to;
      svg.dataset.moving = "true";
      animation = requestAnimationFrame(step);
    });
  }
  // The map runs on a little after a finger lets go of it, and comes to rest.
  function runOn(speed) {
    if (!speed || matchMedia("(prefers-reduced-motion: reduce)").matches)
      return;
    let last = performance.now(),
      { x, y } = speed;
    svg.dataset.moving = "true";
    animation = requestAnimationFrame(function step(time) {
      const dt = clamp((time - last) / 1000, 0.001, 0.05),
        keep = Math.exp(-GLIDE.fade * dt);
      last = time;
      pan(x * dt, y * dt);
      x *= keep;
      y *= keep;
      if (Math.hypot(x, y) < GLIDE.least) return;
      svg.dataset.moving = "true";
      animation = requestAnimationFrame(step);
    });
  }
  function pan(dx, dy, px = width / 2, py = height / 2) {
    if (!mpp) return;
    userMove();
    anchor = null;
    if (aerial()) {
      const camera = mapProjection(cx, cz, mpp, width, height, elevation(mpp));
      const [a, b] = camera.ground(px, py);
      const [x, z] = camera.ground(px + dx, py + dy);
      cx += a - x;
      cz += b - z;
    } else {
      cx -= dx * mpp;
      cz -= dy * mpp;
    }
    focusPoint = null;
    paint();
  }
  svg.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      zoomTo(wheelZoom(e, height), e.clientX, e.clientY);
    },
    { passive: false },
  );
  const pointers = new Map(),
    glide = createGlide();
  let dragged = false,
    blockClick = false;
  function snapshot() {
    const [a, b] = [...pointers.values()];
    return b
      ? {
          x: (a.x + b.x) / 2,
          y: (a.y + b.y) / 2,
          span: Math.hypot(b.x - a.x, b.y - a.y),
        }
      : { x: a.x, y: a.y, span: 0 };
  }
  svg.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || pointers.size >= 2) return;
    if (!pointers.size) {
      dragged = false;
      blockClick = false;
      stop();
      glide.start();
    }
    pointers.set(e.pointerId, {
      x: e.clientX,
      y: e.clientY,
      firstX: e.clientX,
      firstY: e.clientY,
    });
    if (pointers.size === 2) dragged = true;
  });
  function move(e) {
    const p = pointers.get(e.pointerId);
    if (!p) return;
    const before = snapshot();
    p.x = e.clientX;
    p.y = e.clientY;
    if (!dragged && Math.hypot(p.x - p.firstX, p.y - p.firstY) < 4) return;
    if (!dragged) {
      before.x = p.firstX;
      before.y = p.firstY;
    }
    dragged = true;
    if (!svg.hasPointerCapture(e.pointerId)) svg.setPointerCapture(e.pointerId);
    const after = snapshot();
    // Two fingers set the scale: only one leaves the map running on.
    if (pointers.size === 1) glide.add(after.x, after.y, e.timeStamp);
    else glide.start();
    if (before.span && after.span)
      zoom(after.span / before.span, before.x, before.y);
    if (after.x !== before.x || after.y !== before.y) {
      const r = svg.getBoundingClientRect();
      pan(
        after.x - before.x,
        after.y - before.y,
        before.x - r.left,
        before.y - r.top,
      );
    }
    e.preventDefault();
  }
  function end(e) {
    if (!pointers.delete(e.pointerId)) return;
    if (pointers.size) return;
    blockClick = dragged || e.type === "pointercancel";
    if (dragged && e.type === "pointerup") runOn(glide.end(e.timeStamp));
  }
  window.addEventListener("pointermove", move, { passive: false });
  window.addEventListener("pointerup", end);
  window.addEventListener("pointercancel", end);
  svg.addEventListener(
    "click",
    (e) => {
      if (blockClick && e.detail) {
        e.stopImmediatePropagation();
        e.preventDefault();
      }
    },
    { capture: true },
  );
  svg.addEventListener("keydown", (e) => {
    const directions = {
      ArrowLeft: [58, 0],
      ArrowRight: [-58, 0],
      ArrowUp: [0, 58],
      ArrowDown: [0, -58],
    };
    if (directions[e.key]) pan(...directions[e.key]);
    else if (["+", "=", "-"].includes(e.key))
      zoomTo(e.key === "-" ? 1 / 1.55 : 1.55);
    else if (e.key === "Home") frame(world);
    else return;
    e.preventDefault();
    e.stopPropagation();
  });
  new ResizeObserver(resize).observe(svg);
  return {
    frame,
    center,
    resize,
    paint,
    redraw,
    zoom,
    zoomTo,
    stop,
    setPose,
    get mpp() {
      return mpp;
    },
    get pose() {
      return [cx, cz, mpp];
    },
  };
}
