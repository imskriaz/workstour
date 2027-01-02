import { scatter } from "../core/scatter.js";

// Design dimensions in metres. One tile per surface, shared by every
// instance. Mipmaps integrate sand, aggregate and joints at oblique angles.
// A continuous crown under the leaf tips keeps the silhouette when the
// mip chain averages individual leaves into the canopy. Design proportions.
export function leafTile(ctx, frond) {
  const rand = scatter(148);
  function leaf(x, y, length, width, angle, lit) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = "rgb(" + lit + "," + lit + "," + lit + ")";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(length * 0.35, -width, length, 0);
    ctx.quadraticCurveTo(length * 0.45, width, 0, 0);
    ctx.fill();
    ctx.restore();
  }
  if (frond) {
    leaf(0, 126, 256, 22, 0, 191);
    for (let x = 2; x < 225; x += 7)
      for (const sign of [-1, 1])
        leaf(
          x,
          128,
          Math.min(254 - x, 55 + 64 * Math.sin(x * 0.016)),
          10 + rand() * 6,
          sign * (1.15 - x * 0.002),
          165 + rand() * 89,
        );
  } else {
    for (let i = 0; i < 720; i++) {
      const angle = rand() * Math.PI * 2,
        r = rand() ** 0.6 * 102;
      const x = 128 + Math.cos(angle) * r,
        y = 128 + Math.sin(angle) * r;
      leaf(
        x,
        y,
        15 + rand() * 20,
        5 + rand() * 8,
        angle + rand() - 0.5,
        136 + rand() * 82 + (128 - y) * 0.32,
      );
    }
  }
}

