import { DIVISIONS, H } from "../shared/campus.js";
import { entranceTrack } from "../core/entrance-track.js";
import { juteFacade, juteRoof } from "./jute-building.js";
import { facade } from "./campus-exterior.js";
import { processFacade, processRoof, stairFrame } from "./campus-building.js";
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
            : surface,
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
  buildingSkin(batch, division, storeys, detailed);
  if (sample) {
    const box = batch.box.bind(batch);
    galleryElevation(box, division, storeys, true);
    closedEntryElevation(box, division, storeys);
    const height = H * storeys;
    if (division.form?.inherited)
      juteRoof(batch.parent, batch.parent, division, height);
    else if (division.form)
      processRoof(batch.parent, division.form, height, batch);
    if (!division.groundOnly) stairForm(batch, { storeys });
  }
}
export function stairForm(batch, { storeys = 2, detailed = true }) {
  const box = batch.box.bind(batch);
  stairFrame(box, storeys, detailed);
  if (!detailed) return;
  // Design dimensions. Flight rails and treads share the scene batch and
  // keep the original stair collision and crossover logic in campusWorld.

  for (let l = 0; l < storeys - 1; l++) {
    const y = l * H;
    for (let i = 0; i < 32; i++) {
      const t = (i + 0.5) / 32;
      box(
        -18 + t * 12,
        y + H * t - 0.085,
        21.4,
        12 / 32 + 0.02,
        0.17,
        4.65,
        deck,
        "concrete",
      );
    }
    for (const zz of [19.18, 23.65]) {
      batch.beam([-18, y + 1.04, zz], [-6, y + H + 1.04, zz], 0.1, iron);
      for (let i = 0; i <= 6; i++)
        box(-18 + 2 * i, y + (H * i) / 6 + 0.52, zz, 0.07, 1.05, 0.07, iron);
    }
  }
}

const deck = "#bdc5bf",
  iron = "#48616b",
  dark = "#2c4853";
// Static elevations for the map and the distance shell. Match the
// gallery frontage at the existing detail boundary, including its dark
// projecting bay. No interaction or collision geometry lives here.
export const galleryPosts = [-21.5, -14, 3.2, 18.5, 21.5];
export function galleryElevation(box, d, storeys, detailed = false) {
  if (d.groundOnly) return;
  const height = storeys * H;
  if (!detailed) stairFrame(box, storeys, false);
  for (const x of galleryPosts)
    box(x, height / 2, 18.65, 0.23, height, 0.23, iron, "metal");
  box(11, height / 2, 20.94, 3.6, height, 4.1, iron, "metal");
  for (let l = 0; l < storeys; l++) {
    const y = l * H;
    box(11, y + 3.82, 23.105, 3.65, 0.22, 0.15, d.color, "metal");
    box(0, y + 4.95, 18.65, 44, 0.35, 0.28, dark, "metal");
    box(0, y - 0.18, 16, 44, 0.32, 6, deck);
    if (l) box(0, y + 1.13, 19, 44, 0.09, 0.11, iron);
    for (const x of [-19.3, -4.65])
      box(x, y - 0.115, 21.36, 2.7, 0.23, 4.76, deck, "concrete");
  }
}
export function closedEntryElevation(box, d, storeys) {
  for (let level = 0; level < storeys; level++) {
    const y = level * H;
    const track = entranceTrack(d);
    box(0, y + 1.96, track.z, track.width, 3.92, track.depth, "#467673");
  }
}
