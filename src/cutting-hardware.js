import { stationCode } from "../core/codes.js";
import { Batch, sign, text } from "./render-kit.js";
import { useCuttingControl } from "./cutting-state.js";

const panels = {
  "vector-ix": {
    front: [0.87, 1.43, 1.33],
    back: [0.03, 0.71, -1.335],
    assemblies: "Vacuum plenum, suction drive and bristle conveyor",
  },
  "rexel-r1250": {
    front: [0.55, 1.105, 0.945],
    back: [0, 1.42, -0.94],
    assemblies: "Band blade guide, upper pulley and guard interlock",
  },
  "atom-se20c": {
    front: [0, 0.63, 0.389],
    back: [0.44, 0.95, -0.48],
    assemblies: "Hydraulic ram, swing-arm pivot and die support",
  },
  "eastman-629x": {
    front: [0, 0.22, 0.56],
    assemblies: "Reciprocating blade, presser foot, guide and motor",
  },
  "cardinal-534": {
    front: [0, 0.22, 0.56],
    assemblies: "Circular blade, guard, baseplate and motor",
  },
  "knife-sharpener": {
    front: [0, 1.04, 0.38],
    assemblies: "Grinding wheel, shield and blade rest",
  },
  "cutting-table": { front: [-0.76, 0.98, 1.035] },
};

const captions = {
  start: "Start",
  demo: "Request supervised demo",
  stop: "Stop",
  estop: "Emergency stop",
  reset: "Reset",
  isolate: "Disconnect / restore",
  lock: "Fit / remove lock",
  release: "Release energy",
  verify: "Verify isolation",
  guard: "Open / close guard",
  inspect: "Read the exposed assemblies",
  lay: "Align lay / clear panels",
};

const recordFields = {
  "Cut plan": "Order, marker revision, fabric lot and authorised ply count.",
  "Cutting report (plies, panels, waste)":
    "Ply and panel counts, waste and the released bundle route.",
  "Knife change log":
    "Station, blade change, reason and isolation verification.",
  "Marker record": "Style, size ratio, marker version and fabric direction.",
};
const inspectionTitle = "Exposed assemblies";

function buttonFace(c, w, h, label, color) {
  c.fillStyle = "#e3e6dc";
  c.fillRect(0, 0, w, h);
  c.fillStyle = color;
  c.beginPath();
  c.arc(h * 0.5, h / 2, h * 0.27, 0, Math.PI * 2);
  c.fill();
  const size = h * 0.43;
  c.font = `600 ${size}px sans-serif`;
  text(
    c,
    label,
    h * 0.91,
    h * 0.65,
    Math.min(size, ((w - h) / c.measureText(label).width) * size),
    "#263937",
  );
}

