import { DIVISIONS, floorCode } from "../shared/campus.js";
import { LINKS } from "../shared/process.js";
import { floorRoutes, stationOrder } from "../shared/floor-flow.js";
import { floorRoom, handlingBay } from "../shared/workspaces.js";
import { text, wrap } from "./render-kit.js";
export const STATIONS = [
  [-7, 6],
  [8.7, 0.6],
  [-7, -8],
  [8.7, -8.1],
  [-15.5, 6],
  [16.3, 5.2],
  [-7, -1.1],
  [16.3, -1.5],
  [-15.5, -1.1],
  [8.7, 7],
  [-15.5, -8.4],
  [16.3, -8.45],
];

// Each row names the primary machine followed by the X coordinates of its
// matching production units. Every unit shares the primary's service side.
const productionRows = {
  2: [
    [3, -10.8, -15.0],
    [4, 12.4],
  ],
  3: [
    [0, -11.0],
    [1, 11.8],
    [4, -16.1],
  ],
  4: [[0, -14.0]],
  5: [
    [0, -15.3],
    [2, 15.8],
  ],
  6: [
    [0, -13.0],
    [1, 15.2],
  ],
  8: [[2, -12.6]],
  9: [
    [2, -13, -19],
    [3, 14.3, 19.5],
  ],
  12: [
    [0, -10.95],
    [1, 13.05, 17.4],
  ],
  13: [
    [0, -11.2, -15.4],
    [1, 13, 17.3],
    [2, -11.35, -15.7],
  ],
  14: [[0, -13, -19]],
  15: [
    [2, -13.05, -19.1],
    [3, 14.7],
  ],
  16: [[0, -13, -19]],
  17: [
    [1, 14.3, 19.5],
    [2, -12.6, -18],
  ],
  22: [
    [0, -12.8, -18.5],
    [1, 14.3, 19.5],
  ],
  23: [
    [2, -12.4],
    [3, 15.3],
  ],
  26: [
    [0, -10.7],
    [4, 12.3],
  ],
  27: [
    [0, -13.0],
    [2, 16.0],
  ],
  30: [
    [0, -13.2],
    [1, 14.8],
  ],
  31: [[0, -15.5]],
  32: [[0, -16.3]],
  41: [[0, -11.8, -16.4]],
  42: [[1, 14.3]],
  43: [
    [0, -12.7],
    [1, 13.3, 17.8],
    [2, -16.2],
  ],
  44: [
    [0, -12.3],
    [1, 13.4, 18.2],
  ],
  46: [
    [0, -11.3],
    [2, 13.1],
  ],
  47: [[2, -12.2, -17.1]],
  48: [
    [0, -11.3],
    [1, 12.4],
  ],
  49: [
    [0, -11.5],
    [1, 13.2],
  ],
  51: [[2, -12.7]],
  52: [[0, -13.3]],
  54: [[0, -14.2]],
  34: [
    [0, -9.8, -12.6, -15.4, -18.2],
    [1, 11.4, 14.1, 16.8],
    [2, -9.8, -12.6, -15.4],
  ],
  35: [
    [0, -9.8, -12.6],
    [1, 11.4, 14.1, 16.8],
    [2, -9.8, -12.6, -15.4],
    [4, -18.3],
  ],
  36: [
    [0, -9.8, -12.6, -15.4],
    [1, 11.4, 14.1, 16.8],
    [2, -9.8, -12.6, -15.4],
  ],
  37: [
    [0, -9.8, -12.6],
    [1, 11.4, 14.1, 16.8],
    [2, -9.8, -12.6, -15.4],
    [4, -18.3],
  ],
  38: [
    [0, -9.8, -12.6, -15.4],
    [2, -12.6, -18],
  ],
  39: [[0, -12.6, -18]],
};

