import { noteFor } from "./notes/index.js";

// Register names describe the subject, but rarely specify a local procedure.
// Teach readers how to interpret the entry without inventing a site policy.
const records = [
  [
    /\b(?:hold|quarantine|release|clearance|approval|disposition)\b/i,
    "Trace the decision to a specific item, lot or revision. Identify who made it and when. A later release applies only to the scope it names.",
  ],
  [
    /\b(?:test|inspection|quality|check|measurement|audit|calibration)\b/i,
    "Compare the observation with the applicable criterion. Keep the sample identity and method with the result so that another reader can distinguish a repeat measurement from a new sample.",
  ],
  [
    /\b(?:breakdown|service|repair|maintenance)\b/i,
    "Reconstruct the equipment history from the asset identifier, reported symptom, work performed and return to service. Distinguish the observed fault from a proposed cause.",
  ],
  [
    /\b(?:stock|ledger|bin card|spares?|issue|receipt)\b/i,
    "Reconcile opening quantity, receipts, issues and adjustments in one unit. Compare the closing balance with the physical count for the same item and location.",
  ],
  [
    /\b(?:challan|gate pass|delivery|despatch|dispatch|packing list|shipment|consignment)\b/i,
    "Follow the consignment between the issuing and receiving points. Reconcile identifiers, units and quantities on both copies before interpreting a difference as a loss.",
  ],
  [
    /\b(?:production|output|shift|doffing)\b/i,
    "Define the reporting interval and unit before comparing totals. Separate accepted output from rejects and work carried into the next shift to avoid double counting.",
  ],
  [
    /\b(?:label|card|tag|ticket|slip)\b/i,
    "Match the identifier on the physical unit with the corresponding entry in the next operation. A split lot needs a traceable relationship between its original and new identifiers.",
  ],
  [
    /\b(?:recipe|specification|tech pack|pattern|plan|standard|drawing)\b/i,
    "Identify the applicable revision and compare it with the version used for the job. A target in a planning or specification document does not establish the actual result.",
  ],
];
const equipment = [
  [
    /\b(?:trolley|cart|trailer|truck|pallet)\b/i,
    "Trace one load from collection to delivery. Where is the load identified, and how is it kept distinct from material awaiting a different destination?",
  ],
  [
    /\b(?:rack|shelf|shelving|cabinet|bin|bag|box|basket|tray)\b/i,
    "Identify the contents and their assigned location. Compare the label with the item inside and explain how a mix-up would affect the next operation.",
  ],
  [
    /\b(?:balance|scale|meter|gauge|tester|thermometer)\b/i,
    "Identify the quantity being measured, the unit and the instrument range. Compare repeated readings under the same conditions before drawing conclusions from a small difference.",
  ],
  [
    /\b(?:label|tag|board|ticket|sign)\b/i,
    "Identify who reads this information and what decision depends on it. Compare the displayed identity or instruction with the current job or location.",
  ],
  [
    /\b(?:bench|table|desk|chair|stool)\b/i,
    "Consider the work position and the order of tasks. Which items must be within reach, and where does completed work go without obstructing circulation?",
  ],
];

export function inventoryDescription(title, category, duty, section) {
  if (typeof duty === "string" && duty.trim()) return duty;
  const note = noteFor(title);
  if (note) return note.what;
  const record = category === "record";
  if (record && title === "Goods receipt note")
    return "The store records the quantity received against a purchase order, including shortages, damage and any material held for inspection.";
  const matching = (record ? records : equipment).find(([pattern]) =>
    pattern.test(title),
  );
  const study =
    matching?.[1] ??
    (record
      ? "Identify the event or decision this document describes. Which entry connects it to the person, job or material involved, and what independent record could confirm it?"
      : "Locate this item in the sequence of work. Which task depends on it, and what change in the section’s output would reveal that the task had been missed?");
  return `${section.name} · ${record ? "Record study" : "Workplace study"}. ${study}`;
}
