// Digitiser, CAD station and plotter of the pattern room.
import { objectNotes } from "../object-notes.js";

const efficiencyFormula = {
  says: "Marker efficiency = area of pattern pieces ÷ area of marker × 100",
  where: [
    ["pieces", "total area of all pattern pieces in the marker"],
    ["marker", "marker length × marker width"],
  ],
  example:
    "A marker 5.0 m long and 1.6 m wide has 8.0 m² of area. If the pieces cover 6.8 m², efficiency is 6.8 ÷ 8.0 × 100 = 85%. The other 15% is waste between the pieces.",
};
const efficiency = {
  title: "Textile Learner: Important factors of marker efficiency",
  url: "https://textilelearner.net/?p=860",
  gives: "Efficiency formula and what raises or lowers it.",
};
const cadUse = {
  title: "Textile Learner: Marker making, planning, efficiency and use of CAD",
  url: "https://textilelearner.net/?p=1270",
  gives:
    "CAD for patterns, grading, digitising and markers; plotters; systems used; CAD use in Bangladesh.",
};

objectNotes.define("pattern-plotter", {
  kind: "machine",
  words: { use: "Plot" },
  title: "Pattern and marker plotter",
  names: [/^(pattern plotter|plotter, a0)/i],
  what: "A wide-format printer that draws full-size patterns and markers from the CAD file onto a paper roll. Cutters and sewers use the printed outlines. The figures below are from one wide inkjet garment plotter; other models differ.",
  parts: [
    { name: "Paper roll holder", does: "Feeds paper from the roll." },
    {
      name: "Paper drive rollers",
      does: "Move the paper in exact steps along its length.",
    },
    {
      name: "Print head carriage",
      does: "Moves across the paper and places ink dots.",
    },
    { name: "Ink cartridges", does: "Supply the two print heads." },
    {
      name: "Control panel and data port",
      does: "Start, pause and receive the job from the computer.",
    },
  ],
  flow: {
    in: "Marker file and blank paper",
    out: "Printed full-size marker",
    steps: [
      {
        name: "Send",
        does: "The CAD station sends the marker file.",
        part: "Control panel and data port",
      },
      {
        name: "Feed",
        does: "Rollers draw paper through.",
        part: "Paper drive rollers",
      },
      {
        name: "Print",
        does: "The head crosses the paper line by line.",
        part: "Print head carriage",
      },
      {
        name: "Take up",
        does: "The finished length is cut and taken to the table.",
        part: "Paper roll holder",
      },
    ],
  },
  work: {
    who: "A CAD operator.",
    settings: [
      {
        name: "Plotting width, example machine",
        value: "up to 170 cm (paper to 185 cm)",
        source: 0,
      },
      { name: "Plotting speed", value: "90 m² per hour", source: 0 },
      { name: "Resolution", value: "600 dpi", source: 0 },
    ],
    checks: [
      "Paper is loaded square and there is enough length.",
      "Print a test line and measure it against the file.",
    ],
    safety: ["Keep hands clear of the moving head and paper rollers."],
  },
  study: {
    course: "Apparel manufacturing: CAD and marker making",
    principle:
      "The plotter turns the digital marker into a true-size drawing, so no hand redrawing is needed and the same marker can be printed again. The marker itself decides how much cloth is wasted, which is why planners raise its efficiency before printing.",
    formula: { ...efficiencyFormula, source: 1 },
    question: {
      ask: "Why is a plot checked by measuring a known line?",
      answer:
        "If the paper feeds unevenly the whole pattern is scaled wrongly, and every part cut from it will be the wrong size.",
    },
  },
  sources: [
    {
      title: "Tesca: Inkjet CAD/CAM plotter",
      url: "https://www.tescaglobal.com/product/inkjet-cad-cam-plotter",
      gives:
        "Plotting and paper width, speed, resolution, print heads and connections.",
    },
    efficiency,
    cadUse,
  ],
});

