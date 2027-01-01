import { liveSite } from "./live-site.js";
import { sectionRegisters } from "./section-register.js";
import { createCampusExplorer } from "./campus-explorer.js";
import { createParkDrawing } from "./campus-drawing.js";
import { visitorCard } from "../core/identity.js";
import { floorCode } from "../shared/campus.js";
import { freeUntilText } from "../shared/free-time.js";
import { LINKS } from "../shared/process.js";
import { createMapPlaces } from "./map-places.js";
import { createNextStep } from "./next-step.js";
import { regionalRoute } from "../shared/region-road.js";
import { createAccess } from "./access.js";
import { createBuy } from "./buy.js";
import { createFigure } from "./figure.js";
import { ADDONS } from "../shared/addons.js";
import { createRideBar } from "./ride-bar.js";
import { createHud, createMapMarkers } from "./hud.js";
import { createProfile } from "./profile.js";
import { createLanding } from "./landing.js";
import { visitCluster, visitPath } from "../core/visit-clusters.js";
import { createLandingAccount } from "./landing-account.js";
import { createObjectMenu } from "./object-menu.js";
import { bindMinimapTap } from "./minimap-tap.js";
const $ = (s) => document.querySelector(s),
  html = (tag, txt, cl) => {
    const n = document.createElement(tag);
    if (txt != null) n.textContent = txt;
    if (cl) n.className = cl;
    return n;
  };
