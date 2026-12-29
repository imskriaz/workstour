// Build the silhouette of the physical volume in screen order. The
// transparent SVG target and the camera-rendered building share its metres.
export function outline(points) {
  const ordered = points
    .filter(Boolean)
    .sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (side) => {
    const edge = [];
    for (const p of side) {
      while (edge.length > 1) {
        const [a, b] = edge.slice(-2);
        if ((b[0] - a[0]) * (p[1] - a[1]) > (b[1] - a[1]) * (p[0] - a[0]))
          break;
        edge.pop();
      }
      edge.push(p);
    }
    return edge.slice(0, -1);
  };
  return half(ordered)
    .concat(half(ordered.reverse()))
    .map(([x, y]) => x + "," + y)
    .join(" ");
}

export function projectVolume(project, x0, z0, x1, z1, height = 0) {
  const corners = [
    [x0, z0],
    [x1, z0],
    [x1, z1],
    [x0, z1],
  ];
  return (height ? [0, height] : [0]).flatMap((y) =>
    corners.map(([x, z]) => project(x, y, z)),
  );
}
