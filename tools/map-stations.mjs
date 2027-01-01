import { Object3D } from "three";
import { floorDetail } from "../server/floors.js";
import { registerSections } from "../server/register-sections.js";
import { FLOORS } from "../shared/campus.js";
import { stationSpec } from "../shared/station-forms.js";
import { FORMS } from "../src/machines.js";
import { stationLayout } from "../src/station-layout.js";
import { PRESENTATIONS } from "../src/presentations.js";

// Read the installed envelopes by running the same model recipes with drawing
// calls suppressed. This runs in Vite's Node process, never in the map.
export function measureStation(floor, index) {
  const spec = stationSpec(floor, index);
  let bounds;
  const parts = {
    floor,
    spec,
    envelope(width, height, depth, options = {}) {
      bounds = { width, height, depth, ...options };
    },
    moving(x, y, z, _update, build) {
      build(probe);
      const pivot = new Object3D();
      pivot.position.set(x, y, z);
      return pivot;
    },
  };
  const noop = () => {};
  const probe = new Proxy(parts, {
    get: (object, key) => (key in object ? object[key] : noop),
  });
  const model = FORMS[spec.key];
  const [build, ...args] = Array.isArray(model) ? model : [model];
  build(probe, args);
  if (!(bounds?.width > 0 && bounds.depth > 0))
    throw Error(`No installed envelope for ${floor.address} / ${spec.title}`);
  return bounds;
}

export function mapStationData() {
  const byTemplate = {};
  const programmes = {};
  const registerNames = {};
  for (const floor of FLOORS) {
    const detail = floorDetail(floor.id);
    // Every section on the floor, for a shed several sections share.
    const sections = registerSections(floor);
    if (sections.length)
      registerNames[floor.id] = sections
        .flatMap((s) => [...(s.machines ?? []), ...(s.equipment ?? [])])
        .map(({ name }) => name);
    if (detail.fitOut) {
      programmes[floor.id] = {
        name: "fit-out",
        equipment: detail.equipment,
        stations: detail.fitOut.stations,
      };
      continue;
    }
    if (detail.programme) {
      programmes[floor.id] = {
        name: detail.programme,
        equipment: detail.equipment,
      };
      continue;
    }
    if (byTemplate[floor.template]) continue;
    const sizes = detail.equipment.map((_, index) =>
      measureStation(detail, index),
    );
    byTemplate[floor.template] = stationLayout(detail, sizes).map(
      ({ id, title, x, z, width, depth, offsetX, offsetZ }) => ({
        id,
        title,
        x: x + offsetX,
        z: z + offsetZ,
        width,
        depth,
      }),
    );
  }
  // The halls the home page shows, so it opens them without asking the server.
  const halls = Object.fromEntries(
    Object.values(PRESENTATIONS).map(({ hall }) => [hall, floorDetail(hall)]),
  );
  return { byTemplate, programmes, registerNames, halls };
}
