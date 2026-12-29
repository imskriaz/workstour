import { ROOM_DOOR_NAME } from "./room-access.js";
import { gateReception, entranceSecurity } from "./entrance-kit.js";
import { fullDoorPost } from "./door-post.js";

export default {
  slug: "teaching-block",
  name: "Teaching block",
  campus: 22,
  size: "fourteen rooms for about 60 students in one session (design counts per session)",
  sections: [
    entranceSecurity({
      name: "Security gate: block entrance and security",
      id: "block-gate-and-security",
      cameras: 4,
      readers: 2,
    }),
    gateReception(),
    fullDoorPost(),
    {
      name: "Block reception and enquiries",
      id: "block-reception",
      equipment: [["Reception desk", 1]],
      kind: "office",
      machines: [["Telephone extension", 2]],
    },
    {
      name: "Block office and room booking",
      id: "block-office",
      equipment: [["Filing cabinet", 4]],
      kind: "office",
      machines: [
        ["Office computer", 3],
        ["Printer, A4", 1],
      ],
    },
    {
      name: "Fibre and microscopy lab",
      id: "fibre-and-microscopy-lab",
      equipment: [["Fibre sample library drawer", 6]],
      kind: "teaching",
      machines: [
        ["Polarised microscope, student station", 12],
        ["Projection microscope", 1],
        ["Single-fibre tensile tester, teaching", 2],
        ["Moisture balance", 2],
        ["Sample weighing balance", 4],
        ["Fibre length tester, teaching", 1],
      ],
    },
    {
      name: "Physics and colour lab",
      id: "physics-and-colour-lab",
      equipment: [["Physics bench set", 4]],
      kind: "teaching",
      machines: [
        ["Friction tester, yarn", 2],
        ["Tension meter, yarn", 2],
        ["Spectrophotometer, colour teaching", 1],
        ["Light booth, D65 and TL84", 1],
        ["Yarn tensile tester, teaching", 1],
        ["Yarn count wrap reel", 2],
        ["Fabric inspection frame", 1],
        ["Fabric weight (GSM) cutter", 1],
        ["Fabric weight balance", 2],
        ["Trash analyser, cotton", 1],
        ["Lea strength tester", 1],
        ["Digital twist tester", 2],
        ["Moisture regain tester", 1],
        ["Beesley's balance, yarn count", 2],
      ],
    },
    {
      name: "Fabric testing teaching room",
      id: "fabric-testing-teaching",
      kind: "teaching",
      machines: [
        ["Martindale abrasion tester, teaching", 1],
        ["Pilling tester, teaching", 1],
        ["Fabric thickness gauge", 2],
        ["Drape meter", 1],
      ],
    },
    {
      name: "Wet processing and dyeing teaching room",
      id: "wet-processing-teaching",
      kind: "teaching",
      machines: [
        ["Laboratory dyeing machine, infrared", 1],
        ["Sample dyeing machine, laboratory", 1],
        ["Laboratory steamer", 1],
        ["Colour matching cabinet", 1],
      ],
    },
    {
      name: "Spinning teaching room",
      id: "yarn-spinning-teaching",
      kind: "teaching",
      machines: [
        ["Carding machine, teaching", 1],
        ["Draw frame, teaching", 1],
        ["Ring spinning frame, teaching", 1],
        ["Winder, teaching", 1],
      ],
    },
    {
      name: "Weaving and knitting teaching room",
      id: "weaving-and-knitting-teaching",
      equipment: [["Warp beam, teaching", 4]],
      kind: "teaching",
      machines: [
        ["Table loom, teaching", 2],
        ["Flat knitting machine, teaching", 1],
        ["Circular knitting machine, teaching", 1],
      ],
    },
    {
      name: "Garment and sewing teaching room",
      id: "garment-sewing-teaching",
      equipment: [
        ["Sewing table", 6],
        ["Dress form, teaching", 8],
      ],
      kind: "teaching",
      machines: [
        ["Single-needle lockstitch machine, teaching", 10],
        ["Overlock machine, teaching", 4],
        ["Flatlock machine, teaching", 2],
        ["Button attaching machine, teaching", 1],
        ["Buttonhole machine, teaching", 1],
      ],
    },
    {
      name: "Block fire and safety",
      id: "block-fire-and-safety",
      kind: "safety",
      machines: [["Smoke detector, block", 20]],
    },
    {
      name: "Library and resource room",
      id: "library-and-resource-room",
      equipment: [
        ["Bookshelf", 20],
        ["Reading table", 6],
        ["Sample library drawer, fabric", 10],
      ],
      kind: "teaching",
      machines: [["Photocopier, A4", 1]],
    },
    {
      name: "Teachers' room",
      id: "staff-room",
      equipment: [
        ["Staff desk", 6],
        ["Filing cabinet", 2],
      ],
      kind: "office",
      machines: [["Office computer, teaching staff", 6]],
    },
    {
      name: "Student rest and prayer room",
      id: "student-rest-and-prayer-room",
      equipment: [
        ["Rest bench", 30],
        ["Shoe rack", 2],
      ],
      kind: "welfare",
      machines: [["Drinking water cooler, student", 2]],
    },
    {
      name: "Chemistry lab",
      id: "chemistry-lab",
      access: "staff-card",
      accessNote:
        "Authorised teaching staff only. Present the staff card at the room boundary before handling reagents.",
      equipment: [
        [ROOM_DOOR_NAME, 2],
        ["Reagent store cabinet", 1],
      ],
      kind: "teaching",
      machines: [
        ["Analytical balance, teaching", 4],
        ["Hot plate stirrer", 6],
        ["pH meter, teaching", 4],
        ["Fume hood", 2],
        ["Drying oven, teaching", 1],
        ["Ultra-pure water purification unit", 1],
      ],
    },
    {
      name: "Statistics and quality room",
      id: "statistics-and-quality-room",
      kind: "teaching",
      machines: [
        ["Computer workstation, statistics", 25],
        ["Projector and screen", 1],
      ],
    },
    {
      name: "Drawing office and workshop",
      id: "drawing-office-and-workshop",
      equipment: [
        ["Drawing table", 20],
        ["Bench vice", 10],
      ],
      kind: "teaching",
      machines: [
        ["Pillar drilling machine, teaching", 1],
        ["Bench grinder, teaching", 1],
        ["Mini centre lathe, teaching", 1],
      ],
    },
    {
      name: "Design studio and computer room",
      id: "design-studio-and-computer-room",
      equipment: [
        ["Drawing table, studio", 10],
        ["Pattern table", 2],
        ["Dress form", 4],
      ],
      kind: "teaching",
      machines: [
        ["CAD workstation, pattern and weave", 25],
        ["Printer, A3 colour", 1],
      ],
    },
    {
      name: "Engineering room: mechanics, drives, steam, air and electrics",
      id: "engineering-room",
      kind: "teaching",
      machines: [
        ["Cut-away motor model", 2],
        ["Gear and cam mechanism kit", 2],
        ["Steam and air demonstration rig", 1],
        ["Circuit board training set", 6],
        ["Pump training rig", 1],
        ["Motor starter training panel", 2],
        ["Beam bending rig", 1],
      ],
    },
    {
      name: "Seminar and induction room",
      id: "seminar-room",
      equipment: [["PPE store shelf", 1]],
      kind: "teaching",
      machines: [["Projector and screen", 1]],
    },
    {
      name: "Block store: teaching materials and student kit",
      id: "block-store",
      // Design offset in metres to centre the approach between shelf rows.
      entranceOffset: 0.2,
      access: "staff-card",
      accessNote:
        "Authorised store staff only. Present the staff card before taking teaching materials or student kits.",
      equipment: [
        [ROOM_DOOR_NAME, 2],
        ["Storage shelf unit", 20],
        ["Storage cage", 2],
      ],
      kind: "store",
      machines: [["Barcode scanner, store", 1]],
    },
    {
      name: "Chemistry waste and neutralisation",
      id: "chemical-waste-and-effluent",
      equipment: [
        ["Waste drum, labelled", 4],
        ["Spill containment bund, waste", 1],
        ["Waste collection bin", 4],
      ],
      kind: "effluent",
      machines: [
        ["Neutralisation tank with dosing pump", 1],
        ["pH probe and controller", 1],
      ],
    },
    {
      name: "Block cleaning, first aid and drinking water",
      id: "block-cleaning-and-welfare",
      equipment: [["Cleaning trolley", 2]],
      kind: "welfare",
      machines: [
        ["Industrial vacuum cleaner", 1],
        ["Drinking water cooler", 2],
      ],
    },
  ],
};
