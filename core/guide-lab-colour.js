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
  url: "https://www.iso.org/standard/65207.html",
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

export const effluentPhGuide = {
  principle:
    "The meter measures the potential difference between a glass electrode in the wastewater and a reference electrode. Calibration against buffers relates that voltage to pH. A reading describes the hydrogen ion activity at the sampling point and time.",
  control:
    "A sample from the equalisation tank can differ from one at the treatment outlet. Temperature affects electrode response, and deposits on the glass can slow it. Sampling location, collection time and a check against a known buffer help distinguish a process change from measurement drift.",
  example:
    "Two hypothetical samples at the same temperature read pH 8.2 and 7.7. Hydrogen ion activity in the second is 10^(8.2 − 7.7) ≈ 3.16 times that in the first. The readings alone cannot predict the pH of a mixture because the samples may differ in buffering capacity.",
  handoff:
    "The treatment log pairs each result with its sample identifier, location, collection and measurement times, temperature and buffer check. A comparison with a continuous monitor also needs the monitor location and the matching time interval.",
  sources: [
    {
      title: "Roy and colleagues · Textile industrial effluents in Bangladesh",
      url: "https://www.banglajol.info/index.php/BJSIR/article/view/5187/4112#page=2",
      supports:
        "Reports glass-electrode pH measurements on textile wastewater samples and records temperature at collection.",
    },
    {
      title: "US EPA · Method 150.2, continuous pH monitoring",
      url: "https://www.epa.gov/sites/default/files/2015-08/documents/method_150-2_1982.pdf",
      supports:
        "Describes the electrode pair, representative flow and effects of deposits on sensor response. Its scope is continuous water and wastewater monitoring.",
    },
  ],
};

