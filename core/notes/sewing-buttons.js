// Button and buttonhole machines.
import { objectNotes } from "../object-notes.js";

const spi = {
  title: "Textile Learner: Stitches per inch for woven and knit garments",
  url: "https://textilelearner.net/?p=1522",
  gives:
    "Usual stitch counts for a four-hole button and a lockstitch buttonhole.",
};

objectNotes.define("button-attaching-machine", {
  kind: "machine",
  words: { use: "Stitch" },
  title: "Button attaching machine",
  names: [/^button (attaching|sewing) machine/i],
  what: "A machine that sews a flat button through its holes in one short cycle, then stops and trims the thread. It uses a single-thread chainstitch with a looper and no bobbin. The button is held in a clamp that moves to carry the needle from hole to hole.",
  parts: [
    {
      name: "Button clamp",
      does: "Holds the button on the cloth and is lifted after the cycle.",
    },
    {
      name: "Needle bar and needle",
      does: "Take the thread down through the button holes and cloth.",
    },
    { name: "Looper", does: "Catches the needle thread below and chains it." },
    {
      name: "Feed plate",
      does: "Moves the work sideways and lengthwise between the holes.",
    },
    {
      name: "Thread tension posts and nipper",
      does: "Hold the right pull on the thread and grip its end.",
    },
    { name: "Moving knife", does: "Cuts the thread after the last stitch." },
    {
      name: "Stop motion and pedal",
      does: "Start the cycle and stop the head after the set stitches.",
    },
  ],
  flow: {
    in: "Garment part and button",
    out: "Button sewn and thread cut",
    steps: [
      {
        name: "Load",
        does: "The operator sets the button in the clamp over the mark.",
        part: "Button clamp",
      },
      {
        name: "Start",
        does: "The pedal releases the cycle.",
        part: "Stop motion and pedal",
      },
      {
        name: "Stitch",
        does: "The needle passes through one hole after another.",
        part: "Needle bar and needle",
      },
      {
        name: "Chain",
        does: "The looper locks each loop to the next under the cloth.",
        part: "Looper",
      },
      {
        name: "Shift",
        does: "The feed moves between the holes.",
        part: "Feed plate",
      },
      {
        name: "Trim",
        does: "The knife cuts the thread and the clamp lifts.",
        part: "Moving knife",
      },
    ],
  },
  work: {
    who: "A button operator, with a mechanic for timing and a checker who pulls and inspects buttons.",
    settings: [
      {
        name: "Speed (JUKI MB-1373)",
        value: "1,300 stitches per minute normal, 1,500 most",
        source: 0,
      },
      { name: "Stitches per button", value: "8, 16 or 32", source: 0 },
      { name: "Button size", value: "10 to 28 mm", source: 0 },
      {
        name: "Needle",
        value: "TQ×1 or TQ×7, standard #16 (#14 to #20)",
        source: 0,
      },
      {
        name: "Gap between looper and needle",
        value: "0.01 to 0.1 mm",
        source: 0,
      },
      {
        name: "Feed between holes, sideways",
        value: "2.5 to 6.5 mm",
        source: 0,
      },
    ],
    checks: [
      "Set the feed to the distance between the holes of the button in use.",
      "Oil the marked points once or twice a week, about 1 cc each.",
      "The needle enters the centre of every hole.",
    ],
    faults: [
      {
        sign: "Thread breaks",
        cause:
          "Needle off the hole centre or too thick for the hole, or the nipper grips the thread.",
        remedy:
          "Set the clamp holder, use a thinner needle, adjust the nipper bar block.",
        source: 0,
      },
      {
        sign: "Button not sewn tightly",
        cause:
          "Too little tension on post No. 2, or wrong pressure on the work.",
        remedy: "Tighten the tension nut and set the work pressing force.",
        source: 0,
      },
      {
        sign: "Thread not trimmed",
        cause:
          "Needle hits a hole edge, work pressed too hard, or thread released too early.",
        remedy:
          "Set the clamp holder and pressure, and make the release slightly later.",
        source: 0,
      },
    ],
    safety: [
      "Switch off and wait for the motor to stop before changing needle or adjusting.",
      "Fit the needle bar guard so fingers cannot reach the moving needle bar.",
      "The maker gives 84 dB(A) at the operator at 1,300 stitches per minute.",
    ],
  },
  study: {
    course: "Apparel manufacturing: trims and special sewing machines",
    principle:
      "A button machine is a cycle machine. A cam gear counts a fixed number of needle strokes while the work moves in a fixed pattern between the holes, then a knife trims and the head stops itself. The operator only loads and unloads, so quality depends on the setup: needle centred in the holes, feed matched to hole spacing, and tension on the neck stitches.",
    question: {
      ask: "A new button has its holes closer together. What must be changed before sewing?",
      answer:
        "The sideways feed (and lengthwise feed for four holes) must be set to the new hole distance, then turned by hand to see that the needle enters each hole.",
    },
  },
  sources: [
    {
      title: "JUKI MB-1373, 1377 Instruction Manual",
      url: "https://cdn.shopify.com/s/files/1/0732/1514/8334/files/SP-373_manual.pdf",
      gives:
        "Speed, stitch numbers, button size, needle, gaps, feed, oiling, troubles, noise.",
    },
    {
      title: "JUKI: MB-1370 Series",
      url: "https://juki.com/mb-1370-series",
      gives: "The machine sews with a single-thread chainstitch.",
    },
  ],
});

