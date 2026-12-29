import {
  registerDoorPost,
  registerSection,
  registerSections,
} from "./register-sections.js";
import { TEMPLATE_NAMES } from "../core/world.js";
import { FLOORS, divisionOf } from "../shared/campus.js";
import { ROOM_ACCESS } from "../core/room-access.js";
// Catalogue lines: visual family | incoming/outgoing physical form | actual feed | release | equipment | what changes.
const rows =
  `fibre|bale/tuft|Compressed fiber bales|Opened fiber tufts|Traversing bale plucker;Bale laydown bays;Inline metal separator;Spark detector and diversion flap;Humidification fog lines|A traversing head removes tufts from several bales so their fibers begin to blend. The output is loose fiber, not yarn.
fibre|tuft/sliver|Opened mixed tufts|Card sliver in cans|Multi-chamber tuft mixer;Fine cleaner;Pneumatic chute-feed ducts;Revolving-flat card;Sliver coiler;Coarse precleaner|Cleaning removes trash. The card separates and partly aligns fibers into a thin web that condenses into an untwisted sliver.
fibre|sliver/sliver|Card slivers|Drawn or combed sliver|Breaker draw frame;Finisher draw frame;Sliver lap former;Ribbon lap former;High-speed comber|Drawing blends and evens several slivers. The optional combed route removes shorter fibers before final drawing.
spinning|sliver/bobbin|Drawn sliver|Lightly twisted roving|Simplex roving frame;Flyer and bobbin demonstration bank;Overhead traveling cleaner;Bobbin transport rail;Drawn-sliver can positions|A flyer adds just enough twist for slender roving to wind onto a bobbin for ring spinning.
spinning|bobbin/cone|Roving for ring lines; sliver for direct routes|Spun yarn packages|Ring spinning frame;Compact ring spinning frame;Open-end rotor spinning frame;Air-jet spinning frame;Vortex spinning frame|Ring and compact systems draft roving; rotor and air-jet systems take sliver. These are parallel routes, not successive machines.
spinning|bobbin/cone|Spun yarn packages|Conditioned cones or plied yarn|Automatic cone winder;Two-for-one twister;Vacuum steam yarn conditioner;Conditioned yarn cone racks;Assembly doubler;Precision package rewinder|Winding makes larger cleared packages. Doubling and twisting combine ends when the product specification calls for it.
fibre|bale/bale|Jute or bast bales|Conditioned fiber stricks|Bast bale selection and opening bays;Batching-emulsion preparation tank;Roller softener;Conditioning piling bins;Emulsion spray manifold|Selected long fibers are softened and conditioned for the following cards rather than shortened to a cotton staple route.
fibre|bale/sliver|Conditioned bast stricks|Drawn bast sliver|Half-circular breaker card;Half-circular finisher card;First screw-gill drawing frame;Drawn bast sliver cans;Second-passage screw-gill drawing frame;Third-passage finisher screw-gill frame|Pins and successive gill-drawing passages align long fibers and even out the sliver.
loom|sliver/bale|Drawn bast sliver|Baled hessian or reinforcement|Apron-draft flyer spinning frame;Spool winder;Warp beamer;Sacking shuttle loom;Fabric damping range;Hydraulic bale press;Hessian shuttle loom;Carpet-backing loom;Shuttle cop winder;Jute cloth calender;Fabric lapping and folding machine|Bast yarn can be woven and baled for dispatch or transferred as reinforcement to technical textiles.
extrusion|chip/cone|Polymer chips or spinning solution|As-spun filament packages|Polymer chip silo;PET chip crystallizer and desiccant dryer;Melt-spinning extruder;Melt spin beam and spinneret;Cross-flow filament quench stack;As-spun filament package winder;Wet-spinning coagulation bath;Heated godet draw stand;Spinning dope preparation tank;Dry-spinning evaporation column|A spinneret forms continuous filaments. Melt spinning cools a melt; dry and wet spinning solidify a solution by different mechanisms.
spinning|cone/cone|As-spun filament packages|Textured filament packages|False-twist draw-texturizing machine;Air-jet texturizer;Filament twisting frame;Finished-package inspection;Filament commingling and interlacing unit;Filament draw and heat-set stand|Drawing or texturizing changes filament orientation and bulk. Package inspection precedes release to fabric production.
knit|cone/roll|Yarn cones and elastane|Jersey or fleece rolls|Single-jersey circular frame;Three-thread fleece circular frame;Side creel;Positive elastane feeders;Overhead lint blower;Knitted tube roll cradle|Yarn feeds around a needle cylinder. Intermeshing loops form a tube that is taken down below the frame.
knit|cone/roll|Yarn creel packages|Rib, interlock or jacquard rolls|Double-jersey rib frame;Interlock cylinder-and-dial frame;Electronic needle-selection jacquard frame;Pattern yarn supply creel;Double-knit roll cradle|Two needle beds or selected individual needles create stable double knits and patterned structures.
knit|cone/panel|Yarn cones|Shaped collars, cuffs and panels|Computerized V-bed flat knitting machine;Yarn carrier rail;Panel take-down rollers;Collar and cuff sizing table|A carriage travels across opposing flat beds. Needle selection shapes discrete pieces instead of a continuous tube.
knit|cone/roll|Warp yarn packages|Warp-knitted fabric|Direct warp beamer;Sectional warp beamer;Tricot machine;Multi-bar Raschel machine;Prepared warp beam rack|A prepared beam delivers many parallel ends. Guide bars lay these ends onto needles to build a warp-knit web.
loom|cone/roll|Warp yarn cones|Prepared warp beam|Direct warper;Multi-cylinder slasher sizing range;Automatic drawing-in machine;Warp-tying machine;Sectional warper;Sized beam staging rack|Parallel ends are assembled onto beams, sized where required, and threaded in the order the loom needs.
loom|roll/roll|Warp beam and weft packages|Grey woven cloth|Air-jet weaving machine;Rapier weaving machine;Projectile weaving machine;Jacquard-equipped rapier loom;Warp-beam hoist;Shuttle loom;Water-jet loom;Dobby loom|The shed separates warp ends; a weft carrier inserts a pick and the reed beats it into the cloth.
web|sliver/web|Staple fiber or polymer feed|Bonded nonwoven web|Staple nonwoven card;Spunbond filament web line;Nonwoven needle-punch loom;Hydroentanglement jet manifold;Thermal bonding calender;Chemical binder impregnation and cure;Meltblown microfiber laydown line;Web crosslapper;Bonded web roll winder|A loose fiber web gains integrity through a selected bonding route. Staple carding and polymer spinning are alternatives.
finish|roll/roll|Grey rolls or technical reinforcement|Inspected stock or composite components|Tubular reinforcement braider;3D multilayer weaving loom;Technical textile coating range;Heated composite molding press;Four-point greige inspection frame;High-bay greige roll racks;Heated nip laminating range|Grey goods are identified and inspected before wet preparation. Technical articles may instead follow a separate laminating or molding route.
wet|chemical/chemical|Colorants and auxiliaries|Metered color and auxiliary batches|Automated powder dosing silo;Stainless colorant dissolver;Metered liquid transfer manifold;Dye kitchen weigh station;Metered liquid dosing pump;Bundled colorant and auxiliary storage;Weighed powder transfer manifold|Enclosed stock is identified and metered to process orders. This model illustrates routing, not chemical recipes.
finish|roll/web|Grey fabric|Prepared absorbent fabric|Gas fabric singeing range;Continuous desizing, scouring and bleaching range;Chainless mercerizer|Preparation removes surface fibers and unwanted material. Mercerizing is an optional treatment for suitable cellulosic fabrics.
wet|rope/rope|Prepared knit fabric|Dyed fabric rope|HTHP soft-flow fabric dyeing vessel;Hydraulic jet dyeing machine;Overflow winch dyeing machine;External heat exchanger;Brine make-up and dosing tank;Air-flow fabric dyeing machine;Alkali dosing tank|Closed equipment circulates fabric and liquor. The rope is opened and finished later rather than emerging as a finished garment.
wet|roll/roll|Prepared woven fabric or yarn packages|Dyed woven rolls or yarn|Pad-steam range;Thermosol range;Reversible fabric jigger;Package yarn dyeing vessel;Radio-frequency package dryer;Horizontal beam dyeing vessel;Cold pad-batch impregnation and batching unit|Continuous woven ranges handle open-width fabric. Package dyeing is a separate yarn branch that can return to fabric formation.
print|web/web|Prepared web and approved artwork|Printed fabric|Rotary screen printer;Flatbed screen printer;Rotary screen laser engraver;Festoon loop steamer;Continuous print wash-off range;Digital textile inkjet printer|Pattern is applied to the moving web. The selected colorant system determines the fixation and wash-off route.
finish|web/roll|Dyed or printed cloth|Finished fabric rolls|Rope opening and slitting line;Eight-chamber stenter;Rubber-belt sanforizer;Open-width fabric compactor;Fabric peaching machine;Foam applicator and finish metering head;Atmospheric plasma surface finishing unit;Supercritical-fluid treatment vessel;Tubular fabric compactor;Wire-filleted fabric raising frame;Driven fabric squeeze padder|Finishing adjusts width, dimensional stability and handle. Specialty treatments are alternatives, not a mandatory sequence.
lab|sample/sample|Dyed swatches and design brief|Approved shade or weave reference|Infrared laboratory dyeing machine;Laboratory two-roll padder;Laboratory mini-stenter;Reflectance spectrophotometer;Multi-illuminant shade cabinet;Jacquard fabric design workstation;Dobby lift-plan workstation;Lab sample and stock-solution balance|A lab dip and reflectance measurement are checked against a target before production. Color approval is information, not a bulk material transfer.
store|roll/roll|Finished rolls|Released shade-banded lots|Finished-roll inspection and relaxation frame;Shade-band sample rack;Released finished-roll warehouse;Fabric width and length measuring stand;Shade-band cutting and tagging table|Inspection and shade grouping keep matching rolls together for cutting.
cut|sample/panel|Tech pack and reference fabric|Patterns and marker information|Industrial dress forms;Pattern drafting and grading tables;Pattern digitizer;Wide-format marker plotter;3D garment-fit workstation|Design intent becomes graded pattern pieces and a marker; the bulk fabric still arrives separately from the warehouse.
sew|panel/garment|Sample panels and embellishments|Approved sample garment|Hand-embellishment bench;Hand-block, resist and tie-dye sample bay;Sample lockstitch sewing station;Sample steam press;Appliqué and beadwork sample bench|Samples establish construction and appearance before instructions reach bulk cutting and sewing.
store|roll/web|Released fabric rolls|Relaxed shade-grouped fabric|Slanted relaxation racks;Illuminated four-point inspection machine;Shade-grouped roll staging;Roll lot verification weigh point|Fabric rests before cutting so residual stretch is less likely to distort the panels.
cut|web/panel|Relaxed fabric and marker|Manually cut panels|Air-flotation cutting table;Automatic cradle spreader;Straight-knife cutting station;Band-knife machine;Marker and panel sorting table|Layers are spread in register and cut to a marker. Offcuts are separated from matched panel bundles.
cut|web/panel|Laid fabric and digital marker|CNC-cut or laser-cut panels|Multi-ply CNC vacuum cutter;Single-ply conveyor cutter;Enclosed laser cutting table;Cut-file queue and blade service cabinet|A controlled cutting path follows the marker on restrained material. Laser and blade processes suit different products.
finish|panel/panel|Cut panels and interlining|Matched numbered bundles|Continuous interlining fusing press;Bundle numbering and ticketing station;Cut-panel supermarket;Fused panel cooling and sorting table|Fused pieces and shade-matched panels are counted and issued to the appropriate sewing line.
sew|panel/garment|Cut knit bundles and thread|Assembled knit basics|Single-needle lockstitch;Four-thread overlock;Flatseaming machine;Overhead line busbars;Cylinder-bed coverstitch;Five-thread safety stitch machine;Overhead garment bundle rail|Cut knit components move between seam operations. Overlocking joins edges and coverstitching finishes hems.
sew|panel/garment|Polo and fleece bundles|Heavy knit garments|Automatic polo placket setter;Cylinder-bed rib attaching machine;Programmable bartack machine;Eyelet buttonhole machine;Heavy fleece flatseam machine;Button sewing machine;Top-and-bottom coverstitch machine|Specialized stations build plackets, attach rib and reinforce stress points on thicker knitwear.
sew|panel/garment|Woven shirt bundles|Assembled shirts|Collar run-and-turn unit;Automatic patch pocket setter;Feed-off-the-arm shirt seamer;Indexed button sewing machine;Straight buttonhole indexer;Collar and cuff forming press|Collars and pockets are prepared as subassemblies and joined to the shirt body.
sew|panel/garment|Denim and woven panels|Assembled bottoms|Double-needle chainstitch;Folder-equipped waistband sewing machine;Automatic belt-loop setting machine;Automatic pocket welt sewing unit;Programmable J-stitch fly station;Feed-off-the-arm denim felled-seam machine|Heavy seams join panels; dedicated stations form the fly, attach the waistband and set belt loops.
sew|panel/garment|Shell panels and insulation|Technical outerwear|Hot-air seam sealing machine;Down and padding filling booth;Multi-needle quilting frame;Shell panel lockstitch;Filling booth dust extraction|Stitching and quilting form garment sections. Tape covers specified seams on suitable constructions.
print|garment/garment|Panels or assembled garments|Embroidered or printed pieces|Multi-head embroidery frame;Garment screen-printing carousel;Infrared curing tunnel;Direct-to-garment inkjet printer;Placement transfer heat press;Hooping and alignment bench|Decoration can be applied before final assembly or to finished pieces and rejoin the sewing flow.
lab|garment/garment|Sewn garments or faulty seams|Checked goods or rework|Traffic-light inspection table;Lockstitch rework station;Hook and needle timing rig;Feed-dog synchronization rig;Stitch-density test bench;Overlock rework station;Thread-tension gauge;Thread-consumption measuring bench|Inspection separates released goods from rework. The mechanics bay diagnoses stitch formation on isolated demonstration assemblies.
finish|garment/garment|Garments marked for local abrasion|Dry-distressed garments|Inflatable denim leg dummy;Emery whiskering board;Abrasive grinding bench;Dust extraction hood;Whisker marking template bench|Localized dry effects change the garment surface. Extracted workstations are separated from clean handling.
finish|garment/garment|Dry-process garments|Patterned or crinkled garments|Enclosed dual-table garment laser;Ventilated spray booth;3D crinkle press;Recirculating curing oven;Garment forms transfer trolley|Enclosed laser marking, booth finishing and crinkle setting are selected alternatives within the dry-process area.
wash|garment/wetgarment|Wash-required garments|Wet washed garments|Belly washer;Front-load rotary drum;Garment dyeing drum with addition tank;Automated dosing tanks;Trench drain and lint screen|Garments tumble in enclosed drums. The wet-process drain path is distinct from clean water supply.
wash|wetgarment/garment|Wet garments|Extracted and dried garments|Centrifugal hydro-extractor;Steam-heated industrial tumble dryer;Central lint filtration tower;Industrial gas tumble dryer;Wet laundry transfer trolley|Extraction removes free water before drying. Lint filtration is shown on the exhaust side.
wash|garment/garment|Selected washed garments|Specialty-finished garments|Closed-loop ozone treatment drum;Ozone generator cabinet;Closed garment nebulization chamber;Ambient ozone monitor and interlock;Ozone catalytic destructor|Selected finishes run inside closed, monitored equipment. The demonstration provides no gas settings or recipes.
lab|garment/garment|Dried garment lots|Shade-sorted laundry trolleys|Viewing lightbox;Garment moisture meter;Shade-sorting bins;Laundry transfer trolley;Wash standard and shade reference table|Moisture and appearance checks determine which pieces travel together to finishing.
finish|garment/garment|Washed or direct-finish garments|Pressed garments|Vacuum thread trimmer;Vacuum spotting booth;Vacuum ironing table;Steam form finisher;Conveyor steam tunnel|Thread trimming and pressing prepare the garment for final hardware and appearance checks.
trim|part/garment|Garments and metal trims|Hardware-fitted garments|Pneumatic tack-button press;Pneumatic rivet press;Hardware pull-test force gauge;Trim matching and staging bench;Snap-fastener press|Correct trims are attached at marked positions and the specified attachment is checked.
lab|garment/garment|Completed garments|Released or held audit lot|Final measurement table;AQL sampling and hold rack;Barcode and RFID hangtag station;Final appearance inspection table|A sample is checked against the specification. A sampling decision is not proof that every piece is defect-free.
pack|garment/bagged|Released garments and bags|Bagged units|Garment folding table;Automatic polybagger;Ferrous needle detector;Locked quarantine box;Unit size and weight station|Folded and bagged goods pass detection; a rejected item is physically segregated rather than packed.
pack|bagged/carton|Bagged units and flat cartons|Sealed outbound cartons|Carton erector;Carton checkweigher;Automatic strapping machine;Humidity-controlled staging racks;Carton tape sealer;Shipping label applicator|Counted units are packed, checked, strapped and staged by shipment before transfer to the loading dock.
loom|cone/part|Fine yarn or label tape|Woven or printed care labels|Shuttle woven-label loom;Ultrasonic label slitter;Flexographic care-label printer;Needle woven-label loom;Thermal-transfer care-label printer|Woven label patterns form at the loom; printed labels follow a separate transfer route before slitting.
trim|chip/part|Polymer or metal blanks|Buttons, zippers and metal trims|Resin button molding press;Zipper chain assembly line;Eyelet and zipper pull stamping press;Multi-spindle button drilling machine;Zipper slider fitting station;Trim sorting and gauge inspection|Separate molding, assembly and stamping cells produce different fasteners for checked stock.
spinning|cone/part|Yarn and elastomer ends|Elastic, cord and finished thread|Narrow-fabric elastic needle loom;Drawcord braider;Drawcord aglet tipping station;Sewing-thread precision cone winder;Elastic crochet knitting frame;Sewing-thread ply twister|Narrow looms and braiders form trims; precision winding finishes sewing thread on a parallel line.
pack|part/carton|Film polymer, board and received trims|Packing materials and issued trims|Blown-film extrusion tower;Heat-sealing bag cutter;Barcoded trim and packaging racks;Corrugated board slotter;Flexographic carton printing press;Corrugated carton folder-gluer|The store issues trims as well as bags and cartons; not every item passes through film extrusion.
lab|sample/sample|Fiber and yarn specimens|Fiber and yarn test records|High-volume cotton fibre analyzer;Fibre length and nep analyzer;Yarn evenness tester;Yarn fault classifier;Single-yarn tensile tester;Twist counter;Yarn hairiness tester;Lea strength tester;Yarn wrap reel;Conditioned sample balance|Conditioned specimens are assessed for properties including variation, strength and twist; records return to production.
lab|sample/sample|Conditioned fabric or garment samples|Physical and colorfastness reports|Universal tensile tester;Martindale abrasion tester;Rotating pilling boxes;Hydraulic bursting tester;Circular GSM sample cutter;Crockmeter;Weighted perspirometer;Rotating-pot laundrometer;Xenon lightfastness chamber;Elmendorf pendulum tear tester;GSM sample balance;Textile specimen conditioning chamber|The modeled 20 °C / 65% RH conditioning room supports comparison. Individual methods specify their own atmosphere and exposure.
lab|chemical/sample|Auxiliary and process samples|Verified formulation references|Jacketed pilot formulation kettle;Dispersion bead mill;Laboratory spray dryer;Extraction fume hood;ATR Fourier transform infrared spectrometer;HPLC separation system;UV-visible spectrophotometer;Gas chromatograph and mass spectrometer;Titration bench;Analytical balance|Analytical measurements support identity and restricted-substance checks. Instruments illustrate functions, not production recipes.
control|sample/sample|Orders, work studies and quality data|Plans and corrective-action records|Work study and line balancing workstation;Line Kanban board;Andon production status board;Buyer sample showroom;Tech pack and costing board;Compliance and safety board;Ergonomics mock workstation;Statistical process control board;Time and action calendar|Planning coordinates capacity, quality and compliance across divisions. This is an information flow, not a product conveyor.
control|part/part|Condition reports and isolated components|Serviced parts and diagnostics|PLC rack, HMI and I/O test bench;Hydraulic training circuit;CNC turning lathe;Gear, cam, shaft and bearings station;Vibration analysis bench;Motor and variable-frequency drive bench;Pneumatic actuator training rig;Vertical CNC mill;Thermal imaging instrument;Ultrasonic leak detector|An offline engineering bench represents condition monitoring and maintenance. No real controller or plant network is connected.
power|part/part|Primary electrical supply|Distributed plant power|High-voltage switchgear;Oil-filled step-down transformer;Diesel standby generator;Automatic transfer switch panel;Power-factor correction capacitor bank;Low-voltage outgoing switchboard;Generator synchronizing panel;Submetering and power-quality monitor;Gas engine generator|Metering illustrates conversion and distribution to plant loads. Live switching is not taught or connected to real equipment.
utility|water/water|Water, air and returned condensate|Thermal, cooling and air services|Package steam boiler;Flue-gas wet scrubber;Baghouse dust collector;Thermal VOC abatement unit;Rotary screw compressor;Industrial chiller;Flue-gas economizer;Twin-tower desiccant dryer;Induced-draft cooling tower;Condensate return and boiler feed vessel|Separate services supply process heat, compressed air and cooling. Air-emission treatment is an exhaust path, not a supply line.
water|water/water|Raw water or segregated effluent|Treated supply or clarified effluent|Reverse osmosis membrane skid;Biological aeration basin;Secondary biological clarifier;Sludge filter press;Effluent pH and COD trend station;Workplace dust, noise, lux and heat-stress readings;Energy and greenhouse gas logging;Duplex ion-exchange water softener;Effluent equalization basin;BOD sample incubator;Effluent sampling bench|Water treatment supplies the plant; effluent treatment receives used water. BOD is a laboratory result or estimated online trend, not an instantaneous direct reading.
recycle|scrap/bale|Sorted textile scrap or finished cartons|Recovered bales or dispatched cartons|Sorted textile waste shredder;Garnett fiber opening line;Central workshop lathe;Fire pump and jockey pump skid;Truck weighbridge;Security gate control;Recovered fibre hydraulic baler;Shielded welding workshop;Truck loading dock and leveller;Shipment documentation and gate release|Sorted scrap is opened into recovered fiber for suitable blends or nonwovens. Finished cartons follow a separate dispatch lane.`.split(
    "\n",
  );
