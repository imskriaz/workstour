export default {
  slug: "denim-mill",
  name: "Denim mill",
  campus: 6,
  size: "100 looms weaving 3/1 twill, one indigo rope range (24 ropes) and one slasher alternative (CAMPUSES 4.6 design size); counts are per shift for this size",
  shares: {
    "yarn-godown": {
      name: "Yarn godown",
      basis:
        "Design value until compared with a Bangladesh site plan: yarn is received, checked against its challan and stacked in the yarn godown under one roof.",
    },
    "loom-workshop": {
      name: "Loom workshop and stores",
      basis:
        "Design value until compared with a Bangladesh site plan: the loom fitters' workshop keeps its spares in the store beside it.",
    },
    "grey-hall": {
      name: "Grey inspection and store",
      basis:
        "Design value until compared with a Bangladesh site plan: grey cloth is inspected on the frames beside the racks where it waits for processing.",
    },
    "finished-store": {
      name: "Roll store and despatch",
      basis:
        "Design value until compared with a Bangladesh site plan: packed rolls wait in the store at the loading dock they leave from.",
    },
    "indigo-range": {
      name: "Indigo dyeing hall",
      basis:
        "Design value until compared with a Bangladesh site plan: ball warping, the rope or slasher dyeing range and long-chain re-beaming run in one long hall.",
    },
    "sizing-drawing-in": {
      name: "Sizing and drawing-in room",
      basis:
        "Design value until compared with a Bangladesh site plan: the sizing range, drawing-in frames and reed cleaning are the weaving preparatory department.",
    },
    "colour-kitchen": {
      name: "Indigo store and colour kitchen",
      basis:
        "Design value until compared with a Bangladesh site plan: the indigo and chemical store opens onto the colour kitchen that weighs from it.",
    },
    "inspection-packing": {
      name: "Inspection and packing hall",
      basis:
        "Design value until compared with a Bangladesh site plan: finished denim is inspected and rolled for packing in one hall.",
    },
    "effluent-plant": {
      name: "Effluent treatment plant",
      basis:
        "Design value until compared with a Bangladesh site plan: the effluent laboratory is in the treatment plant it controls.",
    },
  },
  sections: [
    {
      name: "Yarn receiving and incoming inspection",
      id: "yarn-receiving",
      equipment: [
        ["Platform scale", 1],
        ["Cone trolley", 8],
      ],
      share: "yarn-godown",
      kind: "receiving",
    },
    {
      name: "Undyed yarn store",
      id: "yarn-store",
      equipment: [
        ["Cone storage rack", 40],
        ["Pallet", 60],
      ],
      share: "yarn-godown",
      kind: "store",
    },
    {
      name: "Yarn testing bench",
      id: "yarn-testing",
      equipment: [["Conditioned sample rack", 2]],
      kind: "laboratory",
      machines: [
        ["Wrap reel and balance", 1],
        ["Yarn tensile tester", 1],
        ["Yarn evenness tester", 1],
      ],
    },
    {
      name: "Winding",
      id: "winding",
      equipment: [
        ["Package trolley", 6],
        ["Package rack", 4],
      ],
      kind: "production",
      machines: [["Automatic cone winder", 6]],
    },
    {
      name: "Ball warping for rope dyeing",
      id: "ball-warping",
      equipment: [
        ["Creel", 4],
        ["Ball truck", 6],
      ],
      share: "indigo-range",
      kind: "preparation",
      machines: [["Ball warper", 2]],
    },
    {
      name: "Indigo rope dyeing range",
      id: "rope-dyeing",
      equipment: [
        ["Ball truck", 6],
        ["Chemical bund and spill kit", 1],
      ],
      share: "indigo-range",
      kind: "production",
      machines: [
        ["Indigo rope dyeing range", 1],
        ["Indigo dye box", 8],
        ["Air oxidation tower with sky rollers", 1],
        ["Indigo vat make-up tank", 2],
        ["Rope coiler", 2],
      ],
    },
    {
      name: "Slasher dyeing range (alternative route)",
      id: "slasher-dyeing",
      equipment: [["Beam truck", 4]],
      share: "indigo-range",
      kind: "production",
      machines: [
        ["Slasher dyeing range", 1],
        ["Slasher dye bath", 6],
        ["Slasher squeeze roller set", 1],
      ],
    },
    {
      name: "Long-chain re-beaming",
      id: "re-beaming",
      equipment: [
        ["Ball truck", 6],
        ["Beam truck", 8],
      ],
      share: "indigo-range",
      kind: "preparation",
      machines: [["Long-chain beamer", 4]],
    },
    {
      name: "Warp beam store",
      id: "warp-beam-store",
      equipment: [
        ["Beam rack", 16],
        ["Beam truck", 4],
      ],
      kind: "store",
    },
    {
      name: "Sizing and size kitchen",
      id: "sizing",
      equipment: [
        ["Size chemical drum", 15],
        ["Beam truck", 4],
      ],
      share: "sizing-drawing-in",
      kind: "preparation",
      machines: [
        ["Sizing machine", 1],
        ["Size jet cooker", 1],
        ["Size mixing tank with agitator", 2],
      ],
    },
    {
      name: "Drawing-in and knotting",
      id: "drawing-in",
      equipment: [["Beam trolley", 4]],
      share: "sizing-drawing-in",
      kind: "preparation",
      machines: [
        ["Drawing-in frame", 2],
        ["Knotting machine", 2],
      ],
    },
    {
      name: "Reed and heald store and cleaning",
      id: "reed-heald-store",
      equipment: [
        ["Reed rack", 6],
        ["Heald frame rack", 6],
        ["Reed cleaning bath", 1],
      ],
      share: "sizing-drawing-in",
      kind: "store",
      machines: [["Reed cleaning machine", 1]],
    },
    {
      name: "Denim weaving shed",
      id: "weaving-shed",
      equipment: [
        ["Beam gaiting trolley", 4],
        ["Weft cone stand", 20],
        ["Cloth roll trolley", 10],
      ],
      kind: "production",
      machines: [
        ["Denim loom (3/1 twill)", 100],
        ["Humidification spray unit", 4],
        ["Overhead cleaning machine", 2],
      ],
    },
    {
      name: "Loom workshop",
      id: "loom-workshop",
      equipment: [
        ["Spare parts bin", 30],
        ["Tool cabinet", 3],
      ],
      share: "loom-workshop",
      kind: "maintenance",
      machines: [
        ["Lathe", 1],
        ["Drilling machine", 1],
        ["Bench grinder", 1],
      ],
    },
    {
      name: "Loom accessories store",
      id: "loom-accessories-store",
      equipment: [["Accessories rack", 8]],
      share: "loom-workshop",
      kind: "store",
    },
    {
      name: "Cloth doffing",
      id: "cloth-doffing",
      equipment: [
        ["Roll trolley", 10],
        ["Roll tag", 200],
      ],
      kind: "production",
      machines: [["Cloth roll lifting hoist", 3]],
    },
    {
      name: "Grey denim inspection and batching",
      id: "grey-inspection",
      equipment: [
        ["A-frame", 10],
        ["Roll trolley", 6],
        ["Mending table", 3],
      ],
      share: "grey-hall",
      kind: "inspection",
      machines: [
        ["Fabric inspection machine", 4],
        ["Batching and stitching machine", 2],
        ["GSM cutter and balance", 1],
      ],
    },
    {
      name: "Grey denim store",
      id: "grey-store",
      equipment: [
        ["Batch rack", 20],
        ["A-frame", 8],
      ],
      share: "grey-hall",
      kind: "store",
    },
    {
      name: "Singeing and desizing",
      id: "singeing-desizing",
      equipment: [
        ["A-frame", 10],
        ["Chemical dosing drum", 6],
      ],
      kind: "preparation",
      machines: [
        ["Singeing machine", 1],
        ["Desizing range", 1],
      ],
    },
    {
      name: "Chemical and indigo store with drum handling",
      id: "chemical-store",
      equipment: [
        ["Drum trolley", 6],
        ["Chemical storage rack", 16],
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
        ["Dye stock mixing tank", 3],
        ["Digital balance", 2],
      ],
    },
    {
      name: "Shade lab and lab-dip",
      id: "shade-lab",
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
      name: "Sample weaving room",
      id: "sample-weaving",
      equipment: [["Sample beam", 6]],
      kind: "sample",
      machines: [["Sample loom", 1]],
    },
    {
      name: "Skewing and sanforising",
      id: "skewing-sanforising",
      equipment: [
        ["A-frame", 8],
        ["Roll trolley", 4],
      ],
      kind: "finishing",
      machines: [
        ["Skew straightener", 1],
        ["Sanforiser", 1],
      ],
    },
    {
      name: "Finished denim inspection and shade matching",
      id: "finished-inspection",
      equipment: [
        ["A-frame", 8],
        ["Roll trolley", 6],
        ["Mending table", 3],
      ],
      share: "inspection-packing",
      kind: "inspection",
      machines: [
        ["Fabric inspection machine", 4],
        ["Shade matching cabinet (light box)", 2],
      ],
    },
    {
      name: "Rolling and packing",
      id: "rolling-packing",
      equipment: [
        ["Packing table", 3],
        ["Roll core", 200],
      ],
      share: "inspection-packing",
      kind: "finishing",
      machines: [
        ["Cloth rolling machine", 2],
        ["Roll wrapping and sealing machine", 1],
        ["Label printer", 1],
      ],
    },
    {
      name: "Finished roll store",
      id: "roll-store",
      equipment: [
        ["Roll rack", 20],
        ["Pallet", 40],
      ],
      share: "finished-store",
      kind: "store",
    },
    {
      name: "Despatch and delivery documents",
      id: "despatch",
      equipment: [
        ["Platform scale", 1],
        ["Pallet truck", 3],
      ],
      share: "finished-store",
      kind: "despatch",
    },
    {
      name: "Quality control laboratory",
      id: "quality-lab",
      equipment: [["Specimen rack", 4]],
      kind: "laboratory",
      machines: [
        ["GSM cutter and balance", 1],
        ["Fabric tensile tester", 1],
        ["Tear tester", 1],
        ["Pilling tester", 1],
        ["Crockmeter", 1],
        ["Wash fastness tester", 1],
        ["Light fastness cabinet", 1],
        ["Spectrophotometer", 1],
        ["pH meter", 1],
        ["Shrinkage washer", 1],
        ["Shrinkage dryer", 1],
      ],
    },
    {
      name: "Quality assurance office",
      id: "quality-office",
      equipment: [["Quality file cabinet", 4]],
      kind: "quality",
    },
    {
      name: "Production planning",
      id: "production-planning",
      kind: "planning",
    },
    {
      name: "Department maintenance",
      id: "department-maintenance",
      equipment: [
        ["Spare parts bin", 50],
        ["Tool cabinet", 3],
      ],
      kind: "maintenance",
      machines: [
        ["Welding set", 1],
        ["Air compressor for tools", 1],
        ["Angle grinder", 2],
      ],
    },
    {
      name: "Effluent treatment plant with indigo recovery",
      id: "effluent-plant",
      equipment: [
        ["Chemical dosing drum", 10],
        ["Chemical bund and spill kit", 1],
      ],
      share: "effluent-plant",
      kind: "effluent",
      machines: [
        ["Bar screen", 1],
        ["Equalisation tank with mixer", 1],
        ["Dosing pumps for acid, alkali and coagulant", 3],
        ["Indigo settling tank", 1],
        ["Aeration tank with blower", 1],
        ["Secondary clarifier", 1],
        ["Sand filter", 1],
        ["Filter press for sludge", 1],
        ["Flow and pH meter at discharge", 1],
      ],
    },
    {
      name: "Effluent laboratory",
      id: "effluent-lab",
      equipment: [["Chemical bund and spill kit", 1]],
      share: "effluent-plant",
      kind: "laboratory",
      machines: [
        ["COD analyser", 1],
        ["Spectrophotometer for colour", 1],
        ["pH meter", 1],
      ],
    },
  ],
};
