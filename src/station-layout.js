import { stationOrder } from "../shared/floor-flow.js";
import { floorRoom, handlingBay } from "../shared/workspaces.js";

// Where the machines of a floor stand, and which units repeat.
export const STATIONS = [
  [-7, 6],
  [8.7, 0.6],
  [-7, -8],
  [8.7, -8.1],
  [-15.5, 6],
  [16.3, 5.2],
  [-7, -1.1],
  [16.3, -1.5],
  [-15.5, -1.1],
  [8.7, 7],
  [-15.5, -8.4],
  [16.3, -8.45],
];

// Each row names the primary machine followed by the X coordinates of its
// matching production units. Every unit shares the primary's service side.
const productionRows = {
  2: [
    [3, -10.8, -15.0],
    [4, 12.4],
  ],
  3: [
    [0, -11.0],
    [1, 11.8],
    [4, -16.1],
  ],
  4: [[0, -14.0]],
  5: [
    [0, -15.3],
    [2, 15.8],
  ],
  6: [
    [0, -13.0],
    [1, 15.2],
  ],
  8: [[2, -12.6]],
  9: [
    [2, -13, -19],
    [3, 14.3, 19.5],
  ],
  12: [
    [0, -10.95],
    [1, 13.05, 17.4],
  ],
  13: [
    [0, -11.2, -15.4],
    [1, 13, 17.3],
    [2, -11.35, -15.7],
  ],
  14: [[0, -13, -19]],
  15: [
    [2, -13.05, -19.1],
    [3, 14.7],
  ],
  16: [[0, -13, -19]],
  17: [
    [1, 14.3, 19.5],
    [2, -12.6, -18],
  ],
  22: [
    [0, -12.8, -18.5],
    [1, 14.3, 19.5],
  ],
  23: [
    [2, -12.4],
    [3, 15.3],
  ],
  26: [
    [0, -10.7],
    [4, 12.3],
  ],
  27: [
    [0, -13.0],
    [2, 16.0],
  ],
  30: [
    [0, -13.2],
    [1, 14.8],
  ],
  31: [[0, -15.5]],
  32: [[0, -16.3]],
  41: [[0, -11.8, -16.4]],
  42: [[1, 14.3]],
  43: [
    [0, -12.7],
    [1, 13.3, 17.8],
    [2, -16.2],
  ],
  44: [
    [0, -12.3],
    [1, 13.4, 18.2],
  ],
  46: [
    [0, -11.3],
    [2, 13.1],
  ],
  47: [[2, -12.2, -17.1]],
  48: [
    [0, -11.3],
    [1, 12.4],
  ],
  49: [
    [0, -11.5],
    [1, 13.2],
  ],
  51: [[2, -12.7]],
  52: [[0, -13.3]],
  54: [[0, -14.2]],
  34: [
    [0, -9.8, -12.6, -15.4, -18.2],
    [1, 11.4, 14.1, 16.8],
    [2, -9.8, -12.6, -15.4],
  ],
  35: [
    [0, -9.8, -12.6],
    [1, 11.4, 14.1, 16.8],
    [2, -9.8, -12.6, -15.4],
    [4, -18.3],
  ],
  36: [
    [0, -9.8, -12.6, -15.4],
    [1, 11.4, 14.1, 16.8],
    [2, -9.8, -12.6, -15.4],
  ],
  37: [
    [0, -9.8, -12.6],
    [1, 11.4, 14.1, 16.8],
    [2, -9.8, -12.6, -15.4],
    [4, -18.3],
  ],
  38: [
    [0, -9.8, -12.6, -15.4],
    [2, -12.6, -18],
  ],
  39: [[0, -12.6, -18]],
};

