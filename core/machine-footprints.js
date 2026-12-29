import { machineFacts } from "./machine-kinds.js";

// How much floor one machine of the register takes, by the sort of machine it
// is. Length runs along the machine's working direction, width across it,
// and service is the clear operator and maintenance space kept round it.
// Where core/machine-kinds.js records a named model, its size is used (the
// `fact` column) and the footprint says so. Every other value is a design
// value in metres, scaled from makers' published sizes for the type named.

// A frame without a spindle count in its name is taken at 1,200 spindles.
const SPINDLE_FALLBACK = 1200;

// One class a line: id | length | width | height | service | scaled from |
// pattern. The first pattern that matches a machine's name wins, so narrow
// classes come before broad ones. A length of "spindles" is worked out from
// the spindle count in the name.
const TABLE = String.raw`
ceiling | 0 | 0 | 0 | 0 | Fitted to a ceiling or wall; takes no floor | smoke detector|gas detector|cctv camera|sprinkler
attachment | 0 | 0 | 0 | 0 | Fitted to another machine; takes no floor of its own | attachment|\(on (ring|the|a)\b|metal detector
teaching | 3.0 | 1.5 | 1.6 | 1.2 | Reduced teaching model of the machine | , teaching
lab-scale | 1.5 | 1.0 | 1.6 | 1.0 | Laboratory-scale model of the machine | laborator|lab-dip|\blab\b|compression tester
hand-tool | 1.2 | 0.8 | 1.2 | 0.8 | Hand tool or welding set on its stand | gsm|hand-held|knife sharpener|angle grinder|welding|hydraulic jack|destroy tool|tyre changer|power sprayer|disinfection sprayer
fixture | 1.0 | 0.7 | 1.6 | 0.6 | Wall or bench fixture | telephone|display screen|intercom|radio handset|photocopier|projector|water cooler|refrigerator|network switch|server|backup|power supply|distribution board|switchboard|alarm control|plug point|payment terminal|video conference|data logger|calibrator|check lamp|incubator|furnace|hot plate|fume hood|purification|still\b|overhead cleaning|boom barrier|training (set|panel)|motor model|mechanism kit|demonstration rig|light tower|microwave|drying oven|moisture oven|test oven|sample drying|bending rig|line-shaft|drive motor
vehicle | 12 | 3.0 | 4.0 | 2.0 | Container yard vehicle | terminal tractor|trailer|container handler|chassis
weighbridge | 18 | 3.5 | 0.4 | 1.0 | Road weighbridge, 60 t | weighbridge platform|weighbridge, in-motion
hand-machine | 2.0 | 1.2 | 1.6 | 1.0 | Hand-turned or mobile machine | hand calender|hand-turned|vacuum cleaner|pressure washer
workshop | 1.8 | 1.0 | 1.6 | 1.0 | Workshop machine tool | lathe|card clothing|drilling|grinding|grinder|milling(?! machine \(fulling)|sharpen
wool-ring | 25 | 1.2 | 2.0 | 1.6 | Worsted or woollen ring frame, about 500 spindles at a 90 mm gauge | woollen ring frame|worsted ring frame|ring frame \((worsted|woollen)\)
ring-frame | spindles | 1.0 | 1.9 | 1.6 | Ring frame at a 70 mm spindle gauge (LMW and Rieter G-series type) | ring frame|ring spinning
rotor | 30 | 1.6 | 2.1 | 1.5 | Rotor spinning machine, about 500 rotors (Rieter R-series type) | open-end|rotor spinning
spinning-frame | 20 | 1.6 | 2.0 | 1.4 | Flyer, mule, silk or texturing frame | spinning frame|twisting frame|mule|draw-texturing|covering machine|rope twisting|braider|netting machine|automatic reeling
speed-frame | 18 | 1.6 | 2.2 | 1.5 | Speed frame, about 160 spindles (LMW LF4280 type) | speed frame|roving frame|simplex
winder | 14 | 2.2 | 2.2 | 1.4 | Automatic winder, about 60 drums (Autoconer type) | autoconer|automatic (cone )?winder|cone winder|winding machine|(?<!slitter-)rewinder|rewinding|winder bank|narrow fabric winder|meltblown winder|spunbond winder|soft winder|pirn winder|re-reeling
twister | 16 | 1.4 | 1.9 | 1.4 | Two-for-one twister, about 200 spindles | two-for-one|\btfo\b|twister|doubling|ply twist|assembly winder
woollen-card | 16 | 4.0 | 3.2 | 1.5 | Woollen or worsted card, 2.5 to 3.5 m working width, with condenser or coiler | woollen card|worsted card|carding set
card | 4.6 | 3.0 | 2.2 | 1.5 | Cotton card with can coiler (Truetzschler TC type) | carding|\(card\)|^card\b|\bcard \(|breaker card|finisher card|teaser
comber | 6.5 | 2.0 | 1.8 | 1.5 | Comber with sliver cans | comber|combing machine
draw-frame | 4.0 | 1.9 | 1.9 | 1.5 | Draw frame with cans (LMW LDB3 type) | draw frame|drawing frame|gill box|gill
needle-loom | 6.0 | 5.5 | 3.0 | 1.5 | Needle punching loom, 4 m working width | needling|needle punch|needle loom, pre
loom | 3.6 | 1.9 | 1.7 | 1.2 | Weaving loom, 190 cm reed width (air-jet type) | loom(?! service)
stenter | 40 | 4.5 | 3.2 | 2.0 | Stenter with eight chambers | stenter|tenter
conveyor-dryer | 16 | 3.6 | 2.8 | 1.5 | Relax or loop conveyor dryer | relax dryer|conveyor dryer|loop dryer|web dryer|spunlace dryer|wool dryer|print dryer
calender | 12 | 3.5 | 2.6 | 1.5 | Calender or compactor with feed and batching | calender|compactor
range | 28 | 4.0 | 3.0 | 2.0 | Continuous open-width processing range | range|singeing|mercer|sanfor|rotary screen print|flat-bed screen print|steamer|ager\b|slasher|sizing machine|thermosol|pad-steam|washing line|bleaching line|single facer|double backer|tearing line|bonding line
extrusion | 10 | 4.0 | 4.0 | 1.5 | Extrusion, web forming or fibre line unit | extruder|melt spinner|spinneret|spin bath|godets|crimper|crystalliser|quench and|meltblown|spunbond|web forming|crosslapper|web drafter|thermal bonder|suction drum|collector drum|tow |injection moulding|granulator|finish applicator|kiss roll|spin beam
finishing | 8 | 3.0 | 2.4 | 1.5 | Open-width finishing machine | raising|sueding|shearing|decatising|heat-setting|heat setter|squeezer|straightener|padder|applicator|milling machine|boarding|indigo dye box|damping|turning and sewing|tufting|coater|coating|laminator|resin spray
jet-dyer | 7 | 3.0 | 2.8 | 1.5 | Jet or soft-flow dyeing machine, two tubes | jet dyeing|soft-flow|airflow dye|overflow dye|scouring and bleaching|pre-treatment machine|dyeing or bleaching
vessel-dyer | 4.0 | 3.0 | 2.6 | 1.5 | Package, beam or jigger dyeing machine | jigger|beam dyeing|package dyeing|hank dyeing|yarn dye|dyeing machine|winch
circular-knit | 2.8 | 2.8 | 2.6 | 1.2 | Circular knitting machine, 30 inch diameter | circular knitting
flat-knit | 3.0 | 1.2 | 1.8 | 1.0 | Flat or sock knitting machine | flat knitting|v-bed|flat-bed knitting|sock knitting|hosiery|seamless|knitting machine(?! service)
warp-knit | 5.0 | 2.5 | 2.6 | 1.5 | Warp knitting machine | warp knitting|tricot|raschel|crochet
warper | 8 | 3.5 | 2.2 | 1.5 | Direct or sectional warper with creel | warper|warping|beam
small-machine | 1.4 | 0.8 | 1.4 | 0.9 | Bench attaching, counting or tying machine | attach|sweater form|form finisher|insertion|elastic|hook-and-eye|banding|slider assembly|chain forming|wire casing|button drilling|vibratory|sorting|sequin|cording|bonding tape|light checking|needle cleaning|thread sucking|trimming machine|counting|numbering|tying|strapp|stitcher|stitching|knotting|drawing-in|card punching|hank winder|charkha|lot sample winder|sealer|twine winder|rope coiler|winder, teaching|oiler|sheet-turning|pull-test|erector|reed cleaning|tag stringing|take-down roller
sewing | 1.2 | 0.6 | 1.2 | 0.8 | Industrial sewing machine on a 1.2 by 0.6 m table | lockstitch|overlock|flatlock|chain stitch|buttonhole|button sewing|bartack|feed-off|hemming|sewing machine|cover ?stitch|zigzag|blind stitch|pocket|waistband|belt loop|snap|seam seal|linking|bag closer|zip insert|kansai|multi-needle|smocking|sample (lockstitch|overlock|feed|buttonhole|button|bartack|sewing|chain)|sewing head
embroidery | 6.0 | 1.8 | 2.0 | 1.2 | Multi-head embroidery or quilting machine | embroidery machine|multi-head|schiffli|quilting
printer | 3.0 | 2.0 | 1.8 | 1.2 | Garment or label printing machine | printer|plotter|press .*print|screen print|carousel|heat transfer|engraver|exposure unit|washout unit|digitiser
washer | 3.0 | 2.5 | 2.4 | 1.2 | Industrial garment washer or dryer, 1.2 to 1.7 m drum | washer|washing machine|tumble|dryer|hydro|extractor|drier|centrifuge|dry cleaning
converter | 5.0 | 2.5 | 1.8 | 1.2 | Slitting, cutting or bag-making machine | slitter|trimmer|cutter|cutting|corrugator|die cutter|bag making|wrapping|slitting
inspection | 4.0 | 3.0 | 2.2 | 1.2 | Fabric inspection or batching machine | inspection machine|inspection frame|batching|rolling machine|folding|plaiting|relaxation|perch|burling
treatment | 10 | 8.0 | 4.0 | 1.5 | Effluent treatment unit | treatment plant|treatment unit|digester|clarifier|aeration|equalisation|sludge|filter press|bar screen|sand filter|carbon filter|oxidation tower|filtration unit
tank | 3.0 | 3.0 | 3.0 | 1.0 | Process tank, bath or vessel | tank|sump|reservoir|silo|vessel|cooker|kitchen|mixer|bath|basin|pot\b|bowl|vat|kettle|dissolver|evaporator|scrubber|column|exchanger|neutraliser|dosing|liquor filter|sericin|stirrer
utility | 5.0 | 3.0 | 2.8 | 1.5 | Utility plant unit | boiler|generator|compressor|chiller|transformer|humidifi|spray chamber|spray unit|fan|pump|cooling tower|air handling|substation|panel board|conditioner|conditioning unit|heater|separator|dust filter|waste filter|vapour extraction|manifold
press | 4.0 | 2.4 | 2.4 | 1.4 | Bale, opening or pressing machine | press|baler|opener|plucker|blendomat|cleaner|beater|\bgin|lap former|blender|condenser|bale breaker|softener|crusher|hopper|feeder|shredder|weigh pan|sieve|platform|stripping
conveyor | 8.0 | 1.6 | 1.8 | 1.0 | Conveyor or tunnel unit | conveyor|line\b|tunnel|oven|curing
handling | 2.5 | 1.2 | 2.0 | 0.6 | Handling truck or hoist | truck|trolley|forklift|hoist|crane|tipper|stacker|\bcarts?\b|lift|leveller
bench | 2.0 | 1.0 | 1.0 | 0.9 | Work table or bench | table|bench|station|desk|workstation|booth|cabinet|light box|rack|shelf|counter|cell|board|tool|comb\b|cup set|test machine|rig\b
instrument | 1.0 | 0.8 | 1.2 | 0.8 | Bench instrument | tester|meter|balance|scale|reel|microscope|spectro|crockmeter|gauge|analy[sz]er|detector|reader|scanner|camera|computer|cad|monitor|thermometer|lab|chamber|timer|divider|sampler|sample|probe|swift|calibration frame|digestion unit
generic | 2.0 | 1.5 | 1.6 | 1.0 | Unclassified machine |
`;

