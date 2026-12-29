// How much floor one piece of a register's handling equipment takes: the
// racks, pallets, trolleys, tables, bins and tanks a section works with
// (docs/campus-register/README.md, "Equipment"). A store or an office is as
// big as its equipment, not its machines. What hangs on a wall, is carried
// in the hand or is used up (extinguishers, boards, files, tools, samples)
// takes no floor. Sizes in metres are design values, scaled from common
// sizes for the type named; the ISO ones say so.

// One class a line: id | length | width | height | service | scaled from |
// pattern. The first pattern that matches wins: building parts, then what
// hangs on a wall, then what stands on the floor, and what is carried last.
const TABLE = String.raw`
room | 0 | 0 | 0 | 0 | Part of the building, drawn with it | sliding room door|conditioning room|washroom|rest room|loading bay|bonded area|kitchen area|prayer|gate office cabin|stack position|drying bed|sludge bed|sludge pit|settling pit|soakpit|sump\b|trench|pipe to|dock door|dock leveller|loading ramp|parking bay|lane barrier|wheel chock|stack slot|mulberry plant|insulating mat|hydrant post|laydown track
wall | 0 | 0 | 0 | 0 | Hung on a wall or column | extinguisher|eye-wash|safety shower|call point|\bboard\b(?! form| stack| stock| for)|\bboard,|chart|notice|sign\b|sign,|whiteboard|clock|meter\b|sensor|thermometer|hygrometer|first-aid|first aid|key box|card holder|bobbin holder|display|mirror|calendar|poster|map\b|fan\b|^light\b(?! box| table| board)|inspection lamp|\blamp\b|socket|bench outlet|fire blanket|hose reel|detector, fixed|leak detector|spark detector|door alarm|monitor wall|water cooler|water dispenser|ablution tap|water heater|pressure regulator|steam valve|air filter
container | 6.06 | 2.44 | 2.59 | 1.0 | ISO 668 container, 20 ft | container, 20 ft|20 ft container
container-40 | 12.19 | 2.44 | 2.59 | 1.0 | ISO 668 container, 40 ft | container, 40 ft|40 ft container
bale | 1.4 | 0.55 | 0.75 | 0.3 | Cotton bale, universal density, about 227 kg | \bbales?\s*$|bale stack\s*$
roll | 1.8 | 0.4 | 0.4 | 0.3 | Fabric or paper roll lying down | \broll\b|roll,|lapping roll
warp-beam | 2.0 | 0.9 | 0.9 | 0.6 | Warp beam lying on its stand | warp beam|sample beam|warp post
reel-frame | 1.5 | 0.8 | 1.2 | 0.8 | Hank or automatic reel frame | hank reel|automatic reel
form | 0.5 | 0.5 | 1.7 | 0.6 | Dress, fit or sock form on its stand | dress form|fit form|sock form|board form
platform | 1.2 | 1.0 | 0.15 | 0.6 | Dunnage platform or mounting frame | dunnage|mounting frame
stall | 3.0 | 2.5 | 2.4 | 1.2 | Market stall | market stall
vehicle | 5.0 | 2.0 | 2.2 | 1.0 | Small van, pool car, microbus or farm trailer | \bvan\b|trailer|\bcar\b|sedan|microbus|minibus
sofa | 2.0 | 0.8 | 0.9 | 0.8 | Waiting sofa | sofa
pallet | 1.2 | 1.0 | 1.2 | 0.5 | Loaded pallet, ISO 6780, 1200 x 1000 mm | pallet\b(?! truck| jack)|pallets\b|carton stack\b
racking | 2.7 | 1.1 | 4.5 | 1.5 | Pallet racking bay, 2.7 m beams | racking
rack | 1.8 | 0.6 | 2.0 | 0.9 | Shelf or rack unit | \brack|shelf|shelves|creel stand|(?<!burette and )stand\b|hanger rail|library|drawer|pole|drying line|thread tree|sample wall
cabinet | 0.9 | 0.5 | 1.9 | 0.8 | Cabinet, locker or safe | cabinet|locker|safe\b|cupboard
hood | 1.5 | 0.8 | 2.4 | 1.0 | Fume hood or extraction hood | hood(?! exhaust)
cage | 2.0 | 1.2 | 2.0 | 1.0 | Storage cage | cage
creel | 4.0 | 1.2 | 1.8 | 1.0 | Creel section | creel
beam-truck | 2.2 | 1.0 | 1.2 | 1.0 | Beam truck or beam trolley | beam truck|beam trolley|beam gaiting
pallet-truck | 1.6 | 0.7 | 1.2 | 1.2 | Hand pallet truck | pallet truck|pallet jack|stacker|clamp truck
trolley | 1.2 | 0.8 | 1.0 | 0.8 | Trolley or cart | trolley|cart\b|a-frame|dolly|ball truck
table | 1.8 | 0.9 | 0.9 | 0.9 | Work table | table|bench(?! outlet)|(?<!piece )counter|station|workstation|desk|light board
scale | 1.2 | 1.2 | 0.9 | 0.8 | Platform scale | platform scale|^scale\s*$|bale weighing scale
tank | 2.5 | 2.5 | 2.5 | 1.0 | Tank or silo | tank|silo|drum\b(?=.*(dosing|chemical|finish|oil|waste))|vat|hopper|cleaning bath
bin | 0.6 | 0.6 | 0.9 | 0.5 | Bin, box, can, drum or bund | \bbin\b|\bbins\b|(?<!light |needle |nitrile |slider )box\b|boxes\b|board stack|can\b|can \(|can,|cans\b|drum|bund|tub\b|basket|crate|sack|barrel|tote|carrier\b|carrier \(|canister
booth | 1.2 | 1.0 | 2.0 | 0.9 | Light booth or light box | booth|light box|cabin
hand | 0 | 0 | 0 | 0 | Carried in the hand, kept on a bench or used up | file\b|files\b|book\b|register\b|binder|card\b|cards\b|tag\b|tags\b|ticket|label|stencil|template|tape\b|tool\b|tools\b|set\b|kit\b|hook|needle|scissors|knife|torch|broom|mop|brush|bottle|beaker|flask|dish|swab|glove|mask|apron|goggle|helmet|ear|boot|cone\b|cones\b|cop\b|pirn|bobbin|roll core|spool|tube\b|seal\b|lock\b|strap|sample bag|sealed sample|sample package|sample card|sample hanger|bag\b|bags\b|fabric\b|swatch|gauge|logger|reference material\b|reagent\b|abradant|scale for|grey scale|piece\b|morah|bundle\b|fleece|bale, sample|filter bag|stone\b|iron\b|puller|wrench|spanner|camera|stopwatch|counter\b|tray\b|tray,|dice|chair|stool|seat|computer terminal|spare pc|folder|stamp|sheet\b|visitor pass|strip\b|tile\b|solution\b|test cup|density column|crock cloth|cutter blade|wire spare|spin pack|cot stock|core stock|reed \(dent\)|shuttle\b|package\b|paste container|spray gun|paint and|hoop\b|hooping jig|sample comb|carton\b|cone scale|sample scale|weighing balance|exhaust duct|form holder|specimen holder|badge holder|specimen clamp|light tube|burette|piece counter|tag gun|inspection hook|nitrile box|needle box|slider box|flame source|gas indicator|metal detector|gas cylinder|lubricant pump|small reel|silk reel|string reel|twine reel|sample reel
`;

export const EQUIPMENT_CLASSES = Object.freeze(
  TABLE.trim()
    .split("\n")
    .map((row) => {
      const [id, length, width, height, service, basis, pattern] = row
        .split(" | ")
        .map((cell) => cell.trim());
      return Object.freeze({
        id,
        length: +length,
        width: +width,
        height: +height,
        service: +service,
        basis,
        match: new RegExp(pattern, "i"),
      });
    }),
);

// The class of a piece of equipment, or null when no class names it: the
// unit test lists every register name, so an unknown one fails by name.
export function equipmentClassOf(name) {
  const text = String(name).toLowerCase();
  return EQUIPMENT_CLASSES.find((c) => c.match.test(text)) ?? null;
}

export function equipmentFootprintOf(name) {
  const c = equipmentClassOf(name);
  if (!c) throw Error(`No equipment class takes "${name}"`);
  return Object.freeze({
    kind: c.id,
    length: c.length,
    width: c.width,
    height: c.height,
    service: c.service,
    basis: "design",
    scaledFrom: c.basis,
  });
}
