import { DOCUMENT_SIZE } from "./work-record-kinds.js";
import { RECORD_PAGES } from "./record-pages.js";

// Installed envelopes in metres. The local research has no measured size
// for these specific objects, so the shared registry supplies its design basis.
const {
  "bound-book": A4_BOOK,
  binder: BINDER,
  clipboard: CLIPBOARD,
  pad: PAD,
  "wall-board": BOARD,
} = DOCUMENT_SIZE;

export function defineSampleObjectKinds(define) {
  const record = (id, name, form, size, use, mounts) =>
    define(id, {
      name,
      form,
      size,
      use,
      registeredAs: [name],
      category: "record",
      page: RECORD_PAGES[id],
      ...mounts,
    });
  record(
    "swatch-register",
    "Swatch register",
    "bound-book",
    A4_BOOK,
    "The librarian logs fabric, shade and shelf at receipt. Sample staff use the ID to pull the approved swatch.",
  );
  record(
    "trim-library-register",
    "Trim library register",
    "binder",
    BINDER,
    "The librarian files trim type, finish and bin on receipt. Sourcing and sample staff use the index to request approved trims.",
  );
  record(
    "reference-issue-record",
    "Reference issue record",
    "pad",
    PAD,
    "The librarian logs the reference ID, destination and due date at issue. The library closes the entry when the reference returns.",
  );
  record(
    "lab-dip-approval-record",
    "Lab-dip approval record",
    "clipboard",
    CLIPBOARD,
    "After comparing the dip, the colour technician logs the light and decision. Sourcing gets the approval or the dye house gets a revision.",
  );
  record(
    "colour-difference-report",
    "Colour difference report, delta E",
    "pad",
    PAD,
    "After measurement, the colour technician records the dip, standard and ΔE. The approval record uses the result with the visual check.",
  );
  record(
    "colour-standard-log",
    "Colour standard log",
    "bound-book",
    A4_BOOK,
    "On receipt or replacement, the colour technician logs the standard ID, version and slot. The next comparison uses that reference.",
  );
  record(
    "pattern-file",
    "Pattern file",
    "binder",
    BINDER,
    "The pattern maker files piece IDs and the current revision after drafting. Sample cutting takes the approved pattern from this file.",
  );
  record(
    "grading-record",
    "Grading record",
    "clipboard",
    CLIPBOARD,
    "The pattern maker logs grade increments after the base fit. The graded pattern and size-set review both use those increments.",
  );
  record(
    "pattern-revision-log",
    "Pattern revision log",
    "bound-book",
    A4_BOOK,
    "The pattern maker records the changed piece and reason after fit feedback. Sample cutting gets the new revision.",
  );
  record(
    "sample-request",
    "Sample request",
    "clipboard",
    CLIPBOARD,
    "Merchandising logs style, stage, size and due date before sewing. The sample supervisor uses the request to assign work.",
  );
  record(
    "sample-tracking-sheet",
    "Sample tracking sheet",
    "clipboard",
    CLIPBOARD,
    "The supervisor logs the sample ID and stage as work moves through the room. The next station uses the entry to find the sample.",
  );
  record(
    "sample-dispatch-note",
    "Sample dispatch note",
    "pad",
    PAD,
    "At packing, the supervisor lists the sample and package IDs. The note follows the tagged sample to the ground office.",
  );
  record(
    "sample-approval-record",
    "Sample approval record",
    "binder",
    BINDER,
    "After review, the supervisor records the decision and revision. A release goes to merchandising, and corrections go to pattern staff.",
  );
  record(
    "sample-tag",
    "Sample tag",
    "stock-box",
    [0.38, 0.09, 0.22],
    "After pressing, the helper writes the style, stage, size and revision on a tag. It stays with the garment at fitting or dispatch.",
    { style: "tags" },
  );
  record(
    "spec-sheet",
    "Spec sheet",
    "binder",
    BINDER,
    "Before fitting, the technical designer issues points of measure, targets and tolerances. The sample room and fit technician use it.",
  );
  record(
    "fit-comment-sheet",
    "Fit comment sheet",
    "clipboard",
    CLIPBOARD,
    "At fitting, the technical designer notes the sample revision, issue and correction. Pattern makers use the sheet for the next revision.",
  );
  record(
    "measurement-chart",
    "Measurement chart",
    "clipboard",
    CLIPBOARD,
    "During fitting, the technician enters actual measurements against the spec. The technical designer uses the differences to review fit.",
  );
  record(
    "fit-approval-record",
    "Fit approval record",
    "pad",
    PAD,
    "After fitting, the technical manager records the revision and decision. The sample room gets a rework request or a size-set release.",
  );
  record(
    "size-set-record",
    "Size set record",
    "bound-book",
    A4_BOOK,
    "Before release, the technician records the check for each graded size. Merchandising receives the result with the set.",
  );

  const equipment = (id, name, form, size, use, appearance) =>
    define(id, { name, form, size, use, registeredAs: [name], ...appearance });
  equipment(
    "lab-dip-card",
    "Lab-dip card",
    "stock-box",
    [0.42, 0.15, 0.3],
    "At receipt, the colour technician files trial cloth and dye-house IDs on cards. Chosen dips go to the light box and the approval record.",
  );
  equipment(
    "colour-reference-tile",
    "Standard colour reference tile",
    "tile-set",
    [0.36, 0.045, 0.3],
    "Before comparison, the colour technician takes a clean tile by its standard ID. It goes to the measurement bench and back to its slot.",
  );
  equipment(
    "pattern-ruler-set",
    "Pattern ruler set",
    "ruler-set",
    [0.58, 0.018, 0.28],
    "At drafting, pattern makers use straight and curved rulers with the block and spec. The marked pieces go to grading and sample cutting.",
  );
  equipment(
    "fit-mannequin",
    "Fit mannequin, size set",
    "dress-form",
    [0.54, 1.66, 0.46],
    "At fitting, the technician puts the trial garment on the form matching its size. Fit observations go to the technical designer.",
    { mount: "floor" },
  );
  equipment(
    "measuring-tape",
    "Measuring tape",
    "tape-tray",
    [0.37, 0.043, 0.18],
    "At fitting, the technician measures the garment along the spec's points of measure. The readings go into the measurement chart.",
  );
  equipment(
    "size-chart-display",
    "Size chart display",
    "wall-board",
    BOARD,
    "Before fitting, technical staff read the current size range and measurement targets. Fit technicians compare their readings to the spec.",
    { mount: "wall" },
  );
  equipment(
    "fit-comment-board",
    "Fit comment board",
    "wall-board",
    BOARD,
    "After review, technical staff post the fit issue and correction by revision. The pattern and sample rooms use the update for rework.",
    { mount: "wall", style: "fit-comments" },
  );
}
