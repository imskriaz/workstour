import {
  BUYING_BACKINGS,
  BUYING_OBJECTS,
  BUYING_SURFACES,
} from "./buying-office-objects.js";
import { workstationTop, withWorkSurfaces } from "./object-placements.js";

const COMPUTER_DESKS = new Set([
  "Merchandising desk computer",
  "Costing workstation",
  "Document workstation, shipping",
  "Accounting software workstation",
  "Artwork workstation",
]);

export function fitBuyingObjects(line, bay) {
  const groups = line.groups.map((group) => {
    if (COMPUTER_DESKS.has(group.name))
      return { ...group, worktop: workstationTop(group.height) };
    if (group.name === "Document shelf")
      return {
        ...group,
        items: group.items.map((item, i) =>
          i === 0 ? { ...item, openShelf: 2 } : item,
        ),
      };
    return group;
  });
  return {
    ...line,
    groups: withWorkSurfaces(groups, BUYING_SURFACES, bay),
    partitions: [...line.partitions, ...BUYING_BACKINGS],
    objects: BUYING_OBJECTS,
  };
}
