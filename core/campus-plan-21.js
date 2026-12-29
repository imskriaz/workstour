export default {
  slug: "loom-cluster",
  name: "Loom cluster: power-loom sheds and household handlooms",
  campus: 21,
  size: "six small power-loom sheds of 8 to 12 looms and a lane of twelve weavers' homes (design values)",
  sections: [
    {
      name: "Yarn trader's shop and hank store",
      id: "yarn-market",
      equipment: [
        ["Hank store rack", 4],
        ["Yarn bundle", 200],
      ],
      kind: "receiving",
      machines: [
        ["Yarn count balance and wrap reel", 1],
        ["Hand yarn strength tester (lea)", 1],
      ],
    },
    {
      name: "Dye yard: vats and drying lines",
      id: "dye-yard",
      equipment: [
        ["Drying line", 4],
        ["Hank drying pole", 40],
        ["Dye stock drum", 10],
        ["Water tank (dye yard)", 2],
        ["Spill tray (bund)", 2],
      ],
      kind: "preparation",
      machines: [["Dye vat with stirrer", 2]],
    },
    {
      name: "Charkha winding and street warping",
      id: "warping-lane",
      equipment: [["Warp post", 2]],
      kind: "preparation",
      machines: [
        ["Charkha bobbin winder", 6],
        ["Street warping frame", 1],
        ["Size cooking pot", 2],
      ],
    },
    {
      name: "Power-loom sheds",
      id: "power-loom-sheds",
      equipment: [
        ["Warp beam", 60],
        ["Cloth roll", 60],
      ],
      kind: "production",
      machines: [
        ["Plain shuttle power loom", 60],
        ["Line-shaft drive motor", 6],
        ["Pirn winding machine (hand-turned)", 6],
      ],
    },
    {
      name: "Household handlooms",
      id: "handloom-homes",
      equipment: [["Warp beam (handloom)", 12]],
      kind: "production",
      machines: [["Handloom (pit or frame)", 12]],
    },
    {
      name: "Hand calendering, folding and stamping",
      id: "hand-finishing",
      equipment: [["Folding table", 2]],
      kind: "finishing",
      machines: [["Hand calender", 2]],
    },
    {
      name: "Cloth checking and fabric weight",
      id: "cloth-checking",
      equipment: [["Roll rack", 4]],
      kind: "inspection",
      machines: [
        ["Cloth inspection frame", 2],
        ["GSM sample cutter and balance", 1],
      ],
    },
    {
      name: "Dye waste soakpit and drain",
      id: "dye-waste-soakpit",
      kind: "effluent",
      machines: [["Dye waste settling pit pump", 1]],
    },
    {
      name: "Electricity supply and generator",
      id: "cluster-power",
      kind: "utilities",
      machines: [
        ["Distribution board", 1],
        ["Diesel generator", 1],
      ],
    },
    {
      name: "Loom repair bench",
      id: "loom-repair-bench",
      kind: "maintenance",
      machines: [["Bench drill", 1]],
    },
    {
      name: "Weekly cloth market stall",
      id: "cloth-market-stall",
      equipment: [
        ["Market stall", 1],
        ["Cloth bale", 20],
      ],
      kind: "despatch",
    },
    {
      name: "Yarn and cloth store",
      id: "yarn-cloth-store",
      equipment: [["Cloth rack", 6]],
      kind: "store",
    },
  ],
};
