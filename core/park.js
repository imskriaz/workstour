// The original park as data: twelve buildings in a serpentine 4 x 3 grid, each
// a stack of consecutive floor templates. Metres in the park's own
// coordinates; Y up, north = -Z. Positions are design values: no measured
// site plan stands behind them yet.
import { range } from "./math.js";

const rows = [
  [
    "Short-staple spinning mill",
    "Staple spinning",
    "তুলা সুতা কল",
    6,
    "#54879a",
  ],
  ["Commercial jute & bast-fiber mill", "Jute & bast", "পাটকল", 3, "#bc8b4e"],
  [
    "Man-made fiber extrusion & texturizing",
    "Filament works",
    "কৃত্রিম তন্তু",
    2,
    "#9376a4",
  ],
  [
    "Fabric manufacturing & technical textiles",
    "Fabric formation",
    "নিটিং ও উইভিং",
    8,
    "#408979",
  ],
  [
    "Wet processing, printing & color labs",
    "Wet processing",
    "ডাইং ও ফিনিশিং",
    8,
    "#557ca8",
  ],
  [
    "Fashion design, pre-production & cutting",
    "Design & cutting",
    "ডিজাইন ও কাটিং",
    6,
    "#bb677e",
  ],
  [
    "Ready-made garment sewing & embellishment",
    "Garment assembly",
    "পোশাক সেলাই",
    7,
    "#9d8144",
  ],
  [
    "Industrial washing & laundry",
    "Industrial laundry",
    "ওয়াশিং ও লন্ড্রি",
    6,
    "#4d929c",
  ],
  [
    "Garment finishing, packing & trims",
    "Packing & trims",
    "প্যাকিং ও ট্রিমস",
    9,
    "#ab7358",
  ],
  [
    "Testing, formulation & analytical labs",
    "Testing labs",
    "মান পরীক্ষাগার",
    3,
    "#7d75a5",
  ],
  [
    "Operations, automation & engineering",
    "Engineering",
    "প্রকৌশল ও রক্ষণাবেক্ষণ",
    2,
    "#6f864f",
  ],
  [
    "Utilities, environmental systems & logistics",
    "Utilities & logistics",
    "ইউটিলিটি ও পরিবেশ",
    4,
    "#7c8288",
  ],
];

// How many floor templates each of the twelve kinds of work has, in order.
export const GROUP_SIZES = Object.freeze(rows.map((row) => row[3]));

let next = 1;
const buildings = rows.map(([name, short, bn, count, color], i) => {
  const row = Math.floor(i / 4),
    col = row % 2 ? 3 - (i % 4) : i % 4;
  const storeys = range(next, next + count - 1);
  next += count;
  return {
    name,
    short,
    bn,
    color,
    x: -90 + col * 60,
    z: 62 - row * 62,
    storeys,
    // The design building's berth sits nearer its door to clear its neighbour.
    ...(i === 5 ? { berth: 4.8 } : {}),
  };
});

// Yard services outside the buildings. `floor` is the template that explains
// the service indoors, if one does.
const facilities = [
  ["power", "Electrical yard", "বিদ্যুৎকেন্দ্র", -31, -28, 61, "#f1c36c"],
  ["boiler", "Boiler house", "বয়লার ঘর", 30, -28, 62, "#e9a775"],
  [
    "water",
    "Effluent treatment",
    "বর্জ্য পানি শোধনাগার",
    88,
    -28,
    63,
    "#85c8c2",
  ],
  ["fire", "Fire pump house", "অগ্নিনির্বাপণ পাম্পঘর", 107, -23, 64, "#e59679"],
  [
    "logistics",
    "Loading docks",
    "মাল ওঠানো-নামানোর ঘাট",
    115,
    -63,
    64,
    "#d6b197",
  ],
  [
    "welfare",
    "Health centre & amenities",
    "স্বাস্থ্যকেন্দ্র ও কর্মীসেবা",
    -72,
    99,
    null,
    "#a5cc9f",
  ],
  ["solar", "Rooftop solar", "ছাদের সৌরবিদ্যুৎ", 90, -62, 61, "#9dc5da"],
].map(([id, en, bn, x, z, floor, accent]) =>
  Object.freeze({ id, en, bn, x, z, floor, accent }),
);

export const PARK = Object.freeze({
  slug: "park",
  name: "Works Tour park",
  origin: Object.freeze({ x: 0, z: 0 }),
  gate: Object.freeze({ x: -90, y: 0, z: 96 }),
  // The fence line: nobody walks beyond it.
  bounds: Object.freeze({ x0: -121, x1: 121, z0: -81, z1: 103 }),
  // Where the roads run. Everything that draws, walks, drives or maps them
  // reads this rather than repeating numbers.
  roads: Object.freeze({
    eastWest: Object.freeze([-34, 28, 90]), // centreline z of each road
    northSouth: Object.freeze([-119, -60, 0, 60, 119]), // centreline x of each road
    edgeInset: 1.3, // the two outer roads are narrower: vehicles keep this far in
    reach: 121.5, // how far east and west the east-west roads extend
  }),
  buildings,
  facilities,
  // Directory boards a visitor can read and open the atlas from.
  boards: Object.freeze([
    { x: -94.2, z: 94.9, name: "South gate" },
    { x: 5.4, z: 35.8, name: "Central junction", facingNorth: true },
    { x: 54, z: -29.8, name: "North crossing" },
  ]),
  // Its planting is authored in the scene code.
  garden: true,
  // The utilities building, whose yard, docks and roof carry the services.
  service: 12,
});
