import { WORLD } from "../core/world.js";

// These are authored park routes. Register keys stay attached to the
// section when its building or storey changes.
const definitions = [
  {
    id: "spun-yarn-to-weaving",
    from: "spinning/finished-goods-despatch",
    to: "woven-fabric-mill/yarn-receiving",
    type: "material",
    label: "Packed yarn in cartons or on pallets",
    carrier: "Covered van",
    basis: "design",
  },
];

export function resolveCampusTransfers(world, records) {
  const ids = new Set(),
    directions = new Set();
  return records.map((record) => {
    const { id, label, carrier, basis, type } = record;
    if (
      !id ||
      ids.has(id) ||
      !label ||
      !carrier ||
      !basis ||
      type !== "material"
    )
      throw Error(`Invalid or duplicate campus transfer "${id}"`);
    const from = world.floorAtSection(record.from);
    if (!from)
      throw Error(`Campus transfer "${id}" has no section "${record.from}"`);
    const to = world.floorAtSection(record.to);
    if (!to)
      throw Error(`Campus transfer "${id}" has no section "${record.to}"`);
    if (from.campus === to.campus)
      throw Error(`Campus transfer "${id}" must link different campuses`);
    const direction = `${from.id}/${to.id}/${type}`;
    if (directions.has(direction))
      throw Error(`Duplicate route for campus transfer "${id}"`);
    directions.add(direction);
    ids.add(id);
    return Object.freeze({ ...record, from: from.id, to: to.id });
  });
}

const transfers = resolveCampusTransfers(WORLD, definitions);
export const campusTransfersFor = (floorId) =>
  transfers.filter(({ from, to }) => from === floorId || to === floorId);
