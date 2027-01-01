const esquireLab = {
  title: "Esquire Group, Bangladesh · Textile laboratory",
  url: "https://esquire.com.bd/laboratory/",
  supports:
    "Lists pH measurement and visual shade assessment equipment in a Bangladeshi textile laboratory.",
};

const dysinColour = {
  title: "Dysin, Bangladesh · Recipe prediction and sample development",
  url: "https://dysin.com/application-laboratory/",
  supports:
    "Describes instrumental shade measurement and computer-assisted colour management for lab-dip development in Bangladesh.",
};

const dysinFastness = {
  title: "Dysin, Bangladesh · Textile testing laboratory",
  url: "https://dysin.com/testing-laboratory/",
  supports:
    "Lists local testing services for colourfastness to light, crocking, washing, perspiration and heat sublimation.",
};

const localFastnessEquipment = {
  title: "Giant Technologies, Bangladesh · Textile test equipment",
  url: "https://giant-bd.com/textile-testing-equipment/",
  supports:
    "Lists locally offered test equipment for colourfastness to water, sea water, perspiration, washing and dry cleaning.",
};

const localChemistry = {
  title: "Bangladesh Accreditation Board · Hohenstein Bangladesh test scope",
  url: "https://www.hohenstein.com.bd/fileadmin/user_upload/Downloads/Accreditation/Testing/BAB_Hohenstein_Laboratories_Bangladesh_Limited_Accreditation_Scope.pdf",
  supports:
    "Identifies aqueous textile-extract pH and water-extractable formaldehyde as test activities within the published laboratory scope.",
};

const textilePH = {
  title: "ISO 3071 · Determination of pH of aqueous extract",
  url: "https://www.iso.org/standard/74203.html",
  supports:
    "Identifies an aqueous textile extract as the measurement specimen, distinguishing the result from a bath or surface reading.",
};

const textileColour = {
  title: "Datacolor · Sample measurement in digital colour communication",
  url: "https://www.datacolor.com/business-solutions/blog/sample-measurement-technique-digital-color-communication/",
  supports:
    "Explains how folds, backing, specimen rotation and replicate measurements affect textile colour readings.",
};

const visualColour = {
  title: "VeriVide · Best practice for visual colour assessment",
  url: "https://www.verivide.com/best-practice-for-visual-colour-assessment/",
  supports:
    "Describes controlled illumination, booth surroundings and sample presentation for visual comparison.",
};

const rubTest = {
  title: "ISO 105-X12 · Colourfastness to rubbing",
  url: "https://www.iso.org/standard/65207.html/",
  supports:
    "Defines resistance to colour transfer by rubbing and provides for tests with dry and wet rubbing cloths.",
};

const washTest = {
  title: "ISO 105-C06 · Domestic and commercial laundering",
  url: "https://committee.iso.org/standard/51276.html",
  supports:
    "Distinguishes laundering procedures and their assessment of specimen colour change and adjacent-fabric staining.",
};

const xenonTest = {
  title: "ISO 105-B02 · Xenon-arc light fastness",
  url: "https://www.iso.org/standard/65209.html",
  supports:
    "Identifies filtered xenon-arc exposure for assessing textile colourfastness to artificial light.",
};

const pressureRack = {
  title: "James Heal · Perspirometer and Incubator",
  url: "https://jamesheal.com/sites/default/files/brochures/2021-09/JH-Perspirometer-and-Incubator-Flyer.pdf#page=1",
  supports:
    "Shows the specimen plates and loading arrangement of a reference instrument for water, sea-water and perspiration tests.",
};

