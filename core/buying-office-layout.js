import { layoutLine, sectionLineItems } from "./line-layout.js";
import { fitBuyingObjects } from "./buying-office-fitout.js";
import { LINE_ROOM_BAND_GAP, lineRoomPartitions } from "./line-rooms.js";
import { SAMPLE_ROOM_OBJECTS } from "./sample-room-objects.js";
import { addSampleFitout, sampleOrder } from "./sample-room-layout.js";

// Ground office fit-out in building-local metres. The Dhaka BESTSELLER office
// documents reception leading to glass-fronted rooms before the workstations.
// Dimensions, placements and clearances here are design values.
const ROOM = Object.freeze({ width: 6, front: 6, rear: 1.6, entry: 1.8 });
const WALL = Object.freeze({ thickness: 0.12, height: 3.05 });
const TABLE = Object.freeze({ length: 3.6, width: 1.2, height: 0.76 });
const CHAIR = Object.freeze({ length: 0.51, width: 0.51, height: 0.88 });
const BOARD = Object.freeze({ length: 1.55, width: 0.12, height: 0.85 });
const MEETINGS = "meeting-rooms";

export function buyingOfficeStoreys(plan, standard) {
  const sections = plan.sections.filter(({ perFloor }) => !perFloor),
    officeSections = sections.filter(({ upperStorey }) => !upperStorey),
    sampleSections = sections.filter(({ upperStorey }) => upperStorey),
    bay = {
      halfWidth: standard.hallHalfWidth,
      depth: 2 * standard.hallHalfDepth,
    };
  const officeLine = layoutLine(officeSections.flatMap(sectionLineItems), bay),
    sample = layoutLine(
      sampleSections.flatMap((section) => {
        const items = sectionLineItems(section);
        return section.id === "sample-room"
          ? items.sort(([a], [b]) => sampleOrder(a) - sampleOrder(b))
          : items;
      }),
      bay,
      { bandGap: LINE_ROOM_BAND_GAP },
    );
  if (!officeLine || !sample)
    throw Error(`${plan.slug} needs a line for both storeys`);
  const office = fitBuyingObjects(fitBuyingOffice(officeLine, bay), bay),
    sampleWithFitout = addSampleFitout(sample),
    halfWidth = Math.max(office.width, sampleWithFitout.width) / 2,
    north = Math.max(office.depth, sample.depth);
  return [
    {
      name: "Buying office",
      template: 59,
      sections: officeSections,
      line: {
        ...office,
        summary: {
          input:
            "Buyer briefs, specifications, supplier swatches and tagged samples",
          output:
            "Costings, sample approvals, revision requests and courier dispatches",
          explain:
            "Reception takes buyers to the showroom and meeting rooms. Merchandising issues the sample brief and approved materials to the upper sample room. Tagged samples come back for buyer review, approval and dispatch.",
        },
        handoffs: [
          {
            to: "pattern-room",
            label: "Tech pack and sample request to pattern making",
            type: "service",
          },
          {
            to: "swatch-and-trim-library",
            label: "Approved swatches and trims to the sample room",
            type: "sample",
          },
          {
            from: "technical-and-fit",
            label: "Tagged samples and fit notes to buyer review or dispatch",
            type: "sample",
          },
        ],
      },
    },
    {
      name: "Sample room",
      template: 29,
      floorNumber: 6,
      sections: sampleSections,
      line: {
        ...sampleWithFitout,
        objects: SAMPLE_ROOM_OBJECTS,
        partitions: lineRoomPartitions(
          sampleWithFitout,
          sampleSections,
          bay,
          halfWidth,
          north,
        ),
        summary: {
          input:
            "Tech packs, fabric, trims, approved swatches and colour targets",
          output: "Tagged trial garments, fit notes and pattern revisions",
          explain:
            "Issue fabric and trim references, check lab dips against the colour standard, prepare the pattern, then cut, sew and tag the garment. Fit staff check measurements and send corrections back to pattern making or release the sample to the ground office. Colour approval can run alongside pattern work.",
        },
      },
    },
  ];
}

const position = (x, z, along = "x", extra) => ({ x, z, along, ...extra });

function reviewRooms() {
  const { width, front, rear } = ROOM;
  return [
    ["sample-review", "Sample review room", 2.5],
    ["buyer-meeting", "Buyer meeting room", 8.5],
    ["meeting", "Meeting room", 14.5],
  ].map(([id, name, west]) => ({
    id,
    name,
    x: west + width / 2,
    z: (front + rear) / 2,
    width,
    depth: front - rear,
    entry: {
      x: west + 1.6,
      z: front,
      width: ROOM.entry,
      along: "x",
      facing: "+z",
    },
  }));
}

