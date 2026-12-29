// Edge and cover seams: overlock and flatlock.
import { objectNotes } from "../object-notes.js";

const coatsFaults = {
  title: "Coats: Solving your sewing problems",
  url: "https://www.coats.com/en/information-hub/solving-your-sewing-problems",
  gives:
    "Causes and remedies of skipped stitches, thread breakage and seam pucker.",
};
const coatsThread = {
  title: "Coats: Estimating thread consumption",
  url: "https://coats.com/en/?p=13061",
  gives:
    "Thread used per cm of seam by stitch type at 7 stitches per cm, needle and lower thread shares, 10 to 15% wastage.",
};
const coatsStitches = {
  title: "Coats: Basic stitch types",
  url: "https://www.coats.com/tr/?p=12500",
  gives:
    "Which threads and hooks or loopers form stitch types 301, 406, 504, 602 and 605.",
};

objectNotes.define("overlock-machine", {
  kind: "machine",
  words: { use: "Overlock" },
  title: "Overlock machine",
  names: [/^overlock(,| machine)/i],
  what: "A fast machine that trims the raw edge and wraps thread around it in one pass. A three-thread overlock (stitch 504) uses one needle thread and two looper threads. It stretches well, so it is used on knits and to stop woven edges fraying. Four and five thread forms add security.",
  parts: [
    {
      name: "Upper and lower knives",
      does: "Trim the cloth edge just before it is stitched.",
    },
    { name: "Needle", does: "Takes the needle thread through the cloth." },
    {
      name: "Upper and lower loopers",
      does: "Carry the two other threads across the top and bottom and round the edge.",
    },
    {
      name: "Differential feed",
      does: "Two feed dogs move at set ratios, to gather or to stretch the cloth.",
    },
    {
      name: "Thread tension nuts",
      does: "Set the pull on each thread separately.",
    },
    { name: "Presser foot", does: "Holds the plies on the feed dogs." },
    { name: "Oil tank and filter", does: "Feed oil to the fast moving parts." },
  ],
  flow: {
    in: "Plies with raw edges",
    out: "Trimmed and bound seam",
    steps: [
      {
        name: "Feed in",
        does: "The feed dogs draw the plies under the foot.",
        part: "Differential feed",
      },
      {
        name: "Trim",
        does: "The knives cut the edge to a clean line.",
        part: "Upper and lower knives",
      },
      {
        name: "Pierce",
        does: "The needle takes its thread through the plies.",
        part: "Needle",
      },
      {
        name: "Loop round",
        does: "The loopers link their threads with the needle thread and wrap the cut edge.",
        part: "Upper and lower loopers",
      },
      {
        name: "Deliver",
        does: "The finished seam leaves behind the foot as a narrow thread casing.",
        part: "Presser foot",
      },
    ],
  },
  work: {
    who: "A sewing machine operator, with a line mechanic for knives, loopers and timing.",
    settings: [
      {
        name: "Top speed (JUKI MO-6800S series)",
        value: "7,000 stitches per minute",
        source: 0,
      },
      {
        name: "Stitch length",
        value: "0.6 to 3.8 mm (4.5 mm on some)",
        source: 0,
      },
      { name: "Needle", value: "DC×27 or equivalent", source: 0 },
      {
        name: "Differential feed, gathering",
        value: "1 : 2 (up to 1 : 4)",
        source: 0,
      },
      {
        name: "Differential feed, stretching",
        value: "1 : 0.7 (down to 1 : 0.6)",
        source: 0,
      },
      { name: "Overlap of the knives", value: "0.5 to 1.0 mm", source: 0 },
    ],
    checks: [
      "Oil level is between the two lines on the gauge.",
      "Threads follow the threading diagram. Wrong threading breaks thread and skips stitches.",
      "The knives cut cleanly. Test on a scrap before the bundle.",
      "Change the oil after the first four weeks, then every four months, as the maker asks.",
    ],
    faults: [
      {
        sign: "Skipped stitches",
        cause:
          "Looper or needle misses the loop: wrong timing, clearance or needle fitting.",
        remedy:
          "Fit a correct new needle and have the looper clearance and timing checked.",
        source: 1,
      },
      {
        sign: "Looper thread breaks",
        cause: "Tension too tight or a sharp edge on a looper eye.",
        remedy: "Ease the tension and polish or replace the looper.",
        source: 1,
      },
      {
        sign: "Seam puckers",
        cause: "Wrong differential feed or high thread tension.",
        remedy:
          "Set the differential feed for the cloth and lower the tensions.",
        source: 1,
      },
    ],
    safety: [
      "Switch off and wait for the motor to stop before threading, changing needle or knives.",
      "The knives and needle can cut and pierce: keep the guards and covers closed.",
      "The maker gives 83 dB(A) at the operator at 6,500 stitches per minute.",
    ],
  },
  study: {
    course: "Apparel manufacturing: sewing technology",
    principle:
      "Overedge stitches have no bobbin. Loopers interloop their threads with the needle thread and with each other over the cut edge, so large cones can run for long. The loops can open and close, which gives the stretch that knit seams need. Differential feed moves the cloth into the needle faster or slower than it moves it out, to stop knits waving or to gather them.",
    formula: {
      says: "Sewing thread = seam length × 14 × (1 + wastage), for stitch 504",
      where: [
        ["seam length", "length of stitched line"],
        ["14", "cm of thread per cm of 504 seam at 7 stitches per cm"],
        ["wastage", "often 0.15"],
      ],
      example:
        "For a 60 cm side seam: 60 × 14 = 840 cm. The needle takes 20% (168 cm) and the loopers 80% (672 cm). With 15% wastage: 840 × 1.15 = 966 cm.",
      source: 2,
    },
    question: {
      ask: "Why does a 504 seam use far more thread than a lockstitch seam of the same length?",
      answer:
        "Its loops cross the top, bottom and edge of the cloth, not only one line. Coats gives 14 cm per cm against 2.5 cm for a lockstitch, 5.6 times as much.",
    },
  },
  sources: [
    {
      title: "JUKI MO-6800S(D)/DD10 Series Instruction Manual",
      url: "https://www.juki.co.jp/industrial_j/download_j/manual_j/mo6800_dd10/menu/pdf/instruction_eg.pdf",
      gives:
        "Speed, stitch length, needle, differential ratios, knife overlap, threading warning, oil change, noise.",
    },
    coatsFaults,
    coatsThread,
    coatsStitches,
  ],
});

