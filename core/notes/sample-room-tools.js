import { objectNotes } from "../object-notes.js";

export const dipForm = {
  title: "Macy’s Supplier Color Reference Manual, PDF pages 26, 37 and 38",
  url: "https://macysmg.com/color/pdf/Supplier%20Manual/Supplier%20Color%20Reference%20Manual.pdf#page=26",
  gives:
    "Lab dip form, mill and standard references, letters for individual trials, visual and instrumental checks and decisions.",
};
export const viewing = {
  title: "Macy’s Supplier Color Reference Manual, PDF pages 15, 18 and 19",
  url: "https://macysmg.com/color/pdf/Supplier%20Manual/Supplier%20Color%20Reference%20Manual.pdf#page=15",
  gives:
    "Metamerism, lighting, a clear viewing area, sample alignment and adaptation after changing lamps.",
};
export const fitting = {
  title: "Techpacker, Garment fitting and fit sign-off",
  url: "https://techpacker.com/blog/manufacturing/end-to-end-garment-fitting-and-fit-sign-off-process/",
  gives:
    "Tag and tracker, flat measurements with a tape, fit trials by size, movement and comfort checks on a person, comments and revised specifications.",
};
export const specSheet = {
  title: "Techpacker, What is a garment spec sheet?",
  url: "https://techpacker.com/blog/design/what-is-a-garment-spec-sheet/",
  gives:
    "Sketches, points of measure, size targets and tolerances. Worked half-chest example for sizes S and M in inches.",
};

objectNotes.define("lab-dip-card", {
  kind: "record",
  words: {},
  title: "Lab-dip card",
  names: [/^lab-dip card$/i],
  what: "A lab-dip card holds trial pieces of dyed cloth for comparison with a colour standard. Each trial needs its own mark so the mill can identify the one chosen.",
  work: {
    checks: [
      "Match the mill reference and the colour standard to the request.",
      "Check which letter belongs to each piece before recording a decision.",
      "Read the colour measurements alongside the visual assessment.",
    ],
  },
  sources: [dipForm],
});

objectNotes.define("shielded-bench", {
  kind: "workplace",
  words: { use: "Match", setup: "Backdrop" },
  title: "Shielded bench with grey walls",
  names: [/^shielded bench, grey walls$/i],
  what: "The grey sides of this bench reduce the effect of nearby colours when a technician compares a lab dip with a standard.",
  work: {
    settings: [
      {
        name: "Examples of neutral surrounds",
        value: "Munsell N5 or N7",
        source: 0,
      },
    ],
    checks: [
      "Clear away other samples and keep stray light off the pair.",
      "Place the edges together. Run the weave or knit in the same direction on both pieces.",
      "Compare under the specified lamps. Give your eyes time to adjust each time the light changes.",
    ],
  },
  study: {
    course: "Visual colour matching",
    principle:
      "Two fabrics can look alike under one lamp and different under another. This is called metamerism.",
    question: {
      ask: "Why agree on the grey as well as the lamp?",
      answer:
        "Neutral greys can reflect different amounts of light. A change in background can change how light or dark the same swatch looks.",
    },
  },
  sources: [
    {
      title: "Datacolor, Choosing a light booth background",
      url: "https://www.datacolor.com/business-solutions/blog/munsell-in-light-booth-background/",
      gives:
        "Munsell N5 and N7 are neutral greys with different reflectance. Background colour affects visual comparisons.",
    },
    viewing,
  ],
});

objectNotes.define("colour-reference-tile", {
  kind: "workplace",
  words: { use: "Care" },
  title: "Standard colour reference tile",
  names: [/^standard colour reference tile$/i],
  what: "A colour reference tile provides a surface of known colour for a measurement check. Dirt or a scratch can change the reading.",
  work: {
    checks: [
      "Check the tile ID. For white calibration, use the tile assigned to the instrument.",
      "Hold the edges of the holder. Keep fingers off the measuring face.",
      "Use a soft lint-free cloth. Never immerse the tile. Replace a damaged tile.",
      "Return the tile to its case away from sunlight.",
    ],
  },
  study: {
    course: "Colour measurement",
    principle:
      "Datacolor stores the readings for a particular white calibration tile in its instrument. A different white tile can look similar and still give the wrong reference.",
  },
  sources: [
    {
      title: "Datacolor, How to store, use and clean calibration tiles",
      url: "https://www.datacolor.com/blog/how-to-store-use-clean-spectrophotometer-calibration-tiles/",
      gives:
        "Instrument-specific white tile, protective case, handling by the holder, lint-free cleaning, no immersion and replacement after damage.",
    },
  ],
});

