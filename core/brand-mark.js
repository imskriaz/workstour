// The logo, drawn once: a factory with a saw-tooth roof, its door open, and
// the visitor's way from the door to the pin on the map. It names no industry,
// so it serves every sector. `assets/marks.mjs` writes the files from it and
// `src/brand-mark.js` sets it in the pages.
export const COLOUR = Object.freeze({
  dark: "#0c2a34",
  front: "#f7efd6",
  side: "#a59468",
  roof: "#3d93a6",
  way: "#f2b45f",
  light: "#fffbe8",
});
export const ROOFS = [
  "M6 8.5 10.5 5 21 13 16.5 16.5Z",
  "M16.5 8.5 21 5 31.5 13 27 16.5Z",
  "M27 8.5 31.5 5 42 13 37.5 16.5Z",
];
export const FRONT = "M6 8.5 16.5 16.5V8.5L27 16.5V8.5L37.5 16.5V33.5H6Z";
export const SIDE = "M37.5 16.5 42 13V30L37.5 33.5Z";
export const DOOR = "M10 33.5V25.5a4.8 4.8 0 0 1 9.6 0V33.5Z";
// The way as it lies, and the part of it that needs a dark edge.
export const WAY = "M14.8 27.5V33C14.8 40.5 21 40.5 26 40.5H32";
export const WAY_EDGE = "M14.8 31V33C14.8 40.5 21 40.5 26 40.5";
export const PIN =
  "M34 43.5C30.5 37.5 26.5 34.5 26.5 29.2a7.5 7.5 0 0 1 15 0C41.5 34.5 37.5 37.5 34 43.5Z";
export const EYE = 'cx="34" cy="29.2" r="2.9"';

// Two ways of moving, chosen by `data-play`:
//   loop   light walks out of the door to the pin, and the pin nods
//   build  walls, roofs, door, way and pin come one after the other, once,
//          and the light follows, under a name of its own: one that kept
//          its name from the loop would go on shining before the way is laid
// Where less motion is asked for, only the light goes its way, slowly.
const MOTION = `
.wt-mark[data-play=loop] .wt-light { animation: wt-walk 2.8s linear infinite }
.wt-mark[data-play=loop] .wt-pin { animation: wt-nod 2.8s ease-in-out infinite }
.wt-mark[data-play=build] :is(.wt-walls, .wt-roof, .wt-door) { animation: wt-rise .45s cubic-bezier(.2, .9, .3, 1.15) both }
.wt-mark[data-play=build] .wt-roof { animation-name: wt-land; animation-delay: .3s }
.wt-mark[data-play=build] .wt-roof + .wt-roof { animation-delay: .42s }
.wt-mark[data-play=build] .wt-roof + .wt-roof + .wt-roof { animation-delay: .54s }
.wt-mark[data-play=build] .wt-door { animation-name: wt-open; animation-delay: .75s }
.wt-mark[data-play=build] .wt-way { stroke-dasharray: 30; animation: wt-lay .5s .95s ease-in-out both }
.wt-mark[data-play=build] .wt-pin { animation: wt-drop .5s 1.35s cubic-bezier(.3, 1.5, .5, 1) both }
.wt-mark[data-play=build] .wt-light { animation: wt-follow 2.8s 1.9s linear infinite }
.wt-light { stroke-dasharray: 5 40; stroke-dashoffset: 5.5 }
.wt-door { transform-origin: 14.8px 33.5px }
.wt-pin { transform-origin: 34px 43.5px }
@keyframes wt-walk { from { stroke-dashoffset: 5.5 } 70%, to { stroke-dashoffset: -32 } }
@keyframes wt-follow { from { stroke-dashoffset: 5.5 } 70%, to { stroke-dashoffset: -32 } }
@keyframes wt-nod { 0%, 58%, to { transform: none } 72% { transform: translateY(-3.5px) } 84% { transform: scale(1.06, .94) } }
@keyframes wt-rise { from { transform: translateY(34px) } }
@keyframes wt-land { from { transform: translateY(-26px); opacity: 0 } }
@keyframes wt-open { from { transform: scaleY(0) } }
@keyframes wt-lay { from { stroke-dashoffset: 30 } }
@keyframes wt-drop { from { transform: translateY(-34px); opacity: 0 } }
@media (prefers-reduced-motion: reduce) {
  .wt-mark[data-play] * { animation: none }
  .wt-mark[data-play] .wt-light { animation: wt-walk 6s linear infinite }
}
`;

// The drawing on its tile. `play` is how it moves; without it, it stands
// still. `id` keeps two logos on one page apart.
export function brandMark({ play = "", id = "wt", note = "", label } = {}) {
  const way = (colour, width, path, name) =>
    `<path class="${name}" fill="none" stroke="${colour}" stroke-width="${width}" d="${path}"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" class="wt-mark" viewBox="0 0 48 48"${play && ` data-play="${play}"`} ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'}>
  ${note && `<!-- ${note} -->\n  `}${play && `<style>${MOTION}</style>\n  `}<defs>
    <linearGradient id="${id}-tile" x2="0" y2="1"><stop stop-color="#1f5c6d"/><stop offset="1" stop-color="${COLOUR.dark}"/></linearGradient>
    <clipPath id="${id}-in"><rect width="48" height="48" rx="10"/></clipPath>
  </defs>
  <rect width="48" height="48" rx="10" fill="url(#${id}-tile)"/>
  <g clip-path="url(#${id}-in)">
    <g class="wt-walls"><path fill="${COLOUR.side}" d="${SIDE}"/><path fill="${COLOUR.front}" d="${FRONT}"/></g>
    ${ROOFS.map((d) => `<path class="wt-roof" fill="${COLOUR.roof}" d="${d}"/>`).join("")}
    <path class="wt-door" fill="${COLOUR.dark}" d="${DOOR}"/>
    ${way(COLOUR.dark, 7.5, WAY_EDGE, "wt-way")}
    ${way(COLOUR.way, 4, WAY, "wt-way")}${play && `\n    ${way(COLOUR.light, 2.4, WAY, "wt-light").replace("/>", ' stroke-linecap="round"/>')}`}
    <g class="wt-pin"><path fill="${COLOUR.way}" stroke="${COLOUR.dark}" stroke-width="1.8" d="${PIN}"/><circle ${EYE} fill="${COLOUR.dark}"/></g>
  </g>
</svg>
`;
}
