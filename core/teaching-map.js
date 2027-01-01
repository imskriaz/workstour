// Single source of truth connecting LMS Curriculum modules (00–08),
// Academic Lessons (L1–L45), and canonical Formulas (F1–F9) without altering
// the underlying authored reference registries.
import {
  CURRICULUM,
  formulas as coreFormulas,
} from "./curriculum-directory.js";

const LESSON_MODULE = Object.freeze({
  "textile-worker-safety": "00",
  "factory-fire-emergency-response": "00",
  "fibre-preparation": "01",
  "cotton-spinning": "01",
  "cotton-alternative-spinning-routes": "01",
  "man-made-fibre-filament": "01",
  "jute-yarn": "01",
  "wool-yarn-routes": "01",
  "silk-reeling-and-throwing": "01",
  "textile-recycling-yarn": "01",
  "academic-yarn-overview": "01",
  weaving: "02",
  "warp-preparation": "02",
  "warp-preparation-denim-rope": "02",
  knitting: "02",
  nonwovens: "02",
  "nonwovens-independent-airlay": "02",
  dyeing: "03",
  "dyeing-independent-natural": "03",
  printing: "03",
  finishing: "03",
  "finishing-independent-mercerisation": "03",
  "colour-management-lab-dip": "03",
  "textile-chemical-management": "03",
  "textile-wastewater-treatment": "03",
  "pattern-cad-marker": "04",
  "fabric-inspection-spreading": "04",
  "cutting-bundling": "04",
  "specialty-knit-lingerie": "04",
  "embroidery-printing": "04",
  "garment-washing": "04",
  "trims-and-accessories": "04",
  "finishing-inspection-packing": "04",
  "apparel-finishing-packing": "04",
  "apparel-design-merchandising": "05",
  "production-planning-control": "05",
  "textile-warehouse-material-flow": "05",
  "sewing-line-engineering": "06",
  "textile-maintenance-tpm": "06",
  "textile-energy-utilities": "06",
  "fibre-quality-testing": "07",
  "yarn-and-fabric-testing": "07",
  "textile-quality-management": "07",
  "circular-textile-recycling": "07",
  "social-compliance-worker-voice": "07",
});

