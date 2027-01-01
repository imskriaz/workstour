const gazipurMeltSpinning = {
  title: "Nice Synthetic Yarn Mills, polyester spinning in Gazipur",
  url: "https://nicesynthetic.com/mill/",
  supports:
    "The mill describes extrusion, filtration and metering to spinning positions, followed by air quenching, finish application, heated godets and winding.",
};

const meltSpinningReview = {
  title: "Hufenus and colleagues, Melt-Spun Fibers for Textile Applications",
  url: "https://www.mdpi.com/1996-1944/13/19/4298",
  supports:
    "Section 4 explains the screw extruder, melt pump, spin pack, quench, spin finish and godet drawing, including their effects on filament formation.",
};

const meltSpinningSources = [gazipurMeltSpinning, meltSpinningReview];

const finishSources = [
  gazipurMeltSpinning,
  {
    title: "UNIDO, melt spinning and finish application study",
    url: "https://downloads.unido.org/ot/46/90/4690171/00001-10000_08131.pdf#page=92",
    supports:
      "Describes a ceramic kiss roll applying spin finish between quenching and the godets.",
  },
];

const texturingSources = [
  {
    title: "Bangladesh Textile Today, Modern's filament yarn operations",
    url: "https://textiletoday.com.bd/storage/uploads/2024/11/emagazines/ST_November_2024.pdf#page=5",
    supports:
      "Identifies draw-textured yarn from Modern Poly Industries and Barmag's role in the Modern Syntex project.",
  },
  {
    title: "Oerlikon Barmag, eAFK Big V Multispindle texturing reference",
    url: "https://www.oerlikon.com/ecoma/files/PR_Oerlikon_Barmag_high-titer_concept_en.pdf?download=1#page=2",
    supports:
      "Documents simultaneous drawing and crimping and distinguishes 576 texturing positions from 288 take-up positions on this reference variant.",
  },
];

const yarnTestSources = [
  {
    title: "Nice Synthetic Yarn Mills, filament-yarn quality in Gazipur",
    url: "https://nicesynthetic.com/quality/",
    supports:
      "Lists denier, tenacity and elongation among the mill's reported lot properties.",
  },
  {
    title: "ISO 2062, single-end tensile testing of yarn from packages",
    url: "https://www.iso.org/standard/45642.html",
    supports:
      "Defines the constant-rate-of-extension method for breaking force and elongation at break on yarn from packages.",
  },
];

const pilotSources = [
  {
    title: "BGMEA University of Fashion & Technology, textile research lab",
    url: "https://buftnew.buft.edu.bd/infrastructure-facilities",
    supports:
      "Lists a melt-spinning machine in the Bangladesh university's textile research lab.",
  },
  {
    title: "North Carolina State University, Fiber and Polymer Science Lab",
    url: "https://thenonwovensinstitute.com/fiber-polymer-science-lab/",
    supports:
      "Describes pilot melt spinning for polymer trials and lab measurements for filament size, cross section and denier.",
  },
];

const karnaphuliRayon = {
  title: "BUET, Bangladesh's former Karnaphuli Rayon Complex",
  url: "https://banglajol.info/index.php/CERB/article/view/3207/2933#page=1",
  supports:
    "Records historic filament and staple rayon production, carbon disulphide handling and the complex's closure.",
};

const viscoseProcess = {
  title: "European Commission, Polymers BREF, viscose fibre process",
  url: "https://emis.vito.be/sites/emis/files/pages/1142/2012/BREF_polPOLYMERS_bref_0807.pdf#page=200",
  supports:
    "Chapter 11 traces pulp alkalisation and pressing, ageing, dissolution, filtration, wet spinning and separate filament and staple after-treatment routes.",
};

const viscoseSources = [karnaphuliRayon, viscoseProcess];

