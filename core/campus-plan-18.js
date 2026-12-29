export default {
  slug: "fibre-recycling",
  name: "Fibre recycling: sorting, tearing and spinning reclaimed fibre",
  campus: 18,
  size: "one tearing line of six wire cylinders and one open-end spinning set (design)",
  shares: {
    "finished-goods": {
      name: "Yarn store and despatch",
      basis:
        "Design value until compared with a Bangladesh site plan: despatch is the loading end of the finished goods godown, not a building of its own: goods leave from the dock where they are stored.",
      gather: true,
    },
    "waste-godown": {
      name: "Waste godown",
      basis:
        "Design value until compared with a Bangladesh site plan: waste is received, weighed and stacked in bales in one godown.",
    },
    "recycling-mill": {
      name: "Recycling mill: sorting to winding",
      basis:
        "Design value until compared with a Bangladesh site plan: sorting, cutting, tearing, blending, spinning and winding run as one mill floor.",
    },
  },
  sections: [
    {
      name: "Cutting waste receiving and weighing",
      id: "waste-receiving",
      share: "waste-godown",
      kind: "receiving",
      machines: [["Bale weighing platform", 1]],
    },
    {
      name: "Waste bale store",
      id: "waste-bale-store",
      equipment: [["Clamp truck", 1]],
      share: "waste-godown",
      kind: "store",
    },
    {
      name: "Incoming waste inspection",
      id: "waste-inspection",
      kind: "inspection",
      machines: [
        ["Waste sample balance", 1],
        ["Metal detector on the waste feed", 1],
      ],
    },
    {
      name: "Sorting by colour and fibre",
      id: "sorting-tables",
      equipment: [
        ["Sorting table", 4],
        ["Sorting bin", 12],
        ["Trim removal bench (buttons, zips, seams)", 4],
        ["Trim bin", 6],
      ],
      share: "recycling-mill",
      kind: "preparation",
      machines: [["Bale opener", 1]],
    },
    {
      name: "Rag cutting",
      id: "rag-cutting",
      share: "recycling-mill",
      kind: "preparation",
      machines: [
        ["Rag cutter", 1],
        ["Feed conveyor", 1],
      ],
    },
    {
      name: "Tearing line of wire cylinders",
      id: "tearing-line",
      share: "recycling-mill",
      kind: "production",
      machines: [
        ["Tearing line (six wire cylinders)", 1],
        ["Dust extraction fan", 1],
      ],
    },
    {
      name: "Blending reclaimed and virgin fibre",
      id: "fibre-blending",
      equipment: [["Virgin fibre bale", 40]],
      share: "recycling-mill",
      kind: "preparation",
      machines: [
        ["Bale press (reclaimed fibre)", 1],
        ["Blending weigh pan", 2],
        ["Lubricant spray unit", 1],
      ],
    },
    {
      name: "Spinning reclaimed yarn: card, draw and open-end",
      id: "spinning",
      equipment: [
        ["Sliver can", 20],
        ["Package trolley", 2],
      ],
      share: "recycling-mill",
      kind: "production",
      machines: [
        ["Card", 2],
        ["Draw frame", 1],
        ["Open-end spinning machine", 1],
      ],
    },
    {
      name: "Winding reclaimed yarn to cones",
      id: "winding",
      equipment: [["Cone cart", 2]],
      share: "recycling-mill",
      kind: "production",
      machines: [["Automatic cone winder", 2]],
    },
    {
      name: "Reclaimed fibre laboratory",
      id: "recycling-laboratory",
      equipment: [["Conditioning cabinet (20 C, 65% relative humidity)", 1]],
      kind: "laboratory",
      machines: [
        ["Yarn strength tester (tensile)", 1],
        ["Yarn count balance and wrap reel", 1],
        ["Fibre length analyser", 1],
      ],
    },
    {
      name: "In-process quality control",
      id: "in-process-quality",
      kind: "quality",
    },
    {
      name: "Dust extraction and waste handling",
      id: "dust-waste-utilities",
      equipment: [["Waste bin", 6]],
      kind: "utilities",
      machines: [
        ["Waste extraction fan", 2],
        ["Dust filter", 1],
      ],
    },
    {
      name: "Finished yarn store",
      id: "finished-yarn-store",
      equipment: [
        ["Carton stacking rack", 10],
        ["Pallet", 20],
      ],
      share: "finished-goods",
      kind: "store",
    },
    {
      name: "Packing and despatch of recycled yarn",
      id: "packing-despatch",
      equipment: [["Pallet", 20]],
      share: "finished-goods",
      kind: "despatch",
      machines: [["Pallet strapper", 1]],
    },
    {
      name: "Production planning office",
      id: "production-planning-office",
      kind: "planning",
    },
    {
      name: "Recycling department maintenance",
      id: "department-maintenance",
      kind: "maintenance",
      machines: [["Bench drill and grinder", 1]],
    },
  ],
};
