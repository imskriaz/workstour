import { createVisitNotices } from "./visit-notices.js";
import "./style.css";
import "./polish.css";
import "./campus-explorer.css";
import "./map-panel.css";
import "./atlas.css";
import "./park-bars.css";
import "./profile.css";
import "./floor-register.css";
import "./landing.css";
import "./entry.css";
import { createUI } from "./ui.js";
import { followVisit } from "./next-step.js";
import { siteOf } from "../shared/site.js";
import { checkedSession, createCampusArrival } from "./campus-arrival.js";
import { keepPlace, savedPlace } from "./last-place.js";
import { visitEntry } from "./visit-entry.js";
import { visitCluster, visitPath } from "../core/visit-clusters.js";
import { CAMPUSES, FLOORS } from "../shared/campus.js";
import { adaptRender } from "../core/quality.js";
import { createFreeWatch } from "./free-watch.js";
import { startVisitorCheckin } from "./visitor-checkin.js";
import { createPracticePass } from "./practice-pass.js";
import { createVisitLog } from "./visit-log.js";
import { createFeedbackFlyout } from "./feedback-flyout.js";
import { mountSupportWidget } from "./support-widget.js";
import { offerInstall } from "./install-app.js";
import { openPage, openPark } from "./brand-mark.js";
import { syncFooterYear } from "./site-footer.js";
import { api } from "./park-api.js";
let park = null,
  visitLog = null,
  checkinSession = null,
  visitor = null,
  tripCheck,
  render = {},
  cards;
offerInstall();
openPage();
syncFooterYear();
const host = document.querySelector("#world");
const auditEntry = import.meta.env.MODE === "audit";
const { query, continuing, preview, fixtureEntry, entrance, linkedFloor } =
  visitEntry(location.search, auditEntry);