const phMeter = {
  principle:
    "The glass electrode and reference electrode develop a voltage related to hydrogen ion activity. The meter converts that voltage to pH using buffer measurements. In textile quality control, the result describes the prepared aqueous extract and depends on the extraction procedure as well as the instrument.",
  control:
    "Use fresh traceable buffers that bracket the expected pH and follow the method for extraction medium, sampling, temperature and equilibration. Carryover from a previous sample can shift a low-volume extract. Rinse the probe between solutions and investigate slow stabilisation or a failed check buffer before testing lots.",
  example:
    "One extract reads pH 6.5 and another reads 7.5. Because pH is logarithmic, the first has 10 times the hydrogen ion activity of the second. The difference alone cannot tell the dyehouse how much neutralising agent a batch needs because the solutions can have different buffering capacities.",
  handoff:
    "Record the specimen and lot identifiers, extraction procedure, buffer checks, temperature and measured pH. If the lot fails its buyer's limit, retain a representative sample and send the method and result together so quality staff can compare a repeat extraction on the same basis.",
  sources: [esquireLab, localChemistry, textilePH],
};

const reflectance = {
  principle:
    "A textile reflectance spectrophotometer measures the fraction of incident light returned by a swatch at successive wavelengths. Software combines that curve with a defined illuminant and standard observer to calculate colour coordinates. Keeping the curve enables comparison under additional viewing conditions when the measurement settings support it.",
  control:
    "Verify instrument calibration and use the same aperture, measurement geometry, ultraviolet setting, backing and fold thickness for the standard and trial. Align the face and control pile direction. On patterned or uneven fabric, take readings from defined comparable areas and retain the spread alongside the average.",
  example:
    "A trial differs from the standard by +0.6 in L*, −0.8 in a* and zero in b*. The CIELAB Euclidean difference ΔE*ab is √(0.6² + 0.8²) = 1.0. The trial is lighter and greener along the specified axes. A contract using ΔE00 requires its own calculation and tolerance.",
  handoff:
    "Send the lot and swatch identifiers, the standard revision, reflectance curves, measurement settings and the required colour-difference result. Pair them with visual observations in the agreed light booth if fluorescence, surface texture or a change of apparent match with lighting affects approval.",
  sources: [dysinColour, textileColour],
};

const shadeCabinet = {
  principle:
    "A shade assessment cabinet gives an observer a reproducible light source and neutral surroundings for comparing a specimen with an approved standard. A close match under simulated daylight can separate under a store illuminant when the two materials have different spectral reflectance curves. This behaviour is called illuminant metamerism.",
  control:
    "Use the illuminants and viewing geometry agreed for the order. Keep stray room illumination out of the booth and compare swatches of comparable size and orientation on the same background. Follow the supplier's lamp checks and replacement schedule because spectral output can change as lamps age.",
  example:
    "An illustrative order requires two front panels, two sleeves and one collar to be checked under D65 and TL84. That is 5 × 2 = 10 observations per garment assembly. A collar matching in D65 and differing in TL84 requires the second result to be retained with the daylight result.",
  handoff:
    "Record the substrate, specimen orientation, approved master, source used and direction of any shade difference. Transfer the result with the physical swatches to the colour team so a disagreement can be reproduced under the same illuminant.",
  sources: [esquireLab, visualColour],
};

const crockmeter = {
  principle:
    "The crockmeter moves a covered rubbing finger back and forth across a clamped textile. The controlled contact load, stroke and rubbing cloth make colour transfer comparable. The stain on the originally white test cloth is the result, while the test specimen supplies the colour.",
  control:
    "Fix the specimen flat and test the prescribed orientations. Use the method's finger and cloth, verify the stroke and load, and control water pickup for the wet cloth. Test dry and wet specimens separately because water can change the mobility of surface colour. Grade the prepared cloth using the specified staining reference.",
  example:
    "If the procedure specifies 10 complete reciprocations over a 104 mm stroke, the finger travels 10 × 2 × 104 mm, or 2.08 m. Counting one-way movements as complete reciprocations would give half the exposure. These figures illustrate the count and travel relationship.",
  handoff:
    "Report dry and wet grades with the method, cloth moisture condition, and specimen direction. Preserve each rubbed cloth separately. If transfer is concentrated over a printed motif or raised surface, retain that location so the print or finishing team can reproduce the result.",
  sources: [
    dysinFastness,
    rubTest,
    localFastnessEquipment,
    pressureRack,
    {
      title: "James Heal · CrockMaster operator guide",
      url: "https://customercare.pptgroup.com/hubfs/CrockMaster%20680%20-%20Operators%20Guide%20-%20English.pdf#page=4",
      supports:
        "Shows the specimen clamp and controlled rubbing finger and documents stroke and loading for a reference instrument.",
    },
  ],
};

