import { DIVISIONS, H } from "../shared/campus.js";
import { entranceTrack } from "../core/entrance-track.js";
import { juteFacade, juteRoof } from "./jute-building.js";
import { facade } from "./campus-exterior.js";
import { processFacade, processRoof, stairFrame } from "./campus-building.js";
import { machine } from "./outdoor-kit.js";

// Design dimensions in metres. Keep the building envelope and stair datum used
// by campus-world, collision code, map art, and the Library.
function buildingSkin(batch, division, storeys, detailed) {
  const skin = {
    box(x, y, z, w, h, l, tint, surface) {
      batch.box(
        x,
        y,
        z,
        w,
        h,
        l,
        tint,
        surface === "glazing"
          ? "panes"
          : surface === "brick"
            ? "masonry"
            : surface === "metal"
              ? "enamel"
              : surface,
      );
    },
    cyl(x, y, z, w, h, l, tint, surface = "enamel", ...rotation) {
      if (typeof batch.cyl !== "function") return;
      batch.cyl(
        x,
        y,
        z,
        w,
        h,
        l,
        tint,
        surface === "metal" ? "enamel" : surface,
        ...rotation,
      );
    },
    beam(from, to, radius, tint, surface = "enamel", shape = "cyl") {
      batch.beam(
        from,
        to,
        radius,
        tint,
        surface === "metal" ? "enamel" : surface,
        shape,
      );
    },
  };
  if (division.form?.inherited) juteFacade(skin, division, storeys, detailed);
  else if (division.form)
    processFacade(
      skin,
      division.form,
      storeys,
      detailed,
      entranceTrack(division).inside,
    );
  else facade(skin, division, storeys, detailed);
  rainwaterPipes(skin, division, storeys, detailed);
}

function rainwaterPipes(batch, division, storeys, detailed) {
  if (typeof batch.cyl !== "function") return;
  const form = division.form;
  const x0 = form?.eave?.x0 ?? -22.2;
  const x1 = form?.eave?.x1 ?? 22.2;
  const z = form?.eave?.z1 ?? -13.25;
  const height = storeys * H;
  for (const x of [x0 + 0.32, x1 - 0.32]) {
    batch.cyl(
      x,
      height / 2,
      z + 0.13,
      0.065,
      height,
      0.065,
      "#607477",
      "enamel",
    );
    batch.cyl(x, 0.16, z + 0.18, 0.1, 0.32, 0.1, "#607477", "enamel");
    if (detailed)
      batch.box(
        x,
        height - 0.08,
        z + 0.16,
        0.13,
        0.08,
        0.2,
        "#829291",
        "enamel",
      );
  }
}

export function buildingForm(
  batch,
  {
    division = DIVISIONS.find(
      (d) =>
        d.form?.profile &&
        !d.form.inherited &&
        !d.groundOnly &&
        d.form.roof === "flat" &&
        d.last - d.first >= 3,
    ),
    storeys = division.last - division.first + 1,
    detailed = true,
    sample,
  },
) {
  if (!sample && typeof batch.place !== "function") {
    buildingSkin(batch, division, storeys, detailed);
    return;
  }
  const height = H * storeys;
  const hallWidth = Math.abs(
    (division.form?.hall?.x1 ?? 22) - (division.form?.hall?.x0 ?? -22),
  );
  // The specimen is a full factory block. Keep its structural core solid in
  // X-ray and give the shells room to clear it at the 100% separation stop.
  const lift = Math.max(4, height * 0.22);
  const pull = Math.max(12, hallWidth * 0.35);
  const m = machine(batch, { sample });
  const skin = m.part(
    "Façade, windows and rainwater",
    sample ? [0, 0, -pull] : 0,
    { cover: true },
  );
  buildingSkin(skin, division, storeys, detailed);
  if (sample) {
    const frame = m.part("Concrete frame and columns", [0, 0, 0]);
    const slabs = m.part("Floor slabs and entrance steps", [0, 0, 0]);
    galleryFrame(frame.box.bind(frame), division, storeys);
    gallerySlabs(slabs.box.bind(slabs), division, storeys);

    const entry = m.part("Sliding entrance doors and canopy", [0, 0, pull], {
      cover: true,
    });
    closedEntryElevation(entry.box.bind(entry), division, storeys);

    const roof = m.part("Roof, parapet and ventilation", [0, lift, 0], {
      cover: true,
    });
    if (division.form?.inherited) {
      juteRoof(roof.target.parent, roof.target.parent, division, height);
    } else if (division.form) {
      processRoof(roof.target.parent, division.form, height, roof.target);
    }
    if (!division.groundOnly)
      drawFireStair(m.part("Fire stair", [0, 0, pull * 0.6]), storeys, true);
  }
  m.finish();
}

