const wetLab = {
  title: "NITER, Bangladesh · Wet processing laboratory",
  url: "https://niter.edu.bd/department/departments/textile-engineering-te/",
  supports:
    "Lists package, soft-flow jet and infrared dyeing equipment used for teaching in Bangladesh.",
};

const machinery = {
  title:
    "Daffodil International University, Bangladesh · Textile Dyeing Machineries",
  url: "https://elearn.daffodilvarsity.edu.bd/pluginfile.php/2733490/mod_resource/content/1/Textile%20Dyeing%20Machineries.pdf",
  supports:
    "Identifies beam, jet and package machines and explains the role of temperature and additions in obtaining level colour.",
};

const packages = {
  title:
    "Textiles Committee, India · Wool Dyeing Supervisor, yarn package dyeing",
  url: "https://textilescommittee.gov.in/wp-content/uploads/2025/09/Course-content-of-Wool-Dyeing-Supervisor.pdf#page=70",
  supports:
    "Illustrates the perforated carrier, reversible liquor path and effects of package density and trapped particles. The example material is wool.",
};

const winding = {
  title: "Thies · Performance Data, yarn dyeing and drying",
  url: "https://www.thiestextilmaschinen.com/wp-content/uploads/2021/03/EN_Leistungsdaten.pdf",
  supports:
    "Connects uniform winding, carrier sealing and pressure losses with reproducible treatment of packages.",
};

const localDosing = {
  title: "Textile Today · Automation at Tropical Knitex, Bangladesh",
  url: "https://www.textiletoday.com.bd/embracing-dyeing-automation-at-tropical-knitex-ltd-drives-itself-towards-precision-and-sustainability",
  supports:
    "Reports the use of Enmos systems to dose and distribute dyes and chemicals at a named Bangladeshi mill.",
};

const distribution = {
  title: "Enmos · Profix C liquid chemical automation",
  url: "https://enmos.com/en/urunler/kimyasal-otomasyon/sivi-kimyasal-otomasyon-2/",
  supports:
    "Describes the link between machine requests, liquid metering and delivery to selected vessels through a shared line.",
};

const weighing = {
  title: "Enmos · Profix SW powder dye weighing",
  url: "https://enmos.com/en/urunler/toz-boya-otomasyonu/dusuk-miktarli-toz-boya-tartim-sistemi/",
  supports:
    "Shows a controlled powder feed into a weighing bucket with a load cell for small dye quantities.",
};

const stock = {
  title: "Enmos · Profix DD powder dye dissolving system",
  url: "https://enmos.com/en/urunler/toz-boya-otomasyonu/toz-boya-cozme-sistemi-2/",
  supports:
    "Describes the role of powder mass, water volume and temperature in preparing and transferring soluble dyes.",
};

const cloth = {
  title: "CBSE, India · Textile Chemical Processing, sections 2.8.7 and 2.8.12",
  url: "https://www.cbse.gov.in/publications/vocational/Textile%20Design/CBSE%20CIT%20Textile%20Chemical%20Processing-XII%20text.pdf#page=33",
  supports:
    "Shows liquor passing through cloth on a perforated beam and explains how a jet carries a moving fabric rope.",
};

const rope = {
  title: "Brazzoli · Ecologic Plus II",
  url: "https://www.brazzoli.it/product/ecologic-plus-ii/",
  supports:
    "Identifies lap time, bath ratio, absorption, pump speed and reel speed as separate process variables in rope dyeing.",
};

const cotton = {
  title: "Cotton Incorporated · Dyeing preparation",
  url: "https://cottonworks.com/learning-hub/dyeing/dyeing-preparation/",
  supports:
    "Explains why cotton scouring improves absorbency and bleaching produces a uniform base for light shades.",
};

const lab = {
  title: "Daffodil International University, Bangladesh · Lab dipping",
  url: "https://microcredentials.daffodilvarsity.edu.bd/course-detail/0a065398afce4f25888cb63c85c674",
  supports:
    "Covers sample preparation, stock solutions, pipetting, liquor ratio and shade calculations for lab dips.",
};

const beakers = {
  title: "Datacolor · Ahiba IR user guide",
  url: "https://www.datacolor.com/wp-content/uploads/2022/04/Ahiba-IR-Users-Guide_2010.pdf",
  supports:
    "Documents rotating beakers, infrared heating and measurement of bath temperature in a reference beaker on this model.",
};

