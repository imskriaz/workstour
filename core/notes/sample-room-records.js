import { objectNotes } from "../object-notes.js";
import { dipForm, fitting, specSheet, viewing } from "./sample-room-tools.js";

const tracking = {
  title: "YGT, AKDEM Tekstil fabric swatch tracking system",
  url: "https://ygtyazilim.com/en/projects/akdem-swatch-tracking/",
  gives:
    "A working example of tracking swatches by pattern, location, recipient and return status.",
};
const versions = {
  title: "Browzwear, Basic Versioning",
  url: "https://help.browzwear.com/en/articles/13065839-basic-versioning",
  gives:
    "An example of tracking a style and its associated files across current and earlier versions.",
};
const grading = {
  title: "Techpacker, Pattern grading",
  url: "https://techpacker.com/blog/design/pattern-grading-in-the-fashion-garment-industry/",
  gives:
    "Grading from a fitted base pattern and using grade rules to change measurements between sizes.",
};
const sampling = {
  title: "Online Clothing Study, Sampling in garment manufacturing",
  url: "https://www.onlineclothingstudy.com/2018/08/what-is-sampling-in-garment.html",
  gives:
    "Buyer-specific sample stages, quantities, timing, approval and resubmission when requirements are missed.",
};

// The practice fields come from record-pages.js. The sources explain the work.
function record(id, title, what, checks, ...sources) {
  objectNotes.define(id, {
    kind: "record",
    words: {},
    title,
    names: [new RegExp(`^${title}$`, "i")],
    what,
    work: { checks },
    sources,
  });
}