let site = entrance;
const notices = createVisitNotices();
const actions = {
  notices,
  login: ({ username, password }) => api("login", { username, password }),
  register: (person) => api("register", person),
  session: () => api("session"),
  catalogue: (slug = site.slug, signal) =>
    api("campuses/" + slug, undefined, signal),
  floorModel: (id, signal) => api("floors/" + id, undefined, signal),
  enterWorld: async (s, ride) => {
    const opened = openPark();
    try {
      await configuration;
      const { engine } = await import("./engine.js");
      const regionalArrival = Boolean(ride),
        resume =
          ride || fixtureEntry || !keepsPlace
            ? null
            : await savedPlace(api, s, { home: entrance.slug, regionalTravel }),
        start =
          ride || fixtureEntry ? site : siteOf(resume?.slug ?? entrance.slug);
      if (start.slug !== site.slug) ui.setSite((site = start));
      if (!ride || visitor?.username !== s.username) {
        checkinSession?.end();
        checkinSession = checkin
          ? startVisitorCheckin(s.username, {
              rest: () => park?.readInfo(),
              notices,
              session: s,
            })
          : null;
      }
      host.hidden = false;
      park = engine(
        host,
        site,
        s,
        ui,
        (id) => api("floors/" + id),
        () => {
          leave();
          ui.error("Your pass has expired. Sign in to re-enter.");
        },
        {
          ...render,
          notices,
          avatar: ui.avatar(),
          cards,
          visitorJourney: checkinSession?.journey,
          visitorGuide: checkinSession?.guide,
          floorRegister: checkinSession?.floorRegister,
          groundRun,
          doorTravel,
          // The browser checks of what stands on a floor start at its door.
          // Those of the walk itself ask for it with ?walk.
          straightToDoor: auditEntry && !query.has("walk"),
          regionalTravel,
          regionalArrival,
          rideWith: ride?.rideWith,
          entryPosition:
            fixtureEntry || regionalArrival
              ? undefined
              : { ...site.entryApproach, ...resume?.entry },
          linkedFloor: (ride
            ? site.floors.find(
                (floor) =>
                  floor.code === ride.floorCode && s.grants.includes(floor.id),
              )
            : linkedFloor
          )?.id,
          regionalArrivalHandler: (...trip) => carArrival.arrive(...trip),
          together,
          sound,
          post: (path, body) => api(path, body ?? {}),
          get: (path) => api(path),
          travelCampus: (slug) => actions.travelCampus(slug),
        },
      );
      visitor = s;
      park.on("card:read", (event) => ui.access(event, s));
      park.on("addon:needed", (event) => ui.addonNeeded(event.addon));
      for (const moved of ["ground:chosen", "visitor:walked"])
        park.on(moved, () => ui.guide("walk"));
      park.on("crew:addressed", ({ contact }) => {
        if (contact?.site === "Gate reception") ui.guide("talk");
      });
      park.on("kit:issued", () => ui.kitIssued());
      park.on("map:opened", () => ui.guide("atlas"));
      park.on("floor:entered", () => ui.guide("inside"));
      followVisit(park.on, ui.next);
      if (visitorLog)
        visitLog = createVisitLog({
          on: park.on,
          campus: site.id,
          send: (events) =>
            api("activity", { events }, AbortSignal.timeout(5000)),
        });
      ui.showWorld(s, { guide: !ride && (!auditEntry || query.has("guide")) });
      feedbackFlyout.setInWorld(true);
      checkinSession?.attach(park, practicePass, ui.visitStep);
      freeWatch.start();
      if (visitorLog)
        api("profile")
          .then((me) => visitor === s && ui.next.saw(me.seen))
          .catch(() => {});
      ui.update(park.state());
      host.querySelector("canvas")?.focus();
      if (
        !regionalArrival &&
        linkedFloor &&
        (!s.addons || s.addons.includes("atlas"))
      )
        park.map(true, linkedFloor.id);
      place?.stop();
      place = keepsPlace
        ? keepPlace({ state: () => park?.state(), campus: site.id, api })
        : null;
    } catch (e) {
      console.error("Factory initialization failed:", e);
      leave();
      throw Error(
        /fetch|module|network/i.test(e.message)
          ? "The site files changed or the connection was interrupted. Reload this page and sign in again."
          : "The 3D view could not start. Check that WebGL 2 and graphics acceleration are enabled in this browser.",
        { cause: e },
      );
    } finally {
      // Two frames on, the first picture of the park is on the screen.
      await park?.firstPicture;
      requestAnimationFrame(() => requestAnimationFrame(opened));
    }
  },
  logout: async () => {
    await park?.farewell();
    await place?.end();
    await visitLog?.end();
    visitLog = null;
    await api("logout", {});
    leave();
  },
  profile: () => api("profile"),
  profileLog: (query) => api("profile/log?" + new URLSearchParams(query)),
  flushLog: () => visitLog?.flush(),
  stay: () => visitLog?.here() ?? null,
  toggleMap: () => park?.map(),
  toggleView: () => park?.toggleView(),
  callCart: () => park?.callCart(),
  exitCart: () => park?.exitCart(),
  cartControl: (key) => park?.cartControl(key),
  rideTo: (building, floor) => park?.rideTo(building, floor),
  unstuck: () => park?.unstuck(),
  walkToLanding: () => park?.walkToLanding(),
  setWaypoint: (n) => park?.setWaypoint(n),
  async travelCampus(slug, floorCode, selectionSignal) {
    if (!park || !regionalTravel) return "Regional travel is unavailable.";
    if (tripCheck && !tripCheck.signal.aborted)
      return "Your pass is already being checked.";
    const currentPark = park;
    const check = new AbortController();
    const signal = selectionSignal
      ? AbortSignal.any([check.signal, selectionSignal])
      : check.signal;
    const pending = { signal, abort: () => check.abort() };
    tripCheck = pending;
    try {
      const fresh = await checkedSession(api, pending);
      if (signal.aborted || park !== currentPark) return;
      if (fresh.username !== visitor.username)
        return "Sign in again to continue your visit.";
      if (
        fresh.addons &&
        !["atlas", "cart"].every((addon) => fresh.addons.includes(addon))
      )
        return "The atlas and cart must be on your pass.";
      visitor.grants.splice(0, visitor.grants.length, ...fresh.grants);
      const code = floorCode?.toUpperCase();
      if (code) {
        const campus = CAMPUSES.find((place) => place.slug === slug);
        const floor = campus?.floors.find((id) => FLOORS[id - 1].code === code);
        if (!floor) return "That floor is unavailable at the destination.";
        if (!fresh.grants.includes(floor))
          return "This floor is not on your pass.";
      }
      return park.travelCampus(slug, code);
    } catch (error) {
      if (signal.aborted || park !== currentPark) return;
      return error.status === 401
        ? "Sign in again to continue your visit."
        : "The visitor desk could not check your pass. Try again.";
    } finally {
      if (tripCheck === pending) tripCheck = undefined;
    }
  },
  cancelCampusTravel() {
    tripCheck?.abort();
    park?.cancelCampusTravel();
  },
  async goToDoor(id, signal) {
    const currentPark = park;
    if (!currentPark) return;
    try {
      const fresh = await api(
        "session",
        undefined,
        AbortSignal.any([signal, AbortSignal.timeout(10000)]),
      );
      if (signal.aborted || park !== currentPark) return;
      if (fresh.username !== visitor.username) {
        leave();
        ui.error("Sign in again to continue your visit.");
        return;
      }
      visitor.grants.splice(0, visitor.grants.length, ...fresh.grants);
      if (fresh.addons && !fresh.addons.includes("atlas"))
        return "The atlas is no longer on your pass.";
      return park.goToDoor(id);
    } catch (error) {
      if (signal.aborted || park !== currentPark) return;
      if (error.status === 401) {
        leave();
        ui.error("Your session has ended. Sign in to continue.");
        return;
      }
      return "The visitor desk could not check your pass. Try again.";
    }
  },
  setAvatar: (avatar) => park?.setAvatar(avatar),
  stopWalk: () => park?.stopWalk(),
  carServes: (id) => park?.carServes(id) ?? false,
  takeCar: (id) => park?.takeCar(id),
  boardCar: () => park?.boardCar(),
  scanCard: (id) => park?.scanCard(id),
  walkIn: (id) => park?.walkIn(id),
  firstStep: (name) => park?.firstStep(name),
  rest: () => park?.rest(),
  pay: (order) => api("access/purchase", order),
  quote: (plan, coupon) => api("access/quote", { plan, coupon }),
  payStatus: (floor) => api("access/" + floor),
  payRequest: (id) => api("access/request/" + id),
  // readers ask the same list, and the server has already decided it.
  granted(floors) {
    if (!visitor) return;
    const fresh = floors.filter((floor) => !visitor.grants.includes(floor));
    if (!fresh.length) return;
    visitor.grants.push(...fresh);
    ui.showWorld(visitor);
  },
};
const ui = createUI(actions, entrance, preview);
const practicePass = createPracticePass({ rest: actions.rest });
const freeWatch = createFreeWatch({
  current: () => visitor,
  session: () => api("session"),
  ended(here) {
    ui.showWorld(here, { guide: false });
    ui.say(
      "Your free time on every floor has ended. The sample floors stay free, and a pass opens the rest.",
    );
  },
});
// The visit goes on at the destination in the same page: one park, one map,
// one address.
const carArrival = createCampusArrival({
  api,
  current: () => ({ park, visitor }),
  go(slug, session, ride) {
    freeWatch.stop();
    place = place?.stop();
    visitLog?.end();
    visitLog = null;
    notices.close();
    park.dispose();
    checkinSession?.detach();
    park = null;
    host.replaceChildren();
    site = siteOf(slug);
    ui.setSite(site);
    return actions.enterWorld(session, ride);
  },
  ended() {
    leave();
    ui.error("Your session has ended. Sign in to continue.");
  },
});
function leave() {
  if (visitCluster(location.pathname)) {
    history.replaceState(null, "", "/");
    document.querySelector('link[rel="canonical"]').href =
      location.origin + "/";
  }
  freeWatch.stop();
  place = place?.stop();
  visitLog?.end();
  visitLog = null;
  tripCheck?.abort();
  checkinSession?.end();
  checkinSession = null;
  practicePass.update();
  carArrival.abort();
  notices.close();
  park?.dispose();
  park = null;
  visitor = null;
  host.replaceChildren();
  // The next log-in, perhaps someone else's, starts from the visitor centre.
  ui.setSite((site = entrance));
  feedbackFlyout.setInWorld(false);
  ui.showLogin();
}
const inAppSupport = mountSupportWidget({
  platform: null,
  onFeedback: () => feedbackFlyout.open(),
});
const feedbackFlyout = createFeedbackFlyout({
  getContext: () => ({
    cluster: site?.slug ?? "",
    location: park?.state?.()?.location ?? "",
  }),
  captureScreenshot: () => park?.captureScreenshot?.() ?? null,
  onSupport: () => inAppSupport.open(),
});
let checkin = false,
  groundRun = false,
  doorTravel = false,
  regionalTravel = false,
  together = false,
  sound = true,
  visitorLog = false,
  keepsPlace = false,
  place = null;
