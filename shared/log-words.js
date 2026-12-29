// The visitors' log in words, as their profile, the website and the
// administrator's page all show it.
import { ACTIVITY } from "./activity.js";
import { campusById, FLOORS } from "./campus.js";
import { lasted } from "./say-time.js";

export { lasted, when } from "./say-time.js";

export const campusName = (id) => campusById(id)?.name ?? "";
export const floorName = (id) => {
  const floor = FLOORS[id - 1];
  return floor ? `${floor.code} ${floor.name}` : "";
};
// What was done, and where: "Entered F14 Ring spinning", "Cotton spinning".
export function sentence(entry) {
  const title = ACTIVITY[entry.kind]?.title ?? entry.kind,
    floor = entry.floor ? floorName(entry.floor) : "",
    campus = entry.campus === null ? "" : campusName(entry.campus);
  if (entry.kind === "campus") return { text: `${title} ${campus}`, place: "" };
  if (entry.kind === "crew")
    return {
      text: `${title} ${entry.detail || "the crew"}`,
      place: floor || campus,
    };
  if (["floor", "floor-left", "machine"].includes(entry.kind))
    return {
      text: `${title} ${floor}`,
      place:
        entry.kind === "floor-left" && entry.seconds
          ? `after ${lasted(entry.seconds)}`
          : entry.detail || campus,
    };
  return { text: title, place: entry.detail || floor || campus };
}