export function stationLayout(f, sizes) {
  if (f.fitOut)
    return f.fitOut.stations.map((station, source) => ({
      ...station,
      source,
      offsetX: 0,
      offsetZ: 0,
    }));
  const order = stationOrder(f.template),
    primary = [],
    repeats = [];
  const occupied = [
    { x0: -2.19, x1: 2.19, z0: -13, z1: 13 },
    { x0: 2.12, x1: 5.72, z0: 9.42, z1: 10.02 },
    { x0: -4.67, x1: -2.93, z0: 7.05, z1: 8.86 },
    { x0: -21.75, x1: 21.75, z0: 10.44, z1: 11.92 },
    { x0: 3.0, x1: 4.61, z0: -11.65, z1: -9.89 },
  ];
  for (const x of [-12, 12])
    occupied.push({ x0: x - 3.62, x1: x + 3.62, z0: -12.7, z1: -10.92 });
  const room = floorRoom(f.template),
    bay = handlingBay(f);
  if (room)
    occupied.push({
      x0: room.x - room.width / 2 - 0.65,
      x1: 21.82,
      z0: room.z - room.depth / 2 - 0.15,
      z1: room.z + room.depth / 2 + 1.04,
    });
  if (bay)
    occupied.push({
      x0: -21.6,
      x1: bay.positions.length === 2 ? -15.79 : -18.1,
      z0: -12.8,
      z1: -9.24,
    });
  function place(source, preferred, repeat = false, suffix = "") {
    const s = sizes[source],
      candidates = [preferred, ...STATIONS];
    for (const z of [7.1, 0.3, -6.8, 4.3, -3.3, 9, -8.2])
      for (let x = -18.8; x < 20.6; x += 1.34)
        candidates.push([+x.toFixed(2), z]);
    const options = candidates
      .map(([x, z]) => {
        const cx = x + (s.x || 0),
          cz = z + (s.z || 0);
        const rect = {
          x0: cx - s.width / 2 - 0.31,
          x1: cx + s.width / 2 + 0.31,
          z0: cz - s.depth / 2 - 0.26,
          z1: cz + s.depth / 2 + 0.94,
        };
        for (const [ex, , ez, ew, , ed] of s.extraColliders || []) {
          rect.x0 = Math.min(rect.x0, x + ex - ew / 2 - 0.17);
          rect.x1 = Math.max(rect.x1, x + ex + ew / 2 + 0.17);
          rect.z0 = Math.min(rect.z0, z + ez - ed / 2 - 0.17);
          rect.z1 = Math.max(rect.z1, z + ez + ed / 2 + 0.51);
        }
        return {
          x,
          z,
          rect,
          score: Math.hypot(x - preferred[0], (z - preferred[1]) * 1.8),
        };
      })
      .filter(
        ({ rect: r }) =>
          r.x0 >= -21.72 &&
          r.x1 <= 21.72 &&
          r.z0 >= -12.5 &&
          r.z1 <= 12.58 &&
          occupied.every(
            (b) => r.x0 >= b.x1 || r.x1 <= b.x0 || r.z0 >= b.z1 || r.z1 <= b.z0,
          ),
      );
    const best = options.sort((a, b) => a.score - b.score)[0];
    if (!best) {
      if (repeat) return;
      throw Error(
        f.code +
          " has insufficient clear floor area for " +
          f.equipment[source],
      );
    }
    occupied.push(best.rect);
    const station = {
      id: String(source + 1).padStart(2, "0") + suffix,
      title: f.equipment[source],
      source,
      x: best.x,
      z: best.z,
      repeat,
      width: s.width,
      depth: s.depth,
      offsetX: s.x || 0,
      offsetZ: s.z || 0,
    };
    if (repeat) repeats.push(station);
    else primary[source] = station;
  }
  const sequence = [...order];
  const sewingLine = f.template >= 34 && f.template <= 38;
  const line = sewingLine
    ? sequence.filter(
        (i) => sizes[i].extraColliders?.length && sizes[i].width < 2.1,
      )
    : [];
  const cellX = new Map();
  let column = 0;
  const columnOffsets = line.map((source, index) => {
    if (index)
      column += Math.max(
        2.06,
        (sizes[source].width + sizes[line[index - 1]].width) / 2 + 0.7,
      );
    return column;
  });
  const lineEnd = f.template === 34 ? -7 : -4.25;
  for (const [index, source] of line.entries())
    cellX.set(source, lineEnd - column + columnOffsets[index]);
  const natural = [
    [-7, 6],
    [-15.4, 6],
    [-15.4, 0.3],
    [-7, 0.3],
    [-7, -6.6],
    [-15.4, -6.6],
    [8.7, -6.6],
    [16.3, -6.6],
    [16.3, 0.6],
    [8.7, 0.6],
    [8.7, 6.4],
    [16.3, 6.4],
  ];
  const pinned =
    f.template === 1 || f.template === 34 ? 0 : f.template === 43 ? 1 : null;
  if (pinned !== null) place(pinned, pinned === 1 ? [8.7, 0.6] : [-7, 6]);
  for (const [rank, source] of sequence.entries()) {
    if (primary[source]) continue;
    // Broad weaving and wet machines form parallel operator rows along the aisle.
    const row =
      (f.template === 17 || f.template === 22 || f.template === 23) && rank < 8
        ? [
            [-7, 6],
            [8.7, 6],
            [-15, 6],
            [16.3, 6],
            [-7, -0.4],
            [8.7, -0.4],
            [-15, -0.4],
            [16.3, -0.4],
          ][rank]
        : natural[rank];
    place(
      source,
      cellX.has(source) ? [cellX.get(source), 6] : row || STATIONS[rank],
    );
  }
  if (sewingLine) {
    // Repeated operations use aligned work rows at a 2.65 m design pitch.
    // A chair and the service passage are included in each occupied envelope.
    const levels =
      line.length > 5 ? [6, 3.35, 0.7, -1.95] : [6, 3.35, 0.7, -1.95, -4.6];
    for (const source of line) {
      const positions = levels.flatMap((z, index) =>
        index === 0
          ? [[-cellX.get(source) - 1, z]]
          : [
              [cellX.get(source), z],
              [-cellX.get(source) - 1, z],
            ],
      );
      for (const [j, [x, z]] of positions.entries()) {
        place(source, [x, z], true, String.fromCharCode(65 + j));
      }
    }
  } else
    for (const [source, ...positions] of productionRows[f.template] || [])
      for (const [i, x] of positions.entries())
        place(
          source,
          [x, primary[source].z],
          true,
          String.fromCharCode(65 + i),
        );
  return [...primary, ...repeats];
}
const names = {
  material: "Product & stock",
  design: "Patterns & approvals",
  sample: "Samples & reports",
  service: "Engineering & planning",
  utility: "Incoming plant services",
  effluent: "Effluent return",
  recycling: "Recovered material",
};
function codes(a) {
  const ns = [...new Set(a)].sort((a, b) => a - b),
    str = [];
  for (let i = 0; i < ns.length; i++) {
    const start = ns[i];
    while (ns[i + 1] === ns[i] + 1) i++;
    str.push(
      floorCode(start) + (start === ns[i] ? "" : "–" + floorCode(ns[i])),
    );
  }
  return str.join(", ");
}