function partitionsOf(rooms) {
  const { thickness, height } = WALL;
  const wall = (room, name, x, z, width, depth, finish = "solid") => ({
    id: `${room.id}-${name}`,
    room: room.id,
    x,
    z,
    width,
    depth,
    height,
    finish,
  });
  const partitions = [];
  for (const [index, room] of rooms.entries()) {
    const { x, z, width, depth, entry } = room;
    const west = x - width / 2,
      east = x + width / 2;
    partitions.push(
      wall(room, "west", west, z, thickness, depth),
      wall(room, "rear", x, ROOM.rear, width, thickness),
    );
    if (index === rooms.length - 1)
      partitions.push(wall(room, "east", east, z, thickness, depth));
    const leftJamb = entry.x - entry.width / 2,
      rightJamb = entry.x + entry.width / 2;
    for (const [side, from, to] of [
      ["left", west, leftJamb],
      ["right", rightJamb, east],
    ])
      partitions.push(
        wall(
          room,
          side,
          (from + to) / 2,
          entry.z,
          to - from,
          thickness,
          "glass",
        ),
      );
  }
  return partitions;
}

function chairsOf({ x, z }) {
  const row = (offset, yaw) =>
    Array.from({ length: 5 }, (_, index) =>
      position(x + (index - 2) * 0.64, z + offset, "x", { yaw }),
    );
  return [
    ...row(-0.96, 0),
    ...row(0.88, Math.PI),
    // Spare seats face into the room from the rear, leaving continuous
    // circulation past the ends of the table to the presentation wall.
    ...[0.71, 1.33].map((offset) => position(x + offset, ROOM.rear + 0.51)),
  ];
}

function fitBuyingOffice(line, bay) {
  const rooms = reviewRooms(),
    [showroom, ...meetingRooms] = rooms,
    partitions = partitionsOf(rooms);
  const moves = new Map([
    ["Reception desk", { items: [position(-4.75, 6.15)] }],
    ["Telephone exchange", { items: [position(-14.5, 5.45)] }],
    ["Waiting sofa", { items: [position(-8.9, 5.2), position(-11.6, 5.2)] }],
    [
      "Filing cabinet",
      {
        items: [
          null,
          null,
          null,
          position(-3.95, 2.1),
          position(-5.65, 2.1),
          position(-7.35, 2.1),
        ],
      },
    ],
    [
      "Display screen, range presentation",
      {
        length: 1.3,
        width: 0.12,
        height: 0.72,
        items: [-1, 1].map((side) =>
          position(showroom.x + side * 2.85, 3.75, "z", {
            y: 1.65,
            yaw: (-side * Math.PI) / 2,
          }),
        ),
      },
    ],
    ["Sample wall, hanging rail", { items: [position(showroom.x, 2.5)] }],
    [
      `${MEETINGS}/Meeting table`,
      { ...TABLE, items: meetingRooms.map(({ x, z }) => position(x, z)) },
    ],
    [
      "Projector and screen",
      {
        ...BOARD,
        height: 0.87,
        items: meetingRooms.map(({ x }) =>
          position(x - 1.1, 1.74, "x", { y: 1.65 }),
        ),
      },
    ],
    [
      "Video conference unit",
      { items: meetingRooms.map(({ x }) => position(x + 2.11, 2.38)) },
    ],
  ]);
  // The line packer's zero is at the back of the standard bay. Keep its
  // stored frame and numbers so that other consumers retain their addresses.
  const hallZ = (z) => z + bay.depth / 2;
  const groups = line.groups.map((group) => {
    if (group.name === "Locker for phones and bags")
      return {
        ...group,
        items: group.items.map((item) =>
          item.x > 0 ? { ...item, z: hallZ(10.6) } : item,
        ),
      };
    const move =
      moves.get(`${group.section}/${group.name}`) ?? moves.get(group.name);
    if (!move) return group;
    const { items, ...footprint } = move;
    if (items.length !== group.items.length)
      throw Error(
        `Buying office: placement count for ${group.name} differs from the plan`,
      );
    return {
      ...group,
      ...footprint,
      items: group.items.map((item, index) => {
        const moved = items[index];
        return moved ? { ...item, ...moved, z: hallZ(moved.z) } : item;
      }),
    };
  });
  // Chairs surround the tables and whiteboards mount to the partitions. Add
  // this registered furniture after numbering the original objects.
  let next = groups.at(-1).items.at(-1).n;
  for (const [name, kind, dimensions, items] of [
    ["Meeting chair", "chair", CHAIR, meetingRooms.flatMap(chairsOf)],
    [
      "Whiteboard",
      "board",
      BOARD,
      meetingRooms.map(({ x }) => position(x + 1.1, 1.74, "x", { y: 1.5 })),
    ],
  ])
    groups.push({
      name,
      kind,
      ...dimensions,
      count: items.length,
      service: 0,
      basis: "design",
      section: MEETINGS,
      equipment: true,
      items: items.map((item) => ({ ...item, z: hallZ(item.z), n: ++next })),
    });
  return {
    ...line,
    groups,
    rooms,
    partitions,
    visitorAisle: { x: 7.75, z: 7.8, width: 25.5, depth: 3.3 },
    rolePosts: {
      "Gate receptionist": { x: -13.35, z: 7.36, yaw: Math.PI },
      "Visitor escort": { x: -6.65, z: 7.25, yaw: Math.PI },
      Receptionist: { x: -4.75, z: 5.05, yaw: Math.PI },
      "Showroom coordinator": { x: 6.9, z: 3.1, yaw: 0 },
      "Meeting room coordinator": { x: 12.8, z: 5.46, yaw: 0 },
    },
  };
}
