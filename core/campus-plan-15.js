export default {
  slug: "nonwovens-technical",
  name: "Nonwovens and technical textiles",
  campus: 15,
  size: "one line of each bonding method at about 3.2 m working width, with ropes, nets and tarpaulin bays (CAMPUSES 4.15 design size); counts are per shift for this size",
  shares: {
    "fibre-store": {
      name: "Fibre store",
      basis:
        "Design value until compared with a Bangladesh site plan: fibre bales are received and stacked in one store.",
    },
    "finished-store": {
      name: "Roll store and despatch",
      basis:
        "Design value until compared with a Bangladesh site plan: packed rolls wait in the store at the loading dock they leave from.",
    },
    "needle-punch": {
      name: "Needle-punch line",
      basis:
        "Design value until compared with a Bangladesh site plan: opening, carding, crosslapping and needling are one continuous line.",
    },
    "coating-hall": {
      name: "Coating, laminating and slitting hall",
      basis:
        "Design value until compared with a Bangladesh site plan: coating, tarpaulin coating and slitting run in one hall.",
    },
    "paste-kitchen": {
      name: "Paste kitchen and chemical store",
      basis:
        "Design value until compared with a Bangladesh site plan: the chemical store opens onto the paste kitchen.",
    },
  },
  sections: [
    {
      name: "Fibre receiving and incoming inspection",
      id: "fibre-receiving",
      equipment: [
        ["Bale weighing scale", 1],
        ["Pallet truck", 3],
      ],
      share: "fibre-store",
      kind: "receiving",
    },
    {
      name: "Fibre store",
      id: "fibre-store",
      equipment: [
        ["Bale rack", 20],
        ["Pallet", 40],
      ],
      share: "fibre-store",
      kind: "store",
    },
    {
      name: "Fibre opening and blending",
      id: "fibre-opening-blending",
      share: "needle-punch",
      kind: "preparation",
      machines: [
        ["Bale opener", 1],
        ["Weigh-pan blender", 1],
        ["Fine opener and cleaner", 1],
        ["Feed duct and conveyor", 1],
        ["Chute feeder", 1],
      ],
    },
    {
      name: "Carding and crosslapping",
      id: "carding-crosslapping",
      equipment: [["Web roll trolley", 4]],
      share: "needle-punch",
      kind: "production",
      machines: [
        ["Card", 2],
        ["Crosslapper", 1],
        ["Web drafter", 1],
      ],
    },
    {
      name: "Needle-punch bonding",
      id: "needle-punch",
      equipment: [
        ["Needle board stock rack", 4],
        ["Felt roll trolley", 4],
      ],
      share: "needle-punch",
      kind: "production",
      machines: [
        ["Needle loom, pre-needling and main needling", 2],
        ["Needle board change bench", 1],
      ],
    },
    {
      name: "Spunbond line",
      id: "spunbond",
      equipment: [
        ["Chip silo", 1],
        ["Roll trolley", 2],
      ],
      kind: "production",
      machines: [
        ["Chip dryer", 1],
        ["Extruder", 1],
        ["Spinneret and quench", 1],
        ["Web forming belt with thermal bonder", 1],
        ["Spunbond winder", 1],
        ["Chemical finishing applicator", 1],
        ["Web dryer", 1],
      ],
    },
    {
      name: "Meltblown line",
      id: "meltblown",
      equipment: [["Roll trolley", 2]],
      kind: "production",
      machines: [
        ["Meltblown beam", 1],
        ["Hot air heater", 1],
        ["Collector drum", 1],
        ["Meltblown extruder", 1],
        ["Meltblown winder", 1],
      ],
    },
    {
      name: "Spunlace line with water filtration",
      id: "spunlace",
      equipment: [["Wet roll trolley", 3]],
      kind: "production",
      machines: [
        ["Spunlace water-jet bonding line", 1],
        ["Suction drum", 1],
        ["Spunlace dryer", 1],
        ["Water filtration unit for spunlace", 1],
        ["Water pump set for jets", 2],
      ],
    },
    {
      name: "Thermal bonding line",
      id: "thermal-bonding",
      equipment: [["Roll trolley", 2]],
      kind: "production",
      machines: [
        ["Through-air thermal bonder", 1],
        ["Calender bonder", 1],
      ],
    },
    {
      name: "Coating and laminating",
      id: "coating-laminating",
      equipment: [
        ["Coating paste drum", 4],
        ["Chemical bund and spill kit", 1],
      ],
      share: "coating-hall",
      kind: "production",
      machines: [
        ["Coater (knife or roller)", 1],
        ["Laminator", 1],
        ["Drying and curing oven", 1],
      ],
    },
    {
      name: "Tarpaulin coating",
      id: "tarpaulin-coating",
      equipment: [
        ["Base cloth roll stand", 2],
        ["Coating paste drum", 4],
      ],
      share: "coating-hall",
      kind: "finishing",
      machines: [
        ["Tarpaulin coating line", 1],
        ["Tarpaulin calender", 1],
      ],
    },
    {
      name: "Slitting and winding",
      id: "slitting-winding",
      equipment: [["Roll trolley", 6]],
      share: "coating-hall",
      kind: "finishing",
      machines: [
        ["Slitter", 2],
        ["Rewinder", 2],
        ["Edge trimmer", 1],
      ],
    },
    {
      name: "Warp knitting for mosquito net",
      id: "warp-knitting-net",
      equipment: [
        ["Warp beam trolley", 4],
        ["Net roll trolley", 4],
      ],
      kind: "production",
      machines: [
        ["Two-bar warp knitting machine", 2],
        ["Warp beam creel", 2],
        ["Take-down roller", 2],
      ],
    },
    {
      name: "Rope and net making",
      id: "rope-net-making",
      equipment: [
        ["Yarn package creel", 4],
        ["Rope roll trolley", 4],
      ],
      kind: "production",
      machines: [
        ["Three and four strand rope twisting machine", 2],
        ["Braider", 1],
        ["Knotless netting machine", 1],
        ["Twine winder", 2],
      ],
    },
    {
      name: "Conversion and sewing: gowns, filters and bags",
      id: "conversion-sewing",
      equipment: [
        ["Cutting table", 2],
        ["Bundle trolley", 4],
      ],
      kind: "production",
      machines: [
        ["Slitter knife for conversion", 2],
        ["Lockstitch sewing machine", 8],
        ["Ultrasonic sealer", 2],
        ["Cutting press", 1],
        ["Folding machine", 1],
      ],
    },
    {
      name: "Coating paste kitchen",
      id: "coating-paste-kitchen",
      equipment: [["Chemical bund and spill kit", 1]],
      share: "paste-kitchen",
      kind: "preparation",
      machines: [
        ["Paste mixer", 2],
        ["Dosing pump", 3],
        ["Viscosity meter", 1],
      ],
    },
    {
      name: "Chemical store with drum handling",
      id: "chemical-store",
      equipment: [
        ["Drum trolley", 4],
        ["Chemical storage rack", 12],
        ["Chemical bund and spill kit", 2],
      ],
      share: "paste-kitchen",
      kind: "store",
      machines: [["Drum tipper", 1]],
    },
    {
      name: "Effluent treatment plant",
      id: "effluent-plant",
      equipment: [
        ["Chemical dosing drum", 8],
        ["Chemical bund and spill kit", 1],
      ],
      kind: "effluent",
      machines: [
        ["Bar screen", 1],
        ["Equalisation tank with mixer", 1],
        ["Dosing pumps for acid, alkali and coagulant", 3],
        ["Flocculation and clarifier", 1],
        ["Aeration tank with blower", 1],
        ["Filter press for sludge", 1],
        ["Flow and pH meter at discharge", 1],
      ],
    },
    {
      name: "Technical textile laboratory",
      id: "quality-lab",
      equipment: [["Specimen rack", 4]],
      kind: "laboratory",
      machines: [
        ["GSM cutter and balance", 1],
        ["Fabric tensile tester", 1],
        ["Yarn tensile tester", 1],
        ["Wrap reel and balance", 1],
        ["Air permeability tester", 1],
        ["Filtration efficiency tester", 1],
        ["Hydrostatic head tester", 1],
        ["Thickness gauge", 1],
        ["Abrasion tester", 1],
        ["Flammability chamber", 1],
        ["pH meter", 1],
        ["Puncture force tester", 1],
      ],
    },
    {
      name: "Finished roll inspection",
      id: "finished-inspection",
      equipment: [
        ["Roll trolley", 4],
        ["Inspection table", 2],
      ],
      kind: "inspection",
      machines: [["Fabric inspection machine", 2]],
    },
    {
      name: "Rolling, packing and cartoning",
      id: "packing-despatch-prep",
      equipment: [
        ["Packing table", 3],
        ["Roll core", 100],
      ],
      kind: "finishing",
      machines: [
        ["Cloth rolling machine", 1],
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
      name: "Effluent laboratory",
      id: "effluent-lab",
      equipment: [["Chemical bund and spill kit", 1]],
      kind: "laboratory",
      machines: [
        ["COD analyser", 1],
        ["Turbidity meter", 1],
        ["pH meter", 1],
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
        ["Lathe", 1],
      ],
    },
  ],
};
