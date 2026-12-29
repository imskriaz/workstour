import { node } from "./map-controls.js";

// A device short of memory can take the 3D drawing away. It is asked for
// again after a moment (ms), and given up when it is lost this many times.
export const LOST_DRAWING = Object.freeze({ wait: 1000, limit: 3 });

export function mapRendering(root, svg, { camera, selection, fetchFloor }) {
  const get = (s) => root.querySelector(s);
  const toggle = get("[data-map-mode]");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  let graphics,
    options,
    loading,
    rendering,
    lastDraw = 0,
    frameView,
    losses = 0;
  let unavailable = false,
    intersecting = false,
    enabled = true,
    // The map opens in live 3D (owner, 9 December); Layout is one tap away,
    // and a device that cannot draw 3D falls back to it.
    mode = "3d";
  root.dataset.renderer = "layout";
  toggle.setAttribute("aria-pressed", "true");
  toggle.title = "Switch to Layout";
  const live = () => Boolean(graphics && mode === "3d");
  function fallback() {
    unavailable = true;
    graphics?.dispose();
    graphics = undefined;
    root.dataset.renderer = "layout";
    setMode("layout");
    toggle.disabled = true;
    toggle.title = "Live 3D is unavailable on this device";
  }
  // The visitor's choice of 3D stands while the drawing is away; the flat map
  // takes its place until it is back.
  function lost() {
    if (++losses >= LOST_DRAWING.limit) return fallback();
    suspend();
    camera().redraw();
    setTimeout(awaken, LOST_DRAWING.wait);
  }
  function queueDraw() {
    if (
      !live() ||
      !frameView?.projection ||
      !intersecting ||
      document.hidden ||
      rendering
    )
      return;
    rendering = requestAnimationFrame(draw);
  }
  function draw(time) {
    rendering = 0;
    if (
      !live() ||
      !intersecting ||
      document.hidden ||
      !root.getClientRects().length
    )
      return;
    const moving = !motion.matches;
    if (!moving || time - lastDraw >= 31 || svg.dataset.moving === "true") {
      const dt =
        moving && lastDraw ? Math.min(0.1, (time - lastDraw) / 1000) : 0;
      lastDraw = time;
      try {
        graphics.draw(
          frameView.projection,
          frameView.metres,
          selection().slug,
          dt,
          selection().interior,
        );
        root.dataset.renderer = "webgl";
        showInteriorStatus();
      } catch {
        fallback();
      }
    }
    if (moving) queueDraw();
  }
  function showInteriorStatus() {
    const slot = get("[data-interior-status]");
    if (!slot) return;
    const status = live() ? graphics.floorStatus : undefined;
    if (slot.dataset.state === status) return;
    slot.dataset.state = status ?? "";
    slot.replaceChildren();
    if (status === "loading") slot.textContent = "Loading the 3D floor…";
    if (status === "unavailable") {
      const retry = node("button", "Retry 3D floor");
      retry.type = "button";
      retry.onclick = () => graphics?.retryFloor();
      slot.append(node("p", "The 3D floor could not load."), retry);
    }
  }
  function stopDrawing() {
    cancelAnimationFrame(rendering);
    rendering = 0;
    lastDraw = 0;
  }
  function awaken() {
    if (
      !enabled ||
      !intersecting ||
      document.hidden ||
      mode !== "3d" ||
      unavailable
    )
      return;
    if (graphics) {
      queueDraw();
      return;
    }
    if (loading || !options) return;
    loading = import("./map-aerial.js")
      .then(({ mapAerial }) => {
        if (!enabled || !intersecting || document.hidden || mode !== "3d")
          return;
        graphics = mapAerial(root, { ...options, onChange: queueDraw }, lost);
        camera().resize();
        camera().paint();
      })
      .catch(fallback)
      .finally(() => (loading = undefined));
  }
  function setMode(next) {
    mode = next;
    toggle.setAttribute("aria-pressed", String(mode === "3d"));
    toggle.title = mode === "3d" ? "Switch to Layout" : "Switch to live 3D";
    if (!live()) {
      root.dataset.renderer = "layout";
      graphics?.hide();
      stopDrawing();
    }
    camera().redraw();
    awaken();
    showInteriorStatus();
  }
  toggle.onclick = () => setMode(mode === "3d" ? "layout" : "3d");
  new IntersectionObserver((entries) => {
    // Out of view and back within a frame comes as two entries, newest last.
    intersecting = entries.at(-1).isIntersecting;
    if (intersecting) awaken();
    else {
      stopDrawing();
      // Never retain an authenticated scene after the visitor closes the atlas.
      if (!root.getClientRects().length && graphics) {
        graphics.dispose();
        graphics = undefined;
        root.dataset.renderer = "layout";
        camera().paint();
      }
    }
  }).observe(root);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stopDrawing();
    else awaken();
  });
  motion.addEventListener("change", queueDraw);

  function suspend() {
    stopDrawing();
    graphics?.dispose();
    graphics = undefined;
    root.dataset.renderer = "layout";
  }
  return {
    live,
    get mode() {
      return mode;
    },
    configure(settings) {
      options = { ...settings, fetchFloor };
      awaken();
    },
    setEnabled(value) {
      enabled = value;
      if (enabled) awaken();
      else suspend();
    },
    show(projection, metres) {
      frameView = { projection, metres };
      queueDraw();
    },
    awaken,
    suspend,
  };
}