const FORMULA_LINKS = Object.freeze({
  molarity: { modules: ["03"], lessons: ["textile-chemical-management"] },
  dilution: { modules: ["03"], lessons: ["textile-chemical-management"] },
  "titration-concentration": {
    modules: ["03"],
    lessons: ["textile-chemical-management"],
  },
  neutralisation: { modules: ["03"], lessons: ["textile-chemical-management"] },
  pH: { modules: ["03"], lessons: ["textile-chemical-management"] },
  "cotton-count-to-tex": {
    modules: ["00", "01", "08"],
    lessons: ["cotton-spinning", "yarn-and-fabric-testing"],
  },
  "denier-to-tex": {
    modules: ["00", "01", "08"],
    lessons: ["man-made-fibre-filament", "yarn-and-fabric-testing"],
  },
  "twist-multiplier": {
    modules: ["01", "08"],
    lessons: ["cotton-spinning", "cotton-alternative-spinning-routes"],
  },
  "four-point-score": {
    modules: ["02", "04", "07", "08"],
    lessons: ["fabric-inspection-spreading", "weaving", "knitting"],
  },
  "marker-efficiency": {
    modules: ["04", "08"],
    lessons: ["pattern-cad-marker", "cutting-bundling"],
  },
  "fabric-gsm": {
    modules: ["00", "02", "04", "07", "08"],
    lessons: ["fabric-inspection-spreading", "yarn-and-fabric-testing"],
  },
  "line-efficiency": {
    modules: ["06", "04", "08"],
    lessons: ["sewing-line-engineering", "production-planning-control"],
  },
  "dimensional-shrinkage": {
    modules: ["03", "04", "07", "08"],
    lessons: ["garment-washing", "yarn-and-fabric-testing"],
  },
  dhu: {
    modules: ["04", "06", "07", "08"],
    lessons: ["textile-quality-management", "finishing-inspection-packing"],
  },
  "yarn-count-nm": {
    modules: ["00", "01", "08"],
    lessons: ["cotton-spinning", "wool-yarn-routes", "yarn-and-fabric-testing"],
  },
  "yarn-count-denier": {
    modules: ["01", "08"],
    lessons: ["man-made-fibre-filament", "silk-reeling-and-throwing"],
  },
  "yarn-length-from-mass": {
    modules: ["01", "05", "08"],
    lessons: ["cotton-spinning", "yarn-and-fabric-testing"],
  },
  "ne-to-nm": {
    modules: ["00", "01", "08"],
    lessons: ["cotton-spinning", "academic-yarn-overview"],
  },
  "fabric-cover-factor": {
    modules: ["02", "07", "08"],
    lessons: ["weaving", "warp-preparation", "yarn-and-fabric-testing"],
  },
  "fabric-yield": {
    modules: ["02", "04", "05", "08"],
    lessons: [
      "knitting",
      "fabric-inspection-spreading",
      "apparel-design-merchandising",
    ],
  },
  "fabric-consumption": {
    modules: ["04", "05", "08"],
    lessons: [
      "pattern-cad-marker",
      "apparel-design-merchandising",
      "production-planning-control",
    ],
  },
  "dyeing-liquor-ratio": {
    modules: ["03", "08"],
    lessons: [
      "dyeing",
      "colour-management-lab-dip",
      "textile-wastewater-treatment",
    ],
  },
  "chemical-gpl": {
    modules: ["03", "08"],
    lessons: ["dyeing", "finishing", "textile-chemical-management"],
  },
  "owf-percent": {
    modules: ["03", "08"],
    lessons: [
      "dyeing",
      "dyeing-independent-natural",
      "textile-chemical-management",
    ],
  },
  "shade-percent": {
    modules: ["03", "07", "08"],
    lessons: ["colour-management-lab-dip", "dyeing"],
  },
  "smv-capacity": {
    modules: ["04", "05", "06", "08"],
    lessons: ["sewing-line-engineering", "production-planning-control"],
  },
  oee: {
    modules: ["06", "05", "08"],
    lessons: [
      "textile-maintenance-tpm",
      "sewing-line-engineering",
      "production-planning-control",
    ],
  },
  "waste-percent": {
    modules: ["01", "06", "07", "08"],
    lessons: [
      "fibre-preparation",
      "cotton-spinning",
      "circular-textile-recycling",
    ],
  },
  "waste-cost-per-kg": {
    modules: ["01", "05", "06", "08"],
    lessons: ["cotton-spinning", "production-planning-control"],
  },
  "aql-defect-rate": {
    modules: ["04", "07", "08"],
    lessons: [
      "textile-quality-management",
      "finishing-inspection-packing",
      "apparel-finishing-packing",
    ],
  },
  "defects-per-million": {
    modules: ["06", "07", "08"],
    lessons: ["textile-quality-management", "sewing-line-engineering"],
  },
  "cost-per-piece": {
    modules: ["05", "04", "08"],
    lessons: ["apparel-design-merchandising", "production-planning-control"],
  },
  "energy-per-kg": {
    modules: ["03", "06", "07", "08"],
    lessons: ["textile-energy-utilities", "finishing"],
  },
  "water-per-kg": {
    modules: ["03", "07", "08"],
    lessons: [
      "textile-wastewater-treatment",
      "dyeing",
      "textile-energy-utilities",
    ],
  },
  "knit-loop-length": {
    modules: ["02", "07", "08"],
    lessons: ["knitting", "yarn-and-fabric-testing"],
  },
  "knit-stitch-density": {
    modules: ["02", "07", "08"],
    lessons: ["knitting", "yarn-and-fabric-testing"],
  },
  "loom-pick-rate": {
    modules: ["02", "06", "08"],
    lessons: ["weaving", "warp-preparation"],
  },
  "sam-standard-minute": {
    modules: ["04", "06", "08"],
    lessons: ["sewing-line-engineering", "production-planning-control"],
  },
  "line-target-hourly": {
    modules: ["04", "06", "08"],
    lessons: ["sewing-line-engineering", "production-planning-control"],
  },
  "air-permeability": {
    modules: ["02", "07", "08"],
    lessons: [
      "nonwovens",
      "nonwovens-independent-airlay",
      "yarn-and-fabric-testing",
    ],
  },
  "bursting-strength-corr": {
    modules: ["02", "07", "08"],
    lessons: [
      "knitting",
      "yarn-and-fabric-testing",
      "textile-quality-management",
    ],
  },
});

