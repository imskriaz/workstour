import { lineHallOf } from "../core/line-layout.js";

// A purpose-drawn axonometric survey; the plates follow real building positions and floor counts.
export function survey(site) {
  const { x0, x1, z0, z1 } = site.bounds;
  const cx = (x0 + x1) / 2,
    cz = (z0 + z1) / 2,
    scale = Math.min(
      1.66,
      740 / (x1 - x0 + 0.93 * (z1 - z0)),
      240 / (0.29 * (x1 - x0) + 0.39 * (z1 - z0)),
    );
  const p = (x, y, z) => [
    388 + (x - cx) * scale + (z - cz) * 0.93 * scale,
    214 - (x - cx) * 0.29 * scale + (z - cz) * 0.39 * scale - y * 1.01 * scale,
  ];
  const pts = (a) =>
    a
      .map(([x, y, z]) =>
        p(x, y, z)
          .map((n) => n.toFixed(1))
          .join(","),
      )
      .join(" ");
  const face = (a, fill, stroke = "#9fc2c4", sw = 0.8) =>
    `<polygon points="${pts(a)}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/>`;
  const line = (a, b, c = "#9bbec1", s = 0.8) =>
    `<polyline points="${pts([a, b])}" fill="none" stroke="${c}" stroke-width="${s}"/>`;
  function block(x, y, z, w, h, l, f = ["#42666e", "#365866", "#5a7b7f"]) {
    const X = x + w,
      Z = z + l,
      Y = y + h;
    return (
      face(
        [
          [x, y, Z],
          [X, y, Z],
          [X, Y, Z],
          [x, Y, Z],
        ],
        f[0],
      ) +
      face(
        [
          [x, y, z],
          [x, y, Z],
          [x, Y, Z],
          [x, Y, z],
        ],
        f[1],
      ) +
      face(
        [
          [x, Y, z],
          [X, Y, z],
          [X, Y, Z],
          [x, Y, Z],
        ],
        f[2],
      )
    );
  }
  let a = face(
    [
      [x0 - 2, 0, z0 - 2],
      [x1 + 2, 0, z0 - 2],
      [x1 + 2, 0, z1 + 2],
      [x0 - 2, 0, z1 + 2],
    ],
    "#204751",
    "#70999d",
    1.3,
  );
  for (let x = x0; x <= x1; x += 8)
    a += line([x, 0, z0], [x, 0, z1], "#345d64", 0.65);
  for (let z = z0; z <= z1; z += 8)
    a += line([x0, 0, z], [x1, 0, z], "#345d64", 0.65);
  for (const z of site.roads.eastWest) {
    a += face(
      [
        [x0, 0, z - 3],
        [x1, 0, z - 3],
        [x1, 0, z + 4],
        [x0, 0, z + 4],
      ],
      "#315761",
      "#709095",
      0.6,
    );
    for (let x = x0 + 2; x < x1 - 2; x += 8)
      a += line([x, 0, z], [x + 3, 0, z], "#b1b5a0", 0.68);
  }
  for (const x of site.roads.northSouth)
    a += line([x, 0, z0], [x, 0, z1], "#66818a", 1.1);
  const order = [...site.buildings].sort(
    (a, b) => -a.x * 0.48 + a.z * 0.65 - (-b.x * 0.48 + b.z * 0.65),
  );
  for (const d of order) {
    // The standard storey, or the production hall in its place.
    const hall = lineHallOf(d),
      half = hall?.half ?? 22,
      deep = 13 - (hall?.north ?? -13),
      x = d.x - half,
      z = d.z + 13 - deep,
      ht = (d.last - d.first + 1) * 3.7,
      X = x + 2 * half,
      Z = z + deep;
    a += block(x, 0, z, 2 * half, ht, deep);
    for (let y = 1; y < ht; y += 3.7) {
      a += face(
        [
          [x + 0.8, y + 0.5, Z + 0.01],
          [X - 0.8, y + 0.5, Z + 0.01],
          [X - 0.8, y + 2.05, Z + 0.01],
          [x + 0.8, y + 2.05, Z + 0.01],
        ],
        "#244a56",
        "#b4c9c1",
        0.48,
      );
      a += line([x, y, z], [x, y, Z], "#acc2bf", 0.65);
      for (let xx = x + 2; xx < X; xx += 3.7)
        a += line(
          [xx, y + 0.5, Z + 0.1],
          [xx, y + 2.05, Z + 0.1],
          "#95b1ae",
          0.65,
        );
      a += line([x, y, Z + 3.5], [X, y, Z + 3.5], "#d1cfb0", 0.6);
    }
    for (let xx = x + 1; xx <= X; xx += 6)
      a += line([xx, 0.5, Z + 3.5], [xx, ht, Z + 3.5], "#8caaa6", 0.65);
    for (let xx = x + 3; xx < X - 3; xx += 6.5) {
      a += block(xx, ht, z + 3, 4.9, 1.4, 11, [
        "#75908e",
        "#385c67",
        "#89a3a1",
      ]);
      for (let zz = z + 4; zz < z + 14; zz += 1.3)
        a += line(
          [xx, ht + 1.42, zz],
          [xx + 4.9, ht + 1.42, zz],
          "#607f83",
          0.48,
        );
    }
    if ([3, 5, 8, 12].includes(d.id))
      for (let i = 0; i < 3; i++)
        a += block(x + 30 + i * 3, ht, z + 17, 1.45, 5 + i * 0.7, 1.45);
    const [xx, yy] = p(d.x, ht + 2, d.z + 1);
    a += `<g transform="translate(${xx.toFixed(1)} ${yy.toFixed(1)})"><rect x="-9" y="-6" width="18" height="12" rx="1" fill="#173944" stroke="#aac1b7" stroke-width=".7"/><text y="2.9" text-anchor="middle" font-size="8" fill="#eee4bf" font-family="monospace">${d.code}</text></g>`;
  }
  const [gx, gy] = p(site.gate.x, 0, site.gate.z);
  return `<svg viewBox="0 0 780 378" role="img" aria-label="Numbered axonometric survey of ${site.name.replaceAll("&", "&amp;").replaceAll('"', "&quot;")}"><defs><pattern id="dots" width="16" height="16" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".65" fill="#71929a" opacity=".36"/></pattern></defs><rect width="780" height="378" fill="url(#dots)"/>${a}<g fill="#e3d9b9" font-family="monospace" font-size="8"><circle cx="${gx}" cy="${gy}" r="2"/><text x="${gx}" y="${gy + 12}" text-anchor="middle">SOUTH GATE</text></g><g stroke="#a7bdba" fill="none" stroke-width="1"><path d="M45 67V32l-4 9m4-9 4 9m-12 19h16"/></g><text x="42" y="24" fill="#c4d3c9" font-size="9" font-family="monospace">N</text></svg>`;
}
