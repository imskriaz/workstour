import { objectNotes } from "../object-notes.js";
import { exitLaw } from "./guard-post-exit.js";

const visitorLog = {
  title: "US NIST, Security Controls, PE-8 Access Records, PDF page 133",
  url: "https://www.govinfo.gov/content/pkg/GOVPUB-C13-PURL-LPS117689/pdf/GOVPUB-C13-PURL-LPS117689.pdf#page=133",
  gives:
    "Example visitor record with name, identification, date, entry and departure times, purpose and host.",
};

objectNotes.define("floor-entry-register", {
  kind: "record",
  words: {},
  title: "Floor entry register",
  names: [/^floor entry register$/i],
  what: "The guard keeps this book at the door to record visits to the floor. A line without a departure time leaves the visit open.",
  work: {
    checks: [
      "Match the visitor's name and pass to the visit.",
      "Check the entry and departure times before treating the visit as complete.",
    ],
  },
  sources: [visitorLog],
});

objectNotes.define("floor-entry-exit-log", {
  kind: "record",
  words: {},
  title: "Floor entry and exit log",
  names: [/^floor entry and exit log$/i],
  what: "Each line pairs a visitor's arrival with their departure. The name of the person visited helps the guard follow up a missing time.",
  work: {
    checks: [
      "Read across the line for the date, name, ID check, arrival time and host.",
      "A blank time out means the guard still needs to confirm whether the visitor left.",
    ],
  },
  sources: [visitorLog],
});

objectNotes.define("material-gate-pass-floor-copy", {
  kind: "record",
  words: {},
  title: "Material movement gate pass, floor copy",
  names: [/^material movement gate pass, floor copy$/i],
  what: "The floor keeps a copy of the authority to take goods out. A returnable pass means the goods are due back. A non-returnable pass covers a permanent transfer.",
  work: {
    checks: [
      "Match the goods and quantity to the pass. Check the department, carrier and authorising signature.",
      "For a returnable item, check the due date with the issuing department and follow up a late return.",
    ],
  },
  sources: [
    {
      title:
        "Delhi State Health Mission, India, Support Services, section 11.8, PDF page 95",
      url: "https://dshm.delhi.gov.in/%28S%28x10etqxmjgdkbowyv30shmfx%29%29/pdf/QAC/SoPs/Support%20Services.pdf#page=95",
      gives:
        "Example of a department copy, returnable and non-returnable passes, authorisation, quantity, security check and return follow-up.",
    },
  ],
});

objectNotes.define("exit-and-aisle-check-sheet", {
  kind: "record",
  words: {},
  title: "Exit and aisle check sheet",
  names: [/^exit and aisle check sheet$/i],
  what: "This sheet records whether people can reach and open each exit. Bangladesh Labour Rules 2015, rule 54(1), calls for at least two exits from a room where more than 20 people work.",
  work: {
    checks: [
      "Check the route from the work area all the way to each exit.",
      "Check that the door opens immediately from inside and stays unlocked during work.",
      "Check the marking on each additional fire escape. A clear sign alone tells you nothing about whether the door opens.",
    ],
  },
  sources: [
    exitLaw,
    {
      title:
        "Bangladesh Labour Rules 2015, rule 54(1), original Gazette, PDF page 24",
      url: "https://www.dpp.gov.bd/upload_file/gazettes/14079_83432.pdf#page=24",
      gives:
        "At least two exits for each room with more than 20 people working there, with free access from the workplace.",
    },
    {
      title: "UK Government, Fire safety risk assessment, five-step checklist",
      url: "https://www.gov.uk/government/publications/fire-safety-risk-assessment-5-step-checklist/fire-safety-risk-assessment-5-step-checklist-accessible",
      gives:
        "Checks for clear routes, easy opening of fire exits and visible exit signs.",
    },
  ],
});

objectNotes.define("incident-note", {
  kind: "record",
  words: {},
  title: "Incident note",
  names: [/^incident note$/i],
  what: "The guard records what happened and who was told. For a factory fire, section 80(1) of the Bangladesh Labour Act requires immediate alerts and a separate formal notice. The guard's note alone cannot meet those duties.",
  work: {
    checks: [
      "Record the date, time, event and person notified.",
      "For a fire, the factory must immediately alert the government, Fire Service, factory inspectorate and police station, and medical services if needed.",
      "The employer must also notify the inspector and labour office in writing or digitally within two working days of learning of the event.",
    ],
  },
  sources: [
    {
      title:
        "Bangladesh Labour Act 2006, section 80(1) and (2), consolidated Bangla text",
      url: "https://bdlaws.minlaw.gov.bd/act-952/section-29939.html?lang=en",
      gives:
        "Immediate alerts for a fire, formal notice to both authorities within two working days of becoming aware, and separate injury register provisions.",
    },
  ],
});