objectNotes.define("digitiser", {
  kind: "machine",
  words: { use: "Trace" },
  title: "Pattern digitiser",
  names: [/^digitiser/i],
  what: "A flat board with a fine grid inside and a hand cursor. A paper pattern is fixed on it and the operator clicks points round its outline, so the computer holds it as a digital pattern that can be graded and laid into a marker.",
  parts: [
    {
      name: "Active board",
      does: "Senses where the cursor is on the pattern.",
    },
    { name: "Cursor with buttons", does: "Marks each point and its type." },
    {
      name: "USB or serial connection",
      does: "Sends the points to the computer.",
    },
    {
      name: "Tilting pedestal",
      does: "An option that holds the board at a comfortable angle.",
    },
  ],
  flow: {
    in: "Card pattern",
    out: "Digital pattern file",
    steps: [
      {
        name: "Fix",
        does: "Fix the pattern flat on the board.",
        part: "Active board",
      },
      {
        name: "Trace",
        does: "Click corners and points along curves, in order.",
        part: "Cursor with buttons",
      },
      {
        name: "Mark",
        does: "Enter notches and the grain line.",
        part: "Cursor with buttons",
      },
      {
        name: "Send",
        does: "The software builds the piece.",
        part: "USB or serial connection",
      },
    ],
  },
  work: {
    who: "A CAD operator or pattern maker.",
    settings: [
      {
        name: "Accuracy (GTCO DrawingBoard VI, standard)",
        value: "±0.254 mm",
        source: 0,
      },
      { name: "Resolution", value: "up to 500 lines per mm", source: 0 },
      {
        name: "Active area sizes",
        value: "508 × 610 mm up to 1,118 × 1,524 mm and larger",
        source: 0,
      },
      { name: "Cursor", value: "4-button or 16-button", source: 0 },
    ],
    checks: [
      "Pattern lies flat and does not move while tracing.",
      "Measure a few lengths on screen against the card.",
      "All notches and grain line are entered.",
    ],
  },
  study: {
    course: "Apparel manufacturing: CAD",
    principle:
      "Digitising turns a hand pattern into coordinates. Straight edges need only their ends, curves need several points, and special points such as notches, grade points and the grain line are entered with their own cursor keys. Errors here repeat in every graded size.",
    question: {
      ask: "Why must the points be checked before grading?",
      answer:
        "Grading moves chosen points of the base pattern by set amounts, so a wrong base point gives a wrong shape in all sizes.",
    },
  },
  sources: [
    {
      title: "GTCO CalComp: DrawingBoard VI digitizers",
      url: "https://gtcocalcomp.com/wp-content/uploads/2019/12/GTCO_DrawingBoard-VIDigitizer111819.pdf",
      gives:
        "Use in apparel, accuracy, resolution, board sizes, cursors, connections, pedestal.",
    },
    {
      title: "Autometrix: PatternSmith7 user manual",
      url: "https://downloads.autometrix.com/manuals/PatternSmith7_User_Manual.pdf",
      gives:
        "Digitising with a four-button cursor: add points, notches, undo, end.",
    },
    {
      title:
        "Journal of Textile and Apparel Technology: made-to-measure patterns with Gerber CAD",
      url: "https://jtatm.textiles.ncsu.edu/index.php/JTATM/article/download/2465/1789/14073",
      gives:
        "Outline, corners, notches, darts and grain line digitised; grade rules in X and Y.",
    },
  ],
});

objectNotes.define("cad-pattern-station", {
  kind: "workplace",
  title: "CAD pattern workstation",
  names: [/^cad pattern workstation/i],
  what: "A computer with garment CAD software. The pattern maker or CAD technician builds or digitises patterns, grades them into sizes and plans markers. The work can be sent to a plotter or a cutter, or emailed to another factory.",
  parts: [
    {
      name: "Computer and screen",
      does: "Run the pattern and marker software.",
    },
    { name: "Pattern module", does: "Draws and edits pattern pieces." },
    {
      name: "Grading module",
      does: "Moves chosen points by X and Y rules to make sizes.",
    },
    { name: "Marker module", does: "Arranges the pieces in the cloth width." },
  ],
  flow: {
    in: "Base pattern or sketch",
    out: "Graded patterns and marker",
    steps: [
      {
        name: "Enter",
        does: "Draw or digitise the base pattern.",
        part: "Pattern module",
      },
      {
        name: "Grade",
        does: "Apply the size rules to the grade points.",
        part: "Grading module",
      },
      {
        name: "Plan marker",
        does: "Fit all sizes into the fabric width.",
        part: "Marker module",
      },
      {
        name: "Send",
        does: "Plot the marker or send it to the cutter.",
        part: "Computer and screen",
      },
    ],
  },
  work: {
    who: "A CAD technician or pattern maker.",
    checks: [
      "Fabric width and shrinkage used by the marker match the cloth received.",
      "Sizes and quantities match the order.",
      "Files are saved and backed up with a clear revision name.",
    ],
  },
  study: {
    course: "Apparel manufacturing: CAD",
    principle:
      "CAD systems such as Lectra Modaris, Gerber AccuMark, Optitex and TUKAcad store patterns as points and lines. Grade rules say how far each grade point moves in X and Y from one size to the next. The computer also calculates piece areas, so marker efficiency is read at once.",
    formula: { ...efficiencyFormula, source: 1 },
    question: {
      ask: "Why can a wider size range raise marker efficiency?",
      answer:
        "More sizes give the planner more shapes of different dimensions to fill gaps between large pieces.",
    },
  },
  sources: [
    cadUse,
    efficiency,
    {
      title:
        "Journal of Textile and Apparel Technology: made-to-measure patterns with Gerber CAD",
      url: "https://jtatm.textiles.ncsu.edu/index.php/JTATM/article/download/2465/1789/14073",
      gives: "Grade rules enter X and Y changes at grading points.",
    },
  ],
});
