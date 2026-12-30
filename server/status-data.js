export const STATUS_MILESTONES = Object.freeze([
  ["delivery", "Release and live status"],
  ["library", "Library and curriculum"],
  ["objects", "Object software coverage"],
  ["interaction", "Visitor interaction"],
  ["process", "Process catalogue"],
  ["content", "Lessons and reference content"],
  ["review", "Real-world review"],
  ["3d", "3D fidelity and factory acceptance"],
]);

export const STATUS_TASKS = Object.freeze([
  [
    "release",
    "Publish the current build and keep Status live",
    "delivery",
    "built",
    "The current build is recorded on Status.",
  ],
  [
    "library",
    "Keep cluster, campus, floor and object pages on shared Library data",
    "library",
    "built",
    "Shared Library routes and cards are in place.",
  ],
  [
    "lessons",
    "Provide the textile and garment lesson catalogue with per-lesson pages",
    "content",
    "built",
    "The catalogue contains 45 sourced lessons.",
  ],
  [
    "processes",
    "Provide process routes, academic links, formulas and object links",
    "process",
    "built",
    "Registered process routes keep their operational links.",
  ],
  [
    "codes",
    "Display compact Process and Lesson codes such as P1 and L1",
    "library",
    "built",
    "Canonical URLs remain stable.",
  ],
  [
    "tree",
    "Keep the selected tree branch open with Overview first",
    "library",
    "built",
    "The selected branch and its Overview stay visible.",
  ],
  [
    "viewer",
    "Provide shared object controls and compact touch targets",
    "interaction",
    "built",
    "Shared viewer controls pass the compact target audit.",
  ],
  [
    "instruction",
    "Record each new owner instruction on the Status task feed",
    "delivery",
    "built",
    "30 December 2026: finish all non-3D pending work before 3D fidelity and factory acceptance.",
  ],
  [
    "object-review",
    "Complete named object software reviews one installation at a time",
    "objects",
    "in-progress",
    "All 12 C23F3 floor-security entries now have software review records. Continue the remaining named object groups before the 3D gate.",
  ],
  [
    "fidelity",
    "Complete measured 3D and factory acceptance checks",
    "3d",
    "in-progress",
    "3D fidelity and physical acceptance remain open by request.",
  ],
  [
    "all-systems",
    "Finish every process, lesson, reference, inventory and visitor UI surface end to end",
    "delivery",
    "in-progress",
    "Goal: implement the attached Textile & Garment Engineering LMS master directory end to end. Every registered process and academic lesson must have complete content, valid references and working links; every campus, floor and object must be represented by the shared inventory; and the Proc, Mach, Equip, Role, Rec and Lessons surfaces must pass desktop, portrait and landscape browser audits without stale or duplicate UI.",
  ],
]);

export const STATUS_CHECKS = Object.freeze([
  {
    check: "Status source",
    date: "30 December 2026",
    result:
      "Status records the owner instruction feed, task state and live inventory.",
    report: "server/status-data.js",
  },
  {
    check: "Library academy",
    date: "30 December 2026",
    result: "Library lesson and process browser audit passed.",
    report: "tools/library-academy-audit.mjs",
  },
  {
    check: "Status dialogs",
    date: "30 December 2026",
    result:
      "Status dialog audit passed at desktop, portrait and landscape sizes.",
    report: "tools/status-dialogs-audit.mjs",
  },
  {
    check: "Object review",
    date: "30 December 2026",
    result:
      "All 12 C23F3 floor-security entries have software coverage. Remaining named object groups, 3D fidelity and physical acceptance remain open.",
    report: "server/status-object-reviews.js",
  },
]);

export const STATUS_AUDITS = Object.freeze([
  [
    "library-academy",
    "node tools/run-audits.mjs library-academy",
    "Library lesson and process routes",
  ],
  [
    "status-dialogs",
    "node tools/run-audits.mjs status-dialogs",
    "Status tabs, object dialogs and touch controls",
  ],
  [
    "object-library",
    "node tools/run-audits.mjs object-library",
    "Object Library interaction",
  ],
]);

export const STATUS_PLAN_OUTLINE = Object.freeze([
  {
    title: "Current delivery",
    entries: [
      "Library, lessons, process routes, Status board, shared viewer and the all-surfaces completion goal",
    ],
  },
  {
    title: "Open acceptance",
    entries: [
      "Measured dimensions, calibrated assets, placement, staffing and physical factory comparison",
    ],
  },
]);
