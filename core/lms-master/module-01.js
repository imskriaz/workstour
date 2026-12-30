export const LMS_1 = Object.freeze({
  moduleId: "01",
  title: "Yarn Manufacturing — Spinning",
  pillars: ["Mach", "Proc"],
  submodules: [
    {
      id: "01.1",
      title: "Raw Material Selection, Mixing & Blowroom",
      qualifier: "",
      lessons:
        "Cotton Grading & HVI Testing (UHML, Micronaire, Strength, Trash); Bale Management & Laydown; Blowroom Opening, Cleaning & Blending.",
      assets:
        "`Mach` Automatic Bale Plucker, Uniclean, Multimixer, Chute Feed | `Equip` HVI Testing Machine | `Rec` 20-Bale Laydown Sheet.",
      task: "**See:** Trace cotton tuft movement through the 3D Blowroom line. **Make:** Design a balanced 20-bale laydown from 4 HVI lots. **Remake:** Adjust the laydown and beater speed to fix high trash % without increasing fiber rupture.",
    },
    {
      id: "01.2",
      title: "Carding, Drawing & Combing",
      qualifier: "",
      lessons:
        "Carding (Cylinder/Flat Settings, Nep Removal); Draw Frame (Doubling, Drafting, Auto-leveling); Lap Former & Comber (Noil %).",
      assets:
        "`Mach` High-Production Card, Breaker/Finisher Draw Frame, Unilap, Comber | `Role` Spinning Technician.",
      task: "**See:** Zoom into the 3D Carding cylinder-to-flat zone and Comber nipper. **Make:** Calculate total draft, production (kg/hr), and noil %. **Remake:** Modify card flat settings and comber noil % to reduce neps by 20%.",
    },
    {
      id: "01.3",
      title: "Roving & Ring Spinning",
      qualifier: "",
      lessons:
        "Simplex (Drafting, Twisting, Bobbin Building); Ring Frame (Drafting Zone, Ring-Traveler, Balloon Control); Twist Calculations (TPI, TPM, $TM$).",
      assets:
        "`Mach` Simplex (Speed Frame), Ring Spinning Frame (with drafting rollers, ring, traveler, spindle) | `Rec` Spinning Plan.",
      task: "**See:** Inspect the 3D Ring-Traveler balloon and 3-over-3 drafting zone. **Make:** Calculate TPI and spindle speed for $30^s$ $Ne$ knitting ($TM=3.5$) vs. warp ($TM=4.2$) yarn. **Remake:** Re-select traveler weight and spacer to fix high end-breakage rate.",
    },
    {
      id: "01.4",
      title: "Modern Spinning Technologies",
      qualifier: "",
      lessons:
        "Rotor (Open-End) Spinning; Compact Spinning; Air-Jet (Vortex) Spinning; Core-Spun (Elastane) Yarn.",
      assets:
        "`Mach` Rotor Spinning Box, Compact Condensation Zone, Air-Jet Vortex Nozzle | `Rec` Yarn Comparison Matrix.",
      task: "**See:** Compare internal 3D yarn-formation animations across Ring, Rotor, Compact, and Vortex. **Make:** Build a technical selection matrix (strength, hairiness, cost, end-use). **Remake:** Convert a conventional ring-spun denim warp spec into a core-spun Elastane spec.",
    },
    {
      id: "01.5",
      title: "Post-Spinning Operations",
      qualifier: "",
      lessons:
        "Autoconer Winding, Splicing & Electronic Yarn Clearing; Doubling & TFO Twisting; Yarn Conditioning (Xorella); Cone Packing.",
      assets:
        "`Mach` Autoconer, TFO Twister, Yarn Conditioning Autoclave | `Equip` Splicer & Uster Quantum Clearer.",
      task: "**See:** Observe 3D pneumatic splicing and optical clearing on the Autoconer. **Make:** Set NSL/T clearing curve limits. **Remake:** Adjust clearer cuts to recover 5% winding efficiency without passing objectionable slubs.",
    },
    {
      id: "01.6",
      title: "Yarn Quality Control & Defects",
      qualifier: "",
      lessons:
        "Uster Evenness ($U\\%$, $CVm\\%$, IPI); Single Yarn Strength (RKM) & CSP; Common Yarn Defects & Root Causes.",
      assets:
        "`Equip` Uster Tester (UT6), Tensorapid, Lea Strength Tester, Blackboard Winder | `Role` QC Lab Engineer.",
      task: "**See:** Inspect 3D yarn defects (thick/thin places, neps, hairiness) in the lab. **Make:** Interpret a Uster Spectrogram & IPI report. **Remake:** Trace a periodic fault wavelength back to the exact faulty roller in the 3D Draw/Ring frame and fix it.",
    },
  ],
});
