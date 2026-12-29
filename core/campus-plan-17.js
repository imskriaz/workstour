export default {
  slug: "silk",
  name: "Silk: sericulture, reeling, throwing and weaving",
  campus: 17,
  size: "a mulberry plot and rearing house, a reeling shed, a throwing room and a weaving shed of 19 power looms (the number the Rajshahi state factory reopened with)",
  shares: {
    "silk-store": {
      name: "Silk store and despatch",
      basis:
        "Design value until compared with a Bangladesh site plan: despatch is the loading end of the finished goods godown, not a building of its own: goods leave from the dock where they are stored.",
      gather: true,
    },
    "cocoon-store": {
      name: "Cocoon receiving and stifling",
      basis:
        "Design value until compared with a Bangladesh site plan: cocoons are weighed, stifled and sorted in one store.",
    },
    "reeling-hall": {
      name: "Reeling hall",
      basis:
        "Design value until compared with a Bangladesh site plan: cooking pans stand beside the reeling basins, with re-reeling at the end of the same hall.",
    },
    "weaving-shed": {
      name: "Weaving shed",
      basis:
        "Design value until compared with a Bangladesh site plan: warping and beaming stand in the shed they feed.",
    },
  },
  sections: [
    {
      name: "Mulberry plot",
      id: "mulberry-plot",
      equipment: [["Leaf basket", 50]],
      kind: "production",
      machines: [
        ["Leaf shredder", 1],
        ["Power sprayer", 1],
        ["Plot irrigation pump", 1],
      ],
    },
    {
      name: "Rearing house: silkworms from chawki to cocoon",
      id: "rearing-house",
      equipment: [["Mounting frame", 20]],
      kind: "production",
      machines: [
        ["Rearing house humidifier", 1],
        ["Rearing house heater and fan", 1],
        ["Disinfection sprayer", 1],
      ],
    },
    {
      name: "Cocoon receiving and weighing",
      id: "cocoon-receiving",
      equipment: [["Cocoon crate", 40]],
      share: "cocoon-store",
      kind: "receiving",
      machines: [["Cocoon weighing scale", 2]],
    },
    {
      name: "Stifling and sorting",
      id: "stifling-sorting",
      equipment: [["Sorting table", 4]],
      share: "cocoon-store",
      kind: "preparation",
      machines: [["Stifling chamber", 1]],
    },
    {
      name: "Cooking",
      id: "cooking-basins",
      share: "reeling-hall",
      kind: "preparation",
      machines: [["Cooking basin", 2]],
    },
    {
      name: "Reeling: multi-end basins",
      id: "reeling-multi-end",
      share: "reeling-hall",
      kind: "production",
      machines: [["Reeling basin, multi-end (about 20 ends)", 10]],
    },
    {
      name: "Reeling: automatic set",
      id: "reeling-automatic",
      equipment: [["Automatic reel", 2]],
      share: "reeling-hall",
      kind: "production",
      machines: [["Automatic reeling machine (about 400 ends)", 1]],
    },
    {
      name: "Re-reeling and skein testing",
      id: "re-reeling-skein-test",
      share: "reeling-hall",
      kind: "finishing",
      machines: [
        ["Re-reeling machine", 4],
        ["Yarn count and denier skein balance", 1],
      ],
    },
    {
      name: "Waste silk (floss) carding and spinning",
      id: "floss-waste-silk",
      equipment: [["Floss bale", 20]],
      kind: "production",
      machines: [
        ["Floss opener (waste silk)", 1],
        ["Waste silk spinning frame", 2],
      ],
    },
    {
      name: "Throwing: winding, doubling and twisting",
      id: "throwing",
      kind: "production",
      machines: [
        ["Silk winding machine", 1],
        ["Silk doubling frame", 1],
        ["Silk twisting frame", 1],
      ],
    },
    {
      name: "Degumming and dyeing",
      id: "degumming-dyeing",
      equipment: [
        ["Soap and alkali drum", 10],
        ["Dye stock drum", 10],
        ["Spill containment bund", 1],
      ],
      kind: "production",
      machines: [
        ["Degumming bath", 2],
        ["Dye bath", 2],
        ["Liquor pump", 2],
      ],
    },
    {
      name: "Warping and beaming",
      id: "warping",
      equipment: [["Warp beam", 19]],
      share: "weaving-shed",
      kind: "preparation",
      machines: [["Warping machine", 1]],
    },
    {
      name: "Weaving shed with jacquard looms",
      id: "weaving-shed",
      share: "weaving-shed",
      kind: "production",
      machines: [["Power loom with jacquard", 19]],
    },
    {
      name: "Silk cloth finishing: washing, drying and calendering",
      id: "silk-cloth-finishing",
      equipment: [["Cloth roll trolley (finishing)", 2]],
      kind: "finishing",
      machines: [
        ["Cloth washing machine (silk)", 1],
        ["Cloth drying tenter (silk)", 1],
        ["Silk calender", 1],
      ],
    },
    {
      name: "Silk cloth inspection and fabric weight",
      id: "fabric-inspection",
      equipment: [["Roll trolley", 2]],
      kind: "inspection",
      machines: [
        ["Fabric inspection machine (lit table)", 1],
        ["GSM sample cutter and balance", 1],
      ],
    },
    {
      name: "Effluent and sericin recovery",
      id: "silk-effluent",
      kind: "effluent",
      machines: [
        ["Sericin recovery filter", 1],
        ["Effluent neutraliser tank", 1],
        ["Effluent pump", 2],
      ],
    },
    {
      name: "Silk laboratory",
      id: "silk-laboratory",
      kind: "laboratory",
      machines: [
        ["Yarn strength tester (tensile)", 1],
        ["Yarn count and denier skein balance", 1],
        ["Fibre microscope", 1],
      ],
    },
    {
      name: "Sample reeling and buyer approval",
      id: "sample-reeling",
      kind: "sample",
      machines: [["Sample reeling unit", 1]],
    },
    {
      name: "Humidification plant for the weaving shed",
      id: "humidification-utilities",
      kind: "utilities",
      machines: [["Shed humidifier", 1]],
    },
    {
      name: "Raw silk and finished yarn store",
      id: "silk-store",
      equipment: [["Yarn reel store rack", 20]],
      share: "silk-store",
      kind: "store",
    },
    {
      name: "Silk mill maintenance",
      id: "silk-maintenance",
      kind: "maintenance",
      machines: [["Bench grinder", 1]],
    },
    {
      name: "In-process quality control",
      id: "in-process-quality",
      kind: "quality",
    },
    {
      name: "Production planning office",
      id: "production-planning-office",
      kind: "planning",
    },
    {
      name: "Packing and despatch of silk",
      id: "packing-despatch",
      equipment: [["Pallet", 10]],
      share: "silk-store",
      kind: "despatch",
      machines: [["Packing press", 1]],
    },
  ],
};
