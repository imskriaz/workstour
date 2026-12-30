const VISITOR_ROUTE = "docs/evidence/real-world/campus-visitor-centre-route.md";
const OFFICE_POST = "docs/evidence/office-guard-post.md";
const SEATED_REVIEW = "D01 guard chair, 21 December 2026";
const WRITING_REVIEW = "Writing at E115, 21 December 2026";
const PASS_REVIEW = "D01 pass review, 21 December 2026";

const OBJECT_REVIEWS = new Map([
  [
    "C23F3-floor-security-machine-door-access-card-reader",
    {
      title: "Door access card reader",
      source: "docs/evidence/object-completion.md",
      heading:
        "30 December 2026 - C23F3 floor-security card reader software review",
      software:
        "The C23F3 floor-post scene and status tests build the registered door access card reader at the floor entrance, keep its target clear of the door solids and resolve it to its own C23F3 subject.",
      comparison:
        "Confirm the installed reader model, mounting height, credential procedure, release behavior and placement at the C23F3 floor entrance against a Bangladesh teaching-block schedule or site observation.",
    },
  ],
  [
    "C23F3-floor-security-machine-two-way-radio-handset",
    {
      title: "Two-way radio handset",
      source: "docs/evidence/object-completion.md",
      heading:
        "30 December 2026 - C23F3 floor-security two-way radio software review",
      software:
        "The C23F3 D03 teaching-radio desktop and adaptive-touch audits selected installation C23F3E215, checked its approach, hold, pan and retreat views, and left the reader, door and floor-guard state unchanged.",
      comparison:
        "Confirm the installed handset model, body and antenna dimensions, mounting or storage, guard reach, radio procedure and control-room staffing at the C23F3 floor entrance against a Bangladesh teaching-block schedule or site observation.",
    },
  ],
  [
    "C23F3-floor-security-equipment-guard-desk-and-stool-at-the-floor-entrance",
    {
      title: "Guard desk and stool at the floor entrance",
      source: "docs/evidence/object-completion.md",
      heading:
        "30 December 2026 - C23F3 floor-security desk and stool software review",
      software:
        "The floor-post geometry and scene tests build the C23F3 guard desk and stool at their registered floor coordinates, keep the post pieces clear of the door solids and select each piece to its own C23F3 installation subject.",
      comparison:
        "Measure the installed desk and stool, seat height, writing reach, guard clearance and placement at the C23F3 floor entrance against a Bangladesh teaching-block schedule or site observation.",
    },
  ],
  [
    "C23F3-floor-security-equipment-floor-entry-register",
    {
      title: "Floor entry register",
      source: "docs/evidence/object-completion.md",
      heading:
        "30 December 2026 - C23F3 floor-security register software review",
      software:
        "The C23F3 floor-post scene builds the registered floor-entry register, keeps it within the post clearance and selects it to its own C23F3 subject in the scene and status inventory tests.",
      comparison:
        "Compare the installed register, paper format, pen placement, writing reach and entry procedure at the C23F3 floor entrance against a Bangladesh teaching-block schedule or site observation.",
    },
  ],
  [
    "C23F3-block-store-equipment-sliding-room-door-with-staff-card-reader",
    {
      title: "Sliding room door with staff card reader",
      source: "docs/evidence/d03-room-access.md",
      heading: "Block-store door software check, 30 December 2026",
      software:
        "The C23F3 D03 route selected both block-store sliding leaves, refused them without the staff grant, checked the closed-panel collision and returned through the aisle without changing the chemistry-lab access state.",
      comparison:
        "Confirm the installed store-door pair, opening and header dimensions, reader height, travel and hold timing, escape route, shelf clearance and supervised stock-issue procedure against a measured local schedule.",
    },
  ],
  [
    "C23F3-chemistry-lab-equipment-sliding-room-door-with-staff-card-reader",
    {
      title: "Sliding room door with staff card reader",
      source: "docs/evidence/d03-room-access.md",
      heading: "Software checks, 22 December 2026",
      software:
        "The C23F3 chemistry-lab route exercised both sliding leaves, staff-card grant and refusal, partial travel, relock, exit and the selectable panel cue on desktop and adaptive touch.",
      comparison:
        "Confirm the installed door pair, opening and header dimensions, reader height, travel and hold timing, escape route and supervised access procedure against a measured local schedule.",
    },
  ],
  [
    "C23F3-chemistry-lab-machine-ultra-pure-water-purification-unit",
    {
      title: "Ultra-pure water purification unit",
      source: "docs/evidence/d03-room-access.md",
      heading: "Software checks, 22 December 2026",
      software:
        "The C23F3 chemistry-lab route selected the west purifier installation C23F3E175 on desktop and adaptive touch, showed its object label and dismissed it without changing the room access state.",
      comparison:
        "Confirm the installed purifier model, water-treatment capacity, service clearance, utilities and placement against a measured chemistry-lab schedule.",
    },
  ],
  [
    "C23F1-floor-security-equipment-guard-desk-and-wooden-chair-at-the-floor-entrance",
    {
      title: "Guard desk and wooden chair at the floor entrance",
      source: VISITOR_ROUTE,
      heading: SEATED_REVIEW,
      software:
        "Touch checks covered the wooden chair, guard movement and register. Contact shadows and lettering need review.",
      comparison:
        "Measure the installed chair and desk. Compare the backrest, seat height, writing reach and clear passage with the guardâ€™s workstation.",
    },
  ],
  [
    "C23F1-floor-security-equipment-floor-entry-register",
    {
      title: "Floor entry register",
      source: VISITOR_ROUTE,
      heading: WRITING_REVIEW,
      software:
        "On desktop and phone, selecting the pen opened E115. The guard made separate practice marks after entry and exit, then returned the pen to its holder.",
      comparison:
        "Compare the installed book and its placement, pen and writing grip with observed guard work.",
    },
  ],
  [
    "C23F1-floor-security-machine-two-way-radio-handset",
    {
      title: "Two-way radio handset",
      source: OFFICE_POST,
      heading: "D01 training call, 20 December 2026",
      software:
        "Desktop and phone audits exercised E116 pickup, the push-to-talk simulation, a simulated reply and return.",
      comparison:
        "Confirm the installed model, antenna, mounting and local call procedure with actual security staff.",
    },
  ],
  [
    "C23F1-floor-security-role-floor-security-guard",
    {
      title: "Floor security guard",
      source: VISITOR_ROUTE,
      heading: WRITING_REVIEW,
      software:
        "Desktop and phone routes checked interception, acknowledgement of the practice presentation and seated writing. A scan alone left the register blank.",
      comparison:
        "Confirm the installed post, staffing, actual pass checks and the guardâ€™s handling of records.",
    },
  ],
  [
    "C23F1-floor-security-machine-door-access-card-reader",
    {
      title: "Door access card reader",
      source: VISITOR_ROUTE,
      heading: PASS_REVIEW,
      software:
        "An off-centre click and a direct tap exercised the simulated floor grant and refusal. A drag release left the reader idle.",
      comparison:
        "Confirm the installed reader and the site's actual credential and access procedures.",
    },
  ],
  [
    "C23F1-floor-security-record-floor-entry-and-exit-log",
    {
      title: "Floor entry and exit log",
      source: VISITOR_ROUTE,
      heading: PASS_REVIEW,
      software:
        "Keyboard crossings on both browser routes opened and closed the same automatic practice row. A scan alone left the log unchanged.",
      comparison:
        "Observe the site's entry and departure records and how staff confirm the visitor, purpose and badge.",
    },
  ],
]);

export const statusSlug = (value) =>
  String(value)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "entry";

export async function readObjectReviews(root) {
  const paths = [
    ...new Set(Array.from(OBJECT_REVIEWS.values(), (review) => review.source)),
  ];
  const headings = new Map(
    await Promise.all(
      paths.map(async (path) => {
        const text = await readFile(join(root, path), "utf8").catch(() => "");
        return [
          path,
          new Set(
            Array.from(text.matchAll(/^#{2,3} ([^\r\n]+)$/gm), ([, name]) =>
              name.trim(),
            ),
          ),
        ];
      }),
    ),
  );
  const reviews = new Map();
  for (const [id, review] of OBJECT_REVIEWS)
    if (headings.get(review.source).has(review.heading))
      reviews.set(id, {
        title: review.title,
        review: {
          software: review.software,
          comparison: review.comparison,
          evidence: `${review.source}#${statusSlug(review.heading)}`,
        },
      });
  return reviews;
}
import { readFile } from "node:fs/promises";
import { join } from "node:path";