// Classes whose size comes from a recorded model.
const FACT = Object.freeze({ "ring-frame": "spindles", card: "card" });

export const FOOTPRINT_CLASSES = Object.freeze(
  TABLE.trim()
    .split("\n")
    .map((line) => {
      // Cells are split on " | "; a pattern's own bars have no spaces.
      const [id, length, width, height, service, basis, pattern] = line
        .replace(/ \|$/, " | ")
        .split(" | ")
        .map((cell) => cell.trim());
      return Object.freeze({
        id,
        length: length === "spindles" ? null : Number(length),
        width: Number(width),
        height: Number(height),
        service: Number(service),
        basis,
        match: pattern ? new RegExp(pattern) : null,
      });
    }),
);

const spindles = (name) =>
  Number((name.match(/([\d,]+) spindles/)?.[1] ?? "").replace(/,/g, "")) ||
  SPINDLE_FALLBACK;

// The footprint of one machine of a register entry, by its name.
export function footprintOf(name) {
  const text = String(name).toLowerCase();
  const c =
    FOOTPRINT_CLASSES.find((k) => k.match?.test(text)) ??
    FOOTPRINT_CLASSES.at(-1);
  const fact = FACT[c.id] ? machineFacts.get(FACT[c.id]) : null;
  let length = fact?.envelope?.length ?? c.length;
  if (fact?.frame) {
    const n = spindles(text);
    if (n > fact.frame.withoutDrive)
      throw Error(
        `${name}: frames over ${fact.frame.withoutDrive} spindles need an intermediate drive length`,
      );
    length = (n / 2) * fact.frame.gauge + fact.frame.endstock;
  }
  return Object.freeze({
    kind: c.id,
    length: +length.toFixed(2),
    width: fact?.envelope?.width ?? c.width,
    height: c.height,
    service: c.service,
    basis: fact ? "maker" : "design",
    scaledFrom: fact ? `${fact.model} (${fact.source})` : c.basis,
  });
}