const launderometer = {
  principle:
    "A wash-fastness tester rotates sealed pots in a controlled bath. Each pot exposes a textile and an adjacent material to the prescribed liquor, temperature and mechanical action. The test obtains two distinct results, the colour change of the original textile and the staining of the adjacent material.",
  control:
    "Select the contractual procedure before setting temperature, time, detergent, liquor volume and any mechanical action. Keep pot loading and sealing consistent. Grade each component of a multifibre strip separately because a dye can stain one fibre strongly while other fibres remain nearly clean.",
  example:
    "For a method variant requiring 150 mL per pot, eight specimens tested in separate pots require 8 × 150 mL = 1.20 L of prepared liquor, plus any amount allowed by the laboratory for dispensing loss. Dividing that volume between fewer pots would change the specimen exposure.",
  handoff:
    "Record the procedure option and the grades for colour change and each adjacent fibre. When a red specimen changes very little but stains a nylon stripe, send the separate outcomes to the dyehouse with the specimen and adjacent strip so corrective work addresses transfer.",
  sources: [dysinFastness, washTest],
};

const xenonCabinet = {
  principle:
    "A filtered xenon lamp produces controlled radiation that can cause photo-induced colour change. In an ISO 105-B02 procedure the fabric is exposed beside blue-wool references. Masking preserves an unexposed area for assessing the change, while the reference responses anchor the exposure.",
  control:
    "Use the specified filter system, reference set, specimen geometry and endpoint. Check irradiance, temperature and humidity according to the procedure. A masked light-fastness specimen and a daylight booth swatch serve different purposes because the first is deliberately exposed to cause a measurable change.",
  example:
    "If a radiometer holds an illustrative band irradiance of 40 W/m² for five hours, the radiant exposure in that band is 40 × 5 × 3,600 = 720,000 J/m², or 0.72 MJ/m². The number characterises the test exposure. It supplies neither the grade nor a prediction of outdoor service life.",
  handoff:
    "Report the lamp and filter configuration, method option, exposure endpoint and reference response with the specimen grade. Retain mounted specimens and keep exposure method with the result when comparing with a previous lot.",
  sources: [
    dysinFastness,
    xenonTest,
    {
      title: "James Heal · Laundering and lightfastness testing range",
      url: "https://www.jamesheal.com/sites/default/files/2023-01/Range__Laundering_Lightfastness_Testing-202301.pdf#page=2",
      supports:
        "Describes a reference xenon instrument with control of exposure conditions for light-fastness testing.",
    },
  ],
};

export const labColourGuides = {
  "pH meter": phMeter,
  "pH meter, teaching": phMeter,
  Spectrophotometer: reflectance,
  "Spectrophotometer, colour": reflectance,
  "Spectrophotometer, colour measurement": reflectance,
  "Spectrophotometer, colour teaching": reflectance,
  "Shade matching cabinet (light box)": shadeCabinet,
  "Colour matching light booth, D65 and TL84": shadeCabinet,
  "Colour matching cabinet": shadeCabinet,
  "Light box, daylight D65": shadeCabinet,
  "Light box, store lamp TL84": shadeCabinet,
  Crockmeter: crockmeter,
  "Crockmeter, rubbing fastness": crockmeter,
  "Crock meter (rubbing fastness)": crockmeter,
  "Wash fastness tester": launderometer,
  "Washing fastness tester, launder-ometer": launderometer,
  "Xenon arc light fastness cabinet": xenonCabinet,
  "Carbon-arc light fastness cabinet": xenonCabinet,
  "Light fastness cabinet": xenonCabinet,
};
