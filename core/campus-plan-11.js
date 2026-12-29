export default {
  slug: "intimates-socks",
  name: "Intimates and socks",
  campus: 11,
  size: "lingerie: three sewing lines of about 12 machines and a fit room; socks: 10 sock knitting machines and 10 toe-closing units; tights: 4 knitting machines, 2 linking units and 2 boarding units (design values, not sourced); counts per shift",
  shares: {
    "finished-goods": {
      name: "Finished goods warehouse and loading bay",
      basis:
        "Design value until compared with a Bangladesh site plan: both units' finished goods wait in one warehouse, and despatch is the loading end of the finished goods godown, not a building of its own: goods leave from the dock where they are stored.",
      gather: true,
    },
  },
  sections: [
    {
      name: "Lingerie fabric receiving and inspection",
      id: "fabric-receiving-inspection",
      equipment: [
        ["Roll trolley", 4],
        ["Roll tag printer", 1],
      ],
      kind: "inspection",
      machines: [
        ["Fabric inspection machine, lingerie", 1],
        ["Fabric weight (GSM) cutter and balance", 1],
      ],
    },
    {
      name: "Fabric, foam and trims store",
      id: "fabric-foam-trims-store",
      equipment: [
        ["Fabric rack", 20],
        ["Foam rack", 8],
        ["Trims rack", 16],
        ["Trims inspection table", 1],
      ],
      kind: "store",
    },
    {
      name: "Lay and die cutting",
      id: "lay-and-die-cutting",
      equipment: [["Cutting table", 2]],
      kind: "preparation",
      machines: [
        ["Die cutting press", 1],
        ["Laser cutter, fabric and foam", 1],
        ["Straight knife cutter", 1],
      ],
    },
    {
      name: "Cup moulding",
      id: "cup-moulding",
      kind: "production",
      machines: [["Cup moulding press, heated mould", 2]],
    },
    {
      name: "Bonding and lamination",
      id: "bonding-lamination",
      kind: "production",
      machines: [
        ["Bonding press, heated", 2],
        ["Lamination press", 1],
        ["Bonding tape applicator", 1],
      ],
    },
    {
      name: "Ultrasonic and laser seam sealing",
      id: "ultrasonic-laser-seam",
      kind: "production",
      machines: [
        ["Ultrasonic seam sealer", 2],
        ["Laser seam sealer", 1],
      ],
    },
    {
      name: "Lingerie sewing lines (three lines)",
      id: "lingerie-sewing",
      equipment: [
        ["Sewing centre table", 3],
        ["Thread stand", 36],
        ["Line trolley", 3],
      ],
      kind: "production",
      machines: [
        ["Zigzag machine", 12],
        ["Elastic attach machine", 6],
        ["Bartack machine", 3],
        ["Overlock, 3-thread", 3],
        ["Flatlock machine", 3],
        ["Single-needle lockstitch machine", 6],
        ["Buttonhole machine", 3],
      ],
    },
    {
      name: "Underwire and hook-and-eye attach",
      id: "wire-hook-attach",
      kind: "production",
      machines: [
        ["Underwire insertion machine", 2],
        ["Hook-and-eye attach machine", 2],
        ["Wire casing machine", 1],
      ],
    },
    {
      name: "Fit room and stretch check",
      id: "fit-room",
      equipment: [
        ["Fit form, bust", 4],
        ["Shade light box (garment)", 1],
      ],
      kind: "quality",
      machines: [["Stretch tester", 1]],
    },
    {
      name: "Lingerie finishing and packing",
      id: "lingerie-finishing-packing",
      equipment: [
        ["Packing table", 4],
        ["Reject bin", 1],
      ],
      kind: "finishing",
      machines: [
        ["Steam form press", 2],
        ["Metal detector (conveyor)", 1],
        ["Poly-bag sealer", 1],
      ],
    },
    {
      name: "Lingerie needle store",
      id: "lingerie-needle-store",
      equipment: [
        ["Sewing needle cabinet", 2],
        ["Broken-needle control box", 2],
      ],
      kind: "store",
    },
    {
      name: "Lingerie sewing mechanics",
      id: "lingerie-maintenance",
      kind: "maintenance",
      machines: [
        ["Sewing machine repair bench", 2],
        ["Test stitch station", 1],
      ],
    },
    {
      name: "Lingerie sample room",
      id: "lingerie-sample-room",
      equipment: [
        ["Sample cutting table", 1],
        ["Pattern storage cabinet", 2],
      ],
      kind: "sample",
      machines: [
        ["Sample lockstitch machine", 2],
        ["Sample zigzag machine", 1],
        ["Sample die press", 1],
        ["CAD pattern workstation", 2],
        ["Pattern plotter (A0)", 1],
      ],
    },
    {
      name: "Lingerie finished goods store",
      id: "lingerie-finished-store",
      equipment: [
        ["Pallet rack", 16],
        ["Pallet truck", 2],
      ],
      share: "finished-goods",
      kind: "store",
    },
    {
      name: "Merchandising, planning and work study",
      id: "merchandising-planning",
      kind: "planning",
    },
    {
      name: "Socks yarn testing",
      id: "socks-yarn-testing",
      equipment: [["Lot sample bin", 4]],
      kind: "laboratory",
      machines: [
        ["Yarn count balance (wrap reel)", 1],
        ["Yarn strength tester (tensile)", 1],
        ["Conditioning cabinet", 1],
      ],
    },
    {
      name: "Socks yarn store and winding",
      id: "socks-yarn-winding",
      equipment: [
        ["Yarn cone rack", 12],
        ["Cone trolley", 4],
      ],
      kind: "preparation",
      machines: [["Cone winder", 2]],
    },
    {
      name: "Sock knitting",
      id: "sock-knitting",
      equipment: [
        ["Cone creel", 10],
        ["Sock tube bin", 10],
      ],
      kind: "production",
      machines: [["Sock knitting machine, cylinder (96 to 168 needles)", 10]],
    },
    {
      name: "Toe closing",
      id: "toe-closing",
      equipment: [["Sock tube trolley", 6]],
      kind: "production",
      machines: [["Toe-closing unit (linking)", 10]],
    },
    {
      name: "Sock turning and inspection on forms",
      id: "sock-turning-inspection",
      equipment: [["Sock form", 200]],
      kind: "inspection",
      machines: [
        ["Sock turning station", 2],
        ["Sock inspection station", 2],
      ],
    },
    {
      name: "Sock boarding",
      id: "sock-boarding",
      equipment: [["Board form trolley", 8]],
      kind: "finishing",
      machines: [["Steam boarding machine", 2]],
    },
    {
      name: "Sock pairing, banding and packing",
      id: "sock-pairing-banding",
      equipment: [
        ["Pairing table", 4],
        ["Carton stack", 4],
      ],
      kind: "finishing",
      machines: [["Sock banding machine", 2]],
    },
    {
      name: "Tights knitting and linking",
      id: "tights-knitting",
      equipment: [
        ["Cone creel", 4],
        ["Tights board form", 40],
      ],
      kind: "production",
      machines: [
        ["Tights knitting machine, footed", 4],
        ["Tights linking machine", 2],
        ["Tights boarding and heat-setting unit", 2],
      ],
    },
    {
      name: "Sock needle store",
      id: "socks-needle-store",
      equipment: [
        ["Needle and sinker cabinet", 3],
        ["Broken-needle control box", 1],
      ],
      kind: "store",
    },
    {
      name: "Sock machine maintenance",
      id: "socks-maintenance",
      equipment: [["Spare parts cabinet", 4]],
      kind: "maintenance",
      machines: [["Sock machine service bench", 1]],
    },
    {
      name: "Sock finished goods store",
      id: "socks-finished-store",
      equipment: [
        ["Pallet rack", 12],
        ["Pallet truck", 1],
      ],
      share: "finished-goods",
      kind: "store",
    },
    {
      name: "Loading bay for intimates and socks",
      id: "loading-bay",
      equipment: [["Van lashing kit", 2]],
      share: "finished-goods",
      kind: "despatch",
    },
  ],
};