// Chapter links are explicit because the uploaded directory uses broader
// chapter names than the installed lesson catalogue. Keeping the map here
// makes every source chapter navigable without pretending that titles match.
const SOURCE_CHAPTER_LESSONS = Object.freeze({
  "00.1": ["academic-yarn-overview", "textile-warehouse-material-flow"],
  "00.2": ["fibre-quality-testing", "textile-recycling-yarn"],
  "00.3": ["academic-yarn-overview", "production-planning-control"],
  "00.4": [
    "textile-worker-safety",
    "textile-maintenance-tpm",
    "factory-fire-emergency-response",
  ],
  "01.1": ["fibre-preparation"],
  "01.2": ["fibre-preparation"],
  "01.3": ["cotton-spinning"],
  "01.4": ["cotton-alternative-spinning-routes"],
  "01.5": ["cotton-spinning"],
  "01.6": ["yarn-and-fabric-testing", "textile-quality-management"],
  "02.1": ["warp-preparation"],
  "02.2": ["weaving", "warp-preparation"],
  "02.3": ["weaving"],
  "02.4": ["knitting"],
  "02.5": ["knitting"],
  "02.6": ["nonwovens", "nonwovens-independent-airlay"],
  "02.7": ["yarn-and-fabric-testing", "textile-quality-management"],
  "03.1": ["textile-chemical-management", "textile-wastewater-treatment"],
  "03.2": ["dyeing"],
  "03.3": ["dyeing", "dyeing-independent-natural"],
  "03.4": ["dyeing"],
  "03.5": ["colour-management-lab-dip"],
  "03.6": ["printing"],
  "03.7": ["finishing", "finishing-independent-mercerisation"],
  "03.8": ["textile-chemical-management", "textile-wastewater-treatment"],
  "04.1": ["apparel-design-merchandising"],
  "04.2": ["pattern-cad-marker"],
  "04.3": ["fabric-inspection-spreading", "cutting-bundling"],
  "04.4": ["sewing-line-engineering"],
  "04.5": ["embroidery-printing"],
  "04.6": ["garment-washing"],
  "04.7": ["finishing-inspection-packing", "apparel-finishing-packing"],
  "04.8": ["textile-quality-management"],
  "05.1": ["apparel-design-merchandising"],
  "05.2": ["apparel-design-merchandising"],
  "05.3": ["production-planning-control"],
  "05.4": ["textile-warehouse-material-flow"],
  "06.1": ["sewing-line-engineering"],
  "06.2": ["sewing-line-engineering"],
  "06.3": ["textile-quality-management"],
  "06.4": ["sewing-line-engineering"],
  "07.1": ["fibre-quality-testing", "yarn-and-fabric-testing"],
  "07.2": ["colour-management-lab-dip", "textile-chemical-management"],
  "07.3": ["social-compliance-worker-voice", "textile-quality-management"],
  "07.4": ["circular-textile-recycling", "textile-warehouse-material-flow"],
  "08.1": ["textile-quality-management", "yarn-and-fabric-testing"],
  "08.2": ["academic-yarn-overview", "production-planning-control"],
  "08.3": [
    "textile-worker-safety",
    "factory-fire-emergency-response",
    "textile-chemical-management",
    "textile-wastewater-treatment",
    "production-planning-control",
    "textile-maintenance-tpm",
    "apparel-finishing-packing",
  ],
  "08.4": [
    "social-compliance-worker-voice",
    "apparel-design-merchandising",
    "academic-yarn-overview",
  ],
});

