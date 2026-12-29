export default {
  slug: "sweater-factory",
  name: "Sweater factory",
  campus: 10,
  size: "60 flat-knitting machines (50 plain, 10 jacquard), 4 collar and placket knitting machines and 40 dial linking machines; counts per shift (design values)",
  shares: {
    "finished-goods": {
      name: "Finished goods warehouse",
      basis:
        "Design value until compared with a Bangladesh site plan: cartons wait in the finished goods warehouse, are inspected there and leave by its loading bay.",
    },
  },
  sections: [
    {
      name: "Yarn receiving and inspection",
      id: "yarn-receiving",
      equipment: [
        ["Pallet truck", 3],
        ["Sampling bench", 2],
      ],
      kind: "receiving",
    },
    {
      name: "Yarn testing",
      id: "yarn-testing",
      equipment: [["Lot sample bin", 4]],
      kind: "laboratory",
      machines: [
        ["Yarn count balance (wrap reel)", 1],
        ["Yarn strength tester (tensile)", 1],
        ["Yarn twist tester", 1],
        ["Conditioning cabinet", 1],
      ],
    },
    {
      name: "Yarn winding",
      id: "yarn-winding",
      equipment: [
        ["Yarn cone rack", 10],
        ["Cone trolley", 6],
      ],
      kind: "preparation",
      machines: [
        ["Cone winder, electronic", 4],
        ["Hank winder (swift)", 1],
      ],
    },
    {
      name: "Yarn store and cone issue",
      id: "yarn-store",
      equipment: [
        ["Yarn rack, cone and cheese", 20],
        ["Cone trolley", 6],
        ["Yarn lot bin", 12],
      ],
      kind: "store",
    },
    {
      name: "Flat knitting floor",
      id: "flat-knitting",
      equipment: [
        ["Cone creel", 60],
        ["Panel bin", 60],
      ],
      kind: "production",
      machines: [
        ["Computerised flat-knitting machine (plain)", 50],
        ["Computerised jacquard flat-knitting machine", 10],
        ["Collar and placket knitting machine", 4],
      ],
    },
    {
      name: "Panel inspection",
      id: "panel-inspection",
      kind: "inspection",
      machines: [
        ["Panel inspection frame, lit", 4],
        ["Electronic panel scale", 4],
      ],
    },
    {
      name: "Knitting needle store",
      id: "needle-store",
      equipment: [
        ["Needle and sinker cabinet", 4],
        ["Broken-needle control box", 2],
      ],
      kind: "store",
    },
    {
      name: "Dial linking",
      id: "linking",
      equipment: [["Panel trolley", 10]],
      kind: "production",
      machines: [["Dial linking machine", 40]],
    },
    {
      name: "Trimming and mending",
      id: "trimming-mending",
      equipment: [["Mending table", 10]],
      kind: "finishing",
      machines: [
        ["Sweater trimming machine", 4],
        ["Light checking machine", 4],
      ],
    },
    {
      name: "Sweater washing and drying",
      id: "sweater-washing",
      equipment: [["Wash lot trolley", 8]],
      kind: "finishing",
      machines: [
        ["Sweater washer, front-loading", 3],
        ["Sweater hydro-extractor", 1],
        ["Sweater tumble dryer", 3],
        ["Softener dosing unit", 1],
      ],
    },
    {
      name: "Pressing and steam forming",
      id: "pressing",
      equipment: [["Hanger rail", 8]],
      kind: "finishing",
      machines: [
        ["Steam pressing table", 8],
        ["Steam sweater form", 8],
      ],
    },
    {
      name: "Measurement",
      id: "measuring",
      equipment: [["Measuring table", 4]],
      kind: "quality",
    },
    {
      name: "Labelling and finishing line",
      id: "labelling-finishing",
      equipment: [
        ["Folding table", 4],
        ["Reject bin", 1],
      ],
      kind: "finishing",
      machines: [
        ["Labelling sewing head", 4],
        ["Metal detector (conveyor)", 1],
        ["Poly-bag sealer", 1],
        ["Button attaching machine", 2],
        ["Zipper attaching machine", 2],
        ["Buttonhole machine", 2],
        ["Spot gun booth", 1],
      ],
    },
    {
      name: "Final inspection",
      id: "final-inspection",
      equipment: [
        ["Final inspection table with light", 4],
        ["Shade light box (garment)", 1],
      ],
      kind: "quality",
    },
    {
      name: "Packing and carton erecting",
      id: "packing",
      equipment: [["Packing table", 4]],
      kind: "finishing",
      machines: [
        ["Carton erector", 1],
        ["Carton sealer", 1],
        ["Carton weighing scale", 1],
        ["Carton strapping machine", 1],
        ["Barcode label printer", 1],
      ],
    },
    {
      name: "Carton store",
      id: "carton-store",
      equipment: [["Flat carton stack", 8]],
      share: "finished-goods",
      kind: "store",
    },
    {
      name: "Finished goods warehouse",
      id: "finished-goods-warehouse",
      equipment: [
        ["Pallet rack", 24],
        ["Pallet truck", 2],
      ],
      share: "finished-goods",
      kind: "store",
    },
    {
      name: "Loading bay",
      id: "loading-bay",
      equipment: [["Van lashing kit", 2]],
      share: "finished-goods",
      kind: "despatch",
    },
    {
      name: "Wash chemical store",
      id: "wash-chemical-store",
      equipment: [
        ["Chemical rack, drum", 6],
        ["Chemical spill bund", 1],
        ["Bunded chemical cabinet", 2],
      ],
      kind: "store",
    },
    {
      name: "Wash effluent neutralisation",
      id: "wash-effluent",
      equipment: [["Effluent holding tank", 1]],
      kind: "effluent",
      machines: [
        ["Effluent neutralising tank and dosing pump", 1],
        ["Effluent pH meter", 1],
      ],
    },
    {
      name: "Knitting and linking maintenance",
      id: "knitting-maintenance",
      equipment: [["Spare parts cabinet", 6]],
      kind: "maintenance",
      machines: [
        ["Flat-knit needle bed service bench", 1],
        ["Linking machine service bench", 1],
      ],
    },
    {
      name: "Sample room",
      id: "sample-room",
      equipment: [
        ["Sample cutting table", 1],
        ["Pattern storage cabinet", 2],
      ],
      kind: "sample",
      machines: [
        ["Sample flat-knitting machine", 2],
        ["Sample linking machine", 1],
        ["Sample sweater washer", 1],
        ["CAD knit design station", 2],
        ["Pattern plotter (A0)", 1],
      ],
    },
    {
      name: "Merchandising",
      id: "merchandising",
      kind: "planning",
    },
    {
      name: "Production planning and work study",
      id: "production-planning",
      kind: "planning",
    },
  ],
};
