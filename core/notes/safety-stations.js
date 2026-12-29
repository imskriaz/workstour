import { objectNotes } from "../object-notes.js";

const wash = {
  title:
    "Canadian Centre for Occupational Health and Safety, Emergency Showers and Eyewash Stations",
  url: "https://www.ccohs.ca/oshanswers/safety_haz/emer_showers.html",
  gives:
    "Eye and body first aid, personal bottles, self-contained units, ANSI flow, duration, access, water temperature and inspection guidance.",
};
const eyeSafety = [
  "Start rinsing immediately. Hold the lids open. Remove contact lenses as soon as you can without delaying the rinse.",
  "For a toxic splash, rinse with plenty of water for at least 15 minutes or until advanced care arrives. Get medical help promptly.",
  "Follow the chemical's first aid instructions in section 4 of its safety data sheet. Repeat the rinse if irritation persists.",
];
const access =
  "Check for a visible sign and a clear path on the same floor. Highly corrosive chemicals may need a closer station.";
const inspection =
  "Activate weekly and inspect fully each year. Record the checks and look for leaks, blocked outlets and low flow.";
const eyeFlow = {
  name: "Eyewash supply, ANSI guidance",
  value: "At least 1.5 L/min for at least 15 minutes",
  source: 0,
};
const eyeStudy = {
  course: "Chemical safety",
  principle:
    "Both eyes need a gentle flow at the same time. Cold water can make someone stop rinsing early. Hot water can injure the eyes.",
  question: {
    ask: "Does the supply time tell you when to stop rinsing?",
    answer:
      "It tells you how long the equipment must deliver water. Follow the first aid advice for the chemical and get medical help.",
  },
};

objectNotes.define("eye-wash-station", {
  kind: "emergency",
  words: { use: "Rinse", setup: "Supply" },
  title: "Eye-wash station",
  names: [
    /^eye-wash station( \((store|scour bay)\)|, (corridor|laboratory|waste))?$/i,
  ],
  what: "An eyewash station rinses a chemical splash from both eyes at once. The figures below are equipment guidelines.",
  work: {
    settings: [
      eyeFlow,
      {
        name: "Travel time, ANSI guidance",
        value: "Within 10 seconds",
        source: 0,
      },
      { name: "Tepid water, ANSI guidance", value: "16 to 38 °C", source: 0 },
    ],
    safety: eyeSafety,
    checks: [access, inspection],
  },
  study: eyeStudy,
  sources: [wash],
});

objectNotes.define("portable-eye-wash", {
  kind: "emergency",
  words: { use: "Rinse", setup: "Supply" },
  title: "Portable eye-wash station",
  names: [/^eye-wash station, portable$/i],
  what: "A self-contained eyewash supplies its own flushing fluid. The supply still has to last through a full rinse.",
  work: {
    safety: eyeSafety,
    settings: [eyeFlow],
    checks: [
      access,
      "Follow the maker's maintenance instructions. For a unit with a sealed bladder, check the expiry date and replace the bladder after use.",
    ],
  },
  study: eyeStudy,
  sources: [wash],
});

objectNotes.define("eye-wash-bucket", {
  kind: "emergency",
  words: { use: "Rinse", setup: "Supply" },
  title: "Eye-wash station with bucket and tap",
  names: [/^eye-wash station \(bucket and tap\)$/i],
  what: "The loom cluster shows a bucket and tap for rinsing. Its flow, duration and ability to rinse both eyes together are unverified.",
  work: {
    safety: eyeSafety,
    checks: [
      "Check whether both eyes can stay in a gentle stream with both hands free to hold the lids open.",
      "Compare the available supply with the eyewash guideline before relying on this arrangement.",
    ],
    settings: [eyeFlow],
  },
  sources: [wash],
});

objectNotes.define("eye-wash-bottle", {
  kind: "emergency",
  words: { use: "Rinse", setup: "Bottle" },
  title: "Eye-wash bottle",
  names: [/^eye-wash bottle$/i],
  what: "A personal eyewash bottle starts a rinse on the way to a full eyewash station.",
  work: {
    safety: [
      "Continue flushing at the station. A bottle alone cannot supply a full rinse.",
      ...eyeSafety,
    ],
    checks: ["Check the expiry date. Replace a single-use bottle once opened."],
  },
  sources: [wash],
});

