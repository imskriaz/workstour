// Curated tools and catalogues that support the textile lessons.
// External pages are linked for their current calculators and machine records.
export const TEXTILE_TOOLS = Object.freeze([
  {
    id: "textileschool-calculators",
    title: "TextileSchool calculator directory",
    kind: "calculator-directory",
    category: "Calculators",
    description:
      "Searchable textile calculators for yarn, fabric, wet processing, finishing, garmenting and quality work. Use the linked formula pages as the current external reference.",
    source: "TextileSchool",
    sourceUrl: "https://www.textileschool.com/calculators/",
  },
  {
    id: "waste-cascade",
    title: "Spinning waste cascade",
    kind: "cost-and-waste",
    category: "Spinning",
    description:
      "Stage-by-stage waste cost view for opening, carding, drawing, combing and winding. Compare the material value retained at each stage before setting a loss target.",
    source: "TextileSchool Pro Mill Projects",
    sourceUrl: "https://www.textileschool.com/pro/waste-cascade/",
  },
  {
    id: "machinery-specifications",
    title: "Textile machinery specifications",
    kind: "machinery-directory",
    category: "Machinery",
    description:
      "Search published machine figures by class, process stage, builder and model. Use the builder literature linked from each record when checking a Works Tour installation.",
    source: "TextileSchool Machinery",
    sourceUrl: "https://www.textileschool.com/machinery/",
  },
  {
    id: "yarn-count-converter",
    title: "Yarn count conversion",
    kind: "calculator",
    category: "Yarn",
    description:
      "Convert between English cotton count, metric count, Tex and Denier while retaining the unit and fibre-system assumption.",
    source: "Works Tour formula sheet",
    sourceUrl: "/library/formula/cotton-count-to-tex",
  },
  {
    id: "fabric-consumption-planner",
    title: "Fabric consumption planner",
    kind: "calculator",
    category: "Garmenting",
    description:
      "Estimate garment fabric requirement from marker length, usable width, ply plan, piece ratio and marker efficiency.",
    source: "Works Tour formula sheet",
    sourceUrl: "/library/formula/fabric-consumption",
  },
  {
    id: "dye-recipe-dose-sheet",
    title: "Dye recipe dose sheet",
    kind: "calculator",
    category: "Wet processing",
    description:
      "Translate liquor ratio, batch mass, percentage-on-weight-of-fibre and grams-per-litre additions into a traceable batch dose.",
    source: "Works Tour formula sheet",
    sourceUrl: "/library/formula/dyeing-liquor-ratio",
  },
  {
    id: "quality-sampling-check",
    title: "Quality sampling check",
    kind: "calculator",
    category: "Quality",
    description:
      "Record sample size, observed defects and the resulting defect rate for an inspection or AQL worksheet.",
    source: "Works Tour formula sheet",
    sourceUrl: "/library/formula/aql-defect-rate",
  },
  {
    id: "line-capacity-planner",
    title: "Line capacity planner",
    kind: "calculator",
    category: "Production",
    description:
      "Estimate theoretical pieces per shift from operators, available minutes, garment SAM and target efficiency.",
    source: "Works Tour formula sheet",
    sourceUrl: "/library/formula/smv-capacity",
  },
  {
    id: "oee-check",
    title: "OEE check",
    kind: "calculator",
    category: "Production",
    description:
      "Combine availability, performance and quality into one equipment effectiveness result for a recorded shift.",
    source: "Works Tour formula sheet",
    sourceUrl: "/library/formula/oee",
  },
  {
    id: "ai-textile-tutor",
    title: "AI textile tutor",
    kind: "ai-assistant",
    category: "AI-assisted",
    description:
      "Ask the Works Tour AI assistant to explain a formula, process, lesson or object using the Library context. Answers remain guidance and do not replace a manual, measurement or safety procedure.",
    source: "Works Tour AI assistant",
    sourceUrl: "/library/tools#ai-assistant",
    action: "open-ai-assistant",
  },
  {
    id: "ai-source-reviewer",
    title: "AI source and model reviewer",
    kind: "ai-assistant",
    category: "AI-assisted",
    description:
      "Use the AI assistant to compare named sources, identify missing evidence and prepare a review checklist. Keep every conclusion at reference level until factory evidence is verified.",
    source: "Works Tour AI assistant",
    sourceUrl: "/library/tools#ai-assistant",
    action: "open-ai-assistant",
  },
]);

export const textileTools = TEXTILE_TOOLS;
