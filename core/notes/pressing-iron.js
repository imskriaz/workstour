// The steam iron of the sample and pressing tables.
import { objectNotes } from "../object-notes.js";

objectNotes.define("steam-iron", {
  kind: "machine",
  words: { use: "Press" },
  title: "Steam iron",
  names: [/^pressing iron, steam/i],
  what: "A hand iron heated by electricity and fed with steam from a separate boiler. It is used on a pressing table to flatten seams, fold hems and finish samples and garments. The operator sets the soleplate temperature for the fibre and presses a thumb switch for steam.",
  parts: [
    { name: "Soleplate", does: "Gives heat and pressure to the cloth." },
    {
      name: "Temperature knob",
      does: "Under the handle. Sets the soleplate temperature.",
    },
    {
      name: "Steam switch in handle",
      does: "Releases steam while pressed by the thumb.",
    },
    { name: "Steam hose", does: "Brings steam from the boiler." },
    {
      name: "Power cable and plug",
      does: "Feed the heater and the steam switch.",
    },
    { name: "Iron rest", does: "The safe place to put the hot iron down." },
  ],
  flow: {
    in: "Creased or unset garment part",
    out: "Flat, set part",
    steps: [
      {
        name: "Set heat",
        does: "Turn the knob to suit the fabric.",
        part: "Temperature knob",
      },
      {
        name: "Clear water",
        does: "Blow steam off the cloth to remove water in the hose.",
        part: "Steam hose",
      },
      {
        name: "Steam",
        does: "Short bursts of steam soften the fibres.",
        part: "Steam switch in handle",
      },
      {
        name: "Press",
        does: "Heat and weight flatten and set the cloth.",
        part: "Soleplate",
      },
    ],
  },
  work: {
    who: "A pressing operator or sample maker.",
    settings: [
      {
        name: "Soleplate temperature (VEIT 2129)",
        value: "dial 110 to 220 °C, each position ±15 °C",
        source: 0,
      },
      {
        name: "Steam pressure from the boiler",
        value: "not over 5 bar",
        source: 0,
      },
      { name: "Heating-up time", value: "about 4 minutes", source: 0 },
      {
        name: "Care label, one, two, three dots",
        value: "about 110, 150 and 200 °C at most",
        source: 1,
      },
    ],
    checks: [
      "Read the care label or test a scrap before pressing.",
      "Release steam first at the start and after a break over 5 minutes, to clear water.",
      "Look at the cable and steam hose for damage.",
      "Clean the cold, unplugged soleplate every day.",
    ],
    faults: [
      {
        sign: "Water spits or spots the cloth",
        cause:
          "Water has collected in the steam hose, more so at low temperature.",
        remedy: "Blow the steam off away from the cloth before pressing.",
        source: 0,
      },
      {
        sign: "Shine, colour change or melting",
        cause: "Too much heat for the fibre.",
        remedy:
          "Lower the temperature, or fit an anti-shine soleplate to cut contact heat.",
        source: 2,
      },
      {
        sign: "Poor finish though steaming",
        cause: "Too much steam in the garment.",
        remedy: "Use short bursts with pauses.",
        source: 0,
      },
    ],
    safety: [
      "Hold by the handle only and put it down only on its rest.",
      "Never point the steam at a person or reach into the jet.",
      "Do not leave it connected and unattended.",
      "Unplug the cable and steam line before opening; only trained staff repair it.",
    ],
  },
  study: {
    course: "Apparel manufacturing: garment finishing and pressing",
    principle:
      "Pressing uses heat, moisture and pressure for a short time. Steam carries heat and water into the cloth and lets fibres move into a new shape; the hot plate and weight hold that shape while it dries and cools. Each fibre has a limit: too much heat melts, shines or discolours cloth and can shrink sewing thread so that seams pucker.",
    question: {
      ask: "A label shows an iron with one dot. What should the presser do?",
      answer:
        "Keep the soleplate at 110 °C at most and work without steam, using a press cloth on fabric that shines or marks easily.",
    },
  },
  sources: [
    {
      title: "VEIT Iron 2129 Operating Instructions",
      url: "https://www.silmaq.com.br/wp-content/uploads/2025/12/TD2129_i_900W_20200302.pdf",
      gives:
        "Temperatures, steam pressure limit, heating time, steam use, care and warnings.",
    },
    {
      title: "Wikipedia: Laundry symbol",
      url: "https://en.wikipedia.org/wiki/Laundry_symbol",
      gives: "Ironing dots and their maximum soleplate temperatures.",
    },
    {
      title: "Amann: Ironing",
      url: "https://www.amann.com/knowledgehub/amann-wiki/care/ironing/",
      gives:
        "Too much heat causes shine, melting or colour change; thread shrinkage puckers seams.",
    },
    {
      title: "GINETEX: Textile care symbols",
      url: "https://www.ginetex.net/userfiles/files/Textile_care_symbols_en.pdf",
      gives:
        "At the one dot, 110 °C setting, work without steam; press cloth for sensitive pieces.",
    },
  ],
});
