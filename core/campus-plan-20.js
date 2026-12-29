export default {
  slug: "embroidery-printing",
  name: "Embroidery and garment printing unit",
  campus: 20,
  size: "four embroidery machines of 20 heads and two print lines (one carousel, one oval); counts per shift (design values unless marked)",
  shares: {
    "screen-room": {
      name: "Screen room and ink kitchen",
      basis:
        "Design value until compared with a Bangladesh site plan: screen making and the ink kitchen share one room.",
    },
  },
  sections: [
    {
      name: "Panel receiving and counting",
      id: "panel-receiving",
      equipment: [["Challan book station", 1]],
      kind: "receiving",
    },
    {
      name: "Panel inspection",
      id: "panel-inspection",
      kind: "inspection",
      machines: [
        ["Panel inspection frame, lit", 2],
        ["Shade light box (panel)", 1],
      ],
    },
    {
      name: "Design room and digitising",
      id: "design-room",
      equipment: [["Artwork file cabinet", 2]],
      kind: "design",
      machines: [
        ["Digitising workstation", 2],
        ["Artwork CAD workstation", 2],
      ],
    },
    {
      name: "Screen making and reclaim",
      id: "screen-making-reclaim",
      equipment: [
        ["Screen rack", 30],
        ["Chemical spill bund", 1],
      ],
      share: "screen-room",
      kind: "preparation",
      machines: [
        ["Screen coater", 1],
        ["Screen exposure unit", 1],
        ["Screen washout and reclaim unit, high pressure", 1],
        ["Screen degreasing and drying cabinet", 1],
      ],
    },
    {
      name: "Ink kitchen",
      id: "ink-kitchen",
      equipment: [
        ["Ink stock tank", 8],
        ["Chemical spill bund", 2],
      ],
      share: "screen-room",
      kind: "preparation",
      machines: [
        ["Planetary ink mixer", 2],
        ["Ink viscosity cup and balance", 2],
      ],
    },
    {
      name: "Chemical store for inks, emulsion and solvents",
      id: "chemical-store",
      equipment: [
        ["Chemical rack, drum", 12],
        ["Chemical spill bund", 2],
        ["Bunded chemical cabinet", 4],
      ],
      kind: "store",
    },
    {
      name: "Embroidery thread and needle store",
      id: "thread-needle-store",
      equipment: [
        ["Embroidery thread cone rack", 20],
        ["Sewing needle cabinet", 2],
      ],
      kind: "store",
    },
    {
      name: "In-house embroidery",
      id: "embroidery",
      equipment: [
        ["Thread tree", 4],
        ["Broken-needle control box", 2],
      ],
      kind: "production",
      machines: [["Multi-head embroidery machine, 20 heads", 4]],
    },
    {
      name: "Sequin, cording and laser cutting devices",
      id: "embroidery-finishing-devices",
      equipment: [["Cord spool stand", 2]],
      kind: "production",
      machines: [
        ["Sequin attaching device", 2],
        ["Cording device", 1],
        ["Laser cutting machine (appliqué and label)", 1],
      ],
    },
    {
      name: "Screen printing",
      id: "screen-printing",
      equipment: [
        ["Print pallet", 30],
        ["Screen on rack", 40],
      ],
      kind: "production",
      machines: [
        ["Carousel screen printing press, with flash and dryer", 1],
        ["Oval screen printing press, with flash and dryer", 1],
        ["Flash curing unit", 2],
        ["Print dryer, tunnel", 1],
      ],
    },
    {
      name: "Heat transfer and sublimation",
      id: "heat-transfer-sublimation",
      equipment: [["Transfer paper rack", 4]],
      kind: "production",
      machines: [["Heat transfer and sublimation press", 2]],
    },
    {
      name: "Direct-to-garment printing",
      id: "direct-to-garment",
      equipment: [
        ["Garment rack", 8],
        ["Pretreatment tank", 1],
      ],
      kind: "production",
      machines: [
        ["Digital garment printer", 1],
        ["Pretreatment spray unit", 1],
      ],
    },
    {
      name: "Curing and fastness test",
      id: "curing-test",
      kind: "laboratory",
      machines: [
        ["Print curing test oven", 1],
        ["Wash fastness tester", 1],
        ["Crock meter (rubbing fastness)", 1],
      ],
    },
    {
      name: "Print and embroidery quality",
      id: "print-quality",
      equipment: [
        ["Inspection table", 4],
        ["Misprint reject bin", 4],
        ["Folding table", 2],
      ],
      kind: "quality",
      machines: [
        ["Metal detector (conveyor)", 1],
        ["Spot gun booth", 1],
        ["Steam press table", 2],
        ["Steam boiler, mini", 1],
      ],
    },
    {
      name: "Panel send-out and return",
      id: "send-out-return",
      equipment: [["Van loading cage", 2]],
      kind: "despatch",
    },
    {
      name: "Finished panel store",
      id: "finished-panel-store",
      equipment: [["Finished panel rack", 20]],
      kind: "store",
    },
    {
      name: "Embroidery and print maintenance",
      id: "embroidery-printing-maintenance",
      equipment: [["Spare parts cabinet", 4]],
      kind: "maintenance",
      machines: [
        ["Embroidery head service bench", 1],
        ["Screen press service bench", 1],
      ],
    },
    {
      name: "Screen reclaim effluent",
      id: "screen-reclaim-effluent",
      equipment: [["Effluent holding tank", 1]],
      kind: "effluent",
      machines: [
        ["Screen reclaim effluent treatment unit", 1],
        ["Effluent pH meter", 1],
      ],
    },
    {
      name: "Print sample room",
      id: "sample-room",
      equipment: [["Sample rack", 4]],
      kind: "sample",
      machines: [
        ["Print strike-off table", 1],
        ["Heat press, sample", 1],
        ["Sample embroidery machine, single head", 1],
      ],
    },
    {
      name: "Order planning and job cards",
      id: "order-planning",
      kind: "planning",
    },
  ],
};