const scrubberSources = [
  karnaphuliRayon,
  {
    title: "European Commission, Polymers BREF, viscose exhaust streams",
    url: "https://emis.vito.be/sites/emis/files/pages/1142/2012/BREF_polPOLYMERS_bref_0807.pdf#page=267",
    supports:
      "Section 12.7.3.1 illustrates wet scrubbing for hydrogen sulphide upstream of a separate carbon disulphide adsorption stage.",
  },
];

const spinBathRecoverySources = [
  karnaphuliRayon,
  {
    title:
      "European Commission, Polymers BREF, spinning-bath sulphate recovery",
    url: "https://emis.vito.be/sites/emis/files/pages/1142/2012/BREF_polPOLYMERS_bref_0807.pdf#page=271",
    supports:
      "Section 12.7.5 describes evaporation and crystallisation for sodium sulphate recovery from a viscose spinning bath.",
  },
];

const solventRecoverySources = [
  karnaphuliRayon,
  {
    title: "European Commission, Polymers BREF, carbon disulphide condensation",
    url: "https://emis.vito.be/sites/emis/files/pages/1142/2012/BREF_polPOLYMERS_bref_0807.pdf#page=266",
    supports:
      "Section 12.7.2 documents condensation and separation of carbon disulphide from captured spinning-line vapour for recovery.",
  },
];

const juteStudy = {
  title:
    "Bangladesh Journal of Scientific and Industrial Research, jute carding study",
  url: "https://www.banglajol.info/index.php/BJSIR/article/download/9034/6653#page=2",
  supports:
    "Documents fluted-roller softening with emulsion, hand-fed breaker and finisher carding, screw-driven gill fallers and apron-draft flyer spinning.",
};

const juteTraining = {
  title: "PSS Central Institute of Vocational Education, Jute Products Artisan",
  url: "https://www.psscive.ac.in/storage/uploads/textbooks/pdf/english/jute-products-artisan-new-25-job-role-english-class-11.pdf#page=43",
  supports:
    "Figure 2.10 traces softening, breaker and finisher cards, successive gill drawing passages and flyer spinning.",
};

const juteSources = [juteStudy, juteTraining];

const twineSources = [
  {
    title: "The Jute Fibers BD, jute yarn and twine specifications",
    url: "https://www.thejutefibersbd.com/jute-yarn/",
    supports:
      "Lists single and multiple plies, winding formats and package types for Bangladesh jute twine.",
  },
  {
    title: "Mahesh Twisto Tech, MTP/BW jute yarn rewinder",
    url: "https://www.maheshengineers.com/bobbin-winder-mtp-bw.html",
    supports:
      "Documents flanged bobbin winding for jute yarn and identifies individual traverse and torque control.",
  },
];

const humidificationSources = [
  {
    title: "Jute spinning humidity study, Sylhet and Kolkata research teams",
    url: "https://www.textiletechnicals.com/journal/details/the-influence-of-humidity-control-on-jute-yarn-quality-a-path-toward-sustainability",
    supports:
      "Describes temperature and relative humidity measurements near jute spinning frames, with yarn moisture, break counts and tensile results.",
  },
  {
    title: "Gloster, humidification at an Indian jute mill",
    url: "https://www.glosterjute.com/assets/pdf/sustainability/sustainabilityreport_1213.pdf#page=88",
    supports:
      "Documents a room-air humidification plant and an additional installation serving the mill's apron-draft spinning section.",
  },
];

const guide = (principle, control, example, handoff, sources) => ({
  principle,
  control,
  example,
  handoff,
  sources,
});

