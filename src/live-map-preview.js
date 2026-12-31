// Compact landing-page view of the same campus drawing used by the park map.
// Starts zoomed in at campus level and smoothly auto-pans across every public
// campus one by one; dragging, zooming, selecting or Reset pauses the tour.
import { PUBLIC_CAMPUSES } from "../shared/campus.js";
import { createParkDrawing } from "./campus-drawing.js";
import { mapCode, mapName } from "./map-names.js";

const SVG = "http://www.w3.org/2000/svg";
const HOLD_MS = 2200;
const GLIDE_MS = 1800;
const CAMPUS_MARGIN = 62;
const DEFAULT_ASPECT = 16 / 9;

function padBounds([x, z, width, height], padding = 180) {
  return [x - padding, z - padding, width + padding * 2, height + padding * 2];
}

function campusCenter(campus) {
  const b = campus.bounds;
  return [
    campus.origin.x + (b.x0 + b.x1) / 2,
    campus.origin.z + (b.z0 + b.z1) / 2,
  ];
}

// Nearest-neighbor path from the first campus so each glide tracks neighboring
// sites and roads instead of jumping across the full park between stops.
function buildTourOrder(campuses) {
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

function campusViewBox(campus, aspect) {
  const b = campus.bounds;
  const bw = b.x1 - b.x0 + CAMPUS_MARGIN * 2;
  const bh = b.z1 - b.z0 + CAMPUS_MARGIN * 2;
  const w = Math.max(bw, bh * aspect);
  const h = w / aspect;
  const [cx, cz] = campusCenter(campus);
  return [cx - w / 2, cz - h / 2, w, h];
}

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
}