objectNotes.define("safety-shower", {
  kind: "emergency",
  words: { use: "Rinse", setup: "Supply" },
  title: "Safety shower",
  names: [/^safety shower$/i],
  what: "A safety shower washes chemicals off the head and body. The force of its spray can injure eyes.",
  work: {
    safety: [
      "Brush dry powder off skin with a gloved hand or cloth. Start flushing immediately. Remove contaminated clothes without spreading the chemical.",
      "Follow the safety data sheet for the chemical. Get medical help promptly. Use an eyewash for the eyes.",
    ],
    checks: [
      access,
      inspection,
      "Check that water keeps running when you let go of the control.",
    ],
    settings: [
      {
        name: "Shower supply, ANSI guidance",
        value: "At least 75.7 L/min for at least 15 minutes",
        source: 0,
      },
    ],
  },
  sources: [wash],
});

const spillSources = [
  {
    title: "Illinois State University, USA, Chemical Spill Response",
    url: "https://ehs.illinoisstate.edu/health/management/chemical/",
    gives:
      "Training, site plans, isolation, evacuation and expert help for an unknown chemical or a spill beyond local capabilities.",
  },
  {
    title: "University of Utah, USA, Chemical Spill Clean-Up Procedure",
    url: "https://www.ehs.utah.edu/guidelines/chemical-spill-clean-up-procedure/",
    gives:
      "Warn others, check the safety data sheet, protect drains, apply compatible absorbent from the edges in, collect waste and report.",
  },
];
const spillWork = {
  safety: [
    "Warn people nearby and tell the supervisor. For an unknown chemical or a spill beyond your training, leave, keep others away and call the emergency team.",
    "Only trained staff should clean a spill covered by the site plan. Check the safety data sheet for protective gear and suitable materials.",
    "For a spill that can be absorbed safely, protect the drains. Spread the right absorbent from the edges towards the centre.",
    "Scoop the waste into a suitable container and arrange collection under the site plan.",
  ],
  checks: [
    "Check that the kit suits the chemicals in this area. Some absorbents fail with hydrofluoric acid.",
    "Check for protective gear, drain protection, a scoop and containers that seal.",
  ],
};

objectNotes.define("spill-kit", {
  kind: "emergency",
  words: { use: "Spills", setup: "Checks" },
  title: "Spill kit",
  names: [/^spill kit$/i],
  what: "A spill kit gives trained staff materials to contain and collect a chemical spill.",
  work: spillWork,
  sources: spillSources,
});

objectNotes.define("chemical-bund-and-spill-kit", {
  kind: "emergency",
  words: { use: "Spills", setup: "Checks" },
  title: "Chemical bund and spill kit",
  names: [/^chemical bund and spill kit$/i],
  what: "A bund is a barrier around containers that catches leaks. The kit holds supplies for trained staff to clean up a spill.",
  work: {
    ...spillWork,
    checks: [
      "Look for damage and accumulated rainwater. Check that any manual drain valve is normally closed.",
      "Keep chemicals that react with one another in separate bunds.",
      ...spillWork.checks,
    ],
    settings: [
      {
        name: "Bund capacity, UK HSE guidance",
        value: "110% of the largest tank or drum capacity",
        source: 2,
      },
    ],
  },
  study: {
    course: "Chemical storage",
    principle:
      "The container holds the chemical in normal use. The bund provides a second barrier if the container leaks.",
    question: {
      ask: "Why check a sound bund after rain?",
      answer:
        "Water takes up space meant for a leak. A full drum could empty into the bund and make it overflow.",
    },
  },
  sources: [
    ...spillSources,
    {
      title: "UK Health and Safety Executive, Secondary containment, Bunds",
      url: "https://www.hse.gov.uk/comah/sragtech/techmeascontain.htm",
      gives:
        "Largest container capacity times 110%, separate bunds for incompatible chemicals, inspection, drain valves and loss of space to rainwater.",
    },
  ],
});