objectNotes.define("buttonhole-machine", {
  kind: "machine",
  words: { use: "Stitch" },
  title: "Buttonhole machine",
  names: [/^buttonhole machine/i],
  what: "A computer-controlled lockstitch machine that sews the outline of a buttonhole and then cuts the slit with a knife. Stepping motors swing the needle and move the cloth, so the shape is chosen from the panel. It is used on shirts, blouses, work wear and ladies' wear.",
  parts: [
    {
      name: "Operation panel",
      does: "Selects the shape, size, tension and counter.",
    },
    { name: "Presser", does: "Clamps the placket; a stepping motor lifts it." },
    {
      name: "Needle bar and needle",
      does: "Stitch and swing from side to side under motor control.",
    },
    {
      name: "Rotary hook and bobbin",
      does: "Form the lockstitch under the cloth.",
    },
    { name: "Feed drive", does: "Moves the clamped cloth along the hole." },
    {
      name: "Cloth cutting knife",
      does: "Drops to cut the slit inside the stitching.",
    },
    {
      name: "Thread trimmer",
      does: "Cuts needle and bobbin threads at the end.",
    },
    {
      name: "Eye protection cover",
      does: "Stops pieces of a broken needle flying to the face.",
    },
  ],
  flow: {
    in: "Marked placket or cuff",
    out: "Cut and bound buttonhole",
    steps: [
      {
        name: "Clamp",
        does: "The operator places the part and the presser comes down.",
        part: "Presser",
      },
      {
        name: "Stitch sides",
        does: "The needle zigzags while the cloth is fed along.",
        part: "Needle bar and needle",
      },
      {
        name: "Bar tack",
        does: "Wider stitches close each end of the hole.",
        part: "Feed drive",
      },
      {
        name: "Cut",
        does: "The knife opens the slit between the stitched sides.",
        part: "Cloth cutting knife",
      },
      {
        name: "Trim",
        does: "Threads are cut and the presser lifts.",
        part: "Thread trimmer",
      },
    ],
  },
  work: {
    who: "A buttonhole operator, with a mechanic for hook timing and knife setting.",
    settings: [
      {
        name: "Speed (JUKI LBH-1790S)",
        value: "3,600 stitches per minute standard, 4,200 most",
        source: 0,
      },
      { name: "Needle", value: "DP×5, #11J to #14J", source: 0 },
      { name: "Knife size", value: "6.4 to 31.8 mm", source: 0 },
      {
        name: "Buttonhole sewing length",
        value: "up to 41 mm standard",
        source: 0,
      },
      { name: "Presser lift", value: "14 mm", source: 0 },
      {
        name: "Bobbin thread tension, purl stitch",
        value: "0.05 to 0.15 N",
        source: 0,
      },
      {
        name: "Stitches in one lockstitch buttonhole",
        value: "about 85 to 90",
        source: 1,
      },
    ],
    checks: [
      "Oil tank has enough oil; clean dust from the hook area at the end of the day.",
      "Knife size matches the button ordered.",
      "Sew a test hole on the same layers and try the button through it.",
    ],
    faults: [
      {
        sign: "Needle thread breaks",
        cause:
          "Tension or take-up spring too strong, a burr on the hook, wrong needle fitting.",
        remedy:
          "Ease tension and spring, buff or replace the hook, fit the needle correctly.",
        source: 0,
      },
      {
        sign: "Stitches float",
        cause:
          "Bobbin thread tension too low or bobbin badly threaded or overfilled.",
        remedy: "Raise the bobbin tension, thread the case again, wind less.",
        source: 0,
      },
      {
        sign: "Skipped stitches",
        cause:
          "Bent or wrongly fitted needle, light cloth flapping, burr on hook point.",
        remedy:
          "Replace or refit the needle, delay hook timing for light cloth, buff the hook.",
        source: 0,
      },
      {
        sign: "Needle breaks",
        cause:
          "Bent needle, needle touching hook or trimmer, or off centre in the throat plate.",
        remedy:
          "Change the needle and have timing, trimmer and throat plate set.",
        source: 0,
      },
    ],
    safety: [
      "Switch off the power before fitting a needle or threading.",
      "Work only with the eye protection cover fitted.",
      "Two people move the machine, and keep fingers clear when tilting the head.",
    ],
  },
  study: {
    course: "Apparel manufacturing: trims and special sewing machines",
    principle:
      "The buttonhole is a narrow zigzag lockstitch on both sides of a slit with a bar tack at each end. The computer stores each shape as needle swing and feed steps, so changing a style needs no cams. The order of cutting and sewing and the knife size must suit the button, and dense stitching keeps the cut edges from fraying.",
    question: {
      ask: "Why must the knife size follow the button and not the hole that was last sewn?",
      answer:
        "The slit has to let that button pass without being loose. A new button size needs a new knife size and sewing length, checked on a test piece.",
    },
  },
  sources: [
    {
      title: "JUKI LBH-1790S Instruction Manual",
      url: "https://www.juki.co.jp/industrial_j/download_j/manual_j/lbh1790s/menu/pdf/instruction_eg.pdf",
      gives:
        "Speed, needle, knife size, sewing length, presser lift, tension, parts, troubles, safety.",
    },
    spi,
  ],
});
