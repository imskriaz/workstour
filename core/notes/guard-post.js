import { objectNotes } from "../object-notes.js";
import { exitDoors, exitLaw } from "./guard-post-exit.js";

const access = {
  title: "Axis Communications, Commercial access control systems",
  url: "https://newsroom.axis.com/en-us/blog/commercial-access-control-systems",
  gives:
    "Card readers, door controllers, permissions by area and time, and access logs.",
};

objectNotes.define("door-access-card-reader", {
  kind: "instrument",
  words: { use: "Scan", learn: "Access" },
  title: "Door access card reader",
  names: [/^door access card reader$/i],
  what: "The reader takes details from a pass so the system can check entry to this floor.",
  flow: {
    in: "Card details",
    steps: [
      {
        name: "Read",
        does: "Present the card to the reader at the door.",
        part: "Reader",
      },
      {
        name: "Check permission",
        does: "The controller checks whether the card has access here at this time.",
        part: "Door controller",
      },
    ],
    out: "Access granted or refused",
  },
  parts: [
    { name: "Reader", does: "Sends the card details for a decision." },
    {
      name: "Door controller",
      does: "Applies the entry rules and controls the lock.",
    },
  ],
  work: {
    checks: [
      "Check the permission for this floor and the time allowed on the pass.",
    ],
    safety: [
      "A failed reader must still leave workers free to open the exit from inside.",
    ],
  },
  study: {
    course: "Access control",
    principle:
      "Reading a card and granting entry are separate checks. The system can recognise the same card at several doors and allow it at only some of them.",
    question: {
      ask: "Does a refusal mean the reader failed?",
      answer:
        "No. The system may have read the pass correctly and found that it covers another floor or shift.",
    },
  },
  sources: [access, exitLaw, exitDoors],
});

objectNotes.define("two-way-radio-handset", {
  kind: "machine",
  words: { use: "Call", setup: "Checks" },
  title: "Two-way radio handset",
  names: [/^two-way radio handset$/i],
  what: "The floor guard uses this radio to speak to the security control room.",
  flow: {
    in: "Spoken report",
    steps: [
      { name: "Listen", does: "Wait for a break in the conversation." },
      {
        name: "Transmit",
        does: "Hold the talk button and pause briefly before speaking.",
        part: "Push-to-talk button",
      },
      {
        name: "Speak",
        does: "Identify yourself. Give a short, clear message.",
      },
      {
        name: "Listen for a reply",
        does: "Say “over” and release the button to hear the reply.",
        part: "Push-to-talk button",
      },
    ],
    out: "Report sent over the radio",
  },
  parts: [
    { name: "Channel selector", does: "Selects the channel for the call." },
    {
      name: "Push-to-talk button",
      does: "Switches the handset from receiving to transmitting while held.",
    },
  ],
  work: {
    checks: [
      "Check which channel you have selected and whether anyone is speaking.",
    ],
    safety: [
      "Other people may hear the call. Keep private details off the air.",
    ],
  },
  study: {
    course: "Security communications",
    principle:
      "The word “over” tells the other guard to speak. Releasing the button lets you hear the answer.",
  },
  sources: [
    {
      title: "Motorola Solutions, MOTOTRBO DP1400 brochure, PDF page 4",
      url: "https://www.motorolasolutions.com/content/dam/msi/docs/EA_Collaterals/ENGLISH/MOTOTRBO/Portables/DP1400_Brochure_ENG.pdf",
      gives: "Push-to-talk button, volume and channel controls.",
    },
    {
      title: "Motorola Solutions, APX 4000 quick reference, PDF page 4",
      url: "https://www.pa.gov/content/dam/copapwp-pagov/en/dgs/documents/facilities/dgs-managed-facilties/documents/apx4000-model2-userguide.pdf",
      gives:
        "Example of listening first, holding the button to transmit and releasing it to receive.",
    },
    {
      title: "Midland, Two-way radio etiquette",
      url: "https://midlandusa.com/blogs/blog/know-the-rules-midland-breaks-down-two-way-radio-etiquette",
      gives:
        "Pause, identify yourself, keep messages short, avoid private details and say “over” to invite a reply.",
    },
  ],
});

