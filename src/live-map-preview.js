// Compact landing-page view of the same campus drawing used by the park map.
// Opens on the whole park and takes the same tour of its campuses; dragging,
// zooming, selecting or Reset pauses it.
import { PUBLIC_CAMPUSES } from "../shared/campus.js";
import { clamp } from "../core/math.js";
import { createParkDrawing } from "./campus-drawing.js";
import { GLIDE, createGlide, settled, wheelZoom } from "./zoom-input.js";
import { mapName } from "./map-names.js";
import { campusCenter, createCampusTour } from "./campus-tour.js";

const SVG = "http://www.w3.org/2000/svg";
const CAMPUS_MARGIN = 62;
const DEFAULT_ASPECT = 16 / 9;

function padBounds([x, z, width, height], padding = 180) {
  return [x - padding, z - padding, width + padding * 2, height + padding * 2];
}

function campusViewBox(campus, aspect) {
  const b = campus.bounds;
  const bw = b.x1 - b.x0 + CAMPUS_MARGIN * 2;
  const bh = b.z1 - b.z0 + CAMPUS_MARGIN * 2;
  const w = Math.max(bw, bh * aspect);
  const h = w / aspect;
  const [cx, cz] = campusCenter(campus);
  return [cx - w / 2, cz - h / 2, w, h];
}

