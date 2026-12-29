// How a floor's placement list is written: on a named support, or at a point
// in the hall's own metres.
export const workstationTop = (height) => Math.min(0.75, height * 0.68);

export const on = (section, name, index, entries) =>
  entries.map(([n, kind, x, z, extra]) => ({
    n,
    kind,
    section,
    on: [name, index],
    x,
    z,
    ...extra,
  }));

export const at = (section, entries) =>
  entries.map(([n, kind, x, y, z, extra]) => ({
    n,
    kind,
    section,
    x,
    y,
    z,
    ...extra,
  }));

export function withWorkSurfaces(groups, surfaces, bay) {
  const worktops = surfaces.map(({ name, section, size, positions }) => {
    const [length, height, width] = size;
    return {
      name,
      section,
      length,
      width,
      height,
      kind: "table",
      equipment: true,
      surfaceOnly: true,
      coded: false,
      count: positions.length,
      service: 0,
      basis: "design",
      items: positions.map(([n, x, z]) => ({
        n,
        x,
        z: z + bay.depth / 2,
        along: "x",
      })),
    };
  });
  // The last numbered line item sets the first guard-post code.
  return groups.toSpliced(-1, 0, ...worktops);
}
