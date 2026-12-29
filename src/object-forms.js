// One model for each form of object, drawn from unit shapes through `put`.
// Its base is at y = 0 and it is centred on x and z. A form draws the same
// pieces whether they stay separate or are merged into one mesh.
import { guardDesk, steel } from "./door-post-desk.js";
import { securityEquipmentForms } from "./door-post-equipment.js";
import { labObjectForms } from "./lab-object-forms.js";
import { sampleObjectForms } from "./sample-object-forms.js";
import { prayerMat } from "./welfare-object-forms.js";

import { co2Extinguisher } from "./fire-safety-forms.js";
import { officeSupplyForms } from "./office-supply-forms.js";

const black = "#262c2b";
export const objectForms = {
  ...officeSupplyForms,
  ...securityEquipmentForms,
  ...sampleObjectForms,
  ...labObjectForms,
  "floor-mat": prayerMat,
  "co2-extinguisher": co2Extinguisher,
  desk: guardDesk,
  stool({ size: [width, height, depth], style }, put) {
    if (style === "moulded") return mouldedStool(width, height, depth, put);
    const seat = 0.046,
      bottom = height - seat;
    for (const x of [-width * 0.32, width * 0.32])
      for (const z of [-depth * 0.32, depth * 0.32])
        put("cyl", x, bottom / 2, z, 0.027, bottom, 0.027, steel);
    for (const z of [-depth * 0.32, depth * 0.32])
      put("box", 0, 0.16, z, width * 0.62, 0.024, 0.024, steel);
    put("cyl", 0, height - seat / 2, 0, width, seat, depth, "#795d43");
  },
  chair(
    { size: [width, height, depth], seatHeight, backInset, upperSlatTopGap },
    put,
  ) {
    const wood = "#b8874d",
      leg = 0.04,
      seat = 0.04,
      underside = seatHeight - seat,
      side = width / 2 - leg * 1.1,
      front = depth / 2 - leg * 1.2,
      rear = -depth / 2 + backInset - 0.002,
      stretcherY = 0.15,
      stretcherHeight = 0.033,
      stretcherWidth = 0.027;
    for (const x of [-side, side]) {
      put("box", x, underside / 2, front, leg, underside, leg, wood);
      put("box", x, height / 2, rear, leg, height, leg, wood);
      put(
        "box",
        x,
        stretcherY,
        (front + rear) / 2,
        stretcherWidth,
        stretcherHeight,
        front - rear - leg,
        wood,
      );
    }
    put(
      "box",
      0,
      stretcherY,
      rear,
      side * 2 - leg,
      stretcherHeight,
      stretcherWidth,
      wood,
    );
    for (const y of [
      seatHeight + (height - seatHeight) * 0.61,
      height - upperSlatTopGap,
    ])
      put(
        "box",
        0,
        y,
        -depth / 2 + backInset,
        side * 2 - leg,
        0.055,
        0.032,
        wood,
      );
    put("rounded", 0, seatHeight - seat / 2, 0, width, seat, depth, wood);
  },
  register({ size: [width, height, depth] }, put, page) {
    put("box", 0, 0.003, 0, width, 0.006, depth, "#3e5c55");
    put(
      "box",
      0,
      height / 2,
      0,
      width * 0.97,
      height * 0.9,
      depth * 0.96,
      "#d9d2b8",
    );
    page(height, width * 0.96, depth * 0.95);
  },
  radio({ size: [width, height, depth], bodyHeight: body }, put) {
    const antenna = height - body;
    put("rounded", 0, body / 2, 0, width, body, depth, black);
    put(
      "cyl",
      -width * 0.3,
      body + antenna / 2,
      0,
      0.012,
      antenna,
      0.012,
      black,
    );
    put("cyl", width * 0.29, body + 0.006, 0, 0.015, 0.016, 0.015, steel);
    put(
      "box",
      0,
      body * 0.72,
      depth * 0.48,
      width * 0.7,
      0.022,
      0.004,
      "#4d655d",
    );
    for (let i = 0; i < 4; i++)
      put(
        "box",
        0,
        body * 0.49 - i * 0.008,
        depth * 0.5,
        width * 0.58,
        0.002,
        0.004,
        steel,
      );
    return put(
      "box",
      -width / 2,
      body * 0.57,
      0,
      0.004,
      0.035,
      depth * 0.56,
      steel,
    );
  },
  clipboard({ size: [width, height, depth] }, put) {
    // The board, the sheet on it, its ruled lines and the clip at the top.
    put("box", 0, height * 0.17, 0, width, height * 0.34, depth, "#7b5b3a");
    put(
      "box",
      0,
      height * 0.45,
      depth * 0.02,
      width * 0.9,
      height * 0.22,
      depth * 0.9,
      "#f4efdc",
    );
    ruled(put, width * 0.76, height * 0.57, depth * 0.6, depth * 0.06);
    put(
      "rounded",
      0,
      height * 0.75,
      -depth * 0.43,
      width * 0.44,
      height * 0.5,
      depth * 0.09,
      steel,
    );
  },
  pad({ size: [width, height, depth] }, put) {
    put("box", 0, height * 0.4, 0, width, height * 0.8, depth, "#efe6c4");
    ruled(put, width * 0.82, height * 0.81, depth * 0.56, depth * 0.08);
    put(
      "box",
      0,
      height * 0.86,
      -depth * 0.41,
      width,
      height * 0.28,
      depth * 0.18,
      "#8d3b32",
    );
  },
  tray({ size: [width, height, depth] }, put) {
    const rim = 0.006,
      tone = "#54605e";
    put("box", 0, height * 0.08, 0, width, height * 0.16, depth, tone);
    for (const side of [-1, 1]) {
      put(
        "box",
        (side * (width - rim)) / 2,
        height / 2,
        0,
        rim,
        height,
        depth,
        tone,
      );
      put(
        "box",
        0,
        height / 2,
        (side * (depth - rim)) / 2,
        width,
        height,
        rim,
        tone,
      );
    }
    const inner = depth - rim * 4;
    put(
      "box",
      0,
      height * 0.24,
      0,
      width - rim * 4,
      height * 0.16,
      inner,
      "#f4efdc",
    );
    ruled(put, width * 0.72, height * 0.33, inner * 0.7, 0);
  },
};

// Backless red polypropylene: a thick seat on four straight legs with a
// stretcher ring. The profile is a design value.
function mouldedStool(width, height, depth, put) {
  const red = "#b4302b",
    seat = 0.045,
    leg = 0.04,
    x = width / 2 - leg,
    z = depth / 2 - leg;
  for (const across of [-x, x])
    for (const along of [-z, z])
      put(
        "box",
        across,
        (height - seat) / 2,
        along,
        leg,
        height - seat,
        leg,
        red,
      );
  for (const along of [-z, z])
    put("box", 0, height * 0.3, along, x * 2, 0.025, 0.02, red);
  put("rounded", 0, height - seat / 2, 0, width, seat, depth, red);
}

function ruled(put, width, y, span, middle) {
  for (let row = 0; row < 4; row++)
    put(
      "box",
      0,
      y,
      middle - span / 2 + (span * row) / 3,
      width,
      0.0006,
      0.002,
      "#87978e",
    );
}
