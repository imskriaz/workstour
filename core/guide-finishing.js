const finishing = {
  title:
    "Daffodil International University, Bangladesh · Textile Finishing Machineries",
  url: "https://elearn.daffodilvarsity.edu.bd/pluginfile.php/2747190/mod_resource/content/1/Textile%20Finishing%20Machineries.pdf",
  supports:
    "Introduces drying to width, overfeed, compaction, calendering and dimensional stability in fabric finishing.",
};

const denim = {
  title: "SAAD Group, Bangladesh · Denim finishing",
  url: "https://saadgroup.com.bd/finishing/",
  supports:
    "Lists stenter and Sanforizing equipment in a Bangladeshi denim mill. The list establishes a local process example only.",
};

const knit = {
  title: "Jhon Stitch Textile, Bangladesh · Finishing line",
  url: "https://jhonstitch.com.bd/finishing-line/",
  supports:
    "Identifies a relax dryer and separate tubular and open compactors on a knit finishing line.",
};

const surface = {
  title: "Knitfair, Bangladesh · Fabric dyeing and finishing",
  url: "https://www.knitfair.com.bd/fabric-dyeing/",
  supports:
    "Reports brushing, sueding, shearing and singeing among the finishing processes offered by this mill.",
};

const mechanical = {
  title: "Cotton Incorporated · Mechanical finishing",
  url: "https://cottonworks.com/learning-hub/finishing/mechanical-finishing/",
  supports:
    "Explains drying and compaction and distinguishes the surface effects of calendering, abrasive rolls and shearing blades.",
};

const tenter = {
  title: "Cotton Incorporated · Tenter frame",
  url: "https://cottonworks.com/encyclopedia-item/tenter-frame/",
  supports:
    "Describes how pins or clips hold the fabric edges at a chosen width during heating.",
};

const wash = {
  title: "AATCC · Test Method 135, scope",
  url: "https://members.aatcc.org/store/tm135/543/",
  supports:
    "Defines the purpose of a consistent home laundering procedure for comparing fabric length and width changes.",
};

const cottonKnit = {
  title: "Cotton Incorporated · Proper processing of cotton knit fabrics",
  url: "https://cottonworks.com/wp-content/uploads/2017/11/TRI_3011_Wet_Processing_of_100_Cotton_Knitted_Fabrics.pdf#page=10",
  supports:
    "Explains retained finishing liquor after padding and the role of moisture and mechanical compression in knit finishing.",
};