// `site` is the campus the atlas and maps show; `setSite` moves them to the
// campus a car has brought the visitor to.
export function createUI(cb, entrance, preview) {
  const here = liveSite(entrance),
    site = here.view;
  const floorOf = (id) => site.floor(id);
  let open = false,
    state = null,
    doorTravel = false,
    firstVisit = false,
    regionalTravel = false,
    nextStep = false,
    atlasAllowed = false,
    cartAllowed = false;
  const desk = $("#desk"),
    world = $("#world"),
    atlas = $("#atlas"),
    radar = $("#radar"),
    miniButton = $("#open-minimap"),
    mini = $("#mini-map"),
    miniDrawing = createParkDrawing(),
    miniMarkers = createMapMarkers(),
    atlasMarkers = createMapMarkers(true),
    mapStatus = $("#map-status"),
    tripFeedback = $("#trip-feedback"),
    tripStatus = $("#trip-status"),
    tripProgress = $("#trip-progress");
  let register,
    catalogueRequest,
    registerFailed = false,
    miniFrame,
    miniRegional,
    tripDestination;
  function loadRegister() {
    if (site.slug === "park" || register || catalogueRequest) return;
    registerFailed = false;
    catalogueRequest = cb
      .catalogue(site.slug, AbortSignal.timeout(10000))
      .then((siteData) => {
        if (siteData.slug !== site.slug) throw Error("Wrong campus register");
        const floors = siteData.buildings.flatMap(
          (building) => building.floors,
        );
        register = new Map(
          floors
            .filter(
              (floor) =>
                floor.register && floorOf(floor.id)?.address === floor.address,
            )
            .map((floor) => [floor.id, floor]),
        );
      })
      .catch(() => {
        registerFailed = true;
      })
      .finally(() => {
        catalogueRequest = null;
        places.refresh();
        if (hud.infoOpen()) info();
      });
    places.refresh();
    if (hud.infoOpen()) info();
  }
  function loadSection(floor, options) {
    const record = register?.get(floor.id);
    if (record) {
      const panels = sectionRegisters(record, options);
      if (panels.length === 1) return panels[0];
      const all = html("div");
      all.append(...panels);
      return all;
    }
    if (catalogueRequest)
      return html("p", "Loading section register…", "muted");
    const unavailable = registerFailed || register;
    const group = html("div"),
      retry = html(
        "button",
        unavailable ? "Try again" : "Load section register",
      );
    retry.type = "button";
    retry.onclick = () => {
      register = undefined;
      loadRegister();
    };
    if (unavailable)
      group.append(html("p", "The section register is unavailable.", "muted"));
    group.append(retry);
    return group;
  }
  const callCart = $("#call-cart"),
    cartState = $("#cart-state");
  function cartStatus() {
    const bus = state?.shuttle;
    if (!bus) return;
    // On a trip to another campus the map's own line already says it.
    const message = state.regional ? "" : bus.status || "";
    if (cartState.textContent !== message) cartState.textContent = message;
    callCart.disabled = bus.riding || Boolean(state.regional);
    $("#return-landing").disabled = bus.riding;
    $("#clear-route").hidden = !state.waypoint;
  }
  callCart.onclick = () => cb.callCart();
  // The visitor's own figure, chosen from the ID card inside (request 223).
  const figure = createFigure({
    onChange: (avatar) => cb.setAvatar(avatar),
    onOpen: () => cb.rest(),
  });
  // What floats over the park: where you are, Help and Sign out.
  const profile = createProfile({
    profile: cb.profile,
    log: cb.profileLog,
    flush: cb.flushLog,
    here: cb.stay,
  });
  const hud = createHud({
    notices: cb.notices,
    signOut: () => {
      account.remember(false);
      return cb.logout();
    },
    changeFigure: () => figure.open(),
    changeView: () => cb.toggleView(),
    openProfile: () => profile.open(),
    firstStep: cb.firstStep,
    onOpen: () => cb.rest(),
    onInfo: () => {
      info();
      if (state?.floor) loadRegister();
    },
  });
  // What this visitor has of the park's add-ons; a session that says nothing
  // about add-ons has them all.
  const has = (session, addon) =>
    !session?.addons || session.addons.includes(addon);
  // The first page, and the dialog its Sign in buttons open.
  const buy = createBuy({
    campus: site,
    api: {
      register: (person) => cb.register(person),
      login: (person) => cb.login(person),
      pay: (order) => cb.pay(order),
      quote: (plan, coupon) => cb.quote(plan, coupon),
      request: (id) => cb.payRequest(id),
      session: () => cb.session(),
    },
    enter: (session) =>
      visitCluster(location.pathname)
        ? cb.enterWorld(session)
        : location.assign(visitPath()),
  });
  const landing = createLanding({
    buy: (plan) => buy.open(plan),
    selling: () => buy.selling(),
    campus: site,
  });
  const account = createLandingAccount({
    session: cb.session,
    profile: () => {
      location.href = "/profile";
    },
    logout: () => cb.logout(),
  });
  // The page opens on the landing page: show who is signed in, if anyone.
  account.refresh();
  const places = createMapPlaces({
    site,
    markers: atlasMarkers,
    has: () => ({
      transfers: atlasAllowed && explorer.processLinks,
    }),
    grants: () => state?.grants ?? [],
    section: loadSection,
    choose: (id) => explorer.selectFloor(id),
    setWaypoint: cb.setWaypoint,
    follow: (process) => next.follow(process),
    passed: (id) => next.passed(id),
    where: () => "You are at " + (state?.location ?? "the gate"),
  });
  const next = createNextStep({
    site,
    links: LINKS,
    // From inside the car, the car goes there.
    go: (id, signal) =>
      state?.shuttle?.riding
        ? cb.rideTo(site.floor(id).division, id)
        : cb.goToDoor(id, signal),
    stop: cb.stopWalk,
    car: { serves: cb.carServes, take: cb.takeCar, board: cb.boardCar },
    scan: cb.scanCard,
    enter: cb.walkIn,
    openMap: () => cb.toggleMap(),
  });
  const explorer = createCampusExplorer({
    home: $("#home-map"),
    atlas: $("#atlas-map"),
    site,
    preview,
    catalogue: cb.catalogue,
    fetchFloor: cb.floorModel,
    canViewFloor: (id) => state?.grants.includes(id) ?? false,
    places,
    doorTravel: () => doorTravel && atlasAllowed,
    goToDoor: cb.goToDoor,
    riding: () => Boolean(state?.shuttle?.riding),
    rideTo: cb.rideTo,
    travelCampus: cb.travelCampus,
    cancelCampusTravel: cb.cancelCampusTravel,
    onViewChange: (mode, metresPerPixel, projection, box) => {
      if (Number.isFinite(metresPerPixel)) {
        atlasMarkers.scale(metresPerPixel);
        atlasMarkers.project(
          projection
            ? (x, z) => {
                const p = projection.project(
                  x + site.origin.x,
                  0,
                  z + site.origin.z,
                );
                return (
                  p && [
                    box[0] + p[0] * metresPerPixel - site.origin.x,
                    box[1] + p[1] * metresPerPixel - site.origin.z,
                  ]
                );
              }
            : undefined,
        );
      }
      renderMini(mode);
    },
  });
  new ResizeObserver(() => renderMini()).observe(mini);
  // The right-click menu; closing it hands the keys back to the park.
  const objectMenu = createObjectMenu({
    onClose: () => $("#world canvas")?.focus({ preventScroll: true }),
  });
  // What a card reader answered: a note when let in, a dialog when refused.
  const access = createAccess({
    notices: cb.notices,
    floorOf: (id) => site.floor(id),
    campus: site,
    pay: (order) => cb.pay(order),
    quote: (plan, coupon) => cb.quote(plan, coupon),
    status: (floor) => cb.payStatus(floor),
    onGranted: (floors) => cb.granted(floors),
    onOpen: () => cb.rest(),
  });
  const rideBar = createRideBar({
    control: (key) => cb.cartControl(key),
    exit: () => cb.exitCart(),
  });
  $("#unstuck").onclick = () => cb.unstuck();
  $("#return-landing").onclick = () => cb.walkToLanding();
  const yardKey = () => {
    const yards = site.facilities.map((yard) => yard.en);
    $("#yard-key").textContent = yards.length ? yards.join(", ") + "." : "";
    $("#yard-key-title").hidden = !yards.length;
  };
  yardKey();
  const key = $("#map-key"),
    keyButton = $("#map-key-open");
  function showKey(shown) {
    const within = key.contains(document.activeElement);
    key.hidden = !shown;
    keyButton.setAttribute("aria-expanded", String(shown));
    if (!shown && within) keyButton.focus({ preventScroll: true });
  }
  // Escape puts the options away first, and only then the whole atlas.
  atlas.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || key.hidden) return;
    event.preventDefault();
    event.stopPropagation();
    showKey(false);
  });
  keyButton.onclick = () => showKey(key.hidden);
  atlas.addEventListener("pointerdown", (event) => {
    if (!key.contains(event.target) && !keyButton.contains(event.target))
      showKey(false);
  });
  $("#reveal").onclick = () => {
    const p = $("#password"),
      b = $("#reveal");
    p.type = p.type === "password" ? "text" : "password";
    b.textContent = p.type === "password" ? "Show" : "Hide";
    b.setAttribute("aria-label", b.textContent + " password");
  };
  function error(msg) {
    // The message belongs to the sign-in form, which waits in its dialog.
    if (msg) landing.reopen();
    $("#error").textContent = msg;
    $("#error").hidden = !msg;
  }
  $("#signin").onsubmit = async (e) => {
    e.preventDefault();
    error("");
    const b = $("#enter");
    b.disabled = true;
    b.firstChild.textContent = landing.joining()
      ? "Making your account… "
      : "Checking pass… ";
    try {
      const ask = landing.joining() ? cb.register : cb.login,
        s = await ask(Object.fromEntries(new FormData($("#signin"))));
      account.show(s);
      landing.close();
      if (visitCluster(location.pathname)) return await cb.enterWorld(s);
      hud.toast(
        `Signed in as ${s.name || s.username}. Choose Visit park, Library or Status.`,
      );
    } catch (ex) {
      error(ex.message || "The visitor desk is unavailable.");
    } finally {
      b.disabled = false;
      landing.settle();
    }
  };
  bindMinimapTap(miniButton, () => cb.toggleMap());
  $("#closemap").onclick = () => cb.toggleMap();
  $("#clear-route").onclick = () => cb.setWaypoint(null);
  // On the road the tile follows the visitor, close enough to read, rather
  // than showing every campus at once. Design values: the share of the
  // region's width the tile shows, and the least it shows, in metres.
  const MINI_ROAD = { share: 0.2, least: 900 };
  function roadFrame() {
    const you = state?.player ?? { x: 0, z: 0 },
      w = Math.max(MINI_ROAD.least, miniDrawing.world[2] * MINI_ROAD.share),
      h = w * 0.75;
    return [you.x + site.origin.x - w / 2, you.z + site.origin.z - h / 2, w, h];
  }
  // The trip's two campuses keep their coded pins on the tile.
  function markEnds() {
    for (const node of mini.querySelectorAll("[data-route-end]"))
      node.removeAttribute("data-route-end");
    for (const slug of [site.slug, tripDestination])
      if (slug)
        mini
          .querySelector(`[data-campus="${slug}"]`)
          ?.setAttribute("data-route-end", "");
  }
  function followMini() {
    const next = roadFrame();
    if (Math.hypot(next[0] - miniFrame[0], next[1] - miniFrame[1]) < 8) return;
    miniFrame = next;
    mini.setAttribute("viewBox", miniFrame.join(" "));
    renderMini(miniMode);
  }
  let miniMode;
  function renderMini(mode) {
    if (mode) miniMode = mode;
    if (miniButton.hidden || radar.hidden) return;
    const regional = onRegionalRoad();
    if (!miniFrame || miniRegional !== regional) {
      miniRegional = regional;
      miniDrawing.mount(mini, {
        compactSite: regional ? undefined : site.slug,
      });
      miniFrame = regional ? roadFrame() : miniDrawing.frame(site.slug);
      mini.setAttribute("viewBox", miniFrame.join(" "));
      miniDrawing.setOverlay(site.slug, miniMarkers.group);
      markEnds();
    }
    const width = mini.clientWidth || 1,
      height = mini.clientHeight || 1,
      metresPerPixel = Math.max(miniFrame[2] / width, miniFrame[3] / height);
    miniDrawing.setView(
      metresPerPixel,
      mode === "3d" || mode === "layout" ? mode : explorer.mode,
      miniFrame,
    );
    miniMarkers.scale(metresPerPixel);
  }

  function onRegionalRoad() {
    const phase = state?.regional?.phase;
    return phase === "road" || phase === "arrival";
  }

  function updateTrip() {
    const trip = state?.regional,
      enabled = regionalTravel && atlasAllowed && cartAllowed,
      onRoad = onRegionalRoad(),
      destination = trip?.destination;
    if (tripDestination !== destination) {
      tripDestination = destination;
      const route = destination ? regionalRoute(site.slug, destination) : null;
      const points = route?.points.map(({ x, z }) => ({
        x: x - site.origin.x,
        z: z - site.origin.z,
      }));
      miniMarkers.regionalRoute(points);
      atlasMarkers.regionalRoute(points);
      markEnds();
    }
    explorer.travelState(trip, enabled);
    if (!open && miniRegional !== onRoad) renderMini();
    tripFeedback.hidden = !trip || open;
    if (!trip) return;
    if (tripStatus.textContent !== trip.status)
      tripStatus.textContent = trip.status;
    tripProgress.hidden = !onRoad;
    if (tripProgress.max !== trip.total) tripProgress.max = trip.total;
    tripProgress.value = trip.distance;
  }

  function updateMap() {
    if (!state) return;
    // Only what is going on: where the visitor is stands under the name.
    const message =
      state.regional?.status ||
      (state.waypoint ? "Walking to " + floorCode(state.waypoint) : "");
    if (mapStatus.textContent !== message) mapStatus.textContent = message;
    if (open) atlasMarkers.update(state);
    else if (!miniButton.hidden) {
      miniMarkers.update(state);
      if (miniRegional) followMini();
    }
  }

  function locationText() {
    const floor = floorOf(state?.floor),
      building = site.building(floor?.division ?? state?.division),
      location = state?.location || "Gate";
    return {
      short:
        floor && building
          ? building.code + " · " + floor.code
          : building?.code || location,
      full: floor ? floor.code + " · " + floor.name : location,
    };
  }

  function info() {
    const floor = floorOf(state?.floor),
      lesson = $("#visitor-lesson");
    $("#visitor-campus").textContent = site.name;
    $("#visitor-location").textContent = locationText().full;
    lesson.replaceChildren();
    if (!floor) {
      lesson.append(
        html("p", "Choose a floor in the atlas to see what takes place there."),
      );
      return;
    }
    if (!floor.section) {
      lesson.append(
        html(
          "p",
          "Select the floor in the atlas to trace inputs, outputs and the next process.",
        ),
      );
      return;
    }
    lesson.append(loadSection(floor));
  }

  function updateLocation() {
    const address = $("#address"),
      { short, full } = locationText();
    if (
      address.title === full &&
      address.querySelector(".short").textContent === short
    )
      return;
    address.querySelector(".short").textContent = short;
    address.querySelector(".full").textContent = full;
    address.title = full;
  }
  return {
    error,
    // A car has brought the visitor to another campus of the same park: the
    // maps, the panel and the register now describe that campus.
    setSite(destination) {
      if (destination === here.current) return;
      here.set(destination);
      register = catalogueRequest = tripDestination = undefined;
      // The tile is drawn again for this campus the next time it shows.
      miniRegional = undefined;
      registerFailed = false;
      yardKey();
      next.moved();
      places.campusChanged();
    },
    travelMessage: (message) => hud.toast(message),
    say: (message) => hud.toast(message),
    // What to do next, told what the visitor has seen and just did.
    next,
    // A step of the first-minute guide the visitor has just done.
    guide: (step) => hud.step(step),
    // The step of the visitor centre's check-in to do now, or nothing.
    visitStep: (step) => hud.visit(step),
    // The receptionist's tray was collected: say what was handed over.
    kitIssued() {
      hud.toast(
        "Reception issued your visitor card and ear defenders. Wear the ear defenders on production floors.",
      );
      hud.step("kit");
    },
    showLogin() {
      account.refresh();
      next.stop();
      places.reset();
      open = false;
      state = null;
      access.close();
      objectMenu.close(false);
      hud.hide();
      atlasAllowed = false;
      cartAllowed = false;
      miniButton.hidden = true;
      updateTrip();
      desk.hidden = false;
      explorer.mount(false);
      world.hidden = atlas.hidden = radar.hidden = true;
      $("#password").value = "";
    },
    avatar: () => figure.avatar(),
    // Something the visitor reached for is an add-on they do not have.
    addonNeeded(id) {
      const addon = ADDONS.find((item) => item.id === id);
      hud.toast(
        `${addon?.title ?? "That"} is an add-on. It can be bought on the first page.`,
      );
    },
    access: (event, session) =>
      access.read(event, session, visitorCard(session)),
    setFeatures(features, render = {}) {
      doorTravel = features?.["go-to-door"] === true;
      firstVisit = features?.["first-visit"] === true;
      regionalTravel = features?.["regional-travel"] === true;
      access.setFeatures(features);
      landing.setFeatures(features);
      explorer.setEnabled(features?.["campus-map"] !== false);
      explorer.setProcessLinks(features?.["campus-process-links"] === true);
      explorer.configureGraphics({ render, trucks: features?.trucks === true });
      miniButton.hidden = !atlasAllowed || !explorer.enabled;
      nextStep = features?.["next-step"] === true;
      places.refresh();
      updateTrip();
      renderMini();
    },
    askSignIn: () => landing.open(),
    setPlatform: (platform) => landing.setPlatform?.(platform),
    setOffer(offer) {
      access.setOffer(offer);
      buy.setOffer(offer);
      landing.setOffer(offer, site);
    },
    // The menu on a thing in the park, or none: see object-menu.js.
    menu(spec, choose) {
      if (spec) objectMenu.open(spec, choose);
      else objectMenu.close(false);
    },
    menuBusy: () => objectMenu.busy(),
    // The park's colour table: before sign-in a visitor's card is the default.
    setCards(cards) {
      figure.issue(cards?.visitor);
    },
    // What a click where the mouse rests would do, in a few words; or nothing.
    prompt(text) {
      const slot = $("#prompt");
      slot.hidden = !text;
      if (text) slot.textContent = text;
    },
    showWorld(session, { guide = true } = {}) {
      // The pass changed while the map was open: the map closes first.
      if (open) cb.toggleMap();
      account.remember(true);
      landing.close();
      buy.close();
      buy.reset(session?.username);
      hud.show({ guide: guide && firstVisit });
      desk.hidden = atlas.hidden = true;
      world.hidden = radar.hidden = false;
      // The visitor's own ID card, beside the radar.
      const card = visitorCard(session),
        slot = $("#id-card");
      figure.issue(card);
      slot.hidden = false;
      slot.querySelector(".id-chip").style.background = card.colour;
      slot.querySelector("b").textContent = card.name;
      slot.querySelector("small").textContent =
        card.label + " · " + card.detail;
      hud.account(`${card.name} · ${card.label} · ${card.detail}`);
      // What the visitor does not have is not shown.
      atlasAllowed = has(session, "atlas");
      cartAllowed = has(session, "cart") && Boolean(site.carts);
      miniButton.hidden = !atlasAllowed || !explorer.enabled;
      callCart.hidden = !cartAllowed;
      updateTrip();
      if (state) updateMap();
      renderMini();
      if (session?.freeUntil)
        slot.querySelector("small").textContent =
          `All floors free until ${freeUntilText(session.freeUntil)}`;
      next.start({
        grants: session.grants,
        enabled: nextStep,
        travel: doorTravel && atlasAllowed,
        map: atlasAllowed && explorer.enabled,
      });
      slot.title = `${card.label} · ${card.detail}. Click for your figure, Help and Sign out.`;
    },
    showMap(v, s, floor) {
      if (!v) explorer.suspend();
      showKey(false);
      next.forget();
      open = v;
      state = s;
      atlas.hidden = !v;
      radar.hidden = v;
      hud.cover(v);
      updateTrip();
      if (v) {
        explorer.mount(true);
        explorer.setOverlay(site.slug, atlasMarkers.group);
        // The map opens at the place asked for, else where the visitor is.
        if (floor) explorer.selectFloor(floor);
        else if (onRegionalRoad()) explorer.overview();
        else explorer.focusSite(site.slug);
        cartStatus();
        loadRegister();
        places.draw();
        updateMap();
        $("#closemap").focus();
      } else {
        renderMini();
        updateMap();
      }
    },
    update(s) {
      const changedFloor = state?.floor !== s.floor;
      state = s;
      if (open) explorer.refreshAccess();
      rideBar.update(s.shuttle, s.regional);
      $("#unstuck").hidden = !s.stuck || Boolean(s.shuttle?.riding);
      updateLocation();
      updateTrip();
      updateMap();
      if (open) cartStatus();
      if (changedFloor && hud.infoOpen()) {
        info();
        if (s.floor) loadRegister();
      }
    },
  };
}