const slugify = (s) =>
  String(s || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

export function curriculumIdForLesson(lesson) {
  return LESSON_MODULE[lesson?.id] ?? "08";
}

export function curriculumTitleById(id) {
  return CURRICULUM.find((m) => m.id === id)?.title ?? "Reference";
}

export function buildFormulaRegistry(lessons = []) {
  const byId = new Map();
  const upsert = (entry, lessonId = "") => {
    const rawId = entry.id || slugify(entry.name);
    const id = rawId;
    if (!id) return null;
    const links = FORMULA_LINKS[id] ?? { modules: ["08"], lessons: [] };
    if (!byId.has(id)) {
      byId.set(id, {
        id,
        name: entry.name,
        expression: entry.expression,
        units: entry.units || "—",
        example: entry.example || "",
        source: entry.source || "TextileSchool calculators",
        sourceUrl:
          entry.sourceUrl || "https://www.textileschool.com/calculators/",
        curriculumIds: [...links.modules],
        lessonIds: [...links.lessons],
      });
    } else {
      const cur = byId.get(id);
      if (!cur.example && entry.example) cur.example = entry.example;
      if (cur.expression.length < String(entry.expression || "").length)
        cur.expression = entry.expression;
    }
    const target = byId.get(id);
    if (lessonId && !target.lessonIds.includes(lessonId))
      target.lessonIds.push(lessonId);
    return target;
  };
  for (const f of coreFormulas) upsert(f);
  for (const l of lessons) for (const f of l.formulas ?? []) upsert(f, l.id);
  const validLessonIds = new Set(lessons.map((l) => l.id));
  return [...byId.values()].map((f, index) => ({
    ...f,
    code: `F${index + 1}`,
    lessonIds: f.lessonIds.filter((lid) =>
      validLessonIds.size ? validLessonIds.has(lid) : true,
    ),
  }));
}

export function formulaIdsForLesson(lesson, formulaRegistry) {
  const directNames = new Set(
    (lesson?.formulas ?? []).map((f) => slugify(f.id || f.name)),
  );
  return formulaRegistry
    .filter((f) => f.lessonIds.includes(lesson.id) || directNames.has(f.id))
    .map((f) => f.id);
}

export function enrichCurriculumDirectory(
  curriculum,
  masterDirectory,
  lessons,
  formulaRegistry,
) {
  const lessonsByMod = new Map();
  for (const l of lessons) {
    const mid = curriculumIdForLesson(l);
    if (!lessonsByMod.has(mid)) lessonsByMod.set(mid, []);
    lessonsByMod.get(mid).push(l.id);
  }
  const masterById = new Map(
    (masterDirectory ?? []).map((m) => [m.moduleId, m]),
  );
  return curriculum.map((mod) => {
    const master = masterById.get(mod.id);
    const modLessons =
      mod.id === "08"
        ? [
            ...new Set([
              ...(lessonsByMod.get(mod.id) ?? []),
              ...["08.1", "08.2", "08.3", "08.4"].flatMap(
                (ch) => SOURCE_CHAPTER_LESSONS[ch] ?? [],
              ),
            ]),
          ].filter((id) => lessons.some((l) => l.id === id))
        : (lessonsByMod.get(mod.id) ?? []);
    const modFormulas = formulaRegistry
      .filter((f) => f.curriculumIds.includes(mod.id))
      .map((f) => f.id);
    return {
      ...mod,
      code: `M${mod.id}`,
      topicCount: mod.topics?.length ?? 0,
      chapterCount: master?.submodules?.length ?? 0,
      submodules: master?.submodules ?? [],
      lessonIds: modLessons,
      formulaIds: modFormulas,
    };
  });
}

export function enrichSourceDirectory(
  masterDirectory,
  lessons = [],
  processSummaries = [],
) {
  const validLessons = new Set(lessons.map((lesson) => lesson.id));
  return (masterDirectory ?? []).map((module) => ({
    ...module,
    submodules: (module.submodules ?? []).map((chapter) => {
      const lessonIds = (SOURCE_CHAPTER_LESSONS[chapter.id] ?? []).filter(
        (id) => validLessons.has(id),
      );
      const processIds = processSummaries
        .filter((process) =>
          (process.academicIds ?? []).some((id) => lessonIds.includes(id)),
        )
        .map((process) => process.id);
      return { ...chapter, lessonIds, processIds };
    }),
  }));
}

export function cleanMasterText(raw) {
  return String(raw ?? "")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\$([^$]+)\$/g, "$1")
    .trim();
}
