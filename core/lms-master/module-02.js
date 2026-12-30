export const LMS_2 = Object.freeze({
  moduleId: "02",
  title: "Fabric Manufacturing — Weaving, Knitting & Nonwovens",
  pillars: ["Mach", "Proc"],
  submodules: [
    {
      id: "02.1",
      title: "Woven Preparatory Processes",
      qualifier: "",
      lessons:
        "Cone Winding; Direct vs. Sectional Warping; Sizing (Recipe, Add-on %, Wet Pick-up); Drawing-in, Denting & Knotting.",
      assets:
        "`Mach` Direct Warper, Sectional Warper, Multi-Cylinder Sizing Machine, Auto Drawing-in & Tying-in Machine | `Rec` Sizing Recipe.",
      task: "**See:** Walk through the 3D Sizing sow-box, squeeze rollers, and drying cylinders. **Make:** Calculate warper beams, total ends, and size add-on % for $40 \\times 40 / 130 \\times 70$ poplin. **Remake:** Adjust sizing viscosity and squeeze pressure to fix high warp breakage on the loom.",
    },
    {
      id: "02.2",
      title: "Weaving Technologies",
      qualifier: "",
      lessons:
        "Primary/Secondary/Auxiliary Loom Motions; Tappet, Dobby & Electronic Jacquard Shedding; Air-Jet, Rapier, Projectile & Water-Jet Looms; Production & Cover Factor.",
      assets:
        "`Mach` Air-Jet Loom (main/relay nozzles), Rapier Loom, Electronic Jacquard Gantry | `Role` Loom Tuner / Weaver.",
      task: "**See:** Inspect 3D shedding, picking, and beat-up timing diagrams on an Air-Jet loom. **Make:** Calculate daily production (m/day) and cover factor at 850 RPM / 88% efficiency. **Remake:** Retime relay nozzle air pressure to eliminate weft-stop marks.",
    },
    {
      id: "02.3",
      title: "Woven Fabric Structures & Analysis",
      qualifier: "",
      lessons:
        "Plain, Twill, Satin/Sateen; Oxford, Poplin, Herringbone, Ripstop, Denim; Fabric Dissection (EPI, PPI, Crimp %, GSM).",
      assets:
        "`Equip` Pick Glass, Crimp Tester, Yarn Count Balance | `Rec` Drafting & Lifting Plans.",
      task: "**See:** Rotate 3D yarn interlacement models for Plain, 3/1 Twill, and 5-end Satin. **Make:** Dissect a swatch to produce its drafting/lifting plan and GSM. **Remake:** Re-engineer a 3/1 twill denim construction to reduce fabric weight by 15% while maintaining cover.",
    },
    {
      id: "02.4",
      title: "Weft Knitting (Circular)",
      qualifier: "",
      lessons:
        "Latch Needles, Sinkers, Cams, Cylinders/Dials; Single Jersey (Plain, Pique, Fleece, Lycra); Double Jersey (Rib, Interlock, Ponte Roma); Gauge ($E$), Stitch Length ($SL$) & GSM Control.",
      assets:
        "`Mach` Single Jersey Circular Machine, Rib/Interlock Machine, Positive Yarn Feeder (MPF), Lycra Feeder | `Role` Knitting Master.",
      task: "**See:** Watch the 3D latch needle & sinker loop-formation cycle and cam-box tracks. **Make:** Draw cam tracks for Pique & $1 \\times 1$ Rib and calculate grey GSM. **Remake:** Adjust MPF pulley and stitch length to fix a 12 GSM underweight issue and eliminate Barré.",
    },
    {
      id: "02.5",
      title: "Flatbed (Sweater) & Warp Knitting",
      qualifier: "",
      lessons:
        "V-Bed Flatbed Knitting (Shima Seiki / Stoll), Shaping & Linking; Warp Knitting (Tricot & Raschel), Mesh & Lace.",
      assets:
        "`Mach` Computerized V-Bed Flatbed Machine, Linking Machine, Tricot Warp Knitter | `Rec` Knitting Program.",
      task: "**See:** Explore 3D V-bed needle transfer and Tricot guide-bar lapping. **Make:** Map weft-knitted vs. warp-knitted properties to 3 commercial garments. **Remake:** Redesign a cut-and-sew sweater panel into a fully-fashioned V-bed knit to reduce yarn waste.",
    },
    {
      id: "02.6",
      title: "Nonwovens & Technical Textiles",
      qualifier: "",
      lessons:
        "Spunbond, Meltblown, Carded Webs; Thermal, Chemical & Mechanical Bonding; Fusible Interlinings, Medical & Protective Textiles.",
      assets:
        "`Mach` Spunbond Line, Needle-Punching Loom, Fusing Press | `Rec` Interlining Selection Matrix.",
      task: "**See:** Inspect 3D nonwoven web bonding structures. **Make:** Select fusible interlinings for shirt collar, blazer front, and polo placket. **Remake:** Troubleshoot interlining bubbling/strike-through by adjusting fusing temperature, pressure, and dwell time.",
    },
    {
      id: "02.7",
      title: "Grey Fabric Inspection",
      qualifier: "",
      lessons:
        "4-Point Inspection System; Weaving & Knitting Defects (Barré, Patta, Lycra Drop, Holes, Oil Spots, Reed Marks).",
      assets:
        "`Mach` Illuminated Fabric Inspection Machine | `Role` Grey QC Inspector | `Rec` 4-Point Inspection Log.",
      task: "**See:** Run a virtual 100-yard roll over the 3D inspection table and flag defects. **Make:** Compute points per 100 sq. yd and issue Pass/Fail. **Remake:** Trace the top 2 defects back to the exact weaving/knitting machine setting and write a preventive action.",
    },
  ],
});
