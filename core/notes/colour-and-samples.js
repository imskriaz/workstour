// Colour assessment: light booths and the spectrophotometer. The sample
// library and the extinguishers come with it.
import { objectNotes } from "../object-notes.js";
import "./colour-library.js";
import "./fire-extinguishers.js";

objectNotes.define("light-booth", {
  kind: "instrument",
  words: { use: "Compare", learn: "Causes" },
  title: "Colour matching light booth",
  names: [/^(light box|light booth)/i, /^(shade|colour) matching cabinet/i],
  what: "A cabinet with a neutral grey inside and several standard lamps, such as daylight D65 and the store lamp TL84. Fabric, lab dips and trims are compared by eye under one lamp after another, so a shade that matches under one light and not another is caught.",
  parts: [
    {
      name: "Grey viewing surround",
      does: "Painted a neutral grey so it does not tint what the eye sees.",
    },
    { name: "Daylight D65 lamps", does: "Give a standard average daylight." },
    { name: "Store light TL84 lamps", does: "Give the light of many shops." },
    { name: "UV lamp", does: "Shows the effect of optical brighteners." },
    {
      name: "Source selector",
      does: "Switches between lamps, in some models in a set order.",
    },
    {
      name: "Viewing table at 45 degrees",
      does: "An option that holds every sample at the same angle.",
    },
    {
      name: "Lamp hour counter",
      does: "Warns when a lamp is due for replacement.",
    },
  ],
  flow: {
    in: "Sample and standard",
    out: "Pass or fail on shade",
    steps: [
      {
        name: "Place",
        does: "Lay sample and standard side by side, pile facing one way.",
        part: "Viewing table at 45 degrees",
      },
      {
        name: "View daylight",
        does: "Compare under D65.",
        part: "Daylight D65 lamps",
      },
      {
        name: "Switch",
        does: "Compare again under the store lamp and others agreed.",
        part: "Source selector",
      },
      {
        name: "Decide",
        does: "Record the result and the light used.",
        part: "Grey viewing surround",
      },
    ],
  },
  work: {
    who: "A shade checker, lab technician or merchandiser with tested colour vision.",
    settings: [
      {
        name: "Viewing geometry",
        value: "lit at 0° and viewed at 45°, or the reverse",
        source: 0,
      },
      {
        name: "Surround",
        value: "neutral grey, Munsell N7 (or N5 on some)",
        source: 1,
      },
      {
        name: "Daylight lamp life (Datacolor D-CMB)",
        value: "2,500 hours, UV 500 hours",
        source: 2,
      },
    ],
    checks: [
      "Inside is clean and holds nothing but the samples.",
      "Lamps are within their hours.",
      "Samples are conditioned and pile or nap lies the same way.",
      "Buyer and factory use the same lamps and angle.",
    ],
    faults: [
      {
        sign: "Shade matches in one light, not in another",
        cause:
          "Metamerism: the two colours reflect light differently across the spectrum.",
        remedy:
          "Judge under all agreed lamps and have the dye recipe checked with a spectrophotometer.",
        source: 0,
      },
      {
        sign: "Colours look different from the buyer's",
        cause: "Different lamps, angle, surround or worn lamps.",
        remedy: "Agree the source and angle and replace lamps at their hours.",
        source: 2,
      },
    ],
  },
  study: {
    course: "Textile wet processing: colour measurement and matching",
    principle:
      "Colour is not a property of cloth alone. It depends on the light, the object and the eye. Two dyed fabrics can reflect different spectra and still look equal under one lamp, then differ under another. That is metamerism. A booth fixes the lamp, the angle and the grey surround so that people in different places judge alike.",
    question: {
      ask: "A lab dip matches in daylight but looks off in the shop. What is happening and what should be checked?",
      answer:
        "Metamerism. Check the dip under the store lamp the buyer names, such as TL84, and compare the reflectance curves of dip and standard.",
    },
  },
  sources: [
    {
      title: "AZoM: Visual color assessment, standard operating procedures",
      url: "https://www.azom.com/article.aspx?ArticleID=16212",
      gives:
        "Viewing geometry, grey surround, metamerism, clean booth, pile direction, observer checks.",
    },
    {
      title: "Datacolor ColorMatcher Light Booths data sheet",
      url: "https://www.datacolor.com/wp-content/uploads/2024/11/LightBooths-specsheet-EN.pdf",
      gives:
        "Lamp types, grey surround choices, 45° table, source sequencing, lamp timer.",
    },
    {
      title: "Datacolor D-CMB installation and operation",
      url: "https://www.datacolor.com/wp-content/uploads/2022/01/DataColor-DCMB-Installation-and-Operation.pdf",
      gives: "Lamp replacement hours and cleaning of the grey surface.",
    },
  ],
});