objectNotes.define("pattern-ruler-set", {
  kind: "workplace",
  words: { use: "Draw" },
  title: "Pattern ruler set",
  names: [/^pattern ruler set$/i],
  what: "A pattern maker uses straight and curved rulers to draw garment pieces and mark seam allowances.",
  work: {
    checks: [
      "Use a straight scale for repeated marks such as buttonhole positions.",
      "Choose the curve that joins the marked points smoothly at the armhole or neckline.",
    ],
  },
  study: {
    course: "Pattern drafting",
    principle:
      "After a fitting, a pattern maker can mark the corrected points first. A curved edge joins them into a continuous line for the next cut.",
  },
  sources: [
    {
      title: "Prym, Curved rule",
      url: "https://www.prym.com/en/curved-rule",
      gives:
        "Curves for necklines and armholes and a straight grid for seams and buttonholes.",
    },
    {
      title: "Prym, Dressmaker’s ruler",
      url: "https://www.prym.com/en/dressmaker-s-ruler",
      gives: "Seam allowances and joining marked points after a fitting.",
    },
  ],
});

objectNotes.define("fit-mannequin", {
  kind: "workplace",
  words: { use: "Fit" },
  title: "Fit mannequin, size set",
  names: [/^fit mannequin, size set$/i],
  what: "A fit mannequin is a body form for checking how a sample garment sits in a particular size.",
  work: {
    checks: [
      "Match the form to the size on the tag. Fit a jacket over the layer meant to go under it.",
      "Check how the garment hangs. Compare seams, darts and style lines with the design.",
      "Record each problem and the change proposed for the next sample.",
    ],
  },
  study: {
    course: "Garment fitting",
    principle:
      "A flat measurement can agree with the spec even if a dart is missing or the pattern shape is wrong. A trial on a form helps reveal these differences.",
    question: {
      ask: "How would you check comfort when the wearer sits?",
      answer:
        "Ask a fit model to sit and describe any tightness. A fixed form cannot tell you how the garment feels.",
    },
  },
  sources: [fitting],
});

objectNotes.define("measuring-tape", {
  kind: "instrument",
  words: { setup: "Measure", learn: "Limits" },
  title: "Measuring tape",
  names: [/^measuring tape$/i],
  what: "The fit technician uses a tape to measure a garment at the points shown on its spec sheet.",
  work: {
    checks: [
      "Lay the sample flat. Find the size and the measurement points on the spec.",
      "Read the tape at each point and enter the actual measurement beside the target in the same unit.",
      "Compare the difference with the tolerance for that point.",
    ],
  },
  study: {
    course: "Garment measurement",
    principle:
      "Tolerance is the allowed variation from a target. The spec for the style gives the limits to use. This example uses the half chest, measured across the garment.",
    question: {
      ask: "The half chest is 18 inches for S and 19.5 inches for M. With half an inch allowed either way, can the sizes overlap?",
      answer:
        "No. The largest S is 18 + 0.5 = 18.5 inches. The smallest M is 19.5 − 0.5 = 19 inches. Half an inch separates them.",
    },
  },
  sources: [fitting, specSheet],
});

objectNotes.define("size-chart-display", {
  kind: "record",
  words: {},
  title: "Size chart display",
  names: [/^size chart display$/i],
  what: "The display shows the target garment measurements for each size of the style.",
  work: {
    checks: [
      "Find the sample size and read the target for the point being measured.",
      "Check the value against the latest spec sheet after a fit change.",
    ],
  },
  sources: [specSheet, fitting],
});

objectNotes.define("fit-comment-board", {
  kind: "record",
  words: {},
  title: "Fit comment board",
  names: [/^fit comment board$/i],
  what: "This board shows the fit corrections the pattern and sample rooms need for the next version.",
  work: {
    checks: [
      "Match the comments to the sample revision under review.",
      "Read the problem and proposed correction together. Check that any new measurement also appears on the spec sheet.",
    ],
  },
  sources: [fitting],
});
