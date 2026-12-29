// Sample and reference library of the buying office and sample room.
import { objectNotes } from "../object-notes.js";

const trimCard = {
  title: "Online Clothing Study: Trim cards and their application",
  url: "https://www.onlineclothingstudy.com/2017/01/trim-cards-and-its-application-in.html",
  gives:
    "What a trim card and its swatches hold and how production, store, quality and buyers use it.",
};
const fitProcess = {
  title: "Techpacker: End-to-end garment fitting and fit sign-off",
  url: "https://techpacker.com/blog/manufacturing/end-to-end-garment-fitting-and-fit-sign-off-process/",
  gives:
    "Fit stages, flat measurement against the spec, comment tag details and sample tracker.",
};
const fitSession = {
  title: "Wave PLM: Running a fit session",
  url: "https://blog.waveplm.com/?p=6640",
  gives:
    "Measuring flat against the spec, photographing problems and writing comments.",
};

objectNotes.define("sample-rack", {
  kind: "store",
  title: "Sample rack",
  names: [/^sample rack/i],
  what: "A rail or rack where garment samples hang by style and stage, such as proto, fit and pre-production, so the right one can be found for a fit or a buyer visit.",
  work: {
    who: "Sample room staff and merchandisers.",
    checks: [
      "Each sample has its tag.",
      "Samples are kept by style and stage, clean and off the floor.",
    ],
  },
  study: {
    course: "Apparel merchandising: sampling",
    principle:
      "A sample goes through stages, each approved against the specification before the next. Keeping them in order shows which version was approved.",
  },
  sources: [fitProcess],
});

objectNotes.define("sample-tag", {
  kind: "record",
  title: "Sample tag",
  names: [/^sample tag/i],
  what: "A label fixed to each sample that says what it is. It carries details such as season, sample type, base size, style number, colourway and fabric, and it is checked against the tech pack and entered in the sample tracker.",
  work: {
    who: "The sample maker writes it; the merchandiser checks it.",
    checks: [
      "Style, size and sample type agree with the tech pack.",
      "The tag stays on the garment until it is closed.",
    ],
  },
  study: {
    course: "Apparel merchandising: sampling",
    principle:
      "A sample without its identity cannot be approved: nobody can say which version of the pattern or fabric it shows.",
  },
  sources: [fitProcess],
});

objectNotes.define("trim-card-rack", {
  kind: "store",
  title: "Trim card rack",
  names: [/^trim card rack/i],
  what: "Storage for trim cards. A trim card is a stiff sheet holding the approved thread, buttons, zips, tapes, labels and fabric swatch of one style, with their item codes and places on the garment, checked and signed.",
  work: {
    who: "Merchandisers, store staff and quality inspectors.",
    checks: [
      "The card carries style name and order number.",
      "Issues and inspections are checked against the approved card.",
    ],
  },
  study: {
    course: "Apparel merchandising: trims and accessories",
    principle:
      "The card is the physical reference. It stops a wrong button or label going onto the line and lets buyer and factory agree the same thing.",
  },
  sources: [trimCard],
});

objectNotes.define("swatch-drawer", {
  kind: "store",
  title: "Swatch card index drawer",
  names: [/^swatch card index drawer/i],
  what: "A drawer of cards holding small pieces of approved fabric, trim or colour, filed by style or reference number so a past approval can be pulled out and compared.",
  work: {
    who: "A librarian or merchandiser.",
    checks: [
      "Each card has its reference number.",
      "Cards are put back in their place after use.",
    ],
  },
  study: {
    course: "Apparel merchandising: sourcing records",
    principle:
      "An attached swatch lets a new delivery be compared with what was approved.",
  },
  sources: [trimCard],
});

objectNotes.define("library-shelf", {
  kind: "store",
  title: "Library shelf unit",
  names: [/^library shelf unit/i],
  what: "Open shelving in the sample and reference library for folders, samples and cards, arranged by reference number so an item can be issued and returned.",
  work: {
    who: "A librarian.",
    checks: [
      "Items are shelved by reference.",
      "Each issue is recorded at the scanner.",
    ],
  },
  sources: [trimCard],
});

objectNotes.define("measurement-tablet", {
  kind: "instrument",
  words: { use: "Measure", learn: "Limits" },
  title: "Digital measurement tablet",
  names: [/^digital measurement tablet/i],
  what: "A tablet used in the technical and fit department to record each measurement of a fit sample beside the size chart. The sample is laid flat, each point of measure is taken with a tape and entered, and the differences from the spec are worked out.",
  work: {
    who: "A fit technician.",
    checks: [
      "The spec version matches the one the sample was cut to.",
      "Each point out of tolerance gets a comment with the measured value.",
    ],
  },
  study: {
    course: "Apparel technology: fit and quality",
    principle:
      "A point of measure is a defined place on the garment. Comparing the reading with the target and its tolerance shows whether the pattern or the sewing needs correction.",
    question: {
      ask: "Why measure against the master spec and not only the last round's notes?",
      answer:
        "So that drift away from the originally approved measurements is seen.",
    },
  },
  sources: [fitSession, fitProcess],
});

objectNotes.define("fit-sample-scanner", {
  kind: "instrument",
  words: { use: "Scan", learn: "Learn" },
  title: "Fit sample scanner",
  names: [/^fit sample scanner/i],
  what: "A station that photographs a fit sample for its comment sheet. Pictures from the front, back and side, and close views of each problem, show what written comments alone may miss.",
  work: {
    who: "A fit technician.",
    checks: [
      "Front, back and side are taken.",
      "Each problem place is photographed and linked to its comment.",
    ],
  },
  study: {
    course: "Apparel technology: fit and quality",
    principle:
      "A picture tied to a comment removes doubt about where a correction belongs.",
  },
  sources: [fitSession],
});

objectNotes.define("barcode-scanner", {
  kind: "instrument",
  words: { use: "Scan" },
  title: "Barcode scanner",
  names: [/^barcode scanner($|,)/i],
  what: "A hand or bench reader for barcode labels. It reads the reference of an item when it comes in or goes out, so the record is made without typing.",
  parts: [
    {
      name: "Light source",
      does: "A laser or LEDs light the bars, or a camera takes a picture.",
    },
    {
      name: "Light sensor",
      does: "Sees that dark bars reflect less light than the spaces.",
    },
    {
      name: "Decoder",
      does: "Turns the pattern of widths into characters and sends them on.",
    },
  ],
  flow: {
    in: "Barcode label",
    out: "Reference number in the record",
    steps: [
      { name: "Light", does: "Point at the label.", part: "Light source" },
      {
        name: "Sense",
        does: "The reflected light becomes an electrical signal.",
        part: "Light sensor",
      },
      {
        name: "Decode",
        does: "The reference is read and sent to the computer.",
        part: "Decoder",
      },
    ],
  },
  work: {
    who: "A librarian or storekeeper.",
    checks: [
      "Labels are clean and flat.",
      "The number on screen matches the label.",
    ],
  },
  study: {
    course: "Production planning: traceability",
    principle:
      "A barcode stores a reference as widths of bars and spaces. Laser readers sweep a beam and measure the reflected light; imaging readers photograph the code and decode it.",
  },
  sources: [
    {
      title: "Wikipedia: Barcode reader",
      url: "https://en.wikipedia.org/wiki/Barcode_reader",
      gives: "How laser, CCD and camera readers work.",
    },
  ],
});