export function cuttingHardware(item, group, card, targets, onSound, states) {
  const { f, id, spec, state } = item,
    fit = spec.fit,
    { front, back, assemblies } = panels[fit.variant],
    actions = {},
    batch = new Batch(group),
    readouts = [];
  const table = fit.variant === "cutting-table",
    portable = Boolean(fit.support),
    press = fit.variant === "atom-se20c",
    compact = press || portable || fit.variant === "knife-sharpener",
    records = f.fitOut.records.filter((r) => r.station === fit.key);
  const supportKey = table ? fit.key : fit.support;
  const otherTools = supportKey
    ? f.fitOut.stations
        .filter(({ key, support }) => support === supportKey && key !== fit.key)
        .map(({ key }) => states.get(key))
    : [];

  function refuse(feedback) {
    state.feedback = feedback;
    return false;
  }

  function useControl(key) {
    const running = otherTools.some((tool) => tool.running);
    // A stopped tool in mid-cycle is still over the held lay.
    const interrupted = otherTools.some(
      (tool) => !tool.running && tool.phase > 0,
    );
    const open = otherTools.some((tool) => tool.open);
    if (key === "demo" && portable) {
      if (!states.get(supportKey).layReady)
        return refuse("Align a lay on the cutting table first");
      if (open) return refuse("Close the other tool's guard first");
      if (running || interrupted)
        return refuse("Finish the other tool demo first");
    }
    if (key === "lay") {
      if (running)
        return refuse("Stop the cutting tools before moving the lay");
      if (open) return refuse("Close tool guards before moving the lay");
      if (interrupted)
        return refuse("Finish the tool demo before moving the lay");
    }
    if (key === "guard" && portable && !state.open) {
      if (running) return refuse("Stop the other tool before opening");
      if (interrupted) return refuse("Finish the other tool demo first");
    }
    const result = useCuttingControl(state, key);
    if (
      result &&
      key === "guard" &&
      !state.open &&
      card.dismiss(item, inspectionTitle)
    )
      return { overview: true };
    return result;
  }

  function contact(action, surface, callback, stand, title) {
    actions[action] = surface;
    surface.name = f.code + "/" + id + "/" + action;
    surface.userData.title = title;
    surface.userData.prompt = stationCode(f.code, id) + " · " + title;
    surface.userData.floorStand = stand;
    surface.userData.use = () => {
      const result = callback();
      refresh();
      card.refresh();
      onSound(
        result === false ? "deny" : "click",
        group.position.x + surface.position.x,
        group.position.y + surface.position.y,
        group.position.z + surface.position.z,
      );
      return result;
    };
    targets.push(surface);
    return surface;
  }

  const operation = table
    ? ["lay"]
    : [press || portable ? "demo" : "start", "stop", "estop", "reset"];
  const service = ["isolate", "lock", "release", "verify", "guard"];
  const [fx, fy, fz] = front,
    panelWidth = compact ? 0.73 : 0.99;
  function row(keys, x, y, z, side, stand, columns = 2) {
    const width = (panelWidth - 0.016 * (columns - 1)) / columns,
      height = 0.087;
    for (const [i, key] of keys.entries()) {
      const bx =
          x + side * ((i % columns) - (columns - 1) / 2) * (width + 0.016),
        by = y - Math.floor(i / columns) * (height + 0.01);
      batch.box(
        bx,
        by,
        z - side * 0.015,
        width + 0.002,
        height + 0.002,
        0.022,
        "#455651",
        "metal",
      );
      const surface = sign(
        group,
        bx,
        by,
        z,
        width,
        height,
        (c, w, h) => {
          const active = {
            start: state.running,
            demo: state.running,
            stop: !state.running,
            estop: state.trip,
            reset: state.resetRequired,
            isolate: state.isolated,
            lock: state.locked,
            release: !state.stored,
            verify: state.verified,
            guard: state.open,
            lay: state.layReady,
            inspect: state.open,
          }[key];
          buttonFace(
            c,
            w,
            h,
            captions[key],
            key === "estop" ? "#a8493d" : active ? "#468360" : "#726c54",
          );
        },
        { width: 220, ry: side === -1 ? Math.PI : 0 },
      );
      readouts.push(surface);
      contact(
        key,
        surface,
        () => {
          if (key !== "inspect") return useControl(key);
          if (!state.open) return refuse("Open the guard before inspection");
          return card.show(item, group, x, y + 0.57, z, {
            side,
            detail: assemblies,
            title: inspectionTitle,
          });
        },
        stand,
        captions[key],
      );
    }
  }

  function display(x, y, z, side, stand, frontDisplay) {
    const label = sign(
      group,
      x,
      y,
      z,
      panelWidth,
      0.136,
      (c, w, h) => {
        c.fillStyle = "#213a38";
        c.fillRect(0, 0, w, h);
        text(
          c,
          frontDisplay ? stationCode(f.code, id) : "ISOLATION PANEL",
          w * 0.024,
          h * 0.31,
          h * 0.234,
          "#d0e2d5",
        );
        text(
          c,
          state.feedback,
          w * 0.024,
          h * 0.81,
          h * 0.33,
          state.running ? "#bedac1" : "#f1d6a1",
        );
      },
      { width: 440, ry: side === -1 ? Math.PI : 0 },
    );
    batch.box(
      x,
      y,
      z - side * 0.016,
      panelWidth + 0.012,
      0.149,
      0.025,
      "#455651",
      "metal",
    );
    readouts.push(label);
    if (frontDisplay) {
      label.userData.title = spec.title;
      contact(
        "info",
        label,
        () => card.show(item, group, x, y + 0.52, z),
        stand,
        "Read the plate · " + spec.title,
      );
    }
  }

  row(operation, fx, fy, fz, 1, fit.stand);
  display(fx, fy + 0.121, fz, 1, fit.stand, true);
  if (!table) {
    const [sx, sy, sz] = back ?? [fx, fy - 0.211, fz];
    const side = back ? -1 : 1,
      stand = fit.service ?? fit.stand;
    row([...service, "inspect"], sx, sy, sz, side, stand);
    if (back) display(sx, sy + 0.121, sz, side, stand, false);
    actions.inspect.visible = state.open;
  }

  for (const [i, { name }] of records.entries()) {
    const y = fy + 0.276 + 0.102 * i,
      width = panelWidth;
    batch.box(fx, y, fz - 0.018, width, 0.096, 0.022, "#5f6856", "metal");
    const sheet = sign(
      group,
      fx,
      y,
      fz,
      width,
      0.095,
      (c, w, h) => buttonFace(c, w, h, name, "#687f74"),
      { width: 320 },
    );
    contact(
      "record-" + i,
      sheet,
      () =>
        card.show(item, group, fx, y + 0.47, fz, {
          title: name,
          detail: recordFields[name],
        }),
      fit.stand,
      "Read " + name,
    );
  }

  function refresh() {
    if (actions.inspect) actions.inspect.visible = state.open;
    readouts.forEach((screen) => screen.userData.redraw());
  }
  batch.flush();
  return { actions, refresh, motion: () => {} };
}