// One stair for the park, the building and the Library. In the Library the
// strip of gallery that joins its flights stands behind it.
export function stairForm(batch, { storeys = 3, detailed = true, sample }) {
  if (typeof batch.place !== "function") {
    drawFireStair(batch, storeys, false);
    return;
  }
  const m = machine(batch, { sample });
  drawFireStair(
    m.part("Flights, stringers and handrails", sample ? [0, 0, 5] : 0),
    storeys,
    detailed,
  );
  if (sample) {
    const gallery = m.part("Gallery, landings and posts", 0),
      height = (storeys - 1) * H;
    for (const x of [-21.5, -12, -2.4])
      for (const z of [16.1, 18.65])
        gallery.box(
          x,
          height / 2 + 0.6,
          z,
          0.23,
          height + 1.2,
          0.23,
          iron,
          "enamel",
        );
    for (const x of [-20.55, -3.4])
      gallery.box(x, height / 2, 23.6, 0.2, height, 0.2, iron, "enamel");
    for (let l = 0; l < storeys; l++) {
      const y = l * H;
      gallery.box(-12, y - 0.18, 17.3, 19.4, 0.32, 3.4, deck, "concrete");
      for (const x of [-19.3, -4.65])
        gallery.box(x, y - 0.115, 21.36, 2.7, 0.23, 4.76, deck, "concrete");
      // The gallery's rail opens at both landings.
      for (const h of [0.55, 1.13])
        gallery.box(-12, y + h, 19, 11.9, 0.07, 0.07, iron, "enamel");
      for (const x of [-19.3, -4.65])
        for (const h of [0.55, 1.13])
          gallery.box(x, y + h, 23.72, 2.7, 0.07, 0.07, iron, "enamel");
    }
  }
  m.finish();
}

// Design dimensions. Flights and rails keep the collision and crossover datum
// of campus-world.
function drawFireStair(batch, storeys, detailed) {
  const box = batch.box.bind(batch);
  stairFrame(box, storeys, detailed);
  if (!detailed) return;
  const steps = 32,
    going = 12 / steps;
  for (let l = 0; l < storeys - 1; l++) {
    const y = l * H;
    for (let i = 0; i < steps; i++) {
      const t = (i + 0.5) / steps,
        x = -18 + t * 12;
      box(
        x,
        y + H * t - 0.085,
        21.4,
        going + 0.02,
        0.17,
        4.65,
        deck,
        "concrete",
      );
      // The nosing, painted so that the edge of each step is seen.
      box(
        x - going / 2 + 0.03,
        y + H * t + 0.003,
        21.4,
        0.05,
        0.01,
        4.4,
        "#d3b064",
        "enamel",
      );
    }
    for (const z of [19.18, 23.65]) {
      batch.beam([-18, y + 1.04, z], [-6, y + H + 1.04, z], 0.1, iron);
      for (let i = 0; i <= 6; i++)
        box(-18 + 2 * i, y + (H * i) / 6 + 0.52, z, 0.07, 1.05, 0.07, iron);
    }
  }
}

const deck = "#bdc5bf",
  iron = "#48616b",
  dark = "#2c4853";

// Static elevations for the map and the distance shell. Match the gallery
// frontage at the existing detail boundary, including its dark projecting bay.
export const galleryPosts = [-21.5, -14, 3.2, 18.5, 21.5];

export function galleryElevation(box, d, storeys, detailed = false) {
  if (d.groundOnly) return;
  if (!detailed) stairFrame(box, storeys, false);
  galleryFrame(box, d, storeys);
  gallerySlabs(box, d, storeys);
  for (let l = 1; l < storeys; l++)
    box(0, l * H + 1.13, 19, 44, 0.09, 0.11, iron, "enamel");
}

function galleryFrame(box, d, storeys) {
  if (d.groundOnly) return;
  const height = storeys * H;
  for (const x of galleryPosts)
    box(x, height / 2, 18.65, 0.23, height, 0.23, iron, "enamel");
  box(11, height / 2, 20.94, 3.6, height, 4.1, iron, "enamel");
  for (let l = 0; l < storeys; l++) {
    const y = l * H;
    box(11, y + 3.82, 23.105, 3.65, 0.22, 0.15, d.color, "enamel");
    box(0, y + 4.95, 18.65, 44, 0.35, 0.28, dark, "enamel");
  }
}

function gallerySlabs(box, d, storeys) {
  if (d.groundOnly) return;
  for (let l = 0; l < storeys; l++) {
    const y = l * H;
    box(0, y - 0.18, 16, 44, 0.32, 6, deck, "concrete");
    for (const x of [-19.3, -4.65])
      box(x, y - 0.115, 21.36, 2.7, 0.23, 4.76, deck, "concrete");
  }
}

export function closedEntryElevation(box, d, storeys) {
  for (let level = 0; level < storeys; level++) {
    const y = level * H;
    const track = entranceTrack(d);
    box(
      0,
      y + 1.96,
      track.z,
      track.width,
      3.92,
      track.depth,
      "#467673",
      "panes",
    );
    for (const x of [-track.width / 2, track.width / 2])
      box(x, y + 1.96, track.z, 0.1, 3.92, 0.2, "#d1d5cb", "enamel");
    box(
      0,
      y + 3.86,
      track.z + 0.03,
      track.width + 0.16,
      0.16,
      0.32,
      "#d1d5cb",
      "concrete",
    );
    for (const x of [-track.width * 0.24, 0, track.width * 0.24])
      box(x, y + 1.96, track.z - 0.12, 0.055, 3.66, 0.07, "#d1d5cb", "enamel");
    box(
      0,
      y + 0.1,
      track.z + 0.48,
      track.width + 0.5,
      0.2,
      0.92,
      "#b3aca0",
      "concrete",
    );
  }
}
