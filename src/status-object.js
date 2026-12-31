const checked = "Software checked";
const accepted = "Fully accepted";
const walkToObject = "Use Walk to it in the object menu to approach.";
const walkToPerson = "Use Walk to them in the person menu to approach.";
const registerCategories = {
  machine: "Machines",
  equipment: "Handling equipment",
  role: "Crew per shift",
  record: "Records",
};

const atlasAction = (category) =>
  `With floor access, open the floor in Atlas and ${category === "record" ? "find the record’s name" : "read this entry"} under ${registerCategories[category]} in its section register.`;

// These are visitor actions at the recorded installations. Register duties and
// same-name objects at other sites do not establish the available controls.
const reviewedPostActions = new Map([
  [
    "C23F1-floor-security-machine-door-access-card-reader",
    [
      "Present your account card to check permission and open the entrance if granted.",
    ],
  ],
  [
    "C23F1-floor-security-machine-two-way-radio-handset",
    [
      "Select the handset to request the guard’s training radio check.",
      "Watch the guard lift, operate and return the handset, with captions for the simulated call and reply.",
    ],
  ],
  [
    "C23F1-floor-security-equipment-guard-desk-and-wooden-chair-at-the-floor-entrance",
    [
      "Read about the guard desk.",
      "Read about the guard chair.",
      "Select the green safety notice or the white visitor notice above the post to read it.",
    ],
  ],
  [
    "C23F1-floor-security-equipment-floor-entry-register",
    [
      "Select the book or pen to open the training register.",
      "Read the current sign-in’s visits and view the guard’s practice marks.",
    ],
  ],
  [
    "C23F1-floor-security-role-floor-security-guard",
    [
      "Talk to the floor security guard.",
      "End the conversation so the guard can resume duty.",
      "Observe the guard checking the practice presentation and writing after a crossing.",
    ],
  ],
  [
    "C23F1-floor-security-record-floor-entry-and-exit-log",
    [
      "Walk through the granted doorway to create a practice entry.",
      "Walk out to close the same entry.",
      "Read the entry and exit times in the floor entry register.",
    ],
  ],
]);

// The visitor-room audit exercises the practice sequence defined in
// core/visitor-centre-journey.js. The practice controls share the panel's targets.
const visitorPracticeControls = new Map([
  [
    "C23F1-visitor-gate-and-security-equipment-security-desk",
    [
      "Record a practice arrival.",
      "Return the practice pass and sign out, or record departure after refusal.",
    ],
  ],
  [
    "C23F1-visitor-gate-and-security-equipment-visitor-register-book",
    [
      "Record a practice arrival.",
      "Record departure at the end of the practice visit.",
    ],
  ],
  [
    "C23F1-visitor-reception-machine-intercom-and-telephone-set",
    [
      "Ask Security to place a practice call to Administration.",
      "Notify Administration of your practice departure after returning the kit.",
    ],
  ],
  [
    "C23F1-visitor-reception-equipment-visitor-waiting-sofa",
    ["Select the sofa to record waiting, then check the counter for a reply."],
  ],
  [
    "C23F1-visitor-reception-equipment-reception-counter",
    [
      "Check for the simulated host reply after selecting the waiting sofa.",
      "Read the host’s approval or refusal when it arrives.",
    ],
  ],
  [
    "C23F1-visitor-reception-machine-visitor-pass-printer",
    [
      "Collect a practice pass after simulated approval.",
      "Read the printer’s feedback if the pass is not ready.",
      "Open Practice pass to see the named visitor, destination and guide.",
    ],
  ],
  [
    "C23F1-visitor-reception-machine-briefing-display-screen",
    ["Read the safety briefing after collecting the practice pass."],
  ],
  [
    "C23F1-visitor-reception-equipment-safety-induction-board",
    ["Acknowledge the safety briefing before collecting the kit."],
  ],
  [
    "C23F1-visitor-reception-equipment-visitor-safety-kit-rack-vest-cap-ear-plugs-mask",
    [
      "Collect the practice safety kit.",
      "Return the kit after requesting the practice trip.",
    ],
  ],
  [
    "C23F1-transport-pool-equipment-trip-dispatch-desk",
    ["Request a practice trip and read the gate pickup instructions."],
  ],
]);

const visitorPracticeRecords = new Map([
  [
    "C23F1-visitor-gate-and-security-record-visitor-register",
    [
      "Use the security desk or visitor register book to record your practice arrival and departure.",
      "Read confirmation at the control after each step.",
    ],
  ],
  [
    "C23F1-visitor-reception-record-visitor-pass",
    [
      "Collect your practice pass from the printer after simulated approval and open Practice pass during this visit.",
      "Return the pass at the security desk or visitor register book when you sign out.",
      "Use your account card for floor access.",
    ],
  ],
  [
    "C23F1-visitor-reception-record-safety-kit-issue-and-return-log",
    [
      "Use the rack to practise kit issue after signing the safety board and kit return after requesting the practice trip.",
      "Read the issue or return confirmation at the rack.",
    ],
  ],
  [
    "C23F1-visitor-reception-record-induction-sign-off",
    [
      "Read the briefing, then use the safety induction board to record your practice acknowledgement.",
      "Read the acknowledgement at the board.",
    ],
  ],
  [
    "C23F1-transport-pool-record-trip-requisition",
    [
      "Use the dispatch desk after collecting the practice kit to record a practice trip request.",
      "Select the dispatch desk to read the gate pickup instructions.",
    ],
  ],
]);

