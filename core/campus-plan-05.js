export default {
  slug: "woven-fabric-mill",
  name: "Woven fabric mill",
  campus: 5,
  size: "120 air-jet looms, 2 rapier looms and 4 shuttle looms (126 looms in all; CAMPUSES 4.5 design size); counts are per shift for this size",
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
    "yarn-dye-house": {
      name: "Yarn dye house",
      basis:
        "Design value until compared with a Bangladesh site plan: soft winding, package dyeing and drying stand together in one dye house.",
    },
    "winding-warping": {
      name: "Winding and warping room",
      basis:
        "Design value until compared with a Bangladesh site plan: cone winding feeds the warping creels in the same preparatory room.",
    },
    "sizing-drawing-in": {
      name: "Sizing and drawing-in room",
      basis:
        "Design value until compared with a Bangladesh site plan: the sizing range, drawing-in frames and reed cleaning are the weaving preparatory department.",
    },
    pretreatment: {
      name: "Pretreatment range and caustic recovery",
      basis:
        "Design value until compared with a Bangladesh site plan: caustic recovery stands beside the mercerising range it serves.",
    },
    "colour-kitchen": {
      name: "Dye store and colour kitchen",
      basis:
        "Design value until compared with a Bangladesh site plan: the dye and chemical store opens onto the colour kitchen that weighs from it.",
    },
    "print-house": {
      name: "Print house",
      basis:
        "Design value until compared with a Bangladesh site plan: screen engraving serves the printing machines in one print house.",
    },
    "finishing-hall": {
      name: "Finishing hall",
      basis:
        "Design value until compared with a Bangladesh site plan: stenter, sanforising, calendering and surface finishing ranges stand in one finishing hall.",
    },
    "inspection-packing": {
      name: "Inspection and packing hall",
      basis:
        "Design value until compared with a Bangladesh site plan: finished fabric is inspected and rolled for packing in one hall.",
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
      name: "Yarn store",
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
        ["Twist tester", 1],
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
      name: "Winding",
      id: "winding",
      equipment: [
        ["Package trolley", 10],
        ["Package rack", 6],
      ],
      share: "winding-warping",
      kind: "production",
      machines: [
        ["Automatic cone winder", 10],
        ["Package conveyor", 1],
        ["Pirn winder", 2],
        ["Rewinding machine", 2],
      ],
    },
    {
      name: "Warping, direct, sectional and ball",
      id: "warping",
      equipment: [
        ["Creel", 6],
        ["Beam truck", 10],
        ["Package trolley", 10],
      ],
      share: "winding-warping",
      kind: "preparation",
      machines: [
        ["Direct warper", 2],
        ["Sectional warper", 1],
        ["Ball warper", 1],
      ],
    },
    {
      name: "Warp beam store",
      id: "warp-beam-store",
      equipment: [
        ["Beam rack", 20],
        ["Beam truck", 6],
      ],
      kind: "store",
    },
    {
      name: "Sizing and size cooking kitchen",
      id: "sizing",
      equipment: [
        ["Size chemical drum", 20],
        ["Beam truck", 6],
      ],
      share: "sizing-drawing-in",
      kind: "preparation",
      machines: [
        ["Slasher sizing machine", 1],
        ["Size jet cooker", 1],
        ["Size mixing tank with agitator", 2],
        ["Size pick-up tester", 1],
      ],
    },
    {
      name: "Drawing-in and knotting",
      id: "drawing-in",
      equipment: [["Beam trolley", 6]],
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
        ["Reed rack", 8],
        ["Heald frame rack", 8],
        ["Reed cleaning bath", 1],
      ],
      share: "sizing-drawing-in",
      kind: "store",
      machines: [["Reed cleaning machine", 1]],
    },
    {
      name: "Weaving shed",
      id: "weaving-shed",
      equipment: [
        ["Beam gaiting trolley", 6],
        ["Weft cone stand", 20],
        ["Cloth roll trolley", 12],
      ],
      kind: "production",
      machines: [
        ["Air-jet loom", 120],
        ["Rapier loom", 2],
        ["Shuttle loom", 4],
        ["Humidification spray unit", 6],
        ["Overhead cleaning machine", 2],
      ],
    },
    {
      name: "Loom workshop",
      id: "loom-workshop",
      equipment: [
        ["Spare parts bin", 40],
        ["Tool cabinet", 4],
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
      equipment: [
        ["Accessories rack", 10],
        ["Nozzle and feeder bin", 20],
      ],
      share: "loom-workshop",
      kind: "store",
    },
    {
      name: "Cloth doffing",
      id: "cloth-doffing",
      equipment: [
        ["Roll trolley", 12],
        ["Roll tag", 200],
      ],
      kind: "production",
      machines: [["Cloth roll lifting hoist", 4]],
    },
    {
      name: "Grey fabric inspection and batching",
      id: "grey-inspection",
      equipment: [
        ["A-frame", 12],
        ["Roll trolley", 8],
        ["Mending table", 4],
      ],
      share: "grey-hall",
      kind: "inspection",
      machines: [
        ["Fabric inspection machine", 4],
        ["Batching and stitching machine", 2],
        ["Folding and plaiting machine", 1],
        ["GSM cutter and balance", 1],
      ],
    },
    {
      name: "Grey fabric store",
      id: "grey-store",
      equipment: [
        ["Batch rack", 30],
        ["A-frame", 10],
      ],
      share: "grey-hall",
      kind: "store",
    },
    {
      name: "Pretreatment: singeing, desizing, scouring, bleaching, mercerising and heat setting",
      id: "pretreatment",
      equipment: [
        ["A-frame", 20],
        ["Chemical dosing drum", 12],
      ],
      share: "pretreatment",
      kind: "preparation",
      machines: [
        ["Singeing machine", 1],
        ["Desizing and scouring range", 1],
        ["Bleaching range", 1],
        ["Mercerising range", 1],
        ["Heat-setting machine", 1],
        ["Absorbency tester", 1],
      ],
    },
    {
      name: "Chemical recovery: caustic recovery",
      id: "caustic-recovery",
      equipment: [["Chemical bund and spill kit", 1]],
      share: "pretreatment",
      kind: "effluent",
      machines: [
        ["Caustic recovery evaporator", 1],
        ["Caustic holding tank with heat exchanger", 2],
      ],
    },
    {
      name: "Chemical and dye store with drum handling",
      id: "chemical-store",
      equipment: [
        ["Drum trolley", 6],
        ["Chemical storage rack", 20],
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
        ["Print paste mixer", 2],
        ["Digital balance", 2],
        ["Dye liquor filter", 2],
      ],
    },
    {
      name: "Lab-dip and sample dyeing",
      id: "lab-dip",
      equipment: [
        ["Light box (daylight and store lamps)", 1],
        ["Shade card library", 1],
      ],
      kind: "sample",
      machines: [
        ["Lab-dip beaker dyeing machine", 2],
        ["Sample padding machine", 1],
        ["Sample drying and curing oven", 1],
        ["Spectrophotometer", 1],
      ],
    },
    {
      name: "Sample weaving room",
      id: "sample-weaving",
      equipment: [["Sample beam", 6]],
      kind: "sample",
      machines: [["Sample loom", 2]],
    },
    {
      name: "Dyeing: pad-batch, pad-steam, thermosol, jigger, jet and beam",
      id: "dyeing",
      equipment: [
        ["Batch trolley", 10],
        ["A-frame", 12],
      ],
      kind: "production",
      machines: [
        ["Pad-batch padder", 1],
        ["Pad-steam range", 1],
        ["Thermosol unit", 1],
        ["Jigger", 4],
        ["Jet dyeing machine", 2],
        ["Beam dyeing machine", 1],
        ["Heat recovery exchanger for hot dye liquor", 1],
      ],
    },
    {
      name: "Design studio",
      id: "design-studio",
      equipment: [
        ["Light table", 1],
        ["Pattern and swatch file cabinet", 2],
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
        ["Laser screen engraver", 2],
        ["Screen washout unit", 1],
        ["Screen dryer", 1],
      ],
    },
    {
      name: "Printing: rotary, flat-bed and digital, steamer or ager, curing and washing range",
      id: "printing",
      equipment: [["A-frame", 12]],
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
      name: "Stenter and finishing range",
      id: "stenter-finishing",
      equipment: [
        ["A-frame", 12],
        ["Chemical finish drum", 6],
      ],
      share: "finishing-hall",
      kind: "finishing",
      machines: [
        ["Stenter", 3],
        ["Finish padding range", 1],
      ],
    },
    {
      name: "Sanforising and calendering",
      id: "sanforising-calendering",
      equipment: [["A-frame", 8]],
      share: "finishing-hall",
      kind: "finishing",
      machines: [
        ["Sanforiser", 1],
        ["Calender", 1],
      ],
    },
    {
      name: "Surface finishing: raising, sueding, shearing, coating and decatising",
      id: "surface-finishing",
      equipment: [
        ["A-frame", 8],
        ["Coating paste drum", 4],
      ],
      share: "finishing-hall",
      kind: "finishing",
      machines: [
        ["Raising machine (gig or peach)", 1],
        ["Sueding machine", 1],
        ["Shearing machine", 1],
        ["Coating machine", 1],
        ["Decatising machine", 1],
      ],
    },
    {
      name: "Finished fabric inspection and shade matching",
      id: "finished-inspection",
      equipment: [
        ["A-frame", 10],
        ["Roll trolley", 8],
        ["Mending table", 4],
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
        ["Packing table", 4],
        ["Roll core", 300],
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
        ["Roll rack", 30],
        ["Pallet", 60],
      ],
      share: "finished-store",
      kind: "store",
    },
    {
      name: "Despatch and delivery documents",
      id: "despatch",
      equipment: [
        ["Platform scale", 1],
        ["Pallet truck", 4],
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
        ["Spare parts bin", 60],
        ["Tool cabinet", 4],
      ],
      kind: "maintenance",
      machines: [
        ["Welding set", 1],
        ["Air compressor for tools", 1],
        ["Angle grinder", 2],
      ],
    },
    {
      name: "Effluent treatment plant",
      id: "effluent-plant",
      equipment: [
        ["Chemical dosing drum", 12],
        ["Chemical bund and spill kit", 1],
      ],
      share: "effluent-plant",
      kind: "effluent",
      machines: [
        ["Bar screen", 1],
        ["Equalisation tank with mixer", 1],
        ["Dosing pumps for acid, alkali and coagulant", 3],
        ["Flocculation and clarifier", 1],
        ["Aeration tank with blower", 1],
        ["Secondary clarifier", 1],
        ["Sand filter", 1],
        ["Activated carbon filter", 1],
        ["Filter press for sludge", 1],
        ["Flow and pH meter at discharge", 1],
      ],
    },
    {
      name: "Effluent laboratory",
      id: "effluent-lab",
      equipment: [
        ["Fume hood", 1],
        ["Chemical bund and spill kit", 1],
      ],
      share: "effluent-plant",
      kind: "laboratory",
      machines: [
        ["COD analyser", 1],
        ["BOD incubator", 1],
        ["Spectrophotometer for colour and metals", 1],
        ["Turbidity meter", 1],
        ["pH meter", 1],
      ],
    },
  ],
};