export const dyeingGuides = {
  "Dye liquor pump": {
    principle:
      "A circulation pump carries the treatment bath, called liquor, through the textile and back to the vessel. In package dyeing, liquid can travel from a hollow spindle through the yarn to the outside. A reversible circuit can also feed the outer surface first. The yarn stays in place throughout.",
    control:
      "Read the measured flow alongside the pressure difference across the load. A tight winding can resist flow, while a gap between packages can let liquor take a shorter path. In either case the motor can run steadily while some yarn receives less fresh liquor than its neighbours.",
    example:
      "Suppose a circuit holds 600 litres and returns 300 litres per minute. One bath volume passes the meter every two minutes. At 200 litres per minute the interval becomes three minutes. Both calculations describe the main circuit. Neither establishes how much passed through a particular spindle.",
    handoff:
      "Compare the flow record with a successful lot of the same yarn, loading pattern and flow direction. If a pale band recurs on just one spindle, keep its location on the shade map so the dyeing and winding teams can check that position against the rest of the carrier.",
    sources: [
      {
        title: "Sellco Bangladesh · TD241E dyeing machine",
        url: "https://www.sellcobd.com/product/high-temperature-high-pressure-dyeing-machine-td241e",
        supports:
          "Describes an inverter-controlled circulation pump and heat exchanger on a reference machine.",
      },
      packages,
      winding,
    ],
  },
  "Dye dosing unit": {
    principle:
      "Dosing controls when a measured ingredient enters a batch. A dyehouse may prepare many orders in one colour kitchen and distribute them through a common line. Each delivery must therefore match a specific vessel, lot and stage of the dyeing programme.",
    control:
      "Distinguish dye mass relative to dry textile weight from a concentration expressed per litre of bath. The first follows the goods weight and the second follows bath volume. A pump that delivers the requested volume accurately can still deliver the wrong dye mass if the stock concentration has changed.",
    example:
      "In a teaching example, a 50 kg lot calls for dye at 1% of dry textile mass. The order is 500 g. At 50 g per litre that corresponds to 10 litres of stock. The same delivery from a 40 g per litre stock carries only 400 g, a shortfall of 100 g.",
    handoff:
      "For a pale result, reconcile the stock label, metered amount, destination and arrival time with the batch record before attributing the difference to dye uptake. Preserve any disputed transfer in the record so a subsequent shift can distinguish a missing dose from a missing confirmation.",
    sources: [localDosing, distribution, lab],
  },
  "Package dyeing machine (Fong's or Thies type)": {
    principle:
      "A package machine treats many wound yarn bodies in parallel. Each package fits over a perforated spindle on a common carrier. As the circulating bath crosses the yarn layers, fresh liquor reaches successive surfaces where dye can transfer to the fibre. The equipment family name alone leaves the actual carrier and flow controls unspecified.",
    control:
      "Two routes compete for the same liquid. One crosses the yarn and the other can pass through gaps around a poorly seated package. Compare the winding record, carrier arrangement and pressure difference with a successful batch before interpreting a high circulation reading as good penetration.",
    example:
      "Imagine a carrier with twelve spindles and five packages on each. Five pale packages amount to one twelfth of the load. If all five share a spindle, a local flow problem merits attention. Five pale outermost packages on different spindles would instead direct attention to their common position in the stacks.",
    handoff:
      "Preserve spindle number and stack position through extraction and drying. Compare dry samples from the core, middle and surface of affected and unaffected packages. Send the pattern with the winding data to the dyehouse so the next trial can test one explanation at a time.",
    sources: [wetLab, packages, winding],
  },
  "Package dyeing machine": {
    principle:
      "A dye package is a porous body of yarn wound around a perforated tube. The bath travels across the thickness of the winding. Outer and inner layers can therefore encounter different dye concentrations as the fibre takes up colour, even when a single thermometer shows a steady bath temperature.",
    control:
      "Winding density is the mass of yarn divided by the volume it occupies, excluding the tube. A dense region can impede circulation and a loose region can draw a disproportionate share of the flow. Package mass alone cannot reveal this difference.",
    example:
      "Consider two packages containing 900 g of yarn each. If the yarn occupies 3 litres in one and 2.5 litres in the other, their average densities are 300 and 360 g per litre. The second is 20% denser. That difference gives a reason to compare penetration without predicting which sample will be darker.",
    handoff:
      "Retain a sample from each radial layer when a lot shows colour variation after unwinding. A repeated core-to-surface difference calls for review of the flow and winding records. A uniform shift across all layers also warrants a check of the recipe and incoming yarn lot.",
    sources: [wetLab, packages, winding],
  },
  "Package dyeing machine (thread)": {
    principle:
      "Thread wound for dyeing must admit liquor through its full thickness. The perforated support gives the liquid access to the inner turns. After drying and rewinding, those turns may reach the sewing line much later than the outer turns, so a shade change within one package can appear partway through a production run.",
    control:
      "Keep the parent package identity when comparing samples from separate finished cones. Check thread construction, winding uniformity and carrier position alongside the dyeing curve. If a fault follows one package through rewinding, the final cone number alone gives little information about its origin.",
    example:
      "Suppose eight equal lengths are wound sequentially from one parent package, starting at the surface. If lengths seven and eight differ from the first six, the suspect material represents the final quarter by length. It would be misleading to mark off a quarter of the package radius because successive layers have different circumferences.",
    handoff:
      "Compare labelled stitch samples on the same cloth, using the same stitch formation and viewing conditions. Give quality control the cone sequence and parent package map so it can identify which lengths require review before thread from different packages is combined.",
    sources: [wetLab, packages, winding],
  },
  "Package scouring and bleaching machine": {
    principle:
      "Cotton preparation has two distinct aims. Scouring removes waxes and other impurities that hinder wetting. Bleaching reduces natural colour to give the dyer a more uniform starting shade. In wound yarn, the treatment bath has to reach the centre of the package to achieve either aim consistently.",
    control:
      "Assess absorbency and whiteness separately on comparable samples. A bright outer layer can conceal slow wetting near the tube. Compare equivalent positions across the carrier to distinguish a difference within a package from a preparation problem affecting the whole lot.",
    example:
      "In an illustrative wetting test, inner, middle and outer yarn samples take 12, 5 and 4 seconds to absorb a drop under identical conditions. Their mean is 7 seconds, yet the inner sample takes three times as long as the outer sample. The contrast would disappear in a report giving only the mean.",
    handoff:
      "Pass the position map, test method and whiteness results to the dyeing team. Where slow wetting repeatedly occurs at the core, review package construction and circulation with the preparation record. Release criteria come from the agreed yarn specification and intended shade.",
    sources: [wetLab, cotton, packages],
  },
  "Beam dyeing machine": {
    principle:
      "Beam dyeing keeps cloth spread across its width and wound on a perforated cylinder. The pump drives liquor through the openings and across successive fabric layers. Since the roll remains stationary, any folds or tight bands introduced during winding stay in the same place during treatment.",
    control:
      "Read the fabric in two directions. A stripe along one edge can follow a winding or alignment problem. A change from the beginning of the roll to its end can follow the path through the layers. Record which end lay next to the beam before interpreting the pattern.",
    example:
      "Imagine testing both edges and the centre at the inner, middle and outer portions of a roll. Those nine observations form a grid. Three pale samples along the same edge suggest a widthwise difference. Three pale samples from the inner turn instead suggest a difference through the roll thickness.",
    handoff:
      "Send the oriented grid and winding history with the roll to inspection. Compare any stripe with the incoming fabric before blaming the dyeing stage. Keep the marked edge and starting end identifiable through finishing so a later defect can be traced to the same place.",
    sources: [machinery, cloth],
  },
  "Dye liquor filter": {
    principle:
      "A filter in the supply line intercepts suspended matter before liquor reaches the textile. In package dyeing the yarn itself can trap stray particles, concentrating them on the first layers they encounter. For a soluble dye, a particle screen allows the dissolved colour to travel with the liquid.",
    control:
      "Compare pressure upstream and downstream while the transfer rate and liquor conditions are similar. As retained matter adds resistance, the pressure difference can increase. A reading taken at a different flow rate cannot by itself establish that the element has accumulated more material.",
    example:
      "Consider a transfer with inlet and outlet readings of 1.6 and 1.4 bar. The pressure drop is 0.2 bar. Later the readings are 1.8 and 1.4 bar at the same flow, giving 0.4 bar. The resistance indicated by this comparison has doubled. These figures establish a trend only.",
    handoff:
      "Link the pressure history to the stock batch and any downstream spotting. If residues recur after preparation of the same stock, send the observation to the colour kitchen for a dissolution review. A clear filtrate still requires the usual concentration and identity checks.",
    sources: [
      machinery,
      packages,
      {
        title: "Eaton · Filter cartridge manual, section 9.2",
        url: "https://www.eaton.com/content/dam/eaton/products/filtration-solutions/filter-media/filter-cartridges/Documents/filter-cartridges/filter-cartridge-manual/eaton-filter-cartridge-manual-en-lowres.pdf#page=34",
        supports:
          "Explains differential pressure across a filter at steady flow. The manual supplies the measurement principle only.",
      },
    ],
  },
  "Jet dyeing machine": {
    principle:
      "A jet moves both the dye liquor and the cloth. A stream of liquor draws the fabric through a nozzle as a loose rope. The fabric collects in a chamber and returns for another pass. Each passage renews contact between the bath and a different section of the rope.",
    control:
      "Lap time measures how long a point on the cloth takes to return. Compare it with the pump and reel records during additions and temperature changes. The reel can turn at a steady speed while the rope slips or gathers unevenly, so actual return times give additional evidence of transport.",
    example:
      "Consider a 300 metre loop travelling at an average of 150 metres per minute. A lap takes two minutes and the loop makes six passes in twelve minutes. If a lap stretches to three minutes, only four passes occur during that same addition period.",
    handoff:
      "Mark irregular laps against the batch timeline and preserve the seam position during inspection. A recurring crease near the seam suggests a local transport issue. An even colour shift along the whole rope also warrants review of the bath composition and incoming cloth.",
    sources: [wetLab, cloth, rope],
  },
  "Jet dyeing machine (cloth)": {
    principle:
      "Piece dyeing gives woven or knitted cloth its colour after fabric formation. In a jet the cloth travels as a continuous rope. A heavier fabric can put substantially less length into the same batch weight, changing how often a given portion returns to the jet.",
    control:
      "Interpret cloth speed together with measured loop length, fabric construction and the time between successive returns. For comparisons between lots, keep the dry mass and weight per metre on the ticket. Stretch and wet relaxation can change the travelling length.",
    example:
      "Two illustrative 90 kg lots weigh 300 and 450 g per linear metre respectively. They contain 300 and 200 metres of cloth. If each forms one loop travelling at 100 metres per minute with no length change, the predicted laps are three and two minutes.",
    handoff:
      "Compare predicted and observed laps before interpreting differences in surface marks or shade. Send the measured length, loop history and construction to finishing so a change in fabric dimensions can be distinguished from a difference in the amount of cloth loaded.",
    sources: [machinery, cloth, rope],
  },
  "Jet dyeing machine, 120 kg chamber": {
    principle:
      "A small chamber can carry a trial lot through the rope transport and bath circulation of production dyeing. The 120 kg designation is a design value. Actual dry goods weight determines how a given bath volume translates into litres per kilogram.",
    control:
      "Separate the liquid already present in the chamber from the stock solutions and other water entering during a stage. Compare the total at the same point in each cycle. A smaller lot can experience a more dilute bath when a fixed volume remains in the circuit.",
    example:
      "For a hypothetical 80 kg trial, 440 litres of initial water and 40 litres of additions give 480 litres if there are no other transfers. That is 6 litres per kilogram. Counting only the initial fill gives 5.5 litres per kilogram and understates the final volume.",
    handoff:
      "Send the trial shade with actual goods mass, bath balance and measured lap time. These quantities help the production dyer compare a larger lot with the trial and identify which conditions changed during scale-up.",
    sources: [wetLab, rope, lab],
  },
  "Jet dyeing machine, 450 kg chamber": {
    principle:
      "A larger rope batch links two time scales. The dyehouse schedules additions by elapsed time while an individual section of cloth encounters the jet once per lap. The 450 kg chamber label describes the design and gives no direct measure of either interval.",
    control:
      "Compare the lap record at the beginning and end of each addition. Irregular returns can be concealed by an average taken over the full cycle. Check that a longer return interval corresponds to real cloth movement before treating it as a process disturbance.",
    example:
      "Suppose the first three laps take two minutes each and the next two take three minutes each. Five laps occupy twelve minutes, averaging 2.4 minutes. A six-minute addition at the start spans three laps, while the same duration at the end spans only two.",
    handoff:
      "Retain the individual return times with the addition curve. When a larger lot differs from a trial, compare actual exposure during the affected stage and inspect the fabric for local marks before assigning the difference to batch size.",
    sources: [wetLab, cloth, rope],
  },
  "Dispensing station with dosing pumps": {
    principle:
      "A dispensing station translates each line of a colour recipe into a measured delivery. Pumps transport the liquid and a measuring system establishes the quantity. The recipe may specify mass even where the delivery record gives volume, so the units belong with every ingredient.",
    control:
      "When converting liquid mass to volume, use the density for that product at the relevant conditions. Distinguish the density of the whole solution from the amount of active ingredient per litre. A pump may reproduce the volume exactly while an incorrect conversion changes the recipe.",
    example:
      "Suppose a recipe requires 12 kg of a liquid product whose documented density is 1.2 kg per litre. Dividing mass by density gives 10 litres. A delivery of 12 litres would weigh 14.4 kg, exceeding the order by 2.4 kg.",
    handoff:
      "Record the product lot, conversion basis and actual quantity alongside the destination order. When a discrepancy appears across several orders for one product, compare the shared product data before treating each receiving machine as a separate fault.",
    sources: [localDosing, distribution],
  },
  "Automatic dosing unit": {
    principle:
      "A gravimetric dosing unit determines the mass of an ingredient from the change in weight of a receiving container. A load cell senses the applied force and the controller reports a mass. The empty container contributes a tare that must be separated from the net ingredient weight.",
    control:
      "Review individual increments whenever ingredients share a weighing vessel. A final total can match the order even if two component errors cancel. The order of ingredients and the identity of each supply container are therefore part of the measurement record.",
    example:
      "Imagine a two-component trial calling for 80 g of one colour and 20 g of another. Recorded additions of 76 g and 24 g still total 100 g. The second component exceeds its target by one fifth, which could shift the hue despite a perfect final weight.",
    handoff:
      "Send the individual target and actual masses with the mixture identity to the colour kitchen. Where the discrepancy affects one component repeatedly, compare the feed and weighing records for that component before investigating the dyeing vessel.",
    sources: [localDosing, weighing],
  },
  "Dye stock mixing tank": {
    principle:
      "A stock tank prepares a mixture of known strength so repeated orders can draw measured portions. For a soluble dye, strength in grams per litre is the mass of dye divided by the final solution volume. A dispersion or an indigo preparation requires its own chemistry and acceptance checks.",
    control:
      "Track the weighed quantity, product identity, final volume and preparation history. The volume of water initially admitted can differ from the final stock volume. A correct mass entry cannot compensate for dilution from unrecorded liquid already in the tank.",
    example:
      "In an illustrative calculation, 2 kg of soluble dye in a final volume of 100 litres gives 20 g per litre. If the true volume is 110 litres, the concentration is about 18.2 g per litre. A five-litre draw then delivers about 91 g instead of the expected 100 g.",
    handoff:
      "Give the dispensing station the stock identity, confirmed strength and preparation time. If several batches show a similar shortfall, trace their withdrawals to the parent stock and compare independent volume records with the preparation sheet.",
    sources: [localDosing, stock, lab],
  },
  "Lab-dip beaker dyeing machine": {
    principle:
      "A lab dip is a small dyed sample used to judge a proposed shade. Separate beakers allow several recipes to undergo a common heating and movement programme. Using comparable pieces of the same material makes a difference between the finished samples easier to interpret.",
    control:
      "Keep sample mass, liquor ratio, initial temperature and movement comparable when varying one colour component. Count liquid stock additions within the total bath volume. Otherwise the trial changes both the colour dose and the dilution of other ingredients.",
    example:
      "For a hypothetical 10 g sample, a shade at 1% of textile mass requires 0.1 g of dye. A stock containing 10 g per litre supplies that amount in 10 millilitres. If the final bath is 100 millilitres, all remaining liquids together account for 90 millilitres.",
    handoff:
      "Identify each dry swatch by beaker and recipe revision. Send the approved sample with its substrate lot, stock calculations and temperature history to the production dyer. A larger machine may circulate the goods quite differently, so retain the trial for comparison with the first production lot.",
    sources: [lab, beakers],
  },
};
