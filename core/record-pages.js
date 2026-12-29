// What a visitor reads on each floor record. Every line is made-up practice
// content: it is never a real record of a person, a movement or an event.
import { BUYING_PAGES } from "./buying-records.js";

export const PRACTICE_MARK = "PRACTICE SAMPLE · not a real record";

const page = (heading, ...lines) =>
  Object.freeze({ heading, lines: Object.freeze(lines) });

export const RECORD_PAGES = Object.freeze({
  ...BUYING_PAGES,
  "entry-exit-log": page(
    "Date · Name · ID checked · Time in · Person visited · Time out",
    "Day 1 · Practice visitor A · yes · 09:00 · Practice host · 09:40",
    "Day 1 · Practice visitor B · yes · 10:15 · Practice host · ____",
    "____ · ______________ · ___ · ____ · ____________ · ____",
  ),
  "material-gate-pass": page(
    "PRACTICE-001 · Out on day 1, 11:30",
    "Item: sample cartons · Quantity: 2 · Unit: pieces · Purpose: repair",
    "Department: practice store · Carrier: ________ · Vehicle: ______",
    "Returnable: yes / no",
    "Authorised by: ________   Receiver: ________",
    "The guard checks the goods against the pass number.",
  ),
  "exit-aisle-check-sheet": page(
    "Exit · Unlocked · Clear · Opens from inside · Marked",
    "Practice exit A · ___ · ___ · ___ · ___",
    "Practice exit B · ___ · ___ · ___ · ___",
  ),
  "incident-note": page(
    "Blank practice note",
    "Date: ________   Time: ________",
    "What happened: ________________",
    "Who was told: ________________",
  ),
  "swatch-register": page(
    "Swatch ID · Fabric · Shade · Lot · Shelf",
    "SW-01 · Cotton jersey · Green · Trial lot A · A2",
  ),
  "trim-library-register": page(
    "Trim ID · Type · Finish · Colour · Bin",
    "TR-01 · Button · Matte · Green · B3",
  ),
  "reference-issue-record": page(
    "Reference ID · Style · Issued to · Due back · Returned",
    "SW-01 · Practice style A · Pattern room · Day 3 · Pending",
  ),
  "lab-dip-approval-record": page(
    "Dip ID · Standard · Illuminant · Decision · Next step",
    "LD-01B · Green A · D65 and TL84 · Revise · Resubmit",
  ),
  "colour-difference-report": page(
    "Dip ID · Standard · Illuminant / observer · Formula · ΔE · Limit",
    "LD-01B · Green A · D65 / 10° · CIEDE2000 · 1.4 · 1.0",
  ),
  "colour-standard-log": page(
    "Standard ID · Type · Revision · Condition · Storage slot",
    "CS-01 · Green reference · 01 · Clean · Slot 04",
  ),
  "pattern-file": page(
    "Style · Piece ID · Piece name · Cut qty · Size · Revision",
    "Practice A · P-01 · Front body · 1 on fold · M · 02",
  ),
  "grading-record": page(
    "Piece · Grade point · Base size · S to M (mm) · M to L (mm)",
    "Front body · Side seam at chest · M · +10 · +10",
  ),
  "pattern-revision-log": page(
    "Style · Revision · Piece · Reason · Next destination",
    "Practice A · 02 · Sleeve · Shorten cuff by 5 mm · Sample cutting",
  ),
  "sample-request": page(
    "Request ID · Style · Stage · Size · Qty · Due",
    "SR-01 · Practice A · Fit · M · 1 · Day 4",
  ),
  "sample-tracking-sheet": page(
    "Sample ID · Stage · Revision · Work step · Next stop",
    "SA-01 · Fit · 02 · Pressed · Technical and fit",
  ),
  "sample-dispatch-note": page(
    "Dispatch ID · Sample ID · Qty · Package ref · Destination",
    "SD-01 · SA-01 · 1 · PK-01 · Ground office",
  ),
  "sample-approval-record": page(
    "Sample ID · Stage · Revision reviewed · Outcome · Next step",
    "SA-01 · Fit · 02 · Revise · Return to pattern room",
  ),
  "sample-tag": page(
    "Sample ID · Style · Stage · Size · Colour · Revision",
    "SA-01 · Practice A · Fit · M · Green · 02",
  ),
  "spec-sheet": page(
    "Style · Revision · Size · Point of measure · Target (cm) · Tolerance (cm)",
    "Practice A · 02 · M · Half chest · 52.0 · ±0.5",
  ),
  "fit-comment-sheet": page(
    "Style · Sample rev · Fit area · Observation · Correction",
    "Practice A · 02 · Sleeve · Cuff hangs low · Shorten 5 mm",
  ),
  "measurement-chart": page(
    "Size · Point of measure · Target (cm) · Actual (cm) · Deviation (cm)",
    "M · Half chest · 52.0 · 52.3 · +0.3",
  ),
  "fit-approval-record": page(
    "Sample ID · Spec rev · Size · Fit decision · Next step",
    "SA-02 · 03 · M · Approved · Make size set",
  ),
  "size-set-record": page(
    "Size · Sample ID · Spec rev · Grade check · Disposition",
    "S · SA-03S · 03 · Within tolerance · Release to merchandising",
  ),
  "visitor-sign-in-book": page(
    "Date · Visitor name · Purpose · Badge no. · Arrival · Departure",
    "Day 1 · Visitor A · Visit · V-01 · 09:00 · ____",
  ),
  "induction-attendance-record": page(
    "Day · Session · Group ID · Expected · Present · Follow-up",
    "Day 1 · IN-01 · Group A · 12 · 11 · Brief one later",
  ),
  "visit-briefing-record": page(
    "Session · Route · Hazards covered · PPE · Next step",
    "IN-01 · Lab route · Moving equipment · Vest · Meet guide",
  ),
  "question-log": page(
    "Session · Question ref · Topic · Referred to · Reply due",
    "IN-01 · Q-02 · Sampling bias · Statistics tutor · Day 2",
  ),
  "ppe-issue-register": page(
    "Session · Group ID · Kit · Issued · Returned · Condition",
    "IN-01 · Group A · Vests · 11 · 11 · Serviceable",
  ),
  "loan-register": page(
    "Accession · Borrower ref · Issued · Due · Returned",
    "B-014 · Learner 07 · Day 1 · Day 7 · Day 5",
  ),
  "sample-library-register": page(
    "Sample ref · Fibre · Construction · Lot · Drawer · Use",
    "TX-04 · Cotton · Plain weave · Lot A · D3 · Weave class",
  ),
  "rest-room-use-log": page(
    "Day · Session · Open · Close · Headcount · Follow-up",
    "Day 1 · Break A · 12:40 · 13:10 · 18 · Check water supply",
  ),
  "teaching-timetable": page(
    "Day · Time · Group · Session · Room",
    "Day 1 · 10:00 · Group A · Fibre identification · Microscopy lab",
    "Day 1 · 14:00 · Group A · Control charts · Statistics room",
  ),
  "marks-register": page(
    "Learner ref · Practical · Maximum · Mark · Review",
    "Learner 07 · Fibre identification · 20 · 16 · Checked",
  ),
  "fibre-identification-sheet": page(
    "Sample ID · Method · Observation · Fibre · Checked",
    "F-01 · Microscope · Scales seen · Wool · Yes",
  ),
  "fibre-moisture-record": page(
    "Sample ID · Wet mass g · Dry mass g · Regain %",
    "F-02 · 5.42 · 5.00 · 8.4",
  ),
  "lab-attendance": page(
    "Day · Lab · Group ID · Expected · Present",
    "Day 1 · Fibre lab · Group A · 12 · 12",
  ),
  "equipment-booking-log": page(
    "Day · Instrument · Group ID · From · To · Condition",
    "Day 1 · Balance 2 · Group A · 10:00 · 10:30 · Clean",
  ),
  "physics-practical-sheet": page(
    "Sample ID · Test · Reading 1 · Reading 2 · Mean",
    "Y-01 · Twist per metre · 812 · 808 · 810",
  ),
  "colour-practical-record": page(
    "Sample ID · Light source · Compared with · Judgement",
    "C-03 · D65 · Tile 7 · Slightly redder",
  ),
  "fabric-weight-record": page(
    "Sample ID · Area cm² · Mass g · g/m²",
    "W-02 · 100 · 1.62 · 162",
  ),
  "yarn-test-sheet": page(
    "Yarn ID · Count · Breaking force · Elongation %",
    "Y-04 · 30 Ne · 310 cN · 5.1",
  ),
  "fabric-test-sheet": page(
    "Fabric ID · Test · Rubs · Rating · Remark",
    "K-05 · Pilling · 2000 · 3 to 4 · Slight fuzz",
  ),
  "student-data-file": page(
    "Data set · Source practical · Readings · Used in",
    "DS-1 · Yarn count · 30 · Control chart",
  ),
  "control-chart-record": page(
    "Subgroup · Mean · Range · Limit check · Action",
    "S-04 · 30.2 · 0.6 · Inside limits · None",
  ),
  "sampling-plan-record": page(
    "Lot · Lot size · Sample size · Defects · Decision",
    "L-2 · 500 · 50 · 2 · Accept in this exercise",
  ),
  "design-project-file": page(
    "Project ref · Brief · Stage · Next review",
    "P-07 · Practice weave · Drafting · Day 4",
  ),
  "weave-draft-file": page(
    "Draft ref · Weave · Ends · Picks · Revision",
    "WD-02 · 2/2 twill · 4 · 4 · A",
  ),
  "cad-file-log": page(
    "File ref · Workstation · Version · Saved",
    "CAD-11 · Seat 04 · v2 · Day 3",
  ),
  "computer-room-booking-log": page(
    "Day · Slot · Group ID · Seats · Purpose",
    "Day 2 · 09:00 · Group B · 20 · Pattern drafting",
  ),
});