const cuttingNames = {
  "vector-ix": "Lectra Vector iX CNC",
  "rexel-r1250": "Band knife",
  "eastman-629x": "Straight knife",
  "atom-se20c": "Die press",
  "cardinal-534": "Hand-held end cutter",
  "knife-sharpener": "Knife sharpener",
  "cutting-table": "2 m cutting table",
};

function cuttingRows(stations, numbers) {
  const groups = new Map();
  for (const n of numbers) {
    const { variant, title } = stations[n - 1];
    const name = cuttingNames[variant] ?? title;
    if (!groups.has(name)) groups.set(name, []);
    groups.get(name).push(n);
  }
  return [...groups].map(([name, ids]) => {
    const range = ids.at(-1) - ids[0] + 1 === ids.length;
    const code =
      range && ids.length > 1
        ? `E${ids[0]}–E${ids.at(-1)}`
        : ids.map((n) => `E${n}`).join(", ");
    return { name, code };
  });
}

export function processBoard(f, layout) {
  let page = 0;
  const related = LINKS.filter((e) => e.to === f.id || e.from === f.id);
  const layers = Object.keys(names).filter((k) =>
    related.some((e) => e.type === k),
  );
  const routes = floorRoutes(f);
  const cutting = f.fitOut?.stations.some(
    ({ variant }) => variant === "vector-ix",
  )
    ? f.fitOut.stations
    : null;
  const records = f.fitOut?.records ?? [];
  const recordsPage = 2 + routes.length;
  const pages = recordsPage + Number(records.length > 0) + layers.length;
  function draw(c, w, h) {
    const p = 0.045 * w;
    c.fillStyle = "#f1f1e6";
    c.fillRect(0, 0, w, h);
    c.fillStyle = "#275e5c";
    c.fillRect(0, 0, w, h * 0.2);
    text(
      c,
      f.fitOut
        ? `${f.code}    ${f.name}`
        : `${f.code}    ${DIVISIONS[f.division - 1].bn} / ${DIVISIONS[f.division - 1].short}`,
      p,
      h * 0.128,
      w * 0.044,
    );
    if (page === 0 && cutting) {
      text(c, "From lay to cut panels", p, h * 0.31, w * 0.049, "#193c46");
      const steps = [
        "Receive the spread lay and its marker.",
        "Use CNC for a digital marker or choose a manual method.",
        "Send parts needing interlining to fusing. Send other panels to numbering.",
      ];
      for (const [i, step] of steps.entries())
        wrap(
          c,
          step,
          p,
          h * (0.46 + i * 0.15),
          w - p * 2,
          w * 0.039,
          h * 0.071,
          "#203c46",
          2,
        );
    } else if (page === 0) {
      let y = wrap(
        c,
        f.name,
        p,
        h * 0.31,
        w - p * 2,
        w * 0.043,
        h * 0.079,
        "#173b46",
        2,
      );
      wrap(
        c,
        f.explain,
        p,
        y + 0.015 * h,
        w - p * 2,
        w * 0.025,
        h * 0.054,
        "#2d4650",
        3,
      );
      const primary = related.filter(
        (e) =>
          e.type === "material" ||
          e.type === "design" ||
          e.type === "recycling",
      );
      const row = (pre, ids, msg, yy) => {
        text(c, pre, p, yy, w * 0.023, "#316a5d");
        text(
          c,
          codes(ids) || "External or service feed",
          p + w * 0.095,
          yy,
          w * 0.021,
          "#203c47",
        );
        wrap(
          c,
          msg,
          p + w * 0.095,
          yy + 0.045 * h,
          w * 0.8,
          w * 0.019,
          h * 0.041,
          "#486263",
          2,
        );
      };
      row(
        "From",
        primary.filter((e) => e.to === f.id).map((e) => e.from),
        f.input,
        0.66 * h,
      );
      row(
        "To",
        primary.filter((e) => e.from === f.id).map((e) => e.to),
        f.output,
        0.79 * h,
      );
    } else if (page === 1) {
      text(
        c,
        "Production floor plan",
        p,
        h * 0.3,
        w * (cutting ? 0.047 : 0.039),
        "#193c46",
      );
      const bx = w * 0.048,
        by = h * 0.4,
        bw = w * 0.39,
        bh = h * 0.39;
      c.lineWidth = 2;
      c.strokeStyle = "#55776c";
      c.strokeRect(bx, by, bw, bh);
      c.fillStyle = "#dac99a";
      const aisle = (f.fitOut?.aisle.half ?? 1.76) / 44;
      c.fillRect(bx + bw * (0.5 - aisle), by, bw * 2 * aisle, bh);
      if (f.fitOut) {
        const { front, rear } = f.fitOut.aisle;
        const depth = (z) => (bh * (z + 13)) / 26;
        c.fillRect(bx, by, bw, depth(rear));
        c.fillRect(bx, by + depth(front), bw, bh - depth(front));
      }
      const room = f.fitOut ? null : floorRoom(f.template),
        bay = f.fitOut ? null : handlingBay(f);
      if (room) {
        c.fillStyle = "#a1bab6";
        c.fillRect(
          bx + ((room.x - room.width / 2 + 22) * bw) / 44,
          by + ((room.z - room.depth / 2 + 13) * bh) / 26,
          (room.width * bw) / 44,
          (room.depth * bh) / 26,
        );
      }
      if (bay) {
        c.fillStyle = "#935e42";
        for (const x of bay.positions)
          c.fillRect(
            bx + ((x + 21.35) * bw) / 44,
            by + ((bay.z + 12.55) * bh) / 26,
            (1.3 * bw) / 44,
            (0.9 * bh) / 26,
          );
      }
      const drawn = f.fitOut ? [...layout].sort((a, b) => a.y - b.y) : layout;
      for (const {
        id,
        x,
        z,
        repeat,
        width: footWidth,
        depth: footDepth,
        offsetX,
        offsetZ,
      } of drawn) {
        const xx = bx + ((x + offsetX + 22) / 44) * bw;
        const yy = by + ((z + offsetZ + 13) / 26) * bh;
        const width = (bw * footWidth) / 44,
          height = (bh * footDepth) / 26;
        c.fillStyle = repeat ? "#e5b974" : "#356e6b";
        c.fillRect(xx - width / 2, yy - height / 2, width, height);
        c.textAlign = "center";
        text(
          c,
          id,
          xx,
          yy + h * 0.009,
          w * (repeat ? 0.009 : 0.011),
          repeat ? "#3b341f" : "#fff9dc",
        );
        c.textAlign = "left";
      }
      text(
        c,
        "Entrance  ↑",
        bx + bw * 0.33,
        by + bh + h * 0.047,
        w * (cutting ? 0.03 : 0.021),
        "#385c58",
      );
      if (cutting) {
        const list = cuttingRows(
          cutting,
          cutting.map(({ id }) => Number(id)),
        );
        for (const [i, { code, name }] of list.entries()) {
          const y = h * (0.393 + i * 0.075);
          text(c, code, w * 0.457, y, w * 0.031, "#1f625a");
          text(c, name, w * 0.615, y, w * 0.031, "#193c46");
        }
      } else {
        const dy = (h * 0.53) / Math.max(f.equipment.length, 5);
        f.equipment.forEach((n, i) => {
          const xx = w * 0.475,
            yy = h * 0.38 + i * dy;
          text(c, String(i + 1).padStart(2, "0"), xx, yy, w * 0.018, "#277266");
          c.font = `550 ${w * 0.021}px Arial`;
          const px = Math.min(
            w * 0.021,
            ((w * 0.435) / Math.max(1, c.measureText(n).width)) * w * 0.021,
          );
          text(c, n, xx + w * 0.04, yy, px, "#203c46", 550);
        });
      }
      if (layout.length > f.equipment.length) {
        c.fillStyle = "#e5b974";
        c.fillRect(bx, h * 0.872, w * 0.021, h * 0.031);
        text(
          c,
          "Additional production units",
          bx + w * 0.029,
          h * 0.894,
          w * 0.017,
          "#385c58",
        );
      }
    } else if (page < recordsPage && cutting) {
      const route = routes[page - 2];
      text(c, route.name, p, h * 0.31, w * 0.048, "#193c46");
      const rows = route.stages.flatMap((stage, i) =>
        cuttingRows(cutting, stage).map((row, option) => ({
          ...row,
          stage: option === 0 ? `Step ${i + 1}` : "or",
        })),
      );
      for (const [i, row] of rows.entries()) {
        const y = h * (0.44 + i * 0.12);
        text(c, row.stage, p, y, w * 0.033, "#296459");
        text(c, row.code, w * 0.22, y, w * 0.038, "#1f625a");
        text(c, row.name, w * 0.43, y, w * 0.038, "#193c46");
      }
    } else if (page < recordsPage) {
      const route = routes[page - 2];
      text(c, route.name, p, h * 0.306, w * 0.039, "#193c46");
      const multi = route.stages.some((stage) => stage.length > 1);
      text(
        c,
        multi
          ? "Select the machine suited to the lot at each step."
          : "Follow the station numbers in this order.",
        p,
        h * 0.367,
        w * 0.02,
        "#466962",
      );
      const labels = route.stages.flatMap((stage, i) =>
        stage.map((n, j) => ({
          step: i + 1,
          choice: j > 0,
          id: String(n).padStart(2, "0"),
          title: f.equipment[n - 1],
        })),
      );
      const gap = Math.min(0.112, 0.48 / labels.length);
      for (const [i, s] of labels.entries()) {
        const yy = h * (0.448 + i * gap);
        text(
          c,
          s.choice ? "or" : "Step " + s.step,
          p,
          yy,
          w * 0.023,
          "#296459",
        );
        text(c, "E" + Number(s.id), w * 0.195, yy, w * 0.025, "#1f625a");
        text(c, s.title, w * 0.265, yy, w * 0.021, "#193c46");
      }
    } else if (page === recordsPage && records.length) {
      text(
        c,
        "Cutting records",
        p,
        h * 0.32,
        w * (cutting ? 0.048 : 0.041),
        "#193c46",
      );
      records.forEach(({ name, station }, i) => {
        const at = f.fitOut.stations.find(({ key }) => key === station);
        const yy = h * (0.43 + i * 0.106);
        text(
          c,
          "E" + Number(at.id),
          p,
          yy,
          w * (cutting ? 0.035 : 0.025),
          "#1f625a",
        );
        text(
          c,
          name,
          w * (cutting ? 0.19 : 0.14),
          yy,
          w * (cutting ? 0.037 : 0.024),
          "#193c46",
        );
      });
    } else if (cutting) {
      const kind = layers[page - recordsPage - Number(records.length > 0)];
      text(
        c,
        kind === "material" ? "Material handoffs" : names[kind],
        p,
        h * 0.32,
        w * 0.048,
        "#193c46",
      );
      const transfers = related.filter(({ type }) => type === kind);
      const rows = [
        ...transfers.filter(({ to }) => to === f.id),
        ...transfers.filter(({ from }) => from === f.id),
      ];
      for (const [i, { from, to, label }] of rows.entries()) {
        const incoming = to === f.id;
        const y = h * (0.45 + i * 0.17);
        text(c, incoming ? "From" : "To", p, y, w * 0.033, "#30695f");
        text(
          c,
          floorCode(incoming ? from : to),
          w * 0.19,
          y,
          w * 0.042,
          "#1f625a",
        );
        wrap(
          c,
          label,
          w * 0.42,
          y,
          w * 0.54,
          w * 0.036,
          h * 0.065,
          "#203c46",
          2,
        );
      }
    } else {
      const k = layers[page - recordsPage - Number(records.length > 0)];
      text(c, names[k], p, h * 0.32, w * 0.041, "#193c46");
      for (const [i, dir] of ["From", "To"].entries()) {
        const a = related.filter(
          (e) => e.type === k && (i ? e.from : e.to) === f.id,
        );
        text(c, dir, p, h * (0.43 + i * 0.245), w * 0.026, "#30695f");
        wrap(
          c,
          codes(a.map((e) => (i ? e.to : e.from))) ||
            "No transfer on this side",
          w * 0.16,
          h * (0.43 + i * 0.245),
          w * 0.79,
          w * 0.03,
          h * 0.055,
          "#203c46",
          2,
        );
        wrap(
          c,
          [...new Set(a.map((e) => e.label))].join(" / "),
          w * 0.16,
          h * (0.52 + i * 0.245),
          w * 0.79,
          w * 0.021,
          h * 0.041,
          "#50696b",
          2,
        );
      }
    }
    c.fillStyle = "#dbe2d6";
    c.fillRect(0, h * 0.922, w, h * 0.078);
    text(
      c,
      `Sheet ${page + 1} / ${pages}`,
      p,
      h * 0.975,
      w * (cutting ? 0.027 : 0.023),
      "#27584f",
    );
  }
  return {
    draw,
    next() {
      page = (page + 1) % pages;
    },
  };
}