const visitorReading = new Map([
  [
    "C23F1-visitor-gate-and-security-machine-cctv-camera",
    ["Select a camera to read about it."],
  ],
  [
    "C23F1-floor-security-equipment-torch-and-whistle",
    ["Select the torch or the whistle to read about it."],
  ],
]);

// A security device has no production line or material flow.
const securityTasks = new Map([
  [
    "machine-door-access-card-reader",
    ["Present a card and check the access decision."],
  ],
  [
    "machine-two-way-radio-handset",
    ["Read about the guard’s radio and its use at the post."],
  ],
  [
    "equipment-floor-entry-register",
    ["Inspect the book used to record arrivals and departures."],
  ],
  [
    "record-floor-entry-and-exit-log",
    ["Review the recorded arrival and departure times where permitted."],
  ],
  [
    "role-floor-security-guard",
    ["Talk to the guard about entry requirements.", "End the conversation."],
  ],
]);

const expectedActions = {
  machine: [
    "Observe how the device or machine works.",
    "Use the visitor controls where provided.",
    "Inspect internal parts after the required isolation where supported.",
    "For production equipment, trace inputs, outputs and the next step.",
  ],
  equipment: [
    "Read about the equipment and its job.",
    "Observe it in use or use a visitor control where provided.",
  ],
  role: ["Talk to the person where visitor conversations are available."],
  record: ["Read the record where a visitor view is provided."],
};

export function objectInteractions(object) {
  const { id, category, review, target } = object;
  const commons = id.startsWith("commons-");
  if (!commons) {
    const entry = atlasAction(category);
    const reviewed = review && reviewedPostActions.get(id);
    if (reviewed)
      return {
        label: "Available at this location",
        actions: [
          ...reviewed,
          ...(category === "record"
            ? []
            : [category === "role" ? walkToPerson : walkToObject]),
          entry,
        ],
      };
    switch (target) {
      case "room-reader":
        return {
          label: "Restricted room",
          actions: [
            "Select the sign to read the access requirement.",
            "When enabled, select the reader or door to present your staff card. A floor pass alone cannot open this room.",
            "From inside, select Exit to return to the aisle.",
            entry,
          ],
        };
      case "panel": {
        const practice = visitorPracticeControls.get(id);
        if (practice)
          return {
            label: "Practice visit in this session",
            actions: [...practice, walkToObject, entry],
          };
        return {
          label: object.objectCode
            ? `Information panel in the scene · ${object.objectCode}`
            : "Information panel at this location",
          actions: [
            ...(visitorReading.get(id) ?? [
              category === "record"
                ? "Select the object to open its practice page."
                : "Select the object to open its information.",
            ]),
            walkToObject,
            entry,
          ],
        };
      }
      case "door-guard":
      case "crew":
        return {
          label: "Conversation at this location",
          actions: [
            "Select a visible person in this role to start a conversation.",
            "Choose End conversation when finished.",
            walkToPerson,
            ...(target === "crew" ? [entry] : []),
          ],
        };
      case "door-reader":
      case "reader":
        return {
          label: "Floor entry at this location",
          actions: [
            "Select the reader to scan your account card and open the door if access is granted.",
            walkToObject,
            ...(target === "reader" ? [entry] : []),
          ],
        };
      case "barrier":
        return {
          label: "Observation at this location",
          actions: [
            "Watch the barrier rise as your shuttle departs from the gate.",
            entry,
          ],
        };
      case "register": {
        const practice = visitorPracticeRecords.get(id);
        return {
          label: practice
            ? "Practice record in this session"
            : "Available in Atlas. Other actions unverified.",
          actions: practice ? [...practice, entry] : [entry],
        };
      }
    }
  }
  return {
    label: commons
      ? "Expected interactions. Check each installation."
      : "Expected interactions. Availability at this location is unverified.",
    actions:
      securityTasks.get(id.split("-floor-security-")[1]) ??
      expectedActions[category],
  };
}

export function objectStatusLabel(row) {
  return row.lane === "unverified" && row.status?.startsWith("Unverified")
    ? "Unverified"
    : row.status;
}

export function objectProgress(object) {
  if (object.acceptance) return { lane: "completed", status: accepted };
  if (object.review?.state === "reset")
    return { lane: "unverified", status: "Unverified" };
  if (object.review?.level === "reference")
    return { lane: "unverified", status: "Reference checked" };
  if (object.review) return { lane: "software", status: checked };
  return { lane: "unverified", status: "Unverified" };
}

export function reviewRows(objects) {
  if (!objects.length) return [];
  const count = (key) =>
    `${objects.filter((item) => item[key]).length} of ${objects.length} object groups`;
  return [
    [
      checked,
      `${objects.filter((item) => item.review && item.review.state !== "reset" && item.review.level !== "reference").length} of ${objects.length} object groups`,
    ],
    [accepted, count("acceptance")],
  ];
}

export const globalRegister = "Commons / global register";
export const locationOf = (campus, floor) =>
  [campus.code + " " + campus.title, floor.building, floor.code].join(" · ");

export function otherLocations(data, object, current) {
  const matches = (candidate) =>
    candidate.category === object.category && candidate.title === object.title;
  const results = new Set();
  if (data.commons.some((entry) => entry.objects.some(matches)))
    results.add(globalRegister);
  for (const campus of data.campuses)
    for (const floor of campus.floors)
      if (floor.objects.some(matches)) results.add(locationOf(campus, floor));
  results.delete(current);
  return [...results];
}
