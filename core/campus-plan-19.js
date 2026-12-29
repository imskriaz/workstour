export default {
  slug: "commission-dye-house",
  name: "Commission dyeing, printing and finishing house",
  campus: 19,
  size: "six dyeing machines, one print line and one stenter for many customers' lots (CAMPUSES 4.19 design size); counts are per shift for this size",
  shares: {
    "finished-lot-store": {
      name: "Finished lot store and despatch",
      basis:
        "Design value until compared with a Bangladesh site plan: each customer's finished lot waits in the store until collected, and despatch is the loading end of the finished goods godown, not a building of its own: goods leave from the dock where they are stored.",
      gather: true,
    },
    "customer-lot-store": {
      name: "Customer lot store",
      basis:
        "Design value until compared with a Bangladesh site plan: each customer's lot is received, grey-inspected and held in one store until it is dyed.",
    },
    "colour-kitchen": {
      name: "Dye store and colour kitchen",
      basis:
        "Design value until compared with a Bangladesh site plan: the dye and chemical store opens onto the colour kitchen that weighs from it.",
    },
    "dye-house": {
      name: "Dye house",
      basis:
        "Design value until compared with a Bangladesh site plan: pretreatment and dyeing machines stand in one dye house.",
    },
    "print-house": {
      name: "Print house",
      basis:
        "Design value until compared with a Bangladesh site plan: screen engraving serves the print line in one print house.",
    },
    "finishing-hall": {
      name: "Finishing and inspection hall",
      basis:
        "Design value until compared with a Bangladesh site plan: stenter, compactor, folding and final inspection run in one hall.",
    },
  },
  sections: [
    {
      name: "Order desk and job cards",
      id: "order-desk",
      equipment: [
        ["Order counter", 1],
        ["Shade library", 2],
      ],
      kind: "office",
    },
    {
      name: "Customer lot receiving and tagging",
      id: "customer-lot-receiving",
      equipment: [
        ["Platform scale", 1],
        ["Receiving table", 2],
      ],
      share: "customer-lot-store",
      kind: "receiving",
    },
    {
      name: "Grey inspection and batching by customer lot",
      id: "grey-inspection",
      equipment: [
        ["A-frame", 6],
        ["Roll trolley", 4],
        ["Lot separator rack", 4],
      ],
      share: "customer-lot-store",
      kind: "inspection",
      machines: [
        ["Fabric inspection machine", 2],
        ["Batching and stitching machine", 1],
        ["GSM cutter and balance", 1],
      ],
    },
    {
      name: "Customer lot store",
      id: "customer-lot-store",
      equipment: [
        ["Lot rack with shelf label", 20],
        ["A-frame", 6],
      ],
      share: "customer-lot-store",
      kind: "store",
    },
    {
      name: "Dye and chemical store with drum handling",
      id: "dye-chemical-store",
      equipment: [
        ["Drum trolley", 4],
        ["Chemical storage rack", 12],
        ["Chemical bund and spill kit", 2],
      ],
      share: "colour-kitchen",
      kind: "store",
      machines: [["Drum tipper", 2]],
    },
    {
      name: "Colour kitchen and dispensing",
      id: "colour-kitchen",
      equipment: [["Chemical bund and spill kit", 1]],
      share: "colour-kitchen",
      kind: "preparation",
      machines: [
        ["Dispensing station with dosing pumps", 2],
        ["Dye stock mixing tank", 4],
        ["Print paste mixer", 1],
        ["Digital balance", 2],
      ],
    },
    {
      name: "Lab-dip and shade matching",
      id: "lab-dip",
      equipment: [
        ["Light box (daylight and store lamps)", 1],
        ["Shade card library", 1],
      ],
      kind: "sample",
      machines: [
        ["Lab-dip beaker dyeing machine", 1],
        ["Spectrophotometer", 1],
      ],
    },
    {
      name: "Pretreatment: singeing, desizing, scouring and bleaching",
      id: "pretreatment",
      equipment: [
        ["A-frame", 6],
        ["Chemical dosing drum", 6],
      ],
      share: "dye-house",
      kind: "preparation",
      machines: [
        ["Singeing machine", 1],
        ["Scouring and bleaching jet", 2],
        ["Desizing range", 1],
        ["Absorbency tester", 1],
      ],
    },
    {
      name: "Dyeing: jet and package machines of mixed sizes",
      id: "dyeing",
      equipment: [["Batch trolley", 8]],
      share: "dye-house",
      kind: "production",
      machines: [
        ["Jet dyeing machine", 4],
        ["Package dyeing machine", 2],
      ],
    },
    {
      name: "Print design studio",
      id: "print-design",
      equipment: [
        ["Light table", 1],
        ["Swatch file cabinet", 2],
      ],
      kind: "design",
      machines: [
        ["Design workstation with CAD software", 2],
        ["Scanner", 1],
      ],
    },
    {
      name: "Screen engraving",
      id: "screen-engraving",
      equipment: [["Screen rack", 4]],
      share: "print-house",
      kind: "preparation",
      machines: [
        ["Laser screen engraver", 1],
        ["Screen washout unit", 1],
        ["Screen dryer", 1],
      ],
    },
    {
      name: "Print line: rotary, flat-bed and digital, steamer or ager, curing and washing range",
      id: "printing-line",
      equipment: [["A-frame", 8]],
      share: "print-house",
      kind: "production",
      machines: [
        ["Rotary screen printer", 1],
        ["Flat-bed screen printer", 1],
        ["Digital printer", 1],
        ["Steamer or ager", 1],
        ["Curing oven", 1],
        ["Print washing range", 1],
      ],
    },
    {
      name: "Stenter, compactor and folding",
      id: "stenter-finishing",
      equipment: [
        ["A-frame", 6],
        ["Batch trolley", 4],
      ],
      share: "finishing-hall",
      kind: "finishing",
      machines: [
        ["Stenter", 1],
        ["Compactor", 1],
        ["Folding machine", 1],
        ["Hydro-extractor", 1],
      ],
    },
    {
      name: "Finished fabric inspection and shade matching",
      id: "finished-inspection",
      equipment: [
        ["A-frame", 6],
        ["Roll trolley", 4],
        ["Mending table", 2],
      ],
      share: "finishing-hall",
      kind: "inspection",
      machines: [
        ["Fabric inspection machine", 2],
        ["Shade matching cabinet (light box)", 1],
      ],
    },
    {
      name: "Finished customer lot store",
      id: "finished-lot-store",
      equipment: [
        ["Lot rack with shelf label", 20],
        ["Pallet", 30],
      ],
      share: "finished-lot-store",
      kind: "store",
    },
    {
      name: "Effluent collection and transfer to the shared plant",
      id: "effluent-collection",
      equipment: [["Chemical bund and spill kit", 1]],
      kind: "effluent",
      machines: [
        ["Effluent collection sump pump", 2],
        ["Effluent flow meter", 1],
        ["Effluent pH meter", 1],
      ],
    },
    {
      name: "Customer lot testing laboratory",
      id: "quality-lab",
      equipment: [["Specimen rack", 3]],
      kind: "laboratory",
      machines: [
        ["GSM cutter and balance", 1],
        ["Fabric tensile tester", 1],
        ["Crockmeter", 1],
        ["Wash fastness tester", 1],
        ["Light fastness cabinet", 1],
        ["Spectrophotometer", 1],
        ["pH meter", 1],
        ["Shrinkage washer", 1],
      ],
    },
    {
      name: "Quality assurance office",
      id: "quality-office",
      equipment: [["Quality file cabinet", 3]],
      kind: "quality",
    },
    {
      name: "Production planning",
      id: "production-planning",
      kind: "planning",
    },
    {
      name: "Lot-wise despatch and delivery note",
      id: "despatch",
      equipment: [
        ["Platform scale", 1],
        ["Pallet truck", 2],
      ],
      share: "finished-lot-store",
      kind: "despatch",
    },
    {
      name: "Department maintenance",
      id: "department-maintenance",
      equipment: [
        ["Spare parts bin", 30],
        ["Tool cabinet", 2],
      ],
      kind: "maintenance",
      machines: [
        ["Welding set", 1],
        ["Angle grinder", 1],
      ],
    },
  ],
};
