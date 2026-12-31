// Compact landing-page view of the same campus drawing used by the park map.
// Keeping this renderer shared prevents the capability panel from drifting
// into a decorative model with different campus positions and labels.
import { PUBLIC_CAMPUSES } from "../shared/campus.js";
import { createParkDrawing } from "./campus-drawing.js";

const SVG = "http://www.w3.org/2000/svg";

function emptyBounds([x, z, width, height], padding = 180) {
  return [x - padding, z - padding, width + padding * 2, height + padding * 2];
}

export function createLiveMapPreview({ onSelect = () => {} } = {}) {
  const root = document.createElement("div");
  root.className = "cap-live-map";
  const svg = document.createElementNS(SVG, "svg");
  svg.classList.add("cap-live-map-svg");
  svg.setAttribute("role", "group");
  svg.setAttribute(
    "aria-label",
    "Live Works Tour map showing the connected industrial campuses",
  );
  svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
  root.append(svg);

  const drawing = createParkDrawing();
  const bounds = emptyBounds(drawing.world);
  svg.setAttribute("viewBox", bounds.join(" "));
  drawing.mount(svg);
  drawing.setView(5.6, "3d", drawing.world);

  let selected = null;
  const choose = (target) => {
    const slug = target?.dataset.campus;
    if (!slug) return;
    const campus = PUBLIC_CAMPUSES.find((item) => item.slug === slug);
    if (!campus) return;
    selected?.classList.remove("is-selected");
    selected = target;
    selected.classList.add("is-selected");
    drawing.select(campus);
    onSelect(campus);
  };
  svg.addEventListener("click", (event) => {
    const target = event.target.closest?.("[data-campus]");
    if (target) choose(target);
  });
  svg.addEventListener("keydown", (event) => {
    if (!["Enter", " "].includes(event.key)) return;
    const target = event.target.closest?.("[data-campus]");
    if (!target) return;
    event.preventDefault();
    choose(target);
  });

  return {
    element: root,
    reset() {
      selected?.classList.remove("is-selected");
      selected = null;
      drawing.select();
      svg.setAttribute("viewBox", bounds.join(" "));
      drawing.setView(5.6, "3d", drawing.world);
    },
    dispose() {
      root.remove();
    },
  };
}
