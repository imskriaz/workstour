// Object reviews are being rebaselined against the stricter fidelity gates.
// Source links and model references remain available, but no prior review is
// allowed to present itself as checked until the new gates are rerun.
export const OBJECT_REVIEW_REBASELINE = true;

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
    "Keep objects in view and show only controls that work",
    "interaction",
    "in-progress",
    "Check zoom, panning, reset and installation changes in Status and Library. Show camera rotation separately from machine playback only where a mechanism moves. X-ray is available only when a marked shell and separate inner parts exist. Unmeasured geometry is labelled SCHEMATIC · DESIGN GEOMETRY.",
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
    "Previous reviews are Unverified. Check each object in Status and Library. Under Products & models, list the closest match and alternatives with their sources. Check Bangladesh suppliers and international manufacturers for equipment specifications. Confirm local installation, placement, workflow and staffing separately. Offer a 3D view only for a matching model.",
  ],
  [
    "fidelity",
    "Complete measured 3D and factory acceptance checks",
    "3d",
    "in-progress",
    "Open gate. Compare each installation with measured drawings and observed factory work before acceptance. Design geometry remains visibly marked and cannot pass this gate.",
  ],
  [
    "all-systems",
    "Finish every process, lesson, reference, inventory and visitor UI surface end to end",
    "delivery",
    "in-progress",
    "Goal: implement the attached Textile & Garment Engineering LMS master directory as one internal, searchable Works Tour library. Every process, lesson, formula, product variant, role, record, floor and object must use shared data, substantial content, valid source evidence and working internal routes. Bangladesh factory references lead each comparison, named international references fill documented gaps, and the Proc, Mach, Equip, Role, Rec and Lessons surfaces must pass desktop, portrait and landscape browser audits without stale, duplicate or external tool navigation.",
  ],
  [
    "library-source-plan",
    "Build the internal textile source, document and tool library",
    "content",
    "in-progress",
    "The Library connects registered sections to their inputs, outputs, roles, equipment and records. Status and Library share engineering guides with worked examples and scoped citations. Continue machine-by-machine review against Bangladesh sources and named international references. Complete the remaining object, model, lesson, process, formula and tool articles and their reciprocal links. Keep site verification separate from reference research. Public tools stay inside Works Tour.",
    "plan",
  ],
  [
    "visit-preview",
    "Check all five previews in The visit on the home page",
    "interaction",
    "in-progress",
    "Verify tab switching, camera limits, machine controls, material flow, map selection and crew interaction on desktop and mobile. Compare each preview with the corresponding factory scene.",
  ],
  [
    "curriculum-reference-review",
    "Check curriculum coverage and references against the master directory",
    "content",
    "queued",
    "Check each registered lesson and process for complete coverage, valid academic references and working links to related records and objects.",
    "plan",
  ],
  [
    "viewer-interaction-review",
    "Verify object controls and visitor interactions with mouse, touch and keyboard",
    "interaction",
    "queued",
    "Exercise off-center clicks, direct taps, view dragging and keyboard movement. Check that doors, lifts, machines and people respond consistently on both elevations and in both travel directions where applicable.",
    "plan",
  ],
  [
    "measured-placement",
    "Verify measured equipment placement and factory clearances",
    "3d",
    "queued",
    "Check dimensions, counts, spacing, operator reach, service clearance, handling lanes and escape paths against named Bangladesh factory references and installation drawings.",
    "plan",
  ],
  [
    "staffing-and-handoffs",
    "Verify staffing, supervision and material handoffs on each floor",
    "review",
    "queued",
    "Compare working headcounts, supervision, process handoffs, reception and floor security with named factory references in process order.",
    "plan",
  ],
  [
    "factory-visual-checks",
    "Compare factory visuals and motion across quality tiers",
    "3d",
    "queued",
    "Compare calibrated equipment, materials and lighting with named references. Check still views, slow pans, approach and retreat, and detail transitions at desktop, portrait and landscape sizes.",
    "plan",
  ],
]);

export const STATUS_CHECKS = Object.freeze([
  {
    check: "X-ray and schematic disclosure",
    date: "31 December 2026",
    result:
      "The shared viewer exposes X-ray only for a marked shell with separate inner geometry, disables shell depth occlusion while translucent, and labels unmeasured registry geometry as SCHEMATIC · DESIGN GEOMETRY.",
    report: "src/generic-inspector.js and src/status-viewer.js",
  },
  {
    check: "Shared object viewer",
    date: "31 December 2026",
    result:
      "The C1F1 floor entry register stayed visible during zoom and pan in Status and Library. The C23F3 teaching overlock passed separate playback and camera checks in Library.",
    report: "tools/viewer-bounds-audit.mjs",
  },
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
      "C1F1 floor-security and main-gate groups have software coverage. Remaining named object groups, 3D fidelity and physical acceptance remain open.",
    report: "server/status-object-reviews.js",
  },
]);

export const STATUS_AUDITS = Object.freeze([
  [
    "viewer-bounds",
    "node tools/run-audits.mjs viewer-bounds",
    "Register visibility in Status and Library",
  ],
  [
    "viewer-controls",
    "node tools/run-audits.mjs viewer-controls",
    "Machine controls and camera interaction",
  ],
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