// One row per floor template. An installed floor looks its row up by template,
// so two campuses can each have a floor built from the same one.
if (rows.length !== 64) throw new Error("Incomplete floor programme");
export function floorDetail(id) {
  const f = FLOORS[id - 1];
  if (!f) return null;
  const [family, forms, input, output, items, explain] =
    rows[f.template - 1].split("|");
  const [materialIn, materialOut] = forms.split("/");
  const section = registerSection(f);
  if (f.fitOut)
    return {
      ...f,
      family,
      materialIn: f.fitOut.material.input,
      materialOut: f.fitOut.material.output,
      input: section.in,
      output: section.out,
      equipment: f.fitOut.stations.map((station) => station.title),
      crew: section.people,
      records: section.records,
      quantityBasis: f.fitOut.basis,
      explain: f.fitOut.explain,
    };
  if (section?.id === "raw-jute-grading") {
    const [meter] = section.machines;
    return {
      ...f,
      programme: "jute-grading",
      family: "fibre",
      materialIn: "bale",
      materialOut: "bale",
      input: section.in,
      output: section.out,
      equipment: Array.from({ length: meter.count }, () => meter.name),
      crew: section.people,
      quantityBasis: meter.basis,
      records: section.records,
      explain:
        "Compare the purchase sample with the opened fibre. Probe the bale at three points, read each moisture value, then file the moisture entry with the stack grading sheet.",
    };
  }
  // A production hall: the floor is the register's own line, every machine
  // in its working quantity, worked by the register's crew. Nothing in it
  // stands for teaching alone.
  const building = divisionOf(id),
    line = f.line ?? building?.line,
    sections = registerSections(f);
  // A shed several sections share: each section's crew, records and machines,
  // in process order from the door, each crew member tagged with the band
  // they work in.
  if (line && sections.length > 1) {
    const teaching = building.form?.profile === "teaching";
    return {
      ...f,
      programme: "line",
      family,
      materialIn,
      materialOut,
      input:
        line.summary?.input ??
        (teaching
          ? "Students, lesson plans, samples and teaching materials"
          : sections[0].in),
      output:
        line.summary?.output ??
        (teaching
          ? "Student work, test results and lesson records"
          : sections.at(-1).out),
      equipment: line.groups
        .filter((g) => g.coded !== false)
        .map((g) => g.name),
      crew: sections.flatMap((s) =>
        s.people.map((role) => ({ ...role, section: s.id })),
      ),
      records: sections.flatMap((s) => s.records ?? []),
      bands: sections.map((s) => ({
        id: s.id,
        name: s.name,
        input: s.in,
        output: s.out,
        ...(s.access
          ? {
              access: s.access,
              accessNote: s.accessNote ?? "Authorised staff only.",
              accessRequirements:
                s.access === ROOM_ACCESS.STAFF_CARD
                  ? [ROOM_ACCESS.STAFF_CARD]
                  : [],
            }
          : {}),
      })),
      ...(line.visitor || teaching || line.summary
        ? { quantityBasis: line.basis }
        : {}),
      explain:
        line.summary?.explain ??
        (line.visitor
          ? "Security, reception, safety briefing and amenities share the entrance floor with transport dispatch. Meet the car at the gate."
          : teaching
            ? "Each room has an assigned activity and team. Check the room register for incoming samples and materials, the work students do and what they record."
            : `In at the front: ${sections[0].in}. From the door back, one band for each section: ${sections
                .map(
                  (s) =>
                    `${s.name} (${line.groups
                      .filter((g) => g.section === s.id)
                      .map((g) => `${g.count} × ${g.name}`)
                      .join(", ")})`,
                )
                .join(
                  "; ",
                )}. Out by the material door in the far wall: ${sections.at(-1).out}.`),
    };
  }
  if (line && section)
    return {
      ...f,
      programme: "line",
      family,
      materialIn,
      materialOut,
      input: section.in,
      output: section.out,
      equipment: line.groups.map((g) => g.name),
      crew: section.people,
      records: section.records,
      explain: `In at the front, where the line starts: ${section.in}. The line, from there back: ${line.groups
        .map((g) => `${g.count} × ${g.name}`)
        .join(
          ", ",
        )}. Out by the material door in the far wall: ${section.out}.`,
    };
  return {
    ...f,
    family,
    materialIn,
    materialOut,
    input,
    output,
    equipment: items.split(";"),
    explain: section
      ? `Register flow: ${section.in} → ${section.out}. The installed teaching model demonstrates ${TEMPLATE_NAMES[f.template - 1]}.`
      : explain,
  };
}

// Personalize a fresh floor response only after the route verifies its grant.
export function visitorFloor(id, username, auth, features) {
  // The register's own words on every machine, table and record of the floor,
  // for the information panel.
  const detail = {
    ...floorDetail(id),
    registers: [
      ...registerSections(FLOORS[id - 1]),
      registerDoorPost(FLOORS[id - 1]),
    ].filter(Boolean),
  };
  for (const band of detail.bands ?? []) {
    if (!band.access) continue;
    band.readerEnabled = features["room-readers"];
    band.staffCard =
      band.readerEnabled &&
      auth.staffCard(username, detail.registerSlug + "/" + band.id);
  }
  if (detail.programme === "jute-grading")
    detail.lessonEnabled = features["jute-grading"];
  return detail;
}
