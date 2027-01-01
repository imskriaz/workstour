// Design dimensions. Install tanks only on unobstructed flat roofs.
// The stepped and monitor halls keep their raised ventilation strips.
export function roofLayout(form) {
  const { eave, roof } = form;
  const equipment = [];
  if (form.profile && roof === "flat" && !form.inherited) {
    for (const side of [-1, 1])
      equipment.push({
        kind: "tank",
        x: eave.x0 + 5 + side * 1.44,
        z: eave.z1 - 4.4,
        width: 2.36,
        depth: 2.36,
        height: 2.9,
      });
    for (let x = 1; x < eave.x1 - 4; x += 4.5)
      equipment.push({
        kind: "fan",
        x,
        z: eave.z0 + 5,
        width: 3.3,
        depth: 2.7,
        height: 1.55,
      });
  }
  const raised =
    roof === "monitor"
      ? { x0: eave.x0 + 2, x1: eave.x1 - 2, z0: -3.5, z1: 3.5 }
      : roof === "stepped"
        ? { x0: eave.x1 - 14, x1: eave.x1 - 1.5, z0: -11.9, z1: 6.8 }
        : null;
  return { equipment, raised };
}
