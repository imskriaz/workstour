export const LMS_3 = Object.freeze({
  moduleId: "03",
  title: "Wet Processing — Dyeing, Printing & Finishing",
  pillars: ["Mach", "Rec", "Proc"],
  submodules: [
    {
      id: "03.1",
      title: "Water Treatment & Textile Auxiliaries",
      qualifier: "",
      lessons:
        "Water Hardness, pH, TDS & WTP; Surfactants, Sequestering, Leveling, Softeners & Enzymes.",
      assets:
        "`Mach` Water Softening Plant (Resin Beds, Brine Tank) | `Equip` pH/TDS Meter | `Rec` Water Quality Log.",
      task: "**See:** Tour the 3D Water Treatment Plant flow. **Make:** Specify WTP dosing and sequestering adjustments from a raw water report. **Remake:** Resolve calcium-spot dyeing defects caused by a saturated resin bed.",
    },
    {
      id: "03.2",
      title: "Pretreatment Processes",
      qualifier: "",
      lessons:
        "Singeing & Desizing; Scouring & Bleaching; Mercerizing & Bio-Polishing; Heat Setting (Elastane/Synthetics).",
      assets:
        "`Mach` Gas Singeing Machine, Mercerizer, Stenter (Heat Setting) | `Rec` Pretreatment SOP.",
      task: "**See:** Inspect 3D gas-burner singeing and caustic mercerizing tension zones. **Make:** Write a pretreatment route for 95% Cotton / 5% Elastane Single Jersey. **Remake:** Fix uneven absorbency and yellowing by rebalancing $H_2O_2$ stabilizer and heat-set temperature.",
    },
    {
      id: "03.3",
      title: "Dyeing Theory & Dye Classes",
      qualifier: "",
      lessons:
        "Reactive (Cotton/Viscose); Disperse (Polyester HTHP); Vat, Sulfur, Indigo (Denim Rope/Slasher); Blend Dyeing (CVC, PC).",
      assets:
        "`Proc` Exhaust vs. Continuous Dyeing Line, Indigo Rope Dyeing Range | `Rec` Dyeing Time-Temp Curve.",
      task: "**See:** Visualize 3D dye exhaustion/fixation stages and Indigo skying oxidation racks. **Make:** Design a two-bath dyeing curve for 60/40 CVC dark navy. **Remake:** Optimize the curve to cut process time by 45 minutes and reduce water consumption by 20%.",
    },
    {
      id: "03.4",
      title: "Dyeing Machinery & Recipe Calculations",
      qualifier: "",
      lessons:
        "Soft-Flow, Jet, Jigger, Yarn Package Dyeing; Pad-Dry-Cure, Pad-Steam, CPB; Recipe Math ($\\% \\text{ owf}$, $\\text{g/L}$, $M:L$ Ratio, Pick-up %).",
      assets:
        "`Mach` HTHP Soft-Flow Dyeing Machine, Yarn Package Dyer, Pad-Steam Range, Auto Chemical Dispensing | `Role` Dyeing Master.",
      task: "**See:** Inspect the 3D Soft-Flow nozzle, heat exchanger, and chemical dosing tank. **Make:** Calculate bulk dyes, salt, soda ash, and water for a 500 kg batch at $M:L = 1:8$. **Remake:** Convert the recipe from $M:L = 1:10$ to ultra-low $M:L = 1:5$ without causing unlevel dyeing.",
    },
    {
      id: "03.5",
      title: "Color Science & Lab Operations",
      qualifier: "",
      lessons:
        "Lab Dip Development & RFT (Right-First-Time); Spectrophotometry, Lightbox ($D65$, $TL84$, $CWF$) & CMC $\\Delta E$.",
      assets:
        "`Equip` Spectrophotometer, Color Matching Lightbox, IR Lab Dyeing Machine, Auto Pipetting | `Role` Colorist.",
      task: "**See:** Evaluate metameric shades inside the 3D Lightbox under $D65$ vs. $TL84$. **Make:** Interpret a $\\Delta E = 1.15$ reading ($\\Delta L, \\Delta a, \\Delta b$). **Remake:** Formulate a corrective shading addition to bring bulk lot within $\\Delta E < 0.8$.",
    },
    {
      id: "03.6",
      title: "Textile Printing",
      qualifier: "",
      lessons:
        "Flatbed, Rotary Screen, Transfer & Digital (DTG/DTF/Sublimation); Pigment, Reactive, Discharge, Plastisol; Engraving & Curing.",
      assets:
        "`Mach` Rotary Screen Printer, Digital Pigment Printer, Loop Steamer, Curing Chamber | `Rec` Print Paste Recipe.",
      task: "**See:** Inspect 3D rotary screen squeegee pressure, color registration, and loop steamer. **Make:** Recommend printing method and paste for 3 buyer artworks. **Remake:** Fix screen mis-registration and poor crocking fastness on a dark pigment print.",
    },
    {
      id: "03.7",
      title: "Mechanical & Chemical Finishing",
      qualifier: "",
      lessons:
        "Slitting, Hydro-Extracting, Stentering (Overfeed, Bowing/Skewing); Open-Width & Tubular Compacting, Sanforizing; Brushing, Peaching; Functional Finishes.",
      assets:
        "`Mach` Slitter-Opener, 8-Chamber Stenter, Open-Width Compactor, Sanforizer, Raising/Peaching Machine | `Role` Finishing Engineer.",
      task: "**See:** Inspect 3D Stenter pin-chains, Mahlo weft straightener, and Compactor felt/shoe. **Make:** Set standard finishing parameters for 180 GSM Single Jersey. **Remake:** Troubleshoot $-7\\%$ lengthwise shrinkage and $6\\%$ spirality by adjusting overfeed, width, and compaction %.",
    },
    {
      id: "03.8",
      title: "ETP, ZDHC & Chemical Management",
      qualifier: "",
      lessons:
        "Biological/Chemical ETP & ZLD; ZDHC MRSL, Chemical Inventory & Wastewater Parameters (BOD, COD, TSS, pH).",
      assets:
        "`Mach` ETP Equalization Tank, Aeration Basin, Clarifier, Filter Press, RO/ZLD Plant | `Role` ETP/Compliance Officer.",
      task: "**See:** Tour the 3D ETP from raw dye-house effluent to treated discharge. **Make:** Audit a mock chemical inventory against ZDHC MRSL. **Remake:** Replace 3 non-compliant auxiliaries and adjust ETP aeration/dosing to bring COD below discharge limits.",
    },
  ],
});
