import {
  Color,
  Float32BufferAttribute,
  LatheGeometry,
  Mesh,
  MeshStandardMaterial,
  Vector2,
  Vector3,
} from "three";
import { REGISTER_PEN } from "../core/door-post.js";
import { clamp, mix } from "../core/math.js";

const up = new Vector3(0, 1, 0),
  writeAxis = new Vector3(0.28, 1, 0.4).normalize(),
  snapTolerance = 0.0015,
  styles = [
    ["Inside", "Entry", 0.005],
    ["Left", "Exit", -0.019],
  ],
  marksByBook = new WeakMap();

// Nib and axis in the coordinates of the guard seated at the register.
export function penDock({ right }) {
  return {
    tip: right.clone().add(new Vector3(0.125, -0.022, 0.005)),
    axis: up.clone(),
  };
}

export function penPath({ right }, progress, status) {
  const p = clamp(progress, 0, 1),
    [, , track] = status === "Left" ? styles[1] : styles[0];
  return {
    tip: right
      .clone()
      .add(new Vector3(0.005 - 0.065 * p, 0, track + staffStroke(p, status))),
    axis: writeAxis.clone(),
  };
}

// Design strokes in millimetres. The downstroke, change of direction and
// finishing tail differ for the two practice reviews. Neither is a signature.
const entryStroke = [
  0, -0.6, 1, 3.2, 4.3, 1.5, -1.9, -4, -1, 2.5, -0.8, -1.8, 1.1, 0.7, 0, -0.6,
  -1.2,
];
const exitStroke = [
  0, -2.1, -3.5, -1, 2.2, 3.9, 1.2, -2.4, -0.8, 2.8, 0.9, -1, 0, 0.4, 0, -0.6,
  -1.3,
];
function staffStroke(progress, status) {
  const values = status === "Left" ? exitStroke : entryStroke;
  const position = progress * (values.length - 1);
  const i = Math.min(Math.floor(position), values.length - 2);
  return mix(values[i], values[i + 1], position - i) / 1000;
}

function drawStroke(c, targets, mark, start, baseline, scale, thickness) {
  const samples = Math.ceil(mark.progress * 40);
  const origin = penPath(targets, 0, mark.status).tip;
  c.beginPath();
  c.lineWidth = thickness;
  c.lineCap = "round";
  c.strokeStyle = "#294562";
  for (let i = 0; i <= samples; i++) {
    const { tip } = penPath(
      targets,
      (i * mark.progress) / samples,
      mark.status,
    );
    const x = start + (origin.x - tip.x) * scale;
    const y = baseline + (origin.z - tip.z) * scale;
    if (i) c.lineTo(x, y);
    else c.moveTo(x, y);
  }
  c.stroke();
}

function lathe(name, parent, target, profile, colour) {
  const geometry = new LatheGeometry(
    profile.map(([r, y]) => new Vector2(r, y)),
  );
  const positions = geometry.attributes.position,
    colours = [];
  for (let i = 0; i < positions.count; i++) {
    const tint = colour(positions.getY(i));
    colours.push(tint.r, tint.g, tint.b);
  }
  geometry.setAttribute("color", new Float32BufferAttribute(colours, 3));
  const mesh = new Mesh(
    geometry,
    new MeshStandardMaterial({ vertexColors: true, roughness: 0.53 }),
  );
  mesh.name = name;
  mesh.userData.owned = true;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  target(mesh);
  return mesh;
}

function props(parent, target, code, dock) {
  const { radius: r, length } = REGISTER_PEN,
    red = new Color("#bd322f"),
    steel = new Color("#a5a8a0"),
    cap = new Color("#782422"),
    base = new Color("#414742"),
    nib = 0.014,
    holderFloor = 0.008,
    ring = length - 0.018;
  const pen = lathe(
    `${code} red writing pen`,
    parent,
    target,
    [
      [0, 0],
      [r * 0.19, 0],
      [r * 0.62, nib - 0.001],
      [r, nib],
      [r, ring],
      [r, ring + 0.001],
      [r, length - 0.002],
      [r * 0.7, length],
      [0, length],
    ],
    (y) => (y < nib - 0.0005 ? steel : y > ring + 0.0005 ? cap : red),
  );
  const holder = lathe(
    `${code} pen holder`,
    parent,
    target,
    [
      [0, 0],
      [0.023, 0],
      [0.025, 0.002],
      [0.025, 0.006],
      [0.018, 0.009],
      [0.01, 0.018],
      [r + 0.002, 0.018],
      [r + 0.002, holderFloor],
      [0, holderFloor],
    ],
    () => base,
  );
  holder.position.set(dock.x, dock.y - holderFloor, dock.z);
  return pen;
}