export const finishingGuides = {
  Stenter: {
    principle:
      "A stenter carries open cloth through heated chambers on two moving chains. Pins or clips hold the edges apart while moisture leaves the fabric. Chain spacing governs the width under restraint, while the time spent in the heated section depends on the path length and the rate of travel.",
    control:
      "Compare entry moisture, travel speed and exit condition. A wetter roll can require more evaporation even when the chamber temperature is unchanged. Measure width again after the edges are free, since the cloth can recover some of the crosswise stretch imposed by the chains.",
    example:
      "Imagine a heated path of 24 metres. At 30 metres per minute the cloth spends 48 seconds inside. At 36 metres per minute the interval falls to 40 seconds. The shorter exposure helps explain why a faster lot might emerge wetter even at the same air temperature.",
    handoff:
      "Give inspection the released width, moisture observations and position of speed changes within the roll. If damp patches recur along one edge, compare the entry moisture profile and drying uniformity across the width before attributing the problem to average speed.",
    sources: [denim, finishing, tenter],
  },
  "Stenter for knit fabric": {
    principle:
      "Knitted loops change shape as fabric is pulled lengthwise or spread sideways. A pin-chain stenter holds the fabric across its width while the feed system supplies length. Feeding extra length relative to chain travel is called overfeed and gives the loops room to relax during drying.",
    control:
      "Read overfeed together with released width and mass per unit area. On the same dry sample, a change in either dimension changes the area over which its mass is distributed. A correct weight per square metre can therefore coexist with a width error.",
    example:
      "Suppose the feed presents 105 metres while the chains travel 100 metres. With chain travel as the denominator, the indicated overfeed is 5%. A released length of 102 metres would show that some of the extra length remained. A wash test is still needed to measure residual shrinkage.",
    handoff:
      "Record the relaxed width, area weight and length change after the agreed laundering cycle. Pass all three to compaction so the next team can identify whether a heavy sample came from excess shortening, reduced width or a difference in the incoming knit.",
    sources: [finishing, tenter, wash],
  },
  Sanforiser: {
    principle:
      "A Sanforiser shortens woven cloth mechanically before it reaches the cutting room. Fabric travels between a rubber belt and a heated cylinder. As the stretched surface of the belt contracts against the cloth, it crowds successive weft threads closer together along the warp direction.",
    control:
      "Distinguish the shortening imposed on the range from the shrinkage still possible in laundering. Each measurement begins from a different length. Follow a marked section through the range and use fresh reference marks on the finished sample for the laundering comparison.",
    example:
      "If 100 metres enter and the same material leaves as 96 metres, the range has shortened it by 4%. A 500 mm mark on the finished cloth that measures 490 mm after washing shows a further 2% shrinkage. Combining the two stages gives 94.08 metres per original 100 if both effects are uniform.",
    handoff:
      "Report the delivered roll length separately from the laboratory result. If the range shortens the cloth consistently but washed samples vary, compare their original construction, moisture history and test conditions before drawing a conclusion about the belt.",
    sources: [
      denim,
      {
        title: "Accotex · DAYTEX shrinkage belts, technical information",
        url: "https://www.accotex.com/fileadmin/user_upload/products/documents/components/finishing/accotex-daytex-shrinkage-belts-technical-brochure-98792-en.pdf#page=8",
        supports:
          "Illustrates the pressure roll, rubber shrinkage belt and heated cylinder in compressive shrinkage.",
      },
      wash,
    ],
  },
  Compactor: {
    principle:
      "A compactor shortens fabric by bringing neighbouring parts of its structure closer together. In a knit, successive rows of loops move closer along the length. This takes up part of the dimensional change that might otherwise occur when the cloth first relaxes in washing.",
    control:
      "Track dry mass, relaxed width and delivered length together. Compaction can increase grams per square metre without adding material. A simultaneous increase in width can offset some of that gain, so an area weight reading alone gives an incomplete picture of the movement.",
    example:
      "Consider 18 kg of dry fabric initially measuring 100 metres by 1.5 metres. The area weight is 120 g per square metre. Shortening it to 96 metres at unchanged width and mass gives 125 g per square metre. The increase follows entirely from the smaller area.",
    handoff:
      "Send the delivered dimensions and wash results to cutting. If two rolls have equal area weights but different residual shrinkage, compare the length and width histories separately before planning how many pieces each roll can yield.",
    sources: [finishing, mechanical, wash],
  },
  "Open-width compactor (Santex type)": {
    principle:
      "An open-width compactor receives a flat sheet of knit with two free edges. On the Santex Santacompact RD reference design, an equalising frame guides the edges, steam supplies moisture and felt belts compress the fabric. The aim is to shorten the knit while preserving alignment across its width.",
    control:
      "Compare equal length marks near each edge and at the centre after relaxation. Different changes across the width can distort a transverse row of loops even if the finished roll has the requested overall width. Compare entry alignment before assigning the difference to compaction.",
    example:
      "Imagine three 500 mm intervals that finish at 480, 480 and 490 mm from left to right. The first two shortened by 4% and the third by 2%. A single centre measurement would miss the two percentage point difference at the right edge.",
    handoff:
      "Keep left and right identified on the sample sent for laundering. A difference already present at entry points upstream, while a difference first seen at delivery gives the finishing team a reason to review guidance and feed records.",
    sources: [
      knit,
      {
        title: "Santex Rimar · Santacompact RD",
        url: "https://www.santexrimar.com/brands/santex/machinery/santacompact-rd/",
        supports:
          "Documents the open-width equalising frame, steam box and felt belts on the reference machine.",
      },
      cottonKnit,
    ],
  },
  "Tubular compactor (Ferraro type)": {
    principle:
      "Tubular knit reaches the compactor as a continuous cylinder flattened into two layers. A felt compactor can finish it in this form for folding or rolling. The width measured across the flattened tube represents roughly half its circumference when both layers lie flat without stretch.",
    control:
      "Record whether a width is measured flat or around the tube. Compare both layers for fold marks and examine the direction of the loop columns after relaxation. A change in the fold position can obscure a twist if inspection follows only the crease.",
    example:
      "For an ideal flattened tube 70 cm across, one metre of length contains about 1.4 square metres of cloth. A 280 g section therefore weighs 200 g per square metre. Counting just the visible layer would give 400 g per square metre and falsely suggest a much heavier knit.",
    handoff:
      "Pass the relaxed flat width, sample length and measurement convention to the cutting room. Where the calculated weight is close to twice the expected value, check whether both layers entered the area calculation before reviewing compaction.",
    sources: [
      knit,
      {
        title: "Ferraro · COMPTEX FV",
        url: "https://www.ferraro.it/en/products/machines-for-tubular-fabrics/comptex-fv",
        supports:
          "Identifies felt compaction of tubular knitted fabrics and delivery in folds or rolls on the reference design.",
      },
    ],
  },
  "Relax dryer": {
    principle:
      "A relax dryer removes water while allowing the knit to change dimensions with little lengthwise restraint. Mechanical movement lets loops recover from earlier stretching. The length leaving this stage therefore reflects both water removal and the freedom available for the structure to rearrange.",
    control:
      "Compare corresponding lengths at equivalent moisture and tension before drawing conclusions about stability. A section pulled tight for measurement can temporarily hide the shortening achieved in the dryer. Check the same section after collection to reveal any stretch introduced downstream.",
    example:
      "Suppose a marked interval measures 100 cm at entry and 94 cm after relaxed drying. It later reads 97 cm while held taut on a roll. The apparent recovery of three centimetres warrants another relaxed measurement before treating it as a permanent change.",
    handoff:
      "Send the relaxed dimensions and moisture results to the stenter or compactor. If the cloth is dry but still changes substantially during the wash test, distinguish the drying result from the remaining dimensional work needed for the order.",
    sources: [knit, mechanical, wash],
  },
  Calender: {
    principle:
      "A calender presses cloth between rollers, also called bowls. Pressure flattens high points where yarns cross, and heated surfaces can help form a smoother finish. The change in surface geometry affects how light reflects from the cloth, so a piece can appear brighter without a change of dye.",
    control:
      "Compare thickness, surface reflection and handle under consistent conditions. Thickness depends on the pressure used during measurement, while the apparent gloss changes with the angle of observation. Retain a piece of the incoming cloth as a reference for both comparisons.",
    example:
      "A sample measuring 0.50 mm before finishing and 0.45 mm afterwards has lost 10% of its measured thickness. If its area and dry mass are unchanged, its grams per square metre stay constant. A thinner result alone therefore gives no evidence that fibre was removed.",
    handoff:
      "Inspect both faces and compare the edges with the centre under the same light. If a glossy band follows one edge, mark its position on the roll map and compare the incoming surface and moisture distribution with the finishing record.",
    sources: [finishing, mechanical],
  },
  "Sueding machine": {
    principle:
      "Sueding uses controlled abrasion to create a short, soft surface on woven or knitted cloth. As fabric passes over abrasive rolls, fine fibre ends become exposed. Their texture changes the way the surface scatters light and produces the characteristic peach-like feel.",
    control:
      "Assess the surface effect together with the condition of the underlying yarns. Compare samples in the same direction under fixed lighting, then reverse one piece to see how strongly the texture affects appearance. Handle alone gives little information about retained strength.",
    example:
      "Suppose adjacent pieces appear different when laid head to tail. Turning one piece through 180 degrees makes the difference disappear, and reversing it restores the contrast. This repeatable result supports a directional surface effect and gives a reason to check orientation before investigating colour formulation.",
    handoff:
      "Mark the fabric direction on the approved sample and carry that mark into spreading and cutting. For a stripe that remains visible in both orientations, compare the same width position upstream and downstream of abrasion to establish where it first appeared.",
    sources: [surface, mechanical],
  },
  "Shearing machine": {
    principle:
      "A shearing machine brings projecting fibres or loops to a cutting line formed by a revolving blade and a fixed blade. On raised cloth this evens the nap. On towelling the same cutting principle can open the loops on one face to produce a cut pile.",
    control:
      "Identify the face and intended surface before interpreting an uncut area. A loop on the reverse of a one-sided cut pile may be intentional. Examine the presentation of the pile and the condition of the base cloth separately when judging the result.",
    example:
      "Imagine four inspection strips taken at successive positions along a roll. Each has a narrow band of taller pile 30 cm from the same edge. A fixed position across all four strips makes a local presentation or cutting difference more plausible than a single isolated knot.",
    handoff:
      "Send inspection the face designation, band location and an uncut reference. Compare the incoming pile at the same position. A difference present before shearing can survive the cut and needs to be traced to pile formation or earlier raising.",
    sources: [surface, mechanical],
  },
  "Singeing machine": {
    principle:
      "Singeing removes loose fibre ends that project above the yarn surface. On a flame machine the cloth moves past a short heated zone. Projecting fibres encounter the heat directly, leaving the fabric surface clearer and the weave easier to see.",
    control:
      "Compare residual hairiness and any change in ground colour on matched pieces from the same roll. Observe both faces and the edges under consistent lighting. An uneven starting surface can produce a different appearance even where the treatment history is similar.",
    example:
      "In an illustrative inspection, matched fields show 40 projecting ends before treatment and 10 afterwards. The visible count fell by 75%. A second field that fell from 12 to 6 ends has fewer ends remaining but a smaller proportional reduction. Both the initial and final counts matter.",
    handoff:
      "Attach the face, sample position and original field size to the inspection result. If one side retains a band of hairiness, preserve the comparison with incoming fabric for the preparation team before later washing changes the surface again.",
    sources: [
      surface,
      {
        title: "Cotton Incorporated · Singeing",
        url: "https://cottonworks.com/encyclopedia-item/singeing/",
        supports:
          "Describes removing projecting fibre ends by carrying textile material across a flame or heated surface.",
      },
    ],
  },
  "Decatising machine": {
    principle:
      "Decatising uses steam and restraint to stabilise the appearance and dimensions of cloth. In a batch method used for wool, the finisher winds cloth together with a wrapper around a perforated drum. Steam passes through the layers while the wrapper holds the surface in contact.",
    control:
      "Retain the sequence of the cloth on the drum. A difference between the first and last lengths may follow their positions within the wound layers. Compare the incoming finish at the same positions and assess the cooled, relaxed cloth under consistent conditions.",
    example:
      "Suppose matched 500 mm intervals at the inner, middle and outer layers measure 495, 490 and 485 mm after treatment. Their reductions are 1%, 2% and 3%. The mean of 2% conceals a steady gradient through the roll that warrants comparison with the winding and steam records.",
    handoff:
      "Give the garment team the relaxed dimensions and a retained piece showing the approved surface. Where the measured change follows winding order, compare the incoming moisture and the treatment history before grouping the entire roll under one stability result.",
    sources: [
      finishing,
      {
        title: "Woolwise · Wool processing from fibre to fabric",
        url: "https://www.woolwise.com/wp-content/uploads/2017/05/05.2-Wool-processing-fibre-to-fabric-Notes.pdf#page=15",
        supports:
          "Describes wool finishing with an interleaved wrapper and steam passing through a perforated drum.",
      },
    ],
  },
  "Finish padding range": {
    principle:
      "A padder distributes a liquid finish through cloth and squeezes away part of the bath between rollers. The liquid remaining on the cloth is the wet pickup. Its mass relative to dry fabric mass determines how much of a given solution travels forward to drying.",
    control:
      "Keep solution concentration separate from wet pickup. Equal pickup across the width gives equal delivery only when the liquid composition is uniform. Incoming moisture also contributes to wet weight, so any calculation needs a clear dry reference.",
    example:
      "Suppose a dry sample weighs 100 g and weighs 170 g immediately after padding. The retained 70 g of liquor gives 70% wet pickup. A uniform solution containing 2% solids by mass would carry 1.4 g of solids on that sample before any subsequent losses.",
    handoff:
      "Send the wet pickup profile and bath identity with the fabric to drying. If one side feels stiffer, compare pickup across the width with the drying history and final test results. The calculated delivery alone cannot establish how much finish remained after washing.",
    sources: [finishing, cottonKnit],
  },
  "Shrinkage test machine (wash and dry)": {
    principle:
      "A wash and dry test reproduces a defined laundering sequence so the laboratory can compare dimensions before and after care. Reference marks on the cloth allow the two principal fabric directions to be followed independently, even if the cut edges curl or fray.",
    control:
      "Record the wash programme, drying method, number of cycles and sample condition at measurement. Report the sign convention alongside the result. When change is calculated as final length minus initial length, a negative value means contraction and a positive value means growth.",
    example:
      "Suppose two perpendicular intervals both begin at 500 mm. After laundering the length measures 485 mm and the width measures 505 mm. The signed changes are minus 3% and plus 1%. Combining them into a single average would hide the growth across the width.",
    handoff:
      "Report each direction and the laundering conditions to finishing and pattern cutting. When two laboratories disagree, first compare the number of cycles and the drying procedure. A comparison against the order specification requires the method agreed for that order.",
    sources: [finishing, wash],
  },
};
