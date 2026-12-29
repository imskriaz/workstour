// Band knife, tables and paper of the sample and cutting rooms.
import { objectNotes } from "../object-notes.js";
import "./pattern-cad.js";

const oshima = {
  title: "Oshima OB-700/900/1200 band knife operating manual",
  url: "https://manuals.strima.com/download/Instrukcja%20i%20lista%20czesci%20Oshima%20OB-900_ENG.pdf",
  gives:
    "Sizes, cutting depth, blade size, speed control, grinding, replacement width, oiling, wavy blade, mesh gloves.",
};
const marker = {
  title: "Textile Learner: Marker making, planning, efficiency and use of CAD",
  url: "https://textilelearner.net/?p=1270",
  gives:
    "Marker planning, CAD and plotted markers, and their use in Bangladesh.",
};
const tables = {
  title: "Online Clothing Study: Cutting table length and width",
  url: "https://onlineclothingstudy.com/?p=9018",
  gives:
    "Usual table width, minimum length, longer than the marker, factory examples.",
};
const patternMarks = {
  title: "University of Tennessee Extension: Learning about patterns",
  url: "https://4h.tennessee.edu/wp-content/uploads/sites/47/2020/04/Clothing-learning-about-patterns.pdf",
  gives: "Cutting line, grain line, fold line, notches and matching marks.",
};

objectNotes.define("band-knife", {
  kind: "machine",
  words: { use: "Cut" },
  title: "Band knife cutting machine",
  names: [/^sample cutting machine, band knife/i],
  what: "A fixed machine with an endless steel blade running down through a table. The operator moves the cloth stack into the blade, unlike a hand straight knife that moves through the cloth. It gives accurate cuts of small and curved parts from a pre-cut block of layers.",
  parts: [
    {
      name: "Endless blade and wheels",
      does: "A steel band runs round three wheels and cuts downward.",
    },
    {
      name: "Tension handle",
      does: "Stretches the blade. A slack blade cuts wavy.",
    },
    {
      name: "Knife guide",
      does: "Holds the blade steady just above the cloth and is set as low as possible.",
    },
    {
      name: "Grinding unit",
      does: "Two stones sharpen the running blade when a lever is pulled.",
    },
    {
      name: "Air table and blower",
      does: "Blows a cushion of air so the stack slides easily.",
    },
    {
      name: "Speed control panel",
      does: "Shows and changes the blade speed in metres per minute.",
    },
    {
      name: "Silicone oil tank",
      does: "Felt lubricates the blade to stop synthetic cloth sticking.",
    },
  ],
  flow: {
    in: "Rough block of cloth layers",
    out: "Accurately cut parts",
    steps: [
      {
        name: "Set guide",
        does: "Lower the knife guide to just above the stack.",
        part: "Knife guide",
      },
      {
        name: "Float",
        does: "Switch on the blower so the stack moves lightly.",
        part: "Air table and blower",
      },
      {
        name: "Run",
        does: "Start the knife and set the speed for the cloth.",
        part: "Speed control panel",
      },
      {
        name: "Cut",
        does: "Feed the stack round the line with both hands.",
        part: "Endless blade and wheels",
      },
      {
        name: "Sharpen",
        does: "Grind the blade when edges turn rough.",
        part: "Grinding unit",
      },
    ],
  },
  work: {
    who: "A trained cutter. A mechanic changes blades and grinding wheels.",
    settings: [
      { name: "Depth of cut (Oshima OB series)", value: "180 mm", source: 0 },
      {
        name: "Table size by model",
        value: "1200×1500 to 1500×2400 mm",
        source: 0,
      },
      {
        name: "Blade",
        value: "0.45 × 10 mm, 3,500 to 4,560 mm long",
        source: 0,
      },
      {
        name: "Replace the blade when its width is",
        value: "about 3 mm (new: 10 mm)",
        source: 0,
      },
      {
        name: "Sharpening time",
        value: "4 to 5 seconds with the blade running",
        source: 0,
      },
      { name: "Oiling of bearings", value: "every half year", source: 0 },
    ],
    checks: [
      "Blade is tensioned and square to the table.",
      "Guard and knife guide set low over the cloth.",
      "Blower holes are clear and the silicone oil tank has oil.",
    ],
    faults: [
      {
        sign: "Ragged or dirty cut edges",
        cause: "Blade is blunt.",
        remedy: "Grind it with the grinder lever; replace worn stones.",
        source: 0,
      },
      {
        sign: "Edges melt and stick",
        cause: "Synthetic cloth overheats at high blade speed.",
        remedy: "Lower the speed and let the silicone felt touch the blade.",
        source: 0,
      },
      {
        sign: "Blade goes wavy",
        cause:
          "Low tension, grinding stone pressed too hard, or wheels running out.",
        remedy: "Tension the blade, reset the stone, replace both worn wheels.",
        source: 0,
      },
    ],
    safety: [
      "Wear a stainless steel mesh glove when cutting and when fitting a blade.",
      "Disconnect the plug before fitting or removing a blade.",
      "Lower the knife guide to the table when the machine is not in use.",
      "Only trained technicians repair it.",
    ],
  },
  study: {
    course: "Apparel manufacturing: spreading and cutting",
    principle:
      "A band knife keeps the blade still in position and moves only the work, so a narrow blade can follow tight curves and stays upright through the whole stack. A block is first cut a little large with a straight knife and then trimmed to the line here. Blade speed raises cutting quality but also heat, so fibres that melt need a lower speed.",
    question: {
      ask: "Why are small parts often block cut first and finished on the band knife?",
      answer:
        "The band knife's blade is fixed in place and upright, and both hands guide the block, so curves and small parts come out more exact than with a hand-held knife.",
    },
  },
  sources: [oshima],
});