function marksFor(book, floor) {
  const marks = marksByBook.get(book) ?? new Map();
  if (book) marksByBook.set(book, marks);
  return () => {
    const row = book?.rows(floor).at(-1);
    for (const mark of marks.values())
      if (mark.pass !== row?.pass) marks.delete(mark.status);
    return { row, marks };
  };
}

export function registerPen(parent, item, target, station, page, book, redraw) {
  const { stance, targets } = station,
    { tip: rest } = penDock(targets),
    [width, depth] = page.size,
    pageOffset = stance.z - page.z,
    active = marksFor(book, page.floor),
    point = new Vector3(),
    direction = new Vector3(),
    expected = new Vector3();
  // The seated guard faces the book at a half turn to the post's axes.
  const dock = new Vector3(
      item.x - rest.x,
      rest.y,
      item.z + pageOffset - rest.z,
    ),
    pen = props(parent, target, item.code, dock);

  function reset() {
    pen.position.copy(dock);
    pen.quaternion.identity();
    active();
  }
  reset();
  const listeners = new Set();

  return {
    reset,
    // Reuse the physical stroke, including partial marks. An automatic
    // crossing timestamp cannot create ink in the enlarged view.
    view: {
      listen(fn) {
        listeners.add(fn);
        return () => listeners.delete(fn);
      },
      draw(canvas, pass, status) {
        const c = canvas.getContext("2d");
        c.clearRect(0, 0, canvas.width, canvas.height);
        const mark = active().marks.get(status);
        if (!mark || mark.pass !== pass) return "Blank";
        const span =
          penPath(targets, 0, status).tip.x - penPath(targets, 1, status).tip.x;
        drawStroke(
          c,
          targets,
          mark,
          canvas.width * 0.04,
          canvas.height / 2,
          (canvas.width * 0.92) / span,
          canvas.height * 0.075,
        );
        return mark.progress === 1 ? "Marked" : "Partial mark";
      },
    },
    dispose() {
      listeners.clear();
    },
    move(pose, guard, row) {
      point.copy(pose.tip);
      guard.localToWorld(point);
      pen.position.copy(parent.worldToLocal(point));
      direction.copy(pose.axis).transformDirection(guard.matrixWorld);
      direction.transformDirection(parent.matrixWorld.clone().invert());
      pen.quaternion.setFromUnitVectors(up, direction);
      if (
        !pose.contact ||
        !row ||
        (row.status !== "Inside" && row.status !== "Left")
      )
        return;
      const { row: current, marks } = active(),
        progress = clamp(pose.progress, 0, 1);
      if (
        !current ||
        current.pass !== row.pass ||
        current.entry !== row.entry ||
        current.status === "Interrupted" ||
        (row.status === "Left" && current !== row) ||
        !(progress > (marks.get(row.status)?.progress ?? 0))
      )
        return;
      const { tip } = penPath(targets, progress, row.status);
      expected.set(item.x - tip.x, tip.y, item.z + pageOffset - tip.z);
      if (pen.position.distanceTo(expected) > snapTolerance) return;
      // Keeping only the observed extent lets an interrupted stroke resume.
      marks.set(row.status, { pass: row.pass, status: row.status, progress });
      redraw();
      for (const listener of listeners) listener();
    },
    sample() {
      return {
        tip: pen.getWorldPosition(point).toArray(),
        axis: direction.copy(up).transformDirection(pen.matrixWorld).toArray(),
        marks: Array.from(active().marks.values(), (mark) => ({ ...mark })),
      };
    },
    draw(c, w, h) {
      c.fillStyle = "#ede7cd";
      c.fillRect(w * 0.04, h * 0.021, w * 0.45, h * 0.267);
      c.font = `600 ${h * 0.034}px 'Segoe UI',sans-serif`;
      c.fillStyle = "#365249";
      c.fillText("STAFF MARKS", w * 0.05, h * 0.071);
      const { marks } = active();
      for (const [status, label, track] of styles) {
        const baseline =
          (0.5 + (pageOffset - targets.right.z - track) / depth) * h;
        const mark = marks.get(status);
        c.fillStyle = "#365249";
        c.font = `500 ${h * 0.031}px 'Segoe UI',sans-serif`;
        c.fillText(
          mark ? `${label} · ${mark.pass}` : label,
          w * 0.05,
          baseline + h * 0.036,
          w * 0.405,
        );
        if (!mark) continue;
        const start = (0.5 - penPath(targets, 0, status).tip.x / width) * w;
        drawStroke(
          c,
          targets,
          mark,
          start,
          baseline,
          w / width,
          Math.max(1, w * 0.003),
        );
      }
    },
  };
}
