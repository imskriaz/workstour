import { range } from "./math.js";
import { GROUP_SIZES } from "./park.js";

export const TEMPLATE_NAMES = Object.freeze(
  `Raw fiber store & bale plucking
Blowroom & carding
Drawing, lap forming & combing
Speed frame & roving
Ring, compact, rotor & air-jet spinning
Winding, doubling & yarn conditioning
Bast bale store, batching & softening
Long-staple carding & screw-gill drawing
Bast spinning, beaming, weaving & baling
Polymer drying, extrusion & filament spinning
Draw-texturizing & filament processing
Circular knitting — single jersey & fleece
Circular knitting — rib, interlock & jacquard
Flatbed & collar/cuff knitting
Warp knitting & sectional warping
Weaving preparation, sizing & drawing-in
Weaving shed
Commercial nonwoven manufacturing
Technical textiles, composites & grey store
Automated color kitchen & chemical store
Pretreatment, singeing & mercerizing
Knit exhaust dyeing
Continuous woven & package yarn dyeing
Fabric printing & screen engraving
Mechanical, chemical & specialty finishing
Lab-dip, color matching & fabric design
Finished fabric QC, shade banding & store
Fashion design, draping & 3D prototyping
Surface ornamentation & sample development
Fabric relaxation & pre-cut QC
Auto-spreading & manual cutting
CNC & laser cutting
Fusing, numbering & cut-panel supermarket
Knit basic sewing lines
Heavy knit, fleece & polo sewing
Woven shirts & formalwear sewing
Denim & woven bottoms sewing
Outerwear, technical apparel & seam sealing
Multi-head embroidery & placement printing
Inline/endline QC, rework & mechanics
Hand scraping, whiskering & grinding
Laser, spray booths & 3D crinkle
Industrial washing & garment dyeing
Hydro-extraction & tumble drying
Ozone & nebulization finishing
Laundry QC, shade sorting & despatch
Thread trimming, spotting & steam pressing
Hardware attachment & pull testing
Final inspection & AQL audit
Folding, poly-bagging & metal detection
Carton packing, strapping & staging
Woven & printed care labels
Buttons, zippers & metal trims
Elastic, drawcord & sewing thread finishing
Polybag, corrugated carton & trims store
Fiber & yarn quality testing
Physical, mechanical & colorfastness testing
Dye formulation & analytical chemistry
Industrial engineering, planning & compliance
Mechatronics, automation & maintenance
Power generation & electrical distribution
Steam, compressed air, cooling & emissions
Water, effluent treatment & environmental lab
Recycling, workshop, fire pumps & logistics`.split("\n"),
);

// Which of the twelve kinds of work a template belongs to: spinning, jute,
// filament and so on. Crew roles and default sounds follow the kind of work,
// wherever the floor is installed.
export const TEMPLATE_GROUP = Object.freeze(
  Object.fromEntries(
    GROUP_SIZES.flatMap((count, group) => {
      const first = GROUP_SIZES.slice(0, group).reduce((a, b) => a + b, 1);
      return range(first, first + count - 1).map((template) => [
        template,
        group + 1,
      ]);
    }),
  ),
);