objectNotes.define("spectrophotometer", {
  kind: "instrument",
  words: { use: "Measure" },
  title: "Colour spectrophotometer",
  names: [/^spectrophotometer($|, colour)/i],
  what: "A bench instrument that lights a sample and measures how much light it reflects at each wavelength. Software turns the curve into colour numbers and the difference from a standard, so shade decisions do not rest on the eye alone. Dye labs use it for approvals and recipes.",
  parts: [
    {
      name: "Pulsed xenon lamps",
      does: "Flash the light used for the reading.",
    },
    {
      name: "Integrating sphere",
      does: "A white-lined ball that spreads the light evenly over the sample.",
    },
    {
      name: "Sample port and holder",
      does: "Hold the cloth flat against the opening.",
    },
    {
      name: "Sample viewer",
      does: "Lets the operator see the spot being measured.",
    },
    {
      name: "Diffraction grating",
      does: "Splits the reflected light into its wavelengths.",
    },
    { name: "Sensor array", does: "Measures the light in each band." },
    {
      name: "White calibration plate and zero box",
      does: "Set the top and bottom of the scale.",
    },
  ],
  flow: {
    in: "Fabric swatch",
    out: "Colour values and difference",
    steps: [
      {
        name: "Calibrate",
        does: "Do zero then white calibration.",
        part: "White calibration plate and zero box",
      },
      {
        name: "Position",
        does: "Place the sample flat over the port.",
        part: "Sample port and holder",
      },
      {
        name: "Flash",
        does: "The lamps light the sample inside the sphere.",
        part: "Pulsed xenon lamps",
      },
      {
        name: "Split",
        does: "The reflected light is spread into bands.",
        part: "Diffraction grating",
      },
      {
        name: "Read",
        does: "The sensor gives a reflectance curve to the software.",
        part: "Sensor array",
      },
    ],
  },
  work: {
    who: "A colour lab technician.",
    settings: [
      {
        name: "Wavelength range (Konica Minolta CM-3600A)",
        value: "360 to 740 nm in 10 nm steps",
        source: 0,
      },
      {
        name: "Geometry, reflectance",
        value: "di:8°, de:8°, gloss included and excluded together",
        source: 0,
      },
      { name: "Measured area", value: "25.4, 8 or 4 mm diameter", source: 0 },
      { name: "Sphere diameter", value: "152 mm", source: 0 },
      {
        name: "Time for a normal reading",
        value: "about 4 seconds",
        source: 0,
      },
    ],
    checks: [
      "White calibration regularly, ideally at 23 °C.",
      "White plate clean, unscratched and covered when not in use.",
      "Use the same aperture and settings for standard and sample.",
    ],
    faults: [
      {
        sign: "Readings drift from true values",
        cause:
          "White plate dirty or discoloured by light, or calibration at a different temperature.",
        remedy:
          "Wipe the plate as the manual says, keep it covered, recalibrate.",
        source: 1,
      },
    ],
  },
  study: {
    course: "Textile wet processing: colour measurement and matching",
    principle:
      "The instrument records reflectance across the visible spectrum. With a chosen lamp and observer this gives CIELAB values: L* is lightness, a* runs green to red and b* runs blue to yellow. The difference between standard and sample is their distance in this space. Modern tolerances often use CIEDE2000, which follows the eye more closely than the plain distance.",
    formula: {
      says: "ΔE*ab = √(ΔL*² + Δa*² + Δb*²)",
      where: [
        ["ΔL*", "sample minus standard, lightness"],
        ["Δa*", "sample minus standard, green to red"],
        ["Δb*", "sample minus standard, blue to yellow"],
      ],
      example:
        "Standard L* 52.0, a* 18.0, b* -6.0; sample 52.8, 17.4, -6.5. ΔL = 0.8, Δa = -0.6, Δb = -0.5. ΔE = √(0.64 + 0.36 + 0.25) = √1.25 = 1.12.",
      source: 2,
    },
    question: {
      ask: "Two samples have the same ΔE from the standard. Must they look equally wrong?",
      answer:
        "No. ΔE gives only the size. One may be lighter and the other redder, so read ΔL*, Δa* and Δb* too. The eye also does not treat all directions alike.",
    },
  },
  sources: [
    {
      title: "Konica Minolta CM-3600A/CM-3610A data sheet",
      url: "https://sensing.konicaminolta.us/wp-content/uploads/CM-3600A_CM-3610A_EN.pdf",
      gives:
        "Geometry, range, apertures, sphere, lamps, grating, sensor, sample viewer, reading time.",
    },
    {
      title: "Konica Minolta CM-3600A instruction manual",
      url: "https://sensing.konicaminolta.us/wp-content/uploads/cm-3600a_instruction_eng.pdf",
      gives:
        "Zero and white calibration, calibration temperature, care of the white plate.",
    },
    {
      title: "Wikipedia: Color difference",
      url: "https://en.wikipedia.org/wiki/Color_difference",
      gives: "CIE76 ΔE*ab formula.",
    },
    {
      title: "Konica Minolta: What is Delta E",
      url: "https://sensing.konicaminolta.eu/mi-en/colourblogtop/colour-blog/whatisdeltae",
      gives: "Meaning of L*, a*, b*, ΔE00 and checking more than one light.",
    },
  ],
});