function lerpBox(a, b, t) {
  return [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t,
    a[3] + (b[3] - a[3]) * t,
  ];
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
  statusPill.setAttribute("aria-live", "polite");
  root.append(svg, statusPill);

  const drawing = createParkDrawing();
  const worldBounds = padBounds(drawing.world, 180);
  const tour = buildTourOrder(PUBLIC_CAMPUSES);
  drawing.mount(svg);

  let selected = null;
  let active = false;
  let visible = true;
  let auto = !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  let disposed = false;
  let raf = 0;
  let lastNow = 0;
  let stopIndex = 0;
  let phase = "hold";
  let phaseMs = 0;
  let fromBox = null;
  let toBox = null;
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

  const setLabel = (campus, index) => {
    if (!campus) {
      statusPill.textContent = `All ${PUBLIC_CAMPUSES.length} campuses · Drag to pan`;
      return;
    }
    const prefix = index >= 0 ? `${index + 1}/${tour.length} · ` : "";
    statusPill.textContent = `${prefix}${mapCode(campus)} · ${mapName(campus)}`;
  };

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

  const focusStop = (index) => {
    stopIndex = ((index % tour.length) + tour.length) % tour.length;
    const campus = tour[stopIndex];
    const box = campusViewBox(campus, getAspect());
    phase = "hold";
    phaseMs = 0;
    fromBox = box;
    toBox = box;
    applyBox(box);
    setLabel(campus, stopIndex);
  };

  const pauseTour = () => {
    if (!auto) return;
    auto = false;
    onAutoChange(false);
  };

  const choose = (target) => {
    const slug = target?.dataset.campus;
    if (!slug) return;
    const campus = PUBLIC_CAMPUSES.find((item) => item.slug === slug);
    if (!campus) return;
    pauseTour();
    selected?.classList.remove("is-selected");
    selected = target;
    selected.classList.add("is-selected");
    drawing.select(campus);
    const idx = tour.findIndex((item) => item.slug === campus.slug);
    stopIndex = idx >= 0 ? idx : stopIndex;
    applyBox(campusViewBox(campus, getAspect()));
    setLabel(campus, idx);
    onSelect(campus);
  };

  svg.addEventListener("pointerdown", (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    drag = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      moved: false,
      startBox: currentBox.slice(),
    };
    suppressClick = false;
    svg.setPointerCapture?.(event.pointerId);
  });
  svg.addEventListener("pointermove", (event) => {
    if (!drag || drag.id !== event.pointerId) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) > 5) {
      drag.moved = true;
      suppressClick = true;
      pauseTour();
      root.classList.add("is-dragging");
    }
    if (!drag.moved) return;
    const r = root.getBoundingClientRect();
    const scaleX = drag.startBox[2] / Math.max(1, r.width);
    const scaleY = drag.startBox[3] / Math.max(1, r.height);
    applyBox(
      clampBox([
        drag.startBox[0] - dx * scaleX,
        drag.startBox[1] - dy * scaleY,
        drag.startBox[2],
        drag.startBox[3],
      ]),
    );
  });
  const endDrag = (event) => {
    if (!drag || drag.id !== event.pointerId) return;
    svg.releasePointerCapture?.(event.pointerId);
    drag = null;
    root.classList.remove("is-dragging");
  };
  svg.addEventListener("pointerup", endDrag);
  svg.addEventListener("pointercancel", endDrag);

  svg.addEventListener(
    "wheel",
    (event) => {
      event.preventDefault();
      pauseTour();
      const factor = event.deltaY > 0 ? 1.18 : 0.85;
      const r = root.getBoundingClientRect();
      const rx = (event.clientX - r.left) / Math.max(1, r.width);
      const ry = (event.clientY - r.top) / Math.max(1, r.height);
      const nextW = Math.min(
        worldBounds[2],
        Math.max(240, currentBox[2] * factor),
      );
      const nextH = nextW / getAspect();
      const nextX = currentBox[0] + (currentBox[2] - nextW) * rx;
      const nextZ = currentBox[1] + (currentBox[3] - nextH) * ry;
      applyBox(clampBox([nextX, nextZ, nextW, nextH]));
      if (nextW > worldBounds[2] * 0.72) setLabel(null, -1);
    },
    { passive: false },
  );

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

  const tick = (now) => {
    if (disposed) return;
    if (!active || !visible || !auto || document.hidden || drag) {
      lastNow = now;
      raf = 0;
      return;
    }
    const dt = lastNow ? Math.min(now - lastNow, 100) : 16;
    lastNow = now;
    phaseMs += dt;
    if (phase === "hold") {
      if (phaseMs >= HOLD_MS) {
        const nextIndex = (stopIndex + 1) % tour.length;
        fromBox = currentBox.slice();
        toBox = campusViewBox(tour[nextIndex], getAspect());
        stopIndex = nextIndex;
        phase = "glide";
        phaseMs = 0;
        setLabel(tour[stopIndex], stopIndex);
      }
    } else {
      const t = Math.min(1, phaseMs / GLIDE_MS);
      applyBox(lerpBox(fromBox, toBox, easeInOutCubic(t)));
      if (t >= 1) {
        phase = "hold";
        phaseMs = 0;
      }
    }
    raf = requestAnimationFrame(tick);
  };

  const syncLoop = () => {
    if (disposed) return;
    if (active && visible && auto && !document.hidden) {
      if (!raf) {
        lastNow = 0;
        raf = requestAnimationFrame(tick);
      }
    } else if (raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  };

  const ro = new ResizeObserver(() => {
    if (!active) return;
    if (auto && phase === "hold" && tour[stopIndex]) {
      applyBox(campusViewBox(tour[stopIndex], getAspect()));
    } else {
      applyBox(currentBox);
    }
  });
  ro.observe(root);
  document.addEventListener("visibilitychange", syncLoop);

  if (tour.length) focusStop(0);
  else applyBox(worldBounds);

  return {
    element: root,
    setActive(next) {
      active = Boolean(next);
      if (active) {
        // Re-fit zoom immediately once the container has real layout width.
        if (tour.length && !selected) {
          focusStop(stopIndex);
        } else {
          applyBox(currentBox);
        }
      }
      syncLoop();
    },
    setVisible(next) {
      visible = Boolean(next);
      syncLoop();
    },
    setAuto(next) {
      auto = Boolean(next);
      if (auto && tour.length) {
        selected?.classList.remove("is-selected");
        selected = null;
        drawing.select();
        fromBox = currentBox.slice();
        toBox = campusViewBox(tour[stopIndex], getAspect());
        phase = "glide";
        phaseMs = 0;
        setLabel(tour[stopIndex], stopIndex);
      }
      syncLoop();
    },
    isAuto: () => auto,
    reset() {
      pauseTour();
      selected?.classList.remove("is-selected");
      selected = null;
      drawing.select();
      applyBox(worldBounds.slice());
      setLabel(null, -1);
      syncLoop();
    },
    dispose() {
      disposed = true;
      if (raf) cancelAnimationFrame(raf);
      ro.disconnect();
      document.removeEventListener("visibilitychange", syncLoop);
      root.remove();
    },
  };
}