export function createLiveMapPreview({
  onSelect = () => {},
  onAutoChange = () => {},
} = {}) {
  const root = document.createElement("div");
  root.className = "cap-live-map";
  const svg = document.createElementNS(SVG, "svg");
  svg.classList.add("cap-live-map-svg");
  svg.setAttribute("role", "group");
  svg.setAttribute(
    "aria-label",
    "Live Works Tour map zooming through connected industrial campuses",
  );
  svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
  const statusPill = document.createElement("span");
  statusPill.className = "cap-map-label";
  statusPill.setAttribute("role", "status");
  root.append(svg);

  const drawing = createParkDrawing();
  const worldBounds = padBounds(drawing.world, 180);
  drawing.mount(svg);
  // Bind the physical campus hit itself so a primary click remains reliable
  // even when SVG hit testing returns a label or pin child.
  for (const target of svg.querySelectorAll("[data-campus]"))
    target.addEventListener("click", (event) => {
      event.stopPropagation();
      choose(target);
    });

  let selected = null;
  let active = false;
  let visible = true;
  let disposed = false;
  let currentBox = worldBounds.slice();
  let drag = null;
  let suppressClick = false;

  const getAspect = () => {
    const r = root.getBoundingClientRect();
    return r.width > 40 && r.height > 40 ? r.width / r.height : DEFAULT_ASPECT;
  };

  const applyBox = (box) => {
    currentBox = box;
    svg.setAttribute("viewBox", box.map((v) => v.toFixed(1)).join(" "));
    const r = root.getBoundingClientRect();
    const width = r.width > 40 ? r.width : 520;
    const height = r.height > 40 ? r.height : width / DEFAULT_ASPECT;
    const mpp = Math.max(box[2] / width, box[3] / height);
    drawing.setView(mpp, "3d", box);
  };

  const setLabel = (campus) => {
    statusPill.replaceChildren();
    if (!campus) {
      statusPill.textContent = `All ${PUBLIC_CAMPUSES.length} campuses`;
      return;
    }
    const name = document.createElement("span");
    name.textContent = `${mapName(campus)}, ${campus.floors.length} floors`;
    const library = document.createElement("a");
    library.href = `/library/campus/${campus.slug}`;
    library.textContent = "Library";
    library.addEventListener("pointerdown", (event) => event.stopPropagation());
    statusPill.append(name, library);
  };
  // The whole park, or one campus, as the tour asks for it: [x, z, width].
  const boxOf = ([x, z, width]) => {
    const height = width / getAspect();
    return [x - width / 2, z - height / 2, width, height];
  };
  const poseIn = ([x, z, w, h]) => [
    x + w / 2,
    z + h / 2,
    Math.max(w, h * getAspect()),
  ];
  const tour = createCampusTour({
    campuses: PUBLIC_CAMPUSES,
    poseOf: (c) => poseIn(c ? campusViewBox(c, getAspect()) : worldBounds),
    now: () => poseIn(currentBox),
    show: (pose) => applyBox(boxOf(pose)),
    allowed: () => active && visible && !drag && !disposed,
    changed: ({ active: going, campus }) => {
      setLabel(campus);
      if (going !== auto) onAutoChange((auto = going));
    },
    hold: 2200,
    glide: 1800,
  });
  let auto = false;

  const clampBox = (box) => {
    const maxW = worldBounds[2];
    const maxH = worldBounds[3];
    const w = Math.min(Math.max(box[2], 240), maxW);
    const h = Math.min(Math.max(box[3], 240 / getAspect()), maxH);
    const minX = worldBounds[0] - 120;
    const minZ = worldBounds[1] - 120;
    const maxX = worldBounds[0] + maxW + 120 - w;
    const maxZ = worldBounds[1] + maxH + 120 - h;
    return [
      Math.max(minX, Math.min(maxX, box[0])),
      Math.max(minZ, Math.min(maxZ, box[1])),
      w,
      h,
    ];
  };

  const pauseTour = () => tour.pause();

  const choose = (target) => {
    const slug = target?.dataset.campus;
    if (!slug) return;
    const campus = PUBLIC_CAMPUSES.find((item) => item.slug === slug);
    if (!campus) return;
    halt();
    pauseTour();
    selected?.classList.remove("is-selected");
    selected = target;
    selected.classList.add("is-selected");
    drawing.select(campus);
    applyBox(campusViewBox(campus, getAspect()));
    setLabel(campus);
    tour.at(campus);
    onSelect(campus);
  };

  // A view moved by hand glides to where it was asked to go, like every map.
  const still = () =>
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  let motion = 0;
  const halt = () => {
    if (motion) cancelAnimationFrame(motion);
    motion = 0;
    zoomGoal = null;
  };
  const run = (step) => {
    let last = performance.now();
    motion = requestAnimationFrame(function next(time) {
      const dt = clamp((time - last) / 1000, 0.001, 0.05);
      last = time;
      if (!disposed && step(dt)) motion = requestAnimationFrame(next);
      else halt();
    });
  };
  // Closer by `factor` about a place on the screen, which stays where it is.
  const zoomAt = (factor, clientX, clientY) => {
    const r = root.getBoundingClientRect(),
      rx = (clientX - r.left) / Math.max(1, r.width),
      ry = (clientY - r.top) / Math.max(1, r.height),
      width = clamp(currentBox[2] / factor, 240, worldBounds[2]),
      height = width / getAspect();
    applyBox(
      clampBox([
        currentBox[0] + (currentBox[2] - width) * rx,
        currentBox[1] + (currentBox[3] - height) * ry,
        width,
        height,
      ]),
    );
    if (width > worldBounds[2] * 0.72) setLabel();
  };
  const panBy = (dx, dy) => {
    const r = root.getBoundingClientRect();
    applyBox(
      clampBox([
        currentBox[0] - (dx * currentBox[2]) / Math.max(1, r.width),
        currentBox[1] - (dy * currentBox[3]) / Math.max(1, r.height),
        currentBox[2],
        currentBox[3],
      ]),
    );
  };
  let zoomGoal = null;
  svg.addEventListener(
    "wheel",
    (event) => {
      event.preventDefault();
      pauseTour();
      const { clientX: x, clientY: y } = event,
        factor = wheelZoom(event, root.clientHeight);
      if (still()) return zoomAt(factor, x, y);
      const held = zoomGoal;
      if (!held) halt();
      zoomGoal = {
        width: clamp(
          (held?.width ?? currentBox[2]) / factor,
          240,
          worldBounds[2],
        ),
        x,
        y,
      };
      if (held) return;
      run((dt) => {
        const left = currentBox[2] / zoomGoal.width,
          near = Math.abs(Math.log(left)) < 0.002;
        zoomAt(near ? left : left ** settled(dt), zoomGoal.x, zoomGoal.y);
        return !near;
      });
    },
    { passive: false },
  );

  const fingers = new Map(),
    glide = createGlide();
  const middle = () => {
    const [a, b = a] = [...fingers.values()];
    return {
      x: (a.x + b.x) / 2,
      y: (a.y + b.y) / 2,
      span: Math.hypot(b.x - a.x, b.y - a.y),
    };
  };
  svg.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 || fingers.size >= 2) return;
    if (!fingers.size) {
      halt();
      glide.start();
      drag = { moved: false, x: event.clientX, y: event.clientY };
      suppressClick = false;
    }
    fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    svg.setPointerCapture?.(event.pointerId);
  });
  svg.addEventListener("pointermove", (event) => {
    const finger = fingers.get(event.pointerId);
    if (!finger || !drag) return;
    if (
      !drag.moved &&
      fingers.size === 1 &&
      Math.hypot(event.clientX - drag.x, event.clientY - drag.y) <= 5
    )
      return;
    if (!drag.moved) {
      drag.moved = true;
      suppressClick = true;
      pauseTour();
      root.classList.add("is-dragging");
    }
    const before = middle();
    finger.x = event.clientX;
    finger.y = event.clientY;
    const after = middle();
    if (fingers.size === 1) glide.add(after.x, after.y, event.timeStamp);
    else glide.start();
    if (before.span && after.span)
      zoomAt(after.span / before.span, before.x, before.y);
    panBy(after.x - before.x, after.y - before.y);
  });
  const endDrag = (event) => {
    const tapTarget =
      drag && !drag.moved
        ? (event.target.closest?.("[data-campus]") ??
          document
            .elementFromPoint(event.clientX, event.clientY)
            ?.closest?.("[data-campus]"))
        : null;
    if (!fingers.delete(event.pointerId) || fingers.size) return;
    const speed =
      drag?.moved && event.type === "pointerup" && !still()
        ? glide.end(event.timeStamp)
        : null;
    drag = null;
    root.classList.remove("is-dragging");
    if (tapTarget) {
      suppressClick = true;
      choose(tapTarget);
    }
    if (!speed) return;
    run((dt) => {
      panBy(speed.x * dt, speed.y * dt);
      const keep = Math.exp(-GLIDE.fade * dt);
      speed.x *= keep;
      speed.y *= keep;
      return Math.hypot(speed.x, speed.y) > GLIDE.least;
    });
  };
  svg.addEventListener("pointerup", endDrag);
  svg.addEventListener("pointercancel", endDrag);

  svg.addEventListener("click", (event) => {
    if (suppressClick) {
      suppressClick = false;
      return;
    }
    const target = event.target.closest?.("[data-campus]");
    if (target) choose(target);
  });
  svg.addEventListener("keydown", (event) => {
    if (!["Enter", " "].includes(event.key)) return;
    const target = event.target.closest?.("[data-campus]");
    if (!target) return;
    event.preventDefault();
    choose(target);
  });

  const unselect = () => {
    selected?.classList.remove("is-selected");
    selected = null;
    drawing.select();
  };
  const ro = new ResizeObserver(() => {
    if (active) applyBox(boxOf(poseIn(currentBox)));
  });
  ro.observe(root);
  applyBox(boxOf(poseIn(worldBounds)));
  setLabel();

  return {
    element: root,
    // Its words, for the page to place beside its own controls.
    label: statusPill,
    setActive(next) {
      active = Boolean(next);
      if (active) applyBox(boxOf(poseIn(currentBox)));
      tour.resume();
    },
    setVisible(next) {
      visible = Boolean(next);
      tour.resume();
    },
    setAuto(next) {
      halt();
      if (!next) return void tour.pause();
      unselect();
      if (!tour.active) tour.start();
    },
    isAuto: () => tour.active,
    reset() {
      halt();
      pauseTour();
      unselect();
      tour.at();
      applyBox(boxOf(poseIn(worldBounds)));
    },
    dispose() {
      disposed = true;
      halt();
      tour.dispose();
      ro.disconnect();
      root.remove();
    },
  };
}
