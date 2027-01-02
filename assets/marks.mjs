// Writes the logo's files from the one drawing in core/brand-mark.js:
//
//   node assets/marks.mjs        then node tools/app-icons.mjs and render.mjs
import { writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  brandMark,
  COLOUR,
  DOOR,
  EYE,
  FRONT,
  PIN,
  ROOFS,
  SIDE,
  WAY_EDGE,
} from "../core/brand-mark.js";

const here = dirname(fileURLToPath(import.meta.url)),
  root = resolve(here, ".."),
  label = "Works Tour",
  file = (box, note, body) =>
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}" role="img" aria-label="${label}">
  <!-- Written by assets/marks.mjs. ${note} -->
${body}
</svg>
`;

// Off the tile the dark edges are cut clear instead, so any ground shows.
const open = (flat) => `  <defs>
    <mask id="cut" maskUnits="userSpaceOnUse" x="0" y="0" width="48" height="48">
      <path fill="#fff" d="M0 0H48V48H0Z"/><path d="${DOOR}"/>
      <path fill="none" stroke="#000" stroke-width="7.5" d="${WAY_EDGE}"/>
      <path stroke="#000" stroke-width="3.6" d="${PIN}"/>
    </mask>
    <mask id="eye"><path fill="#fff" d="M0 0H48V48H0Z"/><circle ${EYE}/></mask>
  </defs>
  <g mask="url(#cut)">
    <path fill="${flat ?? COLOUR.side}" d="${SIDE}"/>
    <path fill="${flat ?? COLOUR.roof}" d="${ROOFS.join("")}"/>
    <path fill="${flat ?? COLOUR.front}" d="${FRONT}"/>
  </g>
  <path fill="none" stroke="${flat ?? COLOUR.way}" stroke-width="4" stroke-linecap="round" d="M14.8 27.5V33C14.8 40.5 21 40.5 26 40.5H28"/>
  <path fill="${flat ?? COLOUR.way}" mask="url(#eye)" d="${PIN}"/>`;

const note = (words) => `Written by assets/marks.mjs. ${words}`,
  still = brandMark({ label, note: note("The logo, standing still.") }),
  // For 32 px and below: no depth, no way, its edges on whole pixels.
  small = file(
    "0 0 16 16",
    "For 32 px and below, with its edges on whole pixels.",
    `  <rect width="16" height="16" rx="3.5" fill="#164756"/>
  <path fill="${COLOUR.front}" d="M2 3 6 6V3L10 6V3L14 6V12H2Z"/>
  <path fill="${COLOUR.dark}" d="M4 12V9.5a1.5 1.5 0 0 1 3 0V12Z"/>
  <path fill="${COLOUR.way}" stroke="${COLOUR.dark}" stroke-width=".9" d="M11 14.4C9.5 12.3 8 11.2 8 9.3a3 3 0 0 1 6 0C14 11.2 12.5 12.3 11 14.4Z"/>
  <circle cx="11" cy="9.3" r="1.1" fill="${COLOUR.dark}"/>`,
  );
for (const [path, svg] of Object.entries({
  "assets/src/logo/mark.svg": still,
  "assets/src/logo/mark-small.svg": small,
  "assets/src/logo/mark-open.svg": file(
    "4 3 40 42",
    "Without its tile, for dark grounds.",
    open(),
  ),
  "assets/src/logo/mark-one-colour.svg": file(
    "4 3 40 42",
    "In one colour, for stamps and engraving.",
    open("#123a46"),
  ),
  "public/tour-factory.svg": still,
  "public/favicon.svg": small,
  "website/logo.svg": still,
  "website/favicon.svg": small,
  "public/logo.svg": brandMark({
    label,
    play: "loop",
    note: note("The logo in motion."),
  }),
  "public/logo-intro.svg": brandMark({
    label,
    play: "build",
    note: note("The logo building itself, once."),
  }),
}))
  writeFileSync(resolve(root, path), svg);
