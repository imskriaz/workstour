import { objectNotes } from "../object-notes.js";

export const exitLaw = {
  title:
    "Bangladesh Labour Act 2006, section 62(3) to (6), Gazette pp. 7925 and 7926",
  url: "https://www.dpp.gov.bd/upload_file/gazettes/14212_75510.pdf#page=43",
  gives:
    "Room exits must open immediately from inside. Keep exits unlocked and clear during work. Mark fire escapes and warn every worker audibly of fire or danger.",
};

export const exitDoors = {
  title: "US OSHA 1910.36(d), exit doors",
  url: "https://www.osha.gov/laws-regs/regulations/standardnumber/1910/1910.36",
  gives:
    "Workers must be able to get out without a key or tool. A failed device or alarm must allow escape.",
};

objectNotes.define("torch-and-whistle", {
  kind: "emergency",
  words: { use: "Alert", setup: "Checks" },
  title: "Torch and whistle",
  names: [/^torch and whistle$/i],
  what: "The guard uses the torch to see in the dark and the whistle to call for help.",
  work: {
    checks: ["Check that the torch, spare batteries and whistle are at hand."],
    safety: [
      "Raise the factory alarm first in a fire. A hand whistle may only reach people nearby.",
    ],
  },
  study: {
    course: "Fire safety",
    principle:
      "Section 62(5) of the Bangladesh Labour Act requires a warning every worker can hear in a fire or other danger.",
    question: {
      ask: "Can a guard hearing the whistle at the desk tell whether it covers the floor?",
      answer:
        "No. Workers at the far end must be able to hear the warning too.",
    },
  },
  sources: [
    exitLaw,
    {
      title: "Georgia Emergency Management, USA, Ready Kit Checklist",
      url: "https://gema.georgia.gov/ready-kit-checklist",
      gives: "A torch with spare batteries and a whistle for calling for help.",
    },
  ],
});

objectNotes.define("emergency-exit-key-box", {
  kind: "emergency",
  words: { use: "Exit", setup: "Checks" },
  title: "Emergency exit key box",
  names: [/^emergency exit key box$/i],
  what: "This box holds a spare key for staff. Anyone leaving the floor must be able to open the exit immediately from inside.",
  work: {
    safety: [
      "Leave by a clear exit. Never wait for a guard or a key to get out.",
    ],
    checks: [
      "Can a worker open the door from inside in one go?",
      "Is the way to the exit clear throughout the shift?",
    ],
    settings: [
      {
        name: "Room exits during work, section 62(3a)",
        value: "Unlocked and clear",
        source: 0,
      },
      { name: "Key needed to leave, US OSHA", value: "None", source: 1 },
    ],
  },
  study: {
    course: "Fire safety",
    principle:
      "A spare key only helps someone who can reach it. Section 62(3) of the Bangladesh Labour Act puts the test at the door itself.",
    question: {
      ask: "Would a key behind glass beside a locked exit meet that test during work?",
      answer:
        "No. The door would still be locked when a worker needed to leave.",
    },
  },
  sources: [
    exitLaw,
    exitDoors,
    {
      title: "Securikey EK1SFA, solid front emergency key box",
      url: "https://www.securikey.co.uk/product/solid-fronted-emergency-key-box-with-cylinder-lock/",
      gives:
        "An example of a staff key box with a cylinder lock for authorised access.",
    },
  ],
});
