import { objectNotes } from "../object-notes.js";
import { names, limits, sources, steps } from "../machine-models/ring-data.js";

objectNotes.define("ring-frame", {
  kind: "machine",
  words: { use: "Spin" },
  title: "Ring spinning frame",
  names,
  what: "Two banks of spindles draw roving into fine strands, twist them and wind the yarn onto tubes for the winder.",
  simplified: limits,
  parts: [
    [
      "Creel and roving bobbins",
      "Two staggered rows on each side supply one package per spindle.",
    ],
    [
      "Roving guides",
      "The guides keep adjacent ends apart before the back rollers.",
    ],
    [
      "Three roller lines",
      "The back, middle and front nips run at increasing surface speeds.",
    ],
    [
      "Top arms and aprons",
      "Each arm presses two sets of cots against the lower rollers. The aprons guide fibres into the main draft.",
    ],
    [
      "Lappets and balloon control rings",
      "The eye centres the yarn. A second, larger ring limits the balloon between neighbouring separators.",
    ],
    [
      "Ring rail, rings and travellers",
      "The rail moves vertically. A small traveller slides around each fixed ring as the yarn winds.",
    ],
    [
      "Spindles and cops",
      "The tube fits over the blade and carries the growing package of yarn, called a cop.",
    ],
    [
      "Tin roller and four-spindle tapes",
      "A circulating tape transfers motion from the drive roller to two whorls on each side.",
    ],
    [
      "Pneumafil suction",
      "A nozzle beneath each delivery nip draws loose ends into a common duct.",
    ],
    [
      "Headstock drive",
      "The main drive turns the tin roller. A separate drive establishes drafting speeds. The gear train shown is illustrative.",
    ],
    [
      "Drive guards",
      "Panels enclose transmission parts. Use X-ray to follow the drive through them.",
    ],
    [
      "Doffer and cop transport",
      "The gripper beam lifts full cops from stopped spindles for transport to winding. It stays parked during spinning.",
    ],
  ].map(([name, does]) => ({ name, does })),
  flow: {
    in: "Roving from the speed frame",
    out: "Yarn cops for automatic winding",
    steps: steps.map(([name, , part, does]) => ({ name, part, does })),
  },
  work: {
    who: "The spinner watches for broken ends and checks the cop build.",
    settings: [
      {
        name: "Reference section",
        value: "24 spindles on each side at 70 mm",
        source: 1,
      },
      {
        name: "Linked frame, calculated for 1,200",
        value: "46.18 m long and 1.062 m wide with doffer parked",
        source: 1,
      },
      {
        name: "Selected ring and tube",
        value: "40 mm ring and 210 mm tube",
        source: 1,
      },
    ],
    checks: [
      "Follow a marked end through all three roller pairs.",
      "Compare the traveller with the turning cop and watch the rail move.",
    ],
  },
  study: {
    course: "Short-staple spinning",
    principle:
      "The stages operate continuously. The amber trace follows their order at teaching speed. For an illustrative draft of 30, the front rollers deliver thirty times the length fed at the back. Each turn the spindle gains on the traveller winds one circumference of yarn.",
  },
  sources,
});
