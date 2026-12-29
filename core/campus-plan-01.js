export default {
  slug: "spinning",
  name: "Spinning, cotton and blends, with yarn dyeing",
  campus: 1,
  size: "30,000 ring spindles; main shed 12,000 to 14,300 m2 (design value, 0.40 to 0.48 m2 a spindle); godown about 3,600 m2 and humidification plant about 1,700 m2 (design values scaled from sources)",
  shares: {
    "yarn-packing-store": {
      name: "Yarn store and despatch",
      basis:
        "Design value until compared with a Bangladesh site plan: conditioned cones are packed and stacked in the yarn store, and despatch is the loading end of the finished goods godown, not a building of its own: goods leave from the dock where they are stored.",
      gather: true,
    },
    "spinning-shed": {
      name: "Spinning shed: laydown to twisting",
      basis:
        "Design value until compared with a Bangladesh site plan: a spinning mill runs bale laydown, blow room, cards, draw frames, combers, speed frames, ring frames, winding and twisting as one flow under one roof, with the filter and card-grinding rooms off it.",
    },
    "yarn-dye-house": {
      name: "Yarn dye house",
      basis:
        "Design value until compared with a Bangladesh site plan: soft winding, scouring, package dyeing and drying stand together in one dye house.",
    },
  },
  sections: [
    {
      name: "Bale receiving and weighing",
      id: "bale-receiving",
      equipment: [["Clamp truck", 2]],
      kind: "receiving",
      machines: [["Bale weighing platform", 2]],
    },
    {
      name: "Incoming fibre inspection and quarantine",
      id: "incoming-fibre-inspection",
      equipment: [["Quarantine bay pallet", 20]],
      kind: "inspection",
      machines: [
        ["High-volume fibre tester (HVI)", 1],
        ["Moisture meter", 2],
      ],
    },
    {
      name: "Raw cotton and staple bale godown",
      id: "raw-material-godown",
      equipment: [["Bale stacking pallet", 120]],
      kind: "store",
    },
    {
      name: "Cotton ginning bay (demonstration)",
      id: "ginning-bay",
      equipment: [
        ["Seed cotton trailer", 2],
        ["Seed bin", 1],
      ],
      kind: "preparation",
      machines: [
        ["Saw gin stand", 2],
        ["Lint cleaner (saw type)", 1],
        ["Gin bale press", 1],
      ],
    },
    {
      name: "Bale laydown and plucking",
      id: "bale-laydown",
      share: "spinning-shed",
      kind: "preparation",
      machines: [["Bale plucker (Trutzschler Blendomat type)", 1]],
    },
    {
      name: "Blending bay for viscose and polyester staple",
      id: "blending-bay",
      equipment: [["Staple fibre bale stack", 60]],
      share: "spinning-shed",
      kind: "preparation",
      machines: [["Weigh-pan blender", 2]],
    },
    {
      name: "Blow room: cleaners and mixers",
      id: "blow-room",
      equipment: [["Cotton waste box", 2]],
      share: "spinning-shed",
      kind: "preparation",
      machines: [
        ["Multi-mixer", 1],
        ["Cleaner (beater)", 2],
        ["Pre-cleaner", 1],
        ["Lap former with condenser", 2],
      ],
    },
    {
      name: "Waste collection and filter room",
      id: "waste-filter-room",
      equipment: [["Waste bin", 6]],
      share: "spinning-shed",
      kind: "utilities",
      machines: [
        ["Waste filter (bag type)", 2],
        ["Waste extraction fan", 2],
        ["Cotton waste baler", 1],
      ],
    },
    {
      name: "Card clothing and grinding room",
      id: "card-clothing-grinding-room",
      equipment: [
        ["Card clothing roll stock", 4],
        ["Flat bench", 2],
      ],
      share: "spinning-shed",
      kind: "maintenance",
      machines: [
        ["Card clothing grinder", 1],
        ["Flat stripping machine", 1],
      ],
    },
    {
      name: "Carding",
      id: "carding",
      equipment: [
        ["Sliver can, 1,000 mm", 40],
        ["Can trolley", 9],
      ],
      share: "spinning-shed",
      kind: "production",
      machines: [["Carding machine (card)", 9]],
    },
    {
      name: "Drawing",
      id: "drawing",
      equipment: [
        ["Sliver can, 1,000 mm (drawing)", 60],
        ["Can trolley (drawing)", 8],
      ],
      share: "spinning-shed",
      kind: "production",
      machines: [
        ["Breaker draw frame (LMW LDB3 type)", 4],
        ["Finisher draw frame (LMW LDB3 type)", 4],
      ],
    },
    {
      name: "Combing (combed route only)",
      id: "combing",
      equipment: [
        ["Lap roll stand", 12],
        ["Noil bin", 2],
      ],
      share: "spinning-shed",
      kind: "production",
      machines: [
        ["Lap former", 1],
        ["Comber", 6],
      ],
    },
    {
      name: "Roving",
      id: "roving",
      equipment: [
        ["Roving can", 20],
        ["Roving bobbin trolley", 8],
      ],
      share: "spinning-shed",
      kind: "production",
      machines: [["Speed frame (LMW LF4280 type)", 4]],
    },
    {
      name: "Ring spinning",
      id: "ring-spinning",
      equipment: [
        ["Roving bobbin trolley (ring)", 25],
        ["Doffing trolley", 25],
      ],
      share: "spinning-shed",
      kind: "production",
      machines: [
        ["Ring frame, 1,200 spindles", 25],
        ["Compact spinning attachment (on ring frames)", 8],
      ],
    },
    {
      name: "Open-end (rotor) spinning",
      id: "open-end-spinning",
      equipment: [
        ["Sliver can (rotor)", 20],
        ["Package trolley", 2],
      ],
      share: "spinning-shed",
      kind: "production",
      machines: [["Open-end rotor spinning machine", 1]],
    },
    {
      name: "Automatic winding",
      id: "winding",
      equipment: [["Cone cart", 7]],
      share: "spinning-shed",
      kind: "production",
      machines: [["Automatic winder (Rieter Autoconer X6 type)", 7]],
    },
    {
      name: "Doubling and two-for-one twisting (TFO)",
      id: "doubling-twisting",
      equipment: [["Cone creel", 8]],
      share: "spinning-shed",
      kind: "production",
      machines: [
        ["Doubling machine (cone to cone)", 2],
        ["Two-for-one twister (TFO)", 4],
      ],
    },
    {
      name: "In-process quality control",
      id: "in-process-quality",
      equipment: [
        ["Quality control trolley", 4],
        ["Hank reel", 2],
      ],
      kind: "quality",
    },
    {
      name: "Yarn conditioning and packing",
      id: "conditioning-packing",
      equipment: [["Packing pallet", 80]],
      share: "yarn-packing-store",
      kind: "finishing",
      machines: [
        ["Yarn conditioner (vessel)", 1],
        ["Weighing scale (cartons)", 2],
        ["Carton strapping machine", 1],
      ],
    },
    {
      name: "Finished yarn store",
      id: "finished-yarn-store",
      equipment: [
        ["Carton stacking rack", 40],
        ["Clamp truck", 1],
      ],
      share: "yarn-packing-store",
      kind: "store",
    },
    {
      name: "Bobbin and paper tube store",
      id: "bobbin-tube-store",
      equipment: [
        ["Bobbin rack", 60],
        ["Paper tube rack", 20],
      ],
      share: "yarn-packing-store",
      kind: "store",
    },
    {
      name: "Roller and cot workshop",
      id: "roller-cot-workshop",
      kind: "maintenance",
      machines: [
        ["Roller grinding machine", 1],
        ["Cot cutting and bush press", 1],
      ],
    },
    {
      name: "Yarn dye house: soft winding",
      id: "yarn-soft-winding",
      equipment: [["Dye carrier (package holder)", 40]],
      share: "yarn-dye-house",
      kind: "preparation",
      machines: [["Soft winder", 4]],
    },
    {
      name: "Yarn dye house: scouring and bleaching",
      id: "yarn-scouring-bleaching",
      equipment: [
        ["Hydrogen peroxide drum", 10],
        ["Caustic soda drum", 10],
        ["Spill tray (bund)", 2],
      ],
      share: "yarn-dye-house",
      kind: "preparation",
      machines: [
        ["Package scouring and bleaching machine", 2],
        ["Hydro-extractor", 1],
      ],
    },
    {
      name: "Yarn dye house: package dyeing",
      id: "yarn-dyeing",
      equipment: [
        ["Spill tray (bund)", 4],
        ["Chemical drum, labelled", 40],
        ["Dye carrier (dyeing)", 40],
        ["Shade matching light cabinet", 1],
      ],
      share: "yarn-dye-house",
      kind: "production",
      machines: [
        ["Package dyeing machine (Fong's or Thies type)", 4],
        ["Dye dosing unit", 1],
        ["Dye liquor pump", 4],
      ],
    },
    {
      name: "Yarn dye house: drying and rewinding",
      id: "yarn-drying-rewinding",
      equipment: [["Dye carrier return trolley", 4]],
      share: "yarn-dye-house",
      kind: "finishing",
      machines: [
        ["Yarn dryer", 1],
        ["Rewinder", 4],
      ],
    },
    {
      name: "Effluent treatment plant with sludge handling",
      id: "effluent-treatment",
      kind: "effluent",
      machines: [
        ["Effluent collection sump pump", 1],
        ["Equalisation tank with aerator", 1],
        ["Biological aeration tank", 1],
        ["Clarifier", 1],
      ],
    },
    {
      name: "Humidification plant",
      id: "humidification-plant",
      kind: "utilities",
      machines: [
        ["Air humidifier (spray chamber)", 1],
        ["Room air fan", 2],
      ],
    },
    {
      name: "Spinning laboratory",
      id: "laboratory",
      equipment: [
        ["Conditioning cabinet (20 C, 65% relative humidity)", 1],
        ["UV light booth (shade and fluorescence check)", 1],
      ],
      kind: "laboratory",
      machines: [
        ["Yarn count balance and wrap reel", 1],
        ["Yarn strength tester (tensile)", 1],
        ["Evenness tester", 1],
        ["Twist tester", 1],
      ],
    },
    {
      name: "Lot sample room",
      id: "lot-sample-room",
      kind: "sample",
      machines: [["Lot sample winder", 1]],
    },
    {
      name: "Production planning office",
      id: "production-planning-office",
      kind: "planning",
    },
    {
      name: "Spinning department maintenance",
      id: "department-maintenance",
      kind: "maintenance",
      machines: [["Bench drill and grinder", 2]],
    },
    {
      name: "Packing and despatch: covered-van loading bay",
      id: "finished-goods-despatch",
      equipment: [
        ["Platform scale", 1],
        ["Pallet", 40],
      ],
      share: "yarn-packing-store",
      kind: "despatch",
    },
  ],
};
