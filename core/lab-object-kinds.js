// What the textile testing and design laboratories keep and write in. The one
// cited size is the extinguisher's; every other size is a design value.
import { defineWorkRecord } from "./work-record-kinds.js";

const RECORDS = [
  [
    "fibre-identification-sheet",
    "Student practical sheet, fibre identification",
    "clipboard",
    "Students note what each test shows for an unknown fibre. The tutor checks the sheet before the sample goes back to its drawer.",
  ],
  [
    "fibre-moisture-record",
    "Fibre moisture practical record",
    "clipboard",
    "Students enter the masses before and after drying. The regain worked out here goes into the practical mark.",
  ],
  [
    "lab-attendance",
    "Lab attendance",
    "clipboard",
    "The tutor checks the group in at the start of a lab session. The count goes to the teaching office.",
  ],
  [
    "equipment-booking-log",
    "Equipment booking log",
    "bound-book",
    "Students book an instrument before using it and note its condition after. The technician follows up faults.",
  ],
  [
    "physics-practical-sheet",
    "Student practical sheet, physics",
    "clipboard",
    "Students enter repeat readings at the instrument. The mean goes to the tutor and into the class data set.",
  ],
  [
    "colour-practical-record",
    "Colour practical record",
    "pad",
    "Students record the light source and their judgement at the booth. The tutor compares it with the measured result.",
  ],
  [
    "fabric-weight-record",
    "Fabric weight practical record",
    "pad",
    "Students record the cut area and mass of a specimen. The grams per square metre goes on to the fabric test sheet.",
  ],
  [
    "yarn-test-sheet",
    "Yarn test sheet, per practical",
    "clipboard",
    "Students collect count, strength and elongation for one yarn. The sheet feeds the statistics exercises.",
  ],
  [
    "fabric-test-sheet",
    "Fabric test sheet, per practical",
    "clipboard",
    "Students rate the worn specimen after the set rubs. The tutor checks the rating against the standard photographs.",
  ],
  [
    "student-data-file",
    "Student data file",
    "binder",
    "Students file readings from their lab practicals here. The statistics class draws its data from this file.",
  ],
  [
    "control-chart-record",
    "Control chart exercise record",
    "clipboard",
    "Students plot subgroup means and ranges and decide whether the process is in control. The tutor reviews the call.",
  ],
  [
    "sampling-plan-record",
    "Sampling plan exercise record",
    "clipboard",
    "Students draw a sample from a lot, count defects and apply the plan. The class compares its decisions.",
  ],
  [
    "design-project-file",
    "Design project file",
    "binder",
    "Students keep the brief, drafts and swatches for a project together. The tutor reviews it at each stage.",
  ],
  [
    "weave-draft-file",
    "Weave draft file",
    "binder",
    "Students file each draft, lifting plan and revision. The weaving workshop sets up the sample loom from it.",
  ],
  [
    "cad-file-log",
    "CAD file log",
    "bound-book",
    "Students note each drawing file and version they save. The log helps the next session open the right one.",
  ],
  [
    "computer-room-booking-log",
    "Computer room booking log",
    "clipboard",
    "The tutor books seats for a class before the session. Free slots are open to students for project work.",
  ],
];

export function defineLabKinds(define) {
  const item = (id, name, form, size, use, extra) =>
    define(id, { name, form, size, use, registeredAs: [name], ...extra });
  item(
    "density-column",
    "Density column",
    "density-column",
    [0.4, 1.35, 0.4],
    "A liquid column graded in density. Students drop in a fibre piece, read where it settles and note the density on their sheet.",
    { mount: "floor" },
  );
  item(
    "fibre-slide-set",
    "Fibre reference slide set",
    "stock-box",
    [0.22, 0.06, 0.18],
    "Named fibre slides. Students compare an unknown sample with them under the microscope, then return each slide to the box.",
  );
  item(
    "microscope-camera",
    "Microscope camera",
    "microscope-camera",
    [0.09, 0.1, 0.09],
    "The tutor fits it to a microscope to show the class one fibre image. Saved images go into the practical file.",
  );
  item(
    "colour-tile-set",
    "Colour tile set, teaching",
    "tile-set",
    [0.36, 0.045, 0.3],
    "Students arrange and compare the tiles under the light booth. The tiles go back clean, face down, in their slots.",
  );
  item(
    "reference-light-tube",
    "Light tube, reference",
    "light-tube",
    [0.65, 0.05, 0.06],
    "A spare lamp for the light booth, kept sleeved. The technician fits it when the booth lamp is due and records the change.",
  );
  item(
    "co2-extinguisher",
    "Fire extinguisher, CO2",
    "co2-extinguisher",
    [0.24, 0.698, 0.152],
    "For a fire in live electrical equipment. A trained person pulls the pin and aims the horn at the base, then reports its use.",
    {
      mount: "wall",
      basis: Object.freeze({
        model:
          "NAFFCO NC5A, 152 mm diameter, 698 mm high. Overall width is a design value.",
        citation:
          "https://naffco.com/media/lof/assets/fire-fighting/fire-extinguishers/portable-extinguisher/co2/portable-co2-kite-mark-approved/NC5A-GA.pdf",
      }),
    },
  );
  item(
    "wet-dry-hygrometer",
    "Hygrometer, wet and dry bulb",
    "hygrometer",
    [0.16, 0.36, 0.06],
    "Read before a test: the two temperatures give the room's humidity. The reading goes on the sheet beside the result.",
    { mount: "wall" },
  );
  item(
    "abradant-fabric",
    "Standard abradant and backing fabric",
    "stock-box",
    [0.26, 0.08, 0.2],
    "Cloth and backing cut for the abrasion tester. Students fit fresh pieces for each test and discard the worn ones.",
  );
  item(
    "pill-test-fabric",
    "Standard pill-test fabric",
    "stock-box",
    [0.26, 0.08, 0.2],
    "Reference cloth for the pilling tester. It runs beside the student specimen so the two can be rated together.",
  );
  item(
    "specimen-cutter-template",
    "Fabric specimen cutter template",
    "cutter-template",
    [0.16, 0.09, 0.16],
    "Students lay a template on relaxed fabric and mark the specimen. The cut pieces go to the testers with their fabric ID.",
  );
  item(
    "sample-lot-set",
    "Sample lot set",
    "stock-box",
    [0.3, 0.07, 0.22],
    "A numbered lot with some marked defects. Students draw from it by a sampling plan, then return every piece.",
  );
  item(
    "dice-sampling-kit",
    "Dice and sampling kit",
    "dice-tray",
    [0.2, 0.05, 0.14],
    "Students throw or draw to make chance data, tally it and compare it with the expected spread.",
  );
  item(
    "control-chart-board",
    "Control chart board",
    "wall-board",
    [0.9, 0.64, 0.025],
    "The class plots subgroup results against the centre line and limits, then discusses any point that signals a change.",
    { mount: "wall", style: "control-chart" },
  );
  for (const [id, name, form, use] of RECORDS)
    defineWorkRecord(define, id, name, form, use);
}
