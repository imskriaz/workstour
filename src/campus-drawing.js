import { riverArt, road, selectable, siteArt } from "./map-site-art.js";
import { CAMPUSES, DIVISIONS, H, PUBLIC_CAMPUSES } from "../shared/campus.js";
import { regionalRoads } from "../shared/region-road.js";
import { regionalDesign } from "../core/park-region.js";
import { fallbackHall, landscapeArt, svgNode } from "./map-art.js";
import { whenIdle } from "./when-idle.js";
import { drawMapFloor } from "./map-floor.js";
import { outline, projectVolume } from "./map-targets.js";

import { mapCode, mapName, mapStage } from "./map-names.js";
export { mapName, mapCode } from "./map-names.js";

function groundBounds(c) {
  const b = c.bounds,
    o = c.origin;
  return [o.x + b.x0, o.z + b.z0, b.x1 - b.x0, b.z1 - b.z0];
}
function expanded([x, z, w, h], margin) {
  return [x - margin, z - margin, w + margin * 2, h + margin * 2];
}
function intersects(a, b) {
  return (
    a[0] <= b[0] + b[2] &&
    a[1] <= b[1] + b[3] &&
    a[0] + a[2] >= b[0] &&
    a[1] + a[3] >= b[1]
  );
}
function parkBounds(campuses) {
  const lots = campuses.map(groundBounds);
  const x = Math.min(...lots.map((b) => b[0])),
    z = Math.min(...lots.map((b) => b[1]));
  return expanded(
    [
      x,
      z,
      Math.max(...lots.map((b) => b[0] + b[2])) - x,
      Math.max(...lots.map((b) => b[1] + b[3])) - z,
    ],
    210,
  );
}
const group = (attrs = {}) => svgNode("g", attrs);
const move = (x, z) => "translate(" + x + " " + z + ")";
// Campus names in screen pixels. The width is estimated from the length of
// the name, a little wider than 12 px Segoe UI draws it, rather than measured:
// a measurement taken before the stylesheet reaches a new drawing is wrong.
// The inset is the clear space kept between a name and the map's edge.
const LABEL = { perLetter: 6.9, padding: 10, inset: 6 };
const CODE = { metres: 3.9, pixels: 12, width: 2.3 };
let sequence = 0;
export function createParkDrawing() {
  const world = parkBounds(PUBLIC_CAMPUSES);
  const sites = new Map(),
    labels = new Map();
  let svg,
    compact,
    selected,
    selectedFloor,
    cutaway,
    metres = 1,
    mode = "3d",
    view = world,
    projection,
    // Nothing is drawn for a view before the camera has given one.
    viewed = false,
    fields = null,
    // The live 3D is on its way, and will stand in for the flat buildings.
    awaiting3d = false;
  function frame(slug, id, floor) {
    const c = CAMPUSES.find((c) => c.slug === slug);
    if (!c) return world;
    const d = id && DIVISIONS[id - 1];
    if (!d || c.id !== d.campus) return expanded(groundBounds(c), 18);
    const hall = d.form?.eave ?? fallbackHall,
      front = d.form?.canopy?.z1 ?? hall.z1;
    return expanded(
      [
        c.origin.x + d.x + hall.x0,
        c.origin.z + d.z + hall.z0,
        hall.x1 - hall.x0,
        front - hall.z0,
      ],
      floor ? 3.3 : 9,
    );
  }
  function mount(surface, { compactSite } = {}) {
    svg = surface;
    compact = compactSite;
    sites.clear();
    labels.clear();
    svg.replaceChildren();
    svg.classList.add("park-drawing");
    svg.dataset.mode = mode;
    const compactCampus = CAMPUSES.find((c) => c.slug === compact);
    const extent = compactCampus
      ? expanded(groundBounds(compactCampus), 120)
      : expanded(world, 1000);
    const terrain = group({ "aria-hidden": "true", class: "map-terrain" });
    // Fields and trees are thousands of shapes, which the live 3D has of its
    // own: they are drawn when the flat map is the one being looked at.
    fields = () => {
      landscapeArt(terrain, extent, "park-map-" + ++sequence);
      fields = null;
    };
    if (compact) fields();
    svg.append(terrain);
    if (!compactCampus) svg.append(riverArt());
    const network = group({
      class: "map-regional-roads",
      "aria-hidden": "true",
    });
    for (const points of regionalRoads())
      road(
        network,
        "M" + points.map((p) => p.x + " " + p.z).join("L"),
        regionalDesign.roadWidth,
        true,
      );
    svg.append(network);
    const list = compactCampus ? [compactCampus] : PUBLIC_CAMPUSES;
    for (const c of list) {
      const rec = siteArt(c, !!compact, compact);
      sites.set(c.slug, rec);
      svg.append(rec.base);
      if (compact) continue;
      const hit = selectable("campus", c.slug, c.name);
      hit.classList.add("map-campus-target");
      hit.dataset.stage = mapStage(c).id;
      hit.setAttribute("transform", move(c.origin.x, c.origin.z));
      const b = groundBounds(c),
        x = b[0] + b[2] / 2,
        z = b[1] + b[3] / 2;
      const area = svgNode("polygon", {
        fill: "transparent",
        class: "map-campus-hit",
      });
      const label = group({ class: "map-place-label" });
      // The coded pin always shows; the name beside it gives way when crowded.
      const pin = group({ class: "map-place-pin" });
      pin.append(
        svgNode("circle", { r: 10.5 }),
        svgNode(
          "text",
          { y: 3.8, "text-anchor": "middle", class: "map-place-code" },
          mapCode(c),
        ),
      );
      const name = svgNode(
        "text",
        { x: 0, y: 25, "text-anchor": "middle", class: "map-place-name" },
        mapName(c),
      );
      label.append(pin, name);
      hit.append(area, label);
      labels.set(c.slug, {
        hit,
        area,
        label,
        name,
        x,
        z,
        box: b,
        lot: expanded(b, 4),
        c,
      });
    }
    for (const { hit } of labels.values()) svg.append(hit);
    for (const rec of sites.values()) svg.append(rec.overlay);
    if (compact || viewed) setView(metres, mode, view);
  }
  // The flat map of the whole park fills in a campus at a time, between the
  // browser's other work, so that it opens at once on any phone.
  let drawing = 0;
  function drawRest() {
    if (drawing) return;
    if (fields) {
      drawing = whenIdle(() => {
        drawing = 0;
        if (projection || awaiting3d) return;
        fields?.();
        drawRest();
      });
      return;
    }
    const next = [...sites].find(
      ([slug, rec]) =>
        !rec.drawn && intersects(frame(slug), projection?.footprint ?? view),
    );
    if (!next) return;
    drawing = whenIdle(() => {
      drawing = 0;
      if (projection || awaiting3d) return;
      next[1].shell(false);
      drawRest();
    });
  }
  function setOverlay(slug, node) {
    if (!node) return;
    const rec = ensureSite(slug);
    if (rec && node.parentNode !== rec.overlay)
      rec.overlay.replaceChildren(node);
  }
  // The compact regression campus can be opened by a direct visit. Its plot
  // is added only in that context and never enters the 22-campus directory.
  function ensureSite(slug) {
    if (!sites.has(slug) && svg && slug === "park") {
      const c = CAMPUSES[0],
        r = siteArt(c, true, compact);
      sites.set(c.slug, r);
      svg.insertBefore(r.base, labels.values().next().value?.hit ?? null);
      svg.append(r.overlay);
    }
    return sites.get(slug);
  }
  function select(c, b, f, record, stationTitle) {
    selected = c;
    selectedFloor = f;
    if (c) ensureSite(c.slug)?.fill();
    cutaway?.remove();
    cutaway = null;
    for (const [slug, rec] of sites) {
      for (const [id, data] of rec.buildings) {
        data.node.classList.toggle("is-selected", id === b?.id);
        data.art.style.display = id === b?.id && f ? "none" : "";
        data.label.style.display = id === b?.id && f ? "none" : "";
        if (!compact)
          data.node.setAttribute("tabindex", c?.slug === slug ? "0" : "-1");
      }
    }
    if (f && b && c) {
      cutaway = drawMapFloor(
        f,
        b.form?.hall ?? fallbackHall,
        record,
        stationTitle,
      );
      cutaway.classList.add("map-floor-cutaway");
      sites.get(c.slug).buildings.get(b.id).node.append(cutaway);
    }
    if (viewed) setView(metres, mode, view, projection);
  }
  function setView(mpp, nextMode = "3d", bounds = view, projected = null) {
    if (!svg) return;
    viewed = true;
    metres = mpp;
    mode = nextMode;
    view = bounds;
    projection = projected;
    svg.dataset.mode = mode;
    svg.toggleAttribute("data-aerial", Boolean(projection));
    const detailed = metres < 2.7,
      overview = metres > 4.4,
      showText = metres < 1.9;
    const level = overview ? "region" : showText ? "building" : "campus";
    if (svg.dataset.mapDetail !== level) svg.dataset.mapDetail = level;
    // A roof's code is painted on the plan, but never smaller than can be read.
    const code = Math.max(CODE.metres, CODE.pixels * metres);
    if (!compact) svg.style.setProperty("--map-code", code + "px");
    const visible = projection?.footprint ?? view;
    function at(x, y, z) {
      if (!projection) return [x, z, 0];
      const p = projection.project(x, y, z);
      return p && [view[0] + p[0] * metres, view[1] + p[1] * metres, p[2]];
    }
    function relative(x, y, z, ox, oz) {
      const p = at(x, y, z);
      return p && [p[0] - ox, p[1] - oz];
    }
    for (const [slug, rec] of sites) {
      const relevant = intersects(frame(slug), visible);
      if (!compact && rec.base.style.display !== (relevant ? "" : "none"))
        rec.base.style.display = relevant ? "" : "none";
      if (!relevant) continue;
      if (!projection && !awaiting3d && detailed) rec.shell(true);
      else if (!overview || selected?.slug === slug) rec.fill();
      if (compact) continue;
      const c = CAMPUSES.find((campus) => campus.slug === slug);
      const nearby = !overview && (selected?.slug === slug || metres <= 1.8);
      const order = [];
      for (const data of rec.buildings.values()) {
        const d = data.definition,
          ox = c.origin.x + d.x,
          oz = c.origin.z + d.z;
        data.node.classList.toggle("map-near-target", nearby);
        const eave = d.form?.eave ?? fallbackHall;
        data.label.classList.toggle(
          "is-named",
          nearby && eave.x1 - eave.x0 > code * CODE.width,
        );
        data.node.setAttribute("tabindex", nearby ? "0" : "-1");
        if (!projection || !nearby) {
          data.label.setAttribute("x", 0);
          data.label.setAttribute("y", 3);
          continue;
        }
        const { x0, x1, z0, z1 } = d.form?.eave ?? fallbackHall;
        const h = (d.last - d.first + 1) * H + (d.form?.rise ?? 0);
        const vertices = projectVolume(
          (x, y, z) => relative(x, y, z, ox, oz),
          ox + x0,
          oz + z0,
          ox + x1,
          oz + z1,
          h,
        );
        data.hit.setAttribute("points", outline(vertices));
        const p = at(ox + (x0 + x1) / 2, h, oz + (z0 + z1) / 2);
        if (p) {
          data.label.setAttribute("x", p[0] - ox);
          data.label.setAttribute("y", p[1] - oz);
          order.push([p[2], data.node]);
        }
      }
      // Where façades overlap, put the nearer target above the one it hides.
      const ordered = order.sort((a, b) => b[0] - a[0]);
      for (const [index, [, target]] of ordered.entries()) {
        if (target.dataset.depthOrder === String(index)) continue;
        target.dataset.depthOrder = String(index);
        ordered.slice(index).forEach(([, node]) => rec.base.append(node));
        break;
      }
    }
    if (compact) return;
    if (!projection && !awaiting3d) drawRest();
    const occupied = [],
      named = [];
    for (const [slug, node] of labels) {
      const selectedHere = selected?.slug === slug;
      const inView = intersects(expanded(node.box, 120), visible);
      const regionTarget = overview || (!selectedHere && metres > 1.8);
      node.hit.style.display = inView && regionTarget ? "" : "none";
      node.hit.setAttribute("tabindex", inView && regionTarget ? "0" : "-1");
      if (!inView || !regionTarget) continue;
      const indexWidth =
        mapName(node.c).length * LABEL.perLetter + LABEL.padding;
      const { x: ox, z: oz } = node.c.origin;
      const [x0, z0, w, h] = node.lot;
      node.area.setAttribute(
        "points",
        outline(
          projectVolume(
            (x, y, z) => relative(x, y, z, ox, oz),
            x0,
            z0,
            x0 + w,
            z0 + h,
          ),
        ),
      );
      const anchor = at(node.x, 0, node.z);
      if (!anchor) {
        node.label.style.display = "none";
        continue;
      }
      node.label.style.display = "";
      const x = Math.max(
        view[0] + 14 * metres,
        Math.min(anchor[0], view[0] + view[2] - 14 * metres),
      );
      const y = anchor[1];
      node.label.setAttribute(
        "transform",
        move(x - ox, y - oz) + " scale(" + metres + ")",
      );
      // The pin stays over its campus; a name near the edge slides inward
      // so that none is cut off by the side of the map.
      const wBox = indexWidth * metres,
        hBox = 15 * metres,
        inset = LABEL.inset * metres,
        left = view[0] + inset,
        right = view[0] + view[2] - inset,
        top = view[1] + inset,
        bottom = view[1] + view[3] - inset;
      const clampX = (cx) => Math.max(left, Math.min(cx, right - wBox));
      const candidates = [
        // Below (preferred)
        {
          box: [clampX(x - wBox / 2), y + 12 * metres, wBox, hBox],
          tx: clampX(x - wBox / 2) + wBox / 2 - x,
          ty: 23,
          anchor: "middle",
        },
        // Above
        {
          box: [clampX(x - wBox / 2), y - 26 * metres, wBox, hBox],
          tx: clampX(x - wBox / 2) + wBox / 2 - x,
          ty: -15,
          anchor: "middle",
        },
        // Right
        {
          box: [x + 13 * metres, y - 7 * metres, wBox, hBox],
          tx: 14 * metres,
          ty: 4,
          anchor: "start",
        },
        // Left
        {
          box: [x - 13 * metres - wBox, y - 7 * metres, wBox, hBox],
          tx: -14 * metres,
          ty: 4,
          anchor: "end",
        },
      ].filter(
        (c) =>
          c.box[0] >= left &&
          c.box[0] + c.box[2] <= right &&
          c.box[1] >= top &&
          c.box[1] + c.box[3] <= bottom,
      );
      occupied.push([
        x - 10.5 * metres,
        y - 10.5 * metres,
        21 * metres,
        21 * metres,
      ]);
      named.push([node, candidates]);
    }
    // Pins are reserved first; each label picks the first collision-free side.
    for (const [node, candidates] of named) {
      const hit = candidates.find(
        (c) => !occupied.some((b) => intersects(b, c.box)),
      );
      node.name.style.display = hit ? "" : "none";
      if (hit) {
        node.name.setAttribute("x", hit.tx / metres);
        node.name.setAttribute("y", hit.ty);
        node.name.setAttribute("text-anchor", hit.anchor);
        occupied.push(hit.box);
      }
    }
    if (cutaway) cutaway.dataset.mode = mode;
  }
  return {
    world,
    mount,
    frame,
    setOverlay,
    setView,
    await3d(value) {
      awaiting3d = value;
    },
    select,
    get selectedFloor() {
      return selectedFloor;
    },
  };
}
