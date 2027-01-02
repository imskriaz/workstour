// Draws src/qr.svg, the code on the flyer, from the address in src/site.json:
//
//   node assets/qr.mjs
//
// Run it after changing the address, then render the kit. render.mjs stops
// when the code and the address differ. It draws one size of code, version 3
// with error correction Q, which holds an address of up to 32 letters and can
// still be read with a quarter of it damaged.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const SIDE = 29,
  DATA = 34, // code words of data, in two equal blocks
  EC = 18, // correction words of each block
  QUIET = 4; // modules of clear ground the standard asks for on every side

// Arithmetic in the field the code is corrected in.
const exp = [],
  log = [];
for (let i = 0, x = 1; i < 255; i++) {
  exp[i] = x;
  log[x] = i;
  x = (x << 1) ^ (x & 128 ? 0x11d : 0);
}
const times = (a, b) => (a && b ? exp[(log[a] + log[b]) % 255] : 0);
function correction(block) {
  let divisor = [1];
  for (let i = 0; i < EC; i++) {
    const next = [...divisor, 0];
    divisor.forEach((c, k) => (next[k + 1] ^= times(c, exp[i])));
    divisor = next;
  }
  const rest = [...block, ...Array(EC).fill(0)];
  for (let i = 0; i < block.length; i++) {
    const lead = rest[i];
    divisor.forEach((c, k) => (rest[i + k] ^= times(c, lead)));
  }
  return rest.slice(block.length);
}

const MASKS = [
  (x, y) => (x + y) % 2,
  (x, y) => y % 2,
  (x) => x % 3,
  (x, y) => (x + y) % 3,
  (x, y) => ((y >> 1) + Math.floor(x / 3)) % 2,
  (x, y) => ((x * y) % 2) + ((x * y) % 3),
  (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2,
  (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2,
];

export function qrCode(text, mask) {
  const bytes = [...new TextEncoder().encode(text)];
  if (bytes.length > 32) throw Error(`Too long for the code: ${text}`);
  const bits = [
    [4, 4],
    [bytes.length, 8],
    ...bytes.map((byte) => [byte, 8]),
    [0, 4],
  ]
    .map(([value, size]) => value.toString(2).padStart(size, "0"))
    .join("");
  const words = bits.match(/.{8}/g).map((byte) => parseInt(byte, 2));
  for (let i = 0; words.length < DATA; i++) words.push(i % 2 ? 0x11 : 0xec);
  const blocks = [words.slice(0, DATA / 2), words.slice(DATA / 2)],
    extra = blocks.map(correction),
    weave = (pair) => pair[0].flatMap((word, i) => [word, pair[1][i]]),
    stream = [...weave(blocks), ...weave(extra)]
      .map((word) => word.toString(2).padStart(8, "0"))
      .join("");

  const cells = Array.from({ length: SIDE }, () => Array(SIDE).fill(null)),
    set = (x, y, dark) => {
      if (x >= 0 && y >= 0 && x < SIDE && y < SIDE) cells[y][x] = Number(dark);
    };
  for (const [cx, cy] of [
    [3, 3],
    [SIDE - 4, 3],
    [3, SIDE - 4],
  ])
    for (let y = -4; y <= 4; y++)
      for (let x = -4; x <= 4; x++) {
        const ring = Math.max(Math.abs(x), Math.abs(y));
        set(cx + x, cy + y, ring !== 2 && ring !== 4);
      }
  for (let y = -2; y <= 2; y++)
    for (let x = -2; x <= 2; x++)
      set(22 + x, 22 + y, Math.max(Math.abs(x), Math.abs(y)) !== 1);
  for (let i = 8; i < SIDE - 8; i++) {
    set(i, 6, i % 2 === 0);
    set(6, i, i % 2 === 0);
  }
  // The format, twice: correction Q is 3, then the mask.
  let rest = (3 << 3) | mask;
  for (let i = 0; i < 10; i++) rest = (rest << 1) ^ (rest & 512 ? 0x537 : 0);
  const format = ((((3 << 3) | mask) << 10) | rest) ^ 0x5412,
    bit = (i) => (format >> i) & 1;
  for (let i = 0; i < 6; i++) set(8, i, bit(i));
  set(8, 7, bit(6));
  set(8, 8, bit(7));
  set(7, 8, bit(8));
  for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i));
  for (let i = 0; i < 8; i++) set(SIDE - 1 - i, 8, bit(i));
  for (let i = 8; i < 15; i++) set(8, SIDE - 15 + i, bit(i));
  set(8, SIDE - 8, 1);

  let at = 0;
  for (let right = SIDE - 1; right > 0; right -= 2) {
    if (right === 6) right = 5;
    for (let step = 0; step < SIDE; step++) {
      const y = ((right + 1) & 2) === 0 ? SIDE - 1 - step : step;
      for (const x of [right, right - 1])
        if (cells[y][x] === null)
          cells[y][x] =
            Number(stream[at++] ?? 0) ^ Number(MASKS[mask](x, y) === 0);
    }
  }
  return cells;
}

// The standard's own measure of how easily a code is misread.
function trouble(cells) {
  const lines = [...cells, ...cells.map((_, x) => cells.map((row) => row[x]))];
  let sum = 0;
  for (const line of lines) {
    const text = line.join("");
    for (const run of text.match(/0{5,}|1{5,}/g) ?? []) sum += run.length - 2;
    for (let i = 0; i <= SIDE - 11; i++)
      if (/^(10111010000|00001011101)$/.test(text.slice(i, i + 11))) sum += 40;
  }
  for (let y = 1; y < SIDE; y++)
    for (let x = 1; x < SIDE; x++)
      if (
        cells[y][x] === cells[y][x - 1] &&
        cells[y][x] === cells[y - 1][x] &&
        cells[y][x] === cells[y - 1][x - 1]
      )
        sum += 3;
  const dark = cells.flat().reduce((a, b) => a + b) / SIDE ** 2;
  return sum + 10 * Math.floor(Math.abs(dark - 0.5) * 20);
}

const src = resolve(dirname(fileURLToPath(import.meta.url)), "src");
if (
  process.argv[1] &&
  fileURLToPath(import.meta.url) === resolve(process.argv[1])
) {
  const { address } = JSON.parse(
      readFileSync(resolve(src, "site.json"), "utf8"),
    ),
    url = `https://${address}/`,
    cells = MASKS.map((_, mask) => qrCode(url, mask)).sort(
      (a, b) => trouble(a) - trouble(b),
    )[0],
    side = SIDE + 2 * QUIET,
    path = cells
      .flatMap((row, y) =>
        row.map((dark, x) =>
          dark ? `M${x + QUIET} ${y + QUIET}h1v1h-1z` : "",
        ),
      )
      .join("");
  writeFileSync(
    resolve(src, "qr.svg"),
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${side} ${side}" shape-rendering="crispEdges">
  <title>${url}</title>
  <rect width="${side}" height="${side}" fill="#fff"/>
  <path fill="#0d2c36" d="${path}"/>
</svg>
`,
  );
  console.log(url);
}
