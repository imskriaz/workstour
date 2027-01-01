import { machineFacts } from "../machine-kinds.js";
import { footprintOf } from "../machine-footprints.js";

const maker = machineFacts.get("spindles");
export const frameTitle = "Ring frame, 1,200 spindles";
export const names = [
  /^ring frame, 1,?200 spindles$/i,
  /^ring spinning frame$/i,
];
export const plan = footprintOf(frameTitle);
export const gauge = maker.frame.gauge;
export const positions = 24;
export const pitch = positions * gauge;
export const sectionCount = Math.round(
  (plan.length - maker.frame.endstock) / pitch,
);
export const sources = [
  {
    title: "Jalalabad Spinning Mills, Bangladesh • Spinning technology",
    url: "https://jsml-bd.com/index.php/spinning-technology/",
    gives:
      "Simplex supplies roving for ring spinning. Automatic winding follows. The mill does not identify this G 38 configuration.",
  },
  {
    title: "Rieter G 38 • Layout and machine data, pp. 30–31",
    url: maker.source,
    gives:
      "48 spindles per section, 70 mm pitch, 660 mm across centres, 1,062 mm retracted, 4,180 mm added for the winder link, no intermediate drive at 1,200. Options include a 40 mm ring, 210 mm tube and 30-fold draft.",
  },
  {
    title: "Rieter G 38 • Drive and suction, pp. 20–21",
    url: maker.source.split("#")[0] + "#page=20",
    gives:
      "Four spindles per tape, conventional 25 mm whorl option and single-sided air extraction.",
  },
  {
    title: "Rieter G 38 • Spinning positions and doffer",
    url: "https://www.rieter.com/products/systems/ring-spinning-machines/ring-spinning-machine-g-38",
    gives:
      "Photos show the separators, red rail, package colours and gripper beam. The machine can link directly to winding.",
  },
  {
    title: "Bräcker • Short staple manual, p. 25",
    url: "https://www.rieter.com/fileadmin/user_upload/services/documents/expertise/bracker-manuals/bracker-short-staple-manual-97333-en.pdf#page=25",
    gives:
      "The traveller runs on the ring. A control ring divides the balloon into two lobes.",
  },
];
export const limits =
  "G 38 reference. Head and first 48 of 1,200 positions. Height and unsourced sizes are design dimensions. Speeds, colours and removal paths are illustrative.";
export const steps = [
  [
    "Feed roving",
    0,
    "Creel and roving bobbins",
    "Roving unwinds from the overhead packages and passes through a guide at the back nip.",
  ],
  [
    "Draft",
    0.29,
    "Three roller lines",
    "The back pair meters roving. Aprons at the middle pair control short fibres as the faster front rollers draw out the strand.",
  ],
  [
    "Guide",
    0.49,
    "Lappets and balloon control rings",
    "The delivered strand turns through a lappet eye above its spindle.",
  ],
  [
    "Insert twist",
    0.6,
    "Ring rail, rings and travellers",
    "The yarn pulls the traveller around the ring. Each circuit twists the strand above it.",
  ],
  [
    "Wind the cop",
    0.88,
    "Spindles and cops",
    "The spindle leads the traveller. The difference winds yarn while the rail traverses. After a full build the stopped frame is doffed for winding.",
  ],
];
