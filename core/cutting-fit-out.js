import { kindOf } from "./machine-kinds.js";

const board = {
  x: 6,
  z: 9.74,
  width: 3.54,
  depth: 0.25,
  stand: { x: 6.75, z: 6.7 },
};
const tableHeight = 0.94;
const tableName = "Cutting table, about 2 m wide";
const table = { width: 5.3, depth: 2, height: tableHeight };
const straightKnife = { width: 0.32, depth: 0.25, height: 0.48 };
const roundKnife = { width: 0.28, depth: 0.22, height: 0.25 };
const sharpenerBench = { width: 1.5, depth: 0.7, height: tableHeight };

function station(
  id,
  key,
  kind,
  variant,
  title,
  x,
  y,
  z,
  stand,
  dimensions,
  options = {},
) {
  const { envelope } = kindOf(variant);
  const { length: width, width: depth, height } = envelope ?? {};
  return {
    id: String(id).padStart(2, "0"),
    key,
    kind,
    variant,
    title,
    x,
    y,
    z,
    width,
    depth,
    height,
    ...dimensions,
    stand: { x: stand[0], z: stand[1] },
    ...options,
  };
}

function portable(id, key, kind, variant, title, x, standX, support, size) {
  return station(
    id,
    key,
    kind,
    variant,
    title,
    x,
    tableHeight,
    -3.65,
    [standX, -1.72],
    size,
    { support },
  );
}

const stations = [
  station(
    1,
    "vector-ix",
    "cnc",
    "vector-ix",
    "Automatic CNC cutter (Lectra Vector iX type)",
    -9,
    0,
    4,
    [-8.1, 6.6],
    { height: 1.85 },
    {
      service: { x: -9, z: 1.43 },
      sweep: { x0: -16.5, x1: -4.5, z0: 1, z1: 7.5 },
    },
  ),
  station(
    2,
    "band-knife",
    "bandknife",
    "rexel-r1250",
    "Band knife cutter",
    8.5,
    0,
    4,
    [9.2, 6.25],
    {},
    {
      service: { x: 8.5, z: 2 },
      sweep: { x0: 6, x1: 11, z0: 1.6, z1: 7.4 },
    },
  ),
  portable(
    3,
    "straight-knife-west",
    "straightknife",
    "eastman-629x",
    "Straight knife cutter",
    -7.6,
    -7.6,
    "cutting-table-1",
    straightKnife,
  ),
  portable(
    4,
    "straight-knife-east",
    "straightknife",
    "eastman-629x",
    "Straight knife cutter",
    9,
    9,
    "cutting-table-3",
    straightKnife,
  ),
  station(
    5,
    "die-press",
    "press",
    "atom-se20c",
    "Die cutting press",
    16.3,
    0,
    4,
    [16.8, 6],
    {},
    {
      service: { x: 16.3, z: 2 },
      sweep: { x0: 13, x1: 20, z0: 1.2, z1: 7.4 },
    },
  ),
  ...[-6.5, -14.4, 10.1, 18].map((x, i) =>
    portable(
      i + 6,
      `end-cutter-${i + 1}`,
      "straightknife",
      "cardinal-534",
      "Hand-held end cutter",
      x,
      [-7.6, -14.4, 9, 18][i],
      `cutting-table-${i + 1}`,
      roundKnife,
    ),
  ),
  station(
    10,
    "knife-sharpener",
    "grinder",
    "knife-sharpener",
    "Knife sharpener",
    16.3,
    0,
    -8.8,
    [16.3, -7.42],
    { ...sharpenerBench, height: tableHeight + 0.61 },
    {
      sweep: { x0: 14.5, x1: 18.1, z0: -10, z1: -6.9 },
    },
  ),
  ...[-8.3, -16.2, 8.3, 16.2].map((x, i) =>
    station(
      i + 11,
      `cutting-table-${i + 1}`,
      "table",
      "cutting-table",
      tableName,
      x,
      0,
      -4.2,
      [[-7.6, -14.4, 9, 18][i], -1.72],
      table,
    ),
  ),
];

const crew = [
  ["Cutting master", "desk", 4.5, 8.2, "cutting-table-4"],
  ["Cutter man", "operator", -11.6, 7.1, "vector-ix"],
  ["Cutter man", "operator", 6.2, 5.9, "band-knife"],
  ["Cutter man", "operator", -9.8, -1.85, "straight-knife-west"],
  ["Cutter man", "operator", 9.8, -1.85, "straight-knife-east"],
  ["Marker man", "operator", -17.7, -1.75, "cutting-table-2"],
  ["Cutter helper", "helper", -17.7, 4, "vector-ix"],
  ["Cutter helper", "helper", 4.2, 3, "cutting-table-3"],
].map(([role, card, x, z, stationKey]) => {
  const target = stations.find(({ key }) => key === stationKey);
  return {
    role,
    card,
    x,
    z,
    yaw: Math.atan2(x - target.x, z - target.z),
    station: stationKey,
  };
});

export const cuttingFitOut = {
  basis: "design",
  slab: { x0: -21.72, x1: 21.72, z0: -12.5, z1: 12.58 },
  aisle: { half: 2.22, front: 10.44, rear: -10.2 },
  board,
  fixtures: [
    {
      id: "receipt",
      title: "Spread lays in",
      x: -3.75,
      z: 8.45,
      width: 1.25,
      depth: 0.85,
      height: 1.05,
    },
    {
      id: "release",
      title: "Cut panels out",
      x: 3.9,
      z: 6.45,
      width: 1.25,
      depth: 0.85,
      height: 1.05,
    },
    {
      id: "waste",
      title: "Cutting offcuts",
      x: 11.95,
      z: -8.65,
      width: 0.95,
      depth: 0.67,
      height: 0.85,
    },
  ],
  stations,
  crew,
  material: { input: "web", output: "panel" },
  explain:
    "Receive a spread lay and its marker. Follow the automatic cutter for digital markers or choose a manual route for the part. Send collar and cuff parts requiring interlining to fusing and the remaining panels to numbering.",
  routes: [
    { name: "Automatic cutting", stages: [[1]] },
    {
      name: "Manual cutting",
      stages: [
        [11, 12, 13, 14],
        [2, 3, 4, 5],
      ],
    },
    { name: "End trimming", stages: [[6, 7, 8, 9]] },
  ],
  handoffs: [
    { from: "spreading", type: "material", label: "Spread lays and lay sheet" },
    {
      to: "fusing",
      type: "material",
      label: "Collar and cuff parts requiring interlining",
    },
    {
      to: "numbering-stickering",
      type: "material",
      label: "Cut panels that bypass fusing",
    },
  ],
  records: [
    { name: "Cut plan", station: "cutting-table-4" },
    { name: "Cutting report (plies, panels, waste)", station: "vector-ix" },
    { name: "Knife change log", station: "knife-sharpener" },
    { name: "Marker record", station: "cutting-table-2" },
  ],
};