const reflectance = {
  principle:
    "A textile reflectance spectrophotometer measures the fraction of incident light returned by a swatch at successive wavelengths. Software combines that curve with a defined illuminant and standard observer to calculate colour coordinates. Keeping the curve enables comparison under additional viewing conditions when the measurement settings support it.",
  control:
    "Verify instrument calibration and use the same aperture, measurement geometry, ultraviolet setting, backing and fold thickness for the standard and trial. Align the face and control pile direction. On patterned or uneven fabric, take readings from defined comparable areas and retain the spread alongside the average.",
  example:
    "A trial differs from the standard by +0.6 in `L*`, −0.8 in `a*` and zero in `b*`. The CIELAB Euclidean difference `ΔE*ab` is √(0.6² + 0.8²) = 1.0. The trial is lighter and greener along the specified axes. A contract using `ΔE00` requires its own calculation and tolerance.",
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

const waterFastness = {
  principle:
    "Water can mobilise colour at the textile surface. After immersion, a pressure rack holds the damp specimen against adjacent fabric between plates. The original may change shade and the neighbouring fibres may pick up colour even when the original looks unchanged.",
  control:
    "The water quality, degree of wetting and pressure across the contact area influence transfer. A fold can interrupt contact and leave a pale patch in an otherwise stained stripe. Assessment after drying separates shade change from the darkening caused by wetting.",
  example:
    "For three specimens each paired with a six-fibre strip, the assessment yields 3 × 6 = 18 staining grades plus three colour-change grades. A single average would conceal which fibre picked up the most colour.",
  handoff:
    "The water-immersion report links each dried specimen to its own adjacent strip, fibre-by-fibre staining grades and original shade reference. The lot record keeps laundering results separate because detergent and agitation change the exposure.",
  sources: [
    localFastnessEquipment,
    pressureRack,
    {
      title: "ISO 105-E01 · Colour fastness to water",
      url: "https://www.iso.org/standard/57962.html",
      supports:
        "Defines the test as resistance of textile colour to immersion in water.",
    },
  ],
};

const seaWaterFastness = {
  principle:
    "The sea-water test exposes a textile and adjacent fabric to a specified salt solution. Dissolved ions can change the attraction between a dye and a fibre. The plates maintain contact while mobile colour can migrate from the specimen to the adjacent fabric.",
  control:
    "Solution identity matters even when the pressure rack and incubation conditions are shared with other tests. Fresh water, simulated sea water and chlorinated pool water represent different exposures. A paired comparison needs equivalent specimens and matching adjacent fibres.",
  example:
    "In a paired study, four of six sea-water specimens stain a nylon stripe below an illustrative buyer grade of 4. Only one of six fresh-water specimens does so. The difference is (4 − 1) ÷ 6 × 100 = 50 percentage points in this small sample.",
  handoff:
    "The report associates the sea-water method and solution batch with each specimen, colour-change grade and staining result. A comparison with fresh water retains the paired specimen numbers so a difference can be traced to the same area of cloth.",
  sources: [
    localFastnessEquipment,
    pressureRack,
    {
      title: "ISO 105-E02 · Colour fastness to sea water",
      url: "https://www.iso.org/standard/52231.html",
      supports:
        "Identifies immersion in sea water as the exposure used to assess colour resistance.",
    },
  ],
};

const perspirationFastness = {
  principle:
    "Artificial perspiration exposes matched specimens to acidic and alkaline conditions separately. Changes in acidity can alter the electrical charge of dye or fibre groups. Close contact under pressure allows released colour to stain neighbouring fibres during incubation.",
  control:
    "Separate plates and clearly identified test assemblies preserve the two exposure conditions. Residual solution from the other condition could change the pH. Each dried assembly gives a colour-change result and a staining result for each adjacent fibre.",
  example:
    "Two garment panels in each of three shades give 2 × 3 = 6 panel and shade combinations. Testing each in both acidic and alkaline media requires 6 × 2 = 12 separate assemblies before any repeat tests.",
  handoff:
    "The garment report keeps the acidic and alkaline results side by side for each panel. If only the alkaline specimen stains a lining fibre, the two retained strips show which condition produced the transfer.",
  sources: [
    localFastnessEquipment,
    pressureRack,
    {
      title: "ISO 105-E04 · Colour fastness to perspiration",
      url: "https://www.iso.org/standard/57973.html",
      supports:
        "Defines the purpose of assessing textile colour resistance to human perspiration.",
    },
  ],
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

const lampOutput = {
  title: "Q-Lab · Controlled irradiance in laboratory testing",
  url: "https://www.q-lab.com/sites/default/files/Technical%20Bulletins/LU-8010_Controlled_Irradiance_in_Testing_Technical_Bulletin.pdf#page=2",
  supports:
    "Compares the spectral output of exposure sources and explains how consumption of carbon rods affects irradiance.",
};

const carbonArcCabinet = {
  principle:
    "An electric arc between carbon electrodes emits intense light. In an enclosed carbon-arc tester, light passes through the enclosing globe before reaching the textile. The spectrum reaching the sample influences which colourants fade and how quickly they change.",
  control:
    "Carbon rods are consumed as the arc burns. Variations in lamp output and in the transmission of the globe can affect repeatability. AATCC TM16.2 distinguishes continuous exposure from alternating light and dark periods, so elapsed time alone is ambiguous.",
  example:
    "An illustrative exposure log contains four cycles of three hours in light followed by one hour in darkness. The cabinet elapsed time is 4 × 4 = 16 hours. The specimen receives 4 × 3 = 12 hours of light, or 75% of the elapsed time.",
  handoff:
    "The exposure record links the specimen grade to the carbon-arc method option, lamp history and duration of light and dark periods. Any prediction of service life needs independent evidence relating that exposure to use.",
  sources: [
    {
      ...dysinFastness,
      supports:
        "Documents light-fastness testing in Bangladesh using a xenon instrument. It establishes the local testing context only. The carbon-arc equipment remains unconfirmed.",
    },
    {
      title: "AATCC TM16.2 · Colourfastness to light by carbon arc",
      url: "https://members.aatcc.org/store/tm16-2/958/",
      supports:
        "Identifies enclosed carbon-arc options for continuous light or alternating periods of light and darkness.",
    },
    lampOutput,
  ],
};

const lightFastnessCabinet = {
  principle:
    "A light-fastness cabinet exposes a textile to radiation over time. Colourants absorb particular wavelengths, and the absorbed energy can alter their molecular structure. A comparison with an unexposed portion or matching control reveals the colour change.",
  control:
    "The cabinet name leaves the light source unspecified. The lamp, filters, exposure band and method determine which results can be compared. Two sources can deliver equal total energy with different distributions across wavelengths and produce different fading.",
  example:
    "Suppose a specimen receives 25 W/m² for two hours and 20 W/m² for another three hours in the same measured band. Exposure is (25 × 2) + (20 × 3) = 110 Wh/m². The colour-change grade still requires an assessment of the textile.",
  handoff:
    "The report pairs the specimen and comparison sample with the recorded source type, method, exposure and assessment. Where lamp identity is missing, the result remains unassigned to a specific lamp method.",
  sources: [
    dysinFastness,
    {
      title: "AATCC · Everything the Light Touches Can Fade",
      url: "https://www.aatcc.org/news-read/insights/everything-the-light-touches-can-fade",
      supports:
        "Distinguishes outdoor, carbon-arc and xenon-arc light-fastness methods by their exposure source.",
    },
    lampOutput,
  ],
};

export const labColourGuides = {
  "pH meter": phMeter,
  "pH meter, teaching": phMeter,
  "Effluent pH meter": effluentPhGuide,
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
  "Water fastness tester": waterFastness,
  "Sea water fastness tester": seaWaterFastness,
  "Perspiration fastness tester": perspirationFastness,
  "Xenon arc light fastness cabinet": xenonCabinet,
  "Carbon-arc light fastness cabinet": carbonArcCabinet,
  "Light fastness cabinet": lightFastnessCabinet,
};
