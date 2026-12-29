// These fittings share the office materials and picking geometry.
import { dryPowderParts } from "./fire-safety-forms.js";
import { prayerMat } from "./welfare-object-forms.js";

export function visitorParts(
  form,
  { length, width, height, style },
  { black, screen, white, steel, seat, timber },
  put,
  desktop,
) {
  switch (form) {
    case "cctv": {
      const plate = 0.035,
        head = 0.12,
        stem = height - plate - head;
      put(
        0,
        height - plate / 2,
        0,
        length,
        plate,
        width,
        white,
        "enamel",
        "cyl",
      );
      put(0, head + stem / 2, 0, 0.04, stem, 0.04, white, "enamel", "cyl");
      put(
        0,
        head * 0.75,
        0,
        length * 0.75,
        head * 0.5,
        width * 0.75,
        white,
        "enamel",
        "cyl",
      );
      put(
        0,
        head * 0.45,
        0,
        length * 0.64,
        head * 0.88,
        width * 0.64,
        black,
        "metal",
        "sphere",
      );
      put(
        0,
        head * 0.29,
        width * 0.29,
        length * 0.23,
        length * 0.23,
        length * 0.23,
        screen,
        "glazing",
        "sphere",
      );
      break;
    }
    case "smoke-detector": {
      put(
        0,
        height * 0.81,
        0,
        length,
        height * 0.38,
        width,
        white,
        "enamel",
        "cyl",
      );
      put(
        0,
        height * 0.49,
        0,
        length * 0.86,
        height * 0.28,
        width * 0.86,
        black,
        "metal",
        "cyl",
      );
      put(
        0,
        height * 0.3,
        0,
        length * 0.82,
        height * 0.42,
        width * 0.82,
        white,
        "enamel",
        "cyl",
      );
      put(
        length * 0.13,
        height * 0.07,
        0,
        length * 0.07,
        height * 0.14,
        width * 0.07,
        "#992e24",
        "enamel",
        "cyl",
      );
      break;
    }
    case "cubicle":
      for (const x of [-1, 1])
        put(x * (length / 2 - 0.03), height / 2, 0, 0.06, height, width, white);
      put(0, height / 2, -width / 2 + 0.03, length - 0.12, height, 0.06, white);
      put(
        0,
        height / 2,
        width / 2 - 0.04,
        length - 0.14,
        height - 0.16,
        0.08,
        seat,
      );
      put(length * 0.32, 1, width / 2 + 0.025, 0.1, 0.06, 0.05, steel);
      break;
    case "basin":
      put(0, 0.36, 0, 0.23, 0.72, 0.23, white);
      put(0, 0.76, 0, length, 0.13, width, white);
      put(0, 0.86, -0.18, 0.045, 0.08, 0.12, steel);
      break;
    case "visitor-arch":
      for (const side of [-1, 1]) {
        const post = length * 0.44;
        put(
          side * post,
          height * 0.48,
          0,
          length * 0.12,
          height * 0.96,
          width * 0.4,
          steel,
        );
        put(side * post, 0.045, 0, length * 0.12, 0.09, width, black);
      }
      put(0, height * 0.966, 0, length, height * 0.068, width * 0.4, steel);
      put(
        0,
        height * 0.966,
        width * 0.205,
        length * 0.25,
        height * 0.032,
        width * 0.015,
        screen,
      );
      break;
    case "desk-book":
      put(0, height * 0.08, 0, length, height * 0.16, width, "#314d59");
      put(
        0,
        height * 0.48,
        0,
        length * 0.97,
        height * 0.64,
        width * 0.94,
        white,
      );
      put(0, height * 0.91, 0, length, height * 0.18, width, "#314d59");
      put(
        0,
        height * 0.98,
        width * 0.1,
        length * 0.48,
        height * 0.04,
        width * 0.23,
        white,
      );
      break;
    case "extinguisher":
      dryPowderParts(
        { length, height, width, style },
        { steel, black, white },
        put,
      );
      break;
    case "pass-printer":
    case "visitor-phone":
      put(
        0,
        height * 0.44,
        0,
        length,
        height * 0.88,
        width,
        black,
        "enamel",
        "rounded",
      );
      put(
        0,
        height * 0.83,
        -width * 0.025,
        length * 0.92,
        height * 0.16,
        width * 0.86,
        steel,
      );
      put(
        0,
        height * 0.52,
        width * 0.505,
        length * 0.62,
        height * 0.09,
        width * 0.012,
        screen,
      );
      break;
    case "visitor-locker":
      put(
        0,
        height / 2,
        -width * 0.02,
        length - 0.006,
        height - 0.006,
        width * 0.96,
        steel,
      );
      put(
        0,
        height / 2,
        width * 0.475,
        length - 0.024,
        height - 0.024,
        width * 0.05,
        "#4e7480",
      );
      put(
        length * 0.29,
        height * 0.52,
        width * 0.495,
        length * 0.095,
        height * 0.14,
        width * 0.01,
        black,
      );
      break;
    case "water-dispenser":
      put(0, height * 0.42, 0, length, height * 0.84, width, white);
      put(0, height * 0.91, 0, length, height * 0.18, width, white);
      put(
        0,
        height * 0.76,
        width * 0.49,
        length * 0.53,
        height * 0.21,
        width * 0.025,
        screen,
      );
      put(
        0,
        height * 0.73,
        width * 0.495,
        length * 0.14,
        height * 0.04,
        width * 0.01,
        steel,
      );
      break;
    case "park-model":
      desktop(height * 0.79, timber);
      put(
        0,
        height * 0.82,
        0,
        length * 0.94,
        height * 0.06,
        width * 0.93,
        "#779264",
      );
      for (const x of [-0.31, -0.14, 0.23, 0.35]) {
        put(
          x * length,
          height * 0.9,
          -width * 0.13,
          length * 0.055,
          height * 0.14,
          width * 0.18,
          steel,
        );
        put(
          x * length,
          height * 0.91,
          width * 0.14,
          length * 0.06,
          height * 0.16,
          width * 0.28,
          white,
        );
      }
      put(
        0,
        height * 0.86,
        0,
        length * 0.9,
        height * 0.015,
        width * 0.08,
        black,
      );
      break;
    case "floor-mat":
      prayerMat({ size: [length, height, width] }, (_, ...args) =>
        put(...args),
      );
      break;
    case "ablution-tap":
    case "ablution":
      put(0, height * 0.3, 0, length, height * 0.6, width, white);
      put(
        0,
        height * 0.64,
        -width * 0.38,
        length,
        height * 0.7,
        width * 0.24,
        white,
      );
      for (const x of form === "ablution-tap"
        ? [0]
        : [-0.35, -0.12, 0.12, 0.35]) {
        put(
          x * length,
          height * 0.81,
          -width * 0.24,
          length * 0.018,
          height * 0.14,
          width * 0.04,
          steel,
          "metal",
        );
        put(
          x * length,
          height * 0.84,
          -width * 0.15,
          length * 0.018,
          height * 0.05,
          width * 0.2,
          steel,
          "metal",
        );
      }
      break;
    case "first-aid":
      put(0, height / 2, 0, length, height, width, white);
      put(
        0,
        height / 2,
        width * 0.501,
        length * 0.13,
        height * 0.56,
        width * 0.002,
        "#31824d",
      );
      put(
        0,
        height / 2,
        width * 0.503,
        length * 0.45,
        height * 0.16,
        width * 0.002,
        "#31824d",
      );
      break;
    default:
      return false;
  }
  return true;
}
