// What the map's panel lists for the chosen place: the buildings of a campus,
// the floors of a building, or what a floor is and who may see inside it. The
// visitor's own campus has more to say; that comes from map-places.js.
import { DIVISIONS, FLOORS } from "../shared/campus.js";
import { campusTransferRows, node, row } from "./map-controls.js";

function liveSlot(name) {
  const slot = node("div");
  slot.dataset[name] = "";
  slot.setAttribute("aria-live", "polite");
  return slot;
}

function floorRows(building, here, canViewFloor) {
  return FLOORS.slice(building.first - 1, building.last).map((floor) => {
    const button = row("floorId", floor.id, floor.code, floor.name);
    if (here && !canViewFloor(floor.id)) {
      const lock = node("small", "Locked");
      lock.className = "map-locked";
      button.append(lock);
    }
    return button;
  });
}

// `place` is { campus, building, floor, equipment, here, permitted, links }:
// `here` on the visitor's own campus.
export function mapPanel(place, { places, canViewFloor, selectFloor }) {
  const { campus, building, floor, equipment, here, permitted } = place;
  if (!floor && building) return floorRows(building, here, canViewFloor);
  if (!floor) {
    const buildings = (campus?.buildings ?? []).map((id) => {
      const division = DIVISIONS[id - 1],
        button = row("pickBuilding", id, division.code, division.short),
        floors = division.last - division.first + 1;
      if (floors > 1) button.append(node("small", floors + " floors"));
      return button;
    });
    return here ? places.home(buildings) : buildings;
  }
  const parts = [];
  if (equipment) {
    const result = node("p", equipment.label);
    result.className = "map-equipment-match";
    result.append(node("small", equipment.context));
    parts.push(result);
  }
  if (here) parts.push(...places.floor());
  const transfers =
    place.links && !here ? campusTransferRows(floor.id, selectFloor) : [];
  parts.push(...transfers);
  if (permitted) {
    parts.push(liveSlot("interiorStatus"));
    if (floor.section) parts.push(liveSlot("section"));
  } else if (!here)
    parts.push(
      node(
        "p",
        canViewFloor(floor.id)
          ? "On your pass. Visit this campus to see inside."
          : "A pass for this floor is needed to see inside.",
      ),
    );
  return parts;
}
