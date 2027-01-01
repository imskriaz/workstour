import { Object3D } from "three";
import { floorDetail } from "../server/floors.js";
import { FORMS } from "../src/machines.js";
import { stationSpec } from "../shared/station-forms.js";
import { FLOOR_FLOWS, stationOrder } from "../shared/floor-flow.js";
import { stationLayout } from "../src/station-layout.js";
import { floorRoom, handlingBay } from "../shared/workspaces.js";

const lines = [
  "# Installed floor inventory",
  "",
  "Generated from the production catalogue, equipment envelopes and placement code. Quantities count installed simulator stations. A process range can contain several linked assemblies. The row pitch, room dimensions and campus positions are design dimensions. The references record the equipment and factory configurations used for comparison.",
  "",
  "The named routes below preserve process choices. Each arrow advances to the next operation. Alternatives at the same step appear in parentheses.",
  "",
];
let catalogue = 0,
  installed = 0;
for (let id = 1; id <= 64; id++) {
  const f = floorDetail(id);
  const bounds = f.equipment.map((title, index) => {
    const parts = {
      floor: f,
      spec: stationSpec(f, index),
      envelope(width, height, depth, options = {}) {
        parts.bounds = { width, height, depth, ...options };
      },
    };
    const stub = new Proxy(parts, {
      get: (object, key) => (key in object ? object[key] : () => {}),
    });
    parts.moving = (x, y, z, update, build) => {
      build(stub);
      return new Object3D();
    };
    const model = FORMS[parts.spec.key],
      [build, ...args] = Array.isArray(model) ? model : [model];
    build(stub, args);
    return parts.bounds;
  });
  const placed = stationLayout(f, bounds);
  catalogue += f.equipment.length;
  installed += placed.length;
  lines.push(
    "## " + f.code + " · " + f.name,
    "",
    f.input + " → " + f.output,
    "",
    "| Station | Equipment | Installed quantity | Envelope W × D × H, metres |",
    "| --- | --- | ---: | --- |",
    ...stationOrder(id).map((index) => {
      const size = bounds[index];
      return (
        "| " +
        String(index + 1).padStart(2, "0") +
        " | " +
        f.equipment[index] +
        " | " +
        placed.filter((p) => p.source === index).length +
        " | " +
        [size.width, size.depth, size.height]
          .map((n) => n.toFixed(2))
          .join(" × ") +
        " |"
      );
    }),
    "",
  );
  for (const route of FLOOR_FLOWS[id - 1])
    lines.push(
      "- " +
        route.name +
        " follows " +
        route.stages
          .map((options) =>
            options.length > 1
              ? "(" +
                options.map((n) => String(n).padStart(2, "0")).join(" or ") +
                ")"
              : String(options[0]).padStart(2, "0"),
          )
          .join(" → ") +
        ".",
    );
  const room = floorRoom(id),
    handling = handlingBay(f);
  if (room)
    lines.push(
      "",
      "The enclosed " +
        room.name.toLowerCase() +
        " contains the " +
        room.role.toLowerCase() +
        " work position.",
    );
  if (handling)
    lines.push(
      "",
      "Material handling includes " +
        handling.positions.length +
        " " +
        handling.type.toLowerCase() +
        " trolley positions.",
    );
  lines.push("");
}
lines.splice(
  4,
  0,
  "The directory contains " +
    catalogue +
    " named catalogue entries and " +
    installed +
    " installed stations across all 64 floors.",
  "",
);
console.log(lines.join("\n"));