export function stationLayout(f, sizes) {
  if (f.fitOut)
    return f.fitOut.stations.map((station, source) => ({
      ...station,
      source,
      offsetX: 0,
      offsetZ: 0,
    }));
  const order = stationOrder(f.template),
    primary = [],
    repeats = [];
  const occupied = [
    { x0: -2.19, x1: 2.19, z0: -13, z1: 13 },
    { x0: 2.12, x1: 5.72, z0: 9.42, z1: 10.02 },
    { x0: -4.67, x1: -2.93, z0: 7.05, z1: 8.86 },
    { x0: -21.75, x1: 21.75, z0: 10.44, z1: 11.92 },
    { x0: 3.0, x1: 4.61, z0: -11.65, z1: -9.89 },
  ];
  for (const x of [-12, 12])
    occupied.push({ x0: x - 3.62, x1: x + 3.62, z0: -12.7, z1: -10.92 });
  const room = floorRoom(f.template),
    bay = handlingBay(f);
  if (room)
    occupied.push({
      x0: room.x - room.width / 2 - 0.65,
      x1: 21.82,
      z0: room.z - room.depth / 2 - 0.15,
      z1: room.z + room.depth / 2 + 1.04,
    });
  if (bay)
    occupied.push({
      x0: -21.6,
      x1: bay.positions.length === 2 ? -15.79 : -18.1,
      z0: -12.8,
      z1: -9.24,
    });
  function place(source, preferred, repeat = false, suffix = "") {
    const s = sizes[source],
      candidates = [preferred, ...STATIONS];
    for (const z of [7.1, 0.3, -6.8, 4.3, -3.3, 9, -8.2])
      for (let x = -18.8; x < 20.6; x += 1.34)
        candidates.push([+x.toFixed(2), z]);
    const options = candidates
      .map(([x, z]) => {
        const cx = x + (s.x || 0),
          cz = z + (s.z || 0);
        const rect = {
          x0: cx - s.width / 2 - 0.31,
          x1: cx + s.width / 2 + 0.31,
          z0: cz - s.depth / 2 - 0.26,
          z1: cz + s.depth / 2 + 0.94,
        };
        for (const [ex, , ez, ew, , ed] of s.extraColliders || []) {
          rect.x0 = Math.min(rect.x0, x + ex - ew / 2 - 0.17);
          rect.x1 = Math.max(rect.x1, x + ex + ew / 2 + 0.17);
          rect.z0 = Math.min(rect.z0, z + ez - ed / 2 - 0.17);
          rect.z1 = Math.max(rect.z1, z + ez + ed / 2 + 0.51);
        }
        return {
          x,
          z,
          rect,
          score: Math.hypot(x - preferred[0], (z - preferred[1]) * 1.8),
        };
      })
      .filter(
        ({ rect: r }) =>
          r.x0 >= -21.72 &&
          r.x1 <= 21.72 &&
          r.z0 >= -12.5 &&
          r.z1 <= 12.58 &&
          occupied.every(
            (b) => r.x0 >= b.x1 || r.x1 <= b.x0 || r.z0 >= b.z1 || r.z1 <= b.z0,
          ),
      );
    const best = options.sort((a, b) => a.score - b.score)[0];
    if (!best) {
      if (repeat) return;
      throw Error(
        f.code +
          " has insufficient clear floor area for " +
          f.equipment[source],
      );
    }
    occupied.push(best.rect);
    const station = {
      id: String(source + 1).padStart(2, "0") + suffix,
      title: f.equipment[source],
      source,
      x: best.x,
      z: best.z,
      repeat,
      width: s.width,
      depth: s.depth,
      offsetX: s.x || 0,
      offsetZ: s.z || 0,
    };
    if (repeat) repeats.push(station);
    else primary[source] = station;
  }
  const sequence = [...order];
  const sewingLine = f.template >= 34 && f.template <= 38;
  const line = sewingLine
    ? sequence.filter(
        (i) => sizes[i].extraColliders?.length && sizes[i].width < 2.1,
      )
    : [];
  const cellX = new Map();
  let column = 0;
  const columnOffsets = line.map((source, index) => {
    if (index)
      column += Math.max(
        2.06,
        (sizes[source].width + sizes[line[index - 1]].width) / 2 + 0.7,
      );
    return column;
  });
  const lineEnd = f.template === 34 ? -7 : -4.25;
  for (const [index, source] of line.entries())
    cellX.set(source, lineEnd - column + columnOffsets[index]);
  const natural = [
    [-7, 6],
    [-15.4, 6],
    [-15.4, 0.3],
    [-7, 0.3],
    [-7, -6.6],
    [-15.4, -6.6],
    [8.7, -6.6],
    [16.3, -6.6],
    [16.3, 0.6],
    [8.7, 0.6],
    [8.7, 6.4],
    [16.3, 6.4],
  ];
  const pinned =
    f.template === 1 || f.template === 34 ? 0 : f.template === 43 ? 1 : null;
  if (pinned !== null) place(pinned, pinned === 1 ? [8.7, 0.6] : [-7, 6]);
  for (const [rank, source] of sequence.entries()) {
    if (primary[source]) continue;
    // Broad weaving and wet machines form parallel operator rows along the aisle.
    const row =
      (f.template === 17 || f.template === 22 || f.template === 23) && rank < 8
        ? [
            [-7, 6],
            [8.7, 6],
            [-15, 6],
            [16.3, 6],
            [-7, -0.4],
            [8.7, -0.4],
            [-15, -0.4],
            [16.3, -0.4],
          ][rank]
        : natural[rank];
    place(
      source,
      cellX.has(source) ? [cellX.get(source), 6] : row || STATIONS[rank],
    );
  }
  if (sewingLine) {
    // Repeated operations use aligned work rows at a 2.65 m design pitch.
    // A chair and the service passage are included in each occupied envelope.
    const levels =
      line.length > 5 ? [6, 3.35, 0.7, -1.95] : [6, 3.35, 0.7, -1.95, -4.6];
    for (const source of line) {
      const positions = levels.flatMap((z, index) =>
        index === 0
          ? [[-cellX.get(source) - 1, z]]
          : [
              [cellX.get(source), z],
              [-cellX.get(source) - 1, z],
            ],
      );
      for (const [j, [x, z]] of positions.entries()) {
        place(source, [x, z], true, String.fromCharCode(65 + j));
      }
    }
  } else
    for (const [source, ...positions] of productionRows[f.template] || [])
      for (const [i, x] of positions.entries())
        place(
          source,
          [x, primary[source].z],
          true,
          String.fromCharCode(65 + i),
        );
  return [...primary, ...repeats];
}