const configuration = api("config")
  .then((c) => {
    // The server sends its picture settings; the browser fits them to this device.
    render = c.render
      ? adaptRender(c.render, {
          memory: navigator.deviceMemory,
          threads: navigator.hardwareConcurrency,
        })
      : {};
    cards = c.cards;
    checkin = c.features?.["visitor-checkin"] === true;
    groundRun = c.features?.["ground-run"] === true;
    doorTravel = c.features?.["go-to-door"] === true;
    regionalTravel = c.features?.["regional-travel"] === true;
    together = c.features?.together === true;
    sound = c.features?.sound !== false;
    visitorLog = c.features?.["visitor-log"] === true;
    keepsPlace = c.features?.["last-place"] === true;
    ui.setCards(cards);
    ui.setFeatures(c.features, render);
    ui.setPlatform(c.platform);
    inAppSupport.update(c.platform);
    feedbackFlyout.setEnabled(c.platform?.feedbackEnabled !== false);
    ui.setOffer(c.access);
  })
  .catch(() =>
    ui.error("The visitor desk cannot reach the local factory server."),
  );
window.addEventListener(
  "pagehide",
  () => {
    tripCheck?.abort();
    checkinSession?.end();
    carArrival.abort();
    // An ordinary request would be cut off as the page goes.
    visitLog?.end((events) =>
      navigator.sendBeacon(
        "/api/activity",
        new Blob([JSON.stringify({ events })], { type: "application/json" }),
      ),
    );
    visitLog = null;
    place?.leave();
    notices.close();
    park?.dispose();
  },
  { once: true },
);
window.addEventListener("pageshow", (event) => {
  if (event.persisted && park) window.location.reload();
});

if (location.hash === "#enter" || /^\/app\/?$/.test(location.pathname))
  history.replaceState(null, "", visitPath() + location.search);
const cluster = visitCluster(location.pathname);
if (cluster) {
  document.querySelector('link[rel="canonical"]').href = new URL(
    visitPath(cluster),
    location.origin,
  );
  api("session")
    .then(actions.enterWorld)
    .catch((error) => {
      if (error.status === 401) ui.askSignIn();
      else ui.error(error.message);
    });
} else if (continuing) {
  api("session").then(actions.enterWorld, (error) => {
    if (!auditEntry) return location.replace("/");
    ui.showLogin();
    ui.error(
      error.status === 401 ? "Sign in to continue your visit." : error.message,
    );
  });
}
