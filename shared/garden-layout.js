export const gardens = [
  [-107, 97.7, 9, 4.3],
  [-80, 98, 4.1, 4.5],
  [-48, 97.8, 14, 4.5],
  [-107, 39.4, 10, 8.4],
  [-74, 40, 9.4, 8.2],
  [-47, 40, 10, 8.3],
  [17, 39, 9.3, 7.1],
  [46, 39.2, 10.6, 7.4],
  [108, 39.4, 10, 7.6],
  [-109, -23.3, 11, 7.2],
  [-108, -75.6, 10.2, 4.3],
  [-41, -76.8, 15.5, 3.9],
  [27, -76.8, 15, 3.9],
  [76, -76.7, 10, 3.9],
  [-105, 47.5, 10.2, 2.6],
  [79, 47.3, 10, 2.45],
  [15, 47.2, 10.4, 2.6],
];
export function gardenLayout(rand, bed, tree) {
  for (const [i, [x, z, w, l]] of gardens.entries()) {
    bed(x, z, w, l, Math.ceil(w * l * 0.64));
    tree(x - w * 0.18, z + 0.16, 0.79 + rand() * 0.26, i % 4 === 0 || l < 4);
    if (w > 9 && i < 10)
      tree(x + w * 0.27, z + 0.21, 0.68 + rand() * 0.19, i % 3 !== 0);
  }

  // Screen the site edge with uneven crowns and leave a separate planted stormwater strip.
  for (let i = 0; i < 28; i++)
    tree(-130 + i * 9.7, -89 - rand() * 7, 0.68 + rand() * 0.62, i % 5 === 0);
}