objectNotes.define("flatlock-machine", {
  kind: "machine",
  words: { use: "Stitch" },
  title: "Flatlock (coverstitch) machine",
  names: [/^flatlock machine/i],
  what: "A flat-bed machine that sews two or three rows of needle threads joined underneath by a looper thread, with or without a top cover thread. Factories call it flatlock and use it to hem knits, such as T-shirt sleeves and bottoms. The true four-needle flatseam, ISO 607, is another machine.",
  parts: [
    {
      name: "Needle clamp and needles",
      does: "Carry two or three needles side by side.",
    },
    {
      name: "Looper",
      does: "Carries the lower thread and links it with every needle thread.",
    },
    {
      name: "Spreader",
      does: "Lays the top cover thread across the needle threads on the upper face.",
    },
    {
      name: "Differential feed",
      does: "Gathers or stretches the knit by a set ratio.",
    },
    { name: "Presser foot", does: "Holds the cloth with adjustable pressure." },
    {
      name: "Thread tension nuts",
      does: "Set needle, looper and cover threads separately.",
    },
    {
      name: "Finger, eye and belt guards",
      does: "Keep hands, eyes and clothes off moving parts.",
    },
  ],
  flow: {
    in: "Knit edge folded for hemming",
    out: "Flat, stretchable hem",
    steps: [
      {
        name: "Feed in",
        does: "Feed dogs carry the folded edge under the foot.",
        part: "Differential feed",
      },
      {
        name: "Pierce",
        does: "The needles take their threads through together.",
        part: "Needle clamp and needles",
      },
      {
        name: "Link below",
        does: "The looper interloops its thread with each needle thread.",
        part: "Looper",
      },
      {
        name: "Cover above",
        does: "The spreader lays the cover thread over the top face.",
        part: "Spreader",
      },
    ],
  },
  work: {
    who: "A sewing machine operator on knit hems and seams, with a mechanic for looper and timing.",
    settings: [
      {
        name: "Top speed (JUKI MF-7500, belt drive)",
        value: "6,500 stitches per minute, run in bursts",
        source: 0,
      },
      {
        name: "Stitch length",
        value: "1.2 to 3.6 mm (up to 4.4 mm)",
        source: 0,
      },
      {
        name: "Needle",
        value: "UY128GAS #9S to #12S, standard #10S",
        source: 0,
      },
      { name: "Differential feed", value: "1 : 0.7 to 1 : 2", source: 0 },
      {
        name: "Presser foot pressure",
        value: "as low as still gives steady stitches",
        source: 0,
      },
    ],
    checks: [
      "Thread exactly as the diagram shows. Wrong threading skips and breaks.",
      "Oil circulates: look in the inspection window.",
      "Sew a test hem and stretch it. The stitches must not crack.",
    ],
    faults: [
      {
        sign: "Skipped stitches",
        cause:
          "Looper or needle misses a loop through wrong timing, clearance or threading.",
        remedy:
          "Rethread, fit a new needle, then check looper timing and clearance.",
        source: 1,
      },
      {
        sign: "Seam puckers or waves",
        cause: "Uneven differential feed or high thread tension.",
        remedy:
          "Set the feed ratio for the knit, lower the tensions and replace a worn feed dog.",
        source: 1,
      },
    ],
    safety: [
      "Keep the finger guard, eye guard and belt cover fitted.",
      "Switch off and wait for the motor to stop before threading or changing needles.",
      "The head weighs over 46 kg: two people move it.",
    ],
  },
  study: {
    course: "Apparel manufacturing: sewing technology",
    principle:
      "The machine makes chain-type cover stitches, ISO 406, 407, 602 and 605. Each needle thread passes through the cloth and is held by loops of one looper thread below. Adding a cover thread on top turns 406 into 602. Because the threads lie in loops and not tight locks, the seam can stretch with a knit fabric.",
    formula: {
      says: "Sewing thread = seam length × 18 × (1 + wastage), for stitch 406",
      where: [
        ["seam length", "length of stitched line"],
        ["18", "cm of thread per cm of 406 seam at 7 stitches per cm"],
        ["wastage", "often 0.15"],
      ],
      example:
        "For a 100 cm bottom hem: 100 × 18 = 1,800 cm, 30% needles (540 cm) and 70% looper (1,260 cm). With 15% wastage: 1,800 × 1.15 = 2,070 cm.",
      source: 2,
    },
    question: {
      ask: "What does stitch 602 have that 406 does not?",
      answer:
        "A top cover thread on the upper face. Both have two needle threads and one looper thread.",
    },
  },
  sources: [
    {
      title: "JUKI MF-7500 Series Instruction Manual",
      url: "https://www.juki.co.jp/industrial_j/download_j/manual_j/mf7500/menu/mf_7500/pdf/instruction_eg.pdf",
      gives:
        "Stitch types, use, speed, stitch length, needle, feed ratio, foot pressure, guards, weight.",
    },
    coatsFaults,
    coatsThread,
    coatsStitches,
  ],
});