record(
  "swatch-register",
  "Swatch register",
  "The librarian uses this register to find a piece of fabric by its swatch ID.",
  [
    "Match the ID, fabric, shade and lot on the entry to the swatch.",
    "Use the shelf reference to find it. If it is out, check the issue record.",
  ],
  tracking,
  {
    title: "Bang Textiles, How to read a swatch card",
    url: "https://btcpl.co.in/resources/sourcing-guides/how-to-read-a-swatch-card",
    gives:
      "A supplier example of linking a fabric design number to the cloth and its available shades.",
  },
);
record(
  "trim-library-register",
  "Trim library register",
  "This register tells sample staff which bin holds a particular trim.",
  [
    "Look up the trim ID. Check the type, finish and colour in that bin.",
    "Compare the trim with the approved trim card before issue. Two buttons can share a colour and differ in finish.",
  ],
  {
    title: "Online Clothing Study, Trim cards in garment production",
    url: "https://www.onlineclothingstudy.com/2017/01/trim-cards-and-its-application-in.html",
    gives:
      "Approved trim samples on a card and the store's comparison before issue.",
  },
);
record(
  "reference-issue-record",
  "Reference issue record",
  "This record tracks a borrowed reference from the library until it comes back.",
  [
    "Read the reference ID, style and receiving room together.",
    "Check the return entry before assuming the reference is back on the shelf. The due date only tells you when to expect it.",
  ],
  tracking,
);
record(
  "lab-dip-approval-record",
  "Lab-dip approval record",
  "The colour technician records which trial dyeing was accepted or sent back for another attempt.",
  [
    "Match the dip ID to the piece on the card and check the standard.",
    "Read the illuminant used for the comparison. It describes the light used to judge the colour.",
    "Check the decision and the next step before passing the result to the dye house.",
  ],
  dipForm,
  viewing,
);
record(
  "colour-difference-report",
  "Colour difference report, delta E",
  "Delta E gives the size of the colour difference between a lab dip and its standard. The practice report uses CIEDE2000.",
  [
    "Check both references and the formula before comparing the result with its limit.",
    "The practice reading of 1.4 exceeds the limit of 1.0 by 0.4. It falls outside tolerance.",
    "Check the pair by eye too. The number alone cannot tell you which piece looks redder.",
  ],
  {
    title: "ISO/CIE 11664-6:2022, CIEDE2000 colour difference",
    url: "https://cie.co.at/publications/colorimetry-part-6-ciede2000-colour-difference-formula-1",
    gives:
      "CIEDE2000 is a formula for expressing the magnitude of a colour difference.",
  },
  dipForm,
);
record(
  "colour-standard-log",
  "Colour standard log",
  "The log identifies the colour reference to use and the slot where it belongs.",
  [
    "Check the standard ID and revision before using it.",
    "Check the condition entry. Keep textile standards clean and away from strong light because dye can fade.",
  ],
  {
    title: "Macy’s Supplier Color Reference Manual, PDF page 25",
    url: "https://macysmg.com/color/pdf/Supplier%20Manual/Supplier%20Color%20Reference%20Manual.pdf#page=25",
    gives:
      "Care of textile references, including protection from soiling and prolonged light exposure.",
  },
);
record(
  "pattern-file",
  "Pattern file",
  "The pattern maker files the pieces for a style so the cutter can find the right size and revision.",
  [
    "Match each piece ID and name to the style and size.",
    "Read the cut quantity for each piece. Check its grainline before laying it on the cloth.",
  ],
  versions,
  {
    title: "Techpacker, Apparel pattern making",
    url: "https://techpacker.com/blog/fashion-design/apparel-pattern-making/",
    gives:
      "Pattern details including the grainline that guides placement on fabric.",
  },
);
record(
  "grading-record",
  "Grading record",
  "The grading record gives the change at a pattern point from one size to the next.",
  [
    "Find the piece, grade point and base size first.",
    "Read the column for the size step you need. A change at one point on a pattern piece applies to that point alone.",
  ],
  grading,
);
record(
  "pattern-revision-log",
  "Pattern revision log",
  "The pattern maker records which piece changed after fitting and why.",
  [
    "Trace the reason back to the fit comment for that style.",
    "Match the revision going to sample cutting to the one in the pattern file.",
  ],
  versions,
  fitting,
);
record(
  "sample-request",
  "Sample request",
  "The merchandiser uses this request to tell the sample room what to make and when it is due.",
  [
    "Check the style, sample stage and size before assigning the work.",
    "Read the quantity and due date for this request. Buyers can ask for different sets of samples.",
  ],
  sampling,
);
record(
  "sample-tracking-sheet",
  "Sample tracking sheet",
  "The supervisor records where each sample has reached and which room needs it next.",
  [
    "Match the sample ID, stage and revision to the tag.",
    "Read the last work step and the next stop together. A pressed fit sample may still be waiting for its fitting.",
  ],
  fitting,
);
record(
  "sample-dispatch-note",
  "Sample dispatch note",
  "This note links each sample sent from the room to its parcel and destination.",
  [
    "Match the tag to the sample ID and count the pieces in the parcel.",
    "Check the package reference and destination so the receiving office can trace the delivery.",
  ],
  {
    title: "Launchmetrics, Sample management",
    url: "https://www.launchmetrics.com/software/samples-management",
    gives:
      "An example of tracking tagged samples and creating delivery memos for dispatches.",
  },
);
record(
  "sample-approval-record",
  "Sample approval record",
  "This record gives the decision on a particular sample stage and revision.",
  [
    "Check which version was reviewed before using the decision.",
    "For a revision request, follow the next step back to the team making the correction.",
  ],
  sampling,
  fitting,
);
record(
  "spec-sheet",
  "Spec sheet",
  "The spec sheet gives the target measurement and allowed variation at each point on a garment.",
  [
    "Match the style, revision and size. Use the sketch to locate the point of measure.",
    "Read the unit and tolerance with the target. A half-chest figure measures across the garment.",
  ],
  specSheet,
  fitting,
);
record(
  "fit-comment-sheet",
  "Fit comment sheet",
  "The fit team records where a problem shows up and what to change on the next sample.",
  [
    "Identify the sample revision and the affected area.",
    "Link the observation to a correction. Update the spec when an agreed measurement changes.",
  ],
  fitting,
);
record(
  "measurement-chart",
  "Measurement chart",
  "The chart puts the sample's actual measurement beside the target so the fit team can see the difference.",
  [
    "Compare the same size and point in the same unit. Subtract the target from the actual measurement.",
    "On the practice sheet, 52.3 cm minus 52.0 cm gives +0.3 cm. That is within the spec sheet's ±0.5 cm allowance.",
  ],
  fitting,
  specSheet,
);
record(
  "fit-approval-record",
  "Fit approval record",
  "The fit decision tells the sample room whether to revise the garment or move on to the size set.",
  [
    "Read the sample ID, spec revision and size with the decision.",
    "Check which step was released. Approval of the base fit still leaves the graded sizes to check.",
  ],
  fitting,
  grading,
);
record(
  "size-set-record",
  "Size set record",
  "This record shows how samples in the graded sizes compare with the spec for each size.",
  [
    "Match each size to its sample ID and spec revision.",
    "Check the change between sizes at each point of measure and read the decision for each sample.",
  ],
  grading,
  {
    title: "Techpacker, Types of garment samples, Size set sample",
    url: "https://techpacker.com/blog/manufacturing-sourcing/12-types-of-garment-samples-you-should-know-about-for-apparel-production/",
    gives: "Grading and making samples in different sizes after fit approval.",
  },
  {
    title: "Techpacker Help, Size set breakdown",
    url: "https://helpcenter.techpacker.com/hc/en-us/articles/14212689850899-How-size-set-breakdown-template-works",
    gives:
      "Comparison of changes between sizes at required measurement points.",
  },
);
