import { SEWING_HEAD_KEYS, kindOf } from "../core/machine-kinds.js";
export { SEWING_HEAD_KEYS };
// An explicit visual dispatch table, in catalogue order. No unknown item silently becomes a roller machine.
const rows = `plucker bales detector sparkdetector mist
mixer cleaner duct card coiler cleaner
draw draw lap ribbonlap comber
flyer spindles overhead rail cans
spindles compactring rotor jetframe vortex
winder twister yarnconditioner rack doubler precisionwinder
bales tank rollers bin valves
card card screwgill cans screwgill screwgill
flyer winder jutebeamer sackingloom rollers baler hessianloom backingloom copwinder rollers lapping
silo chipdryer extruder spinbeam quench winder wetspinner godet tank dryspin
dty airtexture twister bench commingler godet
circular circular creel feeder overhead rollrack
circular circular circular creel rollrack
flat rail rollers table
directwarper sectionalwarper warpknit warpknit rack
directwarper slashersizing warpdrawin warptying sectionalwarper rack
airjetloom rapierloom projectileloom jacquardloom hoist shuttleloom waterjetloom dobbyloom
card spunbond needler jets rollers chemicalbinder meltblown crosslapper winder
braider preformloom rollers compositepress fabricinspection rack laminator
silo tank valves scale pump cabinet dosing
singe prepwet mercer
softflow jetdye overflow exchanger tank airflow tank
padsteam thermosol dyejigger packagedye rfdryer beamdye coldbatch
rotaryscreen flatbedscreen screenengraver loopsteam printwash textileinkjet
slitter stenter sanforizer opencompactor rollers foamfinisher plasma scfluid tubecompactor raiser squeezer
labvessel rollers stenter spectro lightbox cad cad scale
fabricinspection rack rack meter table
mannequin table digitizer plotter cad
table bench sewing iron bench
rollrack fabricinspection bin scale
cuttable spreader straightknife bandknife table
cnc cnc laser cabinet
press ticket rack table
sewing overlock flatlock busbar coverstitch overlock rail
placketsetter ribattach bartack eyeletbuttonhole flatlock buttonsew coverstitch
collarturn pocketsetter feedoffarm buttonsew buttonhole collarpress
chainstitch waistband beltloop welter jstitch feedoffarm
seamseal booth quilting sewing hood
embroidery carousel tunnel directgarment transferpress table
lighttable sewing hooktiming feeddogtiming testbench overlock meter testbench
legform table grinder hood table
laser booth press ovencure trolley
drum drum garmentdye tank drain
extractor drum filter drum trolley
drum cabinet nebulizer meter ozonedestroy
lightbox meter bin trolley table
trimbench booth iron formfinisher tunnel
press press tensile table press
table rack ticket lighttable
table bagger detector bin scale
erector scale strapper racks cartonsealer ticket
shuttlelabel slitter rotaryprint needlelabel thermalprint
mould assembly trimstamp buttondrill sliderassembly table
needleloom braider aglet precisionwinder crochetframe twister
filmline bagcut rack corrugator boxprint cartonfolder
hvi afis evenness yarnfault tensile twisttest hairiness leastrength reel scale
tensile abrasion pillbox burst cutter crockmeter perspirometer labvessel xenon elmendorf scale chamber
tank mill spraydryer hood ftir hplc uvvis gcms table scale
cad board board display board board bench board board
plcrack valves lathe bench meter motorbench pneumaticrig cncmill meter meter
switchgear transformer generator switchgear capacitorbank switchgear syncpanel meter generator
boiler scrubber filter vocunit compressor chiller economizer airdryer coolingtower tank
ro basin clarifier filterpress meter meter meter watersoftener equalization bodincubator table
shredder garnett lathe pump scale gate cottonbaler weldbench dock table`
  .split("\n")
  .map((s) => s.split(" "));
export const STATION_ROWS = rows;
// Machines with an operator seated at a machine table and a foot treadle.
// Keep this list beside the catalogue so the physical model, controls and
// operator placement cannot drift apart when a floor adds a named variant.
export const isSewingHead = (key) => kindOf(key).sewingHead;
export function stationSpec(f, i) {
  const fit = f.fitOut?.stations[i];
  const key = f.fitOut ? fit?.kind : rows[f.template - 1]?.[i];
  if (!key) throw Error(`No visual specification: ${f.code} / ${i + 1}`);
  const { type, refs } = kindOf(key);
  return {
    key,
    type,
    refs,
    title: f.equipment[i],
    ...(fit ? { fit, fitKey: fit.key, variant: fit.variant } : {}),
  };
}
