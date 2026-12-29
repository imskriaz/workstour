// Spaces advance the route. A slash offers a choice at that step. Each
// independently named line identifies its material, service or information.
const schedules = `Bale opening|2 1 3 4;Room humidity|5
Tuft to card sliver|6 1 2 3 4 5
Carded route|1 2;Combed route|1 3 4 5 2
Sliver to roving|5 1 2 4;Lint extraction|3
Roving to yarn|1/2;Sliver to yarn|3/4/5
Single yarn|1 3 4;Plied yarn|1 5 2 3 4;Package rewinding|1 6 4
Fiber conditioning|1 3 4;Batch emulsion|2 5 3
Card and draw|1 2 3 5 6 4
Warp preparation|1 2 3;Sacking or hessian|3 4/7 5 10 11 6;Shuttle weft|1 9 4/7;Backing cloth|3 8 10 11 6
Melt-spun filament|1 2 3 4 5 8 6;Solution spinning|9 7/10 8 6
Textured yarn|1/2 4;Drawn or twisted yarn|6 3 4;Interlaced yarn|6 5 4
Jersey or fleece|3 1/2 6;Elastane feed|4 1/2;Lint extraction|5
Rib, interlock or jacquard|4 1/2/3 5
Shaped panels|2 1 3 4
Beam to warp knit|1/2 5 3/4
Sized woven warp|1/5 2 6 3/4;Warp without sizing|1/5 6 3/4
Beam handling to loom|5 1/2/3/4/6/7/8
Carded web|1 8 3/4/5/6 9;Spunlaid web|2/7 5 9
Greige stock|5 6;Technical structures|1/2 4;Surface laminates|3/7 5 6
Weighed powder|6 4 1 7 2;Liquid distribution|2 5 3
Cotton woven preparation|1 2 3;Preparation without mercerizing|1 2
Rope dyeing options|1/2/3/6;Liquor conditioning|4 1/2/6;Auxiliary feed|5/7 1/2/3/6
Open-width fabric options|1/2/3/6/7;Package yarn|4 5
Rotary screen route|3 1 4 5;Flat screen route|2 4 5;Reactive inkjet route|6 4 5
Open-width knit|1 11 2 4;Tubular knit|11 9;Woven dimensional finish|2 3;Surface treatments by specification|5/6/7/8/10
Exhaust lab dip|8 1 4 5;Pad-dry trial|8 2 3 4 5;Weave design|6/7
Roll release|1 4 5 2 3
Pattern development|1 2 3 5 4
Decorated samples|1/2/5 3 4
Pre-cut lot|4 2 3 1
Manual marker lay|1 2 3 5;Precision recut|3 4 5
Digitally cut panels|1/2/3;Tool and file service|4
Fused panel bundles|1 4 2 3
Basic knit assembly|7 2/6 3/5;Lockstitch operations|7 1;Electrical service|4
Polo components|1 2 4 6;Fleece seam finishing|5 7;Reinforcement|3
Collar preparation|1 6;Pocket preparation|2;Shirt assembly and closures|3 5 4
Front and rear assemblies|4/5 1 6;Waistband and loops|2 3
Insulated outerwear|3 2 4;Sealed shell|4 1;Air extraction|5
Embroidery|6 1;Screen placement|2 3;Digital placement|4 5
End-line inspection|1;Repair and recheck|1 2/6 1;Mechanics and seam tests|3/4/5/7/8
Whisker finish|5 1 2;Local abrasion|1 3;Extraction|4
Laser effect|1 5;Spray finish|2 4 5;Crinkle setting|3 4 5
Separate garment batches|1/2/3;Chemical dosing|4 1/2/3;Effluent collection|1/2/3 5
Extraction to dry lot|5 1 2/4;Lint extraction|2/4 3
Closed ozone circuit|2 1 5;Nebulized finish|3;Ambient monitoring|4
Shade release|2 1 5 3 4
Pressing route|1 2 3/4/5
Hardware to pull test|4 1/2/5 3
Lot verification|1 4 2 3
Packing and detection|1 2 3 5;Rejected items|3 4
Shipment preparation|1 2 5 3 6 4
Woven labels|1/4 2;Printed tape|3/5 2
Button production|1 4 6;Zippers|2 5 6;Stamped trims|3 6
Elastic tape|1/5;Tipped cord|2 3;Sewing thread|6 4
Packaging film|1 2 3;Carton conversion|5 4 6 3
Fiber measurements|10 1/2;Yarn measurements|3/4/5/6/7;Skein strength|9 8
Conditioned physical tests|12 1/2/3/4/10;Fabric mass|12 5 11;Colorfastness methods|12 6/7/8/9
Pilot formulation|10 1 2 3;Instrumental analysis|4 5/6/7/8;Wet analysis|4 9
Order to production|4 5 9 1 2;Line feedback|3 8 1;Workplace review|7 6
Electrical drive bench|1 6;Fluid-power rigs|2/7;Parts fabrication|8/3 4;Condition measurements|5/9/10
Incoming distribution|1 2 6 8;Standby sources|3/9 7 4 6;Reactive compensation|6 5
Steam and condensate|10 7 1;Air treatment by source|2/3/4;Compressed air|5 8;Cooling circuit|6 9
Process water|8 1;Effluent route|9 2 3 5;Sludge handling|3 4;Laboratory verification|11 10;Workplace and energy monitoring|6/7
Textile recovery|1 2 7;Outbound cartons|10 9 5 6;Workshop services|3/8;Fire-water supply|4`;

export const FLOOR_FLOWS = schedules.split("\n").map((line) =>
  line.split(";").map((route) => {
    const [name, sequence] = route.split("|");
    return {
      name,
      stages: sequence.split(" ").map((stage) => stage.split("/").map(Number)),
    };
  }),
);
export const floorRoutes = (floor) =>
  floor.fitOut?.routes ?? FLOOR_FLOWS[floor.template - 1];

export function stationOrder(id) {
  return [
    ...new Set(FLOOR_FLOWS[id - 1].flatMap((line) => line.stages.flat())),
  ].map((n) => n - 1);
}