objectNotes.define("cutting-table", {
  kind: "workplace",
  title: "Cutting table",
  names: [/^(sample )?cutting table/i],
  what: "A long flat table where cloth is spread in layers, the marker is laid on top and the parts are cut. A sample table is shorter than a bulk table. Its length must be greater than the marker, and longer tables let several lays stand side by side and cut end waste.",
  flow: {
    in: "Fabric off the roll",
    out: "Cut garment parts",
    steps: [
      {
        name: "Spread",
        does: "Lay the cloth flat in layers, with the edges in line.",
      },
      {
        name: "Place marker",
        does: "Put the marker paper on top with its grain lines along the cloth.",
      },
      { name: "Cut", does: "Cut along the lines with a knife." },
    ],
  },
  work: {
    who: "A cutter and helpers who spread and bundle.",
    settings: [
      { name: "Usual width", value: "about 1.8 m (6 ft)", source: 0 },
      {
        name: "Length",
        value: "longer than one marker; at least about 3.7 m (12 ft)",
        source: 0,
      },
      {
        name: "Lengths seen in woven factories",
        value: "6 to 15 m, or 21 m",
        source: 0,
      },
    ],
    checks: [
      "Table surface is smooth and clean.",
      "Cloth width fits the table with room to work.",
    ],
    safety: [
      "Keep knives sheathed or parked when not cutting; never reach across a running blade.",
    ],
  },
  study: {
    course: "Apparel manufacturing: spreading and cutting",
    principle:
      "Fabric is a large part of the cost of a garment, so table length matters. A long table takes a long marker that holds more sizes and wastes less at the ends of each ply. Cloth is often 90 to 150 cm wide, and the table is made wide enough for the widest cloth the factory uses.",
  },
  sources: [tables],
});

objectNotes.define("pattern-table", {
  kind: "workplace",
  title: "Pattern table",
  names: [/^pattern table/i],
  what: "A large flat table where the pattern maker draws and cuts paper or card patterns. They start from a base pattern in one size, add the marks a cutter and sewer need, and check the fit of the pieces against each other before grading to other sizes.",
  work: {
    who: "A pattern maker or pattern master.",
    checks: [
      "Each piece shows its grain line, size, name and cut quantity.",
      "Notches on two pieces that join meet each other.",
      "The pattern is checked on a sample before it is graded.",
    ],
  },
  study: {
    course: "Apparel design: pattern making",
    principle:
      "A pattern is the flat plan of each garment part. The grain line arrow shows how the piece lies along the threads of the cloth, notches show which points meet, and a fold line means the cloth is folded there. Sizes come later by grading the base pattern by set amounts.",
    question: {
      ask: "What goes wrong if a pattern piece is laid off grain?",
      answer:
        "The threads run at an angle to the intended direction, so the part can stretch, hang or twist differently from the sample.",
    },
  },
  sources: [
    patternMarks,
    {
      title: "Wikipedia: Pattern grading",
      url: "https://en.wikipedia.org/wiki/Pattern_grading",
      gives:
        "A base pattern in one size is made first and then graded to other sizes.",
    },
  ],
});

objectNotes.define("pattern-paper-roll", {
  kind: "store",
  title: "Pattern paper roll",
  names: [/^pattern paper roll/i],
  what: "A roll of paper used for drawing patterns by hand and for printing markers on a plotter. The pattern maker or plotter pulls off the length needed. A marker drawn on it shows the outline of every part so the cutter can cut through paper and cloth together.",
  work: {
    who: "A pattern maker or CAD plotter operator.",
    checks: [
      "Paper width suits the marker and the plotter.",
      "Roll is stored dry and flat-ended so it unwinds evenly.",
    ],
  },
  study: {
    course: "Apparel manufacturing: marker making",
    principle:
      "A marker is the full-size drawing of all pattern pieces fitted close together. It can be drawn by hand or planned on a computer and printed by a plotter. Archived computer markers can be printed again when needed.",
  },
  sources: [marker],
});
