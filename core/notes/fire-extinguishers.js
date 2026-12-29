// The two portable extinguishers found on the floors.
import { objectNotes } from "../object-notes.js";

const osha = {
  title: "OSHA 1910.157: Portable fire extinguishers",
  url: "https://www.osha.gov/laws-regs/regulations/standardnumber/1910/1910.157",
  gives:
    "Monthly visual check, yearly maintenance with record, hydrostatic test intervals, training, access.",
};
const use = {
  title: "OSHA eTool: Using portable fire extinguishers",
  url: "https://www.osha.gov/etools/evacuation-plans-procedures/emergency-standards/portable-extinguishers/use",
  gives:
    "Alarm first, escape route, small fires only, pull, aim, squeeze, sweep, cold CO2 horn.",
};
const types = {
  title: "Surrey Fire and Rescue: Extinguishers and fire blankets",
  url: "https://www.surreycc.gov.uk/community/fire-and-rescue/businesses/equipment/extinguishers-and-fire-blankets",
  gives: "Fire types, label colours and limits of CO2 and dry powder.",
};
const fpa = {
  title: "Fire Protection Association: How to use a fire extinguisher",
  url: "https://www.thefpa.co.uk/news/fire-safety-advice-and-guidance/how-to-use-a-fire-extinguisher-",
  gives: "Stand-back distances, freeze burn, powder indoors, reignition.",
};
const daily = {
  title: "The Daily Star (Bangladesh): Choosing the right fire extinguisher",
  url: "https://www.thedailystar.net/tech-startup/news/choosing-the-right-fire-extinguisher-and-how-use-them-3557721",
  gives:
    "Fire classes, label colours, CO2 leaves no residue, small fires only.",
};
const checks = [
  "In its marked place, easy to reach, pin and seal in place.",
  "Looked at every month and serviced every year, with the date recorded.",
];
const steps = [
  "Raise the alarm first. Fight only a small fire, with a clear way out behind you.",
  "Leave if the extinguisher empties or the fire grows.",
];

objectNotes.define("extinguisher-co2", {
  kind: "emergency",
  title: "Fire extinguisher, carbon dioxide",
  names: [/^fire extinguisher(, co2| \(co2\))/i],
  what: "A heavy steel cylinder of carbon dioxide with a black label and a discharge horn. It is for fires in electrical equipment and in burning liquids. It smothers the fire by pushing oxygen away and leaves no residue.",
  flow: {
    in: "A small fire, alarm raised",
    steps: [
      {
        name: "Pull",
        does: "Stand back about 1 to 3 m and pull the pin. The seal breaks.",
        part: "Safety pin and seal",
      },
      {
        name: "Aim",
        does: "Point it at the base of the flames, not at the smoke.",
        part: "Discharge horn",
      },
      {
        name: "Squeeze",
        does: "Press the handle slowly and evenly.",
        part: "Squeeze handle",
      },
      {
        name: "Sweep",
        does: "Move from side to side across the base until the fire is out.",
        part: "Discharge horn",
      },
      {
        name: "Watch",
        does: "Stay and watch the place: the fire can start again. If it does, repeat or leave.",
      },
    ],
    out: "Fire out, place watched",
  },
  parts: [
    { name: "Cylinder", does: "Holds the carbon dioxide under pressure." },
    { name: "Safety pin and seal", does: "Stop accidental discharge." },
    { name: "Squeeze handle", does: "Opens the valve." },
    {
      name: "Discharge horn",
      does: "Directs the gas. It becomes extremely cold.",
    },
  ],
  work: {
    who: "Trained staff.",
    settings: [
      { name: "Stand back", value: "about 1 to 3 m from the fire", source: 2 },
      {
        name: "Pressure test of the cylinder (OSHA)",
        value: "every 5 years",
        source: 0,
      },
    ],
    checks,
    safety: [
      ...steps,
      "Do not hold the horn: it can cause a freeze burn.",
      "For electrical fires, switch off the power first if it is safe.",
    ],
  },
  study: {
    course: "Industrial safety: fire",
    principle:
      "A fire needs fuel, heat and oxygen. Carbon dioxide takes away oxygen at the flame. Watch the place afterwards, as a fire can start again. Pull the pin, aim at the base, squeeze and sweep.",
    question: {
      ask: "Why is CO2 chosen for a server or control panel?",
      answer: "It leaves no residue, so it spares the equipment.",
    },
  },
  sources: [osha, use, fpa, types, daily],
});

objectNotes.define("extinguisher-dry-powder", {
  kind: "emergency",
  title: "Fire extinguisher, dry powder",
  names: [/^fire extinguisher(, dry powder| \(dry powder\))/i],
  what: "A cylinder of fine powder with a blue label, the general purpose type. It works on ordinary solids such as cloth, paper and wood, on burning liquids and gases, and on electrical fires up to 1,000 volts.",
  flow: {
    in: "A small fire, alarm raised",
    steps: [
      {
        name: "Pull",
        does: "Stand back about 5 to 7 m and pull the pin. The seal breaks.",
        part: "Safety pin and seal",
      },
      {
        name: "Aim",
        does: "Point it at the base of the flames, not at the smoke.",
        part: "Hose and nozzle",
      },
      {
        name: "Squeeze",
        does: "Press the handle slowly and evenly.",
        part: "Squeeze handle",
      },
      {
        name: "Sweep",
        does: "Move from side to side across the base until the fire is out.",
        part: "Hose and nozzle",
      },
      {
        name: "Watch",
        does: "Stay and watch the place: the fire can start again. If it does, repeat or leave.",
      },
    ],
    out: "Fire out, place watched",
  },
  parts: [
    {
      name: "Cylinder",
      does: "Holds the powder and the gas that drives it out.",
    },
    { name: "Safety pin and seal", does: "Stop accidental discharge." },
    { name: "Squeeze handle", does: "Opens the valve." },
    {
      name: "Hose and nozzle",
      does: "Aim the powder at the base of the fire.",
    },
  ],
  work: {
    who: "Trained staff.",
    settings: [
      { name: "Stand back", value: "about 5 to 7 m from the fire", source: 2 },
      { name: "Electrical equipment", value: "up to 1,000 V only", source: 3 },
    ],
    checks,
    safety: [
      ...steps,
      "Not for cooking oil fires or electrical equipment above 1,000 V.",
      "Indoors the powder cloud can blind and irritate breathing.",
    ],
  },
  study: {
    course: "Industrial safety: fire",
    principle:
      "Dry powder knocks down flames fast over wide classes of fire, but a liquid fire can light again once the powder settles. Pull the pin, aim at the base, squeeze and sweep, then watch.",
    question: {
      ask: "Why keep watching after the flames are out?",
      answer:
        "The fire can reignite once the powder settles. If it does and you cannot control it, leave.",
    },
  },
  sources: [osha, use, fpa, types, daily],
});
