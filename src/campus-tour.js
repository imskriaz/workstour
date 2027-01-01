// The tour of the park: the whole park first, then each campus in turn, then
// the whole park again. The front page's map and the whole-park presentation
// both take it; each says only how it shows a place.
export function campusCenter(campus) {
  const b = campus.bounds;
  return [
    campus.origin.x + (b.x0 + b.x1) / 2,
    campus.origin.z + (b.z0 + b.z1) / 2,
  ];
}

export function campusTourOrder(campuses) {
  if (campuses.length <= 1) return campuses.slice();
  const remaining = campuses.slice(1);
  const route = [campuses[0]];
  while (remaining.length) {
    const [cx, cz] = campusCenter(route[route.length - 1]);
    let bestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < remaining.length; i++) {
      const [nx, nz] = campusCenter(remaining[i]);
      const d = (nx - cx) ** 2 + (nz - cz) ** 2;
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
    route.push(remaining.splice(bestIdx, 1)[0]);
  }
  return route;
}

export function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
}

export const WHOLE = -1;

// A pose is [x, z, size]: the middle of the view and how much it takes in.
// `poseOf(campus)` gives one, for the whole park when there is no campus;
// `now()` is the present one and `show(pose, campus)` draws it. `allowed()`
// says whether the map is in view, and `changed` hears of every new state.
export function createCampusTour({
  campuses,
  poseOf,
  now,
  show,
  allowed = () => true,
  changed = () => {},
  hold = 2600,
  glide = 2400,
}) {
  const route = campusTourOrder(campuses);
  let active = false,
    stop = WHOLE,
    gliding = false,
    spent = 0,
    from,
    to,
    frame = 0,
    last = 0;
  const running = () => active && !document.hidden && allowed();
  const say = () => changed({ active, stop, campus: route[stop], route });
  function rest() {
    cancelAnimationFrame(frame);
    frame = 0;
  }
  function tick(time) {
    frame = 0;
    if (!running()) return;
    spent += last ? Math.min(time - last, 100) : 16;
    last = time;
    if (!gliding && spent >= hold) {
      from = now();
      stop = stop + 1 === route.length ? WHOLE : stop + 1;
      to = poseOf(route[stop]);
      gliding = true;
      spent = 0;
      say();
    } else if (gliding) {
      const e = easeInOutCubic(Math.min(1, spent / glide)),
        size = from[2] * (to[2] / from[2]) ** e,
        // Flying in, the place ahead stays in view the whole way.
        f =
          Math.abs(from[2] - to[2]) < to[2] * 0.01
            ? e
            : (from[2] - size) / (from[2] - to[2]);
      gliding = spent < glide;
      show(
        gliding
          ? [
              from[0] + (to[0] - from[0]) * f,
              from[1] + (to[1] - from[1]) * f,
              size,
            ]
          : to,
        route[stop],
      );
      if (!gliding) spent = 0;
    }
    frame = requestAnimationFrame(tick);
  }
  // Carries on from where it waited, when there is something to see.
  function resume() {
    if (frame || !running()) return;
    last = 0;
    frame = requestAnimationFrame(tick);
  }
  document.addEventListener("visibilitychange", resume);
  return {
    get active() {
      return active;
    },
    get campus() {
      return route[stop];
    },
    resume,
    // Starts at the place it was last at, or from the whole park.
    start({ over = false } = {}) {
      if (!route.length) return;
      if (over) stop = WHOLE;
      active = true;
      gliding = false;
      spent = 0;
      show(poseOf(route[stop]), route[stop]);
      say();
      resume();
    },
    pause() {
      const was = active;
      active = false;
      rest();
      if (was) say();
      return was;
    },
    // A place chosen by hand: the tour goes on from there when it is resumed.
    at(campus) {
      stop = route.findIndex((c) => c.slug === campus?.slug);
      say();
    },
    dispose() {
      active = false;
      rest();
      document.removeEventListener("visibilitychange", resume);
    },
  };
}