export const processSpinningGuides = {
  Extruder: guide(
    "A screw extruder heats, mixes and pressurises polymer chips into a continuous melt. It supplies the downstream metering pump, which controls the flow to the spin pack.",
    "Melt temperature, pressure and motor load describe material conditions at the extruder. A rising pressure drop across the filter at comparable flow is consistent with filter loading.",
    "For an illustrative 120 kg/h feed with 116 kg/h on packages and 3 kg/h recorded as waste, 1 kg/h remains to be explained by material held in the line or measurement differences.",
    "The spin beam receives the melt. The polymer lot, feed history, pressure trend and filter status connect the melt to the yarn packages produced.",
    meltSpinningSources,
  ),
  "Spin beam with metering pumps": guide(
    "A heated spin beam distributes polymer melt to positions through metering pumps. Each pump delivers a repeatable flow to its spin pack so neighbouring filaments receive comparable mass per unit time.",
    "Position-by-position denier helps distinguish a fault confined to one pump, pack or spinneret from a disturbance in the common melt supply. Flow and take-up speed both affect denier.",
    "At a hypothetical 3,600 m/min take-up speed, a position delivering 40 g/min produces 100 denier. With speed held constant, 38 g/min produces 95 denier.",
    "The extruded strands enter the quench chamber. The pump position, melt lot and pack identifier follow the yarn to its wound package and test sample.",
    meltSpinningSources,
  ),
  "Quench chamber": guide(
    "A quench chamber cools freshly extruded filaments below the spinneret. In an air-quench line, the airflow profile affects where the filaments solidify and how readily they draw later.",
    "Air temperature and velocity measured across the chamber can reveal uneven cooling that a single average conceals. Position-matched yarn samples show whether the same pattern appears in the product.",
    "At two illustrative chamber positions, readings of 19°C and 21°C average 20°C with a 2°C spread. The spread is the useful quantity when investigating a fault confined to one side.",
    "The solidified filaments proceed to the finish applicator. Logged quench conditions and the corresponding package positions support quality review.",
    meltSpinningSources,
  ),
  "Take-up godets": guide(
    "Take-up godets pull solidified filaments at a controlled surface speed and establish the line tension before winding. The speed ratio between stages contributes to yarn orientation and final linear density.",
    "The ratio of downstream to upstream surface speed describes nominal draw. Actual filament speed can differ from roll surface speed when the yarn slips.",
    "An illustrative yarn moving at 2,000 m/min before drawing and 3,000 m/min after drawing has a draw ratio of 1.5. At steady mass flow, a 150-denier feed would yield 100 denier.",
    "Drawn yarn goes to intermingling and winding where the line includes those stages. Godet speed and position records can be matched to package denier and tensile results.",
    meltSpinningSources,
  ),
  "Spin finish applicator (kiss roll)": guide(
    "A kiss roll transfers a measured spin-finish film to filaments after quenching. The finish reduces static and fibre-on-metal friction and supports stable downstream handling.",
    "The yarn grazes the wetted roll. Finish concentration and contact uniformity affect the dry add-on, which can differ between positions even when the supply batch is the same.",
    "An illustrative sample with 0.6 g dry finish on 100 g dry fibre has 0.6% add-on on a dry-fibre basis.",
    "Finished filaments enter the godets. The finish batch and position-level add-on test follow the yarn to winding and later quality checks.",
    finishSources,
  ),
  "Draw-texturing machine (eAFK type, 288 positions in use)": guide(
    "Draw-texturing stretches partially oriented yarn and heat-sets a temporary twist. The friction discs generate false twist, which unwinds downstream and leaves crimp in the filaments.",
    "Position-level crimp, shrinkage and break data help investigate local variation. The register lists 288 positions in use. The cited eAFK variant uses 288 take-up positions, a separate reference count.",
    "A hypothetical feed speed of 640 m/min and delivery speed of 800 m/min give a nominal draw ratio of 800 ÷ 640 = 1.25.",
    "Textured yarn winds onto packages. The original feed lot, texturing position and crimp or shrinkage results link each package to quality release.",
    texturingSources,
  ),
  "Denier and tenacity tester": guide(
    "Denier is yarn mass in grams per 9,000 metres. The tensile test measures a separate length of yarn to find breaking force, and tenacity divides that force by the yarn's linear density.",
    "Specimen conditioning, gauge length and test method matter when comparing tensile results. A break at the clamp can indicate a specimen or gripping problem.",
    "A 9 m sample weighing 0.100 g is 100 denier, or 11.11 tex. A breaking force of 1.8 N is 180 cN, giving about 16.2 cN/tex.",
    "Quality receives both measurements with the lot, package and spinning position. This lets production trace a failed result to the affected material.",
    yarnTestSources,
  ),
  "Pilot melt spinner": guide(
    "A pilot melt spinner reproduces the melt-spinning principle on a small trial lot. It melts a measured polymer charge, meters it through a pack, quenches the filaments and collects a sample for process development.",
    "Polymer grade, drying history, trial conditions and test conditioning define what can be compared. A pilot run tests spinnability and filament properties at small scale.",
    "A teaching trial consumes 2.0 kg and yields 1.6 kg of collected yarn in 20 minutes. The collected rate is 80 g/min and the yarn yield is 80% by mass.",
    "Labelled trial samples go to laboratory characterisation. The sample map, polymer lot and trial conditions accompany the report used to decide whether to schedule a larger trial.",
    pilotSources,
  ),
  "Steeping press": guide(
    "Steeping converts purified pulp into alkali cellulose. Pressing removes excess liquor, leaving a wet solid that can be broken up for ageing.",
    "The ratio of pressed mass to starting dry pulp describes how much mass remains after pressing. Composition measurements distinguish retained liquor from cellulose solids.",
    "An illustrative dry pulp mass of 100 kg and wet pressed mass of 280 kg yield a press ratio of 2.8 kg wet pressed material per kilogram of dry pulp.",
    "The pressed material goes to shredding and ageing. The pulp batch identifier and pressed-mass and composition records follow it.",
    viscoseSources,
  ),
  "Ageing vessel": guide(
    "In ageing, controlled oxidation shortens cellulose chains in the pressed alkali cellulose. Chain length influences the viscosity of the dope formed later.",
    "Degree of polymerisation describes average chain length. A viscosity measurement can serve as an indirect indicator when sample preparation and test conditions are consistent.",
    "In a teaching example, average chain length falls from 800 to 600 repeat units. The degree of polymerisation has fallen by 200 ÷ 800 = 25%.",
    "The aged alkali cellulose goes to xanthation with its batch identifier and laboratory result. Later ripening applies to the dissolved dope.",
    viscoseSources,
  ),
  "Xanthation vessel": guide(
    "Xanthation converts alkali cellulose into cellulose xanthate, a derivative soluble in dilute alkali. The viscose route uses carbon disulphide in this enclosed stage.",
    "A laboratory result can describe the extent of cellulose substitution. Vapour monitoring serves a different purpose because it measures potential loss of containment.",
    "If 9 of 12 historical batch records contain both a laboratory result and a linked vapour-monitoring record, 9 ÷ 12 = 75% have both records available for review.",
    "The xanthate goes to dissolution. Batch identity, laboratory disposition and the associated environmental record provide traceability.",
    viscoseSources,
  ),
  Dissolver: guide(
    "The dissolver turns cellulose xanthate into viscose dope, the concentrated solution that will eventually pass through spinnerets.",
    "Solids fraction describes composition and viscosity describes resistance to flow. Two samples with equal solids can still flow differently because their cellulose chains differ in length.",
    "For a generic solution sample, 2 g of dry residue from 20 g of wet sample corresponds to a 10% dry-solids fraction by sample mass.",
    "The dope proceeds to filtration and ripening. Its batch identifier and laboratory results connect the solution to later spinning records.",
    viscoseSources,
  ),
  "Viscose filter press": guide(
    "A viscose filter press retains undissolved particles in filter media so they are less likely to obstruct spinneret capillaries.",
    "Differential pressure measures the pressure loss across the filter. At comparable flow and dope viscosity, an increasing loss can indicate retained material building up on the media.",
    "In a generic filter example, readings of 140 and 100 kPa on opposite sides of the filter give a pressure drop of 40 kPa.",
    "Filtered-dope identity and the filtration record travel with the material through ripening, deaeration and final filtration to spinning.",
    viscoseSources,
  ),
  "Spin bath with godets": guide(
    "Viscose dope exits the spinneret into an acidic bath, where the filaments coagulate and regenerate into cellulose. Godets draw the newly formed strands.",
    "Bath conditions influence coagulation and regeneration. The relative speed of successive godets describes nominal draw, a separate contribution to filament structure.",
    "If a drawn length goes from 5 m to 6 m in a teaching model, its length ratio is 1.20. That is a 20% increase in length.",
    "Spun tow goes to downstream stretching, cutting or washing according to the product route. Its batch identifier ties the later fibre tests to the spinning record.",
    viscoseSources,
  ),
  "Carbon disulphide scrubber": guide(
    "A scrubber treats captured exhaust by bringing the gas into contact with a liquid. In the reference viscose plant, a scrubber removes hydrogen sulphide before a separate unit captures carbon disulphide.",
    "Removal across a scrubber compares pollutant mass flow at its inlet and outlet. Capture at the source and the final discharge are distinct measurements.",
    "For a hypothetical pollutant with a mass flow of 10 units per hour entering and 2 leaving, the scrubber removes 8 units per hour, or 80% of its inlet load.",
    "Treated gas and spent liquid follow their designated environmental-control routes. Their sampling records document what left the scrubber.",
    scrubberSources,
  ),
  "Tow washing and desulphurising bath": guide(
    "Washing removes liquor carried by regenerated cellulose, and desulphurising reduces residual sulphur compounds. In the reference staple route, fibres are cut before this after-treatment stage.",
    "A fibre sample measures residual carryover. A water reading gives information about the bath, while visual clarity alone gives little information about dissolved residues.",
    "An illustrative batch of 500 kg of dry fibre using 2,500 L of fresh water has a fresh-water intensity of 5 L/kg. Recirculated water is reported separately.",
    "The washing record and residual test follow the material into the next after-treatment or drying stage. The wash liquor has its own wastewater handoff.",
    viscoseSources,
  ),
  "Acid recovery evaporator": guide(
    "Evaporation removes water from spent spinning-bath liquor. The reference recovery route also removes sodium sulphate by crystallisation, which is a separate step from concentrating the liquid.",
    "A stream balance distinguishes evaporated water, remaining liquor and recovered crystals. Composition determines whether any remaining liquor can return to bath make-up.",
    "In an ideal teaching balance, 1,000 kg of solution minus 400 kg of evaporated water leaves 600 kg of concentrate before any crystallisation or losses.",
    "The remaining liquor, condensate and any crystal stream have separate destinations. Their mass and composition records connect bath recovery to reuse or treatment.",
    spinBathRecoverySources,
  ),
  "Carbon disulphide recovery condenser": guide(
    "A recovery condenser turns part of the captured carbon disulphide vapour into liquid. The reference process separates recovered solvent from condensed water.",
    "Recovery is the fraction of the compound entering the equipment that is collected. Total condensate mass alone can overstate recovery when water condenses too.",
    "A hypothetical solvent balance with 80 mass units entering and 68 collected as solvent gives 85% recovery. Its uncollected balance is 12 mass units.",
    "The liquid recovery stream goes to controlled storage and the residual gas follows its treatment route. Recovery and emissions records account for both streams.",
    solventRecoverySources,
  ),
  "Fluted roller softener with spray": guide(
    "A fluted roller softener opens and conditions jute fibre while an emulsion spray adds lubricant and moisture. Roller grip and spray distribution determine how evenly the pile is prepared for carding.",
    "Emulsion mass describes total application. Measurements across the fibre spread reveal whether the added moisture and lubricant have reached the pile evenly.",
    "A hypothetical 600 kg pile receiving 18 kg of emulsion has a 3% wet add-on. If the emulsion contains 20% oil by mass, it carries 3.6 kg of oil, or 0.6% of pile mass.",
    "The conditioned pile goes to breaker carding. Its identity follows the emulsion batch and conditioning time into the carding record.",
    juteSources,
  ),
  "Breaker card (hand-fed)": guide(
    "A hand-fed breaker card uses pinned rollers to open the mesh of conditioned jute and form a continuous ribbon called sliver. The input is the pliable part of the prepared fibre.",
    "Sliver mass per unit length shows whether delivery is consistent. Comparing portions along the pile can reveal differences that a total delivery weight hides.",
    "With 600 kg entering and 570 kg leaving as sliver, the apparent yield is 95%. The remaining 30 kg can include waste, a moisture difference or fibre still on the machine.",
    "Breaker-card sliver goes to the finisher card with its pile and delivery identifiers. The same production record links yield and interruptions.",
    juteSources,
  ),
  "Finisher card": guide(
    "A finisher card uses denser, finer pins to split and comb the breaker sliver further, giving the drawing frame a more uniform feed.",
    "Sliver evenness measures variation along the delivered ribbon. The mean linear density can meet the target while individual lengths remain too thick or thin.",
    "Two 2 m sliver samples weighing 18 g and 22 g measure 9 and 11 ktex. Their average is 10 ktex and their spread is 2 ktex.",
    "Finished sliver proceeds to the first gill drawing passage with its can identifier and measured evenness.",
    juteSources,
  ),
  "Screw-gill drawing frame": guide(
    "Screw-driven faller bars carry gill pins that guide the fibres as rollers draft the sliver. Successive passes improve alignment and reduce linear density for spinning.",
    "Several feed slivers can be combined to average out variation. Ideal delivery linear density is the sum of their linear densities divided by the draft ratio.",
    "With two 12 ktex feeds and a hypothetical draft ratio of 6, ideal delivery is (12 + 12) ÷ 6 = 4 ktex before losses.",
    "The sliver goes to the next drawing passage or, after the final passage, to flyer spinning. The can and pass number preserve the sequence.",
    juteSources,
  ),
  "Flyer spinning frame (apron draft)": guide(
    "The aprons control fibre motion through the draft zone. The flyer twists the attenuated sliver into yarn and guides it onto the bobbin.",
    "Draft determines nominal yarn linear density, while flyer turns per metre delivered describe nominal twist. Position-level measurements can distinguish a local variation from a feed-lot change.",
    "In an illustrative calculation, 3,500 flyer revolutions per minute and 5 m/min of yarn delivery give 700 turns per metre if each revolution adds one turn.",
    "The bobbin goes to winding, twisting or weaving preparation according to the product route, with the lot, frame position, count and twist recorded.",
    juteSources,
  ),
  "Twine winding machine": guide(
    "A twine winder transfers single or already-plied jute yarn onto a dispatch package. Ply twist is formed at the twisting stage or on a combined twisting and winding machine.",
    "Winding tension and traverse shape the package and affect how it unwinds. Ply count, twist direction and breaking force describe the twine carried on the package.",
    "Two 400 tex singles sum to 800 tex before contraction. If a mass equivalent to 100 m of that combined feed occupies 98 m after twisting, measured linear density is about 816 tex.",
    "The finished package goes to weighing, labelling and dispatch. Its lot, net mass, ply and quality result tie it to the order.",
    twineSources,
  ),
  "Room humidifier (spinning and weaving)": guide(
    "A room humidifier adds water to the air around spinning and weaving frames. Jute exchanges moisture with that air, which can affect yarn mass and break frequency.",
    "Relative humidity describes how close air is to saturation at its current temperature. Measurements at several frames show whether an average conceals a dry area.",
    "If illustrative readings at three frames are 59%, 65% and 68% relative humidity, their average is 64% and their spread is 9 percentage points.",
    "Production supervisors can match the room log by location and time to fibre-moisture and yarn-break records.",
    humidificationSources,
  ),
};
