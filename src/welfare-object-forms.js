export function prayerMat({ size: [width, height, depth] }, put) {
  put("box", 0, height / 2, 0, width, height, depth, "#355e56", "textile");
  for (const side of [-1, 1])
    put(
      "box",
      0,
      height * 0.85,
      side * depth * 0.4,
      width * 0.89,
      height * 0.3,
      depth * 0.075,
      "#b5a677",
      "textile",
    );
}
