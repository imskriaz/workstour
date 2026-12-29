export default {
  slug: "home-textile-terry",
  name: "Home textile and terry mill",
  campus: 7,
  size: "40 terry looms with ground and pile warps (CAMPUSES 4.7 design size); counts are per shift for this size",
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
      name: "Greige inspection and store",
      basis:
        "Design value until compared with a Bangladesh site plan: grey cloth is inspected on the frames beside the racks where it waits for processing.",
    },
    "finished-store": {
      name: "Finished goods store and despatch",
      basis:
        "Design value until compared with a Bangladesh site plan: cartons wait in the finished goods warehouse, are inspected there and leave by its loading bay.",
    },
    "yarn-dye-house": {
      name: "Yarn dye house",
      basis:
        "Design value until compared with a Bangladesh site plan: winding, package dyeing and rewinding stand together in one dye house.",
    },
    "sizing-drawing-in": {
      name: "Sizing and drawing-in room",
      basis:
        "Design value until compared with a Bangladesh site plan: the sizing range, drawing-in frames and reed cleaning are the weaving preparatory department.",
    },
    "colour-kitchen": {
      name: "Dye store and colour kitchen",
      basis:
        "Design value until compared with a Bangladesh site plan: the dye and chemical store opens onto the colour kitchen that weighs from it.",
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
        ["Cone trolley", 6],
      ],
      share: "yarn-godown",
      kind: "receiving",
    },
    {
      name: "Yarn store",
      id: "yarn-store",
      equipment: [
        ["Cone storage rack", 30],
        ["Pallet", 40],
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
        ["Yarn twist tester", 1],
      ],
    },
    {
      name: "Winding for package dyeing",
      id: "winding-for-dyeing",
      equipment: [
        ["Dye carrier", 20],
        ["Cone trolley", 4],
      ],
      share: "yarn-dye-house",
      kind: "production",
      machines: [["Soft winder", 2]],
    },
    {
      name: "Yarn dyeing: package dyeing and drying",
      id: "yarn-dyeing",
      equipment: [["Dye carrier", 20]],
      share: "yarn-dye-house",
      kind: "production",
      machines: [
        ["Package dyeing machine", 4],
        ["Package dryer", 1],
      ],
    },
    {
      name: "Rewinding and winding of dyed yarn for warping",
      id: "winding-after-dyeing",
      equipment: [
        ["Package trolley", 8],
        ["Package rack", 4],
      ],
      share: "yarn-dye-house",
      kind: "production",
      machines: [["Rewinder", 4]],
    },
    {
      name: "Warping for ground and pile beams",
      id: "warping-ground-pile",
      equipment: [
        ["Creel", 4],
        ["Beam truck", 8],
      ],
      kind: "preparation",
      machines: [
        ["Ground warper", 1],
        ["Pile warper", 1],
      ],
    },
    {
      name: "Warp beam store",
      id: "warp-beam-store",
      equipment: [
        ["Beam rack", 12],
        ["Beam truck", 4],
      ],
      kind: "store",
    },
    {
      name: "Sizing and size kitchen",
      id: "sizing",
      equipment: [
        ["Size chemical drum", 12],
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
      ],
      share: "sizing-drawing-in",
      kind: "store",
      machines: [["Reed cleaning machine", 1]],
    },
    {
      name: "Terry weaving shed",
      id: "terry-weaving-shed",
      equipment: [
        ["Beam gaiting trolley", 4],
        ["Weft cone stand", 12],
        ["Cloth roll trolley", 8],
      ],
      kind: "production",
      machines: [
        ["Terry loom", 40],
        ["Humidification spray unit", 2],
        ["Overhead cleaning machine", 1],
      ],
    },
    {
      name: "Loom workshop",
      id: "loom-workshop",
      equipment: [
        ["Spare parts bin", 20],
        ["Tool cabinet", 2],
      ],
      share: "loom-workshop",
      kind: "maintenance",
      machines: [
        ["Lathe", 1],
        ["Bench grinder", 1],
      ],
    },
    {
      name: "Loom accessories store",
      id: "loom-accessories-store",
      equipment: [["Accessories rack", 6]],
      share: "loom-workshop",
      kind: "store",
    },
    {
      name: "Cloth doffing",
      id: "cloth-doffing",
      equipment: [
        ["Roll trolley", 8],
        ["Roll tag", 150],
      ],
      kind: "production",
      machines: [["Cloth roll lifting hoist", 2]],
    },
    {
      name: "Greige towelling inspection and batching",
      id: "greige-inspection",
      equipment: [
        ["A-frame", 8],
        ["Roll trolley", 6],
        ["Mending table", 2],
      ],
      share: "grey-hall",
      kind: "inspection",
      machines: [
        ["Fabric inspection machine", 2],
        ["Batching and stitching machine", 1],
        ["GSM cutter and balance", 1],
      ],
    },
    {
      name: "Greige towelling store",
      id: "greige-store",
      equipment: [
        ["Batch rack", 15],
        ["A-frame", 6],
      ],
      share: "grey-hall",
      kind: "store",
    },
    {
      name: "Fabric dyeing, bleaching and drying",
      id: "fabric-wet-processing",
      equipment: [["Batch trolley", 8]],
      kind: "production",
      machines: [
        ["Fabric dyeing or bleaching machine", 4],
        ["Hydro-extractor", 1],
        ["Tumble dryer", 2],
      ],
    },
    {
      name: "Chemical and dye store with drum handling",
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
      name: "Lab-dip and sample dyeing",
      id: "lab-dip",
      equipment: [
        ["Light box (daylight and store lamps)", 1],
        ["Shade card library", 1],
      ],
      kind: "sample",
      machines: [
        ["Lab-dip beaker dyeing machine", 2],
        ["Spectrophotometer", 1],
      ],
    },
    {
      name: "Design studio for jacquard and dobby patterns",
      id: "design-studio",
      equipment: [
        ["Pattern card library", 1],
        ["Light table", 1],
      ],
      kind: "design",
      machines: [["Design workstation with CAD software", 1]],
    },
    {
      name: "Sample weaving room",
      id: "sample-weaving",
      equipment: [["Sample beam", 6]],
      kind: "sample",
      machines: [["Sample loom", 1]],
    },
    {
      name: "Shearing, tumbling, length and cross cutting",
      id: "shearing-tumbling-cutting",
      equipment: [
        ["A-frame", 6],
        ["Roll trolley", 4],
      ],
      kind: "finishing",
      machines: [
        ["Shearing machine", 1],
        ["Tumbler", 1],
        ["Length cutter", 1],
        ["Cross cutter", 1],
      ],
    },
    {
      name: "Hemming and labelling",
      id: "hemming-labelling",
      equipment: [
        ["Hemming stack table", 4],
        ["Label roll", 20],
      ],
      kind: "finishing",
      machines: [
        ["Long hemming machine", 2],
        ["Cross hemming machine", 2],
        ["Label stitching machine", 2],
      ],
    },
    {
      name: "Bed linen cutting, sewing and folding",
      id: "bed-linen-cut-sew",
      equipment: [
        ["Cutting table", 2],
        ["Bundle trolley", 6],
      ],
      kind: "production",
      machines: [
        ["Automatic cross-cutting line", 1],
        ["Lockstitch sewing machine", 12],
        ["Overlock machine", 2],
        ["Folding machine", 1],
      ],
    },
    {
      name: "Carpet tufting and backing bay",
      id: "carpet-tufting-backing",
      equipment: [
        ["Yarn creel", 4],
        ["Backing cloth roll", 6],
      ],
      kind: "production",
      machines: [
        ["Tufting machine", 1],
        ["Latex backing coater", 1],
        ["Latex curing oven", 1],
      ],
    },
    {
      name: "Finished towel inspection",
      id: "finished-inspection",
      equipment: [
        ["Inspection table", 4],
        ["Mending table", 2],
      ],
      kind: "inspection",
      machines: [
        ["Fabric inspection machine", 2],
        ["Shade matching cabinet (light box)", 1],
      ],
    },
    {
      name: "Towel folding, packing and cartoning",
      id: "packing-cartoning",
      equipment: [["Packing table", 6]],
      kind: "finishing",
      machines: [
        ["Towel folding machine", 2],
        ["Carton sealer", 1],
        ["Label printer", 1],
      ],
    },
    {
      name: "Finished goods store",
      id: "finished-goods-store",
      equipment: [
        ["Carton rack", 20],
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
        ["Towel absorbency tester", 1],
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
      equipment: [["Quality file cabinet", 3]],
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
        ["Spare parts bin", 40],
        ["Tool cabinet", 2],
      ],
      kind: "maintenance",
      machines: [
        ["Welding set", 1],
        ["Angle grinder", 2],
      ],
    },
    {
      name: "Effluent treatment plant",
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
        ["Flocculation and clarifier", 1],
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
        ["pH meter", 1],
        ["Turbidity meter", 1],
      ],
    },
  ],
};