export const tileSpan = {
  asphalt: 8,
  lawn: 12,
  paving: 6,
  decking: 4,
  masonry: 1.8,
  panes: 0,
  // Roofing sheet: eight ridges in each tile, running down the slope or
  // across it.
  corrugated: 0.9,
  "corrugated-across": 0.9,
  // Precast kerb blocks and drain covers, along the piece's own z.
  kerbstone: 1.2,
  draincover: 1.2,
  // Trodden earth, and young rice in rows over wet mud.
  earth: 5,
  paddy: 3,
};
// Soft uneven patches, `cells` to a tile, that join at its edges. From -1 to 1.
function clods(x, y, cells, size = 512) {
  const u = (x / size) * cells,
    v = (y / size) * cells,
    i = Math.floor(u),
    j = Math.floor(v),
    ease = (t) => t * t * (3 - 2 * t),
    a = ease(u - i),
    b = ease(v - j),
    at = (p, q) => {
      const n =
        Math.sin((p % cells) * 127.1 + (q % cells) * 311.7 + cells * 7.3) *
        43758.5453;
      return (n - Math.floor(n)) * 2 - 1;
    };
  return (
    (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) +
    (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b
  );
}
export function yardTile(surface, canvas) {
  const size = surface === "panes" ? 256 : 512;
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d"),
    rand = scatter(827);
  const im = ctx.createImageData(size, size);
  const wave = (2 * Math.PI) / size;
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const noise = rand() - 0.5;
      const mottling =
        Math.sin(x * wave * 3 + 2 * Math.sin(y * wave * 2)) +
        Math.sin((x + y) * wave * 7) +
        Math.cos((x - 2 * y) * wave * 11);
      let light;
      switch (surface) {
        case "panes": {
          // Transom, aluminium beads, shadow under the reveal and sky above
          // the reflected roof line. These survive even on the distant shell.
          const jamb = x % 64,
            bar = Math.abs(y - 74);
          light =
            y < 6 || y > 249 || jamb < 4 || bar < 3
              ? 80
              : y < 8 || y > 247 || jamb < 6 || bar < 5
                ? 195
                : 238 -
                  y * 0.41 +
                  Math.floor(x / 64) * 4 +
                  noise * 3 -
                  65 * Math.exp(-y / 17) -
                  (y > 158 + Math.floor(x / 42) * 3 ? 31 : 0);
          break;
        }
        case "masonry": {
          const row = Math.floor(y / 32),
            u = (x + 32 * (row % 2)) % 64;
          light =
            y % 32 < 3 || u < 3
              ? 240
              : 208 +
                noise * 21 +
                12 *
                  Math.sin(
                    Math.floor((x + 32 * (row % 2)) / 64) * 17 + row * 21,
                  ) +
                mottling * 4;
          break;
        }
        case "corrugated":
        case "corrugated-across": {
          const across = surface === "corrugated" ? x : y,
            ridge = Math.sin(across * wave * 8);
          light = 206 + ridge * 34 + noise * 9 + mottling * 2;
          break;
        }
        case "kerbstone":
          // Painted black and white by turns, a fine joint between them.
          light =
            (y < size / 2 ? 238 : 62) +
            noise * 26 -
            (y % (size / 2) < 7 ? 45 : 0);
          break;
        case "draincover": {
          const along = y % (size / 2),
            slot =
              Math.abs(along - size * 0.17) < 12 ||
              Math.abs(along - size * 0.33) < 12;
          light =
            along < 8
              ? 70
              : slot && x > size * 0.22 && x < size * 0.78
                ? 46
                : 205 + noise * 34 + mottling * 5;
          break;
        }
        case "earth":
          // Trodden soil: soft clods of several sizes.
          light =
            196 +
            noise * 44 +
            26 * clods(x, y, 9) +
            20 * clods(x, y, 23) +
            12 * clods(x, y, 51);
          break;
        case "paddy": {
          // Twelve rows of hills, each hill a bright tuft in dark mud.
          const pitch = size / 12,
            row = Math.floor(x / pitch),
            cx = (x % pitch) - pitch / 2 + 3 * Math.sin(row * 7 + y * wave * 3),
            cy = ((y + row * 17) % pitch) - pitch / 2,
            hill = Math.exp(-(cx * cx + cy * cy * 0.8) / 120);
          light = 118 + hill * 128 + noise * 46 * (0.4 + hill) + mottling * 5;
          break;
        }
        case "decking":
          light =
            225 +
            noise * 13 +
            mottling * 2 -
            (x % 32 < 3 ? 56 : x % 32 < 6 ? -23 : 0) -
            (y < 2 ? 41 : 0);
          break;
        case "paving":
          light =
            224 +
            noise * 24 +
            mottling * 4 -
            (x % 128 < 2 || y % 128 < 2 ? 63 : 0) +
            6 * Math.sin(Math.floor(x / 128) * 12 + Math.floor(y / 128) * 4);
          break;
        case "lawn":
          light =
            221 +
            noise * 44 +
            mottling * 3 +
            3 * Math.sin(x * wave * 4 + Math.sin(y * wave));
          break;
        default:
          light = 218 + noise * 55 + mottling * 2 + 2 * Math.sin(y * wave * 4);
      }
      const i = 4 * (y * size + x);
      im.data[i] = im.data[i + 1] = im.data[i + 2] = light;
      im.data[i + 3] = 255;
    }
  ctx.putImageData(im, 0, 0);
}

// Uneven earth without a picture: soft patches and a fine grain in the
// scene's own metres, smoothed away with distance so that it never shimmers.
export function grain(material) {
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vGrainAt;")
      .replace(
        "#include <project_vertex>",
        `#include <project_vertex>
        vGrainAt = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        varying vec3 vGrainAt;
        float speck( vec2 p ) { return fract( sin( dot( p, vec2( 12.99, 78.23 ) ) ) * 43758.55 ); }
        float patches( vec2 p ) {
          vec2 i = floor( p ), f = smoothstep( 0.0, 1.0, fract( p ) );
          return mix( mix( speck( i ), speck( i + vec2( 1.0, 0.0 ) ), f.x ), mix( speck( i + vec2( 0.0, 1.0 ) ), speck( i + 1.0 ), f.x ), f.y );
        }`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        {
          float fine = 1.0 - smoothstep( 8.0, 45.0, length( vViewPosition ) );
          // Kept small, so that the sine above stays exact far from the origin.
          vec2 at = mod( vGrainAt.xz, 512.0 );
          diffuseColor.rgb *= 0.9 + 0.2 * patches( at * 0.45 ) + fine * 0.24 * ( patches( at * 6.0 ) - 0.5 ) + fine * 0.16 * ( patches( at * 21.0 ) - 0.5 );
        }`,
      );
  };
  material.customProgramCacheKey = () => "earth-grain";
  return material;
}
