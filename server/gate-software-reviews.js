const source = "docs/evidence/real-world/campus-visitor-centre-route.md";
const heading =
  "Main gate register entries and scene targets, 31 December 2026";

export const gateReviews = [
  [
    "equipment-torch",
    "Torch",
    "Status and Library retain six torches in the main-gate equipment group. The group has no linked gate installation or switch control. The separately registered floor torch and whistle set belongs to a different subject.",
    "Confirm the six torches, model, storage and issue location, battery checks, operability and use on night rounds against a Bangladesh gate inventory or observed shift.",
  ],
  [
    "equipment-fire-extinguisher-dry-powder",
    "Fire extinguisher, dry powder",
    "Status and Library retain two dry-powder extinguishers in the main-gate equipment group. The group has no linked gate installation or scene practice control.",
    "Confirm the two units, rating, mounting, sightlines, inspection tags and unobstructed access against a Bangladesh gate installation or fire-safety plan.",
  ],
  [
    "equipment-key-cabinet",
    "Key cabinet",
    "Status and Library retain one key cabinet in the main-gate equipment group. Its Commons page has no linked cabinet installation or open control.",
    "Confirm the cabinet, mounting and staff reach, key custody and return checks against a Bangladesh gate installation and key-control procedure.",
  ],
  [
    "role-security-supervisor",
    "Security supervisor",
    "Status and Library retain one security supervisor with roster and incident duties. The Commons role has no linked person or conversation.",
    "Confirm the supervisor's shift coverage, post, roster checks and incident escalation with an observed Bangladesh gate shift.",
  ],
  [
    "role-security-guard-gate",
    "Security guard, gate",
    "Status and Library retain four gate guards with pass, search and barrier duties. The site's generic gate guard is separate from this unlinked Commons roster.",
    "Confirm the four posts or shifts, handover, pedestrian and vehicle screening, and barrier responsibility against a Bangladesh gate roster.",
  ],
  [
    "role-security-guard-perimeter",
    "Security guard, perimeter",
    "Status and Library retain three perimeter guards with patrol and reporting duties. The Commons roster has no linked patrol or conversation.",
    "Confirm the three posts or shifts, patrol coverage, handover and round logging against a Bangladesh perimeter plan and an observed shift.",
  ],
  [
    "role-visitor-reception-clerk",
    "Visitor reception clerk",
    "Status and Library retain one reception clerk with registration, pass and host-contact duties. The generic gate receptionist is separate from this unlinked Commons roster.",
    "Confirm the reception clerk's shift, intake fields, host-call procedure and pass issuance against an observed Bangladesh visitor arrival.",
  ],
  [
    "role-vehicle-search-officer",
    "Vehicle search officer",
    "Status and Library retain two search officers with vehicle and bag checks. The Commons roster has no linked person or vehicle-search control.",
    "Confirm the officers' post assignments, vehicle and baggage checks, clearance and staffing against an observed Bangladesh vehicle-search shift.",
  ],
  [
    "record-visitor-register",
    "Visitor register",
    "Status and Library retain one visitor register entry. The Commons record has no linked book or live visitor rows.",
    "Compare an anonymized Bangladesh gate register for intake, pass linkage, departure, access and retention.",
  ],
  [
    "record-gate-pass",
    "Gate pass",
    "Status and Library retain one gate pass record entry. The Commons record has no linked issue or return control.",
    "Compare an anonymized Bangladesh gate pass and observe authorization, issue, checking, return and filing.",
  ],
  [
    "record-vehicle-entry-and-exit-log",
    "Vehicle entry and exit log",
    "Status and Library retain one vehicle entry and exit log. The Commons record has no linked vehicle-entry or exit rows.",
    "Compare an anonymized Bangladesh log for vehicle identification, clearance, arrival and departure fields, custody and retention.",
  ],
  [
    "record-cctv-retention-log",
    "CCTV retention log",
    "Status and Library retain one CCTV retention log. The Commons record has no linked retention rows or recording controls.",
    "Confirm log fields, review intervals, authorized access and recording retention against an anonymized Bangladesh security record.",
  ],
  [
    "record-security-patrol-register",
    "Security patrol register",
    "Status and Library retain one security patrol register. The Commons record has no linked patrol entries or checkpoint controls.",
    "Compare an anonymized Bangladesh patrol register for time, assignment, checkpoint and exception fields and supervisory review.",
  ],
  [
    "record-incident-report",
    "Incident report",
    "Status and Library retain one incident report entry. The Commons record has no linked form or submission control.",
    "Compare an anonymized Bangladesh incident report for recorded details, custody, escalation, acknowledgement and retention.",
  ],
].map(([id, title, software, comparison]) => [
  `commons-main-gate-${id}`,
  { title, source, heading, software, comparison },
]);
