import { LAB_OBJECTS, LAB_SURFACES } from "./lab-objects.js";
import { layoutLine, sectionLineItems } from "./line-layout.js";
import { LINE_ROOM_BAND_GAP, lineRooms } from "./line-rooms.js";
import { withWorkSurfaces } from "./object-placements.js";
import {
  arrangeStudentServices,
  STUDENT_SERVICE_OBJECTS,
  STUDENT_SERVICE_SURFACES,
} from "./student-service-objects.js";

// Training workshops with heavier equipment and wet services stay on the
// ground. The first upper storey groups instruments and computing, and the
// top storey groups seminar and student services. Room dimensions are design values.
const LEVELS = [
  {
    name: "Reception and textile workshops",
    template: 60,
    sections: [
      "block-gate-and-security",
      "gate-reception",
      "block-reception",
      "block-office",
      "block-fire-and-safety",
      "yarn-spinning-teaching",
      "weaving-and-knitting-teaching",
      "garment-sewing-teaching",
      "wet-processing-teaching",
      "drawing-office-and-workshop",
      "engineering-room",
      "block-store",
      "block-cleaning-and-welfare",
      "chemistry-lab",
      "chemical-waste-and-effluent",
    ],
  },
  {
    name: "Textile testing and design laboratories",
    template: 57,
    objects: LAB_OBJECTS,
    surfaces: LAB_SURFACES,
    sections: [
      "fibre-and-microscopy-lab",
      "physics-and-colour-lab",
      "fabric-testing-teaching",
      "statistics-and-quality-room",
      "design-studio-and-computer-room",
    ],
  },
  {
    name: "Seminar, library and student services",
    template: 59,
    objects: STUDENT_SERVICE_OBJECTS,
    surfaces: STUDENT_SERVICE_SURFACES,
    sections: [
      "seminar-room",
      "library-and-resource-room",
      "student-rest-and-prayer-room",
      "staff-room",
    ],
  },
];

// Ceiling-mounted groups skipped by the floor-area packer. Approximate sizes
// and locations are design values. Keep the entrances under camera coverage.
const OVERHEAD = {
  "CCTV camera": {
    kind: "cctv",
    size: [0.17, 0.17, 0.42],
    fourths: [0.04, 0.15, 0.72, 0.91],
  },
  "Smoke detector, block": {
    kind: "smoke-detector",
    size: [0.11, 0.11, 0.054],
  },
};
const CEILING_UNDERSIDE = 5.31;

function withOverhead(line, sections, bay) {
  const groups = [...line.groups];
  let number = groups.at(-1).items.at(-1).n;
  for (const { id, machines } of sections) {
    for (const [name, count] of machines ?? []) {
      const fixture = OVERHEAD[name];
      if (!fixture) continue;
      const {
        kind,
        size: [length, width, height],
        fourths,
      } = fixture;
      const items = Array.from({ length: count }, (_, index) => ({
        along: "x",
        x:
          line.width *
          (fourths ? (index % 2 ? 0.32 : -0.32) : ((index % 4) - 1.5) * 0.2),
        y: CEILING_UNDERSIDE - height / 2,
        z:
          bay.depth -
          (line.depth + bay.depth) *
            (fourths?.[index] ??
              (Math.floor(index / 4) + 0.5) / Math.ceil(count / 4)),
        n: ++number,
      }));
      groups.push({
        name,
        section: id,
        count,
        kind,
        length,
        width,
        height,
        service: 0,
        basis: "design",
        overhead: true,
        items,
      });
    }
  }
  return { ...line, groups };
}

export function teachingStoreys(plan, shell) {
  const remaining = new Map(
    plan.sections
      .filter((section) => !section.perFloor)
      .map((section) => [section.id, section]),
  );
  const bay = {
    halfWidth: shell.hallHalfWidth,
    depth: 2 * shell.hallHalfDepth,
  };
  const storeys = LEVELS.map(
    ({ name, template, sections: ids, objects, surfaces }) => {
      const sections = ids.map((id) => {
        const section = remaining.get(id);
        if (!section)
          throw Error(`${plan.slug} has no available section ${id}`);
        remaining.delete(id);
        return section;
      });
      const inventory = sections.flatMap(sectionLineItems);
      const line = layoutLine(inventory, bay, { bandGap: LINE_ROOM_BAND_GAP });
      return { name, template, sections, line, objects, surfaces };
    },
  );
  if (remaining.size)
    throw Error(
      `${plan.slug} needs a floor for ${[...remaining.keys()].join(", ")}`,
    );
  const halfWidth = Math.max(...storeys.map(({ line }) => line.width / 2)),
    north = Math.max(...storeys.map(({ line }) => line.depth));
  return storeys.map(({ line, sections, objects, surfaces, ...floor }) => {
    const fitted = withOverhead(line, sections, bay);
    return {
      ...floor,
      sections,
      line: {
        ...fitted,
        ...lineRooms(line, sections, bay, halfWidth, north),
        ...(objects && {
          objects,
          groups: withWorkSurfaces(
            fitted.groups.map(arrangeStudentServices),
            surfaces,
            bay,
          ),
        }),
      },
    };
  });
}
