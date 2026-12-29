// Metres in the fictional Bangladesh textile park, east and south positive.
// These are park design positions. They are not surveyed factory coordinates.
// Spinning and jute anchor the 1,100 m pair in phase 3 of the plan.
export const parkOrigins = Object.freeze({
  spinning: [1200, 0],
  "jute-mill": [2300, 0],
  "man-made-fibre": [4610, -75],
  "accessories-estate": [1140, 1480],
  "woven-fabric-mill": [680, 710],
  "denim-mill": [1770, 665],
  // The terry towel mill dyes and washes: on the river's south bank.
  "home-textile-terry": [5230, 1477],
  "knit-composite": [4100, 735],
  "woven-garments-washing": [2360, 1525],
  "sweater-factory": [5310, 630],
  "intimates-socks": [4760, 1420],
  "testing-laboratory": [1760, 2160],
  // The buyer's office, where merchandising sits, beside the visitor centre
  // at the middle of the park.
  "buying-office": [3410, 1030],
  "container-depot": [4500, 2240],
  "nonwovens-technical": [5825, -155],
  // Wool is scoured and silk degummed in water: both on the south bank.
  wool: [1570, 1347],
  silk: [1932, 1391],
  "fibre-recycling": [3480, -115],
  "commission-dye-house": [2900, 765],
  "embroidery-printing": [3535, 1465],
  "loom-cluster": [3090, -945],
  "teaching-block": [5490, -1040],
  // Visits start here, on the river's north bank at the middle of the park:
  // the visitor reception and the transport pool (requests 192 and 213).
  // One row instead of two moves the local gate 62 m north. Keep its regional position.
  "visitor-centre": [3700, 1082],
});

// Design centre lines in the park master plan, in the same metres as the
// campus origins. Intersections and gate access roads are derived from them.
export const parkRoads = [
  // The spinning frontage road. It ends west of the jute mill and turns south
  // to the middle road, so no trunk road runs through a campus (a car on it
  // once met the jute gate's boom from inside the site).
  [
    [980, 170],
    [1430, 170],
    [2020, 176],
    [2105, 300],
    [2112, 420],
  ],
  [
    [340, -650],
    [1840, -615],
    [3100, -510],
    [4450, -710],
    [6130, -550],
  ],
  [
    [300, 400],
    [1400, 365],
    [2500, 410],
    [3800, 305],
    [4850, 345],
    [6090, 245],
  ],
  [
    [340, 1110],
    [1590, 1050],
    [2880, 1210],
    [4100, 1070],
    [5610, 1020],
  ],
  [
    [560, 1960],
    [1890, 1840],
    [3060, 1880],
    [4230, 1770],
    [5480, 1830],
  ],
  [
    [750, 2610],
    [2010, 2570],
    [3270, 2670],
    [4490, 2590],
    [5360, 2420],
  ],
  [
    [380, -1250],
    [340, -650],
    [300, 400],
    [340, 1110],
    [560, 1960],
    [750, 2610],
  ],
  [
    // Its bends stand exactly where it crosses the roads running east.
    [2600, -1430],
    [2670, -545.83],
    [2760, 389],
    [2570, 1171.55],
    [2680, 1868],
    [2780, 2631],
  ],
  [
    [6130, -550],
    [6090, 245],
    [5610, 1020],
    [5480, 1830],
    [5360, 2420],
  ],
];

// The river that runs west to east through the middle of the park, between
// the fabric and dyeing campuses on its north bank and the washing,
// printing and garment campuses on its south bank (request 181). Its centre
// line keeps about 85 m south of the middle trunk road, so a strip of bank
// stays between the road and the water. Bangladesh wet processing stands on
// rivers in the same way: Narayanganj on the Shitalakshya, Savar and Ashulia
// on the Bangshi and the Turag, Gazipur on the Turag. Those rivers are some
// 200 to 400 m wide; this one is a design value, narrower so both banks stay
// within the park's design distances. Bridges stand where trunk roads cross.
export const parkRiver = Object.freeze({
  name: "River",
  bn: "নদী",
  width: 100,
  bank: 14,
  basis:
    "Design value: centre line, width and banks are not surveyed; compared in kind with the Shitalakshya at Narayanganj and the Turag at Savar and Ashulia.",
  centre: Object.freeze([
    [-900, 1210],
    [340, 1195],
    [1590, 1135],
    [2880, 1295],
    [4100, 1155],
    [5610, 1105],
    [7000, 1080],
  ]),
});

export const regionalDesign = Object.freeze({
  gateLaneOffset: -1.6,
  gateApproach: 17,
  roadWidth: 7,
  verge: 2.4,
  // Kept free of roadside plots round a campus's fence. Design value.
  plotMargin: 9,
  // Corner radius of the centre line, on a campus and out on the road, and
  // the ground kept open round a junction so drivers can see across it.
  turnRadius: 5,
  roadTurnRadius: 9,
  junctionClear: 10,
  // How far down a road running south a gate road meets it, square on.
  squareJoin: 60,
  // Bangladesh drives on the left: the car keeps to the middle of its own
  // half of the road, and moves there from the single gate lane.
  laneOffset: 1.75,
  laneShift: Object.freeze({ inside: 3, length: 11 }),
  chunkLength: 64,
  parkingLaneOffset: 0.4,
  gateSpeed: 2.6,
  acceleration: 1.35,
  // Design value: seconds the gate guard takes to check the pass of a car
  // stopped at the lowered boom before raising it.
  gateCheck: 2.4,
  // The trip's pace, chosen on the cart's screen (owner, 9 December: the
  // road part of a quick trip between campuses takes at most a minute). 1 is the cart's
  // rated road speed; 2 and 4 are time-lapse multiples of it; "quick" fits
  // the open road of any route into quickSeconds. A pace above 1 is shown
  // as time-lapse. Design values.
  pace: Object.freeze({
    choices: Object.freeze([1, 2, 4, "quick"]),
    start: "quick",
    quickSeconds: 40,
    // The most a time-lapse pace speeds the slow approach to each gate.
    gateLapse: 4,
    // Seconds a time-lapse pace takes to reach its cruising speed.
    rise: 4,
  }),
});
