import { LINE_HALL } from "./line-layout.js";

export const WALL = { depth: 0.15, height: 3.1, entry: 2.15 };
export const LINE_ROOM_BAND_GAP = 1.15;

// Give each section two work areas reached directly from the central aisle.
// The walls and gaps are design values shared by teaching and sample rooms.
export function lineRoomPartitions(...args) {
  return lineRooms(...args).partitions;
}
export function lineRooms(line, sections, bay, halfWidth, north) {
  const bands = sections.flatMap(({ id, access, entranceOffset = 0 }) => {
    const spans = line.groups
      .filter((group) => group.section === id)
      .flatMap((group) =>
        group.items.map((item) => {
          const half = (item.along === "x" ? group.width : group.length) / 2;
          return [item.z - half, item.z + half];
        }),
      );
    if (!spans.length) return [];
    return [
      {
        id,
        access,
        entranceOffset,
        back: Math.min(...spans.map(([back]) => back)),
        front: Math.max(...spans.map(([, front]) => front)),
      },
    ];
  });
  const { depth, height, entry } = WALL,
    corridor = LINE_HALL.aisle / 2,
    boundaries = [
      bay.depth,
      ...bands
        .slice(1)
        .map((band, index) => (band.front + bands[index].back) / 2),
      -north,
    ];
  const roomDoors = [];
  const partitions = [-1, 1].flatMap((side) => {
    const cross = boundaries.slice(1, -1).map((z) => ({
      x: (side * (halfWidth + corridor)) / 2,
      z: z - bay.depth / 2,
      width: halfWidth - corridor,
      depth,
      height,
    }));
    const along = boundaries.slice(0, -1).flatMap((front, index) => {
      const back = boundaries[index + 1],
        reach = (front - back - entry) / 2;
      const { id, access, entranceOffset } = bands[index];
      if (access) {
        if (
          !Number.isFinite(entranceOffset) ||
          reach - Math.abs(entranceOffset) < entry / 2
        )
          throw Error(id + " has no room for sliding door pockets");
        roomDoors.push({
          section: id,
          access,
          side,
          x: side * (corridor - depth / 2),
          z: (front + back - bay.depth) / 2 + entranceOffset,
          width: entry,
          height,
          depth,
        });
      }
      if (reach <= depth) return [];
      return [1, -1].map((end) => {
        const length = reach - end * entranceOffset;
        const edge = end === 1 ? front : back;
        return {
          x: side * (corridor - depth / 2),
          z: edge - (end * length) / 2 - bay.depth / 2,
          width: depth,
          depth: length,
          height,
        };
      });
    });
    return [...cross, ...along];
  });
  return { partitions, ...(roomDoors.length ? { roomDoors } : {}) };
}
