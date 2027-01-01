import { mapPanel } from "./map-panel.js";
import { mapRegister } from "./map-register.js";
import { mapVisit } from "./map-visit.js";
import { mapRendering } from "./map-rendering.js";
import {
  mapControls,
  mapPlacePanel,
  mapSelectionText,
  parkSearch,
} from "./map-controls.js";
import {
  CAMPUSES,
  campusById,
  DIVISIONS,
  FLOORS,
  H,
  PUBLIC_CAMPUSES,
} from "../shared/campus.js";
import { createParkDrawing } from "./campus-drawing.js";
import { mapName } from "./map-names.js";
import { campusCenter, createCampusTour } from "./campus-tour.js";

// Landing hero map zooms to campus level (~100 m scale bar) and smoothly
// auto-plays across neighboring campuses until the visitor takes control.
const HERO_TOUR_MPP = 1.56;
import { createMapSearch } from "./map-search-index.js";
import installed from "virtual:map-stations";
import { mapCamera } from "./map-camera.js";
import { placeAt } from "./map-place-at.js";

export function createCampusExplorer({
  home,
  atlas,
  site,
  preview,
  catalogue,
  // What the panel says about this campus: see map-places.js.
  places,
  doorTravel,
  goToDoor,
  // In the car, a place selected on the map is where the car goes.
  riding,
  rideTo,
  travelCampus,
  cancelCampusTravel,
  fetchFloor,
  canViewFloor,
  onViewChange,
}) {
  const root = mapControls();
  const get = (s) => root.querySelector(s),
    svg = get("[data-map-drawing]"),
    content = get("[data-map-content]"),
    actions = get(".map-detail-actions"),
    title = get("[data-map-title]"),
    caption = get("[data-map-caption]"),
    scale = get(".map-scale"),
    minus = get("[data-map-out]"),
    plus = get("[data-map-in]");
  const drawing = createParkDrawing();
  // The compact park is not a public campus; a visitor inside it can still
  // search its own floors.
  const everywhere = createMapSearch(PUBLIC_CAMPUSES, installed),
    nearby = site.slug === "park" && createMapSearch(CAMPUSES, installed),
    search = parkSearch(
      root,
      (query) => (inside && nearby ? nearby : everywhere)(query),
      selectResult,
    );
  let campus,
    building,
    floor,
    equipment,
    inside = false,
    enabled = true,
    processLinks = false,
    ready = false,
    floorAccess = false;
  const details = mapPlacePanel(root, svg);
  const showProcessLinks = () => inside && enabled && processLinks;
  const here = () => inside && campus?.slug === site.slug;
  const homeFrame = drawing.frame(
    PUBLIC_CAMPUSES.find((c) => c.slug === preview)?.slug,
  );
  const interior = () =>
    inside && floor && campus.slug === site.slug && canViewFloor(floor.id)
      ? { campus, building, floor }
      : undefined;
  const elevation = (metres) => {
    const selected = interior();
    return selected
      ? selected.floor.level *
          H *
          Math.min(1, Math.max(0, (0.46 - metres) / 0.28))
      : 0;
  };
  const aerial = mapRendering(root, svg, {
    camera: () => cam,
    selection: () => ({
      slug: campus?.slug ?? site.slug,
      interior: interior(),
    }),
    fetchFloor,
  });
  const visit = mapVisit(actions, {
    site,
    selection: () => ({
      campus,
      building,
      floor,
      inside,
    }),
    canViewFloor,
    doorTravel,
    goToDoor,
    riding,
    rideTo,
    travelCampus,
    cancelCampusTravel,
  });
  const register = mapRegister(
    content,
    catalogue,
    () => ({ campus, floor, allowed: Boolean(interior()) }),
    (record) =>
      drawing.select(campus, building, floor, record, equipment?.stationTitle),
  );
  const tourBtn = document.createElement("button");
  tourBtn.type = "button";
  tourBtn.className = "map-tour-pill";
  tourBtn.hidden = true;
  root.append(tourBtn);
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const tour = createCampusTour({
    campuses: PUBLIC_CAMPUSES,
    poseOf: (c) => (c ? [...campusCenter(c), HERO_TOUR_MPP] : wholePose()),
    now: () => cam.pose,
    show: (pose, c) => (c ? cam.setPose(...pose) : showPose(pose)),
    allowed: () => tourSeen && !inside && enabled,
    changed: ({ active, stop, campus: c, route }) => {
      const place = c
        ? `${stop + 1}/${route.length} ${mapName(c)}`
        : `All ${route.length} campuses`;
      tourBtn.textContent = `${active ? "⏸" : "▶"} ${place}`;
      tourBtn.setAttribute("aria-pressed", String(active));
      tourBtn.setAttribute(
        "aria-label",
        `${active ? "Pause" : "Resume"} campus tour (${c ? mapName(c) : "whole park"})`,
      );
    },
  });
  // The whole park fitted to the map, kept for as long as its size stands.
  let whole = null,
    tourSeen = true;
  function wholePose() {
    const shown = cam.pose;
    cam.frame(drawing.world, false, details.insets);
    whole = cam.pose;
    if (shown.every(Number.isFinite) && ready) cam.setPose(...shown);
    return whole;
  }
  const showPose = (pose) => {
    cam.setPose(...pose);
    if (pose === whole) cam.frame(drawing.world, false, details.insets);
  };
  // Scrolled away, the tour waits where it is.
  new IntersectionObserver((entries) => {
    tourSeen = entries.at(-1).isIntersecting;
    tour.resume();
  }).observe(home);
  const startTour = (options) => {
    if (!inside && enabled) tour.start(options);
  };
  const stopTour = () => tour.pause();
  tourBtn.onclick = () => {
    if (!stopTour()) startTour();
  };
  home.append(root);
  drawing.mount(svg);
  const cam = mapCamera(
    svg,
    drawing.world,
    (metres, box, info) => {
      root.dataset.zoom = String(+info.zoom.toFixed(4));
      minus.disabled = info.min;
      plus.disabled = info.max;
      aerial.show(info.projection, metres);
      drawing.await3d(aerial.coming());
      drawing.setView(
        metres,
        aerial.live() ? "3d" : "layout",
        box,
        info.projection,
      );
      get(".map-compass svg").style.rotate =
        (info.projection?.bearing ?? 0) + "rad";
      const raw = metres * 66,
        base = 10 ** Math.floor(Math.log10(raw)),
        step = raw / base >= 5 ? 5 : raw / base >= 2 ? 2 : 1,
        length = base * step;
      scale.style.minWidth = length / metres + "px";
      scale.textContent =
        length >= 1000 ? length / 1000 + " km" : +length.toPrecision(3) + " m";
      if (ready && inside)
        onViewChange?.(aerial.mode, metres, info.projection, box);
      if (ready && info.manual && !tour.active && search.popup.hidden)
        followZoom(metres, info.point);
    },
    aerial.live,
    elevation,
    details.insets,
    () => {
      stopTour();
    },
  );
  function display() {
    const permitted = interior(),
      text = mapSelectionText(campus, building, floor);
    floorAccess = Boolean(permitted);
    drawing.select(
      campus,
      building,
      permitted?.floor,
      undefined,
      equipment?.stationTitle,
    );
    if (inside) places.chosen(here() ? (floor?.id ?? null) : null);
    if (inside) places.put();
    content.replaceChildren();
    search.input.dataset.location = campus?.slug ?? "";
    root.dataset.level = text.level;
    details.select(campus);
    title.textContent = text.title;
    title.title = text.title;
    // On the visitor's own campus the line says where they stand.
    caption.textContent =
      here() && text.level === "campus" ? places.where() : text.caption;
    svg.setAttribute("aria-label", text.drawingLabel);
    content.append(
      ...mapPanel(
        {
          campus,
          building,
          floor,
          equipment,
          here: here(),
          permitted: floorAccess,
          links: showProcessLinks(),
        },
        { places, canViewFloor, selectFloor },
      ),
    );
    if (floorAccess && floor.section) register.load();
    visit.show();
    // Asking for a scroll position lays out the whole map: only when it moved.
    if (content.childElementCount) content.scrollTop = 0;
  }
  function choose(
    c,
    b,
    f,
    { fit = true, animate = true, focus = false, match } = {},
  ) {
    register.abort();
    campus = c;
    building = b;
    floor = f;
    equipment = match?.type === "equipment" ? match : undefined;
    if (focus || (fit && !c))
      search.select(match?.label ?? (c ? mapName(c) : ""));
    display();
    if (fit)
      cam.frame(drawing.frame(c?.slug, b?.id, !!f), animate, details.insets);
    else if (aerial.mode === "3d") cam.paint();
    if (c) stopTour();
    if (focus && c) title.focus({ preventScroll: true });
  }
  // A chosen result is selected and brought to the middle of the map at
  // the present zoom, at once; no flight in, so its panel is there without
  // waiting. Zooming in stays the visitor's to do.
  function selectResult(match) {
    const { building: b } = match,
      f = match.floor ?? onlyFloor(b);
    choose(match.campus, b, f, {
      fit: false,
      focus: true,
      match,
    });
    const [x, z, w, h] = drawing.frame(match.campus?.slug, b?.id, !!f);
    cam.center(x + w / 2, z + h / 2, true, details.insets);
    visit.ride();
  }
  function selectFloor(id) {
    const selected = FLOORS[id - 1];
    if (!selected) return;
    choose(
      campusById(selected.campus),
      DIVISIONS[selected.division - 1],
      selected,
      {
        focus: true,
      },
    );
  }
  function followZoom(metres, point) {
    const candidates =
      site.slug === "park" && inside ? CAMPUSES : PUBLIC_CAMPUSES;
    let at = placeAt(metres, point, candidates, { building, floor });
    // Between campuses, or too far out to tell them apart, an open floor or
    // hall is put away and the campus stays chosen: its card does not come and
    // go as the zoom changes.
    if (at.outside && !floor) return;
    if (!at.campus) at = { campus };
    const f = at.floor ?? onlyFloor(at.building);
    if (at.campus !== campus || at.building !== building || f !== floor) {
      if (at.campus !== campus)
        search.select(at.campus ? mapName(at.campus) : "");
      choose(at.campus, at.building, f, { fit: false });
    }
  }
  // With the live map switched off the front page has none, and a visitor
  // inside keeps the panel: it is their way to the floors.
  function showDrawing() {
    root.hidden = !enabled && !inside;
    root.toggleAttribute("data-list-only", !enabled);
  }
  // A building of one floor is that floor: a list of one is no choice.
  const oneFloor = (b) => b.first === b.last,
    onlyFloor = (b) => (b && oneFloor(b) ? FLOORS[b.first - 1] : undefined);
  function back() {
    if (floor && !oneFloor(building)) choose(campus, building);
    else if (building) choose(campus);
    else {
      choose();
      svg.focus({ preventScroll: true });
    }
  }
  function activate(t) {
    pick(t);
    visit.ride();
  }
  function pick(t) {
    if (t.dataset.campus)
      choose(
        PUBLIC_CAMPUSES.find((c) => c.slug === t.dataset.campus),
        undefined,
        undefined,
        { focus: true },
      );
    else if (t.dataset.building || t.dataset.pickBuilding) {
      const b =
        DIVISIONS[Number(t.dataset.building || t.dataset.pickBuilding) - 1];
      if (oneFloor(b)) selectFloor(b.first);
      else choose(campusById(b.campus), b, undefined, { focus: true });
    } else if (t.dataset.floorId) selectFloor(Number(t.dataset.floorId));
  }
  root.addEventListener("click", (e) => {
    const t = e.target.closest(
      ".map-target,[data-pick-building],[data-floor-id]",
    );
    if (t) activate(t);
  });
  root.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !e.isComposing) {
      if (search.popup.hidden) return;
      search.input.focus({ preventScroll: true });
      search.close();
      e.preventDefault();
      e.stopPropagation();
    } else if (
      ["Enter", " "].includes(e.key) &&
      e.target.matches(".map-target")
    ) {
      e.preventDefault();
      activate(e.target);
    }
  });
  get("[data-map-back]").onclick = back;
  get("[data-map-overview]").onclick = () => {
    stopTour();
    choose();
  };
  get("[data-map-here]").onclick = () =>
    choose(
      CAMPUSES.find((c) => c.slug === site.slug),
      undefined,
      undefined,
      { focus: true },
    );
  plus.onclick = () => cam.zoomTo(1.6);
  minus.onclick = () => cam.zoomTo(1 / 1.6);
  display();
  cam.resize();
  const useHeroTour = !preview;
  const openTour = () => {
    // Standing still, it shows the whole park and waits to be started.
    startTour({ over: true });
    if (motion.matches) stopTour();
  };
  tourBtn.hidden = !useHeroTour;
  if (useHeroTour) {
    cam.frame(drawing.world, false, details.insets);
    openTour();
  } else {
    cam.frame(homeFrame, false, details.insets);
  }
  ready = true;
  return {
    selectFloor,
    mount(inPark) {
      inside = !!inPark;
      const host = inside ? atlas : home;
      if (root.parentElement !== host) host.append(root);
      get("[data-map-here]").hidden = !inside;
      // In the park the arrow beside the place's name goes back to them all.
      get("[data-map-overview]").hidden = inside;
      showDrawing();
      if (!inside) {
        search.select();
        choose(undefined, undefined, undefined, { fit: false });
        if (useHeroTour) {
          tourBtn.hidden = false;
          openTour();
        } else {
          cam.frame(homeFrame, false, details.insets);
        }
      } else {
        stopTour();
        tourBtn.hidden = true;
        display();
      }
      cam.resize();
      aerial.awaken();
    },
    configureGraphics(options) {
      aerial.configure(options);
    },
    refreshAccess() {
      if (!inside || !floor || floorAccess === Boolean(interior())) return;
      register.abort();
      display();
      cam.paint();
    },
    setEnabled(value) {
      enabled = !!value;
      showDrawing();
      if (!enabled) {
        stopTour();
        search.close();
        register.abort();
        cam.stop();
      }
      aerial.setEnabled(enabled);
    },
    setProcessLinks(value) {
      if (processLinks === value) return;
      processLinks = value;
      if (inside && enabled && floor) {
        register.abort();
        display();
      }
    },
    overview() {
      choose(undefined, undefined, undefined, { animate: false });
    },
    focusSite(slug) {
      const local = CAMPUSES.find((c) => c.slug === slug);
      search.select(local ? mapName(local) : "");
      if (local !== campus || building) choose(local);
    },
    suspend() {
      stopTour();
      visit.reset();
      register.abort();
      cam.stop();
      search.close();
      aerial.suspend();
      drawing.setView(cam.mpp ?? 1, "layout");
    },
    setOverlay(slug, overlay) {
      drawing.setOverlay(slug, overlay);
    },
    travelState: visit.travelState,
    get mode() {
      return aerial.mode;
    },
    get enabled() {
      return enabled;
    },
    get processLinks() {
      return showProcessLinks();
    },
  };
}
