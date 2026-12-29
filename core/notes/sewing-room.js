// Sewing heads of the sample room, the lines and the teaching room.
import { objectNotes } from "../object-notes.js";
import "./sewing-knit-seams.js";
import "./sewing-buttons.js";
import "./pressing-iron.js";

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
const spi = {
  title: "Textile Learner: Stitches per inch for woven and knit garments",
  url: "https://textilelearner.net/?p=1522",
  gives: "Usual stitches per inch by garment.",
};
const hse = {
  title: "HSE (UK): Sewing machines",
  url: "https://www.hse.gov.uk/textiles/machinery/sewing-machines.htm",
  gives:
    "Needle guards, weekly inspection, power off for adjustment and needle change, feet off the treadle, seating.",
};

objectNotes.define("lockstitch-machine", {
  kind: "machine",
  words: { use: "Stitch" },
  title: "Single-needle lockstitch machine",
  names: [/^single-needle lockstitch (machine|sewing head)/i],
  what: "A flat-bed sewing machine with one needle and one bobbin. It joins layers of cloth with a lockstitch, ISO stitch type 301. The stitch looks the same on both faces, is firm and stretches little. It is the basic machine for collars, cuffs, plackets and topstitching.",
  parts: [
    {
      name: "Thread tension and take-up spring",
      does: "Discs under a nut hold back the needle thread. A small spring takes up slack as the needle comes down.",
    },
    {
      name: "Thread take-up lever",
      does: "Gives thread while the loop goes round the bobbin, then pulls it back to set the stitch.",
    },
    {
      name: "Needle bar and needle",
      does: "Carries the needle down through the cloth. On the way up the needle leaves a small loop of thread.",
    },
    {
      name: "Rotary hook",
      does: "Its point catches the needle loop and takes it around the bobbin case.",
    },
    {
      name: "Bobbin and bobbin case",
      does: "Hold the lower thread. A screwed spring on the case sets the lower thread tension.",
    },
    {
      name: "Feed dog and throat plate",
      does: "Toothed bars rise through slots in the plate and move the cloth on by one stitch.",
    },
    {
      name: "Presser foot",
      does: "Holds the cloth down on the feed dog. It is lifted by hand or by the knee lever.",
    },
    {
      name: "Handwheel, belt and motor",
      does: "Turn the main shafts that drive the needle bar, the hook and the feed together.",
    },
    {
      name: "Oil pan and hook lubrication",
      does: "Holds the oil that the running hook and moving parts need. A window shows the oil splashing.",
    },
  ],
  flow: {
    in: "Cut panels and two threads",
    out: "Panels joined by a seam",
    steps: [
      {
        name: "Clamp",
        does: "The operator places the plies and lowers the presser foot on them.",
        part: "Presser foot",
      },
      {
        name: "Pierce",
        does: "The needle takes the upper thread through all the plies.",
        part: "Needle bar and needle",
      },
      {
        name: "Catch the loop",
        does: "As the needle starts to rise, the hook point enters the thread loop.",
        part: "Rotary hook",
      },
      {
        name: "Wrap",
        does: "The hook carries the loop round the bobbin case, so the upper thread passes round the lower one.",
        part: "Bobbin and bobbin case",
      },
      {
        name: "Set the stitch",
        does: "The take-up lever pulls the slack back and locks the two threads inside the cloth.",
        part: "Thread take-up lever",
      },
      {
        name: "Feed",
        does: "The feed dog moves the cloth one stitch length and drops below the plate.",
        part: "Feed dog and throat plate",
      },
    ],
  },
  work: {
    who: "A sewing machine operator. A mechanic sets timing and feed, and a supervisor or quality checker checks seams.",
    settings: [
      {
        name: "Top speed (JUKI DDL-8700)",
        value: "5,500 stitches per minute",
        source: 0,
      },
      { name: "Stitch length", value: "up to 5 mm", source: 0 },
      { name: "Needle", value: "DB×1, sizes #9 to #18", source: 0 },
      {
        name: "Presser foot lift by knee lever",
        value: "10 mm standard, 13 mm most",
        source: 0,
      },
      {
        name: "Gap between hook point and needle",
        value: "0.04 to 0.1 mm",
        source: 0,
      },
      {
        name: "Feed dog height above plate",
        value: "0.75 to 0.85 mm",
        source: 0,
      },
      {
        name: "Stitch density, dress shirt",
        value: "14 to 20 stitches per inch",
        source: 2,
      },
      {
        name: "Stitch density, trousers",
        value: "10 to 12 stitches per inch",
        source: 2,
      },
    ],
    checks: [
      "Oil in the pan is between the LOW and HIGH marks, and splashes in the oil window.",
      "Needle is straight, sharp, the right size and fully seated.",
      "Sew a scrap of the same cloth and check that the threads lock inside it.",
      "Needle guard is fitted and in good order.",
    ],
    faults: [
      {
        sign: "Skipped stitches",
        cause:
          "Hook misses the loop: timing or gap wrong, or the needle is bent or badly fitted.",
        remedy:
          "Fit a new needle correctly, then have the timing and hook gap checked.",
        source: 1,
      },
      {
        sign: "Needle thread breaks",
        cause:
          "Wrong threading, too much tension, a rough edge in the thread path, or a hot needle.",
        remedy:
          "Rethread, ease the tension, polish or replace the rough part, change the needle.",
        source: 1,
      },
      {
        sign: "Lower thread breaks",
        cause:
          "Bobbin wound badly, case tension too tight, or a sharp edge on the case.",
        remedy:
          "Set the bobbin winder, adjust the case tension, polish the edge.",
        source: 1,
      },
      {
        sign: "Seam puckers",
        cause:
          "Thread tensions too high or unbalanced, or uneven feed from a worn feed dog.",
        remedy:
          "Lower and balance the tensions, replace the worn feed dog, sew slower.",
        source: 1,
      },
    ],
    safety: [
      "Keep the needle guard on and set it for the operator's finger size.",
      "Switch the power off and wait for the motor to stop before adjusting or threading.",
      "Take the feet off the treadle when threading or changing a needle.",
      "Keep fingers away from the running hook and keep the belt cover fitted.",
      "The maker gives 83.5 dB(A) at the operator at 5,000 stitches per minute.",
    ],
  },
  study: {
    course: "Apparel manufacturing: sewing technology",
    principle:
      "A lockstitch uses two threads. The needle carries one through the cloth and a hook passes its loop around the bobbin that holds the other. The take-up lever then draws the crossing point up into the cloth. When the two tensions are balanced it sits in the middle of the plies, so neither face shows loops. The feed dog sets the stitch length. The same lockstitch cannot run back like a chain, but the small bobbin must be changed often.",
    formula: {
      says: "Sewing thread = seam length × 2.5 × (1 + wastage)",
      where: [
        ["seam length", "length of stitched line"],
        ["2.5", "cm of thread per cm of 301 seam at 7 stitches per cm"],
        ["wastage", "share lost in starting, breaks and repairs, often 0.15"],
      ],
      example:
        "For a 60 cm seam at 7 stitches per cm (18 per inch): 60 × 2.5 = 150 cm, half from the needle cone and half from the bobbin, 75 cm each. With 15% wastage: 150 × 1.15 = 172.5 cm.",
      source: 3,
    },
    question: {
      ask: "The bobbin thread shows in loops on top of the seam. Which way are the tensions out?",
      answer:
        "The needle thread is pulling harder than the lower one, so the crossing point is drawn to the top. Ease the needle tension nut (anticlockwise) or tighten the bobbin case screw a little, and sew a test piece.",
    },
  },
  sources: [
    {
      title: "JUKI DDL-8700 Instruction Manual",
      url: "https://juki.com/pub/media/wysiwyg/products/DDL-8700_manual.pdf",
      gives:
        "Speed, stitch length, needle, presser lift, oil, tension, hook gap, feed dog height, belt cover warning, noise.",
    },
    coatsFaults,
    spi,
    coatsThread,
    hse,
    {
      title: "Wikipedia: Lockstitch",
      url: "https://en.wikipedia.org/wiki/Lockstitch",
      gives:
        "Order of stitch formation: needle, hook, wrap round bobbin, take-up, feed.",
    },
    coatsStitches,
  ],
});