// The same bound book is installed at security, reception and the seminar
// desk. Its fields follow the work done at that desk, so a visitor never sees
// an induction form on a reception book or a security log on a seminar copy.
export const VISITOR_BOOK_VARIANTS = Object.freeze({
  security: Object.freeze({
    title: "SECURITY VISITOR LOG",
    page: page(
      "Date · Arrival · Visitor name · Purpose · ID checked · Badge no. · Host · Departure",
      "Day 1 · 09:00 · Visitor A · Visit · Yes · V-01 · Office · ____",
    ),
    use: "Security checks identification, records the arrival and badge, and closes the entry when the visitor leaves.",
  }),
  reception: Object.freeze({
    title: "RECEPTION VISITOR LOG",
    page: page(
      "Date · Arrival · Visitor name · Purpose · Badge no. · Departure",
      "Day 1 · 09:00 · Visitor A · Office tour · V-01 · ____",
    ),
    use: "Reception checks photo ID and records the visit and badge. The receptionist adds the departure time when the visitor leaves.",
  }),
  seminar: Object.freeze({
    title: "INDUCTION VISITOR LOG",
    page: page(
      "Visit ref · Group · Purpose · Arrival · Departure",
      "V-01 · Group A · Induction · 09:00 · ____",
    ),
    use: "The coordinator records the visiting group and arrival before induction, then closes the departure entry.",
  }),
});

export function recordVariantFor(kindId, variant) {
  if (variant === undefined) return undefined;
  if (
    kindId !== "visitor-sign-in-book" ||
    !Object.hasOwn(VISITOR_BOOK_VARIANTS, variant)
  )
    throw Error(`Unknown record variant ${variant} for ${kindId}`);
  return VISITOR_BOOK_VARIANTS[variant];
}

export function recordPageFor(kindId, variant) {
  return recordVariantFor(kindId, variant)?.page ?? RECORD_PAGES[kindId];
}

export function recordUseFor(kindId, variant) {
  return recordVariantFor(kindId, variant)?.use;
}
