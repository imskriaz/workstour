export default {
  slug: "wool",
  name: "Wool: scouring, worsted and woollen routes",
  campus: 16,
  size: "one scouring line feeding a worsted and a woollen route (design; no Bangladesh wool mill found, references from the wool industry guides)",
  shares: {
    "finished-goods": {
      name: "Finished goods store and despatch",
      basis:
        "Design value until compared with a Bangladesh site plan: despatch is the loading end of the finished goods godown, not a building of its own: goods leave from the dock where they are stored.",
      gather: true,
    },
    "wool-receiving": {
      name: "Wool receiving and sorting",
      basis:
        "Design value until compared with a Bangladesh site plan: greasy wool is weighed and sorted in one store.",
    },
    "scouring-line": {
      name: "Scouring and carbonising line",
      basis:
        "Design value until compared with a Bangladesh site plan: scouring, drying and carbonising are one wet line.",
    },
    "combing-shed": {
      name: "Worsted combing shed",
      basis:
        "Design value until compared with a Bangladesh site plan: blending, carding, gilling and combing run as one flow.",
    },
    "spinning-shed": {
      name: "Spinning shed",
      basis:
        "Design value until compared with a Bangladesh site plan: worsted and woollen spinning share one spinning shed.",
    },
    "piece-finishing": {
      name: "Piece dyeing and finishing",
      basis:
        "Design value until compared with a Bangladesh site plan: piece dyeing and wet finishing share one wet hall.",
    },
  },
  sections: [
    {
      name: "Greasy wool receiving and weighing",
      id: "wool-receiving",
      equipment: [["Wool bale", 60]],
      share: "wool-receiving",
      kind: "receiving",
      machines: [["Bale weighing scale", 1]],
    },
    {
      name: "Wool sorting and fineness grading",
      id: "wool-grading",
      equipment: [
        ["Grading table", 2],
        ["Sorting bin", 12],
      ],
      share: "wool-receiving",
      kind: "inspection",
      machines: [["Wool core sampler and fineness test", 1]],
    },
    {
      name: "Scouring line",
      id: "wool-scouring",
      equipment: [
        ["Detergent dosing tank", 2],
        ["Spill containment bund", 1],
      ],
      share: "scouring-line",
      kind: "preparation",
      machines: [
        ["Scouring wash bowl", 7],
        ["Rake conveyor", 1],
        ["Grease recovery centrifuge", 1],
      ],
    },
    {
      name: "Wool drying",
      id: "wool-drying",
      share: "scouring-line",
      kind: "preparation",
      machines: [["Wool dryer", 1]],
    },
    {
      name: "Carbonising for the woollen route",
      id: "carbonising-woollen",
      equipment: [
        ["Acid tank", 2],
        ["Spill containment bund", 1],
      ],
      share: "scouring-line",
      kind: "preparation",
      machines: [
        ["Carbonising acid bath", 1],
        ["Carbonising oven", 1],
        ["Crusher", 1],
      ],
    },
    {
      name: "Blending and oiling of wool lots",
      id: "blending-oiling",
      equipment: [
        ["Blend bin", 8],
        ["Oil drum (lanolin)", 4],
      ],
      share: "combing-shed",
      kind: "preparation",
      machines: [
        ["Wool bale breaker", 1],
        ["Oil spray unit (lanolin or emulsion)", 1],
        ["Blending hopper", 2],
      ],
    },
    {
      name: "Worsted carding",
      id: "worsted-carding",
      equipment: [
        ["Sliver can (wool)", 40],
        ["Can trolley (wool)", 4],
      ],
      share: "combing-shed",
      kind: "production",
      machines: [["Worsted card (2.5 to 3.5 m wide)", 2]],
    },
    {
      name: "Gilling and combing",
      id: "gilling-combing",
      equipment: [
        ["Top can", 20],
        ["Noil bin", 2],
      ],
      share: "combing-shed",
      kind: "production",
      machines: [
        ["Gill box", 4],
        ["Comb", 4],
      ],
    },
    {
      name: "Top dyeing",
      id: "top-dyeing",
      equipment: [
        ["Top carrier", 4],
        ["Dye stock drum", 20],
        ["Spill containment bund", 1],
      ],
      kind: "production",
      machines: [
        ["Top dyeing vessel", 1],
        ["Liquor pump", 1],
      ],
    },
    {
      name: "Worsted drawing and ring spinning",
      id: "worsted-drawing-spinning",
      equipment: [["Top can (spinning)", 20]],
      share: "spinning-shed",
      kind: "production",
      machines: [
        ["Drawing frame", 2],
        ["Roving frame", 1],
        ["Ring frame (worsted)", 4],
      ],
    },
    {
      name: "Woollen route: card, mule and ring spinning",
      id: "woollen-route",
      equipment: [["Slubbing can", 10]],
      share: "spinning-shed",
      kind: "production",
      machines: [
        ["Woollen card with condenser", 1],
        ["Mule spinning frame", 1],
        ["Woollen ring frame", 1],
      ],
    },
    {
      name: "Weaving yarn store",
      id: "weaving-yarn-store",
      equipment: [["Yarn cone rack", 20]],
      kind: "store",
    },
    {
      name: "Weaving preparation: weft winding and warping",
      id: "weaving-preparation",
      equipment: [
        ["Warp creel", 2],
        ["Warp beam", 12],
      ],
      kind: "preparation",
      machines: [
        ["Weft winding machine (pirn or cop)", 2],
        ["Warping machine (beam warper with creel)", 1],
      ],
    },
    {
      name: "Woollen weaving shed",
      id: "weaving-shed",
      equipment: [
        ["Cloth roll trolley (greige)", 4],
        ["Spare shuttle box", 2],
      ],
      kind: "production",
      machines: [["Power loom, woollen (shuttle)", 12]],
    },
    {
      name: "Burling and mending of greige cloth",
      id: "burling-and-mending",
      equipment: [["Burling table", 4]],
      kind: "finishing",
      machines: [["Burling and picking frame (lit)", 2]],
    },
    {
      name: "Woollen cloth piece dyeing",
      id: "piece-dyeing",
      equipment: [
        ["Dye stock drum", 20],
        ["Spill containment bund", 1],
      ],
      share: "piece-finishing",
      kind: "production",
      machines: [
        ["Jet dyeing machine (cloth)", 1],
        ["Winch dye vessel", 1],
      ],
    },
    {
      name: "Woollen cloth finishing: milling, washing, drying, decatising",
      id: "cloth-finishing",
      equipment: [["Roll trolley", 4]],
      share: "piece-finishing",
      kind: "finishing",
      machines: [
        ["Milling machine (fulling)", 1],
        ["Washing machine (cloth)", 1],
        ["Cloth drying tenter", 1],
        ["Decatising machine", 1],
      ],
    },
    {
      name: "Cloth inspection and fabric weight",
      id: "cloth-inspection",
      equipment: [
        ["A-frame", 4],
        ["Shade light box", 1],
      ],
      kind: "inspection",
      machines: [
        ["Fabric inspection machine (lit table)", 2],
        ["GSM sample cutter and balance", 1],
      ],
    },
    {
      name: "Effluent and grease recovery",
      id: "wool-effluent",
      kind: "effluent",
      machines: [
        ["Effluent neutralising tank", 1],
        ["Biological aeration tank", 1],
        ["Effluent pump", 2],
      ],
    },
    {
      name: "Wool and yarn laboratory",
      id: "wool-laboratory",
      kind: "laboratory",
      machines: [
        ["Fibre diameter analyser", 1],
        ["Yarn count balance and wrap reel", 1],
        ["Yarn strength tester (tensile)", 1],
      ],
    },
    {
      name: "Sample room and shade approval",
      id: "sample-room",
      kind: "sample",
      machines: [
        ["Sample dye pot", 1],
        ["Sample carding unit", 1],
      ],
    },
    {
      name: "Scour and carbonising acid and detergent store (apart from the central store)",
      id: "scour-carbonising-chemical-store",
      equipment: [
        ["Chemical drum", 30],
        ["Chemical store rack", 12],
      ],
      kind: "store",
    },
    {
      name: "Finished goods store",
      id: "finished-goods-store",
      equipment: [
        ["Pallet rack", 20],
        ["Clamp truck", 1],
      ],
      share: "finished-goods",
      kind: "store",
    },
    {
      name: "Scour water heating and steam",
      id: "utility-water-steam",
      equipment: [["Water tank", 2]],
      kind: "utilities",
      machines: [
        ["Scour water heater", 1],
        ["Water softener", 1],
      ],
    },
    {
      name: "Production planning office",
      id: "production-planning-office",
      kind: "planning",
    },
    {
      name: "In-process quality control",
      id: "in-process-quality",
      equipment: [["Quality control trolley", 3]],
      kind: "quality",
    },
    {
      name: "Wool department maintenance",
      id: "department-maintenance",
      kind: "maintenance",
      machines: [["Bench drill and grinder", 2]],
    },
    {
      name: "Packing and despatch",
      id: "packing-despatch",
      equipment: [["Pallet", 20]],
      share: "finished-goods",
      kind: "despatch",
      machines: [["Cloth baling press", 1]],
    },
  ],
};
