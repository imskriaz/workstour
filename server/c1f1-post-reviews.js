const source = "docs/evidence/real-world/campus-spinning-route.md";
const heading =
  "C1F1 floor-security fixtures and reader targets, 31 December 2026";
const entries = [
  [
    "machine-door-access-card-reader",
    "Door access card reader",
    "The C1F1 floor-security page resolves the reader to the receiving-door card reader, exposes the exact C1F1 � Reader (design) model, and exercises refused and granted card taps against the registered door guard.",
    "Measure the installed reader height, reach, weather protection, wiring, card technology, door interlock and Bangladesh floor-entry placement against the door schedule.",
  ],
  [
    "machine-two-way-radio-handset",
    "Two-way radio handset",
    "The C1F1 floor-security page resolves the handset to its registered panel target and verifies the C1F1E904 piece and subject route in the shared viewer.",
    "Confirm the handset model, charging or battery arrangement, channel plan, attachment, reach and guard handoff against an observed Bangladesh floor-security post.",
  ],
  [
    "equipment-guard-desk-and-stool-at-the-floor-entrance",
    "Guard desk and stool at the floor entrance",
    "The C1F1 floor-security page resolves the desk and stool to independent C1F1E901 and C1F1E902 target pieces at the receiving-door post.",
    "Measure desk, seat, sightline, clear approach and egress, then compare the post and staff reach with a Bangladesh floor entrance.",
  ],
  [
    "equipment-floor-entry-register",
    "Floor entry register",
    "The C1F1 floor-security page resolves the entry register to C1F1E903 and opens its registered subject through the shared panel.",
    "Compare the physical register, fields, custody, retention and guard writing position with a Bangladesh floor-entry procedure.",
  ],
  [
    "equipment-hand-held-metal-detector-floor",
    "Hand-held metal detector, floor",
    "The C1F1 floor-security page resolves the detector to C1F1E905 and exposes its registered panel subject.",
    "Confirm the installed detector model, battery, alarm test, search route and storage position against a Bangladesh access-screening post.",
  ],
  [
    "equipment-torch-and-whistle",
    "Torch and whistle",
    "The C1F1 floor-security page resolves the torch and whistle to the separate C1F1E906 and C1F1E907 target pieces.",
    "Confirm both items, issue custody, battery or inspection checks, attachment and night-round use against a Bangladesh floor-security shift.",
  ],
  [
    "equipment-emergency-exit-key-box",
    "Emergency exit key box",
    "The C1F1 floor-security page resolves the key box to C1F1E908 with its wall-mounted target and shared subject route.",
    "Measure mounting, break-glass or seal arrangement, key custody, reach and exit visibility against a Bangladesh emergency-exit plan.",
  ],
  [
    "role-floor-security-guard",
    "Floor security guard",
    "The C1F1 floor-security page binds the registered guard to the receiving-door guard post, with the reader grant and refusal flow exercised in the shared scene.",
    "Verify the guard's staffing, pass checks, handover, emergency response and clear sightline during an observed Bangladesh floor shift.",
  ],
  [
    "record-floor-entry-and-exit-log",
    "Floor entry and exit log",
    "The C1F1 floor-security page resolves the log to C1F1E909 and exposes the registered ID, time-in and time-out fields.",
    "Compare the log fields, authorisation, retention and reconciliation with an anonymized Bangladesh floor-security record.",
  ],
  [
    "record-material-movement-gate-pass-floor-copy",
    "Material movement gate pass, floor copy",
    "The C1F1 floor-security page resolves the floor copy to C1F1E910 and exposes quantity and authorisation fields.",
    "Compare issue, approval, quantity, handoff and filing with an anonymized Bangladesh material-movement pass.",
  ],
  [
    "record-exit-and-aisle-check-sheet",
    "Exit and aisle check sheet",
    "The C1F1 floor-security page resolves the check sheet to C1F1E911 and exposes unlocked, clear and inside-opening checks.",
    "Compare the check frequency, route, sign-off and corrective handoff with a Bangladesh floor inspection routine.",
  ],
  [
    "record-incident-note",
    "Incident note",
    "The C1F1 floor-security page resolves the incident note to C1F1E912 and exposes what happened and who was told fields.",
    "Compare incident capture, escalation, acknowledgement, custody and retention with an anonymized Bangladesh security record.",
  ],
];
export const c1f1PostReviews = entries.map(
  ([id, title, software, comparison]) => [
    `C1F1-floor-security-${id}`,
    { title, source, heading, software, comparison },
  ],
);
