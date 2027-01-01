import { createFloorEntryRegister } from "../core/floor-entry-register.js";
import { createVisitorCentreJourney } from "../core/visitor-centre-journey.js";
import { WORLD } from "../core/world.js";
import { siteOf } from "../shared/site.js";
import { createFloorRegisterDialog } from "./floor-register-dialog.js";
import { api } from "./park-api.js";
import { createCampusGuide } from "../core/campus-guide.js";
import { createVisitGuide } from "./visit-guide.js";

const HOST_REPLY_TIMEOUT_MS = 10000;

// A trip can replace the scene without ending this visitor's check-in.
export function startVisitorCheckin(
  visitor,
  { site = siteOf(WORLD.arrival.slug), rest, notices, session },
) {
  const controller = new AbortController();
  const { signal } = controller;
  const floors = site.floors.filter(
    (f) =>
      site.building(f.division)?.line?.visitor &&
      f.doorPost?.fixtures?.some(({ form }) => form === "register"),
  );
  const register = createFloorEntryRegister({ floors, visitor, signal });
  let dialog,
    activePass,
    off = [];
  function detach() {
    for (const stop of off) stop();
    off = [];
    dialog?.close();
  }
  const journey = createVisitorCentreJourney({
    visitor,
    signal,
    async askHost() {
      const { decision } = await api(
        "visitor-checkin/host",
        undefined,
        AbortSignal.any([signal, AbortSignal.timeout(HOST_REPLY_TIMEOUT_MS)]),
      );
      return decision;
    },
  });
  const guide = createCampusGuide({
    campus: site,
    hasGuide: !session?.addons || session.addons.includes("guide"),
    canVisit: (floorId) =>
      !floorId || !session?.grants || session.grants.includes(Number(floorId)),
    onChange: (event) => {
      activePass?.update?.(journey.state(), { guideEvent: event });
    },
  });
  return {
    journey,
    guide,
    floorRegister: {
      has: register.has,
      rows: register.rows,
      presentation: register.presentation,
      listen: register.listen,
      open(floor, marks) {
        if (!register.has(floor)) return;
        dialog ??= createFloorRegisterDialog(register, rest, notices);
        dialog.open(floor, marks);
      },
    },
    attach(park, pass, showStep = () => {}) {
      if (signal.aborted) return;
      detach();
      activePass = pass;
      pass.update(journey.state());
      off = [
        park.on("door:crossed", register.crossed),
        park.on("door:interrupted", register.interrupted),
        park.on("visitor:journey", () => {
          const progress = journey.state();
          pass.update(progress, {
            readBriefing: progress.records.at(-1)?.id === "briefing",
          });
        }),
        createVisitGuide({
          journey,
          on: park.on,
          floors: floors.map(({ id }) => id),
          use: park.useFixture,
          show: showStep,
        }),
      ];
    },
    detach,
    end() {
      detach();
      activePass = undefined;
      dialog?.dispose();
      dialog = undefined;
      controller.abort();
    },
  };
}
