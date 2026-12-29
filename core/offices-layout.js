import { formsFor } from "./building-forms.js";
import { buyingOfficeStoreys } from "./buying-office-layout.js";
import { planCampus } from "./campus-layout.js";
import { stackedLineShell } from "./line-layout.js";
import { teachingStoreys } from "./teaching-layout.js";

// Design dimensions for the cross roads and their clearance from the blocks.
const CROSS_ROAD_CLEARANCE = 7.5;
const REAR_ROAD_CLEARANCE = 10;

export function planOffices(visitorPlan, buyingPlan, teachingPlan, standard) {
  const arrival = planCampus(visitorPlan, standard),
    [reception] = arrival.buildings,
    officeStoreys = buyingOfficeStoreys(buyingPlan, standard),
    officeShell = stackedLineShell(standard, officeStoreys),
    storeys = teachingStoreys(teachingPlan, standard).map((storey, level) => ({
      ...storey,
      floorNumber: 3 + level,
    })),
    shell = stackedLineShell(standard, storeys);
  const { eastWest, northSouth } = arrival.roads,
    crossRoads = northSouth.slice(0, -1),
    originalEastRoad = northSouth.at(-1),
    buyingX = crossRoads.at(-1) + officeShell.halfWidth + CROSS_ROAD_CLEARANCE,
    between = Math.max(
      originalEastRoad,
      buyingX + officeShell.halfWidth + CROSS_ROAD_CLEARANCE,
    ),
    teachingX = between + shell.halfWidth + CROSS_ROAD_CLEARANCE,
    roadX = teachingX + shell.halfWidth + CROSS_ROAD_CLEARANCE,
    rear = Math.min(
      eastWest[0],
      reception.z -
        Math.max(officeShell.north, shell.north) -
        REAR_ROAD_CLEARANCE,
    );
  return {
    ...arrival,
    name: "Offices",
    roads: {
      ...arrival.roads,
      eastWest: [+rear.toFixed(2), ...eastWest.slice(1)],
      northSouth: [...crossRoads, +between.toFixed(2), +roadX.toFixed(2)],
      reach: +(roadX + (arrival.roads.reach - originalEastRoad)).toFixed(2),
    },
    buildings: [
      { ...reception, name: visitorPlan.name, short: visitorPlan.name },
      {
        name: buyingPlan.name,
        short: buyingPlan.name,
        bn: "ক্রয় কার্যালয়",
        x: buyingX,
        z: reception.z,
        color: "#bc8b4e",
        form: formsFor(buyingPlan.slug, ["office"], officeShell)[0],
        shell: officeShell,
        line: officeStoreys[0].line,
        stackedLine: true,
        curbGroundFloor: true,
        footbridges: false,
        registerSlug: buyingPlan.slug,
        registerId: buyingPlan.campus,
        doorPost: buyingPlan.sections.find((section) => section.perFloor),
        storeys: officeStoreys,
      },
      {
        name: teachingPlan.name,
        short: teachingPlan.name,
        bn: "প্রশিক্ষণ ভবন",
        color: "#408979",
        form: formsFor(teachingPlan.slug, ["teaching"], shell)[0],
        shell,
        x: teachingX,
        z: reception.z,
        stackedLine: true,
        registerSlug: teachingPlan.slug,
        registerId: teachingPlan.campus,
        doorPost: teachingPlan.sections.find((section) => section.perFloor),
        storeys,
      },
    ],
  };
}
