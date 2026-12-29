import { RECORD_PAGES } from "./record-pages.js";
import { DOCUMENT_SIZE, defineWorkRecord } from "./work-record-kinds.js";

export const PRAYER_MAT_SIZE = [0.73, 0.016, 1.18];
export function defineStudentServiceKinds(define) {
  define("seminar-seat", {
    name: "Seminar seat",
    registeredAs: ["Seat"],
    form: "chair",
    size: [0.4, 0.84, 0.42],
    seatHeight: 0.45,
    backInset: 0.028,
    upperSlatTopGap: 0.04,
    mount: "floor",
    use: "Students and visitors take these seats for induction. The coordinator briefs the group here before sending it to the lab or tour.",
  });
  define("prayer-mat", {
    name: "Prayer mat",
    registeredAs: ["Prayer mat"],
    form: "floor-mat",
    size: PRAYER_MAT_SIZE,
    mount: "floor",
    walkable: true,
    use: "Students use these mats during prayer breaks. They straighten them afterwards for the next group and leave shoes at the rack.",
  });
  define("visitor-sign-in-book", {
    name: "Visitor register book",
    registeredAs: ["Visitor register book"],
    form: "bound-book",
    size: DOCUMENT_SIZE["bound-book"],
    use: "The coordinator records the visiting group and arrival before induction. The departure entry closes the session.",
    page: RECORD_PAGES["visitor-sign-in-book"],
  });
  define("current-standards-file", {
    name: "Standards file, current",
    registeredAs: ["Standards file, current"],
    form: "binder",
    size: DOCUMENT_SIZE.binder,
    use: "The librarian files current standard revisions as they are issued. Students check the method and revision before writing a lab sheet.",
  });
  define("marking-tray", {
    name: "Marking tray",
    registeredAs: ["Marking tray"],
    form: "tray",
    size: [0.28, 0.055, 0.34],
    use: "Tutors collect submitted practicals here after class. Marked sheets go back to students and scores go into the marks register.",
  });
  for (const [id, name, form, use, extra] of [
    [
      "induction-attendance-record",
      "Induction attendance record",
      "clipboard",
      "The coordinator checks group IDs at the start of induction. Confirmed attendance goes to the session file before the group enters.",
    ],
    [
      "visit-briefing-record",
      "Visit briefing record",
      "clipboard",
      "The coordinator records the route, hazards and PPE covered at briefing. The guide takes the cleared group on the planned route.",
    ],
    [
      "question-log",
      "Question log",
      "pad",
      "The coordinator logs questions during the briefing. Open items go to the relevant tutor and answers return to the group.",
    ],
    [
      "ppe-issue-register",
      "PPE issue register",
      "bound-book",
      "The coordinator records PPE type and quantity at issue. Returns go back to the shelf after checking and shortages go to stores.",
    ],
    [
      "loan-register",
      "Loan register",
      "bound-book",
      "The librarian records borrower ID, accession and due date at checkout. Returned copies are checked in and reshelved.",
    ],
    [
      "sample-library-register",
      "Sample library register",
      "binder",
      "The librarian indexes received swatches by fabric and drawer. Students use the reference ID to request the sample for class.",
    ],
    [
      "rest-room-use-log",
      "Rest room use log",
      "bound-book",
      "The attendant records session times and headcounts after each break. Cleaning or supply needs go to the welfare team.",
    ],
    [
      "teaching-timetable",
      "Timetable",
      "wall-board",
      "The teaching coordinator posts time, class and room after scheduling. Students use the board to find their next session.",
      { mount: "wall" },
    ],
    [
      "marks-register",
      "Marks register",
      "bound-book",
      "Tutors enter scores after marking practicals. The teaching office uses the checked marks to prepare results.",
    ],
  ])
    defineWorkRecord(define, id, name, form, use, extra);
}