objectNotes.define("floor-guard-desk", {
  kind: "workplace",
  words: { use: "Passes", setup: "Exits" },
  title: "Floor guard's desk",
  names: [/^guard desk and (stool|wooden chair) at the floor entrance$/i],
  what: "At this desk the guard checks floor passes and records arrivals and departures.",
  work: {
    checks: [
      "Does the pass cover this floor?",
      "Can a worker reach and open the exit without moving the desk or seat?",
    ],
    settings: [
      {
        name: "Room exits during work, section 62(3a)",
        value: "Unlocked and clear",
        source: 0,
      },
    ],
  },
  study: {
    course: "Floor security",
    principle:
      "The guard checks permission on entry. Under section 62 of the Bangladesh Labour Act, anyone working in the room must be able to open the exit immediately from inside.",
    question: {
      ask: "Is an unlocked exit enough if cartons stand in the aisle?",
      answer: "No. Section 62(6) also requires a clear way to each fire exit.",
    },
  },
  sources: [exitLaw, access],
});

objectNotes.define("hand-held-metal-detector", {
  kind: "instrument",
  words: { setup: "Scan", learn: "Alarm" },
  title: "Hand-held metal detector",
  names: [/^hand-held metal detector, floor$/i],
  what: "A guard moves this wand near a person to locate metal during a security check.",
  work: {
    who: "The floor security guard carries it for a secondary search after the pass check or when a walk-through alarm needs locating.",
    settings: [
      {
        name: "Alarm mode",
        value: "Audible, off or silent vibration",
        source: 0,
      },
      {
        name: "Scan distance",
        value: "Move within approximately 25 mm of the person or item",
        source: 0,
      },
    ],
    checks: [
      "Switch on and confirm the green power light before the check.",
      "Move the coil continuously around the front, back and pocket areas. A stationary wand does not detect.",
      "Check the red light and audible or vibration alarm, then record the result in the entry procedure.",
      "Check battery condition and detector response daily with a known test piece or large coin.",
    ],
    safety: [
      "Keep the wand moving close to the person without touching them, and follow medical-device guidance from the manufacturer.",
    ],
  },
  parts: [
    {
      name: "Detection coil",
      does: "senses ferrous, non-ferrous and stainless-steel objects on both paddle faces",
    },
    {
      name: "Three-color LEDs",
      does: "show power, low battery and alarm states",
    },
    {
      name: "Three-way switch",
      does: "selects audible alarm, off or silent vibration",
    },
    {
      name: "Interference button",
      does: "temporarily reduces sensitivity near stationary rebar or metal walls",
    },
    {
      name: "Rubber grip and sling",
      does: "keeps the guard in control during a close sweep",
    },
  ],
  flow: {
    in: "person or item awaiting a secondary search",
    out: "screening result and any recorded alarm",
    steps: [
      {
        name: "Power",
        does: "turn on and confirm the green LED",
        part: "Three-color LEDs",
      },
      {
        name: "Sweep",
        does: "move the coil around the front, back and pocket areas",
        part: "Detection coil",
      },
      {
        name: "Respond",
        does: "identify the alarm mode and locate the metal",
        part: "Three-way switch",
      },
    ],
  },
  study: {
    course: "Security screening",
    principle:
      "An alarm indicates metal near the detector. On a detector with a variable alarm, the response can change with the size, material, angle and distance of the object.",
    question: {
      ask: "Can you judge the size of an object from the alarm strength alone?",
      answer:
        "No. Bringing the same object closer can also change the strength of the signal.",
    },
  },
  sources: [
    {
      title:
        "Garrett Super Scanner V 1165190 specification sheet, revision F, United States",
      url: "https://garrett.com/sites/default/files/2020-04/Super-Scanner-V-spec-sheet-1555400_rev_F_0.pdf#page=2",
      gives:
        "The model number, 420 × 83 × 41 mm envelope, 8-inch scan surface, three LEDs, rubber grip, automatic tuning and alarm controls.",
    },
    {
      title:
        "Garrett Super Scanner V user manual, components and operation, United States",
      url: "https://media.s-bol.com/x96BN16G64Pz/original.pdf#page=5",
      gives:
        "The switch modes, LED meanings, moving scan procedure, interference button, daily test and 9V battery.",
    },
    {
      title:
        "US National Institute of Standards and Technology, Metal detector testing",
      url: "https://www.nist.gov/news-events/news/2019/11/nist-develops-new-standards-improve-metal-detector-testing",
      gives:
        "How guards move a hand-held wand around the person being screened.",
    },
    {
      title:
        "US National Institute of Justice, Standard 0602.02, sections 1.2.2 to 1.2.4",
      url: "https://www.ojp.gov/pdffiles1/nij/200330.pdf#page=9",
      gives:
        "Detection of metal, types of alarm and factors affecting a proportional alarm.",
    },
  ],
});
