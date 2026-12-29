export const steel = "#404746";

const desk = {
  timber: "#b38b60",
  top: 0.035,
  frame: 0.042,
};

// Ekram Sweaters p. 15 shows pale end panels and Vertex SMETA p. 90
// shows the upper apron. The profile details below are design values in metres.
const panels = {
  tint: "#e0e2df",
  apronTint: "#b99571",
  fixingTint: "#858983",
  footHeight: 0.031,
  footWidth: 0.029,
  apronHeight: 0.3,
  apronDepth: 0.024,
  fixingDiameter: 0.009,
  fixingThickness: 0.0018,
};

export function guardDesk({ size: [width, height, depth], style }, put) {
  const bottom = height - desk.top,
    side = width / 2 - desk.frame,
    end = depth / 2 - desk.frame;
  if (style === "panelled") {
    panelledBase(put, side, end, bottom);
  } else {
    for (const x of [-side, side])
      for (const z of [-end, end])
        put("box", x, bottom / 2, z, desk.frame, bottom, desk.frame, steel);
    for (const z of [-end, end])
      put(
        "box",
        0,
        bottom - desk.frame / 2,
        z,
        width - desk.frame,
        desk.frame,
        desk.frame,
        steel,
      );
  }
  put(
    "rounded",
    0,
    height - desk.top / 2,
    0,
    width,
    desk.top,
    depth,
    desk.timber,
  );
}

function panelledBase(put, side, end, bottom) {
  const panelHeight = bottom - panels.footHeight;
  for (const x of [-side, side]) {
    put(
      "box",
      x,
      panels.footHeight + panelHeight / 2,
      0,
      desk.frame,
      panelHeight,
      end * 2 + desk.frame,
      panels.tint,
      "plain",
    );
    for (const z of [-end, end])
      put(
        "box",
        x,
        panels.footHeight / 2,
        z,
        panels.footWidth,
        panels.footHeight,
        panels.footWidth,
        steel,
      );
    const outside =
      x + (Math.sign(x) * (desk.frame + panels.fixingThickness)) / 2;
    for (const [y, z] of [
      [bottom - 0.027, -end + 0.024],
      [bottom - 0.027, end - 0.024],
      [panels.footHeight + 0.035, end - 0.024],
    ])
      put(
        "cyl",
        outside,
        y,
        z,
        panels.fixingDiameter,
        panels.fixingThickness,
        panels.fixingDiameter,
        panels.fixingTint,
        "plain",
      ).rotation.z = Math.PI / 2;
  }
  // The guard's chair approaches from −z. The front apron leaves that side open.
  put(
    "box",
    0,
    bottom - panels.apronHeight / 2,
    end - 0.003,
    side * 2 - desk.frame,
    panels.apronHeight,
    panels.apronDepth,
    panels.apronTint,
    "plain",
  );
}
